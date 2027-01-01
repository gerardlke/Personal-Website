import { test, expect } from '@playwright/test';

test('spacious windows keep the globe near the words and balance panoramic space', async ({ page, isMobile }, info) => {
  test.skip(isMobile, 'Wide composition; phone coverage remains in the responsive case.');
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#leadership');
  await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await expect(page.locator('.lg-canvas')).toHaveAttribute('data-globe-bounds', /,/);
  await page.evaluate(() => document.fonts.ready);
  const typeSizes: number[] = [];
  for (const [width, height] of [[1920, 1080], [2560, 1440], [3840, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    const metrics = () => page.evaluate(() => {
      const [cx, , radius] = document.querySelector<HTMLElement>('.lg-canvas')!.dataset.globeBounds!.split(',').map(Number);
      const wordRight = Math.max(...[...document.querySelectorAll('.lg-tagline-word')].map(word => word.getBoundingClientRect().right));
      return {
        leftGap: cx - radius * 1.02 - wordRight,
        rightGap: innerWidth - cx - radius * 1.02,
        typeSize: parseFloat(getComputedStyle(document.querySelector('.lg-heading h2')!).fontSize),
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    if (width < 3000) {
      await expect.poll(async () => (await metrics()).leftGap).toBeGreaterThan(35);
      await expect.poll(async () => (await metrics()).leftGap).toBeLessThanOrEqual(50);
    } else {
      await expect.poll(async () => { const m = await metrics(); return Math.abs(m.leftGap - m.rightGap); }).toBeLessThan(2);
    }
    const current = await metrics();
    expect(current.overflow).toBe(false);
    typeSizes.push(current.typeSize);
    await page.screenshot({ path: info.outputPath(`leadership-spacing-${width}x${height}.png`), scale: 'css' });
  }
  expect(typeSizes[1]).toBeGreaterThan(typeSizes[0]);
  await page.locator('[data-photo-id="leadership-temasek"]').evaluate((el: HTMLButtonElement) => el.click());
  await expect(page.locator('.lg-canvas')).toHaveAttribute('data-framing', '1.000');
  await expect(page.getByRole('button', { name: 'Close photograph' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.lg-sign')).toHaveCount(0);
});

test('heading, inspection sign, responsive aircraft and clock lighting remain coordinated', async ({ page }, info) => {
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date(2026, 11, 11, 12) });
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/#leadership');
  await expect.poll(async () => {
    await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    return page.locator('.lg-canvas').getAttribute('data-flight-duration');
  }, { timeout: 60000 }).toMatch(/\d/);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.room-placeholder')).toHaveCount(0);
  const sizes: [number, number][] = info.project.name === 'desktop' ? [[1440, 1000], [1024, 768], [768, 900], [640, 900], [600, 900], [600, 600], [1440, 600]] : [[375, 812], [320, 640]];
  const aircraftSizes: number[] = [];
  for (const [width, height] of sizes) {
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.setViewportSize({ width, height });
    await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect.poll(() => page.locator('.lg-trail').evaluate(el => el.clientHeight)).toBe(height / 2);
    const heading = (await page.locator('.lg-heading h2').boundingBox())!, tagline = (await page.locator('.lg-tagline').boundingBox())!;
    const trail = (await page.locator('.lg-trail').boundingBox())!;
    expect(tagline.x).toBeGreaterThan(heading.x + heading.width + 10);
    expect(tagline.y + tagline.height).toBeLessThan(trail.y);
    expect(tagline.x + tagline.width).toBeLessThan(width - 10);
    const [centerX, centerY, radius] = (await page.locator('.lg-canvas').getAttribute('data-globe-bounds'))!.split(',').map(Number);
    const section = (await page.locator('#leadership').boundingBox())!;
    const dx = Math.max(0, section.x + centerX - (tagline.x + tagline.width + 7));
    const dy = Math.max(0, section.y + centerY - (tagline.y + tagline.height + 7));
    expect(Math.hypot(dx, dy)).toBeGreaterThan(radius * 1.02 - .2);
    if ([1440, 1024, 768].includes(width)) {
      const originalRadius = Math.min(Math.min(height * .445, width * .325) * 1.32, height / 2.16);
      // Measured heading clearance can reduce the globe slightly to retain
      // its bottom margin; it should still use most of the available height.
      expect(radius).toBeLessThanOrEqual(originalRadius + .5);
      expect(radius).toBeGreaterThan(originalRadius * .9);
    }
    await expect(page.locator('.lg-fun-fact')).toHaveCount(0);
    aircraftSizes.push((await page.locator('.lg-plane').first().boundingBox())!.width);
    await page.screenshot({ path: info.outputPath(`leadership-${width}x${height}-noon.png`), scale: 'css', timeout: 60000 });
    await page.locator('[data-photo-id="leadership-temasek"]').evaluate((el: HTMLButtonElement) => el.click());
    await expect(page.locator('.lg-canvas')).toHaveAttribute('data-framing', '1.000');
    const sign = (await page.locator('.lg-sign').boundingBox())!;
    expect(sign.y).toBeGreaterThan(Math.max(heading.y + heading.height, tagline.y + tagline.height));
    expect(sign.x + sign.width).toBeLessThan(width);
    expect(await page.locator('.lg-sign-layer').evaluate(el => getComputedStyle(el).overflow)).toBe('visible');
    await page.screenshot({ path: info.outputPath(`leadership-${width}x${height}-sign.png`), scale: 'css', timeout: 60000 });
    await page.keyboard.press('Escape'); await expect(page.locator('.lg-sign')).toHaveCount(0);
  }
  expect(Math.max(...aircraftSizes) - Math.min(...aircraftSizes)).toBeGreaterThan(2);
  // Parked scenes still refresh sunlight. Virtual time avoids a real minute wait.
  for (const [hour, expectedX, expectedY] of [[6, -1, 0], [12, 0, 1], [18, 1, 0], [0, 0, -1]]) {
    await page.clock.setSystemTime(new Date(2026, 11, 11, hour));
    await page.clock.fastForward(60000); await page.clock.runFor(80);
    const direction = (await page.locator('.lg-canvas').getAttribute('data-sun-direction'))!.split(',').map(Number);
    expect(direction[0]).toBeCloseTo(expectedX, 2); expect(direction[1]).toBeCloseTo(expectedY, 2);
  }
  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  await page.screenshot({ path: info.outputPath('leadership-midnight.png'), scale: 'css', timeout: 60000 });
  expect(errors).toEqual([]);
});

test('aircraft size eases continuously with a changing trail', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Continuous desktop resize; phone bounds are covered above.');
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#leadership');
  await expect.poll(async () => {
    await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    return page.locator('.lg-canvas').getAttribute('data-flight-duration');
  }, { timeout: 60000 }).toMatch(/\d/);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const plane = page.locator('.lg-plane').first();
  await expect(plane).toHaveCSS('transition-duration', '0.9s, 0.9s');
  const before = await plane.evaluate(el => el.getBoundingClientRect().width);
  await page.setViewportSize({ width: 375, height: 600 });
  const widths = await plane.evaluate(el => new Promise<number[]>(resolve => {
    const sizes: number[] = [], start = performance.now();
    function sample(now: number) {
      sizes.push(el.getBoundingClientRect().width);
      if (now - start < 1100) requestAnimationFrame(sample); else resolve(sizes);
    }
    requestAnimationFrame(sample);
  }));
  const after = widths.at(-1)!;
  expect(before - after).toBeGreaterThan(20);
  expect(widths.filter(width => width > after + 2 && width < before - 2).length).toBeGreaterThan(3);
  expect(widths.every((width, i) => i === 0 || width <= widths[i - 1] + .1)).toBeTruthy();
});
