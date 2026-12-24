import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Fragment } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { moonRadii } from '../../lib/eclipse-shadows';
import { moonSemimajorKm } from '../../lib/satellite-elements';
import {
  localePath,
  resolveLocalePath,
  translator,
  languages,
  type Locale,
} from '../../lib/i18n';
import { curiosities, type Curiosity } from '../../lib/curiosities';
import {
  extraFacts,
  giantEscapeVelocityNote,
  hasGiantEscapeVelocityNote,
} from '../../lib/physical-facts';
import { bodies } from '../../lib/solar';
import {
  profileOrbitalPeriodLabel,
  profileRotationFact,
  profileProperties,
  axialTiltNote,
  uranusTiltNote,
  axialTiltSource,
} from '../../lib/profile-properties';
import {
  comets,
  cometElements,
  cometModelNote,
  cometVisualNote,
} from '../../lib/comets';
import {
  asteroids,
  asteroidFacts,
  asteroidModelNote,
  asteroidSurfaceNote,
} from '../../lib/asteroids';
import { profileContent, type ProfileContent } from '../../lib/profile-content';
import { sunScaleFacts } from '../../lib/sun-profile';
import { eventTopics } from '../../lib/event-guide';
import { dawnTour } from '../../lib/dawn-tour';
import {
  squareImagePath,
  isIllustrativePortrait,
  portraitCredit,
} from '../../lib/profile-images';
import ProfileShare from '../../components/profile-share';
import LanguagePicker from '../../components/language-picker';
import GitHubLink from '../../components/github-link';
import { orbitingMoons } from '../../lib/moon-orbits';
import {
  absoluteSiteUrl,
  bodyDetailsPath,
  eventDetailsPath,
  catalogEntries,
  catalogEntry,
  entryImagePath,
  explorerPath,
  ogImagePath,
  privacyPath,
  profileAncestors,
  profileDescription,
  profileJsonLd,
  profileTitle,
  serializeJsonLd,
  seoSiteName,
  seoLocales,
  xDefaultLocale,
  type CatalogEntry,
} from '../../lib/seo';

type PageProps = {
  params: Promise<{ locale: string; id: string }>;
};

type ResolvedPage = {
  locale: Locale;
  entry: CatalogEntry;
};

function resolveLocale(value: string): Locale | undefined {
  const locale = resolveLocalePath(value);
  return locale && localePath(locale) === value ? locale : undefined;
}

async function resolvePage(params: PageProps['params']): Promise<ResolvedPage> {
  const { locale: localeParam, id } = await params;
  const locale = resolveLocale(localeParam);
  const entry = catalogEntry(id);
  if (!locale || !entry) notFound();
  return { locale, entry };
}

function entryName(entry: CatalogEntry, locale: Locale) {
  return translator(locale)(entry.data.name);
}

function sourceUrl(entry: CatalogEntry) {
  if (entry.kind === 'asteroid') return entry.data.source;
  if (entry.kind === 'body') {
    return entry.data.id === 'sun'
      ? 'https://science.nasa.gov/sun/facts/'
      : `https://science.nasa.gov/${entry.data.source}/`;
  }
  if (entry.kind === 'moon')
    return `https://science.nasa.gov/${entry.data.source}/`;
  return `https://science.nasa.gov/solar-system/comets/${entry.data.source}/`;
}

function relatedEntries(entry: CatalogEntry) {
  if (entry.kind === 'asteroid')
    return asteroids
      .filter((item) => item.id !== entry.data.id)
      .slice(0, 4)
      .map((data) => ({ kind: 'asteroid' as const, data }));
  if (entry.kind === 'body') {
    const moons = orbitingMoons.filter(
      (moon) => moon.parentId === entry.data.id,
    );
    const orbitalNeighbors = bodies
      .filter((body) => body.id !== 'sun')
      .sort((a, b) => a.au - b.au);
    const orbitIndex = orbitalNeighbors.findIndex(
      (body) => body.id === entry.data.id,
    );
    const nearbyBodies =
      orbitIndex < 0
        ? orbitalNeighbors.slice(0, 4)
        : [
            orbitalNeighbors[orbitIndex - 1],
            orbitalNeighbors[orbitIndex + 1],
          ].filter((body) => body !== undefined);
    return [
      ...nearbyBodies.map((data) => ({ kind: 'body' as const, data })),
      ...moons.map((data) => ({ kind: 'moon' as const, data })),
    ];
  }
  if (entry.kind === 'moon') {
    const parent = bodies.find((body) => body.id === entry.data.parentId);
    return parent ? [{ kind: 'body' as const, data: parent }] : [];
  }
  return comets
    .filter((comet) => comet.id !== entry.data.id)
    .map((data) => ({ kind: 'comet' as const, data }));
}

function coreFacts(entry: CatalogEntry, locale: Locale) {
  const t = translator(locale);
  if (entry.kind === 'asteroid')
    return [
      ...asteroidFacts(entry.data).map(([label, value, unit]) => [
        t(label),
        `${value.toLocaleString(locale, { maximumFractionDigits: value < 1 ? 5 : 3 })} ${t(unit)}`.trim(),
      ]),
      [t('轨道元素历元'), `JD(TDB) ${entry.data.orbit.epoch}`],
    ];
  if (entry.kind === 'body') {
    const body = entry.data;
    if (body.id === 'sun')
      return [
        [t('平均半径'), body.radius.toLocaleString(locale) + ' km'],
        ...sunScaleFacts(locale).map(({ label, value, unit }) => [
          t(label),
          value + ' ' + t(unit),
        ]),
        profileRotationFact(body, locale),
      ];
    const orbitalPeriod =
      body.period > 1000
        ? `${(body.period / 365.256).toLocaleString(locale, {
            maximumFractionDigits: 1,
          })} ${t('年')}`
        : `${body.period.toLocaleString(locale)} ${t('天')}`;
    return [
      [t('平均半径'), `${body.radius.toLocaleString(locale)} km`],
      [t('平均日距'), body.au ? `${body.au} AU` : '—'],
      [t(profileOrbitalPeriodLabel(body)), body.period ? orbitalPeriod : '—'],
      profileRotationFact(body, locale),
      ...profileProperties(entry)
        .filter((property) => property.id === 'axialTilt')
        .map((property) => [t(property.label), String(property.value) + '°']),
    ];
  }
  if (entry.kind === 'moon') {
    const moon = entry.data;
    return [
      [t('平均半径'), `${moonRadii[moon.en].toLocaleString(locale)} km`],
      [t('平均直径'), `${(moonRadii[moon.en] * 2).toLocaleString(locale)} km`],
      [t('轨道半长轴'), `${moonSemimajorKm(moon).toLocaleString(locale)} km`],
      [t('公转周期'), `${moon.period} ${t('天')}`],
    ];
  }
  const comet = entry.data;
  return [
    [
      t('模型公转周期'),
      `${(comet.period / 365.256).toLocaleString(locale, { maximumFractionDigits: 1 })} ${t('年')}`,
    ],
    [t('轨道倾角'), `${comet.inc}°`],
    [t('模型近日点'), `${(comet.au * (1 - comet.e)).toFixed(2)} AU`],
    [t('模型远日点'), `${(comet.au * (1 + comet.e)).toFixed(2)} AU`],
    [t('轨道元素历元'), `JD(TDB) ${cometElements(comet).epoch}`],
  ];
}

export function localizedCuriosity(fact: Curiosity, locale: Locale) {
  const t = translator(locale);
  return t(
    fact.text,
    Object.fromEntries(
      Object.entries(fact.values ?? {}).map(([key, value]) => [
        key,
        typeof value === 'string'
          ? t(value)
          : value.toLocaleString(locale, { maximumFractionDigits: 20 }),
      ]),
    ),
  );
}

export function generateStaticParams() {
  return seoLocales.flatMap((locale) =>
    catalogEntries().map((entry) => ({
      locale: localePath(locale),
      id: entry.data.id,
    })),
  );
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale, entry } = await resolvePage(params);
  const title = profileTitle(entry, locale);
  const description = profileDescription(entry, locale);
  const canonical = absoluteSiteUrl(bodyDetailsPath(locale, entry.data.id));
  return {
    title,
    description,
    applicationName: seoSiteName,
    alternates: {
      canonical,
      languages: Object.fromEntries([
        ...seoLocales.map((item) => [
          languages[item].intl,
          absoluteSiteUrl(bodyDetailsPath(item, entry.data.id)),
        ]),
        ['x-default', absoluteSiteUrl(bodyDetailsPath(xDefaultLocale, entry.data.id))],
      ]),
    },
    openGraph: {
      type: 'article',
      url: canonical,
      title,
      description,
      siteName: seoSiteName,
      locale: languages[locale].intl.replace('-', '_'),
      images: [
        {
          url: absoluteSiteUrl(squareImagePath(entry.data.id)),
          width: 600,
          height: 600,
          type: 'image/jpeg',
          alt: translator(locale)('{{name}}的天体渲染图', {
            name: entryName(entry, locale),
          }),
        },
        {
          url: absoluteSiteUrl(ogImagePath(locale, entry.data.id)),
          width: 1200,
          height: 630,
          type: 'image/jpeg',
          alt: translator(locale)('{{name}}的天体渲染图', {
            name: entryName(entry, locale),
          }),
        },
      ],
    },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absoluteSiteUrl(ogImagePath(locale, entry.data.id))],
    },
  };
}

function BodyFacts({ entry, locale }: { entry: CatalogEntry; locale: Locale }) {
  const t = translator(locale);
  return (
    <dl className="seo-facts">
      {coreFacts(entry, locale).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
      {entry.kind === 'body' && (
        <>
          {entry.data.id !== 'sun' && (
            <div>
              <dt>{t(entry.data.id === 'uranus' ? '代表性天然卫星' : '天然卫星')}</dt>
              <dd>{t(entry.data.moons)}</dd>
            </div>
          )}
          {extraFacts(entry.data, locale).map((fact) => (
            <div key={fact.label}>
              <dt>{t(fact.label)}</dt>
              <dd>
                {t(fact.value)}
                {fact.unit && <> {t(fact.unit)}</>}
              </dd>
            </div>
          ))}
        </>
      )}
      {entry.kind === 'moon' && (
        <div>
          <dt>{t('所属行星')}</dt>
          <dd>
            {t(
              bodies.find((body) => body.id === entry.data.parentId)?.name ??
                '',
            )}
          </dd>
        </div>
      )}
    </dl>
  );
}

function ProfileFactGroup({
  group,
  index,
  pool,
  locale,
}: {
  group: ProfileContent['groups'][number];
  index: number;
  pool: Curiosity[];
  locale: Locale;
}) {
  const t = translator(locale);
  const sources = [
    ...new Set(
      group.indices
        .map((itemIndex) => pool[itemIndex]?.source)
        .filter((source): source is string => Boolean(source)),
    ),
  ];
  return (
    <details className="profile-fact-group" open={index === 0}>
      <summary className="detail-toggle">
        {t(group.heading)}
        <span>{group.indices.length}</span>
      </summary>
      <ul>
        {group.indices.map((itemIndex) => {
          const fact = pool[itemIndex];
          return (
            <li key={itemIndex}>
              <p>{localizedCuriosity(fact, locale)}</p>
            </li>
          );
        })}
      </ul>
      {sources.length > 0 && (
        <div className="profile-group-sources">
          {sources.map((source, sourceIndex) => (
            <a
              key={source}
              href={source}
              target="_blank"
              rel="noreferrer"
              aria-label={t('参考资料 {{number}}', { number: sourceIndex + 1 })}
            >
              <span>
                {t('资料来源')} {sources.length > 1 ? sourceIndex + 1 : ''}
              </span>
              <ArrowUpRight className="external-arrow" aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </details>
  );
}

function CuriosityList({
  entry,
  locale,
}: {
  entry: CatalogEntry;
  locale: Locale;
}) {
  const t = translator(locale);
  const pool = curiosities[entry.data.id] ?? [];
  return (
    <section
      id="knowledge"
      className="seo-section"
      aria-labelledby="seo-knowledge-heading"
    >
      <p className="seo-section-number">03 / {t('延伸阅读')}</p>
      <h2 id="seo-knowledge-heading">{t('深入了解')}</h2>
      {profileContent[entry.data.id].groups.map((group, index) => (
        <ProfileFactGroup
          key={group.heading}
          group={group}
          index={index}
          pool={pool}
          locale={locale}
        />
      ))}
    </section>
  );
}

export default async function BodyPage({ params }: PageProps) {
  const { locale, entry } = await resolvePage(params);
  const t = translator(locale);
  const name = entryName(entry, locale);
  const description = profileDescription(entry, locale);
  const title = profileTitle(entry, locale);
  const canonical = absoluteSiteUrl(bodyDetailsPath(locale, entry.data.id));
  const content = profileContent[entry.data.id];
  const credit = portraitCredit(entry);
  const related = relatedEntries(entry);
  const relatedEvents = ['halley', 'phaethon', 'tempel-tuttle'].includes(entry.data.id)
    ? eventTopics.filter((topic) => topic.bodies.includes(entry.data.id))
    : [];
  const jsonLd = profileJsonLd({
    entry,
    locale,
    title,
    description,
    canonical,
  });
  const keyFacts = coreFacts(entry, locale)
    .filter(([, value]) => value !== '—')
    .slice(0, 3);
  const profileSource = sourceUrl(entry);
  const navigation = [
    ['overview', t('天体概览')],
    ['data', t('关键数据')],
    ['knowledge', t('延伸阅读')],
    ['sources', t('资料来源')],
  ];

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
            seoLocales.map((item) => [
              item,
              bodyDetailsPath(item, entry.data.id),
            ]),
          )}
        />
      </header>
      <article className="seo-article">
        <nav className="seo-breadcrumb" aria-label={t('面包屑')}>
          <a href={explorerPath(locale)}>{t('返回总览')}</a>
          {profileAncestors(entry, locale).map((step) => (
            <Fragment key={step.path}>
              <span aria-hidden="true">/</span>
              <a href={step.path}>{step.name}</a>
            </Fragment>
          ))}
          <span aria-hidden="true">/</span>
          <span>{name}</span>
        </nav>
        <div className="profile-cover body-profile-cover">
          <div className="profile-cover-copy">
            <div className="profile-cover-title">
              <p className="seo-eyebrow">
                {t(
                  entry.kind === 'body'
                    ? entry.data.type
                    : entry.kind === 'asteroid'
                      ? entry.data.type
                      : entry.kind === 'moon'
                        ? '天然卫星'
                        : '彗星档案',
                )}{' '}
                <span>{entry.data.en}</span>
              </p>
              <h1>{name}</h1>
              <p className="profile-headline">{t(content.headline)}</p>
            </div>
            <div className="profile-cover-details">
              <p className="seo-lead">{description}</p>
              <div className="seo-actions">
                <a
                  className="seo-primary-action"
                  href={explorerPath(locale, entry.data.id)}
                >
                  {t('在 3D 观测台中观察')}
                </a>
                {entry.data.id === dawnTour[0].id && (
                  <a className="seo-primary-action" href={`${explorerPath(locale, dawnTour[0].id).replace('#', '&tour=dawn#')}`}>
                    {t('沿黎明号任务探索')}
                  </a>
                )}
                <ProfileShare
                  locale={locale}
                  title={title}
                  url={canonical}
                  label={t('分享档案')}
                  copiedLabel={t('链接已复制')}
                  manualLabel={t('请复制下方链接')}
                  copyLinkAriaLabel={t('复制链接')}
                />
              </div>
            </div>
          </div>
          <dl className="profile-key-facts">
            {keyFacts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <figure className="seo-hero">
            {/* Build-time renders avoid a WebGL scene and an image-optimization server on static pages. */}
            <Image
              src={entryImagePath(entry)}
              alt={t('{{name}}的天体渲染图', { name })}
              width={1000}
              height={1000}
              sizes="(max-width: 760px) 100vw, 50vw"
              loading="eager"
              unoptimized
            />
            <figcaption>
              {t(
                isIllustrativePortrait(entry)
                  ? '表面与形状为示意'
                  : '光照与视角为示意',
              )}{' '}
              · <a href="#image-credits">{t('图像与授权')}</a>
            </figcaption>
          </figure>
        </div>
        <div className="profile-reading-layout">
          <aside className="profile-toc">
            <nav aria-label={t('资料导航')}>
              <p>{t('资料导航')}</p>
              {navigation.map(([id, label], index) => (
                <a key={id} href={`#${id}`}>
                  <span>0{index + 1}</span>
                  {label}
                </a>
              ))}
            </nav>
          </aside>
          <div className="profile-reading">
            <section
              id="overview"
              className="seo-section"
              aria-labelledby="profile-overview-heading"
            >
              <p className="seo-section-number">01 / {t('天体概览')}</p>
              <h2 id="profile-overview-heading">
                {t('认识{{name}}', { name })}
              </h2>
              <p className="profile-intro">{t(content.intro)}</p>
              {content.sections.map((section) => (
                <div className="profile-chapter" key={section.heading}>
                  <h3>{t(section.heading)}</h3>
                  <p>{t(section.text)}</p>
                </div>
              ))}
            </section>
            <section
              id="data"
              className="seo-section"
              aria-labelledby="profile-data-heading"
            >
              <p className="seo-section-number">02 / {t('关键数据')}</p>
              <h2 id="profile-data-heading">{t('核心参数')}</h2>
              <BodyFacts entry={entry} locale={locale} />
              {entry.kind === 'body' && entry.data.id === 'sun' && (
                <p className="profile-rotation-note">
                  {t('25.40 天是场景采用的单一近似自转周期，并非太阳所有纬度的共同周期。太阳等离子体存在差异自转：赤道约 25 天，极区约 36 天。')}{' '}
                  <a href="https://science.nasa.gov/sun/facts/">NASA</a>
                </p>
              )}
              {entry.kind === 'moon' && entry.data.id === 'moon-moon' && (
                <p>
                  <a href={eventDetailsPath(locale, 'moon-phases')}>
                    {t('为什么月相周期比绕地球公转周期更长？')}
                  </a>
                </p>
              )}
              {entry.kind === 'body' &&
                hasGiantEscapeVelocityNote(entry.data) && (
                  <p className="profile-escape-note">
                    {t(giantEscapeVelocityNote)}
                  </p>
                )}
              {entry.kind === 'body' && entry.data.id !== 'sun' && (
                <p>
                  {t(
                    '恒星日以远方恒星为参照；太阳日以太阳再次经过同一子午线为参照。',
                  )}
                </p>
              )}
              {entry.kind === 'body' && entry.data.id === 'saturn' && (
                <p>
                  {t('土星所列约 0.44401 天（10 小时 39 分 23 秒）采用 NASA 的 System III 无线电参考系；卡西尼号环震学估计的内部自转周期约为 10 小时 33 分 38 秒。两者测量方法不同，均非唯一确定的土星日长。')}{' '}
                  <a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html">NASA</a>{' · '}
                  <a href="https://www.jpl.nasa.gov/news/scientists-finally-know-what-time-it-is-on-saturn/">NASA/JPL</a>
                </p>
              )}
              <details className="profile-data-note">
                <summary className="detail-toggle">{t('数据与计算说明')}</summary>
                {entry.data.id === 'phaethon' && <p>JPL SBDB #1070 · J2000 · JD(TDB) 2461200.5 · AU / ° / d</p>}
                <p>
                  {t(
                    entry.kind === 'asteroid'
                      ? entry.data.id === 'phaethon' ? entry.data.intro : asteroidModelNote
                      : entry.kind === 'comet'
                        ? cometModelNote
                        : entry.data.id === 'sun'
                          ? '太阳没有固体表面，温度随层次变化，自转随纬度变化。'
                          : '半径采用平均值；轨道数据用于介绍天体的尺度与运动。',
                  )}
                </p>
                {entry.kind === 'body' &&
                  profileProperties(entry).some(
                    (property) => property.id === 'axialTilt',
                  ) && (
                    <p>
                      {t(axialTiltNote)}{' '}
                      <a
                        href={axialTiltSource}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t('NASA/NSSDC 行星资料表')}
                        <ArrowUpRight
                          className="external-arrow"
                          aria-hidden="true"
                        />
                      </a>
                    </p>
                  )}
                {entry.kind === 'body' && entry.data.id === 'uranus' && (
                  <p>{t(uranusTiltNote)}</p>
                )}
              </details>
            </section>
            <CuriosityList entry={entry} locale={locale} />
            <section
              id="sources"
              className="seo-section profile-sources"
              aria-labelledby="profile-sources-heading"
            >
              <p className="seo-section-number">04 / {t('资料来源')}</p>
              <h2 id="profile-sources-heading">{t('可信来源')}</h2>
              <a
                className="seo-source-link"
                href={profileSource}
                target="_blank"
                rel="noreferrer"
              >
                <span>
                  {entry.kind === 'asteroid'
                    ? entry.data.sourceName
                    : 'NASA Science'}{' '}
                  — {name}
                </span>
                <ArrowUpRight className="external-arrow" aria-hidden="true" />
              </a>
              {entry.data.id === 'sun' ? (
                <>
                  <a className="seo-source-link" href="https://science.nasa.gov/mission/sdo/" target="_blank" rel="noreferrer">
                    NASA · Solar Dynamics Observatory
                    <ArrowUpRight className="external-arrow" aria-hidden="true" />
                  </a>
                  <a className="seo-source-link" href="https://science.nasa.gov/mission/parker-solar-probe/" target="_blank" rel="noreferrer">
                    NASA · Parker Solar Probe
                    <ArrowUpRight className="external-arrow" aria-hidden="true" />
                  </a>
                </>
              ) : !(
                entry.kind === 'asteroid' &&
                entry.data.sourceName === 'NASA/JPL SBDB'
              ) && (
                <a
                  className="seo-source-link"
                  href={
                    entry.kind === 'asteroid'
                      ? `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${entry.data.number}`
                      : entry.kind === 'comet'
                        ? 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html'
                        : entry.kind === 'moon'
                          ? 'https://ssd.jpl.nasa.gov/sats/'
                          : 'https://ssd.jpl.nasa.gov/planets/'
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>JPL — {t('轨道数据')}</span>
                  <ArrowUpRight className="external-arrow" aria-hidden="true" />
                </a>
              )}
              <div id="image-credits" className="profile-image-credits">
                <h3>{t('图像与授权')}</h3>
                <p>
                  {t(
                    entry.kind === 'asteroid'
                      ? asteroidSurfaceNote
                      : entry.kind === 'comet'
                        ? cometVisualNote
                        : '图像基于已有贴图重新投影与布光，不代表实时观测照片。',
                  )}
                </p>
                <p>
                  {t('渲染贴图来源')}：<a href={credit.url}>{credit.name}</a> ·{' '}
                  <a href={credit.license}>{t('授权协议')}</a> ·{' '}
                  {t('渲染：ORBIT')}
                </p>
              </div>
            </section>
            <section
              className="profile-share-panel"
              aria-labelledby="profile-share-heading"
            >
              <Image
                src={squareImagePath(entry.data.id)}
                alt=""
                width={120}
                height={120}
                loading="lazy"
                unoptimized
              />
              <div>
                <h2 id="profile-share-heading">{t('分享这份天体档案')}</h2>
                <div className="profile-downloads">
                  <a href={squareImagePath(entry.data.id)} download>
                    {t('下载方形图')} ↓
                  </a>
                  <a href={ogImagePath(locale, entry.data.id)} download>
                    {t('下载横版图')} ↓
                  </a>
                </div>
                <p>
                  {t('保存图片时请保留素材署名与授权信息。')}{' '}
                  <a href="#image-credits">{t('图像与授权')}</a>
                </p>
              </div>
            </section>
          </div>
        </div>
        {related.length > 0 && (
          <nav
            className="seo-related"
            aria-labelledby="profile-related-heading"
          >
            <h2 id="profile-related-heading">{t('继续探索')}</h2>
            <ul>
              {related.map((item) => (
                <li key={item.data.id}>
                  <a href={bodyDetailsPath(locale, item.data.id)}>
                    <Image
                      src={entryImagePath(item)}
                      alt=""
                      width={160}
                      height={160}
                      loading="lazy"
                      unoptimized
                    />
                    <span>{entryName(item, locale)}</span>
                  </a>
                </li>
              ))}
            </ul>
            {relatedEvents.length > 0 && (
              <div className="event-related">
                <h3>{t('流星雨')}</h3>
                <p>
                  {t(entry.kind === 'comet' && entry.data.id === 'tempel-tuttle'
                    ? entry.data.fact
                    : entry.kind === 'asteroid' && entry.data.id === 'phaethon'
                      ? entry.data.intro
                      : '地球每年穿过哈雷彗星先前留下的碎屑，彗核无需同时靠近地球；下列季节是常年参考，并非精确预报。')}
                </p>
                <ul>
                  {relatedEvents.map((topic) => (
                    <li key={topic.id}>
                      <a href={eventDetailsPath(locale, topic.id)}>
                        <strong>{t(topic.name)}</strong>
                        <small>{t(topic.season)}</small>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </nav>
        )}
      </article>
      <footer className="seo-page-footer">
        <a href={explorerPath(locale)}>{t('返回太阳系观测台')}</a>
        <span className="seo-page-byline">
          ORBIT / orbits.observer
          <a href={privacyPath(locale)}>{t('隐私政策')}</a>
          <GitHubLink label={t('在 GitHub 查看源代码')} />
        </span>
      </footer>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
    </main>
  );
}
