import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import sharp from 'sharp/lib/index.js';
import { catalogEntries } from '../lib/seo';
import { portraitPath } from '../lib/profile-images';

void test('development startup generates every catalog portrait without deleting share cards', async () => {
  const root = process.cwd();
  const packageJson = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf8'),
  );
  assert.match(packageJson.scripts.predev, /generate-og\.ts --portraits-only/);
  const dir = mkdtempSync(join(tmpdir(), 'orbit-dev-portraits-'));
  try {
    mkdirSync(join(dir, 'public', 'og'), { recursive: true });
    writeFileSync(join(dir, 'public', 'og', 'keep.txt'), 'keep');
    for (const name of ['models', 'textures']) {
      symlinkSync(join(root, 'public', name), join(dir, 'public', name));
    }
    symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
    execFileSync(
      process.execPath,
      [
        '--import',
        'tsx',
        resolve(root, 'scripts/generate-og.ts'),
        '--portraits-only',
      ],
      {
        cwd: dir,
        timeout: 120_000,
      },
    );
    assert.equal(
      readFileSync(join(dir, 'public', 'og', 'keep.txt'), 'utf8'),
      'keep',
    );
    for (const entry of catalogEntries()) {
      const file = join(dir, 'public', portraitPath(entry.data.id));
      const image = await sharp(file).metadata();
      assert.equal(image.format, 'webp', entry.data.id);
      assert.ok(image.width && image.height, entry.data.id);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
