import "server-only";
import { createHash, randomBytes } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";

export type StoredFile = { url: string; key: string };

export interface StorageDriver {
  save(data: Buffer, fileName: string, folder: string): Promise<StoredFile>;
  delete(key: string): Promise<void>;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

/** Magic-byte sniffing — never trust the declared MIME type alone. */
function detectImageType(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47
  ) {
    return "image/png";
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function validateImageUpload(
  file: File,
  maxBytes: number = MAX_IMAGE_BYTES,
): Promise<{ ok: true; buffer: Buffer; mime: string } | { ok: false; error: string }> {
  if (!file || typeof file.arrayBuffer !== "function") {
    return { ok: false, error: "No file provided." };
  }
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `File too large. Maximum ${Math.round(maxBytes / 1024 / 1024)} MB.`,
    };
  }
  if (file.size === 0) return { ok: false, error: "Empty file." };

  const extOk = /\.(png|jpe?g|webp)$/i.test(file.name || "");
  const declaredOk = (ALLOWED_IMAGE_MIME as readonly string[]).includes(
    file.type,
  );
  if (!extOk || !declaredOk) {
    return {
      ok: false,
      error: "Only PNG, JPEG or WebP images are allowed.",
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = detectImageType(buffer);
  if (!sniffed) {
    return {
      ok: false,
      error: "File content is not a valid PNG, JPEG or WebP image.",
    };
  }

  return { ok: true, buffer, mime: sniffed };
}

const EXT_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

function buildKey(originalName: string, folder: string): string {
  const safeFolder = folder.replace(/[^a-z0-9-_/]/gi, "");
  const ext = path.extname(originalName).toLowerCase().slice(0, 5);
  return `${safeFolder}/${Date.now()}-${randomBytes(8).toString("hex")}${ext}`;
}

class LocalStorageDriver implements StorageDriver {
  constructor(private basePath: string, private publicPrefix: string) {}

  async save(
    data: Buffer,
    originalName: string,
    folder: string,
  ): Promise<StoredFile> {
    const key = buildKey(originalName, folder);

    const absDir = path.resolve(this.basePath, path.dirname(key));
    await mkdir(absDir, { recursive: true });
    await writeFile(path.join(this.basePath, key), data);

    return { url: `${this.publicPrefix}/${key}`, key };
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(path.join(this.basePath, key));
    } catch {
      /* already removed */
    }
  }
}

/**
 * S3-compatible driver — works with AWS S3, Cloudflare R2, Backblaze B2,
 * Minio and any other S3-compatible bucket.
 *
 * Required env vars when STORAGE_DRIVER=s3:
 *   S3_BUCKET            bucket name
 *   S3_ACCESS_KEY_ID     access key (R2: API token → Object Read & Write)
 *   S3_SECRET_ACCESS_KEY secret key
 *   S3_PUBLIC_URL        public base URL of the bucket, e.g.
 *                        https://pub-xxxxxxxx.r2.dev  or your custom domain
 *   S3_ENDPOINT          optional for real AWS; R2:
 *                        https://<account-id>.r2.cloudflarestorage.com
 *   S3_REGION            defaults to "auto" (R2)
 *
 * The AWS SDK is imported lazily so deployments using the local driver never
 * load it.
 */
const S3_CONFIG_ERROR =
  "S3 storage is not configured. Set STORAGE_DRIVER=s3 plus S3_BUCKET, " +
  "S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY and S3_PUBLIC_URL (and S3_ENDPOINT " +
  "for non-AWS providers such as Cloudflare R2).";

class S3StorageDriver implements StorageDriver {
  private static clientPromise: Promise<
    import("@aws-sdk/client-s3").S3Client
  > | null = null;

  private cfg() {
    const bucket = process.env.S3_BUCKET;
    const accessKeyId = process.env.S3_ACCESS_KEY_ID;
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
    const publicBase = process.env.S3_PUBLIC_URL?.replace(/\/+$/, "");
    if (!bucket || !accessKeyId || !secretAccessKey || !publicBase) {
      throw new Error(S3_CONFIG_ERROR);
    }
    return {
      bucket,
      accessKeyId,
      secretAccessKey,
      publicBase,
      endpoint: process.env.S3_ENDPOINT || undefined,
      region: process.env.S3_REGION || "auto",
    };
  }

  private async client() {
    if (!S3StorageDriver.clientPromise) {
      const { S3Client } = await import("@aws-sdk/client-s3");
      const { endpoint, region, accessKeyId, secretAccessKey } = this.cfg();
      S3StorageDriver.clientPromise = Promise.resolve(
        new S3Client({
          region,
          endpoint,
          credentials: { accessKeyId, secretAccessKey },
          forcePathStyle: true,
        }),
      );
    }
    return S3StorageDriver.clientPromise;
  }

  async save(
    data: Buffer,
    originalName: string,
    folder: string,
  ): Promise<StoredFile> {
    const cfg = this.cfg();
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    const s3 = await this.client();

    const key = buildKey(originalName, folder);
    const contentType = EXT_MIME[path.extname(key)] ?? "application/octet-stream";

    await s3.send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: data,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );

    return { url: `${cfg.publicBase}/${key}`, key };
  }

  async delete(key: string): Promise<void> {
    try {
      const cfg = this.cfg();
      const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
      const s3 = await this.client();
      await s3.send(
        new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }),
      );
    } catch {
      /* already gone or not configured — DB row is deleted regardless */
    }
  }
}

/**
 * Reverse-map a stored screenshot URL back to its object key so deletions
 * work for both drivers. Returns null for external (maintainer-provided)
 * URLs, which must never be deleted by us.
 */
export function extractStorageKey(url: string): string | null {
  if (!url) return null;
  const localPrefix = "/uploads/";
  if (url.startsWith(localPrefix)) {
    try {
      return decodeURIComponent(url.slice(localPrefix.length));
    } catch {
      return null;
    }
  }
  const pub = process.env.S3_PUBLIC_URL?.replace(/\/+$/, "");
  if (pub && url.startsWith(`${pub}/`)) {
    try {
      return decodeURIComponent(url.slice(pub.length + 1));
    } catch {
      return null;
    }
  }
  return null;
}

function getDriver(): StorageDriver {
  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver === "s3") return new S3StorageDriver();
  return new LocalStorageDriver(
    process.env.LOCAL_STORAGE_PATH ?? "./public/uploads",
    "/uploads",
  );
}

export const storage = getDriver();

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
