'use client';
import { ArrowUpRight, Star, X } from 'lucide-react';
import { useId } from 'react';
import { useI18n } from '@/lib/i18n/provider';
import { namedStarFacts, type NamedStar } from '@/lib/named-stars';
import { starDetailsPath } from '@/lib/seo';

export default function NamedStarCard({
  star,
  onDismiss,
}: {
  star: NamedStar | null;
  onDismiss: () => void;
}) {
  const { t, locale } = useI18n();
  const heading = useId();
  return (
    <div className="named-star-preview">
      <output className="sr-only">
        {star ? `${t(star.name)}. ${t(star.summary)}` : ''}
      </output>
      {star && (
        <aside className="named-star-card" aria-labelledby={heading}>
          <h2 id={heading}>
            <Star size={15} aria-hidden="true" />
            {t(star.name)}
          </h2>
          <p>{t(star.summary)}</p>
          <dl className="named-star-facts">
            {namedStarFacts(star, t, locale).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="named-star-actions">
            <a href={starDetailsPath(locale, star.id)}>
              {t('查看恒星档案')}
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <button
              type="button"
              className="icon-button"
              aria-label={t('关闭恒星简介')}
              onClick={onDismiss}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
