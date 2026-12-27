import {defineConfig} from '@playwright/test';

// CI uses Playwright's managed Chromium. A local installation can be selected
// explicitly when the managed browser cannot be downloaded.
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
export default defineConfig({
 testDir:'./browser-tests',
 use:{baseURL:'http://127.0.0.1:8080',browserName:'chromium',screenshot:'only-on-failure',...(executablePath?{launchOptions:{executablePath}}:{})},
 webServer:[
  {command:'npm start',url:'http://127.0.0.1:8080',reuseExistingServer:false,env:{BILLING_ENABLED:'no',EARLY_ACCESS_STORAGE:'disabled',HOST:'127.0.0.1',PORT:'8080'}},
  {command:'npm start',url:'http://127.0.0.1:8081',reuseExistingServer:false,env:{BILLING_ENABLED:'no',EARLY_ACCESS_STORAGE:'memory',EARLY_ACCESS_SITE_ORIGIN:'http://127.0.0.1:8081',NODE_ENV:'test',HOST:'127.0.0.1',PORT:'8081'}}
 ],
 reporter:'list'
});
