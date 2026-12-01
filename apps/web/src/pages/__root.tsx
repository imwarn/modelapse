/**
 * [INPUT]: 依赖 @tanstack/react-router、../styles/tokens.css?url、../styles/museum.css?url、../styles/exhibits.css?url、../components/SiteShell、../lib/i18n 与 ../lib/theme
 * [OUTPUT]: 导出 TanStack Router 根路由 Route，提供文档外壳、Favicon/Manifest/自托管字体 preload、theme-color、color-scheme 防闪烁内联脚本、双主题样式与全站 404 视图
 * [POS]: apps/web/src/pages 的 HTML 文档根壳，严格遵守 HeadContent 与 Scripts 渲染规范
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

/// <reference types="vite/client" />

import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
  useRouterState,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteShell } from "../components/SiteShell";
import { SITE_NAME, UI_COPY, resolveLocale, t } from "../lib/i18n";
import { THEME_INIT_SCRIPT } from "../lib/theme";
import exhibitsCss from "../styles/exhibits.css?url";
import museumCss from "../styles/museum.css?url";
import tokensCss from "../styles/tokens.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "application-name", content: SITE_NAME },
    ],
    links: [
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
      {
        rel: "preload",
        href: "/fonts/instrument-serif-latin-400.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: "/fonts/jetbrains-mono-latin-400.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "stylesheet", href: tokensCss },
      { rel: "stylesheet", href: museumCss },
      { rel: "stylesheet", href: exhibitsCss },
    ],
  }),
  component: Outlet,
  shellComponent: RootDocument,
  notFoundComponent: RootNotFound,
});

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const isEnglish = pathname === "/en" || pathname.startsWith("/en/");

  return (
    <html lang={isEnglish ? "en" : "zh-CN"} suppressHydrationWarning>
      <head>
        <meta
          name="color-scheme"
          content="light dark"
          suppressHydrationWarning
        />
        <meta
          name="theme-color"
          content="#f6f4ee"
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content="#0c1017"
          media="(prefers-color-scheme: dark)"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootNotFound() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const locale = resolveLocale(
    pathname === "/en" || pathname.startsWith("/en/") ? "en" : undefined,
  );

  return (
    <SiteShell locale={locale}>
      <section style={{ padding: "3rem 0" }}>
        <h1 className="display-title">{t(UI_COPY.notFound.title, locale)}</h1>
        <p className="lead-copy">{t(UI_COPY.notFound.body, locale)}</p>
        <div style={{ marginTop: "1.5rem" }}>
          <Link to="/{-$locale}" params={{ locale }} className="action-btn">
            {t(UI_COPY.notFound.backHome, locale)}
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
