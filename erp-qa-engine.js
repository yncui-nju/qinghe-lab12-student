(function(root){
'use strict';
const receiptFlow=[{id:'q0',next:'q1'},{id:'q1',next:'q2',reject:'q2',condition:{enabled:true}},{id:'q2'},{id:'q3',next:'q0'}];
function execute(kind,input,expected){
 const keys=kind==='stock'?['order','stock','reserved']:['order','first'];
 if(keys.some(k=>!Number.isSafeInteger(input[k])||input[k]<0||input[k]>1000)||input.order<1||(kind==='stock'&&input.reserved>input.stock))return {error:'input'};
 if(!(kind==='stock'?['ship','plan']:['produce','wait']).includes(expected))return {error:'expected'};
 if(kind==='stock'){const available=input.stock-input.reserved;return {actual:input.stock>=input.order?'ship':'plan',correct:available>=input.order?'ship':'plan',available,observed:input.stock};}
 const need=input.order*2,total=input.first;
 if(total>need)return {error:'overReceipt'};
 const truth=total>=need,path=['q0','q1'];
 const target=truth?receiptFlow[1].next:receiptFlow[1].reject;path.push(target);
 return {actual:target==='q2'?'produce':'wait',correct:truth?'produce':'wait',need,total,observed:total,truth,path};
}
function detects(c){const r=execute(c.kind,c.input,c.expected);return !r.error&&c.expected===r.correct&&r.actual!==r.correct&&c.verdict==='bug';}
function evaluate(cases){return {stock:cases.some(c=>c.kind==='stock'&&detects(c)),receipt:cases.some(c=>c.kind==='receipt'&&detects(c))};}
const api={receiptFlow,execute,detects,evaluate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ERPQAEngine=api;
})(typeof window==='undefined'?globalThis:window);
