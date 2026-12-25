import { test, expect } from '@playwright/test';

test('solid card copy remains readable across viewport changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#projects');
  await page.locator('#desk canvas[data-engine]').waitFor({ state: 'attached' });
  await expect(page.locator('.room-loading')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[1440, 900], [375, 812], [900, 450]]) {
    await page.setViewportSize({ width, height });
    await page.locator('#projects').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(page.locator('.project-card-field')).toHaveAttribute('data-expanded', 'true');
    const copies = page.locator('[data-copy="0"] .river-card-copy');
    await expect(copies).toHaveCount(6);
    expect(await copies.evaluateAll(nodes => nodes.every(node => node.scrollHeight <= node.clientHeight + 1))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('swim wakes and delayed landing crests follow props and stop for reduced motion', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#projects');
  await page.locator('#desk canvas[data-engine]').waitFor({ state: 'attached' });
  await expect(page.locator('.room-loading')).toHaveCount(0);
  await page.locator('#projects').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.evaluate(async () => {
    // HMR may add a timestamp: instrument the module the app actually loaded.
    const path = performance.getEntriesByType('resource').find(entry => entry.name.includes('/src/PoolRipples.ts'))?.name;
    if (!path) throw new Error('PoolRipples source module was not loaded');
    const { PoolRipples } = await import(/* @vite-ignore */ path);
    const probe = { wakes: 0, drops: 0, births: [] as number[] };
    Object.assign(window, { waterProbe: probe });
    const wake = PoolRipples.prototype.emitWake, contour = PoolRipples.prototype.emitContour;
    PoolRipples.prototype.emitWake = function (...args: unknown[]) { probe.wakes++; return wake.apply(this, args); };
    PoolRipples.prototype.emitContour = function (...args: unknown[]) {
      if (args[2] === 'drop') { probe.drops++; probe.births.push(args[1] as number); }
      return contour.apply(this, args);
    };
  });
  const counters = () => page.evaluate(() => (window as unknown as { waterProbe: { wakes: number; drops: number; births: number[] } }).waterProbe);
  await expect.poll(async () => {
    await page.locator('#projects').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    return (await counters()).wakes;
  }, { timeout: 15000 }).toBeGreaterThan(0);
  const prop = page.locator('.floating-prop[data-copy="0"]').first();
  const button = prop.locator('button');
  // Keep the pointer active so the component's real pointer-capture path runs.
  await page.mouse.move(8, 8); await page.mouse.down();
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 1, clientX: 8, clientY: 8 });
  await expect(prop).toHaveAttribute('data-dragging', 'true');
  await button.dispatchEvent('pointerup', { button: 0, pointerId: 1 }); await page.mouse.up();
  await expect.poll(async () => (await counters()).drops).toBeGreaterThanOrEqual(3);
  const births = (await counters()).births;
  expect(births[1] - births[0]).toBeCloseTo(.19, 2);
  await expect(prop).toHaveAttribute('data-dragging', 'false');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.locator('.pool-ripples').evaluate(el => {
    const c = el as HTMLCanvasElement;
    return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some(value => value > 0);
  })).toBe(false);
});

test('portal keeps its material and lettering continuously before returning to water', async ({ page }) => {
  await page.goto('/#projects');
  await page.locator('#desk canvas[data-engine]').waitFor({ state: 'attached' });
  await expect(page.locator('.room-loading')).toHaveCount(0);
  await page.locator('#projects').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.evaluate(() => document.fonts.ready);
  const button = page.locator('#project-card-onion');
  await expect(button).toBeVisible();
  await expect(page.locator('.project-card-field')).toHaveAttribute('data-expanded', 'true');
  await button.dispatchEvent('pointerover', { pointerType: 'mouse', bubbles: true });
  await expect(button.locator('..')).toHaveAttribute('data-focused', 'true');
  const samples = await button.evaluate(async el => {
    const sourceTitle = getComputedStyle(el.querySelector('.project-card-heading')!).fontStyle;
    const sourceColor = getComputedStyle(el).backgroundColor;
    (el as HTMLButtonElement).click();
    const samples: { opacity: number; material: boolean; modalOpacity: number; sameTitle: boolean; sameImage: boolean }[] = [];
    for (let i = 0; i < 80; i++) {
      await new Promise(requestAnimationFrame);
      const title = document.querySelector<HTMLElement>('.portal-front-surface');
      const modal = document.querySelector<HTMLElement>('.project-modal-backdrop .project-modal');
      if (title && modal) samples.push({ opacity: Number(getComputedStyle(title).opacity), material: Boolean(document.querySelector('.portal-card-face-clone.river-card')), modalOpacity: Number(getComputedStyle(modal).opacity),
        sameTitle: getComputedStyle(title.querySelector('.project-card-heading')!).fontStyle === sourceTitle,
        sameImage: getComputedStyle(title.querySelector('.river-card')!).backgroundColor === sourceColor });
    }
    return samples;
  });
  expect(samples.some(s => s.opacity > .05 && s.opacity < .95)).toBe(true);
  expect(samples.every(s => s.material)).toBe(true);
  expect(samples.every(s => s.sameTitle && s.sameImage)).toBe(true);
  await expect(page.locator('.project-modal-backdrop')).toHaveAttribute('data-phase', 'open');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#projects')).toBeFocused();
});
