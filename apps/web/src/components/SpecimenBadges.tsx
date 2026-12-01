/**
 * [INPUT]: 依赖 @modelapse/domain 的 PROVENANCE_TIER_META、EXHIBIT_VERDICT_LABELS、ARCHETYPE_LABELS 等枚举元数据，依赖 ../lib/i18n
 * [OUTPUT]: 导出 ProvenanceBadge、VerdictBadge、LifecycleBadge、ArchetypeBadge、VersionBadge 与 OpenWeightsBadge 组件
 * [POS]: apps/web/src/components 的博物馆铭牌与火漆印章原子组件库
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  ARCHETYPE_LABELS,
  EXHIBIT_VERDICT_LABELS,
  PROVENANCE_TIER_META,
  type EvidenceLevel,
  type ExhibitVerdict,
  type FireworkArchetype,
  type Locale,
  type MonumentLifecycleStatus,
  type ProvenanceTier,
} from "@modelapse/domain";
import {
  LIFECYCLE_LABELS,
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
        <span className="badge--mono" translate="no">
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
  status: MonumentLifecycleStatus;
  locale: Locale;
}>) {
  const toneClass =
    status === "retired"
      ? "badge--ember"
      : status === "active"
        ? "badge--amber"
        : "badge--cobalt";

  return (
    <span className={`badge ${toneClass}`}>
      {t(LIFECYCLE_LABELS[status], locale)}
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
