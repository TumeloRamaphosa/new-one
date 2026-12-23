import {writeFileSync} from 'node:fs';
import {companies} from '../director.js';
export function prepare(input,allowed) {
  const lanes = {
    instagram:['9:16','Reel','Save this episode.'],
    facebook:['4:5','Feed video','What should we explore next?'],
    linkedin:['4:5','Founder update','How is your team approaching this?'],
    tiktok:['9:16','Short','Which detail did you notice?'],
    youtube:['9:16','Short','Follow the series.'],
    x:['16:9','Clip','Watch the next chapter.'],
    threads:['9:16','Clip','Join the conversation.'],
    website:['16:9','Article','Explore the story.'],
    whatsapp:['9:16','Opt-in update','Reply for more details.'],
    telegram:['16:9','Channel post','Follow the next episode.'],
    discord:['16:9','Community preview','Share your feedback.'],
    slack:['16:9','Internal review','Review the cut.']
  };
  const {company,episode,revision,channels,caption,assetId}=input;
  if(!allowed.includes(company)||![episode,assetId].every(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(x))||
    !Number.isSafeInteger(revision)||revision<1||typeof caption!=='string'||!caption.trim()||caption.length>5000||
    !Array.isArray(channels)||!channels.length||channels.length>12||
    channels.some(c=>typeof c!=='string'||!Object.prototype.hasOwnProperty.call(lanes,c))) throw Error('Invalid campaign');
  return [...new Set(channels)].map(channel=>{
    const [frame,format,cta]=lanes[channel];
    return {json:{key:[company,episode,revision,channel].join('/'),company,episode,revision,channel,frame,format,assetId,
      copy:caption.trim()+'\n\n'+cta,state:'NEEDS_REVIEW',publish:false,
      checks:['source rights','destination account','format and length','consent','founder approval']}};
  });
}
const sample={company:companies[5],episode:'EP001',revision:1,channels:['instagram','linkedin','youtube'],caption:'Sample | A little robot presses a switch. A factory wakes up.',assetId:'SAMPLE_ONLY'};
const nodes=[
  {id:'1',name:'Test campaign',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0],parameters:{}},
  {id:'2',name:'Example only',type:'n8n-nodes-base.code',typeVersion:2,position:[240,0],parameters:{jsCode:'return [{json:'+JSON.stringify(sample)+'}];'}},
  {id:'3',name:'Private intake',type:'n8n-nodes-base.webhook',typeVersion:2,position:[240,220],webhookId:'4d98a619-025f-4204-b27b-b279a5966629',parameters:{httpMethod:'POST',path:'studex-creative-drafts',authentication:'headerAuth',responseMode:'lastNode',responseData:'allEntries',options:{}}},
  {id:'4',name:'Prepare review queue',type:'n8n-nodes-base.code',typeVersion:2,position:[520,100],parameters:{jsCode:prepare.toString()+'\nconst item=$input.first().json; return prepare(item.body ?? item,'+JSON.stringify(companies)+');'}}
];
const link=node=>({main:[[{node,type:'main',index:0}]]});
const workflow={name:'Studex | Channel drafts only',active:false,nodes,settings:{executionOrder:'v1',saveDataSuccessExecution:'none',saveDataErrorExecution:'none',saveManualExecutions:false},connections:{'Test campaign':link('Example only'),'Example only':link('Prepare review queue'),'Private intake':link('Prepare review queue')}};
writeFileSync('Studex-Drafts.json',JSON.stringify(workflow,null,2)+'\n');
writeFileSync('sample.json',JSON.stringify(sample,null,2)+'\n');
