import { expect, test } from '@playwright/test';

test('toy plane preserves contacts, width sizing and resting positions through scroll and resize', async ({ page }) => {
  test.setTimeout(60000);
  // Inspect the real solver without adding a production debugging API.
  await page.route('**/src/ContactFinale.tsx*', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace('engine.gravity.y = 1.65;', 'engine.gravity.y = 1.65; window.__contactTest = { engine, Body, Engine, Sleeping, Query };');
    await route.fulfill({ response, body });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#contact .contact-card').waitFor();
  await page.waitForTimeout(1000);
  await page.evaluate(() => { document.documentElement.dataset.sectionNavigation = 'true'; scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); });
  await expect(page.locator('.contact-landing')).toHaveAttribute('data-settled', 'true', { timeout: 20000 });
  const initial = await page.evaluate(async () => {
    const { contactToySize, contactToyCount } = await import('/src/contactToyLayout.ts');
    const { engine } = (window as any).__contactTest;
    const bodies = engine.world.bodies.filter((body: any) => !body.isStatic);
    return { count: bodies.length, expectedCount: contactToyCount(innerHeight), maxCount: contactToyCount(2000), baseSize: contactToySize(innerWidth),
      sizes: [contactToySize(320), contactToySize(375), contactToySize(1440), contactToySize(2000)],
      onePlane: bodies.every((body: any) => body.parts.length === 1 && body.collisionFilter.category === 1 && body.collisionFilter.mask === 1),
      poses: bodies.map((body: any) => ({ x: body.position.x, y: body.position.y, area: body.area })),
      top: document.querySelector('.contact-finale')!.getBoundingClientRect().top, scroll: scrollY };
  });
  expect(initial.count).toBe(initial.expectedCount); expect(initial.maxCount).toBe(128);
  expect(initial.sizes[0]).toBeCloseTo(12 * .8); expect(initial.sizes[1]).toBeCloseTo(16.75 * .8);
  expect(initial.sizes[2]).toBe(49.5); expect(initial.sizes[3]).toBe(49.5); expect(initial.onePlane).toBe(true);
  await page.evaluate(() => scrollBy({ top: -120, behavior: 'instant' }));
  await page.waitForTimeout(400);
  const scrolled = await page.evaluate(() => {
    const bodies = (window as any).__contactTest.engine.world.bodies.filter((body: any) => !body.isStatic);
    return { poses: bodies.map((body: any) => ({ x: body.position.x, y: body.position.y, area: body.area })),
      top: document.querySelector('.contact-finale')!.getBoundingClientRect().top, scroll: scrollY };
  });
  expect(scrolled.poses).toEqual(initial.poses);
  expect(Math.abs(scrolled.top - initial.top + scrolled.scroll - initial.scroll)).toBeLessThan(1);
  const viewport = page.viewportSize()!;
  await page.setViewportSize({ width: viewport.width, height: viewport.height - 140 });
  await page.waitForTimeout(700);
  const areas = await page.evaluate(() => (window as any).__contactTest.engine.world.bodies.filter((body: any) => !body.isStatic).map((body: any) => body.area));
  expect(areas).toEqual(initial.poses.map(body => body.area));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const rest = await page.evaluate(() => (window as any).__contactTest.engine.world.bodies.filter((body: any) => !body.isStatic).map((body: any) => ({ x: body.position.x, y: body.position.y, asleep: body.isSleeping })));
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => (window as any).__contactTest.engine.world.bodies.filter((body: any) => !body.isStatic).map((body: any) => ({ x: body.position.x, y: body.position.y, asleep: body.isSleeping })))).toEqual(rest);
  const narrower = Math.max(320, viewport.width - 200);
  await page.setViewportSize({ width: narrower, height: viewport.height - 140 });
  await page.waitForTimeout(100);
  const shrinking = await page.evaluate(async () => {
    const { contactToySize } = await import('/src/contactToyLayout.ts');
    return { area: (window as any).__contactTest.engine.world.bodies.find((body: any) => !body.isStatic).area, size: contactToySize(innerWidth) };
  });
  const expectedArea = initial.poses[0].area * (shrinking.size / initial.baseSize) ** 2;
  expect(shrinking.area).toBeLessThan(initial.poses[0].area);
  expect(shrinking.area).toBeGreaterThan(expectedArea);
  await expect.poll(() => page.evaluate(() => (window as any).__contactTest.engine.world.bodies.find((body: any) => !body.isStatic).area), { timeout: 5000 }).toBeCloseTo(expectedArea, 1);
  const contacts = await page.evaluate(() => {
    const { engine, Engine, Body, Sleeping, Query } = (window as any).__contactTest;
    const [a, b] = engine.world.bodies.filter((body: any) => !body.isStatic);
    const gravity = engine.gravity.y; engine.gravity.y = 0;
    for (const body of [a, b]) { Body.setPosition(body, { x: 80, y: scrollY + 120 }); Body.setVelocity(body, { x: 0, y: 0 }); Sleeping.set(body, false); }
    const before = Query.collides(a, [b]).length;
    for (let i = 0; i < 60; i++) Engine.update(engine, 1000 / 120);
    const depth = Query.collides(a, [b])[0]?.depth || 0;
    engine.gravity.y = gravity;
    return { before, depth };
  });
  expect(contacts.before).toBe(1); expect(contacts.depth).toBeLessThan(.2);
  const support = await page.evaluate(() => {
    const api = (window as any).__contactTest;
    const card = api.engine.world.bodies.find((body: any) => body.label === 'contact-card');
    const bodies = api.engine.world.bodies.filter((body: any) => !body.isStatic);
    for (const body of bodies) { body.collisionFilter.mask = 0; api.Sleeping.set(body, true); }
    const ball = bodies[0]; ball.collisionFilter.mask = 1;
    api.Body.setAngle(ball, 0);
    const halfHeight = (ball.bounds.max.y - ball.bounds.min.y) / 2;
    api.Body.setPosition(ball, { x: card.position.x, y: card.bounds.min.y - halfHeight - 1 });
    api.Body.setVelocity(ball, { x: 0, y: 0 }); api.Sleeping.set(ball, true);
    return { y: ball.position.y, mask: card.collisionFilter.mask };
  });
  expect(support.mask).toBe(1);
  const card = page.locator('#contact .contact-card');
  await card.focus(); await page.keyboard.press('Enter');
  expect(await page.evaluate(() => (window as any).__contactTest.engine.world.bodies.find((body: any) => body.label === 'contact-card').collisionFilter.mask)).toBe(0);
  await page.waitForTimeout(350);
  expect(await page.evaluate(() => (window as any).__contactTest.engine.world.bodies.find((body: any) => !body.isStatic).position.y)).toBeGreaterThan(support.y + 20);
  await expect(card).toHaveAttribute('data-flipping', 'false');
  await expect.poll(() => page.evaluate(() => (window as any).__contactTest.engine.world.bodies.find((body: any) => body.label === 'contact-card').collisionFilter.mask)).toBe(1);
});
