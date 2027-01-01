import { paddlePoint } from '../src/PaddleWaves';
import { test, expect } from '@playwright/test';

test('elastic returns shed moving crests inside both banks and cancel on re-grab', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1101, height: 730 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#projects');
  await page.locator('#desk canvas[data-engine]').waitFor({ state: 'attached' });
  await expect(page.locator('.room-loading')).toHaveCount(0);
  await page.locator('#projects').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  await expect(page.locator('.project-card-field')).toHaveAttribute('data-expanded', 'true');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const result = await page.locator('#project-card-onion').evaluate(async button => {
    // Use Vite's loaded URL including any HMR timestamp. Observe only this pickup's body.
    const url = performance.getEntriesByType('resource').find(e => new URL(e.name).pathname === '/src/PoolRipples.ts')!.name;
    const { PoolRipples } = await import(url) as typeof import('../src/PoolRipples');
    const proto = PoolRipples.prototype;
    const emit = proto.emitContour;
    let target: Parameters<typeof emit>[0] | undefined;
    const drops: { x: number; y: number; time: number; frame: number }[] = [];
    let frame = 0;
    proto.emitContour = function(body, time, mode, droplets) {
      if (mode === 'pickup' && body.hull) target ??= body;
      if (mode === 'drop' && body === target) drops.push({ x: body.x, y: body.y, time, frame });
      emit.call(this, body, time, mode, droplets);
    };
    const field = document.querySelector<HTMLElement>('.project-card-field')!;
    const heading = document.querySelector('#projects .section-title')!;
    const pointer = (type: string, clientY = 0, clientX = 0) => button.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: 1, pointerType: 'touch', clientX, clientY,
    }));
    async function until(done: () => boolean) {
      const start = performance.now();
      while (!done()) {
        if (performance.now() - start > 8000) throw Error('River stalled: ' + JSON.stringify({ frame, drops, y: target?.y }));
        await new Promise(requestAnimationFrame);
        frame++;
      }
    }
    try {
      pointer('pointerdown');
      pointer('pointermove', 1500);
      await until(() => !!target);
      const low = heading.getBoundingClientRect().bottom - field.getBoundingClientRect().top + 32 + target!.h / 2;
      const high = field.clientHeight - 30 - target!.h / 2;
      await until(() => target!.y > high + 10);
      pointer('pointerup');
      await until(() => drops.length >= 1);
      pointer('pointerdown');
      // Hold in bounds past the next crest, then return to the vacated top lane.
      pointer('pointermove', -150);
      await until(() => target!.y < high - 40);
      const start = performance.now();
      await until(() => performance.now() - start > 450);
      pointer('pointermove', -1500, -25);
      await until(() => target!.y < low - 10);
      const held = drops.length;
      pointer('pointerup');
      await until(() => drops.length >= 4);
      return { low, high, drops, held };
    } finally {
      proto.emitContour = emit;
    }
  });
  expect(result.held).toBe(1);
  expect(result.drops).toHaveLength(4);
  for (const drop of result.drops) {
    expect(drop.y).toBeGreaterThanOrEqual(result.low - .1);
    expect(drop.y).toBeLessThanOrEqual(result.high + .1);
  }
  for (const i of [2, 3]) {
    const prev = result.drops[i - 1], next = result.drops[i];
    expect(next.frame).toBeGreaterThan(prev.frame);
    expect(next.time - prev.time).toBeGreaterThanOrEqual(.19 - 1e-6);
    expect(Math.hypot(next.x - prev.x, next.y - prev.y)).toBeGreaterThan(.01);
  }
});

test('matte cards reveal an inset video bay and preserve project access', async ({ page, isMobile }, info) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#projects');
  await expect(page.locator('.room-loading')).toHaveCount(0);
  await page.locator('#desk canvas[data-engine]').waitFor({ state: 'attached' });
  const section = page.locator('#projects');
  await section.evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  const field = section.locator('.project-card-field');
  await expect(field).toHaveAttribute('data-expanded', 'true');
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of (isMobile ? [[375, 812]] : [[1440, 900], [375, 812], [320, 568], [639, 450], [640, 450], [900, 450]])) {
    await page.setViewportSize({ width, height });
    // Shared fluid viewport tokens finish reflow before measuring the preview.
    await page.waitForTimeout(1000);
    await expect(field).not.toHaveAttribute('data-reflowing', 'true');
    await section.evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
    const bays = field.locator('[data-copy="0"] .river-card-preview');
    expect(await bays.count()).toBeGreaterThan(0);
    expect(await bays.evaluateAll(nodes => nodes.every(node => {
      const style = getComputedStyle(node);
      return Math.abs(parseFloat(style.height) - parseFloat(style.width) * 9 / 16) < 0.2;
    }))).toBe(true);
    const card = page.locator('#project-card-onion');
    await page.mouse.move(0, 0);
    await card.evaluate(el => el.blur());
    await expect.poll(() => card.locator('.river-card-preview').evaluate(el => Math.max(0, Math.round(parseFloat(getComputedStyle(el).width) - new DOMMatrix(getComputedStyle(el).transform).m41)))).toBe(0);
    await expect(card.locator('img')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await card.focus();
    await expect.poll(() => card.locator('.river-card-preview').evaluate(el => Math.max(0, Math.round(parseFloat(getComputedStyle(el).width) - new DOMMatrix(getComputedStyle(el).transform).m41)))).toBeGreaterThan(30);
    expect(await card.locator('.river-card-copy').evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `.impeccable/review/river-matte-${width}-${info.project.name}.png` });
    await expect(field.getByRole('group', { name: 'Card finish' })).toHaveCount(0);
    const panel = await card.locator('.river-card-preview').evaluate(el => el.offsetWidth / el.closest('button')!.offsetWidth);
    await expect(page.locator('#project-card-passion')).toContainText('Agent P');
    await expect(page.locator('#project-card-passion')).toContainText('Coming soon');
    expect(panel).toBeCloseTo(.85, 2);
    const spread = await card.locator('.river-letter').evaluateAll(letters => {
      let offset = 0;
      const centers = letters.map(letter => {
        const style = getComputedStyle(letter);
        const width = parseFloat(style.width);
        offset += width;
        return offset - width / 2 + new DOMMatrix(style.transform).m41;
      });
      return Math.max(...centers) - Math.min(...centers);
    });
    expect(spread).toBeLessThan(.1);
    const bounds = await card.evaluate(el => {
      const content = el.querySelector<HTMLElement>('.river-card-content')!;
      const preview = el.querySelector<HTMLElement>('.river-card-preview')!;
      const letters = Array.from(el.querySelectorAll<HTMLElement>('.river-letter'));
      const title = letters[0].parentElement!;
      const overflows = letters.map(letter => {
        const matrix = new DOMMatrix(getComputedStyle(letter).transform);
        const x = title.offsetLeft + letter.offsetLeft + letter.offsetWidth / 2 + matrix.m41;
        const y = title.offsetTop + letter.offsetHeight / 2 + (parseFloat(getComputedStyle(letter).translate.split(" ")[1]) || 0) + matrix.m42;
        return Math.max(x + letter.offsetHeight / 2 - preview.offsetLeft, letter.offsetHeight / 2 - x,
          y + letter.offsetWidth / 2 - content.offsetHeight, letter.offsetWidth / 2 - y,
          Math.abs(matrix.b + 1) * 100);
      });
      return [content.offsetWidth - el.offsetWidth, preview.offsetLeft + preview.offsetWidth - el.offsetWidth, ...overflows];
    });
    expect(Math.max(...bounds)).toBeLessThanOrEqual(1);
  }
  const card = page.locator('#project-card-onion');
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('hover swipes over one second and release emits landing waves', async ({ page }) => {
  await page.goto('/#projects');
  await expect(page.locator('.room-loading')).toHaveCount(0);
  await page.locator('#desk canvas[data-engine]').waitFor({ state: 'attached' });
  await page.locator('#projects').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  await expect(page.locator('.project-card-field')).toHaveAttribute('data-expanded', 'true');
  const card = page.locator('#project-card-onion');
  await card.dispatchEvent('pointerover', { pointerType: 'mouse' });
  await expect(card.locator('..')).toHaveAttribute('data-focused', 'true');
  expect(await card.locator('.river-card-preview').evaluate(el => getComputedStyle(el).transitionDuration)).toBe('1s');
  await expect.poll(() => card.locator('.river-card-preview').evaluate(el => Math.max(0, Math.round(parseFloat(getComputedStyle(el).width) - new DOMMatrix(getComputedStyle(el).transform).m41)))).toBeGreaterThan(30);
  await expect.poll(() => card.locator('.river-card-preview').evaluate(el => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m41))).toBeLessThan(1);
  expect(await card.locator('.river-card-content').evaluate(el => getComputedStyle(el).scale)).toBe('1.2');
  expect(await card.locator('.river-card-content').evaluate(el => getComputedStyle(el).boxShadow)).not.toBe('none');
  await card.dispatchEvent('pointerout', { pointerType: 'mouse' });
  await expect(card.locator('..')).toHaveAttribute('data-focused', 'false');
  const lead = await card.evaluate(el => {
    const delay = (node: Element) => Math.min(...getComputedStyle(node).transitionDelay.split(',').map(parseFloat));
    return Math.min(...Array.from(el.querySelectorAll('.river-letter'), delay)) - delay(el.querySelector('.river-card-preview')!);
  });
  expect(lead).toBeGreaterThan(.1);
  expect(lead).toBeLessThan(.2);
  await expect.poll(() => card.locator('.river-card-preview').evaluate(el => Math.max(0, Math.round(parseFloat(getComputedStyle(el).width) - new DOMMatrix(getComputedStyle(el).transform).m41)))).toBe(0);
  await expect.poll(() => page.locator('.pool-ripples').evaluate(el => {
    const c = el as HTMLCanvasElement;
    return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some(v => v > 0);
  })).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.locator('.pool-ripples').evaluate(el => {
    const c = el as HTMLCanvasElement;
    return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some(v => v > 0);
  })).toBe(false);
});


test('touch activation opens a project without requiring hover', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Uses the configured touch device');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#projects');
  await page.locator('#desk canvas[data-engine]').waitFor({ state: 'attached' });
  await page.locator('#projects').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  await expect(page.locator('.project-card-field')).toHaveAttribute('data-expanded', 'true');
  await page.locator('#project-card-onion').tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a released buoy stays above the card and its collar follows the duck', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Needs room for separate drag targets');
  await page.goto('/#projects');
  await expect(page.locator('.room-loading')).toHaveCount(0);
  await page.locator('#projects').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  await expect(page.locator('.project-card-field')).toHaveAttribute('data-expanded', 'true');
  await expect(page.locator('.project-card-field')).toHaveAttribute('data-settled', 'true', { timeout: 15000 });
  await page.mouse.move(5, 5);
  const buoy = page.locator('[data-copy="0"].floating-prop:has(.pool-buoy)').first();
  const duck = page.locator('#project-card-duck');
  const card = page.locator('#project-card-onion');
  const dragTo = async (target: typeof duck) => {
    await page.mouse.down();
    await buoy.locator('button').evaluate((button, id) => {
      const start = button.getBoundingClientRect();
      const target = document.getElementById(id)!;
      const end = target.getBoundingClientRect();
      if (target.classList.contains('river-card')) {
        // Drop just inside the edge. A central release can get trapped between two rows.
        end.y -= target.offsetHeight * .42;
      }
      for (const [type, box] of [['pointerdown', start], ['pointermove', end], ['pointerup', end]] as const) {
        button.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0,
          clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 }));
      }
    }, (await target.getAttribute('id'))!);
    await page.mouse.up();
  };
  await dragTo(card);
  await expect(buoy).toHaveAttribute('data-settling', 'true');
  await expect.poll(() => buoy.evaluate(el => {
    const b = el.getBoundingClientRect();
    const card = document.getElementById('project-card-onion')!;
    const c = card.getBoundingClientRect();
    const dx = b.x + b.width / 2 - c.x - c.width / 2;
    const dy = b.y + b.height / 2 - c.y - c.height / 2;
    const matrix = new DOMMatrix(getComputedStyle(card.parentElement!).transform);
    const angle = -Math.atan2(matrix.b, matrix.a);
    const outside = Math.abs(dx * Math.sin(angle) + dy * Math.cos(angle)) - card.offsetHeight / 2;
    return outside > 0 && outside < el.clientWidth * .4 && Number(getComputedStyle(el).zIndex) > Number(getComputedStyle(card.parentElement!).zIndex);
  }), { intervals: [40], timeout: 5000 }).toBe(true);
  await dragTo(duck);
  await expect(buoy).toHaveAttribute('data-collar', 'true');
  await expect.poll(() => buoy.locator('.duck-collar-head').evaluate(el => {
    const head = el.getBoundingClientRect(), body = document.getElementById('project-card-duck')!.getBoundingClientRect();
    return Math.hypot(head.x + head.width / 2 - body.x - body.width / 2, head.y + head.height / 2 - body.y - body.height / 2);
  })).toBeLessThan(2);
  await page.screenshot({path: '.impeccable/review/collar-check.png'});
});

test('paddles alternate behind the wings in the rotated duck frame', () => {
  const duck = { x: 100, y: 120, w: 60, h: 90, angle: 0, velocity: { x: 0, y: 0 } };
  const left = paddlePoint(duck, -1), right = paddlePoint(duck, 1);
  expect(left.x).toBeLessThan(duck.x);
  expect(right.x).toBeGreaterThan(duck.x);
  expect(left.y).toBeLessThan(duck.y);
  duck.angle = 90;
  const turned = paddlePoint(duck, -1);
  expect(turned.x - duck.x).toBeCloseTo(duck.y - left.y);
  expect(turned.y - duck.y).toBeCloseTo(left.x - duck.x);
});

test('title centers before zoom and stays sealed on return', async ({page,isMobile}) => {
  test.skip(isMobile, 'The same timeline drives both devices');
  test.setTimeout(60000);
  await page.goto('/#projects');
  await expect(page.locator('.room-loading')).toHaveCount(0);
  await page.locator('#projects').evaluate(el => el.scrollIntoView({ behavior:'instant' }));
  await expect(page.locator('.project-card-field')).toHaveAttribute('data-settled','true',{ timeout:15000 });
  const result = await page.locator('#project-card-onion').evaluate(async card => {
    card.click();
    const frame = () => new Promise(requestAnimationFrame);
    const dialog = () => document.querySelector<HTMLElement>('.project-modal-backdrop .project-modal');
    const phase = () => dialog()?.parentElement?.dataset.phase;
    let centered = false;
    await frame();
    while (phase() === 'opening') {
      const face = document.querySelector<HTMLElement>('.portal-front-surface')!;
      const title = face.querySelector<HTMLElement>('.project-card-heading')!;
      const glyph = title.firstElementChild!;
      const m = new DOMMatrix(getComputedStyle(glyph).transform);
      if (Math.abs(title.offsetLeft + title.offsetWidth / 2 + m.m41 - face.offsetWidth / 2) < 1 &&
          Math.abs(title.offsetTop + title.offsetHeight / 2 + m.m42 - face.offsetHeight / 2) < 1) centered = true;
      await frame();
    }
    const modal = dialog()!;
    modal.querySelector<HTMLButtonElement>('.mac-dot-close')!.click();
    await frame();
    let exposed = false;
    while (dialog()) {
      if (phase() === 'closing' && getComputedStyle(modal).clipPath === 'none') exposed = true;
      await frame();
    }
    return { centered, exposed, sealed: modal.style.visibility === 'hidden' };
  });
  expect(result).toEqual({centered:true,exposed:false,sealed:true});
  await expect(page.locator('#projects')).toBeFocused();
});
