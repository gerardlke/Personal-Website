import { test, expect } from '@playwright/test';

test('portrait bubbles move with their section and sleep offscreen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached({ timeout: 30000 });
  await expect(page.locator('.floating-3d-bubble').first()).toHaveCSS('opacity', '1');
  await page.waitForTimeout(1000);
  await page.evaluate(() => { document.documentElement.dataset.sectionNavigation = 'true'; });
  // Compare within one task so independent orbit settling cannot affect the result.
  const { before, after } = await page.evaluate(() => {
    const positions = () => {
      const photo = document.querySelector('.portrait-photo-frame')!.getBoundingClientRect();
      return [...document.querySelectorAll('.floating-3d-bubble')].map(el => {
        const r = el.getBoundingClientRect(); return { x: r.left - photo.left, y: r.top - photo.top };
      });
    };
    const before = positions();
    scrollTo({ top: 100, behavior: 'instant' });
    return { before, after: positions() };
  });
  after.forEach((point, i) => { expect(point.x).toBeCloseTo(before[i].x, 0); expect(point.y).toBeCloseTo(before[i].y, 0); });
  await page.locator('#about').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  await expect(page.locator('.multi-bubbles-container')).toHaveCSS('visibility', 'hidden');
  const reads = await page.evaluate(async () => {
    const photo = document.querySelector('.portrait-photo-frame')!;
    let reads = 0;
    const original = photo.getBoundingClientRect;
    photo.getBoundingClientRect = function() { reads++; return original.call(this); };
    await new Promise(resolve => setTimeout(resolve, 600));
    photo.getBoundingClientRect = original;
    return reads;
  });
  expect(reads).toBe(0);
  await page.locator('#desk').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  await expect(page.getByRole('slider', { name: 'Scroll through sections' })).toHaveAttribute('aria-valuenow', '2');
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('.multi-bubbles-container')).toHaveCSS('visibility', 'visible');
});

test('page alignment keeps a longer deceleration and remains interruptible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached({ timeout: 30000 });
  const result = await page.evaluate(async () => {
    // @ts-expect-error Vite serves source modules during browser checks.
    const { sectionEase } = await import('/src/scrollMotion.ts');
    return { midpoint: sectionEase(.35), late: sectionEase(.8), nearEnd: sectionEase(.95) };
  });
  expect(result.midpoint).toBeCloseTo(.5);
  expect(result.late).toBeLessThan(result.nearEnd);
  expect(result.nearEnd).toBeLessThan(1);
  await page.locator('.section-nav-dot').nth(3).click();
  await expect(page.locator('html')).toHaveAttribute('data-section-navigation', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveAttribute('data-section-navigation', 'false');
});

test('project media stays in its row and duck labels belong to the pool', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[375,650],[768,800],[1100,650],[1440,1000]]) {
    await page.setViewportSize({ width, height });
    await page.locator('#projects').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
    await expect.poll(() => page.locator('.project-card-face').evaluateAll(nodes => nodes.filter(el => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1).length)).toBe(0);
  }
  await page.locator('[data-project="duck"][data-copy="0"] button').dispatchEvent('click', { detail: 1 });
  const label = page.locator('.project-card-field .duck-quack');
  await expect(label).toHaveText(/quack[!.]*$/i);
  const transforms = await page.evaluate(() => {
    document.documentElement.dataset.sectionNavigation = 'true';
    const anchor = document.querySelector('.duck-quack-anchor')!;
    const field = document.querySelector('.project-card-field')!;
    const offset = () => anchor.getBoundingClientRect().top - field.getBoundingClientRect().top;
    const before = offset(); scrollBy({ top: 50, behavior: 'instant' });
    return { before, after: offset() };
  });
  expect(transforms.after).toBeCloseTo(transforms.before, 0);
});
