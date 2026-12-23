import test from 'node:test';
import assert from 'node:assert/strict';
import {produce,companies,cuts} from './director.js';
const job={company:companies[0],brief:'Proof',shots:cuts};
test('six companies, three cuts and isolated fallback',async()=>{
  assert.equal(companies.length,6);
  assert.equal(cuts.length,3);
  const events=[],sent=[];
  await produce(job,async(id,m)=>{
    sent.push(m[0].content);
    if(id==='hermes') return {is_sample:true,content:'FAKE_1'};
    if(id==='openclaw') throw Error();
    return {is_sample:false,content:'PASS_2'};
  },e=>events.push(e.state));
  assert.equal(events.length,10);
  assert.deepEqual(events.filter(x=>x!=='Requesting'),['Sample','Draft','Failed','Draft','Draft']);
  assert(!sent.join('').includes('FAKE_1'));
  assert(sent[2].includes('PASS_2'));
});
test('stop suppresses late reply and downstream work',async()=>{
  let active=true,count=0;
  await produce(job,async()=>{active=false;return {content:'late'}},()=>count++,()=>active);
  assert.equal(count,1);
});
