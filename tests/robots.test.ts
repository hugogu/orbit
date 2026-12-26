import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { localePath } from '../lib/i18n';
import { renderRobots } from '../lib/robots';
import { seoLocales } from '../lib/seo';

void test('robots.txt limits disallows to localized share URLs', () => {
  const rules = renderRobots().split('\n');
  assert.deepEqual(rules.slice(0, 2), ['User-agent: *', 'Allow: /']);
  assert.deepEqual(
    rules.filter((rule) => rule.startsWith('Disallow:')),
    seoLocales.flatMap((locale) => {
      const path = `/${localePath(locale)}/share`;
      return [`Disallow: ${path}$`, `Disallow: ${path}?`, `Disallow: ${path}/`];
    }),
  );
});

void test('production SEO generation publishes robots.txt alongside the sitemap', () => {
  const directory = mkdtempSync(join(tmpdir(), 'orbit-robots-'));
  const origin = 'https://orbit.example';
  try {
    symlinkSync(resolve('node_modules'), join(directory, 'node_modules'));
    execFileSync(
      process.execPath,
      ['--import', 'tsx', resolve('scripts/generate-seo.ts')],
      {
        cwd: directory,
        env: { ...process.env, NEXT_PUBLIC_SITE_URL: origin },
      },
    );

    const robots = readFileSync(join(directory, 'public/robots.txt'), 'utf8');
    assert.match(robots, /^Sitemap: https:\/\/orbit\.example\/sitemap\.xml$/m);
    assert.equal(
      robots.replace(/^Sitemap: .*$/m, 'Sitemap:'),
      renderRobots().replace(/^Sitemap: .*$/m, 'Sitemap:'),
    );
    assert.match(
      readFileSync(join(directory, 'public/sitemap.xml'), 'utf8'),
      /<loc>https:\/\/orbit\.example\/<\/loc>/,
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
