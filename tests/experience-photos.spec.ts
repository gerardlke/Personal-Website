import { test, expect } from '@playwright/test';

test('Accenture text stays visible after snapping to the end of Experiences', async ({page, isMobile}, info) => {
  await page.setViewportSize(isMobile ? {width: 360, height: 540} : {width: 860, height: 600});
  await page.goto('/');
  const section = page.locator('#about');
  await expect(section).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  await section.evaluate(el => scrollBy({top: el.getBoundingClientRect().bottom - innerHeight * .94, behavior: 'instant'}));
  await expect.poll(() => section.evaluate(el => Math.abs(el.getBoundingClientRect().bottom - innerHeight))).toBeLessThan(2);
  const row = section.locator('.work-graph > li').last();
  for (const selector of ['h3', '.work-place', '.work-description', '.work-print']) {
    await expect(row.locator(selector)).toHaveCSS('opacity', '1');
  }
  await page.screenshot({path:info.outputPath('end-' + info.project.name + '.png'), scale:'css'});
});

test('each role fits the reading window after resizing', async ({page, isMobile}, info) => {
  test.skip(isMobile, 'Resizes across phone and desktop dimensions.');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const rows = page.locator('.work-graph > .work-role');
  await expect(rows).toHaveCount(4);
  await page.evaluate(() => document.fonts.ready);
  await rows.locator('img').evaluateAll(async images => Promise.all(images.map(el => {
    const img = el as HTMLImageElement;
    img.loading = 'eager';
    return img.decode();
  })));
  for (const [width, height] of [[320, 480], [320, 568], [390, 664], [480, 320], [568, 320], [667, 375], [565, 510], [640, 600], [680, 420], [760, 365], [844, 390], [768, 640], [1024, 720], [1280, 550], [1440, 350], [1440, 900]]) {
    await page.setViewportSize({width, height});
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const issues = await rows.evaluateAll(items => items.flatMap((row, index) => {
      const parts = [...row.querySelectorAll('.work-date, h3, .work-place, .work-description, .work-note, figure')];
      const boxes = parts.map(el => el.getBoundingClientRect());
      const extent = Math.max(...boxes.map(b => b.bottom)) - Math.min(...boxes.map(b => b.top));
      const errors = extent > innerHeight * .8 ? [index + ' height ' + Math.ceil(extent)] : [];
      const print = boxes[5];
      boxes.slice(1, 5).forEach((b,i) => {
        if (b.right > print.left && b.left < print.right && b.bottom > print.top && b.top < print.bottom)
          errors.push(index + ' photo overlaps ' + parts[i+1].className);
      });
      return errors;
    }));
    if (width >= 680 || (width >= 565 && height >= 510)) {
      const profile = await page.locator('.work-intro').evaluate(el => {
        const r = el.getBoundingClientRect();
        return [r.right <= el.nextElementSibling!.getBoundingClientRect().left, Math.round(r.height - innerHeight), el.scrollWidth - el.clientWidth];
      });
      expect.soft(profile, width + 'x' + height + ' profile').toEqual([true, 0, 0]);
    }
    expect.soft(issues, width + 'x' + height).toEqual([]);
    const end = await page.locator('#about').evaluate(section => {
      section.scrollIntoView({block:'end', behavior:'instant'});
      const last = section.querySelector('.work-graph > li:last-child')!;
      const bounds = (selector: string) => last.querySelector(selector)!.getBoundingClientRect();
      return {
        gap: bounds('h3').top - bounds('.work-date').bottom,
        bottom: bounds('.work-description').bottom / innerHeight,
        top: bounds('.work-date').top / innerHeight,
      };
    });
    expect.soft(end.gap, width + 'px title gap').toBeLessThanOrEqual(19);
    expect.soft(end.bottom, width + 'px description').toBeLessThan(.9);
    expect.soft(end.top, width + 'px date').toBeGreaterThan(.1);
    if ([320, 565, 568, 768, 844, 1280].includes(width)) {
      await rows.nth(1).evaluate(el => el.scrollIntoView({behavior:'instant',block:'center'}));
      await page.screenshot({path:info.outputPath('role-' + width + '.png'),scale:'css'});
    }
  }
});

test('work prints follow portrait and landscape image dimensions', async ({ page, isMobile }) => {
  test.skip(isMobile, 'This check resizes one browser through phone, landscape and desktop viewports.');
  await page.goto('/');
  const rows = page.locator('.work-graph > .work-role');
  for (const [width, height] of [[844, 390], [320, 664], [1440, 1000]]) {
    await page.setViewportSize({ width, height });
    for (const index of [0, 1]) {
      const row = rows.nth(index);
      await row.locator('.work-date').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const print = row.locator('figure');
      await expect(print.locator('img')).toBeVisible();
      await expect.poll(() => print.locator('img').evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      const portrait = await print.locator('img').evaluate(el => (el as HTMLImageElement).naturalHeight > (el as HTMLImageElement).naturalWidth);
      await expect(print).toHaveAttribute('data-portrait', String(portrait));
      await expect(row).toHaveAttribute('data-arrived', '');
      await expect.poll(() => rows.evaluateAll(items => {
        const end = items[0].querySelector('.work-line')!.getBoundingClientRect().bottom;
        const date = items[1].querySelector('.work-date')!.getBoundingClientRect();
        return Math.abs(end - date.top - date.height / 2);
      })).toBeLessThan(1);
      await expect.poll(() => print.evaluate(el => el.clientWidth > el.clientHeight)).toBe(!portrait);
      await expect.poll(() => row.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    }
  }
});
