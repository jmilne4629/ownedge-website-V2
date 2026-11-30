import {createHash} from 'node:crypto';
export const PLANS=Object.freeze({monthly:{amount:999,interval:'month'},annual:{amount:10000,interval:'year'}});
export const EVENTS=new Set(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','customer.subscription.paused','customer.subscription.resumed','invoice.paid','invoice.payment_failed','invoice.payment_action_required']);
export function validUid(uid){return typeof uid==='string'&&/^[^/\u0000-\u001f]{1,128}$/.test(uid)&&uid!=='.'&&uid!=='..'&&!/^__.*__$/.test(uid)}
export function opaque(uid){return createHash('sha256').update(uid).digest('hex')}
export function checkPrice(price,plan){
 const expected=PLANS[plan];
 if(!expected||!price||price.livemode!==false||!price.active||price.currency!=='gbp'||price.unit_amount!==expected.amount||price.recurring?.interval!==expected.interval||price.recurring?.interval_count!==1||price.recurring?.usage_type!=='licensed') throw new Error('Test price does not match approved preview plan');
 return price.id;
}
export function deriveEntitlement(subscriptions,priceIds,now=Date.now()){
 // Conservative preview policy: paid active subscription only; no free trials.
 const candidates=[];
 for(const s of subscriptions){
  if(s.livemode!==false||s.status!=='active'||s.pause_collection||s.items?.data?.length!==1||s.items.has_more)continue;
  const item=s.items.data[0];
  const plan=Object.keys(priceIds).find(k=>priceIds[k]===item.price?.id);
  const end=item.current_period_end??s.current_period_end;
  if(!plan||item.quantity!==1||!Number.isSafeInteger(end)||end*1000<=now)continue;
  candidates.push({plan,validUntilMs:end*1000,subscriptionId:s.id,cancelAtPeriodEnd:Boolean(s.cancel_at_period_end)});
 }
 candidates.sort((a,b)=>b.validUntilMs-a.validUntilMs);
 const best=candidates[0];
 return best?{active:true,...best,conflict:candidates.length>1}:{active:false,plan:null,validUntilMs:null,subscriptionId:null,cancelAtPeriodEnd:false,conflict:false};
}
export function blockingSubscription(subscriptions){
 return subscriptions.some(s=>!['canceled','incomplete_expired'].includes(s.status));
}
export function customerId(event){
 const id=event?.data?.object?.customer;
 return typeof id==='string'&&/^cus_[A-Za-z0-9]+$/.test(id)?id:null;
}
export function config(env){
 const enabled=env.BILLING_ENABLED==='yes';
 if(!enabled)return {enabled:false};
 const required=['SITE_ORIGIN','FIREBASE_PROJECT_ID','FIREBASE_WEB_API_KEY','FIREBASE_AUTH_DOMAIN','FIREBASE_WEB_APP_ID','STRIPE_TEST_SECRET_KEY','STRIPE_TEST_WEBHOOK_SECRET','STRIPE_TEST_MONTHLY_PRICE','STRIPE_TEST_ANNUAL_PRICE'];
 for(const k of required)if(!env[k])throw new Error('Missing configuration: '+k);
 const origin=new URL(env.SITE_ORIGIN);
 if(origin.origin!==env.SITE_ORIGIN||!(origin.protocol==='https:'||(origin.protocol==='http:'&&['localhost','127.0.0.1'].includes(origin.hostname))))throw new Error('Invalid site origin');
 if(!/^sk_test_|^rk_test_/.test(env.STRIPE_TEST_SECRET_KEY)||!/^whsec_/.test(env.STRIPE_TEST_WEBHOOK_SECRET))throw new Error('Only Stripe test credentials permitted');
 if(!/^[a-z0-9-]+$/.test(env.FIREBASE_PROJECT_ID)||!/^([a-z0-9-]+\.)+[a-z0-9-]+$/i.test(env.FIREBASE_AUTH_DOMAIN))throw new Error('Invalid Firebase config');
 if(!/^price_[A-Za-z0-9]+$/.test(env.STRIPE_TEST_MONTHLY_PRICE)||!/^price_[A-Za-z0-9]+$/.test(env.STRIPE_TEST_ANNUAL_PRICE)||env.STRIPE_TEST_MONTHLY_PRICE===env.STRIPE_TEST_ANNUAL_PRICE)throw new Error('Invalid test price IDs');
 return {enabled:true,origin:origin.origin,projectId:env.FIREBASE_PROJECT_ID,publicConfig:{apiKey:env.FIREBASE_WEB_API_KEY,authDomain:env.FIREBASE_AUTH_DOMAIN,projectId:env.FIREBASE_PROJECT_ID,appId:env.FIREBASE_WEB_APP_ID},priceIds:{monthly:env.STRIPE_TEST_MONTHLY_PRICE,annual:env.STRIPE_TEST_ANNUAL_PRICE},key:env.STRIPE_TEST_SECRET_KEY,webhook:env.STRIPE_TEST_WEBHOOK_SECRET,google:env.ENABLE_GOOGLE_AUTH==='yes',apple:env.ENABLE_APPLE_AUTH==='yes'};
}
