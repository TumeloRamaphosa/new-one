// Local-first reference library. No network, credentials, system calls or deletion.
const KEY = 'studex.phone-agent-journal.v1';
const PHASES = new Set(['queued', 'submitting', 'accepted', 'held', 'review-ready']);
const OPS = new Set(['inspect', 'draft', 'review']);
const GROUPS = new Set(['app-cache', 'model-weights', 'agent-work', 'other-app-cache', 'unknown']);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const copy = v => JSON.parse(JSON.stringify(v));
const exact = (o, keys) => {
  if (!o || typeof o !== 'object' || Array.isArray(o) ||
      Object.keys(o).length !== keys.length || !keys.every(k => Object.hasOwn(o, k))) {
    throw new Error('invalid fields');
  }
};
function id(v) {
  if (typeof v !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/.test(v)) throw new Error('invalid identifier');
  return v;
}
function label(v, n=240) {
  if (typeof v !== 'string' || !v.trim() || v.length > n || /[\x00-\x1f\x7f]/.test(v)) throw new Error('invalid label');
  return v;
}
function target(t) {
  exact(t, ['agentId', 'hostId', 'workspaceId']);
  return {agentId:id(t.agentId), hostId:id(t.hostId), workspaceId:id(t.workspaceId)};
}
function request(v) {
  exact(v, ['requestId','attemptId','target','operation','label']);
  if (!OPS.has(v.operation)) throw new Error('operation is not permitted');
  return {requestId:id(v.requestId),attemptId:id(v.attemptId),target:target(v.target),
    operation:v.operation,label:label(v.label)};
}
function identity(v) {
  return {requestId:id(v.requestId),attemptId:id(v.attemptId),target:target(v.target)};
}
function sameIdentity(v, req) {
  return eq(identity(v), identity(req));
}
function acknowledgement(v) {
  exact(v,['requestId','attemptId','target','taskId']);
  return {...identity(v),taskId:id(v.taskId)};
}
function receipt(v) {
  exact(v,['requestId','attemptId','target','taskId','evidenceRef','sha256','summary']);
  if (typeof v.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(v.sha256)) throw new Error('invalid digest');
  return {...identity(v),taskId:id(v.taskId),evidenceRef:id(v.evidenceRef),
    sha256:v.sha256,summary:label(v.summary,1000)};
}

// Single-writer synchronous storage adapter. Persisted state is never authority.
// Use a transactional native adapter when integrating a concurrent mobile client.
export class PhoneAgentJournal {
  constructor(storage) {
    if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function')
      throw new Error('storage adapter required');
    this.storage=storage;
    this.active=new Set();
  }
  _state() {
    const raw=this.storage.getItem(KEY);
    if (raw===null) return {version:1,records:[]};
    const state=JSON.parse(raw);
    if (state?.version!==1 || !Array.isArray(state.records)) throw new Error('unrecognized journal');
    const seen=new Set();
    for (const r of state.records) {
      const req=request(r.request);
      if (seen.has(req.requestId) || !PHASES.has(r.phase)) throw new Error('invalid journal');
      seen.add(req.requestId);
      if (r.ack!==null && (!sameIdentity(acknowledgement(r.ack),req))) throw new Error('invalid stored acknowledgement');
      if (r.receipt!==null && (!r.ack || !sameIdentity(receipt(r.receipt),req) || r.ack.taskId!==r.receipt.taskId))
        throw new Error('invalid stored receipt');
      if ((r.phase==='accepted' && !r.ack) || (r.phase==='review-ready' && !r.receipt)) throw new Error('invalid stored phase');
      if (!Array.isArray(r.events) || !r.events.every(e=>PHASES.has(e) || e==='replay')) throw new Error('invalid events');
    }
    return state;
  }
  _save(s) { this.storage.setItem(KEY,JSON.stringify(s)); }
  _get(s,requestId) {
    const r=s.records.find(x=>x.request.requestId===id(requestId));
    if (!r) throw new Error('request not found');
    return r;
  }
  _step(s,r,phase) { r.phase=phase;r.events.push(phase);this._save(s);return copy(r); }
  list() { return copy(this._state().records); }
  get(requestId) { return copy(this._get(this._state(),requestId)); }
  enqueue(input) {
    const req=request(input), s=this._state();
    const old=s.records.find(x=>x.request.requestId===req.requestId);
    if (old) {
      if (!eq(old.request,req)) {
        this._step(s,old,'held');
        throw new Error('request identity or payload mismatch; held');
      }
      return copy(old); // No duplicate record.
    }
    const r={request:req,phase:'queued',ack:null,receipt:null,events:['queued']};
    s.records.push(r);this._save(s);return copy(r);
  }
  // Caller deliberately invokes this after authenticating its own dispatcher.
  // The dispatcher MUST implement server-side stable-key idempotency and validate
  // the named worker/host/workspace. It is not the existing role-only broker API.
  async submit(requestId,dispatch) {
    if (typeof dispatch!=='function') throw new Error('authenticated dispatcher adapter required');
    if (this.active.has(requestId)) throw new Error('submit already in progress');
    const s=this._state(), r=this._get(s,requestId);
    if (!['queued','submitting'].includes(r.phase)) throw new Error('request not submit-ready');
    this.active.add(requestId);
    try {
      this._step(s,r,'submitting'); // Durable before calling dispatcher.
      let raw;
      try { raw=await dispatch(copy(r.request)); }
      catch { return {outcome:'unknown',record:this.get(requestId)}; } // no automatic re-send
      const fresh=this._state(), current=this._get(fresh,requestId);
      if (current.phase!=='submitting' || !eq(current.request,r.request)) {
        return {outcome:'held',record:this._step(fresh,current,'held')};
      }
      try {
        const ack=acknowledgement(raw);
        if (!sameIdentity(ack,current.request)) throw new Error('mismatch');
        current.ack=ack;
      } catch { return {outcome:'held',record:this._step(fresh,current,'held')}; }
      return {outcome:'accepted',record:this._step(fresh,current,'accepted')};
    } finally {this.active.delete(requestId);}
  }
  // The reopener must authenticate via the private broker, reopen the actual
  // artifact, and compute its digest and summary. It must not echo this receipt.
  // Only a verified artifact becomes review-ready; this is not a release approval.
  async reviewReceipt(requestId,input,reopenArtifact) {
    if (typeof reopenArtifact!=='function') throw new Error('artifact verifier adapter required');
    if (this.active.has(requestId)) throw new Error('transaction already in progress');
    const s=this._state(), r=this._get(s,requestId);
    if (!['accepted','review-ready'].includes(r.phase) || !r.ack) throw new Error('no accepted acknowledgement');
    let offered;
    try {
      offered=receipt(input);
      if (!sameIdentity(offered,r.request) || offered.taskId!==r.ack.taskId ||
          (r.receipt && !eq(r.receipt,offered))) throw new Error('mismatch');
    } catch {return {outcome:'held',record:this._step(s,r,'held')};}
    this.active.add(requestId);
    try {
      let reopened;
      try { reopened=receipt(await reopenArtifact(copy(offered))); }
      catch {
        const f=this._state(), c=this._get(f,requestId);
        return {outcome:'held',record:this._step(f,c,'held')};
      }
      const f=this._state(), c=this._get(f,requestId);
      if (!['accepted','review-ready'].includes(c.phase) || !eq(c.ack,r.ack) ||
          !eq(c.request,r.request) || !eq(reopened,offered) ||
          (c.receipt && !eq(c.receipt,offered))) return {outcome:'held',record:this._step(f,c,'held')};
      if (c.phase==='review-ready' && eq(c.receipt,offered)) return {outcome:'review-ready',record:copy(c)};
      c.receipt=offered;
      return {outcome:'review-ready',record:this._step(f,c,'review-ready')};
    } finally {this.active.delete(requestId);}
  }
}

function bytes(v) {
  if (v===null) return null;
  if (!Number.isSafeInteger(v)||v<0) throw new Error('invalid bytes');
  return v;
}
export function classifyStorage(input) {
  exact(input,['totalBytes','freeBytes','items']);
  const totalBytes=bytes(input.totalBytes),freeBytes=bytes(input.freeBytes);
  if (totalBytes!==null && freeBytes!==null && freeBytes>totalBytes) throw new Error('invalid volume bounds');
  if (!Array.isArray(input.items)) throw new Error('invalid storage items');
  const seen=new Set();
  const items=input.items.map(x=>{
    exact(x,['id','label','kind','bytes']);
    const ident=id(x.id); if(seen.has(ident)) throw new Error('duplicate storage item'); seen.add(ident);
    if (!GROUPS.has(x.kind)) throw new Error('invalid storage group');
    const size=bytes(x.bytes);
    return {id:ident,label:label(x.label),kind:x.kind,bytes:size,
      measurement:size===null?'unavailable':'measured',
      policy:x.kind==='app-cache'?'preview-only':x.kind==='other-app-cache'?'android-settings-only':'protect'};
  });
  return {totalBytes,freeBytes,measurements:totalBytes===null||freeBytes===null?'partial/unavailable':'measured',
    items, note:'Listed sizes may overlap. No deletion, automatic cleanup or reclaimable-total estimate.'};
}
