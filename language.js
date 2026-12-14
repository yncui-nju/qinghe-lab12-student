(function(){
'use strict';
const en=document.documentElement.lang==='en';
const page=location.pathname.split('/').pop()||'index.html';
const key='qinghe-language-fields:'+page;
const bar=document.createElement('div');bar.className='language-bar';bar.setAttribute('role','navigation');bar.setAttribute('aria-label','Language / 语言');
bar.innerHTML='<span>Language / 语言</span><a href="'+(en?'../':'')+page+'" lang="zh-CN" '+(!en?'aria-current="true"':'')+'>中文</a><a href="'+(en?'':'en/')+page+'" lang="en" '+(en?'aria-current="true"':'')+'>English</a>';
document.body.prepend(bar);
const spacer=document.createElement('div');spacer.className='language-bar-spacer';spacer.setAttribute('aria-hidden','true');bar.after(spacer);
function sizeLanguageBar(){const height=bar.getBoundingClientRect().height;spacer.style.height=height+'px';document.documentElement.style.setProperty('--language-bar-height',height+'px');}
sizeLanguageBar();if(window.ResizeObserver)new ResizeObserver(sizeLanguageBar).observe(bar);window.addEventListener('resize',sizeLanguageBar);

bar.querySelectorAll('a').forEach(a=>{a.href+=location.search+location.hash;a.addEventListener('click',()=>{try{const fields=Array.from(document.querySelectorAll('input:not([type=file]),textarea,select')).map((e,i)=>({id:e.id,name:e.name,index:i,type:e.type,value:e.value,checked:e.checked}));sessionStorage.setItem(key,JSON.stringify({fields,signature:fields.map(f=>[f.id,f.name,f.type].join('|')).join(';'),at:Date.now()}));}catch{}})});
function restore(){try{if(page==='workflow.html'||page==='erp.html'||['crm-studio.html','crm-flow.html'].includes(page)){sessionStorage.removeItem(key);return;}const raw=sessionStorage.getItem(key);if(!raw)return;sessionStorage.removeItem(key);const data=JSON.parse(raw);if(Date.now()-data.at>30000)return;const fields=Array.from(document.querySelectorAll('input:not([type=file]),textarea,select'));const signature=fields.map(e=>[e.id,e.name,e.type].join('|')).join(';');if(signature!==data.signature)return;for(const f of data.fields){const e=(f.id&&document.getElementById(f.id))||(f.name&&fields.filter(e=>e.name===f.name).length===1?fields.find(e=>e.name===f.name):fields[f.index]);if(!e||e.type!==f.type||e.readOnly||e.disabled)continue;if(e.type==='checkbox'||e.type==='radio')e.checked=f.checked;else if(e.tagName==='SELECT'){if(Array.from(e.options).some(o=>o.value===f.value))e.value=f.value;}else e.value=f.value;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}}catch{}}
restore();
function fileControls(){if(en)document.querySelectorAll('table').forEach(table=>{if(table.parentElement.matches('.lang-table-scroll,.table-scroll,.table-wrap'))return;const wrap=document.createElement('div');wrap.className='lang-table-scroll';table.parentNode.insertBefore(wrap,table);wrap.append(table);});document.querySelectorAll('input[type=file]').forEach(input=>{if(input.parentElement.classList.contains('language-file-control'))return;const wrap=document.createElement('span');wrap.className='language-file-control';const text=document.createElement('span');text.textContent=en?'Choose file':'选择文件';input.parentNode.insertBefore(wrap,input);wrap.append(text,input);});}
fileControls();new MutationObserver(fileControls).observe(document.body,{childList:true,subtree:true});
})();
