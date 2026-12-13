import * as THREE from 'three';
import {
  asteroids,
  asteroidPosition,
  asteroidOrbitPoint,
} from '../lib/asteroids';
import { parseAsteroidModel, asteroidModelScale } from '../lib/asteroid-model';
import { displayRadius } from '../lib/display-scale';
import type { ScaleMode } from '../lib/solar';
import type { Translate } from '../lib/i18n';
import { createSceneLabel } from './scene-label';
import {
  createOrbitLine,
  sampleClosedOrbit,
  setOrbitLinePoints,
  setOrbitLineWidth,
} from './orbit-line';
import { DEFAULT_ORBIT_LINE_WIDTH } from '../lib/orbit-line-width';

// Below this diameter the surface is still a dot in the system overview.
const minSurfacePixels = 4;
// Avoid spending both slots on distant bodies in the opening fly-through.
const flybySurfacePixels = 12;
const backgroundLimit = 2;

export function createAsteroidSystem(
  scene: THREE.Object3D,
  roots: Map<string, THREE.Group>,
  meshes: Map<string, THREE.Mesh>,
  layer: HTMLElement,
  onSelect: (id: string) => void,
  onModelError: () => void = () => {},
) {
  const entries = asteroids.map((asteroid) => {
    const root = new THREE.Group();
    root.name = asteroid.id;
    scene.add(root);
    roots.set(asteroid.id, root);
    // Keep a small placeholder while the mission/PDS mesh is fetched. Ceres
    // deliberately stays near-spherical because its observed shape is close
    // to hydrostatic equilibrium and no bundled mesh is needed for it.
    const geometry: THREE.BufferGeometry = asteroid.shapeModel
      ? new THREE.SphereGeometry(1, 32, 20)
      : new THREE.SphereGeometry(1, 128, 80);
    const axisScale = Math.cbrt(
      1 / (asteroid.axes[0] * asteroid.axes[1] * asteroid.axes[2]),
    );
    geometry.scale(
      asteroid.axes[0] * axisScale,
      asteroid.axes[1] * axisScale,
      asteroid.axes[2] * axisScale,
    );
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: asteroid.color,
        roughness: asteroid.roughness,
        metalness: asteroid.metalness,
        bumpScale: 0.025,
      }),
    );
    mesh.userData.id = asteroid.id;
    root.add(mesh);
    meshes.set(asteroid.id, mesh);
    const path = createOrbitLine(asteroid.color, 0.35);
    path.name = `${asteroid.id}-orbit`;
    path.raycast = () => {};
    scene.add(path);
    const label = document.createElement('button');
    label.className = 'planet-label asteroid-label';
    label.onclick = () => onSelect(asteroid.id);
    layer.appendChild(label);
    return {
      asteroid,
      root,
      mesh,
      baseGeometry: geometry,
      pending: null as {
        controller: AbortController;
        promise: Promise<void>;
      } | null,
      surfaceTexture: null as THREE.Texture | null,
      path,
      label,
      projectLabel: createSceneLabel(label, -130),
    };
  });
  let disposed = false;
  type Entry = (typeof entries)[number];
  let focused: Entry | undefined;
  const unseen = new Set(entries);
  let loading = 0;
  const frustum = new THREE.Frustum();
  const viewProjection = new THREE.Matrix4();
  let lastScale: ScaleMode | undefined;
  const projected = new THREE.Vector3();
  const applySurfaceTexture = (id: string, texture: THREE.Texture) => {
    const entry = entries.find((item) => item.asteroid.id === id);
    if (!entry) return;
    const material = entry.mesh.material as THREE.MeshStandardMaterial;
    entry.surfaceTexture = texture;
    // A facet atlas only has meaning on its paired model, never a fallback sphere.
    const atlas = entry.asteroid.facetTexture;
    if (atlas) {
      texture.generateMipmaps = false;
      texture.minFilter = THREE.NearestFilter;
      texture.magFilter = THREE.NearestFilter;
      texture.anisotropy = 1;
      texture.needsUpdate = true;
    } else {
      texture.wrapS = THREE.RepeatWrapping;
      texture.needsUpdate = true;
    }
    material.map =
      atlas && entry.mesh.geometry === entry.baseGeometry ? null : texture;
    // One stop of exposure brings out Dawn's dark Ceres mosaic.
    if (material.map) material.color.setScalar(id === 'ceres' ? 2 : 1);
    else material.color.set(entry.asteroid.color);
    material.needsUpdate = true;
  };
  const applyNormalTexture = (id: string, texture: THREE.Texture) => {
    const entry = entries.find((item) => item.asteroid.id === id);
    if (!entry) return;
    const material = entry.mesh.material as THREE.MeshStandardMaterial;
    texture.colorSpace = THREE.NoColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.needsUpdate = true;
    material.normalMap = texture;
    material.normalScale.set(0.72, 0.72);
    material.needsUpdate = true;
  };
  function loadModel(entry: Entry): Promise<void> {
    if (entry.pending) return entry.pending.promise;
    if (
      !entry.asteroid.shapeModel ||
      entry.mesh.geometry !== entry.baseGeometry
    )
      return Promise.resolve();
    const { asteroid, mesh } = entry;
    const controller = new AbortController();
    const promise = (async () => {
      try {
        const response = await fetch(
          `/models/asteroids/${asteroid.shapeModel}.bin?v=shape-v2`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const bytes = await response.arrayBuffer();
        if (disposed || controller.signal.aborted) return;
        const data = parseAsteroidModel(bytes);
        const modelScale = asteroidModelScale(data);
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          'position',
          new THREE.BufferAttribute(data.positions, 3),
        );
        geometry.setAttribute(
          'normal',
          new THREE.BufferAttribute(data.normals, 3),
        );
        geometry.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
        geometry.setIndex(new THREE.BufferAttribute(data.indices, 1));
        // Normalize volume to the catalog mean radius, not an unrelated
        // placeholder axis; otherwise true-size mode silently changes size.
        geometry.scale(modelScale, modelScale, modelScale);
        geometry.computeBoundingSphere();
        geometry.computeBoundingBox();
        mesh.geometry = geometry;
        if (entry.surfaceTexture)
          applySurfaceTexture(asteroid.id, entry.surfaceTexture);
      } catch {
        if (!disposed && !controller.signal.aborted) onModelError();
      }
    })().finally(() => {
      if (entry.pending?.controller === controller) entry.pending = null;
    });
    entry.pending = { controller, promise };
    return promise;
  }
  return {
    setTexture(id: string, texture: THREE.Texture) {
      applySurfaceTexture(id, texture);
    },
    setNormalTexture(id: string, texture: THREE.Texture) {
      applyNormalTexture(id, texture);
    },
    clearTexture(id: string) {
      const entry = entries.find((item) => item.asteroid.id === id);
      if (!entry) return;
      const material = entry.mesh.material as THREE.MeshStandardMaterial;
      entry.surfaceTexture = null;
      material.map = null;
      material.color.set(entry.asteroid.color);
      material.needsUpdate = true;
    },
    clearNormalTexture(id: string) {
      const entry = entries.find((item) => item.asteroid.id === id);
      if (!entry) return;
      const material = entry.mesh.material as THREE.MeshStandardMaterial;
      material.normalMap = null;
      material.needsUpdate = true;
    },
    setFocus(id: string | null) {
      if (disposed || (focused?.asteroid.id ?? null) === id)
        return focused?.pending?.promise ?? Promise.resolve();
      // Navigation can cancel a speculative flight, but a model already
      // requested by the visible scene still has a consumer.
      if (focused?.pending && unseen.has(focused)) {
        focused.pending.controller.abort();
        focused.pending = null;
      }
      focused = entries.find(({ asteroid }) => asteroid.id === id);
      return focused ? loadModel(focused) : Promise.resolve();
    },
    loadVisible(
      camera: THREE.Camera,
      height: number,
      loadStandard: (name: string) => Promise<void>,
      flying = false,
    ) {
      if (
        disposed ||
        !(camera instanceof THREE.PerspectiveCamera) ||
        !scene.visible ||
        !unseen.size ||
        loading >= backgroundLimit
      )
        return;
      // Use the matrices from this render. A label can be hidden or have
      // its anchor offscreen while part of the body is already visible.
      frustum.setFromProjectionMatrix(
        viewProjection.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
      const minDiameter = flying ? flybySurfacePixels : minSurfacePixels;
      const candidates: { entry: Entry; diameter: number }[] = [];
      for (const entry of unseen) {
        const { mesh, root } = entry;
        if (!root.visible || !mesh.visible || !frustum.intersectsObject(mesh))
          continue;
        const depth = -projected
          .setFromMatrixPosition(mesh.matrixWorld)
          .applyMatrix4(camera.matrixWorldInverse).z;
        const diameter =
          (mesh.geometry.boundingSphere!.radius *
            root.scale.x *
            height *
            camera.projectionMatrix.elements[5]) /
          depth;
        if (diameter >= minDiameter) candidates.push({ entry, diameter });
      }
      candidates.sort((a, b) => b.diameter - a.diameter);
      for (const { entry } of candidates) {
        if (loading >= backgroundLimit) break;
        unseen.delete(entry);
        const { texture, normalTexture } = entry.asteroid;
        loading++;
        void Promise.all([
          loadModel(entry),
          texture && loadStandard(texture),
          normalTexture && loadStandard(normalTexture),
        ]).finally(() => loading--);
      }
    },
    localize(t: Translate) {
      for (const { asteroid, label } of entries) {
        label.textContent = t(asteroid.name);
        label.setAttribute(
          'aria-label',
          t('探索{{name}}', { name: t(asteroid.name) }),
        );
      }
    },
    update(
      days: number,
      scale: ScaleMode,
      realSizes: boolean,
      selected: string | null,
      orbits: boolean,
      orbitLineWidth = DEFAULT_ORBIT_LINE_WIDTH,
    ) {
      for (const { asteroid, root, mesh, path } of entries) {
        root.position.set(...asteroidPosition(asteroid, days, scale));
        root.scale.setScalar(displayRadius(asteroid.id, scale, realSizes));
        // Rotation phase is tied to the shared UTC clock. The imported mesh
        // carries the observed body shape; pole orientation remains outside
        // this lightweight catalog snapshot.
        if (asteroid.rotationHours !== null)
          mesh.rotation.y =
            (((days * 24) / asteroid.rotationHours) % 1) * Math.PI * 2;
        path.visible = orbits && selected === asteroid.id;
        setOrbitLineWidth(path, orbitLineWidth);
        if (scale !== lastScale) {
          setOrbitLinePoints(
            path,
            sampleClosedOrbit(
              (phase) =>
                new THREE.Vector3(
                  ...asteroidOrbitPoint(asteroid, phase * Math.PI * 2, scale),
                ),
            ),
          );
        }
      }
      lastScale = scale;
    },
    project(
      camera: THREE.Camera,
      width: number,
      height: number,
      selected: string | null,
      labels: boolean,
      isOccluded: (id: string, center: THREE.Vector3) => boolean,
    ) {
      for (const { asteroid, root, mesh, projectLabel } of entries) {
        projected.copy(root.position);
        projected.y +=
          root.scale.x * mesh.geometry.boundingSphere!.radius * 1.2;
        projected.project(camera);
        // Keep the overview readable; all named asteroids remain pickable and in navigation.
        const enabled = labels && selected === asteroid.id;
        projectLabel(
          projected,
          width,
          height,
          enabled,
          true,
          enabled && isOccluded(asteroid.id, root.position),
        );
      }
    },
    dispose() {
      disposed = true;
      for (const entry of entries) {
        entry.pending?.controller.abort();
        if (entry.mesh.geometry !== entry.baseGeometry) {
          entry.mesh.geometry.dispose();
          entry.mesh.geometry = entry.baseGeometry;
        }
      }
    },
  };
}
