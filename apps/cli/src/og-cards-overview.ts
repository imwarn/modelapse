/**
 * [INPUT]: depends on @modelapse/domain EXHIBIT_HALL_LABELS, pickLocale, Locale & MuseumCatalogIndex, and ./og-svg.js primitives
 * [OUTPUT]: exports the 7 overview/section 1200×630 OG SVG poster renderers (home, eras, compare, models index, templates index, journal index, curators)
 * [POS]: apps/cli modular overview poster renderer split from og-cards.ts to keep every CLI source file well under 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  EXHIBIT_HALL_LABELS,
  pickLocale,
  resolveTemplateTier,
  type Locale,
  type MuseumCatalogIndex,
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

export function renderHomePoster(
  catalog: MuseumCatalogIndex,
  locale: Locale,
): string {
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

export function renderErasPoster(
  catalog: MuseumCatalogIndex,
  locale: Locale,
): string {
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

export function renderComparePoster(
  catalog: MuseumCatalogIndex,
  locale: Locale,
): string {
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

export function renderModelsIndexPoster(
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

export function renderTemplatesIndexPoster(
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

  const coreCount = catalog.templates.filter(
    (tpl) => resolveTemplateTier(tpl) === "core",
  ).length;
  const frontierCount = catalog.templates.length - coreCount;
  const footerLeft =
    frontierCount > 0
      ? locale === "en"
        ? `Core ${coreCount} + ${frontierCount} Frontier Add-ons · ${catalog.stats.exhibitCount} sealed specimens`
        : `经典 ${coreCount} 题 + ${frontierCount} 道前沿加试 · 累计封存 ${catalog.stats.exhibitCount} 件标本`
      : locale === "en"
        ? `${catalog.stats.exhibitCount} sealed specimens across ${catalog.stats.templateCount} templates`
        : `${catalog.stats.templateCount} 套母版累计封存 ${catalog.stats.exhibitCount} 件数字展品`;

  return renderPosterShell({
    ariaLabel: title,
    eyebrow: locale === "en" ? "TESTPACK TEMPLATES" : "经典测试母版",
    topBadgeLabel:
      locale === "en"
        ? `${catalog.stats.templateCount} TEMPLATES`
        : `${catalog.stats.templateCount} 套测试母版`,
    topBadgeColor: PALETTE.gold,
    bodySvg,
    footerLeft,
    footerRight:
      locale === "en"
        ? "modelapse.com/en/templates"
        : "modelapse.com/templates",
  });
}

export function renderJournalIndexPoster(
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

export function renderCuratorsPoster(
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
