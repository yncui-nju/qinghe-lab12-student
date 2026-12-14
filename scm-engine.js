(function(root){'use strict';
const reference=()=>({nodes:[{id:'supply',role:'supplier',previous:'',duration:6,field:'ready'},{id:'inbound',role:'logistics',previous:'supply',duration:2,field:'arrival'},{id:'production',role:'planner',previous:'inbound',duration:3,field:'finish',startMode:'both',earliest:10},{id:'delivery',role:'logistics',previous:'production',duration:2,field:'receipt'}],rules:{metric:'receipt',operator:'gt',threshold:15,owner:'buyer',notify:'planner',recheck:true,trueTo:'coordinate',falseTo:'monitor',budget:3000,budgetTrue:'approval',budgetFalse:'review',approver:'planner'}});
const options=[{id:'regular',cap:80,arrival:11,cost:0,deadline:10},{id:'express',cap:50,arrival:9,cost:20,deadline:6},{id:'backup',cap:80,arrival:9,cost:35,deadline:6},{id:'urgent',cap:80,arrival:10,cost:90,deadline:9}];
function forecast(config,update){
 const nodes=config.nodes||[],by=Object.fromEntries(nodes.map(n=>[n.id,n])),rows={},visiting=new Set();
 const signal=typeof update==='number'?{arrival:update}:update||{};
 function walk(id){
  if(rows[id])return rows[id];if(visiting.has(id))throw Error('cycle');const n=by[id];if(!n)throw Error('missing');
  if(!Number.isInteger(+n.duration)||+n.duration<1||+n.duration>20)throw Error('duration');visiting.add(id);
  let start,end;
  if(id==='supply'){start=1;end=signal.ready??+n.duration;}
  else{if(!n.previous)throw Error('dependency');start=walk(n.previous).end;if(id==='production')start=n.startMode==='arrival'?start:n.startMode==='planned'?(n.earliest??10):Math.max(n.earliest??10,start);end=start+(+n.duration);}
  if(id==='inbound'&&signal.arrival!=null)end=signal.arrival;
  if(end<start)throw Error('date');visiting.delete(id);return rows[id]={start,end};
 }
 Object.keys(by).forEach(walk);if(!rows.delivery||!rows.inbound||!rows.production||!rows.supply)throw Error('missing');
 return {rows,arrival:rows.inbound.end,receipt:rows.delivery.end,buffer:10-rows.inbound.end,late:Math.max(0,rows.delivery.end-15)};
}
function structure(c,round=2){
 const out=[],ids=new Set((c.nodes||[]).map(n=>n.id));
 for(const ref of reference().nodes){const n=(c.nodes||[]).find(v=>v.id===ref.id);if(!n){out.push(['missing',ref.id]);continue;}
  if(!Number.isInteger(+n.duration)||+n.duration<1||+n.duration>20)out.push(['duration',n.id]);
  if(n.id!=='supply'&&!ids.has(n.previous))out.push(['dependency',n.id]);
  if(n.id==='production'&&(!['both','arrival','planned'].includes(n.startMode)||!Number.isInteger(n.earliest)||n.earliest<1))out.push(['schedule',n.id]);if(!n.role)out.push(['role',n.id]);if(!n.field)out.push(['field',n.id]);
 }
 if(!out.length)try{forecast(c);}catch(e){out.push([e.message,'supply']);}
 if(round===2){const r=c.rules||{};for(const k of ['metric','operator','owner','notify','trueTo','falseTo','budgetTrue','budgetFalse','approver'])if(!r[k])out.push(['emptyRule',k]);if(!Number.isInteger(r.threshold)||r.threshold<1||r.threshold>30)out.push(['emptyRule','threshold']);if(!Number.isInteger(r.budget)||r.budget<0)out.push(['emptyRule','budget']);if(typeof r.recheck!=='boolean')out.push(['emptyRule','recheck']);}
 return out;
}
function assess(c,update){const f=forecast(c,update),r=c.rules||{},value=r.metric==='arrival'?f.arrival:f.receipt,trigger=r.operator==='gte'?value>=r.threshold:value>r.threshold;return {...f,value,trigger,target:trigger?r.trueTo:r.falseTo,owner:trigger?r.owner:null,notify:trigger?r.notify:null};}
function issues(c,round){
 const structural=structure(c,round);if(structural.length)return structural;const out=[];
 for(const ref of reference().nodes){const n=c.nodes.find(v=>v.id===ref.id);if(n.id==='production'&&(n.startMode!=='both'||n.earliest!==10))out.push(['schedule',n.id]);for(const k of ['previous','role','duration','field'])if(n[k]!==ref[k])out.push([k==='previous'?'dependency':k,n.id]);}
 if(round===2){const r=c.rules;let boundary=false;for(const ready of [6,7,8,9]){const a=assess(c,{ready});if(a.trigger!==(a.receipt>15))boundary=true;}if(boundary)out.push(['boundary','metric']);for(const k of ['owner','notify','recheck','trueTo','falseTo'])if(r[k]!==reference().rules[k])out.push(['rule',k]);}
 return out;
}
function allocation(values,day){
 let total=0,cost=0,onTime=20,arrival=0;const errors=[],batches=[];
 options.forEach(o=>{const raw=values[o.id]??0,q=Number(raw);if(raw===''||!Number.isInteger(q)||q<0||q>o.cap){errors.push({id:o.id,type:'quantity',cap:o.cap});return;}
  if(q&&day>o.deadline)errors.push({id:o.id,type:'expired',deadline:o.deadline});total+=q;cost+=q*o.cost;
  if(q){batches.push({...o,quantity:q});arrival=Math.max(arrival,o.arrival);if(o.arrival<=10)onTime+=q;}
 });if(total!==80)errors.push({id:'total',type:'total'});
 return {total,cost,onTime,arrival,shortage:Math.max(0,100-onTime),errors,batches,values:{...values}};
}
function signature(c){return JSON.stringify({nodes:[...c.nodes].sort((a,b)=>a.id.localeCompare(b.id)),rules:c.rules});}
function bestOnTimePlan(day){
 let best=null;
 for(let express=0;express<=50;express++)for(let backup=0;backup<=80;backup++){
  const urgent=80-express-backup;if(urgent<0||urgent>80)continue;
  if(express&&day>6||backup&&day>6||urgent&&day>9)continue;
  const cost=express*20+backup*35+urgent*90;
  if(!best||cost<best.cost)best=allocation({regular:0,express,backup,urgent},day);
 }
 return best;
}
function actionWindow(budget){
 if(!Number.isFinite(budget)||budget<0)throw Error('budget');
 const days=[5,6,7,8,9,10].map(day=>{const best=bestOnTimePlan(day);return {day,best,affordable:!!best&&best.cost<=budget};});
 return {budget,days,latest:days.filter(x=>x.affordable).at(-1)?.day??null};
}
const disruptions={allOne:{all:1},backupTwo:{backup:2},urgentOne:{urgent:1}};
function stressPlan(plan,event){
 const delay=disruptions[event];if(!delay)throw Error('event');
 const batches=(plan.batches||[]).map(b=>({...b,originalArrival:b.arrival,arrival:b.arrival+(delay.all||delay[b.id]||0)}));
 if(!batches.length)throw Error('plan');
 const arrival=Math.max(...batches.map(b=>b.arrival)),onTime=20+batches.filter(b=>b.arrival<=10).reduce((n,b)=>n+b.quantity,0);
 return {...plan,batches,arrival,onTime,shortage:Math.max(0,100-onTime),receipt:Math.max(10,arrival)+5,buffer:Math.max(0,10-arrival),affected:batches.some(b=>b.arrival!==b.originalArrival)};
}
function emergencyOutcome(values,mission,rescue=0,emergency=0){
 const base=allocation({express:values.express??0,backup:values.backup??0,urgent:values.urgent??0},5);
 if(base.errors.length)throw Error('allocation');if(!['backup','express'].includes(mission))throw Error('mission');
 const affected=Math.min(mission==='backup'?30:40,Number(values[mission]||0));
 if(!Number.isInteger(rescue)||rescue<0||rescue>Math.min(20,affected))throw Error('rescue');
 if(!Number.isInteger(emergency)||emergency<0||emergency>affected-rescue)throw Error('emergency');
 const late=affected-rescue-emergency,cost=base.cost+rescue*45+emergency*90;
 return {base,affected,rescue,emergency,late,cost,onTime:100-late,receipt:late?16:15,budget:4000,withinBudget:cost<=4000};
}
const api={emergencyOutcome,reference,options,forecast,structure,issues,assess,allocation,signature,bestOnTimePlan,actionWindow,stressPlan,disruptions};if(typeof module!=='undefined')module.exports=api;root.SCMEngine=api;
})(typeof window!=='undefined'?window:globalThis);
