(function(root){
'use strict';
const types=['check','plan','buy','receive','materials','issue','make','stock','ship'];
const roles={check:'warehouse',plan:'planner',buy:'buyer',receive:'warehouse',materials:'warehouse',issue:'warehouse',make:'production',stock:'warehouse',ship:'warehouse'};
const conditional=['check','materials'];
function blank(){return {nodes:[],revision:0};}
function validate(f){const errors=[];if(!f||!Array.isArray(f.nodes)||!f.nodes.length)return ['empty'];const ids=new Set();for(const n of f.nodes){if(!n||typeof n.id!=='string'||ids.has(n.id)||!types.includes(n.type)||!Object.values(roles).includes(n.role))return ['format'];ids.add(n.id);}
for(const n of f.nodes){if(n.role!==roles[n.type])errors.push(n.id+':role');if(n.next!=='end'&&!ids.has(n.next))errors.push(n.id+':next');if(conditional.includes(n.type)&&!ids.has(n.reject))errors.push(n.id+':reject');}
const seen=new Set();function visit(id){if(seen.has(id)||id==='end')return;const n=f.nodes.find(x=>x.id===id);if(!n)return;seen.add(id);visit(n.next);if(conditional.includes(n.type))visit(n.reject);}visit(f.nodes[0].id);for(const n of f.nodes)if(!seen.has(n.id))errors.push(n.id+':unreachable');if(!f.nodes.some(n=>n.next==='end'))errors.push('end');return errors;}
function start(f,scenario){const q={normal:10,enough:2,partial:10,growth:12,invalid:-1}[scenario];return {at:f.nodes[0]?.id,q,fg:2,raw:[5,12,8],need:null,shortage:null,remaining:null,issued:false,made:false,stocked:false,shipped:false,partial:scenario==='partial',scenario,log:[],path:[],finished:false,revision:f.revision};}
function step(flow,original,input={}){
const s=JSON.parse(JSON.stringify(original)),n=flow.nodes.find(n=>n.id===s.at);
const fail=code=>({ok:false,code,node:n?.id,state:original});
if(s.revision!==flow.revision)return fail('changed');
if(!n||s.finished)return fail('ended');
if(s.log.length>=100)return fail('loop');
if(!Number.isInteger(s.q)||s.q<1)return fail('quantity');
if(n.role!==roles[n.type])return fail('role');
let truth=true;const before={raw:[...s.raw],fg:s.fg};let doc='';
if(n.type==='check')truth=s.fg>=s.q;
if(n.type==='plan'){if(s.need)return fail('repeatPlan');const qty=Math.max(s.q-s.fg,0);s.need=[qty,qty*2,qty];s.shortage=s.need.map((v,i)=>Math.max(v-s.raw[i],0));doc='MO-2001';}
if(n.type==='buy'){if(!s.need)return fail('planFirst');if(s.remaining)return fail('repeatPurchase');s.remaining=[...s.shortage];doc='PO-2001';}
if(n.type==='receive'){if(!s.remaining)return fail('purchaseFirst');const a=input.arrival;if(!Array.isArray(a)||a.length!==3||a.some((v,i)=>!Number.isInteger(v)||v<0||v>s.remaining[i])||!a.some(v=>v>0))return fail('arrival');s.raw=s.raw.map((v,i)=>v+a[i]);s.remaining=s.remaining.map((v,i)=>v-a[i]);s.partial=false;doc='GR-'+(s.log.filter(x=>x.type==='receive').length+1);}
if(n.type==='materials'){if(!s.need)return fail('planFirst');truth=s.raw.every((v,i)=>v>=s.need[i]);}
if(n.type==='issue'){if(!s.need)return fail('planFirst');if(s.issued)return fail('repeatIssue');if(s.raw.some((v,i)=>v<s.need[i]))return fail('shortage');s.raw=s.raw.map((v,i)=>v-s.need[i]);s.issued=true;doc='ISS-2001';}
if(n.type==='make'){if(!s.issued)return fail('issueFirst');if(s.made)return fail('repeatMake');s.made=true;doc='PROD-2001';}
if(n.type==='stock'){if(!s.made)return fail('makeFirst');if(s.stocked)return fail('repeatStock');s.fg+=s.need[0];s.stocked=true;doc='FG-2001';}
if(n.type==='ship'){if(s.fg<s.q)return fail('finishedShort');if(s.shipped)return fail('repeatShip');s.fg-=s.q;s.shipped=true;doc='DN-2001';}
const target=truth?n.next:n.reject;if(target!=='end'&&!flow.nodes.some(x=>x.id===target))return fail('route');
s.path.push(n.id);s.log.push({id:n.id,type:n.type,truth,from:n.id,to:target,doc,before,after:{raw:[...s.raw],fg:s.fg}});s.at=target;s.finished=target==='end';
return {ok:true,state:s,truth,complete:s.finished&&s.shipped,incomplete:s.finished&&!s.shipped};
}
const api={types,roles,conditional,blank,validate,start,step};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ERPFlow=api;
})(typeof window==='undefined'?globalThis:window);
