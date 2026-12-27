import {compareCost} from './value.mjs';
const rate=document.getElementById('coach-rate');
const frequency=document.getElementById('coach-frequency');
const format=new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'});
function render(){
 const v=compareCost(Number(rate.value),Number(frequency.value));
 document.getElementById('rate-value').textContent='£'+rate.value;
 document.getElementById('frequency-value').textContent=frequency.value;
 document.getElementById('coaching-total').textContent=format.format(v.coachingPence/100);
 const bar=document.getElementById('ownedge-cost');
 bar.max=v.coachingPence/100;bar.value=v.membershipPence/100;
 document.getElementById('cost-difference').textContent='Illustrative difference: '+format.format(v.differencePence/100)+'/month.';
}
rate.addEventListener('input',render);frequency.addEventListener('input',render);render();
