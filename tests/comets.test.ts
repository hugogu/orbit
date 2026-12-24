import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {
  comets,
  cometActivity,
  cometPerihelion,
  cometElements,
  cometPosition,
} from '../lib/comets.ts';
import { J2000_MS, DAY_MS } from '../lib/simulation-time.ts';
import { bodies, eccentricPosition, orbitPosition } from '../lib/solar.ts';
import { moonSystems } from '../lib/moons.ts';
import { createCometSystem } from '../components/comet-system.ts';
import { isOrbitLine } from '../components/orbit-line.ts';
import { parseAsteroidModel } from '../lib/asteroid-model.ts';
import { languages, translator } from '../lib/i18n';

void test('model perihelion navigation moves strictly in both directions', () => {
  for (const comet of comets) {
    const now = Date.UTC(2026, 0, 1);
    const days = (now - J2000_MS) / DAY_MS;
    const next = cometPerihelion(comet, days);
    const previous = cometPerihelion(comet, days, 'previous');
    assert.ok(previous < now && next > now, comet.id);
    const afterNext = cometPerihelion(comet, (next - J2000_MS) / DAY_MS);
    const beforeNext = cometPerihelion(
      comet,
      (next - J2000_MS) / DAY_MS,
      'previous',
    );
    assert.ok(afterNext > next, `${comet.id} repeated next`);
    assert.ok(beforeNext < next, `${comet.id} repeated previous`);
    assert.equal(cometPerihelion(comet, (next - 1 - J2000_MS) / DAY_MS), next);
    assert.equal(
      cometPerihelion(comet, (previous + 1 - J2000_MS) / DAY_MS, 'previous'),
      previous,
    );
  }
  const halley = comets[0];
  const in1989 = (Date.UTC(1989, 0, 1) - J2000_MS) / DAY_MS;
  assert.ok(cometPerihelion(halley, in1989, 'previous') < Date.UTC(1989, 0, 1));
  assert.ok(cometPerihelion(halley, in1989) > Date.UTC(2060, 0, 1));
  assert.ok(
    cometPerihelion(
      halley,
      (Date.UTC(1700, 0, 1) - J2000_MS) / DAY_MS,
      'previous',
    ) < Date.UTC(1700, 0, 1),
  );
});

void test('55P epoch position agrees with JPL Horizons 1998 solution', () => {
  // Horizons record 90000626, heliocentric ecliptic J2000, JD(TDB) 2451040.5,
  // queried 2026-12-24: (1.722008948564083, -1.754721366096070,
  // -0.7620372003212409) AU. Scene axes map ecliptic (x,y,z) to (x,z,-y).
  const comet = comets.find((item) => item.id === 'tempel-tuttle')!;
  const days = (Date.UTC(1998, 7, 15) - J2000_MS) / DAY_MS;
  const actual = cometPosition(comet, days).map((value) => value / 3.1);
  const expected = [1.722008948564083, -0.7620372003212409, 1.75472136609607];
  assert.ok(
    Math.hypot(...actual.map((value, i) => value - expected[i])) < 2e-5,
  );
  assert.equal(comet.shapeModel, null);
  assert.equal(comet.shapeKind, 'schematic');
});

void test('revisiting an exact historical perihelion skips it in both directions', () => {
  const encke = comets.find((comet) => comet.id === 'encke')!;
  const launchDays = (Date.UTC(1745, 0, 1) - J2000_MS) / DAY_MS;
  const peak = cometPerihelion(encke, launchDays);
  const peakDays = (peak - J2000_MS) / DAY_MS;
  const previous = cometPerihelion(encke, launchDays, 'previous');

  assert.equal(cometPerihelion(encke, peakDays, 'previous'), previous);
  assert.ok(cometPerihelion(encke, peakDays) > peak);
  assert.equal(
    cometPerihelion(encke, (peak + 1 - J2000_MS) / DAY_MS, 'previous'),
    peak,
  );
  assert.equal(cometPerihelion(encke, (peak - 1 - J2000_MS) / DAY_MS), peak);
});

void test('perihelion navigation labels are translated in every locale', () => {
  for (const locale of Object.keys(languages) as (keyof typeof languages)[]) {
    const t = translator(locale);
    for (const key of [
      '跳到模型上一次近日点',
      '上一次模型近日点超出 1700—2200 年范围。',
    ]) {
      assert.ok(t(key).trim(), locale);
      if (locale !== 'zh-CN') assert.notEqual(t(key), key, locale);
    }
  }
});

void test('comet profiles can label each snapshot epoch in every locale', () => {
  assert.deepEqual(
    comets.map((comet) => [comet.id, cometElements(comet).epoch]),
    [
      ['halley', 2439875.5],
      ['encke', 2459897.5],
      ['67p', 2457305.5],
      ['hale-bopp', 2459837.5],
      ['tempel-1', 2457475.5],
      ['borrelly', 2459286.5],
      ['wild-2', 2458808.5],
      ['hartley-2', 2457152.5],
      ['tempel-tuttle', 2451040.5],
    ],
  );
  for (const locale of Object.keys(languages) as (keyof typeof languages)[]) {
    const label = translator(locale)('轨道元素历元');
    assert.ok(label.trim(), locale);
    if (locale !== 'zh-CN') assert.notEqual(label, '轨道元素历元', locale);
  }
});

void test('all eight planets have satellite information, including the two without moons', () => {
  for (const body of bodies.filter((b) => b.id !== 'sun' && b.id !== 'pluto')) {
    const system = moonSystems[body.id];
    assert.ok(system?.summary, body.id);
    assert.equal(
      system.moons.length === 0,
      ['mercury', 'venus'].includes(body.id),
    );
    assert.equal(
      new Set(system.moons.map((m) => m.en)).size,
      system.moons.length,
    );
    for (const moon of system.moons)
      assert.ok(moon.description && moon.source && moon.highlight);
  }
  assert.equal(moonSystems.jupiter.moons.length, 4);
  assert.equal(moonSystems.uranus.moons.length, 5);
});

void test('eccentric comet trajectories satisfy Kepler equation and close for positive and negative times', () => {
  for (const c of comets) {
    const inclination = (c.inc * Math.PI) / 180,
      a = c.au * 3.1;
    for (const fraction of [
      -0.999999, -0.5, -0.001, 0, 0.000001, 0.001, 0.1, 0.5, 0.999999,
    ]) {
      const days = fraction * c.period;
      const p = orbitPosition(c, days, 'distance');
      const x = p[0] / a + c.e;
      const y =
        (p[1] * Math.sin(inclination) - p[2] * Math.cos(inclination)) /
        (a * Math.sqrt(1 - c.e ** 2));
      assert.ok(Math.abs(x * x + y * y - 1) < 1e-10, c.id);
      const eccentric = Math.atan2(y, x);
      const error =
        eccentric - c.e * Math.sin(eccentric) - fraction * 2 * Math.PI;
      assert.ok(Math.abs(Math.sin(error / 2)) < 1e-10, `${c.id}: ${fraction}`);
      const next = orbitPosition(c, days + c.period, 'distance');
      assert.ok(Math.hypot(...p.map((v, i) => v - next[i])) < 1e-7);
    }
    const peri = eccentricPosition(c, 0, 'distance');
    const apo = eccentricPosition(c, Math.PI, 'distance');
    assert.ok(Math.abs(Math.hypot(...peri) - a * (1 - c.e)) < 1e-8);
    assert.ok(Math.abs(Math.hypot(...apo) - a * (1 + c.e)) < 1e-8);
  }
});

void test('Halley is retrograde and speeds up near perihelion', () => {
  const c = comets[0],
    p = orbitPosition(c, 0, 'distance'),
    q = orbitPosition(c, 0.01, 'distance');
  assert.ok(p[2] * q[0] - p[0] * q[2] < 0);
  const a = orbitPosition(c, c.period / 2, 'distance'),
    b = orbitPosition(c, c.period / 2 + 0.01, 'distance');
  const ratio =
    Math.hypot(...q.map((v, i) => v - p[i])) /
    Math.hypot(...b.map((v, i) => v - a[i]));
  assert.ok(Math.abs(ratio - (1 + c.e) / (1 - c.e)) < 0.001);
});

void test('comet nucleus meshes are body-specific and loaded shapes stay cached', async (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => ({
        className: '',
        style: { display: '' },
        setAttribute() {},
        remove() {},
        textContent: '',
      }),
    },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'document', descriptor);
    else Reflect.deleteProperty(globalThis, 'document');
  });
  const requests: { resolve: (value: Response) => void }[] = [];
  t.mock.method(
    globalThis,
    'fetch',
    () =>
      new Promise<Response>((resolve) => {
        requests.push({ resolve });
      }),
  );
  const modelBytes = new Map(
    comets
      .filter((comet) => comet.shapeModel)
      .map((comet) => {
        const bytes = readFileSync(
          `public/models/comets/${comet.shapeModel}.bin`,
        );
        return [
          comet.id,
          bytes.buffer.slice(
            bytes.byteOffset,
            bytes.byteOffset + bytes.byteLength,
          ),
        ] as const;
      }),
  );
  const scene = new THREE.Scene();
  const system = createCometSystem(scene, {
    appendChild() {},
  } as unknown as HTMLElement);
  const coma = scene.getObjectByName('comet-coma') as THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.ShaderMaterial
  >;
  const assertComaClearsNucleus = () => {
    const { geometry, scale } = system.nucleus;
    const bounds = geometry.boundingSphere!;
    const depth = coma.material.uniforms.nucleusRadius.value;
    assert.equal(depth, (bounds.radius + bounds.center.length()) * scale.x);
    const positions = geometry.getAttribute('position');
    const vertex = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i);
      assert.ok(
        vertex.length() * scale.x <= depth,
        'the coma clears every vertex at any rotation',
      );
    }
    return depth;
  };
  system.update('halley', 0, false);
  assert.equal(requests.length, 1);
  const fallbackDepth = assertComaClearsNucleus();
  requests[0].resolve(new Response(modelBytes.get('halley')));
  await new Promise((resolve) => setTimeout(resolve, 0));
  const halleyGeometry = system.nucleus.geometry;
  assert.notEqual(assertComaClearsNucleus(), fallbackDepth);
  system.update('67p', 0, false);
  assert.equal(requests.length, 2);
  assertComaClearsNucleus();
  requests[1].resolve(new Response(modelBytes.get('67p')));
  await new Promise((resolve) => setTimeout(resolve, 0));
  const sixtySevenGeometry = system.nucleus.geometry;
  assert.notEqual(sixtySevenGeometry, halleyGeometry);
  assertComaClearsNucleus();
  system.update('halley', 0, false);
  assert.equal(system.nucleus.geometry, halleyGeometry);
  assert.equal(requests.length, 2, 'revisit reuses the loaded comet mesh');
  assertComaClearsNucleus();
  system.update('encke', 0, false);
  assert.equal(requests.length, 3);
  const enckeFallbackDepth = assertComaClearsNucleus();
  requests[2].resolve(new Response(modelBytes.get('encke')));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.notEqual(assertComaClearsNucleus(), enckeFallbackDepth);
  const tempel = comets.find(({ id }) => id === 'tempel-1')!;
  const hartley = comets.find(({ id }) => id === 'hartley-2')!;
  const tempelMap = new THREE.Texture();
  const hartleyMap = new THREE.Texture();
  system.update(tempel.id, 0, false);
  system.setTexture(tempel, tempelMap);
  assert.equal(
    system.nucleus.material.map,
    null,
    'fallback cannot use mesh UVs',
  );
  system.update(hartley.id, 0, false);
  requests[3].resolve(new Response(modelBytes.get(tempel.id)));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(
    system.nucleus.material.map,
    null,
    'an old load cannot texture the new target',
  );
  requests[4].resolve(new Response(modelBytes.get(hartley.id)));
  await new Promise((resolve) => setTimeout(resolve, 0));
  system.setTexture(hartley, hartleyMap);
  assert.equal(system.nucleus.material.map, hartleyMap);
  assert.equal(hartleyMap.wrapS, THREE.RepeatWrapping);
  system.update('halley', 0, false);
  assert.equal(system.nucleus.material.map, null);
  system.update(hartley.id, 0, false);
  assert.equal(
    system.nucleus.material.map,
    hartleyMap,
    'revisit keeps the paired map',
  );
  system.update('tempel-tuttle', 0, false);
  assert.equal(
    requests.length,
    5,
    'schematic nucleus does not request a model',
  );
  assertComaClearsNucleus();
  for (const comet of comets.filter((item) => item.shapeModel)) {
    const model = parseAsteroidModel(modelBytes.get(comet.id)!);
    assert.ok(model.positions.length > 0, comet.id);
    assert.ok(model.indices.length > 0, comet.id);
    if (comet.id === 'tempel-1' || comet.id === 'hartley-2') {
      for (let n = 0; n < model.indices.length; n += 3) {
        const u = [...model.indices.subarray(n, n + 3)].map(
          (i) => model.uvs[i * 2],
        );
        assert.ok(
          Math.max(...u) - Math.min(...u) <= 0.5,
          `${comet.id}: texture seam`,
        );
      }
    }
  }
  let nucleusDisposed = false;
  system.nucleus.geometry.addEventListener('dispose', () => {
    nucleusDisposed = true;
  });
  system.dispose();
  assert.equal(nucleusDisposed, true, 'dispose releases the active nucleus');
  assert.equal(scene.getObjectByName('comet-system'), undefined);
});

void test('comet scene preserves the absolute date across selections and keeps its tail antisolar', () => {
  const original = globalThis.document;
  const label = {
    className: '',
    setAttribute() {},
    style: { display: '' },
    textContent: '',
  };
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => label },
  });
  try {
    const scene = new THREE.Scene();
    const system = createCometSystem(scene, {
      appendChild() {},
    } as unknown as HTMLElement);
    const peri = (cometPerihelion(comets[0], 0) - J2000_MS) / DAY_MS;
    system.update('halley', peri, true);
    const initial = system.position.clone();
    const group = scene.getObjectByName('comet-system')!;
    assert.equal(
      group.children.filter((c) => isOrbitLine(c) && c.visible).length,
      1,
    );
    const tail = scene.getObjectByName('ion-tail')!;
    const atmosphere = scene.getObjectByName('comet-atmosphere')!;
    assert.ok(atmosphere.visible);
    const direction = new THREE.Vector3(0, 1, 0).applyQuaternion(
      tail.getWorldQuaternion(new THREE.Quaternion()),
    );
    assert.ok(direction.dot(initial.clone().normalize()) > 0.99999);
    system.update('halley', peri + 100, false);
    assert.ok(system.position.distanceTo(initial) > 0.1);
    assert.equal(
      group.children.filter((c) => isOrbitLine(c) && c.visible).length,
      0,
    );
    system.update('encke', peri + 100, true);
    system.update('halley', peri, true);
    assert.ok(system.position.distanceTo(initial) < 1e-10);
    system.update('halley', peri + cometElements(comets[0]).period / 2, true);
    assert.equal(atmosphere.visible, false);
    system.update(null, peri, true);
    system.project(new THREE.PerspectiveCamera(), 1000, 500, true);
    assert.equal(group.visible, false);
    assert.equal(label.style.display, 'none');
  } finally {
    if (original)
      Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: original,
      });
    else Reflect.deleteProperty(globalThis, 'document');
  }
  assert.equal(cometActivity(10), 0);
  assert.equal(cometActivity(0.3), 1);
});
