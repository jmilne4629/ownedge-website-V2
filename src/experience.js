import '@fontsource/bebas-neue/latin-400.css';
import {scenarioFor} from './scenarios.mjs';
let selected='strength';
const choices=[...document.querySelectorAll('[data-scenario]')];
const limited=document.getElementById('limited-time');
function update(){
 const scenario=scenarioFor(selected,limited.checked);
 for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.scenario===selected));
 document.getElementById('demo-goal').textContent=scenario.title;
 document.getElementById('demo-count').textContent=scenario.sessions.length+' SESSIONS';
 const week=document.getElementById('demo-week');
 const nodes=scenario.sessions.map(([day,title,context])=>{
  const card=document.createElement('div');
  for(const [tag,value] of [['span',day],['b',title],['small',context]]){
   const el=document.createElement(tag);el.textContent=value;card.append(el);
  }
  return card;
 });
 week.replaceChildren(...nodes);
 document.getElementById('demo-reason').textContent=scenario.reason;
}
for(const b of choices)b.addEventListener('click',()=>{selected=b.dataset.scenario;update();});
limited.addEventListener('change',update);
update();
