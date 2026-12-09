import { test, expect } from '@playwright/test';

test('room lighting switches without moving the camera or resetting content', async ({page},info)=>{
 await page.goto('/');
 const room=page.locator('#desk');
 await expect(room.locator('canvas[data-engine]')).toBeVisible();
 await room.evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY));
 await expect(room).toHaveAttribute('data-magnet','engaged');
 const toggle=room.getByRole('switch',{name:'Dark room lighting'});
 await expect(toggle).toHaveAttribute('aria-checked','false');
 const controls=await room.locator('.room-camera').boundingBox();
 expect(controls!.x+controls!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
 const pose=await room.locator('.room-projects').boundingBox();
 await page.screenshot({path:`.impeccable/review/lighting-${info.project.name}-light.png`});
 await toggle.click();await page.waitForTimeout(550);
 await expect(room).toHaveAttribute('data-lighting','dark');
 await expect(toggle).toHaveAttribute('aria-checked','true');
 expect(await room.locator('.room-projects').boundingBox()).toEqual(pose);
 await page.screenshot({path:`.impeccable/review/lighting-${info.project.name}-dark.png`});
 // Reversing an unfinished fade should settle into the last requested state.
 await toggle.click();await page.waitForTimeout(100);await toggle.click();
 await page.waitForTimeout(550);await expect(room).toHaveCSS('background-color','rgb(32, 37, 34)');
 await room.locator('[data-item=projects]').click();await page.waitForTimeout(1400);
 await room.getByRole('button',{name:'Project Veasna',exact:true}).click();
 await page.emulateMedia({reducedMotion:'reduce'});
 await toggle.focus();await page.keyboard.press('Space');
 await expect(room).toHaveAttribute('data-lighting','light');
 await expect(room.getByRole('button',{name:'Project Veasna',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(room).toHaveAttribute('data-active','projects');
});
