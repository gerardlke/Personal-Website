import { test, expect } from '@playwright/test';

test('room lighting follows local evening and morning boundaries', async ({page}) => {
  await page.clock.install({time:new Date(2026,10,22,18,59,59)});
  await page.goto('/');
  const room = page.locator('#desk');
  await expect(room).toHaveAttribute('data-lighting','light');
  await page.clock.fastForward(2000);
  await expect(room).toHaveAttribute('data-lighting','dark');
  await page.clock.setSystemTime(new Date(2026,10,23,6,59,59));
  await page.clock.fastForward(2000);
  await expect(room).toHaveAttribute('data-lighting','light');
});

test('signs start above view and retract during the camera return', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.room-loading')).toHaveCount(0);
  await page.locator('#desk').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1300);
  for (const kind of ['kopi', 'softball']) {
    // Start the timing at the actual click, independent of mobile auto-scroll waits.
    await page.locator(`[data-item=${kind}]`).evaluate((button: HTMLButtonElement) => button.click());
    const sign = page.locator(`[data-sign=${kind}]`);
    await page.waitForTimeout(150);
    expect(await sign.evaluate(el => {
      const board = el.getBoundingClientRect();
      const stage = document.querySelector('.room-stage')!.getBoundingClientRect();
      return !el.checkVisibility() || board.bottom < stage.top;
    })).toBe(true);
    await expect(sign).toBeVisible();
    await page.waitForTimeout(3400);
    if (kind === 'kopi') {
      await expect(sign.locator('strong')).toHaveCount(0);
      expect(await sign.evaluate(el => {
        const board = el.getBoundingClientRect();
        const copy = el.querySelector('.room-kopi-bubble')!.getBoundingClientRect();
        return copy.top >= board.top && copy.bottom <= board.bottom;
      })).toBe(true);
    }
    const samples = await page.evaluate(async (kind) => {
      const sign = document.querySelector(`[data-sign=${kind}]`)!;
      const initial = sign.getBoundingClientRect();
      const stage = document.querySelector('.room-stage')!.getBoundingClientRect();
      const fixedCard = document.querySelector('.room-contact-desktop, .room-contact-compact')!;
      const cardWidth = fixedCard.getBoundingClientRect().width;
      const samples: {time: number; y: number; visible: boolean; cameraMoved: boolean}[] = [];
      const start = performance.now();
      (document.querySelector('.room-topline button') as HTMLButtonElement).click();
      await new Promise<void>(resolve => {
        function sample() {
          const rect = sign.getBoundingClientRect();
          const time = performance.now() - start;
          samples.push({time, y: rect.y - initial.y, visible: sign.isConnected && rect.bottom > stage.top && rect.top < stage.bottom, cameraMoved: Math.abs(fixedCard.getBoundingClientRect().width - cardWidth) > .1});
          if (time < 450) requestAnimationFrame(sample); else resolve();
        }
        requestAnimationFrame(sample);
      });
      return samples;
    }, kind);
    // Prove that multiple rendered frames move upward while still on screen,
    // rather than only asserting that the sign eventually disappears.
    expect(samples.filter(s => s.y < -15 && s.visible).length).toBeGreaterThanOrEqual(2);
    expect(samples.some(s => s.time < 340 && s.y < -15 && s.visible && s.cameraMoved)).toBe(true);
    await expect(sign).toHaveCount(0);
    await page.waitForTimeout(1200);
  }
});

test('suspended stories scroll, retract and survive interrupted selection', async ({ page }, info) => {
  await page.goto('/');
  const room = page.locator('#desk');
  await expect(room.locator('canvas[data-engine]')).toBeVisible();
  await expect(room.locator('.room-loading')).toHaveCount(0);
  await room.locator('[data-item=softball]').click();
  const sign = room.locator('[data-sign=softball]');
  await expect(sign).toBeVisible();
  await page.waitForTimeout(3300);
  const bounds = await sign.boundingBox();
  expect(bounds!.x).toBeGreaterThan(page.viewportSize()!.width * .48);
  expect(bounds!.x + bounds!.width).toBeLessThan(page.viewportSize()!.width);
  await sign.focus();
  if (info.project.name === 'mobile') {
    await page.keyboard.press('End');
    await expect.poll(() => sign.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await expect(sign.getByText('Back on the field')).toBeInViewport();
  }
  await page.keyboard.press('Escape');
  await expect(sign).toHaveCount(0);
  await expect(room.locator('[data-item=softball]')).toBeFocused();
  await room.locator('[data-item=kopi]').click();
  await room.locator('[data-item=softball]').click();
  await room.locator('[data-item=kopi]').click();
  await expect(room.locator('[data-sign=softball]')).toHaveCount(0);
  await expect(room.locator('[data-sign=kopi]')).toBeVisible();
  await page.waitForTimeout(3300);
  await room.getByRole('button', {name:'Back to the room'}).click();
  await expect(room.locator('.room-hanging-sign')).toHaveCount(0);
});

test('3D room, project screen, hinged book and contact card', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const room = page.locator('#desk');
  await expect(room.locator('canvas[data-engine]')).toBeVisible();
  await expect(page.locator('.room-loading')).toHaveCount(0);
  expect(await room.evaluate(el => Math.abs(el.getBoundingClientRect().width - innerWidth))).toBeLessThan(2);
  await room.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await page.screenshot({scale:'css',path:`.impeccable/review/3d-${info.project.name}-overview.png`});
  await room.locator('[data-item=projects]').click();
  await expect(room).toHaveAttribute('data-active','projects');
  await page.waitForTimeout(1400);
  const reader = room.getByRole('region',{name:'Project details'});
  await expect(reader).toBeFocused();
  await page.screenshot({path:info.outputPath('screen.png')});
  await room.getByRole('button',{name:'Next project: Project Veasna'}).click({timeout:10000});
  await expect(room.locator('.desc-main-title')).toHaveText('Project Veasna');
  await page.screenshot({scale:'css',path:`.impeccable/review/3d-${info.project.name}-projects.png`});
  await page.keyboard.press('Escape');
  await expect(room).toHaveAttribute('data-active','overview');
  await expect(room.locator('[data-item="projects"]')).toBeFocused();
  await room.locator('[data-item="about"]').click();
  await page.waitForTimeout(1400);
  await room.getByRole('button',{name:'Next page'}).click();
  await expect(room).toHaveAttribute('data-page','2');
  await page.keyboard.press('ArrowRight');
  await expect(room).toHaveAttribute('data-page','3');
  await page.waitForTimeout(700);
  await room.evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
  expect(await room.locator('.room-stage canvas[data-engine]').evaluate(canvas => {
    const stage = canvas.closest('.room-stage')!.getBoundingClientRect();
    const rect = canvas.getBoundingClientRect();
    return Math.abs(rect.x - stage.x) + Math.abs(rect.y - stage.y);
  })).toBeLessThan(2);
  await page.screenshot({scale:'css',path:`.impeccable/review/3d-${info.project.name}-book.png`});
  await room.locator('[data-item="contact"]').click();
  await page.waitForTimeout(1400);
  await expect(room.getByRole('link',{name:/gerardlke7@gmail.com/})).toHaveAttribute('href','mailto:gerardlke7@gmail.com');
  await expect(room.getByRole('link',{name:/LinkedIn/})).toBeVisible();
  if (info.project.name === 'mobile') await expect.poll(async () => {
    const rect = await room.locator('.room-contact-compact').boundingBox();
    return !!rect && rect.x >= 15 && rect.x + rect.width <= page.viewportSize()!.width - 15;
  }).toBe(true);
  await page.screenshot({scale:'css',path:`.impeccable/review/3d-${info.project.name}-contact.png`});
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('room stories, PDF download, reduced motion and existing analytics', async ({page}, info) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const room=page.locator('#desk');
  await expect(room.locator('canvas[data-engine]')).toBeVisible();
  await room.locator('[data-item="leadership"]').click();
  await expect(room.locator('.room-pinboard')).toBeFocused();
  await expect(room.locator('.room-polaroid')).toHaveCount(3);
  await room.getByRole('button', {name:'Zoom polaroid 1: A shared moment', exact:true}).click();
  await expect(room.locator('.polaroid-caption')).toBeVisible();
  await room.getByRole('button', {name:'Show entire corkboard'}).click();
  await page.screenshot({scale:'css',path:`.impeccable/review/3d-${info.project.name}-leadership.png`});
  await room.locator('[data-item="resume"]').click();
  await expect(room.locator('.resume-experience canvas')).toHaveCount(2,{timeout:20000});
  await expect(room.locator('.resume-transcript p')).toHaveText(/\S/);
  const downloaded=page.waitForEvent('download');
  await room.locator('.room-resume-download').click();
  expect((await downloaded).suggestedFilename()).toBe('Gerard-Lum-Resume.pdf');
  await room.locator('[data-item="softball"]').click();
  await expect(room.getByText('A different kind of field.')).toBeVisible();
  await room.locator('[data-item="kopi"]').click();
  await expect(room.getByText('My current favorite drink: Kopi C Peng Siu Dai')).toBeVisible();
  const bubble = await room.locator('.room-kopi-bubble').boundingBox();
  expect(bubble!.x).toBeGreaterThanOrEqual(0);
  expect(bubble!.y).toBeGreaterThanOrEqual(0);
  expect(bubble!.x + bubble!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({scale:'css',path:`.impeccable/review/3d-${info.project.name}-kopi.png`});
  await room.getByRole('button',{name:'Back to the room'}).click();
  await page.keyboard.type('stats');
  await expect(page.getByRole('dialog').getByText(/Local preview only/)).toBeVisible();
  await page.keyboard.press('Escape');
  for(const id of ['projects','about','leadership','resume','contact']) await expect(page.locator(`#${id}`)).toBeAttached();
});

test('WebGL fallback still opens content and normal portfolio navigation', async ({page}) => {
  await page.addInitScript(() => {
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type: string, ...args: unknown[]) {
      if(type==='webgl' || type==='webgl2' || type==='experimental-webgl') return null;
      return original.call(this,type,...args);
    } as typeof original;
  });
  await page.goto('/');
  await expect(page.locator('.room-fallback')).toBeVisible();
  await page.locator('.room-fallback').getByRole('button',{name:'Contact card'}).click();
  await expect(page.getByRole('dialog').getByRole('link',{name:/gerardlke7@gmail.com/})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Projects', exact: true }).click();
  await expect.poll(() => page.locator('#projects').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(5);
});
