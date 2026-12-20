import test from 'node:test';
import assert from 'node:assert/strict';
import { venusPhaseAt, venusPhasePath } from '../lib/venus-phase';
import { MAX_TIME, MIN_TIME } from '../lib/simulation-time';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import VenusPhase from '../components/venus-phase';
import { languages } from '../lib/i18n';

void test('Venus phases follow the independent transit dates and phase geometry', () => {
  // NASA transit catalog: Venus crossed the Sun on 2012-06-06 UTC.
  const transit = venusPhaseAt(Date.UTC(2012, 5, 6, 1, 29))!;
  assert.ok(transit.fraction < 0.01);
  assert.ok(transit.angle > 165);
  const opposite = venusPhaseAt(Date.UTC(2012, 8, 1))!;
  assert.ok(opposite.fraction > transit.fraction);
  for (const phase of [transit, opposite])
    assert.ok(
      Math.abs(
        phase.fraction - (1 + Math.cos((phase.angle * Math.PI) / 180)) / 2,
      ) < 1e-10,
    );
});

void test('Venus phase is independent of display settings and respects simulation range', () => {
  const time = Date.UTC(2026, 0, 1);
  assert.deepEqual(venusPhaseAt(time), venusPhaseAt(time));
  assert.equal(venusPhaseAt(MIN_TIME - 1), null);
  assert.equal(venusPhaseAt(MAX_TIME + 1), null);
  assert.equal(venusPhaseAt(Number.NaN), null);
  assert.match(venusPhasePath(0.5), /^M /);
  assert.notEqual(venusPhasePath(0), venusPhasePath(1));
});

void test('Venus reading presents the same model instant as a readable diagram', () => {
  const html = renderToStaticMarkup(
    React.createElement(VenusPhase, { time: Date.UTC(2012, 5, 6, 1, 29) }),
  );
  assert.match(html, /aria-label=/);
  assert.match(html, /<svg/);
  assert.match(html, /<strong>/);
  assert.match(html, /<path d="M /);
});

void test('Venus phase labels exist in every locale', () => {
  for (const language of Object.values(languages))
    for (const key of [
      '从地球看金星盈亏',
      '地心受照比例',
      '金星处相位角',
      '金星盘面为方向示意。数值为地心模型结果；当地可见性取决于地平线和太阳位置。切勿用未正确防护的光学设备朝向太阳。',
    ])
      assert.ok(language.messages[key], `${language.name}: ${key}`);
});
