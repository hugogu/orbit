import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp/lib/index.js';
import {
  absoluteSiteUrl,
  bodiesIndexDescription,
  bodiesIndexPath,
  bodiesIndexTitle,
  bodyDetailsPath,
  catalogEntries,
  entryImagePath,
  homePath,
  ogImagePath,
  profileAncestors,
  profileDescription,
  profileTitle,
  seoSiteName,
  seoLocales,
  siteOrigin,
  structuresIndexPath,
} from '../lib/seo';
import { squareImagePath, portraitCredit } from '../lib/profile-images';
import { profileContent } from '../lib/profile-content';
import { cometElements } from '../lib/comets';
import { axialTiltNote } from '../lib/profile-properties';
import { languages, translator, type Locale } from '../lib/i18n';
import { wikidataEntity, wikidataUrl } from '../lib/wikidata';
import { htmlTagAttributes } from './lib/html-tags';

const output = (path: string) =>
  resolve('dist/client', path.replace(/^\//, ''));
const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;',
      })[c]!,
  );
const entries = catalogEntries();
const hasRel = (attributes: ReadonlyMap<string, string>, rel: string) =>
  (attributes.get('rel') ?? '')
    .split(/\s+/)
    .some((value) => value.toLowerCase() === rel);
for (const entry of entries) {
  const credit = portraitCredit(entry);
  for (const [path, size] of [
    [entryImagePath(entry), 1000],
    [squareImagePath(entry.data.id), 600],
  ] as const) {
    const image = await sharp(output(path)).metadata();
    assert.equal(image.width, size, path);
    assert.equal(image.height, size, path);
    assert.ok(image.xmp?.toString().includes(credit.license), path);
  }
  for (const locale of seoLocales) {
    const path = bodyDetailsPath(locale, entry.data.id);
    const html = readFileSync(output(`${path}.html`), 'utf8');
    const head = html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)?.[0] ?? '';
    const [htmlTag] = htmlTagAttributes(html, 'html');
    const linkTags = htmlTagAttributes(head, 'link');
    const metaTags = htmlTagAttributes(head, 'meta');
    assert.ok(
      linkTags.some(
        (attributes) =>
          hasRel(attributes, 'manifest') &&
          attributes.get('href') === '/manifest.webmanifest',
      ),
      `PWA manifest: ${path}`,
    );
    assert.ok(
      linkTags.some(
        (attributes) =>
          hasRel(attributes, 'apple-touch-icon') &&
          attributes.get('href') === '/icons/apple-touch-icon.png',
      ),
      `Apple touch icon: ${path}`,
    );
    assert.ok(
      metaTags.some(
        (attributes) =>
          attributes.get('name') === 'theme-color' &&
          attributes.get('content') === '#080d16',
      ),
      `PWA theme color: ${path}`,
    );
    const t = translator(locale);
    if (entry.kind === 'comet') {
      const facts =
        html.match(/<dl class="seo-facts">[\s\S]*?<\/dl>/)?.[0] ?? '';
      assert.ok(
        facts.includes(
          `<dt>${escapeHtml(t('轨道元素历元'))}</dt><dd>JD(TDB) ${cometElements(entry.data).epoch}</dd>`,
        ),
        `Comet element epoch in core facts: ${path}`,
      );
      const note =
        html.match(
          /<details class="profile-data-note">[\s\S]*?<\/details>/,
        )?.[0] ?? '';
      assert.ok(!note.includes(escapeHtml(t('轨道元素历元'))), path);
    }
    assert.equal(htmlTag?.get('lang'), languages[locale].intl, path);
    if (['jupiter', 'saturn', 'uranus', 'neptune'].includes(entry.data.id)) {
      const credits =
        html.match(/<div id="image-credits"[\s\S]*?<\/div>/)?.[0] ?? '';
      assert.ok(credits.includes(escapeHtml(t('渲染贴图来源'))), path);
      assert.ok(credits.includes(`href="${escapeHtml(credit.url)}"`), path);
      assert.ok(credits.includes(`href="${escapeHtml(credit.license)}"`), path);
      assert.ok(
        credits.includes(
          escapeHtml(t('图像基于已有贴图重新投影与布光，不代表实时观测照片。')),
        ),
        path,
      );
      assert.ok(!credits.includes(t('表面素材')), path);
    }
    assert.ok(
      head.includes(
        `<title>${escapeHtml(profileTitle(entry, locale))} | ${seoSiteName}</title>`,
      ),
      path,
    );
    assert.ok(
      metaTags.some(
        (attributes) =>
          attributes.get('name') === 'description' &&
          attributes.get('content') ===
            escapeHtml(profileDescription(entry, locale)),
      ),
      `Profile description: ${path}`,
    );
    assert.ok(
      linkTags.some(
        (attributes) =>
          hasRel(attributes, 'canonical') &&
          attributes.get('href') === absoluteSiteUrl(path),
      ),
      path,
    );
    for (const alternate of seoLocales) {
      assert.ok(
        linkTags.some(
          (attributes) =>
            hasRel(attributes, 'alternate') &&
            attributes.get('hreflang') === languages[alternate].intl &&
            attributes.get('href') ===
              absoluteSiteUrl(bodyDetailsPath(alternate, entry.data.id)),
        ),
        path,
      );
    }
    const ogTags = metaTags.filter((attributes) =>
      (attributes.get('property') ?? '').toLowerCase().startsWith('og:image'),
    );
    assert.equal(
      ogTags
        .find(
          (attributes) =>
            attributes.get('property')?.toLowerCase() === 'og:image',
        )
        ?.get('content'),
      absoluteSiteUrl(squareImagePath(entry.data.id)),
      path,
    );
    assert.ok(
      ogTags.some(
        (attributes) =>
          attributes.get('property')?.toLowerCase() === 'og:image:width' &&
          attributes.get('content') === '600',
      ),
      path,
    );
    assert.ok(
      ogTags.some(
        (attributes) =>
          attributes.get('property')?.toLowerCase() === 'og:image:width' &&
          attributes.get('content') === '1200',
      ),
      path,
    );
    assert.ok(
      ogTags.some(
        (attributes) =>
          attributes.get('property')?.toLowerCase() === 'og:image:alt',
      ),
      path,
    );
    assert.ok(
      metaTags.some(
        (attributes) =>
          attributes.get('name')?.toLowerCase() === 'twitter:card' &&
          attributes.get('content') === 'summary_large_image',
      ),
      path,
    );
    assert.ok(
      metaTags.some(
        (attributes) =>
          attributes.get('name')?.toLowerCase() === 'twitter:image' &&
          attributes.get('content') ===
            absoluteSiteUrl(ogImagePath(locale, entry.data.id)),
      ),
      path,
    );
    assert.ok(
      html.includes(escapeHtml(t(profileContent[entry.data.id].intro))),
      path,
    );
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, path);
    const hero =
      html.match(/<figure class="seo-hero">[\s\S]*?<\/figure>/)?.[0] ?? '';
    assert.ok(hero.includes(entryImagePath(entry)), path);
    assert.ok(!hero.includes('/textures/'), path);
    assert.ok(!html.includes('透明说明假设'), path);
    const graph = JSON.parse(
      html.match(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
      )![1],
    )['@graph'];
    const webpage = graph.find(
      (node: Record<string, unknown>) => node['@type'] === 'WebPage',
    );
    const primaryImage = webpage.primaryImageOfPage as Record<string, unknown>;
    assert.equal(primaryImage.license, credit.license, path);
    assert.equal(
      primaryImage.acquireLicensePage,
      new URL(credit.url, `${siteOrigin}/`).toString(),
      path,
    );
    assert.deepEqual(
      primaryImage.creator,
      {
        '@type': 'Organization',
        name: seoSiteName,
        url: siteOrigin,
      },
      path,
    );
    assert.match(String(primaryImage.copyrightNotice), /Source attribution/);
    assert.equal(
      primaryImage.creditText,
      `${credit.name}; rendered by ORBIT`,
      path,
    );
    assert.equal(
      primaryImage.contentUrl,
      absoluteSiteUrl(entryImagePath(entry)),
      path,
    );
    // The page's subject is a schema.org Place that Wikidata names.
    const body = graph.find(
      (node: Record<string, unknown>) =>
        node['@id'] === `${absoluteSiteUrl(path)}#astronomical-body`,
    );
    assert.equal(body['@type'], 'Place', path);
    assert.equal(
      body.sameAs,
      wikidataUrl(wikidataEntity(entry.data.id).item),
      path,
    );
    assert.deepEqual(webpage.mainEntity, { '@id': body['@id'] }, path);
    // Every structured figure is printed beside the same label.
    for (const property of body.additionalProperty as Array<
      Record<string, unknown>
    >) {
      const name = escapeHtml(String(property.name));
      assert.ok(html.includes(`<dt>${name}</dt>`), `${path}: ${name}`);
      if (typeof property.value === 'string')
        assert.ok(
          html.includes(`<dd>${escapeHtml(property.value)}</dd>`),
          `${path}: ${name}`,
        );
    }
    if (entry.kind === 'body') {
      const rotation = body.additionalProperty.find(
        (property: Record<string, unknown>) =>
          property.propertyID === 'rotationPeriod',
      );
      const printed = Number(rotation.value).toLocaleString(locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 5,
      });
      assert.ok(
        html.includes(`<dd>${printed} ${t('天')}</dd>`),
        `${path}: visible rotation matches structured value`,
      );
      assert.equal(rotation.unitCode, 'DAY', path);
      assert.equal(rotation.unitText, 'd', path);
      if (entry.data.id !== 'sun') {
        assert.equal(
          rotation.name,
          t(entry.data.id === 'saturn' ? 'System III 自转周期' : '恒星自转周期'),
          path,
        );
        assert.ok(
          html.includes(
            escapeHtml(
              t(
                '恒星日以远方恒星为参照；太阳日以太阳再次经过同一子午线为参照。',
              ),
            ),
          ),
          path,
        );
        if (entry.data.id === 'saturn')
          assert.ok(
            html.includes(
              escapeHtml(
                t('土星所列约 0.44401 天（10 小时 39 分 23 秒）采用 NASA 的 System III 无线电参考系；卡西尼号环震学估计的内部自转周期约为 10 小时 33 分 38 秒。两者测量方法不同，均非唯一确定的土星日长。'),
              ),
            ),
            path,
          );
      }
      const axialTilt = body.additionalProperty.find(
        (property: Record<string, unknown>) =>
          property.propertyID === 'axialTilt',
      );
      if (axialTilt) {
        assert.ok(
          html.includes(
            '<dt>' +
              escapeHtml(String(axialTilt.name)) +
              '</dt><dd>' +
              String(axialTilt.value) +
              '°</dd>',
          ),
          path + ': visible axial tilt matches structured data',
        );
        assert.ok(
          html.includes(escapeHtml(t(axialTiltNote))),
          path + ': reference plane definition',
        );
      }
    }
    // Both breadcrumbs climb through the index, and a moon through its planet.
    const ancestors = profileAncestors(entry, locale);
    const trail = graph.find(
      (node: Record<string, unknown>) => node['@type'] === 'BreadcrumbList',
    ).itemListElement as Array<Record<string, string>>;
    assert.deepEqual(
      trail.map((step) => step.item),
      [
        absoluteSiteUrl('/'),
        ...ancestors.map((step) => absoluteSiteUrl(step.path)),
        absoluteSiteUrl(path),
      ],
      path,
    );
    const crumbs =
      html.match(/<nav class="seo-breadcrumb"[\s\S]*?<\/nav>/)?.[0] ?? '';
    for (const step of ancestors)
      assert.ok(
        crumbs.includes(`href="${step.path}"`),
        `${path}: ${step.path}`,
      );
    const image = await sharp(
      output(ogImagePath(locale, entry.data.id)),
    ).metadata();
    assert.equal(image.width, 1200, path);
    assert.equal(image.height, 630, path);
    assert.ok(image.xmp?.toString().includes(credit.license), path);
  }
}

// The collection page every profile's breadcrumb climbs to.
for (const locale of seoLocales) {
  const path = bodiesIndexPath(locale);
  const html = readFileSync(output(`${path}.html`), 'utf8');
  const head = html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)?.[0] ?? '';
  const [htmlTag] = htmlTagAttributes(html, 'html');
  const linkTags = htmlTagAttributes(head, 'link');
  assert.equal(htmlTag?.get('lang'), languages[locale].intl, path);
  assert.ok(
    head.includes(
      `<title>${escapeHtml(bodiesIndexTitle(locale))} | ${seoSiteName}</title>`,
    ),
    path,
  );
  assert.ok(html.includes(escapeHtml(bodiesIndexDescription(locale))), path);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1, path);
  assert.ok(
    linkTags.some(
      (attributes) =>
        hasRel(attributes, 'canonical') &&
        attributes.get('href') === absoluteSiteUrl(path),
    ),
    path,
  );
  for (const alternate of seoLocales)
    assert.ok(
      linkTags.some(
        (attributes) =>
          hasRel(attributes, 'alternate') &&
          attributes.get('hreflang') === languages[alternate].intl &&
          attributes.get('href') ===
            absoluteSiteUrl(bodiesIndexPath(alternate)),
      ),
      `${path}: ${alternate}`,
    );
  const graph = JSON.parse(
    html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1],
  )['@graph'] as Array<Record<string, unknown>>;
  const list = graph.find((node) => node['@type'] === 'ItemList')!;
  const items = list.itemListElement as Array<Record<string, string>>;
  assert.equal(list.numberOfItems, entries.length, path);
  assert.equal(items.length, entries.length, path);
  for (const entry of entries) {
    // Every profile is one link away, in this locale's own URLs.
    const profile = bodyDetailsPath(locale, entry.data.id);
    assert.ok(html.includes(`href="${profile}"`), `${path}: ${entry.data.id}`);
    assert.ok(
      items.some((item) => item.url === absoluteSiteUrl(profile)),
      `${path}: ${entry.data.id}`,
    );
  }
}
console.log(
  `Verified ${entries.length * seoLocales.length} exported profiles and ${seoLocales.length} body indexes: rendered images, localized copy, metadata, hreflang, canonical links, attribution and structured data.`,
);

const homepages: [string, Locale][] = [
  ['/', 'en'],
  ...seoLocales.map((locale): [string, Locale] => [homePath(locale), locale]),
];
for (const [path, locale] of homepages) {
  const html = readFileSync(output(path === '/' ? 'index.html' : `${path}.html`), 'utf8');
  const head = html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)?.[0] ?? '';
  const canonical = htmlTagAttributes(head, 'link').find((tag) => hasRel(tag, 'canonical'))?.get('href');
  assert.ok(canonical, path);
  assert.equal(new URL(canonical).href, absoluteSiteUrl(path), path);
  const overview = html.match(/<section class="observatory-overview"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1, path);
  assert.ok(overview.includes(escapeHtml(translator(locale)('太阳系观测台'))), path);
  assert.ok(overview.includes(`href="${bodiesIndexPath(locale)}"`), path);
  assert.ok(overview.includes(`href="${structuresIndexPath(locale)}"`), path);
  for (const alternate of seoLocales) {
    assert.ok(overview.includes(`href="${homePath(alternate)}"`), `${path}: ${alternate}`);
  }
}
console.log(`Verified ${homepages.length} exported homepage introductions and direct catalogue and language links.`);
