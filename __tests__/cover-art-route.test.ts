import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readJson } from "./helpers/route";

/*
 * The route is tested with the queue module mocked out: nothing here reaches
 * SQS or S3. What's under test is the route's own job — who may ask, and which
 * job keys it will look up.
 */
const {
  mockAuth,
  mockFindFirst,
  mockForUser,
  mockEnqueue,
  mockGetResult,
  mockConfigured,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockFindFirst: vi.fn(),
  mockForUser: vi.fn(),
  mockEnqueue: vi.fn(),
  mockGetResult: vi.fn(),
  mockConfigured: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({ auth: mockAuth }));
vi.mock("@/lib/db/prisma", () => ({
  default: { managedPlaylist: { findFirst: mockFindFirst } },
}));
vi.mock("@/lib/music", () => ({
  getProvider: () => ({ forUser: mockForUser }),
}));
vi.mock("@/lib/playlists/cover-art-queue", () => ({
  enqueueCoverArt: mockEnqueue,
  getCoverArtResult: mockGetResult,
  isCoverArtQueueConfigured: mockConfigured,
}));

import { GET, POST } from "@/app/api/music/playlists/[id]/cover-art/route";

const ADMIN = "user_admin";
const PLAYLIST_ID = "cmabc123playlist";
const OTHER_PLAYLIST_ID = "cmzzz999otherlist";
const UUID = "0b7c5f0e-3a8e-4c3b-9d7e-6f1a2b3c4d5e";
const KEY = `previews/${PLAYLIST_ID}/${UUID}`;
const URL_BASE = `http://localhost/api/music/playlists/${PLAYLIST_ID}/cover-art`;

const playlist = {
  id: PLAYLIST_ID,
  name: "Friday Rotation",
  provider: "spotify",
  externalPlaylistId: "spotify123",
  vibePrompt: null,
};

const params = (id = PLAYLIST_ID) => ({ params: Promise.resolve({ id }) });
const getJob = (job?: string) =>
  GET(
    new NextRequest(
      job === undefined ? URL_BASE : `${URL_BASE}?job=${encodeURIComponent(job)}`,
    ),
    params(),
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_ADMIN_USER_ID", ADMIN);
  mockAuth.mockResolvedValue({ userId: ADMIN });
  mockFindFirst.mockResolvedValue(playlist);
  mockConfigured.mockReturnValue(true);
  mockForUser.mockResolvedValue({
    capabilities: { setCoverImage: true },
    getPlaylistTracks: vi.fn().mockResolvedValue([{ name: "Song", artists: ["A"] }]),
  });
});

describe("POST /cover-art", () => {
  it("queues a job keyed by the playlist's database id and returns 202", async () => {
    const { status, body } = await readJson(
      await POST(new Request(URL_BASE, { method: "POST" }), params()),
    );

    expect(status).toBe(202);
    expect(body.job).toMatch(
      new RegExp(`^previews/${PLAYLIST_ID}/[0-9a-f-]{36}$`),
    );
    expect(mockEnqueue).toHaveBeenCalledWith(
      expect.objectContaining({ key: body.job, playlistName: "Friday Rotation" }),
    );
  });

  it("refuses non-admins without queueing anything", async () => {
    mockAuth.mockResolvedValue({ userId: "user_someone_else" });

    const res = await POST(new Request(URL_BASE, { method: "POST" }), params());

    expect(res.status).toBe(403);
    expect(mockEnqueue).not.toHaveBeenCalled();
  });

  it("returns a generic 500 when SQS fails, without leaking the error", async () => {
    mockEnqueue.mockRejectedValue(new Error("AccessDenied: arn:aws:sqs:secret"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { status, body } = await readJson(
      await POST(new Request(URL_BASE, { method: "POST" }), params()),
    );

    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain("arn:aws");
  });
});

describe("GET /cover-art?job=", () => {
  it("rejects anonymous callers", async () => {
    mockAuth.mockResolvedValue({ userId: null });
    expect((await getJob(KEY)).status).toBe(401);
    expect(mockGetResult).not.toHaveBeenCalled();
  });

  it("404s when the user doesn't own the playlist", async () => {
    mockFindFirst.mockResolvedValue(null);
    expect((await getJob(KEY)).status).toBe(404);
    expect(mockGetResult).not.toHaveBeenCalled();
  });

  it("400s without a job param", async () => {
    expect((await getJob()).status).toBe(400);
  });

  it.each([
    ["another playlist's key", `previews/${OTHER_PLAYLIST_ID}/${UUID}`],
    ["path traversal", `previews/${PLAYLIST_ID}/../${OTHER_PLAYLIST_ID}/${UUID}`],
    ["an extra segment", `${KEY}/extra`],
    ["a non-uuid tail", `previews/${PLAYLIST_ID}/not-a-uuid`],
    ["a different prefix", `covers/${PLAYLIST_ID}/${UUID}`],
    ["a suffix", `${KEY}.jpg`],
  ])("404s on %s without touching S3", async (_label, job) => {
    expect((await getJob(job)).status).toBe(404);
    expect(mockGetResult).not.toHaveBeenCalled();
  });

  it("returns pending as-is", async () => {
    mockGetResult.mockResolvedValue({ status: "pending" });
    const { status, body } = await readJson(await getJob(KEY));

    expect(status).toBe(200);
    expect(body).toEqual({ status: "pending" });
    expect(mockGetResult).toHaveBeenCalledWith(KEY);
  });

  it("adds a data-URL image when done", async () => {
    mockGetResult.mockResolvedValue({
      status: "done",
      jpegBase64: "AAAA",
      prompt: "a neon skyline",
    });
    const { status, body } = await readJson(await getJob(KEY));

    expect(status).toBe(200);
    expect(body).toEqual({
      status: "done",
      jpegBase64: "AAAA",
      prompt: "a neon skyline",
      image: "data:image/jpeg;base64,AAAA",
    });
  });

  it("adds a full-size data URL when the 1024px version exists", async () => {
    mockGetResult.mockResolvedValue({
      status: "done",
      jpegBase64: "AAAA",
      prompt: "p",
      fullJpegBase64: "BBBB",
    });
    const { body } = await readJson(await getJob(KEY));

    expect(body.fullImage).toBe("data:image/jpeg;base64,BBBB");
    // The raw full-size base64 isn't sent twice; the data URL carries it.
    expect(body).not.toHaveProperty("fullJpegBase64");
  });

  it("returns failed with 200 so the client reads the job's error", async () => {
    mockGetResult.mockResolvedValue({
      status: "failed",
      error: "Cover art generation failed",
    });
    const { status, body } = await readJson(await getJob(KEY));

    expect(status).toBe(200);
    expect(body).toEqual({ status: "failed", error: "Cover art generation failed" });
  });

  it("returns a generic 500 when S3 throws", async () => {
    mockGetResult.mockRejectedValue(new Error("AccessDenied: bucket-name"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { status, body } = await readJson(await getJob(KEY));

    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain("bucket-name");
  });
});
