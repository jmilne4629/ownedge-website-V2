import {initializeApp} from 'firebase/app';
import {getAuth,setPersistence,inMemoryPersistence,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail,signInWithPopup,GoogleAuthProvider,OAuthProvider,onAuthStateChanged,signOut} from 'firebase/auth';

const $=id=>document.getElementById(id);
const show=(id,value)=>{$(id).hidden=!value;};
const message=text=>{$('account-message').textContent=text;};
let auth=null,selected='monthly',busy=false;
const plans={monthly:'£9.99 monthly',annual:'£100 annually'};
function choose(plan){
 if(!Object.hasOwn(plans,plan))return;
 selected=plan;
 document.querySelectorAll('.plan').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.plan===plan)));
 $('checkout').textContent='Test checkout · '+plans[plan];
 if(!auth)message('Selected: '+plans[plan]+'. Preview only; payments are not available.');
 else if(!auth.currentUser)message('Selected: '+plans[plan]+'. Sign in with your test OwnEdge account.');
}
document.querySelectorAll('.plan').forEach(b=>b.addEventListener('click',()=>{choose(b.dataset.plan);location.hash='account';}));
choose(selected);
async function request(path,method='GET',body){
 const user=auth?.currentUser;
 if(!user)throw new Error('Please sign in first.');
 const token=await user.getIdToken(true);
 const r=await fetch(path,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 let data;try{data=await r.json()}catch{throw new Error('Request unavailable. Please try again.');}
 if(!r.ok)throw new Error(data.error||'Request unavailable.');
 return data;
}
function updateButtons(){
 $('checkout').disabled=busy||!auth?.currentUser?.emailVerified;
 for(const id of ['signup','reset','google','apple','refresh','portal','verify','signout'])$(id).disabled=busy;
}
async function action(fn,fallback='Something went wrong. Please check your details and try again.'){
 if(busy)return;
 busy=true;updateButtons();
 try{await fn()}catch(e){message(e?.code?.startsWith('auth/')?fallback:(e instanceof Error?e.message:fallback));}
 finally{busy=false;updateButtons();}
}
async function refresh(){
 const user=auth?.currentUser;
 if(!user)return;
 await user.reload();
 if(auth.currentUser!==user)return;
 $('identity').textContent=user.email||'Signed-in account';
 show('verify',!user.emailVerified);
 show('portal',false);
 if(!user.emailVerified){
  $('subscription').textContent='Email verification required before test checkout.';
  message('Verify your email, then refresh access.');return;
 }
 const s=await request('/api/subscription');
 if(auth.currentUser!==user)return;
 $('subscription').textContent=s.active?'Test access recorded until '+new Date(s.validUntilMs).toLocaleDateString('en-GB')+(s.cancelAtPeriodEnd?' · cancellation scheduled':''):'No active test entitlement recorded. If you just completed checkout, wait for the server to process the payment, then refresh.';
 show('portal',Boolean(s.hasBillingAccount||s.observedAtMs||s.active));
 message('Test environment. No real payment or app access is granted by this preview.');
}
async function start(){
 try{
  const r=await fetch('/api/config',{cache:'no-store'});
  if(!r.ok)throw new Error();
  const cfg=await r.json();
  if(!cfg.enabled)return;
  if(cfg.mode!=='test')throw new Error();
  auth=getAuth(initializeApp(cfg.firebase));
  await setPersistence(auth,inMemoryPersistence);
  $('mode').textContent='STRIPE TEST MODE';
  show('auth-ui',true);
  show('google',cfg.google);
  show('apple',cfg.apple);
  message('Sign in using a dedicated staging OwnEdge account. Do not enter real payment details.');
  onAuthStateChanged(auth,user=>{
   show('auth-ui',!user);
   show('signed-in',!!user);
   if(user){refresh().catch(()=>message('Unable to read account status. Try Refresh access.')).finally(updateButtons);}
   else{ $('identity').textContent=''; $('subscription').textContent=''; message('Sign in with your staging OwnEdge account.');updateButtons();}
  });
  if(new URLSearchParams(location.search).get('checkout')==='returned')message('Checkout returned. Sign in to check server-recorded test entitlement. Returning alone does not grant access.');
 }catch{auth=null;show('auth-ui',false);show('signed-in',false);message('Account services are not configured. No live checkout is available.');}
}
function credentials(){
 if(!$('auth-form').reportValidity())throw new Error('Enter a valid email and password.');
 return [$('email').value.trim(),$('password').value];
}
$('auth-form').addEventListener('submit',e=>{e.preventDefault();action(async()=>{await signInWithEmailAndPassword(auth,...credentials());$('password').value='';});});
$('signup').addEventListener('click',()=>action(async()=>{
 const r=await createUserWithEmailAndPassword(auth,...credentials());$('password').value='';
 await sendEmailVerification(r.user);message('Check your email to verify your test account.');
}));
$('reset').addEventListener('click',()=>action(async()=>{
 if(!$('email').reportValidity())return;
 try{await sendPasswordResetEmail(auth,$('email').value.trim())}catch(e){if(!['auth/user-not-found','auth/invalid-credential'].includes(e.code))throw e;}
 message('If the account exists and can use password sign-in, a reset email has been requested.');
}));
$('google').addEventListener('click',()=>action(()=>signInWithPopup(auth,new GoogleAuthProvider())));
$('apple').addEventListener('click',()=>action(()=>signInWithPopup(auth,new OAuthProvider('apple.com'))));
$('verify').addEventListener('click',()=>action(async()=>{await sendEmailVerification(auth.currentUser);message('Verification email requested.');}));
$('refresh').addEventListener('click',()=>action(refresh));
$('signout').addEventListener('click',()=>action(()=>signOut(auth)));
function redirect(url,host){
 const u=new URL(url);
 if(u.protocol!=='https:'||u.hostname!==host||u.username||u.password||u.port)throw new Error('Unexpected checkout destination.');
 location.assign(u.href);
}
$('checkout').addEventListener('click',()=>action(async()=>redirect((await request('/api/checkout','POST',{plan:selected})).url,'checkout.stripe.com')));
$('portal').addEventListener('click',()=>action(async()=>redirect((await request('/api/portal','POST',{})).url,'billing.stripe.com')));
start();
