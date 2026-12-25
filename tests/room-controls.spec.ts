import { test, expect, type Page } from '@playwright/test';

async function enter(page: Page, direction = 1) {
  const room = page.locator('#desk');
  await room.evaluate((el, d) => {
    const y = el.getBoundingClientRect().top + scrollY;
    scrollTo({ top: y - d * innerHeight * .20, behavior: 'instant' });
  }, direction);
  await expect(room).toHaveAttribute('data-magnet', 'engaged');
  await expect.poll(() => room.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
}

test('magnet repeats in both directions and tracks live viewport size', async ({ page }) => {
  await page.goto('/');
  const room = page.locator('#desk');
  await expect(room.locator('canvas[data-engine]')).toBeVisible();
  await enter(page);
  for (const direction of [1, -1, 1]) {
    await page.keyboard.press("Escape");
    await room.evaluate((el,d)=>scrollTo({top:el.getBoundingClientRect().top+scrollY+d*innerHeight*1.1,behavior:'instant'}),direction);
    await expect.poll(() => room.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeGreaterThan(400);
    await page.waitForTimeout(800);
    await enter(page, -direction);
  }
  for (const viewport of [{ width: 768, height: 650 }, { width: 1024, height: 400 }, { width: 375, height: 820 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => room.evaluate(el => Math.abs(el.getBoundingClientRect().height - (visualViewport?.height ?? innerHeight)))).toBeLessThan(2);
    await expect.poll(() => room.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  }
});

test('camera buttons enforce bounds and wheel exits require a new gesture', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const room = page.locator('#desk');
  await expect(room.locator('canvas[data-engine]')).toBeVisible();
  await enter(page);
  expect((await room.locator('.room-camera').boundingBox())!.x).toBeLessThan(30);
  for (const name of ['Rotate left', 'Rotate right', 'Rotate up', 'Rotate down', 'Zoom in', 'Zoom out']) {
    const button = room.getByRole('button', { name, exact: true });
    for (let i = 0; i < 25 && await button.isEnabled(); i++) { await button.click(); await page.waitForTimeout(30); }
    await expect(button).toBeDisabled();
    await page.screenshot({path: `.impeccable/review/limit-${page.viewportSize()!.width}-${name.replaceAll(' ', '-')}.png`});
  }
  const canvas = room.locator('canvas[data-engine]');
  await canvas.hover({ position: { x: 20, y: 100 } });
  await page.mouse.wheel(0, 100);
  await expect.poll(() => room.evaluate(el => el.getBoundingClientRect().top)).toBeLessThan(-200);
  await page.waitForTimeout(700);
  await enter(page, -1);
  await room.getByRole('button', { name: 'Reset camera' }).click();
  await expect(room.getByRole('button', { name: 'Zoom in', exact: true })).toBeEnabled();
  await canvas.hover({ position: { x: 20, y: 100 } });
  for (let i = 0; i < 18; i++) { await page.mouse.wheel(0, 100); await page.waitForTimeout(25); }
  await expect(room).toHaveAttribute('data-magnet', 'engaged');
  await page.waitForTimeout(300);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => room.evaluate(el => el.getBoundingClientRect().top)).toBeLessThan(-200);
});

test('mouse gestures rotate and pan without selecting an object', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const room = page.locator('#desk');
  await expect(room.locator('canvas[data-engine]')).toBeVisible();
  await enter(page);
  const canvas = room.locator('canvas[data-engine]');
  const rect = (await canvas.boundingBox())!;
  for (const button of ['left', 'right'] as const) {
    const before = await canvas.screenshot();
    await page.mouse.move(rect.x + rect.width * .2, rect.y + rect.height * .35);
    await page.mouse.down({ button });
    await page.mouse.move(rect.x + rect.width * .4, rect.y + rect.height * .42, { steps: 12 });
    await page.mouse.up({ button });
    await page.waitForTimeout(600);
    expect((await canvas.screenshot()).equals(before)).toBe(false);
    await expect(room).toHaveAttribute('data-active', 'overview');
  }
  await room.getByRole('button', { name: 'Reset camera' }).click();
  await page.waitForTimeout(100);
  await canvas.click({ position: { x: rect.width * .52, y: rect.height * .52 } });
  await expect(room).toHaveAttribute('data-active', 'projects');
  await room.getByRole('button', { name: 'Back to the room' }).click();
  await page.keyboard.press('Escape');
  await expect(room).toHaveAttribute('data-magnet', 'released');
});

test('alignment is interruptible and explicit page navigation bypasses the magnet', async ({ page }) => {
  await page.goto('/');
  const room = page.locator('#desk');
  await expect(room.locator('canvas[data-engine]')).toBeVisible();
  await room.evaluate(el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * .20, behavior: 'instant' }));
  await expect(room).toHaveAttribute('data-magnet', 'aligning');
  // Move beyond 75% coverage so this tests interruption without asking the
  // new settled-view policy to immediately capture the room again.
  await page.mouse.wheel(0, -await page.evaluate(() => innerHeight * .35));
  await expect(room).toHaveAttribute('data-magnet', /released|approaching/);
  await page.waitForTimeout(750);
  expect(await room.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThan(40);
  await page.locator('nav').getByRole('link', { name: 'Projects', exact: true }).click();
  await expect.poll(() => page.locator('#projects').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(5);
});

test('persistent object surfaces fit at all breakpoints', async ({ page }, info) => {
  test.setTimeout(180000);
  page.setDefaultNavigationTimeout(60000);
  page.setDefaultTimeout(15000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of info.project.name === 'mobile' ? [375, 768, 812] : [1024, 1440]) {
    await page.setViewportSize({ width, height: width === 812 ? 375 : 900 });
    await page.goto('/');
    const room = page.locator('#desk');
    await expect(room.locator('canvas[data-engine]')).toBeVisible();
    await enter(page);
    await expect(room.locator('.room-projects')).toHaveCount(1);
    await expect(room.locator('.room-projects').locator('xpath=..')).toHaveAttribute('inert', '');
    await page.screenshot({ path: `.impeccable/review/room-${width}.png`, scale: 'css' });
    for (const id of ['projects', 'contact', 'about', 'leadership', 'travel']) {
      await room.locator(`[data-item=${id}]`).click();
      await page.waitForTimeout(350);
      const bar = room.locator('.room-camera');
      await expect(bar.locator('.room-camera-title')).toHaveText(await room.locator(`[data-item=${id}]`).innerText());
      await expect(bar.getByRole('button')).toHaveCount(0);
      await expect(bar.getByRole('switch')).toBeVisible();
      await expect(room.locator('.room-guide')).toHaveCount(0);
      await page.screenshot({ path: `.impeccable/review/room-${width}-${id}.png`, scale: 'css' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (id === 'projects') {
        const project = room.getByRole('button', { name: 'Next project: Project Veasna', exact: true });
        await project.click();
        await expect(room.locator('.desc-main-title')).toHaveText('Project Veasna');
        await expect(room.locator('.case-video')).toHaveCount(1);
        await room.locator('.showcase-hero-actions button').click();
        await expect(room.locator('.sandbox-room')).toBeVisible();
        await room.getByRole('button', {name:'Close window', exact:true}).click();
        await expect(room).toHaveAttribute('data-active','overview');
        await expect(bar.getByRole('button')).toHaveCount(7);
      }
      if (id === 'contact') {
        await room.locator('.card-resume').click({ trial: true });
        await expect(room.getByRole('link',{name:'LinkedIn'})).toBeVisible();
      }
      if (id === 'travel') {
        await room.getByRole('tab', { name: 'Japan', exact: true }).click();
        await expect(room.locator('.travel-album h2')).toHaveText('Japan');
      }
      if (id === 'leadership') {
        await room.getByRole('button', {name:'Zoom polaroid 1: A shared moment',exact:true}).click();
        await expect(room.locator('.polaroid-caption')).toBeVisible();
        const before = await room.locator('.room-pinboard').boundingBox();
        await room.locator('.room-pinboard').focus();
        await page.keyboard.press('ArrowRight');
        await expect.poll(async()=> (await room.locator('.room-pinboard').boundingBox())!.x).not.toBe(before!.x);
        await room.getByRole('button', {name:'Show entire corkboard'}).click();
      }
    }
  }
});
