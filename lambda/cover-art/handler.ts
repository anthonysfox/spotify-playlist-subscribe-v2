import type { SQSEvent, SQSBatchResponse, SQSRecord } from "aws-lambda";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";
import { generatePlaylistCover } from "@/lib/playlists/cover-art";

const s3 = new S3Client({});
let keyLoaded: Promise<void> | undefined;

async function loadApiKey() {
  const { Parameter } = await new SSMClient({}).send(
    new GetParameterCommand({
      Name: process.env.AI_KEY_PARAM,
      WithDecryption: true,
    }),
  );
  process.env.AI_GATEWAY_API_KEY = Parameter!.Value;
}

// Must match maxReceiveCount in the queue's redrive policy (infra/sqs.tf).
const MAX_RECEIVES = Number(process.env.MAX_RECEIVES ?? 2);

/**
 * On the last attempt before the message goes to the dead-letter queue, leave
 * `<key>.error.json` so the website can stop polling and show an error instead
 * of waiting out its timeout. Earlier attempts write nothing: the retry may
 * still succeed.
 */
async function reportFinalFailure(record: SQSRecord, err: unknown) {
  const receives = Number(record.attributes.ApproximateReceiveCount);
  if (receives < MAX_RECEIVES) return;

  try {
    const { key } = JSON.parse(record.body);
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.COVER_ART_BUCKET,
        Key: `${key}.error.json`,
        // Generic message only: the real error stays in CloudWatch.
        Body: JSON.stringify({ error: "Cover art generation failed" }),
        ContentType: "application/json",
      }),
    );
  } catch (writeErr) {
    console.error(
      "couldn't write failure marker",
      record.messageId,
      writeErr,
      err,
    );
  }
}

/**
 * Load the key once per container. A failed load is forgotten rather than
 * cached, so the next invocation tries again (e.g. after the parameter is
 * created) instead of failing until AWS recycles the container.
 */
function ensureApiKey(): Promise<void> {
  keyLoaded ??= loadApiKey().catch((err) => {
    keyLoaded = undefined;
    throw err;
  });
  return keyLoaded;
}

export const handler = async (event: SQSEvent): Promise<SQSBatchResponse> => {
  const batchItemFailures: { itemIdentifier: string }[] = [];
  for (const record of event.Records) {
    try {
      // Inside the try so a config failure still counts as this record's
      // failure and can leave an error marker for the website.
      await ensureApiKey();
      const job = JSON.parse(record.body);
      const { jpegBase64, fullJpeg, prompt } = await generatePlaylistCover(job);

      // Write the sidecars first: the .jpg appearing is the "done" signal, so
      // once it exists the website can read .json and .full.jpg safely.
      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.COVER_ART_BUCKET,
          Key: `${job.key}.full.jpg`,
          Body: fullJpeg,
          ContentType: "image/jpeg",
        }),
      );
      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.COVER_ART_BUCKET,
          Key: `${job.key}.json`,
          Body: JSON.stringify({ prompt }),
          ContentType: "application/json",
        }),
      );
      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.COVER_ART_BUCKET,
          Key: `${job.key}.jpg`,
          Body: Buffer.from(jpegBase64, "base64"),
          ContentType: "image/jpeg",
        }),
      );
    } catch (err) {
      console.error("cover art job failed", record.messageId, err);
      batchItemFailures.push({ itemIdentifier: record.messageId });
      await reportFinalFailure(record, err);
    }
  }
  return { batchItemFailures };
};
