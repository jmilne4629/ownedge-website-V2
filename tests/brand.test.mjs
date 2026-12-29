import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8').toLowerCase();
test('website uses canonical OwnEdge palette',()=>{
 const css=read('src/style.css');
 assert.match(css,/--bg:\s*#000000/);
 assert.match(css,/--accent:\s*#ffc107/);
 assert.match(css,/--ink:\s*#ffffff/);
 assert.match(read('public/mark.svg'),/#ffc107/);
 assert.match(read('index.html'),/name="theme-color" content="#000000"/);
 for(const p of ['src/style.css','public/mark.svg','index.html'])assert.doesNotMatch(read(p),/#(?:d4f750|e1ff80)/);
});

test('the vendored, transparent OwnEdge logo is sharp and under 100 KB',()=>{
 const asset=readFileSync(new URL('../public/ownedge-logo.webp',import.meta.url));
 assert.ok(asset.length<100_000,'Logo must be under 100 KB');
 assert.equal(asset.toString('ascii',0,4),'RIFF');
 assert.equal(asset.toString('ascii',8,16),'WEBPVP8L','Logo must use lossless WebP');
 assert.equal(asset[20],0x2f,'Invalid VP8L header');
 const header=asset.readUInt32LE(21);
 assert.equal((header&0x3fff)+1,512);
 assert.equal(((header>>>14)&0x3fff)+1,512);
 assert.equal((header>>>28)&1,1,'Logo must retain alpha transparency');
 const html=read('index.html');
 assert.equal((html.match(/src="\/ownedge-logo\.webp"/g)??[]).length,3);
 assert.doesNotMatch(html,/ownedge-logo\.png|raw\.githubusercontent\.com/);
 const {scripts}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 assert.equal(scripts.dev,'vite');
 assert.equal(scripts.build,'vite build');
});
