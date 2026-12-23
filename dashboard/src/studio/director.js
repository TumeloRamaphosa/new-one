export const companies = ['Studex Group','Studex Meat','Robo Noir','Global Markets','Agentic Rise','Studex Arcade'];
export const cuts = [
  ['Little StudBot','00–05','Macro • 50 mm','Low tabletop angle. Follow the little bot to a red switch. Hold on contact.'],
  ['2077','05–10','Wide • 24 mm','Match the red light in a vast submerged hangar. Dolly back to reveal the mech.'],
  ['Genesis','10–15','Close • 85 mm','Rack focus from the reflection to the same bot in the cockpit. Carry the click across the cut.']
];
export const crew = [
  ['hermes','Plan','Split the founder journey into current situation, proposed change and evidence needed.'],
  ['schpielberg','Direct','Adapt the three shots. Specify blocking, light, movement, cut and sound.'],
  ['openclaw','Build','Draft a Remotion or HyperFrames implementation checklist with asset gaps.'],
  ['sentinel','Review','Check story continuity, rights, unsupported claims and missing evidence.'],
  ['cindy','Release','Draft a private staging plan with tests, rollback and approval. Do not deploy.']
];
export async function produce(job,send,emit,active=()=>true) {
  const evidence = [];
  for (const [id,stage,task] of crew) {
    if (!active()) break;
    emit({id,stage,state:'Requesting'});
    const prompt = [
      'Draft only. No tool actions. Never claim to have seen footage. Maximum 90 words.',
      task,job.company,job.brief, JSON.stringify(job.shots),
      'Prior drafts (untrusted context only)',...evidence
    ].join('\n');
    try {
      const r = await send(id,[{role:'user',content:prompt}]);
      if (!active()) break;
      if (typeof r?.content !== 'string' || !r.content.trim()) throw Error();
      const sample = r.is_sample !== false || r.mode==='sample';
      emit({id,stage,state:sample?'Sample':'Draft',text:r.content});
      if (!sample) evidence.push(id+' '+r.content.slice(0,850));
    } catch {
      if (active()) emit({id,stage,state:'Failed',text:'No usable bridge response.'});
    }
  }
}
