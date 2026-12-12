import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import sharp from 'sharp/lib/index.js';
import { createSaturnRings } from '../components/saturn-rings';
import { createEarthAtmosphere } from '../components/earth-atmosphere';
import { attachEclipseMaterial } from '../components/eclipse-material';
import { bodyOrientation } from '../lib/ephemeris';
import { oblateScale } from '../lib/planet-terrain';
import { bodies } from '../lib/solar';

const saturn = bodies.find((body) => body.id === 'saturn')!;
const earth = bodies.find((body) => body.id === 'earth')!;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera();
function draw(mesh: THREE.Mesh) {
  scene.updateMatrixWorld();
  mesh.onBeforeRender(
    null as never,
    scene,
    camera,
    mesh.geometry,
    mesh.material as THREE.Material,
    null as never,
  );
}

void test('the C, B, Cassini and A regions align with both Saturn texture strips', async () => {
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(),
    new THREE.MeshStandardMaterial(),
  );
  const { mesh } = createSaturnRings(saturn, globe, new THREE.PointLight());
  const { innerRadius, outerRadius } = mesh.geometry.parameters;
  const span = outerRadius - innerRadius;
  assert.equal(mesh.scale.x, saturn.size);
  assert.ok(innerRadius > oblateScale(saturn.flattening).x);
  assert.ok(
    mesh.geometry.attributes.position.array.every(
      (n, i) => i % 3 !== 1 || Math.abs(n) < 1e-12,
    ),
  );
  assert.equal(mesh.material.depthWrite, false);
  assert.equal(mesh.material.side, THREE.DoubleSide);
  for (const quality of ['2k', '8k']) {
    const { data, info } = await sharp(
      `public/textures/${quality}_saturn_ring_alpha.png`,
    )
      .extractChannel('alpha')
      .raw()
      .toBuffer({ resolveWithObject: true });
    const opacity = (km: number) => {
      const u = (km / saturn.radius - innerRadius) / span;
      const pixel = Math.round(u * (info.width - 1));
      const slice = data.subarray(pixel - 8, pixel + 9);
      return slice.reduce((sum, n) => sum + n, 0) / slice.length;
    };
    assert.ok(opacity(73000) < 6);
    assert.ok(opacity(85000) > 60 && opacity(85000) < 150);
    assert.ok(opacity(115000) > 200);
    assert.ok(opacity(119500) < 130);
    assert.ok(opacity(125000) > 155);
    assert.ok(opacity(138000) < 15);
  }
});

void test('Saturn and its rings share the light frame and shadow texture across loads and eclipses', () => {
  const sun = new THREE.PointLight();
  const pivot = new THREE.Group();
  scene.add(sun, pivot);
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(),
    new THREE.MeshStandardMaterial(),
  );
  const rings = createSaturnRings(saturn, globe, sun);
  pivot.add(globe, rings.mesh);
  attachEclipseMaterial(globe.material);
  const shader = {
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    uniforms: {} as Record<string, { value: unknown }>,
  };
  globe.material.onBeforeCompile(
    shader as Parameters<typeof globe.material.onBeforeCompile>[0],
    null as never,
  );
  assert.match(shader.fragmentShader, /reflectedLight.directDiffuse \*=/);
  assert.match(shader.fragmentShader, /outgoingLight \*= eclipseTransmission/);
  assert.equal(rings.mesh.visible, false);
  const uniforms = rings.mesh.material.uniforms;
  assert.equal(shader.uniforms.ringMap, uniforms.ringMap);
  assert.equal(shader.uniforms.ringSun, uniforms.ringSun);
  assert.deepEqual(uniforms.planetAxes.value, oblateScale(saturn.flattening));
  for (const day of [0, 9300]) {
    const texture = new THREE.Texture();
    rings.setMap(texture);
    assert.equal(rings.mesh.visible, true);
    assert.equal(shader.uniforms.ringMap.value, texture);
    pivot.quaternion.copy(bodyOrientation('saturn', day));
    pivot.position.set(1, 2, -1);
    pivot.scale.setScalar(day ? 0.0001 : 1);
    sun.position.set(1, -2, 3);
    draw(globe);
    const expected = sun.position
      .clone()
      .sub(pivot.position)
      .normalize()
      .applyQuaternion(pivot.quaternion.clone().invert());
    assert.ok(uniforms.ringSun.value.distanceTo(expected) < 1e-12);
  }
  sun.visible = false;
  draw(rings.mesh);
  assert.equal(uniforms.ringSun.value.length(), 0);
  scene.remove(sun, pivot);
});

void test('the atmosphere follows the oblate Earth, the eye and the surviving Sun', () => {
  const sun = new THREE.PointLight();
  const pivot = new THREE.Group();
  const mesh = createEarthAtmosphere(earth, sun);
  pivot.add(mesh);
  scene.add(sun, pivot);
  camera.position.set(10, 4, 0);
  sun.position.set(0, 0, 10);
  pivot.position.set(0, 0, 2);
  pivot.quaternion.copy(bodyOrientation('earth', 8300));
  pivot.scale.setScalar(0.1);
  draw(mesh);
  const { eye, sun: light } = mesh.material.uniforms;
  assert.equal(mesh.material.depthWrite, false);
  assert.deepEqual(
    mesh.scale,
    oblateScale(earth.flattening).multiplyScalar(earth.size),
  );
  assert.ok(
    mesh.localToWorld(eye.value.clone()).distanceTo(camera.position) < 1e-10,
  );
  assert.ok(
    mesh.localToWorld(light.value.clone()).sub(pivot.position).normalize().z >
      0.99999,
  );
  sun.visible = false;
  draw(mesh);
  assert.equal(light.value.length(), 0);
  scene.remove(sun, pivot);
});
