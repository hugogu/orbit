import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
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
import { isProfilePath } from '../lib/pwa';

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
      const path = structureDetailsPath(locale, slug);
      assert.ok(!paths.has(path));
      paths.add(path);
      assert.ok(isProfilePath(path));
      assert.ok(index.includes('href="' + path + '"'));
      const canonical = absoluteSiteUrl(path);
      const entry = maps.get(canonical);
      assert.ok(entry, path);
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
      const html = renderToStaticMarkup(await StructurePage(props));
      assert.equal(html.match(/<h1\b/g)?.length, 1, path);
      for (const key of [
        structureDynamics,
        structureEvidence,
        dynamics,
        evidence,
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
