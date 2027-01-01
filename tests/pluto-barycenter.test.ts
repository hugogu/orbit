import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import MoonGuide from '../components/moon-guide';
import { languages, translator } from '../lib/i18n';
import {
  plutoCharonAt,
  plutoCharonChart,
  plutoCharonGm,
} from '../lib/pluto-barycenter';
import { CHARON_MEAN_PERIOD_DAYS } from '../lib/satellite-elements';
import { DAY_MS, J2000_MS, MAX_TIME, MIN_TIME } from '../lib/simulation-time';

const title = '冥王星与冥卫一的共同质心';

void test('the two orbital positions preserve their mass-weighted center', () => {
  const { pluto: plutoGm, charon: charonGm } = plutoCharonGm;
  const { pluto: plutoOrbit, charon: charonOrbit } = plutoCharonChart;
  const nasaSeparationKm = 19596;
  const nasaCharonFraction = 1.586 / (13.03 + 1.586);
  // NASA Pluto Fact Sheet gives the separation in km and masses in 10²¹ kg.
  assert.ok(
    Math.abs(plutoOrbit.orbitKm - nasaSeparationKm * nasaCharonFraction) < 10,
  );
  assert.ok(
    Math.abs(
      charonOrbit.orbitKm - nasaSeparationKm * (1 - nasaCharonFraction),
    ) < 10,
  );
  assert.ok(plutoOrbit.orbitKm > plutoOrbit.radiusKm);

  for (const days of [
    (MIN_TIME - J2000_MS) / DAY_MS,
    -100,
    0,
    3,
    10,
    (MAX_TIME - J2000_MS) / DAY_MS,
  ]) {
    const { pluto, charon } = plutoCharonAt(days);
    for (const axis of ['x', 'y'] as const) {
      assert.ok(
        Math.abs(pluto[axis] * plutoGm + charon[axis] * charonGm) < 1e-8,
      );
    }
    assert.ok(
      Math.abs(Math.hypot(pluto.x, pluto.y) - plutoOrbit.orbitKm) < 1e-8,
    );
    assert.ok(
      Math.abs(Math.hypot(charon.x, charon.y) - charonOrbit.orbitKm) < 1e-8,
    );
  }
});

void test('both bodies move prograde through the orbital plane and return together', () => {
  assert.ok(Math.abs(CHARON_MEAN_PERIOD_DAYS - 6.3872) < 0.0001);
  const start = plutoCharonAt(0);
  const quarter = plutoCharonAt(CHARON_MEAN_PERIOD_DAYS / 4);
  const end = plutoCharonAt(CHARON_MEAN_PERIOD_DAYS);
  assert.ok(start.charon.x > 0);
  assert.ok(quarter.charon.y > 0);
  assert.ok(quarter.pluto.y < 0);
  assert.ok(Math.abs(quarter.charon.x) < 0.01);
  for (const id of ['pluto', 'charon'] as const) {
    assert.ok(
      Math.hypot(end[id].x - start[id].x, end[id].y - start[id].y) < 0.01,
    );
  }
});

void test('the disclosure starts closed and is scoped to the Pluto ephemeris guide', () => {
  const renderGuide = (bodyId: string, plutoTime: number | null) =>
    renderToStaticMarkup(
      React.createElement(MoonGuide, { bodyId, plutoTime, onSelect: () => {} }),
    );
  const pluto = renderGuide('pluto', J2000_MS);
  assert.match(pluto, /<details class="pluto-barycenter"><summary/);
  assert.ok(pluto.includes(renderToStaticMarkup(translator()(title))));
  assert.doesNotMatch(pluto, /barycenter-diagram/);
  assert.doesNotMatch(renderGuide('pluto', null), /pluto-barycenter/);
  assert.doesNotMatch(renderGuide('jupiter', J2000_MS), /pluto-barycenter/);
});

void test('all languages have the diagram label, readouts, and explanation', () => {
  for (const language of Object.values(languages)) {
    for (const key of [
      title,
      '距共同质心的距离',
      '十字标出共同质心，也就是两者的质量中心。冥卫一的质量约为冥王星的 {{mass}}。两者始终位于质心两侧，约每 {{period}} 天绕行一圈。质心位于冥王星表面之外。',
      '沿轨道极轴俯视，圆盘和轨道使用同一比例尺，独立于 3D 场景的大小和距离设置。位置随模拟时钟变化，采用固定平均轨道近似。',
      'JPL 卫星物理参数',
    ]) {
      assert.ok(language.messages[key], `${language.name}: ${key}`);
    }
  }
});
