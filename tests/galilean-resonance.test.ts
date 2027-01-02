import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import GalileanResonance, {
  GalileanResonanceReading,
} from '../components/galilean-resonance';
import { I18nProvider } from '../lib/i18n/provider';
import { languages, translator, type Locale } from '../lib/i18n';
import {
  galileanExampleTime,
  galileanResonanceAt,
} from '../lib/galilean-resonance';
import { DAY_MS, MAX_TIME, MIN_TIME } from '../lib/simulation-time';

void test('one Ganymede period shows approximately four, two and one modeled turns', () => {
  // NASA Moons of Jupiter lithograph, orbital periods: 1.769, 3.551, 7.155 Earth days.
  const expected = [7.155 / 1.769, 7.155 / 3.551, 1];
  for (const start of [
    MIN_TIME,
    Date.UTC(1900, 0, 1),
    Date.UTC(2026, 6, 1),
    MAX_TIME,
  ]) {
    const time = galileanExampleTime(start);
    const readings = galileanResonanceAt(start, time)!;
    assert.deepEqual(
      readings.map(({ id }) => id),
      ['io', 'europa', 'ganymede'],
    );
    readings.forEach(({ turns }, i) => {
      assert.ok(Math.abs(turns - Math.sign(time - start) * expected[i]) < 0.02);
      assert.equal(galileanResonanceAt(time, start)![i].turns, -turns);
    });
  }
});

void test('one large seek matches incremental angular unwrapping across midnight and the angle seam', () => {
  const start = Date.UTC(2026, 11, 31, 20, 0);
  const step = DAY_MS / 4;
  let previous = galileanResonanceAt(start, start)!;
  const totals = [0, 0, 0];
  let wraps = 0;
  let time = start;
  for (let i = 0; i < 160; i++) {
    time += step;
    const next = galileanResonanceAt(start, time)!;
    next.forEach(({ angle }, index) => {
      const delta = angle - previous[index].angle;
      if (Math.abs(delta) > Math.PI) wraps++;
      totals[index] +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) / (2 * Math.PI);
    });
    previous = next;
  }
  assert.ok(wraps > 10);
  previous.forEach(({ turns }, index) =>
    assert.ok(Math.abs(turns - totals[index]) < 1e-10),
  );
  assert.deepEqual(galileanResonanceAt(start, time), previous);
});

void test('whole turn counts remain continuous after long seeks throughout simulation range', () => {
  for (let year = 1700; year <= 2200; year++) {
    const time = Date.UTC(year, 0, 1);
    const first = galileanResonanceAt(MIN_TIME, time)!;
    const later = galileanResonanceAt(MIN_TIME, time + DAY_MS / 4)!;
    const relative = galileanResonanceAt(time, time + DAY_MS / 4)!;
    first.forEach(({ turns }, i) => {
      assert.ok(Math.abs(later[i].turns - turns - relative[i].turns) < 1e-9);
    });
  }
  assert.ok(galileanResonanceAt(MIN_TIME, MAX_TIME)![0].turns > 100_000);
  assert.equal(galileanResonanceAt(MIN_TIME - 1, MIN_TIME), null);
  assert.equal(galileanResonanceAt(MAX_TIME, MAX_TIME + 1), null);
  assert.equal(galileanResonanceAt(MIN_TIME, NaN), null);
});

void test('the guide starts closed and its diagram has localized textual readings and clock actions', () => {
  const label = '探索三颗卫星的周期关系';
  const values = '从起点累计的近似公转圈数';
  const start = Date.UTC(2026, 0, 1, 0, 0);
  const time = galileanExampleTime(start);
  for (const locale of Object.keys(languages) as Locale[]) {
    const t = translator(locale);
    const closed = renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: locale },
        createElement(GalileanResonance, {
          start: null,
          time,
          onToggle: () => {},
          onSeek: () => {},
        }),
      ),
    );
    const open = renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: locale },
        createElement(GalileanResonanceReading, {
          start,
          time,
          onSeek: () => {},
        }),
      ),
    );
    assert.match(closed, /aria-expanded="false"/);
    assert.ok(closed.includes(renderToStaticMarkup(t(label))), locale);
    assert.doesNotMatch(closed, /galilean-diagram/);
    assert.match(open, /galilean-diagram" aria-hidden="true"/);
    assert.ok(open.includes(renderToStaticMarkup(t(values))), locale);
    for (const { name } of galileanResonanceAt(start, time)!)
      assert.ok(open.includes(renderToStaticMarkup(t(name))), locale);
    assert.match(open, /2026-01-01 00:00 UTC/);
    assert.equal((open.match(/<button/g) ?? []).length, 2);
    assert.equal((open.match(/<li>/g) ?? []).length, 3);
  }
});
