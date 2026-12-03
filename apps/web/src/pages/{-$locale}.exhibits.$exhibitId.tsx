/**
 * [INPUT]: 依赖 @tanstack/react-router、../components/BreadcrumbNav、../components/ExhibitStageView、../components/JsonLdScript、../components/ProofDrawer、../components/SpecimenBadges、../lib/i18n、../lib/museum-server 与 ../lib/seo
 * [OUTPUT]: 导出单件展品沉浸鉴赏页路由 /{-$locale}/exhibits/$exhibitId（含可见面包屑与语义化 h2 章节标题）
 * [POS]: apps/web/src/pages 的展品细节鉴赏台，通过 createServerFn 按展品 ID 加载单件标本与存证信息，在正文内注入 CreativeWork+BreadcrumbList JSON-LD 并复用对应模型 PNG OG 海报
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { resolveTemplateTier } from "@modelapse/domain";
import { BreadcrumbNav } from "../components/BreadcrumbNav";
import { ExhibitStageView } from "../components/ExhibitStageView";
import { JsonLdScript } from "../components/JsonLdScript";
import { ProofDrawer } from "../components/ProofDrawer";
import {
  LifecycleBadge,
  ProvenanceBadge,
  TemplateTierBadge,
  VerdictBadge,
  VersionBadge,
} from "../components/SpecimenBadges";
import {
  UI_COPY,
  formatDateDot,
  formatLifespanStamp,
  resolveLocale,
  t,
} from "../lib/i18n";
import { getExhibitDetailDataFn } from "../lib/museum-server";
import {
  NOINDEX_ROBOTS,
  buildBreadcrumbJsonLd,
  buildExhibitJsonLd,
  buildGraphJsonLd,
  buildRouteHead,
  truncateSeoText,
} from "../lib/seo";

export const Route = createFileRoute("/{-$locale}/exhibits/$exhibitId")({
  loader: async ({ params }) => {
    const data = await getExhibitDetailDataFn({
      data: {
        exhibitId: params.exhibitId,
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
    const exhibit = loaderData?.exhibit;
    if (!exhibit) {
      return buildRouteHead({
        locale,
        path: `/exhibits/${params.exhibitId}`,
        title: t(UI_COPY.notFound.title, locale),
        description: t(UI_COPY.notFound.body, locale),
        ogImagePath: `/og/home-${locale}.png`,
        robots: NOINDEX_ROBOTS,
      });
    }
    const model = loaderData.model;
    const template = loaderData.template;
    const modelLabel = model?.name ?? exhibit.modelSlug;
    const templateLabel = template
      ? t(template.title, locale)
      : exhibit.templateSlug;
    const title =
      locale === "en"
        ? (() => {
            const full = `${modelLabel}: ${templateLabel}`;
            if (full.length <= 64) return full;
            const tplBudget = Math.max(18, 64 - modelLabel.length - 2);
            return `${modelLabel}: ${truncateSeoText(templateLabel, tplBudget)}`;
          })()
        : (() => {
            const full = `${modelLabel} 实测「${templateLabel}」`;
            if (full.length <= 58) return full;
            const compact = `${modelLabel} · ${templateLabel}`;
            if (compact.length <= 58) return compact;
            const tplBudget = Math.max(12, 58 - modelLabel.length - 3);
            return `${modelLabel} · ${truncateSeoText(templateLabel, tplBudget)}`;
          })();
    const rawNote = t(exhibit.curatorNote, locale).trim();
    const enrichedNote =
      rawNote.length < 55
        ? locale === "en"
          ? `${modelLabel} specimen for ${templateLabel} (${formatDateDot(exhibit.capturedAt)}): ${rawNote}`
          : `${modelLabel} 在「${templateLabel}」母版下的封存实测标本（${formatDateDot(exhibit.capturedAt)}）：${rawNote}`
        : rawNote;
    const description = truncateSeoText(
      enrichedNote,
      locale === "en" ? 165 : 135,
    );
    const keywords = [
      modelLabel,
      templateLabel,
      exhibit.id,
      model?.checkpointId ?? "",
    ].filter(Boolean);
    return buildRouteHead({
      locale,
      path: `/exhibits/${exhibit.id}`,
      title,
      description,
      keywords,
      ogImagePath: `/og/models/${exhibit.modelSlug}-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: ExhibitDetailPage,
});

function ExhibitDetailPage() {
  const { locale } = Route.useParams();
  const { exhibit, model, template, sourceArchive } = Route.useLoaderData();
  const ogImagePath = `/og/models/${exhibit.modelSlug}-${locale}.png`;
  const exhibitJsonLd = buildGraphJsonLd(
    buildExhibitJsonLd({
      locale,
      id: exhibit.id,
      title: t(exhibit.title, locale),
      description: t(exhibit.curatorNote, locale),
      capturedAt: exhibit.capturedAt,
      modelName: model?.name ?? exhibit.modelSlug,
      modelSlug: exhibit.modelSlug,
      providerName: model?.provider.name ?? null,
      templateTitle: template ? t(template.title, locale) : null,
      templateSlug: exhibit.templateSlug,
      templateDescription: template ? t(template.curatorialNote, locale) : null,
      templateOriginAuthor: template?.origin.author ?? null,
      sha256: exhibit.proof.payloadSha256,
      ogImagePath,
    }),
    buildBreadcrumbJsonLd(locale, [
      { name: t(UI_COPY.nav.hall, locale), path: "/" },
      {
        name: model?.name ?? exhibit.modelSlug,
        path: `/models/${exhibit.modelSlug}`,
      },
      { name: t(exhibit.title, locale), path: `/exhibits/${exhibit.id}` },
    ]),
  );

  return (
    <div key={exhibit.id}>
      <JsonLdScript
        id={`jsonld-exhibit-${exhibit.id}-${locale}`}
        data={exhibitJsonLd}
      />
      <BreadcrumbNav
        locale={locale}
        items={[
          { label: t(UI_COPY.nav.hall, locale), to: "/{-$locale}" },
          ...(model
            ? [
                {
                  label: model.name,
                  to: "/{-$locale}/models/$modelSlug" as const,
                  params: { modelSlug: model.slug },
                },
              ]
            : [
                {
                  label: t(UI_COPY.nav.models, locale),
                  to: "/{-$locale}/models" as const,
                },
              ]),
          {
            label: t(exhibit.title, locale),
            to: "/{-$locale}/exhibits/$exhibitId",
            params: { exhibitId: exhibit.id },
          },
        ]}
      />
      <header style={{ marginBottom: "1.5rem" }}>
        <div className="badge-row">
          <VerdictBadge verdict={exhibit.verdict} locale={locale} />
          <ProvenanceBadge
            tier={exhibit.provenanceTier}
            evidenceLevel={exhibit.evidenceLevel}
            locale={locale}
          />
          {model ? (
            <LifecycleBadge status={model.status} locale={locale} />
          ) : null}
          {template ? (
            <TemplateTierBadge
              tier={resolveTemplateTier(template)}
              baselineEra={template.baselineEra}
              locale={locale}
            />
          ) : null}
          {template ? <VersionBadge version={template.version} /> : null}
        </div>

        <h1
          className="display-title display-title--exhibit"
          style={{ marginTop: "0.7rem" }}
        >
          {t(exhibit.title, locale)}
        </h1>

        <div
          className="mono-stamp"
          style={{
            marginTop: "0.55rem",
            display: "flex",
            flexWrap: "wrap",
            gap: "0.65rem 1.25rem",
          }}
        >
          {model ? (
            <Link
              to="/{-$locale}/models/$modelSlug"
              params={{ locale, modelSlug: model.slug }}
              className="text-link"
            >
              {model.name} ({model.provider.name})
            </Link>
          ) : null}
          {model ? (
            <span>
              {formatLifespanStamp(model.releasedAt, model.retiredAt, locale)}
            </span>
          ) : null}
          <span>
            {locale === "en" ? "Sealed" : "封存于"}{" "}
            {formatDateDot(exhibit.capturedAt)}
          </span>
        </div>
      </header>

      <ExhibitStageView
        exhibit={exhibit}
        locale={locale}
        size="tall"
        autoLaunchSandbox={exhibit.renderMode === "html_sandbox"}
        allowSandboxScripts={
          template?.runtimePolicy !== "html-static-no-network"
        }
        imagePriority="high"
      />

      <section className="plate-card" style={{ marginTop: "1.5rem" }}>
        <div className="plate-card__body">
          <h2
            className="section-title"
            style={{ fontSize: "1.35rem", margin: 0 }}
          >
            {locale === "en" ? "Curatorial Commentary" : "策展人评注"}
          </h2>
          <p style={{ margin: 0, fontSize: "1rem", lineHeight: 1.75 }}>
            {t(exhibit.curatorNote, locale)}
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.75rem 1.25rem",
              marginTop: "0.5rem",
            }}
          >
            {model ? (
              <Link
                to="/{-$locale}/models/$modelSlug"
                params={{ locale, modelSlug: model.slug }}
                className="text-link"
              >
                {t(UI_COPY.stage.inspectMonument, locale)}
              </Link>
            ) : null}
            {template ? (
              <Link
                to="/{-$locale}/templates/$templateSlug"
                params={{ locale, templateSlug: template.slug }}
                className="text-link"
              >
                {t(template.title, locale)}
              </Link>
            ) : null}
            {template && model ? (
              <Link
                to="/{-$locale}/compare"
                params={{ locale }}
                search={{ template: template.slug, models: model.slug }}
                className="text-link"
              >
                {t(UI_COPY.stage.compareTemplate, locale)}
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <ProofDrawer
        exhibit={exhibit}
        template={template}
        locale={locale}
        sourceArchive={sourceArchive}
      />
    </div>
  );
}
