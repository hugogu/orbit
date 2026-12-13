import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp/lib/index.js';
import { statSync } from 'node:fs';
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
      const { extent, detail, image, facts } = structureProfiles[region.id];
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

void test('each profile has a correctly sized and cacheable local cover with attribution', async () => {
  for (const { id } of regions) {
    const path = structureImagePath(id);
    const { image } = structureProfiles[id];
    const { format, width, height } = await sharp('public' + path).metadata();
    assert.equal(format, 'webp', path);
    assert.deepEqual([width, height], [image.width, image.height], path);
    assert.ok(statSync('public' + path).size < 220_000, path);
    assert.ok(isPwaAssetPath(path));
    assert.notEqual(image.credit, '');
    assert.equal(new URL(image.source).hostname, 'science.nasa.gov');
  }
});
