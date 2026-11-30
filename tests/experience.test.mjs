import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scenarioFor} from '../src/scenarios.mjs';
test('three goals with independently selectable limited schedule',()=>{
 for(const goal of ['strength','speed','endurance']){
  const full=scenarioFor(goal),short=scenarioFor(goal,true);
  assert.equal(full.sessions.length,3);assert.equal(short.sessions.length,2);
  assert.match(short.reason,/pre-written/);
  full.sessions[0][0]='changed';assert.notEqual(scenarioFor(goal).sessions[0][0],'changed');
 }
 assert.throws(()=>scenarioFor('unknown'));
});
test('checkout DOM contract retained and preview labelled',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const id of ['auth-form','auth-ui','signed-in','account-message','subscription','checkout','portal','verify','refresh','email','password','google','apple','signup','reset','signout','limited-time','demo-week','demo-reason','demo-goal','demo-count']){
  assert.equal(html.split('id="'+id+'"').length,2,id);
 }
 assert.match(html,/data-plan="monthly"/);assert.match(html,/data-plan="annual"/);
 assert.match(html,/pre-written demo/);
 assert.match(html,/Paid checkout is currently disabled/);
});
