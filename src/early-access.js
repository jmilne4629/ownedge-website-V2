import {EARLY_ACCESS_CONSENT_VERSION,EARLY_ACCESS_SUCCESS,validateEarlyAccessFields} from '../shared/early-access-policy.mjs';

const form=document.querySelector('#early-access-form');
const opening=document.querySelector('#early-access-opening');
const success=document.querySelector('#early-access-success');
const alert=document.querySelector('#early-access-error');
const button=form.querySelector('button[type="submit"]');
const fields={email:form.elements.email,over16:form.elements.over16,consent:form.elements.consent};
let submitting=false;

function showErrors(errors){
 let first;
 for(const [key,input] of Object.entries(fields)){
  const el=document.querySelector('#'+input.id+'-error');
  const message=errors[key];
  el.textContent=message??'';
  el.hidden=!message;
  if(message){input.setAttribute('aria-invalid','true');first??=input;}
  else input.removeAttribute('aria-invalid');
 }
 if(first)first.focus();
}
function showAlert(message){
 alert.textContent=message;
 alert.hidden=false;
 alert.focus();
}

async function configure(){
 try{
  const response=await fetch('/api/early-access/config',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
  if(!response.ok)return;
  const config=await response.json();
  if(config.enabled===true&&config.consentVersion===EARLY_ACCESS_CONSENT_VERSION){
   opening.hidden=true;
   form.hidden=false;
  }
 }catch{/* Keep opening-soon visible without exposing errors. */}
}

form.addEventListener('submit',async event=>{
 event.preventDefault();
 if(submitting)return;
 alert.hidden=true;
 const data={email:fields.email.value,over16:fields.over16.checked,consent:fields.consent.checked,consentVersion:EARLY_ACCESS_CONSENT_VERSION,website:form.elements.website.value};
 const checked=validateEarlyAccessFields(data);
 showErrors(checked.errors);
 if(Object.keys(checked.errors).length)return;
 data.email=checked.email;
 submitting=true;
 form.setAttribute('aria-busy','true');
 button.disabled=true;
 button.textContent='Joining…';
 try{
  const response=await fetch('/api/early-access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',signal:AbortSignal.timeout(15000)});
  const result=await response.json();
  if(response.ok&&result.ok===true){
   form.reset();
   form.hidden=true;
   success.textContent=EARLY_ACCESS_SUCCESS;
   success.hidden=false;
   success.focus();
  }else if(response.status===400&&result.fields){
   showErrors(result.fields);
  }else if(response.status===429){
   showAlert('Too many attempts. Please try again later.');
  }else if(response.status===400){
   showAlert('Check your details or reload the page and try again.');
  }else{
   showAlert('Sign-up is temporarily unavailable. Please try again later.');
  }
 }catch{showAlert('Sign-up is temporarily unavailable. Please try again later.');}
 finally{
  submitting=false;
  form.removeAttribute('aria-busy');
  button.disabled=false;
  button.textContent='Join the early access list';
 }
});
configure();
