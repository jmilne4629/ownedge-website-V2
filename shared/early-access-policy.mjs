// Shared by the form, API and operator tools. Bump the version when wording changes.
export const EARLY_ACCESS_CONSENT_VERSION='2026-12-27.v1';
export const EARLY_ACCESS_CONSENT_TEXT="I agree to receive emails about OwnEdge's launch.";
export const EARLY_ACCESS_AGE_TEXT="I'm 16 or over";
export const EARLY_ACCESS_SUCCESS="Thanks for joining the early access list.";

export function normalizeEmail(value){
 if(typeof value!=='string'||value.length>512)return null;
 const email=value.trim().toLowerCase();
 if(email.length>254)return null;
 const parts=email.split('@');
 if(parts.length!==2)return null;
 const [local,domain]=parts;
 if(!local||local.length>64||!(/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/).test(local)||local.startsWith('.')||local.endsWith('.')||local.includes('..'))return null;
 const labels=domain.split('.');
 if(labels.length<2||labels.some(label=>!(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/).test(label)))return null;
 if(!/^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(labels.at(-1)))return null;
 return email;
}
export function validateEarlyAccessFields({email,over16,consent}={}){
 const errors={};
 const normalizedEmail=normalizeEmail(email);
 if(!normalizedEmail)errors.email='Enter a valid email address.';
 if(over16!==true)errors.over16='Confirm that you are 16 or over.';
 if(consent!==true)errors.consent='Agree to receive launch emails to join the list.';
 return {email:normalizedEmail,errors};
}
