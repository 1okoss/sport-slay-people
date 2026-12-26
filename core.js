'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const ROUTES={};
const store={get(k,d){try{const v=localStorage.getItem('sn_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('sn_'+k,JSON.stringify(v))}catch(e){}}};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let cleanups=[];const onLeave=f=>cleanups.push(f);

/* ---------- звук ---------- */
let AC;
function beep(f=440,d=.12,type='sine',v=.07){if(!store.get('snd',false))return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(AC.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.stop(AC.currentTime+d)}catch(e){}}
const sfx={ok(){beep(660,.1);setTimeout(()=>beep(990,.15),90)},bad(){beep(160,.25,'sawtooth')},kick(){beep(120,.12,'square')},goal(){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.18,'triangle'),i*110))},hit(){beep(90,.3,'sawtooth',.1)},bonus(){beep(880,.08,'triangle')},click(){beep(500,.05)}};
function sndIcon(){$('#bSnd').textContent=store.get('snd',false)?'Звук включён':'Звук выключен'}

/* ---------- уведомления и окно ---------- */
function toast(t){const d=document.createElement('div');d.textContent=t;$('#toast').appendChild(d);setTimeout(()=>d.remove(),3500)}
function modal(html){$('#mbody').innerHTML=html;$('#modal').hidden=false}

/* ---------- достижения (хранятся только на устройстве) ---------- */
const ACH={first:['👣','Первый шаг','Посетил первый раздел'],erudite:['🧠','Спортивный эрудит','Прошёл 3 теста или викторины'],football:['⚽','Футбольная звезда','Забил 5 голов суммарно'],sled:['🛷','Покоритель трасс','Доехал до финиша «Снежного спуска»'],pro:['🎓','Будущий профессионал','Прошёл профориентационный тест'],gto:['🥇','Знаток ГТО','Набрал 75%+ в челлендже ГТО']};
function award(id){const a=store.get('ach',{});if(a[id])return;a[id]=Date.now();store.set('ach',a);if(!ACH[id])return;toast('Награда: '+ACH[id][1]);sfx.goal()}
function inc(k,n=1){const s=store.get('stat',{});s[k]=(s[k]||0)+n;store.set('stat',s);return s[k]}
function testDone(){if(inc('tests')>=3)award('erudite')}
function achHtml(){const a=store.get('ach',{}),s=store.get('stat',{});return `<div class="ach">${Object.entries(ACH).map(([k,v])=>`<div class="${a[k]?'got':''}"><div class="i">${v[0]}</div><b>${v[1]}</b><br><small>${v[2]}</small></div>`).join('')}</div><p class="src">Тестов пройдено: ${s.tests||0}; голов: ${s.goals||0}. Прогресс хранится только в этом браузере, регистрация не нужна.</p><button class="btn alt" id="resetAch">Сбросить прогресс</button>`}

/* ---------- общие виджеты ---------- */
const res=(em,t,txt,extra='')=>`<div class="result"><div class="em">${em}</div><h3>${t}</h3><p>${txt}</p>${extra}<button class="btn" data-retry>Пройти ещё раз</button></div>`;
function runQuiz(el,qs,done,fin){
 let i=0,s=0;
 const show=()=>{
  if(i>=qs.length){el.innerHTML=done(s,qs.length);const r=$('[data-retry]',el);r&&(r.onclick=()=>{i=0;s=0;show()});testDone();fin&&fin(s,qs.length);return}
  const q=qs[i];
  el.innerHTML=`<div class="qprog"><i style="width:${i/qs.length*100}%"></i></div><small>Вопрос ${i+1} из ${qs.length}</small><h4>${q.q}</h4><div class="opts">${q.o.map((t,k)=>`<button class="opt" data-k="${k}">${t}</button>`).join('')}</div><div class="expl"></div>`;
  $$('.opt',el).forEach(b=>b.onclick=()=>{
   const k=+b.dataset.k,ok=k===q.a;ok?(s++,sfx.ok()):sfx.bad();
   $$('.opt',el).forEach((x,j)=>{x.disabled=true;if(j===q.a)x.classList.add('good');else if(x===b)x.classList.add('bad')});
   $('.expl',el).innerHTML=`<p>${ok?'✅ Верно!':'❌ Не совсем.'} ${q.e}</p><button class="btn nx">${i+1<qs.length?'Дальше →':'Результат'}</button>`;
   $('.nx',el).onclick=()=>{i++;show()};
  });
 };show();
}
function mkTabs(box,items){ // items:[[label,html]]
 box.innerHTML=`<div class="tabs">${items.map((x,i)=>`<button class="tab" data-i="${i}">${x[0]}</button>`).join('')}</div><div class="panel card"></div>`;
 const sel=i=>{$$('.tab',box).forEach((t,k)=>t.classList.toggle('on',k===i));$('.panel',box).innerHTML=items[i][1]+(i<items.length-1?`<p><button class="btn" data-n="${i+1}">Дальше →</button></p>`:'');const n=$('[data-n]',box);n&&(n.onclick=()=>sel(i+1));sfx.click()};
 $$('.tab',box).forEach(t=>t.onclick=()=>sel(+t.dataset.i));sel(0);
}
function mkTimeline(box,steps){ // steps:[[title,text]]
 let cur=0,done=new Set();
 const draw=()=>{box.innerHTML=`<div class="tl">${steps.map((s,i)=>`<button class="${i===cur?'on':done.has(i)?'done':''}" data-i="${i}">${i+1}</button>`).join('')}</div><div class="card panel"><h3>${steps[cur][0]}</h3><p>${steps[cur][1]}</p><button class="btn" id="tn">${cur<steps.length-1?'Этап выполнен →':'Завершить маршрут 🏁'}</button></div>`;
  $$('.tl button',box).forEach(b=>b.onclick=()=>{cur=+b.dataset.i;draw()});
  $('#tn',box).onclick=()=>{done.add(cur);sfx.ok();if(cur<steps.length-1){cur++;draw()}else{toast('🏁 Маршрут пройден!');draw()}}};draw();
}

/* ---------- карты ---------- */
function mkMap(id,c,z){const el=document.getElementById(id);if(!window.L){el.innerHTML='<div class="note">Карта не загрузилась: нужен интернет для Leaflet и плиток OpenStreetMap.</div>';return null}
 const m=L.map(id,{scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false}).setView(c,z);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OpenStreetMap'}).addTo(m);onLeave(()=>{m.stop();m.remove()});return m}
const pin=t=>L.divIcon({className:'pin',html:TICON[t]||'📍',iconSize:[30,30],iconAnchor:[15,15]});
const regDot=(r,cb)=>L.circleMarker(r.ll,{radius:5,color:'#fff',weight:1,fillColor:'#1747e0',fillOpacity:.85}).bindTooltip(r.n).on('click',()=>cb(r.n));
function tryGeo(m,cb){fetch('data/regions.geojson').then(r=>r.ok?r.json():null).then(g=>{if(!g)return;L.geoJSON(g,{style:{color:'#1747e0',weight:1,fillOpacity:.08},onEachFeature:(f,l)=>l.on('click',()=>{const nm=(f.properties.name||f.properties.NAME||'').toLowerCase();const r=REG.find(x=>nm.includes(x.n.split(' ')[0].toLowerCase().slice(0,6)));r&&cb(r.n)})}).addTo(m)}).catch(()=>{})}
const regOpts=()=>REG.map(r=>`<option>${r.n}</option>`).join('');
const zemNote=n=>ZEM_NO.includes(n)?'':`<li>«Земский тренер»: для переезжающих в населённый пункт до 50 тыс. жителей — ${ZEM2.includes(n)?'<span class="hl">2 млн ₽</span> (регионы Дальнего Востока и новые регионы; проверь по условиям программы)':'<span class="hl">1 млн ₽</span>'} (РБК, материал редакции)</li>`;
const regPanel=n=>{
 const fs=FAC.filter(f=>f.reg===n),inf=RINFO[n]||[];
 const known=inf.length||fs.length;
 const head=known
  ?`<h4>Что известно из наших источников</h4><ul>${inf.map(i=>`<li>${i}</li>`).join('')}${fs.map(f=>`<li>${TICON[f.type]} ${f.n}</li>`).join('')}${zemNote(n)}</ul>`
  :`<p>Проверенных объектов в базе для региона пока нет. </p><ul>${zemNote(n)}</ul>`;
 return `<h3>${n}</h3>${head}<h4>Как найти бесплатное</h4><ol><li>Администрация вашего района или города.</li><li>Региональное министерство (департамент) спорта.</li><li>Ближайшая муниципальная спортшкола — узнай про бюджетные места.</li><li>Госуслуги: можно отправить обращение и отслеживать ответ.</li></ol>`;
};

/* ---------- маршрутизация ---------- */
const PAGES=SECTIONS.concat([{id:'arena',n:'Игровая арена',i:'🎮'}]);

function showAch(){
 modal('<h2>🏆 Мои достижения</h2>'+achHtml());
 $('#resetAch').onclick=()=>{store.set('ach',{});store.set('stat',{});store.set('arena_played',{});showAch()};
}
window.addEventListener('hashchange',()=>route());
$('#mx').onclick=()=>{$('#modal').hidden=true};
$('#modal').onclick=e=>{if(e.target.id==='modal')$('#modal').hidden=true};
$('#bSnd').onclick=()=>{store.set('snd',!store.get('snd',false));sndIcon();sfx.click()};
$('#bAch').onclick=showAch;
