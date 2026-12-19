import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import sharp from 'sharp/lib/index.js';
import { moonTextureNames } from '../lib/moon-orbits';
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

const moons = ['Europa', 'Callisto', 'Mimas', 'Enceladus', 'Iapetus', 'Charon'];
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
    const width = high ? 4096 : 2048;
    const pixels = new Set<string>();
    for (const moon of [...moons, 'Nereid']) {
      const path = texturePath(moonTextureNames[moon], high, 4096);
      const filename = path.split('?')[0].slice('/textures/'.length);
      const bytes = readFileSync('public/textures/' + filename);
      const sample = await sharp(bytes)
        .resize(64, 32)
        .greyscale()
        .raw()
        .toBuffer();
      assert.ok(
        !pixels.has(sample.toString('hex')),
        moon + ' duplicates a surface',
      );
      pixels.add(sample.toString('hex'));
      if (moon === 'Nereid') continue;
      const name = moon.toLowerCase();
      assert.equal(
        path,
        `/textures/satellites/${width / 1024}k_${name}.jpg?v=mosaic-v1`,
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

void test('satellite portraits render the scene map and carry the original credit', async () => {
  const entries = catalogEntries();
  for (const moon of moons) {
    const id = 'moon-' + moon.toLowerCase();
    const entry = entries.find((e) => e.data.id === id)!;
    assert.equal(isIllustrativePortrait(entry), false);
    assert.match(portraitPath(id), /^\/media\/v4\//);
    const path = texturePath(moonTextureNames[moon], false, 2048);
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
  for (const id of ['pluto', 'moon-nereid']) {
    assert.equal(
      isIllustrativePortrait(entries.find((e) => e.data.id === id)!),
      true,
    );
  }
});
