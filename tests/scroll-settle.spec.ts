import { test, expect } from '@playwright/test';

test('a taller section filling the viewport stays at its reading position near either edge', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  for (const selector of ['.intro', '#desk', '#projects', '#about', '#leadership', '#contact']) {
    const section = page.locator(selector);
    const original = await section.getAttribute('style');
    await section.evaluate(el => {
      (el as HTMLElement).style.setProperty('height', '220vh', 'important');
      (el as HTMLElement).style.setProperty('min-height', '220vh', 'important');
    });
    await page.waitForTimeout(600);
    for (const edge of ['top', 'bottom']) {
      const position = await section.evaluate((el, edge) => {
        document.documentElement.dataset.sectionNavigation = 'false';
        window.dispatchEvent(new WheelEvent('wheel', { deltaY: 1 }));
        const r = el.getBoundingClientRect();
        const offset = edge === 'top' ? r.top + 24 : r.bottom - innerHeight - 24;
        scrollTo({ top: scrollY + offset, behavior: 'instant' });
        return scrollY;
      }, edge);
      // These offsets were inside the old 25%-from-edge capture zone.
      await page.waitForTimeout(650);
      expect(await page.evaluate(() => scrollY), `${selector}: ${edge}`).toBeCloseTo(position, 0);
      const rect = await section.boundingBox();
      expect(rect!.y).toBeLessThanOrEqual(0);
      expect(rect!.y + rect!.height).toBeGreaterThanOrEqual(390);
    }
    await section.evaluate((el, style) => { if (style === null) el.removeAttribute('style'); else el.setAttribute('style', style); }, original);
  }
});

test('capture repeats after trailing wheel events, held pointers and navigation completion', async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  for (const id of ['desk', 'projects', 'about', 'leadership', 'contact']) {
    const section = page.locator(`#${id}`);
    for (const kind of ['wheel', 'pointer', 'touch', 'navigation']) {
      await page.evaluate(({ id, kind }) => {
        document.documentElement.dataset.sectionNavigation = kind === 'navigation' ? 'true' : 'false';
        if (kind === 'pointer') document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        if (kind === 'touch') {
          window.dispatchEvent(new Event('touchstart'));
          // Browsers cancel pointer tracking when they take over native panning.
          document.body.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
        }
        const el = document.getElementById(id)!;
        scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight * .18, behavior: 'instant' });
      }, { id, kind });
      await page.waitForTimeout(100);
      await page.evaluate(kind => {
        if (kind === 'wheel') window.dispatchEvent(new WheelEvent('wheel', { deltaY: 0 }));
        if (kind === 'pointer') document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
        if (kind === 'touch') window.dispatchEvent(new TouchEvent('touchend'));
        if (kind === 'navigation') {
          document.documentElement.dataset.sectionNavigation = 'false';
          window.dispatchEvent(new Event('sectionnavigationend'));
        }
      }, kind);
      await expect.poll(() => section.evaluate(el => Math.abs(el.getBoundingClientRect().top)), { message: `${id} captures after ${kind}` }).toBeLessThan(2);
    }
  }
});

test('interactive magnets do not measure layout during an ongoing scroll burst', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  const reads = await page.evaluate(async () => {
    document.documentElement.dataset.sectionNavigation = 'false';
    let reads = 0;
    const elements = ['desk', 'projects'].map(id => document.getElementById(id)!);
    const originals = elements.map(el => el.getBoundingClientRect);
    elements.forEach((el, i) => { el.getBoundingClientRect = function() { reads++; return originals[i].call(this); }; });
    for (let i = 0; i < 12; i++) {
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: 2 }));
      scrollBy({ top: 2, behavior: 'instant' });
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    elements.forEach((el, i) => { el.getBoundingClientRect = originals[i]; });
    return reads;
  });
  expect(reads).toBe(0);
});

test('pool motion and visible ripples survive paint batching and stop under reduced motion', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#projects').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  const duck = page.locator('[data-project="duck"][data-copy="0"]');
  await expect(duck).toHaveAttribute('data-swimming', 'true');
  const pose = await duck.getAttribute('style');
  await expect.poll(() => duck.getAttribute('style')).not.toBe(pose);
  const canvas = page.locator('.pool-ripples');
  const painted = () => canvas.evaluate(el => {
    const c = el as HTMLCanvasElement;
    return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((value, i) => i % 4 === 3 && value > 0);
  });
  await expect.poll(painted).toBe(true);
  await page.locator('#projects').screenshot({ path: `.impeccable/review/pool-optimized-${info.project.name}.png`, animations: 'disabled', timeout: 20000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(duck).toHaveAttribute('data-swimming', 'false');
  await expect.poll(painted).toBe(false);
});

test('Escape releases the room until fresh scroll input', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const room = page.locator('#desk');
  await expect(room).toBeAttached({ timeout: 30000 });
  await room.evaluate(el => scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight * .18, behavior: 'instant' }));
  await expect(room).toHaveAttribute('data-magnet', 'engaged');
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.dispatchEvent(new Event('scrollend')));
  await page.waitForTimeout(600);
  await expect(room).toHaveAttribute('data-magnet', 'released');
  await room.evaluate(el => {
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 1 }));
    scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight * .18, behavior: 'instant' });
  });
  await expect(room).toHaveAttribute('data-magnet', 'engaged');
});
