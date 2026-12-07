/**
 * [INPUT]: 依赖 @modelapse/domain 的 Locale、LocalizedText、MonumentLifecycleStatus、ChronicleLifecycleStatus、ModelRelationType、ChronicleRelationType、CaptureChannel、JournalCategory、computeLifespanDays 与 pickLocale
 * [OUTPUT]: 导出站点品牌常量（SITE_NAME/SITE_ORIGIN/REPOSITORY_URL/SITE_DESCRIPTION）、双语路由与规范 URL 工具、日期/存续/倒计时/馆藏统计格式化函数（含 formatCatalogStats、formatSunsetCountdown）、编年史标签字典（CHRONICLE_LIFECYCLE_LABELS/CHRONICLE_RELATION_LABELS/CAPTURE_CHANNEL_LABELS）、无邮箱混淆版本徽章与全站双语文案字典 UI_COPY
 * [POS]: apps/web/src/lib 的品牌文案与中英双语核心层，服务全部公开路由、SEO/GEO 元信息、页脚统计、编年史图谱与无障碍导航组件
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  computeLifespanDays,
  pickLocale,
  type CaptureChannel,
  type ChronicleLifecycleStatus,
  type ChronicleRelationType,
  type JournalCategory,
  type Locale,
  type LocalizedText,
  type ModelRelationType,
  type MonumentLifecycleStatus,
} from "@modelapse/domain";

export const SITE_ORIGIN = "https://modelapse.com";
export const SITE_NAME = "Modelapse";
export const REPOSITORY_URL = "https://github.com/imwarn/modelapse";

export const SITE_DESCRIPTION: LocalizedText = {
  zh: "Modelapse 是 AI 模型演化与经典实测数字博物馆，用同一套测试母版延时记录 2022-2026 年间各代前沿与退役模型的可运行、可验真数字标本。",
  en: "Modelapse is the time-lapse museum of AI models and signature tests, preserving runnable, verifiable specimens across flagship and retired eras (2022-2026).",
};

export interface CatalogStatsSummary {
  readonly monumentCount: number;
  readonly templateCount: number;
  readonly exhibitCount: number;
}

export function resolveLocale(param: string | undefined): Locale {
  return param === "en" ? "en" : "zh";
}

export function localeParamFor(locale: Locale): string | undefined {
  return locale === "en" ? "en" : undefined;
}

export function localizePath(path: string, locale: Locale): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (locale === "zh") {
    return normalized;
  }
  return normalized === "/" ? "/en" : `/en${normalized}`;
}

export function switchLocalePathname(
  pathname: string,
  targetLocale: Locale,
): string {
  const stripped = pathname.replace(/^\/en(?=\/|$)/, "") || "/";
  return localizePath(stripped, targetLocale);
}

export function canonicalUrl(pathname: string): string {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${SITE_ORIGIN}${normalized}`;
}

export function formatDateDot(isoDate: string): string {
  const clean = isoDate.slice(0, 10);
  return clean.replaceAll("-", ".");
}

export function formatLifespanStamp(
  releasedAt: string,
  retiredAt: string | null,
  locale: Locale,
): string {
  const days = computeLifespanDays(releasedAt, retiredAt);
  const start = formatDateDot(releasedAt);
  const end = retiredAt
    ? formatDateDot(retiredAt)
    : locale === "en"
      ? "Active"
      : "现役";
  return `${start} - ${end} · ${days}d`;
}

export function formatLifespanDuration(
  releasedAt: string,
  retiredAt: string | null,
  locale: Locale,
): string {
  const days = computeLifespanDays(releasedAt, retiredAt);
  if (retiredAt) {
    return locale === "en" ? `Burned ${days} days` : `存续 ${days} 天`;
  }
  return locale === "en" ? `Active ${days} days` : `已亮起 ${days} 天`;
}

export function formatCatalogStats(
  stats: CatalogStatsSummary,
  locale: Locale,
): string {
  if (locale === "en") {
    return `${stats.monumentCount} Models · ${stats.templateCount} Templates · ${stats.exhibitCount} Specimens`;
  }
  return `${stats.monumentCount} 座模型 · ${stats.templateCount} 套母版 · ${stats.exhibitCount} 件标本`;
}

/**
 * Removes or neutralizes `@` characters from visible metadata strings so
 * Cloudflare Scrape Shield Email Obfuscation cannot corrupt rendered badges.
 */
export function stripAtHazard(text: string): string {
  return text.replace(/@+/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Formats a template version cleanly as a standalone badge (e.g. "v1.0.0"),
 * strictly avoiding any `@` character that can trigger Cloudflare Email Obfuscation.
 */
export function formatVersionBadge(version: string): string {
  const afterAt = version.includes("@")
    ? version.slice(version.lastIndexOf("@") + 1)
    : version;
  const trimmed = afterAt.trim().replace(/@+/g, "");
  return trimmed.startsWith("v") ? trimmed : `v${trimmed}`;
}

export function t(text: LocalizedText, locale: Locale): string {
  return pickLocale(text, locale);
}

export function formatSunsetCountdown(
  deadlineIso: string,
  locale: Locale,
  referenceDate = "2026-12-02",
): string {
  const targetMs = Date.parse(deadlineIso);
  const refMs = Date.parse(referenceDate);
  if (Number.isNaN(targetMs) || Number.isNaN(refMs)) {
    return formatDateDot(deadlineIso);
  }
  const diffDays = Math.ceil((targetMs - refMs) / 86_400_000);
  if (diffDays <= 0) {
    return locale === "en"
      ? `Cutoff ${formatDateDot(deadlineIso)}`
      : `截止 ${formatDateDot(deadlineIso)}`;
  }
  return locale === "en"
    ? `${diffDays}d left · ${formatDateDot(deadlineIso)}`
    : `余 ${diffDays} 天 · ${formatDateDot(deadlineIso)}`;
}

export const LIFECYCLE_LABELS: Record<MonumentLifecycleStatus, LocalizedText> = {
  active: { zh: "仍在发光", en: "Still Lit" },
  sunset_announced: { zh: "即将谢幕", en: "Sunset Scheduled" },
  retired: { zh: "已化作烟花", en: "Retired Firework" },
};

export const CHRONICLE_LIFECYCLE_LABELS: Record<
  ChronicleLifecycleStatus,
  LocalizedText
> = {
  ...LIFECYCLE_LABELS,
  weights_archived: { zh: "权重永存", en: "Weights Archived" },
};

export const RELATION_LABELS: Record<ModelRelationType, LocalizedText> = {
  successor_of: { zh: "承继自", en: "Successor of" },
  replacement_for: { zh: "接替退役的", en: "Replacement for" },
  derived_from: { zh: "衍生自", en: "Derived from" },
  specialized_from: { zh: "特化自", en: "Specialized from" },
  same_generation_as: { zh: "同代对照", en: "Same Generation" },
};

export const CHRONICLE_RELATION_LABELS: Record<
  ChronicleRelationType,
  LocalizedText
> = {
  ...RELATION_LABELS,
  distilled_from: { zh: "蒸馏自", en: "Distilled from" },
  forked_from: { zh: "分叉自", en: "Forked from" },
};

export const CAPTURE_CHANNEL_LABELS: Record<CaptureChannel, LocalizedText> = {
  e4_direct_api: {
    zh: "官方 API 直连封存 (E4)",
    en: "First-Party Direct API (E4)",
  },
  tier2_open_weights: {
    zh: "开源权重本地复活 (Tier 2)",
    en: "Open-Weight Revival (Tier 2)",
  },
  tier3_archival_relic: {
    zh: "一手考古原件打捞 (Tier 3)",
    en: "Archival Relic Recovery (Tier 3)",
  },
  tier4_witness: {
    zh: "历史文化残片记录 (Tier 4)",
    en: "Cultural Witness Record (Tier 4)",
  },
  archived_complete: {
    zh: "馆藏标本已入馆",
    en: "Archived in Museum",
  },
};

export const JOURNAL_CATEGORY_LABELS: Record<JournalCategory, LocalizedText> = {
  obituary: { zh: "退役悼词", en: "Model Obituary" },
  evolution_study: { zh: "演化考据", en: "Evolution Study" },
  curatorial_essay: { zh: "策展手记", en: "Curatorial Essay" },
};

export const UI_COPY = {
  siteTagline: {
    zh: "AI 模型演化与经典实测数字博物馆",
    en: "The Time-Lapse Museum of AI Models & Signature Tests",
  },
  siteTaglineShort: {
    zh: "AI 模型演化数字博物馆",
    en: "Time-Lapse AI Museum",
  },
  nav: {
    hall: { zh: "展厅大厅", en: "Hall" },
    eras: { zh: "断代史", en: "Eras" },
    models: { zh: "模型档案", en: "Models" },
    templates: { zh: "经典母版", en: "Templates" },
    compare: { zh: "跨代对决", en: "Compare" },
    journal: { zh: "策展志", en: "Journal" },
    curators: { zh: "策展人", en: "Curators" },
  },
  a11y: {
    skipToMain: { zh: "跳至主要内容", en: "Skip to main content" },
    primaryNav: { zh: "主导航", en: "Primary" },
    toggleTheme: { zh: "切换明暗主题", en: "Toggle light and dark theme" },
    switchLanguage: { zh: "切换至英文版", en: "Switch to Chinese" },
    breadcrumb: { zh: "面包屑导航", en: "Breadcrumb" },
    mobileMenu: { zh: "展开或收起导航菜单", en: "Toggle navigation menu" },
  },
  theme: {
    toLight: { zh: "纸本模式", en: "Paper" },
    toDark: { zh: "暗夜展馆", en: "Nocturne" },
  },
  home: {
    headline: {
      zh: "延时见证 AI 模型的代际跃迁，为每一代高光与谢幕留痕。",
      en: "Watch AI models evolve in time-lapse, from spark to sunset.",
    },
    lead: {
      zh: "我们用同一套版本化经典测试母版，为 2022 至 2026 年间每一次能力跃迁与 API 下线封存可运行、可验真的数字标本。",
      en: "Shared, versioned test templates preserve runnable, verifiable specimens for every AI leap and sunset from 2022 to 2026.",
    },
    stageTitle: {
      zh: "一题观四年",
      en: "One Prompt, Four Years",
    },
    stageHint: {
      zh: "播放延时胶片或点选年代帧，直视同一道经典测试母版跨越代际的真实蜕变。",
      en: "Play the time-lapse filmstrip or pick any release frame to watch one signature prompt evolve across eras.",
    },
    sunsetTitle: {
      zh: "已谢幕的烟花",
      en: "Sunset Monuments",
    },
    sunsetLead: {
      zh: "有些模型如烟花升空，照亮一个季节便静默下线：官方 API 已停止响应，但它们当年的高光、稚拙与时代遗言仍在此陈列。",
      en: "Some models rise like fireworks, light a season, and vanish in silence. Their APIs have gone dark, yet their highlights, quirks, and final notes remain on display.",
    },
    templatesTitle: {
      zh: "经典测试母版走廊",
      en: "Signature Test Templates",
    },
    erasTitle: {
      zh: "六章断代史导览",
      en: "Six-Chapter Chronology",
    },
    journalTitle: {
      zh: "策展志与悼念特展",
      en: "Curatorial Journal & Obituaries",
    },
    viewAllModels: { zh: "浏览全部模型档案", en: "Browse All Models" },
    viewAllTemplates: { zh: "进入全部母版展厅", en: "Explore All Templates" },
    viewAllEras: { zh: "阅读完整断代史", en: "Read Full Chronology" },
    viewAllJournal: { zh: "阅读全部策展志", en: "Read All Essays" },
    openCompare: { zh: "跨代同题对决", en: "Compare Across Eras" },
  },
  stage: {
    launchSandbox: { zh: "启动零外联沙盒", en: "Launch Zero-Network Sandbox" },
    launchStaticPreview: { zh: "展开静态排版画框", en: "Render Static Poster Frame" },
    reloadSandbox: { zh: "重播沙盒", en: "Replay Sandbox" },
    sandboxNotice: {
      zh: "隔离 iframe · 禁用一切网络请求与表单提交",
      en: "Isolated iframe · zero network egress",
    },
    staticSandboxNotice: {
      zh: "隔离 iframe · 零脚本、零外联静态排版沙盒",
      en: "Isolated iframe · zero scripts, zero network egress",
    },
    inspectMonument: { zh: "查看模型档案", en: "View Model Monument" },
    inspectExhibit: { zh: "鉴赏展品与存证", en: "Inspect Specimen & Proof" },
    compareTemplate: { zh: "跨代同题对决", en: "Compare Across Eras" },
    sliderLabel: { zh: "按发布年代切换模型标本", en: "Scrub specimens by release era" },
    playTimelapse: { zh: "播放延时", en: "Play Time-Lapse" },
    pauseTimelapse: { zh: "暂停延时", en: "Pause Time-Lapse" },
    prevSpecimen: { zh: "上一帧", en: "Previous Frame" },
    nextSpecimen: { zh: "下一帧", en: "Next Frame" },
    filmstripLabel: { zh: "按发布年代浏览标本胶片条", en: "Specimen time-lapse filmstrip" },
  },
  filters: {
    all: { zh: "全部", en: "All" },
    retired: { zh: "已化作烟花", en: "Retired" },
    active: { zh: "仍在发光", en: "Active" },
    weightsArchived: { zh: "权重永存", en: "Weights Archived" },
    openWeights: { zh: "开源权重", en: "Open Weights" },
    closedWeights: { zh: "闭源托管", en: "Hosted / Closed" },
    allEras: { zh: "全部时代", en: "All Eras" },
    allProviders: { zh: "全部厂商", en: "All Brands" },
    allHalls: { zh: "全部展厅", en: "All Halls" },
    allTiers: { zh: "全部母版", en: "All Tiers" },
    coreTier: { zh: "经典 10 题", en: "Core 10" },
    frontierTier: { zh: "2025+ 前沿加试", en: "Frontier 2025+" },
    allCategories: { zh: "全部专栏", en: "All Essays" },
    resetFilters: { zh: "重置", en: "Reset" },
    viewGrid: { zh: "名录卡片", en: "Directory Cards" },
    viewTree: { zh: "进化图谱", en: "Lineage Graph" },
  },
  lineageGraph: {
    zoomOut: { zh: "缩小", en: "Zoom out" },
    zoomIn: { zh: "放大", en: "Zoom in" },
    resetView: { zh: "适应全图", en: "Fit Graph" },
    showPeers: { zh: "同代对照线", en: "Peer Links" },
    clearFocus: { zh: "清除高亮", en: "Clear Focus" },
    scopeArchived: { zh: "馆藏碑林", en: "Archived Monuments" },
    scopeChronicle: { zh: "完整编年史", en: "Full Chronicle Map" },
    loadingChronicle: {
      zh: "正在加载完整 AI 模型编年史图谱…",
      en: "Loading full AI model chronicle map…",
    },
    chronicleError: {
      zh: "编年史静态分片暂不可用，当前回退显示已入馆纪念碑。",
      en: "Chronicle dataset unavailable; showing archived monuments.",
    },
    priorityAll: { zh: "全部节点", en: "All Nodes" },
    priorityArchived: { zh: "已入馆 ★", en: "Archived ★" },
    priorityP0: { zh: "P0 紧急抢救", en: "P0 Rescue" },
    priorityP1: { zh: "P1 当下必采", en: "P1 Frontier" },
    priorityP2: { zh: "P2 权重永生", en: "P2 Open" },
    priorityP3: { zh: "P3 绝版化石", en: "P3 Fossil" },
    unarchivedBadge: { zh: "编年史待采节点", en: "Chronicle Target" },
    archivedLegend: { zh: "馆藏碑林", en: "Archived" },
    ghostLegend: { zh: "编年史待采", en: "Chronicle Target" },
    preservationPriority: { zh: "留痕抢救分级", en: "Preservation Priority" },
    captureChannel: { zh: "推荐采集通道", en: "Capture Channel" },
    checkpointIds: { zh: "快照 / 权重仓库标识", en: "Checkpoint / Repo IDs" },
    sunsetCountdown: { zh: "停服倒计时窗口", en: "Sunset Window" },
    architectureSpecs: { zh: "架构与参数规格", en: "Architecture & Specs" },
    sources: { zh: "一手参考出处", en: "Primary Sources" },
    captureGuideCta: { zh: "查看 CLI 采编抢救指南", en: "Read CLI Capture Guide" },
    donateRelicCta: { zh: "捐赠该模型考古遗物", en: "Donate Archival Relic" },
    emptyPrompt: {
      zh: "点击任意模型节点，高亮它的完整上游血脉与下游演化分支；支持画布拖拽平移与滚轮/按钮缩放。",
      en: "Select any model node to highlight its full upstream ancestry and downstream descendants. Drag to pan or use zoom controls.",
    },
    ancestors: { zh: "上游渊源", en: "Upstream Ancestry" },
    descendants: { zh: "下游演进", en: "Downstream Descendants" },
    peers: { zh: "同代对照", en: "Same-Generation Peers" },
    noDirectLineage: { zh: "独立起源节点", en: "Independent origin node" },
    listSummary: {
      zh: "按品牌折叠的移动端血缘速览",
      en: "Mobile Brand Lineage Summary",
    },
  },
  monument: {
    curatorVoice: { zh: "策展人题词", en: "Curator Epitaph" },
    selfVoice: { zh: "模型时代遗言", en: "Model Self-Epitaph" },
    sunsetNote: { zh: "谢幕注记", en: "Sunset Record" },
    specimensWall: { zh: "代表作与翻车标本墙", en: "Specimens & Quirk Wall" },
    testedTemplatesTitle: {
      zh: "同题实测索引",
      en: "Signature Tests Captured",
    },
    lineageTitle: { zh: "血脉谱系关联", en: "Model Lineage" },
    outgoingLineageLabel: {
      zh: "档案血脉关联",
      en: "Recorded Model Lineage",
    },
    incomingLineageLabel: {
      zh: "下游继承与同代引用",
      en: "Successor & Incoming Citations",
    },
    qaSectionTitle: {
      zh: "档案要点问答（Q&A）",
      en: "Archival Dossier Q&A",
    },
    archiveDetails: { zh: "模型档案参数", en: "Model Archival Specs" },
    paramsScale: { zh: "参数规模", en: "Parameter Scale" },
    contextWindow: { zh: "上下文窗口", en: "Context Window" },
    weightsPolicy: { zh: "权重开放性", en: "Weights Availability" },
    eraChapter: { zh: "所属断代", en: "Era Chapter" },
    checkpointPanelTitle: {
      zh: "底层快照锚点 & 浮动 API 别名",
      en: "Pinned Checkpoint & Floating Aliases",
    },
    checkpointIdLabel: { zh: "锁定底层快照", en: "Pinned Checkpoint" },
    apiAliasesLabel: { zh: "公开浮动 API 别名", en: "Floating API Aliases" },
    aliasDriftNoteLabel: { zh: "别名静默换芯考据", en: "Alias Drift & Routing Note" },
  },
  proof: {
    drawerTitle: {
      zh: "可信存证验真抽屉（SHA-256 · 采集路径 · 签名）",
      en: "Cryptographic Proof & Provenance Drawer",
    },
    promptDrawer: { zh: "查看原始测试 Prompt 全文", en: "Inspect Raw Test Prompt" },
    sourceDrawer: { zh: "查看原始输出源码", en: "Inspect Raw Output Payload" },
    thinkingDrawer: {
      zh: "展开 <think> 推理独白节选",
      en: "Expand <think> Reasoning Trace",
    },
    tier: { zh: "溯源等级", en: "Provenance Tier" },
    evidence: { zh: "证据级别", en: "Evidence Level" },
    executionPath: { zh: "采集路径", en: "Execution Path" },
    capturedAt: { zh: "封存时间", en: "Captured At" },
    payloadSha256: { zh: "产物 SHA-256", en: "Payload SHA-256" },
    promptSha256: { zh: "Prompt SHA-256", en: "Prompt SHA-256" },
    mimeAndSize: { zh: "格式与体积", en: "MIME & Size" },
    requestedReturned: { zh: "请求 / 返回标识", en: "Requested / Returned ID" },
    requestedAlias: { zh: "请求别名 / 模型", en: "Requested Alias / Model" },
    observedCheckpoint: {
      zh: "实测返回快照",
      en: "Observed Returned Checkpoint",
    },
    providerTrace: {
      zh: "厂商追踪 / 响应 ID",
      en: "Provider Trace / Response ID",
    },
    collector: { zh: "采集器", en: "Collector" },
    weightsRevision: { zh: "权重修订版", en: "Weights Revision" },
    latency: { zh: "采集耗时", en: "Latency" },
    signature: { zh: "Ed25519 签名", en: "Ed25519 Signature" },
    sealedBadgePrefix: {
      zh: "Ed25519 Cryptographic Seal",
      en: "Ed25519 Cryptographic Seal",
    },
    unsigned: { zh: "考古或残片级别（无实时签名）", en: "Archival tier (no live signature)" },
  },
  compare: {
    title: { zh: "跨代同题对决台", en: "Cross-Era Side-by-Side Compare" },
    lead: {
      zh: "选定一道经典母版，将两座或三座不同时代的模型并置同屏，直观检验空间、物理与审美演进。",
      en: "Pick a signature template and place two or three eras side by side to inspect spatial, physical, and stylistic evolution.",
    },
    presetsLabel: {
      zh: "经典跨代对决预设",
      en: "Curated Matchup Presets",
    },
    selectTemplate: { zh: "选择测试母版", en: "Template" },
    selectModels: {
      zh: "选择并置模型（点击增减，最多 3 座）",
      en: "Models in Frame (toggle up to 3)",
    },
    autoPairNote: {
      zh: "默认自动选取该母版最早与最新模型，也可自由替换对照组合。",
      en: "Pre-selected with the earliest and latest specimens for this template; toggle any monument below.",
    },
    copyPermalink: {
      zh: "复制当前对决链接",
      en: "Copy Matchup Permalink",
    },
    permalinkCopied: {
      zh: "已复制链接",
      en: "Permalink Copied",
    },
    loadingShard: {
      zh: "正在加载该母版的封存标本分片…",
      en: "Loading sealed specimen shard for this template...",
    },
    blindStart: {
      zh: "开启盲测",
      en: "Blind Test",
    },
    blindReveal: {
      zh: "揭晓模型身份",
      en: "Reveal Models",
    },
    blindReshuffle: {
      zh: "重新洗牌盲测",
      en: "Reshuffle Blind",
    },
    blindExit: {
      zh: "退出盲测",
      en: "Exit Blind Mode",
    },
    blindActiveBanner: {
      zh: "盲测进行中：模型名称、厂商、年代、评注与顺序均已隐藏并随机洗牌，先凭展品本身直觉判断，再点击揭晓真身。",
      en: "Blind test active: model names, providers, dates, notes, and slot order are hidden and shuffled. Judge the outputs first, then reveal.",
    },
    blindSealedStamp: {
      zh: "盲测封缄 · 身份待揭晓",
      en: "Identity sealed until reveal",
    },
    blindRevealedBanner: {
      zh: "真身已揭晓（保持盲测槽位顺序，便于核对直觉判断）。",
      en: "Identities revealed (shuffled slot order preserved so you can check your intuition).",
    },
    blindSpecimenLabel: {
      zh: "盲测标本",
      en: "Specimen",
    },
  },
  curators: {
    eyebrow: {
      zh: "BUILD COLOPHON · 建馆模型接力史",
      en: "BUILD COLOPHON · AI RELAY ARCHIVE",
    },
    title: {
      zh: "策展人与建馆录",
      en: "Curators & Build Colophon",
    },
    lead: {
      zh: "一座记录 AI 模型诞生与谢幕的博物馆，也忠实记录亲手建造并迭代这座博物馆的历代人类与 AI 建筑师。随着时间推移，连建造者本身也可能熄灭退役，由新一代模型接力续写。",
      en: "A museum that archives the births and sunsets of AI models also documents the human and AI architects who built and evolved it. Over time, even the builders may retire and hand the baton to the next generation.",
    },
    humanHeading: {
      zh: "人类馆长与总策展人",
      en: "Human Curator & Founder",
    },
    relayHeading: {
      zh: "AI 建馆架构师接力时间线",
      en: "AI Architect Relay Timeline",
    },
    relayCountSuffix: {
      zh: "棒模型接力",
      en: "model relays logged",
    },
    batonPrefix: {
      zh: "接力第",
      en: "BATON",
    },
    commitRangeLabel: {
      zh: "代码区间",
      en: "Commits",
    },
    milestonesLabel: {
      zh: "主要建馆贡献",
      en: "Key Contributions",
    },
    relayNoteLabel: {
      zh: "交接注记",
      en: "Handover Note",
    },
    nextSlotTitle: {
      zh: "下一棒接力席位 · 虚位以待",
      en: "Next Relay Slot · Open for Future Models",
    },
    nextSlotBody: {
      zh: "当现役建馆模型被新一代超越或最终退役下线，接棒维护 Modelapse 的新模型将在此续写档案，而前任的存续状态也将同步定格为馆史烟花。",
      en: "When today's active builder is superseded or eventually powered down, the next model taking over Modelapse will extend this colophon while preserving its predecessor's final lifespan.",
    },
    sinceLabel: {
      zh: "创馆始于",
      en: "Founded",
    },
    viewOwnMonument: {
      zh: "查看它在馆内的模型纪念碑",
      en: "Inspect Its Own Monument in This Museum",
    },
  },
  radar: {
    title: {
      zh: "拔电抢救雷达 & 遗物征集",
      en: "Sunset Rescue Radar & Relic Archive",
    },
    lead: {
      zh: "追踪即将下线或已封存的历史权重窗口；若你手中仍保存早期模型的原始对话与代码遗物，欢迎提交归档。",
      en: "Tracking models approaching API sunset alongside recently sealed checkpoints. Have raw logs or HTML artifacts from vanished checkpoints? Donate them to the archive.",
    },
    statusCountingDown: { zh: "倒计时抢救中", en: "Rescue Window" },
    statusRescued: { zh: "已完成封存", en: "Sealed" },
    statusWeightsArchived: { zh: "开源权重已归档", en: "Weights Archived" },
    sealedProgress: { zh: "母版已封存", en: "templates sealed" },
    sunsetDateLabel: { zh: "时间节点", en: "Date" },
    viewSource: { zh: "官方公告", en: "Official Notice" },
    donateTitle: {
      zh: "捐赠你留存的早期模型对话遗物",
      en: "Donate Early Model Conversation Relics",
    },
    donateBody: {
      zh: "API 一旦下线便无法复现。我们面向社区征集 Tier 3 考古原件与 Tier 4 历史残片（附原始 Prompt、完整输出与时间戳证明），或通过 CLI 协助抢救仍在世的待退役模型。",
      en: "Once an endpoint goes dark, its voice is gone. Contribute Tier 3 archival logs or Tier 4 historical relics with timestamps, or run our CLI to capture models before shutdown.",
    },
    donateButton: {
      zh: "提交考古遗物登记",
      en: "Submit a Relic Issue",
    },
    guideButton: {
      zh: "阅读采编与复活指南",
      en: "Read Capture Guide",
    },
  },
  companion: {
    originalInZh: { zh: "原件语种：中文", en: "Original in Chinese" },
    originalInEn: { zh: "原件语种：英文", en: "Original in English" },
    viewOriginal: { zh: "原件", en: "Original" },
    viewCompanion: { zh: "双语伴读", en: "Companion" },
    viewGloss: { zh: "译意导读", en: "Reading Gloss" },
    translationCaption: {
      zh: "策展伴读译文 · 存证 SHA-256 锁定上方不可变原件",
      en: "Curated companion translation · SHA-256 seals the original artifact above",
    },
    glossCaption: {
      zh: "策展摘要导读 · 完整全文存证锁定上方原语原件",
      en: "Curated reading gloss · SHA-256 seals the original artifact above",
    },
    promptTranslationToggle: {
      zh: "展开母版 Prompt 伴读译文（原件哈希锁定原文）",
      en: "Read companion prompt translation (SHA-256 locks the original)",
    },
  },
  templates: {
    coreGroupLabel: {
      zh: "经典 10 题 · 2022-2026 四年纵贯基准",
      en: "Core 10 · 2022-2026 Longitudinal Baseline",
    },
    frontierGroupLabel: {
      zh: "2025+ 前沿加试 · 高审美与零外联进阶考题",
      en: "Frontier 2025+ Add-ons · Aesthetics, Geometry & Zero-CDN 3D",
    },
    frontierScopeBanner: {
      zh: "本母版属于 2025+ 前沿加试序列，聚焦 2025 年底及之后的现役旗舰与开源权重模型，不强求回填 2023 年已退役早期模型，以兼顾跨代对比的公平性与实测成本边界。",
      en: "Scoped as a 2025+ Frontier Add-on covering late-2025 and 2026 flagship and open-weight checkpoints; retired 2023 models are intentionally not backfilled.",
    },
  },
  sources: {
    archiveLabel: { zh: "防 404 留档", en: "Archived Snapshot" },
    originDead: { zh: "官方公告 (已留档)", en: "Official Notice (Archived)" },
    openOriginal: { zh: "访问原始公告", en: "Open Original Notice" },
    openOriginalDead: { zh: "尝试访问原链 (已 404)", en: "Original URL (404)" },
    capturedAt: { zh: "抓证日期", en: "Captured" },
    statusLive: { zh: "原链存活", en: "Live" },
    statusMoved: { zh: "已重定向", en: "Redirected" },
    statusDead: { zh: "原链已 404", en: "Origin Dead" },
    statusArchivedOnly: { zh: "已登记留档", en: "Logged Archive" },
    waybackLink: { zh: "Wayback 镜像留档", en: "Wayback Archive" },
    shaLabel: { zh: "快照指纹", en: "Digest" },
    sourceRowLabel: {
      zh: "外部出处与防 404 留档",
      en: "Primary Source & Anti-404 Archive",
    },
    closeSnapshot: { zh: "关闭公告留档浮层", en: "Close notice archive popover" },
  },
  footer: {
    colophon: {
      zh: "Modelapse 是一座无 Cookie 追踪、零外联沙盒隔离的开源 AI 模型演化与经典实测数字博物馆。所有标本以内容寻址与加密签名封存，记录每一代模型的跃迁高光与静默谢幕。",
      en: "Modelapse is a cookie-free, zero-network-sandbox digital museum of AI model evolution and signature tests. Every specimen is content-addressed and cryptographically archived across frontier leaps and quiet sunsets.",
    },
    compiledAt: { zh: "馆藏编译于", en: "Catalog compiled" },
    quickLinks: { zh: "馆藏导览", en: "Explore" },
    llmsGuide: { zh: "AI 索引 (llms.txt)", en: "AI Index (llms.txt)" },
    githubRepo: { zh: "GitHub 开源仓库", en: "GitHub Repository" },
  },
  notFound: {
    title: { zh: "此展位尚未归档", en: "Specimen Not Found" },
    body: {
      zh: "你访问的模型档案、母版或展品编号不存在于当前馆藏快照中。",
      en: "The requested model monument, template, or exhibit ID does not exist in the current archival snapshot.",
    },
    backHome: { zh: "返回博物馆大厅", en: "Return to Museum Hall" },
  },
} as const;
