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
  mockSaveConfigured,
  mockSaveCover,
  mockUpdate,
  mockSetCover,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockFindFirst: vi.fn(),
  mockForUser: vi.fn(),
  mockEnqueue: vi.fn(),
  mockGetResult: vi.fn(),
  mockConfigured: vi.fn(),
  mockSaveConfigured: vi.fn(),
  mockSaveCover: vi.fn(),
  mockUpdate: vi.fn(),
  mockSetCover: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({ auth: mockAuth }));
vi.mock("@/lib/db/prisma", () => ({
  default: { managedPlaylist: { findFirst: mockFindFirst, update: mockUpdate } },
}));
vi.mock("@/lib/music", () => ({
  getProvider: () => ({ forUser: mockForUser }),
}));
vi.mock("@/lib/playlists/cover-art-queue", () => ({
  enqueueCoverArt: mockEnqueue,
  getCoverArtResult: mockGetResult,
  isCoverArtQueueConfigured: mockConfigured,
  isCoverSavingConfigured: mockSaveConfigured,
  saveCover: mockSaveCover,
}));

import { GET, POST, PUT } from "@/app/api/music/playlists/[id]/cover-art/route";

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
    setPlaylistCover: mockSetCover,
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
    // The raw base64 isn't sent twice; the data URLs carry it.
    expect(body).not.toHaveProperty("fullJpegBase64");
    expect(body).not.toHaveProperty("jpegBase64");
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

describe("PUT /cover-art", () => {
  const CDN_URL = `https://d123.cloudfront.net/covers/${PLAYLIST_ID}/${UUID}.jpg`;
  const put = (body: unknown) =>
    PUT(
      new Request(URL_BASE, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
      params(),
    );

  beforeEach(() => {
    mockSaveConfigured.mockReturnValue(true);
    // clearAllMocks keeps implementations, so undo the rejection test's.
    mockSetCover.mockResolvedValue(undefined);
    mockGetResult.mockResolvedValue({
      status: "done",
      jpegBase64: "SMALL",
      prompt: "a fox at a lake",
      fullJpegBase64: "BIG",
    });
    mockSaveCover.mockResolvedValue({
      key: `covers/${PLAYLIST_ID}/${UUID}.jpg`,
      url: CDN_URL,
    });
  });

  it("uploads the 640px image, keeps the full one, and points imageUrl at it", async () => {
    const { status, body } = await readJson(await put({ job: KEY }));

    expect(status).toBe(200);
    expect(body.imageUrl).toBe(CDN_URL);
    expect(mockSaveCover).toHaveBeenCalledWith(KEY, true);
    expect(mockSetCover).toHaveBeenCalledWith("spotify123", "SMALL");
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: PLAYLIST_ID },
      data: {
        imageUrl: CDN_URL,
        coverKey: `covers/${PLAYLIST_ID}/${UUID}.jpg`,
        coverPrompt: "a fox at a lake",
      },
    });
  });

  it.each([
    ["no job", {}],
    ["raw image bytes instead of a job", { jpegBase64: "AAAA" }],
    ["another playlist's job", { job: `previews/${OTHER_PLAYLIST_ID}/${UUID}` }],
  ])("404s on %s without touching S3 or Spotify", async (_label, body) => {
    expect((await put(body)).status).toBe(404);
    expect(mockGetResult).not.toHaveBeenCalled();
    expect(mockSetCover).not.toHaveBeenCalled();
  });

  it("409s when the job isn't done (or its preview expired)", async () => {
    mockGetResult.mockResolvedValue({ status: "pending" });

    expect((await put({ job: KEY })).status).toBe(409);
    expect(mockSaveCover).not.toHaveBeenCalled();
    expect(mockSetCover).not.toHaveBeenCalled();
  });

  it("falls back to the provider's copy when no CDN is configured", async () => {
    mockSaveConfigured.mockReturnValue(false);

    const { body } = await readJson(await put({ job: KEY }));

    expect(body.imageUrl).toBeNull();
    expect(mockSaveCover).not.toHaveBeenCalled();
    expect(mockSetCover).toHaveBeenCalled();
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: PLAYLIST_ID },
      data: { lastMetadataRefreshAt: new Date(0) },
    });
  });

  it("doesn't save anything to the database when Spotify rejects the upload", async () => {
    mockSetCover.mockRejectedValue(new Error("Spotify 502"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { status, body } = await readJson(await put({ job: KEY }));

    expect(status).toBe(500);
    expect(body.error).not.toContain("Spotify 502");
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
