import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { leadershipPhotos } from '../src/leadershipGlobeContent';

async function firstPhotoCenter(globe: import('@playwright/test').Locator) {
  const [cx, cy, r] = (await globe.getAttribute('data-globe-bounds'))!.split(',').map(Number);
  const [yaw, pitch] = (await globe.getAttribute('data-view-rotation'))!.split(',').map(Number);
  const lon = -.32, lat = .44;
  const horizontal = 1.058 * Math.cos(lat) - .014 * Math.sin(lat);
  const y = 1.058 * Math.sin(lat) + .014 * Math.cos(lat);
  return { x: cx + r * horizontal * Math.sin(lon + yaw), y: cy - r * (y * Math.cos(pitch) - horizontal * Math.cos(lon + yaw) * Math.sin(pitch)) };
}

test.beforeEach(async ({ page }, info) => {
  if (/plane takes the shorter|retargeting and globe reset/.test(info.title)) await page.clock.install();
  await page.goto('/#leadership');
  await expect.poll(async () => {
    await page.locator('#leadership').evaluate(el => { if (Math.abs(el.getBoundingClientRect().top) > 2) el.scrollIntoView({ behavior: 'instant', block: 'start' }); });
    return page.locator('.lg-canvas').getAttribute('data-rotation');
  }, { timeout: 15000 }).toMatch(/,/);
  // Lazy sections above can finish sizing while the terrain is generated.
  await page.evaluate(() => document.fonts.ready.then(() => {}));
  await expect(page.locator('.room-placeholder')).toHaveCount(0);
  await expect.poll(async () => {
    await page.locator('#leadership').evaluate(el => { if (Math.abs(el.getBoundingClientRect().top) > 2) el.scrollIntoView({ behavior: 'instant', block: 'start' }); });
    return page.locator('.lg-canvas').getAttribute('data-reveal');
  }).toBe('1.0000');
});

test('trail clicks navigate while free rotation and reset leave the plane destination unchanged', async ({ page }) => {
  const globe = page.locator('.lg-canvas'), trail = page.getByRole('navigation', { name: 'Leadership continents' });
  await expect(trail.getByRole('button')).toHaveText(['Temasek Hall', 'National Service', 'Eunoia JC', 'Catholic High']);
  await expect(page.getByRole('button', { name: 'Browse photographs' })).toHaveCount(0);
  await expect(page.locator('#lg-instructions')).toHaveText('Drag to rotate, click to inspect!');
  expect(await page.locator('#lg-instructions').evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  await trail.getByRole('button', { name: 'National Service' }).click();
  await expect(globe).toHaveAttribute('data-rotation', '-1.8000,0.2600');
  await expect(trail.getByRole('button', { name: 'National Service' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.lg-plane:not(.lg-plane-copy) .lg-plane-body canvas')).toBeVisible();
  await globe.focus(); for (let i = 0; i < 20; i++) await globe.press('Shift+ArrowRight');
  await expect(globe).not.toHaveAttribute('data-rotation', '-1.8000,0.2600');
  await expect(trail).toHaveAttribute('data-destination', 'national-service');
  await globe.press('Home'); await expect(globe).toHaveAttribute('data-rotation', '0.0000,-0.0900');
  await expect(trail).toHaveAttribute('data-destination', 'national-service');
  await expect(trail.locator('button[aria-pressed=true]')).toHaveCount(0);
});

test('a canvas photo enters inspection, stays on the visible hemisphere, and closes with focus return', async ({ page }) => {
  const globe = page.locator('.lg-canvas'), bounds = (await globe.getAttribute('data-globe-bounds'))!.split(',').map(Number);
  const box = (await globe.boundingBox())!, [cx, cy, r] = bounds;
  const print = await firstPhotoCenter(globe);
  await page.mouse.click(box.x + print.x, box.y + print.y);
  await expect(page.locator('.lg-sign')).toContainText('The team');
  await expect(globe).toHaveAttribute('data-state', 'active');
  await expect(globe).toHaveAttribute('data-framing', '1.000');
  const activeBounds = (await globe.getAttribute('data-globe-bounds'))!.split(',').map(Number);
  const activeRadius = activeBounds[2];
  const hidden = (activeBounds[0] + activeRadius - box.width) / (2 * activeRadius);
  expect(hidden).toBeGreaterThanOrEqual(.299);
  if (box.width >= 1200) expect(hidden).toBeLessThan(.32);
  await expect(page.locator('.lg-trail')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('button', { name: 'Catholic High', exact: true })).toBeVisible();
  // Measure the settled comment after the entrance bounce.
  await expect(page.locator('.lg-comment-pop')).toHaveCSS('transform', 'none');
  const story = await page.locator('.lg-sign').boundingBox();
  const labels = await page.locator('.lg-station-label').evaluateAll(nodes => nodes.map(node => { const b = node.getBoundingClientRect(); return { x: b.x, y: b.y, right: b.right, bottom: b.bottom }; }));
  expect(labels.some(b => b.right > story!.x && b.x < story!.x + story!.width && b.bottom > story!.y && b.y < story!.y + story!.height)).toBeFalsy();
  const paper = (await page.locator('.lg-print-hit').boundingBox())!;
  if (box.width >= 600) expect(story!.x).toBeGreaterThan(paper.x + paper.width);
  else expect(story!.y).toBeGreaterThan(paper.y + paper.height);
  // The selected print's center remains comfortably inside the left hemisphere.
  const selectedPoint = await firstPhotoCenter(globe);
  expect(selectedPoint.x).toBeGreaterThan(box.width * .4); expect(selectedPoint.x).toBeLessThan(box.width - 12);
  expect(selectedPoint.y).toBeGreaterThan(12); expect(selectedPoint.y).toBeLessThan(box.height - 12);
  await expect(page.getByRole('button', { name: 'Close photograph' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(page.locator('.lg-sign')).toHaveCount(0);
  await expect(globe).toBeFocused(); await expect(globe).toHaveAttribute('data-framing', '0.000');
  // The phone trail finishes resizing independently of the camera's return.
  await expect.poll(async () => Number((await globe.getAttribute('data-globe-bounds'))!.split(',')[0])).toBeCloseTo(cx, 0);
});

test('drag uses friction, does not inspect, and wheel retains page scrolling', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse inertia case; touch covered separately.');
  const globe = page.locator('.lg-canvas'), b = (await globe.boundingBox())!;
  const start = await globe.getAttribute('data-rotation');
  await page.mouse.move(b.x + b.width * .7, b.y + b.height * .45); await page.mouse.down();
  await page.mouse.move(b.x + b.width * .7 + 100, b.y + b.height * .45 + 60, { steps: 8 });
  await expect.poll(async () => Number((await globe.getAttribute('data-rotation'))!.split(',')[0])).toBeCloseTo(240 / b.height, 2);
  await page.mouse.up();
  await expect(globe).not.toHaveAttribute('data-rotation', start!);
  const release = await globe.getAttribute('data-rotation'); await page.waitForTimeout(180);
  expect(await globe.getAttribute('data-rotation')).not.toBe(release); await expect(page.locator('.lg-sign')).toHaveCount(0);
  await expect(page.locator('.lg-trail')).toHaveAttribute('data-destination', 'temasek');
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.locator('#leadership').evaluate(el => el.getBoundingClientRect().top)).toBeLessThan(-100);
});

test('station locks survive photo inspection until direct exploration releases them', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const globe = page.locator('.lg-canvas'), trail = page.locator('.lg-trail');
  await page.getByRole('button', { name: 'Catholic High', exact: true }).click();
  await expect(trail).toHaveAttribute('data-destination', 'catholic-high');
  const photo = page.locator('[data-photo-id="leadership-eunoia"]');
  await photo.focus(); // Preview rotates the globe, but has not chosen a photo.
  await expect(trail).toHaveAttribute('data-destination', 'catholic-high');
  await photo.press('Enter');
  await expect(trail).toHaveAttribute('data-destination', 'catholic-high');
  await globe.focus(); await globe.press('ArrowRight');
  await expect(globe).toHaveAttribute('data-flight-locked', 'false');
  await photo.press('Enter');
  await expect(trail).toHaveAttribute('data-destination', 'eunoia');
  await trail.getByRole('button', { name: 'National Service', exact: true }).click();
  await expect(page.locator('.lg-sign')).toHaveCount(0);
  await globe.focus(); await globe.press('Shift+ArrowLeft'); await globe.press('Home');
  await expect(trail).toHaveAttribute('data-destination', 'national-service');
});

test('globe keeps its pose through native section scrolling and fits both framing states', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const globe = page.locator('.lg-canvas');
  await globe.focus(); await globe.press('ArrowRight');
  await expect(globe).toHaveAttribute('data-rotation', '0.1800,-0.0900');
  const pose = await globe.getAttribute('data-view-rotation');
  const bounds = await globe.getAttribute('data-globe-bounds');
  for (const direction of [-1, 1]) {
    await page.evaluate(direction => {
      const top = document.querySelector('#leadership')!.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + direction * innerHeight * .39, behavior: 'instant' });
    }, direction);
    await page.waitForTimeout(250);
    await expect(globe).toHaveAttribute('data-view-rotation', pose!);
    await expect(globe).toHaveAttribute('data-globe-bounds', bounds!);
  }
  await expect(page.getByRole('button', { name: 'Reset globe', exact: true })).toHaveCount(0);
  for (const size of [{ width: 320, height: 640 }, { width: 375, height: 812 }, { width: 768, height: 900 }, { width: 1440, height: 600 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.locator('[data-photo-id="leadership-temasek"]').focus(); await page.keyboard.press('Enter');
    await expect(globe).toHaveAttribute('data-framing', '1.000');
    const [cx, cy, r] = (await globe.getAttribute('data-globe-bounds'))!.split(',').map(Number);
    expect(cy - r * 1.075).toBeGreaterThanOrEqual(-1);
    expect(cy + r * 1.075).toBeLessThanOrEqual(size.height + 1);
    if (size.width < 600) expect((size.width - cx + r) / (2 * r)).toBeGreaterThanOrEqual(.399);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
    await page.keyboard.press('Escape'); await expect(globe).toHaveAttribute('data-framing', '0.000');
  }
});

test('every photograph remains keyboard reachable, rapid selections settle and storage is untouched', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => { localStorage.setItem('globe-marker', 'keep'); sessionStorage.setItem('globe-marker', 'keep'); });
  await expect(page.locator('[data-photo-id]')).toHaveCount(leadershipPhotos.length);
  for (const { id, image, title, aspectRatio, takenOn } of leadershipPhotos) {
    const photo = page.locator(`[data-photo-id="${id}"]`); await photo.focus(); await photo.press('Enter');
    await expect(page.locator('.lg-sign')).toContainText(title);
    await expect(page.locator('.lg-print-hit')).toHaveCSS('user-select', 'none');
    const date = page.locator('.lg-comment time');
    if (takenOn) {
      await expect(date).toHaveAttribute('datetime', takenOn);
      await expect(date).not.toHaveAttribute('title');
    } else await expect(date).toHaveCount(0);
    if (image) {
      const thumbnail = photo.locator('img');
      const url = await thumbnail.evaluate(img => img.src);
      const response = await page.request.get(url);
      expect(response.ok()).toBeTruthy();
      const file = await readFile('src/assets/leadership/' + image);
      expect((await response.body()).equals(file), image).toBe(true);
      const ratio = await thumbnail.evaluate(async img => {
        await img.decode();
        return img.naturalWidth / img.naturalHeight;
      });
      expect(ratio).toBeCloseTo(aspectRatio, 2);
    }
    await page.keyboard.press('Escape'); await expect(photo).toBeFocused();
  }
  expect(await page.evaluate(() => [localStorage.getItem('globe-marker'), sessionStorage.getItem('globe-marker')])).toEqual(['keep', 'keep']);
});

test('globe aircraft accelerates, cruises, brakes and lands without longitude-based hiding', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Full flight lifecycle is shared; mobile rendering/access is covered separately.');
  test.setTimeout(150000);
  const globe = page.locator('.lg-canvas');
  await expect.poll(async () => Number(await globe.getAttribute('data-flight-speed')), { timeout: 30000 }).toBeGreaterThan(.0002);
  const flight = await globe.evaluate(async el => {
    const node = el as HTMLElement;
    const samples: { speed: number; altitude: number; progress: number; phase: string; destination: string; position: string }[] = [];
    const start = performance.now();
    while (performance.now() - start < 115000) {
      samples.push({ speed: Number(node.dataset.flightSpeed), altitude: Number(node.dataset.flightAltitude), progress: Number(node.dataset.flightProgress), phase: node.dataset.flight!, destination: node.dataset.flightDestination!, position: node.dataset.flightPosition! });
      if (samples.some(s => s.phase === 'landing') && node.dataset.flight === 'parked') break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return samples;
  });
  const peak = Math.max(...flight.map(s => s.speed));
  expect(peak).toBeGreaterThan(flight[0].speed * 2);
  expect(Math.max(...flight.map(s => s.altitude))).toBeGreaterThan(.18);
  expect(flight.some(s => s.phase === 'cruise')).toBeTruthy();
  expect(flight.some(s => s.phase === 'landing')).toBeTruthy();
  expect(flight.at(-1)!.phase).toBe('parked');
  expect(flight.at(-1)!.altitude).toBeLessThan(.001);
  expect(flight.at(-1)!.speed).toBeLessThan(.001);
  expect(new Set(flight.map(s => s.destination)).size).toBe(1);
  expect(new Set(flight.map(s => s.position)).size).toBeGreaterThan(50);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(globe).toHaveAttribute('data-flight', 'parked');
  const stopped = await globe.getAttribute('data-flight-position'); await page.waitForTimeout(300);
  await expect(globe).toHaveAttribute('data-flight-position', stopped!);
});

test('pole dragging resists overshoot and settles upright at both ends', async ({ page, isMobile }) => {
  const globe = page.locator('.lg-canvas'), b = (await globe.boundingBox())!;
  const x = b.x + b.width * .83, y = b.y + b.height * .5;
  const touch = isMobile ? await page.context().newCDPSession(page) : null;
  for (const direction of [1, -1]) {
    await globe.focus(); await globe.press('Home');
    if (touch) {
      const startY = b.y + b.height * (direction > 0 ? .10 : .90);
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: startY }] });
      for (let step = 1; step <= 6; step++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: startY + direction * b.height * .85 * step / 6 }] });
    } else {
      await page.mouse.move(x, y); await page.mouse.down();
      await globe.dispatchEvent('pointermove', { pointerId: 1, isPrimary: true, clientX: x, clientY: y + direction * b.height * 3, buttons: 1 });
    }
    await expect.poll(async () => direction * Number((await globe.getAttribute('data-rotation'))!.split(',')[1])).toBeGreaterThan(1.50);
    const held = Number((await globe.getAttribute('data-view-rotation'))!.split(',')[1]);
    expect(Math.abs(held)).toBeLessThanOrEqual(Math.PI / 2 + .0001);
    if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    else await page.mouse.up();
    await expect.poll(async () => Math.abs(Number((await globe.getAttribute('data-rotation'))!.split(',')[1]))).toBeLessThan(1.452);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await globe.focus(); for (let i = 0; i < 20; i++) await globe.press('Shift+ArrowDown');
  expect(Math.abs(Number((await globe.getAttribute('data-view-rotation'))!.split(',')[1]))).toBeLessThan(Math.PI / 2);
  await touch?.detach();
});

test('reduced motion and resizing preserve inspection and ordinary section exits', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const globe = page.locator('.lg-canvas'); await globe.focus(); await globe.press('ArrowDown');
  await expect(globe).toHaveAttribute('data-rotation', '0.0000,0.0900');
  await page.locator('[data-photo-id="leadership-temasek-photobooth"]').focus(); await page.keyboard.press('Enter');
  await expect(globe).toHaveAttribute('data-framing', '1.000');
  await page.setViewportSize({ width: 768, height: 900 }); await page.waitForTimeout(200);
  await expect(globe).toHaveAttribute('data-state', 'active'); await expect(page.locator('.lg-sign')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(768);
  await page.keyboard.press('Escape');
  const contact = page.getByRole('button', { name: 'Section 6 of 6:' }); await contact.focus(); await contact.press('Enter');
  await expect.poll(() => page.locator('#contact').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
});

test('failed images retain descriptions and unavailable WebGL retains every photograph', async ({ page }) => {
  const photo = page.locator('[data-photo-id="leadership-temasek"]');
  const imageURL = await photo.locator('img').evaluate(img => img.src);
  await page.route(imageURL, route => route.abort());
  // Make the early selection deterministic even on a fast local connection.
  let releaseScene!: () => void;
  const loaded = new Promise<void>(resolve => { releaseScene = resolve; });
  await page.route(/\/leadershipGlobeScene[.-]/, async route => {
    await loaded;
    await route.continue();
  }, { times: 1 });
  try {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#leadership').scrollIntoViewIfNeeded();
    await photo.focus(); await expect(photo).toContainText('Image unavailable');
    await photo.press('Enter');
    await expect(photo).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.lg-loading')).toBeAttached();
  } finally {
    releaseScene();
  }
  await expect(page.locator('.lg-sign')).toContainText(leadershipPhotos[0].description);
  await page.keyboard.press('Escape');
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof original>) {
      return args[0].includes('webgl') ? null : original.apply(this, args);
    } as typeof original;
  });
  await page.reload(); await page.locator('#leadership').scrollIntoViewIfNeeded();
  await expect(page.locator('.lg-browser')).toContainText('The 3D globe is unavailable');
  await expect(page.locator('[data-photo-id]')).toHaveCount(leadershipPhotos.length);
  await photo.click(); await expect(page.locator('.lg-sign')).toContainText(leadershipPhotos[0].title);
  await expect(page.locator('.lg-sign-image')).toHaveCSS('user-select', 'none');
  await expect(page.locator('.lg-sign .lg-empty-print')).toContainText('Image unavailable');
});

test('touch drag rotates both axes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Touch project only.');
  const globe = page.locator('.lg-canvas'), b = (await globe.boundingBox())!;
  const old = await globe.getAttribute('data-rotation');
  const client = await page.context().newCDPSession(page), x = Math.round(b.x + b.width * .8), y = Math.round(b.y + b.height * .5);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let step = 1; step <= 6; step++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - step * 10, y: y + step * 7 }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(globe).not.toHaveAttribute('data-rotation', old!); await expect(page.locator('.lg-sign')).toHaveCount(0); await client.detach();
});

test('plane takes the shorter wrapped route, spools up and lands, and splits across the seam', async ({ page }) => {
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const trail = page.locator('.lg-trail'), globe = page.locator('.lg-canvas');
  await page.getByRole('button', { name: 'Catholic High', exact: true }).click(); await page.clock.runFor(80);
  await expect(trail).toHaveAttribute('data-travel', 'backward');
  const samples: { p: number; v: number; altitude: number; split: boolean }[] = [];
  const wait = Number(await globe.getAttribute('data-flight-wait'));
  await page.clock.fastForward(wait * 1000 + 20); await page.clock.runFor(80);
  const duration = Number(await globe.getAttribute('data-flight-duration'));
  for (let i = 0; i < 26; i++) {
    samples.push(await trail.evaluate(el => ({ p: Number((el as HTMLElement).dataset.progress), v: Math.abs(Number((el as HTMLElement).dataset.speed)), altitude: Number((el as HTMLElement).dataset.altitude), split: getComputedStyle(el.querySelector('.lg-plane-copy')!).visibility === 'visible' })));
    await page.clock.fastForward(duration * 1000 / 25); await page.clock.runFor(40);
  }
  const peak = Math.max(...samples.map(s => s.v));
  expect(peak).toBeLessThanOrEqual(125); expect(peak).toBeGreaterThan(samples[0].v * 1.5);
  expect(Math.max(...samples.map(s => s.altitude))).toBeGreaterThan(.3);
  expect(samples.at(-1)!.v).toBeLessThan(peak * .1);
  expect(samples.some(s => s.split && (s.p < .03 || s.p > .97))).toBeTruthy();
  expect(samples.some((s, i) => i > 0 && s.p - samples[i - 1].p > .8)).toBeTruthy();
  await expect(trail).toHaveAttribute('data-destination', 'catholic-high');
  await expect(trail).toHaveAttribute('data-flying', 'false');
  await expect(trail).toHaveAttribute('data-altitude', '0.0000');
  const copyPixels = await page.locator('.lg-plane-copy .lg-plane-body canvas').evaluate((el: HTMLCanvasElement) => el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data.some((value, i) => i % 4 === 3 && value > 0));
  expect(copyPixels).toBeTruthy();
  await page.getByRole('button', { name: 'Temasek Hall', exact: true }).click(); await page.clock.runFor(80);
  await expect(trail).toHaveAttribute('data-travel', 'forward');
  const nextWait = Number(await globe.getAttribute('data-flight-wait')), nextDuration = Number(await globe.getAttribute('data-flight-duration'));
  await page.clock.fastForward((nextWait + nextDuration) * 1000 + 100); await page.clock.runFor(80);
  await expect(trail).toHaveAttribute('data-destination', 'temasek');
  await expect(trail).toHaveAttribute('data-flying', 'false');
});

test('trail scales in both dimensions with on-path stations and clear unboxed labels', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sizes: [number, number][] = [[390, 844], [768, 900], [1440, 1000], [1440, 600]];
  const dimensions: number[][] = [], headings: number[] = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height }); await page.locator('#leadership').scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('.lg-trail').evaluate(el => el.clientHeight)).toBe(height / 2);
    const geometry = await page.locator('.lg-trail').evaluate(el => {
      const route = el.querySelector<SVGPathElement>('.lg-route')!, length = route.getTotalLength(), box = el.getBoundingClientRect();
      const labels = [...el.querySelectorAll<HTMLElement>('.lg-station-label')].map(label => label.getBoundingClientRect());
      const points = Array.from({ length: 1001 }, (_, i) => route.getPointAtLength(length * i / 1000));
      const collisions = points.filter(p => labels.some(b => p.x + box.left > b.left - 3 && p.x + box.left < b.right + 3 && p.y + box.top > b.top - 3 && p.y + box.top < b.bottom + 3)).length;
      const stationErrors = [...el.querySelectorAll<SVGCircleElement>('.lg-station-ring')].map(dot => Math.min(...points.map(p => Math.hypot(p.x - dot.cx.baseVal.value, p.y - dot.cy.baseVal.value))));
      const [cx, , radius] = document.querySelector<HTMLElement>('.lg-canvas')!.dataset.globeBounds!.split(',').map(Number);
      return { left: box.left, width: box.width, height: box.height, collisions, stationErrors,
        globeLeft: cx - radius * 1.12, labelRight: Math.max(...labels.map(b => b.right)),
        heading: (() => { const m = new DOMMatrix(getComputedStyle(el.querySelector('.lg-plane-body')!).transform); return Math.atan2(m.b, m.a) * 180 / Math.PI; })(),
        backgrounds: [...el.querySelectorAll('.lg-station-label')].map(label => getComputedStyle(label).backgroundColor),
        overflow: document.documentElement.scrollWidth > innerWidth };
    });
    expect(geometry.left).toBe(0); expect(geometry.collisions).toBe(0);
    expect(geometry.globeLeft).toBeGreaterThanOrEqual(width * (width < 600 ? .4 : .3) - 1);
    expect(geometry.globeLeft).toBeGreaterThanOrEqual(geometry.labelRight + 12);
    expect(Math.max(...geometry.stationErrors)).toBeLessThan(1);
    expect(geometry.backgrounds.every(color => color === 'rgba(0, 0, 0, 0)')).toBeTruthy();
    expect(geometry.overflow).toBeFalsy(); dimensions.push([geometry.width, geometry.height]); headings.push(geometry.heading);
  }
  expect(dimensions[2][0]).toBeGreaterThan(dimensions[1][0]);
  expect(dimensions[2][1]).toBeGreaterThan(dimensions[3][1]);
  expect(dimensions[2][0]).toBeGreaterThan(dimensions[3][0]);
  expect(headings.every(angle => Math.abs(((angle - headings[0] + 540) % 360) - 180) < 15)).toBeTruthy();
});

test('retargeting and globe reset during flight preserve the latest explicit destination', async ({ page }) => {
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const trail = page.locator('.lg-trail');
  await page.getByRole('button', { name: 'Catholic High', exact: true }).click(); await page.clock.runFor(220);
  await page.getByRole('button', { name: 'National Service', exact: true }).click(); await page.clock.runFor(120);
  await page.locator('.lg-canvas').focus(); await page.keyboard.press('Home');
  await expect(trail).toHaveAttribute('data-destination', 'national-service');
  const globe = page.locator('.lg-canvas');
  await page.clock.fastForward((Number(await globe.getAttribute('data-flight-wait')) + Number(await globe.getAttribute('data-flight-duration'))) * 1000 + 100); await page.clock.runFor(80);
  await expect(trail).toHaveAttribute('data-flying', 'false');
  await expect(trail.locator('button[aria-pressed=true]')).toHaveCount(0);
});

test('plane artwork persists after compositing, leaving the section and resizing', async ({ page }) => {
  await expect(page.locator('.lg-aircraft')).toHaveAttribute('data-plane-ready', 'true');
  await page.waitForTimeout(600);
  async function visiblePixels() {
    return page.locator('.lg-plane canvas').evaluateAll(canvases => canvases.map(node => {
      const canvas = node as HTMLCanvasElement, ctx = canvas.getContext('2d')!;
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data.filter((value, i) => i % 4 === 3 && value > 0).length;
    }));
  }
  expect((await visiblePixels()).every(pixels => pixels > 200)).toBeTruthy();
  await page.locator('#contact').scrollIntoViewIfNeeded(); await page.waitForTimeout(250);
  await page.locator('#leadership').scrollIntoViewIfNeeded(); await page.setViewportSize({ width: 768, height: 900 });
  await page.waitForTimeout(250);
  expect((await visiblePixels()).every(pixels => pixels > 200)).toBeTruthy();
  await expect(page.locator('.lg-plane:not(.lg-plane-copy) .lg-plane-body canvas')).toBeVisible();
});

test('stations start unselected, enlarge on click and clear outside with animated emphasis', async ({ page }) => {
  const trail = page.locator('.lg-trail'), station = trail.getByRole('button', { name: 'National Service', exact: true });
  const label = station.locator('.lg-station-label');
  await expect(trail.locator('button[aria-pressed=true]')).toHaveCount(0);
  expect(await label.evaluate(el => getComputedStyle(el).opacity)).toBe('0.75');
  await station.click(); await expect(station).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => label.evaluate(el => Number(getComputedStyle(el).opacity))).toBe(1);
  const emphasis = await label.evaluate(el => ({ style: getComputedStyle(el).fontStyle, scale: new DOMMatrix(getComputedStyle(el).transform).a }));
  expect(emphasis.style).toBe('normal'); expect(emphasis.scale).toBeCloseTo(1.1, 2);
  await expect.poll(() => trail.locator('.is-current .lg-station-ring').evaluate(el => parseFloat(getComputedStyle(el).r))).toBe(8);
  await page.getByRole('group', { name: 'Rotatable leadership globe' }).focus();
  await expect(trail.locator('button[aria-pressed=true]')).toHaveCount(0);
  await expect.poll(() => label.evaluate(el => Number(getComputedStyle(el).opacity))).toBe(.75);
  await station.click(); await page.mouse.click(20, 220);
  await expect(trail.locator('button[aria-pressed=true]')).toHaveCount(0);
});

test('hover underline draws and retracts from the left', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse hover only.');
  const section = page.getByRole('button', { name: 'Section 6 of 7:' });
  await section.focus(); await section.press('Enter');
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.sectionNavigation)).toBe('false');
  const station = page.getByRole('button', { name: 'Eunoia JC', exact: true }), label = station.locator('.lg-station-label');
  const underline = () => label.evaluate(el => {
    const css = getComputedStyle(el, '::after');
    return { scale: new DOMMatrix(css.transform).a, origin: parseFloat(css.transformOrigin), width: parseFloat(css.width) };
  });
  await page.mouse.move(1000, 50); expect((await underline()).scale).toBe(0);
  await station.hover();
  await expect.poll(async () => (await underline()).scale).toBe(1);
  expect((await underline()).origin).toBe(0);
  await page.mouse.move(1000, 50);
  await expect.poll(async () => (await underline()).scale).toBe(0);
  const leaving = await underline(); expect(leaving.origin).toBe(0);
});
