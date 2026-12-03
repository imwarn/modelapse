/**
 * [INPUT]: depends on react, @tanstack/react-router Link & useLocation, @modelapse/domain Locale, ./BrandMark, ../lib/i18n, ../lib/museum-types, and ../lib/theme
 * [OUTPUT]: exports SiteShell shared layout with skip link, BrandMark lockup, responsive single-nav mobile drawer (compositor-only transition + inert focus guard), WCAG 2.5.3 Label-in-Name compliant query/hash-preserving locale switcher and SVG icon theme toggle, and localized archival footer
 * [POS]: apps/web/src/components global document chrome wrapping every public bilingual museum route with zero operator routes and zero full-snapshot imports
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link, useLocation } from "@tanstack/react-router";
import type { Locale } from "@modelapse/domain";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  REPOSITORY_URL,
  SITE_NAME,
  UI_COPY,
  formatCatalogStats,
  formatDateDot,
  switchLocalePathname,
  t,
} from "../lib/i18n";
import type { SiteStatsDTO } from "../lib/museum-types";
import { toggleColorScheme } from "../lib/theme";
import { BrandMark } from "./BrandMark";

function SunIcon() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="10" cy="10" r="3.6" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M10 2.2v2.1M10 15.7v2.1M2.2 10h2.1M15.7 10h2.1M4.5 4.5l1.5 1.5M14 14l1.5 1.5M15.5 4.5L14 6M6 14l-1.5 1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M16.2 12.6A6.8 6.8 0 0 1 7.4 3.8a6.9 6.9 0 1 0 8.8 8.8Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MenuIcon({ open }: Readonly<{ open: boolean }>) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 20 20"
      fill="none"
      className={open ? "menu-icon is-open" : "menu-icon"}
      aria-hidden="true"
      focusable="false"
    >
      <rect
        className="menu-icon__line menu-icon__line--top"
        x="3.5"
        y="4.65"
        width="13"
        height="1.7"
        rx="0.85"
        fill="currentColor"
      />
      <rect
        className="menu-icon__line menu-icon__line--mid"
        x="3.5"
        y="9.15"
        width="13"
        height="1.7"
        rx="0.85"
        fill="currentColor"
      />
      <rect
        className="menu-icon__line menu-icon__line--bot"
        x="3.5"
        y="13.65"
        width="13"
        height="1.7"
        rx="0.85"
        fill="currentColor"
      />
    </svg>
  );
}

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
  const navMenuId = useId();
  const headerRef = useRef<HTMLElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  const targetLocale: Locale = locale === "zh" ? "en" : "zh";
  const baseSwitchPath = switchLocalePathname(location.pathname, targetLocale);
  const searchStr = location.searchStr ?? "";
  const rawHash = location.hash ?? "";
  const hashStr = rawHash
    ? rawHash.startsWith("#")
      ? rawHash
      : `#${rawHash}`
    : "";
  const switchHref = `${baseSwitchPath}${searchStr}${hashStr}`;

  // Track compact drawer breakpoint client-side so SSR desktop <nav> is never inert.
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia("(max-width: 959px)");
    const syncCompact = () => {
      setIsCompactViewport(mq.matches);
      if (!mq.matches) {
        setMobileMenuOpen(false);
      }
    };
    syncCompact();
    mq.addEventListener("change", syncCompact);
    return () => {
      mq.removeEventListener("change", syncCompact);
    };
  }, []);

  // Close mobile drawer automatically on route change.
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.searchStr, location.hash]);

  // Allow Escape or clicking outside the header to dismiss the mobile navigation drawer.
  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        headerRef.current &&
        target instanceof Node &&
        !headerRef.current.contains(target)
      ) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [mobileMenuOpen]);

  const navItems = [
    {
      key: "hall",
      to: "/{-$locale}" as const,
      exact: true,
      label: t(UI_COPY.nav.hall, locale),
    },
    {
      key: "eras",
      to: "/{-$locale}/eras" as const,
      exact: false,
      label: t(UI_COPY.nav.eras, locale),
    },
    {
      key: "models",
      to: "/{-$locale}/models" as const,
      exact: false,
      label: t(UI_COPY.nav.models, locale),
    },
    {
      key: "templates",
      to: "/{-$locale}/templates" as const,
      exact: false,
      label: t(UI_COPY.nav.templates, locale),
    },
    {
      key: "compare",
      to: "/{-$locale}/compare" as const,
      exact: false,
      label: t(UI_COPY.nav.compare, locale),
    },
    {
      key: "journal",
      to: "/{-$locale}/journal" as const,
      exact: false,
      label: t(UI_COPY.nav.journal, locale),
    },
    {
      key: "curators",
      to: "/{-$locale}/curators" as const,
      exact: false,
      label: t(UI_COPY.nav.curators, locale),
    },
  ];

  return (
    <div className="site-shell">
      <a href="#main-content" className="skip-link">
        {t(UI_COPY.a11y.skipToMain, locale)}
      </a>

      <header
        ref={headerRef}
        className={`site-header ${mobileMenuOpen ? "is-menu-open" : ""}`}
      >
        <div className="header-inner">
          <Link
            to="/{-$locale}"
            params={{ locale }}
            className="brand-mark"
          >
            <BrandMark size={26} decorative className="brand-mark__icon" />
            <span className="brand-mark__wordmark">
              <span className="brand-name" translate="no">
                {SITE_NAME}
              </span>
              <span className="brand-sub">
                {t(UI_COPY.siteTaglineShort, locale)}
              </span>
            </span>
          </Link>

          <nav
            className={`site-nav ${mobileMenuOpen ? "is-open" : ""}`}
            aria-label={t(UI_COPY.a11y.primaryNav, locale)}
            inert={isCompactViewport && !mobileMenuOpen}
          >
            <ul id={navMenuId} className="site-nav__list">
              {navItems.map((item) => (
                <li key={item.key} className="site-nav__item">
                  <Link
                    to={item.to}
                    params={{ locale }}
                    {...(item.exact ? { activeOptions: { exact: true } } : {})}
                    className="nav-link"
                    activeProps={{ "aria-current": "page" }}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="header-controls">
            <a
              href={switchHref}
              className="ctrl-btn ctrl-btn--locale"
              hrefLang={targetLocale === "en" ? "en" : "zh-CN"}
              title={t(UI_COPY.a11y.switchLanguage, locale)}
              translate="no"
            >
              <span>{locale === "zh" ? "EN" : "中文"}</span>
              <span className="sr-only">
                {" — "}
                {t(UI_COPY.a11y.switchLanguage, locale)}
              </span>
            </a>

            <button
              type="button"
              className="ctrl-btn ctrl-btn--theme"
              title={t(UI_COPY.a11y.toggleTheme, locale)}
              onClick={() => {
                toggleColorScheme();
              }}
            >
              <span className="theme-label-to-light">
                <SunIcon />
                <span className="ctrl-btn__label">
                  {t(UI_COPY.theme.toLight, locale)}
                </span>
                <span className="sr-only">
                  {" — "}
                  {t(UI_COPY.a11y.toggleTheme, locale)}
                </span>
              </span>
              <span className="theme-label-to-dark">
                <MoonIcon />
                <span className="ctrl-btn__label">
                  {t(UI_COPY.theme.toDark, locale)}
                </span>
                <span className="sr-only">
                  {" — "}
                  {t(UI_COPY.a11y.toggleTheme, locale)}
                </span>
              </span>
            </button>

            <button
              ref={menuButtonRef}
              type="button"
              className="ctrl-btn menu-toggle-btn"
              aria-expanded={mobileMenuOpen}
              aria-controls={navMenuId}
              aria-label={t(UI_COPY.a11y.mobileMenu, locale)}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <MenuIcon open={mobileMenuOpen} />
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="site-main" tabIndex={-1}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <div className="footer-brand__lockup">
              <BrandMark size={20} decorative className="brand-mark__icon" />
              <span className="footer-brand__name" translate="no">
                {SITE_NAME}
              </span>
              <span className="footer-brand__tagline">
                {t(UI_COPY.siteTaglineShort, locale)}
              </span>
            </div>
            <p className="footer-colophon">
              {t(UI_COPY.footer.colophon, locale)}
            </p>
          </div>

          <nav
            className="footer-nav"
            aria-label={t(UI_COPY.footer.quickLinks, locale)}
          >
            <div className="footer-nav__heading mono-stamp">
              {t(UI_COPY.footer.quickLinks, locale)}
            </div>
            <ul className="footer-nav__list">
              <li>
                <Link
                  to="/{-$locale}/eras"
                  params={{ locale }}
                  className="footer-link"
                >
                  {t(UI_COPY.nav.eras, locale)}
                </Link>
              </li>
              <li>
                <Link
                  to="/{-$locale}/models"
                  params={{ locale }}
                  className="footer-link"
                >
                  {t(UI_COPY.nav.models, locale)}
                </Link>
              </li>
              <li>
                <Link
                  to="/{-$locale}/templates"
                  params={{ locale }}
                  className="footer-link"
                >
                  {t(UI_COPY.nav.templates, locale)}
                </Link>
              </li>
              <li>
                <Link
                  to="/{-$locale}/compare"
                  params={{ locale }}
                  className="footer-link"
                >
                  {t(UI_COPY.nav.compare, locale)}
                </Link>
              </li>
              <li>
                <Link
                  to="/{-$locale}/journal"
                  params={{ locale }}
                  className="footer-link"
                >
                  {t(UI_COPY.nav.journal, locale)}
                </Link>
              </li>
              <li>
                <Link
                  to="/{-$locale}/curators"
                  params={{ locale }}
                  className="footer-link"
                >
                  {t(UI_COPY.nav.curators, locale)}
                </Link>
              </li>
              <li>
                <a href="/llms.txt" className="footer-link">
                  {t(UI_COPY.footer.llmsGuide, locale)}
                </a>
              </li>
              <li>
                <a
                  href={REPOSITORY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link"
                >
                  {t(UI_COPY.footer.githubRepo, locale)}
                </a>
              </li>
            </ul>
          </nav>

          {siteStats ? (
            <div className="footer-meta">
              <span className="footer-meta__line">
                <span>{t(UI_COPY.footer.compiledAt, locale)}</span>{" "}
                <span translate="no">{formatDateDot(siteStats.generatedAt)}</span>
              </span>
              <span className="footer-meta__stats">
                {formatCatalogStats(siteStats, locale)}
              </span>
            </div>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
