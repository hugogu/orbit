import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import MeteorShowerList from '../components/meteor-shower-list';
import { topicsByCategory } from '../lib/event-guide';
import { getMessages, languages, translator, type Locale } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';
import { moonMomentAt } from '../lib/lunar-phase';
import {
  referenceNightMoon,
  upcomingMeteorShowers,
} from '../lib/meteor-showers';
import { eventAction, eventDetailsPath } from '../lib/seo';
import { MAX_TIME, MIN_TIME } from '../lib/simulation-time';

const place = { latitude: 0, longitude: 0, height: 0, utcOffset: 0 };
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

void test('all eight guides supply matching recurring dates and sort across the year boundary', () => {
  const showers = upcomingMeteorShowers(Date.UTC(2026, 11, 24), place);
  const topics = topicsByCategory('meteor-shower');
  assert.equal(showers.length, 8);
  assert.deepEqual(
    showers.map(({ topic }) => topic),
    topics,
  );
  assert.deepEqual(
    showers.map(({ peakDate }) => isoDay(peakDate)),
    [
      '2027-01-03',
      '2027-04-22',
      '2027-05-06',
      '2027-08-12',
      '2027-10-21',
      '2027-11-17',
      '2027-12-14',
      '2027-12-22',
    ],
  );
  assert.equal(isoDay(showers[0].activityStart), '2026-12-28');
  assert.equal(isoDay(showers[0].activityEnd), '2027-01-12');
  for (const { topic, activityStart, activityEnd, peakDate } of showers) {
    const monthDay = (time: number) => {
      const d = new Date(time);
      return `${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`;
    };
    assert.deepEqual(topic.facts.slice(0, 2), [
      {
        label: '活跃期',
        value: `${monthDay(activityStart)}至 ${monthDay(activityEnd)}`,
      },
      { label: '通常极大', value: `${monthDay(peakDate)}前后` },
    ]);
    assert.ok(activityStart <= peakDate && peakDate <= activityEnd);
  }
});

void test('the observer’s whole local peak day is included across offsets and leap years', () => {
  const instant = Date.UTC(2027, 0, 3, 10);
  const east = upcomingMeteorShowers(instant, { utcOffset: 14 });
  const west = upcomingMeteorShowers(instant, { utcOffset: -11 });
  assert.equal(east[0].topic.id, 'lyrids');
  assert.equal(west[0].topic.id, 'quadrantids');
  for (const year of [2027, 2028]) {
    const showers = upcomingMeteorShowers(Date.UTC(year, 1, 28, 23), place);
    assert.equal(isoDay(showers[0].peakDate), `${year}-04-22`);
    assert.equal(new Set(showers.map(({ topic }) => topic.id)).size, 8);
  }
  assert.equal(upcomingMeteorShowers(MIN_TIME, { utcOffset: -12 }).length, 8);
  assert.deepEqual(upcomingMeteorShowers(MAX_TIME, { utcOffset: 14 }), []);
  assert.deepEqual(upcomingMeteorShowers(MAX_TIME + 1, place), []);
});

void test('lunar conditions use the reference date’s local midnight with fixed and seasonal offsets', () => {
  const peakDate = Date.UTC(2027, 7, 12);
  for (const [clock, expected] of [
    [{ utcOffset: 5.75 }, '2027-08-11T18:15:00Z'],
    [{ utcOffset: 14 }, '2027-08-11T10:00:00Z'],
    [{ utcOffset: -5, timeZone: 'America/New_York' }, '2027-08-12T04:00:00Z'],
  ] as const) {
    const moon = referenceNightMoon(peakDate, clock);
    assert.ok(moon);
    assert.equal(moon.time, Date.parse(expected));
    const details = moonMomentAt(moon.time, { ...place, ...clock });
    assert.equal(moon.phase, details.phase);
    assert.equal(moon.illuminated, details.illumination);
  }
  assert.equal(
    referenceNightMoon(Date.UTC(2018, 10, 4), {
      timeZone: 'America/Sao_Paulo',
      utcOffset: -3,
    }),
    null,
  );
  const repeated = referenceNightMoon(Date.UTC(2020, 10, 1), {
    timeZone: 'America/Havana',
    utcOffset: -5,
  });
  assert.equal(repeated?.time, Date.parse('2020-11-01T04:00:00Z'));
});

void test('the planner renders localized dates, lunar values and reciprocal guide links', () => {
  const query = { ...place, utcOffset: 5.75, start: Date.UTC(2026, 11, 24) };
  const labels = [
    '查看近期流星雨',
    '流星雨日期为常年参考，实际极大日期每年可能不同。',
    '月相取参考峰日开始时的当地午夜。月光影响还取决于月出月落与当地观测条件。',
    '常年参考峰日',
    '参考月相',
    '{{phase}} · 照亮 {{fraction}}',
    '此日期无当地午夜月相数据',
    '模拟日期范围内没有更多流星雨参考峰日。',
  ];
  for (const locale of Object.keys(languages) as Locale[]) {
    const t = translator(locale);
    for (const label of labels) {
      assert.ok(
        Object.hasOwn(languages[locale].messages, label),
        `${locale}: ${label}`,
      );
      if (locale !== 'zh-CN') assert.notEqual(t(label), label, locale);
    }
    const render = (start: number) =>
      renderToStaticMarkup(
        createElement(
          I18nProvider,
          { initialLocale: locale, initialMessages: getMessages(locale) },
          createElement(MeteorShowerList, {
            query: { ...query, start },
            onGuide: () => {},
          }),
        ),
      );
    const html = render(query.start);
    for (const { topic, peakDate } of upcomingMeteorShowers(
      query.start,
      query,
    )) {
      assert.ok(html.includes(renderToStaticMarkup(t(topic.name))), locale);
      assert.ok(
        html.includes(`href="${eventDetailsPath(locale, topic.id)}"`),
        locale,
      );
      assert.ok(html.includes(`dateTime="${isoDay(peakDate)}"`), locale);
      assert.equal(
        new URL(
          eventAction(topic, locale).path,
          'https://orbit.test',
        ).searchParams.get('planner'),
        'meteors',
      );
    }
    const moon = referenceNightMoon(Date.UTC(2027, 0, 3), query)!;
    const fraction = new Intl.NumberFormat(languages[locale].intl, {
      style: 'percent',
    }).format(moon.illuminated);
    assert.ok(
      html.includes(
        renderToStaticMarkup(
          t('{{phase}} · 照亮 {{fraction}}', {
            phase: t(moon.phase),
            fraction,
          }),
        ),
      ),
      locale,
    );
    assert.ok(
      render(MAX_TIME).includes(renderToStaticMarkup(t(labels[7]))),
      locale,
    );
  }
});
