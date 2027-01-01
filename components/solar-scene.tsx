'use client';
import type { Locale } from '../lib/i18n/languages';
import { useI18n } from '../lib/i18n/provider';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { bodies, type RegionId, type ScaleMode } from '@/lib/solar';
import { planetPosition, bodyOrientation } from '@/lib/ephemeris';
import { cameraLimits, cameraNavigationChanged } from '@/lib/camera-navigation';
import {
  framePlanetEvent,
  type PlanetEventView,
} from '@/lib/planet-event-view';
import {
  DAY_MS,
  J2000_MS,
  JULIAN_YEAR_DAYS,
  advanceTime,
} from '@/lib/simulation-time';
import { comets } from '@/lib/comets';
import { asteroids } from '@/lib/asteroids';
import {
  createStructureFocus,
  oortRadii,
  regionDistance,
  regionLabel,
  regionOffset,
} from './structure-focus';
import { createAsteroidSystem } from './asteroid-system';
import {
  ASTEROID_BELT_DISTANCE_RADII,
  ASTEROID_BELT_ILLUSTRATED_RADII,
  ASTEROID_BELT_MAX_RADIUS,
  createAsteroidBelt,
} from './asteroid-belt';
import { createCometSystem } from './comet-system';
import { createMoonSystem } from './moon-system';
import { createSandboxSystem } from './sandbox-system';
import { orbitingMoons } from '@/lib/moon-orbits';
import {
  displayRadius,
  displaySystemExtent,
  outerStructures,
  outerStructureScale,
} from '@/lib/display-scale';
import {
  createTextureManager,
  deferredBodyMap,
  type RegisterOptions,
} from './texture-manager';
import {
  createTextureVisibility,
  type TextureVisibilityCandidate,
} from './texture-visibility';
import { registerPlanetSurface } from './planet-surface';
import { oblateScale } from '@/lib/planet-terrain';
import { createUranusRings } from './uranus-rings';
import { createSaturnRings } from './saturn-rings';
import { createEarthAtmosphere } from './earth-atmosphere';
import { createEclipseSystem } from './eclipse-system';
import { daysFromEpoch } from '@/lib/sandbox/scenario';
import type { SandboxView } from '@/lib/sandbox/view';
import { createSunEffects } from './sun-effects';
import { createObserverMarker, observerViewDirection } from './observer-marker';
import { createSceneLabel, createSceneLabelOcclusion } from './scene-label';
import { createStarField } from './star-field';
import type { PolarisGuideStatus } from '@/lib/polaris-guide';
import type { NamedStar } from '@/lib/named-stars';
import { createInteriorScene, type InteriorState } from './interior-scene';
import { createGroundSky } from './ground-sky';
import {
  appliedTextureWidth,
  type BodyTextureInfo,
  type TextureQuality,
} from '@/lib/texture-quality';
import type { SkyLocation } from '@/lib/sky-events';
import type { CameraPose } from '@/lib/share-view';
import type { EclipseProgressEvent } from '@/lib/eclipse-progress';
import { createEclipsePath } from './eclipse-path';
import {
  createOrbitLine,
  isOrbitLine,
  sampleClosedOrbit,
  setOrbitLinePoints,
  setOrbitLineWidth,
  type OrbitLine,
} from './orbit-line';
export type SceneState = {
  locale: Locale;
  speed: number;
  paused: boolean;
  orbits: boolean;
  orbitLineWidth: number;
  labels: boolean;
  belts: boolean;
  region: RegionId | null;
  scale: ScaleMode;
  selected: string | null;
  interior: InteriorState | null;
  view: number;
  reset: number;
  top: boolean;
  ground: boolean;
  polarisGuide: boolean;
  attitude: React.RefObject<THREE.Quaternion | null>;
  cometId: string | null;
  cometClose: boolean;
  epoch: number | null;
  textureQuality: TextureQuality;
  shadows: boolean;
  shadowGuides: boolean;
  eclipseView: boolean;
  planetEventView: PlanetEventView | null;
  activeEclipse: EclipseProgressEvent | null;
  galaxy: boolean;
  stars: boolean;
  constellations: boolean;
  solarActivity: boolean;
  cometTails: boolean;
  realSizes: boolean;
  realSurface: boolean;
  realTerrain: boolean;
  systemView: boolean;
  observerLocation: SkyLocation;
  observerView: SkyLocation | null;
  observerLocationReady: boolean;
  /** A shared pose to adopt instead of the next automatic framing. */
  cameraPose: CameraPose | null;
  /** An active what-if run, which takes over placement while it lasts. */
  sandbox: SandboxView | null;
};
export type SceneHandle = {
  /**
   * Reads the scene exactly as it is on screen. The drawing buffer is not
   * preserved, so the frame has to be drawn and read back in the same task.
   */
  capture: () => string | null;
  /** Where the camera sits now, relative to whatever it is framing. */
  pose: () => CameraPose;
  time: () => number;
  pointAtGroundBody: (id: string) => void;
  centerPolarisGuide: () => void;
};
export default function SolarScene({
  state,
  onSelect,
  onTime,
  onAssetStatus,
  onBodyTextureChange,
  onGroundDirection,
  onPolarisStatus,
  onSelectStar,
  sceneRef,
}: {
  state: SceneState;
  onSelect: (id: string) => void;
  onTime: (days: number) => void;
  onAssetStatus: (message: string) => void;
  onBodyTextureChange: (texture: BodyTextureInfo | null) => void;
  onGroundDirection?: (direction: {
    azimuth: number;
    altitude: number;
  }) => void;
  onPolarisStatus: (status: PolarisGuideStatus) => void;
  onSelectStar: (star: NamedStar) => void;
  sceneRef?: React.RefObject<SceneHandle | null>;
}) {
  const { t } = useI18n();
  const host = useRef<HTMLDivElement>(null),
    latest = useRef({
      state,
      onSelect,
      onTime,
      onAssetStatus,
      onBodyTextureChange,
      onGroundDirection,
      onPolarisStatus,
      onSelectStar,
      sceneRef,
      t,
    }),
    wakeScene = useRef<() => void>(() => {});
  const [error, setError] = useState('');
  useEffect(() => {
    latest.current = {
      state,
      onSelect,
      onTime,
      onAssetStatus,
      onBodyTextureChange,
      onGroundDirection,
      onPolarisStatus,
      onSelectStar,
      sceneRef,
      t,
    };
    // A change on the page is a change on screen, and the scene may be asleep.
    wakeScene.current();
  }, [
    state,
    onSelect,
    onTime,
    onAssetStatus,
    onBodyTextureChange,
    onGroundDirection,
    onPolarisStatus,
    onSelectStar,
    sceneRef,
    t,
  ]);
  useEffect(() => {
    const container = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        stencil: true,
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() =>
        setError(
          '当前浏览器无法启动 3D 显示。请启用硬件加速或换用支持 WebGL 2 的浏览器。天体百科仍可通过列表阅读。',
        ),
      );
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute(
      'aria-label',
      '太阳系三维场景，可拖动旋转、滚轮或双指缩放',
    );
    renderer.domElement.tabIndex = 0;
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(47, 1, 0.05, 20000);
    const spaceScene = new THREE.Scene();
    scene.add(spaceScene);
    camera.position.set(0, 115, 170);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 1;
    controls.maxDistance = 10000;
    controls.maxPolarAngle = Math.PI * 0.97;
    controls.enablePan = true;
    const ambient = new THREE.AmbientLight(0x8098c4, 0.65);
    const sunlight = new THREE.PointLight(0xffead0, 3.5, 0, 0);
    spaceScene.add(ambient, sunlight);
    const textureManager = createTextureManager(renderer, (message) =>
      latest.current.onAssetStatus(message),
    );
    let reportedTexture: BodyTextureInfo | null = null;
    const reportBodyTexture = (
      id: string | null,
      material?: THREE.Material | THREE.Material[],
    ) => {
      const width = id ? appliedTextureWidth(material) : null;
      if (id && width) {
        if (reportedTexture?.id === id && reportedTexture.width === width)
          return;
        reportedTexture = { id, width };
      } else {
        if (!reportedTexture) return;
        reportedTexture = null;
      }
      latest.current.onBodyTextureChange(reportedTexture);
    };
    const applyMap = (
      material: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial,
      name: string,
      options: RegisterOptions & { mapGain?: number } = {},
    ) =>
      textureManager.register(
        name,
        (texture) => {
          material.map = texture;
          if (options.mapGain !== undefined)
            material.color.setScalar(options.mapGain);
          material.needsUpdate = true;
        },
        options,
      );
    scene.background = new THREE.Color(0x020408);
    const roots = new Map<string, THREE.Group>(),
      meshes = new Map<string, THREE.Mesh>(),
      orbitLines = new Map<string, OrbitLine>(),
      labels = new Map<string, HTMLButtonElement>(),
      projectLabels = new Map<string, ReturnType<typeof createSceneLabel>>();
    const textureCandidates: TextureVisibilityCandidate[] = [];
    const planetSurfaces: ReturnType<typeof registerPlanetSurface>[] = [];
    let sunEffects: ReturnType<typeof createSunEffects> | null = null,
      uranusRings: ReturnType<typeof createUranusRings> | null = null,
      observerMarker: ReturnType<typeof createObserverMarker> | null = null,
      earthPivot: THREE.Group | null = null;
    const labelLayer = document.createElement('div');
    labelLayer.className = 'scene-labels';
    container.appendChild(labelLayer);
    // The sky owns the panorama as well as the catalogued stars, so the two
    // are turned by the same measured frame instead of by eye.
    const skyLabelLayer = document.createElement('div');
    skyLabelLayer.className = 'scene-labels';
    container.appendChild(skyLabelLayer);
    const starField = createStarField(
      scene,
      skyLabelLayer,
      (message) => latest.current.onAssetStatus(message),
      (star) => latest.current.onSelectStar(star),
      (status) => latest.current.onPolarisStatus(status),
    );
    textureManager.register('stars_milky_way', (texture) =>
      starField.setPanorama(texture),
    );
    // The moons, comets and asteroids all ride on real ephemerides, so a
    // sandbox run has nothing true to say about them. One container makes
    // them leave and come back together.
    const ephemerisOnly = new THREE.Group();
    spaceScene.add(ephemerisOnly);
    const cometSystem = createCometSystem(
      ephemerisOnly,
      labelLayer,
      (id) => latest.current.onSelect(id),
      () =>
        latest.current.onAssetStatus('部分彗星模型加载失败，暂用近似形状。'),
    );
    for (const comet of comets) {
      if (comet.texture)
        textureManager.register(
          comet.texture,
          (texture) => cometSystem.setTexture(comet, texture),
          {
            lazy: true,
            preload: false,
            retainOnNavigation: true,
            clear: () => cometSystem.setTexture(comet, null),
          },
        );
    }
    for (const body of bodies) {
      const root = new THREE.Group();
      spaceScene.add(root);
      roots.set(body.id, root);
      const pivot = new THREE.Group();
      pivot.rotation.z = (body.tilt * Math.PI) / 180;
      root.add(pivot);
      const material =
        body.id === 'sun'
          ? new THREE.MeshBasicMaterial({ color: 0xffe1ad })
          : new THREE.MeshStandardMaterial({
              roughness: 1,
            });
      const baseGeometry = new THREE.SphereGeometry(body.size, 96, 64);
      const mesh = new THREE.Mesh(baseGeometry, material);
      mesh.scale.copy(oblateScale(body.flattening));
      if (material instanceof THREE.MeshStandardMaterial)
        planetSurfaces.push(
          registerPlanetSurface(
            body,
            mesh as THREE.Mesh<
              THREE.BufferGeometry,
              THREE.MeshStandardMaterial
            >,
            textureManager,
          ),
        );
      else if (body.texture) applyMap(material, body.texture, { mapGain: 1 });
      mesh.userData.id = body.id;
      pivot.add(mesh);
      meshes.set(body.id, mesh);
      if (body.texture && body.id !== 'earth' && body.id !== 'sun')
        textureCandidates.push({ name: body.texture, mesh });
      if (body.id === 'sun') {
        sunEffects = createSunEffects(
          body.size,
          material as THREE.MeshBasicMaterial,
        );
        root.add(sunEffects.root);
      }
      if (body.id === 'saturn') {
        const rings = createSaturnRings(body, mesh, sunlight);
        textureManager.register(
          'saturn_ring_alpha',
          rings.setMap,
          deferredBodyMap('saturn_ring_alpha'),
        );
        textureCandidates.push({
          name: 'saturn_ring_alpha',
          mesh: rings.mesh,
          waitsForTexture: true,
        });
        pivot.add(rings.mesh);
      }
      if (body.id === 'uranus') {
        uranusRings = createUranusRings(body, sunlight);
        pivot.add(uranusRings);
      }
      if (body.id === 'earth') {
        earthPivot = pivot;
        pivot.add(createEarthAtmosphere(body, sunlight));
      }
      if (body.period) {
        const line = createOrbitLine(body.color, 0.2);
        orbitLines.set(body.id, line);
        spaceScene.add(line);
      }
      const label = document.createElement('button');
      label.className = 'planet-label';
      label.textContent = body.name;
      label.setAttribute('aria-label', '探索' + body.name);
      label.onclick = () => latest.current.onSelect(body.id);
      labelLayer.appendChild(label);
      labels.set(body.id, label);
      projectLabels.set(body.id, createSceneLabel(label));
    }
    if (earthPivot) observerMarker = createObserverMarker(earthPivot);
    const moonSystem = createMoonSystem(
      ephemerisOnly,
      roots,
      meshes,
      labelLayer,
      (id) => latest.current.onSelect(id),
      null,
      textureManager,
    );
    for (const moon of orbitingMoons) {
      if (!moon.texture) continue;
      const mesh = meshes.get(moon.id)!;
      const material = mesh.material as THREE.MeshStandardMaterial;
      textureCandidates.push({ name: moon.texture, mesh });
      const fallbackColor = material.color.getHex();
      applyMap(material, moon.texture, {
        ...deferredBodyMap(moon.texture),
        // Two stops of display gain for the dark Martian satellite maps.
        mapGain: moon.parentId === 'mars' ? 4 : 1,
        clear: () => {
          material.map = null;
          material.color.setHex(fallbackColor);
          material.needsUpdate = true;
        },
      });
    }
    const eclipseSystem = createEclipseSystem(meshes);
    const asteroidSystem = createAsteroidSystem(
      ephemerisOnly,
      roots,
      meshes,
      labelLayer,
      (id) => latest.current.onSelect(id),
      () =>
        latest.current.onAssetStatus('部分小行星模型加载失败，暂用近似形状。'),
    );
    for (const asteroid of asteroids) {
      if (asteroid.texture)
        textureManager.register(
          asteroid.texture,
          (texture) => asteroidSystem.setTexture(asteroid.id, texture),
          {
            // Visible asteroids keep their standard maps as the camera moves.
            lazy: true,
            preload: false,
            retainOnNavigation: true,
            clear: () => asteroidSystem.clearTexture(asteroid.id),
          },
        );
      if (asteroid.normalTexture)
        textureManager.register(
          asteroid.normalTexture,
          (texture) => asteroidSystem.setNormalTexture(asteroid.id, texture),
          {
            // Keep normal maps aligned with their body-specific color maps.
            lazy: true,
            preload: false,
            retainOnNavigation: true,
            colorSpace: THREE.NoColorSpace,
            clear: () => asteroidSystem.clearNormalTexture(asteroid.id),
          },
        );
    }
    const sandboxSystem = createSandboxSystem(
      spaceScene,
      roots,
      meshes,
      labelLayer,
      (id) => latest.current.onSelect(id),
    );
    const labelOcclusion = createSceneLabelOcclusion(meshes);
    const eclipsePath = createEclipsePath(meshes.get('earth')!);
    const earthDisplayRadius = bodies.find((b) => b.id === 'earth')!.size;
    textureManager.register('earth_nightmap', (texture) =>
      eclipseSystem.setEarthNightMap(texture),
    );
    const idleWindow = window as Window & {
      requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number },
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    const texturePreload = idleWindow.requestIdleCallback
      ? {
          kind: 'idle' as const,
          handle: idleWindow.requestIdleCallback(
            () => textureManager.preload(),
            { timeout: 2500 },
          ),
        }
      : {
          kind: 'timeout' as const,
          handle: window.setTimeout(() => textureManager.preload(), 1800),
        };
    // Seeded distributions are conceptual populations, not measured asteroid positions.
    let seed = 71;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    function points(
      count: number,
      inner: number,
      outer: number,
      height: number,
      color: number,
      size: number,
      spherical = false,
      opacity = 0.55,
    ) {
      const a = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const theta = rand() * Math.PI * 2,
          r = inner + rand() * (outer - inner),
          y = spherical ? rand() * 2 - 1 : ((rand() - 0.5) * height) / r;
        const h = Math.sqrt(1 - y * y);
        a.set([Math.cos(theta) * r * h, y * r, Math.sin(theta) * r * h], i * 3);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(a, 3));
      const material = new THREE.PointsMaterial({
        color,
        size,
        transparent: true,
        opacity,
        sizeAttenuation: true,
        depthWrite: false,
      });
      // Point sprites are square by default; a circular mask keeps distant
      // small-body populations from looking like a second pixelated starfield.
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'diffuseColor.a *= 1.0 - smoothstep(0.15, 0.5, distance(gl_PointCoord, vec2(0.5)));\n#include <opaque_fragment>',
        );
      };
      material.customProgramCacheKey = () => 'outer-points-round-v3';
      const cloud = new THREE.Points(geometry, material);
      spaceScene.add(cloud);
      return cloud;
    }
    const belt = createAsteroidBelt(rand);
    spaceScene.add(belt.root);
    const highlight = createStructureFocus(spaceScene);
    const kuiper = points(
        2200,
        ...outerStructures.kuiper.illustrated,
        outerStructures.kuiper.height,
        0xa7c5d6,
        0.34,
        false,
        0.8,
      ),
      scattered = points(
        750,
        ...outerStructures.scattered.illustrated,
        outerStructures.scattered.height,
        0x9eb7ce,
        0.3,
        false,
        0.7,
      ),
      oort = points(3500, ...oortRadii, 0, 0xc1d8e6, 0.8, true, 0.78);
    const heliosphere = new THREE.Mesh(
      new THREE.SphereGeometry(
        outerStructures.heliosphere.illustrated[0],
        48,
        32,
      ),
      new THREE.MeshBasicMaterial({
        color: 0x6aa2a4,
        wireframe: true,
        transparent: true,
        opacity: 0.028,
      }),
    );
    spaceScene.add(heliosphere);
    const populations = Object.entries({ kuiper, scattered, oort }).map(
      ([id, cloud]) => ({
        id,
        cloud,
        size: cloud.material.size,
        opacity: cloud.material.opacity,
      }),
    );
    const groundSky = createGroundSky(
      scene,
      skyLabelLayer,
      renderer.domElement,
      meshes,
      () => wakeScene.current(),
      (direction) => latest.current.onGroundDirection?.(direction),
      (event) => {
        if (!latest.current.state.ground || !latest.current.state.stars) return;
        const bounds = renderer.domElement.getBoundingClientRect();
        const star = starField.pickNamedStar(
          event.clientX - bounds.left,
          event.clientY - bounds.top,
        );
        if (star) latest.current.onSelectStar(star);
      },
    );
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let interior: ReturnType<typeof createInteriorScene> | undefined;
    const raycaster = new THREE.Raycaster(),
      pointer = new THREE.Vector2();
    let downX = 0,
      downY = 0;
    const onDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (latest.current.state.ground) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        (-(e.clientY - r.top) / r.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      if (interior) {
        const index = interior.pick(raycaster);
        if (index !== undefined) latest.current.state.interior?.select(index);
        return;
      }
      const hit = raycaster.intersectObjects([...meshes.values()])[0];
      if (hit) latest.current.onSelect(hit.object.userData.id);
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    // A still scene sleeps between a few frames a second instead of asking for
    // every display frame. Paused, with the camera at rest and nothing on the
    // page changed, every frame paints the same picture, and asking for one at
    // display rate kept the renderer and the GPU busy for nothing even when
    // little was drawn. Anything that moves the picture — the clock, a drag, a
    // key, a camera flight, a change on the page, a resize — wakes it at once;
    // the slow beat still catches what arrives on its own, such as a texture
    // that has finished loading.
    const IDLE_FRAME_MS = 250;
    /** How long full rate outlasts the last sign of movement. */
    const WAKE_MS = 600;
    let awakeUntil = 0,
      lastState: SceneState | null = null,
      sleeping: ReturnType<typeof setTimeout> | undefined;
    const wake = () => {
      awakeUntil = performance.now() + WAKE_MS;
      if (sleeping === undefined) return;
      clearTimeout(sleeping);
      sleeping = undefined;
      frame = requestAnimationFrame(animate);
    };
    wakeScene.current = wake;
    // Attitude arrives through a ref, without a React render to wake the scene.
    const wakeGround = () => {
      const s = latest.current.state;
      if (s.ground && s.attitude.current) wake();
    };
    window.addEventListener('deviceorientation', wakeGround);
    window.addEventListener('deviceorientationabsolute', wakeGround);
    const onKey = (e: KeyboardEvent) => {
      if (latest.current.state.ground || latest.current.state.interior) return;
      if (
        e.target instanceof HTMLElement &&
        (e.target.matches('input,button,[role="slider"]') ||
          e.target.closest('[role="dialog"]'))
      )
        return;
      wake();
      const step = camera.position.distanceTo(controls.target) * 0.04;
      const offset = camera.position.clone().sub(controls.target);
      const right = new THREE.Vector3()
        .setFromMatrixColumn(camera.matrix, 0)
        .multiplyScalar(step);
      const forward = new THREE.Vector3()
        .setFromMatrixColumn(camera.matrix, 1)
        .multiplyScalar(step);
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) {
        camera.position.sub(right);
        controls.target.sub(right);
      } else if (['ArrowRight', 'd', 'D'].includes(e.key)) {
        camera.position.add(right);
        controls.target.add(right);
      } else if (['ArrowUp', 'w', 'W'].includes(e.key)) {
        camera.position.add(forward);
        controls.target.add(forward);
      } else if (['ArrowDown', 's', 'S'].includes(e.key)) {
        camera.position.sub(forward);
        controls.target.sub(forward);
      } else if (e.key === '=' || e.key === '+')
        camera.position.copy(controls.target).add(offset.multiplyScalar(0.88));
      else if (e.key === '-')
        camera.position.copy(controls.target).add(offset.multiplyScalar(1.12));
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    let width = 0,
      height = 0;
    const resize = () => {
      wake();
      width = container.clientWidth;
      height = container.clientHeight;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    let time = Date.now(),
      epoch: number | null = null,
      previous = performance.now(),
      frame = 0,
      lastReport = 0,
      lastReset = -1,
      lastSelected: string | null | undefined = undefined,
      lastScale = '',
      lastCameraAspect = 0,
      lastFramingKey = '',
      lastPlanetEventView = '',
      lastComet = '',
      navigationStartedAt = 0,
      transition = 0;
    let lastCameraState: SceneState | null = null;
    const visibleTextureNames = createTextureVisibility();
    let visibleTextures: string[] = [];
    let lastTextureScan = -Infinity;
    const navigationTextureGraceMs = 5000;
    let targetDistance = 205,
      framingDistance = 205;
    let eventFrame: ReturnType<typeof framePlanetEvent> | null = null;
    let following: THREE.Vector3 | null = null;
    let sandboxActive = false;
    const sandboxOptions = (
      state: SceneState,
      view: SandboxView,
      seconds: number,
    ) => ({
      baseline: view.baseline,
      trails: view.trails,
      realSizes: state.realSizes,
      selected: state.selected,
      labels: state.labels,
      lineWidth: state.orbitLineWidth,
      seconds: view.paused ? 0 : seconds,
      translate: latest.current.t,
    });
    // A shared pose replaces automatic framing until the viewer takes over.
    let adoptedPose: CameraPose | null | undefined,
      sharedPose: CameraPose | null = null,
      lastObserverView: SkyLocation | null = null;
    const projected = new THREE.Vector3(),
      newTarget = new THREE.Vector3(),
      desired = new THREE.Vector3(),
      poseOffset = new THREE.Spherical();
    controls.addEventListener('start', () => {
      wake();
      if (interior) return;
      transition = 0;
      sharedPose = null;
    });
    // Damping keeps the camera gliding after a drag ends, one change a frame.
    controls.addEventListener('change', wake);
    const compactScreen = window.matchMedia(
      '(max-width: 700px), (pointer: coarse)',
    );
    // Dragging the window edge can flip this several times a second; only
    // adopt the new value once it holds steady, so a brief resize doesn't
    // reload the 8K galaxy background.
    const compactDebounceMs = 600;
    let compactSignal = compactScreen.matches,
      compactStable = compactSignal,
      compactChangedAt = -Infinity;
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    let lastLocale: Locale | undefined,
      lastGround = false;
    const animate = (now: number) => {
      const s = latest.current.state,
        dt = Math.min((now - previous) / 1000, 0.08);
      previous = now;
      if (s !== lastState) {
        lastState = s;
        awakeUntil = now + WAKE_MS;
      }
      const running = s.sandbox ? !s.sandbox.paused : !s.paused;
      if (!running && (interior || transition <= 0) && now > awakeUntil)
        sleeping = setTimeout(() => {
          sleeping = undefined;
          frame = requestAnimationFrame(animate);
        }, IDLE_FRAME_MS);
      else frame = requestAnimationFrame(animate);
      if (document.hidden) return;
      if (
        interior &&
        (!s.interior || !s.selected || roots.get(s.selected) !== interior.root)
      ) {
        interior.dispose();
        interior = undefined;
        lastFramingKey = '';
      }
      const compactEclipse =
        s.eclipseView && !!s.activeEclipse && width <= 600 && height < 720;
      const framingKey = `${s.region}-${compactEclipse}-${width}-${height}`;
      const framingChanged = framingKey !== lastFramingKey;
      if (framingChanged) {
        // On short portrait screens, frame the body between the collapsed
        // progress card and playback controls instead of behind the card.
        if (compactEclipse)
          camera.setViewOffset(width, height, 0, -63, width, height);
        else if (s.region)
          camera.setViewOffset(
            width,
            height,
            0,
            regionOffset(width, height),
            width,
            height,
          );
        else camera.clearViewOffset();
        lastFramingKey = framingKey;
      }
      const translate = latest.current.t;
      if (s.locale !== lastLocale || s.ground !== lastGround) {
        renderer.domElement.setAttribute(
          'aria-label',
          translate(
            s.ground
              ? '地表星空，可拖动转向、滚轮或双指缩放'
              : '太阳系三维场景，可拖动旋转、滚轮或双指缩放',
          ),
        );
        for (const body of bodies) {
          const label = labels.get(body.id)!;
          label.textContent = translate(body.name);
          label.setAttribute(
            'aria-label',
            translate('探索{{name}}', { name: translate(body.name) }),
          );
        }
        moonSystem.localize(translate);
        asteroidSystem.localize(translate);
        starField.localize(translate);
        if (s.sandbox) sandboxSystem.localize(s.sandbox.run, translate);
        lastLocale = s.locale;
        lastGround = s.ground;
      }
      const selectedMoon = orbitingMoons.find((m) => m.id === s.selected);
      const selectedAsteroid = asteroids.find((item) => item.id === s.selected);
      void asteroidSystem.setFocus(selectedAsteroid?.id ?? null);
      const selectedMoonTexture = selectedMoon?.texture ?? null;
      const navigationChanged =
        s.selected !== lastSelected || s.reset !== lastReset;
      if (navigationChanged) navigationStartedAt = now;
      const dwell = now - navigationStartedAt;
      const lunarMaterial = selectedMoon?.heightTexture
        ? (meshes.get(selectedMoon.id)?.material as
            | THREE.MeshStandardMaterial
            | undefined)
        : undefined;
      // Prioritize a usable lunar color map over relief. A preview is small
      // enough to paint while the regular map is still transferring.
      const waitingForLunarColor =
        !!lunarMaterial &&
        (appliedTextureWidth(lunarMaterial) ?? 0) < 2048 &&
        dwell < navigationTextureGraceMs;
      const selectedMoonSurface =
        s.realSurface && !waitingForLunarColor
          ? (selectedMoon?.surfaceTexture ?? null)
          : null;
      const selectedMoonTerrain =
        s.realTerrain && !waitingForLunarColor
          ? (selectedMoon?.heightTexture ?? null)
          : null;
      const selectedAsteroidTextures = selectedAsteroid
        ? [selectedAsteroid.texture, selectedAsteroid.normalTexture].filter(
            (name): name is string => !!name,
          )
        : [];
      const focusBody = bodies.find(
        (b) =>
          b.id ===
          (orbitingMoons.find((m) => m.id === s.selected)?.parentId ??
            s.selected),
      );
      const surfaceTexture =
        s.realSurface && !selectedMoon && !selectedAsteroid
          ? (focusBody?.surfaceTexture ?? null)
          : null;
      const terrainBody =
        s.realTerrain &&
        !selectedMoon &&
        !selectedAsteroid &&
        focusBody?.heightTexture
          ? focusBody
          : null;
      const terrainTexture = terrainBody?.heightTexture ?? null;
      const activeBodyTextures = [
        ...(selectedAsteroidTextures.length > 0
          ? selectedAsteroidTextures
          : selectedMoonTexture
            ? [selectedMoonTexture]
            : []),
        ...(surfaceTexture ? [surfaceTexture] : []),
        ...(terrainTexture ? [terrainTexture] : []),
        ...(selectedMoonSurface ? [selectedMoonSurface] : []),
        ...(selectedMoonTerrain ? [selectedMoonTerrain] : []),
      ];
      const comet = comets.find((c) => c.id === s.cometId);
      // A low frame rate can stretch a flight well beyond five seconds.
      // Prioritize the stable selection and bound the background's wait by time.
      const deferHighResolution =
        dwell < 750
          ? true
          : dwell < navigationTextureGraceMs
            ? 'background'
            : false;
      if (compactScreen.matches !== compactSignal) {
        compactSignal = compactScreen.matches;
        compactChangedAt = now;
      }
      if (now - compactChangedAt > compactDebounceMs)
        compactStable = compactSignal;
      textureManager.update(
        s.textureQuality,
        comet?.texture ??
          selectedAsteroid?.texture ??
          selectedMoonTexture ??
          focusBody?.texture ??
          null,
        compactStable,
        !!connection?.saveData,
        s.galaxy,
        activeBodyTextures,
        deferHighResolution,
        s.ground ? [] : visibleTextures,
      );
      const seek = s.epoch !== epoch;
      if (seek) {
        epoch = s.epoch;
        time = s.epoch ?? Date.now();
      }
      // A sandbox run owns the clock while it lasts: its time is integrated,
      // not looked up, so it can only move forward from where it forked.
      // The observatory clock holds at the instant the run forked, so leaving
      // the sandbox returns to the date the viewer left rather than to a
      // diverged one the ephemeris tools could not honour.
      const sandbox = s.sandbox;
      if (sandbox && !sandbox.paused) sandbox.run.advance(dt * sandbox.speed);
      if (!sandbox) time = advanceTime(time, dt, s.speed, s.paused);
      const days = sandbox
        ? daysFromEpoch(sandbox.run.scenario.epoch) + sandbox.run.shownDays
        : (time - J2000_MS) / DAY_MS;
      if (sandboxActive !== !!sandbox) {
        sandboxActive = !!sandbox;
        sandboxSystem.setVisible(sandboxActive);
        ephemerisOnly.visible = !sandboxActive;
        for (const line of orbitLines.values()) line.visible = false;
        // Coming back, the catalogue meshes have to be released from whatever
        // size and place the run left them in.
        if (!sandboxActive) {
          for (const body of bodies) roots.get(body.id)!.visible = true;
          lastScale = '' as ScaleMode;
        }
      }
      const polarisGuide = s.ground && s.polarisGuide && !sandbox;
      const years = days / JULIAN_YEAR_DAYS;
      starField.update(renderer.getPixelRatio(), {
        stars: s.stars,
        ground: s.ground,
        polarisGuide,
        figures: s.stars && s.constellations && !s.region && !s.interior,
        galaxy: s.galaxy,
        // Proper motion is published per Julian year, which is also how the
        // simulation counts days away from J2000.
        years: days / JULIAN_YEAR_DAYS,
      });
      groundSky.setActive(s.ground);
      spaceScene.visible = !s.ground;
      labelLayer.hidden = s.ground;
      controls.enabled = !s.ground;
      if (s.ground) {
        reportBodyTexture(null);
        // A seek here must also refresh orbit paths when returning to space.
        lastScale = '';
        groundSky.update(
          days,
          s.observerLocation,
          s.scale,
          s.realSizes,
          s.attitude.current,
          width,
          height,
          s.labels,
          translate,
          sandbox?.run ?? null,
          dt,
          s.shadows,
        );
        if (polarisGuide)
          starField.projectPolarisGuide(
            groundSky.camera,
            width,
            height,
            groundSky.up(),
            years,
            groundSky.isDirectionOccluded,
          );
        renderer.render(scene, groundSky.camera);
        starField.project(
          groundSky.camera,
          width,
          height,
          s.stars && s.constellations && s.labels,
        );
        starField.projectNamedStars(
          groundSky.camera,
          width,
          height,
          s.labels,
          groundSky.isDirectionOccluded,
          !polarisGuide,
        );
        if (now - lastReport > 350) {
          latest.current.onTime(time);
          lastReport = now;
        }
        return;
      }
      if (!sandbox && (s.scale !== lastScale || seek)) {
        lastScale = s.scale;
        for (const body of bodies) {
          const line = orbitLines.get(body.id);
          if (line) {
            const pts = sampleClosedOrbit(
              (phase) =>
                new THREE.Vector3(
                  ...planetPosition(body, days + phase * body.period, s.scale),
                ),
            );
            setOrbitLinePoints(line, pts);
          }
        }
      }
      if (sandbox) {
        const gone = sandboxSystem.missing(sandbox.run);
        for (const body of bodies) roots.get(body.id)!.visible = !gone(body.id);
        sandboxSystem.update(sandbox.run, sandboxOptions(s, sandbox, dt));
        eclipseSystem.updateSandbox(sandbox.run, (id) =>
          sandboxSystem.meshOf(id),
        );
      } else
        for (const body of bodies) {
          const root = roots.get(body.id)!;
          root.position.set(...planetPosition(body, days, s.scale));
          root.scale.setScalar(
            displayRadius(body.id, s.scale, s.realSizes) / body.size,
          );
          meshes
            .get(body.id)!
            .parent!.quaternion.copy(bodyOrientation(body.id, days));
          const line = orbitLines.get(body.id);
          if (line) {
            line.visible = s.orbits;
            const emphasized = s.region && regionLabel(s.region, body.id);
            setOrbitLineWidth(
              line,
              emphasized ? Math.max(1.5, s.orbitLineWidth) : s.orbitLineWidth,
            );
          }
        }
      if (uranusRings) uranusRings.material.uniforms.realSizes.value = s.realSizes;
      sunlight.visible = !sandbox || !sandboxSystem.missing(sandbox.run)('sun');
      sunlight.position.copy(roots.get('sun')!.position);
      observerMarker?.update(
        s.observerLocation.latitude,
        s.observerLocation.longitude,
        !sandbox && s.observerLocationReady && s.selected === 'earth',
        now,
      );
      if (!sandbox) {
        moonSystem.update(
          days,
          s.scale,
          s.selected,
          s.orbits,
          s.realSizes,
          s.orbitLineWidth,
        );
        asteroidSystem.update(
          days,
          s.scale,
          s.realSizes,
          s.selected,
          s.orbits,
          s.orbitLineWidth,
        );
        eclipseSystem.update(
          days,
          s.selected,
          s.shadows,
          s.shadowGuides,
          seek,
          !!s.activeEclipse?.path,
        );
        eclipsePath.update(
          s.activeEclipse,
          time,
          s.shadows && s.shadowGuides && s.selected === 'earth',
          earthDisplayRadius,
        );
      }
      belt.setRadiusRange(
        ...(s.scale === 'distance'
          ? ASTEROID_BELT_DISTANCE_RADII
          : ASTEROID_BELT_ILLUSTRATED_RADII),
      );
      belt.setSizeScale(
        s.realSizes
          ? (displayRadius('earth', s.scale, true) * 0.02) /
              ASTEROID_BELT_MAX_RADIUS
          : 1,
        s.region === 'asteroids',
      );
      belt.root.visible = s.belts && !sandbox;
      highlight(s.region);
      // With distances to scale the outer bands move to the heliocentric
      // distances their own cards quote; illustrated mode keeps the authored
      // layout and reveals farther layers as the view widens.
      kuiper.scale.setScalar(outerStructureScale('kuiper', s.scale));
      scattered.scale.setScalar(outerStructureScale('scattered', s.scale));
      heliosphere.scale.setScalar(outerStructureScale('heliosphere', s.scale));
      kuiper.visible = s.belts && !sandbox;
      scattered.visible =
        s.belts && !sandbox && (s.view >= 350 || s.scale === 'distance');
      // The Oort cloud begins near 2,000 AU. There is no honest place for the
      // schematic shell once distances are to scale, so it stays illustrated.
      oort.visible =
        s.belts && !sandbox && s.view >= 400 && s.scale === 'illustrated';
      if (s.region === 'heliosphere') oort.visible = false;
      heliosphere.visible =
        s.belts &&
        !sandbox &&
        !s.region &&
        (s.view >= 400 || s.scale === 'distance');
      cometSystem.update(
        s.cometId,
        days,
        s.orbits,
        translate,
        s.cometClose,
        s.cometTails,
        s.orbitLineWidth,
      );
      // Inspect the actual body in the shared scene. Keep ordinary navigation
      // suspended until its camera pose and the original root are restored.
      if (s.interior && s.selected) {
        reportBodyTexture(null);
        interior ??= createInteriorScene(
          roots.get(s.selected)!,
          meshes.get(s.selected)!,
          s.interior.layers,
          camera,
          controls,
          displayRadius(s.selected, s.scale, s.realSizes),
          [ambient, sunlight],
        );
        const animating = interior.update(
          s.interior,
          width,
          height,
          reduceMotion.matches ? 1 : dt,
        );
        if (animating) wake();
        sunEffects?.update(
          days,
          camera,
          meshes.get('sun')!.parent!.quaternion,
          s.solarActivity,
        );
        newTarget.copy(interior.root.position);
        interior.render(renderer, scene);
        if (now - lastReport > 350) {
          latest.current.onTime(time);
          lastReport = now;
        }
        return;
      }
      const cometKey = `${s.cometId}/${s.cometClose}`;
      const eventView =
        !sandbox &&
        !s.ground &&
        !s.top &&
        s.planetEventView?.body === s.selected
          ? s.planetEventView
          : null;
      const eventKey = eventView ? `${eventView.kind}/${eventView.body}` : '';
      const observerView =
        s.selected === 'earth' &&
        !s.ground &&
        !s.top &&
        !s.eclipseView &&
        !eventView
          ? s.observerView
          : null;
      if (s.cameraPose !== adoptedPose) {
        adoptedPose = s.cameraPose;
        sharedPose = s.cameraPose;
      }
      const navigate =
        cameraNavigationChanged(lastCameraState, s) ||
        eventKey !== lastPlanetEventView ||
        observerView !== lastObserverView ||
        cometKey !== lastComet;
      if (navigate || camera.aspect !== lastCameraAspect || framingChanged) {
        const previousDistance = framingDistance;
        const body = bodies.find((b) => b.id === s.selected);
        const selectedMoon = orbitingMoons.find((m) => m.id === s.selected);
        targetDistance = comet
          ? s.cometClose
            ? 3.2 / Math.min(1, Math.max(0.5, camera.aspect))
            : Math.max(35, comet.au * 3.1 * 3.4) / Math.min(1, camera.aspect)
          : selectedMoon
            ? 5 / Math.min(1, camera.aspect)
            : body
              ? Math.max(
                  body.size * (s.scale === 'distance' ? 0.32 : 1) * 9 + 3,
                  (displaySystemExtent(body.id, s.scale, s.realSizes) * 2.8) /
                    Math.min(1, camera.aspect),
                )
              // Keep overview zoom relative to the expanded planetary layout.
              : s.view * (s.scale === 'illustrated' ? 2.5 : 1);
        if (s.region) {
          targetDistance = regionDistance(
            s.region,
            width,
            height,
            camera.fov,
            s.top,
          );
          if (!navigate && transition <= 0 && framingChanged)
            camera.position
              .sub(controls.target)
              .multiplyScalar(targetDistance / previousDistance)
              .add(controls.target);
        }
        const radius = s.selected
          ? displayRadius(s.selected, s.scale, s.realSizes) *
            (selectedAsteroid
              ? meshes.get(selectedAsteroid.id)!.geometry.boundingSphere!.radius
              : 1)
          : 1;
        if (
          ((s.eclipseView || s.realSizes) && (body || selectedMoon)) ||
          selectedAsteroid
        ) {
          targetDistance =
            (radius * (s.eclipseView ? 4.5 : 6)) / Math.min(1, camera.aspect);
          if (compactEclipse) {
            const pixelRadius = Math.max(24, (height - 436) * 0.42);
            const focalLength =
              height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
            targetDistance = Math.max(
              targetDistance,
              radius * Math.hypot(1, focalLength / pixelRadius),
            );
          }
          if (s.systemView && body)
            targetDistance = Math.max(
              targetDistance,
              (displaySystemExtent(body.id, s.scale, s.realSizes) * 2.8) /
                Math.min(1, camera.aspect),
            );
        }
        // Keep sharing relative to the ordinary body framing, so the same
        // camera pose also restores on a link without a planner intent.
        framingDistance = targetDistance;
        eventFrame =
          eventView && body
            ? framePlanetEvent({
                kind: eventView.kind,
                sun: {
                  center: roots.get('sun')!.position,
                  radius: displayRadius('sun', s.scale, s.realSizes) * 1.3,
                },
                earth: {
                  center: roots.get('earth')!.position,
                  radius: displayRadius('earth', s.scale, s.realSizes),
                },
                planet: {
                  center: roots.get(body.id)!.position,
                  radius: radius * (body.id === 'saturn' ? 2.4 : 1),
                },
                fov: camera.fov,
                aspect: camera.aspect,
                compact: height <= 720,
              })
            : null;
        if (eventFrame) targetDistance = eventFrame.distance;
        const limits = cameraLimits(s, radius, !!selectedAsteroid);
        controls.minDistance = limits.minDistance;
        camera.near = limits.near;
        camera.updateProjectionMatrix();
        if (navigate) {
          transition = 1;
          following = null;
        }
        lastCameraState = s;
        lastSelected = s.selected;
        lastReset = s.reset;
        lastCameraAspect = camera.aspect;
        lastComet = cometKey;
        lastPlanetEventView = eventKey;
        lastObserverView = observerView;
      }
      newTarget.copy(
        comet
          ? s.cometClose
            ? cometSystem.position
            : cometSystem.center
          : s.selected
            ? // During a run the sandbox says where a body is drawn. A moon's
              // explorer root is still in the map, parked where the explorer
              // last left it, so it cannot come first.
              ((sandbox &&
                sandboxSystem.positionOf(
                  sandbox.run,
                  s.selected,
                  s.realSizes,
                )) ??
              roots.get(s.selected)?.position ??
              new THREE.Vector3())
            : new THREE.Vector3(),
      );
      if (transition > 0 && sharedPose) {
        // A shared framing is adopted outright rather than flown to, and it is
        // reapplied on later navigation. Resizing keeps the current pose.
        // The distance is a ratio of this body's framing distance, so the body
        // keeps its apparent size under the recipient's size and distance settings.
        poseOffset.set(
          targetDistance * sharedPose.zoom,
          sharedPose.polar,
          sharedPose.azimuth,
        );
        controls.target.copy(newTarget);
        if (sharedPose.pan)
          controls.target.addScaledVector(desired.fromArray(sharedPose.pan), targetDistance);
        camera.position
          .copy(controls.target)
          .add(desired.setFromSpherical(poseOffset));
        following = newTarget.clone();
        transition = 0;
      } else if (transition > 0) {
        controls.target.lerp(newTarget, 0.07);
        desired
          .copy(newTarget)
          .add(
            observerView && earthPivot
              ? observerViewDirection(
                  observerView,
                  (sandbox ? sandboxSystem.meshOf('earth')?.parent : earthPivot)
                    ?.quaternion ?? earthPivot.quaternion,
                ).multiplyScalar(targetDistance)
              : s.eclipseView && s.selected
                ? eclipseSystem
                    .focusDirection(s.selected)
                    .multiplyScalar(targetDistance)
                : eventFrame
                  ? eventFrame.offset
                  : s.top
                    ? new THREE.Vector3(
                        targetDistance * 0.0001,
                        targetDistance,
                        targetDistance * 0.0001,
                      )
                    : new THREE.Vector3(
                        0,
                        targetDistance * 0.52,
                        targetDistance * 0.85,
                      ),
          );
        camera.position.lerp(desired, 0.055);
        transition -= dt * 0.5;
        if (transition <= 0) {
          camera.position.copy(desired);
          controls.target.copy(newTarget);
          following = newTarget.clone();
        }
      } else if (s.selected || (comet && s.cometClose)) {
        if (following) {
          const delta = newTarget.clone().sub(following);
          camera.position.add(delta);
          controls.target.add(delta);
        }
        following = newTarget.clone();
      }
      controls.update();
      if (s.labels) labelOcclusion.update(camera);
      sunEffects?.update(
        days,
        camera,
        meshes.get('sun')!.parent!.quaternion,
        s.solarActivity,
      );
      belt.update(camera.position, days);
      for (const { id, cloud, size, opacity } of populations) {
        const focus = s.region === id;
        // PointsMaterial attenuates by half the viewport height / distance.
        cloud.material.size = focus
          ? (framingDistance * 5.4) / Math.max(1, height)
          : size;
        cloud.material.opacity = focus ? 0.92 : s.region ? 0.26 : opacity;
      }
      renderer.render(scene, camera);
      const surface = s.cometId
        ? cometSystem.nucleus.material
        : s.selected
          ? meshes.get(s.selected)?.material
          : undefined;
      reportBodyTexture(sandbox ? null : s.selected, surface);
      if (navigationChanged || now - lastTextureScan >= 180) {
        visibleTextures = visibleTextureNames(
          camera,
          height,
          textureCandidates,
          transition > 0 ? 8 : 2,
          sandbox
            ? (mesh) => {
                const id = mesh.userData.id as string | undefined;
                return id?.startsWith('moon-')
                  ? (sandboxSystem.meshOf(id) ?? null)
                  : mesh;
              }
            : undefined,
        );
        lastTextureScan = now;
      }
      textureManager.loadVisible(visibleTextures);
      asteroidSystem.loadVisible(
        camera,
        height,
        textureManager.loadStandard,
        transition > 0,
      );
      starField.project(
        camera,
        width,
        height,
        s.stars && s.constellations && s.labels && !s.region,
        labelOcclusion.isDirectionOccluded,
      );
      // The populations themselves are hidden during a run, and their labels
      // are DOM nodes that would otherwise keep floating over an empty sky.
      const ephemerisLabels = s.labels && !sandbox;
      asteroidSystem.project(
        camera,
        width,
        height,
        s.selected,
        ephemerisLabels,
        labelOcclusion.isOccluded,
      );
      cometSystem.project(
        camera,
        width,
        height,
        ephemerisLabels,
        ephemerisLabels ? labelOcclusion.isOccluded : undefined,
      );
      moonSystem.project(
        camera,
        width,
        height,
        s.selected,
        ephemerisLabels,
        ephemerisLabels ? labelOcclusion.isOccluded : undefined,
      );
      for (const body of bodies) {
        const root = roots.get(body.id)!;
        projected.copy(root.position);
        // `root.scale` divides out the mesh's authored size, so the rendered
        // radius is the scale times that size again. Using the bare factor
        // put the Sun's label inside the Sun.
        projected.y +=
          (sandbox
            ? root.scale.x * body.size
            : displayRadius(body.id, s.scale, s.realSizes)) * 1.2;
        projected.project(camera);
        projectLabels.get(body.id)!(
          projected,
          width,
          height,
          s.labels &&
            root.visible &&
            (!s.region || regionLabel(s.region, body.id)),
          body.id === s.selected,
          s.labels ? labelOcclusion.isOccluded(body.id, root.position) : false,
        );
      }
      if (sandbox)
        sandboxSystem.project(
          sandbox.run,
          camera,
          width,
          height,
          sandboxOptions(s, sandbox, dt),
        );
      if (now - lastReport > 350) {
        latest.current.onTime(time);
        lastReport = now;
      }
    };
    frame = requestAnimationFrame(animate);
    const handle = latest.current.sceneRef;
    if (handle)
      handle.current = {
        capture: () => {
          try {
            if (interior) interior.render(renderer, scene);
            else
              renderer.render(
                scene,
                latest.current.state.ground ? groundSky.camera : camera,
              );
            return renderer.domElement.toDataURL('image/png');
          } catch {
            return null;
          }
        },
        time: () => time,
        pointAtGroundBody: (id) => groundSky.pointAt(id),
        centerPolarisGuide: () => {
          const directions = starField.polarisDirections();
          if (directions.length) groundSky.pointAt(directions);
        },
        pose: (): CameraPose => {
          const pan = controls.target
            .clone()
            .sub(newTarget)
            .divideScalar(framingDistance || 1);
          return {
            ...(pan.lengthSq() > 1e-14 ? { pan: [pan.x, pan.y, pan.z] } : {}),
            azimuth: controls.getAzimuthalAngle(),
            polar: controls.getPolarAngle(),
            zoom: camera.position.distanceTo(controls.target) / (framingDistance || 1),
          };
        },
      };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frame);
      clearTimeout(sleeping);
      // Forgotten as well as cleared, so a later drag cannot start it again.
      sleeping = undefined;
      reportBodyTexture(null);
      setError('3D 图形连接已中断，请刷新页面恢复。');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(sleeping);
      sleeping = undefined;
      wakeScene.current = () => {};
      if (handle) handle.current = null;
      if (texturePreload.kind === 'idle')
        idleWindow.cancelIdleCallback?.(texturePreload.handle);
      else window.clearTimeout(texturePreload.handle);
      observer.disconnect();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('deviceorientation', wakeGround);
      window.removeEventListener('deviceorientationabsolute', wakeGround);
      interior?.dispose();
      controls.dispose();
      sandboxSystem.dispose();
      eclipseSystem.dispose();
      eclipsePath.dispose();
      starField.dispose();
      groundSky.dispose();
      observerMarker?.dispose();
      belt.dispose();
      asteroidSystem.dispose();
      cometSystem.dispose();
      planetSurfaces.forEach((surface) => surface.dispose());
      moonSystem.dispose();
      scene.traverse((o) => {
        if (
          o instanceof THREE.Mesh ||
          o instanceof THREE.Line ||
          o instanceof THREE.Points ||
          isOrbitLine(o)
        ) {
          if (o instanceof THREE.InstancedMesh) o.dispose();
          o.geometry.dispose();
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => m.dispose());
        } else if (o instanceof THREE.Sprite) o.material.dispose();
      });
      textureManager.dispose();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        onContextLost,
      );
      renderer.dispose();
      renderer.forceContextLoss();
      container.replaceChildren();
    };
  }, []);
  return (
    <div className="scene" ref={host}>
      {error && (
        <div className="scene-error" role="alert">
          {t(error)}
        </div>
      )}
    </div>
  );
}
