import { absoluteSiteUrl, seoLocales } from './seo';
import { sharePath } from './share-view';

export function renderRobots() {
  const shareRules = seoLocales.flatMap((locale) => {
    const path = sharePath(locale, null);
    // Match the share page, its query strings and its body-specific routes.
    // A broad prefix also catches assets such as /_next/static/chunks/share-view-*.js.
    return [`Disallow: ${path}$`, `Disallow: ${path}?`, `Disallow: ${path}/`];
  });
  return [
    'User-agent: *',
    'Allow: /',
    ...shareRules,
    `Sitemap: ${absoluteSiteUrl('/sitemap.xml')}`,
    '',
  ].join('\n');
}
