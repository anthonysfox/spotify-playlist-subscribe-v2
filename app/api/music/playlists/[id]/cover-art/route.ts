import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/db/prisma";
import { getProvider } from "@/lib/music";
import {
  enqueueCoverArt,
  getCoverArtResult,
  isCoverArtQueueConfigured,
  isCoverSavingConfigured,
  saveCover,
} from "@/lib/playlists/cover-art-queue";

// Generation itself runs in a Lambda now (lib/playlists/cover-art-queue.ts);
// this route only reads tracks, queues the job, and checks S3 for the result.
export const runtime = "nodejs";
export const maxDuration = 60;

// previews/<playlist id>/<uuid>, nothing else. The playlist id is a cuid
// (lowercase letters and digits); the uuid is what crypto.randomUUID() makes.
const JOB_KEY =
  /^previews\/([a-z0-9]+)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

/**
 * True only for a well-formed job key that belongs to `playlistId`. Checked
 * before S3 is touched, so a caller can't read or apply another playlist's
 * cover (or anything else in the bucket) by editing the key.
 */
function isOwnJobKey(job: unknown, playlistId: string): job is string {
  if (typeof job !== "string") return false;
  const match = job.match(JOB_KEY);
  return match !== null && match[1] === playlistId;
}

/** The managed playlist for `id`, but only if `userId` owns it. */
async function loadOwnedPlaylist(userId: string, id: string) {
  return prisma.managedPlaylist.findFirst({
    where: { id, userId, deletedAt: null },
  });
}

/**
 * Cover-art generation is an experimental, admin-only feature — it spends money
 * per image, so it's gated to a single operator rather than exposed to every
 * user. Enforced server-side; the UI hiding the button is only cosmetic.
 */
function isAdmin(userId: string): boolean {
  return userId === process.env.NEXT_PUBLIC_ADMIN_USER_ID;
}

/**
 * POST — start generating cover art. Queues a job for the Lambda and returns
 * its key right away (202); the client polls GET with that key for the result.
 * Nothing is written to the music service; PUT does that once the user confirms.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { userId } = await auth();
  if (!userId)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isAdmin(userId))
    return NextResponse.json({ error: "Not available" }, { status: 403 });

  if (!isCoverArtQueueConfigured()) {
    return NextResponse.json(
      { error: "Cover-art generation isn't configured on this server." },
      { status: 503 },
    );
  }

  const { id } = await params;
  const playlist = await loadOwnedPlaylist(userId, id);
  if (!playlist)
    return NextResponse.json({ error: "Playlist not found" }, { status: 404 });

  const client = await getProvider(playlist.provider).forUser(userId);
  if (!client)
    return NextResponse.json(
      { error: `${playlist.provider} is not connected` },
      { status: 400 },
    );

  if (!client.capabilities.setCoverImage) {
    return NextResponse.json(
      {
        error: `${playlist.provider} can't have a custom cover set through its API.`,
      },
      { status: 400 },
    );
  }

  try {
    const tracks = await client.getPlaylistTracks(playlist.externalPlaylistId);

    if (tracks.length === 0) {
      return NextResponse.json(
        { error: "This playlist has no tracks to base cover art on yet." },
        { status: 422 },
      );
    }

    // The playlist's database id goes in the key so GET can refuse a key that
    // belongs to a different playlist; the UUID makes it unguessable and keeps
    // two clicks from overwriting each other. `previews/` is the only prefix
    // the IAM policies allow, and S3 deletes it after a day.
    const key = `previews/${playlist.id}/${crypto.randomUUID()}`;

    await enqueueCoverArt({
      key,
      playlistName: playlist.name,
      tracks,
      vibePrompt: playlist.vibePrompt,
    });

    return NextResponse.json({ job: key }, { status: 202 });
  } catch (error: any) {
    console.error("Couldn't queue cover art:", error);
    return NextResponse.json(
      { error: "Couldn't start cover art generation" },
      { status: 500 },
    );
  }
}

/**
 * PUT — apply a generated cover. Takes the job key from POST, not image bytes,
 * so only covers this app generated can be applied. Uploads the 640px version
 * to the music service and keeps the full-size one in S3 (covers/), served
 * through CloudFront, as the playlist's image in this app.
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { userId } = await auth();
  if (!userId)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isAdmin(userId))
    return NextResponse.json({ error: "Not available" }, { status: 403 });

  const { id } = await params;
  const playlist = await loadOwnedPlaylist(userId, id);
  if (!playlist)
    return NextResponse.json({ error: "Playlist not found" }, { status: 404 });

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const job = body?.job;
  if (!isOwnJobKey(job, playlist.id))
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const client = await getProvider(playlist.provider).forUser(userId);
  if (!client || !client.capabilities.setCoverImage) {
    return NextResponse.json(
      {
        error: `${playlist.provider} can't have a custom cover set through its API.`,
      },
      { status: 400 },
    );
  }

  try {
    const result = await getCoverArtResult(job);
    if (result.status !== "done") {
      return NextResponse.json(
        { error: "That cover isn't ready, or has expired. Generate a new one." },
        { status: 409 },
      );
    }

    // Copy first: it's the cheap, repeatable step. If the music service then
    // fails, the orphaned copy costs nothing and the user can just retry.
    const saved = isCoverSavingConfigured()
      ? await saveCover(job, Boolean(result.fullJpegBase64))
      : null;

    await client.setPlaylistCover(playlist.externalPlaylistId, result.jpegBase64);

    await prisma.managedPlaylist.update({
      where: { id: playlist.id },
      data: saved
        ? { imageUrl: saved.url, coverKey: saved.key, coverPrompt: result.prompt }
        : // No CDN configured: fall back to the provider's copy, which the next
          // metadata refresh picks up (Spotify doesn't return its URL on upload).
          { lastMetadataRefreshAt: new Date(0) },
    });

    return NextResponse.json({ ok: true, imageUrl: saved?.url ?? null });
  } catch (error) {
    console.error("Applying cover art failed:", error);
    return NextResponse.json(
      { error: "Couldn't apply the cover. Try again." },
      { status: 500 },
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { userId } = await auth();
  if (!userId)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isAdmin(userId))
    return NextResponse.json({ error: "Not available" }, { status: 403 });

  const { id } = await params;
  const playlist = await loadOwnedPlaylist(userId, id);
  if (!playlist)
    return NextResponse.json({ error: "Playlist not found" }, { status: 404 });

  const jobKey = request.nextUrl.searchParams.get("job");
  if (!jobKey)
    return NextResponse.json({ error: "Missing job key" }, { status: 400 });

  if (!isOwnJobKey(jobKey, playlist.id))
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const result = await getCoverArtResult(jobKey);

    if (result.status === "done") {
      // The raw base64 fields aren't sent: the data URLs already carry them,
      // and PUT applies the cover by job key rather than by bytes.
      const { fullJpegBase64, jpegBase64, ...rest } = result;
      return NextResponse.json({
        ...rest,
        image: `data:image/jpeg;base64,${jpegBase64}`,
        ...(fullJpegBase64 && {
          fullImage: `data:image/jpeg;base64,${fullJpegBase64}`,
        }),
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Couldn't read cover art result:", error);
    return NextResponse.json(
      { error: "Couldn't check cover art status" },
      { status: 500 },
    );
  }
}
