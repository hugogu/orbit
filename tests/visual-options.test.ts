import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import { asteroids } from '../lib/asteroids';
import { bodies } from '../lib/solar';
import { orbitingMoons } from '../lib/moon-orbits';
import {
  AU_SCENE_UNITS,
  displayRadius,
  displaySystemExtent,
  moonDisplayOffset,
  outerStructures,
  outerStructureScale,
  type OuterStructure,
} from '../lib/display-scale';
import { moonVectorKm } from '../lib/satellite-elements';
import { moonRadii } from '../lib/eclipse-shadows';
import { epsilonRingRadii } from '../lib/uranus-ring';
import { createSaturnRings } from '../components/saturn-rings';
import { bodyFromHash } from '../lib/body-navigation';
import MoonDetails from '../components/moon-details';
import BodyNavigation from '../components/body-navigation';
import { createEclipseSystem } from '../components/eclipse-system';
import { createRun } from '../lib/sandbox/run';
import { forkScenario } from '../lib/sandbox/scenario';
import { AU_KM } from '../lib/eclipse-shadows';
import { sandboxGroundOrientation } from '../lib/sandbox/ground-sky';
import { planetPosition, preciseMoonVector } from '../lib/ephemeris';
import { ASTEROID_BELT_ILLUSTRATED_RADII } from '../components/asteroid-belt';
import { oortRadii } from '../components/structure-focus';
import { I18nProvider } from '../lib/i18n/provider';

void test('the default illustrated scale enlarges planets, moons and asteroids', () => {
  for (const body of [...bodies, ...orbitingMoons, ...asteroids])
    assert.ok(
      Math.abs(displayRadius(body.id, 'illustrated', false) / body.size - 1.35) <
        1e-12,
      body.id,
    );
});

void test('illustrated planetary systems clear neighboring orbits and the main belt', () => {
  let outerEdge = 0;
  for (const body of bodies) {
    if (body.id === 'jupiter') {
      const [inner, outer] = ASTEROID_BELT_ILLUSTRATED_RADII;
      assert.ok(outerEdge < inner, 'Mars and its moons clear the main belt');
      outerEdge = outer;
    }
    const extent = Math.max(
      displayRadius(body.id, 'illustrated', false),
      displaySystemExtent(body.id, 'illustrated', false),
    );
    if (body.au) {
      assert.ok(body.distance * (1 - body.e) - extent > outerEdge, body.id);
    }
    outerEdge = body.distance * (1 + body.e) + extent;
  }
  const { kuiper, scattered, heliosphere } = outerStructures;
  const pluto = bodies.find((body) => body.id === 'pluto')!;
  assert.ok(kuiper.illustrated[0] < pluto.distance);
  assert.ok(pluto.distance < kuiper.illustrated[1]);
  assert.ok(kuiper.illustrated[1] < scattered.illustrated[0]);
  assert.ok(scattered.illustrated[1] < heliosphere.illustrated[0]);
  assert.ok(heliosphere.illustrated[0] < oortRadii[0]);
});

void test('dated illustrated paths leave room for the Moon, Phoebe and Nereid at both apsides', () => {
  for (const name of ['Moon', 'Phoebe', 'Nereid']) {
    const moon = orbitingMoons.find((item) => item.en === name)!;
    const index = bodies.findIndex((body) => body.id === moon.parentId);
    const parent = bodies[index];
    let reach = 0;
    for (let step = 0; step < 128; step++) {
      const offset = moonDisplayOffset(
        moon,
        (moon.period * step) / 128,
        'illustrated',
        false,
      );
      reach = Math.max(
        reach,
        offset.length() + displayRadius(moon.id, 'illustrated', false),
      );
    }
    // The scene traces each orbit over its own period. Compare the full radial
    // ranges, including alignments that a single snapshot would miss.
    const radii = (body: typeof parent) =>
      Array.from({ length: 256 }, (_, step) =>
        Math.hypot(
          ...planetPosition(body, (body.period * step) / 256, 'illustrated'),
        ),
      );
    const path = radii(parent);
    assert.ok(
      Math.max(...radii(bodies[index - 1])) < Math.min(...path) - reach,
      name,
    );
    assert.ok(
      Math.max(...path) + reach < Math.min(...radii(bodies[index + 1])),
      name,
    );
  }
});

void test('illustrated moons clear enlarged parents and their rings', () => {
  const saturn = bodies.find(({ id }) => id === 'saturn')!;
  const globe = new THREE.Mesh(undefined, new THREE.MeshStandardMaterial());
  const rings = createSaturnRings(saturn, globe, new THREE.PointLight()).mesh;
  const saturnRingOuter = rings.geometry.parameters.outerRadius;
  rings.geometry.dispose();
  rings.material.dispose();
  globe.geometry.dispose();
  globe.material.dispose();

  for (const moon of orbitingMoons) {
    const parent = bodies.find(({ id }) => id === moon.parentId)!;
    const radius = displayRadius(parent.id, 'illustrated', false);
    let outer = radius;
    if (parent.id === 'saturn') outer = radius * saturnRingOuter;
    if (parent.id === 'uranus')
      outer = epsilonRingRadii(radius, parent.radius, false).outer;
    const moonRadius = displayRadius(moon.id, 'illustrated', false);
    for (let step = 0; step < 256; step++) {
      const offset = moonDisplayOffset(
        moon,
        (moon.period * step) / 256,
        'illustrated',
        false,
      );
      assert.ok(offset.length() - moonRadius > outer, moon.id);
    }
  }
});

void test('Earth–Moon spacing clears the illustrated bodies and matches the physical ephemeris', () => {
  const moon = orbitingMoons.find((item) => item.en === 'Moon')!;
  const earthRadius = displayRadius('earth', 'illustrated', false);
  const moonRadius = displayRadius(moon.id, 'illustrated', false);
  for (let day = 0; day < 366; day++) {
    const separation = moonDisplayOffset(
      moon,
      day,
      'illustrated',
      false,
    ).length();
    assert.ok(
      separation - earthRadius - moonRadius > 2 * earthRadius,
      `day ${day}`,
    );
    const physical = moonDisplayOffset(moon, day, 'distance', true).length();
    const { x, y, z } = preciseMoonVector(moon.en, day)!;
    assert.ok(Math.abs(physical - Math.hypot(x, y, z) * AU_SCENE_UNITS) < 1e-12);
  }
});

void test('true sizes preserve all Sun/planet/moon radius ratios in either distance mode', () => {
  for (const scale of ['illustrated', 'distance'] as const) {
    const earth = displayRadius('earth', scale, true);
    for (const body of bodies)
      assert.ok(
        Math.abs(
          displayRadius(body.id, scale, true) / earth - body.radius / 6371,
        ) < 1e-10,
      );
    for (const moon of orbitingMoons)
      assert.ok(
        Math.abs(
          displayRadius(moon.id, scale, true) / earth -
            moonRadii[moon.en] / 6371,
        ) < 1e-10,
      );
  }
  assert.equal(displayRadius('sun', 'distance', false), 4.8 * 0.09);
  assert.equal(displayRadius('earth', 'distance', false), 0.32);
});
void test('true distance and size use the same scale for moving satellite separation', () => {
  for (const moon of orbitingMoons)
    for (const days of [0, 9750.25]) {
      const separation = moonDisplayOffset(
        moon,
        days,
        'distance',
        true,
      ).length();
      const radius = displayRadius(moon.id, 'distance', true);
      assert.ok(
        Math.abs(
          separation / radius -
            moonVectorKm(moon, days).length() / moonRadii[moon.en],
        ) < 1e-8,
      );
    }
});
void test('every satellite has a directly addressable personal article and an expanded parent directory', () => {
  for (const moon of orbitingMoons) {
    assert.equal(bodyFromHash(`#${moon.id}`), moon.id);
    const html = renderToStaticMarkup(
      createElement(MoonDetails, { moon, onSelect() {} }),
    );
    assert.ok(html.includes(`<h2>${moon.name}</h2>`));
    assert.ok(html.includes(moon.description));
    assert.ok(html.includes(`data-curiosity="${moon.id}"`));
    assert.ok(html.includes(`href="#${moon.id}"`));
    assert.ok(html.includes(moonRadii[moon.en].toLocaleString()));
    const nav = renderToStaticMarkup(
      createElement(BodyNavigation, { selected: moon.id, onSelect() {} }),
    );
    assert.ok(nav.includes('class="moon-children"'));
    assert.ok(nav.includes(`aria-current="true"`));
    assert.ok(nav.includes(moon.name));
  }
  assert.equal(bodyFromHash('#unknown'), null);
  assert.equal(bodyFromHash('#<script>'), null);
});

void test('the Moon dossier labels the applied preview, standard and high resolution maps', () => {
  const moon = orbitingMoons.find((item) => item.en === 'Moon')!;
  const render = (textureWidth?: number) =>
    renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: 'en' },
        createElement(MoonDetails, { moon, textureWidth, onSelect() {} }),
      ),
    );
  assert.doesNotMatch(render(), /body-texture-badge/);
  for (const [width, label] of [
    [512, '512 px'],
    [2048, '2K'],
    [4096, '4K'],
    [8192, '8K'],
  ] as const) {
    assert.ok(render(width).includes(`body-texture-badge">Texture ${label}</output>`));
  }
});
void test('Earth night texture follows solar direction even with eclipse shadows disabled', () => {
  const material = new THREE.MeshStandardMaterial();
  const meshes = new Map([
    ['earth', new THREE.Mesh(new THREE.SphereGeometry(1), material)],
  ]);
  const system = createEclipseSystem(meshes);
  const texture = new THREE.Texture();
  system.setEarthNightMap(texture);
  const shader = {
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    uniforms: {} as Record<string, { value: unknown }>,
  };
  material.onBeforeCompile(
    shader as Parameters<typeof material.onBeforeCompile>[0],
    {} as THREE.WebGLRenderer,
  );
  assert.equal(shader.uniforms.earthNightMap.value, texture);
  assert.equal(shader.uniforms.earthNightReady.value, 1);
  assert.match(shader.fragmentShader, /nightBlend=1.0-smoothstep/);
  system.update(0, 'earth', false, true);
  const before = (shader.uniforms.eclipseSun.value as THREE.Vector3).clone();
  assert.equal(shader.uniforms.eclipseCount.value, 0);
  system.update(100, 'earth', false, true);
  assert.ok(
    before.distanceTo(shader.uniforms.eclipseSun.value as THREE.Vector3) > 1,
  );
  assert.equal(system.guideRoot.visible, false);
  system.dispose();
});

void test('sandbox night lighting uses the drawn Sun, Earth orientation and edited radii', () => {
  const run = createRun(forkScenario(Date.parse('2026-09-28T00:00:00Z')));
  const material = new THREE.MeshStandardMaterial();
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1), material);
  pivot.add(earth);
  root.add(pivot);
  const system = createEclipseSystem(new Map([['earth', earth]]));
  const shader = {
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    uniforms: {} as Record<string, { value: unknown }>,
  };
  material.onBeforeCompile(
    shader as Parameters<typeof material.onBeforeCompile>[0],
    {} as THREE.WebGLRenderer,
  );
  system.update(0, 'earth', true, false);
  run.advance(0.25);
  run.apply({ kind: 'set', id: 'earth', field: 'distance', value: 2 });
  run.apply({ kind: 'set', id: 'sun', field: 'radius', value: 900_000 });
  pivot.quaternion.copy(
    sandboxGroundOrientation(
      run,
      run.facts.find((body) => body.id === 'earth')!,
    ),
  );
  system.updateSandbox(run, () => earth);
  const earthPosition = new THREE.Vector3(...run.drawn.get('earth')!);
  const sunPosition = new THREE.Vector3(...run.drawn.get('sun')!);
  const expected = sunPosition
    .sub(earthPosition)
    .applyQuaternion(pivot.quaternion.clone().invert())
    .divideScalar(run.variant.find((body) => body.id === 'earth')!.radius);
  assert.ok(
    (shader.uniforms.eclipseSun.value as THREE.Vector3).distanceTo(expected) <
      1e-8,
  );
  assert.equal(
    shader.uniforms.eclipseSunRadius.value,
    900_000 /
      (run.variant.find((body) => body.id === 'earth')!.radius * AU_KM),
  );
  assert.equal(shader.uniforms.eclipseCount.value, 0);
  system.dispose();
});

void test('the sandbox fold handle and body editor belong to the phone layout alone', () => {
  const compactStyles = readFileSync(
    new URL('../app/globals.css', import.meta.url),
    'utf8',
  ).replace(/\s+/g, ' ');
  // The handle and the panel's own body editor are hidden by default and only
  // shown inside a narrow or short query, and folding or editing hides the
  // panel's contents only there. A wide screen therefore ignores a fold a
  // phone left behind, rather than presenting an empty panel with no way to
  // reopen it, and keeps its body list while a body is being edited beside it.
  assert.match(
    compactStyles,
    /\.sandbox-handle, \.sandbox-panel-editor \{ display: none; \}/,
  );
  const mobile = compactStyles.slice(
    compactStyles.indexOf(
      '@media (max-width: 600px), (orientation: landscape)',
    ),
  );
  assert.match(mobile, /\.sandbox-handle \{ display: flex;/);
  assert.match(
    mobile,
    /\.sandbox-panel\[data-collapsed='true'\] > :not\(\.sandbox-handle\) \{ display: none; \}/,
  );
  assert.match(mobile, /\.sandbox-panel-editor \{ display: block; \}/);
  assert.match(
    mobile,
    /\.sandbox-panel\[data-editing='true'\] > :not\(\.sandbox-handle, \.sandbox-panel-editor\) \{ display: none; \}/,
  );
  const beforeAnyQuery = compactStyles.slice(
    0,
    compactStyles.indexOf('@media'),
  );
  assert.doesNotMatch(beforeAnyQuery, /data-collapsed|data-editing/);
});

void test('outer structures stand at their published distances once distances are to scale', () => {
  const scene = readFileSync(
    new URL('../components/solar-scene.tsx', import.meta.url),
    'utf8',
  );
  const ids = Object.keys(outerStructures) as OuterStructure[];
  for (const id of ids) {
    const { illustrated, au } = outerStructures[id];
    assert.equal(outerStructureScale(id, 'illustrated'), 1);
    const factor = outerStructureScale(id, 'distance');
    for (const [index, radius] of illustrated.entries()) {
      const placed = (radius * factor) / AU_SCENE_UNITS;
      assert.ok(
        placed >= au[0] - 1e-9 && placed <= au[1] + 1e-9,
        `${id} edge ${index} lands at ${placed} AU, outside ${au.join('-')} AU`,
      );
    }
    // Every authored band must actually be rescaled by the scene.
    assert.match(
      scene,
      new RegExp(`outerStructureScale\\('${id}', s\\.scale\\)`),
    );
    assert.match(
      scene,
      new RegExp(`outerStructures\\.${id}\\.illustrated`),
      `${id} must be built from the same radii it is rescaled from`,
    );
  }
  // Ordering: Kuiper belt inside the scattered disc inside the heliopause.
  const outerEdge = (id: OuterStructure) =>
    outerStructures[id].illustrated[1] * outerStructureScale(id, 'distance');
  assert.ok(outerEdge('kuiper') < outerEdge('scattered'));
  assert.ok(outerEdge('scattered') < outerEdge('heliosphere'));
  // The Kuiper belt begins at Neptune's orbit and contains Pluto.
  const auOf = (id: string) => bodies.find((b) => b.id === id)!.au;
  assert.ok(Math.abs(auOf('neptune') - outerStructures.kuiper.au[0]) < 1);
  assert.ok(
    auOf('pluto') > outerStructures.kuiper.au[0] &&
      auOf('pluto') < outerStructures.kuiper.au[1],
  );
  // A sandbox label sits above the body by its rendered radius. `root.scale`
  // has the mesh's authored size divided out of it, so the offset has to put
  // that size back; the bare factor tucked the Sun's label inside the Sun.
  assert.match(scene, /root\.scale\.x \* body\.size/);
  assert.doesNotMatch(scene, /\?\s*root\.scale\.x\s*\n?\s*:/);
  // The schematic Oort cloud has no honest placement at this scale, and a
  // sandbox run has no catalogue populations at all.
  assert.ok(!Object.hasOwn(outerStructures, 'oort'));
  assert.match(
    scene,
    /oort\.visible =\s*s\.belts && !sandbox && s\.view >= 400 && s\.scale === 'illustrated'/,
  );
});
