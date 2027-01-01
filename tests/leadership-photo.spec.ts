import { expect, test } from '@playwright/test';

test('expanded print writes once, remembers a local heart and adapts to resizing', async ({page, isMobile}, info) => {
  test.setTimeout(150000);
  const globe = page.locator('.lg-canvas');
  const card = page.locator('.lg-sign');
  const print = page.getByRole('button', {name:'Close photograph'});
  const checkPlacement = async () => {
    const paper = (await print.boundingBox())!, note = (await card.boundingBox())!;
    const width = page.viewportSize()!.width;
    if (width >= 768) expect(note.x).toBeGreaterThan(paper.x + paper.width);
    else expect(note.y).toBeGreaterThan(paper.y + paper.height);
    const labels = await page.locator('.lg-station-label').evaluateAll(nodes =>
      nodes.map(node => node.getBoundingClientRect().toJSON()));
    expect(labels).toHaveLength(4);
    for (const label of labels) {
      // Include the print's small lateral movement on mouse tilt.
      expect(paper.x).toBeGreaterThan(label.right + 5);
    }
    if (width < 600) {
      const trail = (await page.locator('.lg-trail').boundingBox())!;
      const [x,y,r] = (await globe.getAttribute('data-globe-bounds'))!.split(',').map(Number);
      const center = paper.y + paper.height / 2;
      expect(Math.abs(center - trail.y - trail.height / 2)).toBeLessThan(2);
      expect(Math.abs(center - (await globe.boundingBox())!.y - y)).toBeLessThan(2);
      expect(paper.x + paper.width).toBeLessThan(x - r);
    }
    await expect(print).toBeInViewport({ratio:.99});
  };
  const heart = card.getByRole('button', {name:'Like 10 years together'});
  const section = page.locator('#leadership');
  const capture = async (name: string) => {
    await page.screenshot({path:info.outputPath(name + '.png'), scale:'css'});
  };
  const open = async () => {
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.room-placeholder')).toHaveCount(0);
    await section.evaluate(el => el.scrollIntoView({behavior:'instant'}));
    await expect(globe).toHaveAttribute('data-rotation', /,/, {timeout: 60000});
    await section.evaluate(el => el.scrollIntoView({behavior:'instant'}));
    await page.locator('[data-photo-id="leadership-temasek-friends"]').evaluate((el: HTMLButtonElement) => el.click());
    await expect(globe).toHaveAttribute('data-photo-phase', 'open');
    await expect(card).toBeVisible();
  };
  await page.clock.install();
  await page.goto('/#leadership');
  await open();
  await capture('enter');
  const ink = section.locator('.lg-lettering path');
  // The "10" in "10 years together" should write and rewind with the letters.
  await expect(section.locator('.lg-lettering text')).toHaveCount(0);
  await expect(section.locator('.lg-lettering > g:nth-child(-n+2) > path')).toHaveCount(2);
  await expect(ink.last()).toHaveCSS('stroke-dashoffset', '0px');
  await expect(card).toContainText('0 likes');
  await capture('written');
  await checkPlacement();
  const icon = (await heart.locator('svg').boundingBox())!;
  expect((await heart.locator('small').boundingBox())!.y).toBeGreaterThan(icon.y + icon.height);
  if (!isMobile) {
    const pose = () => page.locator('.lg-ink').evaluate(el => getComputedStyle(el).transform);
    const flat = await pose();
    await print.hover({position:{x:22,y:22}});
    await expect.poll(pose).not.toBe(flat);
    await page.mouse.move(1,1);
    await expect.poll(pose).toBe(flat);
  }
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed','true');
  await expect(card).toContainText('1 like');
  await card.locator('p').click();
  await section.evaluate(el => el.scrollIntoView({behavior:'instant'}));
  // Hold the 96ms exit pose even when a software WebGL frame outlasts the erase.
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
  const reversing = await card.evaluate(async el => {
    const strokes = document.querySelector('#leadership .lg-lettering')!.getAnimations({subtree:true});
    el.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:true }));
    await Promise.resolve();
    return strokes.map(a => {
      const speed = a.playbackRate;
      a.pause();
      a.currentTime = Number(a.effect!.getTiming().duration) + speed * 96;
      return speed;
    });
  });
  await page.clock.fastForward(96);
  await capture('return');
  expect(reversing.length).toBeGreaterThan(10);
  expect(reversing.every(speed => speed < 0)).toBe(true);
  await page.clock.resume();
  await expect(card).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await open();
  await expect(heart).toHaveAttribute('aria-pressed','true');
  await expect(ink.last()).toHaveCSS('stroke-dashoffset', '0px');
  await capture('reduced');
  await heart.click();
  await expect(card).toContainText('0 likes');
  for (const [width, height] of isMobile ? [[375,812],[320,568],[812,375]] : [[640,800],[599,900],[600,1200],[768,900],[880,900],[1280,720],[1440,900],[1920,1080]]) {
    await page.setViewportSize({width,height});
    await section.evaluate(el => el.scrollIntoView({behavior:'instant'}));
    await page.waitForTimeout(600);
    await section.evaluate(el => el.scrollIntoView({behavior:'instant'}));
    await capture('reduced-' + width);
    await checkPlacement();
    if (width === 320 || width === 880 || width >= 1440) {
      const [box, body, title] = await card.evaluate(el => [
        el.getBoundingClientRect().width,
        parseFloat(getComputedStyle(el.querySelector('p')!).fontSize),
        parseFloat(getComputedStyle(el.querySelector('h3')!).fontSize),
      ]);
      const scale = width === 320 ? 1 : width === 880 ? 1.15 : 1.3;
      expect(box).toBeCloseTo(width === 320 ? 208 : width === 880 ? 286 : 364, 1);
      expect(body).toBeCloseTo(12 * scale, 1);
      expect(title).toBeCloseTo(12.5 * scale, 1);
    }
    for (const item of [card, heart, section.locator('.lg-lettering')]) {
      await expect(item).toBeInViewport({ratio:.99});
    }
  }
  await print.click();
  await expect(card).toHaveCount(0);
});
