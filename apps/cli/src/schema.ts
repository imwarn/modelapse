/**
 * [INPUT]: 依赖 zod、./chronicle-schema.js 的编年史校验器与 @modelapse/domain 的博物馆策展枚举与领域类型契约
 * [OUTPUT]: 导出五大内容表与可选 sunset-watch、signing-keys、sources 防腐烂外链留档及 chronicle 全量编年史 Zod Schema、跨表引用完整性校验器 validateMuseumContentBundle 与 assertValidMuseumContent
 * [POS]: apps/cli 的策展源数据唯一校验真相源，被 validate 子命令、sources archive 与离线编译器 compiler.ts 共同调用
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  artifactTypes,
  evidenceLevels,
  evidenceRank,
  executionPaths,
  exhibitHalls,
  exhibitRenderModes,
  exhibitVerdicts,
  fireworkArchetypes,
  isEvidenceCompatible,
  isValidStrictIsoDate,
  modelRelationTypes,
  provenanceTiers,
  resolveTemplateTier,
  sourceArchiveHealthStatuses,
  supportedLocales,
  templateTiers,
  type ChronicleManifest,
  type EraChapter,
  type ExhibitTemplate,
  type JournalArticle,
  type ModelMonument,
  type MuseumExhibitSource,
  type SourcesArchiveManifest,
} from "@modelapse/domain";
import { z } from "zod";
import {
  chronicleManifestSchema,
  validateChronicleManifest,
} from "./chronicle-schema.js";

/* ========================================================================== */
/* Primitive & Shared Schemas                                                 */
/* ========================================================================== */

const nonEmptyTextSchema = z
  .string()
  .refine((value) => value.trim().length > 0, {
    message: "must be a non-empty string",
  });

const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be lowercase kebab-case slug");

const isoDateStringSchema = nonEmptyTextSchema.refine(
  (value) => isValidStrictIsoDate(value),
  { message: "must be a valid strict ISO-8601 date or timestamp (YYYY-MM-DD)" },
);

export const localizedTextSchema = z.object({
  zh: nonEmptyTextSchema,
  en: nonEmptyTextSchema,
});

const optionalLocalizedTextSchema = localizedTextSchema
  .nullable()
  .optional()
  .transform((value) => (value === null ? undefined : value));

/* ========================================================================== */
/* Table Schemas Matching @modelapse/domain                                   */
/* ========================================================================== */

export const eraChapterSchema = z.object({
  slug: slugSchema,
  order: z.number().int().positive(),
  period: nonEmptyTextSchema,
  yearRange: z
    .tuple([z.number().int(), z.number().int()])
    .refine(([start, end]) => start <= end, {
      message: "yearRange start must be <= end",
    }),
  title: localizedTextSchema,
  subtitle: localizedTextSchema,
  summary: localizedTextSchema,
  definingShift: localizedTextSchema,
});

const localeSchema = z.enum(supportedLocales);

export const exhibitTemplateSchema = z.object({
  slug: slugSchema,
  order: z.number().int().positive(),
  tier: z.enum(templateTiers).optional(),
  baselineEra: nonEmptyTextSchema.optional(),
  hall: z.enum(exhibitHalls),
  renderMode: z.enum(exhibitRenderModes),
  artifactType: z.enum(artifactTypes),
  runtimePolicy: z.enum([
    "svg-static",
    "html-static-no-network",
    "browser-scripted-no-network",
    "text-static",
  ]),
  version: nonEmptyTextSchema,
  title: localizedTextSchema,
  subtitle: localizedTextSchema,
  prompt: nonEmptyTextSchema,
  promptLanguage: localeSchema.optional(),
  promptTranslation: optionalLocalizedTextSchema,
  curatorialNote: localizedTextSchema,
  watchFor: localizedTextSchema,
  origin: z.object({
    author: nonEmptyTextSchema,
    sourceUrl: z.string().url().nullable(),
  }),
});

export const modelLineageEdgeSchema = z.object({
  targetSlug: slugSchema,
  relation: z.enum(modelRelationTypes),
  note: optionalLocalizedTextSchema,
});

export const modelMonumentSchema = z.object({
  slug: slugSchema,
  name: nonEmptyTextSchema,
  provider: z.object({
    slug: slugSchema,
    name: nonEmptyTextSchema,
  }),
  eraSlug: slugSchema,
  status: z.enum(["active", "sunset_announced", "retired"]),
  archetype: z.enum(fireworkArchetypes),
  openWeights: z.boolean(),
  releasedAt: isoDateStringSchema,
  retiredAt: isoDateStringSchema.nullable(),
  parameterScale: nonEmptyTextSchema,
  contextWindow: nonEmptyTextSchema,
  curatorEpitaph: localizedTextSchema,
  selfEpitaph: localizedTextSchema.nullable(),
  biography: localizedTextSchema,
  sunsetCause: localizedTextSchema.nullable(),
  lineage: z.array(modelLineageEdgeSchema),
  featuredExhibitId: nonEmptyTextSchema.nullable(),
  checkpointId: nonEmptyTextSchema.nullable().optional(),
  apiAliases: z.array(nonEmptyTextSchema).optional(),
  aliasDriftNote: localizedTextSchema.nullable().optional(),
});

export const museumExhibitSourceSchema = z.object({
  id: nonEmptyTextSchema,
  modelSlug: slugSchema,
  templateSlug: slugSchema,
  provenanceTier: z.enum(provenanceTiers),
  evidenceLevel: z.enum(evidenceLevels),
  executionPath: z.enum(executionPaths),
  capturedAt: isoDateStringSchema,
  renderMode: z.enum(exhibitRenderModes),
  verdict: z.enum(exhibitVerdicts),
  title: localizedTextSchema,
  curatorNote: localizedTextSchema,
  excerpt: localizedTextSchema,
  thinkingExcerpt: z.string().nullable(),
  payload: z.string().min(1, "payload must not be empty"),
  payloadLanguage: localeSchema.optional(),
  payloadTranslation: optionalLocalizedTextSchema,
  collector: nonEmptyTextSchema,
  requestedModel: nonEmptyTextSchema,
  returnedModel: nonEmptyTextSchema.nullable(),
  providerRequestId: nonEmptyTextSchema.nullable().optional(),
  providerResponseId: nonEmptyTextSchema.nullable().optional(),
  sourceUrl: z.string().url().nullable(),
  weightsRevision: nonEmptyTextSchema.nullable(),
  latencyMs: z.number().nonnegative().nullable(),
  signatureAlgorithm: z.literal("ed25519").nullable().optional(),
  keyId: nonEmptyTextSchema.nullable().optional(),
  signatureBase64: nonEmptyTextSchema.nullable().optional(),
});

export const journalSectionSchema = z.object({
  heading: localizedTextSchema,
  paragraphs: z.array(localizedTextSchema).min(1),
  spotlightExhibitId: nonEmptyTextSchema.nullable().optional(),
});

export const journalArticleSchema = z.object({
  slug: slugSchema,
  publishedAt: isoDateStringSchema,
  readingMinutes: z.number().int().positive(),
  category: z.enum(["obituary", "evolution_study", "curatorial_essay"]),
  title: localizedTextSchema,
  summary: localizedTextSchema,
  featuredModelSlugs: z.array(slugSchema),
  featuredTemplateSlug: slugSchema.nullable(),
  sections: z.array(journalSectionSchema).min(1),
});

export const sunsetWatchStatuses = [
  "counting_down",
  "rescued",
  "weights_archived",
] as const;

export const sunsetWatchEntrySchema = z
  .object({
    id: nonEmptyTextSchema,
    modelName: nonEmptyTextSchema,
    providerName: nonEmptyTextSchema,
    status: z.enum(sunsetWatchStatuses),
    sunsetDate: isoDateStringSchema,
    sourceUrl: z.string().url().nullable(),
    targetTemplatesCount: z.number().int().nonnegative(),
    capturedTemplatesCount: z.number().int().nonnegative(),
    linkedModelSlug: slugSchema.nullable(),
    note: localizedTextSchema,
  })
  .passthrough();

export type SunsetWatchEntry = z.infer<typeof sunsetWatchEntrySchema>;

export const signingKeyEntrySchema = z.object({
  keyId: nonEmptyTextSchema,
  algorithm: z.literal("ed25519"),
  status: z.enum(["active", "rotated", "revoked"]),
  createdAt: isoDateStringSchema,
  holder: nonEmptyTextSchema,
  publicKeyPem: nonEmptyTextSchema.refine(
    (value) => value.includes("-----BEGIN PUBLIC KEY-----"),
    { message: "must be a valid SPKI public key PEM" },
  ),
});

export const signingKeyRegistrySchema = z.object({
  schemaVersion: z.literal("1"),
  keys: z.array(signingKeyEntrySchema).min(1),
});

export type SigningKeyEntry = z.infer<typeof signingKeyEntrySchema>;
export type SigningKeyRegistry = z.infer<typeof signingKeyRegistrySchema>;

export const sourceArchiveEntrySchema = z.object({
  url: z.string().url(),
  title: localizedTextSchema,
  publisher: nonEmptyTextSchema,
  capturedAt: isoDateStringSchema,
  httpStatus: z.number().int().min(100).max(599).nullable(),
  contentSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/, "must be 64-char lowercase hex sha256")
    .nullable(),
  health: z.enum(sourceArchiveHealthStatuses),
  waybackUrl: z.string().url().nullable(),
  quote: localizedTextSchema,
});

export const sourcesArchiveManifestSchema = z.object({
  schemaVersion: z.literal("1"),
  updatedAt: isoDateStringSchema,
  sources: z.array(sourceArchiveEntrySchema),
});

export const eraListSchema = z.array(eraChapterSchema).min(1);
export const templateListSchema = z.array(exhibitTemplateSchema).min(1);
export const modelListSchema = z.array(modelMonumentSchema).min(1);
export const exhibitListSchema = z.array(museumExhibitSourceSchema);
export const journalListSchema = z.array(journalArticleSchema);
export const sunsetWatchListSchema = z.array(sunsetWatchEntrySchema);

/* ========================================================================== */
/* Bundle & Cross-Table Referential Integrity Validation                      */
/* ========================================================================== */

export interface RawMuseumContentInput {
  readonly eras: unknown;
  readonly templates: unknown;
  readonly models: unknown;
  readonly exhibits: unknown;
  readonly journals: unknown;
  readonly sunsetWatch?: unknown;
  readonly signingKeys?: unknown;
  readonly sources?: unknown;
  readonly chronicle?: unknown;
}

export interface MuseumContentBundle {
  readonly eras: readonly EraChapter[];
  readonly templates: readonly ExhibitTemplate[];
  readonly models: readonly ModelMonument[];
  readonly exhibits: readonly MuseumExhibitSource[];
  readonly journals: readonly JournalArticle[];
  readonly sunsetWatch?: readonly SunsetWatchEntry[];
  readonly signingKeys?: SigningKeyRegistry;
  readonly sources?: SourcesArchiveManifest;
  readonly chronicle?: ChronicleManifest;
}

export interface MuseumValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly data?: MuseumContentBundle;
}

function formatZodIssues(prefix: string, error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? `.${issue.path.join(".")}` : "";
    return `${prefix}${path}: ${issue.message}`;
  });
}

function collectDuplicates(
  items: readonly string[],
  label: string,
  errors: string[],
): Set<string> {
  const seen = new Set<string>();
  for (const key of items) {
    if (seen.has(key)) {
      errors.push(`Duplicate ${label}: "${key}"`);
    }
    seen.add(key);
  }
  return seen;
}

export function validateMuseumContentBundle(
  input: RawMuseumContentInput,
): MuseumValidationResult {
  const errors: string[] = [];

  const erasParsed = eraListSchema.safeParse(input.eras);
  if (!erasParsed.success) {
    errors.push(...formatZodIssues("eras", erasParsed.error));
  }

  const templatesParsed = templateListSchema.safeParse(input.templates);
  if (!templatesParsed.success) {
    errors.push(...formatZodIssues("templates", templatesParsed.error));
  }

  const modelsParsed = modelListSchema.safeParse(input.models);
  if (!modelsParsed.success) {
    errors.push(...formatZodIssues("models", modelsParsed.error));
  }

  const exhibitsParsed = exhibitListSchema.safeParse(input.exhibits);
  if (!exhibitsParsed.success) {
    errors.push(...formatZodIssues("exhibits", exhibitsParsed.error));
  }

  const journalsParsed = journalListSchema.safeParse(input.journals);
  if (!journalsParsed.success) {
    errors.push(...formatZodIssues("journals", journalsParsed.error));
  }

  const hasSunsetWatch = input.sunsetWatch !== undefined;
  const sunsetWatchParsed = hasSunsetWatch
    ? sunsetWatchListSchema.safeParse(input.sunsetWatch)
    : null;
  if (sunsetWatchParsed && !sunsetWatchParsed.success) {
    errors.push(...formatZodIssues("sunsetWatch", sunsetWatchParsed.error));
  }

  const hasSigningKeys = input.signingKeys !== undefined;
  const signingKeysParsed = hasSigningKeys
    ? signingKeyRegistrySchema.safeParse(input.signingKeys)
    : null;
  if (signingKeysParsed && !signingKeysParsed.success) {
    errors.push(...formatZodIssues("signingKeys", signingKeysParsed.error));
  }

  const hasSources = input.sources !== undefined;
  const sourcesParsed = hasSources
    ? sourcesArchiveManifestSchema.safeParse(input.sources)
    : null;
  if (sourcesParsed && !sourcesParsed.success) {
    errors.push(...formatZodIssues("sources", sourcesParsed.error));
  }

  const hasChronicle = input.chronicle !== undefined;
  const chronicleParsed = hasChronicle
    ? chronicleManifestSchema.safeParse(input.chronicle)
    : null;
  if (chronicleParsed && !chronicleParsed.success) {
    errors.push(...formatZodIssues("chronicle", chronicleParsed.error));
  }

  if (
    !erasParsed.success ||
    !templatesParsed.success ||
    !modelsParsed.success ||
    !exhibitsParsed.success ||
    !journalsParsed.success ||
    (sunsetWatchParsed !== null && !sunsetWatchParsed.success) ||
    (signingKeysParsed !== null && !signingKeysParsed.success) ||
    (sourcesParsed !== null && !sourcesParsed.success) ||
    (chronicleParsed !== null && !chronicleParsed.success)
  ) {
    return { ok: false, errors };
  }

  const eras: readonly EraChapter[] = erasParsed.data;
  const templates: readonly ExhibitTemplate[] = templatesParsed.data;
  const models: readonly ModelMonument[] = modelsParsed.data;
  const exhibits: readonly MuseumExhibitSource[] = exhibitsParsed.data;
  const journals: readonly JournalArticle[] = journalsParsed.data;
  const sunsetWatch: readonly SunsetWatchEntry[] | undefined =
    sunsetWatchParsed?.success ? sunsetWatchParsed.data : undefined;
  const signingKeys: SigningKeyRegistry | undefined =
    signingKeysParsed?.success ? signingKeysParsed.data : undefined;
  const sources: SourcesArchiveManifest | undefined =
    sourcesParsed?.success ? sourcesParsed.data : undefined;

  const eraSlugs = collectDuplicates(
    eras.map((item) => item.slug),
    "era slug",
    errors,
  );
  const templateSlugs = collectDuplicates(
    templates.map((item) => item.slug),
    "template slug",
    errors,
  );
  const modelSlugs = collectDuplicates(
    models.map((item) => item.slug),
    "model slug",
    errors,
  );
  const exhibitIds = collectDuplicates(
    exhibits.map((item) => item.id),
    "exhibit id",
    errors,
  );
  collectDuplicates(
    journals.map((item) => item.slug),
    "journal slug",
    errors,
  );

  const templatesBySlug = new Map(templates.map((item) => [item.slug, item]));
  const exhibitsById = new Map(exhibits.map((item) => [item.id, item]));
  const coreTemplateSlugs = new Set(
    templates
      .filter((item) => resolveTemplateTier(item) === "core")
      .map((item) => item.slug),
  );
  const signingKeyIds = signingKeys
    ? new Set(signingKeys.keys.map((item) => item.keyId))
    : null;
  const staticHtmlScriptTagRe = /<script\b/i;

  for (const model of models) {
    if (!eraSlugs.has(model.eraSlug)) {
      errors.push(
        `Model "${model.slug}" references unknown eraSlug "${model.eraSlug}"`,
      );
    }

    if (model.featuredExhibitId !== null) {
      const featured = exhibitsById.get(model.featuredExhibitId);
      if (!featured) {
        errors.push(
          `Model "${model.slug}" references unknown featuredExhibitId "${model.featuredExhibitId}"`,
        );
      } else if (featured.modelSlug !== model.slug) {
        errors.push(
          `Model "${model.slug}" featuredExhibitId "${model.featuredExhibitId}" belongs to model "${featured.modelSlug}"`,
        );
      }
    }

    for (const edge of model.lineage) {
      if (edge.targetSlug === model.slug) {
        errors.push(`Model "${model.slug}" cannot link lineage to itself`);
      } else if (!modelSlugs.has(edge.targetSlug)) {
        errors.push(
          `Model "${model.slug}" lineage references unknown targetSlug "${edge.targetSlug}"`,
        );
      }
    }
  }

  for (const exhibit of exhibits) {
    if (!modelSlugs.has(exhibit.modelSlug)) {
      errors.push(
        `Exhibit "${exhibit.id}" references unknown modelSlug "${exhibit.modelSlug}"`,
      );
    }
    const template = templatesBySlug.get(exhibit.templateSlug);
    if (!template) {
      errors.push(
        `Exhibit "${exhibit.id}" references unknown templateSlug "${exhibit.templateSlug}"`,
      );
    } else {
      if (exhibit.renderMode !== template.renderMode) {
        errors.push(
          `Exhibit "${exhibit.id}" renderMode "${exhibit.renderMode}" does not match template "${template.slug}" renderMode "${template.renderMode}"`,
        );
      }
      if (
        template.runtimePolicy === "html-static-no-network" &&
        staticHtmlScriptTagRe.test(exhibit.payload)
      ) {
        errors.push(
          `Exhibit "${exhibit.id}" violates static HTML template "${template.slug}" (html-static-no-network forbids <script>)`,
        );
      }
    }

    if (!isEvidenceCompatible(exhibit.executionPath, exhibit.evidenceLevel)) {
      errors.push(
        `Exhibit "${exhibit.id}" has incompatible executionPath "${exhibit.executionPath}" and evidenceLevel "${exhibit.evidenceLevel}"`,
      );
    }

    if (
      exhibit.provenanceTier === "tier1_direct" &&
      (exhibit.executionPath === "community_claimed" ||
        exhibit.executionPath === "routed_provider")
    ) {
      errors.push(
        `Exhibit "${exhibit.id}" cannot claim provenanceTier "tier1_direct" with executionPath "${exhibit.executionPath}"`,
      );
    }

    if (exhibit.provenanceTier === "tier2_revival") {
      if (!exhibit.weightsRevision || !exhibit.weightsRevision.trim()) {
        errors.push(
          `Exhibit "${exhibit.id}" with provenanceTier "tier2_revival" must record a non-empty weightsRevision`,
        );
      }
      if (evidenceRank(exhibit.evidenceLevel) >= evidenceRank("E4")) {
        errors.push(
          `Exhibit "${exhibit.id}" with provenanceTier "tier2_revival" cannot claim evidenceLevel "${exhibit.evidenceLevel}"`,
        );
      }
    }

    if (
      exhibit.provenanceTier === "tier3_relic" &&
      evidenceRank(exhibit.evidenceLevel) >= evidenceRank("E4")
    ) {
      errors.push(
        `Exhibit "${exhibit.id}" with provenanceTier "tier3_relic" cannot claim evidenceLevel "${exhibit.evidenceLevel}"`,
      );
    }

    if (
      exhibit.provenanceTier === "tier4_witness" &&
      (exhibit.executionPath === "first_party_direct" ||
        evidenceRank(exhibit.evidenceLevel) > evidenceRank("E2"))
    ) {
      errors.push(
        `Exhibit "${exhibit.id}" with provenanceTier "tier4_witness" cannot claim executionPath "${exhibit.executionPath}" / evidenceLevel "${exhibit.evidenceLevel}"`,
      );
    }

    const hasSigAlg = Boolean(exhibit.signatureAlgorithm);
    const hasKeyId = Boolean(exhibit.keyId);
    const hasSigB64 = Boolean(exhibit.signatureBase64);
    if ((hasSigAlg || hasKeyId || hasSigB64) && !(hasSigAlg && hasKeyId && hasSigB64)) {
      errors.push(
        `Exhibit "${exhibit.id}" has partial cryptographic signature fields (signatureAlgorithm, keyId, signatureBase64 must be all-or-none)`,
      );
    }

    if (signingKeyIds !== null && exhibit.keyId && !signingKeyIds.has(exhibit.keyId)) {
      errors.push(
        `Exhibit "${exhibit.id}" references unregistered signing keyId "${exhibit.keyId}"`,
      );
    }
  }

  for (const journal of journals) {
    for (const slug of journal.featuredModelSlugs) {
      if (!modelSlugs.has(slug)) {
        errors.push(
          `Journal "${journal.slug}" references unknown featuredModelSlug "${slug}"`,
        );
      }
    }
    if (
      journal.featuredTemplateSlug !== null &&
      !templateSlugs.has(journal.featuredTemplateSlug)
    ) {
      errors.push(
        `Journal "${journal.slug}" references unknown featuredTemplateSlug "${journal.featuredTemplateSlug}"`,
      );
    }
    for (const section of journal.sections) {
      if (
        section.spotlightExhibitId !== undefined &&
        section.spotlightExhibitId !== null &&
        !exhibitIds.has(section.spotlightExhibitId)
      ) {
        errors.push(
          `Journal "${journal.slug}" section references unknown spotlightExhibitId "${section.spotlightExhibitId}"`,
        );
      }
    }
  }

  if (sunsetWatch !== undefined) {
    collectDuplicates(
      sunsetWatch.map((item) => item.id),
      "sunset-watch id",
      errors,
    );
    const coreTemplatesByModel = new Map<string, Set<string>>();
    for (const exhibit of exhibits) {
      if (!coreTemplateSlugs.has(exhibit.templateSlug)) {
        continue;
      }
      let seen = coreTemplatesByModel.get(exhibit.modelSlug);
      if (!seen) {
        seen = new Set<string>();
        coreTemplatesByModel.set(exhibit.modelSlug, seen);
      }
      seen.add(exhibit.templateSlug);
    }

    for (const entry of sunsetWatch) {
      if (entry.capturedTemplatesCount > entry.targetTemplatesCount) {
        errors.push(
          `Sunset-watch "${entry.id}" capturedTemplatesCount (${entry.capturedTemplatesCount}) exceeds targetTemplatesCount (${entry.targetTemplatesCount})`,
        );
      }
      if (entry.linkedModelSlug !== null) {
        if (!modelSlugs.has(entry.linkedModelSlug)) {
          errors.push(
            `Sunset-watch "${entry.id}" references unknown linkedModelSlug "${entry.linkedModelSlug}"`,
          );
        } else if (
          coreTemplateSlugs.size > 0 &&
          entry.targetTemplatesCount === coreTemplateSlugs.size
        ) {
          const actualCore =
            coreTemplatesByModel.get(entry.linkedModelSlug)?.size ?? 0;
          if (entry.capturedTemplatesCount !== actualCore) {
            errors.push(
              `Sunset-watch "${entry.id}" capturedTemplatesCount (${entry.capturedTemplatesCount}) drifts from actual core templates captured for "${entry.linkedModelSlug}" (${actualCore})`,
            );
          }
        }
      }
    }
  }

  if (signingKeys !== undefined) {
    collectDuplicates(
      signingKeys.keys.map((item) => item.keyId),
      "signing keyId",
      errors,
    );
  }

  if (sources !== undefined) {
    collectDuplicates(
      sources.sources.map((item) => item.url),
      "source archive url",
      errors,
    );
  }

  let chronicle: ChronicleManifest | undefined;
  if (hasChronicle) {
    const chronicleResult = validateChronicleManifest(
      input.chronicle,
      modelSlugs,
    );
    if (!chronicleResult.ok) {
      errors.push(...chronicleResult.errors);
    } else {
      chronicle = chronicleResult.data;
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    data: {
      eras,
      templates,
      models,
      exhibits,
      journals,
      ...(sunsetWatch !== undefined ? { sunsetWatch } : {}),
      ...(signingKeys !== undefined ? { signingKeys } : {}),
      ...(sources !== undefined ? { sources } : {}),
      ...(chronicle !== undefined ? { chronicle } : {}),
    },
  };
}

export function assertValidMuseumContent(
  input: RawMuseumContentInput,
): MuseumContentBundle {
  const result = validateMuseumContentBundle(input);
  if (!result.ok || !result.data) {
    throw new Error(
      `Museum content validation failed (${result.errors.length} error(s)):\n- ${result.errors.join("\n- ")}`,
    );
  }
  return result.data;
}
