import { test, expect } from '@playwright/test';

test('document framing, sharp PDF and physical corkboard zoom', async ({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');const room=page.locator('#desk');
 await expect(room.locator('canvas[data-engine]')).toBeVisible();
 await room.evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY));
 await expect(room.locator('.room-exits')).toHaveCount(0);
 await room.locator('[data-item=resume]').click();
 await expect(room.locator('.actual-resume canvas')).toHaveCount(2);
 await expect.poll(()=>room.locator('.actual-resume canvas').first().evaluate((canvas:HTMLCanvasElement)=>canvas.width)).toBeGreaterThanOrEqual(1600);
 const paper=await room.locator('.resume-experience').boundingBox();
 const stage=await room.locator('.room-stage').boundingBox();
 expect(paper!.y).toBeGreaterThan(stage!.y+60);
 expect(paper!.y+paper!.height).toBeLessThan(stage!.y+stage!.height);
 await room.locator('[data-item=leadership]').click();
 const board=room.locator('.room-pinboard');
 const prints=board.locator('.room-polaroid img');
 await expect(prints).toHaveCount(3);
 for (const [index, image] of (await prints.all()).entries()) {
   await image.evaluate(async (img:HTMLImageElement)=>img.decode());
   const source=await page.locator('[data-photo-id] img').nth(index).getAttribute('src');
   await expect(image).toHaveAttribute('src',source!);
 }
 const before=(await board.boundingBox())!;
 await room.getByRole('button',{name:'Zoom polaroid 3: 10 years together',exact:true}).click();
 await expect.poll(async()=>(await board.boundingBox())!.width).toBeGreaterThan(before.width*1.5);
 expect(await room.locator('.polaroid-wall').evaluate(el=>getComputedStyle(el).transform)).toBe('none');
 await board.focus();await page.keyboard.press('ArrowRight');
 const x=(await board.boundingBox())!.x;
 await page.keyboard.press('ArrowRight');
 await expect.poll(async()=>(await board.boundingBox())!.x).toBeLessThan(x);
 await page.keyboard.press('Escape');
 await expect(board).toHaveAttribute('data-zoomed','false');
 await expect(room).toHaveAttribute('data-active','leadership');
});
