/**
 * [INPUT]: 依赖 @tanstack/react-router 的 Outlet、createFileRoute、notFound，依赖 ../components/SiteShell、../lib/i18n 与 ../lib/museum-server
 * [OUTPUT]: 导出 /{-$locale} 双语布局路由 Route，校验可选前缀并将轻量馆藏统计通过 loader 注入 SiteShell
 * [POS]: apps/web/src/pages 的双语前缀守卫与 SiteShell 容器路由，零客户端全量快照导入
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Outlet, createFileRoute, notFound } from "@tanstack/react-router";
import { SiteShell } from "../components/SiteShell";
import { localeParamFor, resolveLocale } from "../lib/i18n";
import { getSiteStatsFn } from "../lib/museum-server";

export const Route = createFileRoute("/{-$locale}")({
  params: {
    parse: ({ locale }) => {
      if (locale !== undefined && locale !== "en") {
        throw notFound();
      }
      return { locale: resolveLocale(locale) };
    },
    stringify: ({ locale }) => ({
      locale: localeParamFor(locale),
    }),
  },
  loader: () => getSiteStatsFn(),
  component: LocaleLayout,
});

function LocaleLayout() {
  const { locale } = Route.useParams();
  const siteStats = Route.useLoaderData();

  return (
    <SiteShell locale={locale} siteStats={siteStats}>
      <Outlet />
    </SiteShell>
  );
}
