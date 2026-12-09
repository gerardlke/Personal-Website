import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

// Integration regression for the live-update lifecycle; requires local Vite :5173.
// The source edit is temporary and restored byte-for-byte, including on failure.
const file = new URL('../src/LeadershipTrail.tsx', import.meta.url);
const original = await readFile(file, 'utf8');
const modified = original.replace('<div ref={setAircraft}', '<div key="live-update-regression" data-live-update-probe="true" ref={setAircraft}');
assert.notEqual(modified, original, 'Aircraft host marker changed; update this regression.');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
let changed = false;
async function restore() {
  if (!changed) return;
  assert.equal(await readFile(file, 'utf8'), modified, 'Source changed concurrently; preserving it instead of overwriting.');
  await writeFile(file, original); changed = false;
}
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto('http://127.0.0.1:5173');
  await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.locator('.lg-aircraft[data-plane-ready=true]').waitFor({ state: 'attached' });
  await page.evaluate(() => { window.__planeRegressionGlobe = document.querySelector('.lg-canvas canvas'); });
  async function checkPixels(stage) {
    await page.waitForFunction(() => {
      const host = document.querySelector('.lg-aircraft');
      const canvases = [...(host?.querySelectorAll('canvas') ?? [])];
      return host?.getAttribute('data-plane-ready') === 'true' && canvases.length === 4 && canvases.every(canvas =>
        canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some((v, i) => i % 4 === 3 && v > 0));
    });
    assert.equal(await page.evaluate(() => window.__planeRegressionGlobe === document.querySelector('.lg-canvas canvas')), true, 'Globe unexpectedly remounted; this would mask the plane bug.');
    console.log(`${stage}: four populated canvases; original globe retained`);
  }
  await checkPixels('Initial');
  assert.equal(await readFile(file, 'utf8'), original, 'Source changed concurrently; refusing temporary edit.');
  changed = true; await writeFile(file, modified);
  await page.locator('[data-live-update-probe=true]').waitFor({ state: 'attached' });
  await checkPixels('After navigator live replacement');
  await restore();
  await page.waitForFunction(() => !document.querySelector('[data-live-update-probe]'));
  await checkPixels('After source restoration');
} finally {
  try { await restore(); } finally { await browser.close(); }
}
