import { resolvePoolContact, type PoolBody } from '../src/poolPhysics';
import { test, expect, type Page } from '@playwright/test';

async function loadCollection(page: Page, scroll = true) {
  await page.goto('/');
  await page.locator('#desk canvas[data-engine]').waitFor({ state: 'attached' });
  await expect(page.locator('.room-loading')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  if (scroll) await page.locator('#projects').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
}

test('floating collection fits viewport sizes and keeps project faces mounted', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await loadCollection(page);
  const section = page.locator('#projects'), cards = section.locator('.floating-project:not(.floating-prop)[data-copy="0"]');
  await expect(cards).toHaveCount(7);
  const originals = await cards.elementHandles();
  for (const [width, height] of [[375, 650], [768, 800], [1024, 800], [1440, 1000]]) {
    await page.setViewportSize({ width, height });
    await section.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(section.locator('.project-card-field')).toHaveAttribute('data-expanded', 'true');
    await expect.poll(() => cards.evaluateAll(nodes => nodes.every(el => el.getBoundingClientRect().x < innerWidth))).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => section.locator('img').evaluateAll(nodes => nodes.every(img => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0))).toBe(true);
    expect(await section.evaluate(el => Math.round(el.getBoundingClientRect().height))).toBe(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const field = await section.locator('.project-card-field').boundingBox();
    expect(Math.round(field!.width)).toBe(width);
    for (const card of await cards.all()) {
      const box = (await card.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(field!.x - box.width);
      expect(box.x).toBeLessThan(field!.x + field!.width);
      if (await card.getAttribute('data-project') === 'passion') continue;
      expect(await card.locator('.project-card-art').evaluate(el => el.clientHeight)).toBeGreaterThanOrEqual(20);
    }
    await section.screenshot({ path: `.impeccable/review/collection-${info.project.name}-${width}.png`, scale: 'css' });
  }
  for (const node of originals) expect(await node.evaluate(el => el.isConnected)).toBe(true);
  expect(errors).toEqual([]);
});

test('entrance and continuous resize retain visible cards', async ({ page }) => {
  await loadCollection(page, false);
  const section = page.locator('#projects');
  await page.evaluate(() => document.fonts.ready);
  await section.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await expect(section.locator('.project-card-field')).toHaveAttribute('data-expanded', 'true');
  for (const [width, height] of [[1100, 800], [700, 700], [375, 650], [1000, 720]]) {
    await page.setViewportSize({ width, height });
    const samples = await section.evaluate(async el => {
      const frames: boolean[] = [];
      for (let i = 0; i < 12; i++) {
        await new Promise(requestAnimationFrame);
        const cards = el.querySelectorAll('.floating-project:not(.floating-prop)[data-copy="0"]');
        frames.push(cards.length === 7 && Array.from(cards).every(card => {
          const style = getComputedStyle(card), rect = card.getBoundingClientRect();
          return style.visibility === 'visible' && style.opacity === '1' && rect.width > 0 && rect.height > 0;
        }) && Math.abs(el.getBoundingClientRect().height - innerHeight) < 1);
      }
      return frames;
    });
    expect(samples.every(Boolean)).toBe(true);
  }
  await expect(section.locator('.project-card-grip, .project-card-open')).toHaveCount(0);
  await expect(section.getByRole('button', { name: /floating/ })).toHaveCount(0);
});

test('opaque props descend on both sides of the camera after the cards spread', async ({page,isMobile}) => {
  test.skip(isMobile, 'Shared entrance clock');
  await loadCollection(page);
  const samples = await page.locator('.project-card-field').evaluate(async field => {
    const seen = new Map<Element, number[]>();
    const start = performance.now();
    while (field.getAttribute('data-settled') !== 'true' && performance.now()-start < 12000) {
      await new Promise(requestAnimationFrame);
      for (const prop of field.querySelectorAll<HTMLElement>('.floating-prop[data-copy="0"][inert]')) {
        const scales = seen.get(prop) ?? [];
        if (getComputedStyle(prop).opacity !== '1') throw new Error('Translucent arrival');
        const matrix = new DOMMatrix(getComputedStyle(prop).transform);
        scales.push(Math.hypot(matrix.a, matrix.b));
        seen.set(prop, scales);
      }
    }
    return [...seen.values()];
  });
  expect(samples.length).toBeGreaterThan(1);
  expect(samples.every(scales => scales[0] > scales[scales.length-1] && Math.min(...scales) >= .999)).toBe(true);
});

test('sand waits for the bottom and resets with each project', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await loadCollection(page);
  await page.locator('#project-card-onion').click();
  const dialog = page.getByRole('dialog');
  const reader = dialog.locator('.project-window-content');
  const tray = dialog.locator('.timber-frame');
  const room = dialog.locator('.sandbox-room');
  await reader.evaluate(el => el.scrollTop = el.scrollHeight - el.clientHeight - 70);
  await expect(tray).toBeInViewport();
  await expect(room).toHaveCount(0);
  await reader.evaluate(el => el.scrollTop = el.scrollHeight);
  await expect(room.locator('.local-sandbox')).toBeVisible();
  await expect(tray).toBeVisible();
  await dialog.locator('.mac-nav-btn').last().click();
  await expect(dialog).toHaveAccessibleName('Project Veasna expanded view');
  await expect(room).toHaveCount(0);
  await expect(dialog.locator('.sand-bed')).toHaveCount(1);
});

test('project arrows navigate without stealing sandbox controls', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  await page.locator('#project-card-onion').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('.mac-dot-close')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(dialog).toHaveAccessibleName('Project Veasna expanded view');
  await page.keyboard.press('ArrowLeft');
  await expect(dialog).toHaveAccessibleName('Project Onion expanded view');
  await dialog.locator('.showcase-centered-hero button').click();
  await expect(dialog.locator('.sandbox-room')).toBeVisible();
  const range = dialog.locator('input[type="range"]').first();
  await range.focus();
  const initial = await range.inputValue();
  await page.keyboard.press('ArrowRight');
  await expect(range).not.toHaveValue(initial);
  await page.waitForTimeout(200);
  await expect(dialog).toHaveAccessibleName('Project Onion expanded view');
});

test('cards retain a dragged location and support keyboard repositioning', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  const section = page.locator('#projects');
  const card = section.locator('[data-project=onion][data-copy="0"]');
  const button = card.getByRole('button');
  await button.focus();
  const before = (await card.boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + 30);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width / 2 + 45, before.y + 50, { steps: 15 });
  await page.mouse.up();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(async () => (await card.boundingBox())!.x - before.x).toBeGreaterThan(25);
  const moved = (await card.boundingBox())!;
  await button.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => moved.x - (await card.boundingBox())!.x).toBeGreaterThan(20);
});

test('every card opens a matching full-screen surface and restores keyboard focus', async ({ page }, info) => {
  test.setTimeout(90000);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/ProjectSandboxes(?:-[\w-]+\.js|\.tsx)(?:\?.*)?$/, async route => {
    await gate;
    await route.continue();
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  const section = page.locator('#projects');
  for (const name of ['Project Onion', 'Project Veasna', 'Multimodal RAG', 'GeekedIn', 'High-Lie-ter', 'SAME']) {
    const trigger = section.getByRole('button', { name: `Open ${name}`, exact: true });
    // The matte face carries the project accent into the reader's primary action.
    const colour = await trigger.locator('.river-card-content').evaluate(el => getComputedStyle(el).backgroundColor);
    expect(colour).not.toBe('rgba(0, 0, 0, 0)');
    await page.mouse.move(0, 0);
    await trigger.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: `${name} expanded view` });
    await expect(dialog).toBeVisible();
    const sandbox = dialog.locator('.showcase-centered-hero .showcase-cta-primary');
    await expect(sandbox).toHaveCSS('background-color', colour);
    expect(await dialog.evaluate(el => Math.round(el.getBoundingClientRect().height))).toBe(await page.evaluate(() => innerHeight));
    await expect(page.locator('#root')).toHaveAttribute('inert', '');
    await sandbox.click();
    const close = dialog.getByRole('button', { name: 'Close window' });
    const checkWrap = async () => {
      await close.focus();
      await page.keyboard.press('Shift+Tab');
      await expect(close).not.toBeFocused();
      expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
      await page.keyboard.press('Tab');
      await expect(close).toBeFocused();
    };
    if (name === 'Project Onion') {
      try {
        await expect(dialog.locator('.sandbox-room')).toHaveAttribute('inert', '');
        await checkWrap();
      } finally {
        release();
      }
    }
    await expect(dialog.locator('.local-sandbox')).toBeVisible();
    await checkWrap();
    if (name === 'Project Veasna') await page.screenshot({ path: `.impeccable/review/collection-detail-${info.project.name}.png`, scale: 'css' });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    // Returning focus to the section lets the released card drift without pinning it.
    await expect(section).toBeFocused();
    await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
  }
});

test('continuous showcase and local sandboxes work with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  const section = page.locator('#projects');
  await section.getByRole('button', { name: 'Open Project Onion', exact: true }).click();
  const front = page.getByRole('dialog');
  await expect(front.getByRole('tab')).toHaveCount(0);
  await expect(front.locator('.hero-evidence')).toHaveCount(0);
  await expect(front.locator('.local-sandbox')).toHaveCount(0);
  await front.locator('.showcase-centered-hero button').click();
  await expect(front.locator('.sandbox-room')).toBeFocused();
  await front.getByRole('button', { name: 'PCA', exact: true }).click();
  await expect(front.locator('.sandbox-result h4')).toHaveText('PCA');
  await expect(front.getByRole('region', { name: 'Demo video' })).toBeVisible();
  await page.keyboard.press('Escape');
  await section.getByRole('button', { name: 'Open Project Veasna', exact: true }).click();
  await expect(front.locator('.local-sandbox')).toHaveCount(0);
  await front.locator('.showcase-centered-hero button').click();
  await front.getByRole('button', { name: /Local host reachable/ }).click();
  await expect(front.getByRole('button', { name: 'Send to Consult', exact: true })).toBeDisabled();
  await front.getByRole('button', { name: /Local Wi-Fi interrupted/ }).click();
  await front.getByRole('button', { name: 'Send to Consult', exact: true }).click();
  await expect(front.getByRole('status')).toContainText('moved to Consult');
  await page.keyboard.press('Escape');
  await section.getByRole('button', { name: 'Open Multimodal RAG', exact: true }).click();
  await expect(front.locator('.local-sandbox')).toHaveCount(0);
  await front.locator('.showcase-centered-hero button').click();
  await front.getByRole('button', { name: /Retrieve sample context/ }).click();
  await front.getByRole('button', { name: /Inspect supporting context/ }).click();
  await expect(front.locator('blockquote')).toContainText('Milvus');
  await page.keyboard.press('Escape');
  await section.getByRole('button', { name: 'Open GeekedIn', exact: true }).click();
  await expect(front.locator('.local-sandbox')).toHaveCount(0);
  await front.locator('.showcase-centered-hero button').click();
  await front.getByRole('button', { name: 'Web', exact: true }).click();
  await front.getByRole('button', { name: /Save sample event/ }).click();
  await expect(front.getByRole('button', { name: /Saved in this preview/ })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await section.getByRole('button', { name: 'Open High-Lie-ter', exact: true }).click();
  await expect(front.locator('.local-sandbox')).toHaveCount(0);
  await front.locator('.showcase-centered-hero button').click();
  await front.getByRole('button', { name: /Inspect this passage/ }).click();
  await expect(front.locator('mark[data-highlight=true]')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await section.getByRole('button', { name: 'Open SAME', exact: true }).click();
  await expect(front.locator('.local-sandbox')).toHaveCount(0);
  await front.locator('.showcase-centered-hero button').click();
  await front.getByRole('button', { name: /Compare planning perspectives/ }).click();
  await expect(front.locator('.planning-dialogue')).toContainText('Feasibility review');
  await page.keyboard.press('Escape');
  expect(await section.evaluate(el => el.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length)).toBe(0);
});


test('animated opening originates at the card and can be closed mid-flight', async ({ page }) => {
  await loadCollection(page);
  const trigger = page.locator('#projects').getByRole('button', { name: 'Open GeekedIn', exact: true });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'GeekedIn expanded view' });
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate(el => el.style.clipPath)).toContain('inset');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#projects')).toBeFocused();
});

test('pool copies meet exactly across the seam and expose seven keyboard entries', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  const section = page.locator('#projects');
  const main = section.locator('[data-project=onion][data-copy="0"]');
  const right = section.locator('[data-project=onion][data-copy="1"]');
  const button = main.getByRole('button');
  await button.focus();
  const start = (await main.boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + 28);
  await page.mouse.down();
  await page.mouse.move(5, start.y + 28, { steps: 20 });
  await expect.poll(async () => (await main.boundingBox())!.x).toBeLessThan(0);
  const a = (await main.boundingBox())!, b = (await right.boundingBox())!;
  const width = await section.evaluate(el => el.clientWidth);
  expect(Math.abs(b.x - a.x - width)).toBeLessThan(1);
  expect(Math.abs(b.y - a.y)).toBeLessThan(1);
  expect(Math.abs(a.width - b.width)).toBeLessThan(1);
  await section.screenshot({ path: `.impeccable/review/pool-seam-${info.project.name}.png`, scale: 'css' });
  await page.mouse.up();
  expect(await section.locator('.project-card-face[tabindex="0"]').count()).toBe(7);
  await expect(section.locator('.project-collection-footer')).toHaveCount(0);
});

test('project magnet captures at seventy-five percent from either direction and releases', async ({ page }) => {
  await loadCollection(page, false);
  await page.evaluate(() => document.fonts.ready);
  const section = page.locator('#projects');
  for (const direction of [1, -1]) {
    // Leave the capture zone before approaching again from the opposite side.
    await section.evaluate((el, sign) => window.scrollTo({ top: scrollY + el.getBoundingClientRect().top + sign * innerHeight * .5, behavior: 'instant' }), direction);
    await page.waitForTimeout(180);
    await section.evaluate((el, sign) => window.scrollTo({ top: scrollY + el.getBoundingClientRect().top + sign * innerHeight * .24, behavior: 'instant' }), direction);
    await expect(section).toHaveAttribute('data-magnet', 'engaged');
    expect(Math.abs(await section.evaluate(el => el.getBoundingClientRect().top))).toBeLessThan(2);
    // Small misalignments re-capture without first leaving the visibility zone.
    await section.evaluate((el, sign) => window.scrollTo({ top: scrollY + el.getBoundingClientRect().top + sign * innerHeight * .1, behavior: 'instant' }), direction);
    await expect.poll(() => section.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
    await page.mouse.wheel(0, direction * 450);
    await expect.poll(() => section.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeGreaterThan(200);
  }
});


test('metadata, objects and preview exit remain independent of opening projects', async ({ page }) => {
  await loadCollection(page);
  const section = page.locator('#projects');
  const card = section.locator('[data-project=onion][data-copy="0"]');
  await expect(card.locator('.project-card-year')).toContainText('2026');
  await expect(card.locator('.river-card-skills')).toContainText('pgvector');
  const field = await section.locator('.project-card-field').boundingBox();
  expect(Math.round(field!.height)).toBe(await page.evaluate(() => innerHeight));
  await card.locator('button').dispatchEvent('pointerover', { pointerType: 'mouse' });
  await expect(card).toHaveAttribute('data-focused', 'true');
  await expect.poll(() => card.locator('.river-card-preview').evaluate(el => el.clientWidth)).toBeGreaterThan(30);
  await card.locator('button').dispatchEvent('pointerout', { pointerType: 'mouse' });
  await expect(card).toHaveAttribute('data-focused', 'false');
  await card.locator('button').dispatchEvent('pointerover', { pointerType: 'mouse' });
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(card).toHaveAttribute('data-focused', 'false');
  // A second duck can surface while the first one has keyboard focus.
  const duck = section.locator('#project-card-duck');
  await expect(duck).toHaveAccessibleName('Nudge Duck');
  await duck.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(duck).toBeFocused();
});


test('buoys move away from the clicked side without opening a project', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  const prop = page.locator('[data-project="red-buoy"][data-copy="0"]');
  const button = prop.getByRole('button');
  await button.focus();
  for (const side of [-1, 1]) {
    const before = (await prop.boundingBox())!;
    await button.dispatchEvent('click', { detail: 1, clientX: before.x + before.width / 2 + side * before.width * .35, clientY: before.y + before.height / 2 });
    await expect.poll(async () => {
      const after = (await prop.boundingBox())!;
      const width = await page.evaluate(() => innerWidth);
      const dx = ((after.x - before.x + width * 1.5) % width) - width / 2;
      return dx * -side;
    }).toBeGreaterThan(20);
  }
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const card = page.locator('[data-project="onion"][data-copy="0"]');
  expect(await card.locator('.project-card-year').evaluate(el => (el as HTMLElement).offsetTop)).toBeLessThan(30);
});


test('magnet uses 75 percent entering and leaving on both sides', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  const section = page.locator('#projects');
  const offset = async (fraction: number) => {
    await section.evaluate((el, f) => scrollTo({ top: scrollY + el.getBoundingClientRect().top + innerHeight * f, behavior: 'instant' }), fraction);
    await page.waitForTimeout(280);
  };
  for (const side of [-1, 1]) {
    await offset(side * .26); // 74% visible, leaving: no capture.
    expect(Math.abs(await section.evaluate(el => el.getBoundingClientRect().top))).toBeGreaterThan(50);
    await offset(side * .27);
    await offset(side * .26); // 74% visible, entering: no capture.
    expect(Math.abs(await section.evaluate(el => el.getBoundingClientRect().top))).toBeGreaterThan(50);
    await offset(side * .25); // Exactly 75% visible, entering: capture.
    await expect.poll(() => section.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
    await offset(side * .24); // 76% visible, leaving: capture.
    await expect.poll(() => section.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  }
});

test('short windows reflow text around a protected square-corner media area', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1100, height: 650 });
  await loadCollection(page);
  const section = page.locator('#projects');
  const cards = section.locator('.floating-project:not(.floating-prop)[data-copy="0"]');
  for (const card of await cards.all()) {
    if (await card.getAttribute('data-project') === 'passion') continue;
    const media = card.locator('.project-card-art');
    expect(await media.evaluate(el => el.clientHeight)).toBeGreaterThanOrEqual(20);
    expect(await media.evaluate(el => getComputedStyle(el).borderRadius)).toBe('0px');
  }
  await expect(section.getByRole('button', { name: 'Nudge Marker buoy', exact: true })).toHaveCount(0);
  const duck = section.locator('[data-project="duck"][data-copy="0"] img');
  await expect(duck).toBeVisible();
  expect(await duck.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await section.screenshot({ path: `.impeccable/review/collection-short-${info.project.name}.png`, scale: 'css' });
});


test('water contacts transfer momentum by mass and ignore lifted objects', () => {
  const body = (x: number, vx = 0): PoolBody => ({ x, y: 100, w: 60, h: 60, angle: 0, velocity: { x: vx, y: 0 } });
  const light = { mass: 1, round: true, pinned: false };
  const a = body(100, 30), b = body(150);
  resolvePoolContact(a, b, light, light, 1000);
  expect(b.velocity.x).toBeGreaterThan(a.velocity.x);
  expect(b.x - a.x).toBeCloseTo(56.4, 0); // The outer rope reaches 47 of 100 SVG units from the centre.
  const duck = body(100, 30), buoy = body(150);
  resolvePoolContact(duck, buoy, { ...light, mass: 6.4 }, light, 1000);
  expect(duck.velocity.x).toBeGreaterThan(a.velocity.x);
  expect(buoy.velocity.x).toBeGreaterThan(b.velocity.x);
  const held = body(100), under = body(110);
  resolvePoolContact(held, under, { ...light, lifted: true }, light, 1000);
  expect(under.x).toBe(110);
  resolvePoolContact(held, under, light, light, 1000);
  expect(under.x - held.x).toBeGreaterThan(50);
  const seamA = body(990, 30), seamB = body(20);
  resolvePoolContact(seamA, seamB, light, light, 1000);
  expect(seamB.velocity.x).toBeGreaterThan(0);
});

test('responsive ducks swim with world-space ripples and buoys lift on hold', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await loadCollection(page);
  const section = page.locator('#projects');
  const ducks = section.locator('.floating-prop[data-copy="0"]:has(.project-prop-duck)');
  async function checkDucks(count: number) {
    await expect(ducks).toHaveCount(count);
    await expect.poll(() => ducks.evaluateAll(nodes => {
      const h = document.querySelector('.project-card-field')!.clientHeight;
      const min = Math.max(36, Math.min(92, h * .088));
      const max = Math.max(62, Math.min(126, h * .148));
      // Random seeds have no ordering. Painted dimensions round to tenths.
      return nodes.every(el => {
        const height = parseFloat((el as HTMLElement).style.height);
        return height >= min - .05 && height <= max + .05;
      });
    })).toBe(true);
  }
  await checkDucks(5);
  const duck = section.locator('[data-project="duck"][data-copy="0"]');
  await expect(duck).toHaveAttribute('data-swimming', 'true');
  const before = await duck.getAttribute('style');
  await expect.poll(() => duck.getAttribute('style')).not.toBe(before);
  const canvas = section.locator('.pool-ripples');
  await expect.poll(() => canvas.evaluate(el => {
    const c = el as HTMLCanvasElement;
    return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((value, i) => i % 4 === 3 && value > 0);
  })).toBe(true);
  await section.screenshot({ path: `.impeccable/review/pond-${info.project.name}.png`, scale: 'css' });
  const button = section.locator('[data-project="red-buoy"][data-copy="0"] button');
  const box = (await button.boundingBox())!;
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 1, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 });
  await expect(button.locator('..')).toHaveAttribute('data-dragging', 'true');
  expect(await button.evaluate(el => getComputedStyle(el).transform)).not.toBe('none');
  await button.dispatchEvent('pointerup', { button: 0, pointerId: 1 });
  await expect(button.locator('..')).toHaveAttribute('data-dragging', 'false');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(duck).toHaveAttribute('data-swimming', 'false');
  await expect.poll(() => canvas.evaluate(el => {
    const c = el as HTMLCanvasElement;
    return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some(value => value > 0);
  })).toBe(false);
  await page.setViewportSize({ width: 375, height: 650 });
  await checkDucks(1);
});


test('released overlap slides gradually with inverse-mass recoil', () => {
  const light: PoolBody = { x: 100, y: 100, w: 60, h: 60, angle: 0, velocity: { x: 0, y: 0 } };
  const heavy: PoolBody = { x: 115, y: 100, w: 200, h: 200, angle: 0, velocity: { x: 0, y: 0 } };
  const lm = { mass: 1, round: true, pinned: false }, hm = { mass: 16, round: false, pinned: false };
  resolvePoolContact(light, heavy, lm, hm, 1000, .025);
  expect(100 - light.x).toBeGreaterThan(0);
  expect(100 - light.x).toBeLessThan(4);
  expect(heavy.x - 115).toBeCloseTo((100 - light.x) / 16);
  for (let frame = 0; frame < 100; frame++) resolvePoolContact(light, heavy, lm, hm, 1000, .12);
  expect(heavy.x - light.x).toBeGreaterThan(125);
});

test('category sizes, labels and pool selection match the collection', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  const card = (id: string) => page.locator(`[data-project="${id}"][data-copy="0"]`);
  const width = (id: string) => card(id).evaluate(el => parseFloat((el as HTMLElement).style.width));
  const base = await width('onion');
  expect(await width('rag')).toBeCloseTo(base * .84);
  expect(await width('passion')).toBeLessThan(base * .9);
  await expect(card('geekedin').locator('.project-card-category')).toHaveText('Hackathons');
  await expect(card('veasna').locator('.project-card-category')).toHaveText('Projects');
  await expect(card('passion')).toContainText('Coming soon');
  expect(await card('duck').locator('img').evaluate(el => getComputedStyle(el).userSelect)).toBe('none');
});



test('card text stays inside and duck clicks quack without resetting rotation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  for (const [width, height] of [[375,650],[768,800],[1100,650],[1440,1000]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(200);
    const overflow = await page.locator('.project-card-face').evaluateAll(nodes => nodes.filter(el => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1).length);
    expect(overflow).toBe(0);
    for (const summary of await page.locator('[data-copy="0"] .river-card-description').all()) await expect(summary).toBeVisible();
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const duck = page.locator('[data-project="duck"][data-copy="0"]');
  const button = duck.locator('button');
  const rotation = () => duck.evaluate(el => Number((el as HTMLElement).style.transform.match(/rotate\(([-.\d]+)/)?.[1]));
  const before = await rotation();
  const box = (await button.boundingBox())!;
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 1, clientX: box.x + box.width * .75, clientY: box.y + box.height / 2 });
  await page.waitForTimeout(100);
  await button.dispatchEvent('pointerup', { button: 0, pointerId: 1 });
  await button.dispatchEvent('click', { detail: 1, clientX: box.x + box.width * .75, clientY: box.y + box.height / 2 });
  await expect(page.locator('[data-duck="duck"] .duck-quack')).toHaveText(/quack[!.]*$/i, { timeout: 200 });
  expect(await page.locator('[data-duck="duck"] .duck-quack').evaluate(el => getComputedStyle(el, '::after').content)).toBe('""');
  const pose = await duck.getAttribute('style');
  await page.waitForTimeout(400);
  expect(await duck.getAttribute('style')).not.toBe(pose);
  expect(Math.abs(await rotation() - before)).toBeLessThan(5);
  await expect(page.locator('[data-duck="duck"] .duck-quack')).toHaveCount(0, { timeout: 3000 });
});


test('held ducks quack sooner and louder, then stop on release', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  const duck = page.locator('[data-project="duck"][data-copy="0"]');
  const button = duck.locator('button');
  const box = (await button.boundingBox())!;
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 1, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 });
  const bubble = page.locator('[data-duck="duck"] .duck-quack');
  await expect(bubble).toHaveText(/^quack\.?$/, { timeout: 300 });
  expect(await bubble.evaluate(el => getComputedStyle(el).fontSize)).toBe('12px');
  await expect(bubble).toHaveText('QUACK!!', { timeout: 9000 });
  expect(await bubble.evaluate(el => getComputedStyle(el).fontSize)).toBe('20px');
  await page.locator('#projects').screenshot({ path: `.impeccable/review/pickup-quack-${info.project.name}.png` });
  await button.dispatchEvent('pointerup', { button: 0, pointerId: 1 });
  await page.waitForTimeout(1200);
  await expect(bubble).toHaveCount(0);
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 1, clientX: box.x, clientY: box.y });
  await expect(bubble).toHaveText(/^quack\.?$/);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(1800);
  await expect(bubble).toHaveCount(0);
});


test('long pickup quacks grow beyond the viewport and reset on release', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  await page.clock.install();
  const duck = page.locator('[data-project="duck"][data-copy="0"]');
  const button = duck.locator('button');
  const box = (await button.boundingBox())!;
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 1, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 });
  const bubble = page.locator('[data-duck="duck"] .duck-quack');
  await expect(bubble).toHaveText(/^quack\.?$/);
  await expect(page.locator('.duck-quack')).toHaveCount(1);
  await expect(page.locator('.floating-project .duck-quack')).toHaveCount(0);
  expect(await page.locator('.duck-quack-layer').evaluate(el => getComputedStyle(el).zIndex)).toBe('2147483647');
  await page.clock.runFor(500); // Let pickup lift and section alignment settle before comparing anchors.
  await page.clock.fastForward(30000);
  const first = await bubble.evaluate(el => ({ size: parseFloat(getComputedStyle(el).fontSize), text: el.textContent!.length, word: el.textContent!.replace(/!/g, ''), bottom: el.getBoundingClientRect().bottom - document.querySelector('.project-card-field')!.getBoundingClientRect().top, center: el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2 }));
  await page.clock.runFor(380);
  await expect(bubble).toHaveCount(0);
  await page.clock.runFor(120);
  await expect(bubble).toHaveCount(1);
  const nextWord = (await bubble.textContent())!.replace(/!/g, '');
  expect(nextWord).toMatch(/^Q+U+A+C+K+$/);
  expect(nextWord).not.toBe(first.word);
  expect(nextWord.length).toBe(first.word.length);
  await page.clock.fastForward(30000);
  const later = await bubble.evaluate(el => ({ size: parseFloat(getComputedStyle(el).fontSize), text: el.textContent!.length, word: el.textContent!.replace(/!/g, ''), bottom: el.getBoundingClientRect().bottom - document.querySelector('.project-card-field')!.getBoundingClientRect().top, center: el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2, width: el.getBoundingClientRect().width }));
  expect(later.size).toBeGreaterThan(first.size);
  expect(later.text).toBeGreaterThan(first.text);
  expect(first.word).toMatch(/^Q+U+A+C+K+$/);
  expect(later.word.length).toBeGreaterThan(first.word.length);
  expect(later.bottom).toBeCloseTo(first.bottom, 0);
  expect(later.center).toBeCloseTo(first.center, 0);
  expect(later.width).toBeGreaterThan(await page.evaluate(() => innerWidth));
  await page.locator('#projects').screenshot({ path: `.impeccable/review/giant-quack-${info.project.name}.png` });
  await button.dispatchEvent('pointerup', { button: 0, pointerId: 1 });
  await page.clock.fastForward(1500);
  await expect(bubble).toHaveCount(0);
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 1, clientX: box.x, clientY: box.y });
  await expect(bubble).toHaveText(/^quack\.?$/);
  expect(await bubble.evaluate(el => getComputedStyle(el).fontSize)).toBe('12px');
  await button.dispatchEvent('pointercancel', { pointerId: 1 });
});


test('tired ducks fade their Zs after being put down', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  await page.clock.install();
  const button = page.locator('[data-project="duck"][data-copy="0"] button');
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 1 });
  await page.clock.fastForward(120000);
  await page.clock.runFor(32);
  const bubble = page.locator('[data-duck="duck"] .duck-quack');
  await expect(bubble).toHaveText("ok I'm tired.");
  await page.clock.runFor(7800);
  await expect(bubble).toHaveText("ok I'm tired.");
  await page.clock.runFor(250);
  const sleep = page.locator('[data-duck="duck"] .duck-sleep');
  await expect(sleep.locator('span')).toHaveCount(3);
  await button.dispatchEvent('pointerup', { button: 0, pointerId: 1 });
  await expect(sleep).toHaveAttribute('data-fading', 'true');
  await page.clock.runFor(2000);
  await expect(sleep).toHaveCount(1);
  await page.clock.runFor(450);
  await expect(sleep).toHaveCount(0);
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 1 });
  await expect(bubble).toHaveText(/^quack\.?$/);
  await button.dispatchEvent('pointercancel', { pointerId: 1 });
});

test('idle ducks nap without swimming and wake slowly on pickup', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await loadCollection(page);
  const sleeper = page.locator('.duck-sleep').first();
  for (let second = 0; second < 92 && !await sleeper.count(); second++) await page.clock.runFor(1000);
  await expect(sleeper).toHaveCount(1);
  const id = await sleeper.locator('..').getAttribute('data-duck');
  const duck = page.locator(`[data-project="${id}"][data-copy="0"]`);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.runFor(100);
  await expect(duck).toHaveAttribute('data-sleeping', 'true');
  await expect(duck).toHaveAttribute('data-swimming', 'false');
  const delays = await sleeper.locator('span').evaluateAll(nodes => nodes.map(node => parseFloat(getComputedStyle(node).animationDelay)));
  expect(delays[0]).toBeGreaterThan(0);
  expect(delays[1]).toBeGreaterThan(delays[0]);
  expect(delays[2]).toBeGreaterThan(delays[1]);
  await page.screenshot({ path: `.impeccable/review/random-nap-${info.project.name}.png` });
  const button = duck.locator('button');
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 1 });
  const bubble = page.locator(`[data-duck="${id}"] .duck-quack`);
  await page.clock.runFor(1000);
  await expect(bubble).toHaveCount(0);
  await page.clock.runFor(250);
  await expect(bubble).toHaveText(/^quack\.?$/);
  await expect(duck).toHaveAttribute('data-sleeping', 'false');
  await button.dispatchEvent('pointercancel', { pointerId: 1 });
});

test('supplied demos resume on the river and support seeking in the reader', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  const cards = page.locator('#projects [data-copy="0"] button:has(video)');
  test.skip(!(await cards.count()), 'Requires a project recording');
  const veasna = page.locator('#project-card-veasna:has(video)');
  const card = await veasna.count() ? veasna : cards.first();
  const preview = card.locator('video');
  await expect(preview).toHaveJSProperty('controls', false);
  if (!isMobile) {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const enter = () => card.dispatchEvent('pointerover', { pointerType: 'mouse' });
    const position = () => preview.evaluate((el: HTMLVideoElement) => el.currentTime);
    await enter();
    await expect.poll(position).toBeGreaterThan(0.5);
    await card.dispatchEvent('pointerout', { pointerType: 'mouse' });
    await expect(preview).toHaveJSProperty('paused', true);
    const stopped = await position();
    await enter();
    await expect(preview).toHaveJSProperty('paused', false);
    expect(await position()).toBeGreaterThanOrEqual(stopped - 0.05);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(preview).toHaveJSProperty('paused', true);
  }
  await card.click();
  const reader = page.getByRole('dialog');
  const video = reader.locator('.project-demo-video');
  const controls = reader.locator('.demo-controls');
  await video.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  if (!isMobile) {
    await page.mouse.move(0, 0);
    await expect(controls).toHaveCSS('opacity', '0');
    await reader.locator('.demo-toggle').hover();
  }
  await expect(controls).toHaveCSS('opacity', '0.5');
  await expect(video).toHaveJSProperty('paused', true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const scroll = reader.locator('.project-window-content');
  await scroll.evaluate(el => el.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(video).toHaveJSProperty('paused', true);
  await video.evaluate(el => {
    const scroller = el.closest('.project-window-content')!;
    scroller.scrollTop += el.getBoundingClientRect().top - scroller.getBoundingClientRect().bottom + 3;
  });
  await expect(video).toHaveJSProperty('paused', false);
  await video.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await reader.getByRole('button', { name: 'Pause demo' }).click();
  await expect(reader.locator('.demo-toggle svg')).toHaveCSS('opacity', '0.7');
  await reader.getByRole('button', { name: 'Play demo' }).click();
  await expect(video).toHaveJSProperty('paused', false);
  await reader.getByRole('button', { name: 'Pause demo' }).click();
  await expect(video).toHaveJSProperty('paused', true);
  const slider = reader.getByRole('slider', { name: 'Seek demo' });
  if (!isMobile) {
    await slider.hover();
    await expect(page.locator('.custom-cursor-layer')).toHaveAttribute('data-showcase', 'true');
    await expect(slider).toHaveCSS('cursor', 'none');
  }
  // Short clips on a narrow screen can advance less than one CSS pixel per frame.
  const shifts = await slider.evaluate((input: HTMLInputElement) => {
    const fill = input.parentElement!.querySelector('.demo-fill')!;
    const width = fill.getBoundingClientRect().width;
    return [0, 0.25, 0.5, 0.75].map(offset => {
      input.valueAsNumber = Number(input.max) * (0.5 + offset / width);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return fill.getBoundingClientRect().right;
    });
  });
  shifts.forEach((x, i) => expect(x - shifts[0]).toBeCloseTo(i / 4, 1));
  await slider.press('Home');
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('0.1');
  await expect(video).toHaveJSProperty('currentTime', 0.1);
  await scroll.evaluate(el => el.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(video).not.toBeInViewport();
  await video.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(video).toBeInViewport();
  await expect(video).toHaveJSProperty('paused', true);
});

test('project recordings load at their intended sizes and missing demos retain the sandbox', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Asset verification runs once in desktop Chrome');
  test.setTimeout(90000);
  const { existsSync } = await import('node:fs');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadCollection(page);
  const reader = page.getByRole('dialog');
  for (const id of ['onion', 'veasna', 'rag', 'geekedin', 'highlieter', 'same']) {
    const card = page.locator('#project-card-' + id);
    const full = existsSync('src/assets/project-videos/full/' + id + '.mp4');
    const small = existsSync('src/assets/project-videos/preview/' + id + '.mp4');
    const preview = card.locator('video');
    if (small || full) {
      await preview.evaluate((el: HTMLVideoElement) => { el.preload = 'metadata'; el.load(); });
      await expect(preview).toHaveJSProperty('videoWidth', small ? 640 : 1920);
      await expect(preview).toHaveJSProperty('muted', true);
    } else {
      await expect(card.locator('.river-video-empty')).toBeAttached();
    }
    await card.click();
    const stage = reader.locator('.case-video');
    if (full) {
      const video = stage.locator('video');
      await expect(stage.getByRole('button', { name: 'Play demo' })).toBeAttached();
      await expect(stage.getByRole('slider', { name: 'Seek demo' })).toBeEnabled();
      await expect(video).toHaveJSProperty('videoWidth', 1920);
      await expect(video).toHaveJSProperty('videoHeight', 1080);
      if (small) {
        const duration = await preview.evaluate((el: HTMLVideoElement) => el.duration);
        expect(await video.evaluate((el: HTMLVideoElement) => el.duration)).toBeCloseTo(duration, 1);
      }
    } else {
      await expect(stage).toContainText('No video has been added');
      await expect(stage.getByRole('button', { name: 'Try the sandbox' })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(reader).toHaveCount(0);
  }
});
