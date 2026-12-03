/**
 * [INPUT]: depends on @tanstack/react-router Link, @modelapse/domain Locale, ./ExhibitStageView, ./SpecimenBadges, ../lib/i18n, and ../lib/museum-types
 * [OUTPUT]: exports ExhibitCard museum plate specimen grid card component consuming slim StageExhibitDTO without inline style clutter
 * [POS]: apps/web/src/components gallery specimen card consuming minimal parent-passed StageExhibitDTO, ModelBrief, and HomeTemplateBrief DTOs with zero snapshot imports
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link } from "@tanstack/react-router";
import type { Locale } from "@modelapse/domain";
import { UI_COPY, formatLifespanStamp, t } from "../lib/i18n";
import type {
  HomeTemplateBrief,
  ModelBrief,
  StageExhibitDTO,
} from "../lib/museum-types";
import { ExhibitStageView } from "./ExhibitStageView";
import { ProvenanceBadge, VerdictBadge } from "./SpecimenBadges";

export function ExhibitCard({
  exhibit,
  locale,
  model,
  template,
  showModel = true,
  showTemplate = true,
}: Readonly<{
  exhibit: StageExhibitDTO;
  locale: Locale;
  model?: ModelBrief | null | undefined;
  template?: HomeTemplateBrief | null | undefined;
  showModel?: boolean;
  showTemplate?: boolean;
}>) {
  return (
    <article className="plate-card">
      <ExhibitStageView
        exhibit={exhibit}
        locale={locale}
        size="compact"
        autoLaunchSandbox={false}
        allowSandboxScripts={template?.runtimePolicy !== "html-static-no-network"}
      />

      <div className="plate-card__body">
        <div className="badge-row">
          <VerdictBadge verdict={exhibit.verdict} locale={locale} />
          <ProvenanceBadge
            tier={exhibit.provenanceTier}
            evidenceLevel={exhibit.evidenceLevel}
            locale={locale}
          />
        </div>

        <h3 className="plate-title">
          <Link
            to="/{-$locale}/exhibits/$exhibitId"
            params={{ locale, exhibitId: exhibit.id }}
            className="plate-title__link"
          >
            {t(exhibit.title, locale)}
          </Link>
        </h3>

        {showModel && model ? (
          <div className="mono-stamp plate-card__model-row">
            <Link
              to="/{-$locale}/models/$modelSlug"
              params={{ locale, modelSlug: model.slug }}
              className="text-link plate-card__model-link"
              translate="no"
            >
              {model.name}
            </Link>
            <span>
              {formatLifespanStamp(model.releasedAt, model.retiredAt, locale)}
            </span>
          </div>
        ) : null}

        {showTemplate && template ? (
          <div className="plate-card__template-row">
            <Link
              to="/{-$locale}/templates/$templateSlug"
              params={{ locale, templateSlug: template.slug }}
              className="plate-card__template-link"
            >
              {t(template.title, locale)}
            </Link>
          </div>
        ) : null}

        <p className="plate-card__note">{t(exhibit.curatorNote, locale)}</p>
      </div>

      <div className="plate-card__footer">
        <Link
          to="/{-$locale}/exhibits/$exhibitId"
          params={{ locale, exhibitId: exhibit.id }}
          className="text-link"
        >
          {t(UI_COPY.stage.inspectExhibit, locale)}
        </Link>
        <span className="mono-stamp" translate="no">
          {exhibit.proof.payloadSha256.slice(0, 10)}
        </span>
      </div>
    </article>
  );
}
