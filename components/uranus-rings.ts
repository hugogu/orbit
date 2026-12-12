import * as THREE from 'three';
import type { Body } from '../lib/solar';
import { epsilonRingRadii, uranusRings } from '../lib/uranus-ring';

/** One equatorial annulus, with the density profile evaluated in planet radii. */
export function createUranusRings(body: Body, sunlight: THREE.PointLight) {
  const bands = uranusRings.map(
    ([, radius, width, illustratedWidth, opacity]) =>
      new THREE.Vector4(
        radius / body.radius,
        width / body.radius,
        illustratedWidth ?? width / body.radius,
        opacity,
      ),
  );
  const sunDirection = new THREE.Vector3();
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      bands: { value: bands },
      realSizes: { value: false },
      sunDirection: { value: sunDirection },
    },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 point;
      uniform vec4 bands[${bands.length}];
      uniform bool realSizes;
      uniform vec3 sunDirection;

      void main() {
        float radius = length(point);
        float pixel = length(vec2(dFdx(radius), dFdy(radius)));
        float density = 0.0;
        for (int i = 0; i < ${bands.length}; i++) {
          vec4 band = bands[i];
          float width = realSizes ? band.y : band.z;
          // Filter narrow ringlets across a pixel, preserving integrated opacity.
          float spread = length(vec2(width, pixel));
          float offset = abs(radius - band.x) / spread;
          float profile = 1.0 - smoothstep(0.0, 1.0, offset);
          // A faint shoulder around the illustrated cores softens the gaps.
          if (!realSizes && band.z > band.y) {
            profile += 0.14 * (1.0 - smoothstep(0.0, 3.2, offset));
          }
          density += band.w * profile * width / spread;
        }

        // The planet shadows only the part behind it along the solar ray.
        float sunward = dot(point, sunDirection.xy);
        float behind = min(0.0, sunward);
        float clearance = dot(point, point) - behind * behind;
        float lit = smoothstep(0.93, 1.07, clearance) * length(sunDirection);
        float incidence = abs(sunDirection.z);
        float light = lit * (0.6 + 0.4 * incidence) * (0.9 + 0.28 * sunward);
        vec3 dust = mix(vec3(0.54, 0.64, 0.71), vec3(0.96, 0.9, 0.8), density);
        vec3 colour = mix(vec3(0.13, 0.17, 0.21), dust, min(light, 1.0));
        gl_FragColor = vec4(colour, min(density, 1.0));
      }
    `,
  });
  // Leave room on both sides for the diffuse zeta ring and the filter kernel.
  const { outer } = epsilonRingRadii(1, body.radius, false);
  const geometry = new THREE.RingGeometry(1.35, outer + 0.1, 96);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.setScalar(body.size);
  mesh.rotation.x = -Math.PI / 2;
  mesh.onBeforeRender = () => {
    if (sunlight.visible) {
      sunlight.getWorldPosition(sunDirection);
      mesh.worldToLocal(sunDirection).normalize();
    } else sunDirection.set(0, 0, 0);
  };
  return mesh;
}
