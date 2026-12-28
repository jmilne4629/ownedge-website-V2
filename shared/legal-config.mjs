import {normalizeEmail} from './early-access-policy.mjs';

// Only public business-identification fields are rendered into the HTML.
// Never pass arbitrary environment variables or credentials into the browser.
const fixture={contactEmail:'contact@example.invalid',legalName:'Example Website Operator',companyNumber:'',registeredOffice:'',registeredIn:'',preview:true};

function requiredText(env,key,max=200){
 const value=typeof env[key]==='string'?env[key].trim():'';
 if(!value||value.length>max||/[\u0000-\u001f\u007f]/.test(value))throw new Error('Set '+key+' to a valid, confirmed public value before building.');
 return value;
}

export function legalConfig(env,{preview=false}={}){
 if(preview)return {...fixture};
 const contactEmail=requiredText(env,'OWNEDGE_PUBLIC_CONTACT_EMAIL',254);
 const legalName=requiredText(env,'OWNEDGE_PUBLIC_LEGAL_NAME');
 const normalized=normalizeEmail(contactEmail);
 if(!normalized||/(?:\.(?:invalid|example|test|localhost)$|(?:^|\.)example\.(?:com|net|org)$)/.test(normalized.split('@')[1]))throw new Error('Set OWNEDGE_PUBLIC_CONTACT_EMAIL to a valid, confirmed public contact email before building.');
 if(/^(?:example website operator|placeholder|your (?:company|name|business))$/i.test(legalName))throw new Error('Set OWNEDGE_PUBLIC_LEGAL_NAME to the confirmed legal operator before building.');
 if(env.OWNEDGE_PUBLIC_RETENTION_APPROVED!=='yes')throw new Error('Confirm the documented early access retention policy and set OWNEDGE_PUBLIC_RETENTION_APPROVED=yes before building.');
 const companyNumber=(env.OWNEDGE_PUBLIC_COMPANY_NUMBER??'').trim();
 const registeredOffice=(env.OWNEDGE_PUBLIC_REGISTERED_OFFICE??'').trim();
 const registeredIn=(env.OWNEDGE_PUBLIC_REGISTERED_IN??'').trim();
 if(/\b(?:ltd|limited|plc|llp)\.?$/i.test(legalName)||companyNumber||registeredOffice||registeredIn){
  requiredText(env,'OWNEDGE_PUBLIC_COMPANY_NUMBER',30);
  requiredText(env,'OWNEDGE_PUBLIC_REGISTERED_OFFICE',400);
  requiredText(env,'OWNEDGE_PUBLIC_REGISTERED_IN',100);
 }
 return {contactEmail,legalName,companyNumber,registeredOffice,registeredIn,preview:false};
}

export function escapeHtml(value){
 return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function contactHref(email){
 const [local,domain]=email.split('@');
 return 'mailto:'+encodeURIComponent(local)+'@'+domain;
}
export function renderLegalHtml(html,config){
 const companyDetails=config.companyNumber
  ? '<p class="company-details">Registered in '+escapeHtml(config.registeredIn)+' · Company number '+escapeHtml(config.companyNumber)+'<br>Registered office: '+escapeHtml(config.registeredOffice)+'</p>'
  : '';
 const values={
  LEGAL_NAME:escapeHtml(config.legalName),
  CONTACT_EMAIL:escapeHtml(config.contactEmail),
  CONTACT_HREF:escapeHtml(contactHref(config.contactEmail)),
  COMPANY_DETAILS:companyDetails,
  PREVIEW_ROBOTS:config.preview?'<meta name="robots" content="noindex, nofollow">':''
 };
 const rendered=html.replace(/\{\{OWNEDGE_([A-Z_]+)\}\}/g,(_marker,key)=>{
  if(!Object.hasOwn(values,key))throw new Error('Unknown public legal template field: '+key);
  return values[key];
 });
 return rendered;
}
