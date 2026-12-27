const SCENARIOS=Object.freeze({
 strength:{title:'Strength & power',sessions:[['MON','Strength','Gym'],['WED','Upper body','Gym'],['FRI','Mobility','Recovery']],reason:'This pre-written example puts a gym session earlier in the match week and keeps Friday light. Your actual plan depends on your own training context.'},
 speed:{title:'Speed & agility',sessions:[['MON','Acceleration','Pitch'],['WED','Movement practice','Pitch'],['FRI','Mobility','Recovery']],reason:'This example places individual speed work earlier in the week around team sessions and the Saturday match. Actual intensity depends on your schedule and training history.'},
 endurance:{title:'Endurance',sessions:[['MON','Easy aerobic','Cardio'],['WED','Aerobic focus','Cardio'],['FRI','Mobility','Recovery']],reason:'This example uses earlier individual sessions and keeps the day before the match light. Actual training load depends on your experience and recovery.'}
});
export function scenarioFor(goal,limited=false){
 if(!Object.hasOwn(SCENARIOS,goal))throw new Error('Unknown preview goal');
 const s=SCENARIOS[goal];
 return {title:s.title,sessions:(limited?[s.sessions[0],s.sessions[2]]:s.sessions).map(a=>[...a]),
 reason:limited?'A tighter match week might mean fewer individual sessions rather than trying to fit every session in. Team training and the match remain fixed. This is a pre-written demonstration, not a generated prescription.':s.reason};
}
