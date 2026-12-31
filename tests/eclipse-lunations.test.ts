import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SearchGlobalSolarEclipse } from 'astronomy-engine';
import EclipseLunationComparison from '../components/eclipse-lunation-comparison';
import { compareEclipseLunations } from '../lib/eclipse-lunations';
import { languages, translator, type Locale } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';
import { DAY_MS, MAX_TIME, MIN_TIME } from '../lib/simulation-time';

function globalPeak(start: number) {
  return SearchGlobalSolarEclipse(new Date(start)).peak.date.getTime();
}

void test('the April 2024 eclipse and its neighboring new moons agree with independent ephemerides', () => {
  const peak = globalPeak(Date.UTC(2024, 3, 1));
  assert.ok(Math.abs(peak - Date.UTC(2024, 3, 8, 18, 17)) < 60_000);

  const comparison = compareEclipseLunations(peak);
  assert.ok(comparison);
  // NASA GSFC phase tables (UTC) and JPL Horizons (Earth center, quantity 31).
  // Horizons uses apparent coordinates at the tabulated minute.
  const ranges = [
    [comparison.previous, Date.UTC(2024, 2, 10, 9), -2.256218, undefined],
    [comparison.selected, Date.UTC(2024, 3, 8, 18, 21), 0.3494598, '日全食'],
    [comparison.next, Date.UTC(2024, 4, 8, 3, 22), 2.8163024, undefined],
  ] as const;
  for (const [phase, date, latitude, eclipse] of ranges) {
    assert.equal(phase.status, 'found');
    assert.ok(Math.abs(phase.time - date) < 60_000);
    assert.ok(Math.abs(phase.latitude - latitude) < 0.002);
    assert.equal(phase.eclipse, eclipse);
  }
  assert.ok(
    comparison.selected.status === 'found' &&
      comparison.selected.time - peak > 180_000,
  );
});

void test('consecutive eclipses are matched to their own lunations', () => {
  const july = compareEclipseLunations(globalPeak(Date.UTC(2018, 6, 1)));
  const august = compareEclipseLunations(globalPeak(Date.UTC(2018, 7, 1)));
  assert.ok(july && august);
  assert.equal(july.next.status, 'found');
  assert.equal(august.selected.status, 'found');
  assert.equal(july.next.eclipse, '日偏食');
  assert.equal(august.selected.eclipse, '日偏食');
  assert.ok(Math.abs(july.next.time - august.selected.time) < 1_000);
});

void test('comparisons cross December correctly and stay within the simulation range', () => {
  const december = compareEclipseLunations(globalPeak(Date.UTC(2019, 11, 1)));
  assert.ok(december);
  assert.equal(december.selected.status, 'found');
  assert.equal(december.next.status, 'found');
  assert.equal(new Date(december.selected.time).getUTCFullYear(), 2019);
  assert.equal(new Date(december.next.time).getUTCFullYear(), 2020);

  for (const start of [MIN_TIME, Date.UTC(2200, 9, 1)]) {
    const phases = compareEclipseLunations(globalPeak(start));
    assert.ok(phases);
    for (const phase of Object.values(phases)) {
      assert.equal(phase.status, 'found');
      assert.ok(phase.time >= MIN_TIME && phase.time <= MAX_TIME);
    }
  }
  for (const invalid of [
    MIN_TIME - 1,
    MAX_TIME + 1,
    NaN,
    Date.UTC(2024, 3, 2),
  ]) {
    assert.equal(compareEclipseLunations(invalid), null);
  }
  // The preceding March new moon has no solar eclipse.
  assert.equal(compareEclipseLunations(Date.UTC(2024, 2, 10, 9)), null);
  assert.ok(december.next.time - december.selected.time < 31 * DAY_MS);
});

void test('the planner comparison is a closed disclosure in every locale', () => {
  for (const locale of Object.keys(languages) as Locale[]) {
    const label = '与相邻新月比较';
    assert.ok(languages[locale].messages[label], locale);
    const html = renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: locale },
        createElement(EclipseLunationComparison, {
          peak: Date.UTC(2024, 3, 8, 18, 17),
          utcOffset: 8,
          format: (time) => String(time),
        }),
      ),
    );
    assert.match(html, /^<details class="eclipse-lunations"><summary>/);
    assert.ok(html.includes(renderToStaticMarkup(translator(locale)(label))));
    assert.doesNotMatch(html, /<time/);
  }
});
