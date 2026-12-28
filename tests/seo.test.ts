import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AboutPage from '../app/_pages/about-page';
import BodyPage from '../app/_pages/body-page';
import EventPage from '../app/_pages/event-page';
import EventForecastLinks from '../components/event-forecast-links';
import {
  aboutPath,
  aboutDescription,
  aboutTitle,
  absoluteSiteUrl,
  bodiesIndexDescription,
  bodiesIndexJsonLd,
  bodiesIndexPath,
  bodiesIndexSections,
  bodiesIndexTitle,
  bodyDetailsPath,
  catalogEntries,
  catalogEntry,
  entryImagePath,
  eventDetailsPath,
  eventJsonLd,
  eventsIndexJsonLd,
  eventsIndexPath,
  eventsIndexTitle,
  eventTitle,
  explorerPath,
  homeDescription,
  homeJsonLd,
  homePath,
  homeTitle,
  lunarPlannerPath,
  normalizeSiteOrigin,
  ogImagePath,
  occurrenceJsonLd,
  privacyPath,
  privacyDescription,
  privacyTitle,
  profileAncestors,
  profileDescription,
  profileJsonLd,
  profileTitle,
  resolveSiteOrigin,
  serializeJsonLd,
  siteOrigin,
  seoSiteName,
  seoLocales,
  xDefaultLocale,
  type CatalogEntry,
} from '../lib/seo';
import { eventCategories, eventTopics, eventTopic } from '../lib/event-guide';
import { namedStars } from '../lib/named-stars';
import { dawnTour, dawnTourStep } from '../lib/dawn-tour';
import { solarEclipse2027 } from '../lib/solar-eclipse-2027';
import { eventOccurrences, publishedEventForecasts } from '../lib/event-occurrences';
import { portraitCredit } from '../lib/profile-images';
import {
  extraFacts,
  giantEscapeVelocityNote,
  hasGiantEscapeVelocityNote,
  physicalParameters,
} from '../lib/physical-facts';
import { profileContent } from '../lib/profile-content';
import {
  profileProperties,
  profileOrbitalPeriodLabel,
  propertyUnits,
  profileRotationFact,
  profileAxialTilt,
  axialTiltNote,
  uranusTiltNote,
} from '../lib/profile-properties';
import { bodies, regions } from '../lib/solar';
import { comets } from '../lib/comets';
import {
  solarSystemItem,
  wikidataClasses,
  wikidataEntities,
  wikidataUrl,
} from '../lib/wikidata';
import { getMessages, languages, localePath, translator, type Locale } from '../lib/i18n';
import { renderSitemap, sitemapEntries } from '../lib/sitemap';
import { metadata as siteMetadata } from '../app/site-metadata';
import { htmlTagAttributes } from '../scripts/lib/html-tags';

void test('every language has observatory overview copy', () => {
  const copy = [
    '在三维太阳系中探索行星、卫星、小行星和彗星。选择天体跟随它运行，暂停或跳转日期，比较不同时刻的轨道和天体位置。',
    '模拟时钟以 UTC 为准，支持 1700 至 2200 年。可分别调整天体大小与距离的显示比例，也可以从地表视角查看指定地点的天空。',
  ];
  for (const locale of seoLocales) {
    const messages = getMessages(locale);
    for (const key of copy) assert.ok(Object.hasOwn(messages, key), locale);
  }
});

const explorerLayout = readFileSync(
  new URL('../app/(explorer)/layout.tsx', import.meta.url),
  'utf8',
);
const explorerPage = readFileSync(
  new URL('../app/(explorer)/page.tsx', import.meta.url),
  'utf8',
);
const localizedLayout = readFileSync(
  new URL('../app/(localized)/[locale]/layout.tsx', import.meta.url),
  'utf8',
);
const rootProviders = readFileSync(
  new URL('../app/root-providers.tsx', import.meta.url),
  'utf8',
);
const bodyNavigation = readFileSync(
  new URL('../components/body-navigation.tsx', import.meta.url),
  'utf8',
);
const homePage = readFileSync(
  new URL('../app/_pages/home-page.tsx', import.meta.url),
  'utf8',
);
const physicalFacts = readFileSync(
  new URL('../components/physical-facts.tsx', import.meta.url),
  'utf8',
);
const bodyPage = readFileSync(
  new URL('../app/_pages/body-page.tsx', import.meta.url),
  'utf8',
);

void test('body profile keeps its action and key facts before the portrait', async () => {
  const html = renderToStaticMarkup(await BodyPage({
    params: Promise.resolve({ locale: 'en-US', id: 'earth' }),
  }));
  const action = html.indexOf('class="seo-primary-action"');
  const facts = html.indexOf('class="profile-key-facts"');
  const portrait = html.indexOf('class="seo-hero"');
  assert.ok(html.includes('class="profile-cover body-profile-cover"'));
  assert.ok(action >= 0 && action < facts && facts < portrait);
  assert.equal(html.match(/class="seo-primary-action"/g)?.length, 1);
});

void test('solar profile shows the expanded chapters and mission sources in all locales', async () => {
  for (const locale of Object.keys(languages) as Locale[]) {
    const html = renderToStaticMarkup(await BodyPage({
      params: Promise.resolve({ locale: languages[locale].route, id: 'sun' }),
    }));
    const t = translator(locale);
    assert.equal(profileContent.sun.sections.length, 6);
    for (const { heading, text } of profileContent.sun.sections) {
      for (const key of [heading, text]) {
        assert.ok(Object.hasOwn(languages[locale].messages, key), locale + ' ' + key);
        assert.ok(html.includes(renderToStaticMarkup(t(key))), locale + ' ' + key);
      }
    }
    assert.ok(html.includes(renderToStaticMarkup(t('年龄（约）'))), locale);
    const rotationNote = '25.40 天是场景采用的单一近似自转周期，并非太阳所有纬度的共同周期。太阳等离子体存在差异自转：赤道约 25 天，极区约 36 天。';
    assert.ok(Object.hasOwn(languages[locale].messages, rotationNote), locale);
    assert.ok(html.includes(renderToStaticMarkup(t(rotationNote))), locale);
    assert.match(html, /class="profile-rotation-note"/);
    assert.match(html, /href="https:\/\/science\.nasa\.gov\/sun\/facts\/"/);
    assert.match(html, /1[.,]99 × 10³⁰ kg/);
    assert.match(html, /https:\/\/science\.nasa\.gov\/mission\/parker-solar-probe\//);
    assert.match(html, /https:\/\/science\.nasa\.gov\/mission\/sdo\//);
  }
});

void test('Uranus profile identifies listed moons as examples in every locale', async () => {
  for (const locale of Object.keys(languages) as Locale[]) {
    const html = renderToStaticMarkup(await BodyPage({
      params: Promise.resolve({ locale: languages[locale].route, id: 'uranus' }),
    }));
    const t = translator(locale);
    assert.ok(html.includes(renderToStaticMarkup(t('代表性天然卫星'))), locale);
    assert.ok(html.includes(renderToStaticMarkup(t('例如天卫三、天卫四'))), locale);
    assert.ok(!html.includes(renderToStaticMarkup(t('包括天卫三、天卫四'))), locale);
    assert.ok(Object.hasOwn(languages[locale].messages, uranusTiltNote), locale);
    assert.ok(html.includes(renderToStaticMarkup(t(uranusTiltNote))), locale);
    assert.match(html, /97[.,]77°/);
    assert.match(html, /82[.,]23°/);
  }
});

void test('Moon orbital period links to the localized phase guide', async () => {
  const key = '为什么月相周期比绕地球公转周期更长？';
  for (const locale of Object.keys(languages) as Locale[]) {
    const route = languages[locale].route;
    const html = renderToStaticMarkup(await BodyPage({
      params: Promise.resolve({ locale: route, id: 'moon-moon' }),
    }));
    assert.ok(Object.hasOwn(languages[locale].messages, key), locale);
    assert.ok(html.includes(renderToStaticMarkup(translator(locale)(key))), locale);
    assert.ok(html.includes(`href="/${route}/events/moon-phases"`), locale);
    assert.match(html, /27[.,]322/);
  }
});

void test('planet profiles link orbital neighbors and every catalogued moon', async () => {
  const cases = {
    saturn: [
      'jupiter',
      'uranus',
      'moon-mimas',
      'moon-enceladus',
      'moon-tethys',
      'moon-dione',
      'moon-rhea',
      'moon-titan',
      'moon-iapetus',
      'moon-phoebe',
    ],
    uranus: [
      'saturn',
      'neptune',
      'moon-ariel',
      'moon-umbriel',
      'moon-titania',
      'moon-oberon',
      'moon-miranda',
    ],
    earth: ['venus', 'mars', 'moon-moon'],
  };

  for (const locale of ['en', 'zh-CN', 'ja'] as const) {
    for (const [id, expected] of Object.entries(cases)) {
      const page = await BodyPage({
        params: Promise.resolve({ locale: languages[locale].route, id }),
      });
      const html = renderToStaticMarkup(page);
      const related = html.match(
        /<nav class="seo-related"[\s\S]*?<\/nav>/,
      )?.[0];
      assert.ok(related, `${locale} ${id}: related navigation exists`);
      const links = [...related.matchAll(/<a href="([^"]+)"/g)].map(
        ([, href]) => href,
      );
      assert.deepEqual(
        links,
        expected.map((bodyId) => bodyDetailsPath(locale, bodyId)),
        `${locale} ${id}`,
      );
    }
  }
});

void test('Halley profile links both meteor guides and each guide links back in every locale', async () => {
  const ids = ['eta-aquariids', 'orionids'];
  for (const locale of seoLocales) {
    const route = languages[locale].route;
    const profile = renderToStaticMarkup(
      await BodyPage({
        params: Promise.resolve({ locale: route, id: 'halley' }),
      }),
    );
    const related = profile.match(
      /<nav class="seo-related"[\s\S]*?<\/nav>/,
    )?.[0];
    assert.ok(related, `${locale}: related navigation exists`);
    assert.match(related, /<h3>[^<]+<\/h3>/);
    assert.ok(
      related.includes(
        renderToStaticMarkup(
          translator(locale)(
            '地球每年穿过哈雷彗星先前留下的碎屑，彗核无需同时靠近地球；下列季节是常年参考，并非精确预报。',
          ),
        ),
      ),
    );
    for (const id of ids) {
      const topic = eventTopic(id)!;
      const path = eventDetailsPath(locale, id);
      assert.equal(
        related.split(`href="${path}"`).length - 1,
        1,
        `${locale}: ${id} appears once`,
      );
      assert.ok(
        related.includes(renderToStaticMarkup(translator(locale)(topic.season))),
        `${locale}: ${id} season`,
      );
      const guide = renderToStaticMarkup(
        await EventPage({ params: Promise.resolve({ locale: route, id }) }),
      );
      assert.ok(
        guide.includes(`href="${bodyDetailsPath(locale, 'halley')}"`),
        `${locale}: ${id} return link`,
      );
    }
  }
});

void test('55P profile and Leonids guide link to each other in every locale', async () => {
  for (const locale of seoLocales) {
    const route = languages[locale].route;
    const profile = renderToStaticMarkup(
      await BodyPage({ params: Promise.resolve({ locale: route, id: 'tempel-tuttle' }) }),
    );
    assert.ok(profile.includes(`href="${eventDetailsPath(locale, 'leonids')}"`));
    assert.ok(profile.includes(renderToStaticMarkup(translator(locale)(comets.find((item) => item.id === 'tempel-tuttle')!.fact))));
    const guide = renderToStaticMarkup(
      await EventPage({ params: Promise.resolve({ locale: route, id: 'leonids' }) }),
    );
    assert.ok(guide.includes(`href="${bodyDetailsPath(locale, 'tempel-tuttle')}"`));
  }
});

void test('profile texture credits describe a rendering asset in every language', () => {
  assert.match(bodyPage, /t\('渲染贴图来源'\)/);
  assert.doesNotMatch(bodyPage, /t\('表面素材'\)/);
  const labels: Record<Locale, string> = {
    'zh-CN': '渲染贴图来源',
    en: 'Texture source',
    ja: 'レンダリング用テクスチャの出典',
    nl: 'Textuurbron',
    pt: 'Origem da textura',
    de: 'Texturquelle',
    ko: '텍스처 출처',
    es: 'Fuente de la textura',
    fr: 'Source de la texture',
    it: 'Fonte della texture',
    ru: 'Источник текстуры',
    tr: 'Doku kaynağı',
  };
  assert.deepEqual(Object.keys(labels).sort(), Object.keys(languages).sort());
  for (const [locale, label] of Object.entries(labels) as [Locale, string][])
    assert.equal(translator(locale)('渲染贴图来源'), label, locale);
});
const profileShare = readFileSync(
  new URL('../components/profile-share.tsx', import.meta.url),
  'utf8',
);
const notFoundPage = readFileSync(
  new URL('../app/not-found.tsx', import.meta.url),
  'utf8',
);
const eventsPage = readFileSync(
  new URL('../app/_pages/events-page.tsx', import.meta.url),
  'utf8',
);
const eventPage = readFileSync(
  new URL('../app/_pages/event-page.tsx', import.meta.url),
  'utf8',
);
const privacyPage = readFileSync(
  new URL('../app/_pages/privacy-page.tsx', import.meta.url),
  'utf8',
);
const aboutPage = readFileSync(
  new URL('../app/_pages/about-page.tsx', import.meta.url),
  'utf8',
);
const bodiesPage = readFileSync(
  new URL('../app/_pages/bodies-page.tsx', import.meta.url),
  'utf8',
);
const bodiesRoute = readFileSync(
  new URL('../app/(localized)/[locale]/bodies/page.tsx', import.meta.url),
  'utf8',
);
const globalStyles = readFileSync(
  new URL('../app/globals.css', import.meta.url),
  'utf8',
);
const seoModule = readFileSync(
  new URL('../lib/seo.ts', import.meta.url),
  'utf8',
);
const vercelConfig = JSON.parse(
  readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'),
);

void test('every catalog entry has a unique localized profile URL', () => {
  const entries = catalogEntries();
  const ids = entries.map((entry) => entry.data.id);
  assert.equal(new Set(ids).size, ids.length);

  for (const locale of seoLocales) {
    const paths = entries.map((entry) =>
      bodyDetailsPath(locale, entry.data.id),
    );
    assert.equal(new Set(paths).size, entries.length);
    assert.ok(
      paths.every((path) => path.startsWith(`/${localePath(locale)}/bodies/`)),
    );
  }
});

void test('localized profile routes use regional URL segments', () => {
  assert.equal(bodyDetailsPath('zh-CN', 'sun'), '/zh-CN/bodies/sun');
  assert.equal(bodyDetailsPath('en', 'sun'), '/en-US/bodies/sun');
  assert.equal(bodyDetailsPath('ja', 'sun'), '/ja-JP/bodies/sun');
});

void test('profiles expose local images and unique localized social assets', () => {
  const entries = catalogEntries();
  for (const entry of entries) {
    assert.match(entryImagePath(entry), /^\/media\/v\d+\/bodies\//);
  }
  for (const locale of seoLocales) {
    const images = entries.map((entry) => ogImagePath(locale, entry.data.id));
    assert.equal(new Set(images).size, entries.length);
    assert.ok(images.every((path) => path.endsWith('.jpg')));
  }
});

void test('profile JSON-LD describes the learning resource and breadcrumb graph', () => {
  const entry = catalogEntries().find((item) => item.data.id === 'sun')!;
  const graph = profileJsonLd({
    entry,
    locale: 'en',
    title: 'Sun · Solar System facts',
    description: 'A profile of the Sun.',
    canonical: absoluteSiteUrl(bodyDetailsPath('en', 'sun')),
  });
  const nodes = graph['@graph'] as Array<Record<string, unknown>>;
  assert.deepEqual(
    nodes.map((node) => node['@type']),
    [
      'Organization',
      'WebSite',
      'Place',
      'Place',
      'BreadcrumbList',
      'LearningResource',
      'WebPage',
    ],
  );
  const breadcrumb = nodes.find((node) => node['@type'] === 'BreadcrumbList')!;
  assert.equal((breadcrumb.itemListElement as Array<unknown>).length, 3);
  assert.equal((nodes[0] as Record<string, unknown>).name, seoSiteName);
  assert.equal((nodes[1] as Record<string, unknown>).name, seoSiteName);
  const resource = nodes.find((node) => node['@type'] === 'LearningResource')!;
  assert.equal(resource.educationalLevel, 'Beginner');
  assert.deepEqual(resource.author, resource.provider);
  const webpage = nodes.find((node) => node['@type'] === 'WebPage')!;
  const image = webpage.primaryImageOfPage as Record<string, unknown>;
  const credit = portraitCredit(entry);
  assert.equal(
    image.acquireLicensePage,
    new URL(credit.url, `${siteOrigin}/`).toString(),
  );
  assert.deepEqual(image.creator, {
    '@type': 'Organization',
    name: seoSiteName,
    url: siteOrigin,
  });
  assert.match(String(image.copyrightNotice), /Source attribution/);
  assert.equal(image.creditText, `${credit.name}; rendered by ORBIT`);
  const homeNodes = homeJsonLd()['@graph'] as Array<Record<string, unknown>>;
  assert.equal(homeNodes.length, 3);
  assert.ok(
    homeNodes.every(
      (node) => node.name === seoSiteName || node['@type'] === 'Organization',
    ),
  );
});

type Node = Record<string, unknown>;

function profileGraph(entry: CatalogEntry, locale: Locale) {
  const canonical = absoluteSiteUrl(bodyDetailsPath(locale, entry.data.id));
  const nodes = profileJsonLd({
    entry,
    locale,
    title: profileTitle(entry, locale),
    description: profileDescription(entry, locale),
    canonical,
  })['@graph'] as Node[];
  return { canonical, nodes };
}

/** Every JSON-LD graph the site publishes, keyed by the page carrying it. */
function publishedGraphs() {
  const graphs: { page: string; nodes: Node[] }[] = [
    { page: absoluteSiteUrl('/'), nodes: homeJsonLd()['@graph'] as Node[] },
  ];
  for (const locale of seoLocales) {
    const bodies = absoluteSiteUrl(bodiesIndexPath(locale));
    graphs.push({
      page: bodies,
      nodes: bodiesIndexJsonLd({
        locale,
        title: bodiesIndexTitle(locale),
        description: bodiesIndexDescription(locale),
        canonical: bodies,
      })['@graph'] as Node[],
    });
    for (const entry of catalogEntries()) {
      const { canonical, nodes } = profileGraph(entry, locale);
      graphs.push({ page: canonical, nodes });
    }
    const events = absoluteSiteUrl(eventsIndexPath(locale));
    graphs.push({
      page: events,
      nodes: eventsIndexJsonLd({
        locale,
        title: eventsIndexTitle(locale),
        description: 'Sky events.',
        canonical: events,
      })['@graph'] as Node[],
    });
    for (const topic of eventTopics) {
      const canonical = absoluteSiteUrl(eventDetailsPath(locale, topic.id));
      graphs.push({
        page: canonical,
        nodes: eventJsonLd({
          topic,
          locale,
          title: eventTitle(topic, locale),
          description: 'A sky event.',
          canonical,
        })['@graph'] as Node[],
      });
    }
    for (const event of eventOccurrences)
      graphs.push({
        page: absoluteSiteUrl(eventDetailsPath(locale, event.id)),
        nodes: occurrenceJsonLd(event, locale)['@graph'] as Node[],
      });
  }
  return graphs;
}

/** Visit every object in a graph, nested ones included. */
function eachObject(value: unknown, visit: (node: Node) => void) {
  if (Array.isArray(value)) value.forEach((item) => eachObject(item, visit));
  else if (value && typeof value === 'object') {
    visit(value as Node);
    Object.values(value).forEach((item) => eachObject(item, visit));
  }
}

void test('structured data uses only types that schema.org defines', () => {
  // schema.org has no celestial-body type. A validator rejects an unknown
  // @type such as AstronomicalBody, and with it every `about` naming it.
  const vocabulary = new Set([
    'Article',
    'BreadcrumbList',
    'CollectionPage',
    'DefinedTerm',
    'DefinedTermSet',
    'GeoCoordinates',
    'ImageObject',
    'ItemList',
    'LearningResource',
    'ListItem',
    'Organization',
    'Place',
    'PropertyValue',
    'WebPage',
    'WebSite',
  ]);
  for (const { page, nodes } of publishedGraphs())
    eachObject(nodes, (node) => {
      if (!('@type' in node)) return;
      const type = String(node['@type']);
      assert.ok(vocabulary.has(type), `${page}: ${type}`);
    });
});

void test('a graph defines every node its own page refers to', () => {
  for (const { page, nodes } of publishedGraphs()) {
    const defined = new Set<unknown>();
    eachObject(nodes, (node) => {
      if ('@type' in node && '@id' in node) defined.add(node['@id']);
    });
    eachObject(nodes, (node) => {
      const keys = Object.keys(node);
      if (keys.length !== 1 || keys[0] !== '@id') return;
      const id = String(node['@id']);
      // A topic may point at the term set its index page defines.
      if (id.startsWith(`${page}#`) || id.startsWith(`${siteOrigin}#`))
        assert.ok(defined.has(id), `${page}: ${id}`);
    });
  }
});

void test('each profile identifies its body as a Place named by Wikidata', () => {
  assert.deepEqual(
    Object.keys(wikidataEntities).sort(),
    catalogEntries()
      .map((entry) => entry.data.id)
      .sort(),
  );
  const items = Object.values(wikidataEntities).map((entity) => entity.item);
  assert.equal(new Set(items).size, items.length);
  for (const id of [
    ...items,
    solarSystemItem,
    ...Object.values(wikidataClasses),
  ])
    assert.match(id, /^Q[1-9]\d*$/);

  for (const locale of seoLocales) {
    for (const entry of catalogEntries()) {
      const { canonical, nodes } = profileGraph(entry, locale);
      const identity = wikidataEntities[entry.data.id];
      const body = nodes.find(
        (node) => node['@id'] === `${canonical}#astronomical-body`,
      )!;
      const page = nodes.find((node) => node['@type'] === 'WebPage')!;
      assert.equal(body['@type'], 'Place');
      assert.equal(body.sameAs, wikidataUrl(identity.item));
      assert.equal(
        body.additionalType,
        wikidataUrl(wikidataClasses[identity.class]),
      );
      assert.deepEqual(body.mainEntityOfPage, { '@id': page['@id'] });
      assert.deepEqual(page.mainEntity, { '@id': body['@id'] });
      assert.deepEqual(body.containedInPlace, {
        '@id': `${siteOrigin}#solar-system`,
      });

      // Aliases are the body's names in the other catalogues; the explorer's
      // capitalised labels ("EARTH", "1P / HALLEY") are typography.
      const aliases = body.alternateName as string[];
      const names = seoLocales.map((item) => translator(item)(entry.data.name));
      assert.deepEqual(
        aliases,
        [...new Set(names)].filter((name) => name !== body.name),
      );
      for (const alias of aliases)
        assert.doesNotMatch(alias, /^[^a-z]*[A-Z]{2}[^a-z]*$|\s\/\s/, alias);
    }
  }
  // Moons are identified by their article: "Nereid" alone is the sea nymphs.
  assert.equal(wikidataEntities['moon-nereid'].item, 'Q16076');
  assert.equal(wikidataEntities.pluto.class, 'dwarfPlanet');
  assert.equal(wikidataEntities.ceres.class, 'dwarfPlanet');
});

void test('structured body properties restate the figures a profile prints', () => {
  const properties = (id: string) =>
    new Map(
      profileProperties(catalogEntry(id)!).map((property) => [
        property.id,
        property,
      ]),
    );
  const earth = properties('earth');
  assert.equal(earth.get('mass')?.value, physicalParameters.earth.mass);
  assert.equal(propertyUnits[earth.get('mass')!.unit!].code, 'KGM');
  assert.equal(earth.get('meanRadius')?.value, 6371);
  assert.equal(propertyUnits[earth.get('meanSunDistance')!.unit!].code, 'A12');
  // Venus turns backwards; the page prints the period, not the sign.
  assert.equal(properties('venus').get('rotationPeriod')?.value, 243.03);
  // The Sun's mass is printed to three significant figures.
  assert.deepEqual(
    [...properties('sun').keys()],
    ['meanRadius', 'rotationPeriod', 'mass'],
  );
  assert.equal(properties('sun').get('mass')?.value, 1.99e30);
  // A derived distance carries no floating-point noise.
  assert.equal(properties('halley').get('perihelionDistance')?.value, 0.5728);

  const io = profileGraph(catalogEntry('moon-io')!, 'en').nodes.find(
    (node) => node['@type'] === 'Place' && node.name === 'Io',
  )!;
  const parent = (io.additionalProperty as Node[]).find(
    (property) => property.propertyID === 'parentPlanet',
  )!;
  assert.equal(parent.name, 'Parent planet');
  assert.equal(parent.value, 'Jupiter');
  assert.equal(parent.unitCode, undefined);

  const source: Record<string, string> = languages['zh-CN'].messages;
  for (const entry of catalogEntries())
    for (const property of profileProperties(entry)) {
      assert.ok(Object.hasOwn(source, property.label), property.label);
      if (typeof property.value === 'number')
        assert.ok(Number.isFinite(property.value), property.id);
      else assert.ok(Object.hasOwn(source, property.value), property.value);
    }
});

void test('giant planet escape speeds identify their reference level in both views', () => {
  const giants = ['jupiter', 'saturn', 'uranus', 'neptune'];
  assert.match(bodyPage, /hasGiantEscapeVelocityNote\(entry\.data\)/);
  assert.match(physicalFacts, /hasGiantEscapeVelocityNote\(body\)/);
  for (const body of bodies) {
    assert.equal(hasGiantEscapeVelocityNote(body), giants.includes(body.id));
    if (!giants.includes(body.id)) continue;
    const escape = extraFacts(body).find((fact) => fact.label === '逃逸速度');
    assert.equal(escape?.value, physicalParameters[body.id].escape.toFixed(2));
    assert.equal(escape?.unit, 'km/s');
    const derived =
      Math.sqrt(
        (2 * 6.6743e-11 * physicalParameters[body.id].mass) /
          (body.radius * 1000),
      ) / 1000;
    assert.ok(Math.abs(derived - physicalParameters[body.id].escape) < 0.05);
  }
  for (const locale of seoLocales) {
    const note = translator(locale)(giantEscapeVelocityNote);
    assert.ok(
      Object.hasOwn(languages[locale].messages, giantEscapeVelocityNote),
    );
    if (locale !== 'zh-CN') assert.notEqual(note, giantEscapeVelocityNote);
    assert.match(note, /JPL/);
    assert.match(note, /NASA/);
    assert.match(note, /1[ -]?bar|1バール|1바|1 бар/i);
  }
});

void test('Halley and 67P retain their orbital fields with Italian and Russian labels', () => {
  const labels = ['模型公转周期', '轨道倾角', '模型近日点', '模型远日点'];
  for (const id of ['halley', '67p']) {
    const properties = profileProperties(catalogEntry(id)!);
    assert.deepEqual(
      properties.map((property) => property.label),
      labels,
    );
    assert.deepEqual(
      properties.map((property) => property.unit),
      ['day', 'degree', 'au', 'au'],
    );
    for (const locale of ['it', 'ru'] as const)
      for (const property of properties)
        assert.notEqual(translator(locale)(property.label), property.label);
  }
});

void test('Earth profile and structured data use the same equatorial acceleration', () => {
  const earth = bodies.find((body) => body.id === 'earth')!;
  const fact = extraFacts(earth).find(
    (item) => item.label === '赤道引力加速度',
  )!;
  assert.equal(physicalParameters.earth.gravity, 9.78);
  assert.deepEqual(
    { value: fact.value, unit: fact.unit },
    { value: '9.78', unit: 'm/s²' },
  );

  const property = profileProperties(catalogEntry('earth')!).find(
    (item) => item.id === 'equatorialGravity',
  )!;
  assert.equal(property.value, 9.78);
  assert.equal(property.unit, 'acceleration');
  for (const locale of seoLocales) {
    const node = profileGraph(catalogEntry('earth')!, locale).nodes.find(
      (item) => item['@type'] === 'Place' && item.identifier === 'earth',
    )!;
    const structured = (node.additionalProperty as Node[]).find(
      (item) => item.propertyID === 'equatorialGravity',
    )!;
    assert.equal(structured.name, translator(locale)(fact.label));
    assert.equal(structured.value, 9.78);
    assert.equal(structured.unitCode, propertyUnits.acceleration.code);
    assert.equal(structured.unitText, 'm/s²');
  }
});

void test('profile rotation distinguishes sidereal days with matching localized structured values', () => {
  for (const locale of seoLocales) {
    for (const [id, value] of [
      ['earth', 0.99727],
      ['mercury', 58.65],
    ] as const) {
      const entry = catalogEntry(id)!;
      const fact = profileRotationFact(
        bodies.find((body) => body.id === id)!,
        locale,
      );
      assert.deepEqual(fact, [
        translator(locale)('恒星自转周期'),
        `${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 5 })} ${translator(locale)('天')}`,
      ]);
      const node = profileGraph(entry, locale).nodes.find(
        (node) => node['@type'] === 'Place' && node.additionalProperty,
      )!;
      const property = (node.additionalProperty as Node[]).find(
        (property) => property.propertyID === 'rotationPeriod',
      )!;
      assert.equal(property.name, fact[0]);
      assert.equal(property.value, value);
      assert.equal(property.unitCode, 'DAY');
      assert.equal(property.unitText, 'd');
    }
  }
  assert.equal(
    profileProperties(catalogEntry('sun')!).find(
      (p) => p.id === 'rotationPeriod',
    )!.label,
    '自转周期',
  );
  assert.equal(
    profileProperties(catalogEntry('ceres')!).find(
      (p) => p.id === 'rotationPeriod',
    )!.label,
    '自转周期',
  );
});

void test('Saturn rotation labels its System III reference in every profile locale', () => {
  const saturn = bodies.find((body) => body.id === 'saturn')!;
  const entry = catalogEntry('saturn')!;
  assert.equal(saturn.day, 0.44401);
  for (const locale of seoLocales) {
    const fact = profileRotationFact(saturn, locale);
    assert.equal(fact[0], translator(locale)('System III 自转周期'));
    assert.match(fact[0], /System III/);
    assert.match(fact[1], /0[.,]44401/);
    const node = profileGraph(entry, locale).nodes.find(
      (node) => node['@type'] === 'Place' && node.additionalProperty,
    )!;
    const property = (node.additionalProperty as Node[]).find(
      (property) => property.propertyID === 'rotationPeriod',
    )!;
    assert.equal(property.name, fact[0]);
    assert.equal(property.value, 0.44401);
    const note = translator(locale)(
      '土星所列约 0.44401 天（10 小时 39 分 23 秒）采用 NASA 的 System III 无线电参考系；卡西尼号环震学估计的内部自转周期约为 10 小时 33 分 38 秒。两者测量方法不同，均非唯一确定的土星日长。',
    );
    assert.match(note, /System III/);
    assert.match(note, /Cassini|卡西尼|カッシーニ|카시니|Кассини/i);
  }
});

void test('Earth sidereal year label matches the profile and structured data in every language', () => {
  const earth = bodies.find((body) => body.id === 'earth')!;
  const mars = bodies.find((body) => body.id === 'mars')!;
  assert.equal(earth.period, 365.256);
  assert.equal(profileOrbitalPeriodLabel(earth), '恒星公转周期');
  assert.equal(profileOrbitalPeriodLabel(mars), '公转周期');
  for (const locale of seoLocales) {
    const property = (
      profileGraph(catalogEntry('earth')!, locale).nodes.find(
        (node) => node['@type'] === 'Place' && node.identifier === 'earth',
      )!.additionalProperty as Node[]
    ).find((item) => item.propertyID === 'orbitalPeriod')!;
    assert.equal(property.name, translator(locale)('恒星公转周期'));
    assert.equal(property.value, 365.256);
    assert.equal(property.unitCode, 'DAY');
  }
  assert.equal(
    profileProperties(catalogEntry('mars')!).find(
      (property) => property.id === 'orbitalPeriod',
    )!.label,
    '公转周期',
  );
});

void test('profile axial tilt is distinct from orbital inclination and localized in JSON-LD', () => {
  for (const [id, tilt, inclination] of [
    ['earth', 23.44, 0],
    ['mercury', 0.034, 7],
    ['venus', 177.36, 3.39],
    ['uranus', 97.77, 0.77],
    ['pluto', 119.51, 17.16],
  ] as const) {
    const entry = catalogEntry(id)!;
    for (const locale of seoLocales) {
      const t = translator(locale);
      const node = profileGraph(entry, locale).nodes.find(
        (node) => node['@type'] === 'Place' && node.identifier === id,
      )!;
      const properties = node.additionalProperty as Node[];
      for (const [key, label, value] of [
        ['axialTilt', '轴倾角（约）', tilt],
        ['orbitalInclination', '轨道倾角（约）', inclination],
      ] as const) {
        const property = properties.find((item) => item.propertyID === key)!;
        assert.equal(property.name, t(label));
        assert.equal(property.value, value);
        assert.equal(property.unitCode, 'DD');
        assert.equal(property.unitText, '°');
        assert.ok(Object.hasOwn(languages[locale].messages, label));
      }
      assert.ok(Object.hasOwn(languages[locale].messages, axialTiltNote));
    }
  }
  const earth = catalogEntry('earth')!;
  assert.equal(earth.kind, 'body');
  if (earth.kind !== 'body') return;
  for (const tilt of [NaN, Infinity, -1, 181, undefined]) {
    const entry = { ...earth, data: { ...earth.data, tilt } } as CatalogEntry;
    assert.ok(
      !profileProperties(entry).some((item) => item.id === 'axialTilt'),
    );
  }
  assert.equal(profileAxialTilt({ ...earth.data, id: 'unknown' }), undefined);
  for (const entry of catalogEntries().filter((entry) => entry.kind !== 'body'))
    assert.ok(
      !profileProperties(entry).some((item) => item.id === 'axialTilt'),
    );
  const venus = catalogEntry('venus')!;
  if (venus.kind === 'body') assert.equal(venus.data.tilt, 2.64);
  const pluto = catalogEntry('pluto')!;
  if (pluto.kind === 'body') assert.equal(pluto.data.tilt, 60.4);
});

void test('profile breadcrumbs climb through the body index, a moon through its planet', () => {
  const trail = (id: string) =>
    (
      profileGraph(catalogEntry(id)!, 'en').nodes.find(
        (node) => node['@type'] === 'BreadcrumbList',
      )!.itemListElement as Node[]
    ).map((step) => step.item);
  const home = absoluteSiteUrl('/');
  const index = absoluteSiteUrl(bodiesIndexPath('en'));
  const profile = (id: string) => absoluteSiteUrl(bodyDetailsPath('en', id));
  assert.deepEqual(trail('earth'), [home, index, profile('earth')]);
  assert.deepEqual(trail('halley'), [home, index, profile('halley')]);
  assert.deepEqual(trail('moon-io'), [
    home,
    index,
    profile('jupiter'),
    profile('moon-io'),
  ]);
  for (const locale of seoLocales)
    for (const entry of catalogEntries()) {
      const ancestors = profileAncestors(entry, locale);
      assert.equal(ancestors[0].path, bodiesIndexPath(locale));
      assert.equal(ancestors.length, entry.kind === 'moon' ? 2 : 1);
      assert.ok(
        ancestors.every(
          (step) => step.path !== bodyDetailsPath(locale, entry.data.id),
        ),
      );
    }
  // The visible breadcrumb reads the same ancestors as the structured one.
  assert.match(bodyPage, /profileAncestors\(entry, locale\)\.map/);
});

void test('the body index lists every profile once, in the order it prints them', () => {
  assert.equal(bodiesIndexPath('zh-CN'), '/zh-CN/bodies');
  assert.equal(bodiesIndexPath('en'), '/en-US/bodies');
  const sections = bodiesIndexSections();
  const listed = sections.flatMap((section) =>
    section.groups.flatMap((group) =>
      group.entries.map((entry) => entry.data.id),
    ),
  );
  assert.equal(new Set(listed).size, listed.length);
  assert.deepEqual(
    [...listed].sort(),
    catalogEntries()
      .map((entry) => entry.data.id)
      .sort(),
  );
  for (const group of sections.find((section) => section.id === 'moons')!
    .groups)
    assert.ok(
      group.entries.every(
        (entry) =>
          entry.kind === 'moon' && entry.data.parentId === group.planet?.id,
      ),
    );

  const canonical = absoluteSiteUrl(bodiesIndexPath('ja'));
  const nodes = bodiesIndexJsonLd({
    locale: 'ja',
    title: bodiesIndexTitle('ja'),
    description: bodiesIndexDescription('ja'),
    canonical,
  })['@graph'] as Node[];
  assert.deepEqual(
    nodes.map((node) => node['@type']),
    ['Organization', 'WebSite', 'BreadcrumbList', 'ItemList', 'CollectionPage'],
  );
  const list = nodes.find((node) => node['@type'] === 'ItemList')!;
  assert.equal(list.numberOfItems, listed.length);
  assert.deepEqual(
    (list.itemListElement as Node[]).map((item) => item.url),
    listed.map((id) => absoluteSiteUrl(bodyDetailsPath('ja', id))),
  );
  const page = nodes.find((node) => node['@type'] === 'CollectionPage')!;
  assert.deepEqual(page.mainEntity, { '@id': list['@id'] });

  assert.match(bodiesRoute, /from '\.\.\/\.\.\/\.\.\/_pages\/bodies-page'/);
  assert.match(bodiesPage, /generateStaticParams/);
  assert.match(bodiesPage, /bodiesIndexJsonLd\(/);
  assert.match(bodiesPage, /dynamicParams = false/);
});

void test('the body index reads as whole sentences in every language', () => {
  for (const locale of seoLocales) {
    const t = translator(locale);
    const sentences = [
      [bodiesIndexTitle(locale), bodiesIndexTitle('zh-CN')],
      [bodiesIndexDescription(locale), bodiesIndexDescription('zh-CN')],
      ...bodiesIndexSections().map((section) => [
        t(section.summary),
        section.summary,
      ]),
    ];
    // Short names may coincide: Japanese writes 彗星 exactly as Chinese does.
    const names = [
      t('天体档案'),
      ...bodiesIndexSections().map((section) => t(section.name)),
    ];
    assert.doesNotMatch(bodiesIndexTitle(locale), /[/·→]\s*$/);
    for (const [text, source] of sentences) {
      assert.ok(text.trim().length > 0);
      if (locale !== 'zh-CN') assert.notEqual(text, source);
    }
    if (locale === 'en')
      for (const text of [...sentences.map(([text]) => text), ...names])
        assert.doesNotMatch(text, /\p{Script=Han}/u, text);
  }
});

void test('sitemap repeats reciprocal hreflang links for every localized page', () => {
  const entries = sitemapEntries();
  const localized = entries.filter((entry) => entry.alternates);
  // Individual profiles, the localized home, three indexes and two legal pages.
  const routes =
    catalogEntries().length +
    namedStars.length +
    eventTopics.length +
    publishedEventForecasts.length +
    regions.length +
    6;
  assert.equal(localized.length, routes * seoLocales.length + 1);
  assert.equal(
    new Set(
      localized.flatMap((entry) =>
        entry.alternates!.map((link) => link.hreflang),
      ),
    ).size,
    seoLocales.length + 1,
  );
  assert.ok(
    localized.every(
      (entry) => entry.alternates!.length === seoLocales.length + 1,
    ),
  );
  assert.equal(xDefaultLocale, 'en');
  assert.ok(
    localized.every(
      (entry) => {
        const xDefaultHref = entry.alternates!.find((link) => link.hreflang === 'x-default')?.href;
        return xDefaultHref === absoluteSiteUrl('/') || xDefaultHref?.includes('/en-US/');
      },
    ),
  );
  assert.match(
    renderSitemap(),
    /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/,
  );
  assert.equal(
    (renderSitemap().match(/<xhtml:link /g) ?? []).length,
    localized.length * (seoLocales.length + 1),
  );
});

void test("sitemap lists each profile's hero image for direct image discovery", () => {
  const entries = sitemapEntries();
  const byLoc = new Map(entries.map((entry) => [entry.loc, entry]));
  const catalog = catalogEntries();
  for (const entry of catalog) {
    for (const locale of seoLocales) {
      const loc = absoluteSiteUrl(bodyDetailsPath(locale, entry.data.id));
      assert.deepEqual(byLoc.get(loc)?.images, [
        absoluteSiteUrl(entryImagePath(entry)),
      ]);
    }
  }
  const withImages = entries.filter((entry) => entry.images);
  assert.equal(
    withImages.length,
    (catalog.length + eventOccurrences.length + regions.length) * seoLocales.length,
  );
  assert.match(
    renderSitemap(),
    /xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/,
  );
  assert.equal(
    (renderSitemap().match(/<image:image>/g) ?? []).length,
    withImages.length,
  );
});

void test('sky-event pages have unique localized URLs under a shared index', () => {
  const ids = eventTopics.map((topic) => topic.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(eventsIndexPath('zh-CN'), '/zh-CN/events');
  assert.equal(eventsIndexPath('en'), '/en-US/events');
  assert.equal(eventDetailsPath('ja', 'geminids'), '/ja-JP/events/geminids');
  for (const locale of seoLocales) {
    const paths = ids.map((id) => eventDetailsPath(locale, id));
    assert.equal(new Set(paths).size, ids.length);
    assert.ok(
      paths.every((path) => path.startsWith(`${eventsIndexPath(locale)}/`)),
    );
  }
});

void test('forecast navigation groups dated links by UTC peak and filters by concept', () => {
  const [past, next, later] = eventOccurrences;
  const render = (asOf: number, concept?: string) =>
    renderToStaticMarkup(
      createElement(EventForecastLinks, { locale: 'en', asOf, concept }),
    );
  const html = render(next.peak, 'opposition');
  const upcoming = html.indexOf('<h3>Upcoming events</h3>');
  const archive = html.indexOf('<h3>Past events</h3>');
  const link = (event: (typeof eventOccurrences)[number]) =>
    `href="${eventDetailsPath('en', event.id)}"`;
  assert.ok(upcoming >= 0 && archive > upcoming);
  assert.ok(html.slice(upcoming, archive).includes(link(next)));
  assert.ok(html.slice(upcoming, archive).includes(link(later)));
  assert.ok(html.slice(archive).includes(link(past)));

  const afterPeak = render(next.peak + 1);
  assert.ok(
    afterPeak.indexOf(link(next)) > afterPeak.indexOf('<h3>Past events</h3>'),
  );
  assert.ok(afterPeak.indexOf(link(next)) < afterPeak.indexOf(link(past)));
  assert.doesNotMatch(render(past.peak), /<h3>Past events/);
  assert.doesNotMatch(render(later.peak + 1), /<h3>Upcoming events/);
  assert.equal(render(next.peak, 'conjunction'), '');
  const eclipse = eventDetailsPath('en', solarEclipse2027.id);
  assert.ok(render(next.peak).includes(eclipse));
  assert.ok(render(next.peak, 'solar-eclipse').includes(eclipse));
  assert.ok(!html.includes(eclipse));
});

void test('guide index JSON-LD collects every topic under one term set', () => {
  const canonical = absoluteSiteUrl(eventsIndexPath('en'));
  const nodes = eventsIndexJsonLd({
    locale: 'en',
    title: eventsIndexTitle('en'),
    description: 'Sky events.',
    canonical,
  })['@graph'] as Array<Record<string, unknown>>;
  assert.deepEqual(
    nodes.map((node) => node['@type']),
    [
      'Organization',
      'WebSite',
      'BreadcrumbList',
      'DefinedTermSet',
      'CollectionPage',
    ],
  );
  const set = nodes.find((node) => node['@type'] === 'DefinedTermSet')!;
  const terms = set.hasDefinedTerm as Array<Record<string, string>>;
  assert.equal(terms.length, eventTopics.length);
  assert.deepEqual(
    terms.map((term) => term.url),
    eventTopics.map((topic) =>
      absoluteSiteUrl(eventDetailsPath('en', topic.id)),
    ),
  );
  const page = nodes.find((node) => node['@type'] === 'CollectionPage')!;
  assert.deepEqual(page.mainEntity, { '@id': set['@id'] });
});

void test('event JSON-LD breadcrumbs climb to the guide index, not the topic itself', () => {
  const topic = eventTopic('perseids')!;
  const canonical = absoluteSiteUrl(eventDetailsPath('en', topic.id));
  const nodes = eventJsonLd({
    topic,
    locale: 'en',
    title: eventTitle(topic, 'en'),
    description: 'The Perseids.',
    canonical,
  })['@graph'] as Array<Record<string, unknown>>;
  assert.deepEqual(
    nodes.map((node) => node['@type']),
    [
      'Organization',
      'WebSite',
      'DefinedTerm',
      'BreadcrumbList',
      'LearningResource',
      'WebPage',
    ],
  );
  const trail = nodes.find((node) => node['@type'] === 'BreadcrumbList')!
    .itemListElement as Array<Record<string, string>>;
  assert.deepEqual(
    trail.map((step) => step.item),
    [absoluteSiteUrl('/'), absoluteSiteUrl(eventsIndexPath('en')), canonical],
  );
  const term = nodes.find((node) => node['@type'] === 'DefinedTerm')!;
  assert.equal(term.termCode, topic.id);
  assert.deepEqual(term.inDefinedTermSet, {
    '@id': `${absoluteSiteUrl(eventsIndexPath('en'))}#event-guide`,
  });
  const webpage = nodes.find((node) => node['@type'] === 'WebPage')!;
  assert.deepEqual(webpage.about, { '@id': `${canonical}#sky-event` });
});

void test('guide titles read as plain names in every language', () => {
  for (const locale of seoLocales) {
    const t = translator(locale);
    const indexTitle = eventsIndexTitle(locale);
    assert.ok(indexTitle.trim().length > 0);
    assert.doesNotMatch(indexTitle, /[/·→]\s*$/);
    if (locale !== 'zh-CN')
      assert.notEqual(indexTitle, eventsIndexTitle('zh-CN'));
    if (locale === 'en') assert.doesNotMatch(indexTitle, /\p{Script=Han}/u);
    for (const topic of eventTopics) {
      const title = eventTitle(topic, locale);
      assert.ok(title.includes(t(topic.name)), `${locale}: ${topic.id}`);
      assert.doesNotMatch(title, /[/·→]\s*$/);
      if (locale !== 'zh-CN') assert.notEqual(title, topic.name);
      if (locale === 'en')
        assert.doesNotMatch(title, /\p{Script=Han}/u, topic.id);
    }
    for (const category of eventCategories)
      assert.ok(t(category.summary).trim().length > 0, category.id);
  }
});

void test('guide routes render their own static params, metadata and structured data', () => {
  assert.match(eventsPage, /generateStaticParams/);
  assert.match(eventsPage, /eventsIndexJsonLd\(/);
  assert.match(eventsPage, /dynamicParams = false/);
  assert.match(eventPage, /generateStaticParams/);
  assert.match(eventPage, /eventJsonLd\(/);
  assert.match(eventPage, /dynamicParams = false/);
  // The topic page must climb back to its own collection page.
  assert.match(eventPage, /href=\{eventsIndexPath\(locale\)\}/);
  // The explorer offers both the sky planner and the event guide.
  assert.match(homePage, /className="astronomy-actions"/);
  assert.match(homePage, /href=\{eventsIndexPath\(locale\)\}/);
});

void test('event fact summaries keep desktop columns and stack on phones', () => {
  assert.match(eventPage, /<dl className="profile-key-facts">/);
  assert.match(
    globalStyles,
    /\.profile-key-facts\s*\{\s*display: grid;\s*grid-template-columns: repeat\(3, 1fr\)/,
  );
  const phoneStyles = globalStyles
    .split('@media (max-width: 760px) {')[1]
    ?.split('\n@media ')[0];
  assert.ok(phoneStyles);
  assert.match(
    phoneStyles,
    /\.profile-key-facts\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\)/,
  );
  assert.match(
    phoneStyles,
    /\.profile-key-facts div \+ div\s*\{[^}]*border-top:/,
  );
});

void test('the privacy and about pages have unique localized URLs', () => {
  assert.equal(privacyPath('zh-CN'), '/zh-CN/privacy');
  assert.equal(privacyPath('en'), '/en-US/privacy');
  assert.equal(aboutPath('ja'), '/ja-JP/about');
  const paths = seoLocales.flatMap((locale) => [
    privacyPath(locale),
    aboutPath(locale),
  ]);
  assert.equal(new Set(paths).size, paths.length);
});

void test('privacy and about read as translated, undecorated titles', () => {
  const pages = [
    { title: privacyTitle, description: privacyDescription },
    { title: aboutTitle, description: aboutDescription },
  ];
  for (const { title: pageTitle, description: pageDescription } of pages) {
    const zhTitle = pageTitle('zh-CN');
    const zhDescription = pageDescription('zh-CN');
    for (const locale of seoLocales) {
      const title = pageTitle(locale);
      const description = pageDescription(locale);
      assert.ok(title.trim().length > 0);
      assert.ok(description.trim().length > 0);
      assert.doesNotMatch(title, /[/·→]\s*$/);
      if (locale !== 'zh-CN') {
        assert.notEqual(title, zhTitle);
        assert.notEqual(description, zhDescription);
      }
      if (locale === 'en') {
        assert.doesNotMatch(title, /\p{Script=Han}/u, title);
        assert.doesNotMatch(description, /\p{Script=Han}/u, description);
      }
    }
  }
});

void test('privacy and about routes render their own static params and metadata', () => {
  for (const page of [privacyPage, aboutPage]) {
    assert.match(page, /generateStaticParams/);
    assert.match(page, /dynamicParams = false/);
    assert.match(page, /robots: \{ index: true, follow: true/);
  }
  // Each links to the other rather than to itself.
  assert.match(privacyPage, /href=\{aboutPath\(locale\)\}/);
  assert.doesNotMatch(privacyPage, /href=\{privacyPath\(locale\)\}/);
  assert.match(aboutPage, /href=\{privacyPath\(locale\)\}/);
  assert.doesNotMatch(aboutPage, /href=\{aboutPath\(locale\)\}/);
});

void test('localized About pages link to the Orbits Observer App Store listing', async () => {
  for (const locale of seoLocales) {
    const html = renderToStaticMarkup(
      await AboutPage({
        params: Promise.resolve({ locale: localePath(locale) }),
      }),
    );
    const link = html.match(
      /<a\b[^>]*href="https:\/\/apps\.apple\.com\/us\/app\/orbits-observer\/id6832134670"[^>]*>(.*?)<\/a>/,
    );
    assert.ok(link, `App Store link missing for ${locale}`);
    assert.ok(
      link[1].startsWith(
        renderToStaticMarkup(translator(locale)('在 App Store 下载')),
      ),
    );
  }
});

void test('every crawlable page links to the privacy policy', () => {
  for (const page of [bodyPage, eventsPage, eventPage, bodiesPage, aboutPage])
    assert.match(page, /href=\{privacyPath\(locale\)\}/);
  // The interactive explorer offers both from its help dialog.
  assert.match(homePage, /href=\{privacyPath\(locale\)\}/);
  assert.match(homePage, /href=\{aboutPath\(locale\)\}/);
});

void test('explorer links keep the language and optional body selection', () => {
  assert.equal(explorerPath('zh-CN'), '/?lang=zh-CN');
  assert.equal(explorerPath('en', 'earth'), '/?lang=en#earth');
  assert.equal(lunarPlannerPath('ja'), '/?lang=ja&planner=lunar');
  assert.equal(absoluteSiteUrl('/sitemap.xml').endsWith('/sitemap.xml'), true);
});

void test('site origins normalize scheme-less hosts and discard paths safely', () => {
  assert.equal(normalizeSiteOrigin('example.com/orbit'), 'https://example.com');
  assert.equal(
    normalizeSiteOrigin('https://example.com/orbit/'),
    'https://example.com',
  );
  assert.equal(
    normalizeSiteOrigin('http://localhost:3000/orbit'),
    'http://localhost:3000',
  );
  assert.equal(normalizeSiteOrigin('not a URL'), undefined);
  assert.equal(normalizeSiteOrigin('orbit://app'), undefined);
  assert.equal(normalizeSiteOrigin('file:///index.html'), undefined);
  assert.equal(resolveSiteOrigin('orbit://app'), 'https://orbits.observer');
  assert.equal(
    resolveSiteOrigin('http://localhost:3000'),
    'http://localhost:3000',
  );
});

void test('root layouts emit the route locale before client hydration', () => {
  assert.match(explorerLayout, /<html lang="en"/);
  assert.match(localizedLayout, /<html\s+lang=\{languages\[locale\]\.intl\}/);
  assert.match(localizedLayout, /generateStaticParams/);
  assert.match(explorerPage, /homeJsonLd\(\)/);
});

void test('the root page previews under its public name in English', () => {
  // A crawler reads only this server-rendered metadata, never the client code
  // that picks the visitor's language, so it must be readable in English.
  const english = translator('en');
  const title = (siteMetadata.title as { default: string }).default;
  assert.equal(title, 'Orbits Observer: Realtime 3D Solar System Explorer');
  assert.equal(siteMetadata.applicationName, seoSiteName);
  assert.equal(siteMetadata.openGraph?.siteName, seoSiteName);
  const description = english(
    '从太阳到奥尔特云，探索运行中的三维太阳系。调节时间，走近行星，理解我们的宇宙家园。',
  );
  assert.equal(siteMetadata.description, description);
  assert.doesNotMatch(description, /[\u3040-\u30ff\u4e00-\u9fff]/);
  assert.equal(siteMetadata.openGraph?.title, title);
  assert.equal(siteMetadata.openGraph?.description, description);
  assert.equal((siteMetadata.openGraph as { locale?: string }).locale, 'en_US');
  assert.equal(siteMetadata.twitter?.title, title);
  assert.equal(siteMetadata.twitter?.description, description);
  const images = (siteMetadata.openGraph as { images: { alt: string }[] })
    .images;
  for (const image of images)
    assert.doesNotMatch(image.alt, /[\u3040-\u30ff\u4e00-\u9fff]/);
});

void test('shared root providers mount analytics for every route group', () => {
  assert.match(rootProviders, /from '@vercel\/analytics\/next'/);
  assert.match(rootProviders, /<Analytics \/>/);
});

void test('locale hydration preserves route-owned profile titles and descriptions', () => {
  const provider = readFileSync(
    new URL('../lib/i18n/provider.tsx', import.meta.url),
    'utf8',
  );
  const find = (pattern: RegExp) => {
    const position = provider.search(pattern);
    assert.ok(position >= 0, `Missing provider source pattern: ${pattern}`);
    return position;
  };
  const guard = find(
    /if\s*\(\s*window\.location\.pathname\s*!==\s*['"]\/['"]\s*\)\s*return\s*;/,
  );
  assert.ok(guard > find(/document\.documentElement\.lang\s*=/));
  assert.ok(guard < find(/document\.title\s*=/));
  assert.ok(guard < find(/meta\[name\s*=\s*['"]description['"]\s*\]/));
});

void test('JSON-LD escapes script-sensitive characters', () => {
  const serialized = serializeJsonLd({
    description: '</script><script>alert(1)</script>',
  });
  assert.doesNotMatch(serialized, /[<>&]/);
  assert.ok(serialized.includes('\\u003c/script\\u003e'));
});

void test('comet metadata labels omit decorative separators', () => {
  for (const locale of seoLocales) {
    for (const entry of catalogEntries().filter(
      (entry) => entry.kind === 'comet',
    )) {
      assert.doesNotMatch(profileTitle(entry, locale), /[/·→]\s*$/);
      assert.ok(
        profileTitle(entry, locale).includes(
          translator(locale)(entry.data.name),
        ),
      );
    }
  }
});

void test('catalog names are crawlable profile links and headings', () => {
  assert.match(bodyNavigation, /bodyDetailsPath\(locale, body\.id\)/);
  assert.match(bodyNavigation, /<h3 className="body-option-heading">/);
  assert.match(bodyNavigation, /<h4>/);
});

void test('profile navigation separates internal links from external sources', () => {
  assert.match(homePage, /t\('阅读\{\{name\}\}的完整资料'/);
  assert.doesNotMatch(homePage, /阅读\{\{name\}\}的完整资料 ↗/);
  assert.match(physicalFacts, /ArrowUpRight[\s\S]*external-arrow/);
  assert.doesNotMatch(bodyPage, /在 3D 观测台中观察[\s\S]*↗/);
  assert.doesNotMatch(bodyPage, /entryName\(item, locale\)[\s\S]*↗/);
  assert.match(homePage, /omitSource=\{[\s\S]*body\.id === 'sun'/);
  assert.match(
    homePage,
    /name=\{t\(activeComet\.name\)\}[\s\S]*showSource=\{false\}/,
  );
});

void test('profile export metadata parsing ignores attribute order and casing', () => {
  const [link] = htmlTagAttributes(
    '<LINK HREF="https://example.com/en" hrefLang="en-US" REL="alternate canonical">',
    'link',
  );
  assert.equal(link.get('href'), 'https://example.com/en');
  assert.equal(link.get('hreflang'), 'en-US');
  assert.equal(link.get('rel'), 'alternate canonical');

  const meta = htmlTagAttributes(
    '<meta content="600" property="og:image:width"><META CONTENT="square.jpg" PROPERTY="og:image">',
    'meta',
  );
  const image = meta.find(
    (attributes) => attributes.get('property')?.toLowerCase() === 'og:image',
  );
  assert.equal(image?.get('content'), 'square.jpg');
});

void test('share landing pages have noindex robots metadata', () => {
  const sharePageSource = readFileSync(
    new URL('../app/_pages/share-page.tsx', import.meta.url),
    'utf8',
  );
  assert.match(sharePageSource, /index:\s*false/);
  assert.match(sharePageSource, /follow:\s*false/);
});

void test('profile sharing announces copy status changes', () => {
  assert.match(profileShare, /<output aria-live="polite" aria-atomic="true">/);
});

void test('custom 404 offers noindex metadata and exploration links', () => {
  assert.match(notFoundPage, /index: false/);
  assert.match(notFoundPage, /热门天体/);
  assert.match(notFoundPage, /返回太阳系观测台/);
  assert.match(notFoundPage, /seoLocales\.map/);
  assert.match(notFoundPage, /bodyDetailsPath\(locale, id\)/);
});

void test('Vercel serves extensionless paths for exported HTML profiles', () => {
  assert.equal(vercelConfig.cleanUrls, true);
});

void test('the home overview remains in the HTML and leaves the layout once the scene mounts', () => {
  assert.match(homePage, /<main className="observatory-page">\s*<ObservatoryView \/>\s*<HomeOverview \/>/);
  assert.match(
    globalStyles,
    /\.observatory-page:has\(> \.observatory > \.scene > canvas\) > \.observatory-overview\s*\{\s*display: none;/,
  );
  assert.doesNotMatch(homePage, /observatory-overview-jump/);
  assert.match(
    homePage,
    /<p>\s*\{tab === 'structure'[\s\S]*?t\('在宇宙中，找到我们。'\)\}\s*<\/p>/,
  );

  // The overview remains in the HTML while compact layouts clear the tagline.
  assert.match(
    globalStyles,
    /\.scene-caption > p,\n\s*\.info-panel,\n\s*\.desktop-body-tree,/,
  );
  assert.doesNotMatch(globalStyles, /^\s*\.scene-caption,$/m);
});

void test('the built-in origin is the canonical host, not one that redirects', () => {
  assert.match(seoModule, /fallbackSiteOrigin = 'https:\/\/orbits\.observer'/);
  assert.doesNotMatch(seoModule, /https:\/\/www\./);
});

void test('Encke metadata and introduction answer the observed search intents', () => {
  const entry = catalogEntry('encke');
  assert.ok(entry);
  assert.equal(
    profileTitle(entry, 'en'),
    "Encke's Comet: Facts, Orbit and Current Status",
  );
  const description = profileDescription(entry, 'en');
  const introduction = translator('en')(profileContent.encke.intro);
  assert.match(description, /3\.3 years/);
  assert.match(description, /Johann Encke/);
  assert.match(introduction, /Pierre Méchain/);
  assert.match(introduction, /Taurid meteor stream/);
  for (const locale of seoLocales) {
    assert.ok(profileTitle(entry, locale).length > 0);
    assert.doesNotMatch(
      translator(locale)(profileContent.encke.intro),
      /^2P\//,
    );
    assert.doesNotMatch(profileDescription(entry, locale), /^2P\//);
    const translatedDescription = profileDescription(entry, locale);
    assert.ok(translatedDescription.length > 0);
    assert.equal(
      translatedDescription,
      translator(locale)(profileContent.encke.seo!.description!),
    );
    if (locale !== 'zh-CN') {
      assert.notEqual(translatedDescription, entry.data.description);
      assert.notEqual(
        translator(locale)(profileContent.encke.intro),
        profileContent.encke.intro,
      );
    }
  }
});

void test('profile metadata uses catalog defaults when no editorial override exists', () => {
  const entry = catalogEntry('halley');
  assert.ok(entry);
  for (const locale of seoLocales) {
    const t = translator(locale);
    assert.equal(
      profileTitle(entry, locale),
      t('{{name}}：结构、轨道与当前状态', { name: t(entry.data.name) }),
    );
    assert.equal(profileDescription(entry, locale), t(entry.data.description));
  }
});

void test('home and localized profiles share one site name and its alternatives', () => {
  assert.equal(seoSiteName, 'Orbits Observer');
  for (const nodes of [
    homeJsonLd()['@graph'] as Node[],
    ...seoLocales.map(
      (locale) => profileGraph(catalogEntry('encke')!, locale).nodes,
    ),
  ]) {
    const website = nodes.find((node) => node['@type'] === 'WebSite')!;
    assert.equal(website.name, seoSiteName);
    assert.equal(website.url, absoluteSiteUrl('/'));
    assert.deepEqual(website.alternateName, ['ORBIT', 'orbits.observer']);
  }
});

void test('localized home pages provide metadata and canonical URLs for every locale', () => {
  const localizedHomePage = readFileSync(
    new URL('../app/_pages/localized-home-page.tsx', import.meta.url),
    'utf8',
  );
  assert.match(localizedHomePage, /generateStaticParams/);
  assert.match(localizedHomePage, /generateMetadata/);
  assert.match(localizedHomePage, /homeTitle\(locale\)/);
  assert.match(localizedHomePage, /homeDescription\(locale\)/);
  assert.match(localizedHomePage, /homePath\(locale\)/);
  for (const locale of seoLocales) {
    assert.equal(homePath(locale), `/${localePath(locale)}`);
    assert.ok(homeTitle(locale).length > 0);
    assert.ok(homeDescription(locale).length > 0);
  }
});

void test('Jupiter profile explains Earth-based observing across locales', async () => {
  const section = profileContent.jupiter.sections.find(
    ({ heading }) => heading === '从地球观察木星',
  );
  assert.ok(section);
  for (const locale of seoLocales) {
    const messages = languages[locale].messages;
    assert.ok(messages[section.heading]);
    assert.ok(messages[section.text]);
    const page = renderToStaticMarkup(
      await BodyPage({
        params: Promise.resolve({ locale: languages[locale].route, id: 'jupiter' }),
      }),
    );
    assert.ok(page.includes(renderToStaticMarkup(messages[section.heading])));
    assert.ok(page.includes(renderToStaticMarkup(messages[section.text])));
  }
});

void test('Dawn tour keeps its two stages and profile entry across locales', async () => {
  assert.deepEqual(dawnTour.map((stage) => stage.id), ['vesta', 'ceres']);
  assert.equal(dawnTourStep('vesta'), 0);
  assert.equal(dawnTourStep('ceres'), 1);
  assert.equal(dawnTourStep('earth'), -1);
  for (const locale of seoLocales) {
    const page = renderToStaticMarkup(await BodyPage({
      params: Promise.resolve({ locale: languages[locale].route, id: 'vesta' }),
    }));
    assert.ok(page.includes(`/?lang=${locale}&amp;tour=dawn#vesta`));
    for (const stage of dawnTour) {
      assert.ok(languages[locale].messages[stage.fact]);
      assert.ok(catalogEntry(stage.id));
    }
    for (const key of ['沿黎明号任务探索', '历史年月仅为任务事实；当前模型为二体近似示意，导览不改变模拟时间。', '查看完整资料', '上一站', '下一站'])
      assert.ok(languages[locale].messages[key], `${locale}: ${key}`);
  }
});
