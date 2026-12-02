/**
 * [INPUT]: depends on react, @tanstack/react-router Link, @modelapse/domain Locale & MuseumExhibit, ./ExhibitStageView, ./SpecimenBadges, ../lib/i18n, ../lib/museum-types, and ../lib/template-shard-client
 * [OUTPUT]: exports EvolutionStage interactive time-lapse filmstrip showcase (with synchronized GPU beat bar, locked shard loading skeleton, and fixed-tripod specimen reveal) plus timelapse step timing helpers
 * [POS]: apps/web/src/components flagship centerpiece on the homepage and template gallery, rendering immediate frame 0 plus full filmstrip metadata while lazy-loading /data/templates/:slug.json on demand
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link } from "@tanstack/react-router";
import type { Locale, MuseumExhibit } from "@modelapse/domain";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { UI_COPY, formatLifespanStamp, t } from "../lib/i18n";
import type {
  HomeTemplateBrief,
  ModelBrief,
  StageCheckpointBrief,
  StageExhibitDTO,
} from "../lib/museum-types";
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
  readonly templates: readonly HomeTemplateBrief[];
  readonly initialTemplateSlug: string;
  readonly initialExhibits?: readonly StageExhibitDTO[] | undefined;
  readonly initialCheckpoints?: readonly StageCheckpointBrief[] | undefined;
  readonly initialExhibit?: StageExhibitDTO | null | undefined;
  readonly modelsBySlug: Readonly<Record<string, ModelBrief>>;
  readonly lockedTemplateSlug?: string | undefined;
}

export const TIMELAPSE_INITIAL_DELAY_MS = 380;
export const TIMELAPSE_INTERVAL_MS = 1450;
export const TIMELAPSE_REDUCED_INTERVAL_MS = 2400;

export function getTimelapseStepDurationMs(
  isInitialBeat: boolean,
  prefersReducedMotion: boolean,
): number {
  if (prefersReducedMotion) {
    return TIMELAPSE_REDUCED_INTERVAL_MS;
  }
  return isInitialBeat ? TIMELAPSE_INITIAL_DELAY_MS : TIMELAPSE_INTERVAL_MS;
}

function isFullMuseumExhibit(
  exhibit: StageExhibitDTO,
): exhibit is MuseumExhibit {
  return "executionPath" in exhibit && "collector" in exhibit.proof;
}

function formatFrameNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function PrevIcon() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M10.5 3.5L6 8l4.5 4.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M5.5 3.5L10 8l-4.5 4.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4.5 3.2L13 8l-8.5 4.8V3.2z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="4" y="3.2" width="2.8" height="9.6" rx="0.6" fill="currentColor" />
      <rect
        x="9.2"
        y="3.2"
        width="2.8"
        height="9.6"
        rx="0.6"
        fill="currentColor"
      />
    </svg>
  );
}

export function EvolutionStage({
  locale,
  templates,
  initialTemplateSlug,
  initialExhibits,
  initialCheckpoints,
  initialExhibit,
  modelsBySlug,
  lockedTemplateSlug,
}: EvolutionStageProps) {
  const sliderId = useId();
  const filmstripTrackRef = useRef<HTMLDivElement | null>(null);
  const frameButtonRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const hasInteractedRef = useRef(false);

  const [selectedTemplateSlug, setSelectedTemplateSlug] = useState<string>(
    lockedTemplateSlug ?? initialTemplateSlug ?? templates[0]?.slug ?? "",
  );
  const [exhibitsByTemplate, setExhibitsByTemplate] = useState<
    Readonly<Record<string, readonly StageExhibitDTO[]>>
  >(() =>
    initialTemplateSlug && initialExhibits && initialExhibits.length > 0
      ? { [initialTemplateSlug]: initialExhibits }
      : {},
  );
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [failedSlug, setFailedSlug] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackBeat, setPlaybackBeat] = useState<number>(0);
  const [hasStepped, setHasStepped] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] =
    useState<boolean>(false);

  // Only seed the shared template cache when the caller provides a full array of MuseumExhibit.
  // Never seed partial single-exhibit homepage hydration payloads into templateShardCache.
  useEffect(() => {
    if (initialTemplateSlug && initialExhibits && initialExhibits.length > 0) {
      if (initialExhibits.every(isFullMuseumExhibit)) {
        seedTemplateShardCache(initialTemplateSlug, initialExhibits);
      }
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

  // Track prefers-reduced-motion and pause active playback immediately if enabled.
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => {
      setPrefersReducedMotion(mq.matches);
      if (mq.matches) {
        setIsPlaying(false);
      }
    };
    syncPreference();
    mq.addEventListener("change", syncPreference);
    return () => {
      mq.removeEventListener("change", syncPreference);
    };
  }, []);

  // Automatically pause playback when the browser tab loses visibility.
  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsPlaying(false);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const activeTemplate =
    templates.find((tpl) => tpl.slug === selectedTemplateSlug) ??
    templates[0] ??
    null;

  const activeSlug = activeTemplate?.slug ?? "";
  const loadedExhibits = exhibitsByTemplate[activeSlug];

  const checkpoints = useMemo<readonly StageCheckpointBrief[]>(() => {
    if (loadedExhibits && loadedExhibits.length > 0) {
      return loadedExhibits.map((item) => ({
        id: item.id,
        modelSlug: item.modelSlug,
        capturedAt: item.capturedAt,
      }));
    }
    if (
      activeSlug === initialTemplateSlug &&
      initialCheckpoints &&
      initialCheckpoints.length > 0
    ) {
      return initialCheckpoints;
    }
    if (activeSlug === initialTemplateSlug && initialExhibit) {
      return [
        {
          id: initialExhibit.id,
          modelSlug: initialExhibit.modelSlug,
          capturedAt: initialExhibit.capturedAt,
        },
      ];
    }
    return [];
  }, [
    activeSlug,
    initialCheckpoints,
    initialExhibit,
    initialTemplateSlug,
    loadedExhibits,
  ]);

  const maxIndex = Math.max(0, checkpoints.length - 1);
  const clampedIndex = Math.min(activeIndex, maxIndex);
  const activeCheckpoint = checkpoints[clampedIndex] ?? null;

  const currentExhibit: StageExhibitDTO | null = useMemo(() => {
    if (loadedExhibits && loadedExhibits.length > 0) {
      return loadedExhibits[clampedIndex] ?? null;
    }
    if (
      activeSlug === initialTemplateSlug &&
      initialExhibit &&
      (!activeCheckpoint || activeCheckpoint.id === initialExhibit.id)
    ) {
      return initialExhibit;
    }
    return null;
  }, [
    activeCheckpoint,
    activeSlug,
    clampedIndex,
    initialExhibit,
    initialTemplateSlug,
    loadedExhibits,
  ]);

  const needsShard =
    Boolean(activeSlug) &&
    !loadedExhibits &&
    (activeSlug !== initialTemplateSlug ||
      clampedIndex > 0 ||
      isPlaying ||
      !initialExhibit);

  const loadTemplateShard = useCallback(
    (slug: string) => {
      if (!slug) {
        return;
      }
      const cached = getCachedTemplateExhibits(slug);
      if (cached) {
        setExhibitsByTemplate((prev) => ({ ...prev, [slug]: cached }));
        setFailedSlug((current) => (current === slug ? null : current));
        return;
      }

      setLoadingSlug(slug);
      setFailedSlug((current) => (current === slug ? null : current));
      void fetchTemplateExhibits(slug, modelsBySlug)
        .then((loaded) => {
          setExhibitsByTemplate((prev) => ({ ...prev, [slug]: loaded }));
        })
        .catch(() => {
          setFailedSlug(slug);
          setIsPlaying(false);
        })
        .finally(() => {
          setLoadingSlug((current) => (current === slug ? null : current));
        });
    },
    [modelsBySlug],
  );

  useEffect(() => {
    if (!needsShard || loadingSlug === activeSlug || failedSlug === activeSlug) {
      return;
    }
    loadTemplateShard(activeSlug);
  }, [activeSlug, failedSlug, loadTemplateShard, loadingSlug, needsShard]);

  // Reset frame index and stop playback when switching templates.
  const handleSelectTemplate = (slug: string) => {
    if (slug === activeSlug) {
      return;
    }
    hasInteractedRef.current = true;
    setHasStepped(true);
    setIsPlaying(false);
    setPlaybackBeat(0);
    setActiveIndex(0);
    const cached = getCachedTemplateExhibits(slug);
    if (cached && !exhibitsByTemplate[slug]) {
      setExhibitsByTemplate((prev) => ({ ...prev, [slug]: cached }));
    }
    setSelectedTemplateSlug(slug);
  };

  const selectFrame = useCallback((nextIndex: number) => {
    hasInteractedRef.current = true;
    setHasStepped(true);
    setIsPlaying(false);
    setPlaybackBeat(0);
    setActiveIndex(nextIndex);
  }, []);

  const handleTogglePlayback = () => {
    if (maxIndex <= 0) {
      return;
    }
    hasInteractedRef.current = true;
    setHasStepped(true);
    if (isPlaying) {
      setIsPlaying(false);
      setPlaybackBeat(0);
      return;
    }
    if (clampedIndex >= maxIndex) {
      setActiveIndex(0);
    }
    setPlaybackBeat(0);
    setIsPlaying(true);
  };

  const isPlaybackRunning =
    isPlaying &&
    Boolean(loadedExhibits && loadedExhibits.length > 1) &&
    clampedIndex < maxIndex;
  const activeBeatDurationMs = getTimelapseStepDurationMs(
    playbackBeat === 0,
    prefersReducedMotion,
  );

  // Drive time-lapse stepping in 1:1 lockstep with the CSS beat indicator.
  useEffect(() => {
    if (!isPlaybackRunning || !loadedExhibits) {
      return;
    }
    const stepTimerId = window.setTimeout(() => {
      const nextIndex = clampedIndex + 1;
      if (nextIndex >= loadedExhibits.length - 1) {
        setActiveIndex(loadedExhibits.length - 1);
        setIsPlaying(false);
        setPlaybackBeat(0);
        return;
      }
      setActiveIndex(nextIndex);
      setPlaybackBeat((beat) => beat + 1);
    }, activeBeatDurationMs);

    return () => {
      window.clearTimeout(stepTimerId);
    };
  }, [isPlaybackRunning, loadedExhibits, clampedIndex, activeBeatDurationMs]);

  // Keep the active filmstrip frame centered horizontally without ever scrolling the page vertically.
  useEffect(() => {
    if (!hasInteractedRef.current) {
      return;
    }
    const track = filmstripTrackRef.current;
    const frameEl = frameButtonRefs.current.get(clampedIndex);
    if (!track || !frameEl) {
      return;
    }
    const targetLeft =
      frameEl.offsetLeft - (track.clientWidth - frameEl.clientWidth) / 2;
    const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth);
    const clampedLeft = Math.max(0, Math.min(targetLeft, maxScrollLeft));
    track.scrollTo({
      left: clampedLeft,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [clampedIndex, activeSlug, prefersReducedMotion]);

  if (!activeTemplate) {
    return null;
  }

  const isShardLoading = loadingSlug === activeSlug;
  const hasAnyFrames = checkpoints.length > 0;
  if (!isShardLoading && !hasAnyFrames && failedSlug !== activeSlug) {
    return null;
  }

  const activeModelSlug =
    currentExhibit?.modelSlug ?? activeCheckpoint?.modelSlug ?? "";
  const currentModel = activeModelSlug
    ? (modelsBySlug[activeModelSlug] ?? null)
    : null;
  const progressPercent =
    maxIndex > 0 ? Math.round((clampedIndex / maxIndex) * 100) : 100;
  const activeReleaseStamp = currentModel
    ? currentModel.releasedAt.slice(0, 7)
    : (activeCheckpoint?.capturedAt.slice(0, 7) ?? "");

  return (
    <section
      className="evolution-stage"
      aria-label={t(UI_COPY.home.stageTitle, locale)}
    >
      <div className="stage-toolbar">
        <div className="stage-toolbar__heading">
          <h2 className="section-title stage-toolbar__title">
            {lockedTemplateSlug
              ? t(activeTemplate.title, locale)
              : t(UI_COPY.home.stageTitle, locale)}
          </h2>
          <p className="stage-toolbar__hint">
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
                onClick={() => handleSelectTemplate(tpl.slug)}
              >
                {t(tpl.title, locale)}
              </button>
            ))}
          </div>
        ) : (
          <VersionBadge version={activeTemplate.version} />
        )}
      </div>

      <div className="stage-body">
        <div className="stage-canvas-col">
          {currentExhibit ? (
            <ExhibitStageView
              exhibit={currentExhibit}
              locale={locale}
              size="default"
              autoLaunchSandbox={currentExhibit.renderMode === "html_sandbox"}
              revealOnChange={hasStepped}
            />
          ) : failedSlug === activeSlug ? (
            <div className="specimen-frame stage-loading-frame" role="status">
              <span className="mono-stamp">
                {locale === "en"
                  ? "Unable to load this template shard."
                  : "该母版标本分片加载失败。"}
              </span>
              <button
                type="button"
                className="action-btn action-btn--subtle"
                onClick={() => loadTemplateShard(activeSlug)}
              >
                <span>{locale === "en" ? "Retry" : "重试加载"}</span>
              </button>
            </div>
          ) : (
            <div
              className="specimen-frame stage-loading-frame stage-loading-frame--skeleton"
              role="status"
              aria-busy="true"
            >
              <div
                className="archival-skeleton-box stage-skeleton__plate"
                aria-hidden="true"
              />
              <div className="stage-skeleton__meta">
                <div
                  className="archival-skeleton-box stage-skeleton__line"
                  aria-hidden="true"
                />
                <span className="mono-stamp">
                  {t(UI_COPY.compare.loadingShard, locale)}
                </span>
              </div>
            </div>
          )}

          <p className="stage-watch-note">
            {t(activeTemplate.watchFor, locale)}
          </p>
        </div>

        <aside className="stage-plaque-col">
          <div className="stage-plaque__content">
            <div className="badge-row">
              {currentModel ? (
                <LifecycleBadge status={currentModel.status} locale={locale} />
              ) : null}
              {currentExhibit ? (
                <>
                  <VerdictBadge
                    verdict={currentExhibit.verdict}
                    locale={locale}
                  />
                  <ProvenanceBadge
                    tier={currentExhibit.provenanceTier}
                    evidenceLevel={currentExhibit.evidenceLevel}
                    locale={locale}
                  />
                </>
              ) : null}
            </div>

            <div className="stage-plaque__identity">
              <h3 className="section-title stage-plaque__model" translate="no">
                <span>
                  {currentModel
                    ? currentModel.name
                    : activeModelSlug || t(activeTemplate.title, locale)}
                </span>
              </h3>
              {currentModel ? (
                <div className="mono-stamp stage-plaque__lifespan">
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

            {currentExhibit ? (
              <>
                <p className="stage-plaque__title">
                  {t(currentExhibit.title, locale)}
                </p>
                <p className="stage-plaque__note">
                  {t(currentExhibit.curatorNote, locale)}
                </p>
              </>
            ) : (
              <div className="stage-plaque-skeleton" role="status">
                <div
                  className="archival-skeleton-box stage-skeleton__line"
                  aria-hidden="true"
                />
                <div
                  className="archival-skeleton-box stage-skeleton__line stage-skeleton__line--short"
                  aria-hidden="true"
                />
                <p className="stage-plaque__note">
                  {t(UI_COPY.compare.loadingShard, locale)}
                </p>
              </div>
            )}

            {currentModel ? (
              <blockquote className="epitaph-quote">
                {t(currentModel.curatorEpitaph, locale)}
              </blockquote>
            ) : null}
          </div>

          <div className="stage-plaque__links">
            {currentModel ? (
              <Link
                to="/{-$locale}/models/$modelSlug"
                params={{ locale, modelSlug: currentModel.slug }}
                className="text-link"
              >
                {t(UI_COPY.stage.inspectMonument, locale)}
              </Link>
            ) : null}
            {currentExhibit ? (
              <Link
                to="/{-$locale}/exhibits/$exhibitId"
                params={{ locale, exhibitId: currentExhibit.id }}
                className="text-link"
              >
                {t(UI_COPY.stage.inspectExhibit, locale)}
              </Link>
            ) : null}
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
        <div className="filmstrip-bar">
          <div className="filmstrip-controls">
            <button
              type="button"
              className="filmstrip-btn filmstrip-btn--icon"
              aria-label={t(UI_COPY.stage.prevSpecimen, locale)}
              title={t(UI_COPY.stage.prevSpecimen, locale)}
              disabled={clampedIndex <= 0 || !hasAnyFrames}
              onClick={() => selectFrame(Math.max(0, clampedIndex - 1))}
            >
              <PrevIcon />
            </button>

            <button
              type="button"
              className={`filmstrip-btn filmstrip-btn--play ${isPlaying ? "is-playing" : ""}`}
              disabled={maxIndex === 0}
              onClick={handleTogglePlayback}
            >
              {isPlaying ? <PauseIcon /> : <PlayIcon />}
              <span>
                {isPlaying
                  ? t(UI_COPY.stage.pauseTimelapse, locale)
                  : t(UI_COPY.stage.playTimelapse, locale)}
              </span>
            </button>

            <button
              type="button"
              className="filmstrip-btn filmstrip-btn--icon"
              aria-label={t(UI_COPY.stage.nextSpecimen, locale)}
              title={t(UI_COPY.stage.nextSpecimen, locale)}
              disabled={clampedIndex >= maxIndex || !hasAnyFrames}
              onClick={() => selectFrame(Math.min(maxIndex, clampedIndex + 1))}
            >
              <NextIcon />
            </button>
          </div>

          <div className="filmstrip-telemetry">
            <label htmlFor={sliderId} className="mono-stamp filmstrip-label">
              <span>{t(UI_COPY.stage.sliderLabel, locale)}</span>
            </label>
            <div className="filmstrip-readout mono-stamp" translate="no">
              <span className="filmstrip-readout__counter">
                {`${formatFrameNumber(clampedIndex)} / ${String(Math.max(checkpoints.length, 1)).padStart(2, "0")}`}
              </span>
              {activeReleaseStamp ? (
                <span className="filmstrip-readout__date">
                  {activeReleaseStamp}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <input
          id={sliderId}
          type="range"
          className="timeline-range"
          min={0}
          max={maxIndex}
          step={1}
          value={clampedIndex}
          aria-valuetext={
            currentModel
              ? `${formatFrameNumber(clampedIndex)} / ${checkpoints.length} — ${currentModel.name} (${activeReleaseStamp})`
              : undefined
          }
          style={{ "--progress": `${progressPercent}%` } as CSSProperties}
          onChange={(event) => selectFrame(Number(event.target.value))}
          disabled={maxIndex === 0}
        />

        {hasAnyFrames ? (
          <div
            ref={filmstripTrackRef}
            className="filmstrip-track"
            role="group"
            aria-label={t(UI_COPY.stage.filmstripLabel, locale)}
          >
            {checkpoints.map((item, idx) => {
              const model = modelsBySlug[item.modelSlug];
              const yearMonth = (model?.releasedAt ?? item.capturedAt).slice(
                0,
                7,
              );
              const isActive = idx === clampedIndex;
              const statusClass =
                model?.status === "retired"
                  ? "filmstrip-dot--retired"
                  : model?.status === "sunset_announced"
                    ? "filmstrip-dot--sunset"
                    : "filmstrip-dot--active";

              return (
                <button
                  key={item.id}
                  ref={(node) => {
                    if (node) {
                      frameButtonRefs.current.set(idx, node);
                    } else {
                      frameButtonRefs.current.delete(idx);
                    }
                  }}
                  type="button"
                  className={`filmstrip-frame ${isActive ? "is-active" : ""}`}
                  aria-current={isActive ? "step" : undefined}
                  onClick={() => selectFrame(idx)}
                >
                  <span className="filmstrip-frame__meta" translate="no">
                    <span className="filmstrip-frame__index">
                      {formatFrameNumber(idx)}
                    </span>
                    <span className="filmstrip-frame__date">{yearMonth}</span>
                    <span
                      className={`filmstrip-dot ${statusClass}`}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="filmstrip-frame__name" translate="no">
                    {model ? model.name : item.modelSlug}
                  </span>
                  {isActive && isPlaybackRunning ? (
                    <span
                      key={`${activeSlug}-${idx}-${playbackBeat}`}
                      className="filmstrip-frame__beat"
                      style={
                        {
                          "--beat-dur": `${activeBeatDurationMs}ms`,
                        } as CSSProperties
                      }
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
