import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { bodies } from '../lib/solar';
import { createUranusRings } from '../components/uranus-rings';
import { epsilonRingRadii, uranusRings } from '../lib/uranus-ring';
import { orbitingMoons } from '../lib/moon-orbits';
import { displayRadius, moonDisplayOffset } from '../lib/display-scale';
import { bodyOrientation } from '../lib/ephemeris';
import { oblateScale } from '../lib/planet-terrain';
import { languages, translator } from '../lib/i18n';

const uranus = bodies.find((body) => body.id === 'uranus')!;

void test('the ring shader keeps measured radii and resolves distinct narrow cores', () => {
  const mesh = createUranusRings(uranus, new THREE.PointLight());
  const bands: THREE.Vector4[] = mesh.material.uniforms.bands.value;
  assert.equal(bands.length, 11);
  const equatorial = uranus.radius * oblateScale(uranus.flattening).x;
  assert.ok(Math.abs(equatorial - 25559) < 2);
  let edge = equatorial / uranus.radius;
  for (const [index, [name, radiusKm, widthKm]] of uranusRings.entries()) {
    const { x: radius, y: physical, z: illustrated, w: opacity } = bands[index];
    assert.ok(Math.abs(radius * uranus.radius - radiusKm) < 1e-8, name);
    assert.ok(Math.abs(physical * uranus.radius - widthKm) < 1e-8, name);
    assert.ok(illustrated >= physical && opacity > 0 && opacity <= 1, name);
    assert.ok(radius - illustrated / 2 > edge, name);
    edge = radius + illustrated / 2;
  }
  const epsilon = bands.at(-1)!;
  assert.equal(epsilon.x, 51149 / uranus.radius);
  assert.equal(epsilon.y, 58.1 / uranus.radius);
  assert.ok(epsilon.z > epsilon.y);
  assert.ok(bands.slice(0, -1).every((band) => band.w < epsilon.w));
  assert.ok(mesh.geometry.parameters.outerRadius > edge);
  assert.equal(mesh.scale.x, uranus.size);
  assert.equal(mesh.material.depthTest, true);
  assert.equal(mesh.material.depthWrite, false);
  assert.equal(mesh.material.side, THREE.DoubleSide);
});

void test('the equatorial rings track sunlight as Uranus rotates and moves', () => {
  const sun = new THREE.PointLight();
  const pivot = new THREE.Group();
  const mesh = createUranusRings(uranus, sun);
  pivot.add(mesh);
  const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion);
  assert.ok(normal.distanceTo(new THREE.Vector3(0, 1, 0)) < 1e-12);
  const scene = new THREE.Scene();
  scene.add(sun, pivot);
  const draw = () => {
    scene.updateMatrixWorld();
    mesh.onBeforeRender(
      null as never,
      scene,
      new THREE.PerspectiveCamera(),
      mesh.geometry,
      mesh.material,
      null as never,
    );
    return mesh.material.uniforms.sunDirection.value as THREE.Vector3;
  };
  sun.position.set(1, 3, 5);
  for (const day of [0, 0.4, 8500]) {
    pivot.quaternion.copy(bodyOrientation('uranus', day));
    pivot.position.set(19, 0, day / 100);
    pivot.scale.setScalar(day === 0 ? 1 : 0.0003);
    const expected = sun.position.clone().sub(pivot.position).normalize();
    const actual = draw().clone().transformDirection(mesh.matrixWorld);
    assert.ok(actual.distanceTo(expected) < 1e-10);
  }
  sun.visible = false;
  assert.equal(draw().length(), 0);
});

void test('Miranda clears the outer main ring in both distance and size modes', () => {
  const miranda = orbitingMoons.find((moon) => moon.en === 'Miranda')!;
  for (const scale of ['illustrated', 'distance'] as const) {
    for (const realSizes of [false, true]) {
      const radius = displayRadius(uranus.id, scale, realSizes);
      const { outer } = epsilonRingRadii(radius, uranus.radius, realSizes);
      const moonRadius = displayRadius(miranda.id, scale, realSizes);
      for (let hour = 0; hour <= 36; hour++) {
        const offset = moonDisplayOffset(miranda, hour / 24, scale, realSizes);
        assert.ok(offset.length() - moonRadius > outer);
      }
    }
  }
});

void test('the scale and brightness caveat is translated in every language', () => {
  const key =
    '天王星的环带按实测半径绘制。演示大小会加宽 ε 环等窄环，真实大小采用各环的代表性宽度。亮度仅供示意。';
  for (const locale of Object.keys(languages) as (keyof typeof languages)[]) {
    const note = translator(locale)(key);
    assert.ok(note.length > 50, locale);
    if (locale !== 'zh-CN') assert.notEqual(note, key, locale);
  }
});
