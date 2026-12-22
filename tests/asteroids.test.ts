import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AstroTime } from 'astronomy-engine';
import * as THREE from 'three';
import {
  asteroids,
  asteroidPosition,
  asteroidOrbitPoint,
} from '../lib/asteroids';
import { displayRadius, kmToScene } from '../lib/display-scale';
import { bodyFromHash } from '../lib/body-navigation';
import { catalogEntry, bodyDetailsPath, eventDetailsPath, seoLocales } from '../lib/seo';
import { texturePath } from '../lib/texture-quality';
import { existsSync, readFileSync } from 'node:fs';
import {
  parseAsteroidModel,
  asteroidModelScale,
  encodeAsteroidModel,
} from '../lib/asteroid-model';
import { createAsteroidSystem } from '../components/asteroid-system';
import { createSceneLabelOcclusion } from '../components/scene-label';
import BodyNavigation from '../components/body-navigation';
import AsteroidDetails from '../components/asteroid-details';
import { I18nProvider } from '../lib/i18n/provider';
import { languages, translator } from '../lib/i18n';
import { observatoryTools } from '../lib/observatory-tools';
import { normalizeModel } from '../scripts/convert-asteroid-models';
import BodyPage from '../app/_pages/body-page';

void test('asteroid profiles show each snapshot epoch in every locale', async () => {
  for (const asteroid of asteroids) {
    for (const locale of seoLocales) {
      const label = translator(locale)('轨道元素历元');
      const page = await BodyPage({
        params: Promise.resolve({
          locale: languages[locale].route,
          id: asteroid.id,
        }),
      });
      const html = renderToStaticMarkup(page);
      assert.ok(
        html.includes(
          `<dt>${label}</dt><dd>JD(TDB) ${asteroid.orbit.epoch}</dd>`,
        ),
        `${asteroid.id} ${locale}`,
      );
      if (asteroid.id === 'phaethon') {
        assert.ok(html.includes(eventDetailsPath(locale, 'geminids')));
        assert.ok(!html.includes(translator(locale)('地球每年穿过哈雷彗星先前留下的碎屑，彗核无需同时靠近地球；下列季节是常年参考，并非精确预报。')));
      }
    }
  }
});

void test('asteroid snapshots use their own epochs, preserve orbital planes, and close after one period', () => {
  for (const asteroid of asteroids) {
    const { epoch, au, e, mean, period, inc, node } = asteroid.orbit;
    const at = AstroTime.FromTerrestrialTime(epoch - 2451545).ut;
    const after = AstroTime.FromTerrestrialTime(epoch - 2451545 + period).ut;
    const position = new THREE.Vector3(
      ...asteroidPosition(asteroid, at, 'distance'),
    );
    const repeat = new THREE.Vector3(
      ...asteroidPosition(asteroid, after, 'distance'),
    );
    assert.ok(position.distanceTo(repeat) < 1e-7, asteroid.id);
    const peri = new THREE.Vector3(
      ...asteroidOrbitPoint(asteroid, 0, 'distance'),
    );
    const apo = new THREE.Vector3(
      ...asteroidOrbitPoint(asteroid, Math.PI, 'distance'),
    );
    assert.ok(Math.abs(peri.length() - au * (1 - e) * 3.1) < 1e-10);
    assert.ok(Math.abs(apo.length() - au * (1 + e) * 3.1) < 1e-10);
    // Independent Kepler solution at the epoch checks that mean anomaly is not reset to zero.
    let eccentric = (mean * Math.PI) / 180;
    for (let i = 0; i < 20; i++)
      eccentric -=
        (eccentric - e * Math.sin(eccentric) - (mean * Math.PI) / 180) /
        (1 - e * Math.cos(eccentric));
    const expected = new THREE.Vector3(
      ...asteroidOrbitPoint(asteroid, eccentric, 'distance'),
    );
    assert.ok(position.distanceTo(expected) < 1e-9);
    const deg = Math.PI / 180;
    const normal = new THREE.Vector3(
      Math.sin(node * deg) * Math.sin(inc * deg),
      Math.cos(inc * deg),
      Math.cos(node * deg) * Math.sin(inc * deg),
    );
    assert.ok(Math.abs(position.dot(normal)) < 1e-10);
    const moved = new THREE.Vector3(
      ...asteroidPosition(asteroid, at + 0.01, 'distance'),
    );
    assert.ok(position.clone().cross(moved).dot(normal) > 0);
    for (const days of [-109572, 0, 73049])
      assert.ok(
        asteroidPosition(asteroid, days, 'illustrated').every(Number.isFinite),
      );
    for (const scale of ['illustrated', 'distance'] as const)
      assert.equal(
        displayRadius(asteroid.id, scale, true),
        asteroid.radius * kmToScene(scale),
      );
  }
});

void test('Phaethon uses the JPL solution 1070 snapshot and a schematic surface', () => {
  const body = asteroids.find((item) => item.id === 'phaethon')!;
  assert.equal(body.orbit.epoch, 2461200.5);
  assert.ok(Math.abs(body.orbit.au * (1 - body.orbit.e) - 0.1402777890067267) < 1e-12);
  assert.equal(body.shapeModel, null);
  assert.equal(body.texture, null);
  assert.match(body.intro, /二体近似.*不用于/);
});

void test('every asteroid is addressable from navigation, profiles, textures, and browser tools', () => {
  assert.equal(asteroids.length, 20);
  assert.equal(
    new Set(asteroids.map((item) => item.id)).size,
    asteroids.length,
  );
  assert.equal(asteroids.find((item) => item.id === 'ceres')!.type, '矮行星');
  let selected = '';
  const focus = observatoryTools({
    focus(id) {
      selected = id;
    },
    simulation() {},
  })[0];
  for (const asteroid of asteroids) {
    assert.equal(bodyFromHash(`#${asteroid.id}`), asteroid.id);
    assert.equal(catalogEntry(asteroid.id)?.kind, 'asteroid');
    focus.execute({ id: asteroid.id });
    assert.equal(selected, asteroid.id);
    if (asteroid.texture) {
      assert.ok(
        existsSync(`public${texturePath(asteroid.texture, false, 2048)}`),
      );
      assert.ok(
        existsSync(`public${texturePath(asteroid.texture, true, 8192)}`),
      );
    }
    if (asteroid.normalTexture)
      assert.ok(
        existsSync(`public${texturePath(asteroid.normalTexture, false, 2048)}`),
      );
    assert.equal(
      asteroid.shapeModel === null ? ['ceres', 'phaethon'].includes(asteroid.id) : true,
      true,
    );
    for (const locale of seoLocales) {
      const t = translator(locale);
      const html = renderToStaticMarkup(
        createElement(
          I18nProvider,
          { initialLocale: locale },
          createElement(AsteroidDetails, { asteroid }),
          createElement(BodyNavigation, {
            selected: asteroid.id,
            onSelect() {},
          }),
        ),
      );
      assert.ok(html.includes(bodyDetailsPath(locale, asteroid.id)));
      assert.ok(html.includes(t(asteroid.name)));
      assert.doesNotMatch(html, /NaN|undefined/);
      if (locale === 'en') assert.doesNotMatch(html, /\p{Script=Han}/u);
    }
  }
});

void test('asteroid details show orbital inclination when the rotation period is absent', () => {
  const tumbling = asteroids.find(
    (asteroid) => asteroid.id === 'donaldjohanson',
  )!;
  assert.equal(tumbling.rotationHours, null);
  const html = renderToStaticMarkup(
    createElement(
      I18nProvider,
      { initialLocale: 'en' },
      createElement(AsteroidDetails, { asteroid: tumbling }),
    ),
  );
  assert.match(html, /<span>Orbital inclination<\/span>/);
  assert.doesNotMatch(html, /<span>Rotation period<\/span>/);
});

void test('mission shape exports and surface sources stay body-specific', () => {
  const models = new Set<string>();
  const textures = new Set<string>();
  for (const asteroid of asteroids) {
    assert.notEqual(asteroid.texture, 'asteroid_surface', asteroid.id);
    if (asteroid.texture) textures.add(asteroid.texture);
    if (!asteroid.shapeModel) {
      assert.ok(['ceres', 'phaethon'].includes(asteroid.id));
      continue;
    }
    models.add(asteroid.shapeModel);
    const bytes = readFileSync(
      `public/models/asteroids/${asteroid.shapeModel}.bin`,
    );
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    );
    const model = parseAsteroidModel(buffer);
    assert.ok(model.positions.length >= 3 * 1000, asteroid.id);
    assert.ok(
      model.indices.length >= (asteroid.id === 'pallas' ? 3 * 800 : 3 * 1000),
      asteroid.id,
    );
    assert.ok(
      model.uvs.some((value) => value !== 0),
      asteroid.id,
    );
    if (asteroid.id === 'gaspra')
      assert.ok(model.uvs.every((value) => value >= 0 && value <= 1));
  }
  assert.equal(models.size, 18);
  assert.equal(textures.size, 18);
  const pallas = asteroids.find((item) => item.id === 'pallas')!;
  const pallasBytes = readFileSync(
    `public/models/asteroids/${pallas.shapeModel}.bin`,
  );
  const pallasModel = parseAsteroidModel(
    pallasBytes.buffer.slice(
      pallasBytes.byteOffset,
      pallasBytes.byteOffset + pallasBytes.byteLength,
    ),
  );
  assert.equal(pallas.texture, 'asteroid_pallas');
  assert.equal(pallasModel.indices.length / 3, 800);
  assert.equal(pallasModel.positions.length / 3, pallasModel.indices.length);
  const psyche = asteroids.find((item) => item.id === 'psyche')!;
  const psycheBytes = readFileSync(
    `public/models/asteroids/${psyche.shapeModel}.bin`,
  );
  const psycheModel = parseAsteroidModel(
    psycheBytes.buffer.slice(
      psycheBytes.byteOffset,
      psycheBytes.byteOffset + psycheBytes.byteLength,
    ),
  );
  assert.equal(psyche.texture, 'asteroid_psyche');
  assert.equal(psycheModel.indices.length / 3, 1352);
  assert.equal(psycheModel.positions.length / 3, psycheModel.indices.length);
});

void test('model normal fallback applies one face normal to each face vertex', () => {
  const model = normalizeModel(
    [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
    Array.from({ length: 12 }, () => 0),
    Array.from({ length: 8 }, () => NaN),
    [0, 1, 2, 0, 2, 3],
  );
  assert.deepEqual(Array.from(model.normals.slice(9, 12)), [1, 0, 0]);
  const mixed = normalizeModel(
    [0, 0, 0, 1, 0, 0, 0, 1, 0],
    [0, 0, 1, NaN, 0, 0, 0, 0, 0],
    Array(6).fill(NaN),
    [0, 1, 2],
  );
  assert.deepEqual([...mixed.normals], [0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const corrupt = encodeAsteroidModel(mixed);
  new DataView(corrupt.buffer).setFloat32(16, NaN, true);
  assert.throws(
    () => parseAsteroidModel(new Uint8Array(corrupt).buffer),
    /non-finite/,
  );
});

void test('observed asteroid shapes retain volume-based sizes and DAMIT north is the Y axis', () => {
  for (const asteroid of asteroids.filter((a) => a.shapeModel)) {
    const bytes = readFileSync(
      `public/models/asteroids/${asteroid.shapeModel}.bin`,
    );
    const model = parseAsteroidModel(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    );
    const scale = asteroidModelScale(model);
    let volume = 0;
    const a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3();
    for (let i = 0; i < model.indices.length; i += 3) {
      a.fromArray(model.positions, model.indices[i] * 3).multiplyScalar(scale);
      b.fromArray(model.positions, model.indices[i + 1] * 3).multiplyScalar(
        scale,
      );
      c.fromArray(model.positions, model.indices[i + 2] * 3).multiplyScalar(
        scale,
      );
      volume += a.dot(b.cross(c)) / 6;
    }
    assert.ok(
      Math.abs(Math.abs(volume) - (4 * Math.PI) / 3) < 1e-6,
      asteroid.id,
    );
    if (asteroid.id === 'pallas' || asteroid.id === 'psyche') {
      const box = new THREE.Box3().setFromBufferAttribute(
        new THREE.BufferAttribute(model.positions, 3),
      );
      const extent = box.getSize(new THREE.Vector3());
      assert.ok(
        extent.y < extent.x && extent.y < extent.z,
        `${asteroid.id} polar axis`,
      );
    }
  }
});

function modelFixture(t: TestContext) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => ({
        style: {},
        classList: { toggle() {} },
        setAttribute() {},
      }),
    },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'document', descriptor);
    else Reflect.deleteProperty(globalThis, 'document');
  });
  const requests: {
    path: string;
    signal: AbortSignal;
    resolve: (value: Response) => void;
  }[] = [];
  t.mock.method(
    globalThis,
    'fetch',
    (path: string, options: RequestInit) =>
      new Promise<Response>((resolve) =>
        requests.push({ path, signal: options.signal!, resolve }),
      ),
  );
  const scene = new THREE.Scene(),
    roots = new Map<string, THREE.Group>(),
    meshes = new Map<string, THREE.Mesh>();
  let errors = 0;
  const system = createAsteroidSystem(
    scene,
    roots,
    meshes,
    { appendChild() {} } as unknown as HTMLElement,
    () => {},
    () => errors++,
  );
  t.after(() => {
    system.dispose();
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
        object.geometry.dispose();
        (object.material as THREE.Material).dispose();
      }
    });
  });
  return { system, scene, roots, meshes, requests, errors: () => errors };
}

void test('asteroid focus cancels unused requests and leaves recoverable fallback shapes', async (t) => {
  const { system, meshes, requests, errors } = modelFixture(t);
  assert.equal(requests.length, 0);
  const base = meshes.get('pallas')!.geometry;
  const first = system.setFocus('pallas');
  assert.equal(requests.length, 1);
  assert.equal(system.setFocus('pallas'), first);
  const second = system.setFocus('psyche');
  assert.equal(requests[0].signal.aborted, true);
  const bytes = readFileSync('public/models/asteroids/pallas.bin');
  requests[0].resolve(new Response(bytes));
  await first;
  assert.equal(meshes.get('pallas')!.geometry, base);
  requests[1].resolve(new Response(null, { status: 503 }));
  await second;
  assert.equal(errors(), 1);
  await system.setFocus(null);
  const retry = system.setFocus('pallas');
  assert.equal(requests.length, 3);
  requests[2].resolve(new Response(bytes));
  await retry;
  const loaded = meshes.get('pallas')!.geometry;
  const dispose = t.mock.method(loaded, 'dispose');
  assert.notEqual(loaded, base);
  await system.setFocus(null);
  assert.equal(meshes.get('pallas')!.geometry, loaded);
  assert.equal(dispose.mock.callCount(), 0);
  await system.setFocus('pallas');
  assert.equal(requests.length, 3, 'revisit reuses the loaded model');
  const late = system.setFocus('psyche');
  system.dispose();
  assert.equal(dispose.mock.callCount(), 1);
  assert.equal(requests[3].signal.aborted, true);
  requests[3].resolve(new Response(bytes));
  await late;
  assert.equal(errors(), 1);
});

void test('visible surfaces stream largest first without selection, including partial and newly visible bodies', async (t) => {
  const { system, scene, roots, meshes, requests } = modelFixture(t);
  const camera = new THREE.PerspectiveCamera(90, 1, 0.1, 1000);
  const maps: string[] = [];
  const load = async (name: string) => {
    maps.push(name);
  };
  const render = (flying = false) => {
    scene.updateMatrixWorld();
    system.loadVisible(camera, 800, load, flying);
  };
  for (const root of roots.values()) root.position.z = 20;
  roots.get('ceres')!.position.z = -100;
  roots.get('pallas')!.position.x = 100;
  roots.get('pallas')!.position.z = -10;
  roots.get('eros')!.position.z = -20;
  roots.get('eros')!.scale.setScalar(0.001);
  render(true);
  assert.equal(requests.length, 0);
  assert.deepEqual(maps, []);

  // The center of Psyche is just outside the viewport, but its limb is in it.
  roots.get('psyche')!.position.set(5.1, 0, -5);
  roots.get('hygiea')!.position.z = -10;
  scene.visible = false;
  render();
  assert.equal(requests.length, 0);
  assert.deepEqual(maps, []);
  scene.visible = true;
  scene.updateMatrixWorld();
  const orthographic = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 1000);
  system.loadVisible(orthographic, 800, load);
  assert.equal(requests.length, 0);
  assert.deepEqual(maps, []);

  render();
  render();
  assert.deepEqual(maps, ['asteroid_psyche', 'asteroid_hygiea']);
  assert.deepEqual(
    requests.map((r) => r.path.split('?')[0]),
    ['/models/asteroids/psyche.bin', '/models/asteroids/hygiea.bin'],
  );
  const psyche = meshes.get('psyche')!;
  const atlas = new THREE.Texture();
  t.after(() => atlas.dispose());
  system.setTexture('psyche', atlas);
  const surface = psyche.material as THREE.MeshStandardMaterial;
  assert.equal(surface.map, null, 'an atlas must wait for the matching mesh');
  const inProgress = system.setFocus('psyche');
  await system.setFocus(null);
  assert.equal(requests.length, 2);
  assert.ok(!requests[0].signal.aborted);
  requests[0].resolve(
    new Response(readFileSync('public/models/asteroids/psyche.bin')),
  );
  await inProgress;
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(surface.map, atlas);
  render();
  assert.deepEqual(maps.slice(2), ['asteroid_ceres', 'asteroid_ceres_normal']);
  await new Promise((resolve) => setImmediate(resolve));

  roots.get('pallas')!.position.x = 0;
  render();
  assert.equal(maps.at(-1), 'asteroid_pallas');
  assert.equal(requests.length, 3);
  system.dispose();
  assert.ok(requests[1].signal.aborted && requests[2].signal.aborted);
  render();
  assert.equal(maps.length, 5);
});

void test('asteroid and comet groups start collapsed and expand for direct selections', () => {
  const nav = (selected: string | null) =>
    renderToStaticMarkup(
      createElement(BodyNavigation, { selected, onSelect() {} }),
    );
  const states = (html: string) =>
    [
      ...html.matchAll(
        /class="small-body-expander" aria-expanded="(true|false)"/g,
      ),
    ].map((match) => match[1]);
  assert.deepEqual(states(nav(null)), ['false', 'false']);
  assert.deepEqual(states(nav('bennu')), ['true', 'false']);
  assert.deepEqual(states(nav('halley')), ['false', 'true']);
  assert.ok(
    nav(null).includes(bodyDetailsPath('zh-CN', 'ceres')),
    'collapsed links stay crawlable',
  );
});

void test('asteroid scene integrates picking, materials, paused time, true scales, and occlusion', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const fetchDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
  const labels: {
    onclick?: () => void;
    textContent: string;
    style: Record<string, string>;
    classList: { toggle(): void };
    setAttribute(): void;
  }[] = [];
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement() {
        const label = {
          textContent: '',
          style: {},
          classList: { toggle() {} },
          setAttribute() {},
        };
        labels.push(label);
        return label;
      },
    },
  });
  Object.defineProperty(globalThis, 'fetch', {
    configurable: true,
    value: async (input: string) => {
      const path = new URL(input, 'http://localhost').pathname;
      const bytes = readFileSync(`public${path}`);
      return {
        ok: true,
        async arrayBuffer() {
          return bytes.buffer.slice(
            bytes.byteOffset,
            bytes.byteOffset + bytes.byteLength,
          );
        },
      };
    },
  });
  const scene = new THREE.Scene(),
    roots = new Map<string, THREE.Group>(),
    meshes = new Map<string, THREE.Mesh>();
  try {
    let selected = '';
    const system = createAsteroidSystem(
      scene,
      roots,
      meshes,
      { appendChild() {} } as unknown as HTMLElement,
      (id) => {
        selected = id;
      },
    );
    const ceres = meshes.get('ceres')!;
    const surface = ceres.material as THREE.MeshStandardMaterial;
    const color = surface.color.clone();
    const albedo = new THREE.Texture();
    const normal = new THREE.Texture();
    await system.setFocus('ceres');
    system.setTexture('ceres', albedo);
    system.setNormalTexture('ceres', normal);
    assert.ok(ceres.geometry instanceof THREE.SphereGeometry);
    assert.ok(ceres.geometry.parameters.widthSegments >= 96);
    assert.equal(surface.map, albedo);
    assert.equal(surface.normalMap, normal);
    assert.equal(normal.wrapS, THREE.RepeatWrapping);
    assert.equal(normal.wrapS, albedo.wrapS);
    assert.equal(normal.colorSpace, THREE.NoColorSpace);
    assert.equal(surface.color.r, 2);
    system.clearTexture('ceres');
    system.clearNormalTexture('ceres');
    assert.deepEqual(surface.color, color);
    albedo.dispose();
    normal.dispose();
    for (const { id } of asteroids.filter(({ facetTexture }) => facetTexture)) {
      const atlas = new THREE.Texture();
      system.setTexture(id, atlas);
      assert.equal(
        (meshes.get(id)!.material as THREE.MeshStandardMaterial).map,
        null,
      );
      await system.setFocus(id);
      assert.equal(
        (meshes.get(id)!.material as THREE.MeshStandardMaterial).map,
        atlas,
      );
      assert.equal(atlas.generateMipmaps, false);
      assert.ok(meshes.get(id)!.geometry.boundingSphere!.radius > 1, id);
      system.clearTexture(id);
      atlas.dispose();
    }
    await system.setFocus('bennu');
    system.update(0, 'illustrated', false, 'bennu', true);
    system.localize(translator('en'));
    const texture = new THREE.Texture();
    system.setTexture('bennu', texture);
    assert.equal(meshes.size, asteroids.length);
    const bennu = roots.get('bennu')!,
      mesh = meshes.get('bennu')!;
    const before = bennu.position.clone(),
      rotation = mesh.rotation.clone();
    system.update(0, 'illustrated', false, 'bennu', true);
    assert.ok(bennu.position.equals(before));
    assert.ok(mesh.rotation.equals(rotation));
    assert.equal((mesh.material as THREE.MeshStandardMaterial).map, texture);
    assert.equal(scene.getObjectByName('bennu-orbit')!.visible, true);
    assert.equal(scene.getObjectByName('vesta-orbit')!.visible, false);
    const camera = new THREE.PerspectiveCamera(47, 1, 0.001, 1000);
    camera.position.copy(bennu.position).add(new THREE.Vector3(0, 0.3, 2));
    camera.lookAt(bennu.position);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld(true);
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(), camera);
    assert.equal(
      raycaster.intersectObjects([...meshes.values()], false)[0].object.userData
        .id,
      'bennu',
    );
    const index = asteroids.findIndex((item) => item.id === 'bennu');
    labels[index].onclick!();
    assert.equal(selected, 'bennu');
    const blocker = new THREE.Mesh(
      new THREE.SphereGeometry(0.4),
      new THREE.MeshBasicMaterial(),
    );
    blocker.position.copy(camera.position).lerp(bennu.position, 0.5);
    scene.add(blocker);
    meshes.set('blocker', blocker);
    const occlusion = createSceneLabelOcclusion(meshes);
    occlusion.update(camera);
    system.project(camera, 600, 600, 'bennu', true, occlusion.isOccluded);
    assert.equal(labels[index].style.display, 'none');
    blocker.visible = false;
    occlusion.update(camera);
    system.project(camera, 600, 600, 'bennu', true, occlusion.isOccluded);
    assert.equal(labels[index].style.display, 'block');
    system.localize(translator('ja'));
    assert.equal(labels[index].textContent, 'ベンヌ');
    assert.ok(bennu.position.equals(before));
    system.update(1, 'distance', true, 'bennu', false);
    assert.notDeepEqual(bennu.position, before);
    assert.equal(bennu.scale.x, displayRadius('bennu', 'distance', true));
    assert.equal(scene.getObjectByName('bennu-orbit')!.visible, false);
    texture.dispose();
    system.dispose();
  } finally {
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
        object.geometry.dispose();
        if (!Array.isArray(object.material)) object.material.dispose();
      }
    });
    if (descriptor) Object.defineProperty(globalThis, 'document', descriptor);
    else Reflect.deleteProperty(globalThis, 'document');
    if (fetchDescriptor)
      Object.defineProperty(globalThis, 'fetch', fetchDescriptor);
    else Reflect.deleteProperty(globalThis, 'fetch');
  }
});
