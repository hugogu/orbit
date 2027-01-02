import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import MoonDetails from '../components/moon-details';
import PhobosHorizon from '../components/phobos-horizon';
import { languages, translator, type Locale } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';
import { orbitingMoons } from '../lib/moon-orbits';
import { marsMoonHorizon } from '../lib/phobos-horizon';
import { J2000_MS, MAX_TIME, MIN_TIME } from '../lib/simulation-time';

const referenceTime = Date.UTC(2026, 8, 1);

void test('the two prograde moons fall on opposite sides of Mars’s sidereal rate', () => {
  const phobos = marsMoonHorizon(referenceTime, 'Phobos')!;
  const deimos = marsMoonHorizon(referenceTime, 'Deimos')!;
  // NASA Mars Fact Sheet: 24.6229 h sidereal spin and 24.6597 h solar day;
  // 0.31891 and 1.26244 Earth days for the moons' sidereal orbital periods.
  const marsRate = 360 / 24.6229;
  assert.ok(Math.abs(phobos.spinRate - marsRate) < 0.001);
  assert.ok(Math.abs(phobos.spinRate - 360 / 24.6597) > 0.02);
  assert.ok(Math.abs(phobos.orbitRate - 360 / (24 * 0.31891)) < 1.6);
  assert.ok(Math.abs(deimos.orbitRate - 360 / (24 * 1.26244)) < 0.02);
  assert.ok(phobos.orbitRate > phobos.spinRate);
  assert.ok(deimos.orbitRate > 0 && deimos.orbitRate < deimos.spinRate);
});

void test('the surface observer sees a western Phobos rise and eastern set', () => {
  const beforeRise = marsMoonHorizon(Date.UTC(2026, 8, 1, 9, 15))!;
  const afterRise = marsMoonHorizon(Date.UTC(2026, 8, 1, 9, 30))!;
  const beforeSet = marsMoonHorizon(Date.UTC(2026, 8, 1, 13, 15))!;
  const afterSet = marsMoonHorizon(Date.UTC(2026, 8, 1, 13, 30))!;
  for (const reading of [beforeRise, afterRise]) assert.ok(reading.eastKm < 0);
  for (const reading of [beforeSet, afterSet]) assert.ok(reading.eastKm > 0);
  assert.ok(beforeRise.altitude < 0 && afterRise.altitude > 0);
  assert.ok(beforeSet.altitude > 0 && afterSet.altitude < 0);

  const deimosBefore = marsMoonHorizon(Date.UTC(2026, 8, 1, 23, 45), 'Deimos')!;
  const deimosAfter = marsMoonHorizon(Date.UTC(2026, 8, 2), 'Deimos')!;
  assert.ok(deimosBefore.eastKm < 0 && deimosAfter.eastKm < 0);
  assert.ok(deimosBefore.altitude > 0 && deimosAfter.altitude < 0);
});

void test('the projected points and rate are deterministic after reverse seeks and at both limits', () => {
  const initial = marsMoonHorizon(J2000_MS)!;
  assert.ok(Math.abs(initial.observer.y) < 1e-8);
  assert.ok(initial.observer.x > 3389 && initial.observer.x < 3391);

  for (const time of [MIN_TIME, MAX_TIME]) {
    const reading = marsMoonHorizon(time)!;
    assert.ok(reading.altitude >= -90 && reading.altitude <= 90);
    assert.ok(reading.orbitRate > reading.spinRate);
    assert.ok(Math.hypot(reading.moon.x, reading.moon.y) > 9200);
  }
  assert.deepEqual(marsMoonHorizon(J2000_MS), initial);
  for (const time of [MIN_TIME - 1, MAX_TIME + 1, NaN]) {
    assert.equal(marsMoonHorizon(time), null);
  }
});

void test('the Phobos dossier offers one collapsed, localized guide without seeking', () => {
  const phobos = orbitingMoons.find(({ id }) => id === 'moon-phobos')!;
  for (const locale of Object.keys(languages) as Locale[]) {
    const name = translator(locale)('火卫一为何从西方升起？');
    const html = renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: locale },
        createElement(
          MoonDetails,
          {
            moon: phobos,
            onSelect: () => assert.fail('guide must not change selection'),
          },
          createElement(PhobosHorizon, {
            time: referenceTime,
            onStep: () => assert.fail('guide must not seek automatically'),
          }),
        ),
      ),
    );
    assert.match(html, /<details class="phobos-horizon"><summary>/);
    assert.ok(html.includes(renderToStaticMarkup(name)), locale);
    assert.equal(html.match(/class="phobos-horizon"/g)?.length, 1);
    assert.doesNotMatch(html, /class="phobos-diagram"/);
  }
});
