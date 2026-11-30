/**
 * [INPUT]: 依赖浏览器 localStorage、matchMedia("(prefers-color-scheme: dark)") 与 document.head 的 color-scheme meta 元素
 * [OUTPUT]: 导出 THEME_INIT_SCRIPT、getResolvedTheme、toggleColorScheme 与 subscribeThemeChange 主题状态控制器
 * [POS]: apps/web/src/lib 的双主题同步模块，严格遵循 modern-web-guidance dark-mode-toggle 规范并向沙盒 iframe 传递解析主题
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

export type ResolvedTheme = "dark" | "light";

const STORAGE_KEY = "color-scheme";
const THEME_EVENT = "modelapse:theme-change";

/**
 * Minimal blocking inline script placed immediately after <meta name="color-scheme" content="light dark" />
 * to prevent FOUC when the user has pinned an explicit light/dark override.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("color-scheme");if(s==="light"||s==="dark"){var m=document.querySelector('meta[name="color-scheme"]');if(m){m.setAttribute("content",s);}document.documentElement.dataset.theme=s;}}catch(e){}})();`;

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || !window.matchMedia) {
    return "dark";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readStoredTheme(): ResolvedTheme | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function applyThemeToDocument(override: ResolvedTheme | null): void {
  if (typeof document === "undefined") {
    return;
  }
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", override ?? "light dark");
  }
  if (override) {
    document.documentElement.dataset.theme = override;
  } else {
    delete document.documentElement.dataset.theme;
  }
}

export function getResolvedTheme(): ResolvedTheme {
  const stored = readStoredTheme();
  return stored ?? getSystemTheme();
}

export function toggleColorScheme(): ResolvedTheme {
  const current = getResolvedTheme();
  const target: ResolvedTheme = current === "dark" ? "light" : "dark";
  const system = getSystemTheme();

  if (target === system) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Apply in-memory even if storage is restricted.
    }
    applyThemeToDocument(null);
  } else {
    try {
      window.localStorage.setItem(STORAGE_KEY, target);
    } catch {
      // Apply in-memory even if storage is restricted.
    }
    applyThemeToDocument(target);
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: target }));
  }

  return target;
}

export function subscribeThemeChange(
  listener: (theme: ResolvedTheme) => void,
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const emitCurrent = () => {
    listener(getResolvedTheme());
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) {
      return;
    }
    const stored = readStoredTheme();
    applyThemeToDocument(stored);
    emitCurrent();
  };

  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  // Never clear a stored override when system preference changes to match it.
  const handleMediaChange = () => {
    emitCurrent();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(THEME_EVENT, emitCurrent);
  mediaQuery.addEventListener("change", handleMediaChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(THEME_EVENT, emitCurrent);
    mediaQuery.removeEventListener("change", handleMediaChange);
  };
}
