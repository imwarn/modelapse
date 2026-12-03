/**
 * [INPUT]: 依赖 @modelapse/domain 的 EraChapter、Locale、ModelMonument 与 computeLifespanDays，依赖 ./i18n 与 ./museum-types
 * [OUTPUT]: 导出模型详情页个性化长尾标题、摘要、关键词矩阵与纯事实档案 Q&A 生成器（buildModelSeoProfile / buildModelFaqItems）
 * [POS]: apps/web/src/lib 的单模型长尾 SEO 与结构化问答工厂，确保 54 座模型页各自拥有覆盖退役窗口、快照 ID、API 别名漂移、开源权重及实测考题的长尾语义
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  computeLifespanDays,
  type EraChapter,
  type Locale,
  type ModelMonument,
} from "@modelapse/domain";
import { formatDateDot, t } from "./i18n";
import type { HomeTemplateBrief, StageExhibitDTO } from "./museum-types";
import type { FaqJsonLdItem } from "./seo";

export interface ModelSeoProfile {
  readonly title: string;
  readonly description: string;
  readonly keywords: readonly string[];
  readonly faqItems: readonly FaqJsonLdItem[];
}

function dedupeKeywords(items: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const clean = item.trim();
    if (!clean) {
      continue;
    }
    const key = clean.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(clean);
  }
  return result;
}

export function buildModelSeoTitle(
  model: ModelMonument,
  locale: Locale,
): string {
  if (model.status === "retired") {
    return locale === "en"
      ? `${model.name} (${model.provider.name}) — Retired Checkpoint & Specimens`
      : `${model.name}（${model.provider.name}）— 已退役快照档案与实测标本`;
  }
  if (model.status === "sunset_announced") {
    return locale === "en"
      ? `${model.name} (${model.provider.name}) — Sunset Rescue & Specimens`
      : `${model.name}（${model.provider.name}）— 即将停服快照抢救与实测标本`;
  }
  if (model.openWeights) {
    return locale === "en"
      ? `${model.name} (${model.provider.name}) — Open-Weight Monument & Specimens`
      : `${model.name}（${model.provider.name}）— 开源权重纪念碑与实测标本`;
  }
  return locale === "en"
    ? `${model.name} (${model.provider.name}) — Checkpoint Archive & Specimens`
    : `${model.name}（${model.provider.name}）— 权重快照档案与经典实测标本`;
}

export function buildModelSeoKeywords(input: {
  readonly model: ModelMonument;
  readonly locale: Locale;
  readonly exhibits: readonly StageExhibitDTO[];
  readonly templatesBySlug: Readonly<Record<string, HomeTemplateBrief>>;
}): readonly string[] {
  const { model, locale, exhibits, templatesBySlug } = input;
  const testedNames = exhibits
    .map((exhibit) => templatesBySlug[exhibit.templateSlug])
    .filter((tpl): tpl is HomeTemplateBrief => Boolean(tpl))
    .map((tpl) => t(tpl.title, locale));

  const aliases = (model.apiAliases ?? []).filter(
    (alias) => alias !== model.name && alias !== model.checkpointId,
  );

  const items: string[] = [
    model.name,
    `${model.name} ${model.provider.name}`,
    model.slug,
  ];

  if (model.checkpointId) {
    items.push(
      model.checkpointId,
      locale === "en"
        ? `${model.name} checkpoint`
        : `${model.name} 底层快照版本`,
    );
  }

  for (const alias of aliases.slice(0, 3)) {
    items.push(alias);
  }

  if (model.aliasDriftNote) {
    items.push(
      locale === "en"
        ? `${model.name} API alias drift`
        : `${model.name} API 别名换芯`,
    );
  }

  if (model.status === "retired") {
    items.push(
      locale === "en"
        ? `${model.name} retired ${model.retiredAt ?? ""}`.trim()
        : `${model.name} 退役停服时间`,
      locale === "en"
        ? `${model.name} deprecated archive`
        : `${model.name} 退役纪念碑`,
    );
  } else if (model.status === "sunset_announced") {
    items.push(
      locale === "en"
        ? `${model.name} deprecation sunset`
        : `${model.name} 停服抢救归档`,
    );
  }

  if (model.openWeights) {
    items.push(
      locale === "en"
        ? `${model.name} open weights`
        : `${model.name} 开源权重`,
    );
  }

  items.push(
    `${model.name} ${model.parameterScale}`,
    `${model.name} ${model.contextWindow}`,
  );

  for (const tplTitle of testedNames.slice(0, 3)) {
    items.push(`${model.name} ${tplTitle}`);
  }

  return dedupeKeywords(items);
}

export function buildModelSeoDescription(input: {
  readonly model: ModelMonument;
  readonly locale: Locale;
  readonly exhibits: readonly StageExhibitDTO[];
  readonly templatesBySlug: Readonly<Record<string, HomeTemplateBrief>>;
}): string {
  const { model, locale, exhibits, templatesBySlug } = input;
  const days = computeLifespanDays(model.releasedAt, model.retiredAt);
  const released = formatDateDot(model.releasedAt);
  const retired = model.retiredAt ? formatDateDot(model.retiredAt) : null;
  const testedNames = exhibits
    .map((exhibit) => templatesBySlug[exhibit.templateSlug])
    .filter((tpl): tpl is HomeTemplateBrief => Boolean(tpl))
    .map((tpl) => t(tpl.title, locale))
    .slice(0, 3);
  const epitaph = t(model.curatorEpitaph, locale);

  if (locale === "en") {
    const statusFact =
      model.status === "retired" && retired
        ? `released ${released} and retired ${retired} (${days}d)`
        : model.status === "sunset_announced"
          ? `released ${released}, scheduled sunset${retired ? ` (${retired})` : ""}`
          : `released ${released}, active checkpoint`;
    const weightsLabel = model.openWeights ? "open weights" : "proprietary weights";
    const checkpointPart = model.checkpointId
      ? `; checkpoint ${model.checkpointId}`
      : "";
    const aliasPart =
      model.apiAliases && model.apiAliases.length > 0
        ? ` (${model.apiAliases.slice(0, 2).join(", ")})`
        : "";
    const specimenPart =
      testedNames.length > 0
        ? ` Includes ${exhibits.length} archived tests: ${testedNames.join(", ")}.`
        : "";
    return `${model.name} by ${model.provider.name}: ${statusFact}; ${model.parameterScale}, ${model.contextWindow} context, ${weightsLabel}${checkpointPart}${aliasPart}.${specimenPart} ${epitaph}`;
  }

  const statusFact =
    model.status === "retired" && retired
      ? `发布于 ${released}，已于 ${retired} 退役（存续 ${days} 天）`
      : model.status === "sunset_announced"
        ? `发布于 ${released}，已公布停服计划${retired ? `（${retired}）` : ""}`
        : `发布于 ${released}，现役在馆`;
  const weightsLabel = model.openWeights ? "开源权重" : "闭源权重";
  const checkpointPart = model.checkpointId
    ? `，底层快照 ${model.checkpointId}`
    : "";
  const aliasPart =
    model.apiAliases && model.apiAliases.length > 0
      ? `（API 别名 ${model.apiAliases.slice(0, 2).join(" / ")}）`
      : "";
  const specimenPart =
    testedNames.length > 0
      ? `；收录 ${exhibits.length} 件可运行标本（含${testedNames.join("、")}）。`
      : "。";
  return `${model.name}（${model.provider.name}）${statusFact}，${model.parameterScale}，${model.contextWindow} 上下文，${weightsLabel}${checkpointPart}${aliasPart}${specimenPart}${epitaph}`;
}

export function buildModelFaqItems(input: {
  readonly model: ModelMonument;
  readonly era: EraChapter | null;
  readonly locale: Locale;
  readonly exhibits: readonly StageExhibitDTO[];
  readonly templatesBySlug: Readonly<Record<string, HomeTemplateBrief>>;
  readonly incomingCount: number;
}): readonly FaqJsonLdItem[] {
  const { model, era, locale, exhibits, templatesBySlug, incomingCount } = input;
  const days = computeLifespanDays(model.releasedAt, model.retiredAt);
  const released = formatDateDot(model.releasedAt);
  const retired = model.retiredAt ? formatDateDot(model.retiredAt) : null;
  const testedNames = exhibits
    .map((exhibit) => templatesBySlug[exhibit.templateSlug])
    .filter((tpl): tpl is HomeTemplateBrief => Boolean(tpl))
    .map((tpl) => t(tpl.title, locale));
  const aliases = model.apiAliases ?? [];
  const totalLineageCount = model.lineage.length + incomingCount;

  if (locale === "en") {
    const lifecycleQuestion =
      model.status === "retired"
        ? `When was ${model.name} released and retired?`
        : model.status === "sunset_announced"
          ? `What is the release date and sunset status of ${model.name}?`
          : `When was ${model.name} released and is it still active?`;
    const lifecycleAnswerBase =
      model.status === "retired" && retired
        ? `${model.name} was released by ${model.provider.name} on ${released} and retired on ${retired}, spanning an archived lifespan of ${days} days.`
        : model.status === "sunset_announced"
          ? `${model.name} was released by ${model.provider.name} on ${released} and currently carries a sunset-announced status${retired ? ` targeting ${retired}` : ""}.`
          : `${model.name} was released by ${model.provider.name} on ${released} and remains active in the archive (${days} days tracked).`;
    const sunsetCauseSentence = model.sunsetCause
      ? ` Recorded sunset context: ${t(model.sunsetCause, locale)}`
      : "";

    const checkpointQuestion = model.checkpointId || aliases.length > 0
      ? `What is the pinned checkpoint ID and API alias for ${model.name}?`
      : `How is ${model.name} identified and archived on Modelapse?`;
    const checkpointAnswer =
      model.checkpointId || aliases.length > 0
        ? [
            model.checkpointId
              ? `Pinned checkpoint: ${model.checkpointId}.`
              : null,
            aliases.length > 0
              ? `Floating API aliases: ${aliases.join(", ")}.`
              : null,
            model.aliasDriftNote ? t(model.aliasDriftNote, locale) : null,
          ]
            .filter(Boolean)
            .join(" ")
        : `${model.name} is archived under slug "${model.slug}" by ${model.provider.name}${era ? ` within the ${era.period} chapter (${t(era.title, locale)})` : ""}.`;

    const specsQuestion = `What are ${model.name}'s parameter scale, context window, and weights policy?`;
    const specsAnswer = `${model.name} lists ${model.parameterScale} with a ${model.contextWindow} context window and ${
      model.openWeights ? "open weights" : "closed proprietary weights"
    }${era ? ` during ${era.period} (${t(era.title, locale)})` : ""}.`;

    const specimensQuestion = `Which signature benchmark tests and lineage links are archived for ${model.name}?`;
    const specimensAnswer = `${
      testedNames.length > 0
        ? `Modelapse preserves ${exhibits.length} runnable/verifiable specimens for ${model.name}: ${testedNames.join(", ")}.`
        : `${model.name} tracks ${exhibits.length} archived specimens on Modelapse.`
    }${
      totalLineageCount > 0
        ? ` Its monument links ${totalLineageCount} recorded lineage relationships across predecessor, successor, and peer models.`
        : ""
    }`;

    return [
      {
        question: lifecycleQuestion,
        answer: `${lifecycleAnswerBase}${sunsetCauseSentence}`,
      },
      { question: checkpointQuestion, answer: checkpointAnswer },
      { question: specsQuestion, answer: specsAnswer },
      { question: specimensQuestion, answer: specimensAnswer },
    ];
  }

  const lifecycleQuestion =
    model.status === "retired"
      ? `${model.name} 什么时候发布与退役停服？`
      : model.status === "sunset_announced"
        ? `${model.name} 的发布时间与停服抢救状态是什么？`
        : `${model.name} 什么时候发布？目前仍在服役吗？`;
  const lifecycleAnswerBase =
    model.status === "retired" && retired
      ? `${model.name} 由 ${model.provider.name} 于 ${released} 发布，并于 ${retired} 退役停服，完整线上存续周期为 ${days} 天。`
      : model.status === "sunset_announced"
        ? `${model.name} 由 ${model.provider.name} 于 ${released} 发布，目前已公布停服计划${retired ? `（计划节点 ${retired}）` : ""}，处于优先留档窗口。`
        : `${model.name} 由 ${model.provider.name} 于 ${released} 发布，当前在馆状态为现役可用（已累计记录 ${days} 天）。`;
  const sunsetCauseSentence = model.sunsetCause
    ? ` 谢幕记录：${t(model.sunsetCause, locale)}`
    : "";

  const checkpointQuestion =
    model.checkpointId || aliases.length > 0
      ? `${model.name} 的底层快照 ID 与 API 别名是什么？是否存在换芯漂移？`
      : `${model.name} 在 Modelapse 中的档案标识与断代归属是什么？`;
  const checkpointAnswer =
    model.checkpointId || aliases.length > 0
      ? [
          model.checkpointId ? `锁定底层快照：${model.checkpointId}。` : null,
          aliases.length > 0
            ? `关联浮动 API 别名：${aliases.join("、")}。`
            : null,
          model.aliasDriftNote ? t(model.aliasDriftNote, locale) : null,
        ]
          .filter(Boolean)
          .join(" ")
      : `${model.name} 由 ${model.provider.name} 发布，馆藏索引为 ${model.slug}${era ? `，隶属 ${era.period}（${t(era.title, locale)}）` : ""}。`;

  const specsQuestion = `${model.name} 的参数规模、上下文窗口与权重开放政策如何？`;
  const specsAnswer = `${model.name} 登记的参数规模为 ${model.parameterScale}，上下文窗口为 ${model.contextWindow}，采用${
    model.openWeights ? "开源权重" : "闭源托管权重"
  }${era ? `，归属于 ${era.period}「${t(era.title, locale)}」` : ""}。`;

  const specimensQuestion = `Modelapse 收录了 ${model.name} 哪些经典同题实测与血缘谱系？`;
  const specimensAnswer = `${
    testedNames.length > 0
      ? `本馆共封存 ${model.name} 的 ${exhibits.length} 件可运行/可验真同题标本，覆盖考题包括：${testedNames.join("、")}。`
      : `本馆当前收录 ${model.name} 的 ${exhibits.length} 件馆藏标本。`
  }${
    totalLineageCount > 0
      ? ` 同时可追踪其 ${totalLineageCount} 条上游继承与下游演进血缘连接。`
      : ""
  }`;

  return [
    {
      question: lifecycleQuestion,
      answer: `${lifecycleAnswerBase}${sunsetCauseSentence}`,
    },
    { question: checkpointQuestion, answer: checkpointAnswer },
    { question: specsQuestion, answer: specsAnswer },
    { question: specimensQuestion, answer: specimensAnswer },
  ];
}

export function buildModelSeoProfile(input: {
  readonly model: ModelMonument;
  readonly era: EraChapter | null;
  readonly locale: Locale;
  readonly exhibits: readonly StageExhibitDTO[];
  readonly templatesBySlug: Readonly<Record<string, HomeTemplateBrief>>;
  readonly incomingCount: number;
}): ModelSeoProfile {
  return {
    title: buildModelSeoTitle(input.model, input.locale),
    description: buildModelSeoDescription(input),
    keywords: buildModelSeoKeywords(input),
    faqItems: buildModelFaqItems(input),
  };
}
