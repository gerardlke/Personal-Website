import { expect, test } from '@playwright/test';

test('mouse renders the latest position once per frame and releases native controls', async ({page, isMobile}, info) => {
  await page.goto('/');
  const layer = page.locator('.custom-cursor-layer');
  const button = page.getByRole('navigation', {name:'Main navigation'}).getByRole('button', {name:'Projects'});
  if (isMobile) {
    await page.touchscreen.tap(12, 12);
    await expect(layer).not.toBeVisible();
    await expect(button).not.toHaveCSS('cursor','none');
    return;
  }
  await page.mouse.move(30, 30);
  await button.hover();
  await expect(layer).toBeVisible();
  await page.screenshot({path: info.outputPath('header.png'), clip:{ x:0, y:0, width:1440, height:136 }});
  const writes = await layer.evaluate(async el => {
    const observer = new MutationObserver(records => { count += records.length; });
    let count = 0;
    observer.observe(el, { attributes:true, subtree:true, attributeFilter:['style'] });
    const target = document.querySelector('.site-header nav button')!;
    for (let x = 1; x <= 100; x++) {
      target.dispatchEvent(new PointerEvent('pointermove', { bubbles:true, pointerType:'mouse', clientX:x, clientY:80 }));
    }
    await new Promise(requestAnimationFrame);
    const dot = el.querySelector('.custom-cursor-dot')!.getBoundingClientRect();
    observer.disconnect();
    return {count, x:dot.x + dot.width/2, y:dot.y + dot.height/2};
  });
  console.log('Cursor writes for 100 pointer moves', writes);
  expect(writes.x).toBeCloseTo(100, 0);
  expect(writes.y).toBeCloseTo(80, 0);
  expect(writes.count).toBeLessThanOrEqual(2);
  await page.evaluate(() => {
    const input = document.createElement('input');
    input.id = 'cursor-text';
    input.style.cssText = 'position:fixed;left:40px;top:40px;z-index:10000';
    document.body.append(input);
  });
  const input = page.locator('#cursor-text');
  await input.hover();
  await expect(input).toHaveCSS('cursor','text');
  await expect(layer).not.toBeVisible();
  await button.hover();
  await page.mouse.down();
  await expect(layer).toHaveAttribute('data-pressed', 'true');
  await page.mouse.up();
  await expect(layer).not.toHaveAttribute('data-pressed', 'true');
  await page.keyboard.press('Tab');
  await expect(layer).not.toBeVisible();
  await page.emulateMedia({ reducedMotion:'reduce' });
  const stage = page.locator('#desk .room-stage');
  await stage.evaluate(el => el.scrollIntoView({behavior:'instant'}));
  await stage.locator('canvas[data-engine]').hover({position:{x:120, y:120}});
  await expect.poll(() => stage.evaluate(el => {
    const cursor = (el as HTMLElement).style.cursor;
    const mode = document.querySelector<HTMLElement>('.custom-cursor-layer')!.dataset.mode;
    return mode === (cursor === 'pointer' ? 'action' : 'drag');
  })).toBe(true);
  await stage.locator('.room-light-toggle').hover();
  await expect(layer).toHaveAttribute('data-mode','action');
  await page.locator('#projects').evaluate(el => el.scrollIntoView({behavior:'instant'}));
  const project = page.locator('#project-card-onion');
  await project.hover();
  await expect(layer).toHaveAttribute('data-mode', 'drag');
  await expect.poll(() => layer.evaluate(el => {
    const dot = el.querySelector('.custom-cursor-dot')!.getBoundingClientRect();
    const ring = el.querySelector('.ring-inner-visual')!.getBoundingClientRect();
    return Math.hypot(dot.x + dot.width/2 - ring.x - ring.width/2, dot.y + dot.height/2 - ring.y - ring.height/2);
  })).toBeLessThan(.5);
  await project.click();
  const close = page.getByRole('dialog').getByRole('button', {name:'Close window'});
  await close.hover();
  await expect(layer).toHaveAttribute('data-mode','action');
  await expect(layer.locator('.custom-cursor-2d')).toBeVisible();
  await expect(layer.locator('.custom-cursor-dot')).not.toBeVisible();
  await page.emulateMedia({forcedColors:'active'});
  await expect(layer).not.toBeVisible();
  await expect(close).not.toHaveCSS('cursor','none');
});
