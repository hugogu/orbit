import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ASTEROID_BELT_DISTANCE_RADII,
  ASTEROID_BELT_ILLUSTRATED_RADII,
  ASTEROID_BELT_MAX_RADIUS,
  createAsteroidBelt,
} from '../components/asteroid-belt';
import { advanceTime, DAY_MS, J2000_MS } from '../lib/simulation-time';
import { kmToScene } from '../lib/display-scale';
import { AU_KM } from '../lib/eclipse-shadows';

const [innerRadius, outerRadius] = ASTEROID_BELT_ILLUSTRATED_RADII;
const beltCenter = (innerRadius + outerRadius) / 2;

function population() {
  let seed = 71;
  let samples = 0;
  const belt = createAsteroidBelt(() => {
    samples++;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  });
  return { belt, samples };
}

function batches(root: THREE.Group) {
  return root.children.filter(
    (child): child is THREE.InstancedMesh =>
      child instanceof THREE.InstancedMesh,
  );
}

function markers(root: THREE.Group) {
  return root.getObjectByName('asteroid-belt-subpixel-markers') as THREE.Points;
}

function triangleCount(root: THREE.Group) {
  return batches(root).reduce(
    (total, mesh) =>
      total + (mesh.geometry.getAttribute('position').count / 3) * mesh.count,
    0,
  );
}

void test('belt keeps a deterministic sparse population with varied sizes, shapes, and colors', () => {
  const { belt, samples } = population();
  const repeat = population().belt;
  assert.equal(samples, 5400, 'do not perturb the existing outer populations');
  const meshes = batches(belt.root);
  assert.equal(meshes.length, 6);
  assert.equal(
    meshes.reduce((sum, mesh) => sum + mesh.count, 0),
    1800,
  );
  const markerCloud = markers(belt.root);
  assert.ok(markerCloud);
  assert.equal(markerCloud.geometry.getAttribute('position').count, 1800);
  assert.equal(markerCloud.visible, false);
  const markerMaterial = markerCloud.material as THREE.PointsMaterial;
  assert.equal(markerMaterial.sizeAttenuation, false);
  assert.ok(markerMaterial.opacity > 0.5 && markerMaterial.opacity < 0.7);
  const material = meshes[0].material as THREE.MeshStandardMaterial;
  assert.equal(material.emissive.getHex(), 0, 'no constant brown glow');
  assert.equal(material.vertexColors, false, 'geometry has no color attribute');
  assert.equal(material.flatShading, false);
  let cool = 0;
  let warm = 0;
  const markerColor = markerCloud.geometry.getAttribute('color');
  const scales: number[] = [];
  const colors = new Set<string>();
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  for (const [i, mesh] of meshes.entries()) {
    assert.deepEqual(
      mesh.instanceMatrix.array,
      batches(repeat.root)[i].instanceMatrix.array,
    );
    assert.deepEqual(
      mesh.instanceColor!.array,
      batches(repeat.root)[i].instanceColor!.array,
    );
    for (let j = 0; j < mesh.count; j++) {
      mesh.getMatrixAt(j, matrix);
      matrix.decompose(position, quaternion, scale);
      assert.ok(
        position.length() >= innerRadius - 1e-5 &&
          position.length() <= outerRadius + 1e-5,
      );
      assert.ok(Math.abs(position.y) <= 1);
      assert.ok(matrix.determinant() > 0);
      scales.push(Math.cbrt(scale.x * scale.y * scale.z));
      const color = mesh.instanceColor!;
      if (color.getX(j) > color.getZ(j)) warm++;
      if (color.getZ(j) > color.getX(j)) cool++;
      const markerIndex: number = j * meshes.length + i;
      for (let channel = 0; channel < 3; channel++)
        assert.equal(
          markerColor.getComponent(markerIndex, channel),
          color.getComponent(j, channel),
        );
      colors.add(
        Array.from(mesh.instanceColor!.array.slice(j * 3, j * 3 + 3)).join(','),
      );
    }
  }
  scales.sort((a, b) => a - b);
  assert.ok(scales.at(-1)! / scales[0] > 5);
  assert.ok(
    scales.at(-1)! < 0.11,
    'background rocks stay much smaller than named asteroids',
  );
  assert.ok(scales[900] < scales.at(-1)! * 0.35, 'small rocks should dominate');
  assert.ok(colors.size > 1000);
  assert.ok(warm > 200 && cool > 200, 'both stone palettes are represented');
  assert.equal(
    new Set(
      meshes.map((mesh) =>
        Array.from(mesh.geometry.getAttribute('position').array).join(','),
      ),
    ).size,
    6,
  );
  belt.dispose();
  repeat.dispose();
});

void test('shared regolith encodes varied reflectance and unit tangent normals with mip filtering', () => {
  const { belt } = population();
  const material = batches(belt.root)[0].material as THREE.MeshStandardMaterial;
  const texture = material.normalMap;
  assert.ok(texture instanceof THREE.DataTexture);
  assert.equal(texture.wrapS, THREE.RepeatWrapping);
  assert.equal(texture.wrapT, THREE.MirroredRepeatWrapping);
  assert.equal(texture.generateMipmaps, true);
  assert.equal(texture.minFilter, THREE.LinearMipmapLinearFilter);
  assert.equal(texture.colorSpace, THREE.NoColorSpace);
  const { data, width, height } = texture.image;
  assert.ok(data instanceof Uint8Array);
  assert.equal(width, height * 2);
  assert.ok(data.byteLength <= 128 * 1024);
  let sloped = 0;
  let dark = 0;
  let bright = 0;
  for (let i = 0; i < data.length; i += 4) {
    const x = data[i] / 127.5 - 1;
    const y = data[i + 1] / 127.5 - 1;
    const z = data[i + 2] / 127.5 - 1;
    assert.ok(z > 0 && Math.abs(Math.hypot(x, y, z) - 1) < 0.008);
    if (Math.abs(x) + Math.abs(y) > 0.4) sloped++;
    if (data[i + 3] < 110) dark++;
    if (data[i + 3] > 195) bright++;
  }
  assert.ok(sloped > width * height * 0.2);
  assert.ok(Math.min(bright, dark) > width * height * 0.05);
  const repeat = population().belt;
  const copy = batches(repeat.root)[0].material as THREE.MeshStandardMaterial;
  assert.ok(copy.normalMap instanceof THREE.DataTexture);
  assert.deepEqual(copy.normalMap.image.data, data);
  repeat.dispose();
  belt.dispose();
});

void test('both detail levels have closed finite rock surfaces and conservative instance bounds', () => {
  const { belt } = population();
  const matrix = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const center = new THREE.Vector3();
  let largestRock = 0;
  for (const camera of [
    new THREE.Vector3(0, 115, 170),
    new THREE.Vector3(beltCenter, 2, 0),
  ]) {
    belt.update(camera, 0);
    for (const mesh of batches(belt.root)) {
      const positions = mesh.geometry.getAttribute('position');
      const normals = mesh.geometry.getAttribute('normal');
      const uv = mesh.geometry.getAttribute('uv');
      assert.equal(uv.count, positions.count);
      assert.ok(uv.array.every(Number.isFinite));
      assert.ok(uv.array.some((v) => v > 0.9));
      assert.ok(uv.array.some((v) => v < 0.1));
      const edges = new Map<string, number>();
      for (let i = 0; i < positions.count; i += 3) {
        const vertices = [i, i + 1, i + 2].map((j) => {
          point.fromBufferAttribute(positions, j);
          assert.ok(point.toArray().every(Number.isFinite));
          assert.ok(
            new THREE.Vector3().fromBufferAttribute(normals, j).length() > 0.99,
          );
          return point
            .toArray()
            .map((value) => value.toFixed(6))
            .join(',');
        });
        for (let j = 0; j < 3; j++) {
          const edge = [vertices[j], vertices[(j + 1) % 3]].sort().join('|');
          edges.set(edge, (edges.get(edge) ?? 0) + 1);
        }
      }
      assert.ok(
        [...edges.values()].every((count) => count === 2),
        'no open seams',
      );
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        center.setFromMatrixPosition(matrix);
        for (let j = 0; j < positions.count; j++) {
          point.fromBufferAttribute(positions, j).applyMatrix4(matrix);
          assert.ok(mesh.boundingSphere!.distanceToPoint(point) < 1e-5);
          largestRock = Math.max(largestRock, point.distanceTo(center));
        }
      }
    }
  }
  // The real-size scale divides by this constant, so a stale value would both
  // mis-size the belt and under-report how much room a rock needs.
  assert.ok(
    largestRock <= ASTEROID_BELT_MAX_RADIUS,
    `largest rock ${largestRock} exceeds ASTEROID_BELT_MAX_RADIUS`,
  );
  assert.ok(
    largestRock > ASTEROID_BELT_MAX_RADIUS * 0.8,
    'the bound should stay close to the shapes it describes',
  );
  belt.dispose();
});

void test('the schematic annulus maps onto the main belt through the shared AU scale', () => {
  const auToScene = AU_KM * kmToScene('distance');
  assert.deepEqual(
    [...ASTEROID_BELT_DISTANCE_RADII],
    [2.1 * auToScene, 3.3 * auToScene],
  );
  const { belt } = population();
  const matrix = new THREE.Matrix4();
  const center = new THREE.Vector3();
  for (const mesh of batches(belt.root)) {
    const motion = mesh.geometry.getAttribute('beltMotion');
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      center.setFromMatrixPosition(matrix);
      // Kepler rates and the distance-mode radii must describe the same belt.
      const au = 1 / (motion.getX(i) * 365.256) ** (2 / 3);
      const radius = au * auToScene;
      assert.ok(
        radius >= ASTEROID_BELT_DISTANCE_RADII[0] - 1e-6 &&
          radius <= ASTEROID_BELT_DISTANCE_RADII[1] + 1e-6,
        `orbital rate at ${center.length()} implies ${au} AU`,
      );
    }
  }
  belt.dispose();
});

void test('scene integration bounds rendering cost, avoids buffer uploads, and releases both LODs', () => {
  const scene = new THREE.Scene();
  const { belt } = population();
  scene.add(belt.root);
  const meshes = batches(belt.root);
  const far = meshes.map((mesh) => mesh.geometry);
  const versions = meshes.map((mesh) => [
    mesh.instanceMatrix.version,
    mesh.instanceColor!.version,
    (mesh.geometry.getAttribute('beltMotion') as THREE.InstancedBufferAttribute)
      .version,
  ]);
  assert.equal(new Set(meshes.map((mesh) => mesh.material)).size, 1);
  assert.equal(triangleCount(belt.root), 36000);
  belt.update(new THREE.Vector3(beltCenter, 0, 0), 0);
  const near = meshes.map((mesh) => mesh.geometry);
  for (let i = 0; i < meshes.length; i++)
    assert.equal(
      near[i].getAttribute('beltMotion'),
      far[i].getAttribute('beltMotion'),
    );
  assert.equal(triangleCount(belt.root), 144000);
  // Distance is measured to the belt, including the far side of the Sun.
  belt.update(new THREE.Vector3(-beltCenter, 21, 0), 0);
  assert.equal(meshes[0].geometry, near[0]);
  belt.update(new THREE.Vector3(-beltCenter, 27, 0), 0);
  assert.equal(meshes[0].geometry, far[0]);
  belt.update(new THREE.Vector3(-beltCenter, 21, 0), 0);
  assert.equal(meshes[0].geometry, far[0], 'hysteresis avoids LOD flicker');
  belt.root.visible = false;
  belt.update(new THREE.Vector3(beltCenter, 0, 0), 0);
  assert.equal(meshes[0].geometry, far[0]);
  belt.root.visible = true;
  for (let i = 0; i < 1000; i++)
    belt.update(new THREE.Vector3(beltCenter, 0, 0), i * 10);
  assert.deepEqual(
    meshes.map((mesh) => [
      mesh.instanceMatrix.version,
      mesh.instanceColor!.version,
      (
        mesh.geometry.getAttribute(
          'beltMotion',
        ) as THREE.InstancedBufferAttribute
      ).version,
    ]),
    versions,
  );
  let disposedGeometries = 0;
  let disposedMeshes = 0;
  let disposedMaterials = 0;
  let disposedSurfaces = 0;
  const material = meshes[0].material as THREE.MeshStandardMaterial;
  material.normalMap!.addEventListener('dispose', () => disposedSurfaces++);
  let disposedMarkerGeometries = 0;
  let disposedMarkerMaterials = 0;
  for (const geometry of [...far, ...near])
    geometry.addEventListener('dispose', () => disposedGeometries++);
  for (const mesh of meshes)
    mesh.addEventListener('dispose', () => disposedMeshes++);
  (meshes[0].material as THREE.Material).addEventListener(
    'dispose',
    () => disposedMaterials++,
  );
  markers(belt.root).geometry.addEventListener(
    'dispose',
    () => disposedMarkerGeometries++,
  );
  (markers(belt.root).material as THREE.Material).addEventListener(
    'dispose',
    () => disposedMarkerMaterials++,
  );
  belt.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(belt.root.children.length, 0);
  assert.equal(disposedGeometries, 12);
  assert.equal(disposedMeshes, 6);
  assert.equal(disposedMaterials, 1);
  assert.equal(disposedSurfaces, 1);
  assert.equal(disposedMarkerGeometries, 1);
  assert.equal(disposedMarkerMaterials, 1);
});

void test('distance mode remaps the annulus and keeps its LOD near the physical belt', () => {
  const { belt } = population();
  belt.setRadiusRange(...ASTEROID_BELT_DISTANCE_RADII);
  belt.update(new THREE.Vector3(8, 0, 0), 0);
  assert.equal(triangleCount(belt.root), 144000);
  belt.update(new THREE.Vector3(beltCenter, 0, 0), 0);
  assert.equal(triangleCount(belt.root), 36000);
  belt.dispose();
});

void test('orbital rates follow Kepler spacing while spin rates vary independently', () => {
  const { belt } = population();
  const matrix = new THREE.Matrix4();
  const center = new THREE.Vector3();
  const orbits: { radius: number; rate: number }[] = [];
  const spins = new Set<number>();
  const markerMotion = markers(belt.root).geometry.getAttribute('beltMotion');
  const meshBatches = batches(belt.root);
  for (const [variant, mesh] of meshBatches.entries()) {
    const motion = mesh.geometry.getAttribute('beltMotion');
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      center.setFromMatrixPosition(matrix);
      const au =
        2.1 +
        ((center.length() - innerRadius) / (outerRadius - innerRadius)) * 1.2;
      const periodYears = 1 / (motion.getX(i) * 365.256);
      assert.ok(Math.abs(periodYears ** 2 / au ** 3 - 1) < 2e-6);
      orbits.push({ radius: center.length(), rate: motion.getX(i) });
      spins.add(motion.getY(i));
      const markerIndex = i * meshBatches.length + variant;
      assert.equal(markerMotion.getX(markerIndex), motion.getX(i));
      assert.equal(markerMotion.getY(markerIndex), motion.getY(i));
    }
  }
  orbits.sort((a, b) => a.radius - b.radius);
  assert.ok(orbits[0].rate / orbits.at(-1)!.rate > 1.9);
  // The GPU stores the center in Float32, so nearly coincident radii can
  // trade places when reconstructed from the three rounded coordinates.
  const radiusPrecision = outerRadius * 2 ** -23;
  for (let i = 1; i < orbits.length; i++) {
    if (orbits[i].radius - orbits[i - 1].radius > radiusPrecision)
      assert.ok(orbits[i].rate <= orbits[i - 1].rate);
  }
  assert.ok(spins.size >= 6);
  assert.ok([...spins].every((rate) => Number.isInteger(rate) && rate > 0));
  belt.dispose();
});

void test('GPU motion shares the simulation clock through pause, acceleration, backward seeks, and hidden intervals', () => {
  const { belt } = population();
  const material = batches(belt.root)[0].material as THREE.MeshStandardMaterial;
  const shader = {
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    uniforms: {} as Record<string, { value: unknown }>,
  };
  material.onBeforeCompile(
    shader as Parameters<typeof material.onBeforeCompile>[0],
    {} as THREE.WebGLRenderer,
  );
  const clock = shader.uniforms.beltTime.value as THREE.Vector2;
  const radii = shader.uniforms.beltRadii.value as THREE.Vector2;
  const sizeScale = shader.uniforms.beltSizeScale.value as number;
  assert.equal(sizeScale, 1);
  const cloud = markers(belt.root);
  const dots = cloud.material as THREE.PointsMaterial;
  const { size, opacity } = dots;
  belt.setSizeScale(1, true);
  assert.ok(cloud.visible && dots.size > size && dots.opacity > opacity);
  assert.equal(shader.uniforms.beltSizeScale.value, 1);
  belt.setSizeScale(0.25);
  assert.equal(dots.size, size);
  assert.equal(dots.opacity, opacity);
  assert.equal(shader.uniforms.beltSizeScale.value, 0.25);
  assert.equal(markers(belt.root).visible, false);
  belt.setSizeScale(0.01);
  assert.equal(markers(belt.root).visible, true);
  assert.ok(
    shader.vertexShader.indexOf('size *= beltSizeScale') >
      shader.vertexShader.indexOf('orientation[2] /= size.z'),
    'size scaling must happen after matrix normalization',
  );
  assert.ok(ASTEROID_BELT_MAX_RADIUS > 0.09);
  assert.deepEqual(radii.toArray(), [...ASTEROID_BELT_ILLUSTRATED_RADII]);
  belt.setRadiusRange(...ASTEROID_BELT_DISTANCE_RADII);
  assert.deepEqual(radii.toArray(), [...ASTEROID_BELT_DISTANCE_RADII]);
  const camera = new THREE.Vector3(beltCenter, 0, 0);
  let ms = J2000_MS + 1000.25 * DAY_MS;
  const update = () => belt.update(camera, (ms - J2000_MS) / DAY_MS);
  update();
  assert.deepEqual(clock.toArray(), [1000, 0.25]);
  ms = advanceTime(ms, 1, 365, true);
  update();
  assert.deepEqual(
    clock.toArray(),
    [1000, 0.25],
    'pause freezes orbital and spin phases',
  );
  ms = advanceTime(ms, 1, 365, false);
  update();
  assert.deepEqual(clock.toArray(), [1365, 0.25]);
  for (const days of [-109572.75, -0.001, 0, 73048.123456]) {
    belt.update(camera, days);
    assert.ok(Math.abs(clock.x + clock.y - days) < 1e-10);
    assert.ok(clock.y >= 0 && clock.y < 1);
  }
  belt.root.visible = false;
  belt.update(camera, 42.5);
  belt.root.visible = true;
  belt.update(camera, 42.5);
  assert.deepEqual(
    clock.toArray(),
    [42, 0.5],
    'seeking while hidden must not leave stale motion',
  );
  assert.match(shader.vertexShader, /mvPosition = beltMatrix \* mvPosition/);
  assert.match(
    shader.vertexShader,
    /worldPosition = beltMatrix \* worldPosition/,
  );
  assert.match(shader.vertexShader, /mat3 im = mat3\( beltMatrix \)/);
  assert.match(
    shader.vertexShader,
    /vNormalMapUv\.x \+= fract\(instanceMatrix/,
  );
  assert.match(shader.fragmentShader, /texture2D\(normalMap, vNormalMapUv\)/);
  assert.match(shader.fragmentShader, /normal = normalize\(tbn \* slope\)/);
  assert.match(shader.fragmentShader, /diffuseColor\.rgb \*= rock\.a/);
  assert.match(
    shader.fragmentShader,
    /smoothstep\(8\.0, 34\.0, length\(vViewPosition\)\)/,
  );
  const markerShader = {
    vertexShader: THREE.ShaderLib.points.vertexShader,
    fragmentShader: THREE.ShaderLib.points.fragmentShader,
    uniforms: {} as Record<string, { value: unknown }>,
  };
  const markerMaterial = markers(belt.root).material as THREE.PointsMaterial;
  markerMaterial.onBeforeCompile(
    markerShader as Parameters<typeof markerMaterial.onBeforeCompile>[0],
    {} as THREE.WebGLRenderer,
  );
  assert.equal(markerShader.uniforms.beltTime.value, clock);
  assert.equal(markerShader.uniforms.beltRadii.value, radii);
  assert.match(markerShader.vertexShader, /attribute float beltMarkerSize/);
  // A failed chunk replacement would leave three.js' own `begin_vertex` in
  // place and silently freeze the markers at their authored radii.
  assert.match(
    markerShader.vertexShader,
    /transformed = beltMarkerRotateY\(orbit\) \* transformed/,
  );
  for (const source of [shader.vertexShader, markerShader.vertexShader])
    assert.match(source, /transformed\.xz = beltRemapRadius|beltRemapRadius\(/);
  assert.match(
    markerShader.vertexShader,
    /gl_PointSize = size \* beltMarkerSize/,
  );
  assert.match(markerShader.fragmentShader, /beltMarkerRadius > 0.5/);
  belt.dispose();
});

void test('culling bounds enclose every orbit and spin phase in either detail level', () => {
  const { belt } = population();
  const matrix = new THREE.Matrix4();
  const center = new THREE.Vector3();
  const orientation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const axis = new THREE.Vector3(0, 1, 0);
  const spin = new THREE.Quaternion();
  const orbit = new THREE.Quaternion();
  const point = new THREE.Vector3();
  for (const camera of [
    new THREE.Vector3(0, 115, 170),
    new THREE.Vector3(beltCenter, 0, 0),
  ]) {
    for (const days of [-109572.125, 0.4, 365.75, 73048.3]) {
      belt.update(camera, days);
      for (const mesh of batches(belt.root)) {
        const positions = mesh.geometry.getAttribute('position');
        const motion = mesh.geometry.getAttribute('beltMotion');
        for (let i = 0; i < mesh.count; i += 5) {
          mesh.getMatrixAt(i, matrix);
          matrix.decompose(center, orientation, scale);
          orbit.setFromAxisAngle(axis, days * motion.getX(i) * 2 * Math.PI);
          spin.setFromAxisAngle(axis, days * motion.getY(i) * 2 * Math.PI);
          center.applyQuaternion(orbit);
          orientation.premultiply(orbit).multiply(spin);
          matrix.compose(center, orientation, scale);
          for (let j = 0; j < positions.count; j++) {
            point.fromBufferAttribute(positions, j).applyMatrix4(matrix);
            assert.ok(mesh.boundingSphere!.containsPoint(point));
          }
        }
      }
    }
  }
  belt.dispose();
});
