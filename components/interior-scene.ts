import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { InteriorLayer } from '../lib/body-interiors';
import { interiorMaterial } from './interior-material';
import type { InteriorView } from './body-interior';

export type InteriorState = InteriorView & {
  layers: readonly InteriorLayer[];
  space: React.RefObject<HTMLDivElement | null>;
  select: (index: number) => void;
};

function sphere(radius: number, whole: boolean) {
  const geometry = whole
    ? new THREE.SphereGeometry(radius, 96, 64)
    : new THREE.SphereGeometry(radius, 96, 64, -Math.PI / 2, Math.PI);
  // SphereGeometry stretches a full map across even a partial longitude arc.
  if (!whole) {
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setX(i, 0.25 + 0.5 * uv.getX(i));
  }
  return geometry;
}

// Each shell opens towards +X. Keep the inner wall even when assembled:
// once pulled apart the eye can see all the way into the bowl.
export function interiorShell(layer: InteriorLayer, inner: number) {
  const { radius } = layer;
  const group = new THREE.Group();
  const surface = new THREE.Mesh(
    sphere(radius, !inner),
    interiorMaterial(layer, inner),
  );
  group.add(surface);
  if (inner) {
    const wall = new THREE.Mesh(
      sphere(inner, false),
      interiorMaterial(layer, inner, THREE.BackSide),
    );
    const face = new THREE.RingGeometry(inner, radius, 128);
    face.rotateY(Math.PI / 2);
    group.add(wall, new THREE.Mesh(face, interiorMaterial(layer, inner)));
  }
  const rim = new THREE.Mesh(
    inner
      ? new THREE.TorusGeometry(radius, 0.01, 8, 128)
      : new THREE.SphereGeometry(radius + 0.014, 64, 32),
    new THREE.MeshBasicMaterial({
      color: '#fff4c9',
      side: inner ? THREE.FrontSide : THREE.BackSide,
    }),
  );
  rim.rotation.y = Math.PI / 2;
  group.add(rim);
  return { group, surface, rim };
}

export function createInteriorScene(
  root: THREE.Group,
  mesh: THREE.Mesh,
  layers: readonly InteriorLayer[],
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  radius: number,
) {
  const saved = {
    position: camera.position.clone(),
    target: controls.target.clone(),
    near: camera.near,
    minDistance: controls.minDistance,
    pan: controls.enablePan,
    damping: controls.enableDamping,
  };
  const direction = saved.position.clone().sub(saved.target).normalize();
  const model = new THREE.Group();
  model.position.copy(root.position);
  model.scale.setScalar(radius);
  model.quaternion.copy(camera.quaternion);
  model.rotateZ(-0.17);
  model.rotateY(-0.55);
  root.parent!.add(model);
  root.visible = false;
  // Flush residual drag before framing and before a subsequent reset.
  controls.enableDamping = false;
  controls.update();
  controls.enablePan = false;
  controls.target.copy(root.position);
  camera.near = radius * 0.02;

  let length = 0;
  const shells = layers.map((layer, index) => {
    const shell = interiorShell(layer, layers[index + 1]?.radius ?? 0);
    shell.group.userData.index = index;
    model.add(shell.group);
    // Leave space for the next bowl and the projected lip of this one.
    if (index)
      length += (layers[index - 1].radius * 0.55 + layer.radius + 0.16) / 0.84;
    return { ...shell, offset: length };
  });
  let distance = 0;
  let reset = -1;
  let amount = 0;
  return {
    root,
    // The exploded shells occupy the same space as nearby orbits and moons.
    // Draw them last with their own depth, still using the main camera and canvas.
    render(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
      const autoClear = renderer.autoClear;
      try {
        model.visible = false;
        renderer.render(scene, camera);
        model.visible = true;
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(model, camera);
      } finally {
        model.visible = true;
        renderer.autoClear = autoClear;
      }
    },
    pick(ray: THREE.Raycaster) {
      return ray.intersectObject(model, true).find((hit) => hit.object.visible)
        ?.object.parent?.userData.index as number | undefined;
    },
    update(state: InteriorState, width: number, height: number, step = 1) {
      const map = (
        mesh.material as THREE.MeshBasicMaterial | THREE.MeshStandardMaterial
      ).map;
      const outer = shells[0].surface.material;
      if (outer.map !== map) {
        outer.map = map;
        outer.color.set(map ? '#ffffff' : layers[0].color);
        outer.needsUpdate = true;
      }
      const target = state.amount / 100;
      amount += THREE.MathUtils.clamp(target - amount, -step, step);
      const center = Math.max(
        0,
        (length * amount + layers[layers.length - 1].radius - 1) / 2,
      );
      shells.forEach(({ group, rim, offset }, i) => {
        group.position.x = amount * offset - center;
        rim.visible = state.selected === i;
      });
      const space = state.space.current;
      if (!space) return;
      const w = Math.max(1, space.clientWidth);
      const h = Math.max(1, space.clientHeight);
      const focal =
        height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      const nextDistance =
        radius *
        (1 + center * 0.6 + 2 * focal * Math.max(1 / h, (1 + center) / w));
      const offset = camera.position.clone().sub(controls.target);
      if (reset !== state.reset) {
        reset = state.reset;
        offset.copy(direction).multiplyScalar(nextDistance);
      } else offset.multiplyScalar(nextDistance / distance);
      distance = nextDistance;
      controls.minDistance = radius * (1.2 + center);
      camera.position.copy(controls.target).add(offset);
      camera.setViewOffset(
        width,
        height,
        (width - w) / 2 - space.offsetLeft,
        (height - h) / 2 - space.offsetTop,
        width,
        height,
      );
      controls.update();
    },
    dispose() {
      root.visible = true;
      model.removeFromParent();
      model.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });
      camera.position.copy(saved.position);
      controls.target.copy(saved.target);
      controls.enablePan = saved.pan;
      controls.enableDamping = saved.damping;
      controls.minDistance = saved.minDistance;
      camera.near = saved.near;
      camera.clearViewOffset();
      controls.update();
    },
  };
}
