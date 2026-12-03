/**
 * [INPUT]: depends on @modelapse/domain ExhibitTemplate, Locale, MuseumExhibit, SourceArchiveEntry & PROVENANCE_TIER_META, ./SourceArchiveBadge, and ../lib/i18n
 * [OUTPUT]: exports ProofDrawer & ProofDrawerTemplate native accessible disclosure panel (with semantic h2 section heading and accessible <pre><code> blocks) for reasoning trace, prompt with cross-locale companion translation, raw payload, external notice anti-404 archive, and cryptographic provenance verification
 * [POS]: apps/web/src/components verifiable evidence drawer used on ExhibitDetailPage following native details/summary Find-in-Page semantics
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  PROVENANCE_TIER_META,
  type ExhibitTemplate,
  type Locale,
  type MuseumExhibit,
  type SourceArchiveEntry,
} from "@modelapse/domain";
import { UI_COPY, formatDateDot, t } from "../lib/i18n";
import { SourceArchiveBadge } from "./SourceArchiveBadge";

export type ProofDrawerTemplate = Pick<
  ExhibitTemplate,
  "prompt" | "promptLanguage" | "promptTranslation"
>;

export function ProofDrawer({
  exhibit,
  template,
  locale,
  sourceArchive,
}: Readonly<{
  exhibit: MuseumExhibit;
  template: ProofDrawerTemplate | null;
  locale: Locale;
  sourceArchive?: SourceArchiveEntry | null | undefined;
}>) {
  const { proof } = exhibit;
  const tierMeta = PROVENANCE_TIER_META[exhibit.provenanceTier];
  const isCryptographicallySealed = Boolean(
    proof.signatureAlgorithm && proof.signatureBase64,
  );
  const sealBadgeText = isCryptographicallySealed
    ? `${t(UI_COPY.proof.sealedBadgePrefix, locale)} (key: ${proof.keyId ?? "key"})`
    : null;
  const traceParts = [
    proof.providerRequestId ? `req:${proof.providerRequestId}` : null,
    proof.providerResponseId ? `res:${proof.providerResponseId}` : null,
  ].filter((part): part is string => part !== null);

  return (
    <section className="proof-drawer-stack">
      <h2
        className="section-title"
        style={{ marginBottom: "0.2rem", fontSize: "1.35rem" }}
      >
        {t(UI_COPY.proof.drawerTitle, locale)}
      </h2>

      {exhibit.thinkingExcerpt ? (
        <details className="archival-details">
          <summary>
            <span>{t(UI_COPY.proof.thinkingDrawer, locale)}</span>
          </summary>
          <div className="archival-details__body">
            <pre
              className="code-block"
              tabIndex={0}
              role="region"
              aria-label={t(UI_COPY.proof.thinkingDrawer, locale)}
            >
              <code>{exhibit.thinkingExcerpt}</code>
            </pre>
          </div>
        </details>
      ) : null}

      {template ? (
        <details className="archival-details">
          <summary>
            <span>{t(UI_COPY.proof.promptDrawer, locale)}</span>
          </summary>
          <div className="archival-details__body">
            <pre
              className="code-block"
              translate="no"
              tabIndex={0}
              role="region"
              aria-label={t(UI_COPY.proof.promptDrawer, locale)}
            >
              <code>{template.prompt}</code>
            </pre>
            {template.promptLanguage &&
            template.promptLanguage !== locale &&
            template.promptTranslation ? (
              <div className="prompt-companion-box">
                <span className="mono-stamp">
                  {template.promptLanguage === "zh"
                    ? t(UI_COPY.companion.originalInZh, locale)
                    : t(UI_COPY.companion.originalInEn, locale)}
                  {" · "}
                  {t(UI_COPY.companion.viewCompanion, locale)}
                </span>
                <p className="prompt-companion-box__text">
                  {t(template.promptTranslation, locale)}
                </p>
              </div>
            ) : null}
          </div>
        </details>
      ) : null}

      <details className="archival-details">
        <summary>
          <span>{t(UI_COPY.proof.sourceDrawer, locale)}</span>
        </summary>
        <div className="archival-details__body">
          <pre
            className="code-block"
            tabIndex={0}
            role="region"
            aria-label={t(UI_COPY.proof.sourceDrawer, locale)}
          >
            <code>{exhibit.payload}</code>
          </pre>
        </div>
      </details>

      <details className="archival-details">
        <summary className="proof-summary">
          <span>{t(UI_COPY.proof.drawerTitle, locale)}</span>
          {sealBadgeText ? (
            <span className="badge badge--sealed" translate="no">
              {sealBadgeText}
            </span>
          ) : null}
        </summary>
        <div className="archival-details__body">
          <dl className="proof-grid">
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.tier, locale)}</dt>
              <dd>
                <span>{t(tierMeta.badgeLabel, locale)}</span>{" "}
                <span translate="no">{`(${exhibit.provenanceTier})`}</span>
              </dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.evidence, locale)}</dt>
              <dd translate="no">{exhibit.evidenceLevel}</dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.executionPath, locale)}</dt>
              <dd translate="no">{exhibit.executionPath}</dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.capturedAt, locale)}</dt>
              <dd translate="no">{formatDateDot(exhibit.capturedAt)}</dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.requestedAlias, locale)}</dt>
              <dd translate="no">{proof.requestedModel}</dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.observedCheckpoint, locale)}</dt>
              <dd translate="no">{proof.returnedModel ?? "—"}</dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.providerTrace, locale)}</dt>
              <dd translate="no">
                {traceParts.length > 0 ? traceParts.join(" · ") : "—"}
              </dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.collector, locale)}</dt>
              <dd translate="no">{proof.collector}</dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.payloadSha256, locale)}</dt>
              <dd translate="no">{proof.payloadSha256}</dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.promptSha256, locale)}</dt>
              <dd translate="no">{proof.promptSha256}</dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.mimeAndSize, locale)}</dt>
              <dd translate="no">
                {`${proof.mimeType} · ${proof.sizeBytes} bytes`}
              </dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.weightsRevision, locale)}</dt>
              <dd translate="no">{proof.weightsRevision ?? "—"}</dd>
            </div>
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.latency, locale)}</dt>
              <dd translate="no">
                {proof.latencyMs !== null ? `${proof.latencyMs} ms` : "—"}
              </dd>
            </div>
            {proof.sourceUrl ? (
              <div className="proof-item proof-item--wide">
                <dt>{t(UI_COPY.sources.sourceRowLabel, locale)}</dt>
                <dd>
                  <SourceArchiveBadge
                    url={proof.sourceUrl}
                    archive={sourceArchive}
                    locale={locale}
                    linkLabel={proof.sourceUrl}
                  />
                </dd>
              </div>
            ) : null}
            <div className="proof-item">
              <dt>{t(UI_COPY.proof.signature, locale)}</dt>
              <dd>
                {isCryptographicallySealed ? (
                  <div className="proof-seal-stack">
                    <span className="badge badge--sealed" translate="no">
                      {sealBadgeText}
                    </span>
                    <span translate="no">
                      {`${proof.signatureAlgorithm} · ${proof.signatureBase64}`}
                    </span>
                  </div>
                ) : (
                  <span>{t(UI_COPY.proof.unsigned, locale)}</span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </details>
    </section>
  );
}
