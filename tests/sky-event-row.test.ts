import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SkyEventRow from '../components/sky-event-row';
import SkyEventIcon from '../components/sky-event-icon';
import PlanetTransitCircumstances from '../components/planet-transit-circumstances';
import SolarEclipsePhase from '../components/solar-eclipse-phase';
import LunarEclipseContacts from '../components/lunar-eclipse-contacts';
import {
  calculateEclipseList,
  fallbackSkyLocation,
  type LocalCircumstances,
} from '../lib/sky-events';
import { calculatePlanetEvents } from '../lib/planet-events';
import { catalogEntry } from '../lib/seo';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import { languages, translator, type Locale } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';

void test('lunar eclipse contacts render localized horizon windows with both local dates', () => {
  const event = calculateEclipseList({
    latitude: 40.7128,
    longitude: -74.006,
    height: 0,
    utcOffset: -4,
    start: Date.UTC(2026, 7, 27),
    count: 1,
    page: true,
  }).lunar.events[0];
  const window = event.moonAboveHorizon?.[0];
  assert.ok(window);

  for (const locale of Object.keys(languages) as Locale[]) {
    const format = (ms: number) =>
      new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
        hourCycle: 'h23',
        timeZone: 'UTC',
      }).format(ms - 4 * 3_600_000);
    const render = (moonAboveHorizon: typeof event.moonAboveHorizon) =>
      renderToStaticMarkup(
        createElement(
          I18nProvider,
          { initialLocale: locale },
          createElement(LunarEclipseContacts, {
            event: { ...event, moonAboveHorizon },
            format,
            utcOffset: -4,
          }),
        ),
      );
    const full = render([window]);
    const local = full.slice(full.indexOf('class="sky-event-local"'));
    const hidden = render([]);
    const t = translator(locale);
    const labels = [
      ['半影食期间月亮在当地地平线上方的时段（{{offset}}）', local],
      [
        '以标准大气折射下月亮上缘越过理想地平线为准。实际可见性还受天空亮度、天气和遮挡影响，半影变暗可能难以察觉。',
        local,
      ],
      ['整个半影食期间，月亮都在当地地平线下方。', hidden],
      ['全球食甚时当地月心视高度为 {{altitude}}°。', full],
    ] as const;
    for (const [key, html] of labels) {
      assert.ok(languages[locale].messages[key], locale);
      assert.ok(
        html.includes(
          renderToStaticMarkup(
            t(key, {
              offset: 'UTC−04:00',
              altitude: event.altitude!.toFixed(1),
            }),
          ),
        ),
        locale,
      );
    }
    for (const edge of [window.start, window.end]) {
      assert.ok(
        local.includes(
          `<time dateTime="${new Date(edge).toISOString()}">${renderToStaticMarkup(format(edge))}</time>`,
        ),
        locale,
      );
    }
    if (locale === 'en') {
      assert.match(local, /Aug 27, 2026, 21:23/);
      assert.match(local, /Aug 28, 2026, 03:02/);
    }
    assert.doesNotMatch(
      hidden.slice(hidden.indexOf('class="sky-event-local"')),
      /<time/,
    );
  }
});

void test('local central phase renders both contacts, duration and horizon status in the planner offset', () => {
  const begin = { time: Date.parse('2024-04-08T03:29:30Z'), altitude: -0.5 };
  const end = { time: Date.parse('2024-04-08T03:32:45Z'), altitude: 0 };
  const render = (locale: Locale, phase: LocalCircumstances['centralPhase']) =>
    renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: locale },
        createElement(SolarEclipsePhase, { phase, utcOffset: -3.5 }),
      ),
    );

  assert.equal(render('en', undefined), '');
  const total = render('en', { kind: 'total', begin, end });
  assert.match(
    total,
    /Totality begins <time[^>]*>Apr 7, 2024, 23:59:30<\/time>.*below the horizon\)<\/li>/,
  );
  assert.match(total, /Totality ends <time[^>]*>Apr 8, 2024, 00:02:45<\/time>/);
  assert.equal(total.match(/below the horizon/g)?.length, 1);
  assert.match(total, /Estimated phase duration: 3 min 15 sec/);

  for (const locale of Object.keys(languages) as Locale[]) {
    const total = render(locale, { kind: 'total', begin, end });
    const annular = render(locale, { kind: 'annular', begin, end });
    const t = translator(locale);
    for (const [html, labels] of [
      [total, ['日全食阶段开始', '日全食阶段结束']],
      [
        annular,
        [
          '日环食阶段开始',
          '日环食阶段结束',
          '预计阶段持续 {{duration}}',
          '时刻和时长为模型估计，地形和大气条件会影响实际可见情况。切勿仅凭这些时刻决定何时摘下太阳观测护目镜。',
        ],
      ],
    ] as const) {
      for (const label of labels) {
        assert.ok(languages[locale].messages[label], `${locale}: ${label}`);
        const translated = t(label, { duration: 'DURATION' }).split(
          'DURATION',
        )[0];
        assert.ok(html.includes(renderToStaticMarkup(translated)), locale);
      }
      assert.doesNotMatch(html, /\{\{duration\}\}/);
    }
  }
});

void test('eclipse subtypes and individual planets have distinct silhouettes', () => {
  for (const [kind, variants] of [
    ['solar', ['日全食', '日环食', '日偏食']],
    ['lunar', ['月全食', '月偏食', '月半影食']],
    ['opposition', ['mars', 'jupiter', 'saturn', 'uranus', 'neptune']],
    ['transit', ['mercury', 'venus']],
  ] as const) {
    const icons = variants.map((variant) =>
      renderToStaticMarkup(createElement(SkyEventIcon, { kind, variant })),
    );
    assert.equal(new Set(icons).size, variants.length, kind);
    for (const icon of icons) {
      assert.match(icon, /aria-hidden="true"/);
      assert.doesNotMatch(icon, /lucide-/);
    }
  }
});

void test('transit details render local dates, offset and the empty state in every locale', () => {
  const place = { ...fallbackSkyLocation, longitude: 0, height: 0, utcOffset: 1.25 };
  const query = { ...place, latitude: 90, start: Date.UTC(2026, 9, 3) };
  const [venus, mercury] = calculatePlanetEvents(query).pastTransit;
  assert.ok(venus.horizonWindows.length && !mercury.horizonWindows.length);
  for (const locale of Object.keys(languages) as Locale[]) {
    const t = translator(locale);
    const dateFormat = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      hourCycle: 'h23',
      timeZone: 'UTC',
    });
    const format = (time: number) => dateFormat.format(time + place.utcOffset * 3600000);
    const render = (event: typeof venus) =>
      renderToStaticMarkup(createElement(
        I18nProvider,
        { initialLocale: locale },
        createElement(PlanetTransitCircumstances, { event, utcOffset: place.utcOffset, format }),
      ));
    const windowLabel = '当地理想地平线参考时段（{{offset}}）';
    const emptyLabel = '凌日期间太阳始终在此地理想地平线下。';
    assert.ok(languages[locale].messages[windowLabel]);
    assert.ok(languages[locale].messages[emptyLabel]);
    const visible = render(venus).split('class="sky-event-local"')[1];
    const hidden = render(mercury).split('class="sky-event-local"')[1];
    assert.ok(visible.includes(renderToStaticMarkup(t(windowLabel, { offset: 'UTC+01:15' }))));
    for (const time of [venus.begin, venus.end]) {
      assert.ok(visible.includes(`<time dateTime="${new Date(time).toISOString()}">${renderToStaticMarkup(format(time))}</time>`));
    }
    assert.ok(hidden.includes(renderToStaticMarkup(t(emptyLabel))));
    assert.doesNotMatch(hidden, /<time/);
  }
});

void test('calculated events render their subtype or planet icon alongside localized names', () => {
  const query = { ...fallbackSkyLocation, start: Date.UTC(2026, 10, 7) };
  const eclipses = calculateEclipseList(query);
  const planets = calculatePlanetEvents(query);
  for (const kind of ['solar', 'lunar'] as const)
    assert.ok(eclipses[kind].events.length > 0, `${kind} events are populated`);
  for (const kind of ['opposition', 'transit'] as const)
    assert.ok(planets[kind].length > 0, `${kind} events are populated`);
  const events = [
    ...(['solar', 'lunar'] as const).flatMap((kind) =>
      eclipses[kind].events.map((event) => ({ kind, variant: event.kind })),
    ),
    ...(['opposition', 'transit'] as const).flatMap((kind) =>
      planets[kind].map((event) => ({ kind, variant: event.body })),
    ),
  ];
  for (const { kind, variant } of events) {
    const icon = renderToStaticMarkup(
      createElement(SkyEventIcon, { kind, variant }),
    );
    assert.doesNotMatch(icon, /lucide-/, `${kind}: ${variant}`);
    for (const locale of Object.keys(languages) as Locale[]) {
      const t = translator(locale);
      const title =
        kind === 'opposition' || kind === 'transit'
          ? t(kind === 'opposition' ? '{{name}}冲日' : '{{name}}凌日', {
              name: t(catalogEntry(variant)!.data.name),
            })
          : t(variant);
      if (kind === 'opposition' || kind === 'transit')
        assert.notEqual(
          title,
          variant,
          `${locale}: ${kind} uses a named title`,
        );
      const row = renderToStaticMarkup(
        createElement(SkyEventRow, {
          kind,
          variant,
          title,
          peak: 0,
          timeLabel: '1970-01-01',
          viewLabel: 'View',
          onView: () => {},
        }),
      );
      assert.ok(row.includes(icon), `${locale}: ${variant}`);
      assert.ok(
        row.includes(renderToStaticMarkup(title)),
        `${locale}: ${title}`,
      );
    }
  }
});

void test('vertical event categories expose the same orientation to keyboard and screen reader users', () => {
  const html = renderToStaticMarkup(
    createElement(
      Tabs,
      { orientation: 'vertical', defaultValue: 'solar' },
      createElement(
        TabsList,
        { 'aria-label': 'Event categories' },
        createElement(TabsTrigger, { value: 'solar' }, 'Solar eclipses'),
        createElement(TabsTrigger, { value: 'lunar' }, 'Lunar eclipses'),
      ),
    ),
  );
  assert.match(
    html,
    /role="tablist"[^>]*aria-orientation="vertical"|aria-orientation="vertical"[^>]*role="tablist"/,
  );
});

void test('event summaries keep the date and independent jump action outside folded circumstances', () => {
  const peak = Date.UTC(2027, 1, 21, 7, 12);
  const html = renderToStaticMarkup(
    createElement(
      SkyEventRow,
      {
        kind: 'lunar',
        title: 'Penumbral lunar eclipse',
        peak,
        timeLabel: 'Feb 21, 2027 at 07:12',
        viewLabel: 'View penumbral lunar eclipse on Feb 21, 2027',
        onView: () => {},
      },
      createElement('p', null, 'The Moon is below the horizon.'),
    ),
  );
  assert.match(html, /<details>/);
  assert.doesNotMatch(html, /<details open/);
  const summary = html.slice(
    html.indexOf('<summary'),
    html.indexOf('</summary>'),
  );
  assert.ok(summary.includes('Penumbral lunar eclipse'));
  assert.match(summary, /dateTime="2027-02-21T07:12:00.000Z"/);
  assert.ok(summary.includes('Feb 21, 2027 at 07:12'));
  assert.doesNotMatch(summary, /<button/);
  assert.match(
    html,
    /<\/details><div class="sky-event-actions"><button[^>]*aria-label="View penumbral lunar eclipse/,
  );
  assert.ok(html.includes('The Moon is below the horizon.'));
  assert.doesNotMatch(html, /sky-event-tag/);
});

void test('all categories retain localized event names and local visibility in compact rows', () => {
  for (const locale of Object.keys(languages) as Locale[]) {
    const t = translator(locale);
    for (const [kind, label] of [
      ['solar', '日全食'],
      ['lunar', '月偏食'],
      ['opposition', '行星冲日'],
      ['transit', '行星凌日'],
    ] as const) {
      const html = renderToStaticMarkup(
        createElement(SkyEventRow, {
          kind,
          title: t(label),
          peak: 0,
          timeLabel: '1970-01-01',
          viewLabel: t('查看'),
          visibleLabel: t('本地可见'),
          onView: () => {},
        }),
      );
      assert.ok(html.includes(`sky-event-icon-${kind}`));
      assert.ok(html.includes(t(label)));
      assert.ok(html.includes(t('本地可见')));
    }
  }
});

void test('elongation rows expose the observing hint and angle without a local visibility claim', () => {
  for (const locale of Object.keys(languages) as Locale[]) {
    const t = translator(locale);
    for (const [label, hint] of [
      ['{{name}}东大距', '日落后朝西方'],
      ['{{name}}西大距', '日出前朝东方'],
    ] as const) {
      const title = t(label, { name: t('水星') });
      const context = `18.3° · ${t(hint)}`;
      const html = renderToStaticMarkup(createElement(SkyEventRow, {
        kind: 'elongation',
        title,
        context,
        peak: Date.UTC(2027, 1, 3, 6, 20),
        timeLabel: 'Feb 2, 2027, 22:20',
        viewLabel: t('查看'),
        onView: () => {},
      }, createElement('a', { href: '/en-US/events/elongation' }, t('天象指南'))));
      const summary = html.split('</summary>')[0];
      assert.ok(summary.includes(renderToStaticMarkup(title)), locale);
      assert.ok(summary.includes(renderToStaticMarkup(context)), locale);
      assert.match(summary, /dateTime="2027-02-03T06:20:00.000Z">Feb 2, 2027, 22:20/);
      assert.doesNotMatch(summary, /sky-event-tag/);
    }
  }
});
