/**
 * [INPUT]: 依赖 @modelapse/domain 的 ExhibitTemplate、Locale、MuseumExhibit 与 PROVENANCE_TIER_META，依赖 ../lib/i18n
 * [OUTPUT]: 导出 ProofDrawer 原生无障碍折叠存证抽屉组件
 * [POS]: apps/web/src/components 的可信存证验真与源码/Prompt/推理链展开面板，严格遵循原生 details/summary 规范且无邮箱混淆字符串
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  PROVENANCE_TIER_META,
  type ExhibitTemplate,
  type Locale,
  type MuseumExhibit,
} from "@modelapse/domain";
import { UI_COPY, formatDateDot, t } from "../lib/i18n";

export function ProofDrawer({
  exhibit,
  template,
  locale,
}: Readonly<{
  exhibit: MuseumExhibit;
  template: ExhibitTemplate | null;
  locale: Locale;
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
    <section
      aria-label={t(UI_COPY.proof.drawerTitle, locale)}
      style={{ marginTop: "2rem" }}
    >
      {exhibit.thinkingExcerpt ? (
        <details className="archival-details">
          <summary>
            <span>{t(UI_COPY.proof.thinkingDrawer, locale)}</span>
          </summary>
          <div className="archival-details__body">
            <pre className="code-block">{exhibit.thinkingExcerpt}</pre>
          </div>
        </details>
      ) : null}

      {template ? (
        <details className="archival-details">
          <summary>
            <span>{t(UI_COPY.proof.promptDrawer, locale)}</span>
          </summary>
          <div className="archival-details__body">
            <pre className="code-block">{template.prompt}</pre>
          </div>
        </details>
      ) : null}

      <details className="archival-details">
        <summary>
          <span>{t(UI_COPY.proof.sourceDrawer, locale)}</span>
        </summary>
        <div className="archival-details__body">
          <pre className="code-block">{exhibit.payload}</pre>
        </div>
      </details>

      <details className="archival-details">
        <summary className="proof-summary">
          <span>{t(UI_COPY.proof.drawerTitle, locale)}</span>
          {sealBadgeText ? (
            <span className="badge badge--sealed">{sealBadgeText}</span>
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
