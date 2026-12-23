import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTextureVisibility } from '../components/texture-visibility';

void test('visible maps are ordered by projected diameter and respect hidden parents', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
  camera.updateMatrixWorld();
  const geometry = new THREE.SphereGeometry(1);
  function candidate(name: string, x: number, z: number, scale = 1) {
    const mesh = new THREE.Mesh(geometry);
    mesh.position.set(x, 0, z);
    mesh.scale.setScalar(scale);
    scene.add(mesh);
    return { name, mesh };
  }
  const visible = candidate('planet', 0, -20);
  const larger = candidate('near', 0, -10);
  const tiny = candidate('tiny', 0, -500, 0.1);
  const offscreen = candidate('offscreen', 100, -15);
  const hidden = candidate('hidden moon', 0, -10);
  const parent = new THREE.Group();
  scene.add(parent);
  parent.add(hidden.mesh);
  parent.visible = false;
  const ring = candidate('ring', 0, -30);
  ring.mesh.visible = false;
  scene.updateMatrixWorld(true);
  const collect = createTextureVisibility();
  const candidates = [
    visible,
    larger,
    tiny,
    offscreen,
    hidden,
    { ...ring, waitsForTexture: true },
  ];
  assert.deepEqual(collect(camera, 600, candidates), [
    'near',
    'planet',
    'ring',
  ]);
  assert.deepEqual(collect(camera, 600, candidates, 100), ['near']);
  scene.clear();
  geometry.dispose();
});
