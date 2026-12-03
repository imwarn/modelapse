/**
 * [INPUT]: 依赖 react、@tanstack/react-router、../components/ExhibitCard、../components/JsonLdScript、../components/SpecimenBadges、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出 AI 六章断代史时间长廊路由 /{-$locale}/eras
 * [POS]: apps/web/src/pages 的断代史纵览页，通过 createServerFn 加载最小 DTO，提供带 scroll-target-group / IntersectionObserver Scroll-Spy 的粘性年代导航、各章节代表模型标本及正文内 CollectionPage+BreadcrumbList JSON-LD
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ExhibitCard } from "../components/ExhibitCard";
import { JsonLdScript } from "../components/JsonLdScript";
import {
  ArchetypeBadge,
  LifecycleBadge,
  OpenWeightsBadge,
} from "../components/SpecimenBadges";
import {
  UI_COPY,
  formatLifespanStamp,
  resolveLocale,
  t,
} from "../lib/i18n";
import { getErasPageDataFn } from "../lib/museum-server";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildGraphJsonLd,
  buildRouteHead,
} from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/eras")({
  loader: ({ params }) =>
    getErasPageDataFn({ data: { locale: resolveLocale(params.locale) } }),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const title =
      locale === "en"
        ? "Six-Chapter AI Chronology"
        : "AI 六章断代史时间长廊";
    const description =
      locale === "en"
        ? "Walk through six chapters of AI model evolution (2022–2026), from early GPT sparks and closed flagships to open-weight reasoning checkpoints and archived specimens."
        : "按时间纵览 2022–2026 现代 AI 模型的六章断代史，记录每个时代升空与谢幕的代表性权重纪念碑、技术拐点与可复现同题实测标本。";
    return buildRouteHead({
      locale,
      path: "/eras",
      title,
      description,
      keywords:
        locale === "en"
          ? [
              "AI model timeline",
              "LLM history 2022 2026",
              "AI evolution eras",
              "retired AI models chronology",
            ]
          : ["AI 模型发展史", "大模型断代史", "2022-2026 AI 演进时间线", "退役模型编年"],
      ogImagePath: `/og/eras-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: ErasChronologyPage,
});

function ErasChronologyPage() {
  const { locale } = Route.useParams();
  const { eras, modelSlugsByEra, exhibitsByEra, modelsBySlug, templatesBySlug } =
    Route.useLoaderData();
  const railRef = useRef<HTMLElement | null>(null);
  const chaptersRef = useRef<HTMLDivElement | null>(null);
  const [activeEraSlug, setActiveEraSlug] = useState<string | null>(null);

  // Sync active era anchor via native scroll-target-group (:target-current) or IntersectionObserver fallback.
  useEffect(() => {
    if (typeof window === "undefined" || eras.length === 0) {
      return;
    }

    const eraSlugs = new Set(eras.map((era) => era.slug));
    const hashSlug = window.location.hash.replace(/^#/, "");
    if (hashSlug && eraSlugs.has(hashSlug)) {
      setActiveEraSlug(hashSlug);
    }

    const supportsScrollTargetGroup =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("scroll-target-group", "auto");

    if (supportsScrollTargetGroup) {
      const syncFromTargetCurrent = () => {
        const currentLink =
          railRef.current?.querySelector<HTMLAnchorElement>(
            "a:target-current",
          );
        const slug = currentLink?.getAttribute("href")?.replace(/^#/, "");
        if (slug && eraSlugs.has(slug)) {
          setActiveEraSlug(slug);
        }
      };
      syncFromTargetCurrent();
      document.addEventListener("scrollend", syncFromTargetCurrent);
      return () => {
        document.removeEventListener("scrollend", syncFromTargetCurrent);
      };
    }

    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    const chapterElements = chaptersRef.current?.querySelectorAll<HTMLElement>(
      "section.era-chapter[id]",
    );
    if (!chapterElements || chapterElements.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const slug = entry.target.getAttribute("id");
            if (slug && eraSlugs.has(slug)) {
              setActiveEraSlug(slug);
            }
          }
        }
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: 0 },
    );

    chapterElements.forEach((section) => observer.observe(section));
    return () => {
      observer.disconnect();
    };
  }, [eras]);

  const pageTitle =
    locale === "en" ? "Six-Chapter AI Chronology" : "AI 六章断代史时间长廊";
  const pageDescription =
    locale === "en"
      ? "Walk through six chapters of AI model evolution (2022–2026), from early GPT sparks and closed flagships to open-weight reasoning checkpoints and archived specimens."
      : "按时间纵览 2022–2026 现代 AI 模型的六章断代史，记录每个时代升空与谢幕的代表性权重纪念碑、技术拐点与可复现同题实测标本。";
  const jsonLd = buildGraphJsonLd(
    buildCollectionPageJsonLd({
      locale,
      path: "/eras",
      name: pageTitle,
      description: pageDescription,
      ogImagePath: `/og/eras-${locale}.png`,
      itemCount: eras.length,
    }),
    buildBreadcrumbJsonLd(locale, [
      { name: t(UI_COPY.nav.hall, locale), path: "/" },
      { name: t(UI_COPY.nav.eras, locale), path: "/eras" },
    ]),
  );

  return (
    <div>
      <JsonLdScript id={`jsonld-eras-${locale}`} data={jsonLd} />
      <header style={{ marginBottom: "2.25rem" }}>
        <h1 className="display-title">{pageTitle}</h1>
        <p className="lead-copy">
          {locale === "en"
            ? "Every chapter captures the prevailing technical climate, the checkpoints that flared brightest, and the artifacts they left behind."
            : "每一章记录一段技术气候的转向、那一季最耀眼的模型烟花，以及它们留在同一批测试题上的亲笔标本。"}
        </p>
      </header>

      <div className="era-layout">
        <nav
          ref={railRef}
          className="era-rail"
          aria-label={locale === "en" ? "Era anchors" : "断代章节导航"}
        >
          {eras.map((era) => (
            <a
              key={era.slug}
              href={`#${era.slug}`}
              aria-current={activeEraSlug === era.slug ? "location" : undefined}
              onClick={() => setActiveEraSlug(era.slug)}
            >
              <div className="mono-stamp">
                {String(era.order).padStart(2, "0")} · {era.period}
              </div>
              <div style={{ marginTop: "0.15rem", color: "var(--ink)" }}>
                {t(era.title, locale)}
              </div>
            </a>
          ))}
        </nav>

        <div ref={chaptersRef}>
          {eras.map((era) => {
            const models = (modelSlugsByEra[era.slug] ?? [])
              .map((slug) => modelsBySlug[slug])
              .filter((item): item is NonNullable<typeof item> => Boolean(item));
            const eraExhibits = exhibitsByEra[era.slug] ?? [];

            return (
              <section
                key={era.slug}
                id={era.slug}
                className="era-chapter"
                tabIndex={-1}
              >
                <div className="mono-stamp">
                  {String(era.order).padStart(2, "0")} · {era.period}
                </div>
                <h2
                  className="section-title"
                  style={{ fontSize: "2rem", marginTop: "0.25rem" }}
                >
                  {t(era.title, locale)}
                </h2>
                <p
                  style={{
                    margin: "0.35rem 0 0",
                    fontFamily: "var(--font-serif)",
                    fontSize: "1.12rem",
                    color: "var(--accent)",
                  }}
                >
                  {t(era.subtitle, locale)}
                </p>
                <p className="lead-copy">{t(era.summary, locale)}</p>
                <p
                  style={{
                    marginTop: "0.85rem",
                    fontSize: "0.88rem",
                    color: "var(--ink-muted)",
                  }}
                >
                  <span>
                    {locale === "en" ? "Defining shift: " : "时代拐点："}
                  </span>
                  <span style={{ color: "var(--ink)" }}>
                    {t(era.definingShift, locale)}
                  </span>
                </p>

                {models.length > 0 ? (
                  <div className="grid-2" style={{ marginTop: "1.4rem" }}>
                    {models.map((model) => (
                      <Link
                        key={model.slug}
                        to="/{-$locale}/models/$modelSlug"
                        params={{ locale, modelSlug: model.slug }}
                        className="plate-card"
                      >
                        <div className="plate-card__body">
                          <div className="badge-row">
                            <LifecycleBadge
                              status={model.status}
                              locale={locale}
                            />
                            <ArchetypeBadge
                              archetype={model.archetype}
                              locale={locale}
                            />
                            <OpenWeightsBadge
                              openWeights={model.openWeights}
                              locale={locale}
                            />
                          </div>
                          <h3 className="plate-title">{model.name}</h3>
                          <span className="mono-stamp">
                            {model.providerName} ·{" "}
                            {formatLifespanStamp(
                              model.releasedAt,
                              model.retiredAt,
                              locale,
                            )}
                          </span>
                          <p
                            style={{
                              margin: 0,
                              fontSize: "0.86rem",
                              color: "var(--ink-muted)",
                            }}
                          >
                            {t(model.curatorEpitaph, locale)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : null}

                {eraExhibits.length > 0 ? (
                  <div style={{ marginTop: "1.5rem" }}>
                    <div
                      className="mono-stamp"
                      style={{ marginBottom: "0.75rem" }}
                    >
                      {locale === "en"
                        ? "Representative specimens from this chapter"
                        : "本断代代表展品"}
                    </div>
                    <div className="grid-2">
                      {eraExhibits.map((exhibit) => (
                        <ExhibitCard
                          key={exhibit.id}
                          exhibit={exhibit}
                          locale={locale}
                          model={modelsBySlug[exhibit.modelSlug]}
                          template={templatesBySlug[exhibit.templateSlug]}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      </div>

      <div style={{ marginTop: "1rem" }}>
        <Link
          to="/{-$locale}/compare"
          params={{ locale }}
          className="action-btn"
        >
          {t(UI_COPY.home.openCompare, locale)}
        </Link>
      </div>
    </div>
  );
}
