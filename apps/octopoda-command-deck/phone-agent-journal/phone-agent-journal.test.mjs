import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync, renameSync, existsSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {PhoneAgentJournal,classifyStorage} from './phone-agent-journal.mjs';

const makeRequest=(requestId='synthetic-1')=>({requestId,attemptId:'attempt-1',
  target:{agentId:'cursor-a',hostId:'host-a',workspaceId:'lab-a'},operation:'draft',label:'Synthetic note'});
const ack=q=>({requestId:q.requestId,attemptId:q.attemptId,target:q.target,taskId:'task-1'});
const hash=s=>createHash('sha256').update(s).digest('hex');
const artifact='Mock approved fixture artifact';
function offered(q){return {...ack(q),evidenceRef:'artifact-1',sha256:hash(artifact),summary:artifact};}
function adapter(dir){
  const path=join(dir,'journal.json');
  return {getItem:()=>existsSync(path)?readFileSync(path,'utf8'):null,
    setItem:(_k,v)=>{writeFileSync(path+'.tmp',v,{mode:0o600});renameSync(path+'.tmp',path);}};
}
function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'phone-journal-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return {dir, get journal(){return new PhoneAgentJournal(adapter(dir));}};
}
async function accepted(j,q=makeRequest()){
  j.enqueue(q);await j.submit(q.requestId,async v=>ack(v));return q;
}
test('offline enqueue persists through restart and identical replay creates one record',t=>{
  const f=fixture(t),q=makeRequest();f.journal.enqueue(q);
  assert.equal(f.journal.get(q.requestId).phase,'queued');
  f.journal.enqueue(q);assert.equal(f.journal.list().length,1);
});
test('changed replay is held and original request is retained',t=>{
  const f=fixture(t),q=makeRequest();f.journal.enqueue(q);
  assert.throws(()=>f.journal.enqueue({...q,label:'Other request'}),/mismatch/);
  const r=f.journal.get(q.requestId);assert.equal(r.phase,'held');assert.deepEqual(r.request,q);
});
test('lost acknowledgement on a durable fixture dispatcher retries same key once across restart',async t=>{
  const f=fixture(t),q=makeRequest(),remote=join(f.dir,'fixture-remote.json');
  f.journal.enqueue(q);
  let calls=0;
  async function fixtureDispatcher(v){
    calls++;
    const db=existsSync(remote)?JSON.parse(readFileSync(remote,'utf8')):{};
    if (db[v.requestId]) {
      assert.deepEqual(db[v.requestId].request,v);return db[v.requestId].ack;
    }
    db[v.requestId]={request:v,ack:ack(v)};writeFileSync(remote,JSON.stringify(db));
    throw new Error('simulated response lost after commit');
  }
  assert.equal((await f.journal.submit(q.requestId,fixtureDispatcher)).outcome,'unknown');
  assert.equal(f.journal.get(q.requestId).phase,'submitting');
  assert.equal((await f.journal.submit(q.requestId,fixtureDispatcher)).outcome,'accepted');
  assert.equal(calls,2);assert.equal(Object.keys(JSON.parse(readFileSync(remote,'utf8'))).length,1);
  assert.equal(f.journal.list().length,1);
  await assert.rejects(()=>f.journal.submit(q.requestId,fixtureDispatcher),/not submit-ready/);
});
test('a named different agent/host/workspace acknowledgement is held',async t=>{
  const f=fixture(t),q=makeRequest();f.journal.enqueue(q);
  const r=await f.journal.submit(q.requestId,async v=>({...ack(v),target:{...v.target,hostId:'other-host'}}));
  assert.equal(r.outcome,'held');assert.equal(f.journal.get(q.requestId).ack,null);
});
test('stale attempt result is held without calling verifier',async t=>{
  const f=fixture(t),j=f.journal,q=await accepted(j);
  let calls=0;const r=await j.reviewReceipt(q.requestId,{...offered(q),attemptId:'attempt-0'},async x=>{calls++;return x;});
  assert.equal(calls,0);assert.equal(r.outcome,'held');
});
test('actual artifact is reopened and hashed, receipt persists, identical replay is idempotent',async t=>{
  const f=fixture(t),q=await accepted(f.journal),p=join(f.dir,'artifact-1.txt');
  writeFileSync(p,artifact);
  const verifier=async x=>{
    assert.equal(x.evidenceRef,'artifact-1');
    const s=readFileSync(p,'utf8');return {...ack(q),evidenceRef:'artifact-1',sha256:hash(s),summary:s};
  };
  assert.equal((await f.journal.reviewReceipt(q.requestId,offered(q),verifier)).outcome,'review-ready');
  const before=f.journal.get(q.requestId);
  assert.equal((await f.journal.reviewReceipt(q.requestId,offered(q),verifier)).outcome,'review-ready');
  assert.deepEqual(f.journal.get(q.requestId),before);
  assert.equal(before.receipt.summary,artifact);
});
test('changed actual artifact digest is held',async t=>{
  const f=fixture(t),q=await accepted(f.journal);
  const p=join(f.dir,'artifact-1.txt');writeFileSync(p,'Changed artifact');
  const result=await f.journal.reviewReceipt(q.requestId,offered(q),async ()=>{
    const s=readFileSync(p,'utf8');return {...offered(q),sha256:hash(s),summary:s};
  });
  assert.equal(result.outcome,'held');assert.equal(f.journal.get(q.requestId).receipt,null);
});
test('cannot enqueue an arbitrary command or extra credential field',t=>{
  const f=fixture(t),q=makeRequest();
  assert.throws(()=>f.journal.enqueue({...q,operation:'shell'}),/not permitted/);
  assert.throws(()=>f.journal.enqueue({...q,token:'synthetic-secret'}),/invalid fields/);
  assert.equal(f.journal.list().length,0);
});
test('storage unavailable stays unknown; model and work protected; cache only preview',()=>{
  const s=classifyStorage({totalBytes:10000,freeBytes:null,items:[
    {id:'a',label:'App cache',kind:'app-cache',bytes:20},
    {id:'b',label:'Local model',kind:'model-weights',bytes:986},
    {id:'c',label:'Agent work',kind:'agent-work',bytes:null},
    {id:'d',label:'Other app',kind:'other-app-cache',bytes:null},
    {id:'e',label:'Unknown',kind:'unknown',bytes:null}
  ]});
  assert.equal(s.freeBytes,null);assert.equal(s.measurements,'partial/unavailable');
  assert.deepEqual(s.items.map(x=>x.policy),['preview-only','protect','protect','android-settings-only','protect']);
  assert.equal(s.items[2].measurement,'unavailable');
  assert.equal('reclaimableBytes' in s,false);
});
test('coincident bytes are not summed and invalid/duplicate inputs fail closed',()=>{
  assert.throws(()=>classifyStorage({totalBytes:5,freeBytes:6,items:[]}),/bounds/);
  const x={id:'a',label:'App cache',kind:'app-cache',bytes:1};
  assert.throws(()=>classifyStorage({totalBytes:5,freeBytes:0,items:[x,x]}),/duplicate/);
  assert.throws(()=>classifyStorage({totalBytes:5,freeBytes:0,items:[{...x,bytes:-1}]}),/invalid bytes/);
});
