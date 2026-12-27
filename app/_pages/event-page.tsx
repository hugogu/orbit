import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound, permanentRedirect } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import {
  eventCategory,
  eventTopic,
  eventTopics,
  topicsByCategory,
  type EventTopic,
} from '../../lib/event-guide';
import { publishedEarthApsides } from '../../lib/earth-apsides';
import {
  languages,
  localePath,
  resolveLocalePath,
  translator,
  type Locale,
} from '../../lib/i18n';
import EventForecastLinks from '../../components/event-forecast-links';
import GitHubLink from '../../components/github-link';
import LanguagePicker from '../../components/language-picker';
import ProfileShare from '../../components/profile-share';
import QuadrantidsForecast from '../../components/quadrantids-forecast';
import SolarEclipse2027Page, { eclipse2027Lead } from './solar-eclipse-2027-page';
import { solarEclipse2027 } from '../../lib/solar-eclipse-2027';
import { explorerHref } from '../../lib/share-view';
import EventOccurrencePage, {
  occurrenceMetadata,
} from './event-occurrence-page';
import {
  eventOccurrence,
  eventOccurrences,
  type EventOccurrence,
} from '../../lib/event-occurrences';
import {
  absoluteSiteUrl,
  bodyDetailsPath,
  catalogEntry,
  entryImagePath,
  eventDetailsPath,
  eventAction,
  eventPlanetPlannerTab,
  eventJsonLd,
  eventsIndexPath,
  eventTitle,
  explorerPath,
  privacyPath,
  serializeJsonLd,
  seoSiteName,
  solarEclipse2027Title,
  seoLocales,
  xDefaultLocale,
} from '../../lib/seo';

type PageProps = {
  params: Promise<{ locale: string; id: string }>;
};

type ResolvedPage =
  | {
      locale: Locale;
      topic: EventTopic;
      datedEclipse: boolean;
    }
  | {
      locale: Locale;
      occurrence: EventOccurrence;
    };

/** Averaged dates and rates describe a long-term pattern, not a given year. */
const dataNote =
  '活跃期、极大日期与出现率为多年平均值，实际情况每年略有差别；计划观测时请以当年的预报为准。';

function EarthApsisDates({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const formatDate = new Intl.DateTimeFormat(languages[locale].intl, {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'UTC',
    hourCycle: 'h23',
  });
  const { year, source, events } = publishedEarthApsides;
  return (
    <section className="seo-section" aria-labelledby="earth-apsis-dates">
      <h2 id="earth-apsis-dates">{t('{{year}} 年地球近日点与远日点', { year })}</h2>
      <dl className="seo-facts">
        {events.map(({ label, utc }) => (
          <div key={utc}>
            <dt>{t(label)}</dt>
            <dd><time dateTime={utc}>{formatDate.format(Date.parse(utc))} UTC</time></dd>
            <dd>
              <a className="seo-source-link" href={explorerHref(locale, 'earth', `t=${utc}&p=1`)}>
                {t('在 3D 中查看{{event}}', { event: t(label) })}
              </a>
            </dd>
          </div>
        ))}
      </dl>
      <a className="seo-source-link" href={source}>U.S. Naval Observatory (USNO)</a>
    </section>
  );
}

export function generateStaticParams() {
  // Vercel redirects this legacy URL before serving static files.
  const legacy =
    process.env.VERCEL === '1' ? [] : [{ id: 'saturn-opposition' }];
  return seoLocales.flatMap((locale) =>
    [...eventTopics, ...eventOccurrences, solarEclipse2027, ...legacy].map((topic) => ({
      locale: localePath(locale),
      id: topic.id,
    })),
  );
}

export const dynamicParams = false;

async function resolvePage(params: PageProps['params']): Promise<ResolvedPage> {
  const { locale: localeParam, id } = await params;
  const locale = resolveLocalePath(localeParam);
  if (!locale || localePath(locale) !== localeParam) notFound();
  if (id === 'saturn-opposition')
    permanentRedirect(eventDetailsPath(locale, eventOccurrences[0].id));
  const occurrence = eventOccurrence(id);
  if (occurrence) return { locale, occurrence };
  const datedEclipse = id === solarEclipse2027.id;
  const topic = eventTopic(datedEclipse ? solarEclipse2027.concept : id);
  if (!topic) notFound();
  return { locale, topic, datedEclipse };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const page = await resolvePage(params);
  if ('occurrence' in page)
    return occurrenceMetadata(page.occurrence, page.locale);
  const { locale, topic, datedEclipse } = page;
  const t = translator(locale);
  const title = datedEclipse ? solarEclipse2027Title(locale) : eventTitle(topic, locale);
  const description = t(datedEclipse ? eclipse2027Lead : topic.summary);
  const id = datedEclipse ? solarEclipse2027.id : topic.id;
  const canonical = absoluteSiteUrl(eventDetailsPath(locale, id));
  return {
    title,
    description,
    applicationName: seoSiteName,
    alternates: {
      canonical,
      languages: Object.fromEntries([
        ...seoLocales.map((item) => [
          languages[item].intl,
          absoluteSiteUrl(eventDetailsPath(item, id)),
        ]),
        ['x-default', absoluteSiteUrl(eventDetailsPath(xDefaultLocale, id))],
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
          url: absoluteSiteUrl('/og-image.png'),
          width: 1672,
          height: 941,
          type: 'image/png',
          alt: t(topic.name),
        },
      ],
    },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absoluteSiteUrl('/og-image.png')],
    },
  };
}

export default async function EventPage({ params }: PageProps) {
  const page = await resolvePage(params);
  if ('occurrence' in page)
    return <EventOccurrencePage event={page.occurrence} locale={page.locale} />;
  const { locale, topic, datedEclipse } = page;
  if (datedEclipse) return <SolarEclipse2027Page locale={locale} />;
  const t = translator(locale);
  const name = t(topic.name);
  const category = eventCategory(topic.category);
  const title = eventTitle(topic, locale);
  const description = t(topic.summary);
  const canonical = absoluteSiteUrl(eventDetailsPath(locale, topic.id));
  const jsonLd = eventJsonLd({ topic, locale, title, description, canonical });
  const related = topicsByCategory(topic.category).filter(
    (item) => item.id !== topic.id,
  );
  const relatedBodies = topic.bodies.flatMap((id) => {
    const entry = catalogEntry(id);
    return entry ? [entry] : [];
  });
  const navigation = [
    ['overview', t('事件概览')],
    ['data', t('关键数据')],
    ['observing', t('观测提示')],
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
              eventDetailsPath(item, topic.id),
            ]),
          )}
        />
      </header>
      <article className="seo-article">
        <nav className="seo-breadcrumb" aria-label={t('面包屑')}>
          <a href={explorerPath(locale)}>{t('返回总览')}</a>
          <span aria-hidden="true">/</span>
          <a href={eventsIndexPath(locale)}>{t('天象百科')}</a>
          <span aria-hidden="true">/</span>
          <span>{name}</span>
        </nav>
        <div className="event-cover">
          <p className="seo-eyebrow">
            {t(category.name)} <span>{topic.en}</span>
          </p>
          <h1>{name}</h1>
          <p className="profile-headline">{t(topic.headline)}</p>
          <p className="seo-lead">{description}</p>
          <div className="seo-actions">
            <a
              className="seo-primary-action"
              href={eventAction(topic, locale).path}
            >
              {t(eventAction(topic, locale).label)}
            </a>
            <ProfileShare
              locale={locale}
              title={title}
              url={canonical}
              label={t('分享这份介绍')}
              copiedLabel={t('链接已复制')}
              manualLabel={t('请复制下方链接')}
              copyLinkAriaLabel={t('复制链接')}
            />
          </div>
        </div>
        {topic.id === 'perihelion-aphelion' && <EarthApsisDates locale={locale} />}
        {topic.id === 'quadrantids' && <QuadrantidsForecast locale={locale} />}
        <dl className="profile-key-facts">
          {topic.facts.slice(0, 3).map((fact) => (
            <div key={fact.label}>
              <dt>{t(fact.label)}</dt>
              <dd>{t(fact.value)}</dd>
            </div>
          ))}
        </dl>
        <EventForecastLinks locale={locale} concept={topic.id} />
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
              aria-labelledby="event-overview-heading"
            >
              <p className="seo-section-number">01 / {t('事件概览')}</p>
              <h2 id="event-overview-heading">{t('认识{{name}}', { name })}</h2>
              <p className="profile-intro">{t(topic.intro)}</p>
              {topic.sections.map((section) => (
                <div className="profile-chapter" key={section.heading}>
                  <h3>{t(section.heading)}</h3>
                  <p>{t(section.text)}</p>
                </div>
              ))}
            </section>
            <section
              id="data"
              className="seo-section"
              aria-labelledby="event-data-heading"
            >
              <p className="seo-section-number">02 / {t('关键数据')}</p>
              <h2 id="event-data-heading">{t('核心参数')}</h2>
              <dl className="seo-facts">
                {topic.facts.map((fact) => (
                  <div key={fact.label}>
                    <dt>{t(fact.label)}</dt>
                    <dd>{t(fact.value)}</dd>
                  </div>
                ))}
                <div>
                  <dt>{t('发生频率')}</dt>
                  <dd>{t(topic.season)}</dd>
                </div>
              </dl>
              {topic.category === 'meteor-shower' && (
                <p>{t('ZHR（天顶每小时出现率）是辐射点位于天顶、天空晴朗且足够黑暗时的标准化峰值率，不是你所在地每小时实际可见的流星数。月光、光污染、云层或较低的辐射点通常会减少可见数量。')}</p>
              )}
              <details className="profile-data-note">
                <summary className="detail-toggle">{t('数据与计算说明')}</summary>
                <p>
                  {t(
                    eventPlanetPlannerTab(topic)
                      ? '周期是长期平均值，具体事件日期由近期天象按模拟时间独立计算；几何时刻与当地最佳观测时段并不相同。'
                      : dataNote,
                  )}
                </p>
              </details>
            </section>
            <section
              id="observing"
              className="seo-section"
              aria-labelledby="event-observing-heading"
            >
              <p className="seo-section-number">03 / {t('观测提示')}</p>
              <h2 id="event-observing-heading">{t('怎么看')}</h2>
              <ul className="event-observing">
                {topic.observing.map((tip) => (
                  <li key={tip}>{t(tip)}</li>
                ))}
              </ul>
            </section>
            <section
              id="sources"
              className="seo-section profile-sources"
              aria-labelledby="event-sources-heading"
            >
              <p className="seo-section-number">04 / {t('资料来源')}</p>
              <h2 id="event-sources-heading">{t('可信来源')}</h2>
              {topic.sources.map((source) => (
                <a
                  key={source.url}
                  className="seo-source-link"
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>{source.name}</span>
                  <ArrowUpRight className="external-arrow" aria-hidden="true" />
                </a>
              ))}
            </section>
          </div>
        </div>
        {related.length > 0 && (
          <nav
            className="event-related"
            aria-labelledby="event-related-heading"
          >
            <h2 id="event-related-heading">
              {t('更多{{category}}', { category: t(category.name) })}
            </h2>
            <ul>
              {related.map((item) => (
                <li key={item.id}>
                  <a href={eventDetailsPath(locale, item.id)}>
                    <strong>{t(item.name)}</strong>
                    <small>{t(item.season)}</small>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {relatedBodies.length > 0 && (
          <nav className="seo-related" aria-labelledby="event-bodies-heading">
            <h2 id="event-bodies-heading">{t('相关天体')}</h2>
            <ul>
              {relatedBodies.map((entry) => (
                <li key={entry.data.id}>
                  <a href={bodyDetailsPath(locale, entry.data.id)}>
                    {/* Build-time renders avoid a WebGL scene and an image-optimization server on static pages. */}
                    <Image
                      src={entryImagePath(entry)}
                      alt=""
                      width={160}
                      height={160}
                      loading="lazy"
                      unoptimized
                    />
                    <span>{t(entry.data.name)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </article>
      <footer className="seo-page-footer">
        <a href={eventsIndexPath(locale)}>{t('返回天象百科列表')}</a>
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
