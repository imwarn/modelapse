/**
 * [INPUT]: depends on react (useEffect, useId, useRef, useState), @modelapse/domain Locale & SourceArchiveEntry, and ../lib/i18n
 * [OUTPUT]: exports SourceArchiveBadge unified single-trigger citation control opening a Top-Layer Popover with both original notice link and anti-404 archived snapshot/Wayback mirror
 * [POS]: apps/web/src/components reusable anti-404 notice archive widget used by SunsetRadar, ProofDrawer, and TemplateGalleryPage with zero card footer crowding or layout shift
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { Locale, SourceArchiveEntry } from "@modelapse/domain";
import { useEffect, useId, useRef, useState } from "react";
import { UI_COPY, formatDateDot, t } from "../lib/i18n";

function renderHealthLabel(
  health: SourceArchiveEntry["health"],
  locale: Locale,
): string {
  switch (health) {
    case "live":
      return t(UI_COPY.sources.statusLive, locale);
    case "moved":
      return t(UI_COPY.sources.statusMoved, locale);
    case "dead":
      return t(UI_COPY.sources.statusDead, locale);
    default:
      return t(UI_COPY.sources.statusArchivedOnly, locale);
  }
}

export interface SourceArchiveBadgeProps {
  readonly url: string;
  readonly archive?: SourceArchiveEntry | null | undefined;
  readonly locale: Locale;
  readonly linkLabel: string;
  readonly compact?: boolean;
}

export function SourceArchiveBadge({
  url,
  archive,
  locale,
  linkLabel,
  compact = false,
}: SourceArchiveBadgeProps) {
  const popoverId = `src-popover-${useId().replace(/:/g, "")}`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  // Manual fallback state used only on legacy browsers lacking native Popover API.
  const [fallbackOpen, setFallbackOpen] = useState(false);

  const isDead = archive?.health === "dead";
  const triggerLabel = isDead ? t(UI_COPY.sources.originDead, locale) : linkLabel;

  useEffect(() => {
    if (!fallbackOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFallbackOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fallbackOpen]);

  function hasNativePopover(): boolean {
    return (
      typeof HTMLElement !== "undefined" &&
      Object.hasOwn(HTMLElement.prototype, "popover")
    );
  }

  function handleTriggerClick() {
    if (!hasNativePopover()) {
      setFallbackOpen((prev) => !prev);
    }
  }

  function handleCloseClick() {
    const el = popoverRef.current as
      | (HTMLDivElement & { hidePopover?: () => void })
      | null;
    if (hasNativePopover() && el && typeof el.hidePopover === "function") {
      try {
        el.hidePopover();
      } catch {
        // Ignore if already dismissed.
      }
    } else {
      setFallbackOpen(false);
    }
    // Restore keyboard focus to the invoking trigger button.
    triggerRef.current?.focus();
  }

  // Unarchived external URL: fall back cleanly to a plain outbound link.
  if (!archive) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-link source-archive__primary-link"
      >
        {linkLabel}
      </a>
    );
  }

  let hostnameLabel = url;
  try {
    hostnameLabel = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    hostnameLabel = url;
  }

  return (
    <div
      className={
        compact
          ? "source-archive source-archive--compact"
          : "source-archive"
      }
    >
      <button
        ref={triggerRef}
        type="button"
        className="source-archive__trigger"
        popoverTarget={popoverId}
        onClick={handleTriggerClick}
      >
        <span
          className={`source-archive__dot source-archive__dot--${archive.health}`}
          aria-hidden="true"
        />
        <span className="source-archive__trigger-label">{triggerLabel}</span>
      </button>

      <div
        ref={popoverRef}
        id={popoverId}
        role="region"
        aria-label={`${triggerLabel} — ${t(archive.title, locale)}`}
        className={`source-archive__popover${fallbackOpen ? " is-fallback-open" : ""}`}
        popover="auto"
      >
        <div className="source-archive__popover-head">
          <div className="source-archive__meta">
            <span className="badge badge--mono" translate="no">
              {archive.publisher}
            </span>
            <span
              className={`badge ${
                archive.health === "dead"
                  ? "badge--ember"
                  : archive.health === "live"
                    ? "badge--amber"
                    : "badge--cobalt"
              }`}
            >
              {renderHealthLabel(archive.health, locale)}
              {archive.httpStatus ? ` · ${archive.httpStatus}` : ""}
            </span>
          </div>

          <button
            type="button"
            className="source-archive__close"
            aria-label={t(UI_COPY.sources.closeSnapshot, locale)}
            onClick={handleCloseClick}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <div className="source-archive__stamp-row">
          <span className="mono-stamp">
            {t(UI_COPY.sources.archiveLabel, locale)} ·{" "}
            {t(UI_COPY.sources.capturedAt, locale)}{" "}
            {formatDateDot(archive.capturedAt)}
          </span>
          {archive.contentSha256 ? (
            <span className="mono-stamp" translate="no">
              {t(UI_COPY.sources.shaLabel, locale)}{" "}
              {archive.contentSha256.slice(0, 12)}
            </span>
          ) : (
            <span className="mono-stamp" translate="no">
              {hostnameLabel}
            </span>
          )}
        </div>

        <p className="source-archive__title">{t(archive.title, locale)}</p>
        <blockquote className="source-archive__quote">
          {t(archive.quote, locale)}
        </blockquote>

        <div className="source-archive__actions">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={
              isDead
                ? "source-archive__action-btn source-archive__action-btn--muted"
                : "source-archive__action-btn source-archive__action-btn--primary"
            }
          >
            <span>
              {isDead
                ? t(UI_COPY.sources.openOriginalDead, locale)
                : t(UI_COPY.sources.openOriginal, locale)}
            </span>
            <span aria-hidden="true">↗</span>
          </a>

          {archive.waybackUrl ? (
            <a
              href={archive.waybackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={
                isDead
                  ? "source-archive__action-btn source-archive__action-btn--primary"
                  : "source-archive__action-btn"
              }
            >
              <span>{t(UI_COPY.sources.waybackLink, locale)}</span>
              <span aria-hidden="true">↗</span>
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
