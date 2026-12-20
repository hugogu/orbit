import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { regions } from '../lib/solar';
import { outerStructures } from '../lib/display-scale';
import { ASTEROID_BELT_ILLUSTRATED_RADII } from '../components/asteroid-belt';
import {
  createStructureFocus,
  oortRadii,
  regionDistance,
  regionLabel,
  regionOffset,
} from '../components/structure-focus';

void test('the structure tour illuminates one population at its actual scene radii and releases it on exit', () => {
  const scene = new THREE.Scene();
  const focus = createStructureFocus(scene);
  const visible = () => scene.children.filter((mesh) => mesh.visible);
  assert.deepEqual(visible(), []);
  const bands = {
    asteroids: ASTEROID_BELT_ILLUSTRATED_RADII,
    kuiper: outerStructures.kuiper.illustrated,
    scattered: outerStructures.scattered.illustrated,
    heliosphere: outerStructures.heliosphere.illustrated,
    oort: oortRadii,
  };
  for (const { id } of regions) {
    focus(id);
    assert.equal(visible().length, 1);
    const mesh = visible()[0] as THREE.Mesh<
      THREE.BufferGeometry,
      THREE.ShaderMaterial
    >;
    assert.equal(
      mesh.geometry instanceof THREE.SphereGeometry,
      id === 'heliosphere' || id === 'oort',
    );
    assert.equal(mesh.material.depthWrite, false);
    if (id === 'inner' || id === 'outer') continue;
    const [inner, outer] = bands[id];
    assert.equal(mesh.scale.x, outer);
    assert.equal(mesh.material.uniforms.edge.value, inner / outer);
  }
  focus(null);
  assert.equal(scene.children.length, 2);
  assert.deepEqual(visible(), []);
});

void test('the illustrated Oort Cloud stays visibly remote while its shell fits the tour camera', () => {
  const heliopause = outerStructures.heliosphere.illustrated[0];
  assert.ok(oortRadii[0] >= heliopause * 4);
  assert.ok(oortRadii[1] > oortRadii[0]);
  for (const [width, height] of [[1280, 800], [390, 844], [844, 390]]) {
    const distance = regionDistance('oort', width, height, 47, false);
    assert.ok(distance > oortRadii[1]);
    assert.ok(distance + oortRadii[1] < 20000, `${width}x${height}: outside camera far plane`);
  }
});

void test('framing keeps tilted discs and spherical shells between the navigation and playback controls', () => {
  const scene = new THREE.Scene();
  const focus = createStructureFocus(scene);
  for (const [width, height, side, header, footer] of [
    [1280, 800, 320, 100, 190],
    [1024, 768, 270, 100, 185],
    [390, 844, 10, 198, 110],
    [375, 667, 10, 198, 110],
    [844, 390, 0, 100, 90],
  ]) {
    const camera = new THREE.PerspectiveCamera(47, width / height, 0.05, 20000);
    camera.setViewOffset(
      width,
      height,
      0,
      regionOffset(width, height),
      width,
      height,
    );
    for (const { id } of regions) {
      focus(id);
      const radius = scene.children.find((mesh) => mesh.visible)!.scale.x;
      const shell = id === 'heliosphere' || id === 'oort';
      for (const top of [true, false]) {
        const distance = regionDistance(id, width, height, camera.fov, top);
        camera.position
          .set(0, top ? 1 : 0.52, top ? 0.0001 : 0.85)
          .multiplyScalar(distance);
        camera.lookAt(0, 0, 0);
        camera.updateMatrixWorld();
        const point = new THREE.Vector3();
        for (let i = 0; i < 180; i++) {
          for (let j = 0; j < (shell ? 36 : 1); j++) {
            point
              .setFromSphericalCoords(
                radius,
                Math.PI / 2 + (Math.PI * j) / 36,
                (Math.PI * i) / 90,
              )
              .project(camera);
            const x = ((1 + point.x) * width) / 2;
            const y = ((1 - point.y) * height) / 2;
            assert.ok(
              x > side && x < width - side && y > header && y < height - footer,
              [id, width, height, top, x, y].join(' '),
            );
          }
        }
      }
    }
  }
});

void test('labels pick out the nearby planets and keep the Sun as a reference', () => {
  for (const { id } of regions) assert.ok(regionLabel(id, 'sun'));
  assert.ok(
    regionLabel('asteroids', 'mars') && regionLabel('asteroids', 'jupiter'),
  );
  assert.ok(regionLabel('kuiper', 'pluto'));
  assert.equal(regionLabel('inner', 'neptune'), false);
  assert.equal(regionLabel('oort', 'earth'), false);
});
