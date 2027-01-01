import * as THREE from 'three';
import type { Translate } from '@/lib/i18n';
import {
  matchPolarisGuide,
  polarisPointerArc,
  polarisStarState,
  type PolarisGuideStatus,
} from '@/lib/polaris-guide';
import type { StarCatalog } from '@/lib/star-catalog';
import { createSceneLabel } from './scene-label';

const radius = 4000;
const pointerSegments = 8;
const extensionSegments = 20;
const color = 0x9bdde7;

export function createPolarisGuide(
  group: THREE.Group,
  labelLayer: HTMLElement,
  onStatus: (status: PolarisGuideStatus) => void,
) {
  const vertices = new THREE.BufferAttribute(
    new Float32Array((pointerSegments + extensionSegments) * 6),
    3,
  ).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry().setAttribute(
    'position',
    vertices,
  );
  const material = new THREE.LineBasicMaterial({ color, depthWrite: false });
  const lines = new THREE.LineSegments(geometry, material);
  lines.visible = false;
  lines.frustumCulled = false;
  group.add(lines);

  const markers = document.createElement('div');
  markers.className = 'polaris-guide-markers';
  markers.setAttribute('aria-hidden', 'true');
  markers.hidden = true;
  labelLayer.appendChild(markers);

  const targets: {
    position: THREE.Vector3;
    motion: THREE.Vector3;
    direction: THREE.Vector3;
    name: string;
    label: HTMLSpanElement;
    place: ReturnType<typeof createSceneLabel>;
  }[] = [];
  const projected = new THREE.Vector3();
  const start = new THREE.Vector3();
  const end = new THREE.Vector3();
  let aboveHorizon: THREE.Vector3[] = [];
  let statusKey = '';

  function report(status: PolarisGuideStatus) {
    const key = typeof status === 'string' ? status : status.join(',');
    if (key !== statusKey) onStatus(status);
    statusKey = key;
  }

  return {
    load(
      catalog: StarCatalog,
      positions: Float32Array,
      motions: Float32Array,
      t: Translate,
    ) {
      for (const { star, offset } of matchPolarisGuide(catalog)) {
        const marker = document.createElement('span');
        marker.className = 'polaris-guide-marker';
        marker.style.display = 'none';
        const label = document.createElement('span');
        label.textContent = t(star.name);
        marker.appendChild(label);
        markers.appendChild(marker);
        targets.push({
          position: new THREE.Vector3().fromArray(positions, offset),
          motion: new THREE.Vector3().fromArray(motions, offset),
          direction: new THREE.Vector3(),
          name: star.name,
          label,
          place: createSceneLabel(marker),
        });
      }
    },
    localize(t: Translate) {
      for (const target of targets) target.label.textContent = t(target.name);
    },
    hide() {
      if (!statusKey) return;
      markers.hidden = true;
      lines.visible = false;
      aboveHorizon = [];
      statusKey = '';
    },
    directions() {
      return aboveHorizon.map((direction) => direction.clone());
    },
    update(
      camera: THREE.Camera,
      width: number,
      height: number,
      up: THREE.Vector3,
      years: number,
      isOccluded: (direction: THREE.Vector3) => boolean,
    ) {
      if (!targets.length) {
        report('unavailable');
        return;
      }
      markers.hidden = false;
      aboveHorizon = [];
      const states = targets.map((target) => {
        const direction = target.direction
          .copy(target.position)
          .addScaledVector(target.motion, years)
          .normalize();
        if (direction.dot(up) >= 0) aboveHorizon.push(direction);
        projected.copy(direction).multiplyScalar(radius).project(camera);
        const state = polarisStarState(direction, up, projected, isOccluded);
        target.place(projected, width, height, state === 'inFrame');
        if (state === 'inFrame')
          target.label.classList.toggle('align-left', projected.x > 0.55);
        return state;
      });

      const [merak, dubhe, polaris] = targets.map(({ direction }) => direction);
      const { axis, separation, extension } = polarisPointerArc(
        merak,
        dubhe,
        polaris,
      );
      let count = 0;
      function writeArc(
        origin: THREE.Vector3,
        angle: number,
        segments: number,
        fraction: number,
      ) {
        for (let index = 0; index < segments; index++) {
          start.copy(origin).applyAxisAngle(axis, (angle * index) / segments);
          end
            .copy(origin)
            .applyAxisAngle(axis, (angle * (index + fraction)) / segments);
          const from = start.dot(up),
            to = end.dot(up);
          if (from < 0 && to < 0) continue;
          if (from < 0) start.lerp(end, from / (from - to)).normalize();
          if (to < 0) end.lerp(start, to / (to - from)).normalize();
          vertices.setXYZ(
            count++,
            start.x * radius,
            start.y * radius,
            start.z * radius,
          );
          vertices.setXYZ(
            count++,
            end.x * radius,
            end.y * radius,
            end.z * radius,
          );
        }
      }
      writeArc(merak, separation, pointerSegments, 1);
      writeArc(dubhe, extension, extensionSegments, 0.6);
      geometry.setDrawRange(0, count);
      vertices.needsUpdate = true;
      lines.visible = count > 0;
      report(states);
    },
    dispose() {
      markers.remove();
      lines.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
