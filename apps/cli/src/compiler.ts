/**
 * [INPUT]: 依赖 node:fs/promises、node:path、@modelapse/attestation 的 sha256Utf8、@modelapse/blob-store 的 FileSystemContentAddressedBlobStore、@modelapse/domain 契约、./llms-txt.js 的 GEO 索引生成器、./og-cards.js 的 SVG 海报生成器、./og-png.js 的确定性 PNG 光栅化器与 ./schema.js 校验器
 * [OUTPUT]: 导出 inferMimeType、loadRawMuseumContent、validateMuseumRepository 与 compileMuseumSiteData
 * [POS]: apps/cli 的离线静态馆藏编译器，将 content/ JSON 编译为 CAS 展品库、静态分片 JSON（含 sunset-watch.json、signing-keys.json、curators.json、sources.json 与可选 chronicle.json）、双语 1200×630 OG SVG+PNG 海报、GEO 档案（llms.txt / llms-full.txt）与 apps/web/src/generated/museum-snapshot.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { sha256Utf8 } from "@modelapse/attestation";
import { FileSystemContentAddressedBlobStore } from "@modelapse/blob-store";
import {
  compareCodePoint,
  type ChronicleManifest,
  type EraChapter,
  type ExhibitCardDTO,
  type ExhibitRenderMode,
  type ExhibitTemplate,
  type JournalArticle,
  type ModelMonument,
  type MuseumCatalogIndex,
  type MuseumExhibit,
  type TemplateShardDTO,
} from "@modelapse/domain";
import { writeMuseumLlmsTxt } from "./llms-txt.js";
import { buildMuseumOgCards, writeMuseumOgCardsWithDiff } from "./og-cards.js";
import { writeMuseumOgPngCardsWithStats } from "./og-png.js";
import {
  assertValidMuseumContent,
  validateMuseumContentBundle,
  type MuseumValidationResult,
  type RawMuseumContentInput,
} from "./schema.js";

/* ========================================================================== */
/* Constants & Output Shard Types                                             */
/* ========================================================================== */

const INLINE_SVG_MAX_LENGTH = 24_000;

export interface ModelShardDTO {
  readonly model: ModelMonument;
  readonly era: EraChapter;
  readonly exhibits: readonly MuseumExhibit[];
  readonly relatedModels: readonly ModelMonument[];
}

export interface CompileMuseumSiteOptions {
  readonly repoRoot: string;
  readonly writeGeneratedTs?: boolean;
  readonly generatedAt?: string;
  readonly forceOgPng?: boolean;
}

export interface CompileMuseumSiteResult {
  readonly catalog: MuseumCatalogIndex;
  readonly exhibitsById: Readonly<Record<string, MuseumExhibit>>;
  readonly exhibitsByModel: Readonly<Record<string, readonly MuseumExhibit[]>>;
  readonly exhibitsByTemplate: Readonly<Record<string, readonly MuseumExhibit[]>>;
  readonly vaultDir: string;
  readonly dataDir: string;
  readonly ogDir: string;
  readonly ogCardCount: number;
  readonly ogPngCount: number;
  readonly ogPngRasterizedCount: number;
  readonly ogPngSkippedCount: number;
  readonly llmsTxtPath: string;
  readonly llmsFullTxtPath: string;
  readonly sunsetWatchCount: number;
  readonly signingKeyCount: number;
  readonly sourceArchiveCount: number;
  readonly chronicleModelCount: number;
  readonly generatedTsPath: string | null;
}

/* ========================================================================== */
/* MIME Inference & Content Loading                                           */
/* ========================================================================== */

export function inferMimeType(renderMode: ExhibitRenderMode): string {
  if (renderMode === "svg") return "image/svg+xml";
  if (renderMode === "html_sandbox") return "text/html; charset=utf-8";
  return "text/plain; charset=utf-8";
}

async function readJsonFile(filePath: string): Promise<unknown> {
  const raw = await readFile(filePath, "utf8");
  try {
    return JSON.parse(raw) as unknown;
  } catch (error) {
    throw new Error(
      `Failed to parse JSON file ${filePath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

async function loadExhibitFiles(exhibitsDir: string): Promise<unknown[]> {
  const entries = await readdir(exhibitsDir, { withFileTypes: true });
  const jsonFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort(compareCodePoint);

  const merged: unknown[] = [];
  for (const filename of jsonFiles) {
    const parsed = await readJsonFile(join(exhibitsDir, filename));
    if (Array.isArray(parsed)) {
      merged.push(...parsed);
    } else {
      merged.push(parsed);
    }
  }
  return merged;
}

interface OptionalJsonLoad {
  readonly present: boolean;
  readonly rawText: string | null;
  readonly parsed: unknown;
}

async function readOptionalContentJson(
  repoRoot: string,
  filename: string,
): Promise<OptionalJsonLoad> {
  const filePath = join(repoRoot, "content", filename);
  let rawText: string;
  try {
    rawText = await readFile(filePath, "utf8");
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return { present: false, rawText: null, parsed: undefined };
    }
    throw error;
  }

  try {
    return {
      present: true,
      rawText,
      parsed: JSON.parse(rawText) as unknown,
    };
  } catch (error) {
    throw new Error(
      `Failed to parse JSON file ${filePath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export async function loadRawMuseumContent(
  repoRoot: string,
): Promise<RawMuseumContentInput> {
  const contentDir = join(repoRoot, "content");
  const [
    eras,
    templates,
    models,
    exhibits,
    journals,
    sunsetWatch,
    signingKeys,
    sources,
    chronicle,
  ] = await Promise.all([
    readJsonFile(join(contentDir, "eras", "index.json")),
    readJsonFile(join(contentDir, "templates", "index.json")),
    readJsonFile(join(contentDir, "models", "index.json")),
    loadExhibitFiles(join(contentDir, "exhibits")),
    readJsonFile(join(contentDir, "journal", "index.json")),
    readOptionalContentJson(repoRoot, "sunset-watch.json"),
    readOptionalContentJson(repoRoot, "signing-keys.json"),
    readOptionalContentJson(repoRoot, "sources.json"),
    readOptionalContentJson(repoRoot, join("chronicle", "index.json")),
  ]);

  return {
    eras,
    templates,
    models,
    exhibits,
    journals,
    ...(sunsetWatch.present ? { sunsetWatch: sunsetWatch.parsed } : {}),
    ...(signingKeys.present ? { signingKeys: signingKeys.parsed } : {}),
    ...(sources.present ? { sources: sources.parsed } : {}),
    ...(chronicle.present ? { chronicle: chronicle.parsed } : {}),
  };
}

export async function validateMuseumRepository(
  repoRoot: string,
): Promise<MuseumValidationResult> {
  const raw = await loadRawMuseumContent(repoRoot);
  return validateMuseumContentBundle(raw);
}

/* ========================================================================== */
/* File Writing & Snapshot Generation Helpers                                 */
/* ========================================================================== */

async function writeJsonArtifact(filePath: string, value: unknown): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(value, null, 2) + "\n", "utf8");
}

function serializeTsLiteral(value: unknown): string {
  return JSON.stringify(value, null, 2)
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function renderGeneratedSnapshotTs(input: {
  readonly catalog: MuseumCatalogIndex;
  readonly exhibitsById: Readonly<Record<string, MuseumExhibit>>;
  readonly exhibitsByModel: Readonly<Record<string, readonly MuseumExhibit[]>>;
  readonly exhibitsByTemplate: Readonly<Record<string, readonly MuseumExhibit[]>>;
}): string {
  const modelIdMap = Object.fromEntries(
    Object.entries(input.exhibitsByModel).map(([slug, list]) => [
      slug,
      list.map((item) => item.id),
    ]),
  );
  const templateIdMap = Object.fromEntries(
    Object.entries(input.exhibitsByTemplate).map(([slug, list]) => [
      slug,
      list.map((item) => item.id),
    ]),
  );

  return [
    "/**",
    " * [INPUT]: 依赖 @modelapse/domain 的 MuseumCatalogIndex 与 MuseumExhibit 类型契约（由 @modelapse/cli 离线编译生成）",
    " * [OUTPUT]: 导出 MUSEUM_CATALOG、MUSEUM_EXHIBITS_BY_ID、MUSEUM_EXHIBITS_BY_MODEL 与 MUSEUM_EXHIBITS_BY_TEMPLATE 四个静态只读展馆快照常量",
    " * [POS]: apps/web 的零数据库预编译馆藏数据源，支撑双语边缘展厅零 CPU 损耗 SSR 与静态展品直出",
    " * [PROTOCOL]: Update this header on change, then check GEMINI.md",
    " */",
    "",
    "// Auto-generated by @modelapse/cli build-site. Do not edit manually.",
    "",
    'import type { MuseumCatalogIndex, MuseumExhibit } from "@modelapse/domain";',
    "",
    `export const MUSEUM_CATALOG: MuseumCatalogIndex = ${serializeTsLiteral(input.catalog)};`,
    "",
    `export const MUSEUM_EXHIBITS_BY_ID: Readonly<Record<string, MuseumExhibit>> = ${serializeTsLiteral(input.exhibitsById)};`,
    "",
    `const MODEL_EXHIBIT_IDS: Readonly<Record<string, readonly string[]>> = ${serializeTsLiteral(modelIdMap)};`,
    "",
    `const TEMPLATE_EXHIBIT_IDS: Readonly<Record<string, readonly string[]>> = ${serializeTsLiteral(templateIdMap)};`,
    "",
    "function resolveExhibitList(ids: readonly string[]): readonly MuseumExhibit[] {",
    "  return ids.flatMap((id) => {",
    "    const hit = MUSEUM_EXHIBITS_BY_ID[id];",
    "    return hit ? [hit] : [];",
    "  });",
    "}",
    "",
    "export const MUSEUM_EXHIBITS_BY_MODEL: Readonly<Record<string, readonly MuseumExhibit[]>> = Object.fromEntries(",
    "  Object.entries(MODEL_EXHIBIT_IDS).map(([slug, ids]) => [slug, resolveExhibitList(ids)]),",
    ");",
    "",
    "export const MUSEUM_EXHIBITS_BY_TEMPLATE: Readonly<Record<string, readonly MuseumExhibit[]>> = Object.fromEntries(",
    "  Object.entries(TEMPLATE_EXHIBIT_IDS).map(([slug, ids]) => [slug, resolveExhibitList(ids)]),",
    ");",
    "",
  ].join("\n");
}

function compareDateAsc(a: string, b: string): number {
  const diff = Date.parse(a) - Date.parse(b);
  return diff !== 0 ? diff : compareCodePoint(a, b);
}

/* ========================================================================== */
/* Museum Static Site Compiler                                                */
/* ========================================================================== */

export async function compileMuseumSiteData(
  options: CompileMuseumSiteOptions,
): Promise<CompileMuseumSiteResult> {
  const [
    raw,
    sunsetWatchSource,
    signingKeysSource,
    curatorsSource,
    sourcesSource,
  ] = await Promise.all([
    loadRawMuseumContent(options.repoRoot),
    readOptionalContentJson(options.repoRoot, "sunset-watch.json"),
    readOptionalContentJson(options.repoRoot, "signing-keys.json"),
    readOptionalContentJson(options.repoRoot, "curators.json"),
    readOptionalContentJson(options.repoRoot, "sources.json"),
  ]);
  const bundle = assertValidMuseumContent(raw);

  const eras: readonly EraChapter[] = [...bundle.eras].sort(
    (a, b) => a.order - b.order || compareCodePoint(a.slug, b.slug),
  );
  const templates: readonly ExhibitTemplate[] = [...bundle.templates].sort(
    (a, b) => a.order - b.order || compareCodePoint(a.slug, b.slug),
  );
  const models: readonly ModelMonument[] = [...bundle.models].sort(
    (a, b) => compareDateAsc(a.releasedAt, b.releasedAt) || compareCodePoint(a.slug, b.slug),
  );
  const journals: readonly JournalArticle[] = [...bundle.journals].sort(
    (a, b) =>
      compareDateAsc(b.publishedAt, a.publishedAt) || compareCodePoint(a.slug, b.slug),
  );

  const eraBySlug = new Map(eras.map((era) => [era.slug, era]));
  const templateBySlug = new Map(
    templates.map((template) => [template.slug, template]),
  );
  const modelBySlug = new Map(models.map((model) => [model.slug, model]));

  const vaultDir = join(options.repoRoot, "apps", "web", "public", "vault");
  const dataDir = join(options.repoRoot, "apps", "web", "public", "data");
  const ogDir = join(options.repoRoot, "apps", "web", "public", "og");
  const blobStore = new FileSystemContentAddressedBlobStore(vaultDir);

  const exhibitsByIdMutable: Record<string, MuseumExhibit> = {};
  const exhibitsByModelLists = new Map<string, MuseumExhibit[]>(
    models.map((model) => [model.slug, []]),
  );
  const exhibitsByTemplateLists = new Map<string, MuseumExhibit[]>(
    templates.map((template) => [template.slug, []]),
  );
  const exhibitCards: ExhibitCardDTO[] = [];

  for (const source of bundle.exhibits) {
    const model = modelBySlug.get(source.modelSlug);
    const template = templateBySlug.get(source.templateSlug);
    if (!model || !template) {
      throw new Error(
        `Referential integrity invariant broken for exhibit "${source.id}"`,
      );
    }

    const payloadSha256 = sha256Utf8(source.payload);
    const promptSha256 = sha256Utf8(template.prompt);
    const mimeType = inferMimeType(source.renderMode);
    const stored = await blobStore.put({
      bytes: source.payload,
      mimeType,
      visibility: "public",
    });

    const exhibit: MuseumExhibit = {
      id: source.id,
      modelSlug: source.modelSlug,
      templateSlug: source.templateSlug,
      provenanceTier: source.provenanceTier,
      evidenceLevel: source.evidenceLevel,
      executionPath: source.executionPath,
      capturedAt: source.capturedAt,
      renderMode: source.renderMode,
      verdict: source.verdict,
      title: source.title,
      curatorNote: source.curatorNote,
      excerpt: source.excerpt,
      thinkingExcerpt: source.thinkingExcerpt,
      payload: source.payload,
      ...(source.payloadLanguage !== undefined
        ? { payloadLanguage: source.payloadLanguage }
        : {}),
      ...(source.payloadTranslation !== undefined
        ? { payloadTranslation: source.payloadTranslation }
        : {}),
      proof: {
        payloadSha256,
        promptSha256,
        sizeBytes: stored.sizeBytes,
        mimeType,
        vaultObjectKey: stored.objectKey,
        requestedModel: source.requestedModel,
        returnedModel: source.returnedModel,
        providerRequestId: source.providerRequestId ?? null,
        providerResponseId: source.providerResponseId ?? null,
        collector: source.collector,
        sourceUrl: source.sourceUrl,
        weightsRevision: source.weightsRevision,
        latencyMs: source.latencyMs,
        signatureAlgorithm: source.signatureAlgorithm ?? null,
        keyId: source.keyId ?? null,
        signatureBase64: source.signatureBase64 ?? null,
      },
    };

    exhibitsByIdMutable[exhibit.id] = exhibit;
    exhibitsByModelLists.get(exhibit.modelSlug)?.push(exhibit);
    exhibitsByTemplateLists.get(exhibit.templateSlug)?.push(exhibit);

    const inlineSvg =
      source.renderMode === "svg" && source.payload.length <= INLINE_SVG_MAX_LENGTH
        ? source.payload
        : null;

    exhibitCards.push({
      id: source.id,
      modelSlug: source.modelSlug,
      modelName: model.name,
      providerName: model.provider.name,
      modelReleasedAt: model.releasedAt,
      modelRetiredAt: model.retiredAt,
      modelStatus: model.status,
      templateSlug: source.templateSlug,
      templateTitle: template.title,
      provenanceTier: source.provenanceTier,
      evidenceLevel: source.evidenceLevel,
      capturedAt: source.capturedAt,
      renderMode: source.renderMode,
      verdict: source.verdict,
      title: source.title,
      curatorNote: source.curatorNote,
      excerpt: source.excerpt,
      payloadSha256,
      vaultPath: `/sandbox/${payloadSha256}`,
      inlineSvg,
    });
  }

  // Sort template exhibits chronologically by associated model release date
  const exhibitsByTemplateMutable: Record<string, readonly MuseumExhibit[]> = {};
  for (const template of templates) {
    const list = exhibitsByTemplateLists.get(template.slug) ?? [];
    list.sort((a, b) => {
      const modelA = modelBySlug.get(a.modelSlug);
      const modelB = modelBySlug.get(b.modelSlug);
      const releaseDiff =
        modelA && modelB
          ? compareDateAsc(modelA.releasedAt, modelB.releasedAt)
          : 0;
      return (
        releaseDiff ||
        compareDateAsc(a.capturedAt, b.capturedAt) ||
        compareCodePoint(a.id, b.id)
      );
    });
    exhibitsByTemplateMutable[template.slug] = list;
  }

  // Sort model exhibits by template exhibition order
  const exhibitsByModelMutable: Record<string, readonly MuseumExhibit[]> = {};
  for (const model of models) {
    const list = exhibitsByModelLists.get(model.slug) ?? [];
    list.sort((a, b) => {
      const templateA = templateBySlug.get(a.templateSlug);
      const templateB = templateBySlug.get(b.templateSlug);
      const orderDiff = (templateA?.order ?? 999) - (templateB?.order ?? 999);
      return orderDiff || compareCodePoint(a.id, b.id);
    });
    exhibitsByModelMutable[model.slug] = list;
  }

  // Sort catalog cards consistently by template order then model release date
  exhibitCards.sort((a, b) => {
    const templateA = templateBySlug.get(a.templateSlug);
    const templateB = templateBySlug.get(b.templateSlug);
    const orderDiff = (templateA?.order ?? 999) - (templateB?.order ?? 999);
    return (
      orderDiff ||
      compareDateAsc(a.modelReleasedAt, b.modelReleasedAt) ||
      compareCodePoint(a.id, b.id)
    );
  });

  const catalog: MuseumCatalogIndex = {
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    stats: {
      eraCount: eras.length,
      monumentCount: models.length,
      retiredMonumentCount: models.filter((model) => model.status === "retired")
        .length,
      templateCount: templates.length,
      exhibitCount: Object.keys(exhibitsByIdMutable).length,
      journalCount: journals.length,
    },
    eras,
    models,
    templates,
    exhibitCards,
    journals,
  };

  // Write static JSON shards under apps/web/public/data/
  const sunsetWatchPath = join(dataDir, "sunset-watch.json");
  const sunsetWatchPayload =
    sunsetWatchSource.present && sunsetWatchSource.rawText !== null
      ? sunsetWatchSource.rawText.endsWith("\n")
        ? sunsetWatchSource.rawText
        : `${sunsetWatchSource.rawText}\n`
      : "[]\n";
  const sunsetWatchCount = bundle.sunsetWatch?.length ?? 0;
  const signingKeyCount = bundle.signingKeys?.keys.length ?? 0;
  const sourceArchiveCount = bundle.sources?.sources.length ?? 0;

  const writeTasks: Promise<void>[] = [
    writeJsonArtifact(join(dataDir, "catalog.json"), catalog),
    mkdir(dirname(sunsetWatchPath), { recursive: true }).then(() =>
      writeFile(sunsetWatchPath, sunsetWatchPayload, "utf8"),
    ),
  ];

  if (signingKeysSource.present && signingKeysSource.rawText !== null) {
    const signingKeysPath = join(dataDir, "signing-keys.json");
    const signingKeysPayload = signingKeysSource.rawText.endsWith("\n")
      ? signingKeysSource.rawText
      : `${signingKeysSource.rawText}\n`;
    writeTasks.push(
      mkdir(dirname(signingKeysPath), { recursive: true }).then(() =>
        writeFile(signingKeysPath, signingKeysPayload, "utf8"),
      ),
    );
  }

  if (curatorsSource.present && curatorsSource.rawText !== null) {
    const curatorsPath = join(dataDir, "curators.json");
    const curatorsPayload = curatorsSource.rawText.endsWith("\n")
      ? curatorsSource.rawText
      : `${curatorsSource.rawText}\n`;
    writeTasks.push(
      mkdir(dirname(curatorsPath), { recursive: true }).then(() =>
        writeFile(curatorsPath, curatorsPayload, "utf8"),
      ),
    );
  }

  if (sourcesSource.present && sourcesSource.rawText !== null) {
    const sourcesPath = join(dataDir, "sources.json");
    const sourcesPayload = sourcesSource.rawText.endsWith("\n")
      ? sourcesSource.rawText
      : `${sourcesSource.rawText}\n`;
    writeTasks.push(
      mkdir(dirname(sourcesPath), { recursive: true }).then(() =>
        writeFile(sourcesPath, sourcesPayload, "utf8"),
      ),
    );
  }

  let compiledChronicle: ChronicleManifest | undefined;
  if (bundle.chronicle !== undefined) {
    compiledChronicle = {
      schemaVersion: bundle.chronicle.schemaVersion,
      generatedAt: bundle.chronicle.generatedAt,
      ...(bundle.chronicle.rubric !== undefined
        ? { rubric: bundle.chronicle.rubric }
        : {}),
      models: [...bundle.chronicle.models].sort(
        (a, b) =>
          compareDateAsc(a.releasedAt, b.releasedAt) ||
          compareCodePoint(a.slug, b.slug),
      ),
    };
    writeTasks.push(
      writeJsonArtifact(join(dataDir, "chronicle.json"), compiledChronicle),
    );
  }
  const chronicleModelCount = compiledChronicle?.models.length ?? 0;

  for (const template of templates) {
    const shard: TemplateShardDTO = {
      template,
      exhibits: exhibitsByTemplateMutable[template.slug] ?? [],
    };
    writeTasks.push(
      writeJsonArtifact(
        join(dataDir, "templates", `${template.slug}.json`),
        shard,
      ),
    );
  }

  // Build bidirectional related models index for model shards
  const incomingLinks = new Map<string, Set<string>>();
  for (const model of models) {
    for (const edge of model.lineage) {
      let bucket = incomingLinks.get(edge.targetSlug);
      if (!bucket) {
        bucket = new Set<string>();
        incomingLinks.set(edge.targetSlug, bucket);
      }
      bucket.add(model.slug);
    }
  }

  for (const model of models) {
    const era = eraBySlug.get(model.eraSlug);
    if (!era) {
      throw new Error(`Missing era "${model.eraSlug}" for model "${model.slug}"`);
    }

    const relatedSlugs = new Set<string>();
    for (const edge of model.lineage) {
      relatedSlugs.add(edge.targetSlug);
    }
    for (const incoming of incomingLinks.get(model.slug) ?? []) {
      relatedSlugs.add(incoming);
    }
    relatedSlugs.delete(model.slug);

    const relatedModels = models.filter((candidate) =>
      relatedSlugs.has(candidate.slug),
    );

    const shard: ModelShardDTO = {
      model,
      era,
      exhibits: exhibitsByModelMutable[model.slug] ?? [],
      relatedModels,
    };
    writeTasks.push(
      writeJsonArtifact(join(dataDir, "models", `${model.slug}.json`), shard),
    );
  }

  for (const exhibit of Object.values(exhibitsByIdMutable)) {
    writeTasks.push(
      writeJsonArtifact(join(dataDir, "exhibits", `${exhibit.id}.json`), exhibit),
    );
  }

  let generatedTsPath: string | null = null;
  if (options.writeGeneratedTs !== false) {
    generatedTsPath = join(
      options.repoRoot,
      "apps",
      "web",
      "src",
      "generated",
      "museum-snapshot.ts",
    );
    const tsContent = renderGeneratedSnapshotTs({
      catalog,
      exhibitsById: exhibitsByIdMutable,
      exhibitsByModel: exhibitsByModelMutable,
      exhibitsByTemplate: exhibitsByTemplateMutable,
    });
    writeTasks.push(
      mkdir(dirname(generatedTsPath), { recursive: true }).then(() =>
        writeFile(generatedTsPath!, tsContent, "utf8"),
      ),
    );
  }

  const publicDir = join(options.repoRoot, "apps", "web", "public");
  const ogInput = {
    catalog,
    exhibitsByModel: exhibitsByModelMutable,
    exhibitsByTemplate: exhibitsByTemplateMutable,
  };
  const ogArtifacts = buildMuseumOgCards(ogInput);

  const ogSvgDiff = await writeMuseumOgCardsWithDiff(ogDir, ogArtifacts);

  const [, ogPngResult, llmsResult] = await Promise.all([
    Promise.all(writeTasks),
    writeMuseumOgPngCardsWithStats(ogDir, ogArtifacts, {
      unchangedRelativePaths: ogSvgDiff.unchangedRelativePaths,
      force: options.forceOgPng === true,
    }),
    writeMuseumLlmsTxt(publicDir, {
      catalog,
      exhibitsByModel: exhibitsByModelMutable,
      exhibitsByTemplate: exhibitsByTemplateMutable,
      sunsetWatch: bundle.sunsetWatch,
      signingKeys: bundle.signingKeys,
      ...(compiledChronicle !== undefined
        ? { chronicle: compiledChronicle }
        : {}),
    }),
  ]);

  return {
    catalog,
    exhibitsById: exhibitsByIdMutable,
    exhibitsByModel: exhibitsByModelMutable,
    exhibitsByTemplate: exhibitsByTemplateMutable,
    vaultDir,
    dataDir,
    ogDir,
    ogCardCount: ogSvgDiff.writtenPaths.length,
    ogPngCount: ogPngResult.paths.length,
    ogPngRasterizedCount: ogPngResult.rasterizedCount,
    ogPngSkippedCount: ogPngResult.skippedCount,
    llmsTxtPath: llmsResult.llmsTxtPath,
    llmsFullTxtPath: llmsResult.llmsFullTxtPath,
    sunsetWatchCount,
    signingKeyCount,
    sourceArchiveCount,
    chronicleModelCount,
    generatedTsPath,
  };
}
