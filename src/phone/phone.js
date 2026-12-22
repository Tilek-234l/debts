/* Хранение в самом телефоне. Даёт странице те же функции записи, что и версия в Claude. */
{
const mem=new Map(),subs=[];let idb=null;
const copy=o=>JSON.parse(JSON.stringify(o));
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
const merge=(a,b)=>{for(const k in b){const x=b[k],y=a[k];if(x&&typeof x==='object'&&!Array.isArray(x)&&y&&typeof y==='object'&&!Array.isArray(y))merge(y,x);else a[k]=x}return a};
const ls={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};

const opened=new Promise((ok,no)=>{
  const r=indexedDB.open('dolgi',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('docs');
  r.onerror=()=>no(r.error);
  r.onsuccess=()=>{idb=r.result;idb.onclose=()=>{idb=null};load().then(ok,no)};
});
opened.catch(()=>{});
const reopen=()=>new Promise((ok,no)=>{const r=indexedDB.open('dolgi',1);r.onerror=()=>no(r.error);r.onsuccess=()=>{idb=r.result;idb.onclose=()=>{idb=null};ok()}});
function load(){return new Promise((ok,no)=>{
  const s=idb.transaction('docs').objectStore('docs'),k=s.getAllKeys(),v=s.getAll();
  s.transaction.oncomplete=()=>{mem.clear();k.result.forEach((x,i)=>mem.set(x,freeze(v.result[i])));ok()};
  s.transaction.onerror=()=>no(s.transaction.error);
})}
/* запись считается сохранённой только после ответа телефона; iOS может закрыть базу, пока приложение свёрнуто */
async function commit(work,again=true){
  try{
    if(!idb)await reopen();
    await new Promise((ok,no)=>{const t=idb.transaction('docs','readwrite');work(t.objectStore('docs'));t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)});
  }catch(e){if(again&&(e?.name==='InvalidStateError'||/closed|closing|lost/i.test(e?.message||''))){idb=null;return commit(work,false)}throw{code:e?.name==='QuotaExceededError'?'quota_exceeded':'unavailable',message:String(e)}}
}
const channel='BroadcastChannel'in self?new BroadcastChannel('dolgi'):null;
if(channel)channel.onmessage=()=>load().then(fire);
const fire=()=>subs.forEach(f=>f());
const changed=()=>{ls.set('dk-changed',String(Date.now()));channel?.postMessage(1);fire();nag()};
let queue=Promise.resolve();
const inLine=f=>{const p=queue.then(f);queue=p.catch(()=>{});return p};
const put=(path,make)=>inLine(async()=>{await opened;const d=freeze(make());await commit(s=>s.put(d,path));mem.set(path,d);changed()});

const meta={fromCache:false,hasPendingWrites:false};
const snap=p=>({id:p.split('/').pop(),exists:mem.has(p),data:()=>mem.get(p),metadata:meta});
const listen=(make,next,err)=>{const f=()=>next(make());opened.then(()=>{subs.push(f);f()},e=>err?.({code:'unavailable',message:String(e)}));return()=>{const i=subs.indexOf(f);if(i>=0)subs.splice(i,1)}};
const doc=p=>({id:p.split('/').pop(),path:p,
  set:d=>put(p,()=>copy(d)),
  update:d=>put(p,()=>{if(!mem.has(p))throw{code:'invalid_argument'};return merge(copy(mem.get(p)),copy(d))}),
  delete:()=>inLine(async()=>{await opened;await commit(s=>s.delete(p));mem.delete(p);changed()}),
  onSnapshot:(n,e)=>listen(()=>snap(p),n,e)});
const db={doc,collection:c=>({doc:i=>doc(c+'/'+i),onSnapshot:(n,e)=>listen(()=>{const docs=[...mem.keys()].filter(k=>k.startsWith(c+'/')).sort().map(snap);return{docs,size:docs.length,empty:!docs.length,metadata:meta}},n,e)})};

/* файл уходит через меню «Поделиться»; на компьютере скачивается */
async function save({filename,data}){
  const type=filename.endsWith('.csv')?'text/csv':'application/json';
  let f=new File([data],filename,{type});
  const phone=matchMedia('(pointer:coarse)').matches;
  if(phone&&navigator.canShare){
    if(!navigator.canShare({files:[f]}))f=new File([data],filename+'.txt',{type:'text/plain'});
    if(navigator.canShare({files:[f]})){
      try{await navigator.share({files:[f]});return{status:'saved'}}
      catch(e){throw{code:e?.name==='AbortError'?'declined':'unavailable'}}
    }
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  return{status:'saved'};
}
window.claude={use:async n=>n==='db'?opened.then(()=>db,()=>null):n==='downloads'?{save}:null};
window.phone={wa:(n,t)=>(ls.get('dk-wa')==='app'?'whatsapp://send?phone='+n+'&text=':'https://wa.me/'+n+'?text=')+encodeURIComponent(t)};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="whatsapp:"]');if(a){e.preventDefault();location.href=a.href}},true);

/* ---------- резервная копия ---------- */
const $=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0');
const ymd=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),dmy=s=>s.split('-').reverse().join('.');
const clients=()=>[...mem.keys()].filter(k=>k.startsWith('clients/')).length;
const say=(t,undo)=>{const el=$('#b-say');el.textContent=t;if(undo){const b=document.createElement('button');b.type='button';b.textContent=T('Вернуть прежние записи');b.onclick=undo;el.append(document.createElement('br'),b)}};
async function backup(){
  const now=Date.now();
  try{await save({filename:'dolgi-kopiya-'+ymd()+'.json',data:JSON.stringify({app:'dolgi',v:1,date:ymd(),docs:[...mem]})});ls.set('dk-backup',String(now));say(T('Копия от {0} передана. Проверьте, что файл появился там, куда вы его отправили.',dmy(ymd())));nag()}
  catch(e){if(e?.code!=='declined')say(T('Не получилось передать файл. Попробуйте ещё раз.'))}
}
function read(t){
  const j=JSON.parse(t.replace(/^\ufeff/,''));
  if(j?.app!=='dolgi'||!Array.isArray(j.docs))throw 0;
  for(const x of j.docs){const[p,d]=x;if(!/^(clients\/[\w-]{1,64}|settings\/main)$/.test(p)||!d||typeof d!=='object'||Array.isArray(d)||(p[0]==='c'&&typeof d.name!=='string'))throw 0}
  return j;
}
const replaceAll=docs=>inLine(async()=>{await commit(s=>{s.clear();docs.forEach(([p,d])=>s.put(d,p))});mem.clear();docs.forEach(([p,d])=>mem.set(p,freeze(copy(d))));changed()});
let ready=null;
async function pick(e){
  const f=e.target.files[0];e.target.value='';ready=null;$('#b-yes').hidden=true;if(!f)return;
  try{ready=read(await f.text());const n=ready.docs.filter(x=>x[0][0]==='c').length;
    say(T('В копии от {0} клиентов: {1}. Сейчас в телефоне: {2}. Записи в телефоне будут заменены.',dmy(String(ready.date)),n,clients()));$('#b-yes').hidden=false}
  catch{say(T('Это не копия приложения. Выберите файл, имя которого начинается с dolgi-kopiya.'))}
}
async function restore(){
  const old=[...mem],j=ready;if(!j)return;ready=null;$('#b-yes').hidden=true;
  try{await replaceAll(j.docs);say(T('Записи загружены из копии.'),()=>replaceAll(old).then(()=>say(T('Прежние записи возвращены.')),()=>say(T('Не получилось вернуть записи.'))))}
  catch{say(T('Не получилось загрузить. Записи в телефоне остались прежними.'))}
}
function nag(){
  const el=$('#nag');if(!el)return;
  const last=+ls.get('dk-backup')||0,ch=+ls.get('dk-changed')||0,n=clients();
  if(n&&!ls.get('dk-first'))ls.set('dk-first',String(Date.now()));
  const from=last||+ls.get('dk-first')||Date.now(),d=Math.floor((Date.now()-from)/864e5);
  el.hidden=!(n&&ch>last&&d>=(last?7:1));
  $('#nag-t').textContent=last?T('Последняя копия записей: {0}.',dmy(ymd(new Date(last)))):T('Копии записей ещё нет. Если телефон потеряется, долги пропадут вместе с ним.');
}

/* ---------- установка ---------- */
document.addEventListener('DOMContentLoaded',()=>{
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
  const app=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  if(ios&&!app)document.body.classList.add('install');
  $('#p-wa').value=ls.get('dk-wa')==='app'?'app':'web';
  $('#p-wa').onchange=e=>{ls.set('dk-wa',e.target.value);fire()};
  $('#b-save').onclick=$('#nag-b').onclick=backup;$('#b-file').onchange=pick;$('#b-yes').onclick=restore;
  opened.then(nag,()=>{});
  /* календарь и название иконки на выбранном языке */
  const names=()=>{const ky=lang.ui==='ky';$('#ics').href=ky?'utro-ky.ics':'utro.ics';$('link[rel=manifest]').href=ky?'manifest-ky.webmanifest':'manifest.webmanifest';$('meta[name=apple-mobile-web-app-title]').content=T('Долги')};
  names();addEventListener('dk-lang',()=>{names();nag();say('')});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)nag()});
  if(app)navigator.storage?.persist?.().catch(()=>{});
  if('serviceWorker'in navigator){
    /* новая версия скачивается в фоне; страницу обновляет сам человек, чтобы не потерять набранное */
    const had=!!navigator.serviceWorker.controller;let reg=null;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)$('#upd').hidden=false});
    $('#upd-b').onclick=()=>location.reload();
    navigator.serviceWorker.register('sw.js').then(r=>{reg=r;return r.update()}).catch(()=>{});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg?.update().catch(()=>{})});
  }
});
}
