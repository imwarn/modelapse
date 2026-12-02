/**
 * [INPUT]: depends on react, @modelapse/domain Locale, ../lib/i18n, ../lib/museum-types ExhibitPreviewDTO, and ../lib/theme
 * [OUTPUT]: exports ExhibitStageView specimen canvas rendering inline SVG, zero-network isolated iframe sandbox, literary/dialogue text, and syntax-highlighted code diff with optional fixed-tripod opacity reveal
 * [POS]: apps/web/src/components core specimen canvas reused by EvolutionStage, ExhibitCard, ModelMonumentPage, ExhibitDetailPage, and CompareStagePage
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { Locale } from "@modelapse/domain";
import { useEffect, useState } from "react";
import { UI_COPY, t } from "../lib/i18n";
import type { ExhibitPreviewDTO } from "../lib/museum-types";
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
  readonly revealOnChange?: boolean;
  readonly blindLabel?: string | undefined;
}

export function ExhibitStageView({
  exhibit,
  locale,
  size = "default",
  autoLaunchSandbox = false,
  revealOnChange = false,
  blindLabel,
}: ExhibitStageViewProps) {
  const [sandboxActive, setSandboxActive] = useState(autoLaunchSandbox);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [theme, setTheme] = useState<ResolvedTheme>("dark");

  useEffect(() => {
    setTheme(getResolvedTheme());
    return subscribeThemeChange(setTheme);
  }, []);

  useEffect(() => {
    setSandboxActive(autoLaunchSandbox);
    setReloadNonce(0);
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
    return (
      <div key={`${exhibit.id}-svg`} className={frameClass}>
        <div
          key={exhibit.id}
          className={`svg-plate${revealSuffix}`}
          role="img"
          aria-label={accessibleTitle}
          translate="no"
          dangerouslySetInnerHTML={{ __html: exhibit.payload }}
        />
      </div>
    );
  }

  if (exhibit.renderMode === "html_sandbox") {
    const sandboxSrc = `/sandbox/${exhibit.proof.payloadSha256}?theme=${theme}&r=${reloadNonce}`;

    return (
      <div key={`${exhibit.id}-sandbox`} className={frameClass}>
        {sandboxActive ? (
          <>
            <iframe
              key={`${exhibit.id}-${reloadNonce}`}
              className="sandbox-iframe"
              title={accessibleTitle}
              src={sandboxSrc}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              loading="lazy"
            />
            <div className="sandbox-bar">
              <span className="sandbox-bar__notice">
                {t(UI_COPY.stage.sandboxNotice, locale)}
              </span>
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
              {`HTML · ${(exhibit.proof.sizeBytes / 1024).toFixed(1)} KB`}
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
              <span>{t(UI_COPY.stage.launchSandbox, locale)}</span>
            </button>
            <span className="mono-stamp sandbox-curtain__notice">
              {t(UI_COPY.stage.sandboxNotice, locale)}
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

  return (
    <div key={`${exhibit.id}-text`} className={frameClass}>
      <div key={exhibit.id} className={`text-specimen${revealSuffix}`}>
        {exhibit.payload}
      </div>
    </div>
  );
}
