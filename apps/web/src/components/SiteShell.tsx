/**
 * [INPUT]: 依赖 react、@tanstack/react-router 的 Link 与 useLocation、@modelapse/domain 的 Locale，依赖 ../lib/i18n、../lib/museum-types 与 ../lib/theme
 * [OUTPUT]: 导出 SiteShell 全站共享顶栏导航、中英无缝切换、暗夜/纸本主题切换与博物馆版权页脚组件
 * [POS]: apps/web/src/components 的全局外壳容器，零 Operator 运维入口、零全量快照导入，包裹全部公开双语博物馆路由
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, useLocation } from "@tanstack/react-router";
import type { Locale } from "@modelapse/domain";
import type { ReactNode } from "react";
import {
  SITE_NAME,
  UI_COPY,
  formatDateDot,
  switchLocalePathname,
  t,
} from "../lib/i18n";
import type { SiteStatsDTO } from "../lib/museum-types";
import { toggleColorScheme } from "../lib/theme";

export function SiteShell({
  locale,
  siteStats,
  children,
}: Readonly<{
  locale: Locale;
  siteStats?: SiteStatsDTO | undefined;
  children: ReactNode;
}>) {
  const location = useLocation();
  const targetLocale: Locale = locale === "zh" ? "en" : "zh";
  const switchHref = switchLocalePathname(location.pathname, targetLocale);

  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="header-inner">
          <Link
            to="/{-$locale}"
            params={{ locale }}
            className="brand-mark"
            aria-label={SITE_NAME}
          >
            <span className="brand-name" translate="no">
              {SITE_NAME}
            </span>
            <span className="brand-sub">
              {t(UI_COPY.siteTagline, locale)}
            </span>
          </Link>

          <nav className="site-nav" aria-label="Primary">
            <Link
              to="/{-$locale}"
              params={{ locale }}
              activeOptions={{ exact: true }}
              className="nav-link"
              activeProps={{ "aria-current": "page" }}
            >
              <span>{t(UI_COPY.nav.hall, locale)}</span>
            </Link>
            <Link
              to="/{-$locale}/eras"
              params={{ locale }}
              className="nav-link"
              activeProps={{ "aria-current": "page" }}
            >
              <span>{t(UI_COPY.nav.eras, locale)}</span>
            </Link>
            <Link
              to="/{-$locale}/models"
              params={{ locale }}
              className="nav-link"
              activeProps={{ "aria-current": "page" }}
            >
              <span>{t(UI_COPY.nav.models, locale)}</span>
            </Link>
            <Link
              to="/{-$locale}/templates"
              params={{ locale }}
              className="nav-link"
              activeProps={{ "aria-current": "page" }}
            >
              <span>{t(UI_COPY.nav.templates, locale)}</span>
            </Link>
            <Link
              to="/{-$locale}/compare"
              params={{ locale }}
              className="nav-link"
              activeProps={{ "aria-current": "page" }}
            >
              <span>{t(UI_COPY.nav.compare, locale)}</span>
            </Link>
            <Link
              to="/{-$locale}/journal"
              params={{ locale }}
              className="nav-link"
              activeProps={{ "aria-current": "page" }}
            >
              <span>{t(UI_COPY.nav.journal, locale)}</span>
            </Link>
          </nav>

          <div className="header-controls">
            <a
              href={switchHref}
              className="ctrl-btn"
              hrefLang={targetLocale === "en" ? "en" : "zh-CN"}
              translate="no"
            >
              <span>{locale === "zh" ? "EN" : "中文"}</span>
            </a>

            <button
              type="button"
              className="ctrl-btn"
              onClick={() => {
                toggleColorScheme();
              }}
            >
              <span className="theme-label-to-light">
                {t(UI_COPY.theme.toLight, locale)}
              </span>
              <span className="theme-label-to-dark">
                {t(UI_COPY.theme.toDark, locale)}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="site-main">{children}</main>

      <footer className="site-footer">
        <div className="footer-inner">
          <p className="footer-colophon">{t(UI_COPY.footer.colophon, locale)}</p>
          {siteStats ? (
            <div className="footer-meta">
              <span>
                <span>{t(UI_COPY.footer.compiledAt, locale)}</span>{" "}
                <span translate="no">{formatDateDot(siteStats.generatedAt)}</span>
              </span>
              <span translate="no">
                {`${siteStats.monumentCount} Monuments · ${siteStats.templateCount} Templates · ${siteStats.exhibitCount} Specimens`}
              </span>
            </div>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
