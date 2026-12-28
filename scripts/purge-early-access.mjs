import {operatorStore} from './early-access-operator.mjs';
import {purgeExpiredEntries} from './early-access-retention.mjs';
try{
 const args=process.argv.slice(2);
 if(args.length>1||(args.length===1&&args[0]!=='--apply'))throw new Error('Usage');
 const apply=args[0]==='--apply';
 const result=await purgeExpiredEntries(operatorStore(),{endedOn:process.env.OWNEDGE_LAUNCH_EMAILS_ENDED_ON,apply});
 console.log(apply?'Retention cleanup complete: '+result.removed+' entries removed.':'Dry run: '+result.eligible+' entries eligible for deletion. Use --apply to remove them.');
}catch{
 console.error('Retention cleanup failed. Check the website-only project, Google login, stored records and confirmed mailing end date.');
 process.exitCode=1;
}
