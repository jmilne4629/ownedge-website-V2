import express from 'express';
import Stripe from 'stripe';
import {initializeApp,applicationDefault} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {config,validUid} from './policy.mjs';
import {billingService,BillingError} from './billing.mjs';
import {createEarlyAccessRouter} from './early-access.mjs';
import {setupEarlyAccess} from './early-access-store.mjs';

const previewBuild=existsSync(fileURLToPath(new URL('../dist/.ownedge-preview-build',import.meta.url)));
const host=process.env.HOST??'127.0.0.1';
if(previewBuild&&(process.env.NODE_ENV==='production'||!['127.0.0.1','localhost','::1'].includes(host))){
 throw new Error('Fictional legal identity preview build is local only. Build with confirmed public legal settings.');
}
const cfg=config(process.env);
const app=express();
app.disable('x-powered-by');
let stripe,billing,auth;
if(cfg.enabled){
 if(process.env.FIREBASE_STAGING_CONFIRMED!=='yes'||!/(?:-staging|-test|-sandbox)$/.test(cfg.projectId))throw new Error('Dedicated staging Firebase project and explicit confirmation required');
 const firebase=initializeApp({credential:applicationDefault(),projectId:cfg.projectId});
 auth=getAuth(firebase);
 stripe=new Stripe(cfg.key,{timeout:15000,maxNetworkRetries:1});
 billing=billingService(getFirestore(firebase),stripe,cfg);
}
app.use((req,res,next)=>{
 res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Cross-Origin-Opener-Policy':'same-origin-allow-popups'});
 const domain=cfg.enabled?' https://'+cfg.publicConfig.authDomain:'';
 res.set('Content-Security-Policy',"default-src 'self'; script-src 'self' https://apis.google.com"+domain+"; style-src 'self'; img-src 'self' data:; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com"+domain+"; frame-src https://accounts.google.com"+domain+"; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
 if(req.path.startsWith('/api/'))res.set('Cache-Control','no-store');
 if(previewBuild)res.set('X-Robots-Tag','noindex, nofollow');
 next();
});
app.post('/api/stripe/webhook',express.raw({type:'application/json',limit:'256kb'}),async(req,res)=>{
 if(!cfg.enabled)return res.sendStatus(503);
 let event;
 try{event=stripe.webhooks.constructEvent(req.body,req.get('stripe-signature')??'',cfg.webhook);}
 catch{return res.sendStatus(400);}
 try{await billing.webhook(event);return res.json({received:true});}
 catch(e){console.error('Webhook processing failed',e.name);return res.sendStatus(503);}
});
app.use('/api/early-access',createEarlyAccessRouter(setupEarlyAccess(process.env)));
app.use(express.json({limit:'4kb'}));
app.get('/api/config',(_req,res)=>res.json(cfg.enabled?{enabled:true,mode:'test',firebase:cfg.publicConfig,google:cfg.google,apple:cfg.apple}:{enabled:false,mode:'preview'}));
async function requireAccount(req,res,next){
 if(!cfg.enabled)return res.status(503).json({error:'Test billing is not configured'});
 if(req.method==='POST'&&req.get('Origin')!==cfg.origin)return res.status(403).json({error:'Origin rejected'});
 try{
  const header=req.get('Authorization')??'';
  if(!header.startsWith('Bearer ')||header.length>10000)throw new Error('Missing token');
  const user=await auth.verifyIdToken(header.slice(7),true);
  if(!validUid(user.uid)||user.email_verified!==true)return res.status(403).json({error:'Verify your account email first'});
  req.uid=user.uid;next();
 }catch{return res.status(401).json({error:'Sign in again using your OwnEdge account'});}
}
function stripeRedirect(url,host){
 const parsed=new URL(url);
 if(parsed.protocol!=='https:'||parsed.hostname!==host||parsed.username||parsed.password||parsed.port)throw new Error('Invalid Stripe redirect');
 return url;
}
app.post('/api/checkout',requireAccount,async(req,res)=>{
 if(!req.body||Object.keys(req.body).length!==1||typeof req.body.plan!=='string')throw new BillingError(400,'Choose a plan');
 const result=await billing.checkout(req.uid,req.body.plan);
 res.json({url:stripeRedirect(result.url,'checkout.stripe.com')});
});
app.post('/api/portal',requireAccount,async(req,res)=>{
 const result=await billing.portal(req.uid);
 res.json({url:stripeRedirect(result.url,'billing.stripe.com')});
});
app.get('/api/subscription',requireAccount,async(req,res)=>res.json(await billing.status(req.uid)));
app.use('/api',(_req,res)=>res.sendStatus(404));
const dist=fileURLToPath(new URL('../dist/',import.meta.url));
for(const route of ['privacy','terms','contact']){
 app.get('/'+route,(_req,res)=>res.sendFile(route+'.html',{root:dist}));
 app.get('/'+route+'.html',(_req,res)=>res.redirect(308,'/'+route));
}
app.get('/404.html',(_req,res)=>res.status(404).sendFile('404.html',{root:dist}));
app.use(express.static(dist,{index:'index.html',fallthrough:true}));
app.use((req,res)=>{
 if((req.method==='GET'||req.method==='HEAD')&&req.accepts('html')){
  return res.status(404).sendFile('404.html',{root:dist});
 }
 return res.sendStatus(404);
});
app.use((err,_req,res,_next)=>{
 if(err instanceof BillingError)return res.status(err.status).json({error:err.message});
 console.error('Request failed',err.name);
 res.status(500).json({error:'Unable to complete request. Please try again later.'});
});
const port=Number(process.env.PORT??8080);
app.listen(port,host,()=>console.log('OwnEdge site listening on port '+port+' | '+(cfg.enabled?'TEST BILLING':'MARKETING PREVIEW')));
