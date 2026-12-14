import { after } from "next/server";
import getClerkOAuthToken from "utils/clerk";
import prisma from "@/lib/db/prisma";
import { spotifyFetch } from "@/lib/music/spotify-fetch";
import {
  CONTRIBUTION_WINDOW_MS,
  toSyncRunSummary,
  type SourceContribution,
} from "@/lib/sync/runs";

// How long provider metadata (track counts, cover art) is trusted before it's
// refreshed inline from the music service. The refresh is N external API calls
// + Prisma writes on the critical path of a Library / dashboard load, so it has
// to be rare — a short window means almost every page load pays for it.
const staleThresholds = {
  managedPlaylist: 30 * 60 * 1000, // 30 minutes
  sourcePlaylist: 24 * 60 * 60 * 1000, // 24 hours
};

/**
 * The user's managed playlists with sources, provider-metadata kept fresh, and
 * the sync-run log attached (`lastRun`, `contributions`).
 *
 * Called directly by server components (AppFrame) and by the
 * `/api/users/me/managed-playlists` route — no self-fetch HTTP hop.
 */
export async function getManagedPlaylistsForUser(userId: string) {
  const subscriptions = await prisma.managedPlaylist.findMany({
    where: { userId },
    include: {
      subscriptions: {
        where: { sourcePlaylist: { deletedAt: null } },
        include: { sourcePlaylist: true },
      },
    },
  });

  // Refreshing provider metadata is N external calls + writes — do it AFTER the
  // response streams, not on the request's critical path. This load serves
  // slightly stale track counts; the next one is fresh.
  scheduleStaleMetadataRefresh(userId, subscriptions);
  await attachSyncRunLog(subscriptions);

  return subscriptions;
}

type WithSubs = Awaited<ReturnType<typeof getManagedPlaylistsForUser>>;

function scheduleStaleMetadataRefresh(userId: string, subscriptions: WithSubs) {
  const now = Date.now();
  const toUpdate = new Map<string, any>();
  const seenSources = new Set<string>();

  for (const mp of subscriptions) {
    if (
      now - mp.lastMetadataRefreshAt.getTime() >
      staleThresholds.managedPlaylist
    ) {
      toUpdate.set(mp.externalPlaylistId, {
        type: "managed",
        id: mp.id,
        playlist: mp,
        spotifyId: mp.externalPlaylistId,
      });
    }
    for (const sub of mp.subscriptions) {
      const src = sub.sourcePlaylist;
      if (
        !seenSources.has(src.externalPlaylistId) &&
        now - src.lastMetadataRefreshAt.getTime() >
          staleThresholds.sourcePlaylist
      ) {
        seenSources.add(src.externalPlaylistId);
        toUpdate.set(src.externalPlaylistId, {
          type: "source",
          id: src.id,
          playlist: src,
          spotifyId: src.externalPlaylistId,
        });
      }
    }
  }

  if (toUpdate.size === 0) return;
  const targets = Array.from(toUpdate.values());

  const run = async () => {
    // Apple-only users have no Spotify token — the refresh simply doesn't run.
    let token: string | undefined;
    try {
      token = (await getClerkOAuthToken(userId)).token;
    } catch {
      return;
    }
    if (!token) return;

    await Promise.all(
      targets.map(async ({ spotifyId, id, type, playlist }) => {
        try {
          const res = await spotifyFetch(
            // `images` too: a cover applied through the API (or changed in
            // Spotify) only shows up here. Without it, a newly applied cover
            // waited for a sync that happened to add tracks.
            `https://api.spotify.com/v1/playlists/${spotifyId}?fields=items.total,tracks.total,images`,
            { headers: { Authorization: `Bearer ${token}` } },
          );
          if (!res.ok) return;
          const data = await res.json();
          const updateData = {
            trackCount: data.items?.total ?? data.tracks?.total,
            // A cover kept on our CDN (coverKey) stays; Spotify's URL would
            // only be its resized copy of the same image.
            ...(!playlist.coverKey && data.images?.[0]?.url
              ? { imageUrl: data.images[0].url as string }
              : {}),
            lastMetadataRefreshAt: new Date(),
          };
          if (type === "managed") {
            await prisma.managedPlaylist.update({
              where: { id },
              data: updateData,
            });
          } else {
            await prisma.sourcePlaylist.update({
              where: { id },
              data: updateData,
            });
          }
        } catch (error) {
          console.error(`Failed to refresh ${type} playlist ${id}:`, error);
        }
      }),
    );
  };

  try {
    after(run);
  } catch {
    // `after` throws if we're somehow outside a request scope — just skip the
    // refresh rather than blocking on it here.
  }
}

async function attachSyncRunLog(subscriptions: WithSubs) {
  const playlistIds = subscriptions.map((p) => p.id);
  if (playlistIds.length === 0) return;

  // Wrapped: before the sync_runs migration is applied these queries throw, and
  // a missing log must not take down the Library.
  try {
    const [latestRuns, contribRuns] = await Promise.all([
      Promise.all(
        playlistIds.map((id) =>
          prisma.syncRun.findFirst({
            where: { managedPlaylistId: id },
            orderBy: { startedAt: "desc" },
          }),
        ),
      ),
      prisma.syncRun.findMany({
        where: {
          managedPlaylistId: { in: playlistIds },
          status: "SUCCESS",
          startedAt: { gte: new Date(Date.now() - CONTRIBUTION_WINDOW_MS) },
        },
        select: { managedPlaylistId: true, sourceBreakdown: true },
      }),
    ]);

    const lastRunByPlaylist = new Map(
      latestRuns
        .filter((r): r is NonNullable<typeof r> => Boolean(r))
        .map((r) => [r.managedPlaylistId, toSyncRunSummary(r)]),
    );

    const contributionsByPlaylist = new Map<string, Record<string, number>>();
    for (const run of contribRuns) {
      const rows = Array.isArray(run.sourceBreakdown)
        ? (run.sourceBreakdown as unknown as SourceContribution[])
        : [];
      const acc = contributionsByPlaylist.get(run.managedPlaylistId) ?? {};
      for (const row of rows) {
        acc[row.sourcePlaylistId] =
          (acc[row.sourcePlaylistId] ?? 0) + (row.added ?? 0);
      }
      contributionsByPlaylist.set(run.managedPlaylistId, acc);
    }

    subscriptions.forEach((p) => {
      (p as any).lastRun = lastRunByPlaylist.get(p.id) ?? null;
      (p as any).contributions = contributionsByPlaylist.get(p.id) ?? {};
    });
  } catch (runErr) {
    console.warn("sync-run enrichment skipped:", runErr);
  }
}
