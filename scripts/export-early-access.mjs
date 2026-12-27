import {exportPrivateEarlyAccess,operatorStore} from './early-access-operator.mjs';
try{
 if(process.argv.length!==3)throw new Error('Usage');
 const count=await exportPrivateEarlyAccess(operatorStore(),process.argv[2]);
 console.log('Private export created ('+count+' entries).');
}catch{
 console.error('Export failed. Check Google login, website project settings and an unused absolute file path outside the repository.');
 process.exitCode=1;
}
