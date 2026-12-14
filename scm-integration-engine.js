(function(root){'use strict';
const specs=[
 {id:'order',source:'CRM',event:'confirmed',target:'ERP',action:'createOrder',round:1,fields:{orderId:'orderId',product:'product',quantity:'quantity',promisedDay:'requestedDay'}},
 {id:'supply',source:'ERP',event:'shortage',target:'SCM',action:'createSupply',round:1,fields:{orderId:'orderId',materialQty:'shortage',neededDay:'materialDeadline'}},
 {id:'arrival',source:'SCM',event:'arrivalUpdated',target:'ERP',action:'replan',round:1,fields:{orderId:'orderId',materialArrival:'arrivalDay'}},
 {id:'forecast',source:'ERP',event:'forecastUpdated',target:'CRM',action:'updateForecast',round:2,fields:{orderId:'orderId',forecastDay:'forecastDay'}},
 {id:'dispatch',source:'ERP',event:'dispatched',target:'CRM',action:'recordDispatch',round:2,fields:{orderId:'orderId',shippedQty:'shippedQty',tracking:'tracking'}}
];
const reference=()=>({rules:specs.map(x=>({id:x.id,target:x.target,action:x.action,map:{...x.fields},...(x.id==='forecast'?{operator:'>',trueTo:'contact',falseTo:'record'}:{})})),dedup:'event'});
function initial(){return {CRM:{orderId:'SO-4001',product:'B-100',quantity:100,promisedDay:15,forecastDay:null,status:'confirmed',tasks:[],shippedQty:0,tracking:''},ERP:null,SCM:null,seen:[],logs:[]};}
function events(kind){return ['order','supply','arrival','forecast',...(kind==='duplicate'?['forecast']:[]),'dispatch'];}
function payload(id,state,kind){const e=state.ERP;return id==='order'?{orderId:'SO-4001',product:'B-100',quantity:100,requestedDay:15,stock:20}:id==='supply'?{orderId:e.orderId,quantity:e.quantity,shortage:e.shortage,materialDeadline:10,promisedDay:e.promisedDay}:id==='arrival'?{orderId:state.SCM.orderId,readyDay:kind==='normal'?6:9,transportDays:3,arrivalDay:kind==='normal'?9:12}:id==='forecast'?{orderId:e.orderId,forecastDay:e.forecastDay,promisedDay:e.promisedDay,materialArrival:e.materialArrival}: {orderId:e.orderId,shippedQty:100,tracking:'QH-4001',dispatchDay:e.forecastDay-2};}
function step(config,state,kind,index){
 const next=JSON.parse(JSON.stringify(state)),id=events(kind)[index];if(!id)return {ok:false,code:'end',state};
 const spec=specs.find(x=>x.id===id),rule=config.rules.find(x=>x.id===id);const fail=(code,detail)=>({ok:false,code,detail,id,state});
 if(!rule)return fail('missing',id);
 if(rule.target!==spec.target||rule.action!==spec.action)return fail('destination',{expectedTarget:spec.target,expectedAction:spec.action});
 if(!['event','order','none'].includes(config.dedup))return fail('dedupChoice');
 if(id==='supply'&&!next.ERP||id==='arrival'&&!next.SCM||['forecast','dispatch'].includes(id)&&!next.ERP?.forecastDay)return fail('prerequisite');
 const data=payload(id,next,kind),eventId='EV-'+id,key=config.dedup==='event'?eventId:config.dedup==='order'?data.orderId:null;
 const duplicate=index>0&&events(kind)[index-1]===id;
 if(key&&next.seen.includes(key)){
  if(!duplicate)return fail('wrongDedup',key);
  next.logs.push({id,eventId,data,mapped:{},duplicate:true});return {ok:true,state:next,id,duplicate:true};
 }
 const mapped={};for(const dest of Object.keys(spec.fields)){const field=rule.map?.[dest];if(!field||!(field in data))return fail('fieldMissing',{dest});mapped[dest]=data[field];if(mapped[dest]!==data[spec.fields[dest]])return fail('fieldValue',{dest,selected:field,actual:mapped[dest],expected:data[spec.fields[dest]],correct:spec.fields[dest]});}
 let branch=null;
 if(id==='order')next.ERP={...mapped,stock:20,productionQty:80,shortage:80,materialArrival:null,forecastDay:null,status:'planned'};
 if(id==='supply')next.SCM={...mapped,arrivalDay:null,status:'requested'};
 if(id==='arrival'){next.SCM.arrivalDay=data.arrivalDay;next.SCM.status='updated';next.ERP.materialArrival=mapped.materialArrival;next.ERP.forecastDay=Math.max(10,mapped.materialArrival)+3+2;}
 if(id==='forecast'){
  if(!['>','>=','<'].includes(rule.operator)||!['contact','record'].includes(rule.trueTo)||!['contact','record'].includes(rule.falseTo))return fail('branchMissing');
  const late=mapped.forecastDay>next.CRM.promisedDay;
  branch=rule.operator==='>'?late:rule.operator==='>='?mapped.forecastDay>=next.CRM.promisedDay:mapped.forecastDay<next.CRM.promisedDay;
  const route=branch?rule.trueTo:rule.falseTo;
  if(route!==(late?'contact':'record'))return fail('branchValue',{forecast:mapped.forecastDay,promise:next.CRM.promisedDay,branch,route,late});
  next.CRM.forecastDay=mapped.forecastDay;if(route==='contact')next.CRM.tasks.push({orderId:data.orderId,oldDay:15,newDay:mapped.forecastDay,owner:'sales',status:'open'});
  if(next.CRM.tasks.length>1)return fail('duplicateTask');
 }
 if(id==='dispatch'){next.ERP.status='dispatched';next.CRM.status='dispatched';next.CRM.shippedQty=mapped.shippedQty;next.CRM.tracking=mapped.tracking;}
 if(key)next.seen.push(key);next.logs.push({id,eventId,data,mapped,branch,duplicate:false});return {ok:true,state:next,id,branch};
}
// A local card preview uses an isolated sample, never the learner's live test run.
function sample(id,kind='delay'){
 let state=initial();const sequence=events(kind),index=sequence.indexOf(id),config=reference();
 for(let i=0;i<index;i++)state=step(config,state,kind,i).state;
 return {state,index,data:payload(id,state,kind)};
}
function preview(rule,kind='delay'){
 const s=sample(rule.id,kind),config=reference();config.rules=config.rules.map(r=>r.id===rule.id?JSON.parse(JSON.stringify(rule)):r);
 return {...step(config,s.state,kind,s.index),before:s.state,data:s.data};
}
function rehearse(config,round=1){
 let state=initial();const c=JSON.parse(JSON.stringify(config));if(round===1)c.dedup='event';
 const count=round===1?3:5;
 for(let i=0;i<count;i++){const r=step(c,state,'normal',i);if(!r.ok)return r;state=r.state;}
 return {ok:true,state};
}
// A simulated request/response exercise; no live service or business state is changed.
const apiCalls=[
 {id:'order',caller:'CRM',provider:'ERP',api:'createOrder',method:'POST',path:'/api/sales-orders',status:201,request:{orderId:'SO-4001',product:'B-100',quantity:100,promisedDay:15},response:{orderId:'SO-4001',status:'created',productionQty:80}},
 {id:'supply',caller:'ERP',provider:'SCM',api:'createSupply',method:'POST',path:'/api/supply-requests',status:201,request:{orderId:'SO-4001',materialQty:80,neededDay:10},response:{requestId:'PR-4001',status:'created'}},
 {id:'arrival',caller:'SCM',provider:'ERP',api:'replan',method:'PATCH',path:'/api/sales-orders/SO-4001/material-arrival',status:200,request:{materialArrival:12},response:{orderId:'SO-4001',materialArrival:12,forecastDay:17}}
];
function apiReference(){return Object.fromEntries(apiCalls.map(c=>[c.id,{caller:c.caller,provider:c.provider,api:c.api}]));}
function checkApiCall(id,answer={}){const c=apiCalls.find(c=>c.id===id);if(!c)return {ok:false,issues:{caseId:'unknown'}};const issues={};for(const k of ['caller','provider','api'])if(!answer[k])issues[k]='missing';else if(answer[k]!==c[k])issues[k]='wrong';return {ok:!Object.keys(issues).length,issues};}
const api={specs,reference,initial,events,step,payload,sample,preview,rehearse,apiCalls,apiReference,checkApiCall};if(typeof module!=='undefined')module.exports=api;root.SCMIntegrationEngine=api;
})(typeof window!=='undefined'?window:globalThis);
