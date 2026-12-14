(function(){
'use strict';
const en=document.documentElement.lang==='en',file=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'');
const lab=['lab01','intro','workflow','workflow-challenge'].includes(file)?'workflow':['crm-studio','crm-flow'].includes(file)?'crm':['erp','crm','scm'].includes(file)?file:null;
const demo=false;
let profile=null;try{profile=JSON.parse(localStorage.getItem('qinghe-learner-v1'));}catch{}
function valid(p){return !!p&&typeof p.englishName==='string'&&/^[A-Za-z][A-Za-z .'-]*$/.test(p.englishName.trim())&&p.englishName.trim().length>=2&&p.englishName.length<=80&&typeof p.studentId==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/.test(p.studentId);}
if(!valid(profile))profile=null;
window.QingheLearner={get:()=>profile?{...profile}:null,validate:valid};
const words=en?{home:'Back to lab selection',edit:'Edit student details',heading:'Start this lab',intro:'Enter your English name and student ID to identify your experiment records.',name:'English name',id:'Student ID',start:'Confirm and enter lab',error:'Enter an English name using Latin letters (spaces, hyphens and apostrophes are allowed), and a student ID using letters or numbers.',save:'Your browser could not save these details. Allow local storage and try again.',who:'Student',cancel:'Cancel'}:{home:'返回实验选择',edit:'修改学生信息',heading:'开始本次实验',intro:'请填写英文姓名和学号，用于标识你的实验记录。',name:'英文姓名（English name）',id:'学号（Student ID）',start:'确认并进入实验',error:'请填写英文姓名（英文字母，可含空格、连字符或撇号），学号请使用字母或数字。',save:'浏览器未能保存信息，请允许本地存储后重试。',who:'学生',cancel:'取消'};
function init(){
 if(file==='index'||file==='courses')return;
 const nav=document.createElement('nav');nav.className='lesson-toolbar';nav.setAttribute('aria-label',en?'Lab navigation':'实验导航');
 const home=document.createElement('a');home.href='courses.html';home.textContent=words.home;nav.append(home);
 if(lab&&!demo){const who=document.createElement('span');who.className='learner-summary';who.textContent=profile?`${words.who}: ${profile.englishName} · ${profile.studentId}`:'';nav.append(who);const edit=document.createElement('button');edit.type='button';edit.textContent=words.edit;edit.onclick=()=>gate(false);nav.append(edit);}
 document.body.prepend(nav);
 let confirmed=false;try{confirmed=!!profile&&sessionStorage.getItem('qinghe-entered-'+lab)===JSON.stringify(profile);}catch{}
 if(lab&&!demo&&!confirmed)gate(true);
 function gate(required){
 if(document.getElementById('learnerGate'))return;
 const layer=document.createElement('div');layer.id='learnerGate';layer.className='learner-gate';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-labelledby','learnerHeading');
 layer.innerHTML='<section class="learner-panel"><p class="learner-kicker">'+(en?'Qinghe Bicycles · Student details':'青禾自行车 · 学生信息')+'</p><h1 id="learnerHeading">'+words.heading+'</h1><p>'+words.intro+'</p><form id="learnerForm" novalidate><label for="learnerEnglishName">'+words.name+'</label><input id="learnerEnglishName" name="englishName" type="text" autocomplete="given-name" maxlength="80" placeholder="e.g. Alex Chen" required><label for="learnerStudentId">'+words.id+'</label><input id="learnerStudentId" name="studentId" type="text" autocomplete="off" maxlength="40" placeholder="e.g. 20260001" required><p id="learnerError" role="alert"></p><button type="submit">'+words.start+'</button></form><a class="learner-home" href="courses.html">'+words.home+'</a></section>';
 const language=document.createElement('a');language.className='learner-home';language.href=(en?'../':'en/')+(file==='lab01'?'intro':file)+'.html'+location.search+location.hash;language.textContent=en?'中文':'English';layer.querySelector('section').append(language);
 const old=Array.from(document.body.children).filter(e=>e.tagName!=='SCRIPT'&&!e.inert);old.forEach(e=>e.inert=true);document.body.append(layer);document.body.classList.add('learner-gated');
 const name=layer.querySelector('#learnerEnglishName'),id=layer.querySelector('#learnerStudentId');name.value=profile?.englishName||'';id.value=profile?.studentId||'';name.focus();
 if(!required){const cancel=document.createElement('button');cancel.type='button';cancel.className='learner-cancel';cancel.textContent=words.cancel;cancel.onclick=()=>{old.forEach(e=>e.inert=false);layer.remove();document.body.classList.remove('learner-gated');};layer.querySelector('section').append(cancel);}
 layer.querySelector('form').onsubmit=e=>{e.preventDefault();const next={englishName:name.value.trim(),studentId:id.value.trim()};if(!valid(next)){layer.querySelector('#learnerError').textContent=words.error;(!/^[A-Za-z][A-Za-z .'-]+$/.test(next.englishName)?name:id).focus();return;}
 try{localStorage.setItem('qinghe-learner-v1',JSON.stringify(next));localStorage.setItem('qinghe-learner-'+lab,JSON.stringify(next));sessionStorage.setItem('qinghe-entered-'+lab,JSON.stringify(next));profile=next;}catch{layer.querySelector('#learnerError').textContent=words.save;return;}
 for(const key of lab==='workflow'?['qinghe-lab01-v1','qinghe-workflow-v5','qinghe-payment-workflow-v1']:[]){try{const saved=JSON.parse(localStorage.getItem(key));if(saved){if(saved.flow){saved.flow.student=next.englishName;saved.flow.studentId=next.studentId;}else if('name' in saved){saved.name=next.englishName;saved.studentId=next.studentId;}localStorage.setItem(key,JSON.stringify(saved));}}catch{}}
 old.forEach(e=>e.inert=false);layer.remove();document.body.classList.remove('learner-gated');location.reload();};
 layer.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=Array.from(layer.querySelectorAll('input,button,a'));if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}});
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
