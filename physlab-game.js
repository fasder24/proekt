/* PhysLab NEON ACADEMY — isometric RPG learning layer */
(()=>{'use strict';
if(window.__PHYSLAB_GAME__)return;window.__PHYSLAB_GAME__=true;
const $=id=>document.getElementById(id);
const style=document.createElement('link');style.rel='stylesheet';style.href='physlab-game.css?v=1';document.head.append(style);
const launch=document.createElement('button');launch.id='plgame-launch';launch.innerHTML='<span class="plgame-glyph">⌁</span><span>ВОЙТИ В АКАДЕМИЮ</span>';
const root=document.createElement('div');root.id='plgame';root.innerHTML=`
<header class="plgame-top"><div class="plgame-brand"><span class="plgame-emblem">Φ</span><span><b>NEON ACADEMY</b><small>PHYSLAB · SCIENCE RPG</small></span></div><div class="plgame-topright"><span class="plgame-level" id="plgame-level">УРОВЕНЬ 1</span><span class="plgame-xp" id="plgame-xp">0 / 100 XP</span><button class="plgame-close" id="plgame-close" aria-label="Закрыть">×</button></div></header>
<div class="plgame-body"><section class="plgame-world"><canvas id="plgame-canvas" width="1000" height="650"></canvas><div class="plgame-worldtop"><small>СЕКТОР 01 · ДОСТУП ОТКРЫТ</small><b>Центральный кампус</b></div><div class="plgame-hint">WASD / стрелки — движение · нажми на станцию для перехода</div><div class="plgame-controls"><button data-move="up">▲</button><button data-move="left">◀</button><button data-move="down">▼</button><button data-move="right">▶</button></div></section>
<aside class="plgame-side"><section class="plgame-card"><span class="plgame-eyebrow">ПРОФИЛЬ ИССЛЕДОВАТЕЛЯ</span><h2 id="plgame-rank">Кадет академии</h2><p>Изучай законы физики, выполняй миссии и открывай новые сектора научного комплекса.</p><div class="plgame-xptrack"><i id="plgame-xpbar"></i></div><p id="plgame-next">До следующего уровня: 100 XP</p><div class="plgame-stats"><div class="plgame-stat"><small>ОПЫТ</small><b id="plgame-total">0</b></div><div class="plgame-stat"><small>МИССИИ</small><b id="plgame-done">0</b></div><div class="plgame-stat"><small>СЕРИЯ</small><b>+XP</b></div></div></section>
<section class="plgame-card"><span class="plgame-eyebrow">АКТИВНЫЕ МИССИИ</span><div id="plgame-quests"></div></section>
<section class="plgame-card"><span class="plgame-eyebrow">БЫСТРЫЙ ДОСТУП</span><div class="plgame-quest"><span class="qicon">▤</span><span><b>Теория и база знаний</b><small>Повторить законы и формулы</small></span><button data-route="theory">Открыть</button></div><div class="plgame-quest"><span class="qicon">◷</span><span><b>Экзаменационный режим</b><small>Настоящие задания ЕГЭ</small></span><button data-route="variants">Открыть</button></div></section></aside></div>
<footer class="plgame-footer"><span>NEON ACADEMY · BUILD 01</span><span>ПРОГРЕСС ИГРОВОГО РЕЖИМА СОХРАНЯЕТСЯ НА ЭТОМ УСТРОЙСТВЕ</span></footer>
<div id="plgame-dialog"><div class="plgame-dialogbox" id="plgame-dialogbox"></div></div>`;
document.body.append(launch,root);
const canvas=$('plgame-canvas'),ctx=canvas.getContext('2d');
const W=1000,H=650,iso=(x,y,z=0)=>({x:500+(x-y)*34,y:110+(x+y)*17-z});
const stations=[
{id:'mechanics',x:2,y:2,name:'Реактор механики',short:'МЕХАНИКА',symbol:'↗',desc:'Испытай законы движения и энергии.',route:'simulations',color:'#37bdb6'},
{id:'electric',x:9,y:2,name:'Энергоузел',short:'ЭЛЕКТРИЧЕСТВО',symbol:'ϟ',desc:'Запусти энергетическую сеть и проверь закон Ома.',route:'simulations',color:'#b18cf3'},
{id:'optics',x:2,y:8,name:'Оптический сектор',short:'ОПТИКА',symbol:'◈',desc:'Исследуй линзы, отражение и преломление.',route:'simulations',color:'#e4b96c'},
{id:'exam',x:9,y:8,name:'Экзаменационный шлюз',short:'ЕГЭ CHALLENGE',symbol:'⌬',desc:'Проверь подготовку на заданиях экзаменационного формата.',route:'variants',color:'#5ca8ed'}
];
const questions={
mechanics:{title:'Реактор механики',tag:'МИССИЯ 01 · КИНЕМАТИКА',q:'Тело движется равномерно со скоростью 5 м/с. Какой путь оно пройдёт за 4 секунды?',a:['9 м','20 м','1,25 м','25 м'],correct:1,explain:'Используем s = vt. Получаем 5 · 4 = 20 м. При равномерном движении путь равен произведению скорости на время.'},
electric:{title:'Энергоузел',tag:'МИССИЯ 02 · ЭЛЕКТРИЧЕСТВО',q:'Напряжение на резисторе 12 В, сопротивление 4 Ом. Чему равна сила тока?',a:['3 А','48 А','0,33 А','8 А'],correct:0,explain:'По закону Ома I = U/R = 12/4 = 3 А.'},
optics:{title:'Оптический сектор',tag:'МИССИЯ 03 · ОПТИКА',q:'Как изменится направление луча при переходе из воздуха в стекло под углом к нормали?',a:['Отклонится от нормали','Пойдёт вдоль границы','Приблизится к нормали','Всегда отразится назад'],correct:2,explain:'При переходе из менее оптически плотной среды в более плотную луч преломляется к нормали.'}
};
let save={xp:0,done:[],player:{x:5.5,y:5.5},unlocked:['mechanics','electric','optics','exam']};
try{const old=JSON.parse(localStorage.getItem('physlab_neon_save')||'null');if(old&&typeof old.xp==='number')save={...save,...old,player:{...save.player,...old.player}}}catch{}
const keys={},player={x:save.player.x||5.5,y:save.player.y||5.5,tx:null,ty:null,walk:0,face:1};
let last=0,raf=0,resizeObs=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const xpNext=()=>Math.floor(save.xp/100)+1;
function persist(){save.player={x:player.x,y:player.y};localStorage.setItem('physlab_neon_save',JSON.stringify(save));renderHUD()}
function renderHUD(){const level=xpNext(),within=save.xp%100;$('plgame-level').textContent='УРОВЕНЬ '+level;$('plgame-xp').textContent=within+' / 100 XP';$('plgame-total').textContent=save.xp;$('plgame-done').textContent=save.done.length;$('plgame-xpbar').style.width=within+'%';$('plgame-next').textContent='До следующего уровня: '+(100-within)+' XP';$('plgame-rank').textContent=level<3?'Кадет академии':level<6?'Младший исследователь':level<10?'Инженер-исследователь':'Главный научный сотрудник';$('plgame-quests').innerHTML=stations.map(s=>{const done=save.done.includes(s.id);return '<div class="plgame-quest"><span class="qicon">'+s.symbol+'</span><span><b>'+s.name+'</b><small>'+(done?'МИССИЯ ВЫПОЛНЕНА · +50 XP':s.desc)+'</small></span><button data-station="'+s.id+'">'+(done?'Повторить':'Начать')+'</button></div>'}).join('')}
function polygon(points,fill,stroke='#24464d',lineWidth=1){ctx.beginPath();points.forEach((p,i)=>{const q=iso(p[0],p[1],p[2]||0);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)});ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke()}
function diamond(x,y,z,rx,ry,fill,stroke='#315b61'){const p=iso(x,y,z);ctx.beginPath();ctx.moveTo(p.x,p.y-ry);ctx.lineTo(p.x+rx,p.y);ctx.lineTo(p.x,p.y+ry);ctx.lineTo(p.x-rx,p.y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.stroke()}
function drawFloor(){ctx.fillStyle='#0b1720';ctx.fillRect(0,0,W,H);for(let y=0;y<13;y++)for(let x=0;x<13;x++){const c=((x+y)%2)?'#142831':'#172d35';diamond(x,y,0,38,19,c,'#25454d')} 
// perimeter walls / luminous strips
polygon([[0,0,0],[13,0,0],[13,0,65],[0,0,65]],'#10212a','#1d4b52');
polygon([[0,0,0],[0,13,0],[0,13,65],[0,0,65]],'#0d1c26','#1d4b52');
for(let i=0;i<13;i++){const p=iso(i,0,65);ctx.fillStyle='#49d5cb';ctx.globalAlpha=.12;ctx.fillRect(p.x-3,p.y,6,3);ctx.globalAlpha=1}
}
function drawStation(s){const h=15,halfX=.9,halfY=.7;ctx.save();ctx.shadowColor=s.color;ctx.shadowBlur=12;
polygon([[s.x-halfX,s.y-halfY,0],[s.x+halfX,s.y-halfY,0],[s.x+halfX,s.y-halfY,h],[s.x-halfX,s.y-halfY,h]],'#102b34','#28636b');
polygon([[s.x+halfX,s.y-halfY,0],[s.x+halfX,s.y+halfY,0],[s.x+halfX,s.y+halfY,h],[s.x+halfX,s.y-halfY,h]],'#0c202a','#28636b');
polygon([[s.x-halfX,s.y-halfY,h],[s.x+halfX,s.y-halfY,h],[s.x+halfX,s.y+halfY,h],[s.x-halfX,s.y+halfY,h]],'#1b4148','#3d8a8e',1.5);
ctx.shadowBlur=0;const top=iso(s.x,s.y,78);ctx.fillStyle='#10232c';ctx.fillRect(top.x-37,top.y-23,74,46);ctx.strokeStyle=s.color;ctx.lineWidth=2;ctx.strokeRect(top.x-37,top.y-23,74,46);ctx.fillStyle=s.color;ctx.font='bold 24px system-ui';ctx.textAlign='center';ctx.fillText(s.symbol,top.x,top.y+8);ctx.fillStyle='#d5f1ed';ctx.font='9px ui-monospace';ctx.fillText(s.short,top.x,top.y-33);ctx.restore()}
function drawPlayer(){const p=iso(player.x,player.y);ctx.save();ctx.shadowColor='#5be6dd';ctx.shadowBlur=13;ctx.fillStyle='#05090d88';ctx.beginPath();ctx.ellipse(p.x,p.y+4,13,6,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
ctx.fillStyle='#1b7780';ctx.beginPath();ctx.moveTo(p.x-9,p.y-25);ctx.lineTo(p.x+9,p.y-25);ctx.lineTo(p.x+12,p.y-5);ctx.lineTo(p.x-12,p.y-5);ctx.closePath();ctx.fill();ctx.fillStyle='#b5f0e5';ctx.beginPath();ctx.arc(p.x,p.y-34,8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#0b2630';ctx.fillRect(p.x-5,p.y-36,10,3);ctx.fillStyle='#69e6db';ctx.fillRect(p.x-10,p.y-4,7,9);ctx.fillRect(p.x+3,p.y-4,7,9);ctx.restore()}
function draw(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.max(300,Math.round(r.width*d)),h=Math.max(250,Math.round(r.height*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.setTransform(w/W,0,0,h/H,0,0);drawFloor();stations.slice().sort((a,b)=>a.x+a.y-b.x-b.y).forEach(drawStation);drawPlayer();ctx.fillStyle='#70a9a7';ctx.font='10px ui-monospace';ctx.textAlign='left';ctx.fillText('CAMPUS MAP / 4 INTERACTIVE SECTORS',20,625)}
function tick(t){const dt=Math.min(.04,(t-(last||t))/1000);last=t;if(root.classList.contains('open')){let dx=0,dy=0;if(keys.left||keys.a)dx-=1;if(keys.right||keys.d)dx+=1;if(keys.up||keys.w)dy-=1;if(keys.down||keys.s)dy+=1;
if(player.tx!==null){const ax=player.tx-player.x,ay=player.ty-player.y,dist=Math.hypot(ax,ay);if(dist<.08){player.tx=player.ty=null}else{dx=ax/dist;dy=ay/dist}}
if(dx||dy){const n=Math.hypot(dx,dy);player.x=clamp(player.x+dx/n*dt*3.1,.5,12.4);player.y=clamp(player.y+dy/n*dt*3.1,.5,12.4);player.walk+=dt*10;player.face=dx<0?-1:1}else if(player.tx===null&&Math.floor(t/700)%8===0){/* idle */}
draw();raf=requestAnimationFrame(tick)}}
function nearestStation(x,y){return stations.map(s=>({...s,dist:Math.hypot(s.x-x,s.y-y)})).sort((a,b)=>a.dist-b.dist)[0]}
function moveToStation(id){const s=stations.find(x=>x.id===id);if(!s)return;const d=Math.hypot(s.x-player.x,s.y-player.y);if(d<.3){player.pending=null;player.tx=player.ty=null;openStation(id);return}player.pending=id;player.tx=s.x;player.ty=s.y}
function checkArrival(){if(player.pending&&player.tx===null){const id=player.pending;player.pending=null;openStation(id)}}
function openStation(id){if(id==='exam'){closeDialog();closeGame();if(typeof window.go==='function')window.go('variants');else location.hash='variants';return}
const q=questions[id];if(!q)return;const done=save.done.includes(id);
$('plgame-dialogbox').innerHTML='<span class="plgame-eyebrow">'+q.tag+'</span><h2>'+q.title+'</h2><p>'+q.q+'</p><div class="plgame-answers">'+q.a.map((a,i)=>'<button class="plgame-answer" data-answer="'+i+'">'+String.fromCharCode(65+i)+'. '+a+'</button>').join('')+'</div><div class="plgame-feedback" id="plgame-feedback">'+(done?'Ты уже проходил эту миссию. Повторное прохождение закрепит знания, но XP повторно не начисляется.':'За правильный ответ — 50 XP.')+'</div><div class="plgame-dialogactions"><button id="plgame-dialog-close">Вернуться в кампус</button></div>';
$('plgame-dialog').classList.add('open');$('plgame-dialog-close').onclick=closeDialog;
$('plgame-dialogbox').querySelectorAll('[data-answer]').forEach(btn=>btn.onclick=()=>{const chosen=+btn.dataset.answer;const all=$('plgame-dialogbox').querySelectorAll('[data-answer]');all.forEach((b,i)=>{b.disabled=true;if(i===q.correct)b.classList.add('correct');else if(i===chosen)b.classList.add('wrong')});const feedback=$('plgame-feedback');if(chosen===q.correct){if(!save.done.includes(id)){save.done.push(id);save.xp+=50;persist();feedback.textContent='Верно! +50 XP. '+q.explain}else feedback.textContent='Верно! '+q.explain}else feedback.textContent='Пока неверно. '+q.explain;renderHUD();const next=document.createElement('button');next.textContent='Понятно';next.onclick=closeDialog;$('plgame-dialogbox').querySelector('.plgame-dialogactions').append(next)})}
function closeDialog(){$('plgame-dialog').classList.remove('open')}
function openGame(){root.classList.add('open');document.body.style.overflow='hidden';renderHUD();draw();last=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)}
function closeGame(){root.classList.remove('open');document.body.style.overflow='';cancelAnimationFrame(raf);persist()}
launch.onclick=openGame;$('plgame-close').onclick=closeGame;$('plgame-dialog').addEventListener('click',e=>{if(e.target.id==='plgame-dialog')closeDialog()});
document.addEventListener('keydown',e=>{if(!root.classList.contains('open'))return;if(e.key==='Escape'){if($('plgame-dialog').classList.contains('open'))closeDialog();else closeGame();return}const k=e.key.toLowerCase();if(['arrowup','w'].includes(k))keys.up=true;if(['arrowdown','s'].includes(k))keys.down=true;if(['arrowleft','a'].includes(k))keys.left=true;if(['arrowright','d'].includes(k))keys.right=true;if(['arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault()});
document.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(['arrowup','w'].includes(k))keys.up=false;if(['arrowdown','s'].includes(k))keys.down=false;if(['arrowleft','a'].includes(k))keys.left=false;if(['arrowright','d'].includes(k))keys.right=false});
canvas.addEventListener('pointerdown',e=>{if(!root.classList.contains('open'))return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;let hit=null;for(const s of stations){const p=iso(s.x,s.y,60);if(Math.abs(x-p.x)<58&&Math.abs(y-p.y)<47){hit=s;break}}if(hit){player.pending=hit.id;moveToStation(hit.id)}else{const gx=(x-500)/34,gy=(y-110)/17;const a=(gx+gy)/2,b=(gy-gx)/2;player.tx=clamp(a,.5,12.4);player.ty=clamp(b,.5,12.4);player.pending=null}});
$('plgame-quests').addEventListener('click',e=>{const b=e.target.closest('[data-station]');if(b){const s=stations.find(x=>x.id===b.dataset.station);if(s){player.pending=s.id;moveToStation(s.id);checkArrival()}}});
root.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{const route=b.dataset.route;closeGame();location.hash=route});
root.querySelectorAll('[data-move]').forEach(b=>{const k=b.dataset.move;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false))});
const originalTick=tick;tick=function(t){originalTick(t);checkArrival()};
window.addEventListener('resize',()=>{if(root.classList.contains('open'))draw()});renderHUD();
})();