import { test, expect } from '@playwright/test';

test('parked globe reuses its rendered scene while flight and exploration still redraw', async ({ page }) => {
  await page.addInitScript(() => {
    const state = { terrainDraws: 0 };
    Object.assign(window, { leadershipRenderCost: state });
    const draw = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function(mode, count, type, offset) {
      // The dense terrain appears in the color and shadow passes. Count actual
      // GPU submissions, rather than relying on an application debug counter.
      if (this.canvas instanceof HTMLCanvasElement && this.canvas.closest('.lg-canvas') && count > 400000) state.terrainDraws++;
      return draw.call(this, mode, count, type, offset);
    };
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#leadership');
  const globe = page.locator('.lg-canvas');
  await expect.poll(async () => {
    await page.locator('#leadership').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
    return globe.getAttribute('data-flight-duration');
  }, { timeout: 60000 }).toMatch(/\d/);
  await expect(page.locator('.room-placeholder')).toHaveCount(0);
  await page.waitForTimeout(1000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const sample = await page.evaluate(async () => {
    const state = (window as unknown as { leadershipRenderCost: { terrainDraws: number } }).leadershipRenderCost;
    const globe = document.querySelector<HTMLElement>('.lg-canvas')!;
    const wait = Number(globe.dataset.flightWait), start = state.terrainDraws;
    await new Promise(resolve => setTimeout(resolve, 2100));
    return { draws: state.terrainDraws - start, waitElapsed: wait - Number(globe.dataset.flightWait) };
  });
  expect(sample.waitElapsed).toBeGreaterThan(1);
  // Up to four wall-clock second boundaries plus an explicit wake; not 30
  // redraws/second while only the invisible ground-stop timer changes.
  expect(sample.draws).toBeLessThanOrEqual(10);
  const count = () => page.evaluate(() => (window as unknown as { leadershipRenderCost: { terrainDraws: number } }).leadershipRenderCost.terrainDraws);
  const before = await count();
  await page.getByRole('button', { name: 'National Service', exact: true }).click();
  await expect(globe).toHaveAttribute('data-flight-destination', 'national-service');
  await expect.poll(count).toBeGreaterThan(before + 10);
  const trail = page.locator('.lg-trail');
  await expect(trail).toHaveAttribute('data-flight-sequence', (await globe.getAttribute('data-flight-sequence'))!);
  const rotation = await globe.getAttribute('data-rotation');
  await globe.press('ArrowRight');
  await expect(globe).not.toHaveAttribute('data-rotation', rotation!);
  await page.screenshot({ path: test.info().outputPath('leadership-optimized-flight.png'), scale: 'css' });
});
