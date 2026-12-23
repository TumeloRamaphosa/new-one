export const divisions = {
  command: ['robusca','jarvis','legalize','adam-smasher'],
  factory: ['cindy','dc-engineer','automeat'],
  comms: ['openclaw','phathu','dealeo'],
  showtime: ['schpielberg','naledi','studbot'],
  arcade: ['gamer','stud-bot'],
  ship: ['hermes','sentinel']
};
export function rosterFor(room,agents) {
  if(!room) return agents;
  return agents.filter(a=>divisions[room]?.includes(a.id));
}
export function reportingLine(id) {
  const room=Object.keys(divisions).find(key=>divisions[key].includes(id));
  if(!room) return 'Unassigned';
  const lead=divisions[room][0];
  return id==='robusca'?'Founder':id===lead?'Robusca':lead;
}
