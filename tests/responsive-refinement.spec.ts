import { test, expect } from '@playwright/test';

test('six-section reading path keeps softball available in the room dialog', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached({ timeout: 30000 });
  await expect(page.locator('section#softball')).toHaveCount(0);
  await expect(page.locator('.section-nav-dot')).toHaveCount(6);
  await expect(page.locator('#leadership .lg-fun-fact')).toHaveCount(0);
  await page.goto('/#desk/softball');
  await expect(page.locator('dialog[open] .softball-story')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('the draggable current marker reveals its number and description on hover and focus', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Hover labels are a desktop enhancement.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const marker = page.getByRole('slider', { name: 'Scroll through sections' });
  for (const [index, label] of [[0, 'Home'], [3, 'Behind the code'], [4, 'My leadership journey']] as const) {
    if (index === 0) await marker.press('Home');
    else await page.locator('.section-nav-dot').nth(index).click();
    await expect(marker).toHaveAttribute('aria-valuenow', String(index + 1));
    await marker.hover();
    const tip = marker.locator('.section-nav-tab');
    await expect(tip).toHaveCSS('opacity', '1');
    await expect(tip.locator('.section-nav-tab-idx')).toHaveText(String(index + 1).padStart(2, '0'));
    await expect(tip.locator('.section-nav-tab-label')).toHaveText(label);
    await page.mouse.move(10, 10);
    await marker.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(tip).toHaveCSS('opacity', '1');
  }
});

test('resize type eases through intermediate sizes and reduced motion removes the transition', async ({ page, isMobile }) => {
  test.skip(isMobile, 'One continuous desktop resize covers the CSS interpolation.');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await expect(page.locator('#desk canvas[data-engine]')).toBeAttached({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  const heading = page.locator('.intro h1');
  await page.waitForTimeout(600);
  const before = await heading.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  await expect(heading).toHaveCSS('transition-duration', '0.48s');
  await expect(heading).toHaveCSS('transition-timing-function', 'cubic-bezier(0.65, 0, 0.35, 1)');
  await heading.evaluate(el => {
    (window as Window & { resizeSamples?: Promise<number[]> }).resizeSamples = new Promise(resolve => {
      window.addEventListener('resize', () => {
        const values: number[] = [], start = performance.now();
        const sample = (now: number) => {
          values.push(parseFloat(getComputedStyle(el).fontSize));
          if (now - start < 600) requestAnimationFrame(sample); else resolve(values);
        };
        requestAnimationFrame(sample);
      }, { once: true });
    });
  });
  await page.setViewportSize({ width: 768, height: 600 });
  const values = await page.evaluate(() => (window as Window & { resizeSamples: Promise<number[]> }).resizeSamples);
  const after = values.at(-1)!;
  expect(before - after).toBeGreaterThan(10);
  expect(values.some(value => value > after + .5 && value < before - .5), JSON.stringify({ before, after, values })).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(heading).toHaveCSS('transition-duration', '0s');
});

test('touch dragging the rail reaches the selected section', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Synthesized touchscreen input uses the mobile Chromium context.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached({ timeout: 30000 });
  const marker = page.getByRole('slider', { name: 'Scroll through sections' });
  const from = (await marker.boundingBox())!, to = (await page.locator('.section-nav-dot').last().boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const x = from.x + from.width / 2, start = from.y + from.height / 2, end = to.y + to.height / 2;
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: start }] });
  for (let i = 1; i <= 8; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: start + (end - start) * i / 8 }] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(marker).toHaveAttribute('aria-valuenow', '6');
  await expect.poll(() => page.locator('#contact').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  await session.detach();
});

test('all sections capture at 75 percent, re-engage after departure and leave tall interiors readable', async ({ page }) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached();
  await page.waitForTimeout(500);
  for (const id of ['desk', 'projects', 'about', 'leadership', 'contact']) {
    for (const side of [-1, 1]) {
      const section = page.locator(`#${id}`);
      // Test each edge, including the bottom of long reading sections.
      await section.evaluate((el, side) => {
        const r = el.getBoundingClientRect();
        const edge = side === 1 ? r.bottom - innerHeight : r.top;
        scrollTo({ top: scrollY + edge + side * innerHeight * .25, behavior: 'instant' });
      }, side);
      await expect.poll(() => section.evaluate(el => {
        const r = el.getBoundingClientRect();
        return Math.min(Math.abs(r.top), Math.abs(r.bottom - innerHeight));
      })).toBeLessThan(2);
    }
  }
  const about = page.locator('#about');
  await about.evaluate(el => { (el as HTMLElement).style.minHeight = '220vh'; });
  await about.evaluate(el => scrollTo({ top: scrollY + el.getBoundingClientRect().top + innerHeight * .6, behavior: 'instant' }));
  const position = await page.evaluate(() => scrollY);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => scrollY)).toBeCloseTo(position, 0);
  await page.evaluate(() => scrollTo({ top: innerHeight * .19, behavior: 'instant' }));
  // Home is a reading section too; on phones its tall interior stays readable.
  const homeFits = await page.locator('.intro').evaluate(el => el.getBoundingClientRect().bottom + scrollY <= innerHeight + 2);
  if (homeFits) await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(2);
});

test('each composition fits phone, tablet, desktop and short landscape without hiding reading content', async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#desk')).toBeAttached();
  for (const size of [{ width: 320, height: 568 }, { width: 375, height: 812 }, { width: 768, height: 1024 }, { width: 1024, height: 600 }, { width: 1440, height: 1000 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(300);
    const result = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const intro = rect('.intro'), portrait = rect('.portrait'), copy = rect('.intro-copy');
      const contact = rect('#contact'), card = rect('#contact .contact-card'), heading = rect('#contact .section-title'), footer = rect('#contact footer');
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        introContainsPortrait: portrait.top >= intro.top && portrait.bottom <= intro.bottom,
        introContainsCopy: copy.top >= intro.top && copy.bottom <= intro.bottom,
        cardContainsText: [...document.querySelectorAll('#contact .contact-card a, #contact .contact-card p, #contact .contact-card h2')].every(el => { const r = el.getBoundingClientRect(); return r.left >= card.left - 1 && r.right <= card.right + 1 && r.bottom <= card.bottom + 1; }),
        contactFits: (card.left >= heading.right + 12 || card.top >= heading.bottom + 14) && card.bottom < footer.top - 16 && card.bottom <= contact.bottom,
        buffersSized: [...document.querySelectorAll('.section-buffer')].length === 5 && [...document.querySelectorAll('.section-buffer')].every(el => Math.abs(el.getBoundingClientRect().height - innerHeight * 0.15) < 2),
      };
    });
    expect(result, `${size.width}x${size.height}`).toEqual({ overflow: 0, introContainsPortrait: true, introContainsCopy: true, cardContainsText: true, contactFits: true, buffersSized: true });
  }
});
