const financeConfig={"en": true, "title": "Bicycle order · Customer payment and finance", "brief": "<section class=\"card challenge-brief\"><h2>Extension: customer payment and finance verification</h2><p>Add customer payment and a finance officer. The system records each payment for finance to verify.</p><h3>Suggested workflow</h3><p>Customer request → Confirmation and reservation → Customer payment → Finance verification → Quantity check → Dispatch → Receipt.</p><ul><li>Customer payment: enter Payment amount and select Submit customer payment and record receipt.</li><li>Finance: read system receipt totals and references. Compare Total received equals Amount due. TRUE continues; FALSE returns to customer payment for the outstanding balance.</li><li>Each payment must be positive and no greater than the remaining balance. Excessive or blank amounts are blocked. Each successful payment creates a separate receipt.</li><li>Sales or the warehouse may confirm and reserve stock. Quantity checking and finance verification can occur in either order; both must precede dispatch.</li><li>Keep the reservation and any completed quantity check during the partial-payment and balance-payment loop.</li></ul><p>Payments are classroom simulations with no bank connection.</p><p><a href=\"lab01-guide.html#challenges\">Read the extension guide</a> · <a href=\"workflow.html\">Return to required workflow</a></p><details><summary>Six validation examples</summary><table><tr><th>Scenario</th><th>Actions</th><th>Expected result</th></tr><tr><td>Normal: 8 bikes, CNY 6,400</td><td>The customer pays 6400; finance reads and confirms the receipt records, then complete dispatch and receipt.</td><td>One receipt of 6400; closing stock/reserved 4/4.</td></tr><tr><td>Small order: 1 bike, CNY 800</td><td>The customer pays 800; check that the amount due follows order quantity.</td><td>One receipt of 800; deliver 1; closing 11/4.</td></tr><tr><td>Partial payment: 6000 + 400</td><td>The customer first pays 6000. Finance takes FALSE back to the customer, who pays the remaining 400; finance verifies again.</td><td>Two receipts, 6000 and 400; total 6400; reservation retained throughout.</td></tr><tr><td>Payment above balance: enter 6500</td><td>The customer first submits 6500 and sees validation feedback; change it to 6400, pay, then hand over to finance.</td><td>The 6500 attempt creates no receipt; only one 6400 receipt is recorded.</td></tr><tr><td>Missing payment amount</td><td>Leave Payment amount blank and submit. Read the feedback, enter 6400, then continue.</td><td>Blank input creates no receipt; a valid payment generates its reference.</td></tr><tr><td>Pay after correcting shortage</td><td>Trigger shortage for 10, then change to 2 (any integer 1–8 is valid). After reservation, pay the revised amount due.</td><td>Two bikes require 1600; other valid quantities use CNY 800 per bike.</td></tr></table></details></section>", "cases": {"normal": {"title": "Normal: 8 bikes, CNY 6,400", "input": {"qty": 8}, "story": "The customer pays 6400; finance reads and confirms the receipt records, then complete dispatch and receipt.", "expected": "One receipt of 6400; closing stock/reserved 4/4."}, "single": {"title": "Small order: 1 bike, CNY 800", "input": {"qty": 1}, "story": "The customer pays 800; check that the amount due follows order quantity.", "expected": "One receipt of 800; deliver 1; closing 11/4."}, "underpaid": {"title": "Partial payment: 6000 + 400", "input": {"qty": 8, "paymentAmount": 6000}, "story": "The customer first pays 6000. Finance takes FALSE back to the customer, who pays the remaining 400; finance verifies again.", "expected": "Two receipts, 6000 and 400; total 6400; reservation retained throughout."}, "overpaid": {"title": "Payment above balance: enter 6500", "input": {"qty": 8, "paymentAmount": 6500}, "story": "The customer first submits 6500 and sees validation feedback; change it to 6400, pay, then hand over to finance.", "expected": "The 6500 attempt creates no receipt; only one 6400 receipt is recorded."}, "missing": {"title": "Missing payment amount", "input": {"qty": 8, "paymentAmount": ""}, "story": "Leave Payment amount blank and submit. Read the feedback, enter 6400, then continue.", "expected": "Blank input creates no receipt; a valid payment generates its reference."}, "shortage": {"title": "Pay after correcting shortage", "input": {"qty": 10}, "story": "Trigger shortage for 10, then change to 2 (any integer 1–8 is valid). After reservation, pay the revised amount due.", "expected": "Two bikes require 1600; other valid quantities use CNY 800 per bike."}}};
(function(C){
'use strict';
const E=window.WorkflowEngine,txt=(z,e)=>C.en?e:z,clone=x=>JSON.parse(JSON.stringify(x));
const money=v=>Math.round(Number(v)*100)/100;
E.roles.finance=txt('财务人员','Finance officer');
E.fields.paymentAmount={label:txt('本次付款金额（元）','Payment amount for this transaction (CNY)'),type:'number'};
E.fields.paidAmount={label:txt('累计实收金额（系统记录）','Total received (system record)'),type:'number',readOnly:true};
E.fields.receiptNo={label:txt('付款凭证号（系统生成）','Payment reference (system generated)'),type:'text',readOnly:true};
E.sources.paidAmount=txt('累计实收金额','Total received');E.sources.dueAmount=txt('应收金额','Amount due');
E.effects.pay=txt('提交客户付款并生成收款记录','Submit customer payment and record receipt');
E.effects.payment=txt('核对收款记录并确认付款','Verify receipt records and confirm payment');
const total=r=>money((r.payments||[]).reduce((s,p)=>s+p.amount,0));
function ledgerValid(r){return Array.isArray(r.payments)&&r.payments.every((p,i)=>p&&p.id==='PAY-'+String(i+1).padStart(3,'0')&&Number.isFinite(p.amount)&&p.amount>0&&p.amount===money(p.amount))&&r.data.paidAmount===total(r)&&r.data.receiptNo===(r.payments.at(-1)?.id||'');}
const blank=E.blank;E.blank=()=>({...blank(),title:C.title});
function upgrade(f){
 const x=clone(f),fin=x.nodes.find(n=>n.effect==='payment');if(!fin||x.nodes.some(n=>n.effect==='pay'))return x;
 let id='acustomerpay';while(x.nodes.some(n=>n.id===id))id+='x';
 const pay={...E.node(id,'customer',txt('客户付款／补款','Pay or settle the balance')),fields:['paymentAmount'],integer:false,positive:false,required:true,effect:'pay',next:fin.id,nextRole:fin.role};
 for(const n of x.nodes)for(const [route,role] of [['next','nextRole'],['reject','rejectRole']])if(n.id!==fin.id&&n[route]===fin.id){n[route]=id;n[role]='customer';}
 fin.fields=fin.fields.filter(k=>k==='note');fin.required=false;fin.condition={enabled:true,left:'paidAmount',op:'eq',right:'dueAmount',constant:0};fin.reject=id;fin.rejectRole='customer';fin.message=txt('收款尚未足额，请客户支付剩余金额后再次核款。','Payment is incomplete. Ask the customer to pay the remaining balance, then verify again.');
 x.nodes.splice(x.nodes.findIndex(n=>n.id===fin.id),0,pay);x.revision++;return x;
}
window.WorkflowChallenge={
 record(r){return '<h3>'+txt('系统收款记录','System receipt records')+'</h3><p>'+txt('应收：','Amount due: ')+esc(r.data.dueAmount)+txt('；累计实收：','; total received: ')+esc(r.data.paidAmount)+txt('；财务核款：','; finance verification: ')+(r.data.paymentConfirmed?txt('已确认','Confirmed'):txt('待核对','Awaiting verification'))+'</p><table><tr><th>'+txt('付款凭证','Payment reference')+'</th><th>'+txt('本次入账（元）','Received (CNY)')+'</th></tr>'+(r.payments||[]).map(p=>'<tr><td>'+esc(p.id)+'</td><td>'+esc(p.amount)+'</td></tr>').join('')+'</table>';},
 brief(f){return C.brief+(f?.nodes.some(n=>n.effect==='payment')&&!f.nodes.some(n=>n.effect==='pay')?'<section class="card"><h3>'+txt('给已有流程补上客户付款','Add customer payment to this workflow')+'</h3><p>'+txt('保留已有活动，新增客户付款，改为由系统记录收款；财务不足额时反馈客户补款。','Keep existing activities, add customer payment and system receipt records, and route insufficient payment back to the customer.')+'</p><button id="upgradeFinance">'+txt('添加客户付款并连接财务','Add payment and connect finance')+'</button></section>':'');},upgrade,
 editorHelp:'<p class="callout">'+txt('客户付款活动勾选“本次付款金额”，数据变化选择“提交客户付款并生成收款记录”。累计实收金额和付款凭证由系统生成，财务读取这些记录并判断累计实收金额是否等于应收金额。','For customer payment, enable Payment amount and choose Submit customer payment and record receipt. Total received and payment references are system generated. Finance reads these records and compares Total received with Amount due.')+'</p>',
 copyBase(){try{const f=JSON.parse(localStorage.getItem('qinghe-workflow-v5'))?.flow;return E.valid(f)&&f.nodes.length?{...clone(f),title:C.title,revision:f.revision+1}:null;}catch{return null;}},
 casePassed(id,r){if(!E.completed(r))return false;if(['missing','overpaid'].includes(id))return r.trace.some(t=>['表单拦截','Form validation'].includes(t.kind));if(['underpaid','shortage'].includes(id))return r.transitions.some(t=>t.kind==='条件分支');return true;}
};
const start=E.start;E.start=(f,input={})=>{const r=start(f,input);r.payments=[];r.paymentSeed=Object.hasOwn(input,'paymentAmount')?input.paymentAmount:null;r.data.paidAmount=0;r.data.receiptNo='';r.data.paymentConfirmed=false;r.data.dueAmount=r.data.qty*800;r.data.paymentAmount=r.paymentSeed??r.data.dueAmount;return r;};
const validate=E.validate;E.validate=f=>{
 const errors=validate(f);if(!E.valid(f))return errors;
 if(!f.nodes.some(n=>n.effect==='reserve'))errors.push(txt('请在付款之前配置确认订单并预留库存的活动。','Configure confirmation and stock reservation before payment.'));
 if(!f.nodes.some(n=>n.effect==='pay'))errors.push(txt('请增加客户付款活动，勾选本次付款金额，并设置生成收款记录。','Add a customer payment activity with Payment amount and a receipt-recording effect.'));
 if(!f.nodes.some(n=>n.effect==='payment'))errors.push(txt('请增加财务核款活动。','Add finance verification.'));
 for(const n of f.nodes){
  if(n.fields.some(k=>E.fields[k]?.readOnly))errors.push(n.name+txt('：实收金额与付款凭证由系统生成，请取消这些可编辑字段。',': receipt totals and references are generated by the system; remove these editable fields.'));
  if(n.fields.includes('paymentAmount')&&n.effect!=='pay')errors.push(n.name+txt('：本次付款金额应由客户付款活动填写。',': Payment amount belongs in the customer payment activity.'));
  if(n.effect==='pay'&&(n.role!=='customer'||!n.fields.includes('paymentAmount')||n.fields.some(k=>!['paymentAmount','note'].includes(k))||n.condition.enabled||n.integer||n.positive))errors.push(n.name+txt('：选择客户，勾选本次付款金额；关闭数量整数、数量最小值和数据分支，由付款规则检查金额。',': assign Customer and enable Payment amount; turn off quantity-integer, minimum-quantity and route-condition rules. Payment rules validate the amount.'));
  if(n.effect==='payment'){
   if(n.role!=='finance'||n.fields.some(k=>k!=='note'))errors.push(n.name+txt('：由财务核款，可填写说明；收款记录为只读。',': assign Finance; only a note is editable. Receipt records are read-only.'));
   const c=n.condition;if(!c.enabled||c.op!=='eq'||new Set([c.left,c.right]).size!==2||![c.left,c.right].every(k=>['paidAmount','dueAmount'].includes(k)))errors.push(n.name+txt('：条件应比较“累计实收金额等于应收金额”。',': compare Total received equals Amount due.'));
   if(f.nodes.find(a=>a.id===n.reject)?.effect!=='pay')errors.push(n.name+txt('：FALSE请交给客户付款活动，让客户补款。',': route FALSE to customer payment to settle the balance.'));
  }
 }
 return errors;
};
function block(r,n,type,title,message,next,field=''){
 const x=clone(r);x.issue={type,title,message,next,activityId:n?.id||'',field};x.errors={[field||'_']:message};
 if(type==='input')x.trace.push({activityId:n.id,activity:n.name,role:E.roles[n.role],kind:txt('表单拦截','Form validation'),message,data:clone(x.data)});
 return x;
}
function readiness(f,r,n){
 const d=r.data,state=txt(d.status,({'待提交':'Awaiting submission','已确认':'Confirmed','待发货':'Ready to dispatch','已发货':'Dispatched','已完成':'Completed'})[d.status]||d.status);
 const facts=txt('订单状态：','Order status: ')+state+txt('；订购 ','; ordered ')+d.qty+txt('；本单预留 ','; reserved for this order ')+d.allocated+txt('；在库 ','; on hand ')+d.stock+txt('；总占用 ','; total reserved ')+d.reserved+'.';
 const names=f.nodes.filter(a=>a.effect==='reserve').map(a=>a.name).join(' / '),next=txt('检查确认并预留库存的活动“','Check the confirmation and reservation activity “')+names+txt('”及它到当前活动的交接。','” and its route to this activity.');
 let title='';
 if(['已发货','已完成'].includes(d.status))title=txt('付款或核款排在了发货之后','Payment or verification is after dispatch');
 else if(!Number.isInteger(d.qty)||d.qty<1||d.allocated!==d.qty)title=txt(d.allocated>0?'本单预留数量与订单不一致':'本单尚未预留库存',d.allocated>0?'Reservation does not match the order':'No stock reserved for this order');
 else if(!['已确认','待发货'].includes(d.status))title=txt('订单状态尚未就绪','Order status is not ready for payment verification');
 else if(!Number.isInteger(d.stock)||!Number.isInteger(d.reserved)||d.stock<d.reserved||d.reserved<d.allocated)title=txt('库存占用记录不一致','Inconsistent stock reservation records');
 return title?block(r,n,'design',title,facts,next):null;
}
const submit=E.submit;E.submit=(f,r,payload,actor)=>{
 const n=f.nodes.find(n=>n.id===r.current);if(!n||r.done||r.revision!==f.revision||actor!==n.role)return submit(f,r,payload,actor);
 if(n.fields.some(k=>E.fields[k]?.readOnly)||n.effect==='payment'&&(n.role!=='finance'||n.fields.some(k=>k!=='note'))||n.fields.includes('paymentAmount')&&n.effect!=='pay')return block(r,n,'design',txt('收款记录由系统生成','Receipt records are system generated'),txt('财务读取实际收款记录，不能填写或修改实收金额与付款凭证。','Finance reads receipt records and cannot edit received amounts or payment references.'),txt('取消实收金额和凭证号输入框，增加客户付款活动。','Remove editable receipt fields and add customer payment.'));
 if(!ledgerValid(r))return block(r,n,'design',txt('收款记录需要重新建立','Receipt records need to be rebuilt'),txt('当前金额与系统付款流水不一致。','Receipt totals do not match the payment ledger.'),txt('使用新版配置重新开始此情境，由客户提交付款。','Restart this scenario with the updated workflow and submit payment as the customer.'));
 if(r.payments.length&&n.fields.includes('qty')&&Number(payload.qty)!==r.data.qty)return block(r,n,'input',txt('已有付款记录，请保留本单数量','Keep the order quantity after payment'),txt('若要测试另一种订单数量，请重新开始情境。','Restart the scenario to test another order quantity.'),txt('保留当前订单数量后继续。','Keep the current order quantity to continue.'),'qty');
 if(['pay','payment'].includes(n.effect)){const warning=readiness(f,r,n);if(warning)return warning;}
 let amount;
 if(n.effect==='pay'){
  if(n.role!=='customer'||n.fields.some(k=>!['paymentAmount','note'].includes(k))||!n.fields.includes('paymentAmount')||n.condition.enabled)return block(r,n,'design',txt('请配置客户付款活动','Configure customer payment'),txt('客户填写本次付款金额，付款成功后交给财务。','The customer enters a payment amount and hands over to finance after payment.'),txt('选择客户和本次付款金额，关闭数据分支。','Choose Customer and Payment amount, with no route condition.'));
  const remaining=money(r.data.qty*800-total(r));amount=Number(payload.paymentAmount);
  if(String(payload.paymentAmount??'').trim()===''||!Number.isFinite(amount)||amount<=0||Math.abs(amount-money(amount))>1e-8||amount>remaining)return block(r,n,'input',txt('请核对本次付款金额','Check this payment amount'),txt('尚需支付 ','Remaining balance: ')+remaining+txt(' 元。本次请输入大于0且不超过该余额的金额，最多两位小数。',' CNY. Enter a positive amount up to this balance, with at most two decimal places.'),txt('修改付款金额后再次提交；本次未产生收款记录。','Correct the payment amount and resubmit; no receipt was created.'),'paymentAmount');
 }
 if(n.effect==='ship'&&(!r.data.paymentConfirmed||total(r)!==r.data.qty*800))return block(r,n,'design',txt('付款尚未确认，不能发货','Payment not confirmed'),txt('客户须付足金额，且财务已核对确认。','The customer must pay in full and finance must confirm the receipt records.'),txt('检查客户付款与财务核款活动，再重新运行。','Check customer payment and finance verification, then restart.'));
 const input=clone(r);if(n.effect==='payment')input.data.paymentConfirmed=false;
 let x=submit(f,input,payload,actor);x.data.dueAmount=x.data.qty*800;
 const moved=x.transitions.length>r.transitions.length,last=x.transitions.at(-1),success=!x.issue&&moved&&last.from===n.id&&last.kind==='交接';
 if(success&&n.effect==='pay'){
  const receipt={id:'PAY-'+String(x.payments.length+1).padStart(3,'0'),amount:money(amount)};x.payments.push(receipt);x.data.paidAmount=total(x);x.data.receiptNo=receipt.id;x.data.paymentConfirmed=false;
 }
 if(n.effect==='reserve'&&success||x.data.qty!==r.data.qty)x.data.paymentConfirmed=false;
 if(moved&&f.nodes.find(a=>a.id===x.current)?.effect==='payment')x.data.paymentConfirmed=false;
 if(!['已确认','待发货','已发货','已完成'].includes(x.data.status))x.data.paymentConfirmed=false;
 if(n.effect==='reserve'&&success)x.data.paymentAmount=x.paymentSeed??money(x.data.dueAmount-total(x));
 if(success&&n.effect==='pay')x.data.paymentAmount=money(x.data.dueAmount-total(x));
 if(success&&n.effect==='payment'){
  if(!x.payments.length||!ledgerValid(x)||total(x)!==x.data.dueAmount)return block(r,n,'design',txt('核款条件未正确检查收款','Verification did not check receipt totals'),txt('请比较系统累计实收金额与应收金额。','Compare the system receipt total with the amount due.'),txt('金额不足时走FALSE交客户补款。','Route FALSE to customer payment when the total is insufficient.'));
  x.data.paymentConfirmed=true;
 }
 for(const t of x.trace.slice(r.trace.length))if(success)t.data=clone(x.data);
 if(success&&n.effect==='pay'&&x.trace.length){const t=x.trace.at(-1);t.message+=' · '+x.data.receiptNo+txt(' 收款 ',' received ')+money(amount)+txt('；累计实收 ','; total received ')+x.data.paidAmount;}
 return x;
};
const complete=E.completed;E.completed=r=>complete(r)&&r.data.paymentConfirmed&&ledgerValid(r)&&r.payments.length>0&&total(r)===r.data.qty*800;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.WorkflowCases={cases:C.cases,guide(id){const c=C.cases[id]||C.cases.normal;return '<section class="card"><h2>'+esc(c.title)+'</h2><p>'+esc(c.story)+'</p><details><summary>'+txt('预期结果','Expected result')+'</summary><p>'+esc(c.expected)+'</p></details></section>';}};
const render=window.WorkflowRuntime.render;window.WorkflowRuntime.render=(f,r,...args)=>{
 let html=render(f,r,...args);if(!r)return html;
 const panel='<section class="card payment-summary"><h3>'+txt('收款记录 · 系统生成','Receipt records · System generated')+'</h3><p><strong>'+txt('应收：','Amount due: ')+r.data.dueAmount+' · '+txt('累计实收：','Total received: ')+r.data.paidAmount+' · '+txt('尚需支付：','Remaining balance: ')+money(r.data.dueAmount-r.data.paidAmount)+'</strong></p><p>'+txt('财务核款状态：','Finance verification: ')+(r.data.paymentConfirmed?txt('已确认','Confirmed'):txt('待核对','Awaiting verification'))+'</p>'+(r.payments?.length?'<table><thead><tr><th>'+txt('付款凭证','Payment reference')+'</th><th>'+txt('本次入账（元）','Received in this transaction (CNY)')+'</th></tr></thead><tbody>'+r.payments.map(p=>'<tr><td>'+esc(p.id)+'</td><td>'+p.amount+'</td></tr>').join('')+'</tbody></table>':'<p>'+txt('客户提交模拟付款后，系统在这里生成收款记录。','Submit a simulated customer payment to generate a receipt here.')+'</p>')+'</section>';
 const current=f.nodes.find(n=>n.id===r.current),previous=f.nodes.find(n=>n.id===r.transitions?.at(-1)?.from);
 if(current?.effect==='pay')html=html.replace(C.en?'Submit this activity':'提交本项工作',txt('模拟支付并提交','Simulate payment and submit'));
 if(current?.effect==='payment')html=html.replace(C.en?'Read the order, complete this activity and submit.':'读取当前订单，确认本项工作后提交。',txt('核对上方每笔收款和累计实收金额，再提交判断。金额不足时将交回客户补款。','Check each receipt and the total received above, then submit the decision. Insufficient payment returns to the customer for the balance.'));
 if(previous?.effect==='payment'&&r.feedback)html=html.replace(/<p>[^<]*(?:撤回占用后的结果|after the handover or rollback)[^<]*<\/p>/,'<p>'+txt('补款期间保留本单库存占用与已完成的数量核对。','Stock reserved for this order and any completed quantity check are retained during balance payment.')+'</p>');
 return html.includes('<div class="run-order">')?html.replace('<div class="run-order">',panel+'<div class="run-order">'):panel+html;
};
})(financeConfig);
