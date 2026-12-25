import { test, expect } from '@playwright/test';

test('experience walkthrough keeps the profile in place and respects motion controls', async ({ page, isMobile }, info) => {
  await page.goto('/');
  const section = page.locator('#about');
  const intro = section.locator('.work-intro');
  const jobs = section.locator('article');
  await expect(jobs.locator('h3')).toHaveText([
    'Junior Developer', 'Senior Developer', 'Sensors Department Intern', 'Application Developer Intern',
  ]);
  await expect(jobs.locator('.work-note')).toHaveCount(4);
  await expect(jobs.locator('.work-print figcaption .work-lettering')).toHaveCount(4);
  await expect(jobs.nth(2).locator('.work-note')).toHaveAccessibleName('Made so many intern friends and memories...');
  await page.evaluate(() => document.fonts.ready);
  await section.evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  const bars = section.locator('.work-skills');
  await expect(bars.locator('.skill-bar')).toHaveCount(4);
  await expect(bars.locator('.work-group').first()).toHaveAttribute('data-shown', '');
  await expect(jobs.last().locator('.work-note')).toHaveCSS('opacity', '0');
  await expect(jobs.last().locator('h3')).toHaveCSS('opacity', '0');
  const python = bars.getByRole('button', { name: 'Python' });
  if (isMobile) await python.tap();
  else await python.hover();
  await expect(bars.locator('.skill-tip')).toHaveText('Python 60%');
  await bars.getByRole('button', { name: 'Java' }).focus();
  await expect(bars.locator('.skill-tip')).toHaveText('Java 15%');
  await expect(bars.getByRole('button', { name: 'SQL 25%' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bars.locator('.skill-tip')).toHaveCount(0);
  if (!isMobile) await expect(bars.locator('.work-group[data-shown]')).toHaveCount(4);
  await page.mouse.move(0, 0);
  const introTop = () => intro.evaluate(el => el.getBoundingClientRect().top);
  const initial = await introTop();
  const dates = section.locator('.work-role .work-date');
  const centerError = (i: number) => dates.nth(i).evaluate(el => {
    const r = el.getBoundingClientRect();
    return Math.abs(r.top + r.height / 2 - innerHeight / 2);
  });
  const startError = () => section.evaluate(el => Math.abs(el.getBoundingClientRect().top));
  if (!isMobile) await expect.poll(startError).toBeLessThan(2);
  if (isMobile) await page.screenshot({ path: info.outputPath('skills.png'), scale: 'css' });
  const tags = section.locator('.work-tag');
  await expect(tags).toHaveText(['National Service', "I'm free", 'University']);
  if (!isMobile) {
    const tag = tags.first();
    await expect(tag).toHaveCSS('opacity', '1');
    await tag.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    const box = (await tag.boundingBox())!;
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 30, y + 44);
    expect((await tag.boundingBox())!.y).toBeGreaterThan(box.y + 8);
    await page.mouse.up();
    await expect.poll(async () => Math.abs((await tag.boundingBox())!.y - box.y)).toBeLessThan(1);
  }
  for (const i of [0, 1, 2, 3]) {
    if (i === 2) {
      const moveTo = (offset: number) => dates.nth(i).evaluate((el, offset) => {
        const r = el.getBoundingClientRect();
        scrollBy({ top: r.top + r.height / 2 - innerHeight * .9 - offset, behavior: 'instant' });
      }, offset);
      await moveTo(6);
      await expect(dates.nth(i).locator('span')).toHaveCSS('opacity', '0');
      await moveTo(-2);
      await expect(dates.nth(i).locator('span')).toHaveCSS('opacity', '1');
      await expect(jobs.nth(i).locator('h3')).toHaveCSS('opacity', '0');
    }
    await dates.nth(i).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    if (i === 2) {
      await expect(tags.first()).toHaveCSS('opacity', '0');
      await expect(tags.nth(1)).toHaveCSS('opacity', '1');
    }
    const note = jobs.nth(i).locator('.work-note');
    if (i === 0 && isMobile) {
      await page.evaluate(() => scrollBy({ top: -innerHeight * .2, behavior: 'instant' }));
      const stroke = section.locator('.work-role .work-line path').first();
      const offset = () => stroke.evaluate(el => parseFloat(getComputedStyle(el).strokeDashoffset));
      await expect.poll(offset).toBeGreaterThan(0);
      await expect.poll(offset).toBeLessThan(1);
      await dates.first().evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    }
    if (i !== 3) await jobs.nth(i).locator('.work-slot').evaluate(el => el.scrollIntoView({block:'center', behavior:'instant'}));
    await expect(note).toHaveAttribute('data-written', '');
    // A nearby note may already have finished while reading the previous role.
    expect(await jobs.nth(i).evaluate(article => {
      const signed = article.closest('li')!.hasAttribute('data-signed');
      return signed || getComputedStyle(article.querySelector('.work-print')!).opacity === '0';
    })).toBe(true);
    await expect.poll(() => note.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    if (!isMobile) expect(Math.abs(await introTop() - initial)).toBeLessThan(2);
    await expect(page.getByRole('slider', { name: 'Scroll through sections' })).toHaveAttribute('aria-valuenow', '4');
    const print = jobs.nth(i).locator('.work-print');
    await expect(print).toHaveCSS('opacity', '1');
    if (!isMobile && i === 1) {
      await expect.poll(() => print.evaluate(el => el.getAnimations().length)).toBe(0);
      await print.hover({ position: { x: 22, y: 22 } });
      await expect.poll(() => print.evaluate(el => getComputedStyle(el).transform)).toContain('matrix3d');
      await page.mouse.move(1, 1);
    }
    await page.screenshot({ path: info.outputPath(info.project.name + i + '.png'), scale: 'css' });
    if (i === 1) {
      const slot = jobs.nth(i).locator('.work-slot');
      for (const fraction of [.55, .45, .55]) {
        await slot.evaluate((el, fraction) => {
          const rect = el.getBoundingClientRect();
          scrollBy({ top: rect.bottom - innerHeight * .1 - rect.height * fraction, behavior: 'instant' });
        }, fraction);
        await expect(print).toHaveCSS('opacity', fraction >= .5 ? '1' : '0');
      }
      await page.screenshot({ path: info.outputPath(info.project.name + '-boundary.png'), scale: 'css' });
    }
  }
  if (!isMobile) {
    await section.evaluate(el => el.scrollIntoView({ block: 'end', behavior: 'instant' }));
    await expect.poll(() => centerError(3)).toBeLessThan(2);
  }
  await page.reload();
  await expect.poll(startError).toBeLessThan(2);
  await page.evaluate(() => document.fonts.ready);
  await expect(jobs.last().locator('.work-note')).not.toHaveAttribute('data-written', '');
  await page.waitForLoadState('load');
  expect(await startError()).toBeLessThan(2);
  await expect(jobs.last().locator('h3')).toHaveCSS('opacity', '0');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(bars.locator('.skill-fill').first()).toHaveCSS('animation-name', 'none');
  await expect(jobs.first().locator('.work-note')).toHaveCSS('opacity', '1');
  for (const width of [320, 760, 761, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => section.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect.poll(() => bars.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect.poll(() => section.evaluate(el => {
      const dates = el.querySelectorAll('.work-date');
      return Math.max(...Array.from(el.querySelectorAll('.work-line'), (line, i) => {
        const next = dates[i + 1].getBoundingClientRect();
        return Math.abs(line.getBoundingClientRect().bottom - next.top - next.height / 2);
      }));
    })).toBeLessThan(1);
  }
});
