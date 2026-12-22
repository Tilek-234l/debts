/* Собирает приложение для телефона из src/index.html в корень репозитория: node src/phone/build.js */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const src=path.join(__dirname,'..','index.html'),out=path.join(__dirname,'..','..');
let s=fs.readFileSync(src,'utf8');
const r=(a,b)=>{const n=s.split(a).length-1;if(n!==1)throw Error(n+' совпадений: '+a);s=s.replace(a,()=>b)};
/* цвета без light-dark(): работает и на старых iPhone */
let L='',D='',i=0;
s=s.replace(/light-dark\(([^,()]+),([^,()]+)\)/g,(_,a,b)=>{L+=`--c${i}:${a};`;D+=`--c${i}:${b};`;return`var(--c${i++})`});
if(s.includes('light-dark('))throw Error('остался light-dark');
r(':root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}','');
r('<style>',`<style>
:root{${L}}@media(prefers-color-scheme:dark){:root{${D}}}
@font-face{font-family:"Golos Text";font-weight:400 900;font-display:swap;src:url(fonts/golos-cyr.woff2);unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}
@font-face{font-family:"Golos Text";font-weight:400 900;font-display:swap;src:url(fonts/golos-cyrx.woff2);unicode-range:U+0460-048F,U+0492-04AF,U+04B2-052F}
@font-face{font-family:"Golos Text";font-weight:400 900;font-display:swap;src:url(fonts/golos-lat.woff2);unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2212}
@font-face{font-family:Literata;font-weight:200 900;font-display:swap;src:url(fonts/literata-cyr.woff2);unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}
@font-face{font-family:Literata;font-weight:200 900;font-display:swap;src:url(fonts/literata-cyrx.woff2);unicode-range:U+0460-048F,U+0492-04AF,U+04B2-052F}
@font-face{font-family:Literata;font-weight:200 900;font-display:swap;src:url(fonts/literata-lat.woff2);unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2212}`);
s=s.replace(/<link rel="preconnect"[^\n]*\n<link href="https:\/\/fonts[^\n]*\n/,'').replace(/<meta name="claude:search"[^\n]*\n/,'');
r('<claude-share></claude-share>','');
r('content="width=device-width,initial-scale=1"','content="width=device-width,initial-scale=1,viewport-fit=cover"');
r('</style>',`/* телефон: вырез, нижняя полоса, поля дат */
.top{padding-top:env(safe-area-inset-top)}
#strip{position:fixed;inset:0 0 auto;height:env(safe-area-inset-top);background:var(--band);z-index:3}
nav{top:env(safe-area-inset-top)}
main{padding-bottom:calc(72px + env(safe-area-inset-bottom))}
#toast{bottom:calc(18px + env(safe-area-inset-bottom))}#toast.on{display:flex}
@media(max-width:600px){dialog{padding-bottom:calc(28px + env(safe-area-inset-bottom))}}
input[type=date]{-webkit-appearance:none;appearance:none;min-width:0}input[type=date]::-webkit-date-and-time-value{text-align:left}
button,a,.btn{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#nag{margin-top:20px}
#guide{display:none}.install>*{display:none!important}
.install #guide{display:grid!important;gap:20px;align-content:start;min-height:100vh;padding:calc(32px + env(safe-area-inset-top)) 24px 40px;background:var(--band);color:#fff}
#guide img{width:88px;height:88px;border-radius:20px;border:2px solid #ffffff55}
#guide h1{font-size:32px}#guide ol{margin:0;padding-left:1.3em;display:grid;gap:14px;font-size:18px}#guide a{color:#fff}
#guide .btn,#guide .pri{color:#0b4f8a;background:#fff;border-color:#fff;justify-self:start}#guide button:not(.pri){background:transparent;color:#fff;border-color:#ffffff99}
</style>
<meta name="description" content="Учёт долгов клиентов и напоминания об оплате. Записи хранятся только в вашем телефоне.">
<meta name="robots" content="noindex">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Долги"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="format-detection" content="telephone=no"><meta name="theme-color" content="#0b4f8a">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">
<script src="lang.js"></script><script src="phone.js"></script>`);
r('<script src="lang.js"></script>\n<script>\n{','<script>\n{');
r('<body data-view="today">',`<body data-view="today">
<div id="strip"></div>
<div id="guide"><div class="acts" data-raw><button type="button" data-a="lang" data-l="ky">Кыргызча</button><button type="button" data-a="lang" data-l="ru">Русский</button></div><img src="icon-180.png" alt=""><h1>Долги клиентов</h1><p>Поставьте приложение на экран телефона. Записи будут храниться в нём, поэтому здесь, в браузере, ничего вводить не нужно.</p>
<ol><li>Откройте эту страницу в Safari.</li><li>Нажмите «Поделиться» (квадрат со стрелкой вверх). Если его не видно, сначала нажмите «…» рядом с адресом.</li><li>Прокрутите список и выберите «На экран “Домой”». Переключатель про веб-приложение оставьте включённым.</li><li>Нажмите «Добавить» и открывайте приложение с иконки.</li></ol>
<p>Чтобы каждый день в 9:00 телефон напоминал проверить долги, добавьте событие в Календарь.</p><a class="btn" id="ics" href="utro.ics">Добавить в Календарь</a></div>`);
r('<main class="wrap">',`<main class="wrap">
  <div class="ask" id="upd" hidden><span>Есть новая версия приложения. Записи сохранятся.</span><button id="upd-b">Обновить</button></div>
  <div class="ask" id="nag" hidden><span id="nag-t"></span><button id="nag-b">Сохранить копию</button></div>`);
r('.top{background','main #nag,main #upd{margin:0 0 20px}\n.top{background');r('#nag{margin-top:20px}\n','');
r('<div id="exp" hidden>',`<div id="copy">
      <h2>Резервная копия</h2>
      <p style="margin-block:8px 14px">Записи хранятся только в этом телефоне. Раз в неделю сохраняйте копию в «Файлы» или отправляйте её себе в WhatsApp. Из копии всё восстановится на новом телефоне.</p>
      <div class="acts"><button class="pri" type="button" id="b-save">Сохранить копию</button></div>
      <label style="margin-top:16px;max-width:420px">Загрузить копию<input id="b-file" type="file"></label>
      <p id="b-say" role="status" style="margin-block:10px"></p><button type="button" class="pri" id="b-yes" hidden>Заменить записи</button>
    </div>
    <div>
      <h2>WhatsApp</h2>
      <label style="margin-top:8px;max-width:420px">Как открывать<select id="p-wa"><option value="web">Через ссылку wa.me</option><option value="app">Сразу в приложении WhatsApp</option></select></label>
      <p class="hint">Если перед чатом открывается лишняя страница, выберите второй вариант. Он открывает обычный WhatsApp, для WhatsApp Business оставьте первый.</p>
    </div>
    <div id="exp" hidden>`);
r('Копия для Excel','Таблицы для Excel');
r('Сохраняйте копию раз в неделю. Файл с долгами можно загрузить обратно через перенос.','Для бухгалтерии или просмотра на компьютере.');
r("const wa=(c,t)=>'https://wa.me/'+tel(c.phone)+'?text='+encodeURIComponent(t);","const wa=(c,t)=>phone.wa(tel(c.phone),t);");
/* всплывающая подсказка работает и без popover (iOS 16) */
r('#toast:not(:popover-open){display:none}','#toast{display:none}');
r("const hide=()=>{try{t.hidePopover()}catch{}};","const hide=()=>{t.classList.remove('on');try{t.hidePopover()}catch{}};");
r("try{hide();t.showPopover()}catch{}","hide();t.classList.add('on');try{t.showPopover()}catch{}");
s=s.split('База недоступна. Войдите в Claude и откройте страницу снова.').join('Память телефона недоступна. Закройте приложение и откройте снова.');
r('Не сохранилось. Проверьте интернет и повторите.','Не сохранилось. Проверьте, есть ли свободное место в телефоне, и повторите.');
r('Записи пока не загрузились. Проверьте интернет, страница пробует снова.','Записи пока не загрузились. Закройте приложение и откройте снова.');
r('Связь с базой прервалась. Откройте страницу снова.','Память телефона недоступна. Закройте приложение и откройте снова.');
r('Место в базе закончилось. Скачайте копию и удалите старых клиентов.','В телефоне закончилось место. Освободите его и повторите.');
r('Не удалось скачать. Откройте страницу в браузере на компьютере.','Не удалось передать файл. Попробуйте ещё раз.');
if(/Claude(?!\.|\?)/.test(s))throw Error('осталось упоминание Claude: '+s.match(/.{40}Claude.{40}/)?.[0]);
fs.mkdirSync(out+'/fonts',{recursive:true});
const put=(f,d)=>fs.writeFileSync(path.join(out,f),d);
put('index.html',s);
put('phone.js',fs.readFileSync(path.join(__dirname,'phone.js')));put('lang.js',fs.readFileSync(path.join(__dirname,'..','lang.js')));
const ics=fs.readFileSync(path.join(__dirname,'utro.ics'),'utf8').replace(/\r?\n/g,'\r\n');
put('utro.ics',ics);put('utro-ky.ics',ics.replace(/Проверить долги клиентов/g,'Карыздарды текшерүү').replace('Откройте приложение «Долги»','«Карыздар» тиркемесин ачыңыз'));
for(const[f,l,name,short_name]of[['manifest','ru','Долги клиентов','Долги'],['manifest-ky','ky','Кардарлардын карыздары','Карыздар']])put(f+'.webmanifest',JSON.stringify({name,short_name,lang:l,start_url:'./?l='+l,scope:'./',display:'standalone',background_color:'#0b4f8a',theme_color:'#0b4f8a',icons:[192,512].map(n=>({src:`icon-${n}.png`,sizes:`${n}x${n}`,type:'image/png',purpose:'any'}))},null,1));
const files=['./','lang.js','phone.js','manifest.webmanifest','manifest-ky.webmanifest','icon-180.png','icon-192.png','icon-512.png',...fs.readdirSync(out+'/fonts').filter(f=>f.endsWith('.woff2')).map(f=>'fonts/'+f)];
const h=crypto.createHash('sha1');for(const f of files)h.update(fs.readFileSync(path.join(out,f==='./'?'index.html':f)));
put('sw.js',fs.readFileSync(path.join(__dirname,'sw.js'),'utf8').replace('__VER__',h.digest('hex').slice(0,10)).replace('__FILES__',JSON.stringify(files)));
put('.nojekyll','');
console.log('готово',files.length,'файлов');
