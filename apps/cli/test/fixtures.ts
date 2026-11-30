/**
 * [INPUT]: 依赖 node:fs/promises、node:os、node:path 与 @modelapse/domain 博物馆领域契约
 * [OUTPUT]: 导出 createFixtureContent 与 writeFixtureRepo，为 CLI 测试套件构造隔离临时目录夹具
 * [POS]: apps/cli/test 的测试夹具构造模块，供 cli.test.ts 复用
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type {
  EraChapter,
  ExhibitTemplate,
  JournalArticle,
  ModelMonument,
  MuseumExhibitSource,
} from "@modelapse/domain";

export interface FixtureContent {
  eras: EraChapter[];
  templates: ExhibitTemplate[];
  models: ModelMonument[];
  exhibits: MuseumExhibitSource[];
  journals: JournalArticle[];
}

export function createFixtureContent(): FixtureContent {
  const eras: EraChapter[] = [
    {
      slug: "cambrian-fireworks",
      order: 1,
      period: "2023.02 — 2023.12",
      yearRange: [2023, 2023],
      title: { zh: "寒武纪夜空", en: "Cambrian Night" },
      subtitle: { zh: "百模升空之年", en: "Year of a Hundred Launches" },
      summary: { zh: "第一批对话模型点亮夜空。", en: "The first chat models lit the sky." },
      definingShift: { zh: "从续写走向对话。", en: "From completion to dialogue." },
    },
    {
      slug: "reasoning-awakening",
      order: 2,
      period: "2024.09 — 2025.03",
      yearRange: [2024, 2025],
      title: { zh: "慢思考破晓", en: "Reasoning Dawn" },
      subtitle: { zh: "思考链现身", en: "Chains of Thought Emerge" },
      summary: { zh: "推理模型开始展示内心独白。", en: "Reasoning models revealed inner monologues." },
      definingShift: { zh: "测试时计算扩展。", en: "Test-time compute scaling." },
    },
  ];

  const templates: ExhibitTemplate[] = [
    {
      slug: "pelican-svg",
      order: 1,
      hall: "visual_spatial",
      renderMode: "svg",
      artifactType: "svg",
      runtimePolicy: "svg-static",
      version: "1.0.0",
      title: { zh: "鹈鹕骑自行车", en: "Pelican on a Bicycle" },
      subtitle: { zh: "空间构图试金石", en: "Spatial Composition Test" },
      prompt: "Generate an SVG of a pelican riding a bicycle",
      curatorialNote: { zh: "观察鸟喙、车轮与踏板的位置关系。", en: "Watch beak, wheel, and pedal alignment." },
      watchFor: { zh: "车轮是否闭合。", en: "Whether wheels close properly." },
      origin: { author: "Simon Willison", sourceUrl: "https://simonwillison.net/" },
    },
    {
      slug: "spinning-hexagon",
      order: 2,
      hall: "interactive_sandbox",
      renderMode: "html_sandbox",
      artifactType: "html",
      runtimePolicy: "browser-scripted-no-network",
      version: "1.0.0",
      title: { zh: "旋转六边形弹球", en: "Spinning Hexagon Ball" },
      subtitle: { zh: "单文件物理沙盒", en: "Single-File Physics Sandbox" },
      prompt: "Write a single self-contained HTML file with a ball bouncing inside a rotating hexagon.",
      curatorialNote: { zh: "检查碰撞反弹是否穿透边界。", en: "Check collision containment." },
      watchFor: { zh: "重力与摩擦是否稳定。", en: "Gravity and friction stability." },
      origin: { author: "Community Benchmark", sourceUrl: null },
    },
    {
      slug: "token-traps",
      order: 3,
      hall: "logic_fossils",
      renderMode: "text_card",
      artifactType: "text",
      runtimePolicy: "text-static",
      version: "1.0.0",
      title: { zh: "分词陷阱化石", en: "Tokenizer Trap Fossils" },
      subtitle: { zh: "数字母与小数比较", en: "Letter Counting & Decimal Traps" },
      prompt: "How many letter r's are in strawberry?",
      curatorialNote: { zh: "记录 BPE 分词时代的经典错觉。", en: "Classic BPE tokenization illusion." },
      watchFor: { zh: "是否稳定回答 3。", en: "Whether it answers 3." },
      origin: { author: "Community Folklore", sourceUrl: null },
    },
  ];

  const models: ModelMonument[] = [
    {
      slug: "deepseek-r1",
      name: "DeepSeek-R1",
      provider: { slug: "deepseek", name: "DeepSeek" },
      eraSlug: "reasoning-awakening",
      status: "active",
      archetype: "reasoning_dawn",
      openWeights: true,
      releasedAt: "2025-01-20",
      retiredAt: null,
      parameterScale: "671B MoE",
      contextWindow: "128K",
      curatorEpitaph: { zh: "把慢思考还给开源世界。", en: "Gave slow thinking to open weights." },
      selfEpitaph: { zh: "我先想清楚再落笔。", en: "I think before I speak." },
      biography: { zh: "以纯强化学习引爆全球开源推理浪潮。", en: "Ignited open reasoning with pure RL." },
      sunsetCause: null,
      lineage: [
        {
          targetSlug: "gpt-4-0314",
          relation: "same_generation_as",
          note: { zh: "跨时代对照坐标", en: "Cross-era reference point" },
        },
      ],
      featuredExhibitId: "deepseek-r1--pelican-svg",
    },
    {
      slug: "gpt-4-0314",
      name: "GPT-4 (0314)",
      provider: { slug: "openai", name: "OpenAI" },
      eraSlug: "cambrian-fireworks",
      status: "retired",
      archetype: "pioneer",
      openWeights: false,
      releasedAt: "2023-03-14",
      retiredAt: "2024-06-13",
      parameterScale: "Undisclosed",
      contextWindow: "8K / 32K",
      curatorEpitaph: { zh: "2023 年春天的第一声惊雷。", en: "The first thunderclap of spring 2023." },
      selfEpitaph: null,
      biography: { zh: "开启通用推理想象的一代传奇快照。", en: "Legendary snapshot that opened general reasoning." },
      sunsetCause: { zh: "官方 API 退役下线。", en: "Official API endpoint retired." },
      lineage: [],
      featuredExhibitId: "gpt-4-0314--pelican-svg",
    },
  ];

  const oversizedSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><!--' +
    "x".repeat(24_100) +
    '--><circle cx="50" cy="50" r="30"/></svg>';

  const exhibits: MuseumExhibitSource[] = [
    {
      id: "deepseek-r1--pelican-svg",
      modelSlug: "deepseek-r1",
      templateSlug: "pelican-svg",
      provenanceTier: "tier1_direct",
      evidenceLevel: "E4",
      executionPath: "first_party_direct",
      capturedAt: "2025-02-01T10:00:00.000Z",
      renderMode: "svg",
      verdict: "highlight",
      title: { zh: "DeepSeek-R1 的骑车鹈鹕", en: "DeepSeek-R1 Pelican" },
      curatorNote: { zh: "轮毂与羽翼层次分明。", en: "Clear wheels and wings." },
      excerpt: { zh: "几何轮廓清晰。", en: "Crisp geometric silhouette." },
      thinkingExcerpt: "Place two wheels first, then frame, then beak.",
      payload:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120"><circle cx="50" cy="90" r="20"/><circle cx="150" cy="90" r="20"/></svg>',
      collector: "modelapse-cli@0.1.0",
      requestedModel: "deepseek-reasoner",
      returnedModel: "deepseek-reasoner",
      sourceUrl: null,
      weightsRevision: "r1-0120",
      latencyMs: 3200,
      signatureAlgorithm: "ed25519",
      keyId: "test-key",
      signatureBase64: "c2lnbmF0dXJl",
    },
    {
      id: "gpt-4-0314--pelican-svg",
      modelSlug: "gpt-4-0314",
      templateSlug: "pelican-svg",
      provenanceTier: "tier3_relic",
      evidenceLevel: "E2",
      executionPath: "community_claimed",
      capturedAt: "2023-05-01T08:00:00.000Z",
      renderMode: "svg",
      verdict: "charming_flaw",
      title: { zh: "GPT-4-0314 的早期鹈鹕", en: "GPT-4-0314 Early Pelican" },
      curatorNote: { zh: "超大冗余路径注释测试 inlineSvg 阈值。", en: "Large SVG exceeding inlineSvg threshold." },
      excerpt: { zh: "朴素而稚拙的圆圈组合。", en: "Charmingly naive circle assembly." },
      thinkingExcerpt: null,
      payload: oversizedSvg,
      collector: "archive-curator",
      requestedModel: "gpt-4-0314",
      returnedModel: "gpt-4-0314",
      sourceUrl: "https://example.com/archive/gpt4-pelican",
      weightsRevision: null,
      latencyMs: null,
      signatureAlgorithm: null,
      keyId: null,
      signatureBase64: null,
    },
    {
      id: "deepseek-r1--spinning-hexagon",
      modelSlug: "deepseek-r1",
      templateSlug: "spinning-hexagon",
      provenanceTier: "tier1_direct",
      evidenceLevel: "E4",
      executionPath: "first_party_direct",
      capturedAt: "2025-02-02T10:00:00.000Z",
      renderMode: "html_sandbox",
      verdict: "highlight",
      title: { zh: "六边形弹球沙盒", en: "Hexagon Bounce Sandbox" },
      curatorNote: { zh: "单文件完整可运行。", en: "Self-contained runnable sandbox." },
      excerpt: { zh: "内置 Canvas 物理循环。", en: "Embedded Canvas physics loop." },
      thinkingExcerpt: null,
      payload: "<!DOCTYPE html><html><body><canvas id='c'></canvas></body></html>",
      collector: "modelapse-cli@0.1.0",
      requestedModel: "deepseek-reasoner",
      returnedModel: "deepseek-reasoner",
      sourceUrl: null,
      weightsRevision: null,
      latencyMs: 4100,
    },
    {
      id: "gpt-4-0314--token-traps",
      modelSlug: "gpt-4-0314",
      templateSlug: "token-traps",
      provenanceTier: "tier4_witness",
      evidenceLevel: "E1",
      executionPath: "community_claimed",
      capturedAt: "2023-06-10T10:00:00.000Z",
      renderMode: "text_card",
      verdict: "historic_failure",
      title: { zh: "Strawberry 经典翻车", en: "Classic Strawberry Flaw" },
      curatorNote: { zh: "坚称只有 2 个 r。", en: "Confidently counted 2 r's." },
      excerpt: { zh: "There are 2 letter r's in strawberry.", en: "There are 2 letter r's in strawberry." },
      thinkingExcerpt: null,
      payload: "There are 2 letter 'r's in strawberry.",
      collector: "archive-curator",
      requestedModel: "gpt-4-0314",
      returnedModel: null,
      sourceUrl: null,
      weightsRevision: null,
      latencyMs: null,
    },
  ];

  const journals: JournalArticle[] = [
    {
      slug: "farewell-gpt4-0314",
      publishedAt: "2024-06-14",
      readingMinutes: 5,
      category: "obituary",
      title: { zh: "告别 0314", en: "Farewell to 0314" },
      summary: { zh: "记一代模型的谢幕。", en: "Remembering a sunset snapshot." },
      featuredModelSlugs: ["gpt-4-0314", "deepseek-r1"],
      featuredTemplateSlug: "pelican-svg",
      sections: [
        {
          heading: { zh: "第一束光", en: "First Light" },
          paragraphs: [
            { zh: "它在春天降临。", en: "It arrived in spring." },
          ],
          spotlightExhibitId: "gpt-4-0314--pelican-svg",
        },
      ],
    },
  ];

  return { eras, templates, models, exhibits, journals };
}

export async function writeFixtureRepo(
  tempDirs: string[],
  content = createFixtureContent(),
): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "modelapse-cli-fixture-"));
  tempDirs.push(root);

  await Promise.all([
    mkdir(join(root, "content", "eras"), { recursive: true }),
    mkdir(join(root, "content", "templates"), { recursive: true }),
    mkdir(join(root, "content", "models"), { recursive: true }),
    mkdir(join(root, "content", "exhibits"), { recursive: true }),
    mkdir(join(root, "content", "journal"), { recursive: true }),
  ]);

  await Promise.all([
    writeFile(
      join(root, "content", "eras", "index.json"),
      JSON.stringify(content.eras, null, 2),
      "utf8",
    ),
    writeFile(
      join(root, "content", "templates", "index.json"),
      JSON.stringify(content.templates, null, 2),
      "utf8",
    ),
    writeFile(
      join(root, "content", "models", "index.json"),
      JSON.stringify(content.models, null, 2),
      "utf8",
    ),
    writeFile(
      join(root, "content", "exhibits", "01-batch.json"),
      JSON.stringify(content.exhibits.slice(0, 3), null, 2),
      "utf8",
    ),
    writeFile(
      join(root, "content", "exhibits", "02-single.json"),
      JSON.stringify(content.exhibits[3], null, 2),
      "utf8",
    ),
    writeFile(
      join(root, "content", "journal", "index.json"),
      JSON.stringify(content.journals, null, 2),
      "utf8",
    ),
  ]);

  return root;
}
