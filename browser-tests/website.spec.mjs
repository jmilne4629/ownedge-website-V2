import {test,expect} from '@playwright/test';
for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
 test('interactive preview and layout '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('.official-brand img').first()).toBeVisible();
  expect(await page.locator('.official-brand img').first().evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
  await expect(page.locator('.product-proof')).toBeVisible();
  await expect(page.locator('h1')).toContainText('BUILT AROUND YOU');
  await expect(page.locator('#demo-count')).toHaveText('3 SESSIONS');
  await page.getByRole('button',{name:'Speed & agility'}).click();
  await expect(page.locator('#demo-goal')).toHaveText('Speed & agility');
  await page.locator('#limited-time').check();
  await expect(page.locator('#demo-count')).toHaveText('2 SESSIONS');
  await page.locator('#coach-rate').focus();await page.locator('#coach-rate').press('ArrowRight');
  await expect(page.locator('#coaching-total')).toHaveText('£180.00');
  await page.getByRole('button',{name:'Choose annual'}).click();
  await expect(page.locator('#account-message')).toContainText('£100 annually');
  await expect(page.locator('#auth-ui')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
  expect(errors).toEqual([]);
  await page.getByRole('button',{name:'Strength & power'}).click();await page.locator('#limited-time').uncheck();
  await page.goto('/');await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:'visual-checks/ownedge-'+viewport.width+'.png',fullPage:true,animations:'disabled'});
 });
}
