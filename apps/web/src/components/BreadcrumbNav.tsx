/**
 * [INPUT]: depends on react, @tanstack/react-router Link, @modelapse/domain Locale, and ../lib/i18n localeParamFor
 * [OUTPUT]: exports BreadcrumbNav semantic `<nav><ol><li><Link aria-current="page">` breadcrumb trail component and BreadcrumbTrailItem type
 * [POS]: apps/web/src/components accessible page hierarchy indicator aligned with JSON-LD BreadcrumbList across detail & article routes
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link } from "@tanstack/react-router";
import type { Locale } from "@modelapse/domain";
import { localeParamFor } from "../lib/i18n";

export type BreadcrumbTrailItem =
  | {
      readonly label: string;
      readonly to: "/{-$locale}";
      readonly params?: undefined;
    }
  | {
      readonly label: string;
      readonly to: "/{-$locale}/models";
      readonly params?: undefined;
    }
  | {
      readonly label: string;
      readonly to: "/{-$locale}/models/$modelSlug";
      readonly params: { readonly modelSlug: string };
    }
  | {
      readonly label: string;
      readonly to: "/{-$locale}/templates";
      readonly params?: undefined;
    }
  | {
      readonly label: string;
      readonly to: "/{-$locale}/templates/$templateSlug";
      readonly params: { readonly templateSlug: string };
    }
  | {
      readonly label: string;
      readonly to: "/{-$locale}/exhibits/$exhibitId";
      readonly params: { readonly exhibitId: string };
    }
  | {
      readonly label: string;
      readonly to: "/{-$locale}/journal";
      readonly params?: undefined;
    }
  | {
      readonly label: string;
      readonly to: "/{-$locale}/journal/$slug";
      readonly params: { readonly slug: string };
    };

export function BreadcrumbNav({
  locale,
  items,
}: Readonly<{
  locale: Locale;
  items: readonly BreadcrumbTrailItem[];
}>) {
  if (items.length === 0) {
    return null;
  }

  const localeParam = localeParamFor(locale);
  const ariaLabel = locale === "en" ? "Breadcrumbs" : "面包屑导航";

  return (
    <nav className="breadcrumb" aria-label={ariaLabel}>
      <ol>
        {items.map((item, index) => {
          const isCurrent = index === items.length - 1;
          const currentAttr = isCurrent ? ("page" as const) : undefined;
          const linkParams = {
            locale: localeParam,
            ...(item.params ?? {}),
          } as never;

          return (
            <li key={`${item.to}-${index}`}>
              <Link
                to={item.to}
                params={linkParams}
                aria-current={currentAttr}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
