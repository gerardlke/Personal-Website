import { test, expect } from '@playwright/test';

test('close-up return starts at the displayed pose and restores the saved orbit', async ({page}) => {
  test.setTimeout(60000);
  await page.goto('/');
  const room=page.locator('#desk');
  await expect(room.locator('canvas[data-engine]')).toBeVisible();
  await room.evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY));
  await expect(room).toHaveAttribute('data-magnet','engaged');
  await room.getByRole('button',{name:'Rotate left',exact:true}).click();
  await page.waitForTimeout(1400);
  const pose=()=>room.locator('.room-projects').evaluate(el=>{
    const wrapper=el.closest('.room-html')!;
    const transform=(wrapper.firstElementChild as HTMLElement).style.transform;
    return transform.match(/matrix3d\(([^)]+)\)/)![1].split(',').map(Number);
  });
  const saved=await pose();
  for(const id of ['about','resume','contact','leadership','projects']) {
    await room.locator(`[data-item=${id}]`).click();
    await page.waitForTimeout(1450);
    const start=await pose();
    // Dispatch close synchronously, then capture the very first rendered return frame.
    const first=await room.locator('.room-topline button').evaluate(async button=>{
      (button as HTMLButtonElement).click();
      await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
      const el=document.querySelector('.room-projects')!.closest('.room-html')!.firstElementChild as HTMLElement;
      return el.style.transform.match(/matrix3d\(([^)]+)\)/)![1].split(',').map(Number);
    });
    expect(Math.max(...start.map((v,i)=>Math.abs(v-first[i])))).toBeLessThan(.25);
    await page.waitForTimeout(1450);
    const end=await pose();
    expect(Math.max(...saved.map((v,i)=>Math.abs(v-end[i])))).toBeLessThan(.015);
  }
});
