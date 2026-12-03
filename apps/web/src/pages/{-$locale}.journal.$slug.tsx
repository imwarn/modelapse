/**
 * [INPUT]: 依赖 @tanstack/react-router、../components/BreadcrumbNav、../components/ExhibitCard、../components/JsonLdScript、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出策展志与悼念特展正文路由 /{-$locale}/journal/$slug（含可见面包屑、单语投影文章正文与精简展品卡）
 * [POS]: apps/web/src/pages 的策展文章详情页，通过 createServerFn 按文章加载精简单语正文与关联展品，在正文内注入 Article+BreadcrumbList JSON-LD 并配置专属 PNG OG 海报
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { BreadcrumbNav } from "../components/BreadcrumbNav";
import { ExhibitCard } from "../components/ExhibitCard";
import { JsonLdScript } from "../components/JsonLdScript";
import {
  JOURNAL_CATEGORY_LABELS,
  UI_COPY,
  formatDateDot,
  resolveLocale,
  t,
} from "../lib/i18n";
import { getJournalDetailDataFn } from "../lib/museum-server";
import {
  NOINDEX_ROBOTS,
  buildBreadcrumbJsonLd,
  buildGraphJsonLd,
  buildJournalArticleJsonLd,
  buildRouteHead,
  truncateSeoText,
} from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/journal/$slug")({
  loader: async ({ params }) => {
    const data = await getJournalDetailDataFn({
      data: {
        slug: params.slug,
        locale: resolveLocale(params.locale),
      },
    });
    if (!data) {
      throw notFound();
    }
    return data;
  },
  head: ({ loaderData, params }) => {
    const locale = resolveLocale(params.locale);
    const article = loaderData?.article;
    if (!article) {
      return buildRouteHead({
        locale,
        path: `/journal/${params.slug}`,
        title: t(UI_COPY.notFound.title, locale),
        description: t(UI_COPY.notFound.body, locale),
        ogImagePath: `/og/journal-${locale}.png`,
        robots: NOINDEX_ROBOTS,
      });
    }
    const title = t(article.title, locale);
    const summary = truncateSeoText(
      t(article.summary, locale),
      locale === "en" ? 165 : 135,
    );
    const ogImagePath = `/og/journal/${article.slug}-${locale}.png`;
    return buildRouteHead({
      locale,
      path: `/journal/${article.slug}`,
      title,
      description: summary,
      ogType: "article",
      publishedTime: article.publishedAt,
      ogImagePath,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: JournalArticlePage,
});

function JournalArticlePage() {
  const { locale } = Route.useParams();
  const {
    article,
    featuredTemplate,
    featuredModels,
    spotlightExhibitsById,
    modelsBySlug,
    templatesBySlug,
  } = Route.useLoaderData();
  const articleTitle = t(article.title, locale);
  const articleJsonLd = buildGraphJsonLd(
    buildJournalArticleJsonLd({
      locale,
      slug: article.slug,
      title: articleTitle,
      summary: t(article.summary, locale),
      publishedAt: article.publishedAt,
      ogImagePath: `/og/journal/${article.slug}-${locale}.png`,
    }),
    buildBreadcrumbJsonLd(locale, [
      { name: t(UI_COPY.nav.hall, locale), path: "/" },
      { name: t(UI_COPY.nav.journal, locale), path: "/journal" },
      { name: articleTitle, path: `/journal/${article.slug}` },
    ]),
  );

  return (
    <article key={article.slug} className="article-shell">
      <JsonLdScript
        id={`jsonld-article-${article.slug}-${locale}`}
        data={articleJsonLd}
      />
      <BreadcrumbNav
        locale={locale}
        items={[
          { label: t(UI_COPY.nav.hall, locale), to: "/{-$locale}" },
          { label: t(UI_COPY.nav.journal, locale), to: "/{-$locale}/journal" },
          {
            label: articleTitle,
            to: "/{-$locale}/journal/$slug",
            params: { slug: article.slug },
          },
        ]}
      />
      <header style={{ marginBottom: "2rem" }}>
        <div className="badge-row">
          <span className="badge badge--amber">
            {t(JOURNAL_CATEGORY_LABELS[article.category], locale)}
          </span>
          <span className="mono-stamp">
            {formatDateDot(article.publishedAt)} · {article.readingMinutes}{" "}
            {locale === "en" ? "min read" : "分钟阅读"}
          </span>
        </div>

        <h1 className="display-title" style={{ marginTop: "0.75rem" }}>
          {t(article.title, locale)}
        </h1>
        <p className="lead-copy">{t(article.summary, locale)}</p>

        {featuredModels.length > 0 || featuredTemplate ? (
          <div className="badge-row" style={{ marginTop: "1rem" }}>
            {featuredModels.map((model) => (
              <Link
                key={model.slug}
                to="/{-$locale}/models/$modelSlug"
                params={{ locale, modelSlug: model.slug }}
                className="badge"
              >
                {model.name}
              </Link>
            ))}
            {featuredTemplate ? (
              <Link
                to="/{-$locale}/templates/$templateSlug"
                params={{ locale, templateSlug: featuredTemplate.slug }}
                className="badge badge--cobalt"
              >
                {t(featuredTemplate.title, locale)}
              </Link>
            ) : null}
          </div>
        ) : null}
      </header>

      <div className="article-prose">
        {article.sections.map((section, idx) => {
          const spotlight = section.spotlightExhibitId
            ? (spotlightExhibitsById[section.spotlightExhibitId] ?? null)
            : null;

          return (
            <section key={`${article.slug}-sec-${idx}`}>
              <h2>{t(section.heading, locale)}</h2>
              {section.paragraphs.map((paragraph, pIdx) => (
                <p key={`${article.slug}-sec-${idx}-p-${pIdx}`}>
                  {t(paragraph, locale)}
                </p>
              ))}
              {spotlight ? (
                <div style={{ margin: "1.5rem 0 2rem" }}>
                  <ExhibitCard
                    exhibit={spotlight}
                    locale={locale}
                    model={modelsBySlug[spotlight.modelSlug]}
                    template={templatesBySlug[spotlight.templateSlug]}
                  />
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

      <div
        style={{
          marginTop: "3rem",
          paddingTop: "1.5rem",
          borderTop: "1px solid var(--border)",
        }}
      >
        <Link to="/{-$locale}/journal" params={{ locale }} className="text-link">
          {t(UI_COPY.home.viewAllJournal, locale)}
        </Link>
      </div>
    </article>
  );
}
