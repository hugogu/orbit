import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PhysicalFacts from '../components/physical-facts';
import SunriseSunset from '../components/sunrise-sunset';
import { I18nProvider } from '../lib/i18n/provider';
import { bodies } from '../lib/solar';
import { fallbackSkyLocation } from '../lib/sky-events';

function render(child: ReturnType<typeof createElement>) {
  return renderToStaticMarkup(
    createElement(I18nProvider, { initialLocale: 'zh-CN' }, child),
  );
}

void test('daily Sun keeps azimuths and puts calculation details behind hints', () => {
  const html = render(
    createElement(SunriseSunset, {
      time: Date.UTC(2026, 5, 21, 3),
      location: fallbackSkyLocation,
      locationSource: 'fallback',
      onLocationChange: () => {},
    }),
  );
  assert.match(html, /<small>东北 · \d+°<\/small>/);
  assert.match(html, /<small>西北 · \d+°<\/small>/);
  assert.match(html, /aria-label="[^"]*方位角从真北顺时针计/);
  assert.match(html, /aria-label="太阳中心几何高度/);
  assert.doesNotMatch(html, />[^<]*方位角从真北顺时针计/);
  assert.doesNotMatch(html, />太阳中心几何高度/);
  assert.match(html, /class="observer-coordinates" aria-hidden="true"/);
  assert.match(html, /aria-label="调整观测地点"/);
  assert.match(html, /<summary class="detail-toggle">.*今晚的暮光/);
  const earth = bodies.find(({ id }) => id === 'earth')!;
  assert.match(
    render(createElement(PhysicalFacts, { body: earth })),
    /<summary class="detail-toggle">.*更多基础数据/,
  );
});

void test('polar-day status stays visible in the daily Sun readout', () => {
  const html = render(
    createElement(SunriseSunset, {
      time: Date.UTC(2026, 5, 21, 12),
      location: { latitude: 80, longitude: 15, height: 0, utcOffset: 2 },
      locationSource: 'manual',
      onLocationChange: () => {},
    }),
  );
  assert.match(html, /<p class="little-note">极昼/);
  assert.match(html, /当天无此事件/);
});

void test('Earth information renders when the final UTC date is already New Year locally', () => {
  const html = render(
    createElement(SunriseSunset, {
      time: Date.UTC(2200, 11, 31, 23, 59, 59),
      location: fallbackSkyLocation,
      locationSource: 'fallback',
      onLocationChange: () => {},
    }),
  );
  assert.match(html, /2201-01-01/);
  assert.match(html, /aria-label="当日日出日落"/);
});
