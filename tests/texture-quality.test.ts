import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import sharp from 'sharp/lib/index.js';
import { readFileSync, existsSync } from 'node:fs';
import {
  createTextureManager,
  deferredBodyMap,
} from '../components/texture-manager';
import { bodies } from '../lib/solar';
import { orbitingMoons, moonTextureNames } from '../lib/moon-orbits';
import { asteroids } from '../lib/asteroids';
import { comets } from '../lib/comets';
import {
  appliedTextureWidth,
  highResolutionTextures,
  moonPreviewTexturePath,
  texturePath,
  shouldLoadHighResolution,
} from '../lib/texture-quality';

void test('the dossier resolution belongs to the applied color map', () => {
  const normal = new THREE.Texture({ width: 2048 } as HTMLImageElement);
  const material = new THREE.MeshStandardMaterial({ normalMap: normal });
  assert.equal(appliedTextureWidth(material), null);
  for (const width of [512, 2048, 4096, 8192]) {
    material.map = new THREE.Texture({
      naturalWidth: width,
      width: 1,
    } as HTMLImageElement);
    assert.equal(appliedTextureWidth(material), width);
  }
  material.map = null;
  assert.equal(appliedTextureWidth(material), null);
});

void test('quality respects device preferences, GPU limits and actual source resolutions', async () => {
  assert.equal(shouldLoadHighResolution('auto', true, false), false);
  assert.equal(shouldLoadHighResolution('auto', false, true), false);
  assert.equal(shouldLoadHighResolution('auto', false, false), true);
  assert.equal(shouldLoadHighResolution('ultra', true, true), true);
  assert.equal(shouldLoadHighResolution('standard', false, false), false);
  assert.equal(texturePath('jupiter', true, 4096), '/textures/8k_jupiter.jpg');
  assert.equal(texturePath('uranus', true, 8192), '/textures/2k_uranus.jpg');
  const manifest = JSON.parse(
    readFileSync(
      new URL('../public/textures/source-manifest.json', import.meta.url),
      'utf8',
    ),
  ) as { filename: string; width: number; height: number; bytes: number }[];
  for (const [name, map] of Object.entries(highResolutionTextures)) {
    const source = manifest.find((m) => m.filename === map.file);
    assert.equal(source?.width, map.width);
    assert.ok(
      existsSync(
        new URL(`../public${texturePath(name, true, 8192)}`, import.meta.url),
      ),
    );
    assert.ok(
      existsSync(
        new URL(`../public${texturePath(name, false, 8192)}`, import.meta.url),
      ),
    );
    if (map.width < 8192) continue;

    assert.ok(map.intermediate, `${name} needs a 4K tier`);
    const { file, width: intermediateWidth } = map.intermediate;
    assert.equal(intermediateWidth, 4096);
    assert.equal(texturePath(name, true, 4096), `/textures/${file}`);
    assert.equal(texturePath(name, true, 2048), texturePath(name, false, 2048));
    assert.equal(texturePath(name, true, 8192), `/textures/${map.file}`);

    const entry = manifest.find((m) => m.filename === file);
    const image = readFileSync(
      new URL(`../public/textures/${file}`, import.meta.url),
    );
    const { width, height, hasAlpha } = await sharp(image).metadata();
    assert.equal(width, intermediateWidth);
    assert.equal(height, source!.height / 2);
    assert.equal(hasAlpha, name === 'saturn_ring_alpha');
    assert.equal(image.length, entry?.bytes);
    assert.ok(image.length < source!.bytes, `${file} should save transfer size`);
  }
});

void test('every body texture is registered and has a local fallback', () => {
  assert.ok(highResolutionTextures.uranus, 'Uranus map catalog entry');
  assert.ok(highResolutionTextures.pluto, 'Pluto map catalog entry');
  for (const body of bodies.filter((body) => body.texture)) {
    const name = body.texture!;
    assert.ok(
      existsSync(
        new URL(`../public${texturePath(name, false, 8192)}`, import.meta.url),
      ),
      `${body.id} fallback map`,
    );
    if (highResolutionTextures[name]) {
      assert.ok(
        existsSync(
          new URL(`../public${texturePath(name, true, 8192)}`, import.meta.url),
        ),
        `${body.id} high-resolution map`,
      );
    }
  }
});

void test('surface colour maps are opaque and keep their colour at both qualities', async () => {
  // An alpha channel is read as opacity by browsers and premultiplied by
  // resizers, which is how a 2K derivative once lost all of Io's colour.
  const names = new Set([
    ...bodies.flatMap((body) => (body.texture ? [body.texture] : [])),
    ...Object.values(moonTextureNames).filter((name) => name !== undefined),
    ...asteroids.flatMap((asteroid) =>
      asteroid.texture ? [asteroid.texture] : [],
    ),
    ...comets.flatMap((comet) => (comet.texture ? [comet.texture] : [])),
  ]);
  const meanColour = async (name: string, high: boolean) => {
    const file = `public${texturePath(name, high, 8192).split('?')[0]}`;
    const { hasAlpha } = await sharp(file).metadata();
    assert.equal(hasAlpha, false, `${file} has an alpha channel`);
    // Reduce first so large JPEGs decode at a fraction of their size.
    const { data, info } = await sharp(file)
      .resize(256, 128, { fit: 'fill' })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width, height, channels } = info;
    const stats = await sharp(data, {
      raw: { width, height, channels },
    }).stats();
    return stats.channels.map((channel) => channel.mean);
  };
  // One body at a time, so only its two maps are ever being decoded.
  for (const name of names) {
    const [standard, high] = await Promise.all([
      meanColour(name, false),
      meanColour(name, true),
    ]);
    standard.forEach((mean, channel) =>
      assert.ok(
        Math.abs(mean - high[channel]) < 4,
        `${name} standard map channel ${channel}: ${mean} vs ${high[channel]}`,
      ),
    );
  }
});

void test('asteroids request visible surfaces separately from idle preload and focused upgrades', () => {
  const scene = readFileSync(
    new URL('../components/solar-scene.tsx', import.meta.url),
    'utf8',
  );
  assert.match(
    scene,
    /asteroidSystem\.loadVisible\(\s*camera,\s*height,\s*textureManager\.loadStandard,/,
  );
  assert.match(
    scene,
    /asteroidSystem\.setTexture\(asteroid\.id, texture\)[\s\S]*?lazy: true,\s*preload: false,\s*retainOnNavigation: true/,
  );
  assert.match(
    scene,
    /asteroidSystem\.setNormalTexture\(asteroid\.id, texture\)[\s\S]*?lazy: true,\s*preload: false,\s*retainOnNavigation: true/,
  );
});

void test('terrestrial surface maps are body-specific and locally available', () => {
  const surfaceBodies = bodies.filter((body) => body.surfaceTexture);
  assert.deepEqual(
    surfaceBodies.map((body) => body.id),
    ['mercury', 'venus', 'earth', 'mars'],
  );
  for (const body of surfaceBodies) {
    const name = body.surfaceTexture!;
    assert.ok(highResolutionTextures[name], `${body.id} surface catalog entry`);
    assert.equal(
      texturePath(name, false, 8192),
      `/textures/planets/2k_${body.id}-normal.png?v=terrain-v2`,
    );
    assert.ok(
      existsSync(
        new URL(`../public${texturePath(name, false, 8192)}`, import.meta.url),
      ),
      `${body.id} surface map`,
    );
  }
});

void test('terrestrial height maps have physical ranges and local fallbacks', () => {
  const terrainBodies = bodies.filter((body) => body.heightTexture);
  assert.deepEqual(
    terrainBodies.map((body) => body.id),
    ['mercury', 'venus', 'earth', 'mars'],
  );
  for (const body of terrainBodies) {
    const name = body.heightTexture!;
    assert.ok(highResolutionTextures[name], `${body.id} terrain catalog entry`);
    assert.ok(
      body.terrainMinKm !== undefined && body.terrainMaxKm !== undefined,
      `${body.id} terrain range`,
    );
    assert.ok(
      body.terrainMaxKm! > body.terrainMinKm!,
      `${body.id} terrain order`,
    );
    assert.ok(body.flattening !== undefined, `${body.id} physical flattening`);
    assert.equal(
      texturePath(name, false, 8192),
      `/textures/planets/2k_${body.id}-height.png?v=terrain-v2`,
    );
    assert.ok(
      existsSync(
        new URL(`../public${texturePath(name, false, 8192)}`, import.meta.url),
      ),
      `${body.id} height map`,
    );
  }
});

void test('the Moon has an on-demand LOLA terrain map with physical bounds', () => {
  const moon = orbitingMoons.find((body) => body.en === 'Moon')!;
  assert.equal(moon.heightTexture, 'terrain_moon');
  assert.equal(moon.surfaceTexture, 'surface_moon_normal');
  assert.equal(moon.radius, 1737.4);
  assert.ok(moon.terrainMinKm! < 0);
  assert.ok(moon.terrainMaxKm! > 0);
  assert.equal(
    texturePath(moon.heightTexture!, false, 8192),
    '/textures/planets/2k_moon-height.png?v=terrain-v1',
  );
  assert.ok(
    existsSync(
      new URL(
        `../public${texturePath(moon.heightTexture!, false, 8192)}`,
        import.meta.url,
      ),
    ),
  );
  assert.equal(
    texturePath(moon.surfaceTexture!, false, 8192),
    '/textures/planets/2k_moon-normal.png?v=terrain-v1',
  );
  const scene = readFileSync(
    new URL('../components/solar-scene.tsx', import.meta.url),
    'utf8',
  );
  assert.match(
    scene,
    /selectedMoonSurface[\s\S]*?selectedMoonTerrain[\s\S]*?activeBodyTextures/,
  );
});

void test('gapped moon maps use a cache-busted continuous revision', () => {
  const repaired = [
    'ariel',
    'miranda',
    'oberon',
    'titania',
    'triton',
    'umbriel',
  ];
  for (const name of repaired) {
    const map = highResolutionTextures[name];
    assert.equal(map.revision, 'filled-v1', `${name} revision marker`);
    assert.match(
      texturePath(name, false, 8192),
      /\?v=filled-v1$/,
      `${name} standard map cache key`,
    );
    assert.match(
      texturePath(name, true, 8192),
      /\?v=filled-v1$/,
      `${name} high map cache key`,
    );
  }
});

void test('opt-in surface maps skip preload and keep data color space', async (t) => {
  const pending = new Map<string, (texture: THREE.Texture) => void>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve) => pending.set(path, resolve)),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  const manager = createTextureManager(renderer, () => {});
  let visible: THREE.Texture | undefined;
  manager.register(
    'surface_earth_normal',
    (texture) => {
      visible = texture;
    },
    { lazy: true, preload: false, colorSpace: THREE.NoColorSpace },
  );
  manager.preload();
  assert.equal(pending.size, 0);
  manager.update('standard', 'earth_daymap', false, false, true, [
    'surface_earth_normal',
  ]);
  assert.deepEqual(
    [...pending.keys()],
    ['/textures/planets/2k_earth-normal.png?v=terrain-v2'],
  );
  const texture = new THREE.Texture();
  pending.get('/textures/planets/2k_earth-normal.png?v=terrain-v2')!(texture);
  pending.clear();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(visible, texture);
  assert.equal(texture.colorSpace, THREE.NoColorSpace);
  manager.dispose();
});

void test('opt-in height maps skip preload and keep data color space', async (t) => {
  const pending = new Map<string, (texture: THREE.Texture) => void>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve) => pending.set(path, resolve)),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  const manager = createTextureManager(renderer, () => {});
  let visible: THREE.Texture | undefined;
  manager.register(
    'terrain_earth',
    (texture) => {
      visible = texture;
    },
    { lazy: true, preload: false, colorSpace: THREE.NoColorSpace },
  );
  manager.preload();
  assert.equal(pending.size, 0);
  manager.update('standard', 'earth_daymap', false, false, true, [
    'terrain_earth',
  ]);
  assert.deepEqual(
    [...pending.keys()],
    ['/textures/planets/2k_earth-height.png?v=terrain-v2'],
  );
  const texture = new THREE.Texture();
  pending.get('/textures/planets/2k_earth-height.png?v=terrain-v2')!(texture);
  pending.clear();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(visible, texture);
  assert.equal(texture.colorSpace, THREE.NoColorSpace);
  manager.dispose();
});

void test('visible Ceres loads standard maps behind Mars and keeps them through focused upgrades and downgrades', async (t) => {
  const pending = new Map<string, (texture: THREE.Texture) => void>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve) => pending.set(path, resolve)),
  );
  const manager = createTextureManager(
    {
      capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
    } as THREE.WebGLRenderer,
    () => {},
  );
  const material = new THREE.MeshStandardMaterial();
  const clear = t.mock.fn();
  const options = {
    lazy: true,
    preload: false,
    retainOnNavigation: true,
    clear,
  };
  manager.register(
    'asteroid_ceres',
    (texture) => {
      material.map = texture;
    },
    options,
  );
  manager.register(
    'asteroid_ceres_normal',
    (texture) => {
      material.normalMap = texture;
    },
    {
      ...options,
      colorSpace: THREE.NoColorSpace,
    },
  );
  manager.register('asteroid_bennu', () => {}, options);
  manager.preload();
  manager.update('standard', 'mars', false, false);
  assert.equal(pending.size, 0, 'unvisited asteroids remain lazy');
  const active = ['asteroid_ceres', 'asteroid_ceres_normal'];
  const loading = Promise.all(active.map(manager.loadStandard));
  manager.update('ultra', 'mars', false, false);
  assert.deepEqual(
    [...pending.keys()],
    [
      '/textures/asteroids/2k_ceres.jpg',
      '/textures/asteroids/2k_ceres-normal.png',
    ],
  );
  const color = new THREE.Texture(),
    normal = new THREE.Texture();
  const colorDispose = t.mock.method(color, 'dispose');
  const normalDispose = t.mock.method(normal, 'dispose');
  pending.get('/textures/asteroids/2k_ceres.jpg')!(color);
  pending.get('/textures/asteroids/2k_ceres-normal.png')!(normal);
  pending.clear();
  await loading;
  manager.update('standard', 'mars', false, false);
  assert.equal(material.map, color);
  assert.equal(material.normalMap, normal);
  assert.equal(normal.colorSpace, THREE.NoColorSpace);
  assert.equal(clear.mock.callCount(), 0);
  assert.equal(colorDispose.mock.callCount(), 0);
  assert.equal(normalDispose.mock.callCount(), 0);
  assert.equal(pending.size, 0);

  manager.update('ultra', null, false, false, true, active);
  await Promise.all(active.map(manager.loadStandard));
  assert.equal(
    pending.size,
    2,
    'background requests cannot downgrade an in-flight upgrade',
  );
  const highColor = new THREE.Texture(),
    highNormal = new THREE.Texture();
  const highDispose = t.mock.method(highColor, 'dispose');
  pending.get('/textures/asteroids/4k_ceres.jpg')!(highColor);
  pending.get('/textures/asteroids/4k_ceres-normal.png')!(highNormal);
  pending.clear();
  await new Promise((resolve) => setImmediate(resolve));
  manager.update('ultra', 'mars', false, false);
  assert.equal(
    material.map,
    highColor,
    'keep the old map until its replacement is ready',
  );
  assert.equal(highDispose.mock.callCount(), 0);
  const fallbackColor = new THREE.Texture(),
    fallbackNormal = new THREE.Texture();
  const fallbackDispose = t.mock.method(fallbackColor, 'dispose');
  pending.get('/textures/asteroids/2k_ceres.jpg')!(fallbackColor);
  pending.get('/textures/asteroids/2k_ceres-normal.png')!(fallbackNormal);
  pending.clear();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(material.map, fallbackColor);
  assert.equal(material.normalMap, fallbackNormal);
  assert.equal(highDispose.mock.callCount(), 1);
  assert.equal(clear.mock.callCount(), 0);
  manager.dispose();
  assert.equal(fallbackDispose.mock.callCount(), 1);
  material.dispose();
  const scene = readFileSync('components/solar-scene.tsx', 'utf8');
  for (const method of ['clearTexture', 'clearNormalTexture'])
    assert.match(
      scene,
      new RegExp(`retainOnNavigation: true,[^}]*asteroidSystem\\.${method}`),
    );
});

void test('rapid terrain toggles retain a shared pending texture and decoding failures release it', async (t) => {
  let finish!: (texture: THREE.Texture) => void;
  const loader = t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    () =>
      new Promise<THREE.Texture>((resolve) => {
        finish = resolve;
      }),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  const notice = t.mock.fn();
  const manager = createTextureManager(renderer, notice);
  const apply = t.mock.fn();
  manager.register('terrain_earth', apply, { lazy: true, preload: false });
  const update = (active: boolean) =>
    manager.update(
      'standard',
      null,
      false,
      false,
      true,
      active ? ['terrain_earth'] : [],
    );
  update(true);
  update(false);
  update(true);
  assert.equal(loader.mock.callCount(), 1);
  const texture = new THREE.Texture();
  const dispose = t.mock.method(texture, 'dispose');
  finish(texture);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(apply.mock.callCount(), 1);
  assert.equal(dispose.mock.callCount(), 0);
  update(false);
  assert.equal(dispose.mock.callCount(), 1);

  manager.register(
    'terrain_mars',
    () => {
      throw new Error('decode failed');
    },
    {
      lazy: true,
      preload: false,
    },
  );
  manager.update('standard', null, false, false, true, ['terrain_mars']);
  const invalid = new THREE.Texture();
  const invalidDispose = t.mock.method(invalid, 'dispose');
  finish(invalid);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(invalidDispose.mock.callCount(), 1);
  assert.equal(notice.mock.callCount(), 1);
  manager.dispose();
});

void test('async texture swaps retain visible maps, discard stale loads and recover from failure', async (t) => {
  const pending = new Map<
    string,
    { resolve: (texture: THREE.Texture) => void; reject: () => void }
  >();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve, reject) =>
        pending.set(path, { resolve, reject }),
      ),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 16 },
  } as THREE.WebGLRenderer;
  const notices: string[] = [];
  const manager = createTextureManager(renderer, (message) =>
    notices.push(message),
  );
  let visible: THREE.Texture | undefined;
  const finish = async (path: string) => {
    const texture = new THREE.Texture();
    const dispose = t.mock.method(texture, 'dispose');
    assert.ok(pending.has(path), path);
    pending.get(path)!.resolve(texture);
    pending.delete(path);
    await Promise.resolve();
    return { texture, dispose };
  };
  manager.register('earth_daymap', (texture) => {
    visible = texture;
  });
  const standard = await finish('/textures/2k_earth_daymap.jpg');
  manager.update('ultra', 'earth_daymap', false, false);
  assert.equal(visible, standard.texture);
  manager.update('standard', 'earth_daymap', false, false);
  const stale = await finish('/textures/8k_earth_daymap.jpg');
  assert.equal(stale.dispose.mock.callCount(), 1);
  const replacement = await finish('/textures/2k_earth_daymap.jpg');
  assert.equal(visible, replacement.texture);
  assert.equal(standard.dispose.mock.callCount(), 1);
  manager.update('ultra', 'earth_daymap', false, false);
  pending.get('/textures/8k_earth_daymap.jpg')!.reject();
  pending.delete('/textures/8k_earth_daymap.jpg');
  await Promise.resolve();
  const fallback = await finish('/textures/2k_earth_daymap.jpg');
  manager.update('ultra', 'earth_daymap', false, false);
  assert.equal(pending.size, 0);
  assert.equal(
    notices.length,
    0,
    'wait for the bounded retry before reporting a failure',
  );
  assert.equal(visible, fallback.texture);
  manager.dispose();
  assert.equal(fallback.dispose.mock.callCount(), 1);
});

void test('navigation defers focused high-resolution upgrades until the transition settles', async (t) => {
  const pending = new Map<string, (texture: THREE.Texture) => void>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve) => pending.set(path, resolve)),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  const manager = createTextureManager(renderer, () => {});
  manager.register('earth_daymap', () => {});
  pending.get('/textures/2k_earth_daymap.jpg')!(new THREE.Texture());
  pending.clear();
  await Promise.resolve();
  manager.update('ultra', 'earth_daymap', false, false, true, [], true);
  assert.equal(pending.has('/textures/8k_earth_daymap.jpg'), false);
  manager.update('ultra', 'earth_daymap', false, false);
  assert.equal(pending.has('/textures/8k_earth_daymap.jpg'), true);
  pending.get('/textures/8k_earth_daymap.jpg')!(new THREE.Texture());
  pending.clear();
  await Promise.resolve();
  manager.update('ultra', null, false, false, true, [], true);
  manager.update('ultra', null, false, false);
  assert.equal(
    pending.has('/textures/2k_earth_daymap.jpg'),
    false,
    'keep the previous high-resolution map during navigation',
  );
  manager.update('standard', null, false, false, true, [], true);
  assert.equal(
    pending.has('/textures/2k_earth_daymap.jpg'),
    true,
    'an explicit standard-quality choice still applies during navigation',
  );
  pending.get('/textures/2k_earth_daymap.jpg')!(new THREE.Texture());
  manager.dispose();
});

void test('Auto upgrades the focused map to 4K ahead of its companion and the sky', (t) => {
  const load = t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    () => new Promise<THREE.Texture>(() => {}),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  const manager = createTextureManager(renderer, () => assert.fail());
  for (const name of ['earth_daymap', 'earth_nightmap', 'stars_milky_way']) {
    manager.register(name, () => {});
  }
  const upgrades = () =>
    load.mock.calls
      .map((call) => call.arguments[0])
      .filter((path) => path !== undefined && /\/[48]k_/.test(path));
  manager.update('auto', 'earth_daymap', true, false);
  manager.update('auto', 'earth_daymap', false, true);
  manager.update('auto', 'earth_daymap', false, false, true, [], true);
  assert.deepEqual(upgrades(), []);
  manager.update('auto', 'earth_daymap', false, false, true, [], 'background');
  assert.deepEqual(upgrades(), ['/textures/4k_earth_daymap.webp']);
  manager.update('auto', 'earth_daymap', false, false);
  assert.deepEqual(upgrades(), [
    '/textures/4k_earth_daymap.webp',
    '/textures/4k_earth_nightmap.webp',
    '/textures/4k_stars_milky_way.webp',
  ]);
  manager.dispose();
});

void test('only the focused body and background upgrade; unmount disposes late arrivals', async (t) => {
  const pending = new Map<string, (texture: THREE.Texture) => void>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve) => pending.set(path, resolve)),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  const manager = createTextureManager(renderer, () => {});
  for (const name of [
    'earth_daymap',
    'earth_nightmap',
    'mars',
    'stars_milky_way',
  ])
    manager.register(name, () => {});
  for (const resolve of pending.values()) resolve(new THREE.Texture());
  pending.clear();
  await Promise.resolve();
  manager.update('ultra', 'mars', false, false);
  assert.deepEqual([...pending.keys()].sort(), [
    '/textures/8k_mars.jpg',
    '/textures/8k_stars_milky_way.jpg',
  ]);
  for (const resolve of pending.values()) resolve(new THREE.Texture());
  pending.clear();
  await Promise.resolve();
  manager.update('ultra', 'earth_daymap', false, false, false);
  assert.deepEqual([...pending.keys()].sort(), [
    '/textures/2k_mars.jpg',
    '/textures/2k_stars_milky_way.jpg',
    '/textures/8k_earth_daymap.jpg',
    '/textures/8k_earth_nightmap.jpg',
  ]);
  manager.dispose();
  for (const resolve of pending.values()) {
    const texture = new THREE.Texture();
    const dispose = t.mock.method(texture, 'dispose');
    resolve(texture);
    await Promise.resolve();
    assert.equal(dispose.mock.callCount(), 1);
  }
});

void test('idle preloading warms lazy maps and keeps them attached after navigation', async (t) => {
  const pending = new Map<string, (texture: THREE.Texture) => void>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve) => pending.set(path, resolve)),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  let applied: THREE.Texture | null = null;
  let cleared = 0;
  const manager = createTextureManager(renderer, () => {});
  manager.register(
    'phobos',
    (texture) => {
      applied = texture;
    },
    {
      lazy: true,
      clear: () => {
        cleared++;
      },
    },
  );
  manager.preload();
  const texture = new THREE.Texture();
  pending.get('/textures/satellites/2k_phobos.jpg')!(texture);
  pending.clear();
  await Promise.resolve();
  manager.update('standard', null, false, false);
  await Promise.resolve();
  assert.equal(applied, texture);
  manager.update('standard', 'deimos', false, false);
  assert.equal(cleared, 0);
  assert.equal(applied, texture);
  manager.dispose();
});

void test('lazy satellite maps load for the selected surface and release on navigation', async (t) => {
  const pending = new Map<string, (texture: THREE.Texture) => void>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve) => pending.set(path, resolve)),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  const manager = createTextureManager(renderer, () => {});
  let cleared = 0;
  manager.register('phobos', () => {}, {
    lazy: true,
    clear: () => {
      cleared++;
    },
  });
  manager.update('standard', null, false, false, true, []);
  assert.equal(pending.size, 0);
  manager.update('standard', 'phobos', false, false, true, ['phobos']);
  assert.deepEqual([...pending.keys()], ['/textures/satellites/2k_phobos.jpg']);
  const standard = new THREE.Texture();
  pending.get('/textures/satellites/2k_phobos.jpg')!(standard);
  pending.clear();
  await Promise.resolve();
  manager.update('ultra', 'phobos', false, false, true, ['phobos']);
  assert.deepEqual([...pending.keys()], ['/textures/satellites/4k_phobos.jpg']);
  manager.update('standard', 'deimos', false, false, true, ['deimos']);
  assert.equal(cleared, 1);
  const stale = new THREE.Texture();
  const dispose = t.mock.method(stale, 'dispose');
  pending.get('/textures/satellites/4k_phobos.jpg')!(stale);
  pending.delete('/textures/satellites/4k_phobos.jpg');
  await Promise.resolve();
  assert.equal(dispose.mock.callCount(), 1);
  manager.dispose();
});

void test('unmount cancels queued preloads and never uploads their late results', async (t) => {
  const pending: ((texture: THREE.Texture) => void)[] = [];
  const load = t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    () => new Promise<THREE.Texture>((resolve) => pending.push(resolve)),
  );
  const warm = t.mock.fn();
  const apply = t.mock.fn();
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
    initTexture: warm,
  } as unknown as THREE.WebGLRenderer;
  const manager = createTextureManager(renderer, () => {});
  for (const name of ['phobos', 'deimos', 'titania', 'oberon'])
    manager.register(name, apply, { lazy: true });
  manager.preload();
  assert.equal(load.mock.callCount(), 2, 'bounded background concurrency');
  manager.dispose();
  for (const finish of pending) {
    const texture = new THREE.Texture();
    const dispose = t.mock.method(texture, 'dispose');
    finish(texture);
    await Promise.resolve();
    assert.equal(dispose.mock.callCount(), 1);
  }
  await new Promise((resolve) => setImmediate(resolve));
  manager.preload();
  manager.update('ultra', 'phobos', false, false);
  assert.equal(load.mock.callCount(), 2, 'the remaining queue stays cancelled');
  assert.equal(warm.mock.callCount(), 0);
  assert.equal(apply.mock.callCount(), 0);
});

void test('lunar focus upgrades during a slow flight without blocking on 2K or upgrading the sky', async (t) => {
  const pending = new Map<string, (texture: THREE.Texture) => void>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve) => pending.set(path, resolve)),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  for (const highFirst of [true, false]) {
    const manager = createTextureManager(renderer, () => assert.fail());
    const visible: THREE.Texture[] = [];
    manager.register('moon', (texture) => visible.push(texture));
    manager.register('stars_milky_way', () => {});
    const base = new THREE.Texture();
    const high = new THREE.Texture();
    const dispose = t.mock.method(base, 'dispose');
    manager.update('auto', 'moon', false, false, true, [], true);
    assert.ok(!pending.has('/textures/4k_moon.webp'));
    manager.update('auto', 'moon', false, false, true, [], 'background');
    assert.ok(!pending.has('/textures/8k_moon.jpg'));
    assert.ok(!pending.has('/textures/8k_stars_milky_way.jpg'));
    const lowReady = () => pending.get('/textures/2k_moon.jpg')!(base);
    const highReady = () => pending.get('/textures/4k_moon.webp')!(high);
    if (highFirst) highReady();
    else lowReady();
    await Promise.resolve();
    assert.equal(visible[0], highFirst ? high : base);
    if (highFirst) lowReady();
    else highReady();
    await Promise.resolve();
    assert.equal(visible.at(-1), high);
    assert.equal(dispose.mock.callCount(), 1);
    manager.dispose();
    pending.clear();
  }
});

void test('Moon preview paints before slow maps and cannot replace a sharper result', async (t) => {
  const pending = new Map<string, (texture: THREE.Texture) => void>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve) => pending.set(path, resolve)),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  const standard = texturePath('moon', false, 8192);
  const high = texturePath('moon', true, 8192);
  for (const order of [
    [moonPreviewTexturePath, standard, high],
    [high, moonPreviewTexturePath, standard],
  ]) {
    const manager = createTextureManager(renderer, () => assert.fail());
    const applied: THREE.Texture[] = [];
    manager.register(
      'moon',
      (texture) => applied.push(texture),
      deferredBodyMap('moon'),
    );
    manager.preload();
    assert.deepEqual([...pending.keys()], [moonPreviewTexturePath]);
    manager.update('ultra', 'moon', false, false, false, [], true);
    manager.update('ultra', 'moon', false, false, false, [], 'background');
    assert.deepEqual([...pending.keys()], [
      moonPreviewTexturePath,
      standard,
      high,
    ]);

    const textures = order.map(() => new THREE.Texture());
    for (const [index, path] of order.entries()) {
      pending.get(path)!(textures[index]);
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(
        applied.at(-1),
        order[0] === high ? textures[0] : textures[index],
      );
    }
    assert.deepEqual(applied, order[0] === high ? [textures[0]] : textures);
    manager.dispose();
    pending.clear();
  }
});

void test('lunar maps recover from a transient failure and stop retrying persistent errors', async (t) => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const calls = new Map<string, number>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    async (path: string) => {
      const count = (calls.get(path) ?? 0) + 1;
      calls.set(path, count);
      if (
        path.includes('height') ||
        (count === 1 && !path.includes('2k_moon.jpg'))
      )
        throw new Error('offline');
      return new THREE.Texture();
    },
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  const notice = t.mock.fn();
  const manager = createTextureManager(renderer, notice);
  const normal = t.mock.fn();
  const color = t.mock.fn();
  manager.register('moon', color);
  manager.register('surface_moon_normal', normal, {
    lazy: true,
    preload: false,
  });
  manager.register('terrain_moon', () => assert.fail(), {
    lazy: true,
    preload: false,
  });
  const update = () =>
    manager.update('ultra', 'moon', false, false, false, [
      'surface_moon_normal',
      'terrain_moon',
    ]);
  const settled = () => new Promise((resolve) => setImmediate(resolve));
  await settled();
  update();
  await settled();
  update();
  assert.equal(notice.mock.callCount(), 0);
  assert.equal(calls.get('/textures/8k_moon.jpg'), 1);
  now = 3100;
  update();
  update();
  await settled();
  now = 20000;
  update();
  await settled();
  assert.equal(calls.get('/textures/8k_moon.jpg'), 2);
  assert.equal(
    calls.get('/textures/planets/2k_moon-height.png?v=terrain-v1'),
    2,
  );
  assert.equal(normal.mock.callCount(), 1);
  assert.equal(color.mock.callCount(), 3);
  assert.equal(notice.mock.callCount(), 1);
  manager.dispose();
});

void test('visible body maps start at standard quality with bounded concurrency and release stale arrivals', async (t) => {
  const pending = new Map<string, (texture: THREE.Texture) => void>();
  t.mock.method(
    THREE.TextureLoader.prototype,
    'loadAsync',
    (path: string) =>
      new Promise<THREE.Texture>((resolve) => pending.set(path, resolve)),
  );
  const renderer = {
    capabilities: { maxTextureSize: 8192, getMaxAnisotropy: () => 4 },
  } as THREE.WebGLRenderer;
  const manager = createTextureManager(renderer, () => assert.fail());
  const apply = t.mock.fn();
  const clear = t.mock.fn();
  for (const name of ['mercury', 'jupiter', 'saturn'])
    manager.register(name, apply, { ...deferredBodyMap(name), clear });
  manager.preload();
  assert.equal(pending.size, 0);

  const firstView = ['jupiter', 'mercury', 'saturn'];
  const standard = (name: string) => texturePath(name, false, 8192);
  const update = (visible: string[]) =>
    manager.update('ultra', null, false, false, false, [], false, visible);
  update(firstView);
  manager.loadVisible(firstView);
  assert.deepEqual(
    [...pending.keys()],
    [standard('jupiter'), standard('mercury')],
  );

  const nextView = ['mercury', 'saturn'];
  update(nextView);
  manager.loadVisible(nextView);
  assert.equal(clear.mock.callCount(), 1);
  assert.equal(
    pending.size,
    2,
    'stale transfers still count against the budget',
  );
  const stale = new THREE.Texture();
  const dispose = t.mock.method(stale, 'dispose');
  pending.get(standard('jupiter'))!(stale);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(dispose.mock.callCount(), 1);
  assert.equal(apply.mock.callCount(), 0);

  manager.loadVisible(nextView);
  assert.ok(pending.has(standard('saturn')));
  const retained = new THREE.Texture();
  pending.get(standard('mercury'))!(retained);
  await new Promise((resolve) => setImmediate(resolve));
  update([]);
  assert.deepEqual(
    apply.mock.calls.map(({ arguments: args }) => args),
    [[retained]],
  );
  assert.equal(clear.mock.callCount(), 2);

  manager.update('ultra', 'mercury', false, false, false);
  assert.ok(pending.has(texturePath('mercury', true, 8192)));
  manager.dispose();
});
