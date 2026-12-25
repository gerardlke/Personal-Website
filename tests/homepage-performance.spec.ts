import { test, expect } from '@playwright/test';

test('Home ignores a fractional room edge and reuses bubble placement during hover', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.addInitScript(() => {
    const cost = { roomDraws: 0, cosines: 0 };
    Object.assign(window, { homeCost: cost });
    const draw = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function(...args) {
      if (this.canvas instanceof HTMLCanvasElement && this.canvas.closest('#desk')) cost.roomDraws++;
      return draw.apply(this, args);
    };
    const cos = Math.cos;
    Math.cos = angle => { cost.cosines++; return cos(angle); };
  });
  await page.goto('/');
  const room = page.locator('#desk');
  await expect(room).toBeAttached();
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
  await page.waitForTimeout(3000);
  await expect(room).toHaveAttribute('data-visible', 'false');
  // Reproduce subpixel rounding even on platforms whose layout lands exactly
  // on the boundary. This is genuinely intersecting, but not visibly useful.
  await room.evaluate(el => {
    document.documentElement.dataset.sectionNavigation = 'true';
    scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight + .3);
  });
  await page.waitForTimeout(300);
  await expect(room).toHaveAttribute('data-visible', 'false');
  const reset = () => page.evaluate(() => {
    const cost = (window as unknown as { homeCost: { roomDraws: number; cosines: number } }).homeCost;
    cost.roomDraws = cost.cosines = 0;
  });
  const read = () => page.evaluate(() => (window as unknown as { homeCost: { roomDraws: number; cosines: number } }).homeCost);
  await reset();
  await page.locator('.portrait-photo-frame').hover();
  await page.waitForTimeout(1600);
  await page.mouse.move(20, 250);
  await page.waitForTimeout(1600);
  const sample = await read();
  expect(sample.roomDraws).toBe(0);
  // The old search cost 2,520 cosines per easing frame. This budget allows
  // remeasurement but rejects repeating the orbit search throughout hover.
  expect(sample.cosines).toBeLessThan(15000);
  test.info().annotations.push({ type: 'home-render-cost', description: JSON.stringify(sample) });
  await room.evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  await expect(room).toHaveAttribute('data-visible', 'true');
  await expect.poll(async () => (await read()).roomDraws).toBeGreaterThan(100);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(room).toHaveAttribute('data-visible', 'false');
  await page.waitForTimeout(300);
  await reset();
  await page.waitForTimeout(1200);
  expect((await read()).roomDraws).toBe(0);
});
