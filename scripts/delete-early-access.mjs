import {createInterface} from 'node:readline/promises';
import {deleteEarlyAccess,operatorStore} from './early-access-operator.mjs';
const rl=createInterface({input:process.stdin,output:process.stdout,terminal:false});
try{
 if(process.argv.length!==2)throw new Error('Usage');
 const store=operatorStore();
 const email=await rl.question('Email to remove: ');
 await deleteEarlyAccess(store,email);
 console.log('Deletion request completed.');
}catch{
 console.error('Deletion failed. Check Google login, website project settings and the address format.');
 process.exitCode=1;
}finally{rl.close();}
