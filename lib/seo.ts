import { solarEclipse2027 } from './solar-eclipse-2027';
import { comets, type Comet } from './comets';
import { asteroids, type Asteroid } from './asteroids';
import { eventCategory, eventTopics, type EventTopic } from './event-guide';
import { quadrantidsForecast } from './quadrantids-forecast';
import {
  occurrenceImagePath,
  occurrenceImageSize,
  occurrenceReferenceLocation,
  type EventOccurrence,
} from './event-occurrences';
import {
  languages,
  localePath,
  translator,
  type Locale,
  type Translate,
} from './i18n';
import { orbitingMoons, type OrbitingMoon } from './moon-orbits';
import { bodies, type Body } from './solar';
import { portraitPath, wideImagePath, portraitCredit } from './profile-images';
import { profileContent } from './profile-content';
import {
  profileProperties,
  propertyUnits,
  type ProfileProperty,
} from './profile-properties';
import {
  solarSystemItem,
  wikidataClasses,
  wikidataEntity,
  wikidataUrl,
} from './wikidata';

/** Permanent public origin used when a build does not provide an override. */
const fallbackSiteOrigin = 'https://orbits.observer';

/** Plain entity name for metadata and structured data; UI labels may be more decorative. */
export const seoSiteName = 'Orbits Observer';

export function normalizeSiteOrigin(value: string) {
  const candidate = value.trim();
  if (!candidate) return;
  const withProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(candidate)
    ? candidate
    : `https://${candidate}`;
  try {
    const url = new URL(withProtocol);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    return url.origin;
  } catch {
    return;
  }
}

/**
 * Override this during a build to use a different public hostname. This helper
 * is also imported by the client entry, so it must not assume `process` exists.
 */
export function resolveSiteOrigin(windowOrigin?: string) {
  const runtime = globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
  };
  const configured = runtime.process?.env?.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    const normalized = normalizeSiteOrigin(configured);
    if (normalized) return normalized;
  }
  const candidate =
    windowOrigin ??
    (typeof window !== 'undefined' ? window.location.origin : undefined);
  if (candidate) {
    const normalized = normalizeSiteOrigin(candidate);
    if (normalized) return normalized;
  }
  return fallbackSiteOrigin;
}

export const siteOrigin = resolveSiteOrigin();

export const seoLocales = Object.keys(languages) as Locale[];

/** The fallback international locale used for x-default hreflang annotations. */
export const xDefaultLocale: Locale = 'en';

export type CatalogEntry =
  | { kind: 'body'; data: Body }
  | { kind: 'moon'; data: OrbitingMoon }
  | { kind: 'asteroid'; data: Asteroid }
  | { kind: 'comet'; data: Comet };

export function catalogEntries(): CatalogEntry[] {
  return [
    ...bodies.map((data) => ({ kind: 'body' as const, data })),
    ...orbitingMoons.map((data) => ({ kind: 'moon' as const, data })),
    ...comets.map((data) => ({ kind: 'comet' as const, data })),
    ...asteroids.map((data) => ({ kind: 'asteroid' as const, data })),
  ];
}

export function homePath(locale: Locale) {
  return `/${localePath(locale)}`;
}

export function homeTitle(locale: Locale) {
  return translator(locale)('Orbits Observer：实时三维太阳系探索');
}

export function homeDescription(locale: Locale) {
  return translator(locale)(
    '从太阳到奥尔特云，探索运行中的三维太阳系。调节时间，走近行星，理解我们的宇宙家园。',
  );
}

export function catalogEntry(id: string): CatalogEntry | undefined {
  return catalogEntries().find((entry) => entry.data.id === id);
}

export function bodyDetailsPath(locale: Locale, id: string) {
  return `/${localePath(locale)}/bodies/${encodeURIComponent(id)}`;
}

/** Every profile's collection page, and the ancestor its breadcrumb climbs to. */
export function bodiesIndexPath(locale: Locale) {
  return `/${localePath(locale)}/bodies`;
}

export function starDetailsPath(locale: Locale, id: string) {
  return `/${localePath(locale)}/stars/${encodeURIComponent(id)}`;
}

/** The sky-event guide: one crawlable index plus one page per event concept. */
export function eventsIndexPath(locale: Locale) {
  return `/${localePath(locale)}/events`;
}

export function eventDetailsPath(locale: Locale, id: string) {
  return `/${localePath(locale)}/events/${encodeURIComponent(id)}`;
}

export function structuresIndexPath(locale: Locale) {
  return `/${localePath(locale)}/structures`;
}

export function structureDetailsPath(locale: Locale, slug: string) {
  return `${structuresIndexPath(locale)}/${encodeURIComponent(slug)}`;
}

export function privacyPath(locale: Locale) {
  return `/${localePath(locale)}/privacy`;
}

export function privacyTitle(locale: Locale) {
  return translator(locale)('隐私政策');
}

export function privacyDescription(locale: Locale) {
  return translator(locale)(
    '本页说明 ORBIT 如何处理数据：本地保存的显示设置、可选的定位与设备朝向，以及 Google Analytics 与 Vercel Analytics 等第三方服务。',
  );
}

export function aboutPath(locale: Locale) {
  return `/${localePath(locale)}/about`;
}

export function aboutTitle(locale: Locale) {
  return translator(locale)('关于与联系');
}

export function aboutDescription(locale: Locale) {
  return translator(locale)(
    'ORBIT 是什么、由谁维护，以及如何联系我们、报告问题或参与改进。',
  );
}

export function profileTitle(entry: CatalogEntry, locale: Locale) {
  const t = translator(locale);
  return t(
    profileContent[entry.data.id]?.seo?.title ??
      '{{name}}：结构、轨道与当前状态',
    { name: t(entry.data.name) },
  );
}

export function profileDescription(entry: CatalogEntry, locale: Locale) {
  return translator(locale)(
    profileContent[entry.data.id]?.seo?.description ?? entry.data.description,
  );
}

export function bodiesIndexTitle(locale: Locale) {
  return translator(locale)('天体档案：太阳、行星、卫星、小行星与彗星');
}

export function bodiesIndexDescription(locale: Locale) {
  return translator(locale)(
    '太阳、八颗行星与冥王星、有代表性的卫星，以及著名的小行星与彗星：每份档案都有核心参数、延伸阅读与可信来源。',
  );
}

export function eventsIndexTitle(locale: Locale) {
  return translator(locale)('天象百科：常见天文现象指南');
}

export function eventTitle(topic: EventTopic, locale: Locale) {
  const t = translator(locale);
  return t(topic.searchTitle ?? '{{name}}：成因、周期与观测', {
    name: t(topic.name),
  });
}

export function solarEclipse2027Title(locale: Locale) {
  const date = new Intl.DateTimeFormat(languages[locale].intl, {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(solarEclipse2027.peak);
  return translator(locale)('{{date}}日全食', { date });
}

export function occurrenceName(event: EventOccurrence, locale: Locale) {
  const date = new Intl.DateTimeFormat(languages[locale].intl, {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(event.peak);
  return translator(locale)('{{date}}土星冲日', { date });
}

export function occurrenceTitle(event: EventOccurrence, locale: Locale) {
  return translator(locale)('{{name}}：本次数据与天空位置', {
    name: occurrenceName(event, locale),
  });
}

export function occurrenceDescription(event: EventOccurrence, locale: Locale) {
  return translator(locale)(
    '{{name}}的预测时刻、距离、亮度与星环倾角，以及北京夜空中的土星位置图和观测时段。',
    { name: occurrenceName(event, locale) },
  );
}

export function occurrenceExplorerPath(event: EventOccurrence, locale: Locale) {
  const params = new URLSearchParams({
    lang: locale,
    t: new Date(event.peak - 60_000).toISOString(),
    p: '1',
    planner: 'opposition',
  });
  return `/?${params.toString()}#saturn`;
}

export function occurrenceSkyCaption(event: EventOccurrence, locale: Locale) {
  const time = new Intl.DateTimeFormat(languages[locale].intl, {
    dateStyle: 'long',
    timeStyle: 'short',
    hourCycle: 'h23',
    timeZone: 'UTC',
  }).format(
    event.chartTime + occurrenceReferenceLocation.utcOffset * 3_600_000,
  );
  return translator(locale)(
    '预测星图：{{time}}（UTC+8），北京（39.9042° N，116.4074° E，海拔 43 米）。',
    { time },
  );
}

/** Build-time generated social preview for one localized profile. */
export function ogImagePath(locale: Locale, id: string) {
  return wideImagePath(locale, id);
}

/** A local surface illustration keeps profile pages useful when the 3D scene is not loaded. */
export function entryImagePath(entry: CatalogEntry) {
  return portraitPath(entry.data.id);
}

export function explorerPath(locale: Locale, id?: string) {
  const hash = id ? `#${encodeURIComponent(id)}` : '';
  return `/?lang=${encodeURIComponent(locale)}${hash}`;
}

export function lunarPlannerPath(locale: Locale) {
  return `${explorerPath(locale)}&planner=lunar`;
}

export function eventPlanetPlannerTab(
  topic: EventTopic,
): 'opposition' | 'transit' | 'elongation' | 'conjunction' | undefined {
  if (topic.id === 'transit') return 'transit';
  if (topic.id === 'opposition') return 'opposition';
  if (topic.id === 'elongation') return 'elongation';
  if (topic.id === 'conjunction') return 'conjunction';
}

export function eventAction(topic: EventTopic, locale: Locale) {
  if (topic.id === 'quadrantids') {
    const params = new URLSearchParams({
      lang: locale,
      t: quadrantidsForecast.peak,
      p: '1',
    });
    return {
      path: `/?${params.toString()}#moon-moon`,
      label: '在 3D 中查看极大时的月相',
    };
  }
  if (topic.id === 'lunar-eclipse')
    return { path: lunarPlannerPath(locale), label: '查询月食时间' };
  const tab = eventPlanetPlannerTab(topic);
  if (tab) {
    return {
      path: `${explorerPath(locale)}&planner=${tab}`,
      label: {
        opposition: '查询行星冲日时间',
        transit: '查询行星凌日时间',
        elongation: '查询水星和金星大距时间',
        conjunction: '查询月球与行星合相时间',
      }[tab],
    };
  }
  return {
    path: explorerPath(locale, topic.bodies[0]),
    label: '在 3D 观测台中观察',
  };
}

export function absoluteSiteUrl(path: string) {
  return new URL(path, `${siteOrigin}/`).toString();
}

export function serializeJsonLd(value: object) {
  const serialized = JSON.stringify(value);
  return serialized.replace(
    /[<>&]/g,
    (character) =>
      `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

function entryLocalizedName(entry: CatalogEntry, locale: Locale) {
  return translator(locale)(entry.data.name);
}

/**
 * The body's names in the other catalogues. The explorer's capitalised labels
 * ("EARTH", "1P / HALLEY") are typography rather than names, so they stay out.
 */
function alternateNames(entry: CatalogEntry, locale: Locale) {
  const name = entryLocalizedName(entry, locale);
  return [
    ...new Set(seoLocales.map((item) => entryLocalizedName(entry, item))),
  ].filter((item) => item !== name);
}

export type Crumb = { name: string; path: string };

/**
 * The pages a profile sits under, outermost first: the collection page, then
 * a moon's own planet. The visible breadcrumb and the structured one both
 * read this, so neither can climb somewhere the other does not.
 */
export function profileAncestors(entry: CatalogEntry, locale: Locale) {
  const t = translator(locale);
  const ancestors: Crumb[] = [
    { name: t('天体档案'), path: bodiesIndexPath(locale) },
  ];
  if (entry.kind === 'moon') {
    const planet = bodies.find((body) => body.id === entry.data.parentId);
    if (planet)
      ancestors.push({
        name: t(planet.name),
        path: bodyDetailsPath(locale, planet.id),
      });
  }
  return ancestors;
}

export type BodiesIndexSection = {
  id: string;
  name: string;
  en: string;
  summary: string;
  /** A moon group names its planet; the other sections hold one group. */
  groups: { planet?: Body; entries: CatalogEntry[] }[];
};

/** The collection page's sections in reading order, moons under their planets. */
export function bodiesIndexSections(): BodiesIndexSection[] {
  const entries = catalogEntries();
  const ofKind = (kind: CatalogEntry['kind']) =>
    entries.filter((entry) => entry.kind === kind);
  const moons = ofKind('moon');
  return [
    {
      id: 'planets',
      name: '太阳、行星与冥王星',
      en: 'Sun, planets and Pluto',
      summary:
        '一颗恒星、八颗行星，以及 2006 年起归入矮行星的冥王星，按与太阳的距离排列。',
      groups: [{ entries: ofKind('body') }],
    },
    {
      id: 'moons',
      name: '卫星',
      en: 'Moons',
      summary:
        '天然卫星绕行星运行。这里按所属行星收录有代表性的卫星，并非完整名录：新的小卫星仍在不断被发现。',
      groups: bodies.flatMap((planet) => {
        const own = moons.filter(
          (entry) => entry.kind === 'moon' && entry.data.parentId === planet.id,
        );
        return own.length ? [{ planet, entries: own }] : [];
      }),
    },
    {
      id: 'asteroids',
      name: '小行星',
      en: 'Asteroids',
      summary:
        '绕太阳运行的岩质小天体：几颗主带中的大型小行星，以及探测器近距离造访过的近地小行星。谷神星是主带中唯一的矮行星。',
      groups: [{ entries: ofKind('asteroid') }],
    },
    {
      id: 'comets',
      name: '彗星',
      en: 'Comets',
      summary:
        '由冰与尘埃组成的小天体。靠近太阳时，受热的彗核释放气体和尘埃，形成彗发与彗尾。',
      groups: [{ entries: ofKind('comet') }],
    },
  ];
}

function profileImageMetadata(
  image: string,
  credit: ReturnType<typeof portraitCredit>,
) {
  return {
    '@type': 'ImageObject',
    contentUrl: image,
    width: 1000,
    height: 1000,
    acquireLicensePage: absoluteSiteUrl(credit.url),
    license: credit.license,
    creator: {
      '@type': 'Organization',
      name: seoSiteName,
      url: siteOrigin,
    },
    copyrightNotice: `Source attribution: ${credit.name}; adapted and rendered by ORBIT.`,
    creditText: `${credit.name}; rendered by ORBIT`,
  };
}

function organizationNode() {
  return {
    '@type': 'Organization',
    '@id': `${siteOrigin}#organization`,
    name: seoSiteName,
    url: siteOrigin,
    logo: {
      '@type': 'ImageObject',
      url: absoluteSiteUrl('/og-image.png'),
    },
  };
}

function websiteNode(locale: Locale) {
  return {
    '@type': 'WebSite',
    '@id': `${siteOrigin}#website`,
    name: seoSiteName,
    alternateName: ['ORBIT', 'orbits.observer'],
    url: absoluteSiteUrl('/'),
    publisher: { '@id': `${siteOrigin}#organization` },
    inLanguage: languages[locale].intl,
  };
}

function breadcrumbNode(id: string, trail: { name: string; item: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    '@id': id,
    itemListElement: trail.map((step, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: step.name,
      item: step.item,
    })),
  };
}

/** Every catalogue entry is contained in it; the landing page is about it. */
function solarSystemNode(locale: Locale) {
  return {
    '@type': 'Place',
    '@id': `${siteOrigin}#solar-system`,
    name: translator(locale)('太阳系'),
    sameAs: wikidataUrl(solarSystemItem),
  };
}

function propertyValue(property: ProfileProperty, t: Translate) {
  const unit = property.unit && propertyUnits[property.unit];
  return {
    '@type': 'PropertyValue',
    propertyID: property.id,
    name: t(property.label),
    value:
      typeof property.value === 'number' ? property.value : t(property.value),
    ...(unit && { unitCode: unit.code, unitText: unit.symbol }),
  };
}

/** Structured data shared by every crawlable celestial profile. */
export function profileJsonLd({
  entry,
  locale,
  title,
  description,
  canonical,
}: {
  entry: CatalogEntry;
  locale: Locale;
  title: string;
  description: string;
  canonical: string;
}) {
  const t = translator(locale);
  const name = entryLocalizedName(entry, locale);
  const image = absoluteSiteUrl(entryImagePath(entry));
  const organizationId = `${siteOrigin}#organization`;
  const websiteId = `${siteOrigin}#website`;
  const celestialId = `${canonical}#astronomical-body`;
  const webpageId = `${canonical}#webpage`;
  const breadcrumbId = `${canonical}#breadcrumb`;
  const credit = portraitCredit(entry);
  const identity = wikidataEntity(entry.data.id);
  const solarSystem = solarSystemNode(locale);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      websiteNode(locale),
      solarSystem,
      {
        // schema.org has no celestial-body type: `AstronomicalBody` is not in
        // the vocabulary, and a validator discards it together with every
        // `about` that names it. A body is a `Place`; Wikidata says which.
        '@type': 'Place',
        '@id': celestialId,
        additionalType: wikidataUrl(wikidataClasses[identity.class]),
        name,
        alternateName: alternateNames(entry, locale),
        identifier: entry.data.id,
        description,
        image,
        url: canonical,
        sameAs: wikidataUrl(identity.item),
        mainEntityOfPage: { '@id': webpageId },
        containedInPlace: { '@id': solarSystem['@id'] },
        additionalProperty: profileProperties(entry).map((property) =>
          propertyValue(property, t),
        ),
      },
      breadcrumbNode(breadcrumbId, [
        { name: 'ORBIT', item: absoluteSiteUrl('/') },
        ...profileAncestors(entry, locale).map((step) => ({
          name: step.name,
          item: absoluteSiteUrl(step.path),
        })),
        { name, item: canonical },
      ]),
      {
        '@type': 'LearningResource',
        '@id': `${canonical}#learning-resource`,
        url: canonical,
        name: title,
        description,
        learningResourceType: 'interactive astronomy profile',
        educationalLevel: 'Beginner',
        inLanguage: languages[locale].intl,
        provider: { '@id': organizationId },
        author: { '@id': organizationId },
        about: { '@id': celestialId },
        image,
      },
      {
        '@type': 'WebPage',
        '@id': webpageId,
        url: canonical,
        name: title,
        description,
        inLanguage: languages[locale].intl,
        isPartOf: { '@id': websiteId },
        primaryImageOfPage: profileImageMetadata(image, credit),
        about: { '@id': celestialId },
        mainEntity: { '@id': celestialId },
        breadcrumb: { '@id': breadcrumbId },
      },
    ],
  };
}

/** Structured data for the collection page that lists every profile. */
export function bodiesIndexJsonLd({
  locale,
  title,
  description,
  canonical,
}: {
  locale: Locale;
  title: string;
  description: string;
  canonical: string;
}) {
  const t = translator(locale);
  const breadcrumbId = `${canonical}#breadcrumb`;
  const listId = `${canonical}#bodies`;
  const entries = bodiesIndexSections().flatMap((section) =>
    section.groups.flatMap((group) => group.entries),
  );
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      websiteNode(locale),
      breadcrumbNode(breadcrumbId, [
        { name: 'ORBIT', item: absoluteSiteUrl('/') },
        { name: t('天体档案'), item: canonical },
      ]),
      {
        '@type': 'ItemList',
        '@id': listId,
        name: t('天体档案'),
        numberOfItems: entries.length,
        itemListElement: entries.map((entry, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: entryLocalizedName(entry, locale),
          url: absoluteSiteUrl(bodyDetailsPath(locale, entry.data.id)),
        })),
      },
      {
        '@type': 'CollectionPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        inLanguage: languages[locale].intl,
        isPartOf: { '@id': `${siteOrigin}#website` },
        mainEntity: { '@id': listId },
        breadcrumb: { '@id': breadcrumbId },
      },
    ],
  };
}

/** Structured data for the interactive observatory landing page. */
export function homeJsonLd(locale: Locale = 'en', canonicalUrl?: string) {
  const organizationId = `${siteOrigin}#organization`;
  const websiteId = `${siteOrigin}#website`;
  const t = translator(locale);
  const description = t(
    '从太阳到奥尔特云，探索运行中的三维太阳系。调节时间，走近行星，理解我们的宇宙家园。',
  );
  const targetUrl = canonicalUrl ?? absoluteSiteUrl('/');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: seoSiteName,
        alternateName: ['ORBIT', 'orbits.observer'],
        url: absoluteSiteUrl('/'),
        description,
        publisher: { '@id': organizationId },
        inLanguage: seoLocales.map((item) => languages[item].intl),
      },
      {
        '@type': 'LearningResource',
        '@id': `${targetUrl}#learning-resource`,
        name: seoSiteName,
        description,
        url: targetUrl,
        learningResourceType: 'interactive astronomy simulation',
        educationalLevel: 'Beginner',
        inLanguage: seoLocales.map((item) => languages[item].intl),
        provider: { '@id': organizationId },
        about: solarSystemNode(locale),
      },
    ],
  };
}

/** The term set both event pages point at, so a topic declares its collection. */
function eventTermSet(locale: Locale) {
  const index = absoluteSiteUrl(eventsIndexPath(locale));
  return {
    '@type': 'DefinedTermSet',
    '@id': `${index}#event-guide`,
    name: eventsIndexTitle(locale),
    url: index,
  };
}

function eventTermNode(topic: EventTopic, locale: Locale, id: string) {
  const t = translator(locale);
  return {
    '@type': 'DefinedTerm',
    '@id': id,
    name: t(topic.name),
    alternateName: topic.en,
    identifier: topic.id,
    termCode: topic.id,
    description: t(topic.summary),
    url: absoluteSiteUrl(eventDetailsPath(locale, topic.id)),
    inDefinedTermSet: {
      '@id': `${absoluteSiteUrl(eventsIndexPath(locale))}#event-guide`,
    },
  };
}

/** Structured data for the sky-event guide index. */
export function eventsIndexJsonLd({
  locale,
  title,
  description,
  canonical,
}: {
  locale: Locale;
  title: string;
  description: string;
  canonical: string;
}) {
  const t = translator(locale);
  const breadcrumbId = `${canonical}#breadcrumb`;
  const termSet = eventTermSet(locale);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      websiteNode(locale),
      breadcrumbNode(breadcrumbId, [
        { name: 'ORBIT', item: absoluteSiteUrl('/') },
        { name: t('天象百科'), item: canonical },
      ]),
      {
        ...termSet,
        description,
        hasDefinedTerm: eventTopics.map((topic) => ({
          '@type': 'DefinedTerm',
          name: t(topic.name),
          alternateName: topic.en,
          termCode: topic.id,
          description: t(topic.summary),
          url: absoluteSiteUrl(eventDetailsPath(locale, topic.id)),
        })),
      },
      {
        '@type': 'CollectionPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        inLanguage: languages[locale].intl,
        isPartOf: { '@id': `${siteOrigin}#website` },
        mainEntity: { '@id': termSet['@id'] },
        breadcrumb: { '@id': breadcrumbId },
      },
    ],
  };
}

/** Structured data for one sky-event topic. */
export function eventJsonLd({
  topic,
  locale,
  title,
  description,
  canonical,
}: {
  topic: EventTopic;
  locale: Locale;
  title: string;
  description: string;
  canonical: string;
}) {
  const t = translator(locale);
  const organizationId = `${siteOrigin}#organization`;
  const termId = `${canonical}#sky-event`;
  const breadcrumbId = `${canonical}#breadcrumb`;
  const image = absoluteSiteUrl('/og-image.png');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      websiteNode(locale),
      eventTermNode(topic, locale, termId),
      breadcrumbNode(breadcrumbId, [
        { name: 'ORBIT', item: absoluteSiteUrl('/') },
        { name: t('天象百科'), item: absoluteSiteUrl(eventsIndexPath(locale)) },
        { name: t(topic.name), item: canonical },
      ]),
      {
        '@type': 'LearningResource',
        '@id': `${canonical}#learning-resource`,
        url: canonical,
        name: title,
        description,
        learningResourceType: 'sky event guide',
        educationalLevel: 'Beginner',
        inLanguage: languages[locale].intl,
        provider: { '@id': organizationId },
        author: { '@id': organizationId },
        about: { '@id': termId },
        teaches: t(eventCategory(topic.category).name),
        image,
      },
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        inLanguage: languages[locale].intl,
        isPartOf: { '@id': `${siteOrigin}#website` },
        about: { '@id': termId },
        breadcrumb: { '@id': breadcrumbId },
      },
    ],
  };
}

export function solarEclipse2027JsonLd(locale: Locale, description: string) {
  const t = translator(locale);
  const event = solarEclipse2027;
  const headline = solarEclipse2027Title(locale);
  const canonical = absoluteSiteUrl(eventDetailsPath(locale, event.id));
  const concept = absoluteSiteUrl(eventDetailsPath(locale, event.concept));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      websiteNode(locale),
      breadcrumbNode(`${canonical}#breadcrumb`, [
        { name: 'ORBIT', item: absoluteSiteUrl('/') },
        { name: t('天象百科'), item: absoluteSiteUrl(eventsIndexPath(locale)) },
        { name: t('日食'), item: concept },
        { name: headline, item: canonical },
      ]),
      {
        '@type': 'Article',
        '@id': `${canonical}#article`,
        headline,
        description,
        url: canonical,
        inLanguage: languages[locale].intl,
        temporalCoverage: new Date(event.peak).toISOString(),
        about: { '@id': `${concept}#sky-event` },
        author: { '@id': `${siteOrigin}#organization` },
        publisher: { '@id': `${siteOrigin}#organization` },
      },
    ],
  };
}

/** A dated forecast is an article about an occurrence, not another defined term. */
export function occurrenceJsonLd(event: EventOccurrence, locale: Locale) {
  const t = translator(locale);
  const canonical = absoluteSiteUrl(eventDetailsPath(locale, event.id));
  const concept = absoluteSiteUrl(eventDetailsPath(locale, event.concept));
  const imageId = `${canonical}#sky-chart`;
  const image = absoluteSiteUrl(occurrenceImagePath(event, locale));
  const title = occurrenceTitle(event, locale);
  const description = occurrenceDescription(event, locale);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      websiteNode(locale),
      breadcrumbNode(`${canonical}#breadcrumb`, [
        { name: 'ORBIT', item: absoluteSiteUrl('/') },
        { name: t('天象百科'), item: absoluteSiteUrl(eventsIndexPath(locale)) },
        { name: t('冲'), item: concept },
        { name: occurrenceName(event, locale), item: canonical },
      ]),
      {
        '@type': 'ImageObject',
        '@id': imageId,
        contentUrl: image,
        width: occurrenceImageSize.width,
        height: occurrenceImageSize.height,
        caption: occurrenceSkyCaption(event, locale),
        contentLocation: {
          '@type': 'Place',
          name: t('北京'),
          geo: {
            '@type': 'GeoCoordinates',
            latitude: occurrenceReferenceLocation.latitude,
            longitude: occurrenceReferenceLocation.longitude,
          },
        },
      },
      {
        '@type': 'Article',
        '@id': `${canonical}#article`,
        headline: title,
        description,
        url: canonical,
        inLanguage: languages[locale].intl,
        temporalCoverage: new Date(event.peak).toISOString(),
        about: { '@id': `${concept}#sky-event` },
        author: { '@id': `${siteOrigin}#organization` },
        publisher: { '@id': `${siteOrigin}#organization` },
        image: { '@id': imageId },
        mainEntityOfPage: { '@id': `${canonical}#webpage` },
      },
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        inLanguage: languages[locale].intl,
        isPartOf: { '@id': `${siteOrigin}#website` },
        mainEntity: { '@id': `${canonical}#article` },
        primaryImageOfPage: { '@id': imageId },
        breadcrumb: { '@id': `${canonical}#breadcrumb` },
      },
    ],
  };
}
