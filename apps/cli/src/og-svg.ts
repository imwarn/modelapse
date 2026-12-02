/**
 * [INPUT]: 无外部运行依赖，纯 TypeScript SVG 原语与排版测量模块
 * [OUTPUT]: 导出 OG 画布与光栅版本常量（PALETTE/FONT_SERIF/FONT_SANS/FONT_MONO/OG_RASTER_VERSION）、strict XML 转义器 escapeXml、支持中文标点优先断行的 wrapDisplayLines、延时叠影切片品牌徽标 renderBrandMark 及天文台标本框原语
 * [POS]: apps/cli/src/og-cards.ts 的底层零依赖 SVG 排版、品牌徽标与安全转义原语模块
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

/* ========================================================================== */
/* Palette, Typography & Canvas Constants                                     */
/* ========================================================================== */

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
export const OG_RASTER_VERSION = "v1";

export const PALETTE = {
  bg: "#0C1017",
  bgDeep: "#090D13",
  frame: "#131924",
  inset: "#0D131D",
  border: "#253145",
  borderSoft: "#1C2536",
  gold: "#E5A93C",
  copper: "#C86D5E",
  blue: "#4F9DDE",
  ink: "#ECE8DF",
  muted: "#A4AEBF",
  subtle: "#737F96",
} as const;

export const FONT_SERIF =
  "'Songti SC', 'Noto Serif SC', Georgia, 'Times New Roman', serif";
export const FONT_SANS =
  "'PingFang SC', 'Hiragino Sans GB', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
export const FONT_MONO =
  "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

/* ========================================================================== */
/* Strict XML Escaping & CJK-Aware Line Wrapping                              */
/* ========================================================================== */

/**
 * Escapes XML special characters and strips illegal XML 1.0 control characters
 * so arbitrary prompt or model metadata can never corrupt generated SVG files.
 */
export function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function charVisualUnits(char: string, monospace = false): number {
  const code = char.codePointAt(0) ?? 0;
  if (code > 0x2e7f) return 1.0;
  if (monospace) return 0.62;
  if (
    char === " " ||
    char === "i" ||
    char === "l" ||
    char === "I" ||
    char === "." ||
    char === "," ||
    char === ":" ||
    char === ";"
  ) {
    return 0.38;
  }
  if (char === "W" || char === "M" || char === "—" || char === "…") {
    return 0.96;
  }
  if (code >= 0x41 && code <= 0x5a) {
    return 0.72;
  }
  return 0.62;
}

function measureVisualUnits(text: string, monospace = false): number {
  let total = 0;
  for (const ch of text) {
    total += charVisualUnits(ch, monospace);
  }
  return total;
}

function truncateLine(
  text: string,
  maxUnits: number,
  monospace = false,
): string {
  const target = Math.max(2, maxUnits - 1);
  let out = "";
  let units = 0;
  for (const ch of text) {
    const next = units + charVisualUnits(ch, monospace);
    if (next > target) break;
    out += ch;
    units = next;
  }
  return `${out.trimEnd()}…`;
}

export function wrapDisplayLines(
  rawText: string,
  maxUnits: number,
  maxLines: number,
  monospace = false,
): string[] {
  const normalized = rawText.replace(/\s+/g, " ").trim();
  if (!normalized || maxLines <= 0) return [];

  const lines: string[] = [];
  let cursor = 0;
  const chars = [...normalized];

  const CJK_BREAK_AFTER = new Set(["，", "、", "：", "；", "。", "！", "—"]);

  while (cursor < chars.length && lines.length < maxLines) {
    let units = 0;
    let end = cursor;
    let lastSpace = -1;
    let lastCjkBreak = -1;

    while (end < chars.length) {
      const ch = chars[end]!;
      const nextUnits = units + charVisualUnits(ch, monospace);
      if (nextUnits > maxUnits) break;
      if (ch === " ") lastSpace = end;
      if (CJK_BREAK_AFTER.has(ch)) lastCjkBreak = end + 1;
      units = nextUnits;
      end += 1;
    }

    if (end >= chars.length) {
      lines.push(chars.slice(cursor).join("").trim());
      cursor = chars.length;
      break;
    }

    if (lines.length === maxLines - 1) {
      lines.push(
        truncateLine(chars.slice(cursor).join("").trim(), maxUnits, monospace),
      );
      break;
    }

    // Prefer breaking after CJK clause punctuation or at Latin spaces when fill ratio stays balanced
    let breakAt = end;
    if (
      lastCjkBreak > cursor &&
      lastCjkBreak - cursor >= Math.floor((end - cursor) * 0.5)
    ) {
      breakAt = lastCjkBreak;
    } else if (
      lastSpace > cursor &&
      lastSpace - cursor >= Math.floor((end - cursor) * 0.55)
    ) {
      breakAt = lastSpace;
    }

    const segment = chars.slice(cursor, breakAt).join("").trim();
    lines.push(segment || chars.slice(cursor, end).join(""));
    cursor = breakAt;
    while (cursor < chars.length && chars[cursor] === " ") {
      cursor += 1;
    }
  }

  return lines;
}

export function formatDateDot(isoDate: string): string {
  return isoDate.slice(0, 10).replaceAll("-", ".");
}

export function formatVersionBadge(version: string): string {
  const cleaned = version.trim().replace(/^@+/, "");
  return cleaned.startsWith("v") ? cleaned : `v${cleaned}`;
}

/* ========================================================================== */
/* Reusable Observatory SVG Primitives                                        */
/* ========================================================================== */

export function renderPill(options: {
  readonly x: number;
  readonly y: number;
  readonly label: string;
  readonly color: string;
  readonly fontSize?: number;
  readonly alignRight?: boolean;
  readonly filled?: boolean;
}): { readonly svg: string; readonly width: number } {
  const fontSize = options.fontSize ?? 15;
  const width = Math.max(76, Math.round(measureVisualUnits(options.label) * fontSize + 32));
  const height = Math.round(fontSize * 2.05);
  const rectX = options.alignRight ? options.x - width : options.x;
  const textX = rectX + width / 2;
  const textY = options.y + height / 2 + fontSize * 0.35;
  const fill = options.filled ? options.color : PALETTE.inset;
  const fillOpacity = options.filled ? "0.18" : "0.95";

  const svg =
    `<rect x="${rectX}" y="${options.y}" width="${width}" height="${height}" rx="${Math.round(height / 2)}" fill="${fill}" fill-opacity="${fillOpacity}" stroke="${options.color}" stroke-opacity="0.72" stroke-width="1.2"/>` +
    `<text x="${textX}" y="${textY}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${fontSize}" font-weight="600" fill="${options.color}">${escapeXml(options.label)}</text>`;

  return { svg, width };
}

export function renderPillRow(
  items: readonly { readonly label: string; readonly color: string }[],
  startX: number,
  y: number,
  maxRightX: number,
  fontSize = 15,
): string {
  const parts: string[] = [];
  let cursorX = startX;
  for (const item of items) {
    const pill = renderPill({
      x: cursorX,
      y,
      label: item.label,
      color: item.color,
      fontSize,
    });
    if (cursorX + pill.width > maxRightX) break;
    parts.push(pill.svg);
    cursorX += pill.width + 12;
  }
  return parts.join("\n  ");
}

export function renderTextLines(options: {
  readonly x: number;
  readonly y: number;
  readonly lines: readonly string[];
  readonly lineHeight: number;
  readonly fontSize: number;
  readonly fontFamily: string;
  readonly fill: string;
  readonly fontWeight?: string;
}): string {
  const weightAttr = options.fontWeight
    ? ` font-weight="${options.fontWeight}"`
    : "";
  return options.lines
    .map(
      (line, index) =>
        `<text x="${options.x}" y="${options.y + index * options.lineHeight}" font-family="${options.fontFamily}" font-size="${options.fontSize}"${weightAttr} fill="${options.fill}">${escapeXml(line)}</text>`,
    )
    .join("\n  ");
}

export function renderHeadingBlock(options: {
  readonly title: string;
  readonly lead: string;
  readonly isEn: boolean;
  readonly titleFontSize?: number;
}): string {
  const titleFontSize = options.titleFontSize ?? 40;
  const titleMaxUnits = Math.floor((1024 * 0.94) / titleFontSize);
  return [
    renderTextLines({
      x: 88,
      y: 170,
      lines: wrapDisplayLines(options.title, titleMaxUnits, 1),
      lineHeight: 50,
      fontSize: titleFontSize,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
      fontWeight: "700",
    }),
    renderTextLines({
      x: 88,
      y: 222,
      lines: wrapDisplayLines(options.lead, options.isEn ? 48 : 44, 2),
      lineHeight: 28,
      fontSize: 19,
      fontFamily: FONT_SANS,
      fill: PALETTE.muted,
    }),
  ].join("\n  ");
}

export function renderMetricGrid(
  items: readonly {
    readonly value: string;
    readonly label: string;
    readonly color: string;
  }[],
  y: number,
): string {
  return items
    .map((item, idx) => {
      const x = 88 + idx * 260;
      return [
        `<rect x="${x}" y="${y}" width="242" height="104" rx="10" fill="${PALETTE.inset}" stroke="${PALETTE.border}" stroke-width="1.2"/>`,
        `<text x="${x + 22}" y="${y + 52}" font-family="${FONT_MONO}" font-size="38" font-weight="700" fill="${item.color}">${escapeXml(item.value)}</text>`,
        `<text x="${x + 22}" y="${y + 84}" font-family="${FONT_SANS}" font-size="14" fill="${PALETTE.muted}">${escapeXml(item.label)}</text>`,
      ].join("\n  ");
    })
    .join("\n  ");
}

/**
 * Renders the unified Modelapse Time-Lapse Frames emblem (32x32 base coordinate grid)
 * scaled cleanly into OG social cards.
 */
export function renderBrandMark(x: number, y: number, size = 24): string {
  const scale = Number((size / 32).toFixed(4));
  return [
    `<g transform="translate(${x} ${y}) scale(${scale})">`,
    `      <path d="M 3 14 H 5 A 1 1 0 0 1 6 15 V 25 A 1 1 0 0 0 7 26 H 17 A 1 1 0 0 1 18 27 V 29 A 1 1 0 0 1 17 30 H 4 A 2 2 0 0 1 2 28 V 15 A 1 1 0 0 1 3 14 Z" fill="${PALETTE.subtle}"/>`,
    `      <path d="M 9 8 H 11 A 1 1 0 0 1 12 9 V 19 A 1 1 0 0 0 13 20 H 23 A 1 1 0 0 1 24 21 V 23 A 1 1 0 0 1 23 24 H 10 A 2 2 0 0 1 8 22 V 9 A 1 1 0 0 1 9 8 Z" fill="${PALETTE.copper}"/>`,
    `      <path fill-rule="evenodd" clip-rule="evenodd" d="M 16 2 H 28 A 2 2 0 0 1 30 4 V 16 A 2 2 0 0 1 28 18 H 16 A 2 2 0 0 1 14 16 V 4 A 2 2 0 0 1 16 2 Z M 19 6 A 1 1 0 0 0 18 7 V 13 A 1 1 0 0 0 19 14 H 25 A 1 1 0 0 0 26 13 V 7 A 1 1 0 0 0 25 6 H 19 Z" fill="${PALETTE.gold}"/>`,
    `    </g>`,
  ].join("\n");
}

export function renderPosterShell(options: {
  readonly ariaLabel: string;
  readonly eyebrow: string;
  readonly topBadgeLabel: string;
  readonly topBadgeColor: string;
  readonly bodySvg: string;
  readonly footerLeft: string;
  readonly footerRight: string;
}): string {
  const topPill = renderPill({
    x: 1112,
    y: 66,
    label: options.topBadgeLabel,
    color: options.topBadgeColor,
    fontSize: 15,
    alignRight: true,
    filled: true,
  });

  const eyebrowBudgetPx = Math.max(160, 1112 - topPill.width - 28 - 282);
  const safeEyebrow =
    wrapDisplayLines(
      options.eyebrow,
      Math.floor((eyebrowBudgetPx * 0.94) / 16),
      1,
    )[0] ?? options.eyebrow;

  const footerRightWidthPx = measureVisualUnits(options.footerRight, true) * 15;
  const footerLeftBudgetPx = Math.max(
    240,
    1112 - 88 - footerRightWidthPx - 28,
  );
  const safeFooterLeft =
    wrapDisplayLines(
      options.footerLeft,
      Math.floor((footerLeftBudgetPx * 0.96) / 15),
      1,
      true,
    )[0] ?? options.footerLeft;

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<!-- og-raster:${OG_RASTER_VERSION} -->`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}" role="img" aria-label="${escapeXml(options.ariaLabel)}">`,
    `  <defs>`,
    `    <linearGradient id="bg-grad" x1="0" y1="0" x2="1" y2="1">`,
    `      <stop offset="0%" stop-color="${PALETTE.bg}"/>`,
    `      <stop offset="100%" stop-color="${PALETTE.bgDeep}"/>`,
    `    </linearGradient>`,
    `    <radialGradient id="gold-burst" cx="85%" cy="18%" r="48%">`,
    `      <stop offset="0%" stop-color="${PALETTE.gold}" stop-opacity="0.16"/>`,
    `      <stop offset="55%" stop-color="${PALETTE.copper}" stop-opacity="0.06"/>`,
    `      <stop offset="100%" stop-color="${PALETTE.bg}" stop-opacity="0"/>`,
    `    </radialGradient>`,
    `    <linearGradient id="accent-bar" x1="0" y1="0" x2="1" y2="0">`,
    `      <stop offset="0%" stop-color="${PALETTE.gold}"/>`,
    `      <stop offset="58%" stop-color="${PALETTE.copper}"/>`,
    `      <stop offset="100%" stop-color="${PALETTE.blue}"/>`,
    `    </linearGradient>`,
    `    <pattern id="obs-grid" width="40" height="40" patternUnits="userSpaceOnUse">`,
    `      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1A2334" stroke-width="1" stroke-opacity="0.45"/>`,
    `    </pattern>`,
    `  </defs>`,
    `  <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#bg-grad)"/>`,
    `  <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#obs-grid)"/>`,
    `  <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#gold-burst)"/>`,
    `  <rect x="44" y="40" width="1112" height="550" rx="14" fill="${PALETTE.frame}" fill-opacity="0.96" stroke="${PALETTE.border}" stroke-width="1.5"/>`,
    `  <rect x="45" y="40" width="1110" height="4" rx="2" fill="url(#accent-bar)"/>`,
    `  <path d="M 44 62 L 44 40 L 66 40 M 1134 40 L 1156 40 L 1156 62 M 44 568 L 44 590 L 66 590 M 1134 590 L 1156 590 L 1156 568" fill="none" stroke="${PALETTE.gold}" stroke-width="2" stroke-opacity="0.7"/>`,
    `  <g opacity="0.22" stroke="${PALETTE.gold}" fill="none">`,
    `    <circle cx="1055" cy="195" r="78" stroke-dasharray="3 7" stroke-width="1"/>`,
    `    <circle cx="1055" cy="195" r="42" stroke-opacity="0.6" stroke-width="1"/>`,
    `    <path d="M 1055 102 L 1055 288 M 962 195 L 1148 195 M 990 130 L 1120 260 M 1120 130 L 990 260" stroke-opacity="0.35" stroke-width="1"/>`,
    `    <circle cx="1055" cy="195" r="4" fill="${PALETTE.gold}"/>`,
    `  </g>`,
    `  <g>`,
    `    ${renderBrandMark(88, 71, 24)}`,
    `    <text x="122" y="90" font-family="${FONT_MONO}" font-size="18" font-weight="700" letter-spacing="3" fill="${PALETTE.gold}">MODELAPSE</text>`,
    `    <line x1="266" y1="73" x2="266" y2="94" stroke="${PALETTE.border}" stroke-width="1.5"/>`,
    `    <text x="282" y="90" font-family="${FONT_SANS}" font-size="16" font-weight="500" fill="${PALETTE.muted}">${escapeXml(safeEyebrow)}</text>`,
    `    ${topPill.svg}`,
    `  </g>`,
    `  ${options.bodySvg}`,
    `  <line x1="88" y1="522" x2="1112" y2="522" stroke="${PALETTE.borderSoft}" stroke-width="1.5"/>`,
    `  <text x="88" y="556" font-family="${FONT_MONO}" font-size="15" fill="${PALETTE.subtle}">${escapeXml(safeFooterLeft)}</text>`,
    `  <text x="1112" y="556" text-anchor="end" font-family="${FONT_MONO}" font-size="15" font-weight="600" fill="${PALETTE.gold}">${escapeXml(options.footerRight)}</text>`,
    `</svg>`,
    "",
  ].join("\n");
}
