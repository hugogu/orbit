import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  absoluteSiteUrl,
  eventDetailsPath,
  eventAction,
  eventPlanetPlannerTab,
  occurrenceTitle,
  occurrenceName,
  occurrenceSkyCaption,
  eventsIndexPath,
  eventsIndexTitle,
  homePath,
  eventTitle,
  seoLocales,
  seoSiteName,
  solarEclipse2027Title,
} from '../lib/seo';
import { eventTopics } from '../lib/event-guide';
import { publishedEarthApsides } from '../lib/earth-apsides';
import { quadrantidsForecast } from '../lib/quadrantids-forecast';
import { decodeShareView } from '../lib/share-view';
import {
  eventOccurrences,
  publishedEventForecasts,
  occurrenceImagePath,
} from '../lib/event-occurrences';
import { solarEclipse2027, solarEclipse2027Sites } from '../lib/solar-eclipse-2027';
import { solarEclipseSiteIntent } from '../lib/explorer-intent';
import { languages, translator } from '../lib/i18n';
import { htmlTagAttributes } from './lib/html-tags';

const output = (path: string) =>
  resolve('dist/client', path.replace(/^\//, ''));
const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;',
      })[c]!,
  );
const hasRel = (attributes: ReadonlyMap<string, string>, rel: string) =>
  (attributes.get('rel') ?? '')
    .split(/\s+/)
    .some((value) => value.toLowerCase() === rel);

const deployment = JSON.parse(readFileSync('vercel.json', 'utf8'));
assert.ok(
  deployment.redirects.some(
    (rule: { source: string; destination: string; permanent: boolean }) =>
      rule.source === '/:locale/events/saturn-opposition' &&
      rule.destination === `/:locale/events/${eventOccurrences[0].id}` &&
      rule.permanent,
  ),
  'legacy Saturn URL redirects to its dated edition',
);

/** One exported document, with the parts every page of the guide must carry. */
function documentAt(path: string) {
  const html = readFileSync(output(`${path}.html`), 'utf8');
  const head = html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)?.[0] ?? '';
  const graph = JSON.parse(
    html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1],
  )['@graph'] as Array<Record<string, unknown>>;
  return {
    html,
    graph,
    htmlTag: htmlTagAttributes(html, 'html')[0],
    links: htmlTagAttributes(head, 'link'),
    head,
  };
}

function checkShell(
  path: string,
  page: ReturnType<typeof documentAt>,
  locale: (typeof seoLocales)[number],
  title: string,
  alternates: (item: (typeof seoLocales)[number]) => string,
) {
  assert.equal(page.htmlTag?.get('lang'), languages[locale].intl, path);
  assert.ok(
    page.head.includes(`<title>${escapeHtml(title)} | ${seoSiteName}</title>`),
    path,
  );
  assert.equal((page.html.match(/<h1\b/g) ?? []).length, 1, path);
  assert.ok(
    page.links.some(
      (attributes) =>
        hasRel(attributes, 'canonical') &&
        attributes.get('href') === absoluteSiteUrl(path),
    ),
    path,
  );
  for (const item of [...seoLocales, 'x-default' as const]) {
    const hreflang = item === 'x-default' ? 'x-default' : languages[item].intl;
    const href = absoluteSiteUrl(
      alternates(item === 'x-default' ? 'en' : item),
    );
    assert.ok(
      page.links.some(
        (attributes) =>
          hasRel(attributes, 'alternate') &&
          attributes.get('hreflang') === hreflang &&
          attributes.get('href') === href,
      ),
      `${path}: ${hreflang}`,
    );
  }
}

const sitemap = readFileSync(output('/sitemap.xml'), 'utf8');
assert.ok(sitemap.includes('</urlset>'), 'exported sitemap is complete');
const sitemapEntries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(
  (match) => match[1],
);

/** Check visible navigation in the exported HTML, without running client code. */
function checkForecastLinks(
  path: string,
  html: string,
  locale: (typeof seoLocales)[number],
  events: typeof publishedEventForecasts,
) {
  const nav = html.match(
    /<nav[^>]*aria-labelledby="annual-forecasts-heading"[\s\S]*?<\/nav>/,
  )?.[0];
  if (!events.length) {
    assert.equal(nav, undefined, path);
    return;
  }
  assert.ok(nav, `${path}: annual forecast navigation`);
  const t = translator(locale);
  assert.ok(nav.includes(escapeHtml(t('年度天象预报'))), path);
  const links = htmlTagAttributes(nav, 'a').map((link) => link.get('href'));
  const dates = htmlTagAttributes(nav, 'time').map((time) =>
    time.get('datetime'),
  );
  assert.equal(links.length, events.length, path);
  assert.deepEqual(
    new Set(links),
    new Set(events.map((event) => eventDetailsPath(locale, event.id))),
    path,
  );
  assert.equal(dates.length, events.length, path);
  assert.deepEqual(
    new Set(dates),
    new Set(events.map((event) => event.date)),
    path,
  );
  for (const event of events)
    assert.ok(nav.includes(escapeHtml(t(event.name))), path);
}

for (const locale of seoLocales) {
  const t = translator(locale);
  const indexPath = eventsIndexPath(locale);
  const index = documentAt(indexPath);
  checkShell(
    indexPath,
    index,
    locale,
    eventsIndexTitle(locale),
    eventsIndexPath,
  );
  assert.ok(
    index.html.includes(
      escapeHtml(
        t(
          '多数天象可用肉眼观测；观测日食或行星凌日前，请阅读对应页面的太阳观测安全说明。',
        ),
      ),
    ),
    `${indexPath}: solar-viewing exception`,
  );
  const termSet = index.graph.find(
    (node) => node['@type'] === 'DefinedTermSet',
  )!;
  const terms = termSet.hasDefinedTerm as Array<Record<string, string>>;
  assert.equal(terms.length, eventTopics.length, indexPath);
  const home = readFileSync(output(`${homePath(locale)}.html`), 'utf8');
  assert.ok(
    htmlTagAttributes(home, 'a').some((link) => link.get('href') === indexPath),
    `${indexPath}: reachable from the localized home page`,
  );
  checkForecastLinks(indexPath, index.html, locale, publishedEventForecasts);
  const eclipsePath = eventDetailsPath(locale, solarEclipse2027.id);
  const eclipse = documentAt(eclipsePath);
  checkShell(eclipsePath, eclipse, locale, solarEclipse2027Title(locale), (item) =>
    eventDetailsPath(item, solarEclipse2027.id),
  );
  const eclipseEntries = sitemapEntries.filter((entry) =>
    entry.includes(`<loc>${absoluteSiteUrl(eclipsePath)}</loc>`),
  );
  assert.equal(eclipseEntries.length, 1, eclipsePath);
  for (const item of seoLocales) {
    const href = absoluteSiteUrl(eventDetailsPath(item, solarEclipse2027.id));
    assert.ok(eclipseEntries[0].includes(`href="${href}"`), eclipsePath);
  }
  const eclipseArticle = eclipse.graph.find((node) => node['@type'] === 'Article');
  assert.equal(eclipseArticle?.url, absoluteSiteUrl(eclipsePath));
  assert.equal(eclipseArticle?.temporalCoverage, new Date(solarEclipse2027.peak).toISOString());
  const eclipseLinks = htmlTagAttributes(eclipse.html, 'a')
    .map((link) => link.get('href'))
    .filter((href): href is string => !!href)
    .map((href) => new URL(href.replaceAll('&amp;', '&'), absoluteSiteUrl('/')));
  assert.ok(eclipseLinks.some((link) =>
    link.pathname === eventDetailsPath(locale, 'solar-eclipse'),
  ), eclipsePath);
  assert.ok(eclipseLinks.some((link) =>
    link.pathname === '/' && link.hash === '#earth' &&
    decodeShareView(link.searchParams, 'earth').time === solarEclipse2027.peak &&
    link.searchParams.get('p') === '1',
  ), `${eclipsePath}: global maximum action`);
  for (const site of solarEclipse2027Sites) {
    assert.ok(eclipse.html.includes(escapeHtml(t(site.name))), eclipsePath);
    assert.ok(eclipseLinks.some((link) =>
      link.hash === '#earth' &&
      decodeShareView(link.searchParams, 'earth').time === Date.parse(solarEclipse2027.date) &&
      solarEclipseSiteIntent(link.search)?.id === site.id,
    ), `${eclipsePath}: ${site.id} planner action`);
  }
  assert.ok(eclipseLinks.some((link) => link.href === 'https://science.nasa.gov/eclipses/safety/'), eclipsePath);

  for (const event of eventOccurrences) {
    assert.ok(
      !terms.some(
        (term) => term.url === absoluteSiteUrl(eventDetailsPath(locale, event.id)),
      ),
      `${indexPath}: occurrences are not concepts`,
    );
    const path = eventDetailsPath(locale, event.id);
    const entries = sitemapEntries.filter((entry) =>
      entry.includes(`<loc>${absoluteSiteUrl(path)}</loc>`),
    );
    assert.equal(entries.length, 1, `${path}: exported sitemap entry`);
    assert.ok(
      entries[0].includes(absoluteSiteUrl(occurrenceImagePath(event, locale))),
      `${path}: sitemap chart`,
    );
    for (const alternate of seoLocales)
      assert.ok(
        entries[0].includes(
          `href="${absoluteSiteUrl(eventDetailsPath(alternate, event.id))}"`,
        ),
        `${path}: sitemap alternate ${alternate}`,
      );
    const page = documentAt(path);
    checkShell(path, page, locale, occurrenceTitle(event, locale), (item) =>
      eventDetailsPath(item, event.id),
    );
    assert.ok(
      page.html.includes(escapeHtml(occurrenceName(event, locale))),
      path,
    );
    assert.ok(
      page.html.includes(escapeHtml(occurrenceSkyCaption(event, locale))),
      path,
    );
    const image = occurrenceImagePath(event, locale);
    assert.ok(page.html.includes(`src="${image}"`), `${path}: sky chart`);
    assert.ok(
      readFileSync(output(image)).byteLength > 10_000,
      `${path}: generated chart`,
    );
    assert.ok(
      page.head.includes(absoluteSiteUrl(image)),
      `${path}: social chart`,
    );
    assert.ok(
      page.html.includes(`href="${eventDetailsPath(locale, event.concept)}"`),
      `${path}: parent concept`,
    );
    assert.ok(
      !page.graph.some((node) => node['@type'] === 'DefinedTerm'),
      `${path}: dated article, not a concept`,
    );
    const article = page.graph.find((node) => node['@type'] === 'Article');
    assert.equal(
      article?.temporalCoverage,
      new Date(event.peak).toISOString(),
      path,
    );
    assert.ok(
      page.graph.some((node) => node['@type'] === 'ImageObject'),
      path,
    );
  }

  for (const topic of eventTopics) {
    const path = eventDetailsPath(locale, topic.id);
    // Every topic is reachable from the index, in this locale's own URLs.
    assert.ok(
      index.html.includes(`href="${path}"`),
      `${indexPath}: ${topic.id}`,
    );
    assert.ok(
      terms.some((term) => term.url === absoluteSiteUrl(path)),
      `${indexPath}: ${topic.id}`,
    );

    const page = documentAt(path);
    checkShell(path, page, locale, eventTitle(topic, locale), (item) =>
      eventDetailsPath(item, topic.id),
    );
    checkForecastLinks(
      path,
      page.html,
      locale,
      publishedEventForecasts.filter((event) => event.concept === topic.id),
    );
    assert.ok(page.html.includes(escapeHtml(t(topic.intro))), path);
    assert.ok(page.html.includes(escapeHtml(t(topic.observing[0]))), path);
    if (topic.id === 'perihelion-aphelion') {
      const { year, source, events } = publishedEarthApsides;
      assert.ok(page.html.includes(escapeHtml(t('{{year}} 年地球近日点与远日点', { year }))), path);
      assert.ok(page.html.includes(escapeHtml(source)), path);
      for (const { utc, label } of events) {
        assert.ok(
          htmlTagAttributes(page.html, 'time').some((attributes) => attributes.get('datetime') === utc),
          `${path}: time element for ${utc}`,
        );
        const action = htmlTagAttributes(page.html, 'a').find((attributes) => {
          const href = attributes.get('href');
          if (!href?.startsWith('/?')) return false;
          const url = new URL(href.replaceAll('&amp;', '&'), absoluteSiteUrl('/'));
          const view = decodeShareView(url.searchParams, url.hash.slice(1));
          return view.selected === 'earth' && view.paused &&
            view.time === Date.parse(utc) && url.searchParams.get('lang') === locale;
        });
        assert.ok(action, `${path}: paused Earth view for ${utc}`);
        assert.ok(page.html.includes(escapeHtml(t('在 3D 中查看{{event}}', { event: t(label) }))), path);
      }
    }
    if (topic.id === 'quadrantids') {
      const { peak, source, greenwich } = quadrantidsForecast;
      const heading = t('{{year}} 年象限仪座流星雨观测预报', { year: 2027 });
      assert.notEqual(heading, '{{year}} 年象限仪座流星雨观测预报', path);
      const section = page.html.match(/<section[^>]*aria-labelledby="quadrantids-forecast"[\s\S]*?<\/section>/)?.[0] ?? '';
      assert.ok(section.includes(escapeHtml(heading)), path);
      assert.ok(section.includes(escapeHtml(source)), path);
      assert.ok(page.html.indexOf(section) < page.html.indexOf('class="profile-key-facts"'), path);
      assert.deepEqual(
        htmlTagAttributes(section, 'time').map((tag) => tag.get('datetime')),
        [peak, greenwich.start, greenwich.end],
        path,
      );
      const previewHref = htmlTagAttributes(section, 'a')
        .find((tag) => tag.get('class') === 'seo-primary-action')
        ?.get('href');
      assert.ok(previewHref, `${path}: dated Moon preview`);
      assert.ok(section.includes(escapeHtml(t('在 3D 中查看极大时的月相'))), path);
      const preview = new URL(previewHref.replaceAll('&amp;', '&'), absoluteSiteUrl('/'));
      const view = decodeShareView(preview.searchParams, preview.hash.slice(1));
      assert.equal(view.selected, 'moon-moon', path);
      assert.equal(view.time, Date.parse(peak), path);
      assert.equal(view.paused, true, path);
      assert.equal(preview.searchParams.get('lang'), locale, path);
    } else {
      assert.ok(!page.html.includes('id="quadrantids-forecast"'), path);
    }
    const dataNote = eventPlanetPlannerTab(topic)
      ? '周期是长期平均值，具体事件日期由近期天象按模拟时间独立计算；几何时刻与当地最佳观测时段并不相同。'
      : '活跃期、极大日期与出现率为多年平均值，实际情况每年略有差别；计划观测时请以当年的预报为准。';
    assert.ok(
      page.html.includes(escapeHtml(t(dataNote))),
      `${path}: data note`,
    );
    const action = page.html.match(
      /<a class="seo-primary-action" href="([^"]+)">([^<]+)<\/a>/,
    );
    assert.ok(action, `${path}: primary action`);
    assert.equal(
      action[1],
      escapeHtml(eventAction(topic, locale).path),
      `${path}: primary action URL`,
    );
    assert.equal(
      action[2],
      escapeHtml(t(eventAction(topic, locale).label)),
      `${path}: primary action label`,
    );
    for (const source of topic.sources)
      assert.ok(page.html.includes(source.url), `${path}: ${source.url}`);
    // The breadcrumb ancestor is the guide index, never the topic itself.
    const trail = page.graph.find((node) => node['@type'] === 'BreadcrumbList')!
      .itemListElement as Array<Record<string, string>>;
    assert.deepEqual(
      trail.map((step) => step.item),
      [absoluteSiteUrl('/'), absoluteSiteUrl(indexPath), absoluteSiteUrl(path)],
      path,
    );
    const term = page.graph.find((node) => node['@type'] === 'DefinedTerm')!;
    assert.equal(term.termCode, topic.id, path);
  }
}

console.log(
  `Verified ${(eventTopics.length + publishedEventForecasts.length + 1) * seoLocales.length} exported sky-event pages: concepts, dated forecasts, charts, sitemap entries, localized copy, canonical links, hreflang and structured data.`,
);
