/**
 * [INPUT]: 依赖 node:fs/promises、node:path、@modelapse/domain 的博物馆领域契约及 ./og-svg.js 的天文台 SVG 原语
 * [OUTPUT]: 导出 buildMuseumOgCards、writeMuseumOgCardsWithDiff、writeMuseumOgCards 并重导出 escapeXml 与 wrapDisplayLines，生成全站双语 1200×630 OG 海报并按字节比对跳过未变写入
 * [POS]: apps/cli 的编译期 OG 藏品海报编排器，由 compiler.ts 调用并输出至 apps/web/public/og/，与 apps/web/src/lib/seo.ts 路径契约 100% 对齐
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  ARCHETYPE_LABELS,
  EXHIBIT_HALL_LABELS,
  computeLifespanDays,
  pickLocale,
  supportedLocales,
  type EraChapter,
  type ExhibitTemplate,
  type JournalArticle,
  type JournalCategory,
  type Locale,
  type ModelMonument,
  type MonumentLifecycleStatus,
  type MuseumCatalogIndex,
  type MuseumExhibit,
} from "@modelapse/domain";
import {
  FONT_MONO,
  FONT_SANS,
  FONT_SERIF,
  PALETTE,
  escapeXml,
  formatDateDot,
  formatVersionBadge,
  renderHeadingBlock,
  renderMetricGrid,
  renderPillRow,
  renderPosterShell,
  renderTextLines,
  wrapDisplayLines,
} from "./og-svg.js";

export { escapeXml, wrapDisplayLines };

export interface OgCardArtifact {
  readonly relativePath: string;
  readonly svg: string;
}

export interface BuildOgCardsInput {
  readonly catalog: MuseumCatalogIndex;
  readonly exhibitsByModel: Readonly<Record<string, readonly MuseumExhibit[]>>;
  readonly exhibitsByTemplate: Readonly<Record<string, readonly MuseumExhibit[]>>;
}

const LIFECYCLE_BADGE: Record<
  MonumentLifecycleStatus,
  { readonly zh: string; readonly en: string; readonly color: string }
> = {
  retired: { zh: "已化作烟花", en: "RETIRED FIREWORK", color: PALETTE.copper },
  sunset_announced: { zh: "即将谢幕", en: "SUNSET SCHEDULED", color: PALETTE.gold },
  active: { zh: "仍在发光", en: "STILL LIT", color: PALETTE.blue },
};

const JOURNAL_CATEGORY_BADGE: Record<
  JournalCategory,
  { readonly zh: string; readonly en: string; readonly color: string }
> = {
  obituary: { zh: "退役悼词", en: "MODEL OBITUARY", color: PALETTE.copper },
  evolution_study: { zh: "演化考据", en: "EVOLUTION STUDY", color: PALETTE.gold },
  curatorial_essay: { zh: "策展手记", en: "CURATORIAL ESSAY", color: PALETTE.blue },
};

/* ========================================================================== */
/* Section Index Posters (Home / Eras / Compare / Models / Templates / Journal)*/
/* ========================================================================== */

function renderHomePoster(catalog: MuseumCatalogIndex, locale: Locale): string {
  const headline =
    locale === "en"
      ? "Watch AI models evolve in time-lapse—from early sparks to quiet sunsets."
      : "延时见证 AI 模型的代际跃迁，为每一代高光与谢幕留痕。";

  const statsSvg = renderMetricGrid(
    [
      { value: String(catalog.stats.monumentCount), label: locale === "en" ? "MODEL MONUMENTS" : "模型纪念碑", color: PALETTE.ink },
      { value: String(catalog.stats.retiredMonumentCount), label: locale === "en" ? "SUNSET FIREWORKS" : "已谢幕烟花", color: PALETTE.copper },
      { value: String(catalog.stats.templateCount), label: locale === "en" ? "SIGNATURE TESTS" : "经典测试母版", color: PALETTE.gold },
      { value: String(catalog.stats.exhibitCount), label: locale === "en" ? "SEALED SPECIMENS" : "封存数字标本", color: PALETTE.blue },
    ],
    290,
  );

  const templateBadges = catalog.templates.slice(0, 4).map((tpl, idx) => ({
    label: pickLocale(tpl.title, locale),
    color: idx % 2 === 0 ? PALETTE.gold : PALETTE.copper,
  }));

  const bodySvg = [
    renderTextLines({
      x: 88,
      y: 176,
      lines: wrapDisplayLines(headline, locale === "en" ? 25 : 22, 2),
      lineHeight: 54,
      fontSize: locale === "en" ? 38 : 40,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
      fontWeight: "700",
    }),
    statsSvg,
    `<text x="88" y="434" font-family="${FONT_MONO}" font-size="13" letter-spacing="1.6" fill="${PALETTE.subtle}">${escapeXml(locale === "en" ? "FLAGSHIP TEMPLATES" : "镇馆经典母版")}</text>`,
    renderPillRow(templateBadges, 88, 450, 1112, 15),
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel:
      locale === "en"
        ? "Modelapse — The Time-Lapse Museum of AI Models & Signature Tests"
        : "Modelapse — AI 模型演化与经典实测数字博物馆",
    eyebrow:
      locale === "en"
        ? "TIME-LAPSE AI MODEL MUSEUM"
        : "AI 模型演化与经典实测数字博物馆",
    topBadgeLabel:
      locale === "en"
        ? `${catalog.stats.eraCount} ERAS ARCHIVED`
        : `${catalog.stats.eraCount} 章断代馆藏`,
    topBadgeColor: PALETTE.gold,
    bodySvg,
    footerLeft:
      locale === "en"
        ? "Zero-network sandbox · SHA-256 content-addressed archival vault"
        : "零外联沙盒隔离 · SHA-256 内容寻址数字展品库",
    footerRight: locale === "en" ? "modelapse.com/en" : "modelapse.com",
  });
}

function renderErasPoster(catalog: MuseumCatalogIndex, locale: Locale): string {
  const years = catalog.eras.flatMap((era) => era.yearRange);
  const minYear = years.length > 0 ? Math.min(...years) : 2022;
  const maxYear = years.length > 0 ? Math.max(...years) : 2026;
  const title =
    locale === "en"
      ? `Chronology of AI Model Eras (${minYear}–${maxYear})`
      : `AI 模型演化断代史（${minYear} — ${maxYear}）`;
  const lead =
    locale === "en"
      ? `${catalog.stats.eraCount} historical chapters tracing ${catalog.stats.monumentCount} checkpoints from early completions to frontier reasoning.`
      : `以 ${catalog.stats.eraCount} 个断代章节串联 ${catalog.stats.monumentCount} 座里程碑模型，铭记从对话萌芽到慢思考破晓的每一次跃迁。`;

  const eraCards = catalog.eras
    .slice(0, 6)
    .map((era, idx) => {
      const x = 88 + (idx % 3) * 348;
      const y = 278 + Math.floor(idx / 3) * 112;
      const chapterTitle =
        wrapDisplayLines(pickLocale(era.title, locale), 12, 1)[0] ?? "";
      return [
        `<rect x="${x}" y="${y}" width="328" height="92" rx="10" fill="${PALETTE.inset}" stroke="${PALETTE.border}" stroke-width="1.2"/>`,
        `<text x="${x + 20}" y="${y + 34}" font-family="${FONT_MONO}" font-size="14" fill="${PALETTE.gold}">${escapeXml(`0${era.order} · ${era.period}`)}</text>`,
        `<text x="${x + 20}" y="${y + 68}" font-family="${FONT_SERIF}" font-size="22" font-weight="700" fill="${PALETTE.ink}">${escapeXml(chapterTitle)}</text>`,
      ].join("\n  ");
    })
    .join("\n  ");

  const bodySvg = [
    renderHeadingBlock({ title, lead, isEn: locale === "en" }),
    eraCards,
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel: title,
    eyebrow: locale === "en" ? "ERA CHRONOLOGY" : "断代史导览",
    topBadgeLabel: `${minYear} — ${maxYear}`,
    topBadgeColor: PALETTE.gold,
    bodySvg,
    footerLeft:
      locale === "en"
        ? `${catalog.stats.eraCount} chapters · ${catalog.stats.monumentCount} models`
        : `共 ${catalog.stats.eraCount} 章断代史 · 收录 ${catalog.stats.monumentCount} 座模型档案`,
    footerRight: locale === "en" ? "modelapse.com/en/eras" : "modelapse.com/eras",
  });
}

function renderComparePoster(catalog: MuseumCatalogIndex, locale: Locale): string {
  const title =
    locale === "en"
      ? "One Prompt, Four Years · Cross-Era Compare"
      : "一题观四年 · 跨代同题对决台";
  const lead =
    locale === "en"
      ? "Place retired pioneers and frontier models side by side on identical signature prompts."
      : "选定同一道经典测试母版，将已退役的早期先驱与当代前沿模型并置同屏对照。";

  const earliest = catalog.models[0];
  const latest = catalog.models[catalog.models.length - 1];
  const flagship = catalog.templates[0];
  const leftLabel = earliest ? earliest.name : "2023 Pioneer";
  const rightLabel = latest ? latest.name : "2026 Frontier";
  const leftDate = earliest ? formatDateDot(earliest.releasedAt) : "2023";
  const rightDate = latest ? formatDateDot(latest.releasedAt) : "2026";
  const promptTitle =
    wrapDisplayLines(
      flagship
        ? pickLocale(flagship.title, locale)
        : locale === "en"
          ? "Signature Template"
          : "经典母版",
      23,
      1,
    )[0] ?? "";

  const bodySvg = [
    renderHeadingBlock({ title, lead, isEn: locale === "en" }),
    `<rect x="88" y="294" width="468" height="190" rx="12" fill="${PALETTE.inset}" stroke="${PALETTE.copper}" stroke-opacity="0.7" stroke-width="1.5"/>`,
    `<text x="116" y="334" font-family="${FONT_MONO}" font-size="14" fill="${PALETTE.copper}">${escapeXml(`${leftDate} · ${locale === "en" ? "EARLIER ERA" : "早期时代"}`)}</text>`,
    `<text x="116" y="390" font-family="${FONT_SERIF}" font-size="34" font-weight="700" fill="${PALETTE.ink}">${escapeXml(wrapDisplayLines(leftLabel, 11, 1)[0] ?? leftLabel)}</text>`,
    `<text x="116" y="444" font-family="${FONT_SANS}" font-size="16" fill="${PALETTE.muted}">${escapeXml(promptTitle)}</text>`,
    `<rect x="644" y="294" width="468" height="190" rx="12" fill="${PALETTE.inset}" stroke="${PALETTE.gold}" stroke-opacity="0.75" stroke-width="1.5"/>`,
    `<text x="672" y="334" font-family="${FONT_MONO}" font-size="14" fill="${PALETTE.gold}">${escapeXml(`${rightDate} · ${locale === "en" ? "LATER ERA" : "当代演进"}`)}</text>`,
    `<text x="672" y="390" font-family="${FONT_SERIF}" font-size="34" font-weight="700" fill="${PALETTE.ink}">${escapeXml(wrapDisplayLines(rightLabel, 11, 1)[0] ?? rightLabel)}</text>`,
    `<text x="672" y="444" font-family="${FONT_SANS}" font-size="16" fill="${PALETTE.muted}">${escapeXml(promptTitle)}</text>`,
    `<circle cx="600" cy="389" r="30" fill="${PALETTE.frame}" stroke="${PALETTE.gold}" stroke-width="2"/>`,
    `<text x="600" y="396" text-anchor="middle" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="${PALETTE.gold}">VS</text>`,
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel: title,
    eyebrow: locale === "en" ? "SIDE-BY-SIDE ARENA" : "跨代对决台",
    topBadgeLabel:
      locale === "en"
        ? `${catalog.stats.templateCount} SHARED PROMPTS`
        : `${catalog.stats.templateCount} 道共同母版`,
    topBadgeColor: PALETTE.copper,
    bodySvg,
    footerLeft:
      locale === "en"
        ? `${catalog.stats.monumentCount} monuments · ${catalog.stats.exhibitCount} comparable specimens`
        : `${catalog.stats.monumentCount} 座纪念碑 · ${catalog.stats.exhibitCount} 件可并置标本`,
    footerRight:
      locale === "en" ? "modelapse.com/en/compare" : "modelapse.com/compare",
  });
}

function renderModelsIndexPoster(
  catalog: MuseumCatalogIndex,
  locale: Locale,
): string {
  const title =
    locale === "en" ? "AI Model Monuments Archive" : "AI 模型档案与纪念碑馆藏";
  const openCount = catalog.models.filter((m) => m.openWeights).length;
  const activeCount = catalog.models.filter((m) => m.status === "active").length;
  const lead =
    locale === "en"
      ? "Lifespans, lineage graphs, curatorial epitaphs, and verifiable output specimens for iconic model checkpoints."
      : "记录每一代标志性模型快照的生卒年份、血脉谱系、策展题词与可验真输出标本。";

  const metricBoxes = renderMetricGrid(
    [
      { value: String(catalog.stats.monumentCount), label: locale === "en" ? "TOTAL MODELS" : "收录模型", color: PALETTE.ink },
      { value: String(catalog.stats.retiredMonumentCount), label: locale === "en" ? "RETIRED FIREWORKS" : "已谢幕烟花", color: PALETTE.copper },
      { value: String(activeCount), label: locale === "en" ? "STILL LIT" : "仍在发光", color: PALETTE.blue },
      { value: String(openCount), label: locale === "en" ? "OPEN WEIGHTS" : "开源权重", color: PALETTE.gold },
    ],
    286,
  );

  const modelPills = catalog.models.slice(0, 5).map((model) => ({
    label: model.name,
    color: model.status === "retired" ? PALETTE.copper : PALETTE.gold,
  }));

  const bodySvg = [
    renderHeadingBlock({ title, lead, isEn: locale === "en", titleFontSize: 42 }),
    metricBoxes,
    renderPillRow(modelPills, 88, 434, 1112, 15),
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel: title,
    eyebrow: locale === "en" ? "MODEL ARCHIVE" : "模型档案",
    topBadgeLabel:
      locale === "en"
        ? `${catalog.stats.monumentCount} MODELS`
        : `${catalog.stats.monumentCount} 座模型档案`,
    topBadgeColor: PALETTE.copper,
    bodySvg,
    footerLeft:
      locale === "en"
        ? "Each monument preserves release/sunset stamps and SHA-256 exhibits"
        : "每座档案完整封存生卒日期、存续天数与代表作标本",
    footerRight:
      locale === "en" ? "modelapse.com/en/models" : "modelapse.com/models",
  });
}

function renderTemplatesIndexPoster(
  catalog: MuseumCatalogIndex,
  locale: Locale,
): string {
  const title =
    locale === "en" ? "Signature Test Templates" : "经典测试母版走廊";
  const lead =
    locale === "en"
      ? "Versioned prompts spanning spatial SVG, zero-network HTML sandboxes, Chinese typography, logic fossils, and soul interviews."
      : "横跨空间几何 SVG、零外联 HTML 物理沙盒、中文排版美学、逻辑化石与灵魂问答的版本化测试母版。";

  const hallBadges = (
    Object.keys(EXHIBIT_HALL_LABELS) as (keyof typeof EXHIBIT_HALL_LABELS)[]
  ).map((hall, idx) => ({
    label: pickLocale(EXHIBIT_HALL_LABELS[hall], locale),
    color: idx % 2 === 0 ? PALETTE.gold : PALETTE.blue,
  }));

  const previewRow = catalog.templates
    .slice(0, 3)
    .map((tpl, idx) => {
      const x = 88 + idx * 348;
      const tplTitle =
        wrapDisplayLines(pickLocale(tpl.title, locale), 12, 1)[0] ??
        tpl.slug;
      const hallName = pickLocale(EXHIBIT_HALL_LABELS[tpl.hall], locale);
      const badgeLine =
        wrapDisplayLines(
          `${formatVersionBadge(tpl.version)} · ${hallName}`,
          20,
          1,
          true,
        )[0] ?? formatVersionBadge(tpl.version);
      return [
        `<rect x="${x}" y="352" width="328" height="128" rx="10" fill="${PALETTE.inset}" stroke="${PALETTE.border}" stroke-width="1.2"/>`,
        `<text x="${x + 20}" y="386" font-family="${FONT_MONO}" font-size="13" fill="${PALETTE.gold}">${escapeXml(badgeLine)}</text>`,
        `<text x="${x + 20}" y="424" font-family="${FONT_SERIF}" font-size="22" font-weight="700" fill="${PALETTE.ink}">${escapeXml(tplTitle)}</text>`,
        `<text x="${x + 20}" y="458" font-family="${FONT_SANS}" font-size="14" fill="${PALETTE.muted}">${escapeXml(wrapDisplayLines(tpl.prompt, 19, 1)[0] ?? "")}</text>`,
      ].join("\n  ");
    })
    .join("\n  ");

  const bodySvg = [
    renderHeadingBlock({ title, lead, isEn: locale === "en", titleFontSize: 42 }),
    renderPillRow(hallBadges, 88, 294, 1112, 14),
    previewRow,
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel: title,
    eyebrow: locale === "en" ? "TESTPACK TEMPLATES" : "经典测试母版",
    topBadgeLabel:
      locale === "en"
        ? `${catalog.stats.templateCount} TEMPLATES`
        : `${catalog.stats.templateCount} 套测试母版`,
    topBadgeColor: PALETTE.gold,
    bodySvg,
    footerLeft:
      locale === "en"
        ? `${catalog.stats.exhibitCount} sealed specimens across ${catalog.stats.templateCount} templates`
        : `${catalog.stats.templateCount} 套母版累计封存 ${catalog.stats.exhibitCount} 件数字展品`,
    footerRight:
      locale === "en"
        ? "modelapse.com/en/templates"
        : "modelapse.com/templates",
  });
}

function renderJournalIndexPoster(
  catalog: MuseumCatalogIndex,
  locale: Locale,
): string {
  const title =
    locale === "en"
      ? "Curatorial Journal & Model Obituaries"
      : "策展志与退役悼念特展";
  const latest = catalog.journals[0];
  const latestTitle = latest
    ? pickLocale(latest.title, locale)
    : locale === "en"
      ? "Archival essays on AI model evolution & sunsets"
      : "记录 AI 模型代际演化与退役考据的策展手记";
  const latestSummary = latest
    ? pickLocale(latest.summary, locale)
    : locale === "en"
      ? "In-depth studies of retired checkpoints, spatial leaps, and digital preservation."
      : "记录经典模型退役考据、跨代视觉演化与数字考古笔记。";

  const latestMeta = `${locale === "en" ? "LATEST CURATORIAL ESSAY" : "最新馆藏策展志"}${latest ? ` · ${formatDateDot(latest.publishedAt)}` : ""}`;

  const bodySvg = [
    renderTextLines({
      x: 88,
      y: 170,
      lines: wrapDisplayLines(title, locale === "en" ? 23 : 22, 1),
      lineHeight: 50,
      fontSize: 40,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
      fontWeight: "700",
    }),
    `<rect x="88" y="230" width="1024" height="252" rx="12" fill="${PALETTE.inset}" stroke="${PALETTE.border}" stroke-width="1.4"/>`,
    `<rect x="88" y="230" width="5" height="252" rx="2" fill="${PALETTE.gold}"/>`,
    `<text x="122" y="274" font-family="${FONT_MONO}" font-size="14" letter-spacing="1.4" fill="${PALETTE.gold}">${escapeXml(latestMeta)}</text>`,
    renderTextLines({
      x: 122,
      y: 326,
      lines: wrapDisplayLines(latestTitle, locale === "en" ? 29 : 26, 2),
      lineHeight: 40,
      fontSize: 30,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
      fontWeight: "700",
    }),
    renderTextLines({
      x: 122,
      y: 416,
      lines: wrapDisplayLines(latestSummary, locale === "en" ? 48 : 42, 2),
      lineHeight: 28,
      fontSize: 18,
      fontFamily: FONT_SANS,
      fill: PALETTE.muted,
    }),
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel: title,
    eyebrow: locale === "en" ? "CURATORIAL JOURNAL" : "策展志",
    topBadgeLabel:
      locale === "en"
        ? `${catalog.stats.journalCount} ESSAYS`
        : `${catalog.stats.journalCount} 篇策展志`,
    topBadgeColor: PALETTE.blue,
    bodySvg,
    footerLeft:
      locale === "en"
        ? "Model obituaries, evolution studies, and archival essays"
        : "退役悼词 · 演化考据 · 策展手记",
    footerRight:
      locale === "en" ? "modelapse.com/en/journal" : "modelapse.com/journal",
  });
}

function renderCuratorsPoster(
  catalog: MuseumCatalogIndex,
  locale: Locale,
): string {
  const title =
    locale === "en"
      ? "Curators & AI Build Colophon"
      : "策展人与建馆模型接力史";
  const lead =
    locale === "en"
      ? "A museum archiving the lifespans of AI models also preserves the human curator and successive frontier models that built it."
      : "记录 AI 模型诞生与谢幕的数字博物馆，也忠实封存人类馆长 Warn 与历代接力建馆的 AI 架构师档案。";

  const relayCards = [
    {
      baton: locale === "en" ? "FOUNDER · HUMAN" : "创馆馆长 · 人类",
      name: "Warn",
      meta: locale === "en" ? "Chief Archivist · Since 2026.09" : "总策展人 · 2026.09 起",
      accent: PALETTE.ink,
    },
    {
      baton: locale === "en" ? "BATON 01 · OPENAI" : "接力 01 · OPENAI",
      name: "GPT-6.1-Sol",
      meta: locale === "en" ? "Founding Architect · Waves 1–3" : "奠基建筑师 · 首三辑封存",
      accent: PALETTE.gold,
    },
    {
      baton: locale === "en" ? "BATON 02 · DEEPMIND" : "接力 02 · DEEPMIND",
      name: "Gemini 4 Neon",
      meta: locale === "en" ? "Motion, Lineage DAG & Colophon" : "动效宪法 · 血缘图谱 · 建馆录",
      accent: PALETTE.blue,
    },
  ]
    .map((card, idx) => {
      const x = 88 + idx * 348;
      return [
        `<rect x="${x}" y="308" width="328" height="170" rx="12" fill="${PALETTE.inset}" stroke="${card.accent}" stroke-opacity="0.65" stroke-width="1.4"/>`,
        `<text x="${x + 22}" y="346" font-family="${FONT_MONO}" font-size="13" letter-spacing="1.2" fill="${card.accent}">${escapeXml(card.baton)}</text>`,
        `<text x="${x + 22}" y="400" font-family="${FONT_SERIF}" font-size="30" font-weight="700" fill="${PALETTE.ink}">${escapeXml(card.name)}</text>`,
        `<text x="${x + 22}" y="446" font-family="${FONT_SANS}" font-size="15" fill="${PALETTE.muted}">${escapeXml(card.meta)}</text>`,
      ].join("\n  ");
    })
    .join("\n  ");

  const bodySvg = [
    renderHeadingBlock({ title, lead, isEn: locale === "en", titleFontSize: 42 }),
    relayCards,
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel: title,
    eyebrow: locale === "en" ? "BUILD COLOPHON" : "建馆录",
    topBadgeLabel:
      locale === "en"
        ? `${catalog.stats.monumentCount} MONUMENTS ARCHIVED`
        : `${catalog.stats.monumentCount} 座在展纪念碑`,
    topBadgeColor: PALETTE.gold,
    bodySvg,
    footerLeft:
      locale === "en"
        ? "Human curation × multi-generation AI model relay"
        : "人类策展 × 历代前沿 AI 模型接力共建",
    footerRight:
      locale === "en" ? "modelapse.com/en/curators" : "modelapse.com/curators",
  });
}

/* ========================================================================== */
/* Entity Detail Posters (Model Monument / Template / Journal)                */
/* ========================================================================== */

function renderModelPoster(
  model: ModelMonument,
  era: EraChapter | undefined,
  exhibitCount: number,
  locale: Locale,
): string {
  const lifecycle = LIFECYCLE_BADGE[model.status];
  const archetypeLabel = pickLocale(ARCHETYPE_LABELS[model.archetype], locale);
  const days = computeLifespanDays(model.releasedAt, model.retiredAt);
  const startStr = formatDateDot(model.releasedAt);
  const endStr = model.retiredAt
    ? formatDateDot(model.retiredAt)
    : locale === "en"
      ? "Active"
      : "现役";
  const lifespanText =
    locale === "en"
      ? `${startStr} — ${endStr}  ·  ${model.retiredAt ? `Burned ${days} days` : `Active ${days} days`}`
      : `${startStr} — ${endStr}  ·  ${model.retiredAt ? `存续 ${days} 天` : `已亮起 ${days} 天`}`;

  const nameFontSize = model.name.length > 26 ? 40 : model.name.length > 18 ? 46 : 52;
  const nameMaxUnits = Math.floor((1024 * 0.94) / nameFontSize);
  const epitaph = pickLocale(model.curatorEpitaph, locale);
  const epitaphLines = wrapDisplayLines(
    locale === "en" ? `“${epitaph}”` : `「${epitaph}」`,
    locale === "en" ? 38 : 34,
    3,
  );

  const pills = [
    { label: model.provider.name, color: PALETTE.ink },
    { label: archetypeLabel, color: PALETTE.gold },
    {
      label: model.openWeights
        ? locale === "en"
          ? "Open Weights"
          : "开源权重"
        : locale === "en"
          ? "Hosted API"
          : "闭源托管",
      color: model.openWeights ? PALETTE.blue : PALETTE.muted,
    },
  ];

  const eraSuffix = era ? ` · ${pickLocale(era.title, locale)}` : "";
  const footerLeft =
    locale === "en"
      ? `${model.parameterScale} · ${model.contextWindow} · ${exhibitCount} sealed specimens${eraSuffix}`
      : `参数 ${model.parameterScale} · 上下文 ${model.contextWindow} · ${exhibitCount} 件封存标本${eraSuffix}`;

  const bodySvg = [
    renderPillRow(pills, 88, 134, 960, 15),
    renderTextLines({
      x: 88,
      y: 238,
      lines: wrapDisplayLines(model.name, nameMaxUnits, 1),
      lineHeight: 56,
      fontSize: nameFontSize,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
      fontWeight: "700",
    }),
    `<text x="88" y="286" font-family="${FONT_MONO}" font-size="20" font-weight="600" fill="${model.retiredAt ? PALETTE.copper : PALETTE.gold}">${escapeXml(lifespanText)}</text>`,
    `<rect x="88" y="322" width="1024" height="164" rx="12" fill="${PALETTE.inset}" stroke="${PALETTE.border}" stroke-width="1.2"/>`,
    `<rect x="88" y="322" width="5" height="164" rx="2" fill="${PALETTE.gold}"/>`,
    `<text x="118" y="356" font-family="${FONT_MONO}" font-size="13" letter-spacing="1.4" fill="${PALETTE.subtle}">${escapeXml(locale === "en" ? "CURATOR EPITAPH" : "策展人墓志铭")}</text>`,
    renderTextLines({
      x: 118,
      y: 396,
      lines: epitaphLines,
      lineHeight: 34,
      fontSize: 23,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
    }),
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel: `${model.name} — ${archetypeLabel}`,
    eyebrow: locale === "en" ? "MODEL MONUMENT" : "模型纪念碑",
    topBadgeLabel: locale === "en" ? lifecycle.en : lifecycle.zh,
    topBadgeColor: lifecycle.color,
    bodySvg,
    footerLeft,
    footerRight:
      locale === "en"
        ? `modelapse.com/en/models/${model.slug}`
        : `modelapse.com/models/${model.slug}`,
  });
}

function renderTemplatePoster(
  template: ExhibitTemplate,
  exhibits: readonly MuseumExhibit[],
  locale: Locale,
): string {
  const hallLabel = pickLocale(EXHIBIT_HALL_LABELS[template.hall], locale);
  const title = pickLocale(template.title, locale);
  const subtitle = pickLocale(template.subtitle, locale);
  const uniqueModels = new Set(exhibits.map((item) => item.modelSlug)).size;

  const metaPills = [
    { label: formatVersionBadge(template.version), color: PALETTE.gold },
    {
      label:
        locale === "en"
          ? `${uniqueModels} Models Exhibited`
          : `${uniqueModels} 座参展模型`,
      color: PALETTE.blue,
    },
    {
      label:
        locale === "en"
          ? `${exhibits.length} Sealed Specimens`
          : `${exhibits.length} 件数字标本`,
      color: PALETTE.copper,
    },
  ];

  const bodySvg = [
    renderPillRow(metaPills, 88, 132, 960, 15),
    renderTextLines({
      x: 88,
      y: 230,
      lines: wrapDisplayLines(title, 21, 1),
      lineHeight: 52,
      fontSize: 44,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
      fontWeight: "700",
    }),
    renderTextLines({
      x: 88,
      y: 274,
      lines: wrapDisplayLines(subtitle, locale === "en" ? 46 : 44, 1),
      lineHeight: 28,
      fontSize: 20,
      fontFamily: FONT_SANS,
      fill: PALETTE.muted,
    }),
    `<rect x="88" y="308" width="1024" height="178" rx="12" fill="${PALETTE.inset}" stroke="${PALETTE.border}" stroke-width="1.2"/>`,
    `<text x="116" y="342" font-family="${FONT_MONO}" font-size="13" letter-spacing="1.6" fill="${PALETTE.gold}">${escapeXml(locale === "en" ? "CANONICAL TEST PROMPT" : "标准测试 PROMPT 摘要")}</text>`,
    renderTextLines({
      x: 116,
      y: 382,
      lines: wrapDisplayLines(template.prompt, 49, 3, true),
      lineHeight: 32,
      fontSize: 18,
      fontFamily: FONT_MONO,
      fill: "#D2D9E6",
    }),
  ].join("\n  ");

  return renderPosterShell({
    ariaLabel: `${title} — ${hallLabel}`,
    eyebrow: locale === "en" ? "SIGNATURE TEST TEMPLATE" : "经典测试母版",
    topBadgeLabel: hallLabel,
    topBadgeColor: PALETTE.gold,
    bodySvg,
    footerLeft:
      locale === "en"
        ? `Origin: ${template.origin.author} · Mode: ${template.renderMode}`
        : `母版源流：${template.origin.author} · 展陈模式：${template.renderMode}`,
    footerRight:
      locale === "en"
        ? `modelapse.com/en/templates/${template.slug}`
        : `modelapse.com/templates/${template.slug}`,
  });
}

function renderJournalPoster(
  journal: JournalArticle,
  modelsBySlug: ReadonlyMap<string, ModelMonument>,
  locale: Locale,
): string {
  const category = JOURNAL_CATEGORY_BADGE[journal.category];
  const title = pickLocale(journal.title, locale);
  const summary = pickLocale(journal.summary, locale);
  const metaLine =
    locale === "en"
      ? `${formatDateDot(journal.publishedAt)}  ·  ${journal.readingMinutes} min read`
      : `${formatDateDot(journal.publishedAt)}  ·  约 ${journal.readingMinutes} 分钟阅读`;

  const titleLines = wrapDisplayLines(title, locale === "en" ? 23 : 22, 2);
  const summaryStartY = titleLines.length > 1 ? 302 : 254;
  const featuredPills = journal.featuredModelSlugs.slice(0, 4).map((slug) => {
    const model = modelsBySlug.get(slug);
    return {
      label: model ? model.name : slug,
      color: model?.status === "retired" ? PALETTE.copper : PALETTE.gold,
    };
  });

  const bodySvg = [
    `<text x="88" y="152" font-family="${FONT_MONO}" font-size="16" fill="${PALETTE.gold}">${escapeXml(metaLine)}</text>`,
    renderTextLines({
      x: 88,
      y: 210,
      lines: titleLines,
      lineHeight: 52,
      fontSize: 40,
      fontFamily: FONT_SERIF,
      fill: PALETTE.ink,
      fontWeight: "700",
    }),
    renderTextLines({
      x: 88,
      y: summaryStartY,
      lines: wrapDisplayLines(summary, locale === "en" ? 44 : 40, 3),
      lineHeight: 34,
      fontSize: 21,
      fontFamily: FONT_SANS,
      fill: PALETTE.muted,
    }),
    featuredPills.length > 0 ? renderPillRow(featuredPills, 88, 444, 1112, 15) : "",
  ]
    .filter(Boolean)
    .join("\n  ");

  return renderPosterShell({
    ariaLabel: title,
    eyebrow: locale === "en" ? "CURATORIAL JOURNAL" : "策展志",
    topBadgeLabel: locale === "en" ? category.en : category.zh,
    topBadgeColor: category.color,
    bodySvg,
    footerLeft:
      locale === "en"
        ? `${journal.sections.length} sections · Modelapse Curatorial Archive`
        : `共 ${journal.sections.length} 节正文 · Modelapse 数字策展档案`,
    footerRight:
      locale === "en"
        ? `modelapse.com/en/journal/${journal.slug}`
        : `modelapse.com/journal/${journal.slug}`,
  });
}

/* ========================================================================== */
/* Public OG Card Builder & Disk Writer                                       */
/* ========================================================================== */

export function buildMuseumOgCards(input: BuildOgCardsInput): OgCardArtifact[] {
  const { catalog, exhibitsByModel, exhibitsByTemplate } = input;
  const eraBySlug = new Map(catalog.eras.map((era) => [era.slug, era]));
  const modelsBySlug = new Map(catalog.models.map((m) => [m.slug, m]));
  const artifacts: OgCardArtifact[] = [];

  for (const locale of supportedLocales) {
    artifacts.push(
      { relativePath: `home-${locale}.svg`, svg: renderHomePoster(catalog, locale) },
      { relativePath: `eras-${locale}.svg`, svg: renderErasPoster(catalog, locale) },
      { relativePath: `compare-${locale}.svg`, svg: renderComparePoster(catalog, locale) },
      { relativePath: `models-${locale}.svg`, svg: renderModelsIndexPoster(catalog, locale) },
      { relativePath: `templates-${locale}.svg`, svg: renderTemplatesIndexPoster(catalog, locale) },
      { relativePath: `journal-${locale}.svg`, svg: renderJournalIndexPoster(catalog, locale) },
      { relativePath: `curators-${locale}.svg`, svg: renderCuratorsPoster(catalog, locale) },
    );

    for (const model of catalog.models) {
      artifacts.push({
        relativePath: `models/${model.slug}-${locale}.svg`,
        svg: renderModelPoster(
          model,
          eraBySlug.get(model.eraSlug),
          (exhibitsByModel[model.slug] ?? []).length,
          locale,
        ),
      });
    }

    for (const template of catalog.templates) {
      artifacts.push({
        relativePath: `templates/${template.slug}-${locale}.svg`,
        svg: renderTemplatePoster(
          template,
          exhibitsByTemplate[template.slug] ?? [],
          locale,
        ),
      });
    }

    for (const journal of catalog.journals) {
      artifacts.push({
        relativePath: `journal/${journal.slug}-${locale}.svg`,
        svg: renderJournalPoster(journal, modelsBySlug, locale),
      });
    }
  }

  return artifacts;
}

export interface WriteMuseumOgCardsResult {
  readonly writtenPaths: readonly string[];
  readonly unchangedRelativePaths: ReadonlySet<string>;
}

export async function writeMuseumOgCardsWithDiff(
  ogDir: string,
  artifacts: readonly OgCardArtifact[],
): Promise<WriteMuseumOgCardsResult> {
  const writtenPaths: string[] = [];
  const unchangedRelativePaths = new Set<string>();

  await Promise.all(
    artifacts.map(async (artifact) => {
      const targetPath = join(ogDir, ...artifact.relativePath.split("/"));
      let existing: string | null = null;
      try {
        existing = await readFile(targetPath, "utf8");
      } catch {
        existing = null;
      }

      if (existing === artifact.svg) {
        unchangedRelativePaths.add(artifact.relativePath);
      } else {
        await mkdir(dirname(targetPath), { recursive: true });
        await writeFile(targetPath, artifact.svg, "utf8");
      }
      writtenPaths.push(targetPath);
    }),
  );

  return {
    writtenPaths: writtenPaths.sort((a, b) => a.localeCompare(b)),
    unchangedRelativePaths,
  };
}

export async function writeMuseumOgCards(
  ogDir: string,
  input: BuildOgCardsInput,
): Promise<readonly string[]> {
  const artifacts = buildMuseumOgCards(input);
  const { writtenPaths } = await writeMuseumOgCardsWithDiff(ogDir, artifacts);
  return writtenPaths;
}
