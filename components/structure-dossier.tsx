import { ArrowUpRight } from 'lucide-react';
import { structureDetailsPath } from '../lib/seo';
import { type Locale, type Translate } from '../lib/i18n';
import { type regions } from '../lib/solar';
import {
  structureDynamics,
  structureEncyclopedia,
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
      <a
        className="secondary-action"
        href={structureDetailsPath(locale, profile.slug)}
      >
        {t(structureEncyclopedia)}
        <ArrowUpRight size={15} aria-hidden="true" />
      </a>
      <dl>
        <dt>{t(structureDynamics)}</dt>
        <dd>{t(profile.dynamics)}</dd>
        <dt>{t(structureEvidence)}</dt>
        <dd>{t(profile.evidence)}</dd>
      </dl>
    </div>
  );
}
