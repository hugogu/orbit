import * as THREE from 'three';
import { oblateScale } from '../lib/planet-terrain';
import type { Body } from '../lib/solar';

/** Illustrative limb scattering in the same oblate frame as the surface. */
export function createEarthAtmosphere(body: Body, sunlight: THREE.PointLight) {
  const eye = new THREE.Vector3();
  const sun = new THREE.Vector3();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.035, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: { eye: { value: eye }, sun: { value: sun } },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `
        varying vec3 shell;
        void main() {
          shell = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 shell;
        uniform vec3 eye, sun;
        void main() {
          // Tangent radius along the view ray, including close perspectives.
          vec3 ray = normalize(shell - eye);
          vec3 tangent = shell - ray * dot(shell, ray);
          float r = length(tangent);
          float sunHeight = dot(tangent, sun);
          float day = smoothstep(-0.15, 0.32, sunHeight) * length(sun);
          float inner = smoothstep(0.90, 1.0, r);
          float outer = 1.0 - smoothstep(1.0, 1.033, r);
          float density = inner * outer * exp(-abs(r - 1.0) * 58.0);
          vec3 color = mix(vec3(0.98, 0.48, 0.23), vec3(0.30, 0.64, 1.0),
                           smoothstep(-0.09, 0.18, sunHeight));
          gl_FragColor = vec4(color, density * day * 0.78);
        }
      `,
    }),
  );
  mesh.scale.copy(oblateScale(body.flattening)).multiplyScalar(body.size);
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    camera.getWorldPosition(eye);
    mesh.worldToLocal(eye);
    if (sunlight.visible) {
      sunlight.getWorldPosition(sun);
      mesh.worldToLocal(sun).normalize();
    } else sun.set(0, 0, 0);
  };
  return mesh;
}
