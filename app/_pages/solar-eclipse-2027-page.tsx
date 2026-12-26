import GitHubLink from '../../components/github-link';
import LanguagePicker from '../../components/language-picker';
import { languages, translator, type Locale } from '../../lib/i18n';
import { utcOffsetLabel } from '../../lib/observer-time';
import {
  eventDetailsPath,
  eventsIndexPath,
  explorerPath,
  privacyPath,
  seoLocales,
  serializeJsonLd,
  solarEclipse2027JsonLd,
  solarEclipse2027Title,
} from '../../lib/seo';
import { explorerHref } from '../../lib/share-view';
import {
  solarEclipse2027,
  solarEclipse2027Circumstances,
  solarEclipse2027SiteLocation,
  solarEclipse2027Sites,
} from '../../lib/solar-eclipse-2027';

export const eclipse2027Lead =
  '全食带从大西洋穿过西班牙南端、北非和阿拉伯半岛，延伸到印度洋。全食只在狭窄的月球本影内可见，周围的半影区可见偏食。';
const siteNote =
  '时刻由 Astronomy Engine 按所列城市坐标估算，显示到分钟。实际情况取决于具体位置、地形和天气。请在规划器中用自己的观测点核对。';
const safety = [
  '直接用眼睛观看日食时，除当地短暂的全食阶段外，始终使用符合 ISO 12312-2 标准的日食眼镜或手持太阳观测镜。',
  '用双筒望远镜、望远镜或相机看太阳时，必须在物镜前端牢固安装适配的专用太阳滤镜；不能用日食眼镜或装在目镜处的滤镜代替。',
  '只有确认月球完全遮住太阳亮面时，才可短暂摘下日食眼镜，并在亮面重现前戴回。请勿根据这里的预测时刻摘掉眼镜。',
];

const sources = [
  [
    'Fred Espenak, NASA GSFC',
    'https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2027Aug02Tpath.html',
  ],
  [
    'Instituto Geográfico Nacional (IGN)',
    'https://www.ign.es/web/resources/acercaDe/libDigPub/Eclipses.pdf#page=23',
  ],
  [
    'timeanddate.com (Luxor)',
    'https://www.timeanddate.com/eclipse/in/egypt/luxor?iso=20270802',
  ],
];

function plannerPath(locale: Locale, site?: string) {
  const params = new URLSearchParams({
    lang: locale,
    t: solarEclipse2027.date,
    p: '1',
    planner: 'solar',
  });
  if (site) params.set('eclipse-site', site);
  return `/?${params.toString()}#earth`;
}

export default function SolarEclipse2027Page({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const event = solarEclipse2027;
  const title = solarEclipse2027Title(locale);
  const concept = eventDetailsPath(locale, event.concept);
  const guide = eventsIndexPath(locale);
  const formatClock = new Intl.DateTimeFormat(languages[locale].intl, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'UTC',
  });
  const formatPeak = new Intl.DateTimeFormat(languages[locale].intl, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: 'UTC',
  });
  const duration = (seconds: number) =>
    t('{{minutes}} 分 {{seconds}} 秒', {
      minutes: Math.floor(seconds / 60),
      seconds: seconds % 60,
    });
  const globalPeak = new Date(event.peak).toISOString();
  const viewParams = new URLSearchParams({ t: globalPeak, p: '1' });

  return (
    <main className="seo-page">
      <header className="seo-page-header">
        <a className="seo-brand" href={explorerPath(locale)}>
          ORBIT <span>{t('太阳系漫游')}</span>
        </a>
        <LanguagePicker
          locale={locale}
          label={t('语言')}
          hrefs={Object.fromEntries(
            seoLocales.map((item) => [item, eventDetailsPath(item, event.id)]),
          )}
        />
      </header>
      <article className="seo-article">
        <nav className="seo-breadcrumb" aria-label={t('面包屑')}>
          <a href={explorerPath(locale)}>{t('返回总览')}</a>
          <span aria-hidden="true">/</span>
          <a href={guide}>{t('天象百科')}</a>
          <span aria-hidden="true">/</span>
          <a href={concept}>{t('日食')}</a>
          <span aria-hidden="true">/</span>
          <span>{title}</span>
        </nav>
        <div className="event-cover">
          <h1>{title}</h1>
          <p className="seo-lead">{t(eclipse2027Lead)}</p>
          <div className="seo-actions">
            <a
              className="seo-primary-action"
              href={explorerHref(locale, 'earth', viewParams.toString())}
            >
              {t('在 3D 中查看{{event}}', { event: t('全球食甚') })}
            </a>
            <a className="seo-secondary-action" href={plannerPath(locale)}>
              {t('查询我的观测点')}
            </a>
          </div>
        </div>
        <section className="seo-section" aria-labelledby="eclipse-2027-global">
          <h2 id="eclipse-2027-global">{t('全球食甚')}</h2>
          <dl className="seo-facts">
            <div>
              <dt>{t('食甚时间')}</dt>
              <dd>
                <time dateTime={globalPeak}>
                  ≈ {formatPeak.format(event.peak)} UTC
                </time>
              </dd>
            </div>
            <div>
              <dt>{t('全食持续时间')}</dt>
              <dd>{duration(event.centralDurationSeconds)}</dd>
            </div>
          </dl>
          <p>
            {t(
              '全球食甚位于埃及卢克索以东的食带内。上面的全食时长对应这一参考点，各地食甚和全食时长随位置而变。',
            )}
          </p>
        </section>
        <section className="seo-section" aria-labelledby="eclipse-2027-safety">
          <h2 id="eclipse-2027-safety">{t('观测安全')}</h2>
          <ul className="event-observing">
            {safety.map((item) => (
              <li key={item}>{t(item)}</li>
            ))}
          </ul>
          <a
            className="seo-source-link"
            href="https://science.nasa.gov/eclipses/safety/"
          >
            NASA Science
          </a>
        </section>
        <section className="seo-section" aria-labelledby="eclipse-2027-sites">
          <h2 id="eclipse-2027-sites">{t('各地观测时刻')}</h2>
          <p className="profile-intro">{t(siteNote)}</p>
          {solarEclipse2027Sites.map((site) => {
            const { latitude, longitude, utcOffset } =
              solarEclipse2027SiteLocation(site);
            const circumstances = solarEclipse2027Circumstances(site);
            const { partial_begin, total_begin, peak, total_end, partial_end } =
              circumstances;
            const contacts = [
              ['初亏', partial_begin],
              ['日全食阶段开始', total_begin],
              ['当地食甚', peak],
              ['日全食阶段结束', total_end],
              ['复圆', partial_end],
            ] as const;
            const totalSeconds =
              total_begin && total_end
                ? Math.round(
                    (total_end.time.date.getTime() -
                      total_begin.time.date.getTime()) /
                      1000,
                  )
                : null;
            return (
              <section
                key={site.id}
                className="profile-chapter"
                aria-labelledby={`eclipse-2027-${site.id}`}
              >
                <h3 id={`eclipse-2027-${site.id}`}>{t(site.name)}</h3>
                <p>
                  {t('观测点：{{latitude}}°，{{longitude}}° · UTC{{offset}}', {
                    latitude: latitude.toFixed(4),
                    longitude: longitude.toFixed(4),
                    offset: utcOffsetLabel(utcOffset).slice(3),
                  })}
                </p>
                <p>
                  {totalSeconds === null
                    ? t('本地为日偏食，全程无全食阶段。')
                    : `${t('日全食')} · ${duration(totalSeconds)}`}
                </p>
                <dl className="seo-facts">
                  {contacts.map(([label, contact]) => {
                    if (!contact) return null;
                    const instant = contact.time.date;
                    const rounded =
                      Math.round(instant.getTime() / 60_000) * 60_000;
                    return (
                      <div key={label}>
                        <dt>{t(label)}</dt>
                        <dd>
                          <time dateTime={instant.toISOString()}>
                            {formatClock.format(
                              rounded + utcOffset * 3_600_000,
                            )}
                          </time>{' '}
                          <small>({formatClock.format(rounded)} UTC)</small>
                        </dd>
                      </div>
                    );
                  })}
                </dl>
                <div className="seo-actions">
                  <a
                    className="seo-secondary-action"
                    href={plannerPath(locale, site.id)}
                  >
                    {t('在规划器中查看{{site}}', { site: t(site.name) })}
                  </a>
                </div>
              </section>
            );
          })}
        </section>
        <section
          className="seo-section profile-sources"
          aria-labelledby="eclipse-2027-sources"
        >
          <h2 id="eclipse-2027-sources">{t('资料来源')}</h2>
          {sources.map(([name, href]) => (
            <a key={href} className="seo-source-link" href={href}>
              <span>{name}</span>
              <small>{new URL(href).hostname}</small>
            </a>
          ))}
        </section>
      </article>
      <footer className="seo-page-footer">
        <a href={guide}>{t('返回天象百科列表')}</a>
        <span className="seo-page-byline">
          ORBIT / orbits.observer
          <a href={privacyPath(locale)}>{t('隐私政策')}</a>
          <GitHubLink label={t('在 GitHub 查看源代码')} />
        </span>
      </footer>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            solarEclipse2027JsonLd(locale, t(eclipse2027Lead)),
          ),
        }}
      />
    </main>
  );
}
