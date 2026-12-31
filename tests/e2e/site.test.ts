// The built sample site behind real web servers, driven by a real browser. Needs Docker and Chrome.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { chromium, type Browser, type Page } from 'playwright-core';

const build = resolve('sample/build');
const docker = (...args: string[]) => execFileSync('docker', args, { encoding: 'utf8' }).trim();

const entry = {
  id: 'never-seen-before',
  address: '/content/never-seen-before',
  kind: 'page',
  format: 'markdown',
  file: 'never-seen-before.md',
  title: 'Never seen before',
};

function hashes(folder: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const item of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!item.isFile()) continue;
    const path = join(item.parentPath, item.name);
    result[path] = createHash('sha256').update(readFileSync(path)).digest('hex');
  }
  return result;
}

for (const variant of ['rewrite', 'redirect']) {
  describe(`behind a web server with the ${variant}`, () => {
    let runtime: string;
    let container: string;
    let origin: string;
    let browser: Browser;
    let page: Page;
    let built: Record<string, string>;
    const pageErrors: string[] = [];

    const manifest = (text: string) => writeFileSync(join(runtime, 'manifest.json'), text);
    const heading = (name: string) => page.getByRole('heading', { name, level: 1 }).waitFor();

    before(async () => {
      built = hashes(build);
      runtime = mkdtempSync(join(tmpdir(), 'runtime-'));
      chmodSync(runtime, 0o755);
      manifest('{"pages":[]}');
      container = docker(
        'run',
        '--detach',
        '--publish=127.0.0.1::80',
        `--volume=${build}:/usr/share/nginx/html:ro`,
        `--volume=${runtime}:/usr/share/nginx/runtime:ro`,
        `--volume=${resolve(`sample/server/${variant}.conf`)}:/etc/nginx/conf.d/default.conf:ro`,
        'nginx:1.29-alpine',
      );
      origin = `http://${docker('port', container, '80/tcp').split('\n')[0]}`;
      for (let tries = 0; ; tries++) {
        try {
          await fetch(origin);
          break;
        } catch (error) {
          if (tries > 50) throw error;
          await new Promise((done) => setTimeout(done, 100));
        }
      }
      browser = await chromium.launch({ channel: 'chrome' });
      page = await browser.newPage();
      page.setDefaultTimeout(10_000);
      page.on('pageerror', (error) => pageErrors.push(error.message));
      writeFileSync(join(runtime, entry.file), 'Added after the build. <b>Plain text.</b>');
      manifest(JSON.stringify({ pages: [entry] }));
    });

    after(async () => {
      await browser?.close();
      if (container) docker('rm', '--force', container);
      if (runtime) rmSync(runtime, { recursive: true, force: true });
    });

    test('a page added after the build opens by direct link', async () => {
      const response = await page.goto(`${origin}/content/never-seen-before`);
      assert.equal(response?.status(), 200);
      assert.equal(response?.request().redirectedFrom() !== null, variant === 'redirect');
      await heading(entry.title);
      await page.getByText('Added after the build. <b>Plain text.</b>').waitFor();
      assert.equal(page.url(), `${origin}/content/never-seen-before`);
    });

    test('a link on a built page opens it without a full page load', async () => {
      await page.goto(origin);
      await page.evaluate('window.sameDocument = true');
      await page.getByRole('link', { name: 'A page added after the build' }).click();
      await heading(entry.title);
      assert.equal(await page.evaluate('window.sameDocument'), true);
    });

    test('a missing address shows the not-found view and built pages still open', async () => {
      await page.goto(`${origin}/content/missing`);
      await heading('Page Not Found');
      await page.goto(origin);
      await heading('Built page');
    });

    test('a built file is served instead of the loader', async () => {
      const response = await page.goto(`${origin}/content/built`);
      assert.match((await response?.text()) ?? '', /This page was part of the build/);
      await heading('Built page below the content address');
      await page.goto(origin);
      await page.getByRole('link', { name: 'A built page below the same address' }).click();
      await heading('Built page below the content address');
    });

    test('a bad manifest shows an error that can be retried, and built pages work', async () => {
      for (const bad of ['{"nothing":true}', 'not json']) {
        manifest(bad);
        await page.goto(`${origin}/content/never-seen-before`);
        await heading('This content could not be loaded');
      }
      manifest(JSON.stringify({ pages: [entry] }));
      await page.getByRole('button', { name: 'Try again' }).click();
      await heading(entry.title);

      rmSync(join(runtime, 'manifest.json'));
      await page.goto(`${origin}/content/never-seen-before`);
      await heading('This content could not be loaded');
      await page.goto(origin);
      await heading('Built page');
      manifest(JSON.stringify({ pages: [entry] }));
    });

    test('a redirect path outside the runtime addresses is ignored', async () => {
      await page.goto(`${origin}/content/?path=/elsewhere`);
      await heading('Page Not Found');
      assert.equal(page.url(), `${origin}/content/?path=/elsewhere`);
    });

    test('a redirect path the router cannot read is ignored', async () => {
      await page.goto(`${origin}/content/?path=/content/%25zz%`);
      await heading('Page Not Found');
    });

    test('the pages raised no script errors', () => {
      assert.deepEqual(pageErrors, []);
    });

    test('nothing in the build output changed', () => {
      assert.deepEqual(hashes(build), built);
    });
  });
}
