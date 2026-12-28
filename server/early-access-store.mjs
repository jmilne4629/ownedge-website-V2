import {createHash} from 'node:crypto';
import {applicationDefault, getApps, initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {normalizeEmail} from '../shared/early-access-policy.mjs';

const COLLECTION='early_access';
const APP_NAME='ownedge-website-early-access';
const WEBSITE_PROJECT=/^ownedge-website(?:-[a-z0-9]+)*$/;
const LOOPBACK=new Set(['127.0.0.1','localhost','[::1]']);

// No raw email address in the document path. A deterministic key makes concurrent
// insertions idempotent. This is not an anonymisation mechanism.
const entryId=email=>createHash('sha256').update(email,'utf8').digest('hex');

export function websiteProjectId(env){
 const id=env.EARLY_ACCESS_FIREBASE_PROJECT_ID;
 if(env.EARLY_ACCESS_FIREBASE_CONFIRMED!=='yes'||typeof id!=='string'||id.length>30||!WEBSITE_PROJECT.test(id)||
    id==='ownedge-aad85'||id===env.FIREBASE_PROJECT_ID){
  throw new Error('A separate, explicitly confirmed ownedge-website Firebase project is required.');
 }
 return id;
}

export function earlyAccessConfig(env){
 const mode=env.EARLY_ACCESS_STORAGE??'disabled';
 if(mode==='disabled'||mode==='')return {mode:'disabled'};
 if(mode!=='memory'&&mode!=='firestore')throw new Error('Invalid early access storage mode.');
 const raw=env.EARLY_ACCESS_SITE_ORIGIN;
 let url;
 try{url=new URL(raw);}catch{throw new Error('Set an exact early access site origin.');}
 const local=url.protocol==='http:'&&LOOPBACK.has(url.hostname);
 if(raw!==url.origin||(!local&&url.protocol!=='https:'))throw new Error('Invalid early access site origin.');
 if(mode==='memory'){
  if(!local||env.NODE_ENV==='production'||!LOOPBACK.has(env.HOST??'127.0.0.1'))throw new Error('Memory sign-up storage is local-preview only.');
  return {mode,origin:url.origin};
 }
 return {mode,origin:url.origin,projectId:websiteProjectId(env)};
}

export function createMemoryEarlyAccessStore(){
 const entries=new Map();
 return {
  ready:async()=>true,
  async insertIfNew(entry){
   const key=entryId(entry.email);
   if(entries.has(key))return false;
   entries.set(key,{...entry});
   return true;
  },
  async list(){return [...entries.values()].map(entry=>({...entry}));},
  async deleteByEmail(email){entries.delete(entryId(email));},
  async deleteIfCreatedAt(email,createdAt){
   const key=entryId(email);
   if(entries.get(key)?.createdAt!==createdAt)return false;
   return entries.delete(key);
  }
 };
}

// The readiness check reads a fixed, non-PII document path, never the list.
// Share in-flight probes; cap wait time and cache both success and failure.
function readiness(probe,{timeoutMs=2500,cacheMs=30_000,now=Date.now}={}){
 let result=false,expires=0,pending=null;
 return async()=>{
  if(now()<expires)return result;
  if(!pending){
   pending=Promise.resolve().then(probe).then(()=>true,()=>false).then(ok=>{
    result=ok;expires=now()+cacheMs;pending=null;return ok;
   });
  }
  let timer;
  try{return await Promise.race([pending,new Promise(resolve=>{timer=setTimeout(()=>resolve(false),timeoutMs);timer.unref?.();})]);}
  finally{clearTimeout(timer);}
 };
}

export function createFirestoreEarlyAccessStore(db,options={}){
 const entries=db.collection(COLLECTION);
 return {
  ready:readiness(()=>entries.doc('readiness-check').get(),options),
  async insertIfNew(entry){
   try{
    // Firestore create() has an atomic "does not exist" precondition.
    await entries.doc(entryId(entry.email)).create(entry);
    return true;
   }catch(error){
    if(error?.code===6||error?.code==='already-exists')return false;
    throw error;
   }
  },
  async list(){
   const snapshot=await entries.get();
   return snapshot.docs.map(doc=>{
    const entry=doc.data();
    // Export only the documented fields; fail on corrupt records, not silent loss.
    if(typeof entry.email!=='string'||normalizeEmail(entry.email)!==entry.email||entry.over16!==true||
       typeof entry.createdAt!=='string'||!Number.isFinite(Date.parse(entry.createdAt))||
       typeof entry.consentVersion!=='string'||!entry.consentVersion)throw new Error('Invalid early access record.');
    return {email:entry.email,createdAt:entry.createdAt,consentVersion:entry.consentVersion,over16:true};
   }).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  },
  async deleteByEmail(email){await entries.doc(entryId(email)).delete();},
  async deleteIfCreatedAt(email,createdAt){
   const ref=entries.doc(entryId(email));
   // Do not delete a newly re-created entry that replaced an expired record.
   return db.runTransaction(async tx=>{
    const snap=await tx.get(ref);
    if(!snap.exists||snap.data()?.createdAt!==createdAt)return false;
    tx.delete(ref);
    return true;
   });
  }
 };
}

// Never use the default billing/app Firebase instance or infer a project ID
// from the ambient Google credentials.
export function openWebsiteEarlyAccessStore(projectId){
 if(typeof projectId!=='string'||projectId.length>30||!WEBSITE_PROJECT.test(projectId))throw new Error('Invalid website project.');
 const existing=getApps().find(app=>app.name===APP_NAME);
 if(existing&&existing.options.projectId!==projectId)throw new Error('Early access project mismatch.');
 const app=existing??initializeApp({credential:applicationDefault(),projectId},APP_NAME);
 return createFirestoreEarlyAccessStore(getFirestore(app));
}

export function setupEarlyAccess(env){
 try{
  const config=earlyAccessConfig(env);
  if(config.mode==='disabled')return {store:null,origin:null};
  return {store:config.mode==='memory'?createMemoryEarlyAccessStore():openWebsiteEarlyAccessStore(config.projectId),origin:config.origin};
 }catch{
  // Configuration values and SDK exception details may be sensitive.
  console.warn('Early access configuration unavailable; sign-up disabled.');
  return {store:null,origin:null};
 }
}
