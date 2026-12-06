(function(root){
'use strict';
const initial=()=>({version:2,page:0,done:[false,false,false,false],links:['','',''],need:{qty:'',budget:'',date:''},follow:{owner:'',date:'',action:''},reply:'',quote:false,sales:false,tests:['',''],tested:[false,false],analysis:{lost:'',base:'',rate:'',reasons:['','','','',''],priority:'',action:'',metric:''},analysisDone:false});
function errors(s,step){
 if(step===0)return s.links.map((v,i)=>v==='farway'?'':'link'+i).filter(Boolean);
 if(step===1)return [Number(s.need.qty)===12&&Number.isInteger(Number(s.need.qty))?'':'qty',s.need.budget==='confirm'?'':'budget',s.need.date==='keep'?'':'date'].filter(Boolean);
 if(step===2){let e=[];if(!s.quote)e.push('quote');if(!['alex','sam'].includes(s.follow.owner))e.push('owner');if(!/^2026-12-(0[6-9]|1[0-9])$/.test(s.follow.date))e.push('followDate');if(s.follow.action!=='budget')e.push('action');if(!s.sales)e.push('sales');if(s.reply!=='complete')e.push('reply');return e;}
 if(step===3)return s.tested.map((v,i)=>v?'':'test'+i).filter(Boolean);
 return [];
}
function analysisErrors(a){return [Number(a.lost)===5&&a.lost!==''?'':'lost',Number(a.base)===20&&a.base!==''?'':'base',Number(a.rate)===25&&a.rate!==''?'':'rate',...['handover','handover','slow','price','unknown'].map((v,i)=>a.reasons[i]===v?'':'reason'+i),['handover','slow','price','unknown'].includes(a.priority)?'':'priority',a.action.trim()?'':'improve',a.metric.trim()?'':'metric'].filter(Boolean);}
function restore(raw){const s=JSON.parse(raw);if(s?.version!==2||!Number.isInteger(s.page)||s.page<0||s.page>4||!Array.isArray(s.done)||s.done.length!==4||!Array.isArray(s.links)||s.links.length!==3||!s.need||!s.follow||!Array.isArray(s.tests)||!Array.isArray(s.tested)||!s.analysis||!Array.isArray(s.analysis.reasons))throw Error('Invalid progress');return {...initial(),...s};}
const api={initial,errors,analysisErrors,restore};if(typeof module!=='undefined')module.exports=api;root.CRMEngine=api;
})(typeof window==='undefined'?globalThis:window);
