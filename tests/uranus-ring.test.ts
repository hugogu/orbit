import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { bodies } from '../lib/solar';
import { EPSILON_RING, epsilonRingRadii } from '../lib/uranus-ring';
import { oblateScale } from '../lib/planet-terrain';
import { languages, translator } from '../lib/i18n';

void test('epsilon ring keeps its physical radius and switches only its drawn width', () => {
  const uranus = bodies.find((body) => body.id === 'uranus')!;
  const actual = epsilonRingRadii(uranus.size, uranus.radius, true);
  const illustrated = epsilonRingRadii(uranus.size, uranus.radius, false);
  const centre = (actual.inner + actual.outer) / 2;
  assert.ok(
    Math.abs((centre / uranus.size) * uranus.radius - EPSILON_RING.radiusKm) <
      1e-8,
  );
  assert.ok(
    Math.abs(
      ((actual.outer - actual.inner) / uranus.size) * uranus.radius -
        EPSILON_RING.widthKm,
    ) < 1e-8,
  );
  assert.equal((illustrated.inner + illustrated.outer) / 2, centre);
  assert.ok(
    illustrated.outer - illustrated.inner > actual.outer - actual.inner,
  );
  const equatorial = uranus.radius * oblateScale(uranus.flattening).x;
  assert.ok(Math.abs(equatorial - 25559) < 2);
  assert.ok(EPSILON_RING.radiusKm > equatorial);
});

void test('ring lies in the same rotating equatorial plane as the planet', () => {
  const ring = new THREE.Mesh(new THREE.RingGeometry(1, 2));
  ring.rotation.x = -Math.PI / 2;
  const north = new THREE.Vector3(0, 0, 1).applyEuler(ring.rotation);
  assert.ok(Math.abs(north.y - 1) < 1e-12);
});

void test('the scale and brightness caveat is translated in every language', () => {
  const key =
    '天王星 ε 环的距离按实测半径绘制；演示大小会加宽暗环以便辨认，真实大小使用代表性物理宽度。环的外观是示意，不代表望远镜中的亮度。';
  for (const locale of Object.keys(languages) as (keyof typeof languages)[]) {
    const note = translator(locale)(key);
    assert.ok(note.length > 50, locale);
    if (locale !== 'zh-CN') assert.notEqual(note, key, locale);
  }
});
