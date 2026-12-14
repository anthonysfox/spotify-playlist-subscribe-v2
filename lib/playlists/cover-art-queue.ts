import { S3Client, GetObjectCommand, NoSuchKey } from "@aws-sdk/client-s3";
import { SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
import { MAX_TRACKS, type generatePlaylistCover } from "./cover-art";

const region = "us-east-1";
const credentials = {
  accessKeyId: process.env.PLAYLISTFOX_AWS_ACCESS_KEY_ID!,
  secretAccessKey: process.env.PLAYLISTFOX_AWS_SECRET_ACCESS_KEY!,
};

// Created once per server instance and reused across requests: clients hold
// connection pools, so making one per call would waste them. The config is
// written inline so TypeScript checks it against each client's own type (the
// earlier `credentaisl` typo compiled because it was a separate plain object).
const s3 = new S3Client({ region, credentials });
const sqs = new SQSClient({ region, credentials });

/**
 * Everything the Lambda needs: the arguments to generatePlaylistCover, plus the
 * S3 key prefix to write the result under. Derived from the function's own
 * parameter type so the two can't drift apart.
 */
export type CoverArtJob = Parameters<typeof generatePlaylistCover>[0] & {
  key: string;
};

/**
 * The website only needs the queue and bucket now; the AI key lives with the
 * Lambda (in SSM). Callers check this to answer 503 instead of failing later.
 */
export function isCoverArtQueueConfigured(): boolean {
  return Boolean(
    process.env.COVER_ART_QUEUE_URL &&
    process.env.COVER_ART_BUCKET &&
    process.env.PLAYLISTFOX_AWS_ACCESS_KEY_ID &&
    process.env.PLAYLISTFOX_AWS_SECRET_ACCESS_KEY,
  );
}

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/** Put a cover art job on the queue. Returns as soon as SQS has accepted it. */
export async function enqueueCoverArt(job: CoverArtJob): Promise<void> {
  // The Lambda only reads the first MAX_TRACKS tracks, so don't ship a
  // 2,000-track playlist through the queue (SQS caps a message at 1 MiB).
  const body: CoverArtJob = { ...job, tracks: job.tracks.slice(0, MAX_TRACKS) };

  await sqs.send(
    new SendMessageCommand({
      QueueUrl: env("COVER_ART_QUEUE_URL"),
      MessageBody: JSON.stringify(body),
    }),
  );
}

export type CoverArtResult =
  | { status: "pending" }
  | {
      status: "done";
      jpegBase64: string;
      prompt: string;
      /** 1024px version; absent for jobs from Lambdas older than this field. */
      fullJpegBase64?: string;
    }
  | { status: "failed"; error: string };

/**
 * Look in S3 for what the Lambda wrote under `key`:
 *   key.error.json → failed   key.jpg (+ key.json, key.full.jpg) → done
 *   nothing → pending
 */
export async function getCoverArtResult(key: string): Promise<CoverArtResult> {
  const [errorBody, jpegBase64, promptBytes, fullJpegBase64] = await Promise.all([
    readObject(`${key}.error.json`),
    readObject(`${key}.jpg`, "base64"),
    readObject(`${key}.json`),
    readObject(`${key}.full.jpg`, "base64"),
  ]);

  // 1. Check for worker failure first
  if (errorBody) {
    const errorData = JSON.parse(errorBody);
    return { status: "failed", error: errorData.error };
  }

  // 2. Ensure BOTH files exist before declaring DONE (prevents partial-write race condition)
  if (!jpegBase64 || !promptBytes) {
    return { status: "pending" };
  }

  // 3. Both ready -> decode and return
  const promptData = JSON.parse(promptBytes);

  return {
    status: "done",
    jpegBase64,
    prompt: promptData.prompt,
    ...(fullJpegBase64 && { fullJpegBase64 }),
  };
}

async function readObject(
  objectKey: string,
  encoding: "utf-8" | "base64" = "utf-8",
) {
  try {
    const object = await s3.send(
      new GetObjectCommand({ Bucket: env("COVER_ART_BUCKET"), Key: objectKey }),
    );

    return object.Body?.transformToString(encoding) ?? null;
  } catch (error) {
    if (error instanceof NoSuchKey) {
      return null;
    } else {
      throw error; // Re-throw unexpected errors (e.g., 403, network issues)
    }
  }
}
