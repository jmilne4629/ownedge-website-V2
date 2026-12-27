import {realpath,writeFile} from 'node:fs/promises';
import {dirname,isAbsolute,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openWebsiteEarlyAccessStore,websiteProjectId} from '../server/early-access-store.mjs';
import {normalizeEmail} from '../shared/early-access-policy.mjs';

const repoRoot=fileURLToPath(new URL('../',import.meta.url));
export async function exportPrivateEarlyAccess(store,output,root=repoRoot){
 if(typeof output!=='string'||!isAbsolute(output))throw new Error('Use an absolute file path outside the repository.');
 const repo=await realpath(root);
 const canonical=resolve(await realpath(dirname(output)),output.split(sep).at(-1));
 const rel=relative(repo,canonical);
 if(!rel||(!rel.startsWith('..'+sep)&&rel!=='..'&&!isAbsolute(rel)))throw new Error('Export must be outside the repository.');
 const entries=await store.list();
 const records=entries.map(({email,createdAt,consentVersion,over16})=>({email,createdAt,consentVersion,over16}));
 await writeFile(canonical,JSON.stringify(records,null,2)+'\n',{flag:'wx',mode:0o600});
 return records.length;
}
export function operatorStore(env=process.env){
 if(env.EARLY_ACCESS_STORAGE!=='firestore'||env.GOOGLE_APPLICATION_CREDENTIALS||env.FIRESTORE_EMULATOR_HOST)throw new Error('Use your own Google application-default login and explicitly confirmed website project.');
 return openWebsiteEarlyAccessStore(websiteProjectId(env));
}
export async function deleteEarlyAccess(store,value){
 const email=normalizeEmail(value);
 if(!email)throw new Error('Enter a valid email address.');
 await store.deleteByEmail(email);
}
