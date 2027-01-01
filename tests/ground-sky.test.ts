import test from 'node:test';
import assert from 'node:assert/strict';
import { Body, Equator, Horizon, Observer } from 'astronomy-engine';
import { Vector3 } from 'three';
import * as THREE from 'three';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../lib/i18n/provider';
import { getMessages } from '../lib/i18n';
import GroundControls from '../components/ground-controls';
import {
  altitudeFromDirectionCosine,
  groundBodies,
  groundBodyDisplay,
  groundBodyVector,
  groundVectorDirection,
  groundViewDirection,
  horizonFrame,
  solarTwilight,
  twilightStage,
} from '../lib/ground-sky';
import {
  DeviceAttitudeTracker,
  requestOrientationPermission,
} from '../lib/device-attitude';
import { DAY_MS, J2000_MS } from '../lib/simulation-time';
import { astroBodies } from '../lib/ephemeris';
import { createRun } from '../lib/sandbox/run';
import { forkScenario } from '../lib/sandbox/scenario';
import { sandboxGroundSnapshot } from '../lib/sandbox/ground-sky';

const deviceAttitude = (...args: Parameters<DeviceAttitudeTracker['read']>) =>
  new DeviceAttitudeTracker().read(...args);
const radians = Math.PI / 180;
const site = {
  latitude: 39.9042,
  longitude: 116.4074,
  height: 45,
  utcOffset: 8,
};
const days = (Date.parse('2026-09-22T13:00:00Z') - J2000_MS) / DAY_MS;
const close = (a: number, b: number, tolerance = 1e-7) =>
  assert.ok(Math.abs(a - b) < tolerance, `${a} ≠ ${b}`);

void test('solar altitude remains finite at rounding drift beyond the unit interval', () => {
  close(altitudeFromDirectionCosine(1 + Number.EPSILON), 90);
  close(altitudeFromDirectionCosine(-1 - Number.EPSILON), -90);
});

void test('solar twilight uses unrefracted centre altitude and exact stage boundaries', () => {
  assert.deepEqual([-18.01, -18, -12, -6, 0].map(twilightStage), [
    '太阳低于负十八度',
    '天文暮光',
    '航海暮光',
    '民用暮光',
    '太阳中心在地平线上方',
  ]);
  for (const location of [
    site,
    { ...site, latitude: -33.86, longitude: 151.21 },
  ]) {
    for (const instant of [
      '2026-03-20T12:00:00Z',
      '2026-03-20T00:00:00Z',
      '2026-06-21T12:00:00Z',
    ]) {
      const day = (Date.parse(instant) - J2000_MS) / DAY_MS;
      const equator = Equator(
        Body.Sun,
        day,
        new Observer(location.latitude, location.longitude, location.height),
        true,
        true,
      );
      const expected = Horizon(
        day,
        new Observer(location.latitude, location.longitude, location.height),
        equator.ra,
        equator.dec,
      );
      close(solarTwilight(day, location).altitude, expected.altitude);
    }
  }
});

void test('ground panel shows ephemeris twilight but never substitutes it for sandbox sky', () => {
  const props: React.ComponentProps<typeof GroundControls> = {
    time: Date.parse('2026-03-20T12:00:00Z'),
    location: site,
    source: 'fallback' as const,
    onChange: () => {},
    direction: { azimuth: 42, altitude: 17 },
    sensor: {
      enabled: false,
      attitude: { current: null },
      status: '关闭朝向感应',
      start: async () => {},
      stop: () => {},
      correction: 0,
      setCorrection: () => {},
    } satisfies Parameters<typeof GroundControls>[0]['sensor'],
    live: false,
    nightVision: false,
    onNightVisionChange: () => {},
    onPointAt: () => {},
    polarisGuide: true,
    polarisStatus: ['inFrame', 'outOfFrame', 'belowHorizon'],
    onPolarisGuideChange: () => {},
    onCenterPolarisGuide: () => {},
  };
  const render = (sandbox: boolean) =>
    renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: 'en', initialMessages: getMessages('en') },
        createElement(GroundControls, { ...props, sandbox }),
      ),
    );
  const real = render(false);
  assert.match(real, /aria-label="Dim red mode"[^>]*aria-pressed="false"/);
  assert.match(real, /Sun centre altitude/);
  assert.match(
    real,
    /aria-expanded="true"[^>]*>Find Polaris from the Big Dipper/,
  );
  assert.match(real, /Merak<\/strong> · In frame/);
  assert.match(real, /Dubhe<\/strong> · Outside the frame/);
  assert.match(real, /Polaris<\/strong> · Currently below the horizon/);
  assert.match(real, /<label[^>]*>Find a body<\/label>/);
  assert.match(real, /<button[^>]*disabled[^>]*>Point at target<\/button>/);
  assert.deepEqual(
    [...real.matchAll(/<option value="([^"]+)"/g)].map((match) => match[1]),
    groundBodies.map((body) => body.id),
  );
  assert.match(real, /Azimuth 42°/);
  assert.match(real, /Local horizon/);
  assert.match(
    real,
    /<section class="ground-guide-legend" aria-label="Sky reference lines"/,
  );
  assert.match(real, /Ecliptic reference line/);
  assert.match(real, /fixed J2000 ecliptic reference plane/);
  assert.match(real, /Unrefracted geometric altitude/);
  const sandbox = render(true);
  assert.doesNotMatch(
    sandbox,
    /Sun centre altitude|Find a body|Find Polaris from the Big Dipper/,
  );
  assert.match(sandbox, /Real solar twilight is unavailable/);
});

void test('ground view heading wraps north and remains finite near zenith', () => {
  const pose = (azimuth: number, altitude: number) =>
    new THREE.Quaternion().setFromEuler(
      new THREE.Euler(altitude * radians, -azimuth * radians, 0, 'YXZ'),
    );
  close(groundViewDirection(pose(359, 20)).azimuth, 359);
  close(groundViewDirection(pose(361, 20)).azimuth, 1);
  close(groundViewDirection(pose(45, 89)).altitude, 89);
  for (const azimuth of [0, 45, 180, 270, 359])
    for (const altitude of [-89, -35, 0, 35, 89]) {
      const attitude = pose(azimuth, altitude);
      const forward = new Vector3(0, 0, -1).applyQuaternion(attitude);
      const actual = groundViewDirection(attitude);
      const expectedAzimuth =
        ((Math.atan2(forward.x, -forward.z) * 180) / Math.PI + 360) % 360;
      close(actual.azimuth, expectedAzimuth);
      close(actual.altitude, (Math.asin(forward.y) * 180) / Math.PI);
    }
});

void test('ground planets and Moon match independent equatorial-of-date horizon calculations worldwide', () => {
  for (const location of [
    site,
    { ...site, latitude: -33.86, longitude: 151.21 },
    { ...site, latitude: 89.9, longitude: -179.9 },
    { ...site, latitude: 0, longitude: 0 },
  ])
    for (const day of [days, 0, -100000, 70000]) {
      const frame = horizonFrame(day, location);
      close(frame.east.dot(frame.up), 0);
      close(frame.east.clone().cross(frame.up).dot(frame.south), 1);
      for (const body of groundBodies) {
        const vector = groundBodyVector(body.id, day, location).normalize();
        const equatorial = Equator(
          astroBodies[body.id] ?? Body.Moon,
          day,
          new Observer(location.latitude, location.longitude, location.height),
          true,
          true,
        );
        const horizon = Horizon(
          day,
          new Observer(location.latitude, location.longitude, location.height),
          equatorial.ra,
          equatorial.dec,
        );
        const direction = groundVectorDirection(vector, frame);
        close(direction.altitude, horizon.altitude);
        assert.equal(direction.belowHorizon, horizon.altitude < 0);
        const { azimuth } = direction;
        close(Math.sin(azimuth * radians), Math.sin(horizon.azimuth * radians));
        close(Math.cos(azimuth * radians), Math.cos(horizon.azimuth * radians));
      }
    }
});

void test('size and distance toggles preserve topocentric directions; true size preserves angular diameters', () => {
  for (const body of groundBodies) {
    const vector = groundBodyVector(body.id, days, site);
    const real = groundBodyDisplay(body.id, vector, 'distance', true);
    const compressed = groundBodyDisplay(body.id, vector, 'illustrated', true);
    close(
      real.radius / real.position.length(),
      compressed.radius / compressed.position.length(),
    );
    for (const scale of ['distance', 'illustrated'] as const)
      for (const realSizes of [true, false]) {
        const display = groundBodyDisplay(body.id, vector, scale, realSizes);
        close(
          display.position
            .clone()
            .normalize()
            .distanceTo(vector.clone().normalize()),
          0,
        );
        if (!realSizes)
          assert.ok(
            display.radius / display.position.length() >=
              (real.radius / real.position.length()) * 9.99,
          );
      }
    if (body.id === 'sun' || body.id === 'moon-moon') {
      const diameter =
        (2 * Math.asin(real.radius / real.position.length())) / radians;
      assert.ok(diameter > 0.45 && diameter < 0.6, `${body.id}: ${diameter}`);
    }
  }
});

void test('ground view keeps the horizon straight and corrects off-axis body shape', () => {
  const width = 1280,
    height = 720,
    theta = Math.PI / 4,
    azimuth = Math.PI / 5,
    radius = 2e-3;
  const center = new Vector3(
    Math.sin(theta) * Math.cos(azimuth),
    Math.sin(theta) * Math.sin(azimuth),
    -Math.cos(theta),
  );
  const radial = new Vector3(
    Math.cos(theta) * Math.cos(azimuth),
    Math.cos(theta) * Math.sin(azimuth),
    Math.sin(theta),
  );
  const vertical = new Vector3(-Math.sin(azimuth), Math.cos(azimuth), 0);
  const camera = new THREE.PerspectiveCamera(70, width / height, 0.1, 1000);
  camera.updateMatrixWorld(true);
  const centerNdc = center.clone().multiplyScalar(100).project(camera);
  const projectionScale = new Vector3(
    camera.projectionMatrix.elements[0],
    camera.projectionMatrix.elements[5],
    1,
  );
  const centerScreen = new Vector3(
    centerNdc.x / projectionScale.x,
    centerNdc.y / projectionScale.y,
    0,
  );
  const radialAxis = centerScreen.clone().normalize();
  const viewCosine = Math.cos(theta);
  const screenPoint = (tangent: Vector3, sign: number, correct: boolean) => {
    const point = center
      .clone()
      .multiplyScalar(Math.cos(radius))
      .addScaledVector(tangent, sign * Math.sin(radius))
      .multiplyScalar(100)
      .project(camera);
    if (correct) {
      const pointScreen = new Vector3(
        point.x / projectionScale.x,
        point.y / projectionScale.y,
        0,
      );
      const offset = pointScreen.clone().sub(centerScreen);
      const radialOffset = offset.dot(radialAxis);
      pointScreen.addScaledVector(radialAxis, radialOffset * (viewCosine - 1));
      point.x = pointScreen.x * projectionScale.x;
      point.y = pointScreen.y * projectionScale.y;
    }
    return new Vector3((point.x * width) / 2, (point.y * height) / 2, 0);
  };
  const screenChord = (tangent: Vector3, correct: boolean) => {
    const point = (sign: number) => screenPoint(tangent, sign, correct);
    return point(-1).distanceTo(point(1));
  };
  const perspectiveRatio =
    screenChord(radial, false) / screenChord(vertical, false);
  const correctedRatio =
    screenChord(radial, true) / screenChord(vertical, true);
  assert.ok(perspectiveRatio > 1.3, `${perspectiveRatio}`);
  assert.ok(Math.abs(correctedRatio - 1) < 1e-4, `${correctedRatio}`);

  const horizonYs = [-70, -35, 0, 35, 70].map(
    (azimuth) =>
      new Vector3(Math.sin(azimuth * radians), 0, -Math.cos(azimuth * radians))
        .multiplyScalar(100)
        .project(camera).y,
  );
  assert.ok(Math.max(...horizonYs) - Math.min(...horizonYs) < 1e-10);
});

void test('Moon includes the observer parallax instead of using a geocentric sky', () => {
  const opposite = {
    ...site,
    latitude: -site.latitude,
    longitude: site.longitude - 180,
  };
  const difference =
    groundBodyVector('moon-moon', days, site).angleTo(
      groundBodyVector('moon-moon', days, opposite),
    ) / radians;
  assert.ok(difference > 0.1 && difference < 2);
});

void test('device attitude follows north/east/up and landscape changes roll, not the sightline', () => {
  const reading = { alpha: 0, beta: 90, gamma: 0, absolute: true };
  const forward = (q: ReturnType<typeof deviceAttitude>) =>
    new Vector3(0, 0, -1).applyQuaternion(q!);
  close(
    forward(deviceAttitude(reading, 0)).distanceTo(new Vector3(0, 0, -1)),
    0,
  );
  close(
    forward(deviceAttitude({ ...reading, alpha: 270 }, 0)).distanceTo(
      new Vector3(1, 0, 0),
    ),
    0,
  );
  close(
    forward(deviceAttitude({ ...reading, beta: 180 }, 0)).distanceTo(
      new Vector3(0, 1, 0),
    ),
    0,
  );
  for (const screen of [-90, 90, 180]) {
    const tilted = { ...reading, beta: 63, gamma: -21, alpha: 310 };
    close(
      forward(deviceAttitude(tilted, screen)).distanceTo(
        forward(deviceAttitude(tilted, 0)),
      ),
      0,
    );
  }
  close(
    forward(deviceAttitude(reading, 0, 0, 90)).distanceTo(new Vector3(1, 0, 0)),
    0,
  );
});

void test('relative, absent and uncalibrated compass readings never masquerade as absolute headings', () => {
  const reading = { alpha: 0, beta: 90, gamma: 0, absolute: true };
  assert.equal(deviceAttitude({ ...reading, alpha: null }, 0), null);
  assert.equal(deviceAttitude({ ...reading, beta: NaN }, 0), null);
  assert.equal(deviceAttitude({ ...reading, absolute: false }, 0), null);
  assert.equal(
    deviceAttitude(
      { ...reading, webkitCompassHeading: 10, webkitCompassAccuracy: -1 },
      0,
    ),
    null,
  );
});

void test('orientation permission handles iOS grant/denial and unsupported or insecure browsers', async () => {
  let absoluteRequested = false;
  await requestOrientationPermission(
    {
      requestPermission: async (absolute) => {
        absoluteRequested = !!absolute;
        return 'granted';
      },
    },
    true,
  );
  assert.ok(absoluteRequested);
  await requestOrientationPermission({}, true);
  await assert.rejects(requestOrientationPermission(undefined, true), /不支持/);
  await assert.rejects(requestOrientationPermission({}, false), /HTTPS/);
  await assert.rejects(
    requestOrientationPermission(
      { requestPermission: async () => 'denied' },
      true,
    ),
    /拒绝/,
  );
});

void test('ground renderer integrates camera attitude, target pointing, physical bodies, texture reuse, resize and teardown', async () => {
  const { createGroundSky } = await import('../components/ground-sky');
  const { translator } = await import('../lib/i18n');
  const elements: Array<{
    style: Record<string, string>;
    textContent: string;
    hidden: boolean;
  }> = [];
  const element = () => {
    const value = {
      style: {} as Record<string, string>,
      textContent: '',
      hidden: false,
      className: '',
      classList: { toggle() {} },
      appendChild() {},
      remove() {},
    };
    elements.push(value);
    return value;
  };
  const previousDocument = Object.getOwnPropertyDescriptor(
    globalThis,
    'document',
  );
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: element },
  });
  try {
    const canvas = Object.assign(new EventTarget(), {
      clientHeight: 720,
      setPointerCapture() {},
    }) as unknown as HTMLCanvasElement;
    const scene = new THREE.Scene();
    const texture = new THREE.Texture();
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(),
      new THREE.MeshStandardMaterial({ map: texture }),
    );
    let wakes = 0;
    const sky = createGroundSky(
      scene,
      element() as unknown as HTMLElement,
      canvas,
      new Map([['moon-moon', moon]]),
      () => wakes++,
    );
    assert.equal(scene.children[0].visible, false);
    sky.setActive(true);
    const update = (
      q: THREE.Quaternion | null,
      width = 1280,
      height = 720,
      scale: 'distance' | 'illustrated' = 'illustrated',
      real = false,
    ) =>
      sky.update(
        days,
        site,
        scale,
        real,
        q,
        width,
        height,
        true,
        translator('en'),
      );
    const q = deviceAttitude(
      { alpha: 270, beta: 110, gamma: 12, absolute: true },
      90,
    )!;
    update(q);
    const expected = horizonFrame(days, site).rotation.multiply(q);
    close(sky.camera.quaternion.angleTo(expected), 0);
    update(q, 390, 844, 'distance', true);
    close(sky.camera.quaternion.angleTo(expected), 0);
    close(sky.camera.aspect, 390 / 844);
    const meshes = scene.children[0].children.filter(
      (object) => object instanceof THREE.Mesh,
    );
    const groundMoon =
      meshes[groundBodies.findIndex((body) => body.id === 'moon-moon')];
    assert.equal((groundMoon.material as THREE.MeshBasicMaterial).map, texture);
    close(
      groundMoon.position
        .clone()
        .normalize()
        .distanceTo(groundBodyVector('moon-moon', days, site).normalize()),
      0,
    );
    const material = groundMoon.material as THREE.MeshBasicMaterial;
    const shader = {
      vertexShader: THREE.ShaderLib.basic.vertexShader,
      fragmentShader: THREE.ShaderLib.basic.fragmentShader,
      uniforms: {} as Record<string, { value: unknown }>,
    };
    material.onBeforeCompile(
      shader as Parameters<typeof material.onBeforeCompile>[0],
      {} as THREE.WebGLRenderer,
    );
    const light = shader.uniforms.groundSunDirection.value as THREE.Vector3;
    close(
      light.distanceTo(
        groundBodyVector('sun', days, site)
          .sub(groundBodyVector('moon-moon', days, site))
          .normalize(),
      ),
      0,
    );
    assert.match(
      shader.fragmentShader,
      /dot\(normalize\(groundNormal\), groundSunDirection\)/,
    );
    assert.match(
      shader.vertexShader,
      /groundBodyClipPosition\(mvPosition, gl_Position\)/,
    );
    assert.match(shader.vertexShader, /centerViewPosition/);
    const eclipseDay = (Date.parse('2025-03-14T06:59:00Z') - J2000_MS) / DAY_MS;
    sky.update(
      eclipseDay,
      site,
      'illustrated',
      false,
      null,
      1280,
      720,
      true,
      translator('en'),
    );
    assert.equal(shader.uniforms.eclipseEarthIndex.value, 0);
    assert.match(
      shader.fragmentShader,
      /outgoingLight \*= eclipseTransmission\(\)/,
    );
    const physicalSun = (
      shader.uniforms.eclipseSun.value as THREE.Vector3
    ).clone();
    sky.update(
      eclipseDay,
      site,
      'distance',
      true,
      null,
      1280,
      720,
      true,
      translator('en'),
    );
    assert.ok(
      physicalSun.distanceTo(
        shader.uniforms.eclipseSun.value as THREE.Vector3,
      ) < 1e-10,
    );
    sky.update(
      eclipseDay,
      site,
      'distance',
      true,
      null,
      1280,
      720,
      true,
      translator('en'),
      null,
      1 / 60,
      false,
    );
    assert.equal(shader.uniforms.eclipseEarthIndex.value, -1);
    assert.equal(shader.uniforms.eclipseCount.value, 0);
    update(q, 390, 844, 'distance', true);
    const guides = scene.children[0].children.filter((object) =>
      object.userData.id?.endsWith('-guide'),
    ) as THREE.LineSegments[];
    assert.deepEqual(
      guides.map((guide) => guide.userData.id),
      ['horizon-guide', 'ecliptic-guide'],
    );
    for (const guide of guides) {
      assert.equal(guide.renderOrder, -0.5);
      assert.equal((guide.material as THREE.Material).depthTest, false);
      assert.equal((guide.material as THREE.Material).depthWrite, false);
      const positions = guide.geometry.getAttribute('instanceStart');
      for (let index = 0; index < positions.count; index++)
        close(positions.getY(index), 0);
    }
    close(guides[0].quaternion.angleTo(horizonFrame(days, site).rotation), 0);
    close(guides[1].quaternion.angleTo(new THREE.Quaternion()), 0);
    const below = groundBodies.find(
      (body) =>
        groundBodyVector(body.id, days, site).dot(horizonFrame(days, site).up) <
        0,
    )!;
    assert.ok(below);
    const localDirection = groundBodyVector(below.id, days, site)
      .normalize()
      .applyQuaternion(horizonFrame(days, site).rotation.clone().invert());
    update(null);
    update(
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, -1),
        localDirection,
      ),
    );
    assert.equal(
      elements.find(
        (element) => element.textContent === translator('en')(below.name),
      )?.style.display,
      'block',
    );
    // Exercise the same sensor -> smoothed camera path used by playback.
    const tracker = new DeviceAttitudeTracker();
    const initial = tracker.read(
      { alpha: 0, beta: 60, gamma: 0, absolute: true },
      0,
    )!;
    update(null);
    update(initial);
    for (let sample = 1; sample <= 300; sample++) {
      const target = tracker.read(
        {
          alpha: sample * 0.2,
          beta: 60 + sample * 0.5,
          gamma: 10,
          absolute: true,
        },
        0,
      )!;
      const previous = sky.camera.quaternion.clone();
      update(target);
      assert.ok(previous.angleTo(sky.camera.quaternion) < 4 * radians);
      if (sample === 300) {
        for (let frame = 0; frame < 60; frame++) update(target);
        close(
          sky.camera.quaternion.angleTo(
            horizonFrame(days, site).rotation.multiply(target),
          ),
          0,
        );
      }
    }
    const before = sky.camera.getWorldDirection(new THREE.Vector3());
    update(null);
    close(
      sky.camera.getWorldDirection(new THREE.Vector3()).distanceTo(before),
      0,
    );
    update(initial);
    const later = days + 0.1;
    const updateLater = () =>
      sky.update(
        later,
        site,
        'illustrated',
        false,
        null,
        390,
        844,
        true,
        translator('en'),
      );
    const beforeAim = wakes;
    sky.pointAt('moon-moon');
    assert.equal(wakes, beforeAim + 1);
    updateLater();
    const aimed = sky.camera.getWorldDirection(new Vector3());
    close(
      aimed.distanceTo(groundBodyVector('moon-moon', later, site).normalize()),
      0,
    );
    const turn = new Event('keydown');
    Object.defineProperty(turn, 'key', { value: 'ArrowRight' });
    canvas.dispatchEvent(turn);
    updateLater();
    assert.ok(
      sky.camera.getWorldDirection(new Vector3()).angleTo(aimed) > 0.01,
    );
    const run = createRun(forkScenario(J2000_MS + days * DAY_MS));
    const sandboxUpdate = () =>
      sky.update(
        days,
        site,
        'illustrated',
        false,
        null,
        390,
        844,
        true,
        translator('en'),
        run,
      );
    sandboxUpdate();
    const drawnIds = () =>
      scene.children[0].children
        .map((object) => object.userData.id)
        .filter(Boolean);
    assert.ok(!drawnIds().includes('moon-moon'));
    for (let frame = 0; frame < 120; frame++) {
      const previous = sky.camera.quaternion.clone();
      run.advance(0.1 / 60);
      sandboxUpdate();
      assert.ok(
        previous.angleTo(sky.camera.quaternion) > 1e-6,
        `sandbox sky camera froze on frame ${frame}`,
      );
    }
    const paused = sky.camera.quaternion.clone();
    sandboxUpdate();
    close(paused.angleTo(sky.camera.quaternion), 0, 1e-7);
    const sunMesh = () =>
      scene.children[0].children.find(
        (object) => object.userData.id === 'sun',
      )!;
    close(
      sunMesh()
        .position.clone()
        .normalize()
        .distanceTo(
          sandboxGroundSnapshot(run, site)!
            .bodies[0].vector.clone()
            .normalize(),
        ),
      0,
    );
    run.apply({
      kind: 'add',
      body: {
        ...run.liveSpec('venus')!,
        id: 'visitor',
        sourceId: null,
        name: 'Visitor',
        position: [2, 0, 0],
      },
    });
    sandboxUpdate();
    assert.ok(drawnIds().includes('visitor'));
    assert.ok(elements.some((element) => element.textContent === 'Visitor'));
    const visitor = scene.children[0].children.find(
      (object) => object.userData.id === 'visitor',
    ) as THREE.Mesh;
    let disposed = false;
    (visitor.material as THREE.Material).addEventListener('dispose', () => {
      disposed = true;
    });
    run.apply({ kind: 'remove', id: 'visitor' });
    sandboxUpdate();
    assert.ok(!drawnIds().includes('visitor'));
    assert.ok(disposed);
    run.apply({ kind: 'remove', id: 'earth' });
    sandboxUpdate();
    assert.equal(scene.children[0].visible, false);
    update(null);
    assert.equal(scene.children[0].visible, true);
    assert.ok(drawnIds().includes('moon-moon'));
    const beforeInput = sky.camera.quaternion.clone();
    const beforeManualInput = wakes;
    canvas.dispatchEvent(
      Object.assign(new Event('keydown'), { key: 'ArrowRight' }),
    );
    assert.equal(wakes, beforeManualInput + 1);
    update(null);
    assert.ok(beforeInput.angleTo(sky.camera.quaternion) > 0.01);
    canvas.dispatchEvent(Object.assign(new Event('wheel'), { deltaY: 100 }));
    assert.equal(wakes, beforeManualInput + 2);
    canvas.dispatchEvent(
      Object.assign(new Event('pointerdown'), {
        pointerId: 1,
        clientX: 0,
        clientY: 0,
      }),
    );
    canvas.dispatchEvent(
      Object.assign(new Event('pointermove'), {
        pointerId: 1,
        clientX: 20,
        clientY: 0,
      }),
    );
    assert.equal(wakes, beforeManualInput + 3);
    sky.setActive(false);
    canvas.dispatchEvent(Object.assign(new Event('wheel'), { deltaY: 100 }));
    assert.equal(wakes, beforeManualInput + 3);
    assert.equal(scene.children[0].visible, false);
    sky.dispose();
    assert.equal(scene.children.length, 0);
    moon.geometry.dispose();
    moon.material.dispose();
    texture.dispose();
  } finally {
    if (previousDocument)
      Object.defineProperty(globalThis, 'document', previousDocument);
    else Reflect.deleteProperty(globalThis, 'document');
  }
});
