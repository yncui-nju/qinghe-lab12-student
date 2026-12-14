(function(root){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
function commit(flow,draft){const f=clone(flow),n=clone(draft);n.name=n.name.trim();const i=f.nodes.findIndex(x=>x.id===n.id);if(i<0)f.nodes.push(n);else f.nodes[i]=n;for(const a of f.nodes)for(const [k,r] of [['next','nextRole'],['reject','rejectRole'],['returnTo','returnRole']]){if(['end','previous',''].includes(a[k]))continue;const t=f.nodes.find(x=>x.id===a[k]);if(!t||t.role!==a[r])a[k]='';}f.revision++;return f;}
function remove(flow,id){const f=clone(flow);f.nodes=f.nodes.filter(n=>n.id!==id);for(const n of f.nodes)for(const k of ['next','reject','returnTo'])if(n[k]===id)n[k]='';f.revision++;return f;}
function issues(flow,n){const list=[],find=id=>flow.nodes.find(x=>x.id===id);if(n.next!=='end'&&(!find(n.next)||find(n.next).role!==n.nextRole))list.push('提交去向');if(n.condition.enabled){if(!find(n.reject)||find(n.reject).role!==n.rejectRole)list.push('分支去向');if(!n.message.trim())list.push('反馈内容');}if(n.allowReturn&&n.returnTo!=='previous'&&(!find(n.returnTo)||find(n.returnTo).role!==n.returnRole))list.push('退回去向');return list;}
function move(flow,id,delta){const f=clone(flow),i=f.nodes.findIndex(n=>n.id===id),j=i+delta;if(i<0||![-1,1].includes(delta)||j<0||j>=f.nodes.length)return f;[f.nodes[i],f.nodes[j]]=[f.nodes[j],f.nodes[i]];f.revision++;return f;}
const api={clone,commit,remove,issues,move};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WorkflowDesigner=api;
})(typeof window==='undefined'?globalThis:window);
