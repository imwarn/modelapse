/**
 * [INPUT]: 依赖 @tanstack/react-router、../components/JsonLdScript、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出双语策展志与悼念特展目录路由 /{-$locale}/journal/
 * [POS]: apps/web/src/pages 的深度文章索引页，通过 createServerFn 仅加载文章摘要列表、专属 PNG OG 海报与正文内 CollectionPage+BreadcrumbList JSON-LD
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute } from "@tanstack/react-router";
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
  loader: () => getJournalIndexDataFn(),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const title = t(UI_COPY.home.journalTitle, locale);
    const description =
      locale === "en"
        ? "Obituaries for retired frontier checkpoints, longitudinal prompt studies, and archival notes."
        : "为退役模型写下的时代悼词、跨代演化考据与数字博物馆策展手记。";
    return buildRouteHead({
      locale,
      path: "/journal",
      title,
      description,
      ogImagePath: `/og/journal-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: JournalIndexPage,
});

function JournalIndexPage() {
  const { locale } = Route.useParams();
  const { articles } = Route.useLoaderData();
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

      <div className="ledger-list">
        {articles.map((article) => (
          <Link
            key={article.slug}
            to="/{-$locale}/journal/$slug"
            params={{ locale, slug: article.slug }}
            className="ledger-row"
          >
            <span className="mono-stamp">
              {formatDateDot(article.publishedAt)}
            </span>
            <div>
              <h2 className="plate-title">{t(article.title, locale)}</h2>
              <p
                style={{
                  margin: "0.3rem 0 0",
                  fontSize: "0.88rem",
                  color: "var(--ink-muted)",
                }}
              >
                {t(article.summary, locale)}
              </p>
            </div>
            <span className="badge">
              {t(JOURNAL_CATEGORY_LABELS[article.category], locale)}
            </span>
            <span className="mono-stamp">
              {article.readingMinutes} {locale === "en" ? "min" : "分钟"}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
