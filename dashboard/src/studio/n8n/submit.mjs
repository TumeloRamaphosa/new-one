import {readFileSync} from 'node:fs';
import {companies} from '../director.js';
const file=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)));
const campaign=JSON.parse(readFileSync(process.argv[2],'utf8'));
const workflow=file('./Studex-Drafts.json');
const execute=new Function('$input',workflow.nodes.find(n=>n.id==='4').parameters.jsCode);
const expected=execute({first:()=>({json:{body:campaign}})}).map(r=>r.json);
if(!companies.includes(campaign.company)) throw Error('Company mismatch');
if(process.argv.includes('--submit')){
  const url=new URL(process.env.STUDEX_DRAFT_URL);
  const token=process.env.STUDEX_DRAFT_TOKEN;
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!token||!url.pathname.endsWith('/studex-creative-drafts'))throw Error('Check private HTTPS webhook and header credential');
  const {company,episode,revision,assetId,caption,channels}=campaign;
  const res=await fetch(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-Studex-Key':token},body:JSON.stringify({company,episode,revision,assetId,caption,channels}),signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error('Intake failed '+res.status);
  const result=await res.json();
  if(!Array.isArray(result)||result.length!==expected.length||result.some((r,i)=>r.key!==expected[i].key||r.publish!==false||r.state!=='NEEDS_REVIEW'))throw Error('Review response mismatch');
  console.log(JSON.stringify(result,null,2));
}else console.log(JSON.stringify(expected,null,2));
