export function compareCost(rate,frequency){
 if(!Number.isInteger(rate)||rate<15||rate>100||rate%5!==0||!Number.isInteger(frequency)||frequency<1||frequency>12)throw new RangeError('Invalid comparison inputs');
 const coachingPence=rate*frequency*100,membershipPence=999;
 return {coachingPence,membershipPence,differencePence:coachingPence-membershipPence};
}
