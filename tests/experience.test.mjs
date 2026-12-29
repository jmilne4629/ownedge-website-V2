import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scenarioFor} from '../src/scenarios.mjs';

test('three goals with independently selectable limited schedule',()=>{
 for(const goal of ['strength','speed','endurance']){
  const full=scenarioFor(goal),short=scenarioFor(goal,true);
  assert.equal(full.sessions.length,3);assert.equal(short.sessions.length,2);
  assert.match(short.reason,/pre-written/);
  for(const [day] of full.sessions)assert.ok(!['TUE','THU','SAT'].includes(day),'Individual sessions must not use fixed team or match days in this example');
  assert.equal(short.sessions.at(-1)[2],'Recovery');
  full.sessions[0][0]='changed';assert.notEqual(scenarioFor(goal).sessions[0][0],'changed');
 }
 assert.throws(()=>scenarioFor('unknown'));
});

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('staging checkout DOM contract retained and hidden until enabled',()=>{
 for(const id of ['account','test-plan','auth-form','auth-ui','signed-in','account-message','subscription','checkout','portal','verify','refresh','email','password','google','apple','signup','reset','signout','limited-time','demo-week','demo-reason','demo-goal','demo-count']){
  assert.equal(html.split('id="'+id+'"').length,2,id);
 }
 assert.match(html,/<section id="account"[^>]*data-billing-only hidden>/);
 assert.equal((html.match(/href="#account" data-billing-only hidden/g)??[]).length,2);
 assert.match(html,/<option value="monthly">Monthly test plan<\/option>/);
 assert.match(html,/<option value="annual">Annual test plan<\/option>/);
 assert.match(html,/pre-written demo/);
});
test('football-first launch copy has no obsolete plan sales UI and links resolve',()=>{
 assert.match(html,/YOUR TRAINING\.<br><em>BUILT AROUND YOU\./);
 assert.match(html,/Get a free four-week training programme made personally for you, built around your position/);
 assert.match(html,/<summary>What is free\?<\/summary>/);
 assert.match(html,/four-week training programme made personally for them, and can have it adjusted once, for free\. You do not need to join the launch list/);
 assert.match(html,/<em>Get launch updates\.<\/em>/);
 const signup=html.match(/<section id="early-access"[^>]*>[\s\S]*?<\/section>/)?.[0]??'';
 assert.match(signup,/Join the launch list and we will email you about the launch/);
 assert.doesNotMatch(signup,/free (?:personalised |training )?programme|free offer|free of charge/i);
 assert.match(html,/After that, a subscription keeps your training adjusting to you\./);
 assert.doesNotMatch(html,/free at launch|free when it launches|OwnEdge (?:is|will be) free/i);
 assert.match(html,/Sign-up is opening soon\./);
 assert.doesNotMatch(html,/£|\bGBP\b|price-card|#pricing|coach-rate|data-plan|membership|free trial|EdgeAI/i);
 assert.doesNotMatch(html,/src="\/src\/performance\.js"/);
 for(const [,id] of html.matchAll(/href="#([^"]+)"/g)){
  assert.ok(html.includes('id="'+id+'"'),'Unresolved link: #'+id);
 }
 for(const [,href,text] of html.matchAll(/<a href="([^"]+)" class="btn[^"]*primary[^"]*">([^<]+)<\/a>/g)){
  assert.equal(href,'#early-access');
  assert.equal(text,'Get launch updates');
 }
 assert.equal((html.match(/<details>/g)??[]).length,6);
 for(const feature of ['team training','match days','EdgeWise','live weight suggestions','rest timers','fitness tests','recovery check-ins','Apple Health','Health Connect','not medical advice']){
  assert.ok(html.toLowerCase().includes(feature.toLowerCase()),feature);
 }
});
