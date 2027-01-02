import assert from 'node:assert/strict';
import test from 'node:test';
import { Body, SearchPlanetApsis } from 'astronomy-engine';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import MercurySolarDay, {
  mercurySolarDayTitle,
} from '../components/mercury-solar-day';
import { serverCatalogs } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';
import {
  mercurySolarDayAt,
  mercuryTwoOrbitTime,
} from '../lib/mercury-solar-day';
import { DAY_MS, J2000_MS, MAX_TIME, MIN_TIME } from '../lib/simulation-time';

const angularDifference = (a: number, b: number) => ((a - b + 540) % 360) - 180;

void test('two Mercury orbits give three sidereal spins and one mean solar day', () => {
  // NASA Mercury Facts gives about 88 days per orbit and 176 per solar day.
  for (const start of [
    MIN_TIME,
    J2000_MS,
    Date.UTC(2027, 0, 2),
    MAX_TIME - 200 * DAY_MS,
  ]) {
    const end = mercuryTwoOrbitTime(start)!;
    const initial = mercurySolarDayAt(start, start)!;
    const result = mercurySolarDayAt(start, end)!;
    assert.ok(Math.abs((end - start) / DAY_MS - 176) < 0.1);
    assert.ok(Math.abs(result.orbits - 2) < 0.001);
    assert.ok(Math.abs(result.spins - 3) < 0.001);
    assert.ok(
      Math.abs(
        angularDifference(result.solarLongitude, initial.solarLongitude),
      ) < 0.02,
    );
    const reverse = mercurySolarDayAt(end, start)!;
    assert.equal(reverse.spins, -result.spins);
    assert.equal(reverse.orbits, -result.orbits);
    assert.equal(reverse.solarLongitude, initial.solarLongitude);
  }
});

void test('true orbital turns stay continuous through longitude wrap and large seeks', () => {
  let previous = mercurySolarDayAt(J2000_MS, J2000_MS)!;
  let crossed = false;
  for (let day = 1; day <= 180; day++) {
    const reading = mercurySolarDayAt(J2000_MS, J2000_MS + day * DAY_MS)!;
    assert.ok(
      reading.orbits > previous.orbits &&
        reading.orbits - previous.orbits < 0.02,
    );
    assert.ok(
      Math.abs(angularDifference(reading.meridian, previous.meridian) - 6.14) <
        0.05,
    );
    crossed ||= reading.sun < -170 && previous.sun > 170;
    previous = reading;
  }
  assert.ok(
    crossed,
    'the direction to the Sun crossed the signed angle boundary',
  );
  const longSeek = mercurySolarDayAt(MIN_TIME, MAX_TIME)!;
  assert.equal(mercurySolarDayAt(MAX_TIME, MIN_TIME)!.orbits, -longSeek.orbits);
  assert.ok(Math.abs(longSeek.orbits - longSeek.days / 87.969) < 0.1);
});

void test('the Sun reverses its usual apparent drift near Mercury perihelion', () => {
  let apsis = SearchPlanetApsis(Body.Mercury, new Date(J2000_MS));
  if (apsis.kind === 1)
    apsis = SearchPlanetApsis(Body.Mercury, apsis.time.AddDays(1));
  const perihelion = apsis.time.date.getTime();
  const before = mercurySolarDayAt(J2000_MS, perihelion - DAY_MS)!;
  const after = mercurySolarDayAt(J2000_MS, perihelion + DAY_MS)!;
  assert.ok(angularDifference(after.solarLongitude, before.solarLongitude) > 0);
  const farther = mercurySolarDayAt(J2000_MS, perihelion + 21 * DAY_MS)!;
  const next = mercurySolarDayAt(J2000_MS, perihelion + 23 * DAY_MS)!;
  assert.ok(angularDifference(next.solarLongitude, farther.solarLongitude) < 0);
});

void test('readings and the jump respect both simulation bounds', () => {
  assert.equal(mercurySolarDayAt(MIN_TIME, MIN_TIME)!.orbits, 0);
  assert.equal(mercurySolarDayAt(MAX_TIME, MAX_TIME)!.spins, 0);
  assert.equal(mercurySolarDayAt(MIN_TIME - 1, MIN_TIME), null);
  assert.equal(mercurySolarDayAt(MAX_TIME, MAX_TIME + 1), null);
  assert.equal(mercurySolarDayAt(J2000_MS, NaN), null);
  assert.equal(mercuryTwoOrbitTime(MAX_TIME), null);
  const interval = mercuryTwoOrbitTime(MIN_TIME)! - MIN_TIME;
  assert.equal(mercuryTwoOrbitTime(MAX_TIME - interval), MAX_TIME);
  assert.equal(mercuryTwoOrbitTime(MAX_TIME - interval + 1), null);
});

void test('the polar reading exposes its directions and ordered counts in text', () => {
  const render = (start: number, time: number) =>
    renderToStaticMarkup(
      React.createElement(
        I18nProvider,
        { initialLocale: 'en', initialMessages: serverCatalogs.en },
        React.createElement(MercurySolarDay, {
          start,
          time,
          compact: true,
          onSeek() {},
          onExit() {},
        }),
      ),
    );
  const html = render(J2000_MS, mercuryTwoOrbitTime(J2000_MS)!);
  assert.match(html, /Fixed stellar reference/);
  assert.match(html, /Sun from meridian: 94\.4°/);
  assert.match(html, /<dt>Turns relative to stars<\/dt><dd>3\.00<\/dd>/);
  assert.match(html, /<dt>Orbits around the Sun<\/dt><dd>2\.00<\/dd>/);
  assert.match(html, /Jump ahead about two orbits/);
  assert.match(html, /mercury-solar-day-diagram" aria-hidden="true"/);
  const boundary = render(MAX_TIME, MAX_TIME);
  assert.doesNotMatch(boundary, /Jump ahead about two orbits/);
  assert.match(boundary, /beyond the simulation/);
});

void test('Mercury solar-day copy is present in all 12 locale catalogs', () => {
  const keys = [
    mercurySolarDayTitle,
    '太阳相对经线：{{angle}}°（向东为正）',
    '水星本初子午线',
    '恒星自转圈数',
    '绕日公转圈数',
    '跳到约两圈公转后',
    '为什么一个太阳日这么长？',
    '水星太阳日演示需要标准历表和自转模型，沙盘使用独立的动力学模型。',
  ];
  for (const [locale, catalog] of Object.entries(serverCatalogs)) {
    for (const key of keys) {
      assert.ok(catalog[key], `${locale}: ${key}`);
      if (locale !== 'zh-CN') assert.notEqual(catalog[key], key, locale);
    }
  }
});
