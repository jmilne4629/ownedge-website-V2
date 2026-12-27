import {randomUUID} from 'node:crypto';
import {FieldValue} from 'firebase-admin/firestore';
import {PLANS,checkPrice,deriveEntitlement,blockingSubscription,opaque,customerId,EVENTS,validUid} from './policy.mjs';

const LEASE_MS=180000;
export class BillingError extends Error{constructor(status,message){super(message);this.status=status}}
export function billingService(db,stripe,cfg){
 const account=uid=>db.collection('web_billing_accounts').doc(uid);
 const link=id=>db.collection('web_billing_customer_links').doc(id);
 const entitlement=uid=>db.collection('web_billing_entitlements').doc(uid);
 const eventRef=id=>db.collection('web_billing_events').doc(id);
 async function locked(uid,work){
  if(!validUid(uid))throw new BillingError(400,'Invalid account');
  const ref=account(uid),token=randomUUID();
  await db.runTransaction(async tx=>{
   const snap=await tx.get(ref),a=snap.data()??{};
   if(a.leaseUntilMs>Date.now())throw new BillingError(409,'Billing update in progress; please retry');
   tx.set(ref,{leaseToken:token,leaseUntilMs:Date.now()+LEASE_MS},{merge:true});
  });
  const fenced=async fn=>db.runTransaction(async tx=>{
   const s=await tx.get(ref);
   if(s.get('leaseToken')!==token||s.get('leaseUntilMs')<=Date.now())throw new BillingError(409,'Billing lease expired; retry');
   return fn(tx,s.data());
  });
  try{return await work(ref,fenced)}
  finally{
   await db.runTransaction(async tx=>{
    const s=await tx.get(ref);
    if(s.get('leaseToken')===token)tx.update(ref,{leaseToken:FieldValue.delete(),leaseUntilMs:FieldValue.delete()});
   }).catch(()=>{}); // Lease expires; no unbounded blocking.
  }
 }
 async function subscriptions(customer){
  const list=await stripe.subscriptions.list({customer,status:'all',limit:100});
  if(list.has_more)throw new BillingError(409,'Billing history requires manual reconciliation');
  return list.data;
 }
 async function getCustomer(uid,ref,fenced){
  let a=(await ref.get()).data();
  if(a.customerId)return a.customerId;
  // Stripe idempotency keys may expire after 24h; stop rather than create a second customer.
  if(a.customerAttemptMs&&Date.now()-a.customerAttemptMs>20*3600000)throw new BillingError(409,'Customer creation requires manual reconciliation');
  if(!a.customerAttemptMs)await fenced((tx)=>tx.set(ref,{customerAttemptMs:Date.now()},{merge:true}));
  const c=await stripe.customers.create({metadata:{ownedge_account:opaque(uid)}},{idempotencyKey:'ownedge-test-customer-'+opaque(uid)});
  if(c.livemode!==false)throw new Error('Unexpected live customer');
  await fenced(async(tx)=>{
   const existing=await tx.get(link(c.id));
   if(existing.exists&&existing.get('uid')!==uid)throw new Error('Customer mapping conflict');
   tx.set(link(c.id),{uid});
   tx.set(ref,{customerId:c.id},{merge:true});
  });
  return c.id;
 }
 async function checkout(uid,plan){
  if(!Object.hasOwn(PLANS,plan))throw new BillingError(400,'Unknown plan');
  const price=checkPrice(await stripe.prices.retrieve(cfg.priceIds[plan]),plan);
  return locked(uid,async(ref,fenced)=>{
   const customer=await getCustomer(uid,ref,fenced);
   if(blockingSubscription(await subscriptions(customer)))throw new BillingError(409,'Existing subscription or unresolved payment; use Manage subscription');
   const sessions=await stripe.checkout.sessions.list({customer,status:'open',limit:10});
   if(sessions.has_more||sessions.data.length>1)throw new BillingError(409,'Multiple open sessions; contact support');
   const existing=sessions.data[0];
   if(existing){
    if(existing.metadata?.plan!==plan||!existing.url)throw new BillingError(409,'Finish or expire the existing checkout before changing plan');
    await fenced(tx=>tx.update(ref,{checkoutAttempt:FieldValue.delete()}));
    return {url:existing.url};
   }
   // Record an attempt before the remote action; retry same key after ambiguity.
   let attempt;
   await fenced((tx,a)=>{
    if(a.checkoutAttempt&&Date.now()-a.checkoutAttempt.at>20*3600000)throw new BillingError(409,'Checkout needs manual reconciliation');
    if(a.checkoutAttempt&&a.checkoutAttempt.plan!==plan)throw new BillingError(409,'Previous checkout attempt unresolved');
    attempt=a.checkoutAttempt??{id:randomUUID(),at:Date.now(),plan};
    tx.set(ref,{checkoutAttempt:attempt},{merge:true});
   });
   const session=await stripe.checkout.sessions.create({mode:'subscription',customer,line_items:[{price,quantity:1}],payment_method_types:['card'],success_url:cfg.origin+'/?checkout=returned#account',cancel_url:cfg.origin+'/#pricing',metadata:{plan},allow_promotion_codes:false},{idempotencyKey:'ownedge-test-checkout-'+attempt.id});
   if(session.livemode!==false||!session.url)throw new Error('Invalid checkout session');
   await fenced(tx=>tx.update(ref,{checkoutAttempt:FieldValue.delete()}));
   return {url:session.url};
  });
 }
 async function portal(uid){
  return locked(uid,async ref=>{
   const customer=(await ref.get()).get('customerId');
   if(!customer)throw new BillingError(404,'No subscription account yet');
   const session=await stripe.billingPortal.sessions.create({customer,return_url:cfg.origin+'/#account'});
   return {url:session.url};
  });
 }
 async function status(uid){
  const [s,a]=await Promise.all([entitlement(uid).get(),account(uid).get()]),v=s.data();
  const active=Boolean(v?.active===true&&Number.isSafeInteger(v.validUntilMs)&&v.validUntilMs>Date.now());
  return {mode:'test',hasBillingAccount:Boolean(a.get('customerId')),active,plan:active?v.plan:null,validUntilMs:active?v.validUntilMs:null,cancelAtPeriodEnd:active&&v.cancelAtPeriodEnd===true,observedAtMs:v?.observedAtMs??null,conflict:v?.conflict===true};
 }
 async function webhook(event){
  if(event.livemode!==false||!EVENTS.has(event.type))return {ignored:true};
  if(!/^evt_[A-Za-z0-9]+$/.test(event.id))throw new Error('Invalid event ID');
  const customer=customerId(event);
  if(!customer)return {ignored:true};
  const mapping=await link(customer).get();
  if(!mapping.exists)return {ignored:true}; // Not one of our mapped customers.
  const uid=mapping.get('uid');
  return locked(uid,async(ref,fenced)=>{
   if((await eventRef(event.id).get()).exists)return {duplicate:true};
   const a=(await ref.get()).data();
   if(a.customerId!==customer)throw new Error('Mapping mismatch');
   // Query current Stripe state under a per-account lease; event ordering is not authoritative.
   const current=await subscriptions(customer);
   const access=deriveEntitlement(current,cfg.priceIds);
   await fenced(async(tx)=>{
    const prior=await tx.get(eventRef(event.id));
    if(prior.exists)return;
    tx.set(entitlement(uid),{schema:'ownedge.web-entitlement.v1',source:'stripe_test',...access,observedAtMs:Date.now(),updatedAt:FieldValue.serverTimestamp()});
    tx.create(eventRef(event.id),{type:event.type,processedAt:FieldValue.serverTimestamp()});
   });
   return {processed:true};
  });
 }
 return {checkout,portal,status,webhook};
}
