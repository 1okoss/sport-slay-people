'use strict';
/* ===== arena.js — игровая арена: «Футбольный вызов», «Снежный спуск», достижения ===== */

/* ---------- стили игр (подключаются один раз) ---------- */
(function(){
 if(document.getElementById('arena-css'))return;
 const s=document.createElement('style');s.id='arena-css';
 s.textContent=`
 .pk{max-width:560px;margin:auto}
 .pitchbox{position:relative;height:230px;border-radius:16px;overflow:hidden;background:linear-gradient(#7be495,#2e9e4f);margin-bottom:12px}
 .goalnet{position:absolute;left:50%;top:14px;width:280px;height:120px;transform:translateX(-50%);border:5px solid #fff;border-bottom:none;background:repeating-linear-gradient(45deg,rgba(255,255,255,.3) 0 6px,transparent 6px 12px)}
 .keeper{position:absolute;top:70px;left:50%;font-size:2.6rem;transform:translateX(-50%);transition:transform .45s ease-out}
 .fball{position:absolute;bottom:12px;left:50%;font-size:2rem;transform:translate(-50%,0);transition:transform .6s cubic-bezier(.2,.8,.3,1)}
 .pdots{display:flex;gap:8px;justify-content:center;font-size:1.4rem;margin:6px 0}
 .skihud{display:flex;justify-content:space-between;gap:8px;max-width:360px;margin:0 auto 8px;flex-wrap:wrap}
 #kc{width:100%;max-width:360px;display:block;margin:auto;border-radius:14px;background:#e6f4ff;touch-action:none}
 #km{max-width:520px;margin:12px auto 0}
 .gmsg{text-align:center}
 `;
 document.head.appendChild(s);
})();

/* ---------- достижения арены ---------- */
const ARENA_ACH=[
 {id:'striker',n:'Бомбардир',i:'⚽',d:'Забей 5 из 5 в «Футбольном вызове»'},
 {id:'skier',n:'Горнолыжник',i:'⛷️',d:'Набери 300 очков в «Снежном спуске»'},
 {id:'arena',n:'Игрок арены',i:'🎮',d:'Сыграй в обе игры арены'},
 {id:'forum',n:'Автор обращения',i:'📮',d:'Собери текст обращения в разделе «Обращения»'}
];
// если в core.js уже есть список ACH — аккуратно дополняем его (поля id, n, i, d — мои предположения)
(function(){
 try{
  if(typeof ACH==='undefined')return;
  if(Array.isArray(ACH))ARENA_ACH.forEach(a=>{if(!ACH.some(x=>x.id===a.id))ACH.push(a)});
  else ARENA_ACH.forEach(a=>{if(!ACH[a.id])ACH[a.id]=[a.i,a.n,a.d]});
 }catch(e){}
})();

// выдаёт достижение: сначала пробует штатный award(), если он не знает id — пишет в store сам
function aw(id){
 let a={};try{a=store.get('ach',{})||{}}catch(e){}
 if(a[id])return;
 try{award(id)}catch(e){}
 let b={};try{b=store.get('ach',{})||{}}catch(e){}
 if(!b[id]){
  b[id]=true;try{store.set('ach',b)}catch(e){}
  const d=ARENA_ACH.find(x=>x.id===id);
  try{toast('🏆 Достижение: '+(d?d.n:id))}catch(e){}
 }
}
function markPlayed(k){
 const p=store.get('arena_played',{})||{};p[k]=true;store.set('arena_played',p);
 if(p.fb&&p.ski)aw('arena');
}

/* ---------- банк вопросов (только цифры, уже проверенные в других разделах) ---------- */
const AQ=[
 {q:'С какого возраста можно участвовать в ГТО?',o:['С 6 лет','С 14 лет','Только с 18 лет'],a:0,e:'Участвовать можно бесплатно с шести лет, верхней границы нет.'},
 {q:'Сколько ступеней в ГТО?',o:['6','12','18'],a:2,e:'В ГТО 18 ступеней — от 6–7 лет до 70+.'},
 {q:'Какая цель по доле регулярно занимающихся спортом поставлена на 2030 год?',o:['50%','70%','90%'],a:1,e:'Стратегия-2030 ставит цель в 70%.'},
 {q:'Чья цифра — 62,6% систематически занимающихся за 2025 год?',o:['Минспорта','Росстата','Фонда грантов'],a:0,e:'Это данные Минспорта России, план был 59,8%.'},
 {q:'Сколько стоит тестирование ГТО?',o:['Бесплатно','500 ₽','Зависит от знака'],a:0,e:'Тестирование ГТО бесплатно.'},
 {q:'Какой размер налогового вычета за ГТО в год?',o:['5 000 ₽','18 000 ₽','100 000 ₽'],a:1,e:'Вычет — 18 000 ₽ в год, одинаков для всех знаков.'},
 {q:'Где не действует программа «Земский тренер»?',o:['В Москве, Петербурге и Севастополе','В Сибири','Нигде'],a:0,e:'Программа не действует в Москве, Петербурге и Севастополе.'},
 {q:'По какому результату определяют итоговый знак ГТО?',o:['По самому низкому из зачтённых','По среднему','По самому высокому'],a:0,e:'Итоговый знак определяют по самому низкому результату.'},
 {q:'По какой форме Минспорт считает долю занимающихся?',o:['По опросу домохозяйств','По форме 1-ФК: отчётность организаций','По продажам абонементов'],a:1,e:'Форма 1-ФК — это отчётность организаций.'},
 {q:'До какой суммы можно вернуть налог за фитнес в год при ставке 13%?',o:['До 1 500 ₽','До 19 500 ₽','До 195 000 ₽'],a:1,e:'До 19 500 ₽ в год, лимит общий с лечением и учёбой.'}
];
const mkQ=q=>{ // перемешиваем варианты и пересчитываем номер верного
 const o=shuffle(q.o.map((t,k)=>[t,k]));
 return {q:q.q,o:o.map(x=>x[0]),a:o.findIndex(x=>x[1]===q.a),e:q.e};
};

/* =========================================================
   ⚽ ФУТБОЛЬНЫЙ ВЫЗОВ
   ========================================================= */
function footballGame(box,done){
 const qs=shuffle(AQ.slice()).slice(0,5).map(mkQ);
 let i=0,goals=0,alive=true;const log=[];
 const dots=()=>qs.map((_,k)=>`<span>${log[k]===undefined?'⚪':log[k]?'⚽':'❌'}</span>`).join('');
 const show=()=>{
  if(!alive)return;
  if(i>=qs.length)return fin();
  const q=qs[i];
  box.innerHTML=`<div class="pk"><div class="pdots">${dots()}</div>
   <div class="pitchbox"><div class="goalnet"></div><div class="keeper" id="kp">🧤</div><div class="fball" id="fb">⚽</div></div>
   <small>Удар ${i+1} из ${qs.length}</small><h4>${q.q}</h4>
   <div class="opts">${q.o.map((t,k)=>`<button class="opt" data-k="${k}">${t}</button>`).join('')}</div><div id="fx"></div></div>`;
  $$('.opt',box).forEach(b=>b.onclick=()=>{
   $$('.opt',box).forEach((x,j)=>{x.disabled=true;if(j===q.a)x.classList.add('good');else if(x===b)x.classList.add('bad')});
   const ok=+b.dataset.k===q.a,side=Math.floor(Math.random()*3)-1; // -1, 0, 1
   const bx=side*85,kp=$('#kp',box),fb=$('#fb',box);
   fb.style.transform=`translate(calc(-50% + ${bx}px),-120px) scale(.7)`;
   // верный ответ: вратарь прыгает не туда; неверный: ловит мяч
   const kx=ok?(side===0?-1:-side)*85:bx;
   kp.style.transform=`translateX(calc(-50% + ${kx}px))`;
   if(ok){goals++;if(inc('goals')>=5)award('football');sfx.goal()}else sfx.bad();
   log[i]=ok;
   setTimeout(()=>{
    if(!alive)return;
    $('#fx',box).innerHTML=`<p>${ok?'⚽ ГОЛ!':'🧤 Вратарь поймал.'} ${q.e}</p><button class="btn" id="nx">${i+1<qs.length?'Следующий удар →':'Итог'}</button>`;
    $('#nx',box).onclick=()=>{i++;show()};
   },750);
  });
 };
 const fin=()=>{
  const best=Math.max(goals,store.get('fbbest',0));store.set('fbbest',best);
  box.innerHTML=`<div class="result gmsg"><div class="pdots">${dots()}</div><h3>${goals===5?'🏆 Хет-трик и ещё два!':goals>=3?'👏 Хороший матч':'💪 Есть куда расти'}</h3>
   <p>Забито: <b>${goals}</b> из ${qs.length}. Лучший результат на этом устройстве: ${best}.</p><button class="btn" id="again">Сыграть ещё</button></div>`;
  $('#again',box).onclick=()=>document.getElementById('pf').click();
  markPlayed('fb');if(goals===qs.length)aw('striker');
  done&&done();
 };
 show();
 return ()=>{alive=false};
}

/* =========================================================
   ⛷️ СНЕЖНЫЙ СПУСК
   ========================================================= */
function skiGame(box,done){
 const W=360,H=520,PY=120;
 box.innerHTML=`<div class="skihud"><b>Очки: <span id="ks">0</span></b><b id="kl">❤️❤️❤️</b><b>Рекорд: <span id="kb">${store.get('skibest',0)}</span></b></div>
  <canvas id="kc" width="${W}" height="${H}"></canvas><div id="km"></div>`;
 const cv=$('#kc',box),cx=cv.getContext('2d'),km=$('#km',box);
 let alive=true,raf=0,last=0,S,px=null;const keys={};

 const reset=()=>{S={x:W/2,score:0,lives:3,flags:0,objs:[],sp:0,t:0,inv:0,speed:170,state:'ready',
  snow:Array.from({length:40},()=>({x:Math.random()*W,y:Math.random()*H,v:60+Math.random()*100}))}};
 const hud=()=>{$('#ks',box).textContent=Math.floor(S.score);$('#kl',box).textContent='❤️'.repeat(Math.max(0,S.lives))||'💔'};

 const startMsg=()=>{
  km.innerHTML=`<div class="gmsg"><p>Двигайся <b>стрелками</b>, клавишами <b>A / D</b> или <b>пальцем</b> по полю. Объезжай 🌲, собирай 🚩. Каждые 5 флажков — вопрос: верный ответ даёт +1 жизнь.</p><button class="btn" id="go">Старт</button></div>`;
  $('#go',box).onclick=()=>{km.innerHTML='';S.state='run';cv.focus&&cv.focus()};
 };
 const askQ=()=>{
  S.state='quiz';
  miniQuiz(km,[mkQ(AQ[Math.floor(Math.random()*AQ.length)])],ok=>{
   if(!alive)return;
   if(ok){S.lives=Math.min(3,S.lives+1);S.score+=50;toast('+1 жизнь, +50 очков')}
   km.innerHTML='';S.state='run';hud();
  });
 };
 const over=()=>{
  S.state='over';
  const sc=Math.floor(S.score),best=Math.max(sc,store.get('skibest',0));
  store.set('skibest',best);$('#kb',box).textContent=best;
  km.innerHTML=`<div class="result gmsg"><h3>${sc>=300?'🏆 Отличный спуск!':'🏁 Финиш'}</h3><p>Твой счёт: <b>${sc}</b>. Рекорд на этом устройстве: ${best}.</p>${sc>=300?'':'<p class="src">Нужно 300 очков, чтобы открыть «Горнолыжника».</p>'}<button class="btn" id="rs">Ещё раз</button></div>`;
  $('#rs',box).onclick=()=>{reset();hud();startMsg()};
  award('sled');markPlayed('ski');if(sc>=300)aw('skier');
  done&&done();
 };

 const update=dt=>{
  S.t+=dt;S.speed=Math.min(360,170+S.t*5);S.score+=dt*S.speed/40;S.inv=Math.max(0,S.inv-dt);
  const dir=((keys.ArrowRight||keys.d||keys['в'])?1:0)-((keys.ArrowLeft||keys.a||keys['ф'])?1:0);
  if(dir)S.x+=dir*300*dt;else if(px!==null)S.x+=(px-S.x)*Math.min(1,dt*12);
  S.x=Math.max(20,Math.min(W-20,S.x));
  S.sp-=dt;
  if(S.sp<=0){S.sp=Math.max(.28,.7-S.t*.01);S.objs.push({k:Math.random()<.7?'t':'f',x:24+Math.random()*(W-48),y:H+30})}
  S.objs.forEach(o=>{
   o.y-=S.speed*dt;
   if(!o.dead&&Math.abs(o.x-S.x)<24&&Math.abs(o.y-PY)<26){
    if(o.k==='t'){if(S.inv<=0){S.lives--;S.inv=1.3;sfx.bad();if(S.lives<=0)over()}}
    else{o.dead=true;S.score+=10;S.flags++;sfx.ok();if(S.flags%5===0&&S.state==='run')askQ()}
   }
  });
  S.objs=S.objs.filter(o=>!o.dead&&o.y>-40);
  S.snow.forEach(p=>{p.y-=p.v*dt;if(p.y<0){p.y=H;p.x=Math.random()*W}});
  hud();
 };
 const draw=()=>{
  cx.clearRect(0,0,W,H);
  cx.fillStyle='#e6f4ff';cx.fillRect(0,0,W,H);
  cx.fillStyle='#fff';S.snow.forEach(p=>{cx.beginPath();cx.arc(p.x,p.y,2,0,7);cx.fill()});
  cx.textAlign='center';cx.textBaseline='middle';
  cx.font='34px serif';
  S.objs.forEach(o=>cx.fillText(o.k==='t'?'🌲':'🚩',o.x,o.y));
  if(!(S.inv>0&&Math.floor(S.t*10)%2))cx.fillText('⛷️',S.x,PY);
 };
 const loop=t=>{
  if(!alive)return;
  const dt=Math.min(.05,(t-last)/1000||0);last=t;
  if(S.state==='run')update(dt);
  draw();raf=requestAnimationFrame(loop);
 };

 const kd=e=>{
  const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=true;
  if(S&&S.state==='run'&&k.startsWith('Arrow'))e.preventDefault();
 };
 const ku=e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=false};
 const pos=e=>{const r=cv.getBoundingClientRect();return (e.clientX-r.left)*W/r.width};
 cv.addEventListener('pointerdown',e=>{px=pos(e)});
 cv.addEventListener('pointermove',e=>{if(px!==null)px=pos(e)});
 ['pointerup','pointerleave','pointercancel'].forEach(n=>cv.addEventListener(n,()=>{px=null}));
 window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);

 reset();hud();startMsg();
 raf=requestAnimationFrame(t=>{last=t;loop(t)});
 return ()=>{alive=false;cancelAnimationFrame(raf);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku)};
}

/* =========================================================
   СТРАНИЦА АРЕНЫ
   ========================================================= */
ROUTES.arena=app=>{
 let stop=()=>{};
 app.innerHTML=wrapW(
  pageHead('Игровая арена','Две игры с вопросами по материалам сайта. Играй, проверяй себя и открывай награды.')+`
  <div class="grid reveal">
   <div class="card"><h3>⚽ Футбольный вызов</h3><p>Пять вопросов — пять ударов по воротам. Верный ответ — гол, неверный — вратарь ловит мяч.</p><button class="btn" id="pf">Играть</button></div>
   <div class="card"><h3>⛷️ Снежный спуск</h3><p>Объезжай деревья, собирай флажки и отвечай на вопросы, чтобы вернуть жизнь.</p><button class="btn" id="ps">Играть</button></div></div>
  <div class="card" id="gbox"><p>👆 Выбери игру.</p></div>
  <h2>🏆 Награды арены</h2><div class="card" id="ar"></div>
  <p><button class="btn" id="ab">Все мои достижения</button></p>`);

 const drawAch=()=>{
  const a=store.get('ach',{})||{};
  $('#ar').innerHTML=`<div class="chips">${ARENA_ACH.map(x=>`<span class="chip ${a[x.id]?'on':''}">${a[x.id]?'✅':'🔒'} ${x.i} ${x.n}</span>`).join('')}</div>
   <ul>${ARENA_ACH.map(x=>`<li><b>${x.n}</b> — ${x.d}</li>`).join('')}</ul>`;
 };
 const mount=fn=>{stop();const b=$('#gbox');b.innerHTML='';stop=fn(b,drawAch)||(()=>{});sfx.click()};
 $('#pf').onclick=()=>mount(footballGame);
 $('#ps').onclick=()=>mount(skiGame);
 $('#ab').onclick=()=>{try{showAch()}catch(e){toast('Достижения пока недоступны')}};
 drawAch();
 onLeave(()=>stop());
};

