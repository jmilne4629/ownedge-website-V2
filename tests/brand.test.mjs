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
