const SCENARIOS=Object.freeze({
 strength:{title:'Strength & power',sessions:[['MON','Strength','Gym'],['WED','Power','Gym'],['FRI','Full body','Gym']],reason:'A strength-focused example alternates training emphases and leaves time between harder sessions. Actual programming depends on your training context.'},
 speed:{title:'Speed & agility',sessions:[['MON','Acceleration','Track'],['WED','Movement quality','Field'],['FRI','Speed practice','Track']],reason:'A speed-focused example separates movement practice and faster work so the schedule has a clear purpose. Actual session intensity needs individual assessment.'},
 endurance:{title:'Endurance',sessions:[['MON','Easy aerobic','Cardio'],['WED','Aerobic focus','Cardio'],['SAT','Longer session','Cardio']],reason:'An endurance-focused example varies session duration and purpose. Actual training load should reflect experience, goals and recovery.'}
});
export function scenarioFor(goal,limited=false){
 if(!Object.hasOwn(SCENARIOS,goal))throw new Error('Unknown preview goal');
 const s=SCENARIOS[goal];
 return {title:s.title,sessions:(limited?[s.sessions[0],s.sessions[2]]:s.sessions).map(a=>[...a]),
 reason:limited?'A tighter schedule might mean fewer sessions rather than squeezing every planned session into less time. This is a pre-written demonstration, not a generated prescription.':s.reason};
}
