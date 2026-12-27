import express from 'express';
import {createHmac,randomBytes} from 'node:crypto';
import {EARLY_ACCESS_CONSENT_VERSION,EARLY_ACCESS_SUCCESS,validateEarlyAccessFields} from '../shared/early-access-policy.mjs';

// Per-process, bounded, short-lived rate limiting. No IP address, cookie or
// browser identifier is read or stored. The per-email key is an ephemeral HMAC,
// not the email; nothing from this limiter is persisted.
export function createEarlyAccessLimiter({
 now=Date.now,globalLimit=60,globalWindowMs=60_000,emailLimit=5,emailWindowMs=600_000,
 secret=randomBytes(32)
}={}){
 let global={count:0,until:0};
 const emails=new Map();
 const maxEntries=globalLimit*(Math.ceil(emailWindowMs/globalWindowMs)+2);
 const seconds=(until,t)=>Math.max(1,Math.ceil((until-t)/1000));
 function takeGlobal(){
  const t=now();
  if(t>=global.until)global={count:0,until:t+globalWindowMs};
  for(const [key,record] of emails)if(t>=record.until)emails.delete(key);
  if(global.count>=globalLimit)return seconds(global.until,t);
  global.count++;
  return 0;
 }
 function takeEmail(email){
  const t=now(),key=createHmac('sha256',secret).update(email,'utf8').digest('hex');
  let record=emails.get(key);
  if(record&&t>=record.until){emails.delete(key);record=null;}
  if(!record){
   if(emails.size>=maxEntries)return Math.ceil(emailWindowMs/1000);
   record={count:0,until:t+emailWindowMs};
   emails.set(key,record);
  }
  if(record.count>=emailLimit)return seconds(record.until,t);
  record.count++;
  return 0;
 }
 return {takeGlobal,takeEmail};
}

const allowedKeys=new Set(['email','over16','consent','consentVersion','website']);
const success={ok:true,message:EARLY_ACCESS_SUCCESS};
const unavailable={ok:false,error:'Sign-up is temporarily unavailable. Please try again later.'};
const badRequest={ok:false,error:'Check your details and try again.'};
function limited(res,retry){
 return res.set('Retry-After',String(retry)).status(429).json({ok:false,error:'Too many attempts. Please try again later.'});
}

export function createEarlyAccessRouter({store=null,origin=null,now=Date.now,limiter=createEarlyAccessLimiter({now})}={}){
 const router=express.Router();
 const json=express.json({limit:'2kb',strict:true,inflate:false});
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
 router.get('/config',async(_req,res)=>{
  let ready=false;
  if(store&&origin){
   try{ready=await store.ready()===true;}catch{/* fail closed */}
  }
  return res.json(ready?{enabled:true,consentVersion:EARLY_ACCESS_CONSENT_VERSION}:{enabled:false});
 });
 router.post('/',
  (req,res,next)=>{
   if(!store||!origin)return res.status(503).json(unavailable);
   if(req.get('Origin')!==origin)return res.status(403).json({ok:false,error:'Request origin rejected.'});
   const retry=limiter.takeGlobal();
   if(retry)return limited(res,retry);
   if(!req.is('application/json'))return res.status(415).json(badRequest);
   json(req,res,error=>{
    if(!error)return next();
    if(error.type==='entity.too.large')return res.status(413).json({ok:false,error:'Request is too large.'});
    // Do not log errors from parsers: they can include the request body.
    return res.status(400).json(badRequest);
   });
  },
  async(req,res)=>{
   const data=req.body;
   if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(key=>!allowedKeys.has(key))||
      (data.website!==undefined&&typeof data.website!=='string'))return res.status(400).json(badRequest);
   // Give automated trap submissions the same response and save nothing.
   if(data.website)return res.json(success);
   if(data.consentVersion!==EARLY_ACCESS_CONSENT_VERSION)return res.status(400).json({ok:false,error:'The consent wording has changed. Reload this page and try again.'});
   const {email,errors}=validateEarlyAccessFields(data);
   if(Object.keys(errors).length)return res.status(400).json({...badRequest,fields:errors});
   const retry=limiter.takeEmail(email);
   if(retry)return limited(res,retry);
   try{
    await store.insertIfNew({email,createdAt:new Date(now()).toISOString(),consentVersion:EARLY_ACCESS_CONSENT_VERSION,over16:true});
    // Identical status and response for a new or already-recorded address.
    return res.json(success);
   }catch{
    // Never log submitted addresses, request bodies or database errors.
    return res.status(503).json(unavailable);
   }
  }
 );
 return router;
}
