import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { interiorLayers } from '../lib/body-interiors';
import { bodies } from '../lib/solar';
import { orbitingMoons } from '../lib/moon-orbits';
import { serverCatalogs, type Locale } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';
import BodyInterior from '../components/body-interior';
import { interiorMaterial } from '../components/interior-material';
import { createInteriorScene } from '../components/interior-scene';

const targets = [...bodies, ...orbitingMoons].filter((b) =>
  interiorLayers(b.id),
);

void test('interiors cover the Sun, planets and Moon with nested, localized layers', () => {
  assert.deepEqual(
    targets.map((b) => b.id),
    [
      'sun',
      'mercury',
      'venus',
      'earth',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
      'moon-moon',
    ],
  );
  for (const { id } of targets) {
    const layers = interiorLayers(id)!;
    assert.equal(layers[0].radius, 1);
    assert.ok(layers.length >= 3);
    for (const [i, layer] of layers.entries()) {
      assert.ok(layer.radius > (layers[i + 1]?.radius ?? 0));
      for (const messages of Object.values(serverCatalogs)) {
        assert.ok(messages[layer.name], layer.name);
        assert.ok(messages[layer.description], layer.description);
        assert.ok(messages[layer.detail], layer.detail);
        assert.notEqual(messages[layer.detail], messages[layer.description]);
      }
    }
  }
});

void test('the guide renders inline and describes the selected layer in every locale', () => {
  for (const [code, messages] of Object.entries(serverCatalogs)) {
    const layers = interiorLayers('earth')!;
    for (const compact of [true, false]) {
      const html = renderToStaticMarkup(
        createElement(
          I18nProvider,
          {
            initialLocale: code as Locale,
            initialMessages: messages,
          },
          createElement(BodyInterior, {
            name: '地球',
            layers,
            view: { amount: 45, selected: 2, reset: 0 },
            panel: { current: null },
            compact,
            onExit() {},
            onChange() {},
          }),
        ),
      );
      assert.ok(
        html.includes(renderToStaticMarkup(messages[layers[2].description])),
      );
      assert.ok(
        html.includes(renderToStaticMarkup(messages[layers[2].detail])),
      );
      assert.ok(
        !html.includes(renderToStaticMarkup(messages[layers[0].detail])),
      );
      assert.equal(html.match(/aria-pressed="true"/g)?.length, 1);
      assert.match(html, /type="range"/);
      assert.doesNotMatch(html, /dialog|canvas|interior-space/);
      assert.ok(html.includes(compact ? 'interior-compact' : 'info-panel'));
      assert.equal(html.includes('<details>'), compact);
    }
  }
});

void test('the main scene swaps a body in place, picks the core and restores the camera and shared map', () => {
  for (const { id } of targets) {
    const scene = new THREE.Scene();
    const root = new THREE.Group();
    root.position.set(45, 0, 23);
    scene.add(root);
    const camera = new THREE.PerspectiveCamera(47, 1.5, 0.01, 20000);
    camera.position.set(45, 2, 33);
    const before = camera.position.clone();
    const controls = new OrbitControls(camera);
    controls.target.copy(root.position);
    controls.update();
    const layers = interiorLayers(id)!;
    const map = new THREE.Texture();
    map.addEventListener('dispose', () => assert.fail('shared map released'));
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(),
      new THREE.MeshBasicMaterial({ map }),
    );
    root.add(mesh);
    const radius = id === 'moon-moon' ? 0.00004 : 2;
    const interior = createInteriorScene(
      root,
      mesh,
      layers,
      camera,
      controls,
      radius,
      [new THREE.AmbientLight()],
    );
    const state = {
      layers,
      panel: { current: null },
      compact: false,
      amount: 0,
      selected: 0,
      select() {},
      reset: 0,
    };
    const material = mesh.material;
    material.addEventListener('dispose', () =>
      assert.fail('shared surface released'),
    );
    interior.update(state, 900, 600, 0);
    assert.ok(camera.position.distanceTo(before) < 1e-8);
    const plane = material.clippingPlanes![0];
    assert.ok(
      Math.abs(plane.distanceToPoint(root.position) / radius - 1) < 1e-8,
    );
    interior.update(state, 900, 600, 0.6);
    const cut = plane.distanceToPoint(root.position) / radius;
    assert.ok(cut > 0 && cut < 1);
    const model = scene.children[1].children[0];
    const face = (
      model.children[0].children[2] as THREE.Mesh<THREE.RingGeometry>
    ).geometry;
    const edge = new THREE.Vector3().fromBufferAttribute(
      face.getAttribute('position'),
      face.parameters.thetaSegments + 1,
    );
    assert.ok(Math.abs(edge.x - cut) < 1e-6);
    assert.ok(Math.abs(edge.length() - 1) < 1e-6);
    interior.update(state, 900, 600);
    assert.ok(Math.abs(plane.distanceToPoint(root.position)) < 1e-8);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    assert.equal(root.visible, false);
    assert.deepEqual(model.position, root.position);
    assert.equal(model.scale.x, radius);
    assert.equal(model.children.length, layers.length);
    assert.equal(
      (
        model.children[0].children[0] as THREE.Mesh<
          THREE.BufferGeometry,
          THREE.MeshBasicMaterial
        >
      ).material.map,
      map,
    );
    const ray = new THREE.Raycaster();
    const origin = root.position.clone().project(camera);
    ray.setFromCamera(new THREE.Vector2(origin.x, origin.y), camera);
    assert.equal(interior.pick(ray), layers.length - 1);
    interior.update({ ...state, amount: 100 }, 900, 600);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    for (const [index, shell] of model.children.entries()) {
      const point = shell.getWorldPosition(new THREE.Vector3()).project(camera);
      assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1);
      ray.setFromCamera(new THREE.Vector2(point.x, point.y), camera);
      assert.equal(interior.pick(ray), index, id);
    }
    root.position.add(new THREE.Vector3(-3, 0, 5));
    mesh.rotation.y = 1.4;
    interior.update({ ...state, amount: 30 }, 390, 844);
    assert.deepEqual(model.position, root.position);
    assert.deepEqual(controls.target, root.position);
    const orientation = model.children[0].children[0].getWorldQuaternion(
      new THREE.Quaternion(),
    );
    assert.ok(orientation.angleTo(mesh.quaternion) < 1e-6);
    interior.dispose();
    assert.ok(camera.position.distanceTo(before) < 1e-8);
    assert.equal(material.clippingPlanes, null);
    assert.equal(camera.near, 0.01);
    assert.equal(controls.enablePan, true);
    assert.equal(root.visible, true);
    assert.equal(scene.children.length, 1);
  }
});

void test('each material keeps a distinct shader cache key and receives the actual shell bounds', () => {
  const programs = new Map<string, string>();
  const details = new Set<string>();
  for (const { id } of targets) {
    const layers = interiorLayers(id)!;
    for (const [index, layer] of layers.entries()) {
      assert.ok(!details.has(layer.detail), id);
      details.add(layer.detail);
      const inner = layers[index + 1]?.radius ?? 0;
      const material = interiorMaterial(layer, inner);
      const shader = {
        vertexShader: THREE.ShaderLib.basic.vertexShader,
        fragmentShader: THREE.ShaderLib.basic.fragmentShader,
        uniforms: {} as Record<string, THREE.IUniform>,
      };
      material.onBeforeCompile(
        shader as Parameters<typeof material.onBeforeCompile>[0],
        {} as THREE.WebGLRenderer,
      );
      assert.deepEqual(
        shader.uniforms.layerBounds.value,
        new THREE.Vector2(inner, layer.radius),
      );
      assert.match(shader.vertexShader, /layerPosition = position/);
      assert.match(shader.fragmentShader, /#ifndef USE_MAP/);
      assert.doesNotMatch(shader.fragmentShader, /undefined/);
      const key = material.customProgramCacheKey();
      const previous = programs.get(key);
      if (previous) assert.equal(previous, layer.material);
      programs.set(key, layer.material);
      material.dispose();
    }
  }
  assert.equal(details.size, 34);
});
