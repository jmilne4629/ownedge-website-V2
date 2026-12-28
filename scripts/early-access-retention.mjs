// Operator policy: 12 calendar months from receipt, or 90 days after the
// launch mailing ends, whichever is earlier. Withdrawals use existing deletion.
export function signupExpiry(createdAt){
 const date=new Date(createdAt);
 if(!Number.isFinite(date.getTime()))throw new Error('Invalid sign-up date.');
 const month=date.getUTCMonth();
 date.setUTCFullYear(date.getUTCFullYear()+1);
 if(date.getUTCMonth()!==month)date.setUTCDate(0); // leap day to Feb 28
 return date.getTime();
}
export function campaignExpiry(endedOn,now=Date.now()){
 if(!endedOn)return Infinity;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(endedOn))throw new Error('Use the confirmed launch-mailing end date (YYYY-MM-DD).');
 const date=new Date(endedOn+'T00:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==endedOn||date.getTime()>now)throw new Error('Invalid launch-mailing end date.');
 return date.getTime()+90*86400_000;
}
export async function purgeExpiredEntries(store,{now=Date.now(),endedOn,apply=false}={}){
 const campaign=campaignExpiry(endedOn,now);
 const records=await store.list();
 const expired=records.filter(entry=>Math.min(signupExpiry(entry.createdAt),campaign)<=now);
 let removed=0;
 if(apply)for(const entry of expired){
  if(await store.deleteIfCreatedAt(entry.email,entry.createdAt))removed++;
 }
 return {eligible:expired.length,removed};
}
