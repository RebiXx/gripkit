import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4183 } });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const problems = [];

async function open(viewport) {
  const context = await browser.newContext({ viewport, locale: 'de-DE', acceptDownloads: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  await page.goto(url);
  await page.locator('#download:enabled').waitFor();
  return page;
}

try {
  await mkdir('docs', { recursive: true });
  const page = await open({ width: 1280, height: 900 });
  for (const id of ['key', 'pen', 'handle', 'zipper', 'cards', 'bag', 'ticket', 'tube', 'ringpull', 'usb', 'straw', 'opener']) {
    await page.locator(`[data-aid="${id}"]`).click();
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()]);
    const stl = await readFile(await download.path());
    assert.equal(stl.length, 84 + stl.readUInt32LE(80) * 50);
    await page.screenshot({ path: `docs/${id}.png` });
  }
  await page.locator('#filter-travel').click();
  assert.equal(await page.locator('[data-aid]').count(), 6);
  await page.locator('#filter-all').click();
  assert.equal(await page.locator('[data-aid]').count(), 12);
  assert.match(await page.locator('#report').getAttribute('href'), /issues\/new\?title=Print/);
  await page.locator('#photo-open').click();
  await page.locator('#photo-file').setInputFiles('docs/pen.png');
  const canvas = page.locator('#photo-canvas');
  await page.waitForFunction(() => document.querySelector('#photo-canvas').width > 0);
  for (const x of [20, 220, 40, 140]) await canvas.click({ position: { x, y: 50 } });
  assert.match(await page.locator('#photo-step').textContent(), /4[23]\.\d mm/);
  await page.locator('#photo-close').click();
  const [probe] = await Promise.all([page.waitForEvent('download'), page.locator('#probe').click()]);
  assert.equal(probe.suggestedFilename(), 'gripkit-opener-test.stl');
  await page.locator('[data-aid="pen"]').click();
  for (const view of ['top', 'front', 'iso']) await page.locator(`[data-view="${view}"]`).click();
  await page.locator('#spin').click();
  assert.equal(await page.locator('#spin').getAttribute('aria-pressed'), 'true');
  await page.locator('#spin').click();
  await page.getByRole('button', { name: 'Rot' }).click();
  assert.equal(await page.getByRole('button', { name: 'Rot' }).getAttribute('aria-pressed'), 'true');
  assert.match(await page.locator('#weight').textContent(), /\d+ g/);
  const before = await page.locator('#size').textContent();
  await page.locator('#field-length').fill('80');
  await page.locator('#field-length').press('Tab');
  assert.notEqual(await page.locator('#size').textContent(), before);
  await page.reload();
  await page.locator('#download:enabled').waitFor();
  assert.equal(await page.locator('#field-length').inputValue(), '80', 'measurements survive a reload');
  await page.locator('#reset').click();
  assert.equal(await page.locator('#field-length').inputValue(), '50');
  await page.locator('#language').click();
  await page.getByRole('button', { name: 'Download STL' }).waitFor();

  const phone = await open({ width: 360, height: 800 });
  const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 0, `mobile layout overflows by ${overflow}px`);
  assert.deepEqual(problems, []);
  console.log('E2E passed');
} finally {
  if (problems.length) console.log(problems.join('\n'));
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
