import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp/lib/index.js';
import { statSync } from 'node:fs';
import { Vector3 } from 'three';
import { StructureDossier } from '../components/structure-dossier';
import {
  scatteredOrbits,
  scatteredPoint,
} from '../scripts/generate-structure-charts';
import StructurePage, {
  generateMetadata,
  structureIndexStaticParams,
  structureStaticParams,
} from '../app/_pages/structure-page';
import { languages, localePath, translator } from '../lib/i18n';
import { regions } from '../lib/solar';
import {
  structureDynamics,
  structureEvidence,
  structureGuide,
} from '../lib/structure-guide';
import {
  absoluteSiteUrl,
  bodyDetailsPath,
  catalogEntry,
  seoLocales,
  structureDetailsPath,
  structuresIndexPath,
} from '../lib/seo';
import { sitemapEntries } from '../lib/sitemap';
import { isProfilePath, isPwaAssetPath } from '../lib/pwa';
import {
  structureImagePath,
  structureProfiles,
} from '../lib/structure-profiles';

void test('every structure dossier links to its localized profile as a source', () => {
  for (const locale of seoLocales) {
    const t = translator(locale);
    for (const region of regions) {
      const html = renderToStaticMarkup(
        StructureDossier({ region, locale, t }),
      );
      const path = structureDetailsPath(locale, structureGuide[region.id].slug);
      const label = t('阅读{{name}}的完整资料', { name: t(region.name) });
      assert.ok(
        html.endsWith(
          `<a class="source" href="${path}">${renderToStaticMarkup(label)}</a></div>`,
        ),
        path,
      );
    }
  }
});

void test('the structure index, chapters and related bodies have valid localized routes', async () => {
  const maps = new Map(sitemapEntries().map((entry) => [entry.loc, entry]));
  const paths = new Set();
  for (const locale of seoLocales) {
    const route = localePath(locale);
    const indexPath = structuresIndexPath(locale);
    assert.ok(maps.get(absoluteSiteUrl(indexPath)));
    assert.ok(isProfilePath(indexPath));
    const index = renderToStaticMarkup(
      await StructurePage({ params: Promise.resolve({ locale: route }) }),
    );
    const t = translator(locale);
    for (const region of regions) {
      const { slug, dynamics, evidence, bodies, sources } =
        structureGuide[region.id];
      const { extent, detail, image, observation, facts } =
        structureProfiles[region.id];
      const imagePath = structureImagePath(region.id);
      const imageUrl = absoluteSiteUrl(imagePath);
      const path = structureDetailsPath(locale, slug);
      assert.ok(!paths.has(path));
      paths.add(path);
      assert.ok(isProfilePath(path));
      assert.ok(index.includes('href="' + path + '"'));
      assert.ok(index.includes('src="' + imagePath + '"'));
      const canonical = absoluteSiteUrl(path);
      const entry = maps.get(canonical);
      assert.ok(entry, path);
      assert.deepEqual(entry.images, [imageUrl], path);
      for (const alt of seoLocales) {
        assert.ok(
          entry.alternates?.some(
            ({ href, hreflang }) =>
              hreflang === languages[alt].intl &&
              href === absoluteSiteUrl(structureDetailsPath(alt, slug)),
          ),
          path,
        );
      }
      const props = { params: Promise.resolve({ locale: route, id: slug }) };
      const metadata = await generateMetadata(props);
      assert.equal(metadata.alternates?.canonical, canonical);
      assert.equal(
        metadata.alternates?.languages?.['x-default'],
        absoluteSiteUrl(structureDetailsPath('en', slug)),
      );
      assert.deepEqual(metadata.openGraph?.images, [
        {
          url: imageUrl,
          width: image.width,
          height: image.height,
          alt: t(image.caption),
        },
      ]);
      const html = renderToStaticMarkup(await StructurePage(props));
      assert.ok(html.includes('src="' + imagePath + '"'), path);
      assert.ok(html.includes('href="' + image.source + '"'), path);
      assert.ok(html.includes('id="image-credits"'), path);
      if (image.orbitChart) {
        assert.ok(
          html.includes('https://www.solarsystemscope.com/textures/'),
          path,
        );
        assert.ok(
          html.includes('https://creativecommons.org/licenses/by/4.0/'),
          path,
        );
      }
      if (observation) {
        const photo = structureImagePath(region.id, observation);
        assert.ok(!index.includes(photo), path);
        const chapter = html.match(
          /<section id="observations"[\s\S]*?<\/section>/,
        )?.[0];
        assert.ok(chapter, path);
        assert.ok(chapter.includes('src="' + photo + '"'), path);
        assert.ok(chapter.includes('href="' + observation.source + '"'), path);
        assert.ok(
          chapter.includes(renderToStaticMarkup(t(observation.caption))),
          path,
        );
        if (locale !== 'zh-CN')
          assert.notEqual(t(observation.caption), observation.caption, path);
      }
      for (const [, value] of facts) assert.ok(html.includes(value), path);
      assert.equal(html.match(/<h1\b/g)?.length, 1, path);
      for (const key of [
        structureDynamics,
        structureEvidence,
        dynamics,
        evidence,
        extent,
        detail,
        image.caption,
        '位置与尺度',
        '三维模型',
      ]) {
        if (locale !== 'zh-CN') assert.notEqual(t(key), key, path);
        assert.ok(html.includes(renderToStaticMarkup(t(key))), path);
      }
      assert.ok(html.includes('href="' + indexPath + '"'), path);
      assert.ok(html.includes('&amp;structure=' + region.id + '"'), path);
      for (const id of bodies) {
        assert.ok(catalogEntry(id), id);
        assert.ok(
          html.includes('href="' + bodyDetailsPath(locale, id) + '"'),
          path,
        );
      }
      for (const { url } of sources)
        assert.ok(html.includes('href="' + url + '"'), path);
    }
  }
  assert.equal(structureStaticParams().length, paths.size);
  assert.equal(structureIndexStaticParams().length, seoLocales.length);
});

void test('orbital regions use charts for covers and reserve member photos for observations', async () => {
  for (const { id } of regions) {
    const { image, observation } = structureProfiles[id];
    const orbital = id !== 'heliosphere' && id !== 'oort';
    assert.equal(Boolean(image.orbitChart), orbital);
    assert.equal(structureImagePath(id).endsWith('-orbits.webp'), orbital);
    assert.equal(
      Boolean(observation),
      ['asteroids', 'outer', 'kuiper'].includes(id),
    );
    for (const illustration of [image, observation]) {
      if (!illustration) continue;
      const path = structureImagePath(id, illustration);
      const { format, width, height } = await sharp('public' + path).metadata();
      assert.equal(format, 'webp', path);
      assert.deepEqual(
        [width, height],
        [illustration.width, illustration.height],
        path,
      );
      assert.ok(statSync('public' + path).size < 220_000, path);
      assert.ok(isPwaAssetPath(path));
      assert.notEqual(illustration.credit, '');
      assert.equal(
        new URL(illustration.source).hostname,
        illustration.orbitChart ? 'github.com' : 'science.nasa.gov',
      );
    }
  }
});

void test('scattered disk examples reach well beyond the Kuiper belt on inclined orbits', () => {
  assert.equal(scatteredOrbits.length, 5);
  for (const orbit of scatteredOrbits) {
    const [q, Q, inclination] = orbit;
    const near = new Vector3(...scatteredPoint(orbit, 0));
    const far = new Vector3(...scatteredPoint(orbit, Math.PI));
    assert.ok(q >= 30 && q < 40 && Q > 100);
    assert.ok(Math.abs(near.length() - q) < 1e-9);
    assert.ok(Math.abs(far.length() - Q) < 1e-9);
    const normal = near
      .cross(new Vector3(...scatteredPoint(orbit, Math.PI / 2)))
      .normalize();
    assert.ok(
      Math.abs((Math.acos(normal.y) * 180) / Math.PI - inclination) < 1e-9,
    );
  }
});
