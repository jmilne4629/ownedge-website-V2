import {test,expect} from '@playwright/test';

for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
 test('approved app screenshots load without cropping '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);
  await page.goto('/');
  const hero=page.locator('.hero-app-capture img');
  await expect(hero).toBeVisible();
  await expect(hero).toHaveAttribute('loading','eager');
  await expect(hero).toHaveAttribute('fetchpriority','high');
  const captures=page.locator('.app-picture img');
  await expect(captures).toHaveCount(5);
  for(const image of await captures.all()){
   await image.scrollIntoViewIfNeeded();
   await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
   expect(await image.getAttribute('alt')).toBeTruthy();
   await expect(image).toHaveAttribute('width','1170');
   await expect(image).toHaveAttribute('height','2532');
   expect(await image.evaluate(img=>img.currentSrc)).toMatch(/screenshots\/.+\.webp$/);
   const box=await image.boundingBox();
   expect(box.height/box.width).toBeCloseTo(2532/1170,2);
  }
  for(const image of await page.locator('.journey-app-capture img').all())await expect(image).toHaveAttribute('loading','lazy');
  await expect(page.locator('.product-proof')).not.toContainText(/product concept|illustrative/i);
  await expect(page.locator('.preview-disclaimer')).toContainText('Illustrative, pre-written demo');
  await expect(page.locator('#product .capture-note')).toContainText('pre-written example reply');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}

test('PNG fallback remains usable when WebP is unsupported',async({page})=>{
 await page.goto('/');
 await page.locator('.app-picture source').evaluateAll(sources=>sources.forEach(source=>source.remove()));
 for(const image of await page.locator('.app-picture img').all()){
  await image.scrollIntoViewIfNeeded();
  await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0&&img.currentSrc.endsWith('-780.png'))).toBe(true);
  // naturalWidth is density-corrected after a responsive source change. Check
  // the fallback's decoded pixel dimensions rather than that CSS-pixel value.
  const dimensions=await image.evaluate(async img=>{
   const bitmap=await createImageBitmap(await (await fetch(img.currentSrc)).blob());
   const size={width:bitmap.width,height:bitmap.height};bitmap.close();return size;
  });
  expect(dimensions).toEqual({width:780,height:1688});
 }
});
