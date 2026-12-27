import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {mkdtemp,readFile,stat,rm,symlink,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createEarlyAccessRouter,createEarlyAccessLimiter} from '../server/early-access.mjs';
import {createMemoryEarlyAccessStore,createFirestoreEarlyAccessStore,earlyAccessConfig,websiteProjectId} from '../server/early-access-store.mjs';
import {EARLY_ACCESS_CONSENT_VERSION,EARLY_ACCESS_SUCCESS,EARLY_ACCESS_CONSENT_TEXT,EARLY_ACCESS_AGE_TEXT} from '../shared/early-access-policy.mjs';
import {deleteEarlyAccess,exportPrivateEarlyAccess} from '../scripts/early-access-operator.mjs';

const origin='http://127.0.0.1:8080';
const now=()=>Date.parse('2026-12-27T12:00:00Z');
const valid={email:'  Player@Example.invalid  ',over16:true,consent:true,consentVersion:EARLY_ACCESS_CONSENT_VERSION,website:''};
const record={email:'player@example.invalid',createdAt:new Date(now()).toISOString(),consentVersion:EARLY_ACCESS_CONSENT_VERSION,over16:true};
async function fixture(t,{store=createMemoryEarlyAccessStore(),limiter}={}){
 const app=express();
 app.use('/api/early-access',createEarlyAccessRouter({store,origin,now,limiter}));
 const server=app.listen(0,'127.0.0.1');
 await new Promise(resolve=>server.once('listening',resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const url='http://127.0.0.1:'+server.address().port+'/api/early-access';
 return {store,config:()=>fetch(url+'/config'),post:(data=valid,{headers={},raw}={})=>fetch(url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:raw??JSON.stringify(data)})};
}
test('configured sign-up saves exactly four normalized fields, concurrent duplicates indistinguishable',async t=>{
 const {store,config,post}=await fixture(t);
 const response=await config();
 assert.equal(response.headers.get('cache-control'),'no-store');
 assert.deepEqual(await response.json(),{enabled:true,consentVersion:EARLY_ACCESS_CONSENT_VERSION});
 const replies=await Promise.all([post(),post({...valid,email:record.email})]);
 for(const reply of replies){
  assert.equal(reply.status,200);assert.deepEqual(await reply.json(),{ok:true,message:EARLY_ACCESS_SUCCESS});
 }
 assert.deepEqual(await store.list(),[record]);
});
test('bad email, absent or non-boolean consent, underage, stale wording, extra data never save',async t=>{
 const {store,post}=await fixture(t);
 for(const data of [
  {...valid,email:'not-an-email'}, {...valid,email:'double..dot@example.invalid'}, {...valid,consent:false},
  {...valid,consent:undefined},{...valid,consent:'true'},{...valid,over16:false},{...valid,over16:undefined},
  {...valid,consentVersion:'old'},{...valid,name:'fixture'},{...valid,website:42}
 ]){
  const response=await post(data);assert.equal(response.status,400);
 }
 assert.deepEqual(await store.list(),[]);
});
test('bot trap returns normal success without saving',async t=>{
 const {store,post}=await fixture(t);
 const response=await post({...valid,website:'bot'});
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true,message:EARLY_ACCESS_SUCCESS});
 assert.deepEqual(await store.list(),[]);
});
test('origin, JSON content type, malformed JSON and body size checked',async t=>{
 const {store,post}=await fixture(t);
 for(const [options,status] of [
  [{headers:{Origin:'https://other.invalid'}},403],[{headers:{Origin:''}},403],
  [{headers:{'Content-Type':'text/plain'}},415],[{raw:'{'},400],
  [{raw:JSON.stringify({...valid,website:'x'.repeat(4000)})},413]
 ]){
  assert.equal((await post(valid,options)).status,status);
 }
 assert.deepEqual(await store.list(),[]);
});
test('per-email and global limits return 429 without checking membership',async t=>{
 const {store,post}=await fixture(t,{limiter:createEarlyAccessLimiter({now,emailLimit:2,globalLimit:4})});
 assert.equal((await post()).status,200);
 assert.equal((await post()).status,200);
 const limited=await post();assert.equal(limited.status,429);assert.ok(Number(limited.headers.get('retry-after'))>0);
 assert.equal((await post({...valid,email:'other@example.invalid'})).status,200);
 assert.equal((await post({...valid,email:'third@example.invalid'})).status,429);
 assert.equal((await store.list()).length,2);
});
test('database errors are generic and readiness failure hides form',async t=>{
 const {post,config}=await fixture(t,{store:{ready:async()=>{throw Error('private details')},insertIfNew:async()=>{throw Error('private details')}}});
 assert.deepEqual(await (await config()).json(),{enabled:false});
 const response=await post();assert.equal(response.status,503);
 assert.deepEqual(await response.json(),{ok:false,error:'Sign-up is temporarily unavailable. Please try again later.'});
});
test('unconfigured storage keeps opening soon and refuses POST',async t=>{
 const {post,config}=await fixture(t,{store:null});
 assert.deepEqual(await (await config()).json(),{enabled:false});
 assert.equal((await post()).status,503);
});
test('configuration is separate, restricted, explicit and disabled by default',()=>{
 const env={EARLY_ACCESS_STORAGE:'firestore',EARLY_ACCESS_FIREBASE_PROJECT_ID:'ownedge-website-fixture',EARLY_ACCESS_FIREBASE_CONFIRMED:'yes',EARLY_ACCESS_SITE_ORIGIN:'https://website.invalid'};
 assert.deepEqual(earlyAccessConfig({}),{mode:'disabled'});
 assert.equal(earlyAccessConfig(env).projectId,'ownedge-website-fixture');
 for(const override of [{EARLY_ACCESS_FIREBASE_CONFIRMED:'no'},{EARLY_ACCESS_FIREBASE_PROJECT_ID:'ownedge-aad85'},{FIREBASE_PROJECT_ID:env.EARLY_ACCESS_FIREBASE_PROJECT_ID},{EARLY_ACCESS_SITE_ORIGIN:'https://website.invalid/path'}])assert.throws(()=>earlyAccessConfig({...env,...override}));
 const memory={EARLY_ACCESS_STORAGE:'memory',EARLY_ACCESS_SITE_ORIGIN:origin};
 assert.equal(earlyAccessConfig(memory).mode,'memory');
 assert.throws(()=>earlyAccessConfig({...memory,NODE_ENV:'production'}));
 assert.throws(()=>earlyAccessConfig({...memory,HOST:'0.0.0.0'}));
});
test('Firestore adapter uses atomic create, deterministic deduplication and deletion',async()=>{
 const entries=new Map(),ids=[];
 const db={collection(name){
  assert.equal(name,'early_access');
  return {doc(id){ids.push(id);return {
   async get(){return {exists:entries.has(id)}},
   async create(value){if(entries.has(id))throw Object.assign(Error('exists'),{code:6});entries.set(id,value);},
   async delete(){entries.delete(id);}
  }},async get(){return {docs:[...entries.values()].map(value=>({data:()=>value}))}}};
 }};
 const store=createFirestoreEarlyAccessStore(db);
 assert.equal(await store.ready(),true);
 assert.equal(await store.insertIfNew(record),true);
 assert.equal(await store.insertIfNew(record),false);
 assert.match(ids[1],/^[a-f0-9]{64}$/);
 assert.equal(ids[1],ids[2]);
 assert.deepEqual(await store.list(),[record]);
 await store.deleteByEmail(record.email);assert.deepEqual(await store.list(),[]);
});
test('operator export private and exclusive outside repo; deletion normalized; deny rules and wording',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'ownedge-fixture-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const root=join(dir,'repo');await mkdir(root);
 await symlink(root,join(dir,'alias'));
 const store=createMemoryEarlyAccessStore();await store.insertIfNew(record);
 const output=join(dir,'private.json');
 await assert.rejects(exportPrivateEarlyAccess(store,join(root,'list.json'),root));
 await assert.rejects(exportPrivateEarlyAccess(store,join(dir,'alias','list.json'),root));
 assert.equal(await exportPrivateEarlyAccess(store,output,root),1);
 assert.deepEqual(JSON.parse(await readFile(output,'utf8')),[record]);assert.equal((await stat(output)).mode&0o777,0o600);
 await assert.rejects(exportPrivateEarlyAccess(store,output,root));
 await deleteEarlyAccess(store,valid.email);assert.deepEqual(await store.list(),[]);
 assert.match(await readFile(new URL('../firestore.rules',import.meta.url),'utf8'),/allow read, write: if false;/);
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(html.includes(EARLY_ACCESS_CONSENT_TEXT));assert.ok(html.includes(EARLY_ACCESS_AGE_TEXT));
});
