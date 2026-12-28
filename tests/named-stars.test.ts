import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import StarPage, {
  generateMetadata,
  generateStaticParams,
} from '../app/_pages/star-page';
import NamedStarCard from '../components/named-star-card';
import { getMessages, languages, localePath, translator } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/provider';
import { namedStar, namedStars, matchNamedStars } from '../lib/named-stars';
import { isProfilePath } from '../lib/pwa';
import { absoluteSiteUrl, seoLocales, starDetailsPath } from '../lib/seo';
import { sitemapEntries } from '../lib/sitemap';
import { parseStarCatalog } from '../lib/star-catalog';

void test('every named star matches a distinct shipped Bright Star Catalogue record', () => {
  const file = readFileSync('public/sky/bright-stars.bin');
  const catalog = parseStarCatalog(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
  );
  const matches = matchNamedStars(catalog);
  assert.equal(matches.length, namedStars.length);
  assert.equal(
    new Set(matches.map(({ offset }) => offset)).size,
    namedStars.length,
  );
  for (const { star, offset } of matches)
    assert.equal(
      Number(catalog.magnitudes[offset / 3].toFixed(2)),
      star.magnitude,
      star.id,
    );
});

void test('the ground sky star card renders inline with the localized facts and profile link', () => {
  const star = namedStar('polaris')!;
  const renderCard = (selection: typeof star | null) =>
    renderToStaticMarkup(
      createElement(
        I18nProvider,
        { initialLocale: 'en' },
        createElement(NamedStarCard, { star: selection, onDismiss: () => {} }),
      ),
    );
  const html = renderCard(star);
  assert.match(html, /<aside\b[^>]+aria-labelledby=/);
  assert.match(html, /<h2\b[^>]*>.*Polaris<\/h2>/);
  assert.match(html, /Ursa Minor/);
  assert.match(html, /HR 424/);
  assert.match(html, /href="\/en-US\/stars\/polaris"/);
  assert.match(html, /aria-label="Close star overview"/);
  assert.doesNotMatch(html, /role="dialog"|aria-modal|aria-haspopup/);
  assert.doesNotMatch(renderCard(null), /<aside\b/);
});

void test('named-star profiles are localized, linked and pre-renderable', async () => {
  const generated = new Set(
    generateStaticParams().map(({ locale, id }) => `/${locale}/stars/${id}`),
  );
  const sitemap = new Map(sitemapEntries().map((entry) => [entry.loc, entry]));
  assert.equal(generated.size, namedStars.length * seoLocales.length);
  for (const star of namedStars) {
    for (const locale of seoLocales) {
      const t = translator(locale);
      const messages = getMessages(locale);
      assert.ok(Object.hasOwn(messages, star.name), locale);
      assert.ok(Object.hasOwn(messages, star.summary), locale);
      const path = starDetailsPath(locale, star.id);
      const canonical = absoluteSiteUrl(path);
      assert.ok(isProfilePath(path));
      assert.ok(generated.has(path));
      assert.equal(
        sitemap
          .get(canonical)
          ?.alternates?.find(
            ({ hreflang }) => hreflang === languages[locale].intl,
          )?.href,
        canonical,
      );
      const params = Promise.resolve({
        locale: localePath(locale),
        id: star.id,
      });
      const metadata = await generateMetadata({ params });
      assert.equal(metadata.alternates?.canonical, canonical);
      assert.equal(metadata.title, t(star.name));
      const html = renderToStaticMarkup(await StarPage({ params }));
      assert.ok(
        html.includes(`<h1>${renderToStaticMarkup(t(star.name))}</h1>`),
        path,
      );
      assert.ok(html.includes(renderToStaticMarkup(t(star.summary))), path);
      assert.ok(html.includes(`HR ${star.hr}`), path);
    }
  }
});
