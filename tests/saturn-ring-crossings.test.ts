import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateSaturnRingCrossings,
  saturnRingOpening,
  saturnSightline,
} from '../lib/saturn-ring-crossings';
import { MAX_TIME, MIN_TIME } from '../lib/simulation-time';

void test('Earth ring-plane crossings match NASA dates and elongations', () => {
  // https://science.nasa.gov/missions/hubble/hubble-views-saturn-ring-plane-crossing/
  const published = [
    ['2025-03-23', 10, 1],
    ['2038-10-15', 28, -1],
    ['2039-04-01', 163, 1],
    ['2039-07-09', 66, -1],
  ] as const;
  const before = calculateSaturnRingCrossings(Date.UTC(2025, 0, 1));
  const triple = calculateSaturnRingCrossings(Date.UTC(2026, 0, 1));
  assert.deepEqual(before.slice(1), triple.slice(0, 2));
  for (const [i, event] of [before[0], ...triple].entries()) {
    const [day, elongation, beforeSign] = published[i];
    assert.equal(new Date(event.peak).toISOString().slice(0, 10), day);
    assert.ok(Math.abs(event.elongation - elongation) < 1);
    assert.equal(Math.sign(saturnRingOpening(event.peak - 1000)), beforeSign);
    assert.equal(Math.sign(saturnRingOpening(event.peak + 1000)), -beforeSign);
    const emission = saturnSightline(event.peak).t.date.getTime();
    assert.ok(event.peak - emission > 60 * 60 * 1000);
  }
  // Saturn's January 2039 equinox is the Sun's crossing, between two Earth crossings.
  assert.equal(
    triple.some(({ peak }) => new Date(peak).getUTCMonth() === 0),
    false,
  );
});

void test('the search includes its exact opening instant and respects both range limits', () => {
  const first = calculateSaturnRingCrossings(MIN_TIME);
  assert.equal(first.length, 3);
  assert.ok(first[0].peak >= MIN_TIME);
  const last = calculateSaturnRingCrossings(Date.UTC(2186, 0, 1));
  assert.equal(last.length, 2);
  assert.ok(last[1].peak <= MAX_TIME);
  assert.deepEqual(calculateSaturnRingCrossings(last[0].peak), last);
  assert.deepEqual(
    calculateSaturnRingCrossings(last[0].peak + 1),
    last.slice(1),
  );
  assert.deepEqual(calculateSaturnRingCrossings(last[1].peak + 1), []);
  for (const invalid of [MIN_TIME - 1, MAX_TIME, MAX_TIME + 1, NaN]) {
    assert.deepEqual(calculateSaturnRingCrossings(invalid), []);
  }
});
