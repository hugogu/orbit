import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import sharp from 'sharp/lib/index.js';
import {
  entryTexturePath,
  isIllustrativePortrait,
  portraitCredit,
  portraitPath,
} from '../lib/profile-images';
import { catalogEntries } from '../lib/seo';
import { texturePath } from '../lib/texture-quality';
import { renderPortrait } from '../scripts/lib/render-portrait';
import { imageAttribution } from '../scripts/lib/share-card';

const surfaces = [
  'pluto',
  'europa',
  'callisto',
  'mimas',
  'enceladus',
  'iapetus',
  'tethys',
  'dione',
  'rhea',
  'phoebe',
  'charon',
];
const manifest = JSON.parse(
  readFileSync('public/textures/source-manifest.json', 'utf8'),
) as {
  filename: string;
  credit: string;
  record: string;
  sha256: string;
  bytes: number;
}[];

void test('each spacecraft mosaic has its own pixels and provenance at both resolutions', async () => {
  for (const high of [false, true]) {
    const pixels = new Set<string>();
    for (const name of [...surfaces, 'asteroid_surface']) {
      const path = texturePath(name, high, 4096);
      const filename = path.split('?')[0].slice('/textures/'.length);
      const bytes = readFileSync('public/textures/' + filename);
      const sample = await sharp(bytes)
        .resize(64, 32)
        .greyscale()
        .raw()
        .toBuffer();
      assert.ok(
        !pixels.has(sample.toString('hex')),
        name + ' duplicates a surface',
      );
      pixels.add(sample.toString('hex'));
      if (name === 'asteroid_surface') continue;
      const nativePhoebe = high && name === 'phoebe';
      const width = high ? (nativePhoebe ? 2880 : 4096) : 2048;
      assert.equal(
        path,
        `/textures/satellites/${nativePhoebe ? '' : high ? '4k_' : '2k_'}${name}.jpg?v=mosaic-v1`,
      );
      const record = manifest.find((r) => r.filename === filename)!;
      assert.equal(record.bytes, bytes.length);
      assert.equal(
        record.sha256,
        createHash('sha256').update(bytes).digest('hex'),
      );
      assert.ok(record.record.includes(name));
      const { width: w, height: h } = await sharp(bytes).metadata();
      assert.deepEqual([w, h], [width, width / 2]);
    }
  }
});

void test('spacecraft mosaic portraits render the scene map and carry the original credit', async () => {
  const entries = catalogEntries();
  for (const name of surfaces) {
    const id = name === 'pluto' ? name : 'moon-' + name;
    const entry = entries.find((e) => e.data.id === id)!;
    assert.equal(isIllustrativePortrait(entry), false);
    assert.match(portraitPath(id), /^\/media\/v4\//);
    const path = texturePath(name, false, 2048);
    assert.equal(entryTexturePath(entry), path);
    const record = manifest.find((r) =>
      path.startsWith('/textures/' + r.filename + '?'),
    )!;
    const credit = portraitCredit(entry);
    assert.equal(credit.name, record.credit);
    assert.ok([credit.url, credit.license].includes(record.record));
    const portrait = await renderPortrait(entry, 100);
    const bytes = await portrait
      .webp()
      .withXmp(imageAttribution(entry, credit))
      .toBuffer();
    const xmp = (await sharp(bytes).metadata()).xmp!.toString();
    assert.ok(xmp.includes(record.record));
    assert.ok(!xmp.includes('cubicApocalypse'));
  }
});

void test('Nereid renders a uniform observed-brightness material without a generic map', async () => {
  const entry = catalogEntries().find((e) => e.data.id === 'moon-nereid')!;
  assert.equal(isIllustrativePortrait(entry), true);
  assert.equal(entryTexturePath(entry), null);
  const credit = portraitCredit(entry);
  assert.equal(credit.url, 'https://doi.org/10.1093/mnras/stw081');
  const portrait = await renderPortrait(entry, 100);
  const pixel = await portrait
    .extract({ left: 50, top: 50, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer();
  assert.ok(pixel[0] > 100 && pixel[0] < 145);
  assert.equal(pixel[0], pixel[1]);
  assert.equal(pixel[1], pixel[2]);
});
