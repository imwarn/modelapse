/**
 * [INPUT]: 依赖 node:crypto 的 createHash，依赖 ./index.js 的 BlobStore、PutBlobInput、BlobDescriptor 与 contentAddressedObjectKey
 * [OUTPUT]: 导出零依赖鸭子类型接口 R2BucketLike/R2ObjectLike/R2ObjectBodyLike/R2PutOptionsLike 与 R2ContentAddressedBlobStore 实现
 * [POS]: packages/blob-store 的 Cloudflare R2 内容寻址存储后端，对接边缘展品库（apps/web）与离线上传工具（apps/cli）
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { createHash } from "node:crypto";
import {
  contentAddressedObjectKey,
  type BlobDescriptor,
  type BlobStore,
  type PutBlobInput,
} from "./index.js";

/* ========================================================================== */
/* Minimal Cloudflare R2 Duck-Typed Contract (Zero Third-Party Dependencies)  */
/* ========================================================================== */

export interface R2ObjectLike {
  readonly key?: string;
  readonly size?: number;
}

export interface R2ObjectBodyLike extends R2ObjectLike {
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface R2PutOptionsLike {
  readonly httpMetadata?: {
    readonly contentType?: string;
  };
  readonly customMetadata?: Record<string, string>;
}

export interface R2BucketLike {
  put(
    key: string,
    value: ArrayBuffer | ArrayBufferView | string,
    options?: R2PutOptionsLike,
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBodyLike | null>;
  head(key: string): Promise<R2ObjectLike | null>;
}

export interface R2BlobStoreOptions {
  readonly keyPrefix?: string;
}

/* ========================================================================== */
/* R2 Content-Addressed Blob Store                                            */
/* ========================================================================== */

function toBuffer(value: Uint8Array | string): Buffer {
  return typeof value === "string"
    ? Buffer.from(value, "utf8")
    : Buffer.from(value);
}

function normalizePrefix(prefix: string | undefined): string {
  if (!prefix) return "";
  return prefix.replace(/^\/+|\/+$/g, "");
}

export class R2ContentAddressedBlobStore implements BlobStore {
  readonly #bucket: R2BucketLike;
  readonly #keyPrefix: string;

  constructor(bucket: R2BucketLike, options: R2BlobStoreOptions = {}) {
    this.#bucket = bucket;
    this.#keyPrefix = normalizePrefix(options.keyPrefix);
  }

  #resolveKey(sha256: string): string {
    const baseKey = contentAddressedObjectKey(sha256);
    return this.#keyPrefix ? `${this.#keyPrefix}/${baseKey}` : baseKey;
  }

  async put(input: PutBlobInput): Promise<BlobDescriptor> {
    const bytes = toBuffer(input.bytes);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const objectKey = this.#resolveKey(sha256);
    const visibility = input.visibility ?? "private";

    await this.#bucket.put(objectKey, bytes, {
      httpMetadata: {
        contentType: input.mimeType,
      },
      customMetadata: {
        sha256,
        visibility,
      },
    });

    return {
      sha256,
      sizeBytes: bytes.byteLength,
      mimeType: input.mimeType,
      objectKey,
      visibility,
    };
  }

  async get(sha256: string): Promise<Buffer> {
    const objectKey = this.#resolveKey(sha256);
    const object = await this.#bucket.get(objectKey);
    if (!object) {
      throw new Error("Blob not found in R2: " + objectKey);
    }
    return Buffer.from(await object.arrayBuffer());
  }

  async exists(sha256: string): Promise<boolean> {
    const objectKey = this.#resolveKey(sha256);
    const head = await this.#bucket.head(objectKey);
    return head !== null;
  }
}
