/**
 * [INPUT]: 依赖 react、@modelapse/domain 的 MuseumExhibit 与 Locale，依赖 ../lib/i18n 与 ../lib/theme
 * [OUTPUT]: 导出 ExhibitStageView 通用标本渲染组件，支持内联 SVG、零外联隔离 iframe 沙盒、文学/对话排版卡与代码 Diff 高亮
 * [POS]: apps/web/src/components 的核心展品画框，被首页演化舞台、模型纪念碑墙、展品详情页与跨代对决台复用
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { Locale, MuseumExhibit } from "@modelapse/domain";
import { useEffect, useState } from "react";
import { UI_COPY, t } from "../lib/i18n";
import {
  getResolvedTheme,
  subscribeThemeChange,
  type ResolvedTheme,
} from "../lib/theme";

export interface ExhibitStageViewProps {
  readonly exhibit: MuseumExhibit;
  readonly locale: Locale;
  readonly size?: "compact" | "default" | "tall";
  readonly autoLaunchSandbox?: boolean;
}

export function ExhibitStageView({
  exhibit,
  locale,
  size = "default",
  autoLaunchSandbox = false,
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

  if (exhibit.renderMode === "svg") {
    return (
      <div key={`${exhibit.id}-svg`} className={frameClass}>
        <div
          key={exhibit.id}
          className="svg-plate"
          role="img"
          aria-label={t(exhibit.title, locale)}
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
              title={t(exhibit.title, locale)}
              src={sandboxSrc}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              loading="lazy"
            />
            <div className="sandbox-bar">
              <span>{t(UI_COPY.stage.sandboxNotice, locale)}</span>
              <button
                type="button"
                className="ctrl-btn"
                onClick={() => setReloadNonce((n) => n + 1)}
              >
                <span>{t(UI_COPY.stage.reloadSandbox, locale)}</span>
              </button>
            </div>
          </>
        ) : (
          <div key={`${exhibit.id}-curtain`} className="sandbox-curtain">
            <span className="mono-stamp" translate="no">
              {`HTML · ${(exhibit.proof.sizeBytes / 1024).toFixed(1)} KB`}
            </span>
            <p className="plate-title">{t(exhibit.title, locale)}</p>
            <p className="lead-copy" style={{ marginTop: 0, fontSize: "0.9rem" }}>
              {t(exhibit.excerpt, locale)}
            </p>
            <button
              type="button"
              className="action-btn"
              onClick={() => setSandboxActive(true)}
            >
              <span>{t(UI_COPY.stage.launchSandbox, locale)}</span>
            </button>
            <span className="mono-stamp">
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
        <pre key={exhibit.id} className="code-diff-specimen" translate="no">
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
      <div key={exhibit.id} className="text-specimen">
        {exhibit.payload}
      </div>
    </div>
  );
}
