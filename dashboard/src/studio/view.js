import { companies, cuts, produce } from './director.js';
import './view.css';

export function mountStudio(root,send,brainUrl,vault) {
  root.innerHTML = `<section class="panel film">
    <header><small>STUDEX / PRODUCTION 01</small><span id="source">Reading Factory Brain…</span></header>
    <h2>Director’s desk</h2>
    <div class="desk"><div>
      <label>Company<select id="company"></select></label>
      <label>Founder brief<textarea maxlength="1800" rows="4" id="brief">Start with a little StudBot pressing a red switch. Show how our first company became a connected factory. Separate history from fiction.</textarea></label>
      <div class="row"><button id="mic">Speak</button><button id="run">Draft with agents</button><button id="stop" disabled>Stop queue</button></div>
      <p id="notice" role="status">Voice fills the brief. Review before sending to the model bridge. Speech recognition may use a browser service.</p>
      <video controls playsinline id="film"></video>
      <div class="row"><label>Local footage<input type="file" accept="video/*" id="clip"></label><button id="mark">Mark frame</button></div>
      <p id="marks"></p><a id="vault" target="_blank" rel="noopener">Media Vault ↗</a>
    </div><div><small>15 SEC / EDITABLE SHOT LIST</small><div id="cuts"></div>
      <small>AGENT LOG / DRAFTS ONLY</small><pre aria-live="polite" id="feed"></pre>
      <div class="row"><button id="read">Read latest</button><button id="save">Export notes</button></div>
      <p>Local Markdown for Obsidian, Notion import or Git review. No automatic sync, upload, shell commands or deployment.</p>
    </div></div></section>`;
  const $ = id=>root.querySelector('#'+id);
  const panel=root.querySelector('.film');
  const active=()=>panel.isConnected;
  const note=t=>{if(active()) $('notice').textContent=t};
  const video=$('film'), log=$('feed'), fields=[];
  $('vault').href=vault;
  for(const name of companies) $('company').add(new Option(name,name));
  for(const [name,time,lens,action] of cuts) {
    const label=document.createElement('label');
    label.textContent=time+'   /   '+name+'   ·   '+lens;
    const area=document.createElement('textarea');
    area.rows=2; area.maxLength=450; area.value=action;
    fields.push(area); label.append(area); $('cuts').append(label);
  }
  let url,rec,job,token=0,latest='',marks=[],brain='Unavailable';
  fetch(brainUrl).then(r=>r.json()).then(b=>{
    if(!active()) return;
    const modules=(b.brain||b).modules;
    if(!Array.isArray(modules)) throw Error();
    brain=modules.map(m=>m.id).join(', ');
    $('source').textContent='Brain / '+modules.length+' modules';
    $('source').title=brain;
  }).catch(()=>{if(active()) $('source').textContent='Brain offline'});
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  $('mic').onclick=()=>{
    if(!SR) return note('Voice unavailable here. Use keyboard dictation or type.');
    if(rec) return rec.stop();
    try {
      rec=new SR(); rec.lang='en-ZA';
      rec.onresult=e=>{if(active()) $('brief').value=e.results[0][0].transcript.slice(0,1800)};
      rec.onerror=()=>note('Voice unavailable. Please type your brief.');
      rec.onend=()=>{rec=null;if(active()) $('mic').textContent='Speak'};
      rec.start(); $('mic').textContent='Finish';
    } catch {rec=null;note('Could not start microphone. Type instead.')}
  };
  $('clip').onchange=e=>{
    const file=e.target.files[0]; if(!file) return;
    if(url) URL.revokeObjectURL(url);
    marks=[]; $('marks').textContent='';
    url=URL.createObjectURL(file);video.src=url;
  };
  video.onerror=()=>note('Unsupported video. Try a browser-compatible MP4.');
  $('mark').onclick=()=>{
    if(!video.readyState) return note('Load local footage first.');
    marks.push(video.currentTime.toFixed(2)+'s');
    $('marks').textContent=marks.join(' · ');
  };
  const snapshot=()=>({company:$('company').value,brief:$('brief').value.trim(),
    shots:fields.map((f,i)=>[...cuts[i].slice(0,3),f.value])});
  function busy(on){
    for(const el of [$('run'),$('company'),$('brief'),$('mic'),...fields]) el.disabled=on;
    $('stop').disabled=!on;
  }
  $('stop').onclick=()=>{token++;busy(false);note('Remaining queue stopped. The current request may finish.')};
  $('run').onclick=async()=>{
    if(rec) return note('Finish dictation before drafting.');
    if(!snapshot().brief) return note('Add a brief first.');
    const key=++token;
    job=snapshot();log.textContent='';latest='';busy(true);
    note('Requesting drafts. Export before starting another job or leaving.');
    await produce(job,send,e=>{
      latest=e.text||latest;
      log.textContent+=new Date().toISOString().slice(11,19)+' UTC / '+e.id+' / '+e.stage+' / '+e.state+'\n'+(e.text?e.text+'\n\n':'');
      log.scrollTop=log.scrollHeight;
    },()=>active()&&token===key);
    if(active()&&token===key){busy(false);note('Queue ended. Review sample and failed entries before using drafts.')}
  };
  $('read').onclick=()=>{
    if(!latest||!window.speechSynthesis)return note('No readable response or speech support.');
    speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(latest));
  };
  $('save').onclick=()=>{
    const j=snapshot(), a=document.createElement('a');
    const same=JSON.stringify(job)===JSON.stringify(j);
    const md=['# '+j.company+' / Director draft',new Date().toISOString(),j.brief,
      ...j.shots.map(s=>'## '+s.join(' · ')),'Local markers '+marks.join(', '),
      'Factory Brain modules '+brain,'## Agent log',
      same?log.textContent:'Brief changed or not run. No matching agent log.',
      '## Review','- [ ] Continuity and usage rights\n- [ ] Render evidence\n- [ ] Founder approval'].join('\n\n');
    a.href=URL.createObjectURL(new Blob([md],{type:'text/markdown'}));
    a.download=j.company.replaceAll(' ','-')+'-'+Date.now()+'.md';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  return ()=>{token++;rec?.abort();video.pause();if(url)URL.revokeObjectURL(url)};
}
