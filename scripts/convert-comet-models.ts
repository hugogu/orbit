import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import sharp from 'sharp/lib/index.js';
import {
  encodeAsteroidModel,
  type AsteroidModelData,
} from '../lib/asteroid-model';
import { normalizeModel, readCmod } from './convert-asteroid-models';

function orientOutward(positions: number[], indices: number[]) {
  let volume6 = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3;
    volume6 +=
      positions[a] *
        (positions[b + 1] * positions[c + 2] -
          positions[b + 2] * positions[c + 1]) +
      positions[a + 1] *
        (positions[b + 2] * positions[c] - positions[b] * positions[c + 2]) +
      positions[a + 2] *
        (positions[b] * positions[c + 1] - positions[b + 1] * positions[c]);
  }
  if (volume6 < 0)
    for (let i = 0; i < indices.length; i += 3)
      [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
}

function readObj(path: string): AsteroidModelData {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const fields = line.trim().split(/\s+/);
    if (fields[0] === 'v') {
      if (fields.length < 4) throw new Error(`Invalid OBJ vertex: ${line}`);
      positions.push(Number(fields[1]), Number(fields[2]), Number(fields[3]));
    } else if (fields[0] === 'f') {
      const face = fields.slice(1).map((token) => {
        const index = Number.parseInt(token.split('/')[0], 10);
        if (!Number.isInteger(index) || index === 0)
          throw new Error(`Invalid OBJ face: ${line}`);
        return index < 0 ? positions.length / 3 + index : index - 1;
      });
      for (let i = 1; i + 1 < face.length; i++)
        indices.push(face[0], face[i], face[i + 1]);
    }
  }
  const vertexCount = positions.length / 3;
  if (
    !vertexCount ||
    !indices.length ||
    indices.some((i) => i < 0 || i >= vertexCount)
  )
    throw new Error(`Invalid OBJ geometry in ${path}`);
  orientOutward(positions, indices);
  return normalizeModel(
    positions,
    Array(vertexCount * 3).fill(0),
    Array(vertexCount * 2).fill(NaN),
    indices,
  );
}

/**
 * The PDS planetocentric plate products store latitude, longitude, radius and
 * a quality flag, followed by zero-based triangle indices and optional flags.
 */
function readCometPlates(text: string, leftLongitude: number) {
  const rows = text.trim().split(/\r?\n/);
  const [vertexCount, plateCount] = rows[0].trim().split(/\s+/).map(Number);
  if (
    !Number.isInteger(vertexCount) ||
    vertexCount < 3 ||
    !Number.isInteger(plateCount) ||
    plateCount < 1 ||
    rows.length !== 1 + vertexCount + plateCount
  )
    throw new Error('Invalid PDS comet plate table length');
  const positions: number[] = [];
  const uvs: number[] = [];
  const degrees = Math.PI / 180;
  for (const row of rows.slice(1, 1 + vertexCount)) {
    const [latitude, longitude, radius] = row.trim().split(/\s+/).map(Number);
    if (
      !Number.isFinite(latitude) ||
      Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(radius) ||
      radius <= 0
    )
      throw new Error('Invalid PDS comet vertex');
    const azimuth = longitude * degrees;
    const elevation = latitude * degrees;
    const radial = radius * Math.cos(elevation);
    positions.push(
      radial * Math.cos(azimuth),
      radius * Math.sin(elevation),
      -radial * Math.sin(azimuth),
    );
    const longitudeTurns = (longitude - leftLongitude) / 360;
    uvs.push(
      longitudeTurns - Math.floor(longitudeTurns),
      (latitude + 90) / 180,
    );
  }
  const indices: number[] = [];
  for (const row of rows.slice(1 + vertexCount)) {
    const face = row.trim().split(/\s+/).slice(0, 3).map(Number);
    if (
      face.length !== 3 ||
      face.some((i) => !Number.isInteger(i) || i < 0 || i >= vertexCount)
    )
      throw new Error('Invalid PDS comet plate');
    indices.push(...face);
  }
  orientOutward(positions, indices);
  const model = normalizeModel(
    positions,
    Array(positions.length).fill(0),
    uvs,
    indices,
  );
  // A 359°–1° facet has to interpolate across the texture seam, and all
  // faces touching a pole must use the meridian of their own two neighbors.
  const outputPositions = Array.from(model.positions);
  const outputNormals = Array.from(model.normals);
  const outputUvs = Array.from(model.uvs);
  for (let base = 0; base < indices.length; base += 3) {
    const face = indices.slice(base, base + 3);
    const u = face.map((i) => model.uvs[i * 2]);
    const pole = face.findIndex((i) => {
      const v = model.uvs[i * 2 + 1];
      return v === 0 || v === 1;
    });
    const longitudes = u.filter((_, index) => index !== pole);
    if (Math.max(...longitudes) - Math.min(...longitudes) > 0.5)
      for (let i = 0; i < u.length; i++) if (u[i] < 0.5) u[i]++;
    if (pole >= 0) u[pole] = (u[(pole + 1) % 3] + u[(pole + 2) % 3]) / 2;
    for (let i = 0; i < face.length; i++) {
      const source = face[i];
      if (u[i] === model.uvs[source * 2]) continue;
      model.indices[base + i] = outputUvs.length / 2;
      outputPositions.push(
        ...model.positions.subarray(source * 3, source * 3 + 3),
      );
      outputNormals.push(...model.normals.subarray(source * 3, source * 3 + 3));
      outputUvs.push(u[i], model.uvs[source * 2 + 1]);
    }
  }
  return {
    positions: Float32Array.from(outputPositions),
    normals: Float32Array.from(outputNormals),
    uvs: Float32Array.from(outputUvs),
    indices: model.indices,
  };
}

function constrainedModel(kind: 'encke' | 'hale-bopp') {
  const geometry = new THREE.IcosahedronGeometry(1, 3);
  const position = geometry.getAttribute('position');
  const positions: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const p = new THREE.Vector3().fromBufferAttribute(position, i).normalize();
    const roughness =
      kind === 'encke'
        ? 1 +
          0.035 * Math.sin(p.x * 17.3 + p.y * 9.1 + p.z * 4.7) +
          0.02 * Math.sin(p.x * 41.7 - p.z * 12.4)
        : 1 +
          0.045 * Math.sin(p.x * 13.1 + p.y * 7.6) +
          0.025 * Math.sin(p.y * 29.9 - p.z * 8.3);
    if (kind === 'encke') {
      const neck = 0.76 + 0.27 * Math.abs(p.x);
      positions.push(
        p.x * 1.42 * roughness,
        p.y * 0.9 * neck * roughness,
        p.z * 0.82 * neck * roughness,
      );
    } else {
      const asymmetric = 0.08 * (1 - p.x * p.x);
      positions.push(
        (p.x * 1.55 + asymmetric) * roughness,
        p.y * 0.96 * (1 + 0.06 * p.x) * roughness,
        p.z * 0.88 * roughness,
      );
    }
  }
  const indices = geometry.index
    ? Array.from(geometry.index.array, Number)
    : Array.from({ length: position.count }, (_, i) => i);
  geometry.dispose();
  orientOutward(positions, indices);
  return normalizeModel(
    positions,
    Array(position.count * 3).fill(0),
    Array(position.count * 2).fill(NaN),
    indices,
  );
}

function readBorrellyTerrain(text: string) {
  // The DLR DEM is a regularly sampled height field in the plane of the
  // flyby image. Close its unobserved side with a smooth depth estimate.
  const points = text
    .trim()
    .split(/\r?\n/)
    .map((row) => row.trim().split(/\s+/).map(Number));
  const pointIndices = new Map(
    points.map(([x, y], index) => [`${x}/${y}`, index]),
  );
  const triangles: number[] = [];
  const edges = new Map<string, { a: number; b: number; count: number }>();
  function addTriangle(a: number, b: number, c: number) {
    triangles.push(a, b, c);
    for (const [from, to] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const key = `${Math.min(from, to)}/${Math.max(from, to)}`;
      const edge = edges.get(key);
      if (edge) edge.count++;
      else edges.set(key, { a: from, b: to, count: 1 });
    }
  }
  for (const [x, y] of points) {
    const corners = [
      pointIndices.get(`${x}/${y}`),
      pointIndices.get(`${x + 1}/${y}`),
      pointIndices.get(`${x + 1}/${y + 1}`),
      pointIndices.get(`${x}/${y + 1}`),
    ].filter((index): index is number => index !== undefined);
    if (corners.length >= 3) addTriangle(corners[0], corners[1], corners[2]);
    if (corners.length === 4) addTriangle(corners[0], corners[2], corners[3]);
  }
  const rim = new Set<number>();
  for (const { a, b, count } of edges.values())
    if (count === 1) {
      rim.add(a);
      rim.add(b);
    }
  const rimPoints = [...rim].map((index) => points[index]);
  const front: number[] = [],
    back: number[] = [],
    uvs: number[] = [];
  for (const [x, y, z] of points) {
    let distance = Infinity;
    for (const [rx, ry] of rimPoints)
      distance = Math.min(distance, Math.hypot(x - rx, y - ry));
    const depth = 3200 * Math.sqrt(1 - Math.max(0, 1 - distance / 24) ** 2);
    front.push(x * 47.5, y * 47.5, z);
    back.push(x * 47.5, y * 47.5, z - depth);
    uvs.push((x - 63.5) / 128, 1 - (y - 51.5) / 128);
  }
  for (const _point of points) uvs.push(0.95, 0.05);
  const indices = [...triangles];
  for (let i = 0; i < triangles.length; i += 3)
    indices.push(
      triangles[i] + points.length,
      triangles[i + 2] + points.length,
      triangles[i + 1] + points.length,
    );
  const positions = [...front, ...back];
  orientOutward(positions, indices);
  return normalizeModel(
    positions,
    Array(positions.length).fill(0),
    uvs,
    indices,
  );
}

async function writeBorrellyMap(fits: Buffer, output: string) {
  // PDS CCD_NEAR_01.FIT is a 1040×1024, signed 16-bit image with BZERO
  // 32768. The DEM uses a turned and translated section of this exposure.
  const width = 1040;
  const headerBytes = 5760;
  if (
    fits.length < headerBytes + width * 1024 * 2 ||
    !fits.toString('ascii', 0, 6).startsWith('SIMPLE')
  )
    throw new Error('Expected PDS Borrelly CCD_NEAR_01.FIT');
  const pixels = Buffer.alloc(128 * 128 * 3);
  for (let offset = 0; offset < pixels.length; offset += 3)
    pixels.set([99, 91, 81], offset);
  for (let y = 52; y <= 170; y++)
    for (let x = 64; x <= 150; x++) {
      const imageX = 577 - y;
      const imageY = 168 - x;
      const signal =
        fits.readInt16BE(headerBytes + (imageY * width + imageX) * 2) + 32768;
      const brightness = Math.max(0, Math.min(1, (signal - 200) / 1800));
      const offset = ((y - 52) * 128 + x - 64) * 3;
      pixels.set(
        [60, 54, 47].map((base) => base + 100 * brightness),
        offset,
      );
    }
  await sharp(pixels, { raw: { width: 128, height: 128, channels: 3 } })
    .jpeg({ quality: 95 })
    .toFile(output);
}

async function writeCometMosaic(
  input: string,
  output: string,
  missing: readonly number[],
) {
  const { data, info } = await sharp(input)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i++)
    if (missing.includes(data[i])) data[i] = 91;
  await sharp(data, { raw: { ...info, channels: 1 } })
    .resize(2048, 1024)
    .jpeg({ quality: 93 })
    .toFile(output);
}

function projectWild2Photo(model: AsteroidModelData): AsteroidModelData {
  // Orthographic fit of the PDS plate silhouette to the closest short
  // Stardust exposure, PIA06285. Basis vectors are in the Y-north mesh frame.
  const camera = new THREE.Vector3(-0.765578, 0.642788, 0.026735);
  const imageRight = new THREE.Vector3(0.538882, 0.663414, -0.519123);
  const imageDown = new THREE.Vector3(0.351422, 0.383022, 0.854281);
  const pixelScale = 615.413;
  const vertexCount = model.positions.length / 3;
  const positions = new Float32Array(model.positions.length * 2);
  const normals = new Float32Array(model.normals.length * 2);
  const uvs = new Float32Array(vertexCount * 4).fill(0.01);
  positions.set(model.positions);
  positions.set(model.positions, model.positions.length);
  normals.set(model.normals);
  normals.set(model.normals, model.normals.length);
  const point = new THREE.Vector3();
  for (let i = 0; i < vertexCount; i++) {
    point.fromArray(model.positions, i * 3);
    uvs[i * 2] = (602.336 + point.dot(imageRight) * pixelScale) / 1159;
    uvs[i * 2 + 1] = 1 - (572.161 + point.dot(imageDown) * pixelScale) / 1172;
  }
  const normal = new THREE.Vector3();
  const indices = model.indices.slice();
  for (let i = 0; i < indices.length; i += 3) {
    let depth = 0,
      facing = 0;
    for (const index of indices.subarray(i, i + 3)) {
      depth += camera.dot(point.fromArray(model.positions, index * 3));
      facing += camera.dot(normal.fromArray(model.normals, index * 3));
    }
    // Keep the image on the photographed side and use the plain corner
    // swatch for faces near or behind the limb.
    if (depth <= 0.15 || facing <= 0.15)
      for (let j = i; j < i + 3; j++) indices[j] += vertexCount;
  }
  return { positions, normals, uvs, indices };
}

async function writeWild2Photo(input: string, output: string) {
  const { data, info } = await sharp(input)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.width !== 1159 || info.height !== 1172)
    throw new Error('Expected the uncropped NASA PIA06285 JPEG');
  for (let i = 0; i < data.length; i++)
    data[i] = data[i] <= 31 ? 91 : Math.round(42 + data[i] * 0.65);
  await sharp(data, { raw: { ...info, channels: 1 } })
    .resize(1024, 1024, { fit: 'fill' })
    .jpeg({ quality: 93 })
    .toFile(output);
}

async function main() {
  const args = process.argv.slice(2);
  const pds = args.includes('--pds');
  const [
    input = '.',
    modelDirectory = 'public/models/comets',
    textureDirectory = 'public/textures/comets',
  ] = args.filter((arg) => arg !== '--pds');
  const inputRoot = resolve(input);
  const outputRoot = resolve(modelDirectory);
  mkdirSync(outputRoot, { recursive: true });
  const models: Record<string, AsteroidModelData> = pds
    ? {
        'tempel-1': readCometPlates(
          readFileSync(resolve(inputRoot, 'tempel1_2012_plan.tab'), 'utf8'),
          180,
        ),
        'hartley-2': readCometPlates(
          readFileSync(resolve(inputRoot, 'hartley2_2012_plan.tab'), 'utf8'),
          180,
        ),
        'wild-2': projectWild2Photo(
          readCometPlates(
            readFileSync(resolve(inputRoot, 'wild2_plan_full.tab'), 'utf8'),
            0,
          ),
        ),
        borrelly: readBorrellyTerrain(
          readFileSync(resolve(inputRoot, 'dlrdem.tab'), 'utf8'),
        ),
      }
    : {
        halley: readCmod(
          new Uint8Array(
            readFileSync(resolve(inputRoot, 'models/halley.cmod')),
          ),
        ),
        '67p': readObj(resolve(inputRoot, '67p-lores.obj')),
        encke: constrainedModel('encke'),
        'hale-bopp': constrainedModel('hale-bopp'),
      };
  for (const [name, model] of Object.entries(models)) {
    const target = resolve(outputRoot, `${name}.bin`);
    writeFileSync(target, encodeAsteroidModel(model));
    console.log(
      `${name}: ${model.positions.length / 3} vertices, ${model.indices.length / 3} triangles -> ${target}`,
    );
  }
  if (pds) {
    const textureRoot = resolve(textureDirectory);
    mkdirSync(textureRoot, { recursive: true });
    await Promise.all([
      writeCometMosaic(
        resolve(inputRoot, 'tempel1_8ppd_imagemosaic.png'),
        resolve(textureRoot, 'tempel-1.jpg'),
        [0],
      ),
      writeCometMosaic(
        resolve(inputRoot, 'hartley2_8ppd_imagemosaic1.png'),
        resolve(textureRoot, 'hartley-2.jpg'),
        [0, 28],
      ),
      writeBorrellyMap(
        readFileSync(resolve(inputRoot, 'ccd_near_01.fit')),
        resolve(textureRoot, 'borrelly.jpg'),
      ),
      writeWild2Photo(
        resolve(inputRoot, 'PIA06285.jpg'),
        resolve(textureRoot, 'wild-2.jpg'),
      ),
    ]);
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  await main();
