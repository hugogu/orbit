import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import GalileanMoonView from '../components/galilean-moon-view';
import { galileanMoonView } from '../lib/galilean-moon-view';
import { languages } from '../lib/i18n';
import { MAX_TIME, MIN_TIME } from '../lib/simulation-time';

// JPL Horizons: Earth center 500@399, targets 599 and 501–504, ICRF frame,
// reception light time without stellar aberration (LT), UTC. Convert vectors
// independently via spherical RA/Dec, angular distance and position angle.
const references = [
  {
    time: Date.UTC(2026, 0, 10),
    offsets: [
      [-126.336, 20.599, 128.004],
      [-2.916, 4.417, 5.292],
      [-204.51, 43.149, 209.012],
      [83.656, -26.885, 87.87],
    ],
  },
  {
    time: Date.UTC(2026, 0, 12, 8),
    offsets: [
      [6.532, 2.296, 6.924],
      [-173.727, 28.233, 176.006],
      [339.527, -56.804, 344.246],
      [-411.205, 60.008, 415.56],
    ],
  },
  {
    time: Date.UTC(2026, 6, 4, 12),
    offsets: [
      [-71.806, 19.118, 74.307],
      [96.987, -25.725, 100.341],
      [139.9, -39.085, 145.257],
      [-81.12, 25.503, 85.034],
    ],
  },
];

void test('all four moons agree with the Horizons sky positions within 0.15 arcsec', () => {
  for (const { time, offsets } of references) {
    const { moons } = galileanMoonView(time)!;
    assert.deepEqual(
      moons.map(({ key }) => key),
      ['io', 'europa', 'ganymede', 'callisto'],
    );
    for (const [index, moon] of moons.entries()) {
      const expected = offsets[index];
      const actual = [moon.east, moon.north, moon.separation];
      for (const [component, angle] of actual.entries()) {
        assert.ok(
          Math.abs(angle - expected[component]) < 0.15,
          `${new Date(time).toISOString()} ${moon.key}: ${actual.join(', ')} vs ${expected.join(', ')}`,
        );
        assert.equal(Math.sign(angle), Math.sign(expected[component]));
      }
    }
  }
});

void test('disk overlap distinguishes an occultation from a moon passing in front', () => {
  const overlap = (time: number, key: string) =>
    galileanMoonView(time)?.moons.find((moon) => moon.key === key)?.overlap;
  assert.equal(overlap(Date.UTC(2026, 0, 10), 'europa'), 'hidden');
  assert.equal(overlap(Date.UTC(2026, 0, 10), 'io'), 'clear');
  assert.equal(overlap(Date.UTC(2026, 0, 10, 7, 10), 'callisto'), 'in-front');
  assert.equal(overlap(Date.UTC(2026, 0, 10, 12, 10), 'io'), 'partly-hidden');
  assert.equal(overlap(Date.UTC(2026, 0, 12, 8), 'io'), 'hidden');
});

void test('the approximate view is defined throughout the simulation range', () => {
  for (const time of [
    MIN_TIME,
    MAX_TIME,
    ...Array.from({ length: 501 }, (_, index) => Date.UTC(1700 + index, 5, 1)),
  ]) {
    const reading = galileanMoonView(time)!;
    assert.ok(reading.radius > 10 && reading.radius < 30);
    assert.ok(
      reading.moons.every(
        ({ separation }) => separation >= 0 && separation < 750,
      ),
    );
  }
  for (const time of [MIN_TIME - 1, MAX_TIME + 1, Number.NaN]) {
    assert.equal(galileanMoonView(time), null);
  }
});

void test('the view opens from a native disclosure and has all its locale strings', () => {
  const html = renderToStaticMarkup(
    createElement(GalileanMoonView, { time: references[0].time }),
  );
  assert.match(html, /<details class="galilean-moon-view"><summary>/);
  assert.doesNotMatch(html, /<svg/);
  for (const language of Object.values(languages)) {
    for (const key of [
      '从地球看伽利略卫星',
      '左右翻转',
      '上下翻转',
      '角距以角秒（″）表示，角距与方向以木星中心为准。',
      '投影在木星盘面前',
      '被木星完全遮挡',
      '被木星部分遮挡',
      '这是含光行时的近似地心示意。木星盘面按圆形处理，卫星符号放大。未计算木星阴影、当地能见度或精确事件时刻。不同仪器的成像方向可能不同。',
    ]) {
      assert.ok(language.messages[key], `${language.name}: ${key}`);
    }
  }
});
