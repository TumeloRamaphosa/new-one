import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {divisions,rosterFor,reportingLine} from './divisions.js';
import {STARNET_ROOMS} from './data.js';
const agents=JSON.parse(readFileSync(new URL('../../../model-bridge/agents.json',import.meta.url)));
test('all bridge personas assigned once across the floor',()=>{
  assert.deepEqual(Object.keys(divisions),STARNET_ROOMS.map(r=>r.id));
  assert.deepEqual(Object.values(divisions).flat().sort(),agents.map(a=>a.id).sort());
  assert.equal(rosterFor('ship',agents).length,2);
  assert.equal(reportingLine('naledi'),'schpielberg');
  assert.equal(reportingLine('hermes'),'Robusca');
  assert.equal(reportingLine('robusca'),'Founder');
});
