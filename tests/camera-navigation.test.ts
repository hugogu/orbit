import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cameraLimits,
  cameraNavigationChanged,
} from '../lib/camera-navigation';
import { comets } from '../lib/comets';
import { displayRadius } from '../lib/display-scale';
import { lunarTerrain } from '../lib/moon-orbits';
import { TERRAIN_EXAGGERATION } from '../lib/planet-terrain';

const initial = {
  selected: 'earth',
  reset: 0,
  view: 205,
  top: false,
  scale: 'illustrated' as const,
  realSizes: false,
  systemView: false,
  width: 1280,
  height: 900,
  paused: true,
  locale: 'en-US',
};

void test('comet close-ups retain foreground depth at both display scales', () => {
  for (const { id } of comets) {
    for (const realSizes of [true, false]) {
      const state = { selected: id, cometId: id, realSizes };
      const radius = displayRadius(id, 'distance', realSizes);
      assert.deepEqual(cameraLimits(state, radius, false), {
        minDistance: 1,
        near: 0.05,
      });
    }
  }
  for (const selected of ['moon-phobos', 'earth', 'eros']) {
    const state = { selected, cometId: null, realSizes: true };
    const radius = displayRadius(selected, 'distance', true);
    const limits = cameraLimits(state, radius, selected === 'eros');
    assert.ok(limits.near > 0 && limits.near < radius);
    assert.equal(limits.minDistance, radius * 1.2);
  }
});

void test('Moon close-ups use its displayed radius and clear the highest terrain', () => {
  const selected = lunarTerrain.id;
  const relief =
    (lunarTerrain.terrainMaxKm * TERRAIN_EXAGGERATION) / lunarTerrain.radius;
  for (const scale of ['illustrated', 'distance'] as const) {
    for (const realSizes of [false, true]) {
      const state = { selected, cometId: null, realSizes };
      const radius = displayRadius(selected, scale, realSizes);
      const limits = cameraLimits(state, radius, false);
      assert.equal(limits.minDistance, radius * 1.1);
      assert.ok(limits.minDistance - limits.near > radius * (1 + relief));
    }
  }
  const radius = displayRadius(selected, 'distance', false);
  assert.deepEqual(
    cameraLimits(
      { selected, cometId: null, realSizes: false, sandbox: {} },
      radius,
      false,
    ),
    { minDistance: 1, near: 0.05 },
  );
});

void test('resizing and unrelated state changes do not request a camera flight', () => {
  let previous = initial;
  for (const [width, height] of [
    [1000, 720],
    [390, 844],
    [844, 390],
    [1280, 900],
    [640, 450],
  ]) {
    const current = { ...previous, width, height };
    assert.equal(cameraNavigationChanged(previous, current), false);
    previous = current;
  }
  const unrelated = { ...previous, paused: false, locale: 'ja-JP' };
  assert.equal(cameraNavigationChanged(previous, unrelated), false);
});

void test('initial framing and explicit navigation still request a camera flight', () => {
  assert.equal(cameraNavigationChanged(null, initial), true);
  for (const change of [
    { selected: 'moon' },
    { selected: null },
    { reset: 1 },
    { view: 400 },
    { top: true },
    { scale: 'distance' as const },
    { realSizes: true },
    { systemView: true },
  ]) {
    assert.equal(
      cameraNavigationChanged(initial, { ...initial, ...change }),
      true,
      JSON.stringify(change),
    );
    const resized = { ...initial, ...change, width: 390, height: 844 };
    assert.equal(
      cameraNavigationChanged(initial, resized),
      true,
      'navigation still applies when it coincides with a resize',
    );
  }
});
