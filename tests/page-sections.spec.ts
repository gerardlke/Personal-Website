import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#desk')).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(800);
});

test('finale waits for the bottom, staggers its physics release and runs once', async ({ page }) => {
  test.setTimeout(45000);
  const strip = page.locator('.contact-landing');
  await page.evaluate(() => {
    document.documentElement.dataset.sectionNavigation = 'true';
    window.scrollTo({ top: document.documentElement.scrollHeight - innerHeight - 80, behavior: 'instant' });
  });
  await page.waitForTimeout(700);
  await expect(strip).not.toHaveAttribute('data-released', 'true');
  await page.evaluate(() => {
    document.documentElement.dataset.sectionNavigation = 'false';
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  });
  await expect(strip).toHaveAttribute('data-released', 'true');
  await expect.poll(async () => Number(await strip.getAttribute('data-spawned'))).toBeGreaterThan(0);
  const early = Number(await strip.getAttribute('data-spawned'));
  const count = Number(await strip.getAttribute('data-count'));
  expect(early).toBeLessThan(count);
  await expect(strip).toHaveAttribute('data-spawned', String(count));
  await expect(strip).toHaveAttribute('data-settled', 'true', { timeout: 25000 });
  const geometry = await page.locator('#contact').evaluate(section => {
    const card = section.querySelector('.contact-card')!.getBoundingClientRect();
    const footer = section.querySelector('footer')!.getBoundingClientRect();
    const canvas = document.querySelector<HTMLCanvasElement>('.contact-finale')!;
    const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    let first = canvas.height, last = 0;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) if (pixels[(y * canvas.width + x) * 4 + 3] > 120) { first = Math.min(first, y); last = Math.max(last, y); }
    const ratio = canvas.width / section.clientWidth;
    return { height: section.clientHeight, viewport: innerHeight, footer: footer.bottom, floor: footer.top,
      first: first / ratio + canvas.getBoundingClientRect().top, last: last / ratio + canvas.getBoundingClientRect().top, cardHalf: card.height / 2 };
  });
  expect(geometry.height).toBeGreaterThanOrEqual(geometry.viewport - 1);
  expect(Math.abs(geometry.footer - geometry.viewport)).toBeLessThan(1);
  expect(geometry.last).toBeLessThanOrEqual(geometry.floor + 2);
  expect(geometry.first).toBeGreaterThanOrEqual(0);
  const releasedCount = await strip.getAttribute('data-spawned');
  await page.getByRole('link', { name: 'Back to the top' }).click();
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Section 6 of 6:' }).click();
  await page.waitForTimeout(900);
  await expect(strip).toHaveAttribute('data-settled', 'true');
  await expect(strip).toHaveAttribute('data-spawned', releasedCount!);
});

test('rail thumb drags to nearest section and supports keyboard', async ({ page }) => {
  const thumb = page.getByRole('slider', { name: 'Scroll through sections' });
  const start = (await thumb.boundingBox())!;
  const target = (await page.getByRole('button', { name: 'Section 6 of 6:' }).boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  const pointer = { x: target.x - 120, y: target.y + target.height / 2 - 3 };
  await page.mouse.move(pointer.x, pointer.y, { steps: 12 });
  const held = (await thumb.boundingBox())!;
  const track = (await page.locator('.section-nav-dots').boundingBox())!;
  expect(Math.abs(held.x + held.width / 2 - track.x - track.width / 2)).toBeLessThan(1);
  expect(held.y + held.height / 2).toBeGreaterThan(track.y);
  expect(held.y + held.height / 2).toBeLessThan(track.y + track.height);
  if (await page.evaluate(() => matchMedia('(pointer: fine)').matches)) {
    const cursor = (await page.locator('.custom-cursor-dot').boundingBox())!;
    expect(Math.abs(cursor.x + cursor.width / 2 - pointer.x)).toBeLessThan(1);
    expect(Math.abs(cursor.y + cursor.height / 2 - pointer.y)).toBeLessThan(1);
  }
  await page.mouse.up();
  await expect.poll(() => page.locator('#contact').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  await thumb.focus();
  await page.keyboard.press('End');
  await expect(thumb).toHaveAttribute('aria-valuenow', '6');
  await expect.poll(() => page.locator('#contact').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
});

test('80 percent capture works from both directions without skipping long content', async ({ page }) => {
  for (const side of [-1, 1]) {
    await page.locator('#leadership').evaluate((el, side) => {
      window.scrollTo({ top: scrollY + el.getBoundingClientRect().top + side * innerHeight * .19, behavior: 'instant' });
    }, side);
    await expect.poll(() => page.locator('#leadership').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
    await expect(page.locator('html')).toHaveAttribute('data-section-navigation', 'false');
  }
  const about = page.locator('#about');
  const tall = await about.evaluate(el => el.clientHeight > innerHeight + 100);
  if (tall) {
    await about.evaluate(el => window.scrollTo({ top: scrollY + el.getBoundingClientRect().top + (el.clientHeight - innerHeight) / 2, behavior: 'instant' }));
    const y = await page.evaluate(() => scrollY);
    await page.waitForTimeout(1100);
    expect(await page.evaluate(() => scrollY)).toBeCloseTo(y, 0);
  }
});

test('reduced motion settles directly and resize preserves space', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Section 6 of 6:' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-section-navigation', 'false');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('.contact-landing')).toHaveAttribute('data-released', 'true');
  await expect(page.locator('.contact-landing')).toHaveAttribute('data-settled', 'true');
  for (const size of [{ width: 375, height: 812 }, { width: 768, height: 1024 }, { width: 1024, height: 600 }, { width: 1440, height: 1000 }]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(200);
    const result = await page.locator('#contact').evaluate(el => ({ height: el.clientHeight, width: document.documentElement.scrollWidth, h: innerHeight, w: innerWidth }));
    expect(result.height).toBeGreaterThanOrEqual(result.h - 1);
    expect(result.width).toBe(result.w);
  }
});


test('contact finale remains decorative and usable without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type: string, ...args: unknown[]) {
      if (/webgl/i.test(type)) return null;
      return original.apply(this, [type, ...args] as Parameters<typeof original>);
    } as typeof original;
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.getByRole('button', { name: 'Section 6 of 6:' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-section-navigation', 'false');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('.contact-landing')).toHaveAttribute('data-settled', 'true');
  await expect(page.locator('#contact .card-email').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to the top' })).toBeVisible();
});

test('combined finale keeps resume access and lets visitors lift and release a toy', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Section 6 of 6:' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-section-navigation', 'false');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('.contact-landing')).toHaveAttribute('data-settled', 'true');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('#contact h2').first()).toHaveText("Let's connect!");
  await expect(page.locator('#contact .card-monogram')).toHaveCount(0);
  await expect(page.locator('#contact .card-resume')).toHaveAttribute('target', '_blank');
  await expect(page.locator('#contact .card-resume')).toHaveAttribute('href', /resume.pdf$/);
  const spot = await page.locator('.contact-finale').evaluate(el => {
    const c = el as HTMLCanvasElement, rect = c.getBoundingClientRect(), ratio = c.width / rect.width;
    const pixels = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    for (let y = c.height - 60 * ratio; y > 0; y -= 3) for (let x = 12 * ratio; x < c.width - 12 * ratio; x += 4) {
      if (pixels[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] < 200) continue;
      const px = rect.left + x / ratio, py = rect.top + y / ratio;
      if (py > 0 && py < innerHeight && !document.elementFromPoint(px, py)?.closest('button, a, .contact-card, .resume-summary')) return { x: px, y: py };
    }
    return null;
  });
  expect(spot).not.toBeNull();
  await page.mouse.move(spot!.x, spot!.y); await page.mouse.down();
  await expect(page.locator('#contact')).toHaveAttribute('data-toy-held', 'true');
  // The held object remains visible through every earlier section, outside Contact's stacking context.
  await page.evaluate(() => { document.documentElement.dataset.sectionNavigation = 'true'; });
  for (const id of ['leadership', 'about', 'projects', 'desk', 'home']) {
    await page.locator(`#${id}`).evaluate(el => scrollTo(0, scrollY + el.getBoundingClientRect().top));
    await page.mouse.move(80, 260);
    await expect.poll(() => page.locator('.contact-finale').evaluate(el => {
      const c = el as HTMLCanvasElement, ratio = c.width / innerWidth;
      const data = c.getContext('2d')!.getImageData(40 * ratio, (210 - c.getBoundingClientRect().top) * ratio, 80 * ratio, 100 * ratio).data;
      return data.some((alpha, i) => i % 4 === 3 && alpha > 180);
    })).toBe(true);
    await expect(page.locator('html')).toHaveAttribute('data-toy-held', 'true');
  }
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.mouse.move(spot!.x + 10, spot!.y - 100, { steps: 15 });
  await page.mouse.up();
  await page.evaluate(() => { document.documentElement.dataset.sectionNavigation = 'false'; });
  await expect(page.locator('#contact')).not.toHaveAttribute('data-toy-held', 'true');
  await expect(page.getByRole('button', { name: "Section 6 of 6: Let's connect!" })).toBeVisible();
  const [pdf] = await Promise.all([page.waitForEvent('popup'), page.locator('#contact .card-resume').click()]);
  await pdf.waitForLoadState('domcontentloaded');
  expect(pdf.url()).toContain('resume.pdf');
  await pdf.close();
});

test('card stays centered, excludes toys from its face and tilts the physical scene', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await expect(page.locator('.contact-landing')).toHaveAttribute('data-settled', 'true');
  const result = await page.locator('#contact').evaluate(section => {
    const card = section.querySelector<HTMLElement>('.contact-card')!, heading = section.querySelector<HTMLElement>('.section-title')!, c = document.querySelector<HTMLCanvasElement>('.contact-finale')!;
    const r = card.getBoundingClientRect(), h = heading.getBoundingClientRect(), base = c.getBoundingClientRect(), ratio = c.width / base.width;
    const pixels = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let inside = 0;
    for (let y = Math.ceil((r.top - base.top + 10) * ratio); y < (r.bottom - base.top - 10) * ratio; y += 2)
      for (let x = Math.ceil((r.left - base.left + 10) * ratio); x < (r.right - base.left - 10) * ratio; x += 2)
        if (pixels[(y * c.width + x) * 4 + 3] > 140) inside++;
    const groupCenter = (Math.min(h.left, r.left) + Math.max(h.right, r.right)) / 2;
    return { inside, center: groupCenter, width: innerWidth };
  });
  expect(result.inside).toBeLessThan(20);
  expect(Math.abs(result.center - result.width / 2)).toBeLessThan(2);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const card = page.locator('#contact .contact-card'), rect = (await card.boundingBox())!;
  await page.mouse.move(rect.x + rect.width - 15, rect.y + rect.height / 2);
  await expect.poll(() => card.evaluate(el => Math.abs(Number((el as HTMLElement).dataset.angle || 0)))).toBeGreaterThan(.025);
  expect(await card.evaluate(el => getComputedStyle(el).transform.startsWith('matrix3d'))).toBe(false);
  await page.mouse.move(5, 5);
  await expect.poll(() => card.evaluate(el => Math.abs(Number((el as HTMLElement).dataset.angle || 0)))).toBeLessThan(.001);
  await card.locator('a').first().focus();
  expect(await card.evaluate(el => getComputedStyle(el).transform.startsWith('matrix3d'))).toBe(false);
});

test('compact contact rows reflow and ease with the viewport', async ({ page }) => {
  test.setTimeout(60000);
  const card = page.locator('#contact .contact-card');
  await expect(page.getByRole('button', { name: 'Toss the little things' })).toHaveCount(0);
  await expect(card.locator('.card-details a')).toHaveText(['gerardlke7@gmail.com', 'linkedin.com/in/gerardlumkaien', 'github.com/gerardlke']);
  await expect(card.locator('.card-resume')).toContainText('Get a copy of my resume!');
  await expect(card.locator('.card-resume .lucide-arrow-up-right')).toHaveCount(0);
  await expect(card.getByRole('button', { name: 'Copy email' })).toHaveCount(0);
  let largerSignoff = Infinity;
  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: 1000 });
    // Width and its container-driven type each ease for 720ms; inspect after both settle.
    await page.waitForTimeout(1700);
    const fit = await card.evaluate(el => {
      const r = el.getBoundingClientRect();
      return { width: r.width, ratio: r.width / r.height, signoff: parseFloat(getComputedStyle(el.querySelector('.card-signoff')!).fontSize), overflow: document.documentElement.scrollWidth > innerWidth,
        fits: [...el.querySelectorAll('a,button,p,h2')].every(item => { const t = item.getBoundingClientRect(); return t.left >= r.left && t.right <= r.right && t.bottom <= r.bottom; }),
        duration: getComputedStyle(el).transitionDuration,
        roleSingleLine: el.querySelector('.card-role')!.scrollWidth <= el.querySelector('.card-role')!.clientWidth,
        portraitRight: el.querySelector('img')!.getBoundingClientRect().left > r.left + r.width / 2 };
    });
    expect(fit.overflow).toBe(false); expect(fit.fits).toBe(true);
    expect(fit.roleSingleLine).toBe(true); expect(fit.portraitRight).toBe(true);
    expect(fit.width).toBeLessThanOrEqual(591);
    expect(fit.ratio).toBeGreaterThan(1.6); expect(fit.ratio).toBeLessThan(2.3);
    expect(fit.signoff).toBeLessThanOrEqual(largerSignoff); largerSignoff = fit.signoff;
    expect(fit.duration).toBe('0.72s');
    await page.evaluate(() => { document.documentElement.dataset.sectionNavigation = 'true'; scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); });
    await page.screenshot({ path: `test-results/contact-refined-${width}.png` });
  }
});
