import { S3Client } from "@aws-sdk/client-s3";
import { SendMessageRequest, SQSClient } from "@aws-sdk/client-sqs";

const awsConfig = {
  region: "us-east-1",
  credentials: {
    accessKeyId: process.env.PLAYLISTFOX_AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.PLAYLISTFOX_AWS_SECRET_ACCESS_KEY!,
  },
};

const s3 = new S3Client(awsConfig);
const sqs = new SQSClient(awsConfig);

export async function enqueueCoverArt(job: CoverArtJob): Promise<void> {
  const input: SendMessageRequest = {
    QueueUrl: process.env.COVER_ART_QUEUE_URL,
    
  }
}

export async function getCoverArtResult(
  key: string,
): Promise<
  | { status: "pending" }
  | { status: "done"; jpegBase64: string; prompt: string }
  | { status: "failed"; error: string }
> {

}
