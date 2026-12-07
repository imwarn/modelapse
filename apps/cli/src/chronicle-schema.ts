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
  isValidStrictIsoDate,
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
  (value) => isValidStrictIsoDate(value),
  { message: "must be a valid strict ISO-8601 date or timestamp (YYYY-MM-DD)" },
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

  const directedAdj = new Map<string, string[]>();
  for (const model of manifest.models) {
    const seenEdges = new Set<string>();
    const targets: string[] = [];
    for (const edge of model.lineage) {
      const edgeKey = `${edge.relation}::${edge.targetSlug}`;
      if (seenEdges.has(edgeKey)) {
        errors.push(
          `Chronicle model "${model.slug}" has duplicate lineage edge (${edge.relation} -> "${edge.targetSlug}")`,
        );
      }
      seenEdges.add(edgeKey);

      if (edge.targetSlug === model.slug) {
        errors.push(
          `Chronicle model "${model.slug}" cannot link lineage to itself`,
        );
      } else if (!chronicleSlugs.has(edge.targetSlug)) {
        errors.push(
          `Chronicle model "${model.slug}" lineage references unknown targetSlug "${edge.targetSlug}"`,
        );
      } else if (edge.relation !== "same_generation_as") {
        targets.push(edge.targetSlug);
      }
    }
    directedAdj.set(model.slug, targets);
  }

  // Enforce directed lineage DAG acyclicity (excluding symmetric same_generation_as edges)
  const visitState = new Map<string, 0 | 1 | 2>();
  const detectCycle = (slug: string, trail: string[]): void => {
    visitState.set(slug, 1);
    for (const next of directedAdj.get(slug) ?? []) {
      const state = visitState.get(next) ?? 0;
      if (state === 1) {
        const cycleStart = trail.indexOf(next);
        const cyclePath = [...trail.slice(Math.max(0, cycleStart)), next].join(
          " -> ",
        );
        errors.push(`Chronicle directed lineage cycle detected: ${cyclePath}`);
      } else if (state === 0) {
        detectCycle(next, [...trail, next]);
      }
    }
    visitState.set(slug, 2);
  };

  for (const slug of directedAdj.keys()) {
    if ((visitState.get(slug) ?? 0) === 0) {
      detectCycle(slug, [slug]);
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
