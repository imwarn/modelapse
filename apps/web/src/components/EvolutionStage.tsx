/**
 * [INPUT]: 依赖 react、@tanstack/react-router 的 Link、@modelapse/domain 类型，依赖 ./ExhibitStageView、./SpecimenBadges、../lib/i18n、../lib/museum-types 与 ../lib/template-shard-client
 * [OUTPUT]: 导出 EvolutionStage“一题观四年”交互式演化时间轴主舞台组件
 * [POS]: apps/web/src/components 的镇馆之宝交互舞台，首屏直接使用路由 loader 传入的初始母版展品，切换其他母版时按需拉取静态 JSON 分片
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link } from "@tanstack/react-router";
import type { Locale, MuseumExhibit } from "@modelapse/domain";
import { useEffect, useId, useState, type CSSProperties } from "react";
import { UI_COPY, formatLifespanStamp, t } from "../lib/i18n";
import type { ModelBrief, TemplateBrief } from "../lib/museum-types";
import {
  fetchTemplateExhibits,
  getCachedTemplateExhibits,
  seedTemplateShardCache,
} from "../lib/template-shard-client";
import { ExhibitStageView } from "./ExhibitStageView";
import {
  LifecycleBadge,
  ProvenanceBadge,
  VerdictBadge,
  VersionBadge,
} from "./SpecimenBadges";

export interface EvolutionStageProps {
  readonly locale: Locale;
  readonly templates: readonly TemplateBrief[];
  readonly initialTemplateSlug: string;
  readonly initialExhibits: readonly MuseumExhibit[];
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly lockedTemplateSlug?: string;
}

export function EvolutionStage({
  locale,
  templates,
  initialTemplateSlug,
  initialExhibits,
  modelsBySlug,
  lockedTemplateSlug,
}: EvolutionStageProps) {
  const sliderId = useId();

  const [selectedTemplateSlug, setSelectedTemplateSlug] = useState<string>(
    lockedTemplateSlug ?? initialTemplateSlug ?? templates[0]?.slug ?? "",
  );
  const [exhibitsByTemplate, setExhibitsByTemplate] = useState<
    Readonly<Record<string, readonly MuseumExhibit[]>>
  >(() =>
    initialTemplateSlug
      ? { [initialTemplateSlug]: initialExhibits }
      : {},
  );
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);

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
    if (lockedTemplateSlug) {
      setSelectedTemplateSlug(lockedTemplateSlug);
    }
  }, [lockedTemplateSlug]);

  const activeTemplate =
    templates.find((tpl) => tpl.slug === selectedTemplateSlug) ??
    templates[0] ??
    null;

  const activeSlug = activeTemplate?.slug ?? "";
  const exhibits = exhibitsByTemplate[activeSlug] ?? [];

  useEffect(() => {
    setActiveIndex(0);
  }, [activeSlug]);

  useEffect(() => {
    if (!activeSlug || exhibitsByTemplate[activeSlug]) {
      return;
    }

    const cached = getCachedTemplateExhibits(activeSlug);
    if (cached) {
      setExhibitsByTemplate((prev) => ({ ...prev, [activeSlug]: cached }));
      return;
    }

    let cancelled = false;
    setLoadingSlug(activeSlug);
    void fetchTemplateExhibits(activeSlug, modelsBySlug)
      .then((loaded) => {
        if (cancelled) {
          return;
        }
        setExhibitsByTemplate((prev) => ({ ...prev, [activeSlug]: loaded }));
      })
      .catch(() => {
        if (!cancelled) {
          setExhibitsByTemplate((prev) => ({ ...prev, [activeSlug]: [] }));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingSlug((current) => (current === activeSlug ? null : current));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeSlug, exhibitsByTemplate, modelsBySlug]);

  if (!activeTemplate) {
    return null;
  }

  const isLoading = loadingSlug === activeSlug && exhibits.length === 0;
  if (!isLoading && exhibits.length === 0) {
    return null;
  }

  const clampedIndex = Math.min(activeIndex, Math.max(0, exhibits.length - 1));
  const currentExhibit = exhibits[clampedIndex] ?? null;
  const currentModel = currentExhibit
    ? (modelsBySlug[currentExhibit.modelSlug] ?? null)
    : null;
  const maxIndex = Math.max(0, exhibits.length - 1);
  const progressPercent =
    maxIndex > 0 ? Math.round((clampedIndex / maxIndex) * 100) : 100;

  return (
    <section
      className="evolution-stage"
      aria-label={t(UI_COPY.home.stageTitle, locale)}
    >
      <div className="stage-toolbar">
        <div>
          <h2 className="section-title" style={{ fontSize: "1.45rem" }}>
            {lockedTemplateSlug
              ? t(activeTemplate.title, locale)
              : t(UI_COPY.home.stageTitle, locale)}
          </h2>
          <p
            style={{
              margin: "0.2rem 0 0",
              fontSize: "0.86rem",
              color: "var(--ink-muted)",
            }}
          >
            {t(UI_COPY.home.stageHint, locale)}
          </p>
        </div>

        {!lockedTemplateSlug && templates.length > 1 ? (
          <div className="stage-tabs" role="group">
            {templates.map((tpl) => (
              <button
                key={tpl.slug}
                type="button"
                className="tab-btn"
                aria-pressed={tpl.slug === activeTemplate.slug}
                onClick={() => setSelectedTemplateSlug(tpl.slug)}
              >
                {t(tpl.title, locale)}
              </button>
            ))}
          </div>
        ) : (
          <VersionBadge version={activeTemplate.version} />
        )}
      </div>

      {isLoading || !currentExhibit ? (
        <div
          style={{
            padding: "3rem 1.5rem",
            textAlign: "center",
            color: "var(--ink-muted)",
          }}
        >
          <span className="mono-stamp">
            {t(UI_COPY.compare.loadingShard, locale)}
          </span>
        </div>
      ) : (
        <>
          <div className="stage-body">
            <div className="stage-canvas-col">
              <ExhibitStageView
                exhibit={currentExhibit}
                locale={locale}
                size="default"
                autoLaunchSandbox={currentExhibit.renderMode === "html_sandbox"}
              />
              <p
                style={{
                  margin: 0,
                  fontSize: "0.86rem",
                  color: "var(--ink-muted)",
                }}
              >
                {t(activeTemplate.watchFor, locale)}
              </p>
            </div>

            <aside className="stage-plaque-col">
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.85rem",
                }}
              >
                <div className="badge-row">
                  {currentModel ? (
                    <LifecycleBadge
                      status={currentModel.status}
                      locale={locale}
                    />
                  ) : null}
                  <VerdictBadge
                    verdict={currentExhibit.verdict}
                    locale={locale}
                  />
                  <ProvenanceBadge
                    tier={currentExhibit.provenanceTier}
                    evidenceLevel={currentExhibit.evidenceLevel}
                    locale={locale}
                  />
                </div>

                <div>
                  <h3
                    className="section-title"
                    style={{ fontSize: "1.75rem" }}
                    translate="no"
                  >
                    <span>
                      {currentModel ? currentModel.name : currentExhibit.modelSlug}
                    </span>
                  </h3>
                  {currentModel ? (
                    <div
                      className="mono-stamp"
                      style={{ marginTop: "0.25rem" }}
                    >
                      <span translate="no">{currentModel.providerName}</span>
                      {" · "}
                      <span>
                        {formatLifespanStamp(
                          currentModel.releasedAt,
                          currentModel.retiredAt,
                          locale,
                        )}
                      </span>
                    </div>
                  ) : null}
                </div>

                <p style={{ margin: 0, fontWeight: 500, fontSize: "0.95rem" }}>
                  {t(currentExhibit.title, locale)}
                </p>

                <p
                  style={{
                    margin: 0,
                    fontSize: "0.9rem",
                    color: "var(--ink-muted)",
                  }}
                >
                  {t(currentExhibit.curatorNote, locale)}
                </p>

                {currentModel ? (
                  <blockquote className="epitaph-quote">
                    {t(currentModel.curatorEpitaph, locale)}
                  </blockquote>
                ) : null}
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "0.65rem 1.15rem",
                  paddingTop: "0.9rem",
                  borderTop: "1px solid var(--border)",
                }}
              >
                {currentModel ? (
                  <Link
                    to="/{-$locale}/models/$modelSlug"
                    params={{ locale, modelSlug: currentModel.slug }}
                    className="text-link"
                  >
                    {t(UI_COPY.stage.inspectMonument, locale)}
                  </Link>
                ) : null}
                <Link
                  to="/{-$locale}/exhibits/$exhibitId"
                  params={{ locale, exhibitId: currentExhibit.id }}
                  className="text-link"
                >
                  {t(UI_COPY.stage.inspectExhibit, locale)}
                </Link>
                <Link
                  to="/{-$locale}/compare"
                  params={{ locale }}
                  search={{ template: activeTemplate.slug }}
                  className="text-link"
                >
                  {t(UI_COPY.stage.compareTemplate, locale)}
                </Link>
              </div>
            </aside>
          </div>

          <div className="stage-timeline">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.75rem",
              }}
            >
              <label htmlFor={sliderId} className="mono-stamp">
                <span>{t(UI_COPY.stage.sliderLabel, locale)}</span>{" "}
                <span translate="no">
                  {`(${clampedIndex + 1} / ${exhibits.length})`}
                </span>
              </label>
              <span className="mono-stamp" translate="no">
                {currentModel ? currentModel.releasedAt.slice(0, 7) : ""}
              </span>
            </div>

            <input
              id={sliderId}
              type="range"
              className="timeline-range"
              min={0}
              max={maxIndex}
              step={1}
              value={clampedIndex}
              style={{ "--progress": `${progressPercent}%` } as CSSProperties}
              onChange={(event) => setActiveIndex(Number(event.target.value))}
              disabled={maxIndex === 0}
            />

            <div className="timeline-nodes">
              {exhibits.map((item, idx) => {
                const m = modelsBySlug[item.modelSlug];
                const year = (m?.releasedAt ?? item.capturedAt).slice(0, 4);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`node-pill ${idx === clampedIndex ? "is-active" : ""}`}
                    onClick={() => setActiveIndex(idx)}
                  >
                    <span className="node-year">{year}</span>
                    <span>{m ? m.name : item.modelSlug}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
