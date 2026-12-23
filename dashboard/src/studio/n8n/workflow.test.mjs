import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const wf=JSON.parse(readFileSync(new URL('Studex-Drafts.json',import.meta.url)));
const run=(id,json)=>new Function('$input',wf.nodes.find(n=>n.id===id).parameters.jsCode)({first:()=>({json})});
const sample=run('2')[0].json;
test('disabled, authenticated, manual and webhook payloads match',()=>{
  assert.equal(wf.active,false);
  assert.equal(wf.nodes[2].parameters.authentication,'headerAuth');
  assert.deepEqual(run('4',sample),run('4',{body:sample}));
  assert.equal(run('4',sample).length,3);
});
test('deduplicate and ignore injected release flags',()=>{
  const channels='instagram facebook linkedin tiktok youtube x threads website whatsapp telegram discord slack'.split(' ');
  const rows=run('4',{...sample,channels,publish:true});
  assert.equal(rows.length,12);
  assert(rows.every(r=>r.json.publish===false));
  assert.equal(run('4',{...sample,channels:['x','x']}).length,1);
});
test('reject unknown company, invalid destination and path',()=>{
  for(const patch of [{company:'unknown'},{channels:['__proto__']},{assetId:'../bad'}])assert.throws(()=>run('4',{...sample,...patch}));
});
