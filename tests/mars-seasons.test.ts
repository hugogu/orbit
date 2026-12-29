import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import MarsSeasons from '../components/mars-seasons';
import { getMessages, languages, type Locale } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';
import { marsSeasonsAt } from '../lib/mars-seasons';
import { MAX_TIME, MIN_TIME } from '../lib/simulation-time';

void test('Mars solar longitude agrees with Horizons across the simulation range', () => {
  // JPL Horizons quantity 44, Mars (499) from Phobos' center (500@401)
  // to minimize observer light time. Dates are UTC, angles are in degrees
  // from Mars' northward equinox in its instantaneous orbital plane.
  const examples = [
    ['1700-01-01T00:00Z', 86.7153612, 'spring', 'autumn'],
    ['2000-01-06T00:00Z', 277.1840749, 'winter', 'summer'],
    ['2004-01-03T13:46:31Z', 327.3237662, 'winter', 'summer'],
    ['2025-01-01T00:00Z', 23.8874861, 'spring', 'autumn'],
    ['2025-07-01T00:00Z', 104.2784555, 'summer', 'winter'],
    ['2026-01-01T00:00Z', 198.8033482, 'autumn', 'spring'],
    ['2026-07-01T00:00Z', 310.6817706, 'winter', 'summer'],
    ['2200-12-31T23:59Z', 215.8554382, 'autumn', 'spring'],
  ] as const;

  for (const [date, longitude, north, south] of examples) {
    const actual = marsSeasonsAt(Date.parse(date));
    assert.ok(actual, date);
    assert.ok(Math.abs(actual.longitude - longitude) < 0.02, date);
    assert.equal(actual.north, north, date);
    assert.equal(actual.south, south, date);
  }
  assert.ok(marsSeasonsAt(MAX_TIME));
  for (const invalid of [MIN_TIME - 1, MAX_TIME + 1, NaN, Infinity])
    assert.equal(marsSeasonsAt(invalid), null);
});

void test('Mars switches both hemispheres at each quarter and wraps through zero', () => {
  const crossings = [
    ['2024-11-12T09:00Z', 0, 'winter', 'spring', 'summer', 'autumn'],
    ['2025-05-29T22:00Z', 90, 'spring', 'summer', 'autumn', 'winter'],
    ['2025-11-29T12:00Z', 180, 'summer', 'autumn', 'winter', 'spring'],
    ['2026-04-25T03:00Z', 270, 'autumn', 'winter', 'spring', 'summer'],
  ] as const;

  for (const [
    date,
    boundary,
    northBefore,
    northAfter,
    southBefore,
    southAfter,
  ] of crossings) {
    const time = Date.parse(date);
    const before = marsSeasonsAt(time);
    const after = marsSeasonsAt(time + 3_600_000);
    assert.ok(before && after);
    assert.equal(before.north, northBefore);
    assert.equal(before.south, southBefore);
    assert.equal(after.north, northAfter);
    assert.equal(after.south, southAfter);
    assert.ok(before.longitude < (boundary || 360));
    assert.ok(before.longitude > (boundary || 360) - 0.05);
    assert.ok(after.longitude >= boundary && after.longitude < boundary + 0.05);
  }
});

function renderReading(locale: Locale, utc: string) {
  return renderToStaticMarkup(
    React.createElement(
      I18nProvider,
      { initialLocale: locale, initialMessages: getMessages(locale) },
      React.createElement(MarsSeasons, { time: Date.parse(utc) }),
    ),
  );
}

void test('Mars reading presents opposing seasons and never displays 360°', () => {
  const before = renderReading('en', '2024-11-12T09:00Z');
  const after = renderReading('en', '2024-11-12T10:00Z');
  assert.match(before, /Northern hemisphere<\/span><strong>Winter<\/strong>/);
  assert.match(before, /Southern hemisphere<\/span><strong>Summer<\/strong>/);
  assert.match(before, /<strong>359\.9°<\/strong>/);
  assert.match(after, /Northern hemisphere<\/span><strong>Spring<\/strong>/);
  assert.match(after, /Southern hemisphere<\/span><strong>Autumn<\/strong>/);
  assert.match(after, /<strong>0\.0°<\/strong>/);
});

void test('Mars season readings and explanations render from all locale catalogs', () => {
  const keys = [
    '火星季节',
    '北半球',
    '南半球',
    '春季',
    '夏季',
    '秋季',
    '冬季',
    '太阳经度 Ls（约）',
    '从火星看，太阳经度 Ls 为 0°、90°、180°、270° 时，北半球依次进入春、夏、秋、冬，南半球季节相反。',
    '火星年约为 687 个地球日。火星在椭圆轨道上运行的速度会变化，因此四季长短不一。这是天文季节参考，无法预报气温、尘暴或极冠变化。',
  ];
  for (const locale of Object.keys(languages) as Locale[]) {
    const messages = getMessages(locale);
    const autumn = renderReading(locale, '2026-01-01T00:00Z');
    const winter = renderReading(locale, '2026-07-01T00:00Z');
    for (const key of keys) {
      assert.ok(messages[key], `${locale}: ${key}`);
      const html = key === '夏季' || key === '冬季' ? winter : autumn;
      assert.ok(
        html.includes(renderToStaticMarkup(messages[key])),
        `${locale}: ${key}`,
      );
    }
  }
});
