import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { InteriorLayer } from '../lib/body-interiors';
import { interiorMaterial } from './interior-material';
import type { InteriorView } from './body-interior';

export type InteriorState = InteriorView & {
  layers: readonly InteriorLayer[];
  panel: React.RefObject<HTMLElement | null>;
  compact: boolean;
  select: (index: number) => void;
};

function hemisphere(radius: number) {
  return new THREE.SphereGeometry(radius, 96, 64, -Math.PI / 2, Math.PI);
}

// A plane x units from the centre cuts a sphere of radius r in a circle
// of radius sqrt(r² - x²). Move both edges of each annulus with the cut.
function sliceFace(face: THREE.RingGeometry, x: number) {
  const { innerRadius, outerRadius, thetaSegments } = face.parameters;
  const vertices = face.getAttribute('position');
  for (const [row, r] of [innerRadius, outerRadius].entries()) {
    const radius = Math.sqrt(Math.max(0, r * r - x * x));
    for (let i = 0; i <= thetaSegments; i++) {
      const angle = (i / thetaSegments) * Math.PI * 2;
      vertices.setXYZ(
        row * (thetaSegments + 1) + i,
        x,
        radius * Math.sin(angle),
        -radius * Math.cos(angle),
      );
    }
  }
  vertices.needsUpdate = true;
  face.computeBoundingSphere();
}

// Each shell opens towards +X. Keep the inner wall even when assembled:
// once pulled apart the eye can see all the way into the bowl.
function interiorShell(
  layer: InteriorLayer,
  inner: number,
  exterior?: THREE.Material,
) {
  const { radius } = layer;
  const group = new THREE.Group();
  const surface = new THREE.Mesh(
    inner && !exterior
      ? hemisphere(radius)
      : new THREE.SphereGeometry(radius, 96, 64),
    exterior ?? interiorMaterial(layer, inner),
  );
  group.add(surface);
  let face;
  if (inner) {
    const wall = new THREE.Mesh(
      hemisphere(inner),
      interiorMaterial(layer, inner, THREE.BackSide),
    );
    face = new THREE.RingGeometry(inner, radius, 128);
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
  return { group, surface, rim, face };
}

export function createInteriorScene(
  root: THREE.Group,
  mesh: THREE.Mesh,
  layers: readonly InteriorLayer[],
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  radius: number,
  lights: readonly THREE.Light[],
) {
  const saved = {
    position: camera.position.clone(),
    center: root.position.clone(),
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
  // Keep the Explorer lights in world space when drawing the cutaway last.
  const foreground = new THREE.Group();
  foreground.add(model, ...lights.map((light) => light.clone()));
  root.parent!.add(foreground);
  root.visible = false;
  // Flush residual drag before framing and before a subsequent reset.
  controls.enableDamping = false;
  controls.update();
  controls.enablePan = false;
  camera.near = radius * 0.02;

  // Share the live surface material (including normal maps, lighting and
  // texture upgrades). Only the inspection sphere is cut by this plane.
  const exterior = mesh.material as THREE.Material;
  const previousPlanes = exterior.clippingPlanes;
  const plane = new THREE.Plane(
    new THREE.Vector3(-1, 0, 0).applyQuaternion(model.quaternion),
  );
  exterior.clippingPlanes = [plane];
  let length = 0;
  const shells = layers.map((layer, index) => {
    const shell = interiorShell(
      layer,
      layers[index + 1]?.radius ?? 0,
      index === 0 ? exterior : undefined,
    );
    shell.group.userData.index = index;
    model.add(shell.group);
    // Leave space for the next bowl and the projected lip of this one.
    if (index)
      length += (layers[index - 1].radius * 0.55 + layer.radius + 0.16) / 0.84;
    return { ...shell, offset: length };
  });
  const surface = shells[0].surface;
  const localRotation = model.quaternion.clone().invert();
  const offset = new THREE.Vector3();
  const initialDistance = saved.position.distanceTo(saved.target);
  let distance = initialDistance;
  let reset = -1;
  let amount = 0;
  let progress = 0;
  let cut = -1;
  return {
    root,
    render(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
      const clipping = renderer.localClippingEnabled;
      const autoClear = renderer.autoClear;
      try {
        foreground.visible = false;
        renderer.render(scene, camera);
        // Nearby orbits can otherwise run right through the exposed layers.
        foreground.visible = true;
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.localClippingEnabled = true;
        renderer.render(foreground, camera);
      } finally {
        foreground.visible = true;
        renderer.autoClear = autoClear;
        renderer.localClippingEnabled = clipping;
      }
    },
    pick(ray: THREE.Raycaster) {
      // Raycasting does not run the fragment shader's clipping test.
      return ray
        .intersectObject(model, true)
        .find(
          ({ object, point }) =>
            object.visible &&
            (object !== surface || plane.distanceToPoint(point) >= 0),
        )?.object.parent?.userData.index as number | undefined;
    },
    update(state: InteriorState, width: number, height: number, step = 1) {
      model.position.copy(root.position);
      mesh.getWorldQuaternion(surface.quaternion).premultiply(localRotation);
      progress = Math.min(1, progress + step);
      const nextCut = 1 - THREE.MathUtils.smoothstep(progress, 0.18, 1);
      const target = state.amount / 100;
      if (progress === 1)
        amount += THREE.MathUtils.clamp(target - amount, -step * 3, step * 3);
      const center = Math.max(
        0,
        (length * amount + layers[layers.length - 1].radius - 1) / 2,
      );
      shells.forEach(({ group, rim, offset, face }, i) => {
        group.position.x = amount * offset - center;
        if (face && cut !== nextCut) sliceFace(face, nextCut);
        rim.visible = nextCut === 0 && state.selected === i;
      });
      cut = nextCut;
      plane.constant =
        -plane.normal.dot(model.position) + radius * (cut - center);

      const panel = state.panel.current?.getBoundingClientRect();
      // The guide sits below the globe on phones and beside it in landscape.
      const below = state.compact && (!panel || panel.left < width / 2);
      const top = state.compact ? Math.min(148, height * 0.16) : 104;
      const bottom = below
        ? (panel?.top ?? height) - 8
        : state.compact
          ? height - 76
          : height - 185;
      // Allow for the catalogue on the left and the view tools beside the dossier.
      const left = state.compact ? 24 : 240;
      const right = below
        ? width - 24
        : (panel?.left ?? width) - (state.compact ? 12 : 80);
      const w = Math.max(1, right - left);
      const h = Math.max(1, bottom - top);
      const focal =
        height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      const fit =
        radius *
        (1 + center * 0.6 + 2 * focal * Math.max(1 / h, (1 + center) / w));
      const focus = THREE.MathUtils.smoothstep(progress, 0, 0.8);
      // Zoom from the current Explorer pose, including any pan. A geometric
      // interpolation also works for a true-size moon seen from far away.
      const nextDistance =
        focus === 1 ? fit : initialDistance * (fit / initialDistance) ** focus;
      offset.subVectors(camera.position, controls.target);
      if (reset !== state.reset) {
        reset = state.reset;
        offset.copy(direction).multiplyScalar(nextDistance);
      } else offset.multiplyScalar(nextDistance / distance);
      distance = nextDistance;
      controls.minDistance = radius * (1.2 + center);
      controls.target
        .subVectors(saved.target, saved.center)
        .multiplyScalar(((1 - focus) * nextDistance) / initialDistance)
        .add(root.position);
      camera.position.copy(controls.target).add(offset);
      const shiftX = (width - left - right) / 2;
      camera.setViewOffset(
        width,
        height,
        shiftX * focus,
        ((height - top - bottom) / 2) * focus,
        width,
        height,
      );
      controls.update();
      return progress < 1 || amount !== target;
    },
    dispose() {
      root.visible = true;
      foreground.removeFromParent();
      exterior.clippingPlanes = previousPlanes;
      model.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          if (object.material !== exterior) object.material.dispose();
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
