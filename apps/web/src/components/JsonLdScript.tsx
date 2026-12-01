/**
 * [INPUT]: 依赖 ../lib/seo 的 serializeJsonLd 安全序列化器
 * [OUTPUT]: 导出 JsonLdScript 声明式结构化数据脚本组件，以确定性 key 渲染于路由正文内，避免 <HeadContent /> 动态增删 <head> 内 <script>
 * [POS]: apps/web/src/components 的 Schema.org JSON-LD 渲染原子组件，服务首页、模型纪念碑与策展文章详情页
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { serializeJsonLd } from "../lib/seo";

export interface JsonLdScriptProps {
  readonly id: string;
  readonly data:
    | Record<string, unknown>
    | readonly Record<string, unknown>[];
}

export function JsonLdScript({ id, data }: JsonLdScriptProps) {
  return (
    <script
      key={id}
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
