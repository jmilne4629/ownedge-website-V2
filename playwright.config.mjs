import {defineConfig} from '@playwright/test';

// CI uses Playwright's managed Chromium. A local installation can be selected
// explicitly when the managed browser cannot be downloaded.
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const previewPort=process.env.PLAYWRIGHT_PREVIEW_PORT||'8080';
const memoryPort=process.env.PLAYWRIGHT_MEMORY_PORT||'8081';
const previewOrigin=`http://127.0.0.1:${previewPort}`;
const memoryOrigin=`http://127.0.0.1:${memoryPort}`;
export default defineConfig({
 testDir:'./browser-tests',
 use:{baseURL:previewOrigin,browserName:'chromium',screenshot:'only-on-failure',...(executablePath?{launchOptions:{executablePath}}:{})},
 webServer:[
  {command:'npm start',url:previewOrigin,reuseExistingServer:false,env:{BILLING_ENABLED:'no',EARLY_ACCESS_STORAGE:'disabled',HOST:'127.0.0.1',PORT:previewPort}},
  {command:'npm start',url:memoryOrigin,reuseExistingServer:false,env:{BILLING_ENABLED:'no',EARLY_ACCESS_STORAGE:'memory',EARLY_ACCESS_SITE_ORIGIN:memoryOrigin,NODE_ENV:'test',HOST:'127.0.0.1',PORT:memoryPort}}
 ],
 reporter:'list'
});
