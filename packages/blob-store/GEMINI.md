# packages/blob-store/
> L2 | Parent: /GEMINI.md

Member list
src/index.ts: 定义 BlobStore 契约、SHA-256 归一化与内容寻址路径函数、FileSystemContentAddressedBlobStore 本地原子落盘实现，并聚合导出 R2 后端
src/r2.ts: 定义零第三方依赖的 Cloudflare R2 鸭子类型接口 R2BucketLike，实现 R2ContentAddressedBlobStore 不可变内容寻址写入、读取与存在性检查
test/blob-store.test.ts: 验证文件系统存储与内存模拟 R2 桶的 SHA-256 去重、元数据透传、前缀隔离与缺失异常处理

[PROTOCOL]: Update this header on change, then check GEMINI.md
