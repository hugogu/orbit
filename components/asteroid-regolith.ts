import * as THREE from 'three';
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js';

const width = 256;
const height = width / 2;

function texture(data: Uint8Array) {
  const map = new THREE.DataTexture(data, width, height);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.MirroredRepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// A single illustrative surface for the whole population. Sample noise on a
// sphere so the two sides of the longitude seam and the poles agree.
export function asteroidRegolith(random: () => number) {
  const noise = new ImprovedNoise();
  const relief = new Float32Array(width * height);
  const normals = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const latitude = Math.PI * ((y + 0.5) / height - 0.5);
    const radius = Math.cos(latitude);
    const v = Math.sin(latitude);
    for (let x = 0; x < width; x++) {
      const longitude = (2 * Math.PI * (x + 0.5)) / width;
      const u = radius * Math.cos(longitude);
      const w = radius * Math.sin(longitude);
      const broad = noise.noise(4 * u, 4 * v, 4 * w);
      const ridge = Math.abs(noise.noise(12 * u, 12 * v, 12 * w));
      const grains =
        noise.noise(31 * u, 31 * v, 31 * w) +
        0.55 * noise.noise(68 * u, 68 * v, 68 * w);
      relief[y * width + x] = 2.6 * broad - 2 * ridge + grains;
    }
  }

  // Scatter shallow bowls with raised rims. Wrap their footprints at the
  // meridian and compensate for longitude compression away from the equator.
  for (let i = 0; i < 120; i++) {
    const cx = random() * width;
    const cy = height * (0.16 + random() * 0.68);
    const radius = 1.6 + 11 * random() ** 5;
    const aspect = Math.sin((Math.PI * cy) / height);
    const extent = radius * 1.3;
    for (let y = Math.ceil(cy - extent); y <= cy + extent; y++) {
      for (
        let x = Math.ceil(cx - extent / aspect);
        x <= cx + extent / aspect;
        x++
      ) {
        const index = y * width + ((x + width) % width);
        const d = Math.hypot((x - cx) * aspect, y - cy) / radius;
        const rim = Math.max(0, 1 - Math.abs(d - 1) * 4);
        const bowl = Math.max(0, 1 - d * d);
        relief[index] += radius * (0.09 * rim - 0.32 * bowl);
      }
    }
  }

  // Encode slopes in tangent space. Recesses darken the albedo, while the
  // direction of the light still comes from the scene's Sun as each rock spins.
  const n = new THREE.Vector3();
  for (let i = 0; i < relief.length; i++) {
    const x = i % width;
    const left = relief[x === 0 ? i + width - 1 : i - 1];
    const right = relief[x === width - 1 ? i - width + 1 : i + 1];
    const down = relief[i - width] ?? relief[i];
    const up = relief[i + width] ?? relief[i];
    const cavity = Math.max(0, (left + right + down + up) / 4 - relief[i]);
    const shade = THREE.MathUtils.clamp(
      187 + 28 * relief[i] - 74 * cavity,
      36,
      255,
    );
    const j = i * 4;
    n.set(left - right, down - up, 2).normalize();
    normals[j] = Math.round((n.x + 1) * 127.5);
    normals[j + 1] = Math.round((n.y + 1) * 127.5);
    normals[j + 2] = Math.round((n.z + 1) * 127.5);
    // The normal map carries linear reflectance in its unused alpha channel.
    normals[j + 3] = shade;
  }
  return texture(normals);
}
