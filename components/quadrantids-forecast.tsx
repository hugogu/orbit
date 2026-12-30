import { languages, translator, type Locale } from '../lib/i18n';
import { explorerHref } from '../lib/share-view';
import {
  quadrantidsForecast,
  quadrantidsMoonConditions,
} from '../lib/quadrantids-forecast';

export default function QuadrantidsForecast({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const intl = languages[locale].intl;
  const { peak, source, radiant, greenwich } = quadrantidsForecast;
  const { fraction, moonrise } = quadrantidsMoonConditions();
  const dateTime = new Intl.DateTimeFormat(intl, {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'UTC',
    hourCycle: 'h23',
  });
  const clock = new Intl.DateTimeFormat(intl, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    hourCycle: 'h23',
  });
  const year = new Date(peak).getUTCFullYear();
  const percent = new Intl.NumberFormat(intl, { style: 'percent' });
  const moonriseMinute =
    moonrise && new Date(Math.round(moonrise.getTime() / 60_000) * 60_000);

  return (
    <section className="seo-section" aria-labelledby="quadrantids-forecast">
      <h2 id="quadrantids-forecast">
        {t('{{year}} 年象限仪座流星雨观测预报', { year })}
      </h2>
      <dl className="seo-facts">
        <div>
          <dt>{t('预报极大（UTC）')}</dt>
          <dd><time dateTime={peak}>{dateTime.format(Date.parse(peak))}</time></dd>
        </div>
        <div>
          <dt>{t('英国格林尼治示例时段（UTC）')}</dt>
          <dd>
            <time dateTime={greenwich.start}>{dateTime.format(Date.parse(greenwich.start))}</time>
            {'–'}
            <time dateTime={greenwich.end}>{clock.format(Date.parse(greenwich.end))}</time>
          </dd>
        </div>
      </dl>
      <div className="mt-4 space-y-3">
        <p className="profile-intro">
          {t('实际峰值可能偏离预报。各地适合观测的时段取决于当地天色、辐射点高度和月光。')}
        </p>
        <p className="profile-intro">
          {t('辐射点在牧夫座北部（赤经 {{ra}}°、赤纬 +{{dec}}°）。用肉眼观察开阔的暗空，流星可能出现在天空各处。', {
            ra: radiant.rightAscension,
            dec: radiant.declination,
          })}
        </p>
        <p className="profile-intro">
          {t('极大时为残月，约 {{fraction}} 被照亮。格林尼治的示例时段内处于天文黑夜，月亮在地平线下。', {
            fraction: percent.format(fraction),
          })}
          {moonriseMinute && (
            <>
              {' '}
              {t('当地月出约在 {{time}} UTC。', { time: clock.format(moonriseMinute) })}
            </>
          )}
        </p>
      </div>
      <div className="seo-actions">
        <a className="seo-primary-action" href={explorerHref(locale, 'moon-moon', new URLSearchParams({ t: peak, p: '1' }).toString())}>
          {t('在 3D 中查看极大时的月相')}
        </a>
        <a className="seo-source-link" href={source}>IMO Meteor Shower Calendar {year}</a>
      </div>
    </section>
  );
}
