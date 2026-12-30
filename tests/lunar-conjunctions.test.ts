import assert from 'node:assert/strict';
import test from 'node:test';
import { Body, Ecliptic, GeoVector } from 'astronomy-engine';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import LunarConjunctionList from '../components/lunar-conjunction-list';
import { languages, translator, type Locale } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';
import { calculateLunarConjunctions } from '../lib/lunar-conjunctions';
import { DAY_MS, MAX_TIME, MIN_TIME } from '../lib/simulation-time';

const start = Date.UTC(2026, 0, 1);

void test('Moon–planet conjunctions agree with Horizons apparent ecliptic coordinates', () => {
  // https://ssd.jpl.nasa.gov/horizons/manual.html
  // Observer 500@399, quantity 31, 1-minute UTC steps. Interpolate the
  // longitude difference to zero and take the latitude difference there.
  const reference = [
    ['jupiter', Date.UTC(2026, 0, 3, 22, 54, 25), 3.6203],
    ['mars', Date.UTC(2026, 0, 18, 15, 11, 26), 2.5411],
    ['saturn', Date.UTC(2026, 0, 23, 9, 32, 55), 3.8434],
  ] as const;
  const events = calculateLunarConjunctions(start);
  for (const [body, time, separation] of reference) {
    const event = events.find((event) => event.body === body)!;
    assert.ok(Math.abs(event.peak - time) < 30_000, body);
    assert.ok(Math.abs(event.separation - separation) < 0.002, body);
  }
  assert.equal(events.length, 6);
  assert.equal(
    new Set(events.map(({ body, peak }) => `${body}-${peak}`)).size,
    6,
  );
  assert.deepEqual(
    events.map(({ peak }) => peak),
    events.map(({ peak }) => peak).sort((a, b) => a - b),
  );
  for (const [body] of reference)
    assert.equal(events.filter((event) => event.body === body).length, 2);
});

void test('the search crosses 360° to 0° and includes an event at its own millisecond', () => {
  const first = calculateLunarConjunctions(start)[0];
  assert.equal(first.body, 'jupiter');
  const relative = (ms: number) => {
    const time = new Date(ms);
    const moon = Ecliptic(GeoVector(Body.Moon, time, true));
    const planet = Ecliptic(GeoVector(Body.Jupiter, time, true));
    return (moon.elon - planet.elon + 360) % 360;
  };
  assert.ok(relative(first.peak - 60_000) > 359);
  assert.ok(relative(first.peak + 60_000) < 1);
  assert.deepEqual(calculateLunarConjunctions(first.peak)[0], first);
  assert.ok(calculateLunarConjunctions(first.peak + 1)[0].peak > first.peak);
  // Jupiter and the Moon are still getting closer at the longitude conjunction.
  const later = new Date(first.peak + 10 * 60_000);
  const moon = GeoVector(Body.Moon, later, true);
  const jupiter = GeoVector(Body.Jupiter, later, true);
  const dot = moon.x * jupiter.x + moon.y * jupiter.y + moon.z * jupiter.z;
  const separation =
    (Math.acos(dot / (moon.Length() * jupiter.Length())) * 180) / Math.PI;
  assert.ok(separation < first.separation);
});

void test('conjunctions span New Year and stop at the exact simulation limit', () => {
  const newYearStart = Date.UTC(2025, 11, 15);
  const newYear = calculateLunarConjunctions(newYearStart);
  assert.equal(newYear.length, 6);
  assert.ok(newYear.some(({ peak }) => peak >= start));
  assert.ok(newYear.some(({ peak }) => peak < start));
  assert.ok(newYear.every(({ peak }) => peak >= newYearStart));
  assert.equal(calculateLunarConjunctions(MIN_TIME).length, 6);
  const finalMonth = calculateLunarConjunctions(MAX_TIME - 30 * DAY_MS);
  assert.equal(finalMonth.length, 3);
  assert.ok(finalMonth.every(({ peak }) => peak <= MAX_TIME));
  assert.deepEqual(calculateLunarConjunctions(MAX_TIME), []);
});

void test('conjunction rows render dates, angles, links and named jump controls in every locale', () => {
  const event = calculateLunarConjunctions(start)[0];
  for (const locale of Object.keys(languages) as Locale[]) {
    const t = translator(locale);
    const title = t('月球与{{name}}合相', { name: t('木星') });
    // UTC+8 puts the first event on the following local date.
    const format = (ms: number) =>
      new Date(ms + 8 * 3_600_000).toISOString().slice(0, 10);
    const html = renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: locale },
        createElement(LunarConjunctionList, {
          events: [event],
          format,
          onGuide: () => {},
          onView: () => {},
        }),
      ),
    );
    const [summary, actions] = html.split('</summary>');
    assert.ok(summary.includes(renderToStaticMarkup(title)), locale);
    assert.match(summary, /dateTime="2026-01-03T22:[^"]+">2026-01-04/);
    const angle = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(event.separation);
    assert.ok(
      summary.includes(
        renderToStaticMarkup(t('地心角距 {{angle}}°', { angle })),
      ),
      locale,
    );
    assert.doesNotMatch(summary, /sky-event-tag|<button/);
    assert.match(actions, /\/events\/conjunction/);
    assert.ok(
      actions.includes(
        renderToStaticMarkup(
          t('查看{{event}}，{{time}}', {
            event: title,
            time: format(event.peak),
          }),
        ),
      ),
      locale,
    );
  }
});

void test('angular separations below display precision stay distinguishable from zero', () => {
  const html = renderToStaticMarkup(
    createElement(
      I18nProvider,
      { initialLocale: 'en' },
      createElement(LunarConjunctionList, {
        events: [{ body: 'jupiter', peak: start, separation: 0.001 }],
        format: () => 'Jan 1, 2026',
        onGuide: () => {},
        onView: () => {},
      }),
    ),
  );
  assert.match(html, /Geocentric separation &lt;0\.01°/);
});
