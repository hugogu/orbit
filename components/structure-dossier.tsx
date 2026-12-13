import { structureDetailsPath } from '../lib/seo';
import { type Locale, type Translate } from '../lib/i18n';
import { type regions } from '../lib/solar';
import {
  structureDynamics,
  structureEvidence,
  structureGuide,
} from '../lib/structure-guide';

export function StructureDossier({
  region,
  locale,
  t,
}: {
  region: (typeof regions)[number];
  locale: Locale;
  t: Translate;
}) {
  const profile = structureGuide[region.id];
  return (
    <div className="structure-dossier">
      <div className="region-range">{t(region.range)}</div>
      <p className="description">{t(region.text)}</p>
      <dl>
        <dt>{t(structureDynamics)}</dt>
        <dd>{t(profile.dynamics)}</dd>
        <dt>{t(structureEvidence)}</dt>
        <dd>{t(profile.evidence)}</dd>
      </dl>
      <a className="source" href={structureDetailsPath(locale, profile.slug)}>
        {t('阅读{{name}}的完整资料', { name: t(region.name) })}
      </a>
    </div>
  );
}
