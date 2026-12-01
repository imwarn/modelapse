/**
 * [INPUT]: 依赖 @modelapse/domain 的 Locale，依赖 ./i18n 的 REPOSITORY_URL、SITE_NAME、SITE_ORIGIN、canonicalUrl 与 localizePath
 * [OUTPUT]: 导出 OG 常量、resolveOgImageUrl、buildRouteHead（含别名 buildSeoHead）、serializeJsonLd、buildGraphJsonLd 及 WebSite+Organization/BreadcrumbList/CollectionPage/Dataset/CreativeWork/TechArticle/Article 结构化数据构造器
 * [POS]: apps/web/src/lib 的路由 SEO、PNG Open Graph 海报、Twitter Card、x-default 指向 /en 的 hreflang 与全站 Schema.org JSON-LD 元信息工厂
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { Locale } from "@modelapse/domain";
import {
  REPOSITORY_URL,
  SITE_NAME,
  SITE_ORIGIN,
  canonicalUrl,
  localizePath,
} from "./i18n";

export const OG_IMAGE_WIDTH = "1200";
export const OG_IMAGE_HEIGHT = "630";
export const DEFAULT_ROBOTS =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
export const NOINDEX_ROBOTS = "noindex, nofollow";
export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
export const ORGANIZATION_LOGO_URL = `${SITE_ORIGIN}/icon-512.png`;

export interface RouteSeoInput {
  readonly locale: Locale;
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly ogType?: "website" | "article";
  readonly ogImagePath?: string;
  readonly ogImageAlt?: string;
  readonly ogImageType?: string;
  readonly robots?: string;
  readonly jsonLd?:
    | Record<string, unknown>
    | readonly Record<string, unknown>[];
}

export interface BreadcrumbItem {
  readonly name: string;
  readonly path: string;
}

function stripQueryAndHash(path: string): string {
  const clean = path.split(/[?#]/)[0] ?? "/";
  return clean.startsWith("/") ? clean : `/${clean}`;
}

export function inferOgImageMimeType(url: string): string {
  const cleanPath = stripQueryAndHash(url).toLowerCase();
  if (cleanPath.endsWith(".png")) return "image/png";
  if (cleanPath.endsWith(".svg")) return "image/svg+xml";
  if (cleanPath.endsWith(".webp")) return "image/webp";
  if (cleanPath.endsWith(".jpg") || cleanPath.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  return "image/png";
}

export function resolveOgImageUrl(
  ogImagePath: string | undefined,
  locale: Locale,
): string {
  const path = ogImagePath ?? `/og/home-${locale}.png`;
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

function buildPublisherNode(): Record<string, unknown> {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    url: SITE_ORIGIN,
    logo: {
      "@type": "ImageObject",
      url: ORGANIZATION_LOGO_URL,
      width: 512,
      height: 512,
    },
    sameAs: [REPOSITORY_URL],
  };
}

function stripContext(node: Record<string, unknown>): Record<string, unknown> {
  if (!("@context" in node)) {
    return node;
  }
  const { "@context": _ignored, ...rest } = node;
  return rest;
}

/**
 * Combines multiple Schema.org nodes into a single deterministic `@graph` document
 * so each route renders one stable `<JsonLdScript />` element.
 */
export function buildGraphJsonLd(
  ...nodes: readonly Record<string, unknown>[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": nodes.map(stripContext),
  };
}

export function buildOrganizationJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    ...buildPublisherNode(),
  };
}

export function buildWebsiteJsonLd(
  locale: Locale,
  description: string,
): Record<string, unknown> {
  const url = canonicalUrl(localizePath("/", locale));
  const websiteNode: Record<string, unknown> = {
    "@type": "WebSite",
    "@id": `${SITE_ORIGIN}/#website-${locale}`,
    name: SITE_NAME,
    alternateName:
      locale === "en"
        ? "Modelapse — The Time-Lapse Museum of AI Models & Signature Tests"
        : "Modelapse — AI 模型演化与经典实测数字博物馆",
    url,
    inLanguage: locale === "en" ? "en" : "zh-CN",
    description,
    publisher: { "@id": ORGANIZATION_ID },
  };

  return {
    "@context": "https://schema.org",
    "@graph": [websiteNode, buildPublisherNode()],
  };
}

export function buildBreadcrumbJsonLd(
  locale: Locale,
  items: readonly BreadcrumbItem[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonicalUrl(localizePath(stripQueryAndHash(item.path), locale)),
    })),
  };
}

export function buildCollectionPageJsonLd(input: {
  readonly locale: Locale;
  readonly path: string;
  readonly name: string;
  readonly description: string;
  readonly ogImagePath?: string;
  readonly itemCount?: number;
}): Record<string, unknown> {
  const cleanPath = stripQueryAndHash(input.path);
  const url = canonicalUrl(localizePath(cleanPath, input.locale));
  const node: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: input.name,
    description: input.description,
    url,
    inLanguage: input.locale === "en" ? "en" : "zh-CN",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${SITE_ORIGIN}/#website-${input.locale}`,
      name: SITE_NAME,
      url: canonicalUrl(localizePath("/", input.locale)),
    },
    publisher: buildPublisherNode(),
  };

  if (input.ogImagePath) {
    node.image = resolveOgImageUrl(input.ogImagePath, input.locale);
  }
  if (typeof input.itemCount === "number") {
    node.mainEntity = {
      "@type": "ItemList",
      numberOfItems: input.itemCount,
    };
  }

  return node;
}

export function buildTemplateJsonLd(input: {
  readonly locale: Locale;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly prompt: string;
  readonly version: string;
  readonly exhibitCount: number;
  readonly originAuthor?: string;
  readonly ogImagePath: string;
}): Record<string, unknown> {
  const url = canonicalUrl(
    localizePath(`/templates/${input.slug}`, input.locale),
  );
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: input.title,
    description: input.description,
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    inLanguage: input.locale === "en" ? "en" : "zh-CN",
    version: input.version,
    image: resolveOgImageUrl(input.ogImagePath, input.locale),
    variableMeasured: input.prompt,
    size: `${input.exhibitCount} specimens`,
    creator: input.originAuthor
      ? {
          "@type": "Person",
          name: input.originAuthor,
        }
      : buildPublisherNode(),
    publisher: buildPublisherNode(),
  };
}

export function buildExhibitJsonLd(input: {
  readonly locale: Locale;
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly capturedAt: string;
  readonly modelName: string;
  readonly modelSlug: string;
  readonly providerName?: string | null;
  readonly templateTitle?: string | null;
  readonly templateSlug: string;
  readonly sha256: string;
  readonly ogImagePath: string;
}): Record<string, unknown> {
  const url = canonicalUrl(
    localizePath(`/exhibits/${input.id}`, input.locale),
  );
  const modelUrl = canonicalUrl(
    localizePath(`/models/${input.modelSlug}`, input.locale),
  );
  const templateUrl = canonicalUrl(
    localizePath(`/templates/${input.templateSlug}`, input.locale),
  );

  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: input.title,
    headline: input.title,
    description: input.description,
    identifier: `sha256:${input.sha256}`,
    dateCreated: input.capturedAt,
    inLanguage: input.locale === "en" ? "en" : "zh-CN",
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    image: resolveOgImageUrl(input.ogImagePath, input.locale),
    creator: {
      "@type": "SoftwareApplication",
      name: input.modelName,
      url: modelUrl,
      applicationCategory: "AI Model",
      ...(input.providerName
        ? {
            creator: {
              "@type": "Organization",
              name: input.providerName,
            },
          }
        : {}),
    },
    isBasedOn: {
      "@type": "Dataset",
      name: input.templateTitle ?? input.templateSlug,
      url: templateUrl,
    },
    publisher: buildPublisherNode(),
  };
}

export function buildModelMonumentJsonLd(input: {
  readonly locale: Locale;
  readonly slug: string;
  readonly name: string;
  readonly providerName: string;
  readonly releasedAt: string;
  readonly retiredAt?: string | null;
  readonly checkpointId?: string | null;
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
    ...(input.retiredAt ? { dateModified: input.retiredAt } : {}),
    inLanguage: input.locale === "en" ? "en" : "zh-CN",
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    image: resolveOgImageUrl(input.ogImagePath, input.locale),
    author: {
      "@type": "Organization",
      name: "Modelapse Curatorial Desk",
      url: SITE_ORIGIN,
    },
    about: {
      "@type": "SoftwareApplication",
      name: input.name,
      ...(input.checkpointId ? { softwareVersion: input.checkpointId } : {}),
      applicationCategory: "AI Model",
      creator: {
        "@type": "Organization",
        name: input.providerName,
      },
    },
    publisher: buildPublisherNode(),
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
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    image: resolveOgImageUrl(input.ogImagePath, input.locale),
    author: {
      "@type": "Organization",
      name: "Modelapse Curatorial Desk",
      url: SITE_ORIGIN,
    },
    publisher: buildPublisherNode(),
  };
}

export function buildRouteHead(input: RouteSeoInput) {
  const fullTitle = input.title.includes(SITE_NAME)
    ? input.title
    : `${input.title} · ${SITE_NAME}`;
  const cleanPath = stripQueryAndHash(input.path);
  const localizedPath = localizePath(cleanPath, input.locale);
  const canonical = canonicalUrl(localizedPath);
  const zhAlternate = canonicalUrl(localizePath(cleanPath, "zh"));
  const enAlternate = canonicalUrl(localizePath(cleanPath, "en"));
  const ogImageUrl = resolveOgImageUrl(input.ogImagePath, input.locale);
  const ogImageType = input.ogImageType ?? inferOgImageMimeType(ogImageUrl);
  const ogImageAlt = input.ogImageAlt ?? fullTitle;
  const robots = input.robots ?? DEFAULT_ROBOTS;

  const meta = [
    { title: fullTitle },
    { name: "description", content: input.description },
    { name: "robots", content: robots },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:type", content: input.ogType ?? "website" },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: input.description },
    { property: "og:url", content: canonical },
    {
      property: "og:locale",
      content: input.locale === "en" ? "en_US" : "zh_CN",
    },
    {
      property: "og:locale:alternate",
      content: input.locale === "en" ? "zh_CN" : "en_US",
    },
    { property: "og:image", content: ogImageUrl },
    { property: "og:image:type", content: ogImageType },
    { property: "og:image:width", content: OG_IMAGE_WIDTH },
    { property: "og:image:height", content: OG_IMAGE_HEIGHT },
    { property: "og:image:alt", content: ogImageAlt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: fullTitle },
    { name: "twitter:description", content: input.description },
    { name: "twitter:image", content: ogImageUrl },
    { name: "twitter:image:alt", content: ogImageAlt },
  ];

  const links = [
    { rel: "canonical", href: canonical },
    { rel: "alternate", hrefLang: "zh-CN", href: zhAlternate },
    { rel: "alternate", hrefLang: "en", href: enAlternate },
    { rel: "alternate", hrefLang: "x-default", href: enAlternate },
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
