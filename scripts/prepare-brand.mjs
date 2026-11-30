// Copy only the existing public OwnEdge logo; verify exact Git blob hash.
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const url='https://raw.githubusercontent.com/jmilne4629/Ownedge-Website/3800c9e23a47f854480f6d3751feb646fa97eba4/ownedge%20logo%20no%20background.PNG';
const target=new URL('../public/ownedge-logo.png',import.meta.url);
const expected='2d9e9008efd02a98233fa013bda9c618431b205a';
const verify=b=>b.length===1465188&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')===expected;
let cached;try{cached=await readFile(target)}catch(e){if(e.code!=='ENOENT')throw e;}
if(cached&&verify(cached)){console.log('Verified existing OwnEdge logo');}
else{
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new Error('Unable to retrieve pinned public brand asset: '+response.status);
 const bytes=Buffer.from(await response.arrayBuffer());
 if(!verify(bytes))throw new Error('Brand asset checksum mismatch');
 await mkdir(new URL('../public/',import.meta.url),{recursive:true});
 await writeFile(target,bytes);
 console.log('Verified original OwnEdge logo');
}
