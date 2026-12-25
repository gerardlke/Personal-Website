import { test, expect } from '@playwright/test';
import { cruiseRate, flightDuration, groundStop, landingAltitude, landingDistance, landingStart, previousLandingDistance, sampleJourney } from '../src/leadershipJourney';
import { Quaternion, Vector3 } from 'three';
import { createFlightPath } from '../src/leadershipFlightPath';
import { leadershipSun } from '../src/leadershipSun';

test('departure retains its forward tangent even when the destination is behind it', () => {
  const start = new Vector3(0, 0, 1), nose = new Vector3(0, 1, 0), end = new Vector3(0, -1, 0);
  const path = createFlightPath(start, end, nose);
  const step = path.at(.001, new Vector3()).sub(start).normalize();
  expect(step.dot(nose)).toBeGreaterThan(.99);
  expect(path.at(1, new Vector3()).distanceTo(end)).toBeLessThan(1e-8);
  for (let i = 0; i <= 100; i++) expect(path.at(i / 100, new Vector3()).length()).toBeCloseTo(1, 8);
  const sample = sampleJourney(1.15, 40);
  expect(sample.distance).toBeGreaterThan(0);
  expect(sample.altitude).toBeGreaterThan(0);
  expect(sample.altitude * .19 / (sample.distance * path.length)).toBeLessThan(.6);
});

test('local sunlight completes a daily orbit with noon overhead', () => {
  const at = (hours: number, day = 11) => leadershipSun(new Date(2026, 11, day, hours));
  expect(at(12).x).toBeCloseTo(0); expect(at(12).y).toBeCloseTo(1);
  expect(at(6).x).toBeCloseTo(-1); expect(at(18).x).toBeCloseTo(1);
  expect(at(0).y).toBeCloseTo(-1); expect(at(9, 12)).toEqual(at(9));
});

test('responsive takeoff retains cruise timing and doubled approach distance', () => {
  const base = 48, duration = flightDuration(base);
  expect(cruiseRate(.4)).toBeCloseTo(1.2 * 3, 10);
  expect(cruiseRate(.1)).toBe(2); expect(cruiseRate(.9)).toBe(2);
  expect(duration).toBeLessThan(base / 2); expect(duration).toBeGreaterThan(base / 4.5);
  let lo = 0, hi = duration;
  for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (sampleJourney(mid, base).progress < landingStart) lo = mid; else hi = mid; }
  const approach = sampleJourney((lo + hi) / 2, base);
  expect(1 - approach.distance).toBeCloseTo(previousLandingDistance * 2, 8);
  expect(1 - approach.distance).toBeCloseTo(landingDistance, 8);
  const samples = Array.from({ length: 1001 }, (_, i) => sampleJourney(duration * i / 1000, base));
  expect(samples[0].speed).toBe(0); expect(samples.at(-1)!.speed).toBeCloseTo(0, 10);
  expect(samples[0].altitude).toBe(0); expect(samples.at(-1)!.altitude).toBeCloseTo(0, 10);
  expect(samples.every((s, i) => i === 0 || s.distance >= samples[i - 1].distance)).toBeTruthy();
  const landing = samples.filter(s => s.phase === 'landing');
  expect(landing.length).toBeGreaterThan(200);
  expect(landing[0].altitude).toBeLessThan(.13);
  expect(landing.every((s, i) => i === 0 || s.altitude <= landing[i - 1].altitude)).toBeTruthy();
  expect(landingAltitude(.01)).toBeLessThan(.001);
  expect(landingAltitude(1)).toBe(1); expect(landingAltitude(0)).toBeCloseTo(0, 10);
  expect(landing.every((s, i) => i === 0 || s.speed <= landing[i - 1].speed)).toBeTruthy();
  expect(groundStop(0)).toBe(10); expect(groundStop(1)).toBe(20); expect(groundStop(.5)).toBe(15);
});

async function advance(page: import('@playwright/test').Page, ms: number) {
  await page.clock.fastForward(Math.max(0, ms)); await page.clock.runFor(80);
}
async function synchronized(page: import('@playwright/test').Page) {
  await expect.poll(() => page.evaluate(() => {
    const g = document.querySelector<HTMLElement>('.lg-canvas')!.dataset, t = document.querySelector<HTMLElement>('.lg-trail')!.dataset;
    return g.flightSequence === t.flightSequence && g.flightDestination === t.destination && g.flight === t.flightPhase && Math.abs(Number(g.flightElapsed) - Number(t.flightElapsed)) < .001 && g.flightDuration === t.flightDuration;
  })).toBeTruthy();
}

test.describe('linked aircraft', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install(); await page.goto('/');
    await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect.poll(async () => {
      await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
      return page.locator('.lg-canvas').getAttribute('data-flight-duration');
    }, { timeout: 60000 }).toMatch(/\d/);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.room-placeholder')).toHaveCount(0);
    await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 5000));
    const initialWait = Number(await page.locator('.lg-canvas').getAttribute('data-flight-wait'));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(async () => {
      await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
      await page.clock.runFor(100);
      return Number(await page.locator('.lg-canvas').getAttribute('data-flight-wait'));
    }).toBeLessThan(initialWait);
  });

  test('automatic trips share their destination, hold 10–20s, and land on the same clock', async ({ page }) => {
    const globe = page.locator('.lg-canvas'), trail = page.locator('.lg-trail');
    const stop = Number(await globe.getAttribute('data-flight-ground-duration'));
    expect(stop).toBeGreaterThanOrEqual(10); expect(stop).toBeLessThanOrEqual(20);
    expect(Number(await globe.getAttribute('data-flight-scale'))).toBeCloseTo(.058 * 1.5 * 1.6, 10);
    expect((await globe.getAttribute('data-flight-landings'))!.split(',')).toHaveLength(4);
    const origin = await globe.getAttribute('data-flight-destination');
    const remaining = Number(await globe.getAttribute('data-flight-wait'));
    await advance(page, remaining * 1000 + 400);
    await expect(globe).toHaveAttribute('data-flight', 'takeoff');
    await synchronized(page);
    await expect(trail).toHaveAttribute('data-flying', 'true');
    expect(await globe.getAttribute('data-flight-destination')).not.toBe(origin);
    const duration = Number(await globe.getAttribute('data-flight-duration'));
    await advance(page, duration * .45 * 1000);
    await expect(globe).toHaveAttribute('data-flight', 'cruise'); await synchronized(page);
    expect(Number(await trail.getAttribute('data-altitude'))).toBeGreaterThan(0);
    expect(Number(await trail.getAttribute('data-altitude'))).toBeLessThanOrEqual(1);
    const poses: { position: number[]; heading: number[] }[] = [];
    for (let i = 0; i < 12; i++) {
      await page.clock.runFor(40);
      poses.push(await globe.evaluate(el => {
        const data = (el as HTMLElement).dataset;
        return { position: data.flightPosition!.split(',').map(Number), heading: data.flightHeading!.split(',').map(Number) };
      }));
    }
    for (let i = 1; i < poses.length - 1; i++) {
      const position = new Vector3(...poses[i].position as [number, number, number]);
      const radial = position.clone().normalize();
      const movement = new Vector3(...poses[i + 1].position as [number, number, number]).sub(new Vector3(...poses[i - 1].position as [number, number, number]));
      movement.addScaledVector(radial, -movement.dot(radial)).normalize();
      const q = poses[i].heading;
      const nose = new Vector3(0, 1, 0).applyQuaternion(new Quaternion(q[0], q[1], q[2], q[3]));
      nose.addScaledVector(radial, -nose.dot(radial)).normalize();
      expect(nose.dot(movement)).toBeGreaterThan(.995);
    }
    const elapsed = Number(await globe.getAttribute('data-flight-elapsed'));
    await advance(page, (duration * .9 - elapsed) * 1000);
    await expect(globe).toHaveAttribute('data-flight', 'landing'); await synchronized(page);
    const current = Number(await globe.getAttribute('data-flight-elapsed'));
    await advance(page, (duration - current) * 1000 + 30);
    await expect(globe).toHaveAttribute('data-flight', 'parked'); await synchronized(page);
    await expect(trail).toHaveAttribute('data-flying', 'false');
    await expect(trail).toHaveAttribute('data-altitude', '0.0000');
    const nextWait = Number(await globe.getAttribute('data-flight-wait'));
    expect(nextWait).toBeGreaterThan(9.8); expect(nextWait).toBeLessThanOrEqual(20);
  });

  test('station requests depart during camera rotation and reroute both aircraft in midair', async ({ page }) => {
    const globe = page.locator('.lg-canvas'), trail = page.locator('.lg-trail');
    const parked = await globe.getAttribute('data-flight-position');
    await page.getByRole('button', { name: 'Catholic High', exact: true }).click(); await page.clock.runFor(80);
    await synchronized(page); await expect(globe).toHaveAttribute('data-flight', 'takeoff');
    await expect(globe).toHaveAttribute('data-flight-wait', '0.00000');
    await page.clock.runFor(1100);
    expect(await globe.getAttribute('data-flight-position')).not.toBe(parked);
    expect(Number(await globe.getAttribute('data-flight-altitude'))).toBeGreaterThan(.03);
    await expect(trail).toHaveAttribute('data-flying', 'true'); await synchronized(page);
    const before = (await globe.getAttribute('data-flight-heading'))!.split(',').map(Number);
    await page.getByRole('button', { name: 'National Service', exact: true }).click(); await page.clock.runFor(80);
    const after = (await globe.getAttribute('data-flight-heading'))!.split(',').map(Number);
    expect(2 * Math.acos(Math.min(1, Math.abs(before.reduce((sum, n, i) => sum + n * after[i], 0))))).toBeLessThan(.3);
    await synchronized(page); await expect(globe).toHaveAttribute('data-flight-destination', 'national-service');
    expect(Number(await globe.getAttribute('data-flight-altitude'))).toBeGreaterThan(0);
    await page.setViewportSize({ width: 768, height: 900 }); await page.clock.runFor(120);
    await synchronized(page); await expect(trail).toHaveAttribute('data-destination', 'national-service');
    const duration = Number(await globe.getAttribute('data-flight-duration'));
    await advance(page, duration * 1000 + 100);
    await synchronized(page); await expect(globe).toHaveAttribute('data-flight', 'parked');
    await expect(trail).toHaveAttribute('data-flying', 'false');
  });

  test('station lock survives landing, idle time and taps, and a small spin releases both planes', async ({ page, isMobile }) => {
    const globe = page.locator('.lg-canvas'), trail = page.locator('.lg-trail');
    await page.getByRole('button', { name: 'National Service', exact: true }).click(); await page.clock.runFor(80);
    await expect(globe).toHaveAttribute('data-flight-locked', 'true');
    await advance(page, (Number(await globe.getAttribute('data-flight-wait')) + Number(await globe.getAttribute('data-flight-duration'))) * 1000 + 100);
    await synchronized(page); await expect(globe).toHaveAttribute('data-flight', 'parked');
    const landed = await globe.getAttribute('data-flight-position');
    await advance(page, 60000);
    await expect(globe).toHaveAttribute('data-flight-position', landed!);
    await expect(trail).toHaveAttribute('data-destination', 'national-service');
    // Focus, programmatic resize, Home and a no-motion pointer gesture are not exploration.
    await globe.focus(); await globe.press('Home'); await page.clock.runFor(80);
    const box = (await globe.boundingBox())!;
    await page.mouse.click(box.x + box.width * .8, box.y + box.height * .93);
    await page.clock.runFor(80); await expect(globe).toHaveAttribute('data-flight-locked', 'true');
    // Use real touch on mobile, and native pointer events on desktop.
    const x = box.x + box.width * .8, y = box.y + box.height * .5;
    if (isMobile) {
      const client = await page.context().newCDPSession(page);
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 24, y }] });
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await client.detach();
    } else {
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 24, y); await page.mouse.up();
    }
    await page.clock.runFor(120); await expect(globe).toHaveAttribute('data-flight-locked', 'false');
    await expect(trail).toHaveAttribute('data-flight-locked', 'false');
    await advance(page, 1000); await expect(trail).toHaveAttribute('data-flying', 'true');
    expect(await globe.getAttribute('data-flight-destination')).not.toBe('national-service');
    await synchronized(page);
  });

  test('an arrow-key rotation releases a station lock under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Catholic High', exact: true }).click(); await page.clock.runFor(80);
    const globe = page.locator('.lg-canvas');
    await expect(globe).toHaveAttribute('data-flight-locked', 'true');
    await globe.focus(); await globe.press('ArrowRight'); await page.clock.runFor(80);
    await expect(globe).toHaveAttribute('data-flight-locked', 'false');
    await expect(globe).toHaveAttribute('data-flight', 'parked');
  });

  test('offscreen pauses both journeys and reduced motion lands both directly', async ({ page }) => {
    const globe = page.locator('.lg-canvas');
    await page.getByRole('button', { name: 'Eunoia JC', exact: true }).click(); await page.clock.runFor(80);
    await advance(page, Number(await globe.getAttribute('data-flight-wait')) * 1000 + 2500);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.clock.runFor(120);
    const elapsed = await globe.getAttribute('data-flight-elapsed');
    await advance(page, 30000); await expect(globe).toHaveAttribute('data-flight-elapsed', elapsed!);
    await page.locator('#leadership').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' })); await page.clock.runFor(100);
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.clock.runFor(100);
    await synchronized(page); await expect(globe).toHaveAttribute('data-flight', 'parked');
    await expect(page.locator('.lg-trail')).toHaveAttribute('data-altitude', '0.0000');
    await expect(globe).toHaveAttribute('data-flight-destination', 'eunoia');
  });

  test('context loss stops the shared clock and preserves the photo browser', async ({ page }) => {
    const globe = page.locator('.lg-canvas');
    await advance(page, Number(await globe.getAttribute('data-flight-wait')) * 1000 + 2500);
    const supported = await page.locator('.lg-canvas canvas').evaluate((canvas: HTMLCanvasElement) => {
      const loss = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context');
      if (!loss) return false;
      loss.loseContext(); return true;
    });
    test.skip(!supported, 'Context-loss extension unavailable.');
    await expect(page.locator('.lg-browser')).toContainText('The 3D globe is unavailable');
    await page.clock.runFor(100);
    await expect(page.locator('.lg-trail')).toHaveAttribute('data-linked', 'false');
    await expect(page.locator('.lg-trail')).toBeHidden();
    const elapsed = await globe.getAttribute('data-flight-elapsed');
    await advance(page, 30000); await expect(globe).toHaveAttribute('data-flight-elapsed', elapsed!);
    await page.locator('[data-photo-id="shared-moment"]').click(); await page.clock.runFor(2000);
    await expect(page.locator('.lg-sign')).toContainText('A shared moment');

  });

});
