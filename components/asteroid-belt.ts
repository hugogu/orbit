import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { asteroidRegolith } from './asteroid-regolith';
import { AU_SCENE_UNITS } from '@/lib/display-scale';

const COUNT = 1800;
const VARIANTS = 6;
const INNER_RADIUS = 76;
const OUTER_RADIUS = 83;
const MARKER_SIZE = 2.4;
const MARKER_OPACITY = 0.58;
const SPIN_TURNS_PER_DAY = [2, 3, 4, 6, 8, 12];
// The schematic annulus stands in for the main belt's approximate 2.1-3.3 AU.
const INNER_AU = 2.1;
const OUTER_AU = 3.3;
export const ASTEROID_BELT_ILLUSTRATED_RADII = [
  INNER_RADIUS,
  OUTER_RADIUS,
] as const;
export const ASTEROID_BELT_DISTANCE_RADII = [
  INNER_AU * AU_SCENE_UNITS,
  OUTER_AU * AU_SCENE_UNITS,
] as const;
// Conservative bound on the largest rock: the unit shapes reach about 1.49
// before the per-instance scale, which itself peaks just above 0.107.
// `createAsteroidBelt` uses it as the real-size reference; the belt test keeps
// it above every deformed vertex so the bound can never silently go stale.
export const ASTEROID_BELT_MAX_RADIUS = 0.16;

// Both shaders place the authored annulus on the active radius range, so they
// share one remapping helper instead of repeating the source radii.
const remapShader = `
  vec2 beltRemapRadius(vec2 plane, vec2 radii) {
    float sourceRadius = max(length(plane), 0.0001);
    float radiusT = clamp(
      (sourceRadius - ${INNER_RADIUS.toFixed(1)}) / ${(
        OUTER_RADIUS - INNER_RADIUS
      ).toFixed(1)},
      0.0,
      1.0
    );
    return plane * (mix(radii.x, radii.y, radiusT) / sourceRadius);
  }
`;

const motionShader = `
  uniform vec2 beltTime;
  uniform vec2 beltRadii;
  uniform float beltSizeScale;
  attribute vec2 beltMotion;
${remapShader}
  mat3 beltRotateY(float angle) {
    float c = cos(angle), s = sin(angle);
    return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
  }
  mat4 beltInstanceMatrix() {
    float orbit = 6.28318530718 * (fract(beltTime.x * beltMotion.x) + beltTime.y * beltMotion.x);
    float spin = 6.28318530718 * fract(beltTime.y * beltMotion.y);
    mat3 orbitRotation = beltRotateY(orbit);
    mat3 orientation = mat3(instanceMatrix);
    vec3 size = vec3(length(orientation[0]), length(orientation[1]), length(orientation[2]));
    orientation[0] /= size.x;
    orientation[1] /= size.y;
    orientation[2] /= size.z;
    size *= beltSizeScale;
    // Rotate before applying the unequal axis scales, so there is no shear.
    mat3 basis = orbitRotation * orientation * beltRotateY(spin);
    vec3 center = instanceMatrix[3].xyz;
    center.xz = beltRemapRadius(center.xz, beltRadii);
    return mat4(
      vec4(basis[0] * size.x, 0.0),
      vec4(basis[1] * size.y, 0.0),
      vec4(basis[2] * size.z, 0.0),
      vec4(orbitRotation * center, 1.0)
    );
  }
`;

function rockGeometry(variant: number, detail: number) {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  const positions = geometry.getAttribute('position');
  const point = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i);
    // Deform by direction, not vertex index, so duplicated face/seam vertices
    // stay joined and both detail levels describe the same underlying rock.
    const radius =
      1 +
      0.16 * Math.sin(point.x * 3.7 + point.y * 2.3 + variant * 1.7) +
      0.12 * Math.cos(point.z * 4.1 - point.y * 3.2 + variant * 0.9);
    point.multiplyScalar(radius);
    positions.setXYZ(
      i,
      point.x * (1 + variant * 0.09),
      point.y * (0.72 + (variant % 3) * 0.12),
      point.z * (0.82 + (variant % 2) * 0.13),
    );
  }
  // Average normals across the duplicate vertices of the icosahedron, even
  // along UV seams. Keep some face normal so the broken edges still read.
  const surface = new THREE.BufferGeometry();
  surface.setAttribute('position', positions);
  const welded = mergeVertices(surface);
  welded.computeVertexNormals();
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute('normal');
  const smooth = welded.getAttribute('normal');
  const direction = new THREE.Vector3();
  for (let i = 0; i < normals.count; i++) {
    direction.fromBufferAttribute(smooth, welded.index!.getX(i));
    point.fromBufferAttribute(normals, i).lerp(direction, 0.77).normalize();
    normals.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.computeBoundingSphere();
  return geometry;
}

// Keep the texture and instance streams independent of each other and of
// the scene's seed, which also places every population beyond the belt.
function appearanceRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** Decorative population in illustrated scene units, not measured bodies. */
export function createAsteroidBelt(positionRandom: () => number) {
  const root = new THREE.Group();
  root.name = 'asteroid-belt';
  const surface = asteroidRegolith(appearanceRandom(1627));
  const material = new THREE.MeshStandardMaterial({
    // InstancedMesh supplies instanceColor. Enabling vertexColors would
    // multiply it by a separate color attribute that these rocks don't have.
    normalMap: surface,
    roughness: 1,
    metalness: 0,
  });
  // Split whole/fractional days so slow motion stays smooth across 1700–2200.
  // Integer spin turns/day make the fractional-day wrap continuous.
  const time = { value: new THREE.Vector2() };
  const beltRadii = {
    value: new THREE.Vector2(...ASTEROID_BELT_ILLUSTRATED_RADII),
  };
  const beltSizeScale = { value: 1 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.beltTime = time;
    shader.uniforms.beltRadii = beltRadii;
    shader.uniforms.beltSizeScale = beltSizeScale;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${motionShader}`)
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        vNormalMapUv.x += fract(instanceMatrix[3].x * 7.31);`,
      )
      .replace(
        'void main() {',
        'void main() {\nmat4 beltMatrix = beltInstanceMatrix();',
      );
    // Repeat the relief at grain scale. Mipmaps remove the fine layer first.
    // The mirrored latitude wrap reverses its north/south slope on odd tiles.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `vec4 rock = texture2D(normalMap, vNormalMapUv);
       vec2 grainUv = vNormalMapUv * 6.0;
       vec4 grit = texture2D(normalMap, grainUv);
       vec2 gritSlope = grit.xy * 2.0 - 1.0;
       gritSlope.y *= 1.0 - 2.0 * mod(floor(grainUv.y), 2.0);
       vec3 slope = rock.xyz * 2.0 - 1.0;
       slope.xy += gritSlope * 0.58;
       normal = normalize(tbn * slope);
       diffuseColor.rgb *= rock.a * (0.44 + grit.a);
       // A neutral fill keeps unresolved silhouettes legible in the overview.
       totalEmissiveRadiance += 0.32 * diffuseColor.rgb * smoothstep(8.0, 34.0, length(vViewPosition));`,
    );
    // Keep positions, lighting normals, and world coordinates on one transform.
    for (const chunk of [
      'defaultnormal_vertex',
      'project_vertex',
      'worldpos_vertex',
    ] as const)
      shader.vertexShader = shader.vertexShader.replace(
        `#include <${chunk}>`,
        THREE.ShaderChunk[chunk].replaceAll('instanceMatrix', 'beltMatrix'),
      );
  };
  material.customProgramCacheKey = () => 'asteroid-belt-regolith-v2';
  const markerGeometry = new THREE.BufferGeometry();
  const markerPositions = new Float32Array(COUNT * 3);
  const markerMotions = new Float32Array(COUNT * 2);
  const markerColors = new Float32Array(COUNT * 3);
  const markerSizes = new Float32Array(COUNT);
  const markerMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    size: MARKER_SIZE,
    sizeAttenuation: false,
    transparent: true,
    opacity: MARKER_OPACITY,
    depthWrite: false,
    vertexColors: true,
  });
  markerMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.beltTime = time;
    shader.uniforms.beltRadii = beltRadii;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec2 beltTime;
uniform vec2 beltRadii;
attribute vec2 beltMotion;
attribute float beltMarkerSize;
${remapShader}
mat3 beltMarkerRotateY(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
}`,
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = position;
transformed.xz = beltRemapRadius(transformed.xz, beltRadii);
float orbit = 6.28318530718 * (fract(beltTime.x * beltMotion.x) + beltTime.y * beltMotion.x);
transformed = beltMarkerRotateY(orbit) * transformed;`,
      )
      .replace('gl_PointSize = size;', 'gl_PointSize = size * beltMarkerSize;');
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float beltMarkerRadius = distance(gl_PointCoord, vec2(0.5));
if (beltMarkerRadius > 0.5) discard;
diffuseColor.a *= 1.0 - smoothstep(0.18, 0.5, beltMarkerRadius);
#include <opaque_fragment>`,
    );
  };
  markerMaterial.customProgramCacheKey = () => 'asteroid-belt-markers-v3';
  const markers = new THREE.Points(markerGeometry, markerMaterial);
  markers.name = 'asteroid-belt-subpixel-markers';
  markers.visible = false;
  root.add(markers);
  const shapes = Array.from({ length: VARIANTS }, (_, variant) => ({
    far: rockGeometry(variant, 0),
    near: rockGeometry(variant, 1),
  }));
  const meshes = shapes.map(({ far }, variant) => {
    const mesh = new THREE.InstancedMesh(far, material, COUNT / VARIANTS);
    mesh.name = `belt-rock-${variant}`;
    mesh.matrixAutoUpdate = false;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
    const motion = new THREE.InstancedBufferAttribute(
      new Float32Array((COUNT / VARIANTS) * 2),
      2,
    );
    shapes[variant].far.setAttribute('beltMotion', motion);
    shapes[variant].near.setAttribute('beltMotion', motion);
    root.add(mesh);
    return mesh;
  });
  const random = appearanceRandom(913);
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    const angle = positionRandom() * Math.PI * 2;
    const radius =
      INNER_RADIUS + positionRandom() * (OUTER_RADIUS - INNER_RADIUS);
    const y = (positionRandom() - 0.5) * 2;
    const planarRadius = Math.sqrt(radius * radius - y * y);
    transform.position.set(
      Math.cos(angle) * planarRadius,
      y,
      Math.sin(angle) * planarRadius,
    );
    // Many small fragments, a few larger silhouettes; all remain schematic.
    const size = 0.016 + 0.075 * random() ** 3;
    transform.scale.set(
      size * (0.8 + random() * 0.4),
      size * (0.8 + random() * 0.4),
      size * (0.8 + random() * 0.4),
    );
    transform.rotation.set(
      random() * Math.PI * 2,
      random() * Math.PI * 2,
      random() * Math.PI * 2,
    );
    transform.updateMatrix();
    markerPositions.set(transform.position.toArray(), i * 3);
    markerSizes[i] = 0.75 + ((size - 0.016) / 0.075) * 0.5;
    const mesh = meshes[i % VARIANTS];
    const index = Math.floor(i / VARIANTS);
    mesh.setMatrixAt(index, transform.matrix);
    // Vary the linear albedo from cool charcoal to warm stone.
    const shade = 0.15 + random() * 0.37;
    const warmth = random() * 2 - 1;
    color.setRGB(
      shade * (0.86 + 0.18 * warmth),
      shade * 0.96,
      shade * (1.05 - 0.22 * warmth),
    );
    mesh.setColorAt(index, color);
    color.toArray(markerColors, i * 3);
    // Kepler's third law depends on orbital radius, not the rock's display size.
    const au =
      INNER_AU +
      ((radius - INNER_RADIUS) / (OUTER_RADIUS - INNER_RADIUS)) *
        (OUTER_AU - INNER_AU);
    const spin =
      SPIN_TURNS_PER_DAY[Math.floor(random() * SPIN_TURNS_PER_DAY.length)];
    const orbitalRate = 1 / (365.256 * au ** 1.5);
    mesh.geometry.getAttribute('beltMotion').setXY(index, orbitalRate, spin);
    markerMotions.set([orbitalRate, spin], i * 2);
    const { near, far } = shapes[i % VARIANTS];
    const extent =
      Math.max(
        near.boundingSphere!.radius + near.boundingSphere!.center.length(),
        far.boundingSphere!.radius + far.boundingSphere!.center.length(),
      ) * Math.max(transform.scale.x, transform.scale.y, transform.scale.z);
    // Cover every future orbital/spin phase, not just the initial positions.
    mesh.boundingSphere!.radius = Math.max(
      mesh.boundingSphere!.radius,
      radius + extent,
    );
  }
  for (const mesh of meshes) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }
  markerGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(markerPositions, 3),
  );
  markerGeometry.setAttribute(
    'beltMotion',
    new THREE.BufferAttribute(markerMotions, 2),
  );
  markerGeometry.setAttribute(
    'color',
    new THREE.BufferAttribute(markerColors, 3),
  );
  markerGeometry.setAttribute(
    'beltMarkerSize',
    new THREE.BufferAttribute(markerSizes, 1),
  );
  markerGeometry.boundingSphere = new THREE.Sphere(
    new THREE.Vector3(),
    OUTER_RADIUS + ASTEROID_BELT_MAX_RADIUS,
  );
  let near = false;
  let currentInnerRadius = INNER_RADIUS;
  let currentOuterRadius = OUTER_RADIUS;
  return {
    root,
    setSizeScale(scale: number, highlighted = false) {
      beltSizeScale.value = Math.max(0, scale);
      // Markers keep subpixel rocks and the selected belt legible in an
      // overview without enlarging the physical geometry.
      markers.visible = highlighted || scale < 0.1;
      markerMaterial.size = highlighted ? 3.2 : MARKER_SIZE;
      markerMaterial.opacity = highlighted ? 0.94 : MARKER_OPACITY;
    },
    setRadiusRange(inner: number, outer: number) {
      if (beltRadii.value.x === inner && beltRadii.value.y === outer) return;
      beltRadii.value.set(inner, outer);
      currentInnerRadius = inner;
      currentOuterRadius = outer;
      near = false;
      for (const [index, mesh] of meshes.entries())
        mesh.geometry = shapes[index].far;
    },
    update(cameraPosition: THREE.Vector3, days: number) {
      if (!root.visible) return;
      const wholeDays = Math.floor(days);
      time.value.set(wholeDays, days - wholeDays);
      const radial = Math.hypot(cameraPosition.x, cameraPosition.z);
      const radialGap = Math.max(
        currentInnerRadius - radial,
        radial - currentOuterRadius,
        0,
      );
      const distance = Math.hypot(
        radialGap,
        Math.max(Math.abs(cameraPosition.y) - 1, 0),
      );
      // Hysteresis prevents rapid geometry swaps at the distance threshold.
      const nextNear = distance < (near ? 24 : 18);
      if (near === nextNear) return;
      near = nextNear;
      for (let i = 0; i < meshes.length; i++)
        meshes[i].geometry = near ? shapes[i].near : shapes[i].far;
    },
    dispose() {
      root.removeFromParent();
      meshes.forEach((mesh) => mesh.dispose());
      shapes.forEach(({ near, far }) => {
        near.dispose();
        far.dispose();
      });
      markerGeometry.dispose();
      markerMaterial.dispose();
      surface.dispose();
      material.dispose();
      root.clear();
    },
  };
}
