'use client';

import { useMemo } from 'react';
import { languages } from '../lib/i18n';
import { useI18n } from '../lib/i18n/provider';
import {
  referenceNightMoon,
  upcomingMeteorShowers,
} from '../lib/meteor-showers';
import { eventDetailsPath } from '../lib/seo';
import type { EclipseQuery } from '../lib/sky-events';

export default function MeteorShowerList({
  query,
  onGuide,
}: {
  query: EclipseQuery;
  onGuide: () => void;
}) {
  const { t, locale } = useI18n();
  const showers = useMemo(
    () =>
      upcomingMeteorShowers(query.start, query).map((shower) => ({
        ...shower,
        moon: referenceNightMoon(shower.peakDate, query),
      })),
    [query],
  );
  const intl = languages[locale].intl;
  const date = new Intl.DateTimeFormat(intl, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const percent = new Intl.NumberFormat(intl, { style: 'percent' });
  return (
    <>
      <p className="little-note">
        {t('流星雨日期为常年参考，实际极大日期每年可能不同。')}
      </p>
      <p className="little-note">
        {t(
          '月相取参考峰日开始时的当地午夜。月光影响还取决于月出月落与当地观测条件。',
        )}
      </p>
      {showers.length > 0 ? (
        <ol className="sky-results meteor-showers">
          {showers.map(
            ({ topic, peakDate, activityStart, activityEnd, moon }) => (
              <li className="sky-event" key={topic.id}>
                <a
                  className="meteor-shower-guide"
                  href={eventDetailsPath(locale, topic.id)}
                  onClick={onGuide}
                >
                  {t(topic.name)}
                </a>
                <dl className="meteor-shower-facts">
                  <div>
                    <dt>{t('常年参考峰日')}</dt>
                    <dd>
                      <time
                        dateTime={new Date(peakDate).toISOString().slice(0, 10)}
                      >
                        {date.format(peakDate)}
                      </time>
                    </dd>
                  </div>
                  <div>
                    <dt>{t('活跃期')}</dt>
                    <dd>{date.formatRange(activityStart, activityEnd)}</dd>
                  </div>
                  <div>
                    <dt>{t('参考月相')}</dt>
                    <dd>
                      {moon
                        ? t('{{phase}} · 照亮 {{fraction}}', {
                            phase: t(moon.phase),
                            fraction: percent.format(moon.illuminated),
                          })
                        : t('此日期无当地午夜月相数据')}
                    </dd>
                  </div>
                </dl>
              </li>
            ),
          )}
        </ol>
      ) : (
        <p className="little-note">
          {t('模拟日期范围内没有更多流星雨参考峰日。')}
        </p>
      )}
    </>
  );
}
