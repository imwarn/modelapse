/**
 * [INPUT]: 依赖 @modelapse/domain 的 Locale，依赖 ./i18n 的 REPOSITORY_URL、SITE_NAME、SITE_ORIGIN、canonicalUrl 与 localizePath
 * [OUTPUT]: 导出 OG 常量、truncateSeoText、resolveOgImageUrl、buildRouteHead（含 keywords、article:published_time/modified_time 与别名 buildSeoHead）、serializeJsonLd、buildGraphJsonLd 及 WebSite+Organization/BreadcrumbList/CollectionPage/Dataset/CreativeWork/TechArticle/FAQPage/Article 结构化数据构造器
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
export const DATASET_LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";

export interface RouteSeoInput {
  readonly locale: Locale;
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly keywords?: string | readonly string[];
  readonly ogType?: "website" | "article";
  readonly publishedTime?: string | null;
  readonly modifiedTime?: string | null;
  readonly ogImagePath?: string;
  readonly ogImageAlt?: string;
  readonly ogImageType?: string;
  readonly robots?: string;
  readonly jsonLd?:
    | Record<string, unknown>
    | readonly Record<string, unknown>[];
}

export interface FaqJsonLdItem {
  readonly question: string;
  readonly answer: string;
}

export interface BreadcrumbItem {
  readonly name: string;
  readonly path: string;
}

function stripQueryAndHash(path: string): string {
  const clean = path.split(/[?#]/)[0] ?? "/";
  return clean.startsWith("/") ? clean : `/${clean}`;
}

/**
 * Trims SEO titles or meta descriptions cleanly at sentence/clause/word boundaries
 * so SERP snippets stay concise without mid-word cuts.
 */
export function truncateSeoText(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  const budget = Math.max(16, maxLength - 1);
  const slice = normalized.slice(0, budget);
  const minClauseIndex = Math.floor(budget * 0.55);

  // Prefer ending on a complete sentence boundary when available.
  const sentenceBreaks = [
    slice.lastIndexOf("。"),
    slice.lastIndexOf("！"),
    slice.lastIndexOf("？"),
    slice.lastIndexOf(". "),
  ];
  const bestSentence = Math.max(...sentenceBreaks);
  if (bestSentence >= minClauseIndex) {
    return slice.slice(0, bestSentence + 1).trim();
  }

  // Otherwise break cleanly on clause punctuation or whitespace.
  const clauseBreaks = [
    slice.lastIndexOf("；"),
    slice.lastIndexOf("，"),
    slice.lastIndexOf("; "),
    slice.lastIndexOf(", "),
    slice.lastIndexOf(" "),
  ];
  const bestClause = Math.max(...clauseBreaks);
  const cut =
    bestClause >= minClauseIndex ? slice.slice(0, bestClause) : slice;
  return `${cut.replace(/[，,；;：:·\-—\s]+$/u, "").trim()}…`;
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

function buildDatasetCreatorNode(
  originAuthor?: string | null,
): Record<string, unknown> {
  const cleanAuthor = originAuthor?.trim();
  if (!cleanAuthor) {
    return buildPublisherNode();
  }
  const isOrganization =
    /\b(Desk|Community|Folklore|Team|Org|Lab|AI|Group)\b/i.test(cleanAuthor) ||
    cleanAuthor.includes("&") ||
    cleanAuthor.includes("/");
  if (isOrganization) {
    return {
      "@type": "Organization",
      name: cleanAuthor,
      ...(cleanAuthor.startsWith("Modelapse") ? { url: SITE_ORIGIN } : {}),
    };
  }
  return {
    "@type": "Person",
    name: cleanAuthor,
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
  readonly license?: string;
  readonly ogImagePath: string;
}): Record<string, unknown> {
  const url = canonicalUrl(
    localizePath(`/templates/${input.slug}`, input.locale),
  );
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": url,
    name: input.title,
    description: input.description,
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    inLanguage: input.locale === "en" ? "en" : "zh-CN",
    version: input.version,
    license: input.license ?? DATASET_LICENSE_URL,
    isAccessibleForFree: true,
    image: resolveOgImageUrl(input.ogImagePath, input.locale),
    variableMeasured: input.prompt,
    size: `${input.exhibitCount} specimens`,
    creator: buildDatasetCreatorNode(input.originAuthor),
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
  readonly templateDescription?: string | null;
  readonly templateOriginAuthor?: string | null;
  readonly templateLicense?: string | null;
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
  const templateName = input.templateTitle ?? input.templateSlug;
  const datasetDescription =
    input.templateDescription?.trim() ||
    (input.locale === "en"
      ? `${templateName} canonical benchmark dataset on Modelapse preserving reproducible specimens across generations of AI models.`
      : `Modelapse 收录的「${templateName}」经典测试母版数据集，用于跨代对比不同 AI 模型在同一提示词下的可复现表现。`);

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
      "@id": templateUrl,
      name: templateName,
      description: datasetDescription,
      url: templateUrl,
      license: input.templateLicense ?? DATASET_LICENSE_URL,
      isAccessibleForFree: true,
      creator: buildDatasetCreatorNode(input.templateOriginAuthor),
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
  readonly alternateNames?: readonly string[];
  readonly keywords?: readonly string[];
  readonly openWeights?: boolean;
  readonly featureList?: readonly string[];
  readonly mentions?: readonly {
    readonly name: string;
    readonly url: string;
  }[];
  readonly description: string;
  readonly ogImagePath: string;
}): Record<string, unknown> {
  const url = canonicalUrl(localizePath(`/models/${input.slug}`, input.locale));
  const alternateNames = (input.alternateNames ?? []).filter(
    (item) => item && item !== input.name,
  );
  const keywords = (input.keywords ?? []).filter(Boolean);
  const featureList = (input.featureList ?? []).filter(Boolean);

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
    ...(keywords.length > 0 ? { keywords: keywords.join(", ") } : {}),
    ...(input.mentions && input.mentions.length > 0
      ? {
          mentions: input.mentions.map((item) => ({
            "@type": "CreativeWork",
            name: item.name,
            url: item.url,
          })),
        }
      : {}),
    author: {
      "@type": "Organization",
      name: "Modelapse Curatorial Desk",
      url: SITE_ORIGIN,
    },
    about: {
      "@type": "SoftwareApplication",
      name: input.name,
      ...(alternateNames.length > 0 ? { alternateName: alternateNames } : {}),
      ...(input.checkpointId ? { softwareVersion: input.checkpointId } : {}),
      datePublished: input.releasedAt,
      ...(typeof input.openWeights === "boolean"
        ? { isAccessibleForFree: input.openWeights }
        : {}),
      ...(featureList.length > 0 ? { featureList } : {}),
      applicationCategory: "AI Model",
      creator: {
        "@type": "Organization",
        name: input.providerName,
      },
    },
    publisher: buildPublisherNode(),
  };
}

export function buildFaqPageJsonLd(
  items: readonly FaqJsonLdItem[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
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

  const keywordContent = Array.isArray(input.keywords)
    ? input.keywords
        .map((item) => item.trim())
        .filter(Boolean)
        .join(", ")
    : typeof input.keywords === "string"
      ? input.keywords.trim()
      : "";

  const meta = [
    { title: fullTitle },
    { name: "description", content: input.description },
    ...(keywordContent ? [{ name: "keywords", content: keywordContent }] : []),
    { name: "robots", content: robots },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:type", content: input.ogType ?? "website" },
    ...(input.ogType === "article" && input.publishedTime
      ? [{ property: "article:published_time", content: input.publishedTime }]
      : []),
    ...(input.ogType === "article" && input.modifiedTime
      ? [{ property: "article:modified_time", content: input.modifiedTime }]
      : []),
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
