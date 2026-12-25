import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#contact .contact-card')).toBeAttached();
  await page.evaluate(() => {
    document.documentElement.dataset.sectionNavigation = 'true';
    const section = document.querySelector('#contact')!;
    scrollTo({ top: scrollY + section.getBoundingClientRect().top - 20, behavior: 'instant' });
  });
});

test('stacked contact spacing and tilted front edges', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const card = page.locator('#contact .contact-card');
  await page.addStyleTag({ content: '#contact .contact-card { transform:rotate(1.5deg) !important; }' });
  for (const [width, height, gap] of [[420, 800, 48.64], [520, 500, 22.4]]) {
    await page.setViewportSize({ width, height });
    const layout = page.locator('#contact .contact-content');
    await expect.poll(() => layout.evaluate(el => parseFloat(getComputedStyle(el).rowGap))).toBeCloseTo(gap, 1);
    await card.screenshot({path: info.outputPath('tilt-' + width + '.png')});
  }
});

test('portrait follows the color boundary and both card faces fit at each size', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const card = page.locator('#contact .contact-card');
  const sizes: number[] = [];
  for (const width of [1440, 768, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(300);
    const fit = await card.evaluate(el => {
      const cardRect = el.getBoundingClientRect(), header = el.querySelector('.card-identity')!.getBoundingClientRect();
      const photo = el.querySelector('img')!.getBoundingClientRect(), email = el.querySelector('.card-email')!.getBoundingClientRect();
      const front = el.querySelector('.contact-card-front')!.getBoundingClientRect();
      const resume = el.querySelector('.card-resume')!.getBoundingClientRect();
      const rows = [...el.querySelectorAll('.card-details a')].map(row => row.getBoundingClientRect().top);
      return { photo: photo.width, center: (photo.top + photo.bottom) / 2 - header.bottom, gap: email.top - header.bottom, bottomGap: cardRect.bottom - resume.bottom,
        frontWidth: front.width, width: cardRect.width, lineSpacing: rows[1] - rows[0],
        frontTagline: el.querySelector('.contact-card-front .card-signoff') !== null };
    });
    sizes.push(fit.photo);
    expect(Math.abs(fit.center)).toBeLessThan(1);
    expect(Math.abs(fit.frontWidth - fit.width)).toBeLessThan(1);
    expect(fit.gap).toBeLessThan(width === 1440 ? 15 : 10);
    expect(fit.bottomGap).toBeLessThan(width === 1440 ? 15 : 10);
    expect(fit.frontTagline).toBe(false);
    if (width === 1440) expect(fit.lineSpacing).toBeGreaterThan(35);
    await card.focus(); await page.keyboard.press('Enter');
    await expect(card).toHaveAttribute('data-side', 'back');
    const center = await card.evaluate(el => {
      const a = el.getBoundingClientRect(), b = el.querySelector('.card-signoff')!.getBoundingClientRect();
      return { x: (b.left + b.right - a.left - a.right) / 2, y: (b.top + b.bottom - a.top - a.bottom) / 2 };
    });
    expect(Math.abs(center.x)).toBeLessThan(1); expect(Math.abs(center.y)).toBeLessThan(1);
    await page.screenshot({ path: `test-results/contact-reverse-${width}.png` });
    await page.keyboard.press('Enter');
    await expect(card).toHaveAttribute('data-side', 'front');
    await page.screenshot({ path: `test-results/contact-face-${width}.png` });
  }
  expect(sizes[0]).toBeGreaterThan(150); expect(sizes[2]).toBeGreaterThan(62);
  await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(300);
  const wideBalance = await page.locator('#contact').evaluate(el => {
    const title = el.querySelector('.section-title h2')!.getBoundingClientRect(), copy = el.querySelector('.section-title > p')!.getBoundingClientRect();
    const heading = el.querySelector('.section-title')!.getBoundingClientRect(), cardRect = el.querySelector('.contact-card')!.getBoundingClientRect();
    const groupCenter = (Math.min(heading.left, cardRect.left) + Math.max(heading.right, cardRect.right)) / 2;
    return { taglineBelow: copy.top >= title.bottom - 1, sideBySide: cardRect.left > heading.right + 12, centerErr: Math.abs(groupCenter - innerWidth / 2) };
  });
  expect(wideBalance.taglineBelow).toBe(true); expect(wideBalance.sideBySide).toBe(true); expect(wideBalance.centerErr).toBeLessThan(2);
  await page.setViewportSize({ width: 375, height: 500 }); await page.waitForTimeout(300);
  const heading = await page.locator('#contact .section-title').evaluate(el => {
    const title = el.querySelector('h2')!.getBoundingClientRect(), copy = el.querySelector('p')!.getBoundingClientRect();
    return { taglineBelow: copy.top >= title.bottom - 1 };
  });
  expect(heading.taglineBelow).toBe(true);
});

test('card flips from either edge, reveals its mounted reverse in flight and keeps links native', async ({ page }) => {
  const card = page.locator('#contact .contact-card'), inner = card.locator('.contact-card-turntable');
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  await expect(card.locator('.contact-card-front')).toHaveCount(1);
  await expect(card.locator('.contact-card-back')).toHaveCount(1);
  const box = (await card.boundingBox())!;
  await page.mouse.click(box.x + box.width - 6, box.y + box.height - 6);
  await page.clock.runFor(250);
  expect(await inner.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m31)).toBeGreaterThan(0);
  await page.clock.runFor(350);
  await expect(card).toHaveAttribute('data-flipping', 'true');
  await expect(card).toHaveAttribute('data-side', 'back');
  expect(await card.locator('.contact-card-front').evaluate(el => (el as HTMLElement).inert)).toBe(true);
  await page.screenshot({ path: `test-results/contact-midflip-${test.info().project.name}.png` });
  await page.clock.runFor(500);
  await expect(card).toHaveAttribute('data-flipping', 'true');
  expect(await inner.evaluate(el => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m31))).toBeLessThan(.06);
  await page.clock.runFor(500);
  await expect(card).toHaveAttribute('data-flipping', 'false');
  const backBox = (await card.boundingBox())!;
  await page.mouse.move(backBox.x + backBox.width - 8, backBox.y + backBox.height / 2);
  await page.clock.runFor(500);
  expect(await card.evaluate(el => Math.abs(Number((el as HTMLElement).dataset.angle)))).toBeGreaterThan(.02);
  await card.focus(); await page.keyboard.press('ArrowLeft');
  await page.clock.runFor(250);
  expect(await inner.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m31)).toBeGreaterThan(0);
  await page.clock.runFor(1350);
  await expect(card).toHaveAttribute('data-side', 'front');
  await page.mouse.move(5, 5); await page.clock.runFor(500);
  const frontBox = (await card.boundingBox())!;
  await page.mouse.click(frontBox.x + 20, frontBox.y + 20);
  await page.clock.runFor(250);
  expect(await inner.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m31)).toBeLessThan(0);
  const turningBox = (await card.boundingBox())!;
  await page.mouse.click(turningBox.x + turningBox.width - 20, turningBox.y + 20);
  await page.clock.runFor(1650);
  await expect(card).toHaveAttribute('data-side', 'front');
  await expect(card).toHaveAttribute('data-flipping', 'false');
  // A real PDF action must not turn the card.
  await page.clock.resume();
  const [pdf] = await Promise.all([page.waitForEvent('popup'), card.locator('.card-resume').click()]);
  await pdf.close();
  await expect(card).toHaveAttribute('data-side', 'front');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await card.focus(); await page.keyboard.press('Space');
  await expect(card).toHaveAttribute('data-side', 'back');
  await expect(card).toHaveAttribute('data-flipping', 'false');
});
