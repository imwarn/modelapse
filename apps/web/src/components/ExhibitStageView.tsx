/**
 * [INPUT]: depends on react, @modelapse/domain Locale, ../lib/i18n, ../lib/museum-types ExhibitPreviewDTO & inferTextArtifactLanguage, and ../lib/theme
 * [OUTPUT]: exports ExhibitStageView specimen canvas rendering inline SVG (with opaque-canvas archival mat framing) or priority-aware `/sandbox/:sha256.svg` image plates (`imagePriority: "high" | "lazy"`), zero-network isolated iframe sandbox, literary/dialogue text with cross-locale bilingual companion reading toggle, and syntax-highlighted code diff with optional fixed-tripod opacity reveal
 * [POS]: apps/web/src/components core specimen canvas reused by EvolutionStage, ExhibitCard, ModelMonumentPage, ExhibitDetailPage, and CompareStagePage
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { Locale } from "@modelapse/domain";
import { useEffect, useState } from "react";
import { UI_COPY, t } from "../lib/i18n";
import {
  inferTextArtifactLanguage,
  type ExhibitPreviewDTO,
} from "../lib/museum-types";
import {
  getResolvedTheme,
  subscribeThemeChange,
  type ResolvedTheme,
} from "../lib/theme";

export interface ExhibitStageViewProps {
  readonly exhibit: ExhibitPreviewDTO;
  readonly locale: Locale;
  readonly size?: "compact" | "default" | "tall";
  readonly autoLaunchSandbox?: boolean;
  readonly allowSandboxScripts?: boolean | undefined;
  readonly revealOnChange?: boolean;
  readonly blindLabel?: string | undefined;
  readonly imagePriority?: "high" | "lazy" | undefined;
}

function hasOpaqueSvgCanvas(payload: string): boolean {
  if (payload.includes("currentColor")) {
    return false;
  }
  return (
    /<rect\b[^>]*\b(?:width|height)\s*=\s*["'](?:100%|\d{3,})["'][^>]*\bfill\s*=\s*["'](?!none\b|transparent\b)/i.test(
      payload,
    ) ||
    /<rect\b[^>]*\bfill\s*=\s*["'](?:#(?:fff|ffffff|f[0-9a-f]{5}|e[0-9a-f]{5})|white|rgb\(2[345]\d)/i.test(
      payload,
    ) ||
    /<svg\b[^>]*\bstyle\s*=\s*["'][^"']*background/i.test(payload)
  );
}

export function ExhibitStageView({
  exhibit,
  locale,
  size = "default",
  autoLaunchSandbox = false,
  allowSandboxScripts = true,
  revealOnChange = false,
  blindLabel,
  imagePriority = "lazy",
}: ExhibitStageViewProps) {
  const [sandboxActive, setSandboxActive] = useState(autoLaunchSandbox);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [showCompanion, setShowCompanion] = useState(false);
  const [theme, setTheme] = useState<ResolvedTheme>("dark");

  useEffect(() => {
    setTheme(getResolvedTheme());
    return subscribeThemeChange(setTheme);
  }, []);

  useEffect(() => {
    setSandboxActive(autoLaunchSandbox);
    setReloadNonce(0);
    setShowCompanion(false);
  }, [exhibit.id, autoLaunchSandbox]);

  const frameClass =
    size === "compact"
      ? "specimen-frame specimen-frame--compact"
      : size === "tall"
        ? "specimen-frame specimen-frame--tall"
        : "specimen-frame";
  const revealSuffix = revealOnChange ? " specimen-reveal" : "";
  const accessibleTitle = blindLabel ?? t(exhibit.title, locale);

  if (exhibit.renderMode === "svg") {
    if (exhibit.payload.trim().length > 0) {
      const matSuffix = hasOpaqueSvgCanvas(exhibit.payload)
        ? " svg-plate--framed svg-plate--mat"
        : "";
      return (
        <div key={`${exhibit.id}-svg`} className={frameClass}>
          <div
            key={exhibit.id}
            className={`svg-plate${revealSuffix}${matSuffix}`}
            role="img"
            aria-label={accessibleTitle}
            translate="no"
            dangerouslySetInnerHTML={{ __html: exhibit.payload }}
          />
        </div>
      );
    }

    return (
      <div key={`${exhibit.id}-svg`} className={frameClass}>
        <div
          key={exhibit.id}
          className={`svg-plate${revealSuffix} svg-plate--offloaded svg-plate--mat`}
        >
          <img
            className="svg-plate__img"
            src={`/sandbox/${exhibit.proof.payloadSha256}.svg`}
            alt={accessibleTitle}
            width={800}
            height={500}
            loading={imagePriority === "high" ? "eager" : "lazy"}
            decoding={imagePriority === "high" ? "sync" : "async"}
            {...(imagePriority === "high" ? { fetchPriority: "high" as const } : {})}
          />
        </div>
      </div>
    );
  }

  if (exhibit.renderMode === "html_sandbox") {
    const sandboxSrc = `/sandbox/${exhibit.proof.payloadSha256}?theme=${theme}&r=${reloadNonce}`;
    const sandboxNotice = allowSandboxScripts
      ? t(UI_COPY.stage.sandboxNotice, locale)
      : t(UI_COPY.stage.staticSandboxNotice, locale);
    const launchLabel = allowSandboxScripts
      ? t(UI_COPY.stage.launchSandbox, locale)
      : t(UI_COPY.stage.launchStaticPreview, locale);

    return (
      <div key={`${exhibit.id}-sandbox`} className={frameClass}>
        {sandboxActive ? (
          <>
            <iframe
              key={`${exhibit.id}-${reloadNonce}`}
              className="sandbox-iframe"
              title={accessibleTitle}
              src={sandboxSrc}
              sandbox={allowSandboxScripts ? "allow-scripts" : ""}
              referrerPolicy="no-referrer"
              loading="lazy"
            />
            <div className="sandbox-bar">
              <span className="sandbox-bar__notice">{sandboxNotice}</span>
              <button
                type="button"
                className="ctrl-btn sandbox-bar__reload"
                onClick={() => setReloadNonce((n) => n + 1)}
              >
                <span>{t(UI_COPY.stage.reloadSandbox, locale)}</span>
              </button>
            </div>
          </>
        ) : (
          <div key={`${exhibit.id}-curtain`} className="sandbox-curtain">
            <span className="mono-stamp sandbox-curtain__meta" translate="no">
              {`${allowSandboxScripts ? "HTML" : "HTML+CSS"} · ${(exhibit.proof.sizeBytes / 1024).toFixed(1)} KB`}
            </span>
            <p className="plate-title">{accessibleTitle}</p>
            {!blindLabel ? (
              <p className="lead-copy sandbox-curtain__excerpt">
                {t(exhibit.excerpt, locale)}
              </p>
            ) : null}
            <button
              type="button"
              className="action-btn"
              onClick={() => setSandboxActive(true)}
            >
              <span>{launchLabel}</span>
            </button>
            <span className="mono-stamp sandbox-curtain__notice">
              {sandboxNotice}
            </span>
          </div>
        )}
      </div>
    );
  }

  if (exhibit.renderMode === "code_diff") {
    const lines = exhibit.payload.split("\n");
    return (
      <div key={`${exhibit.id}-diff`} className={frameClass}>
        <pre
          key={exhibit.id}
          className={`code-diff-specimen${revealSuffix}`}
          translate="no"
        >
          <code>
            {lines.map((line, idx) => {
              const cls = line.startsWith("+")
                ? "diff-line diff-line--add"
                : line.startsWith("-")
                  ? "diff-line diff-line--del"
                  : line.startsWith("@@")
                    ? "diff-line diff-line--hunk"
                    : "diff-line";
              return (
                <span key={`${exhibit.id}-line-${idx}`} className={cls}>
                  {line || " "}
                </span>
              );
            })}
          </code>
        </pre>
      </div>
    );
  }

  const originalLang = inferTextArtifactLanguage(
    exhibit.payload,
    exhibit.payloadLanguage,
  );
  const isCrossLanguage = originalLang !== locale;
  const fullTranslationText = exhibit.payloadTranslation
    ? t(exhibit.payloadTranslation, locale)
    : null;
  // Never expose curator excerpt in blind mode since it may mention the model name.
  const companionText = fullTranslationText ?? (!blindLabel ? t(exhibit.excerpt, locale) : null);
  const hasFullTranslation = Boolean(fullTranslationText);
  const showLanguageRibbon = size !== "compact" && isCrossLanguage && Boolean(companionText);

  return (
    <div key={`${exhibit.id}-text`} className={frameClass}>
      <div className="text-specimen-shell">
        {showLanguageRibbon ? (
          <div className="specimen-lang-bar">
            <span className="badge badge--mono">
              {originalLang === "zh"
                ? t(UI_COPY.companion.originalInZh, locale)
                : t(UI_COPY.companion.originalInEn, locale)}
            </span>
            <div className="specimen-lang-bar__controls" role="group">
              <button
                type="button"
                className="tab-btn specimen-lang-btn"
                aria-pressed={!showCompanion}
                onClick={() => setShowCompanion(false)}
              >
                <span>{t(UI_COPY.companion.viewOriginal, locale)}</span>
              </button>
              <button
                type="button"
                className="tab-btn specimen-lang-btn"
                aria-pressed={showCompanion}
                onClick={() => setShowCompanion(true)}
              >
                <span>
                  {hasFullTranslation
                    ? t(UI_COPY.companion.viewCompanion, locale)
                    : t(UI_COPY.companion.viewGloss, locale)}
                </span>
              </button>
            </div>
          </div>
        ) : null}

        <div
          key={exhibit.id}
          className={`text-specimen${revealSuffix}`}
          lang={originalLang === "zh" ? "zh-CN" : "en"}
        >
          {exhibit.payload}
        </div>

        {showLanguageRibbon && showCompanion && companionText ? (
          <aside
            className="specimen-companion-panel"
            lang={locale === "zh" ? "zh-CN" : "en"}
            aria-label={
              hasFullTranslation
                ? t(UI_COPY.companion.viewCompanion, locale)
                : t(UI_COPY.companion.viewGloss, locale)
            }
          >
            <span className="mono-stamp specimen-companion-panel__caption">
              {hasFullTranslation
                ? t(UI_COPY.companion.translationCaption, locale)
                : t(UI_COPY.companion.glossCaption, locale)}
            </span>
            <div className="specimen-companion-panel__body">
              {companionText}
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
