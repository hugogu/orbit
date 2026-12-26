import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp/lib/index.js';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import MoonPhaseDisc, { PhaseDisc } from '../components/moon-phase-disc.tsx';
import { moonPreviewTexturePath } from '../lib/texture-quality';
import {
  projectDiscTexture,
  shadeDisc,
  moonLightDirection,
} from '../lib/moon-disc.ts';

const white = {
  width: 1,
  height: 1,
  data: new Uint8ClampedArray([255, 255, 255, 255]),
};

void test('sphere sunlight matches phase fractions and waxing direction', () => {
  const sphere = projectDiscTexture(white, 256);
  for (const angle of [0, 30, 60, 90, 120, 150, 180]) {
    const pixels = shadeDisc(sphere, moonLightDirection(angle, true));
    let lit = 0;
    let total = 0;
    for (let p = 0; p < sphere.coverage.length; p++) {
      if (sphere.coverage[p] < 1) continue;
      total++;
      // The illustrative dark floor maps to 18 sRGB; direct light exceeds it.
      if (pixels[p * 4] > 18) lit++;
    }
    assert.ok(
      Math.abs(lit / total - (1 + Math.cos((angle * Math.PI) / 180)) / 2) <
        0.01,
      `${angle}: ${lit / total}`,
    );
  }
  const waxing = shadeDisc(sphere, moonLightDirection(90, true));
  const waning = shadeDisc(sphere, moonLightDirection(90, false));
  const left = (128 * 256 + 64) * 4;
  const right = (128 * 256 + 191) * 4;
  assert.ok(waxing[right] > waxing[left] * 4);
  assert.ok(waning[left] > waning[right] * 4);
  assert.equal(waxing[3], 0, 'outside the sphere is transparent');
});

void test('shipped texture projects recognisable near-side maria and stays fixed as lighting changes', async () => {
  const preview = readFileSync(`public${moonPreviewTexturePath}`);
  assert.ok(preview.byteLength < 48 * 1024, 'first-view transfer budget');
  const { data, info } = await sharp(preview)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 512);
  assert.equal(info.height, 256);
  const sphere = projectDiscTexture(
    {
      width: info.width,
      height: info.height,
      data: new Uint8ClampedArray(data),
    },
    192,
  );
  const full = shadeDisc(sphere, moonLightDirection(0, true));
  const luminance = (x: number, y: number) => full[(y * 192 + x) * 4];
  assert.ok(
    luminance(115, 55) < luminance(110, 135),
    'northern maria are darker than southern highlands',
  );
  assert.deepEqual(
    full,
    shadeDisc(sphere, moonLightDirection(0, false)),
    'waxing changes the light, not the surface map',
  );
  const quarter = shadeDisc(sphere, moonLightDirection(90, true));
  assert.ok(quarter[(96 * 192 + 145) * 4] > quarter[(96 * 192 + 45) * 4]);
});

void test('all phase views keep their dimensions and rotate southern surfaces without mirroring', () => {
  for (const size of [20, 22, 46, 96]) {
    const markup = renderToStaticMarkup(
      createElement(MoonPhaseDisc, {
        elongation: 90,
        phaseAngle: 89.8,
        size,
        flip: true,
      }),
    );
    assert.match(markup, /<canvas/);
    assert.match(markup, new RegExp(`width="${size}" height="${size}"`));
    assert.match(markup, /rotate\(180deg\)/);
    assert.match(markup, /aria-hidden="true"/);
  }
});

void test('Earth projection centres the sublunar point, wraps longitude and lights the northern limb', async () => {
  const { data, info } = await sharp('public/textures/2k_earth_daymap.jpg')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const texture = { ...info, data: new Uint8ClampedArray(data) };
  const earth = projectDiscTexture(texture, 101, 22, 14);
  const noon = shadeDisc(earth, [0, 0, 1]);
  // The centre should sample the Sahara, not an equatorial ocean.
  const centre = (50 * 101 + 50) * 4;
  assert.ok(noon[centre] > noon[centre + 2]);
  assert.deepEqual(
    earth.albedo,
    projectDiscTexture(texture, 101, 22, -346).albedo,
  );
  const polar = shadeDisc(projectDiscTexture(white, 101), [0, 1, 0]);
  assert.ok(polar[(20 * 101 + 50) * 4] > polar[(80 * 101 + 50) * 4] * 4);
  const markup = renderToStaticMarkup(
    createElement(PhaseDisc, {
      size: 88,
      light: [0, 1, 0],
      earth: { latitude: 22, longitude: 14, label: 'Earth from the Moon' },
    }),
  );
  assert.match(markup, /role="img" aria-label="Earth from the Moon"/);
});
