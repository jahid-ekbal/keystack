import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { serverEnv } from "@/lib/env/serverEnv";

const globalForS3 = globalThis as unknown as {
  s3Client?: S3Client;
};

export const isStorageConfigured = (): boolean => {
  return Boolean(
    serverEnv.S3_ENDPOINT &&
      serverEnv.S3_BUCKET_NAME &&
      serverEnv.S3_ACCESS_KEY_ID &&
      serverEnv.S3_SECRET_ACCESS_KEY,
  );
};

export const getS3Client = (): S3Client => {
  if (!isStorageConfigured()) {
    throw new Error(
      "Object storage is not configured. Set S3_ENDPOINT, S3_BUCKET_NAME, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY in .env.",
    );
  }
  if (!globalForS3.s3Client) {
    globalForS3.s3Client = new S3Client({
      region: serverEnv.S3_REGION,
      endpoint: serverEnv.S3_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: serverEnv.S3_ACCESS_KEY_ID,
        secretAccessKey: serverEnv.S3_SECRET_ACCESS_KEY,
      },
    });
  }
  return globalForS3.s3Client;
};

export const getBucketName = (): string => {
  if (!serverEnv.S3_BUCKET_NAME) {
    throw new Error("S3_BUCKET_NAME is not configured.");
  }
  return serverEnv.S3_BUCKET_NAME;
};

export const uploadBufferToS3 = async (params: {
  key: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
}): Promise<void> => {
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: getBucketName(),
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
      CacheControl: params.cacheControl,
    }),
  );
};

export const getPresignedUploadUrl = async (params: {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}): Promise<string> => {
  const client = getS3Client();
  const command = new PutObjectCommand({
    Bucket: getBucketName(),
    Key: params.key,
    ContentType: params.contentType,
  });
  return await getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 300,
  });
};

export const getPresignedDownloadUrl = async (params: {
  key: string;
  fileName?: string;
  expiresInSeconds?: number;
}): Promise<string> => {
  const client = getS3Client();
  const command = new GetObjectCommand({
    Bucket: getBucketName(),
    Key: params.key,
    ResponseContentDisposition: params.fileName
      ? `attachment; filename="${params.fileName.replace(/["\\]/g, "_")}"`
      : undefined,
  });
  return await getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 120,
  });
};

export const getObjectBufferFromS3 = async (
  key: string,
): Promise<{ body: Uint8Array; contentType: string } | null> => {
  const client = getS3Client();
  try {
    const res = await client.send(
      new GetObjectCommand({
        Bucket: getBucketName(),
        Key: key,
      }),
    );
    if (!res.Body) return null;
    const bytes = await res.Body.transformToByteArray();
    return {
      body: bytes,
      contentType: res.ContentType ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
};

export const headObjectFromS3 = async (
  key: string,
): Promise<{ contentLength: number; contentType: string } | null> => {
  const client = getS3Client();
  try {
    const res = await client.send(
      new HeadObjectCommand({
        Bucket: getBucketName(),
        Key: key,
      }),
    );
    return {
      contentLength: res.ContentLength ?? 0,
      contentType: res.ContentType ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
};

export const deleteObjectFromS3 = async (key: string): Promise<void> => {
  const client = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: getBucketName(),
      Key: key,
    }),
  );
};
