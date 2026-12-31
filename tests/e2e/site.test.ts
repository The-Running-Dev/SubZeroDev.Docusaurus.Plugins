// The built sample site behind real web servers, driven by a real browser. Needs Docker and Chrome.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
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

const jsonEntry = {
  id: 'from-json',
  address: '/content/from-json',
  kind: 'page',
  format: 'json',
  file: 'from-json.json',
  title: 'From JSON',
};
const sample = (name: string) => readFileSync(resolve('sample/runtime', name), 'utf8');

/** Checks the sample article: theme elements, image and anchor. */
async function rendered(page: Page): Promise<void> {
  const article = page.locator('article.markdown');
  await article.getByRole('heading', { name: 'A table', level: 2 }).waitFor();
  await article.locator('h2#a-table a.hash-link').waitFor({ state: 'attached' });
  await article.getByRole('listitem').first().waitFor();
  await article.getByRole('table').getByRole('cell', { name: 'Styles' }).waitFor();
  await article.locator('.theme-code-block .token').first().waitFor();
  const image = article.getByRole('img', { name: 'A blue square' });
  await image.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const found = document.querySelector<HTMLImageElement>('article img');
    return found?.complete && found.naturalWidth === 64;
  });
  assert.equal(await article.locator('script, a[href^="javascript:"]').count(), 0);
  assert.notEqual(await page.title(), 'script ran');
}

/** Starts a web server for a built site and returns its container. */
const serve = (site: string, variant: string, extra: string[] = []) =>
  docker(
    'run',
    '--detach',
    '--publish=127.0.0.1::80',
    `--volume=${site}:/usr/share/nginx/html:ro`,
    `--volume=${resolve(`sample/server/${variant}.conf`)}:/etc/nginx/conf.d/default.conf:ro`,
    ...extra,
    'nginx:1.29-alpine',
  );

async function ready(container: string): Promise<string> {
  const origin = `http://${docker('port', container, '80/tcp').split('\n')[0]}`;
  for (let tries = 0; ; tries++) {
    try {
      await fetch(origin);
      return origin;
    } catch (error) {
      if (tries > 50) throw error;
      await new Promise((done) => setTimeout(done, 100));
    }
  }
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
      container = serve(build, variant, [`--volume=${runtime}:/usr/share/nginx/runtime:ro`]);
      origin = await ready(container);
      browser = await chromium.launch({ channel: 'chrome' });
      page = await browser.newPage();
      page.setDefaultTimeout(10_000);
      page.on('pageerror', (error) => pageErrors.push(error.message));
      writeFileSync(join(runtime, entry.file), 'Added after the build. <b>Plain text.</b>');
      cpSync(resolve('sample/runtime/images'), join(runtime, 'images'), { recursive: true });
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
      await page.getByText('Added after the build. Plain text.').waitFor();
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

    test('Markdown and JSON files are drawn with the theme, and anchors work', async () => {
      writeFileSync(join(runtime, entry.file), sample('never-seen-before.md'));
      writeFileSync(join(runtime, 'from-json.json'), sample('from-json.json'));
      manifest(JSON.stringify({ pages: [entry, jsonEntry] }));
      await page.setViewportSize({ width: 1000, height: 300 });
      await page.goto(`${origin}/content/never-seen-before#a-table`);
      await page.waitForFunction(() => window.scrollY > 0);
      await rendered(page);
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.getByRole('link', { name: 'link to another runtime page' }).click();
      await heading('From JSON');
      await page.getByRole('heading', { name: 'From a JSON file', level: 2 }).waitFor();
    });

    test('scripts, handlers and script links in content run and add nothing', async () => {
      const hostile = '<img src=x onerror="window.ran=1">';
      writeFileSync(
        join(runtime, 'hostile.md'),
        [
          '<script>window.ran=1</script>',
          hostile,
          `<div ${'onclick'}="window.ran=1">block</div>`,
          '[one](javascript:window.ran=1) [two](JAVASCRIPT:window.ran=1) <javascript:window.ran=1>',
          '![three](javascript:window.ran=1) ![four](drawing.svg)',
          '```mermaid\ngraph TD; A-->B\n```',
          'The end.',
        ].join('\n\n'),
      );
      const bad = { ...entry, file: 'hostile.md', title: hostile, summary: hostile };
      manifest(JSON.stringify({ pages: [bad] }));
      await page.goto(`${origin}/content/never-seen-before`);
      await page.getByText('The end.').waitFor();
      await heading(hostile);
      const article = page.locator('article');
      assert.equal(await article.locator('script, img, [onclick], [onerror], a[href]').count(), 0);
      await article.getByText('one', { exact: true }).click();
      await article.locator('pre').getByText('graph TD; A-->B').waitFor();
      assert.equal(await page.evaluate('window.ran'), undefined);
    });

    test('a link the router cannot read and content too deep to draw do not crash the page', async () => {
      writeFileSync(join(runtime, 'odd.md'), 'Before [broken](Caf%E9) after.');
      manifest(JSON.stringify({ pages: [{ ...entry, file: 'odd.md' }] }));
      await page.goto(`${origin}/content/never-seen-before`);
      await page.getByText('Before broken after.').waitFor();

      writeFileSync(join(runtime, 'odd.md'), `${'> '.repeat(5000)}x`);
      await page.reload();
      await page.getByText('This content cannot be shown.').waitFor();
      await heading(entry.title);
    });

    test('a missing content file reloads once and then shows an error', async () => {
      manifest(JSON.stringify({ pages: [{ ...entry, file: 'gone.md' }] }));
      let loads = 0;
      const count = () => loads++;
      page.on('load', count);
      await page.goto(`${origin}/content/never-seen-before`);
      await heading('This content could not be loaded');
      page.off('load', count);
      assert.equal(loads, 2);
    });

    test('a built page wins over an entry, and a removed entry is gone after a reload', async () => {
      manifest(JSON.stringify({ pages: [{ ...entry, address: '/content/built' }] }));
      await page.goto(`${origin}/content/built`);
      await heading('Built page below the content address');
      manifest(JSON.stringify({ pages: [entry] }));
      await page.goto(`${origin}/content/never-seen-before`);
      await heading(entry.title);
      manifest('{"pages":[]}');
      rmSync(join(runtime, entry.file));
      await page.reload();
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

test('the manifest and content can be on another origin that allows it', async () => {
  const content = createServer((request, response) => {
    response.setHeader('Access-Control-Allow-Origin', '*');
    try {
      const file = new URL(request.url ?? '/', 'http://localhost').pathname.slice(1);
      const body = readFileSync(resolve('sample/runtime', file));
      if (file.endsWith('.png')) response.setHeader('Content-Type', 'image/png');
      response.end(body);
    } catch {
      response.statusCode = 404;
      response.end();
    }
  });
  await new Promise<void>((done) => content.listen(0, '127.0.0.1', done));
  const contentOrigin = `http://127.0.0.1:${(content.address() as AddressInfo).port}`;
  const folder = mkdtempSync(join(tmpdir(), 'remote-build-'));
  chmodSync(folder, 0o755);
  let container = '';
  let browser: Browser | undefined;
  try {
    execFileSync(
      process.execPath,
      [resolve('node_modules/@docusaurus/core/bin/docusaurus.mjs'), 'build', 'sample', '--out-dir', folder],
      { env: { ...process.env, RUNTIME_MANIFEST_URL: `${contentOrigin}/manifest.json` }, stdio: 'pipe' },
    );
    container = serve(folder, 'rewrite');
    const origin = await ready(container);
    browser = await chromium.launch({ channel: 'chrome' });
    const page = await browser.newPage();
    page.setDefaultTimeout(10_000);
    await page.goto(`${origin}/content/never-seen-before`);
    await rendered(page);
    const source = await page.getByRole('img', { name: 'A blue square' }).getAttribute('src');
    assert.equal(source, `${contentOrigin}/images/square.png`);
  } finally {
    await browser?.close();
    if (container) docker('rm', '--force', container);
    content.closeAllConnections();
    content.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
