import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {legalConfig,renderLegalHtml} from '../shared/legal-config.mjs';
import {signupExpiry,campaignExpiry,purgeExpiredEntries} from '../scripts/early-access-retention.mjs';
import {createMemoryEarlyAccessStore,createFirestoreEarlyAccessStore} from '../server/early-access-store.mjs';

test('public legal build cannot use missing identity or fictional preview details',()=>{
 assert.throws(()=>legalConfig({}),/OWNEDGE_PUBLIC_CONTACT_EMAIL/);
 assert.throws(()=>legalConfig({OWNEDGE_PUBLIC_CONTACT_EMAIL:'contact@example.invalid'}),/OWNEDGE_PUBLIC_LEGAL_NAME/);
 assert.throws(()=>legalConfig({OWNEDGE_PUBLIC_CONTACT_EMAIL:'contact@example.invalid',OWNEDGE_PUBLIC_LEGAL_NAME:'Example Website Operator'}),/OWNEDGE_PUBLIC_CONTACT_EMAIL/);
 const cfg=legalConfig({},{preview:true});
 assert.equal(cfg.preview,true);
 assert.equal(cfg.contactEmail,'contact@example.invalid');
 assert.equal(cfg.legalName,'Example Website Operator');
});
test('legal rendering escapes public values, encodes mailto, rejects unknown fields',()=>{
 const html='<p>{{OWNEDGE_LEGAL_NAME}}</p><a href="{{OWNEDGE_CONTACT_HREF}}">{{OWNEDGE_CONTACT_EMAIL}}</a>{{OWNEDGE_COMPANY_DETAILS}}{{OWNEDGE_PREVIEW_ROBOTS}}';
 const cfg={legalName:'Example & <Fixture>',contactEmail:'launch+updates@example.invalid',companyNumber:'X&1',registeredOffice:'Office <test>',registeredIn:'Test',preview:true};
 const rendered=renderLegalHtml(html,cfg);
 assert.match(rendered,/Example &amp; &lt;Fixture&gt;/);
 assert.match(rendered,/mailto:launch%2Bupdates@example.invalid/);
 assert.match(rendered,/Office &lt;test&gt;/);
 assert.match(rendered,/noindex, nofollow/);
 assert.doesNotMatch(rendered,/\{\{OWNEDGE_|<Fixture>/);
 assert.throws(()=>renderLegalHtml('{{OWNEDGE_SECRET}}',cfg),/Unknown public legal/);
});
test('every legal template has meaningful title, privacy/contact path and renders',()=>{
 for(const file of ['index','privacy','terms','contact','404']){
  const html=readFileSync(new URL('../'+file+'.html',import.meta.url),'utf8');
  const rendered=renderLegalHtml(html,legalConfig({},{preview:true}));
  assert.match(rendered,/<title>[^<]+<\/title>/);
  assert.match(rendered,/href="\/privacy"/);
  assert.match(rendered,/href="\/terms"/);
  assert.match(rendered,/href="\/contact"/);
  assert.doesNotMatch(rendered,/\{\{OWNEDGE_|<script[^>]+https:/);
  assert.match(rendered,/noindex, nofollow/);
 }
});
test('retention uses calendar year including leap day, and 90 days from mailing end',()=>{
 assert.equal(new Date(signupExpiry('2024-02-29T12:00:00Z')).toISOString(),'2025-02-28T12:00:00.000Z');
 assert.equal(new Date(campaignExpiry('2026-01-01',Date.parse('2026-12-28'))).toISOString(),'2026-04-01T00:00:00.000Z');
 assert.throws(()=>campaignExpiry('2026-02-30',Date.parse('2026-12-28')),/Invalid/);
 assert.throws(()=>campaignExpiry('2027-01-01',Date.parse('2026-12-28')),/Invalid/);
 assert.equal(campaignExpiry(undefined),Infinity);
});
test('retention dry run, earlier expiry, conditional deletion and no export',async()=>{
 const store=createMemoryEarlyAccessStore();
 const record=(email,createdAt)=>({email,createdAt,consentVersion:'fixture',over16:true});
 await store.insertIfNew(record('old@example.invalid','2025-12-27T00:00:00Z'));
 await store.insertIfNew(record('new@example.invalid','2026-12-27T00:00:00Z'));
 const now=Date.parse('2026-12-28T00:00:00Z');
 assert.deepEqual(await purgeExpiredEntries(store,{now}),{eligible:1,removed:0});
 assert.equal((await store.list()).length,2);
 assert.deepEqual(await purgeExpiredEntries(store,{now,apply:true}),{eligible:1,removed:1});
 assert.equal(await store.deleteIfCreatedAt('new@example.invalid','2025-01-01T00:00:00Z'),false);
 assert.equal((await store.list()).length,1);
 assert.deepEqual(await purgeExpiredEntries(store,{now,endedOn:'2026-09-01',apply:true}),{eligible:1,removed:1});
 assert.equal((await store.list()).length,0);
});
test('Firestore retention deletion checks creation time atomically',async()=>{
 let current={createdAt:'new'},deleted=false,transactions=0;
 const ref={};
 const db={collection:()=>({doc:()=>ref}),async runTransaction(callback){
  transactions++;return callback({get:async target=>{assert.equal(target,ref);return {exists:!!current,data:()=>current};},delete:target=>{assert.equal(target,ref);deleted=true;current=null;}});
 }};
 const store=createFirestoreEarlyAccessStore(db);
 assert.equal(await store.deleteIfCreatedAt('fixture@example.invalid','old'),false);
 assert.equal(deleted,false);
 assert.equal(await store.deleteIfCreatedAt('fixture@example.invalid','new'),true);
 assert.equal(deleted,true);
 assert.equal(await store.deleteIfCreatedAt('fixture@example.invalid','new'),false);
 assert.equal(transactions,3);
});
