import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSeasonEvents } from '../lib/season-events';
import { MAX_TIME, MIN_TIME } from '../lib/simulation-time';
import { languages, translator } from '../lib/i18n';

void test('seasons follow the simulated instant across years', () => {
  const events = calculateSeasonEvents(Date.UTC(2026, 9, 3));
  assert.deepEqual(events.map((event) => event.kind), ['december', 'march', 'june', 'september']);
  assert.equal(events.length, 4);
  assert.ok(events.every((event, index) => index === 0 || event.peak > events[index - 1].peak));
  // Timeanddate's 2027 table gives 20 March 20:24 UTC.
  assert.ok(Math.abs(events[1].peak - Date.UTC(2027, 2, 20, 20, 24)) < 5 * 60_000);
  assert.equal(new Date(events[1].peak + 8 * 3600000).getUTCDate(), 21);
  assert.equal(calculateSeasonEvents(events[0].peak)[0].peak, events[0].peak);
  assert.equal(calculateSeasonEvents(events[0].peak + 1000)[0].kind, 'march');
});

void test('season categories and event names are translated in every locale', () => {
  for (const locale of Object.keys(languages) as Array<keyof typeof languages>) {
    const t = translator(locale);
    for (const key of ['二分二至', '三月分点', '六月至点', '九月分点', '十二月至点', '全球事件时刻', '阅读二分二至指南']) {
      assert.ok(languages[locale].messages[key], `${locale}: ${key}`);
      assert.ok(t(key), `${locale}: ${key}`);
    }
  }
});

void test('seasons respect both limits of the simulation clock', () => {
  assert.equal(calculateSeasonEvents(MIN_TIME).length, 4);
  assert.deepEqual(calculateSeasonEvents(MAX_TIME), []);
  assert.ok(calculateSeasonEvents(Date.UTC(2200, 9, 1)).every((event) => event.peak <= MAX_TIME));
  assert.throws(() => calculateSeasonEvents(MIN_TIME - 1));
  assert.throws(() => calculateSeasonEvents(MAX_TIME + 1));
});
