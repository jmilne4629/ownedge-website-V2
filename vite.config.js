import {defineConfig,loadEnv} from 'vite';
import {fileURLToPath} from 'node:url';
import {legalConfig,renderLegalHtml} from './shared/legal-config.mjs';

const pages=['index','privacy','terms','contact','404'];
const routePaths=new Set(['/privacy','/terms','/contact']);
export default defineConfig(({mode})=>{
 const preview=mode==='preview';
 const legal=legalConfig({...loadEnv(mode,process.cwd(),''),...process.env},{preview});
 return {
  appType:'mpa',
  server:{host:'127.0.0.1',proxy:{'/api':'http://127.0.0.1:8080'}},
  plugins:[{
   name:'ownedge-legal-pages',
   transformIndexHtml:{order:'pre',handler:html=>renderLegalHtml(html,legal)},
   configureServer(server){
    server.middlewares.use((req,_res,next)=>{
     const [path,query]=req.url.split('?');
     const canonical=path.replace(/\/$/,'');
     if(routePaths.has(canonical))req.url=canonical+'.html'+(query?'?'+query:'');
     next();
    });
   },
   generateBundle(){
    if(preview)this.emitFile({type:'asset',fileName:'.ownedge-preview-build',source:'Fictional legal identity; local preview only.\n'});
   }
  }],
  build:{rollupOptions:{input:Object.fromEntries(pages.map(name=>[name,fileURLToPath(new URL(name+'.html',import.meta.url))]))}}
 };
});
