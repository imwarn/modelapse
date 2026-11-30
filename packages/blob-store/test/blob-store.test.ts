/**
 * [INPUT]: 依赖 vitest 与 ../src/index.js 导出的 FileSystemContentAddressedBlobStore、R2ContentAddressedBlobStore 及 R2BucketLike
 * [OUTPUT]: 验证本地文件系统与 R2 鸭子类型桶的 SHA-256 去重写入、读取、存在性检查与前缀隔离行为
 * [POS]: packages/blob-store 的单元测试套件
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  FileSystemContentAddressedBlobStore,
  R2ContentAddressedBlobStore,
  contentAddressedObjectKey,
  type R2BucketLike,
  type R2PutOptionsLike,
} from "../src/index.js";

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

interface InMemoryR2Entry {
  readonly bytes: Uint8Array;
  readonly options: R2PutOptionsLike | undefined;
}

function createMemoryR2Bucket(): {
  bucket: R2BucketLike;
  entries: Map<string, InMemoryR2Entry>;
} {
  const entries = new Map<string, InMemoryR2Entry>();

  const bucket: R2BucketLike = {
    async put(key, value, options) {
      let bytes: Uint8Array;
      if (typeof value === "string") {
        bytes = Buffer.from(value, "utf8");
      } else if (ArrayBuffer.isView(value)) {
        bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
      } else {
        bytes = new Uint8Array(value);
      }
      entries.set(key, { bytes: new Uint8Array(bytes), options });
      return { key, size: bytes.byteLength };
    },
    async get(key) {
      const entry = entries.get(key);
      if (!entry) return null;
      return {
        key,
        size: entry.bytes.byteLength,
        async arrayBuffer() {
          const copy = new Uint8Array(entry.bytes.byteLength);
          copy.set(entry.bytes);
          return copy.buffer;
        },
      };
    },
    async head(key) {
      const entry = entries.get(key);
      if (!entry) return null;
      return { key, size: entry.bytes.byteLength };
    },
  };

  return { bucket, entries };
}

describe("FileSystemContentAddressedBlobStore", () => {
  it("stores identical bytes at the same SHA-256 object key", async () => {
    const root = await mkdtemp(join(tmpdir(), "modelapse-blobs-"));
    roots.push(root);
    const store = new FileSystemContentAddressedBlobStore(root);

    const first = await store.put({
      bytes: "hello modelapse",
      mimeType: "text/plain",
    });
    const second = await store.put({
      bytes: "hello modelapse",
      mimeType: "text/plain",
    });

    expect(second.sha256).toBe(first.sha256);
    expect(second.objectKey).toBe(first.objectKey);
    expect(first.objectKey).toBe(contentAddressedObjectKey(first.sha256));
    expect(await store.get(first.sha256)).toEqual(Buffer.from("hello modelapse"));
    expect(await store.exists(first.sha256)).toBe(true);
  });

  it("separates different byte content", async () => {
    const root = await mkdtemp(join(tmpdir(), "modelapse-blobs-"));
    roots.push(root);
    const store = new FileSystemContentAddressedBlobStore(root);

    const a = await store.put({ bytes: "a", mimeType: "text/plain" });
    const b = await store.put({ bytes: "b", mimeType: "text/plain" });

    expect(a.sha256).not.toBe(b.sha256);
    expect(a.objectKey).not.toBe(b.objectKey);
  });
});

describe("R2ContentAddressedBlobStore", () => {
  it("writes content-addressed objects with HTTP and custom metadata and reads them back", async () => {
    const { bucket, entries } = createMemoryR2Bucket();
    const store = new R2ContentAddressedBlobStore(bucket);

    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="10"/></svg>';
    const first = await store.put({
      bytes: svg,
      mimeType: "image/svg+xml",
      visibility: "public",
    });
    const second = await store.put({
      bytes: Buffer.from(svg, "utf8"),
      mimeType: "image/svg+xml",
      visibility: "public",
    });

    expect(first.objectKey).toBe(contentAddressedObjectKey(first.sha256));
    expect(second.objectKey).toBe(first.objectKey);
    expect(entries.size).toBe(1);

    const raw = entries.get(first.objectKey);
    expect(raw?.options?.httpMetadata?.contentType).toBe("image/svg+xml");
    expect(raw?.options?.customMetadata).toEqual({
      sha256: first.sha256,
      visibility: "public",
    });

    expect(await store.exists(first.sha256)).toBe(true);
    expect(await store.exists("sha256:" + first.sha256)).toBe(true);
    expect((await store.get("sha256:" + first.sha256)).toString("utf8")).toBe(svg);
  });

  it("returns false for missing blobs and throws on missing get", async () => {
    const { bucket } = createMemoryR2Bucket();
    const store = new R2ContentAddressedBlobStore(bucket, { keyPrefix: "/vault/" });
    const missingDigest = "a".repeat(64);

    expect(await store.exists(missingDigest)).toBe(false);
    await expect(store.get(missingDigest)).rejects.toThrow("Blob not found in R2");

    const stored = await store.put({
      bytes: "prefixed payload",
      mimeType: "text/plain; charset=utf-8",
    });
    expect(stored.objectKey).toBe("vault/" + contentAddressedObjectKey(stored.sha256));
    expect(await store.exists(stored.sha256)).toBe(true);
  });
});
