/**
 * [INPUT]: depends on zod and @modelapse/domain chronicle enums and contracts
 * [OUTPUT]: exports Zod schemas (chronicleLineageEdgeSchema, chroniclePreservationMetaSchema, chronicleModelEntrySchema, chronicleManifestSchema) and cross-reference validator validateChronicleManifest
 * [POS]: apps/cli schema & referential-integrity validator for optional content/chronicle/index.json, keeping schema.ts modular and <= 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  captureChannels,
  chronicleConfidences,
  chronicleDatePrecisions,
  chronicleEraSlugs,
  chronicleLifecycleStatuses,
  chronicleRelationTypes,
  chronicleSwimlaneIds,
  preservationPriorities,
  type ChronicleManifest,
} from "@modelapse/domain";
import { z } from "zod";

/* ========================================================================== */
/* Primitive & Chronicle Schemas                                              */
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
  (value) => !Number.isNaN(Date.parse(value)),
  { message: "must be a valid ISO date or timestamp" },
);

const localizedTextSchema = z.object({
  zh: nonEmptyTextSchema,
  en: nonEmptyTextSchema,
});

const optionalLocalizedTextSchema = localizedTextSchema
  .nullable()
  .optional()
  .transform((value) => (value === null ? undefined : value));

export const chronicleLineageEdgeSchema = z.object({
  targetSlug: slugSchema,
  relation: z.enum(chronicleRelationTypes),
  note: optionalLocalizedTextSchema,
});

export const chroniclePreservationMetaSchema = z.object({
  priority: z.enum(preservationPriorities),
  reason: localizedTextSchema,
  captureChannel: z.enum(captureChannels),
  sunsetDeadline: isoDateStringSchema.nullable().optional(),
});

export const chronicleModelEntrySchema = z.object({
  slug: slugSchema,
  name: nonEmptyTextSchema,
  provider: z.object({
    slug: slugSchema,
    name: nonEmptyTextSchema,
  }),
  swimlane: z.enum(chronicleSwimlaneIds),
  family: nonEmptyTextSchema,
  eraSlug: z.enum(chronicleEraSlugs),
  releasedAt: isoDateStringSchema,
  datePrecision: z.enum(chronicleDatePrecisions),
  status: z.enum(chronicleLifecycleStatuses),
  retiredAt: isoDateStringSchema.nullable(),
  sunsetAnnouncedAt: isoDateStringSchema.nullable().optional(),
  openWeights: z.boolean(),
  license: nonEmptyTextSchema.nullable().optional(),
  architecture: nonEmptyTextSchema.nullable().optional(),
  parameterScale: nonEmptyTextSchema,
  contextWindow: nonEmptyTextSchema,
  modalities: z.array(nonEmptyTextSchema),
  checkpointIds: z.array(nonEmptyTextSchema),
  lineage: z.array(chronicleLineageEdgeSchema),
  significance: localizedTextSchema,
  preservation: chroniclePreservationMetaSchema,
  sources: z.array(z.string().url()),
  confidence: z.enum(chronicleConfidences),
});

export const chronicleRubricEntrySchema = z.object({
  label: localizedTextSchema,
  summary: localizedTextSchema,
  action: localizedTextSchema,
});

export const chronicleManifestSchema = z.object({
  schemaVersion: z.literal("1"),
  generatedAt: isoDateStringSchema,
  rubric: z
    .object({
      P0: chronicleRubricEntrySchema,
      P1: chronicleRubricEntrySchema,
      P2: chronicleRubricEntrySchema,
      P3: chronicleRubricEntrySchema,
    })
    .optional(),
  models: z.array(chronicleModelEntrySchema).min(1),
});

/* ========================================================================== */
/* Referential Integrity & Completeness Validation                            */
/* ========================================================================== */

export interface ChronicleValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly data?: ChronicleManifest;
}

function formatChronicleZodIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? `.${issue.path.join(".")}` : "";
    return `chronicle${path}: ${issue.message}`;
  });
}

export function validateChronicleManifest(
  rawChronicle: unknown,
  archivedModelSlugs: ReadonlySet<string> = new Set(),
): ChronicleValidationResult {
  const parsed = chronicleManifestSchema.safeParse(rawChronicle);
  if (!parsed.success) {
    return {
      ok: false,
      errors: formatChronicleZodIssues(parsed.error),
    };
  }

  const manifest: ChronicleManifest = parsed.data;
  const errors: string[] = [];
  const chronicleSlugs = new Set<string>();

  for (const model of manifest.models) {
    if (chronicleSlugs.has(model.slug)) {
      errors.push(`Duplicate chronicle model slug: "${model.slug}"`);
    }
    chronicleSlugs.add(model.slug);
  }

  for (const model of manifest.models) {
    for (const edge of model.lineage) {
      if (edge.targetSlug === model.slug) {
        errors.push(
          `Chronicle model "${model.slug}" cannot link lineage to itself`,
        );
      } else if (!chronicleSlugs.has(edge.targetSlug)) {
        errors.push(
          `Chronicle model "${model.slug}" lineage references unknown targetSlug "${edge.targetSlug}"`,
        );
      }
    }
  }

  for (const archivedSlug of archivedModelSlugs) {
    if (!chronicleSlugs.has(archivedSlug)) {
      errors.push(
        `Chronicle is missing archived model monument "${archivedSlug}"`,
      );
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    data: manifest,
  };
}
