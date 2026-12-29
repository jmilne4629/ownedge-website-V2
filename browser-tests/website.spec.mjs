import {test,expect} from '@playwright/test';
for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
 test('interactive preview and layout '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('.official-brand img').first()).toBeVisible();
  const logos=page.locator('img[src="/ownedge-logo.webp"]');
  await expect(logos).toHaveCount(4);
  for(const logo of await logos.all()){
   await expect.poll(()=>logo.evaluate(img=>img.complete&&img.naturalWidth===512&&img.naturalHeight===512)).toBe(true);
  }
  await expect(page.locator('.product-proof')).toBeVisible();
  await expect(page.locator('h1')).toContainText('BUILT AROUND YOU');
  await expect(page.locator('#demo-count')).toHaveText('3 SESSIONS');
  await page.getByRole('button',{name:'Speed & agility'}).click();
  await expect(page.locator('#demo-goal')).toHaveText('Speed & agility');
  await page.locator('#limited-time').check();
  await expect(page.locator('#demo-count')).toHaveText('2 SESSIONS');
  await expect(page.locator('#account')).toBeHidden();
  await expect(page.getByRole('link',{name:'Account',exact:true})).toHaveCount(0);
  await expect(page.locator('#auth-ui')).toBeHidden();
  await expect(page.locator('a.btn.primary:visible')).toHaveCount(2);
  for(const cta of await page.locator('a.btn.primary:visible').all()){
   await expect(cta).toHaveText('Get launch updates');
   await expect(cta).toHaveAttribute('href','#early-access');
   await cta.click();
   await expect(page).toHaveURL(/#early-access$/);
   await expect(page.locator('#early-access')).toBeInViewport();
  }
  await expect(page.getByText('Sign-up is opening soon.',{exact:true})).toBeVisible();
  await expect(page.locator('#cta-title')).toHaveText('Get launch updates.');
  await expect(page.locator('.hero-description')).toContainText('free four-week training programme made personally for you');
  await expect(page.locator('.hero-footnote')).toContainText('Your first four weeks and one change to them are free. After that, a subscription');
  await expect(page.locator('#early-access .cta-content p').first()).toContainText('email you about the launch');
  await expect(page.locator('#early-access')).not.toContainText(/free programme|free offer|free of charge/i);

  await expect(page.locator('#questions details')).toHaveCount(6);
  for(const summary of await page.locator('#questions summary').all())await summary.click();
  const publicText=await page.locator('body').innerText();
  expect(publicText).not.toMatch(/£|GBP|\bprices?\b|membership|\btrial\b|EdgeAI|Choose annual|Choose monthly/i);
  expect(publicText).not.toMatch(/free at launch|free when it launches|OwnEdge (?:is|will be) free/i);
  expect(publicText).not.toMatch(/early access/i);
  expect(publicText).toContain('You do not need to join the launch list to get it.');
  expect(publicText).toContain('Nothing is charged unless you subscribe');
  expect(publicText).toContain('EdgeWise');
  expect(publicText).toContain('Apple Health');
  expect(publicText).toContain('Health Connect');
  expect(await page.locator('a[href^="#"]:visible').evaluateAll(links=>links.every(a=>document.getElementById(a.hash.slice(1))))).toBe(true);
  for(const summary of await page.locator('#questions summary').all())await summary.click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
  expect(errors).toEqual([]);
  await page.getByRole('button',{name:'Strength & power'}).click();await page.locator('#limited-time').uncheck();
  await page.goto('/');await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:'visual-checks/ownedge-'+viewport.width+'.png',fullPage:true,animations:'disabled'});
 });
}

test('billing endpoints are disabled in the default preview',async({request})=>{
 const config=await request.get('/api/config');
 expect(config.ok()).toBe(true);
 expect(await config.json()).toEqual({enabled:false,mode:'preview'});
 expect((await request.get('/api/subscription')).status()).toBe(503);
 expect((await request.post('/api/checkout',{data:{plan:'monthly'}})).status()).toBe(503);
 expect((await request.post('/api/portal',{data:{}})).status()).toBe(503);
 expect((await request.post('/api/stripe/webhook',{data:{}})).status()).toBe(503);
});

test('billing stays hidden if config is unavailable or is not a test configuration',async({page})=>{
 for(const response of [
  {status:503,body:'Unavailable'},
  {json:{enabled:true,mode:'live'}},
  {json:{enabled:'yes',mode:'test'}},
  {json:{enabled:true,mode:'test'}}
 ]){
  await page.route('**/api/config',route=>route.fulfill(response));
  const configResponse=page.waitForResponse(r=>r.url().endsWith('/api/config'));
  await page.goto('/');
  await configResponse;
  await expect(page.locator('#account')).toBeHidden();
  await expect(page.getByRole('link',{name:'Account',exact:true})).toHaveCount(0);
  await page.unroute('**/api/config');
 }
});

test('test account is revealed only after an enabled test config and retains checkout selection',async({page})=>{
 // Mock all Firebase endpoints; this test never contacts Firebase, Stripe or a live user account.
 const config={enabled:true,mode:'test',firebase:{apiKey:'fixture-key',authDomain:'example.invalid',projectId:'example-staging',appId:'fixture-app'},google:false,apple:false};
 await page.route('**/api/config',route=>route.fulfill({json:config}));
 const now=Math.floor(Date.now()/1000);
 const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
 const userId='fixture-player';
 const email='player@example.invalid';
 const idToken=encode({alg:'none',typ:'JWT'})+'.'+encode({sub:userId,user_id:userId,iat:now,exp:now+3600,auth_time:now,aud:'example-staging',firebase:{sign_in_provider:'password'}})+'.fixture';
 const cors={'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'*'};
 await page.route('https://**/*',async route=>{
  const url=new URL(route.request().url());
  if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
  if(url.hostname==='identitytoolkit.googleapis.com'){
   if(url.pathname.endsWith('accounts:signInWithPassword')){
    return route.fulfill({headers:cors,json:{localId:userId,email,idToken,refreshToken:'fixture-refresh',expiresIn:'3600'}});
   }
   if(url.pathname.endsWith('accounts:lookup')){
    return route.fulfill({headers:cors,json:{users:[{localId:userId,email,emailVerified:true,providerUserInfo:[{providerId:'password',email}],createdAt:String(now*1000),lastLoginAt:String(now*1000)}]}});
   }
  }
  if(url.hostname==='securetoken.googleapis.com'&&url.pathname.endsWith('/token')){
   return route.fulfill({headers:cors,json:{id_token:idToken,access_token:idToken,refresh_token:'fixture-refresh',expires_in:'3600',user_id:userId,project_id:'example-staging',token_type:'Bearer'}});
  }
  return route.abort();
 });
 await page.route('**/api/subscription',route=>route.fulfill({json:{active:false,hasBillingAccount:true}}));
 let checkoutBody,checkoutHeaders;
 await page.route('**/api/checkout',route=>{
  checkoutBody=route.request().postDataJSON();checkoutHeaders=route.request().headers();
  // Deliberately not a Stripe destination; the browser must reject it.
  return route.fulfill({json:{url:'https://example.invalid/not-checkout'}});
 });
 await page.goto('/');
 await expect(page.locator('#account')).toBeVisible();
 await expect(page.getByRole('link',{name:'Account',exact:true})).toHaveCount(2);
 await expect(page.locator('#auth-ui')).toBeVisible();
 const plan=page.getByLabel('Test checkout plan');
 await expect(plan).toHaveValue('monthly');
 await expect(page.locator('#checkout')).toHaveText('Test checkout · Monthly test plan');
 await plan.selectOption('annual');
 await expect(page.locator('#checkout')).toHaveText('Test checkout · Annual test plan');
 await plan.selectOption('monthly');
 await expect(page.locator('#checkout')).toHaveText('Test checkout · Monthly test plan');
 await expect(page.locator('#checkout')).toBeDisabled();
 await expect(page.locator('#google')).toBeHidden();
 await expect(page.locator('#apple')).toBeHidden();
 await page.getByLabel('Email',{exact:true}).fill(email);
 await page.getByLabel('Password',{exact:true}).fill('fixture-password');
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(page.locator('#signed-in')).toBeVisible();
 await expect(page.locator('#checkout')).toBeEnabled();
 await plan.selectOption('annual');
 await page.locator('#checkout').click();
 await expect(page.locator('#account-message')).toContainText('Unexpected checkout destination.');
 expect(checkoutBody).toEqual({plan:'annual'});
 expect(checkoutHeaders.authorization).toBe('Bearer '+idToken);
 await page.getByRole('button',{name:'Sign out',exact:true}).click();
 await expect(page.locator('#auth-ui')).toBeVisible();
 await expect(page.locator('#checkout')).toBeDisabled();
});
