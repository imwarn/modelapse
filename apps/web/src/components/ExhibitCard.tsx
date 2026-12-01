/**
 * [INPUT]: 依赖 @tanstack/react-router 的 Link，依赖 @modelapse/domain 类型，依赖 ./ExhibitStageView、./SpecimenBadges、../lib/i18n 与 ../lib/museum-types
 * [OUTPUT]: 导出 ExhibitCard 展品标本陈列卡组件
 * [POS]: apps/web/src/components 的网格展品卡片，仅消费父路由传入的轻量模型/母版 DTO，零静态快照导入
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Link } from "@tanstack/react-router";
import type { Locale, MuseumExhibit } from "@modelapse/domain";
import { UI_COPY, formatLifespanStamp, t } from "../lib/i18n";
import type { ModelBrief, TemplateBrief } from "../lib/museum-types";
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
  exhibit: MuseumExhibit;
  locale: Locale;
  model?: ModelBrief | null | undefined;
  template?: TemplateBrief | null | undefined;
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
          >
            {t(exhibit.title, locale)}
          </Link>
        </h3>

        {showModel && model ? (
          <div className="mono-stamp">
            <Link
              to="/{-$locale}/models/$modelSlug"
              params={{ locale, modelSlug: model.slug }}
              className="text-link"
              style={{ marginRight: "0.55rem" }}
            >
              {model.name}
            </Link>
            <span>
              {formatLifespanStamp(model.releasedAt, model.retiredAt, locale)}
            </span>
          </div>
        ) : null}

        {showTemplate && template ? (
          <div style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
            <Link
              to="/{-$locale}/templates/$templateSlug"
              params={{ locale, templateSlug: template.slug }}
            >
              {t(template.title, locale)}
            </Link>
          </div>
        ) : null}

        <p
          style={{
            margin: 0,
            fontSize: "0.88rem",
            color: "var(--ink-muted)",
          }}
        >
          {t(exhibit.curatorNote, locale)}
        </p>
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
