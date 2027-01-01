import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import sharp from 'sharp/lib/index.js';
import { Body, DefineStar, GeoVector } from 'astronomy-engine';
import { createStarField } from '../components/star-field';
import { createSceneLabelOcclusion } from '../components/scene-label';
import { sceneDirection } from '../lib/ephemeris';
import { constellationNames } from '../lib/constellations';
import { matchNamedStars, namedStar } from '../lib/named-stars';
import { matchPolarisGuide, polarisPointerArc } from '../lib/polaris-guide';
import { horizonFrame } from '../lib/ground-sky';
import { DAY_MS, J2000_MS } from '../lib/simulation-time';
import {
  encodeStarCatalog,
  figureAnchor,
  galacticBasis,
  panoramaOrientation,
  panoramaPixel,
  parseConstellationFigures,
  parseStarCatalog,
  sceneBasis,
  starColor,
  starPointSize,
  starTemperature,
  type StarCatalog,
} from '../lib/star-catalog';

const degree = Math.PI / 180;
function loadCatalog() {
  const file = readFileSync('public/sky/bright-stars.bin');
  return parseStarCatalog(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
  );
}
function loadFigures(catalog: StarCatalog) {
  return parseConstellationFigures(
    JSON.parse(readFileSync('public/sky/constellations.json', 'utf8')),
    catalog.magnitudes.length,
  );
}
function direction(catalog: StarCatalog, index: number) {
  return new THREE.Vector3(
    catalog.positions[index * 3],
    catalog.positions[index * 3 + 1],
    catalog.positions[index * 3 + 2],
  );
}
/** Angle between two unit vectors, in degrees. */
function separation(a: THREE.Vector3, b: THREE.Vector3) {
  return (Math.acos(Math.min(1, Math.max(-1, a.dot(b)))) * 180) / Math.PI;
}

void test('constellation labels disappear behind a rendered body and return on clear sky', async (t) => {
  const labels: HTMLElement[] = [];
  const previousDocument = Object.getOwnPropertyDescriptor(
    globalThis,
    'document',
  );
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => ({
        style: {},
        setAttribute: () => {},
        appendChild: () => {},
        classList: { toggle: () => {} },
        remove: () => {},
      }),
    },
  });
  t.after(() => {
    if (previousDocument)
      Object.defineProperty(globalThis, 'document', previousDocument);
    else Reflect.deleteProperty(globalThis, 'document');
  });
  t.mock.method(globalThis, 'fetch', async (path: string) => {
    const data = readFileSync(`public${path}`);
    return new Response(data);
  });
  const scene = new THREE.Scene();
  const field = createStarField(
    scene,
    {
      appendChild: (label: HTMLElement) => {
        if (label.className === 'constellation-label') labels.push(label);
      },
    } as unknown as HTMLElement,
    (message) => assert.fail(message),
  );
  t.after(() => field.dispose());
  field.update(1, { stars: true, figures: true, galaxy: false, years: 0 });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(labels.length, 89);

  const catalog = loadCatalog();
  const positions = new Float32Array(catalog.positions.length);
  for (let i = 0; i < positions.length; i += 3)
    positions.set(
      sceneDirection(
        catalog.positions[i],
        catalog.positions[i + 1],
        catalog.positions[i + 2],
      ),
      i,
    );
  const anchor = figureAnchor(
    positions,
    loadFigures(catalog).constellations[0].lines,
    new THREE.Vector3(0, 1, 0),
  );
  const camera = new THREE.PerspectiveCamera(50, 2, 0.1, 20000);
  camera.position.set(-180, 62, 940);
  camera.lookAt(camera.position.clone().add(anchor));
  camera.updateMatrixWorld();
  const body = new THREE.Mesh(new THREE.SphereGeometry(2));
  body.position.copy(camera.position).addScaledVector(anchor, 10);
  scene.add(body);
  const occlusion = createSceneLabelOcclusion(new Map([['earth', body]]));
  occlusion.update(camera);
  field.project(camera, 1000, 500, true);
  assert.equal(labels[0].style.display, 'block', 'the anchor is on screen');
  field.project(camera, 1000, 500, true, occlusion.isDirectionOccluded);
  assert.equal(
    labels[0].style.display,
    'none',
    'Earth blocks the background name',
  );
  body.position.copy(camera.position).addScaledVector(anchor, -10);
  occlusion.update(camera);
  field.project(camera, 1000, 500, true, occlusion.isDirectionOccluded);
  assert.equal(
    labels[0].style.display,
    'block',
    'the name returns when unblocked',
  );
  field.project(camera, 1000, 500, false, occlusion.isDirectionOccluded);
  assert.equal(labels[0].style.display, 'none', 'respect the labels toggle');
  body.geometry.dispose();
});

void test('named star picks use the rendered motion, respect occlusion and work without labels', async (t) => {
  const document = {
    createElement: () => ({
      style: {},
      setAttribute: () => {},
      appendChild: () => {},
      classList: { toggle: () => {} },
      remove: () => {},
    }),
  };
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { value: document, configurable: true });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else Reflect.deleteProperty(globalThis, 'document');
  });
  t.mock.method(globalThis, 'fetch', async (path: string) =>
    new Response(readFileSync(`public${path}`)),
  );
  const field = createStarField(
    new THREE.Scene(),
    { appendChild: () => {} } as unknown as HTMLElement,
    (message) => assert.fail(message),
    () => {},
  );
  t.after(() => field.dispose());
  const options = { stars: true, figures: false, galaxy: false, ground: true, years: 200 };
  field.update(2, options);
  await new Promise((resolve) => setImmediate(resolve));
  field.update(2, options);
  const catalog = loadCatalog();
  const sirius = namedStar('sirius')!;
  const { offset } = matchNamedStars(catalog).find(({ star }) => star === sirius)!;
  const [x, y, z] = [0, 1, 2].map((axis) =>
    catalog.positions[offset + axis] + catalog.motions[offset + axis] * options.years,
  );
  const camera = new THREE.PerspectiveCamera(0.5, 2, 0.1, 20000);
  camera.lookAt(new THREE.Vector3(...sceneDirection(x, y, z)));
  camera.updateMatrixWorld();
  field.projectNamedStars(camera, 1000, 500, false, () => false);
  assert.equal(field.pickNamedStar(500, 250), sirius);
  assert.equal(field.pickNamedStar(515, 250), undefined);
  field.projectNamedStars(camera, 1000, 500, true, () => true);
  assert.equal(field.pickNamedStar(500, 250), undefined);
  field.projectNamedStars(camera, 1000, 500, true, () => false);
  field.update(2, { ...options, ground: false });
  assert.equal(field.pickNamedStar(500, 250), undefined);
  field.update(2, { ...options, stars: false });
  field.projectNamedStars(camera, 1000, 500, true, () => false);
  assert.equal(field.pickNamedStar(500, 250), undefined);
});

void test('the Polaris guide resolves catalog records independently of their order', () => {
  const catalog = loadCatalog();
  const matches = matchPolarisGuide(catalog);
  assert.deepEqual(matches.map(({ star }) => star.hr), [4295, 4301, 424]);
  const reordered: StarCatalog = {
    positions: new Float32Array(9),
    motions: new Float32Array(9),
    magnitudes: new Float32Array(3),
    colorIndices: new Float32Array(3),
  };
  matches.forEach(({ offset }, index) => {
    reordered.positions.set(catalog.positions.subarray(offset, offset + 3), (2 - index) * 3);
    reordered.motions.set(catalog.motions.subarray(offset, offset + 3), (2 - index) * 3);
  });
  assert.deepEqual(matchPolarisGuide(reordered).map(({ offset }) => offset), [6, 3, 0]);
  reordered.positions.fill(0, 3, 6);
  assert.deepEqual(matchPolarisGuide(reordered), []);

  const [merak, dubhe, polaris] = matches.map(({ offset }) => direction(catalog, offset / 3));
  const { axis, separation: gap, extension } = polarisPointerArc(merak, dubhe, polaris);
  assert.ok(Math.abs(gap / degree - 5.37) < 0.02);
  assert.ok(Math.abs(extension / gap - 5.34) < 0.02);
  assert.ok(merak.clone().applyAxisAngle(axis, gap).angleTo(dubhe) < 1e-6);
  const end = dubhe.clone().applyAxisAngle(axis, extension);
  assert.ok(Math.abs(end.angleTo(polaris) / degree - 1.92) < 0.02);
});

void test('Polaris guide follows the ground frame and clears on close', async (t) => {
  class Element {
    className = '';
    children: Element[] = [];
    style = { display: '', transform: '' };
    hidden = false;
    classList = { toggle: () => {} };
    setAttribute() {}
    remove() {}
    appendChild(child: Element) { this.children.push(child); }
  }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => new Element() },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else Reflect.deleteProperty(globalThis, 'document');
  });
  t.mock.method(globalThis, 'fetch', async (path: string) => new Response(readFileSync(`public${path}`)));
  const scene = new THREE.Scene();
  const layer = new Element();
  const statuses: unknown[] = [];
  const field = createStarField(
    scene,
    layer as unknown as HTMLElement,
    (message) => assert.fail(message),
    undefined,
    (status) => statuses.push(status),
  );
  t.after(() => field.dispose());
  const options = { stars: false, figures: false, galaxy: false, ground: true, polarisGuide: true, years: 26 };
  field.update(1, options);
  await new Promise((resolve) => setImmediate(resolve));
  const markers = layer.children.find((child) => child.className === 'polaris-guide-markers')!;
  const camera = new THREE.PerspectiveCamera(70, 2, 0.1, 20000);
  const site = { latitude: 0, longitude: 0, height: 0, utcOffset: 0 };
  const date = (hour: number) => (Date.UTC(2026, 2, 20, hour) - J2000_MS) / DAY_MS;
  const clear = () => false;
  function project(hour: number, latitude: number, azimuth = 0) {
    const frame = horizonFrame(date(hour), { ...site, latitude });
    camera.quaternion.copy(frame.rotation).multiply(
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), azimuth),
    );
    camera.updateMatrixWorld();
    field.projectPolarisGuide(camera, 1000, 500, frame.up, options.years, clear);
  }

  project(4, 0);
  assert.deepEqual(statuses.at(-1), ['inFrame', 'inFrame', 'belowHorizon']);
  assert.equal(field.polarisDirections().length, 2);
  const lines = scene.getObjectsByProperty('isLineSegments', true).find(
    (object) => (object as THREE.LineSegments).material instanceof THREE.LineBasicMaterial,
  ) as THREE.LineSegments;
  assert.ok(lines.visible);
  const vertices = lines.geometry.getAttribute('position');
  for (let index = 0; index < lines.geometry.drawRange.count; index++) {
    assert.ok(new THREE.Vector3().fromBufferAttribute(vertices, index)
      .dot(horizonFrame(date(4), site).up) > -0.001);
  }
  project(12, 0);
  assert.deepEqual(statuses.at(-1), ['belowHorizon', 'belowHorizon', 'inFrame']);
  project(4, 0, Math.PI);
  assert.deepEqual(statuses.at(-1), ['outOfFrame', 'outOfFrame', 'belowHorizon']);
  project(4, -55);
  assert.deepEqual(statuses.at(-1), ['belowHorizon', 'belowHorizon', 'belowHorizon']);
  assert.equal(field.polarisDirections().length, 0);
  assert.equal(lines.visible, false);

  field.update(1, { ...options, polarisGuide: false });
  assert.equal(markers.hidden, true);
  assert.equal(lines.visible, false);
  assert.equal(field.polarisDirections().length, 0);
});

void test('the shipped catalog holds the published bright stars in EQJ', () => {
  const catalog = loadCatalog();
  assert.equal(catalog.magnitudes.length, 9096);
  // Brightest first, so a magnitude limit is a prefix of the table.
  for (let index = 1; index < catalog.magnitudes.length; index++)
    assert.ok(catalog.magnitudes[index] >= catalog.magnitudes[index - 1]);
  assert.ok(Math.abs(catalog.magnitudes[0] + 1.46) < 0.005);
  // Right ascension, declination and distance as the Bright Star Catalogue
  // and Hipparcos publish them; the reference vector is Astronomy Engine's.
  const published = [
    { name: 'Sirius', index: 0, ra: 6 + 45 / 60 + 8.9 / 3600, dec: -16.7161 },
    { name: 'Canopus', index: 1, ra: 6 + 23 / 60 + 57.1 / 3600, dec: -52.6958 },
    { name: 'Vega', index: 4, ra: 18 + 36 / 60 + 56.3 / 3600, dec: 38.7836 },
  ];
  for (const star of published) {
    DefineStar(Body.Star1, star.ra, star.dec, 100);
    const reference = GeoVector(
      Body.Star1,
      new Date(Date.UTC(2000, 0, 1)),
      false,
    );
    const expected = new THREE.Vector3(
      reference.x,
      reference.y,
      reference.z,
    ).normalize();
    assert.ok(
      separation(direction(catalog, star.index), expected) < 0.01,
      star.name,
    );
  }
});

void test('catalog encoding survives a round trip within its stated precision', () => {
  const source: StarCatalog = {
    positions: new Float32Array([1, 0, 0, 0, 0, -1]),
    motions: new Float32Array([0, 3.4e-5, 0, -1.2e-6, 0, 0]),
    magnitudes: new Float32Array([-1.46, 7.96]),
    colorIndices: new Float32Array([-0.33, 2.06]),
  };
  const parsed = parseStarCatalog(encodeStarCatalog(source));
  assert.deepEqual([...parsed.positions], [...source.positions]);
  assert.deepEqual([...parsed.magnitudes], [...source.magnitudes]);
  for (let index = 0; index < source.motions.length; index++)
    assert.ok(Math.abs(parsed.motions[index] - source.motions[index]) <= 5e-9);
  for (let index = 0; index < source.colorIndices.length; index++)
    assert.ok(
      Math.abs(parsed.colorIndices[index] - source.colorIndices[index]) <= 5e-4,
    );
  const truncated = encodeStarCatalog(source).slice(0, 20);
  assert.throws(() => parseStarCatalog(truncated), /truncated/);
});

void test('scene axes place the stars on the J2000 ecliptic the scene renders in', () => {
  // The celestial pole sits one obliquity away from the ecliptic pole, and
  // the vernal equinox is shared by both frames.
  const pole = new THREE.Vector3(...sceneDirection(0, 0, 1));
  assert.ok(Math.abs(Math.asin(pole.y) / degree - (90 - 23.4393)) < 0.01);
  const equinox = new THREE.Vector3(...sceneDirection(1, 0, 0));
  assert.ok(Math.abs(equinox.y) < 1e-9);
  assert.ok(Math.abs(equinox.x - 1) < 1e-9);
  // A catalogued star close to the ecliptic keeps its published latitude
  // once the same rotation the planets use has been applied to it.
  const catalog = loadCatalog();
  const eclipticLatitude = (index: number) => {
    const star = direction(catalog, index);
    return (
      Math.asin(
        new THREE.Vector3(...sceneDirection(star.x, star.y, star.z)).y,
      ) / degree
    );
  };
  // Regulus and Spica, the two brightest stars nearest the ecliptic.
  const regulus = catalog.magnitudes.findIndex(
    (magnitude) => Math.abs(magnitude - 1.35) < 0.005,
  );
  const spica = catalog.magnitudes.findIndex(
    (magnitude) => Math.abs(magnitude - 0.98) < 0.005,
  );
  assert.ok(Math.abs(eclipticLatitude(regulus) - 0.46) < 0.02, 'Regulus');
  assert.ok(Math.abs(eclipticLatitude(spica) + 2.06) < 0.02, 'Spica');
});

void test('proper motion carries a star across centuries without leaving the sphere', () => {
  const catalog = loadCatalog();
  let fastest = 0,
    index = 0;
  for (let i = 0; i < catalog.magnitudes.length; i++) {
    const speed = Math.hypot(
      catalog.motions[i * 3],
      catalog.motions[i * 3 + 1],
      catalog.motions[i * 3 + 2],
    );
    if (speed > fastest) {
      fastest = speed;
      index = i;
    }
  }
  // Groombridge 1830, the fastest star in the catalogue, moves 7.06"/yr.
  assert.ok(Math.abs((fastest / degree) * 3600 - 7.06) < 0.01);
  const start = direction(catalog, index);
  const motion = new THREE.Vector3(
    catalog.motions[index * 3],
    catalog.motions[index * 3 + 1],
    catalog.motions[index * 3 + 2],
  );
  const centuries = start.clone().addScaledVector(motion, 500);
  assert.ok(Math.abs(centuries.length() - 1) < 0.02);
  assert.ok(Math.abs(separation(start, centuries.normalize()) - 0.98) < 0.02);
  // A motion vector is a tangent, so it never pulls a star off the sphere.
  assert.ok(Math.abs(start.dot(motion)) < 1e-7);
});

void test('constellation figures join catalogued stars inside their own region', () => {
  const catalog = loadCatalog();
  const { constellations } = loadFigures(catalog);
  assert.equal(constellations.length, 89); // Serpens is drawn in two parts.
  assert.equal(
    new Set(constellations.map((figure) => figure.id)).size,
    Object.keys(constellationNames).length,
  );
  let segments = 0;
  for (const figure of constellations) {
    for (let index = 0; index < figure.lines.length; index += 2) {
      const from = direction(catalog, figure.lines[index]),
        to = direction(catalog, figure.lines[index + 1]);
      assert.notEqual(figure.lines[index], figure.lines[index + 1]);
      // A drawn line joins neighbouring stars of one figure, never two
      // stars on opposite sides of the sky.
      assert.ok(separation(from, to) < 45, `${figure.id} segment`);
      segments++;
    }
  }
  assert.ok(segments > 600);
  const orion = constellations.find((figure) => figure.id === 'Ori')!;
  const magnitudes = [...new Set(orion.lines)]
    .map((index) => catalog.magnitudes[index])
    .sort((a, b) => a - b);
  // Rigel and Betelgeuse anchor the figure; every drawn star is naked-eye.
  assert.ok(Math.abs(magnitudes[0] - 0.12) < 0.02);
  assert.ok(Math.abs(magnitudes[1] - 0.5) < 0.02);
  assert.ok(magnitudes[magnitudes.length - 1] < 5);
});

void test('every constellation the figures name has a translation key', () => {
  const catalog = loadCatalog();
  for (const figure of loadFigures(catalog).constellations)
    assert.ok(constellationNames[figure.id], figure.id);
});

void test('star colour and size follow the published magnitude and colour index', () => {
  // Hotter stars carry a lower B-V, and the drawn tint has to agree.
  assert.ok(starTemperature(-0.3) > 15000);
  assert.ok(starTemperature(1.6) < 4000);
  const [hotRed, , hotBlue] = starColor(-0.3);
  const [coolRed, , coolBlue] = starColor(1.6);
  assert.ok(hotBlue > hotRed);
  assert.ok(coolRed > coolBlue);
  // Every tint stays inside the displayable range and keeps some light.
  for (const index of [-0.4, 0, 0.6, 1.2, 2.2])
    for (const channel of starColor(index)) {
      assert.ok(channel > 0.2 && channel <= 1);
    }
  assert.ok(starPointSize(-1.46) > starPointSize(1));
  assert.ok(starPointSize(1) > starPointSize(6));
  // A star beyond the naked-eye limit still gets a drawable point.
  assert.ok(starPointSize(7.9) >= 1.5);
});

void test('the Milky Way panorama is turned to the frame it was photographed in', async () => {
  const orientation = panoramaOrientation();
  const toGalactic = new THREE.Matrix4()
    .multiplyMatrices(sceneBasis(), galacticBasis())
    .transpose();
  // Three.js writes equirectangular coordinates into its own sphere, so the
  // orientation is checked against those very vertices rather than against a
  // second copy of the mapping.
  const sphere = new THREE.SphereGeometry(1, 16, 8);
  const position = sphere.getAttribute('position'),
    uv = sphere.getAttribute('uv');
  const local = new THREE.Vector3(),
    galactic = new THREE.Vector3();
  for (let index = 0; index < position.count; index++) {
    local.fromBufferAttribute(position, index);
    if (Math.abs(local.y) > 0.999) continue; // The poles carry seam UVs.
    galactic.copy(local).applyQuaternion(orientation).applyMatrix4(toGalactic);
    const [column, row] = panoramaPixel(
      Math.atan2(galactic.y, galactic.x),
      Math.asin(galactic.z),
    );
    // An image row counts down from the texture's top, which is where the
    // renderer's flipped V coordinate starts.
    const expected = [uv.getX(index), 1 - uv.getY(index)];
    assert.ok(
      Math.abs(((column - expected[0] + 1.5) % 1) - 0.5) < 1e-4 &&
        Math.abs(row - expected[1]) < 1e-4,
      `vertex ${index}: ${column},${row} vs ${expected.join(',')}`,
    );
  }
  sphere.dispose();

  // The same mapping has to land on what the photograph actually shows.
  const { data, info } = await sharp('public/textures/2k_stars_milky_way.jpg')
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const brightness = (longitude: number, latitude: number) => {
    const [column, row] = panoramaPixel(longitude * degree, latitude * degree);
    const x = Math.round(column * info.width),
      y = Math.round(row * info.height);
    let total = 0,
      samples = 0;
    for (let dy = -8; dy <= 8; dy++)
      for (let dx = -8; dx <= 8; dx++) {
        const row = y + dy;
        if (row < 0 || row >= info.height) continue;
        total += data[row * info.width + ((x + dx + info.width) % info.width)];
        samples++;
      }
    return total / samples;
  };
  const empty = brightness(80, 35);
  assert.ok(brightness(0, 0) > 20 * empty, 'galactic centre');
  assert.ok(brightness(280.5, -32.9) > 6 * empty, 'Large Magellanic Cloud');
  assert.ok(brightness(302.8, -44.3) > 3 * empty, 'Small Magellanic Cloud');
});

void test('the sky is re-centred on the camera as it is drawn, not a frame late', () => {
  const scene = new THREE.Scene();
  const field = createStarField(
    scene,
    null as unknown as HTMLElement,
    () => {},
  );
  const sky = scene.children.find((child) => child.type === 'Group')!;
  const panorama = sky.children[0] as THREE.Mesh;
  const camera = new THREE.PerspectiveCamera();
  // Orbit damping moves the camera after every other update, so a centre
  // taken earlier in the frame swings the whole sky as the view is dragged.
  camera.position.set(-180, 62, 940);
  camera.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  panorama.onBeforeRender(
    null as never,
    scene,
    camera,
    null as never,
    null as never,
    null as never,
  );
  const centre = new THREE.Vector3().setFromMatrixPosition(
    panorama.matrixWorld,
  );
  assert.ok(centre.distanceTo(camera.position) < 1e-9);
  // Re-centring must not disturb the orientation the panorama was given.
  const turned = new THREE.Quaternion().setFromRotationMatrix(
    panorama.matrixWorld,
  );
  assert.ok(turned.angleTo(panoramaOrientation()) < 1e-6);
  field.dispose();
  assert.equal(scene.children.length, 0);
});

void test("a figure's name is written among its own stars, four tenths down", () => {
  const catalog = loadCatalog();
  const { constellations } = loadFigures(catalog);
  const up = new THREE.Vector3(0, 1, 0);
  // Anchors are read in scene axes, which is where the label is projected.
  const scene = new Float32Array(catalog.positions.length);
  for (let index = 0; index < catalog.positions.length; index += 3)
    scene.set(
      sceneDirection(
        catalog.positions[index],
        catalog.positions[index + 1],
        catalog.positions[index + 2],
      ),
      index,
    );
  const at = (index: number) =>
    new THREE.Vector3(
      scene[index * 3],
      scene[index * 3 + 1],
      scene[index * 3 + 2],
    );
  for (const figure of constellations) {
    const stars = [...new Set(figure.lines)].map(at);
    const anchor = figureAnchor(scene, figure.lines, up);
    const middle = stars
      .reduce((total, star) => total.add(star.clone()), new THREE.Vector3())
      .normalize();
    const vertical = up.clone().projectOnPlane(middle).normalize();
    const heights = stars.map((star) => star.dot(vertical));
    const top = Math.max(...heights),
      bottom = Math.min(...heights);
    // Four tenths down the figure's own height, in the frame the viewer
    // sees, and centred across its width.
    assert.ok(
      Math.abs((top - anchor.dot(vertical)) / (top - bottom) - 0.4) < 1e-6,
      `${figure.id} height`,
    );
    const across = vertical.clone().cross(middle).normalize();
    const widths = stars.map((star) => star.dot(across));
    const centre = (Math.min(...widths) + Math.max(...widths)) / 2;
    assert.ok(
      Math.abs(anchor.dot(across) - centre) < 1e-6,
      `${figure.id} width`,
    );
    // Close to a star of the figure: a sprawling shape such as Ophiuchus is
    // mostly empty in the middle, so how close scales with how large it is.
    const extent = Math.max(...stars.map((star) => separation(star, middle)));
    assert.ok(
      Math.min(...stars.map((star) => separation(anchor, star))) <=
        Math.max(7, extent * 0.5),
      `${figure.id} is adrift`,
    );
  }
});

void test("the name is placed by the figure's own height and width", () => {
  const corner = (x: number, y: number) =>
    new THREE.Vector3(
      Math.sin(x * degree),
      Math.sin(y * degree),
      1,
    ).normalize();
  // A tall triangle leaning to one side: the name follows the figure's own
  // box rather than the middle of its stars.
  const shape = [corner(-8, -6), corner(2, -6), corner(-3, 10)];
  const positions = new Float32Array(shape.flatMap((star) => star.toArray()));
  const anchor = figureAnchor(
    positions,
    [0, 1, 1, 2, 2, 0],
    new THREE.Vector3(0, 1, 0),
  );
  const middle = shape
    .reduce((total, star) => total.add(star.clone()), new THREE.Vector3())
    .normalize();
  const vertical = new THREE.Vector3(0, 1, 0)
    .projectOnPlane(middle)
    .normalize();
  const across = vertical.clone().cross(middle).normalize();
  const heights = shape.map((star) => star.dot(vertical));
  const widths = shape.map((star) => star.dot(across));
  const top = Math.max(...heights);
  assert.ok(
    Math.abs(
      anchor.dot(vertical) - (top - (top - Math.min(...heights)) * 0.4),
    ) < 1e-7,
  );
  assert.ok(
    Math.abs(
      anchor.dot(across) - (Math.min(...widths) + Math.max(...widths)) / 2,
    ) < 1e-7,
  );
  assert.ok(anchor.dot(vertical) < top, 'below the topmost star');
  assert.ok(anchor.dot(vertical) > Math.min(...heights), 'above the lowest');
  // A figure standing on the up axis has no up of its own and keeps its
  // middle rather than being pushed to a pole.
  const overhead = figureAnchor(
    new Float32Array([0, 1, 0, 0.02, 0.9998, 0]),
    [0, 1],
    new THREE.Vector3(0, 1, 0),
  );
  assert.ok(overhead.angleTo(new THREE.Vector3(0, 1, 0)) < 0.02);
});
