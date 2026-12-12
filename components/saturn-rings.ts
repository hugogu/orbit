import * as THREE from 'three';
import type { Body } from '../lib/solar';
import { oblateScale } from '../lib/planet-terrain';

// The Solar System Scope strip has margins. Its C ring starts near u=.05,
// Cassini Division at .67–.73 and A ring ends at .94 in both resolutions.
// https://pds-rings.seti.org/saturn/saturn_rings_table.html
const startKm = 70800;
const spanKm = 70000;

export function createSaturnRings(
  body: Body,
  globe: THREE.Mesh,
  sunlight: THREE.PointLight,
) {
  const ringMap = { value: null as THREE.Texture | null };
  const sun = new THREE.Vector3();
  const inner = startKm / body.radius;
  const span = spanKm / body.radius;
  const uniforms = {
    ringMap,
    ringSun: { value: sun },
    planetAxes: { value: oblateScale(body.flattening) },
    radialRange: { value: new THREE.Vector2(inner, span) },
  };
  const profile = /* glsl */ `
    uniform sampler2D ringMap;
    uniform vec3 ringSun, planetAxes;
    uniform vec2 radialRange;
    vec4 ringProfile(float radius) {
      float u = (radius - radialRange.x) / radialRange.y;
      // Only the radial coordinate varies. A 2D anisotropic lookup would
      // undersample the narrow bands and shimmer as the view rotates.
      float footprint = length(vec2(dFdx(u), dFdy(u))) * float(textureSize(ringMap, 0).x);
      vec4 band = textureLod(ringMap, vec2(u, 0.5), log2(max(footprint, 1.0)));
      band.a *= smoothstep(0.0, 0.03, u) * (1.0 - smoothstep(0.99, 1.0, u));
      return band;
    }
  `;
  const geometry = new THREE.RingGeometry(inner, inner + span, 256);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 ringPoint;
      void main() {
        ringPoint = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      ${profile}
      varying vec3 ringPoint;
      void main() {
        vec4 band = ringProfile(length(ringPoint.xz));
        // Scale the ray into a unit sphere to include Saturn's polar flattening.
        vec3 p = ringPoint / planetAxes;
        vec3 d = ringSun / planetAxes;
        vec3 closest = p + d * max(0.0, -dot(p, d) / max(dot(d, d), 1e-6));
        float distanceToAxis = length(closest);
        float blur = max(0.012, fwidth(distanceToAxis) * 0.85);
        float light = smoothstep(1.0 - blur, 1.0 + blur, distanceToAxis) * length(ringSun);
        float elevation = gl_FrontFacing ? ringSun.y : -ringSun.y;
        float reflection = smoothstep(-0.02, 0.02, elevation);
        float transmission = 0.52 * (1.0 - 0.7 * band.a);
        float brightness = mix(transmission, 1.0, reflection) * (0.62 + 1.3 * abs(elevation));
        gl_FragColor = vec4(band.rgb * (0.07 + light * brightness), band.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.setScalar(body.size);
  mesh.visible = false;

  // Either object can be outside the frustum in a close-up.
  mesh.onBeforeRender = globe.onBeforeRender = () => {
    if (sunlight.visible && mesh.visible) {
      sunlight.getWorldPosition(sun);
      mesh.worldToLocal(sun).normalize();
    } else sun.set(0, 0, 0);
  };

  const surface = globe.material as THREE.MeshStandardMaterial;
  const previous = surface.onBeforeCompile.bind(surface);
  const key = surface.customProgramCacheKey();
  surface.customProgramCacheKey = () => key + '-saturn-ring-shadow';
  surface.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'varying vec3 globePoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nglobePoint = position;',
      );
    shader.fragmentShader =
      profile +
      'varying vec3 globePoint;\n' +
      shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `
        #include <lights_fragment_end>
        // Intersect the sunward ray with the equator. Sample outside the
        // conditional so the texture derivatives remain valid at the edge.
        vec3 site = normalize(globePoint) * planetAxes;
        float travel = abs(site.y) / max(abs(ringSun.y), 1e-5);
        float opacity = ringProfile(length(site.xz + travel * ringSun.xz)).a;
        if (site.y * ringSun.y < 0.0) {
          reflectedLight.directDiffuse *= 1.0 - opacity;
          reflectedLight.directSpecular *= 1.0 - opacity;
        }
        `,
      );
  };
  return {
    mesh,
    setMap(this: void, texture: THREE.Texture) {
      ringMap.value = texture;
      mesh.visible = true;
    },
  };
}
