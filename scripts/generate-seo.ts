import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderRobots } from '../lib/robots';
import { renderSitemap } from '../lib/sitemap';

const publicDir = resolve('public');
mkdirSync(publicDir, { recursive: true });

writeFileSync(resolve(publicDir, 'sitemap.xml'), renderSitemap());
writeFileSync(resolve(publicDir, 'robots.txt'), renderRobots());
