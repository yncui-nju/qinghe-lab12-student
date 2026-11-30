(()=>{
'use strict';
const en=document.documentElement.lang==='en',t=(z,e)=>en?e:z,E=ERPFlow;
const section=document.querySelector('[data-panel="intro"]'),old=section.querySelector('.panel'),mount=document.createElement('div');mount.className='panel';old.hidden=true;section.append(mount);
const types=E.types,names=t(['检查可用成品','计算生产需求','创建采购单','登记实际到货','检查物料齐备','领料出库','登记生产完工','成品入库','订单发货'],['Check finished stock','Plan production','Create purchase order','Receive materials','Check material availability','Issue materials','Record production completion','Receive finished goods','Dispatch order']);
const role={warehouse:t('📦 仓库管理员','📦 Warehouse'),planner:t('📋 计划员','📋 Planner'),buyer:t('🛒 采购员','🛒 Buyer'),production:t('🧑‍🔧 生产负责人','🧑‍🔧 Production')};
const group=[0,1,2,2,2,3,3,3,4],groups=t(['检查订单','安排需求','采购与收货','生产与入库','完成交付'],['Review order','Plan requirements','Purchase and receive','Produce and receive','Deliver']);
const next=['ship','buy','receive','materials','issue','make','stock','ship','end'],flow={revision:1,nodes:types.map((type,i)=>({id:type,type,name:names[i],role:E.roles[type],next:next[i],reject:type==='check'?'plan':type==='materials'?'receive':'',condition:E.conditional.includes(type)}))};
const prompts=t(["你好，我是小禾。学校需要10辆自行车，仓库现在有2辆可用成品，还需要补产8辆。现有原材料是5个车架、12个车轮、8套配件；每辆车需要1个车架、2个车轮和1套配件。请依次判断：成品够不够交付、原材料够不够生产这8辆，再选择下一步负责的岗位。", "现在由你来安排生产。订单需要10辆，已有2辆成品；先算还要生产多少，再根据上方每辆用料和现有物料，算出要补买的车轮。最后选好接收物料缺口的岗位。", "本批生产8辆。下方依次填写车架、车轮和配件的采购数量：用“8×每辆用量”算出需求，再减去现有库存；库存够用的填0。最后选择物料计入库存的时点，以仓库实际收货记录为依据。", "供应商送货来了：车架3个、车轮4个、配件0套。请如实登记，再把这批到货与原有库存合起来，判断是否够生产8辆自行车。", "收货后，仓库有8个车架、16个车轮、8套配件。请对照生产8辆的用料，选择接下来应做的工作。", "物料已经齐备，可以给车间领料了。下方请选择本批生产8辆所需的组合：每辆用1个车架、2个车轮、1套配件，分别乘以8后核对选项。", "车间传来完工单：本批8辆自行车已组装完成。请登记这批完工数量，再安排仓库接下来做什么。这些车现在还在车间，尚未办理入库。", "车间交来了8辆自行车，仓库验收全部合格。请填写这次接收的数量；原有的2辆已在系统里，系统会把两批数量合起来。", "现在可以准备交付了。学校订购10辆，此前还没有收到货。请核对上方的成品库存，填写本次要发出的数量。"],["Hi, I’m He, your learning guide. The school needs 10 bicycles. We have 2 finished bicycles available, so 8 more must be produced. Materials available: 5 frames, 12 wheels and 8 kits. Each bicycle needs 1 frame, 2 wheels and 1 kit. Decide whether finished stock covers delivery, whether materials cover these 8 bicycles, and which role should take over next.", "Your turn to plan production. The order needs 10 bicycles and 2 are already available. Work out how many to produce, then use the BOM and existing materials above to calculate the wheels to buy. Choose who should receive the shortages.", "This batch requires 8 bicycles. Fill in the purchase quantities for frames, wheels and kits below. Multiply each per-bicycle requirement by 8, then subtract existing stock; enter 0 where stock is sufficient. Finally, select when materials enter stock, using actual warehouse receipt as the basis.", "The supplier has delivered 3 frames, 4 wheels and 0 kits. Record what arrived, then combine it with existing stock. Will there be enough materials to produce 8 bicycles?", "After receipt, the warehouse has 8 frames, 16 wheels and 8 kits. Compare these with the requirements for 8 bicycles and choose the next task.", "The materials are ready for the workshop. Select the quantities needed for this batch of 8 bicycles below. Each bicycle uses 1 frame, 2 wheels and 1 kit. Multiply each by 8 and match the quantities to an option.", "The workshop reports that 8 bicycles have been assembled. Record the batch quantity and decide what the warehouse should do next. These bicycles are still at the workshop, awaiting warehouse receipt.", "The workshop has delivered 8 bicycles and the warehouse has accepted all of them. Enter the quantity received this time. The original 2 are already recorded; the system will add the new batch.", "We’re ready to deliver. The school ordered 10 bicycles and has not received any yet. Check finished stock above and enter the quantity to dispatch."]);
const key='qinghe-erp-guided-intro-v1';let s={run:E.start(flow,'normal'),view:0,draft:{},done:false};
try{const v=JSON.parse(sessionStorage.getItem(key)||localStorage.getItem(key));if(v?.run?.revision===1&&Array.isArray(v.run.log)&&Number.isInteger(v.view)&&v.view>=0&&v.view<=9)s=v;}catch{}
sessionStorage.removeItem(key);
document.addEventListener('click',e=>{if(e.target.closest('.language-bar a'))sessionStorage.setItem(key,JSON.stringify(s));},true);
function save(){try{localStorage.setItem(key,JSON.stringify(s));}catch{}}
function table(before,after){
const previous=[...before.raw,before.fg],current=[...after.raw,after.fg];
const rows=t(['车架','车轮','配件包','成品'],['Frames','Wheels','Kits','Finished bicycles']).flatMap((name,i)=>{
 const delta=current[i]-previous[i];if(!delta)return [];
 return ['<tr><th>'+name+'</th><td>'+previous[i]+'</td><td class="changed-value"><strong>'+current[i]+'</strong></td><td><span class="stock-delta '+(delta>0?'increase':'decrease')+'">'+(delta>0?t('增加 ','Added '):t('减少 ','Removed '))+Math.abs(delta)+'</span></td></tr>'];
});
return rows.length?'<table class="intro-changes"><caption>'+t('本次库存变化','Stock changes from this action')+'</caption><thead><tr><th>'+t('库存项目','Stock item')+'</th><th>'+t('执行前','Before')+'</th><th>'+t('执行后','After')+'</th><th>'+t('变化','Change')+'</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>':'';
}
function numberField(id,label){return '<label>'+label+'<input id="'+id+'" type="number" min="0" step="1" inputmode="numeric"></label>';}
function choiceField(id,label,options){return '<label>'+label+'<select id="'+id+'"><option value="">'+t('请选择','Choose')+'</option>'+options.map(([v,label])=>'<option value="'+v+'">'+label+'</option>').join('')+'</select></label>';}

let busy=false;
const stops=[0,1,2,3,5,6,7,8,9];
function forward(v){return stops.find(x=>x>v)??9;}
function backward(v){return stops.filter(x=>x<v).at(-1)??0;}
const results=t([
'成品2辆，订单10辆：需要安排生产，已交给计划员。',
'生产单MO-2001已创建：生产8辆；采购缺口为车架3个、车轮4个、配件包0套。',
'采购单PO-2001已创建：采购3个车架和4个车轮。等待供应商到货。',
'已登记3个车架、4个车轮，并完成齐料检查。现在可以按生产单领料。',
'物料齐备检查通过，可以领料。',
'物料已经发往生产现场：8个车架、16个车轮、8套配件。仓库对应物料库存均为0。',
'8辆自行车已完成组装，等待仓库接收入库。',
'8辆成品已入库；原有2辆加上新入库8辆，现有成品共10辆。',
'已发出10辆自行车，订单交付完成。成品库存由10辆变为0辆。'
],[
'2 finished bicycles are available for an order of 10. The shortfall has been passed to planning.',
'MO-2001 created: produce 8 bicycles. Purchase shortages: 3 frames, 4 wheels and 0 kits.',
'PO-2001 created for 3 frames and 4 wheels. Awaiting supplier delivery.',
'Received 3 frames and 4 wheels and checked material availability. The batch is ready for issue.',
'All production materials are ready for issue.',
'Issued 8 frames, 16 wheels and 8 kits to production. Warehouse material quantities are now zero.',
'Assembly of 8 bicycles is complete. They await warehouse receipt.',
'Received 8 finished bicycles. Together with the existing 2, finished stock is now 10.',
'Dispatched 10 bicycles. The order is delivered and finished stock has changed from 10 to 0.'
]);
function context(snapshot){return '<aside class="intro-context"><div class="intro-facts"><div>'+t('销售订单 SO-2001','Sales order SO-2001')+'<strong>10 '+t('辆','bicycles')+'</strong></div><div>'+t('本单初始可用成品','Initially available for this order')+'<strong>2 '+t('辆','bicycles')+'</strong></div><div>'+t('此时仓库成品','Finished stock at this point')+'<strong>'+snapshot.fg+' '+t('辆','bicycles')+'</strong></div></div><table><caption>'+t('物料资料：每辆用量与此时的仓库库存','Materials: usage per bicycle and warehouse stock at this point')+'</caption><tr><th>'+t('物料','Material')+'</th><th>'+t('每辆用量（BOM）','Per bicycle (BOM)')+'</th><th>'+t('仓库可用数量','Available in warehouse')+'</th></tr>'+t(['车架（个）','车轮（个）','配件包（套）'],['Frames','Wheels','Kits']).map((name,j)=>'<tr><td>'+name+'</td><td>'+[1,2,1][j]+'</td><td><strong>'+snapshot.raw[j]+'</strong></td></tr>').join('')+'</table></aside>';}
const designLinks=t([
'画布中的条件：成品是否足够？本次为FALSE，交给计划员；足够时TRUE直接交给发货。',
'画布中的交接：计划员生成生产需求，采购员接收物料缺口并创建采购单。',
'画布中的数据变化：创建采购单记录待采购数量；仓库登记实际到货时才增加物料库存。',
'画布中的两个活动：登记实际到货 → 检查物料齐备。TRUE进入领料，FALSE返回收货等待下一批。',
'画布中的条件：物料是否满足生产需求？TRUE领料，FALSE继续等待到货。',
'画布中的数据变化：领料减少仓库物料库存，并把工作交给生产负责人。',
'画布中的交接：生产负责人登记完工 → 仓库接收成品入库。',
'画布中的数据变化：成品入库增加可用成品，再交给订单发货活动。',
'画布中的终点：发货减少成品库存，订单完成交付。'
],[
'Canvas condition: is finished stock sufficient? This order takes FALSE to planning. TRUE goes directly to dispatch.',
'Canvas handover: planning creates production requirements; purchasing receives the shortages and creates a purchase order.',
'Canvas data change: the purchase order records outstanding quantities. Materials enter stock only when the warehouse records receipt.',
'Two canvas activities: receive materials → check availability. TRUE goes to issue; FALSE returns to receipt for another delivery.',
'Canvas condition: are production materials sufficient? TRUE goes to issue; FALSE waits for further receipt.',
'Canvas data change: issue reduces warehouse materials and hands work to production.',
'Canvas handover: production records completion → the warehouse receives finished goods.',
'Canvas data change: finished-goods receipt increases available bicycles, then hands over to dispatch.',
'Canvas ending: dispatch reduces finished stock and completes delivery.'
]);
function stageBar(i){
 const done=s.run.finished&&s.view===s.run.log.length;
 return '<ol class="intro-stages" aria-label="'+t('业务导入进度','Introduction progress')+'">'+groups.map((name,j)=>{
 const active=!done&&j===group[i],finished=done||j<group[i];
 return '<li class="'+(active?'active':finished?'complete':'upcoming')+'"'+(active?' aria-current="step"':'')+'><b class="stage-number">'+(finished?'✓':j+1)+'</b><div><strong>'+name+'</strong><small>'+(active?t('正在这里','You are here'):finished?t('已完成','Completed'):t('待体验','Upcoming'))+'</small></div></li>';
 }).join('')+'</ol><div class="intro-position" role="status">'+(done?t('5个阶段已完成，可以开始设计流程。','All 5 stages completed. You are ready to design the workflow.'):t('当前阶段 ','Current stage ')+(group[i]+1)+' / 5 · '+groups[group[i]]+'<strong>'+t('当前活动：','Current activity: ')+names[i]+'</strong>')+'</div>';
}
function showStage(){mount.querySelector('.intro-stages')?.scrollIntoView({block:'start',behavior:'auto'});}
const guideAfter=t(["你已经选好了订单的去向。接下来，让计划员把缺口变成具体的生产与物料需求。", "计划已经做好。接下来的采购员会沿用这些需求，补齐缺少的物料。", "采购单已经建好。接下来等货物到达，由仓库登记实际收到的数量。", "收货和齐料判断都完成了。看看下面增加的库存，接下来就可以给车间领料。", "齐料检查已通过。接下来按生产单把物料发往车间。", "领料已经完成。下面减少的是仓库物料；这些物料已转到车间，下一步由生产负责人接手。", "完工已经登记。下一步由仓库接收这批成品，接着就可以安排交付了。", "成品已经入库。看看新增数量如何与原有库存合并，接下来按学校的订单发货。", "这张订单已经交付了！你完成了从计划、采购到生产和交付的协作。接下来回顾这些活动，再亲手设计它们的交接。"],["You’ve chosen where the order goes next. Planning will turn the shortfall into production and material requirements.", "The plan is ready. Purchasing will use these requirements to order the missing materials.", "The purchase order is ready. Next, the warehouse will record the quantities that actually arrive.", "Receipt and the availability check are complete. Look at the stock increases below; the materials can now go to the workshop.", "The availability check passed. Next, issue materials against the production order.", "Materials have been issued. The decreases below are warehouse stock moving to the workshop. Production takes over next.", "Completion is recorded. Next, the warehouse receives the bicycles so they can be delivered.", "The bicycles are now in stock. See how the new batch joins existing stock, then dispatch the school’s order.", "The order is delivered! You’ve worked through planning, purchasing, production and delivery. Now review the activities and design their handovers yourself."]);
function guide(text){return '<aside class="intro-guide" aria-label="'+t('小禾的引导','Guidance from He')+'"><img src="'+(en?'../':'')+'assets/erp-learning-guide.png" alt="'+t('学习引导员小禾','He, your learning guide')+'" width="136" height="144"><div class="intro-guide-copy"><strong>'+t('小禾 · 学习引导员','He · Your learning guide')+'</strong><p>'+text+'</p></div></aside>';}
function restartIntro(){if(!window.confirm(t('重新开始业务导入？选择“确定”将清除导入已完成的步骤和填写内容，回到第一步。','Restart the introduction? Choose OK to clear completed introduction steps and entered answers and return to step 1.')))return;s={run:E.start(flow,'normal'),view:0,draft:{},done:false};save();render();showStage();}
function render(){
const completed=s.run.log[s.view],n=completed?flow.nodes.find(n=>n.id===completed.id):flow.nodes.find(n=>n.id===s.run.at),i=n?types.indexOf(n.type):8;
mount.innerHTML='<h2>'+t('业务导入：处理一张需要生产的订单','Introduction: fulfil an order requiring production')+'</h2><p>'+t('第一课从现有库存直接发货。这次工厂一边生产、一边销售：先体验各岗位怎样处理订单，再把这些工作定义为画布上的活动。','Lab 1 dispatched existing stock. Here, production and sales happen alongside each other. Experience the work first, then define these activities on your canvas.')+'</p>'+stageBar(i);
if(s.run.finished&&s.view===s.run.log.length){
mount.innerHTML+=guide(t('做得不错，你已经走完了一张订单的生产与交付过程。下面整理了刚才的岗位和活动；把它们放到画布上，再连接交接与条件分支，就能开始搭建自己的流程。','Well done—you’ve completed an order from production planning to delivery. The roles and activities are listed below. Place them on the canvas, then connect their handovers and conditional routes to build your own workflow.'))+'<div class="feedback"><h3>'+t('订单已经交付','Order delivered')+'</h3><p>'+t('你已经体验了从订单缺口到生产交付的业务。接下来把这些工作转化为活动，并配置交接路径。','You have experienced the process from an order shortfall to delivery. Now turn the work into activities and configure their handovers.')+'</p></div><table><thead><tr><th>'+t('岗位','Role')+'</th><th>'+t('将要定义的活动','Activity to define')+'</th></tr></thead><tbody>'+flow.nodes.map(n=>'<tr><td>'+role[n.role]+'</td><td>'+n.name+'</td></tr>').join('')+'</tbody></table><p>'+t('还需要两条分支：成品足够时直接发货；物料不足时返回收货，等待并登记剩余到货。后面的情境测试会检查这两种情况。','Add two branches: dispatch directly when finished stock is sufficient; return to receipt and wait for outstanding materials when they are insufficient. The test scenarios cover both cases.')+'</p><button id="introDesign">'+t('进入画布：创建活动与绑定岗位','Open canvas: create activities and assign roles')+'</button> <button id="introReview">'+t('回看业务过程','Review the process')+'</button> <button id="introReplay">'+t('重新体验导入','Try the introduction again')+'</button>';
document.getElementById('introReplay').onclick=restartIntro;document.getElementById('introDesign').onclick=()=>document.querySelector('nav [data-go="design"]').click();document.getElementById('introReview').onclick=()=>{s.view=0;save();render();};return;
}
mount.innerHTML+=context(completed?completed.after:{raw:s.run.raw,fg:s.run.fg});
mount.innerHTML+='<section class="intro-task"><div class="intro-role erp-role-heading">'+(window.ERPRoles?window.ERPRoles.avatar(n.role,role[n.role]):'')+role[n.role]+'</div><h3>'+names[i]+'</h3>'+guide(completed?guideAfter[i]:prompts[i]);
if(completed){mount.innerHTML+='<div class="feedback">'+results[i]+'<br>'+t('业务记录','Business record')+' · '+(completed.doc||t('检查记录','Check record'))+(n.type==='receive'?'<br>'+t('检查物料齐备：TRUE，转入领料出库。','Material availability: TRUE. Continue to material issue.'):'')+' · '+(E.conditional.includes(n.type)?completed.truth?'TRUE':'FALSE':t('已提交','Submitted'))+'</div>'+table(completed.before,completed.after)+'<aside class="intro-design-link"><strong>'+t('对应到接下来的流程设计','How this maps to your workflow')+'</strong><p>'+designLinks[i]+'</p></aside>';}
else{
let fields='';
if(n.type==='check')fields=choiceField('introFinishedEnough',t('1. 现有成品是否足够交付10辆？','1. Is finished stock sufficient to deliver 10 bicycles?'),[['yes',t('充足，可以直接交付','Sufficient: ready for delivery')],['no',t('不足，需要补产','Insufficient: production is needed')]])+choiceField('introMaterialsEnough',t('2. 现有原材料是否足够补产8辆？','2. Are materials sufficient to produce the remaining 8 bicycles?'),[['yes',t('全部充足，可以安排领料','All sufficient: materials can be issued')],['no',t('部分不足，需要计算并补齐缺口','Some are insufficient: calculate and replenish shortages')]])+choiceField('introChoice',t('3. 下一步交给哪个岗位？','3. Which role should receive the work next?'),[['ship',t('仓库管理员（核对库存、收货、领料与发货）','Warehouse operator (checks stock, receives, issues and dispatches goods)')],['plan',t('计划员（计算生产需求与物料缺口）','Planner (calculates production needs and material shortages)')],['buyer',t('采购员（依据物料缺口向供应商采购）','Buyer (orders from suppliers based on material shortages)')],['production',t('生产负责人（依据生产单组织生产、登记完工）','Production supervisor (organises production and records completion)')]]);

if(n.type==='plan')fields='<label>'+t('需要生产几辆？','Bicycles to produce')+'<input id="introQty" type="number" min="0" step="1"></label><label>'+t('需要采购几个车轮？','Wheels to purchase')+'<input id="introWheels" type="number" min="0" step="1"></label>';
if(n.type==='receive')fields='<label>'+t('本批实收车架','Frames received in this delivery')+'<input id="introFrames" type="number" min="0" step="1"></label><label>'+t('本批实收车轮','Wheels received in this delivery')+'<input id="introReceived" type="number" min="0" step="1"></label>';
if(n.type==='plan')fields+=choiceField('introPlanTo',t('把物料缺口交给哪个岗位？','Who should receive the material shortages?'),[['buyer',t('采购员','Buyer')],['production',t('生产负责人','Production')]]);
if(n.type==='buy')fields=numberField('introBuyFrames',t('采购车架（个）','Frames to purchase'))+numberField('introBuyWheels',t('采购车轮（个）','Wheels to purchase'))+numberField('introBuyKits',t('采购配件（套）','Kits to purchase'));
if(n.type==='buy')fields+=choiceField('introStockEvent',t('什么时候把采购物料计入仓库库存？','When should purchased materials enter warehouse stock?'),[['order',t('采购单创建后','When the purchase order is created')],['receipt',t('仓库登记实际到货后','When actual receipt is recorded')]]);
if(n.type==='receive')fields+=choiceField('introReady',t('登记这批到货后，物料是否齐备？','Will materials be sufficient after this receipt?'),[['ready',t('齐备，交给领料出库','Sufficient: issue materials')],['wait',t('不足，等待剩余到货','Insufficient: wait for another delivery')]]);
if(n.type==='issue')fields=choiceField('introBundle',t('选择本次领料数量','Select quantities to issue'),[['order',t('10个车架、20个车轮、10套配件','10 frames, 20 wheels, 10 kits')],['production',t('8个车架、16个车轮、8套配件','8 frames, 16 wheels, 8 kits')],['purchase',t('3个车架、4个车轮、0套配件','3 frames, 4 wheels, 0 kits')]]);
if(n.type==='make')fields=numberField('introMade',t('本批完工数量（辆）','Bicycles completed in this batch'))+choiceField('introHandover',t('接下来交给仓库办理什么？','What should the warehouse do next?'),[['ship',t('直接发货','Dispatch immediately')],['stock',t('接收成品入库','Receive finished goods')]]);
if(n.type==='stock')fields=numberField('introStock',t('本次入库数量（辆）','Bicycles received in this batch'));
if(n.type==='ship')fields=numberField('introShip',t('本次发货数量（辆）','Bicycles to dispatch'));
if(n.type==='materials')fields='<label>'+t('物料齐备后下一项工作是？','What is the next task when materials are ready?')+'<select id="introChoice"><option value="">'+t('请选择','Choose')+'</option><option value="issue">'+t('领料出库','Issue materials')+'</option><option value="ship">'+t('直接发货','Dispatch immediately')+'</option></select></label>';
mount.innerHTML+='<div class="intro-inputs"><h4>'+t('由你完成','Your task')+'</h4>'+fields+'</div><p id="guidedError" role="alert"></p><button id="introSubmit">'+(n.type==='check'||n.type==='materials'?t('确认判断','Confirm decision'):names[i])+'</button>';
}
mount.innerHTML+='</section><div class="intro-controls"><button id="introRestart">'+t('重新开始','Restart introduction')+'</button>'+ (s.view>0?'<button id="introPrev">'+t('上一步','Previous')+'</button>':'')+(completed?'<button id="introNext">'+(s.view===8?t('查看活动清单','Review activity list'):t('继续下一项工作','Continue to next task'))+'</button>':'')+'</div>';
document.getElementById('introRestart').onclick=restartIntro;
const prev=document.getElementById('introPrev'),next=document.getElementById('introNext');
if(prev)prev.onclick=()=>{s.view=backward(s.view);save();render();showStage();};if(next)next.onclick=()=>{s.view=forward(s.view);save();render();showStage();};
if(!completed){
const reference={introFinishedEnough:'no',introMaterialsEnough:'no',introPlanTo:'buyer',introStockEvent:'receipt',introChoice:n.type==='materials'?'issue':'plan',introQty:'8',introWheels:'4',introBuyFrames:'3',introBuyWheels:'4',introBuyKits:'0',introFrames:'3',introReceived:'4',introReady:'ready',introBundle:'production',introMade:'8',introHandover:'stock',introStock:'8',introShip:'10'};
mount.querySelectorAll('input,select').forEach(el=>{el.value=s.draft[el.id]??(window.TeacherData?reference[el.id]||'':'');el.oninput=()=>{s.draft[el.id]=el.value;save();};});
document.getElementById('introSubmit').onclick=async()=>{
if(busy)return;
const value=id=>document.getElementById(id)?.value,wrong=text=>{const el=document.getElementById('guidedError');el.className='feedback bad';el.textContent=text;el.setAttribute('tabindex','-1');el.focus();};
if(n.type==='check'&&value('introFinishedEnough')!=='no')return wrong(t('请先核对成品：订单需要10辆，现有2辆，尚缺8辆。请选择成品是否充足。','Check finished stock first: 10 are required and 2 are available, leaving 8 to produce. Select whether finished stock is sufficient.'));
if(n.type==='check'&&value('introMaterialsEnough')!=='no')return wrong(t('补产8辆需要8个车架、16个车轮、8套配件；现有5个、12个、8套。请逐项比较后选择原材料是否充足。','Producing 8 bicycles needs 8 frames, 16 wheels and 8 kits; available quantities are 5, 12 and 8. Compare each material before choosing.'));
if(n.type==='check'&&value('introChoice')!=='plan')return wrong(t('成品只有2辆，无法交付10辆。请先交给计划员安排生产。','Only 2 bicycles are available for an order of 10. Pass the shortfall to planning.'));
if(n.type==='plan'&&(value('introQty')===''||value('introWheels')===''||+value('introQty')!==8||+value('introWheels')!==4))return wrong(t('生产量＝10−2；车轮采购量＝生产量×2−12。请检查后重新提交。','Production = 10−2. Wheels to buy = production ×2−12. Check and resubmit.'));
if(n.type==='receive'&&(value('introFrames')===''||value('introReceived')===''||+value('introFrames')!==3||+value('introReceived')!==4))return wrong(t('本次到货单注明3个车架、4个车轮。请按实际到货登记。','This delivery note lists 3 frames and 4 wheels. Record the actual delivery.'));
if(n.type==='materials'&&value('introChoice')!=='issue')return wrong(t('齐备的是生产物料。下一步先领料，再生产、入库，最后发货。','The production materials are ready. Issue them, produce the bicycles, receive finished goods, then dispatch.'));
if(n.type==='plan'&&value('introPlanTo')!=='buyer')return wrong(t('物料尚有缺口，需要采购员先安排采购，再由仓库收货。','Materials are short. Purchasing must arrange the order before the warehouse can receive them.'));
if(n.type==='buy'&&value('introStockEvent')!=='receipt')return wrong(t('采购单记录向供应商订购的数量。请在仓库实际收货并登记后增加库存。','A purchase order records quantities ordered from the supplier. Increase stock when the warehouse receives and records the goods.'));
const quantity=id=>{const v=value(id);return v!==undefined&&v.trim()!==''&&Number.isInteger(Number(v))?Number(v):NaN;};
if(n.type==='buy'&&(quantity('introBuyFrames')!==3||quantity('introBuyWheels')!==4||quantity('introBuyKits')!==0))return wrong(t('先算生产8辆需要的物料，再减现有库存：车架8−5，车轮16−12，配件8−8。请修改采购单。','Calculate materials for 8 bicycles, then subtract stock: frames 8−5, wheels 16−12, kits 8−8. Update the purchase order.'));
if(n.type==='receive'&&value('introReady')!=='ready')return wrong(t('收货后车架5＋3＝8、车轮12＋4＝16、配件8套。请与生产8辆的用料比较，再选择下一项工作。','After receipt: 5+3=8 frames, 12+4=16 wheels and 8 kits. Compare these with the materials required for 8 bicycles, then choose the next task.'));
if(n.type==='issue'&&value('introBundle')!=='production')return wrong(t('领料依据是本批生产8辆的用量。订单中的另外2辆已有成品；采购量只是补足库存的缺口。请重新选择领料组合。','Issue materials for the 8 bicycles being produced. The other 2 are already in finished stock; purchased quantities only cover the shortfall. Select the issue quantities again.'));
if(n.type==='make'&&quantity('introMade')!==8)return wrong(t('车间完工单记录本批完成8辆，请按这张单据登记。','The workshop note records 8 completed bicycles. Enter that batch quantity.'));
if(n.type==='make'&&value('introHandover')!=='stock')return wrong(t('这8辆成品还在车间，仓库需要先办理接收入库，再按销售订单发货。','The 8 bicycles are still at the workshop. The warehouse must receive them before dispatching the sales order.'));
if(n.type==='stock'&&quantity('introStock')!==8)return wrong(t('本次移交并验收的是8辆。原有2辆已在库存中，系统会自动相加。请填写本次入库数量。','This batch contains 8 accepted bicycles. The existing 2 are already in stock and will be added automatically. Enter only this receipt quantity.'));
if(n.type==='ship'&&quantity('introShip')!==10)return wrong(t('这张订单应交付10辆，当前成品库存足够。请填写完整订单的发货数量。','This order requires 10 bicycles and finished stock is sufficient. Enter the quantity for the complete order.'));
busy=true;mount.setAttribute('aria-busy','true');mount.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);
const moving=['receive','issue','make','stock','ship'].includes(n.type);
if(moving){
 const production=n.type==='make',sending=n.type==='ship';
 const status=document.createElement('div');status.className='intro-animation '+(production?'assembly':'transport');status.setAttribute('role','status');
 status.innerHTML='<span class="motion-object" aria-hidden="true">'+(production?'⚙':sending?'🚚':'📦')+'</span><strong>'+ (production?t('生产中……正在组装8辆自行车','Production in progress… assembling 8 bicycles'):sending?t('发货中……正在交付10辆自行车','Dispatching… delivering 10 bicycles'):t('搬运中……正在登记本次库存变化','Moving goods… recording the stock movement'))+'</strong>';
 document.getElementById('introSubmit').before(status);
 status.scrollIntoView({block:'nearest',behavior:'auto'});
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(resolve=>setTimeout(resolve,950));
}
let result=E.step(flow,s.run,n.type==='receive'?{arrival:[quantity('introFrames'),quantity('introReceived'),0]}:{});
if(result.ok&&n.type==='receive')result=E.step(flow,result.state);
busy=false;mount.removeAttribute('aria-busy');

if(!result.ok){mount.querySelectorAll('button,input,select').forEach(el=>el.disabled=false);return wrong(t('当前业务状态无法提交，请回看前一步记录。','This action cannot be submitted in the current state. Review the previous record.'));}
s.run=result.state;s.draft={};s.done=s.run.finished;save();render();const feedback=mount.querySelector('.intro-task .feedback');if(feedback){feedback.setAttribute('tabindex','-1');feedback.focus({preventScroll:true});feedback.scrollIntoView({block:'nearest',behavior:'auto'});}
};
}
}
if(s.view===4&&s.run.log.length>4)s.view=3;
render();
})();
