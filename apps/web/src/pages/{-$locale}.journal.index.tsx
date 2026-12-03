/**
 * [INPUT]: 依赖 react、@tanstack/react-router、@modelapse/domain JournalCategory、../components/JsonLdScript、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出双语策展志与悼念特展目录路由 /{-$locale}/journal/（含桌面端紧凑吸顶专栏筛选栏）
 * [POS]: apps/web/src/pages 的深度文章索引页，通过 createServerFn 仅加载文章摘要列表、支持按专栏筛选并注入专属 PNG OG 海报与正文内 CollectionPage+BreadcrumbList JSON-LD
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute } from "@tanstack/react-router";
import type { JournalCategory } from "@modelapse/domain";
import { useMemo, useState } from "react";
import { JsonLdScript } from "../components/JsonLdScript";
import {
  JOURNAL_CATEGORY_LABELS,
  UI_COPY,
  formatDateDot,
  resolveLocale,
  t,
} from "../lib/i18n";
import { getJournalIndexDataFn } from "../lib/museum-server";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildGraphJsonLd,
  buildRouteHead,
} from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/journal/")({
  loader: ({ params }) =>
    getJournalIndexDataFn({ data: { locale: resolveLocale(params.locale) } }),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const title = t(UI_COPY.home.journalTitle, locale);
    const description =
      locale === "en"
        ? "Long-form obituaries for retired frontier AI checkpoints, longitudinal prompt evolution studies, and archival curation essays anchored to verifiable specimens."
        : "为已退役前沿大模型写下的时代悼词、跨代同题演化考据长文与数字博物馆策展手记，每篇均锚定可运行、可验真的封存标本。";
    return buildRouteHead({
      locale,
      path: "/journal",
      title,
      description,
      keywords:
        locale === "en"
          ? [
              "AI model obituaries",
              "retired LLM essays",
              "LLM evolution studies",
              "Modelapse curatorial journal",
            ]
          : ["AI 模型退役悼词", "大模型演化考据", "策展手记", "退役模型特展"],
      ogImagePath: `/og/journal-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: JournalIndexPage,
});

const JOURNAL_CATEGORIES: readonly JournalCategory[] = [
  "obituary",
  "evolution_study",
  "curatorial_essay",
];

function categoryToneClass(category: JournalCategory): string {
  if (category === "obituary") return "badge--ember";
  if (category === "evolution_study") return "badge--amber";
  return "badge--cobalt";
}

function JournalIndexPage() {
  const { locale } = Route.useParams();
  const { articles } = Route.useLoaderData();
  const [selectedCategory, setSelectedCategory] = useState<
    JournalCategory | "all"
  >("all");
  const filtered = useMemo(
    () =>
      selectedCategory === "all"
        ? articles
        : articles.filter((article) => article.category === selectedCategory),
    [articles, selectedCategory],
  );
  const pageTitle = t(UI_COPY.home.journalTitle, locale);
  const pageDescription =
    locale === "en"
      ? "Obituaries for retired frontier checkpoints, longitudinal prompt studies, and archival notes."
      : "为退役模型写下的时代悼词、跨代演化考据与数字博物馆策展手记。";
  const journalJsonLd = buildGraphJsonLd(
    buildCollectionPageJsonLd({
      locale,
      path: "/journal",
      name: pageTitle,
      description: pageDescription,
      ogImagePath: `/og/journal-${locale}.png`,
      itemCount: articles.length,
    }),
    buildBreadcrumbJsonLd(locale, [
      { name: t(UI_COPY.nav.hall, locale), path: "/" },
      { name: t(UI_COPY.nav.journal, locale), path: "/journal" },
    ]),
  );

  return (
    <div>
      <JsonLdScript id={`jsonld-journal-${locale}`} data={journalJsonLd} />
      <header style={{ marginBottom: "2rem" }}>
        <h1 className="display-title">
          {t(UI_COPY.home.journalTitle, locale)}
        </h1>
        <p className="lead-copy">
          {locale === "en"
            ? "Long-form obituaries, curatorial essays, and cross-era visual analyses anchored to sealed specimens."
            : "锚定封存标本的退役悼词、跨代考据长文与策展手记。"}
        </p>
      </header>

      <section className="directory-shell">
        <div className="filter-bar-sticky-wrap">
          <search
            className="filter-bar"
            aria-label={locale === "en" ? "Journal filters" : "策展志专栏筛选"}
          >
            <div
              className="filter-group"
              role="group"
              aria-label={
                locale === "en" ? "Journal category filters" : "策展志专栏筛选器"
              }
            >
              <button
                type="button"
                className="tab-btn"
                aria-pressed={selectedCategory === "all"}
                onClick={() => setSelectedCategory("all")}
              >
                {t(UI_COPY.filters.allCategories, locale)}
              </button>
              {JOURNAL_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  className="tab-btn"
                  aria-pressed={selectedCategory === category}
                  onClick={() => setSelectedCategory(category)}
                >
                  {t(JOURNAL_CATEGORY_LABELS[category], locale)}
                </button>
              ))}
            </div>
            <div className="filter-bar__meta">
              {selectedCategory !== "all" ? (
                <button
                  type="button"
                  className="filter-bar__reset"
                  onClick={() => setSelectedCategory("all")}
                >
                  {t(UI_COPY.filters.resetFilters, locale)}
                </button>
              ) : null}
              <span className="mono-stamp">
                {filtered.length} / {articles.length}
              </span>
            </div>
          </search>
        </div>

        <div className="ledger-list">
          {filtered.map((article) => (
            <Link
              key={article.slug}
              to="/{-$locale}/journal/$slug"
              params={{ locale, slug: article.slug }}
              className="ledger-row ledger-row--journal"
            >
              <span className="mono-stamp ledger-row__date">
                {formatDateDot(article.publishedAt)}
              </span>
              <div className="ledger-row__body">
                <h2 className="plate-title">{t(article.title, locale)}</h2>
                <p className="ledger-row__summary">
                  {t(article.summary, locale)}
                </p>
              </div>
              <div className="ledger-row__meta">
                <span className={`badge ${categoryToneClass(article.category)}`}>
                  {t(JOURNAL_CATEGORY_LABELS[article.category], locale)}
                </span>
                <span className="mono-stamp">
                  {article.readingMinutes} {locale === "en" ? "min" : "分钟"}
                </span>
                <span className="ledger-row__arrow" aria-hidden="true">
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
