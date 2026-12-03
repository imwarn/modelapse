/**
 * [INPUT]: depends on @modelapse/domain provenance, verdict, archetype, template tier, and chronicle preservation priority metadata alongside ../lib/i18n labels and version formatter
 * [OUTPUT]: exports ProvenanceBadge, VerdictBadge, LifecycleBadge (including weights_archived), PreservationPriorityBadge, ArchetypeBadge, OpenWeightsBadge, VersionBadge, and TemplateTierBadge museum plaque atoms
 * [POS]: apps/web/src/components atomic archival seal and lifecycle pill library ensuring non-color state differentiation and zero @-obfuscated version tokens
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  ARCHETYPE_LABELS,
  CHRONICLE_PRIORITY_META,
  EXHIBIT_VERDICT_LABELS,
  PROVENANCE_TIER_META,
  TEMPLATE_TIER_LABELS,
  type ChronicleLifecycleStatus,
  type EvidenceLevel,
  type ExhibitVerdict,
  type FireworkArchetype,
  type Locale,
  type PreservationPriority,
  type ProvenanceTier,
  type TemplateTier,
} from "@modelapse/domain";
import {
  CHRONICLE_LIFECYCLE_LABELS,
  UI_COPY,
  formatVersionBadge,
  t,
} from "../lib/i18n";

export function ProvenanceBadge({
  tier,
  evidenceLevel,
  locale,
}: Readonly<{
  tier: ProvenanceTier;
  evidenceLevel?: EvidenceLevel;
  locale: Locale;
}>) {
  const meta = PROVENANCE_TIER_META[tier];
  const toneClass =
    tier === "tier1_direct"
      ? "badge--amber"
      : tier === "tier2_revival"
        ? "badge--cobalt"
        : tier === "tier3_relic"
          ? "badge--ember"
          : "";

  return (
    <span
      className={`badge ${toneClass}`}
      title={t(meta.shortDescription, locale)}
    >
      <span>{t(meta.badgeLabel, locale)}</span>
      {evidenceLevel ? (
        <span className="badge__code" translate="no">
          {evidenceLevel}
        </span>
      ) : null}
    </span>
  );
}

export function VerdictBadge({
  verdict,
  locale,
}: Readonly<{
  verdict: ExhibitVerdict;
  locale: Locale;
}>) {
  const toneClass =
    verdict === "highlight"
      ? "badge--amber"
      : verdict === "historic_failure"
        ? "badge--ember"
        : verdict === "cultural_relic"
          ? "badge--cobalt"
          : "";

  return (
    <span className={`badge ${toneClass}`}>
      {t(EXHIBIT_VERDICT_LABELS[verdict], locale)}
    </span>
  );
}

export function LifecycleBadge({
  status,
  locale,
}: Readonly<{
  status: ChronicleLifecycleStatus;
  locale: Locale;
}>) {
  const toneClass =
    status === "retired"
      ? "badge--ember"
      : status === "active"
        ? "badge--amber"
        : "badge--cobalt";
  const dotClass =
    status === "retired"
      ? "badge__dot--retired"
      : status === "active"
        ? "badge__dot--active"
        : status === "weights_archived"
          ? "badge__dot--weights-archived"
          : "badge__dot--sunset";

  return (
    <span className={`badge ${toneClass}`}>
      <span className={`badge__dot ${dotClass}`} aria-hidden="true" />
      <span>{t(CHRONICLE_LIFECYCLE_LABELS[status], locale)}</span>
    </span>
  );
}

export function PreservationPriorityBadge({
  priority,
  locale,
}: Readonly<{
  priority: PreservationPriority;
  locale: Locale;
}>) {
  const meta = CHRONICLE_PRIORITY_META[priority];
  const toneClass =
    priority === "P0"
      ? "badge--ember badge--priority-p0"
      : priority === "P1"
        ? "badge--amber badge--priority-p1"
        : priority === "P2"
          ? "badge--cobalt badge--priority-p2"
          : "badge--priority-p3";

  return (
    <span
      className={`badge ${toneClass}`}
      title={t(meta.shortDescription, locale)}
    >
      <span className="badge__code badge__code--lead" translate="no">
        {priority}
      </span>
      <span>{t(meta.badgeLabel, locale).replace(/^P[0-3]\s+/, "")}</span>
    </span>
  );
}

export function ArchetypeBadge({
  archetype,
  locale,
}: Readonly<{
  archetype: FireworkArchetype;
  locale: Locale;
}>) {
  return <span className="badge">{t(ARCHETYPE_LABELS[archetype], locale)}</span>;
}

export function OpenWeightsBadge({
  openWeights,
  locale,
}: Readonly<{
  openWeights: boolean;
  locale: Locale;
}>) {
  return (
    <span className={`badge ${openWeights ? "badge--cobalt" : ""}`}>
      {openWeights
        ? t(UI_COPY.filters.openWeights, locale)
        : t(UI_COPY.filters.closedWeights, locale)}
    </span>
  );
}

export function VersionBadge({ version }: Readonly<{ version: string }>) {
  return (
    <span className="badge badge--mono" translate="no">
      {formatVersionBadge(version)}
    </span>
  );
}

export function TemplateTierBadge({
  tier,
  baselineEra,
  locale,
}: Readonly<{
  tier: TemplateTier;
  baselineEra?: string | undefined;
  locale: Locale;
}>) {
  const isFrontier = tier === "frontier";
  const label = isFrontier
    ? `${t(TEMPLATE_TIER_LABELS.frontier, locale)}${baselineEra ? ` · ${baselineEra}` : ""}`
    : locale === "en"
      ? "Core 10"
      : "经典 10 题";

  return (
    <span className={`badge ${isFrontier ? "badge--cobalt" : ""}`}>
      {label}
    </span>
  );
}
