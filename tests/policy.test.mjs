import test from 'node:test';
import assert from 'node:assert/strict';
import {PLANS,validUid,checkPrice,deriveEntitlement,blockingSubscription,config,customerId} from '../server/policy.mjs';
const price={id:'price_month',livemode:false,active:true,currency:'gbp',unit_amount:999,recurring:{interval:'month',interval_count:1,usage_type:'licensed'}};
const now=1700000000000;
const ids={monthly:'price_month',annual:'price_year'};
const sub={id:'sub_1',livemode:false,status:'active',items:{data:[{price,quantity:1,current_period_end:1700003600}],has_more:false}};
test('default disabled and real key rejected',()=>{
 assert.deepEqual(config({}),{enabled:false});
 const env={BILLING_ENABLED:'yes',SITE_ORIGIN:'https://preview.example',FIREBASE_PROJECT_ID:'example-staging',FIREBASE_WEB_API_KEY:'fake',FIREBASE_AUTH_DOMAIN:'example.firebaseapp.com',FIREBASE_WEB_APP_ID:'fake',STRIPE_TEST_SECRET_KEY:'sk_live_fake',STRIPE_TEST_WEBHOOK_SECRET:'whsec_fake',STRIPE_TEST_MONTHLY_PRICE:'price_month',STRIPE_TEST_ANNUAL_PRICE:'price_year'};
 assert.throws(()=>config(env),/test credentials/);
 env.STRIPE_TEST_SECRET_KEY='sk_test_fake';assert.equal(config(env).enabled,true);
});
test('price strictly matches server catalogue',()=>{
 assert.equal(checkPrice(price,'monthly'),'price_month');
 assert.throws(()=>checkPrice({...price,unit_amount:1},'monthly'));
 assert.throws(()=>checkPrice({...price,livemode:true},'monthly'));
 assert.throws(()=>checkPrice(price,'annual'));
});
test('only eligible active period grants test entitlement',()=>{
 const e=deriveEntitlement([sub],ids,now);assert.equal(e.active,true);assert.equal(e.plan,'monthly');assert.equal(e.validUntilMs,1700003600000);
 assert.equal(deriveEntitlement([sub],ids,1700003600000).active,false);
 for(const status of ['past_due','unpaid','incomplete','trialing','canceled','paused'])assert.equal(deriveEntitlement([{...sub,status}],ids,now).active,false);
 assert.equal(deriveEntitlement([{...sub,livemode:true}],ids,now).active,false);
 assert.equal(deriveEntitlement([{...sub,pause_collection:{behavior:'void'}}],ids,now).active,false);
 assert.equal(deriveEntitlement([sub],{monthly:'price_other'},now).active,false);
});
test('scheduled cancellation keeps paid term; conflicting subscriptions flagged',()=>{
 assert.equal(deriveEntitlement([{...sub,cancel_at_period_end:true}],ids,now).cancelAtPeriodEnd,true);
 assert.equal(deriveEntitlement([sub,{...sub,id:'sub_2'}],ids,now).conflict,true);
});
test('duplicate payment protection, uid and event checks',()=>{
 assert.equal(blockingSubscription([sub]),true);assert.equal(blockingSubscription([{status:'canceled'}]),false);
 assert.equal(blockingSubscription([{status:'incomplete'}]),true);
 assert.equal(validUid('abc123'),true);assert.equal(validUid('a/b'),false);assert.equal(validUid('..'),false);
 assert.equal(customerId({data:{object:{customer:'cus_123'}}}),'cus_123');assert.equal(customerId({data:{object:{customer:'../x'}}}),null);
});
