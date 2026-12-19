import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateEarthApsides } from '../lib/earth-apsides';
import { MAX_TIME, MIN_TIME } from '../lib/simulation-time';

void test('Earth apsides alternate and agree approximately with independent Horizons dates', () => {
  // JPL Horizons-based UTC table: https://neoprogrammics.com/archive/10-Year-Earth-Perihelion-Aphelion-Table/
  for (const [year, peri, aphe] of [
    [2026, '2026-01-03T17:16:00Z', '2026-07-06T17:31:00Z'],
    [2027, '2027-01-03T02:33:00Z', '2027-07-05T05:06:00Z'],
  ] as const) {
    const events = calculateEarthApsides(Date.UTC(year, 0, 1));
    assert.deepEqual(
      events.map((event) => event.kind),
      ['perihelion', 'aphelion'],
    );
    for (const [event, reference] of events.map(
      (event, index) => [event, [peri, aphe][index]] as const,
    )) {
      assert.ok(Math.abs(event.peak - Date.parse(reference)) < 60 * 60_000);
      assert.ok(
        event.distanceKm > 147_000_000 && event.distanceKm < 153_000_000,
      );
    }
  }
});

void test('Earth apsides follow the snapshot and stop at simulation boundaries', () => {
  const first = calculateEarthApsides(Date.UTC(2027, 0, 1))[0];
  assert.ok(
    Math.abs(calculateEarthApsides(first.peak)[0].peak - first.peak) < 1000,
  );
  assert.notEqual(calculateEarthApsides(first.peak + 1000)[0].peak, first.peak);
  assert.equal(calculateEarthApsides(MIN_TIME).length, 2);
  assert.deepEqual(calculateEarthApsides(MAX_TIME), []);
  assert.throws(() => calculateEarthApsides(MIN_TIME - 1));
  assert.throws(() => calculateEarthApsides(MAX_TIME + 1));
});
