import * as THREE from 'three';
import { outerStructures } from '../lib/display-scale';
import { bodies, type RegionId } from '../lib/solar';
import { ASTEROID_BELT_ILLUSTRATED_RADII } from './asteroid-belt';

export const oortRadii = [190, 228] as const;
const orbit = (id: string) => bodies.find((body) => body.id === id)!.distance;

// The structure tour uses the illustrated layout. Keep each highlight tied
// to its population so zooming or orbiting the camera cannot displace it.
const regions = {
  inner: {
    radii: [orbit('mercury') * 0.8, orbit('mars') * 1.12],
    color: 0xffb766,
  },
  asteroids: { radii: ASTEROID_BELT_ILLUSTRATED_RADII, color: 0xffbf80 },
  outer: {
    radii: [orbit('jupiter') * 0.94, orbit('neptune') * 1.04],
    color: 0x6cc8ff,
  },
  kuiper: { radii: outerStructures.kuiper.illustrated, color: 0x55d6f6 },
  scattered: { radii: outerStructures.scattered.illustrated, color: 0xb698ff },
  heliosphere: {
    radii: outerStructures.heliosphere.illustrated,
    color: 0x53e2d0,
  },
  oort: { radii: oortRadii, color: 0xa6c3ff },
} as const;

const spherical = (id: RegionId) => id === 'heliosphere' || id === 'oort';

// A positive view offset moves the projected origin up. The desktop
// timeline needs more room below, the portrait picker needs more above.
export function regionOffset(width: number, height: number) {
  if (width <= 600 && height >= width) return -44;
  if (height <= 600) return -6;
  return 40;
}

export function regionDistance(
  id: RegionId,
  width: number,
  height: number,
  fov: number,
  top: boolean,
) {
  const radius = regions[id].radii[1];
  const focal = height / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
  // Leave room for both rails on desktop and for the controls on phones.
  const rail =
    width <= 600 || height <= 600
      ? 0
      : width <= 900
        ? 190
        : width <= 1100
          ? 270
          : 320;
  const halfWidth = Math.max(width * 0.21, width / 2 - rail) * 0.93;
  const portrait = width <= 600 && height >= width;
  const margin = portrait ? 164 : height <= 600 ? 108 : 158;
  const halfHeight = Math.max(1, Math.min(height * 0.29, height / 2 - margin));
  const horizontal = Math.hypot(1, focal / halfWidth);
  // The near edge of a tilted disc projects lower than the far edge rises.
  const vertical =
    spherical(id) || top
      ? Math.hypot(1, focal / halfHeight)
      : 0.86 + (0.54 * focal) / halfHeight;
  return radius * Math.max(horizontal, vertical);
}

const neighbors: Partial<Record<RegionId, string[]>> = {
  inner: ['mercury', 'venus', 'earth', 'mars'],
  asteroids: ['mars', 'jupiter'],
  outer: ['jupiter', 'saturn', 'uranus', 'neptune'],
  kuiper: ['neptune', 'pluto'],
};

export function regionLabel(id: RegionId, body: string) {
  return body === 'sun' || !!neighbors[id]?.includes(body);
}

export function createStructureFocus(scene: THREE.Object3D) {
  const tint = { value: new THREE.Color() };
  const edge = { value: 0 };
  const common = {
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: { tint, edge },
  };
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.24, 2.24),
    new THREE.ShaderMaterial({
      ...common,
      side: THREE.DoubleSide,
      vertexShader: `varying vec2 disc;
        void main() {
          disc = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `varying vec2 disc;
        uniform vec3 tint;
        uniform float edge;
        void main() {
          float r = length(disc);
          float span = 1. - edge;
          float d = min(r - edge, 1. - r);
          float width = max(fwidth(r), 0.0001);
          float feather = min(0.06, span * 0.25);
          float fill = smoothstep(-feather, feather, d);
          float rim = exp(-abs(d) / width);
          float light = exp(-abs(d) / feather);
          gl_FragColor = vec4(tint, 0.105 * fill + 0.32 * rim + 0.14 * light);
          #include <colorspace_fragment>
        }`,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  // A limb brightened by the longer path through the shell keeps the
  // interior transparent and the heliopause distinct from the Oort cloud.
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 80),
    new THREE.ShaderMaterial({
      ...common,
      vertexShader: `varying vec3 n;
        varying vec3 eye;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          eye = -mv.xyz;
          n = normalMatrix * normal;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying vec3 n;
        varying vec3 eye;
        uniform vec3 tint;
        uniform float edge;
        void main() {
          float mu = clamp(dot(normalize(n), normalize(eye)), 0., 1.);
          float limb = 1. - mu;
          float alpha = 0.026 + 0.12 * limb;
          if (edge < 1.) {
            float path = mu - sqrt(max(0., mu * mu + edge * edge - 1.));
            alpha = 0.36 * path;
          } else {
            alpha += 0.26 * pow(limb, 4.) + 0.42 * pow(limb, 18.);
          }
          gl_FragColor = vec4(tint, alpha);
          #include <colorspace_fragment>
        }`,
    }),
  );
  plane.visible = shell.visible = false;
  scene.add(plane, shell);
  let active: RegionId | null = null;
  return (id: RegionId | null) => {
    if (active === id) return;
    active = id;
    shell.visible = !!id && spherical(id);
    plane.visible = !!id && !shell.visible;
    if (!id) return;
    const {
      radii: [inner, outer],
      color,
    } = regions[id];
    tint.value.setHex(color);
    edge.value = inner / outer;
    (shell.visible ? shell : plane).scale.setScalar(outer);
  };
}
