/**
 * [INPUT]: 依赖 @modelapse/domain 的 Locale，依赖 ./i18n 的 SITE_NAME、SITE_ORIGIN、canonicalUrl 与 localizePath
 * [OUTPUT]: 导出 buildRouteHead（含别名 buildSeoHead）、serializeJsonLd 及 WebSite/TechArticle/Article 结构化数据构造器
 * [POS]: apps/web/src/lib 的路由 SEO、Open Graph 海报、Twitter Card 与 Schema.org JSON-LD 元信息工厂
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { Locale } from "@modelapse/domain";
import { SITE_NAME, SITE_ORIGIN, canonicalUrl, localizePath } from "./i18n";

export const OG_IMAGE_WIDTH = "1200";
export const OG_IMAGE_HEIGHT = "630";

export interface RouteSeoInput {
  readonly locale: Locale;
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly ogType?: "website" | "article";
  readonly ogImagePath?: string;
  readonly jsonLd?:
    | Record<string, unknown>
    | readonly Record<string, unknown>[];
}

export function resolveOgImageUrl(
  ogImagePath: string | undefined,
  locale: Locale,
): string {
  const path = ogImagePath ?? `/og/home-${locale}.svg`;
  if (path.startsWith("https://") || path.startsWith("http://")) {
    return path;
  }
  return canonicalUrl(path);
}

/**
 * Escapes `<` to `\u003c` so serialized JSON-LD can never break out of `<script>`.
 */
export function serializeJsonLd(
  payload: Record<string, unknown> | readonly Record<string, unknown>[],
): string {
  return JSON.stringify(payload).replaceAll("<", "\\u003c");
}

export function buildWebsiteJsonLd(
  locale: Locale,
  description: string,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: canonicalUrl(localizePath("/", locale)),
    inLanguage: locale === "en" ? "en" : "zh-CN",
    description,
  };
}

export function buildModelMonumentJsonLd(input: {
  readonly locale: Locale;
  readonly slug: string;
  readonly name: string;
  readonly providerName: string;
  readonly releasedAt: string;
  readonly description: string;
  readonly ogImagePath: string;
}): Record<string, unknown> {
  const url = canonicalUrl(localizePath(`/models/${input.slug}`, input.locale));
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: `${input.name} — ${input.providerName}`,
    description: input.description,
    datePublished: input.releasedAt,
    inLanguage: input.locale === "en" ? "en" : "zh-CN",
    url,
    image: resolveOgImageUrl(input.ogImagePath, input.locale),
    about: {
      "@type": "SoftwareApplication",
      name: input.name,
      applicationCategory: "AI Model",
      creator: {
        "@type": "Organization",
        name: input.providerName,
      },
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_ORIGIN,
    },
  };
}

export function buildJournalArticleJsonLd(input: {
  readonly locale: Locale;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly publishedAt: string;
  readonly ogImagePath: string;
}): Record<string, unknown> {
  const url = canonicalUrl(
    localizePath(`/journal/${input.slug}`, input.locale),
  );
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.summary,
    datePublished: input.publishedAt,
    inLanguage: input.locale === "en" ? "en" : "zh-CN",
    url,
    image: resolveOgImageUrl(input.ogImagePath, input.locale),
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_ORIGIN,
    },
  };
}

export function buildRouteHead(input: RouteSeoInput) {
  const fullTitle = input.title.includes(SITE_NAME)
    ? input.title
    : `${input.title} · ${SITE_NAME}`;
  const localizedPath = localizePath(input.path, input.locale);
  const canonical = canonicalUrl(localizedPath);
  const zhAlternate = canonicalUrl(localizePath(input.path, "zh"));
  const enAlternate = canonicalUrl(localizePath(input.path, "en"));
  const ogImageUrl = resolveOgImageUrl(input.ogImagePath, input.locale);

  const meta = [
    { title: fullTitle },
    { name: "description", content: input.description },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:type", content: input.ogType ?? "website" },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: input.description },
    { property: "og:url", content: canonical },
    {
      property: "og:locale",
      content: input.locale === "en" ? "en_US" : "zh_CN",
    },
    { property: "og:image", content: ogImageUrl },
    { property: "og:image:width", content: OG_IMAGE_WIDTH },
    { property: "og:image:height", content: OG_IMAGE_HEIGHT },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: fullTitle },
    { name: "twitter:description", content: input.description },
    { name: "twitter:image", content: ogImageUrl },
  ];

  const links = [
    { rel: "canonical", href: canonical },
    { rel: "alternate", hrefLang: "zh-CN", href: zhAlternate },
    { rel: "alternate", hrefLang: "en", href: enAlternate },
    { rel: "alternate", hrefLang: "x-default", href: zhAlternate },
  ];

  if (!input.jsonLd) {
    return { meta, links };
  }

  return {
    meta,
    links,
    scripts: [
      {
        type: "application/ld+json",
        children: serializeJsonLd(input.jsonLd),
      },
    ],
  };
}

export const buildSeoHead = buildRouteHead;
