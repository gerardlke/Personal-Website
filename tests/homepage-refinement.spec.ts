import { test, expect } from '@playwright/test';

test('homepage bubbles adapt to measured copy and the contact wallet opens accessibly', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/');
  let wideFont = 0;
  await expect(page.locator('.intro-title, #intro-title')).toBeVisible();
  await page.evaluate(() => { document.documentElement.dataset.sectionNavigation = 'true'; });
  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 1000 });
    await page.waitForTimeout(2200);
    const layout = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.floating-3d-bubble, .intro-copy')].map(el => {
        const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom };
      });
      return { boxes, overflow: document.documentElement.scrollWidth > innerWidth, font: getComputedStyle(document.querySelector('.bubble-title')!).fontSize };
    });
    await page.screenshot({ path: `test-results/homepage-${width}.png` });
    if (width === 1440) wideFont = parseFloat(layout.font);
    if (width === 375) expect(parseFloat(layout.font)).toBeLessThan(wideFont);
    expect(layout.overflow).toBe(false);
    for (let i = 0; i < 3; i++) {
      expect(layout.boxes[i].x).toBeGreaterThanOrEqual(0);
      expect(layout.boxes[i].right).toBeLessThanOrEqual(width);
      for (let j = i + 1; j < 4; j++) {
        const a = layout.boxes[i], b = layout.boxes[j];
        expect(Math.min(a.right, b.right) <= Math.max(a.x, b.x) || Math.min(a.bottom, b.bottom) <= Math.max(a.y, b.y)).toBe(true);
      }
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator('.bubble-subtitle').first().evaluate(el => { el.textContent = 'I enjoy discussing systems, ideas, softball, and the thoughtful details that bring people together.'; });
  await page.waitForTimeout(2200);
  const bubble = page.locator('.floating-3d-bubble').first();
  const before = await bubble.boundingBox();
  const centre = await page.locator('.portrait-photo-frame').boundingBox();
  const photo = page.locator('.portrait-photo-frame');
  await expect(photo).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await photo.hover();
  await page.waitForTimeout(1300);
  const expanded = await bubble.boundingBox();
  expect(Math.hypot(expanded!.x - before!.x, expanded!.y - before!.y)).toBeGreaterThan(3);
  const dx = before!.x + before!.width / 2 - (centre!.x + centre!.width / 2);
  const dy = before!.y + before!.height / 2 - (centre!.y + centre!.height / 2);
  const mx = expanded!.x - before!.x, my = expanded!.y - before!.y;
  expect(Math.abs(dx * my - dy * mx) / Math.hypot(dx, dy)).toBeLessThan(2);
  expect(Math.hypot(mx, my)).toBeLessThan(15);
  await expect(photo).toHaveCSS('background-color', 'rgb(216, 222, 208)');
  await page.mouse.move(10, 10);
  await page.waitForTimeout(1600);
  const source = await bubble.boundingBox();
  const text = await page.locator('.intro-copy').boundingBox();
  await page.mouse.move(source!.x + 30, source!.y + 30);
  await page.mouse.down();
  await page.mouse.move(text!.x + 100, text!.y + 60, { steps: 12 });
  await page.waitForTimeout(80);
  const release = await bubble.evaluate(async el => {
    const before = el.getBoundingClientRect();
    el.querySelector('button')!.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
    const immediate = el.getBoundingClientRect();
    await new Promise(requestAnimationFrame);
    const next = el.getBoundingClientRect();
    return { immediate: Math.hypot(immediate.x - before.x, immediate.y - before.y), next: Math.hypot(next.x - before.x, next.y - before.y) };
  });
  expect(release.immediate).toBeLessThan(1);
  expect(release.next).toBeLessThan(40);
  await page.mouse.up();
  await page.waitForTimeout(2200);
  const settled = await bubble.boundingBox();
  expect(settled!.x >= text!.x + text!.width || settled!.x + settled!.width <= text!.x || settled!.y >= text!.y + text!.height || settled!.y + settled!.height <= text!.y).toBe(true);
  await page.locator('.header-contact-front').focus();
  await expect(page.locator('.header-contact-back')).toHaveCSS('height', '180px');
  await expect(page.getByRole('button', { name: 'Experiences', exact: true })).toBeVisible();
  await expect(page.locator('.header-contact-back button')).toHaveCount(3);
  await page.screenshot({ path: 'test-results/homepage-contact-open.png' });
});


test('reduced motion keeps phone bubbles clear after text reflows', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.locator('.bubble-subtitle').first().evaluate(el => { el.textContent = 'Always happy to talk about systems, ideas, softball, and the details that bring people together.'; });
  await expect.poll(async () => page.evaluate(() => {
    const copy = document.querySelector('.intro-copy')!.getBoundingClientRect();
    const bubbles = [...document.querySelectorAll('.floating-3d-bubble')].map(el => el.getBoundingClientRect());
    return bubbles.every((a, i) => [copy, ...bubbles.slice(i + 1)].every(b => a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom));
  })).toBe(true);
  await expect(page.locator('.bubble-sway-motion').first()).toHaveCSS('animation-name', 'none');
});


test('header links keep a solid underline and ease into each section', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse hover');
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const [label, id] of [['Projects', 'projects'], ['Experiences', 'about'], ['Leadership', 'leadership']]) {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    const link = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: label });
    await link.hover();
    const line = () => link.evaluate(el => {
      const style = getComputedStyle(el, '::after');
      return [style.height, style.bottom, style.transitionDuration, style.clipPath];
    });
    await expect.poll(line).toEqual(['1.5px', '9px', '0.36s', 'inset(0px)']);
    const travel = await link.evaluate(async el => {
      const start = performance.now();
      (el as HTMLButtonElement).click();
      const samples: number[] = [];
      while (document.documentElement.dataset.sectionNavigation === 'true') {
        await new Promise(requestAnimationFrame);
        samples.push(scrollY);
      }
      return { duration: performance.now() - start, samples };
    });
    expect(travel.duration).toBeGreaterThan(1300);
    expect(travel.samples).toEqual([...travel.samples].sort((a, b) => a - b));
    await expect.poll(() => page.locator('#' + id).evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
    await expect.poll(line).toEqual(['1.5px', '9px', '0.36s', 'inset(0px 100% 0px 0px)']);
  }
});

test('header travel closes the contact capsule and lands smoothly', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const trigger = page.locator('.header-contact-front');
  const slider = page.locator('.header-contact-back');
  await trigger.focus();
  await expect(slider).toHaveCSS('height', '180px');
  await trigger.click();
  await expect(slider).toHaveAttribute('inert', '');
  await expect(slider).toHaveCSS('height', '44px');
  await expect(page.locator('html')).toHaveAttribute('data-section-navigation', 'false');
  await expect.poll(() => page.locator('#contact').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  await page.mouse.move(10, 250);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(slider).toHaveCSS('height', '44px');
  await page.locator('.wordmark').focus();
  await trigger.focus();
  await expect(slider).toHaveCSS('height', '180px');
  await trigger.press('Enter');
  await expect(slider).toHaveCSS('height', '44px');
  await expect.poll(() => page.locator('#contact').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
});

test('contact slider starts circular and opens into a vertical capsule', async ({ page }) => {
  await page.goto('/');
  const slider = page.locator('.header-contact-back');
  const trigger = page.locator('.header-contact-front');
  await expect(slider).toHaveCSS('height', '44px');
  await expect(slider).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
  await expect(trigger).toHaveCSS('border-top-width', '0px');
  await expect(page.locator('.site-header a')).toHaveCount(0);
  await expect(trigger.locator('svg')).toHaveAttribute('stroke-width', '1.08');
  await trigger.focus();
  await expect(slider).toHaveCSS('height', '180px', { timeout: 15000 });
  await expect(slider).toHaveCSS('width', '44px');
  await expect(slider).toHaveCSS('border-bottom-left-radius', '22px');
  const ring = await trigger.evaluate(el => {
    const f = el.getBoundingClientRect();
    const c = el.querySelector('svg circle:last-of-type')!.getBoundingClientRect();
    const after = getComputedStyle(el, '::after');
    return { leftRightDiff: Math.abs((c.left - f.left) - (f.right - c.right)), boxShadow: after.boxShadow };
  });
  expect(ring.leftRightDiff).toBeLessThan(0.5);
  expect(ring.boxShadow).toContain('0.7px');
  const links = await slider.locator('button').evaluateAll(elements => elements.map(el => {
    const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, h: r.height };
  }));
  expect(links[1].y).toBeGreaterThanOrEqual(links[0].y + links[0].h);
  expect(links[2].y).toBeGreaterThanOrEqual(links[1].y + links[1].h);
  expect(links[0].x).toBe(links[2].x);
  await expect(slider).toHaveCSS('background-color', 'rgb(56, 82, 60)');
  const github = slider.getByRole('button', { name: 'GitHub' });
  await github.hover();
  const cap = await github.evaluate(el => {
    const before = getComputedStyle(el, '::before');
    return { top: before.top, height: before.height, background: before.backgroundColor, button: getComputedStyle(el).backgroundColor };
  });
  expect(cap.top).toBe('-42px');
  expect(cap.height).toBe('42px');
  expect(cap.background).toBe(cap.button);
  const email = slider.getByRole('button', { name: 'Gmail' });
  await email.hover();
  const edge = await slider.evaluate(el => {
    const outer = el.getBoundingClientRect();
    const last = el.lastElementChild!.getBoundingClientRect();
    return outer.bottom - last.bottom;
  });
  expect(edge).toBeLessThanOrEqual(1.1);
  await expect(email).toHaveCSS('border-bottom-left-radius', '21px');
  await page.screenshot({ path: `test-results/contact-capsule-${test.info().project.name}.png` });
  await page.locator('.wordmark').focus();
  await page.mouse.move(10, 250);
  await expect(slider).toHaveCSS('height', '44px');
});
