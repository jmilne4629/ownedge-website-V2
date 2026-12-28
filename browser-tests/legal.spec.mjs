import {test,expect} from '@playwright/test';

for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
 test('legal footer, pages and direct links '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const [path,label,heading] of [
   ['/privacy','Privacy','Privacy notice'],['/terms','Terms','Website terms'],['/contact','Contact','Contact']
  ]){
   await page.goto('/');
   const footer=page.getByRole('navigation',{name:'Legal information'});
   const link=footer.getByRole('link',{name:label,exact:true});
   await expect(link).toHaveAttribute('href',path);
   await link.click();
   await expect(page).toHaveURL(new RegExp(path+'$'));
   await expect(page.getByRole('heading',{level:1,name:heading})).toBeVisible();
   const response=await page.goto(path);
   expect(response.status()).toBe(200);
   await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex, nofollow');
   expect(response.headers()['x-robots-tag']).toBe('noindex, nofollow');
   const main=page.locator('main');
   await expect(main.getByRole('link',{name:'contact@example.invalid'}).first()).toHaveAttribute('href','mailto:contact@example.invalid');
   await expect(page.locator('footer')).toContainText('Example Website Operator');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
   expect(await page.evaluate(()=>document.cookie)).toBe('');
   if(path==='/privacy'){
    await expect(main).toContainText('12 months after sign-up or 90 days after launch communications end');
    await expect(main).toContainText('13 to 15 need a parent or guardian');
    await expect(main).toContainText('The website mailing list has a separate rule');
    await expect(main.getByRole('link',{name:'ico.org.uk/make-a-complaint/'})).toHaveAttribute('href','https://ico.org.uk/make-a-complaint/');
   }
   await page.evaluate(()=>document.fonts.ready);
   await page.screenshot({path:'visual-checks/ownedge-'+path.slice(1)+'-'+viewport.width+'.png',fullPage:true,animations:'disabled'});
  }
  const missing=await page.goto('/this-page-does-not-exist');
  expect(missing.status()).toBe(404);
  await expect(page.getByRole('heading',{level:1,name:'Page not found'})).toBeVisible();
  await page.getByRole('link',{name:'Back to home',exact:true}).click();
  await expect(page).toHaveURL(/\/$/);
  expect(errors).toEqual([]);
 });
}

test('sign-up privacy notice opens with billing off; API misses stay 404',async({page,request})=>{
 await page.goto('http://127.0.0.1:8081/#early-access');
 const form=page.getByRole('form',{name:'Join the early access list'});
 await expect(form).toBeVisible();
 await form.getByRole('link',{name:'Privacy notice'}).click();
 await expect(page.getByRole('heading',{name:'Privacy notice',level:1})).toBeVisible();
 expect((await request.get('/api/not-an-api')).status()).toBe(404);
 expect((await request.get('/privacy.html',{maxRedirects:0})).status()).toBe(308);
 expect((await request.get('/404.html')).status()).toBe(404);
});
