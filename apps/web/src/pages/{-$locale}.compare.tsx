/**
 * [INPUT]: 依赖 react、@tanstack/react-router、../components/ExhibitStageView、../components/JsonLdScript、../components/SpecimenBadges、../lib/i18n、../lib/museum-server、../lib/museum-types、../lib/template-shard-client 与 ../lib/seo
 * [OUTPUT]: 导出跨代同题双栏/三栏对决台路由 /{-$locale}/compare
 * [POS]: apps/web/src/pages 的横向对比展厅，支持精选对决预设一键切换、纯前端随机洗牌盲测模式、按需拉取 /data/templates/:slug.json 静态分片（含锁高骨架加载态）、一键复制永久分享链接确认反馈及正文内 CollectionPage+BreadcrumbList JSON-LD
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { resolveTemplateTier } from "@modelapse/domain";
import { useEffect, useMemo, useRef, useState } from "react";
import { ExhibitStageView } from "../components/ExhibitStageView";
import { JsonLdScript } from "../components/JsonLdScript";
import {
  LifecycleBadge,
  ProvenanceBadge,
  TemplateTierBadge,
  VerdictBadge,
  VersionBadge,
} from "../components/SpecimenBadges";
import {
  SITE_ORIGIN,
  UI_COPY,
  formatLifespanStamp,
  localizePath,
  resolveLocale,
  t,
} from "../lib/i18n";
import { getCompareBootstrapFn } from "../lib/museum-server";
import {
  COMPARE_PRESETS,
  filterAvailableComparePresets,
  selectCompareExhibits,
  shuffleBlindOrder,
  type StageExhibitDTO,
} from "../lib/museum-types";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildGraphJsonLd,
  buildRouteHead,
} from "../lib/seo";
import {
  fetchTemplateExhibits,
  getCachedTemplateExhibits,
  seedTemplateShardCache,
} from "../lib/template-shard-client";

interface CompareSearch {
  readonly template?: string | undefined;
  readonly models?: string | undefined;
}

export const Route = createFileRoute("/{-$locale}/compare")({
  validateSearch: (search: Record<string, unknown>): CompareSearch => ({
    template: typeof search.template === "string" ? search.template : undefined,
    models: typeof search.models === "string" ? search.models : undefined,
  }),
  loader: ({ params }) =>
    getCompareBootstrapFn({ data: { locale: resolveLocale(params.locale) } }),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const title =
      locale === "en"
        ? "Side-by-Side AI Model Comparison Arena"
        : "AI 模型跨代同题横评对决台";
    const description =
      locale === "en"
        ? "Compare 2–3 AI models across eras side by side on the same frozen prompt—with curated matchup presets, blind-test shuffling, and verifiable runnable specimens."
        : "在同一道冻结经典测试母版下并置对比两至三座跨代 AI 模型，支持精选对决预设、随机洗牌盲测模式与零外联可运行标本的实时横评检验。";
    return buildRouteHead({
      locale,
      path: "/compare",
      title,
      description,
      keywords:
        locale === "en"
          ? [
              "AI model comparison",
              "LLM blind test",
              "Pelican SVG comparison",
              "retired vs active LLM",
            ]
          : ["AI 模型横向对比", "大模型同题盲测", "退役模型与新代旗舰实测"],
      ogImagePath: `/og/compare-${locale}.png`,
      ogImageAlt: `${title} · Modelapse`,
    });
  },
  component: CompareStagePage,
});

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy fallback.
    }
  }
  if (typeof document === "undefined") {
    return false;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  return ok;
}

function LinkIcon() {
  return (
    <svg width={15} height={15} viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M6.75 9.25l2.5-2.5M5.5 11.25l-1.25 1.25a2.12 2.12 0 1 1-3-3L2.5 8.25M10.5 4.75l1.25-1.25a2.12 2.12 0 1 1 3 3L13.5 7.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width={15} height={15} viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M3.25 8.5L6.5 11.75L12.75 4.75" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CompareStagePage() {
  const { locale } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const {
    templates,
    modelsBySlug,
    templateModelIndex,
    initialTemplateSlug,
    initialExhibits,
  } = Route.useLoaderData();

  const [exhibitsByTemplate, setExhibitsByTemplate] = useState<
    Readonly<Record<string, readonly StageExhibitDTO[]>>
  >(() =>
    initialTemplateSlug
      ? { [initialTemplateSlug]: initialExhibits }
      : {},
  );
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [blindOrder, setBlindOrder] = useState<readonly string[] | null>(null);
  const [blindRevealed, setBlindRevealed] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (initialTemplateSlug && initialExhibits.length > 0) {
      seedTemplateShardCache(initialTemplateSlug, initialExhibits);
      setExhibitsByTemplate((prev) => ({
        ...prev,
        [initialTemplateSlug]: initialExhibits,
      }));
    }
  }, [initialTemplateSlug, initialExhibits]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const template =
    templates.find((item) => item.slug === search.template) ??
    templates.find((item) => item.slug === initialTemplateSlug) ??
    templates[0] ??
    null;

  const activeTemplateSlug = template?.slug ?? "";

  useEffect(() => {
    if (!activeTemplateSlug || exhibitsByTemplate[activeTemplateSlug]) {
      return;
    }

    const cached = getCachedTemplateExhibits(activeTemplateSlug);
    if (cached) {
      setExhibitsByTemplate((prev) => ({
        ...prev,
        [activeTemplateSlug]: cached,
      }));
      return;
    }

    let cancelled = false;
    setLoadingSlug(activeTemplateSlug);
    void fetchTemplateExhibits(activeTemplateSlug, modelsBySlug)
      .then((loaded) => {
        if (cancelled) {
          return;
        }
        setExhibitsByTemplate((prev) => ({
          ...prev,
          [activeTemplateSlug]: loaded,
        }));
      })
      .catch(() => {
        if (!cancelled) {
          setExhibitsByTemplate((prev) => ({
            ...prev,
            [activeTemplateSlug]: [],
          }));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingSlug((current) =>
            current === activeTemplateSlug ? null : current,
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeTemplateSlug, exhibitsByTemplate, modelsBySlug]);

  const requestedModels = useMemo(
    () =>
      search.models
        ? search.models
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : undefined,
    [search.models],
  );

  const availableExhibits = exhibitsByTemplate[activeTemplateSlug] ?? [];
  const isLoadingShard =
    loadingSlug === activeTemplateSlug && availableExhibits.length === 0;
  const selectedExhibits = useMemo(
    () => selectCompareExhibits(availableExhibits, requestedModels),
    [availableExhibits, requestedModels],
  );
  const selectedModelSlugs = selectedExhibits.map((item) => item.modelSlug);

  useEffect(() => {
    setBlindOrder(null);
    setBlindRevealed(false);
  }, [activeTemplateSlug, search.models]);

  const isBlindActive = blindOrder !== null && selectedExhibits.length >= 2;
  const isMasking = isBlindActive && !blindRevealed;

  const displayedExhibits = useMemo(() => {
    if (!isBlindActive || !blindOrder) {
      return selectedExhibits;
    }
    const byId = new Map(selectedExhibits.map((item) => [item.id, item]));
    const ordered = blindOrder
      .map((id) => byId.get(id))
      .filter((item): item is StageExhibitDTO => item !== undefined);
    return ordered.length === selectedExhibits.length
      ? ordered
      : selectedExhibits;
  }, [blindOrder, isBlindActive, selectedExhibits]);

  function startBlindMode() {
    if (selectedExhibits.length < 2) {
      return;
    }
    const ids = selectedExhibits.map((item) => item.id);
    setBlindOrder(shuffleBlindOrder(ids));
    setBlindRevealed(false);
  }

  function exitBlindMode() {
    setBlindOrder(null);
    setBlindRevealed(false);
  }

  const availablePresets = useMemo(
    () => filterAvailableComparePresets(COMPARE_PRESETS, templateModelIndex),
    [templateModelIndex],
  );

  function selectTemplate(templateSlug: string) {
    void navigate({
      search: { template: templateSlug, models: undefined },
    });
  }

  function applyPreset(templateSlug: string, modelSlugs: readonly string[]) {
    void navigate({
      search: { template: templateSlug, models: modelSlugs.join(",") },
    });
  }

  function toggleModel(modelSlug: string) {
    if (!template) {
      return;
    }
    const exists = selectedModelSlugs.includes(modelSlug);
    let next: string[];
    if (exists) {
      if (selectedModelSlugs.length <= 1) {
        return;
      }
      next = selectedModelSlugs.filter((slug) => slug !== modelSlug);
    } else if (selectedModelSlugs.length >= 3) {
      next = [...selectedModelSlugs.slice(1), modelSlug];
    } else {
      next = [...selectedModelSlugs, modelSlug];
    }
    void navigate({
      search: { template: template.slug, models: next.join(",") },
    });
  }

  async function handleCopyPermalink() {
    if (!template) {
      return;
    }
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : SITE_ORIGIN;
    const params = new URLSearchParams();
    params.set("template", template.slug);
    const activeModels =
      selectedModelSlugs.length > 0 ? selectedModelSlugs : requestedModels;
    if (activeModels && activeModels.length > 0) {
      params.set("models", activeModels.join(","));
    }
    const permalink = `${origin}${localizePath("/compare", locale)}?${params.toString()}`;
    const ok = await copyTextToClipboard(permalink);
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    }
  }

  const gridClass =
    selectedExhibits.length >= 3
      ? "compare-grid compare-grid--3"
      : "compare-grid compare-grid--2";

  const compareJsonLd = buildGraphJsonLd(
    buildCollectionPageJsonLd({
      locale,
      path: "/compare",
      name: t(UI_COPY.compare.title, locale),
      description: t(UI_COPY.compare.lead, locale),
      ogImagePath: `/og/compare-${locale}.png`,
      itemCount: templates.length,
    }),
    buildBreadcrumbJsonLd(locale, [
      { name: t(UI_COPY.nav.hall, locale), path: "/" },
      { name: t(UI_COPY.nav.compare, locale), path: "/compare" },
    ]),
  );

  const coreTemplates = useMemo(
    () => templates.filter((tpl) => resolveTemplateTier(tpl) === "core"),
    [templates],
  );
  const frontierTemplates = useMemo(
    () => templates.filter((tpl) => resolveTemplateTier(tpl) === "frontier"),
    [templates],
  );
  const activeTier = template ? resolveTemplateTier(template) : "core";
  const allowSandboxScripts =
    template?.runtimePolicy !== "html-static-no-network";

  return (
    <div>
      <JsonLdScript id={`jsonld-compare-${locale}`} data={compareJsonLd} />
      <header>
        <h1 className="display-title">{t(UI_COPY.compare.title, locale)}</h1>
        <p className="lead-copy">{t(UI_COPY.compare.lead, locale)}</p>
      </header>

      <section
        className="filter-bar"
        style={{ flexDirection: "column", alignItems: "stretch" }}
      >
        {availablePresets.length > 0 && !isMasking ? (
          <div
            style={{
              paddingBottom: "0.95rem",
              borderBottom: "1px solid var(--border)",
            }}
          >
            <div className="mono-stamp" style={{ marginBottom: "0.55rem" }}>
              {t(UI_COPY.compare.presetsLabel, locale)}
            </div>
            <div className="preset-strip" role="group">
              {availablePresets.map((preset) => {
                const isActive =
                  activeTemplateSlug === preset.templateSlug &&
                  selectedModelSlugs.length === preset.modelSlugs.length &&
                  preset.modelSlugs.every((slug) =>
                    selectedModelSlugs.includes(slug),
                  );
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className="preset-pill"
                    aria-pressed={isActive}
                    onClick={() =>
                      applyPreset(preset.templateSlug, preset.modelSlugs)
                    }
                  >
                    <span className="preset-pill__title">
                      {t(preset.label, locale)}
                    </span>
                    <span className="preset-pill__meta">
                      {t(preset.summary, locale)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="compare-tier-groups">
          {(
            [
              [UI_COPY.templates.coreGroupLabel, coreTemplates],
              ...(frontierTemplates.length > 0
                ? [[UI_COPY.templates.frontierGroupLabel, frontierTemplates] as const]
                : []),
            ] as const
          ).map(([labelCopy, list]) => (
            <div key={labelCopy.en}>
              <div className="mono-stamp" style={{ marginBottom: "0.45rem" }}>
                {t(labelCopy, locale)}
              </div>
              <div className="stage-tabs">
                {list.map((tpl) => (
                  <button
                    key={tpl.slug}
                    type="button"
                    className="tab-btn"
                    aria-pressed={template?.slug === tpl.slug}
                    onClick={() => selectTemplate(tpl.slug)}
                  >
                    {t(tpl.title, locale)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {template && availableExhibits.length > 0 ? (
          <div
            style={{
              paddingTop: "0.85rem",
              borderTop: "1px solid var(--border)",
            }}
          >
            {isMasking ? (
              <div className="compare-blind-bar" role="status">
                <p className="compare-blind-bar__copy">
                  {t(UI_COPY.compare.blindActiveBanner, locale)}
                </p>
                <div className="compare-blind-bar__actions">
                  <button
                    type="button"
                    className="action-btn"
                    onClick={() => setBlindRevealed(true)}
                  >
                    <span>{t(UI_COPY.compare.blindReveal, locale)}</span>
                  </button>
                  <button
                    type="button"
                    className="action-btn action-btn--subtle"
                    onClick={exitBlindMode}
                  >
                    <span>{t(UI_COPY.compare.blindExit, locale)}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {isBlindActive && blindRevealed ? (
                  <div className="compare-blind-bar is-revealed" role="status">
                    <p className="compare-blind-bar__copy">
                      {t(UI_COPY.compare.blindRevealedBanner, locale)}
                    </p>
                    <div className="compare-blind-bar__actions">
                      <button
                        type="button"
                        className="action-btn"
                        onClick={startBlindMode}
                      >
                        <span>{t(UI_COPY.compare.blindReshuffle, locale)}</span>
                      </button>
                      <button
                        type="button"
                        className="action-btn action-btn--subtle"
                        onClick={exitBlindMode}
                      >
                        <span>{t(UI_COPY.compare.blindExit, locale)}</span>
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="mono-stamp" style={{ marginBottom: "0.5rem" }}>
                  {t(UI_COPY.compare.selectModels, locale)}
                </div>
                <div className="timeline-nodes">
                  {availableExhibits.map((exhibit) => {
                    const model = modelsBySlug[exhibit.modelSlug];
                    const isSelected = selectedModelSlugs.includes(
                      exhibit.modelSlug,
                    );
                    const year = (model?.releasedAt ?? exhibit.capturedAt).slice(
                      0,
                      4,
                    );
                    return (
                      <button
                        key={exhibit.id}
                        type="button"
                        className={`node-pill ${isSelected ? "is-active" : ""}`}
                        aria-pressed={isSelected}
                        onClick={() => toggleModel(exhibit.modelSlug)}
                      >
                        <span className="node-year">{year}</span>
                        <span>{model ? model.name : exhibit.modelSlug}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="compare-actions-row">
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.82rem",
                      color: "var(--ink-muted)",
                    }}
                  >
                    {t(UI_COPY.compare.autoPairNote, locale)}
                  </p>
                  <div className="compare-actions-row__buttons">
                    {selectedExhibits.length >= 2 ? (
                      <button
                        type="button"
                        className="action-btn action-btn--subtle"
                        aria-pressed={isBlindActive}
                        onClick={startBlindMode}
                      >
                        <span>{t(UI_COPY.compare.blindStart, locale)}</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className={`action-btn ${copied ? "action-btn--confirmed" : ""}`}
                      onClick={() => {
                        void handleCopyPermalink();
                      }}
                    >
                      {copied ? <CheckIcon /> : <LinkIcon />}
                      <span>
                        {copied
                          ? t(UI_COPY.compare.permalinkCopied, locale)
                          : t(UI_COPY.compare.copyPermalink, locale)}
                      </span>
                    </button>
                  </div>
                  <span className="sr-only" role="status" aria-live="polite">
                    {copied ? t(UI_COPY.compare.permalinkCopied, locale) : ""}
                  </span>
                </div>
              </>
            )}
          </div>
        ) : null}
      </section>

      {template ? (
        <section className="prompt-plate">
          <div className="badge-row" style={{ justifyContent: "space-between" }}>
            <span className="plate-title">{t(template.title, locale)}</span>
            <div className="badge-row">
              <TemplateTierBadge
                tier={activeTier}
                baselineEra={template.baselineEra}
                locale={locale}
              />
              <VersionBadge version={template.version} />
            </div>
          </div>
          <pre tabIndex={0} role="region" aria-label={t(template.title, locale)}>
            <code>{template.prompt}</code>
          </pre>
          {activeTier === "frontier" ? (
            <p className="frontier-scope-note">
              {t(UI_COPY.templates.frontierScopeBanner, locale)}
            </p>
          ) : null}
        </section>
      ) : null}

      {isLoadingShard ? (
        <section
          className="compare-grid compare-grid--2"
          aria-busy="true"
          aria-label={t(UI_COPY.compare.loadingShard, locale)}
        >
          {[0, 1].map((slot) => (
            <article key={slot} className="plate-card compare-skeleton-card">
              <div className="compare-skeleton-card__head">
                <div
                  className="archival-skeleton-box compare-skeleton-card__title"
                  aria-hidden="true"
                />
                <div
                  className="archival-skeleton-box compare-skeleton-card__meta"
                  aria-hidden="true"
                />
              </div>
              <div
                className="archival-skeleton-box compare-skeleton-card__stage"
                aria-hidden="true"
              />
              <div className="plate-card__body">
                {slot === 0 ? (
                  <span className="mono-stamp" role="status">
                    {t(UI_COPY.compare.loadingShard, locale)}
                  </span>
                ) : (
                  <div
                    className="archival-skeleton-box stage-skeleton__line stage-skeleton__line--short"
                    aria-hidden="true"
                  />
                )}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <>
          <section
            className={gridClass}
            aria-label={
              locale === "en" ? "Side-by-side specimens" : "同题并置标本"
            }
          >
            {displayedExhibits.map((exhibit, idx) => {
              const model = modelsBySlug[exhibit.modelSlug];
              const slotLetter = String.fromCharCode(65 + idx);
              const slotLabel = `${t(UI_COPY.compare.blindSpecimenLabel, locale)} ${slotLetter}`;

              return (
                <article
                  key={exhibit.id}
                  className={`plate-card ${isMasking ? "compare-blind-card" : ""}`}
                >
                  <div className="compare-card__head">
                    {isMasking ? (
                      <>
                        <div className="badge-row">
                          <span className="badge badge--mono badge--amber">
                            {slotLabel}
                          </span>
                        </div>
                        <h2 className="section-title compare-card__title">
                          {slotLabel}
                        </h2>
                        <div className="mono-stamp">
                          {t(UI_COPY.compare.blindSealedStamp, locale)}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="badge-row">
                          {isBlindActive ? (
                            <span className="badge badge--mono badge--amber">
                              {slotLabel}
                            </span>
                          ) : null}
                          {model ? (
                            <LifecycleBadge
                              status={model.status}
                              locale={locale}
                            />
                          ) : null}
                          <VerdictBadge
                            verdict={exhibit.verdict}
                            locale={locale}
                          />
                          <ProvenanceBadge
                            tier={exhibit.provenanceTier}
                            evidenceLevel={exhibit.evidenceLevel}
                            locale={locale}
                          />
                        </div>
                        <h2 className="section-title compare-card__title">
                          {model ? (
                            <Link
                              to="/{-$locale}/models/$modelSlug"
                              params={{ locale, modelSlug: model.slug }}
                            >
                              <span translate="no">{model.name}</span>
                            </Link>
                          ) : (
                            <span translate="no">{exhibit.modelSlug}</span>
                          )}
                        </h2>
                        {model ? (
                          <div className="mono-stamp">
                            <span translate="no">{model.providerName}</span>
                            {" · "}
                            <span>
                              {formatLifespanStamp(
                                model.releasedAt,
                                model.retiredAt,
                                locale,
                              )}
                            </span>
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>

                  <ExhibitStageView
                    exhibit={exhibit}
                    locale={locale}
                    size="default"
                    autoLaunchSandbox={exhibit.renderMode === "html_sandbox"}
                    allowSandboxScripts={allowSandboxScripts}
                    blindLabel={isMasking ? slotLabel : undefined}
                  />

                  {isMasking ? (
                    <div className="plate-card__footer">
                      <span className="mono-stamp">
                        {t(UI_COPY.compare.blindSealedStamp, locale)}
                      </span>
                      <span className="mono-stamp" translate="no">
                        {slotLetter}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="plate-card__body">
                        <p className="compare-card__exhibit-title">
                          {t(exhibit.title, locale)}
                        </p>
                        <p className="compare-card__exhibit-note">
                          {t(exhibit.curatorNote, locale)}
                        </p>
                      </div>

                      <div className="plate-card__footer">
                        <Link
                          to="/{-$locale}/exhibits/$exhibitId"
                          params={{ locale, exhibitId: exhibit.id }}
                          className="text-link"
                        >
                          {t(UI_COPY.stage.inspectExhibit, locale)}
                        </Link>
                        <span className="mono-stamp">
                          {exhibit.proof.payloadSha256.slice(0, 10)}
                        </span>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </section>

          {isMasking ? (
            <div className="compare-blind-reveal-bar">
              <button
                type="button"
                className="action-btn"
                onClick={() => setBlindRevealed(true)}
              >
                <span>{t(UI_COPY.compare.blindReveal, locale)}</span>
              </button>
              <button
                type="button"
                className="action-btn action-btn--subtle"
                onClick={startBlindMode}
              >
                <span>{t(UI_COPY.compare.blindReshuffle, locale)}</span>
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
