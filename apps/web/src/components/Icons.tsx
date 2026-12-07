/**
 * [INPUT]: depends on React JSX runtime; pairs with .menu-icon CSS transitions in ../styles/museum.css
 * [OUTPUT]: exports unified zero-dependency SVG icon primitives (SunIcon, MoonIcon, MenuIcon, PrevIcon, NextIcon, PlayIcon, PauseIcon, LinkIcon, CheckIcon) on a consistent 20x20 grid
 * [POS]: apps/web/src/components shared UI icon library consumed by SiteShell, EvolutionStage, and CompareStagePage
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

export interface IconProps {
  readonly size?: number | undefined;
}

export interface MenuIconProps extends IconProps {
  readonly open: boolean;
}

export function SunIcon({ size = 15 }: Readonly<IconProps> = {}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10 2.2v2.1M10 15.7v2.1M2.2 10h2.1M15.7 10h2.1M4.5 4.5l1.5 1.5M14 14l1.5 1.5M15.5 4.5L14 6M6 14l-1.5 1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MoonIcon({ size = 15 }: Readonly<IconProps> = {}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M16.2 12.6A6.8 6.8 0 0 1 7.4 3.8a6.9 6.9 0 1 0 8.8 8.8Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MenuIcon({ open, size = 18 }: Readonly<MenuIconProps>) {
  return (
    <svg
      width={size}
      height={size}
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

export function PrevIcon({ size = 15 }: Readonly<IconProps> = {}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M12.5 4.5L7 10l5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function NextIcon({ size = 15 }: Readonly<IconProps> = {}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M7.5 4.5L13 10l-5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlayIcon({ size = 14 }: Readonly<IconProps> = {}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5.75 4L16 10l-10.25 6V4z" fill="currentColor" />
    </svg>
  );
}

export function PauseIcon({ size = 14 }: Readonly<IconProps> = {}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="5" y="4" width="3.5" height="12" rx="0.75" fill="currentColor" />
      <rect x="11.5" y="4" width="3.5" height="12" rx="0.75" fill="currentColor" />
    </svg>
  );
}

export function LinkIcon({ size = 15 }: Readonly<IconProps> = {}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M8.5 11.5l3-3M7.5 13.75l-1.4 1.4a2.48 2.48 0 1 1-3.5-3.5l1.4-1.4M12.5 6.25l1.4-1.4a2.48 2.48 0 1 1 3.5 3.5l-1.4 1.4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckIcon({ size = 15 }: Readonly<IconProps> = {}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M4.25 10.5l3.75 3.75L15.75 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
