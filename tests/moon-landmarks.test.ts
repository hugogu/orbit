import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import MoonLandmarkView from '../components/moon-landmark-view';
import {
  projectDiscPoint,
  projectDiscTexture,
  shadeDisc,
} from '../lib/moon-disc';
import { moonLandmarks } from '../lib/moon-landmarks';
import { getMessages, languages, translator, type Locale } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';

void test('Gazetteer coordinates place the three features in their near-side quadrants', () => {
  const cases = [
    { id: 3678, lat: 34.72, lon: -14.91, x: 0.394, y: 0.215 },
    { id: 3691, lat: 8.35, lon: 30.83, x: 0.754, y: 0.427 },
    { id: 6163, lat: -43.3, lon: -11.22, x: 0.429, y: 0.843 },
  ];
  for (const [index, entry] of moonLandmarks.entries()) {
    const { id, lat, lon, x, y } = cases[index];
    assert.deepEqual(
      [entry.featureId, entry.latitude, entry.longitude],
      [id, lat, lon],
    );
    const point = projectDiscPoint(entry.latitude, entry.longitude);
    assert.ok(point);
    assert.ok(Math.abs(point.x - x) < 0.001);
    assert.ok(Math.abs(point.y - y) < 0.001);
    assert.equal(
      projectDiscPoint(entry.latitude, entry.longitude, 0, 180),
      null,
    );
  }
  assert.equal(projectDiscPoint(0, 120), null);
  assert.deepEqual(projectDiscPoint(20, -35, 20, -35), { x: 0.5, y: 0.5 });
});

void test('point and texture projection agree on longitude, latitude and shifted centres', () => {
  const width = 128;
  const height = 64;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      data.set([col, row, 0, 255], (row * width + col) * 4);
    }
  }
  const size = 257;
  for (const [centerLatitude, centerLongitude] of [
    [0, 0],
    [20, 15],
    [20, 178],
  ]) {
    const projection = projectDiscTexture(
      { width, height, data },
      size,
      centerLatitude,
      centerLongitude,
    );
    const pixels = shadeDisc(projection, [0, 0, 1], 1);
    const points =
      centerLongitude === 178
        ? [{ latitude: 28, longitude: -170 }]
        : moonLandmarks;
    for (const { latitude, longitude } of points) {
      const point = projectDiscPoint(
        latitude,
        longitude,
        centerLatitude,
        centerLongitude,
      );
      assert.ok(point);
      const pixel =
        (Math.floor(point.y * size) * size + Math.floor(point.x * size)) * 4;
      assert.equal(pixels[pixel + 3], 255);
      const expectedCol = Math.floor((0.5 + longitude / 360) * width);
      const expectedRow = Math.floor((0.5 - latitude / 180) * height);
      assert.ok(Math.abs(pixels[pixel] - expectedCol) <= 1);
      assert.ok(Math.abs(pixels[pixel + 1] - expectedRow) <= 1);
    }
  }
});

void test('the localized disclosure starts closed and its markers rotate with the lunar canvas', () => {
  const keys = [
    '月面地貌',
    'IAU / USGS 地名与坐标',
    '当地天空方向',
    '顶部指向当地天顶。月面倾斜和亮边按当地天空计算；月相采用地心值，纹理采用固定近月面，未模拟天平动、大气折射或月食阴影。',
    '月亮接近天顶或天底时难以确定画面的上方，暂显示标准月相图。',
    '月亮中心位于几何地平线下。',
    '标记基于固定近月面纹理。地貌可能落在暗面，实际能否辨认还取决于地平线、天气及观测设备。',
    ...moonLandmarks.flatMap(({ name, type, description }) => [
      name,
      type,
      description,
    ]),
  ];
  for (const locale of Object.keys(languages) as Locale[]) {
    const catalog = getMessages(locale);
    for (const key of keys) {
      assert.ok(
        Object.hasOwn(catalog, key) && catalog[key].trim(),
        `${locale}: ${key}`,
      );
    }
    const t = translator(locale);
    const markup = renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: locale, initialMessages: catalog },
        createElement(MoonLandmarkView, {
          elongation: 90,
          phaseAngle: 90,
          flip: true,
          skyOrientation: {
            belowHorizon: false,
            disc: { rotation: -32, light: [0.6, 0.8, 0] },
          },
        }),
      ),
    );
    assert.match(
      markup,
      /moon-landmark-disc" style="transform:rotate\(180deg\)".*?<canvas.*?moon-landmark-marker.*?<\/div>/,
    );
    assert.match(markup, /<details class="moon-landmarks"><summary/);
    assert.ok(markup.includes(renderToStaticMarkup(t('月面地貌'))));
    assert.match(
      markup,
      /<fieldset class="moon-landmark-options"><legend class="sr-only">[^<]+<\/legend>/,
    );
    assert.equal(markup.match(/aria-pressed="true"/g)?.length, 1);
    assert.equal(markup.match(/aria-pressed="false"/g)?.length, 3);
    assert.ok(
      markup.includes(
        `class="secondary-action moon-orientation-toggle" aria-pressed="false">${renderToStaticMarkup(t('当地天空方向'))}</button>`,
      ),
    );
    assert.ok(
      !markup.includes(renderToStaticMarkup(t('月亮中心位于几何地平线下。'))),
    );
    assert.match(
      markup,
      /https:\/\/planetarynames\.wr\.usgs\.gov\/Feature\/3678/,
    );
  }
});
