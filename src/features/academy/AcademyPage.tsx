import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, CircleHelp, Compass, DoorOpen, GraduationCap, Map, MessageCircle, MoveUp, Radio, Shield, Sparkles, Trophy, X, Zap } from "lucide-react";
import { useGameStore } from "../../store/useGameStore";
import "./academy.css";

type Point = { x: number; y: number };
type Actor = { id: string; name: string; role: string; x: number; y: number; floor: number; color: string; kind: "npc" | "boss" };
const ACTORS: Actor[] = [
  { id: "prof", name: "Профессор Вектор", role: "Наставник", x: 7.2, y: 6.2, floor: 1, color: "#b69a62", kind: "npc" },
  { id: "nova", name: "Нова", role: "Студентка", x: 14.4, y: 8.1, floor: 1, color: "#9c8860", kind: "npc" },
  { id: "keeper", name: "Страж инерции", role: "Испытание", x: 15.1, y: 10.2, floor: 2, color: "#b78c54", kind: "boss" },
  { id: "tech", name: "Техник Ион", role: "Инженер", x: 6.4, y: 11.4, floor: 2, color: "#9a8b65", kind: "npc" },
];
const TILE_W = 64;
const TILE_H = 32;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const iso = (x: number, y: number, cx: number, cy: number, w: number, h: number) => ({
  x: (x - y) * TILE_W / 2 - cx + w / 2,
  y: (x + y) * TILE_H / 2 - cy + h * 0.48,
});
const blocked = (x: number, y: number, floor: number) => {
  if (x < 0.6 || y < 0.6 || x > 21.4 || y > 16.4) return true;
  if (floor === 1) return (x > 2.2 && x < 5.3 && y > 2.0 && y < 4.6) || (x > 16.5 && x < 19.8 && y > 2.4 && y < 5.2) || (x > 9.0 && x < 11.8 && y > 12.2 && y < 14.2);
  return (x > 2.0 && x < 5.0 && y > 3.0 && y < 6.0) || (x > 16.2 && x < 19.6 && y > 3.0 && y < 6.0);
};
function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, fill: string, stroke = "rgba(95,176,197,.12)") {
  ctx.beginPath(); ctx.moveTo(x, y - TILE_H / 2); ctx.lineTo(x + TILE_W / 2, y); ctx.lineTo(x, y + TILE_H / 2); ctx.lineTo(x - TILE_W / 2, y); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke();
}
function box(ctx: CanvasRenderingContext2D, p: {x:number;y:number}, width: number, depth: number, height: number, color: string) {
  const a={x:p.x,y:p.y}, b={x:p.x+width*TILE_W/2,y:p.y+width*TILE_H/2}, c={x:p.x+(width-depth)*TILE_W/2,y:p.y+(width+depth)*TILE_H/2}, d={x:p.x-depth*TILE_W/2,y:p.y+depth*TILE_H/2};
  ctx.beginPath(); ctx.moveTo(a.x,a.y-height); ctx.lineTo(b.x,b.y-height+width*TILE_H/2); ctx.lineTo(c.x,c.y-height+(width+depth)*TILE_H/2); ctx.lineTo(d.x,d.y-height+depth*TILE_H/2); ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  ctx.beginPath(); ctx.moveTo(b.x,b.y-height+width*TILE_H/2); ctx.lineTo(c.x,c.y-height+(width+depth)*TILE_H/2); ctx.lineTo(c.x,c.y+(width+depth)*TILE_H/2); ctx.lineTo(b.x,b.y+width*TILE_H/2); ctx.closePath(); ctx.fillStyle="#17130d"; ctx.fill();
  ctx.beginPath(); ctx.moveTo(d.x,d.y-height+depth*TILE_H/2); ctx.lineTo(c.x,c.y-height+(width+depth)*TILE_H/2); ctx.lineTo(c.x,c.y+(width+depth)*TILE_H/2); ctx.lineTo(d.x,d.y+depth*TILE_H/2); ctx.closePath(); ctx.fillStyle="#211a10"; ctx.fill();
  ctx.strokeStyle="rgba(105,218,232,.32)";ctx.lineWidth=1;ctx.stroke();
  ctx.fillStyle="rgba(88,219,235,.22)";ctx.fillRect(p.x-4,p.y-height+12,Math.max(12,width*13),2);
}
function drawActor(ctx: CanvasRenderingContext2D, actor: Actor, p: {x:number;y:number}, isPlayer=false, pulse=0) {
  ctx.save();
  ctx.fillStyle="rgba(0,0,0,.38)";ctx.beginPath();ctx.ellipse(p.x,p.y+3,13,6,0,0,Math.PI*2);ctx.fill();
  if (actor.kind==="boss") {
    ctx.shadowColor=actor.color;ctx.shadowBlur=18+Math.sin(pulse)*5;
    ctx.fillStyle="#2b2418";ctx.beginPath();ctx.ellipse(p.x,p.y-24,19,25,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=actor.color;ctx.beginPath();ctx.moveTo(p.x-13,p.y-39);ctx.lineTo(p.x-22,p.y-55);ctx.lineTo(p.x-5,p.y-48);ctx.lineTo(p.x+4,p.y-61);ctx.lineTo(p.x+17,p.y-40);ctx.closePath();ctx.fill();
    ctx.fillStyle="#e8d8b9";ctx.fillRect(p.x-8,p.y-29,5,3);ctx.fillRect(p.x+4,p.y-29,5,3);
  } else {
    ctx.fillStyle=isPlayer?"#b99b5f":actor.color;ctx.shadowColor=isPlayer?"#b99b5f":actor.color;ctx.shadowBlur=11;
    ctx.beginPath();ctx.moveTo(p.x-10,p.y-30);ctx.lineTo(p.x+10,p.y-30);ctx.lineTo(p.x+13,p.y-8);ctx.lineTo(p.x-13,p.y-8);ctx.closePath();ctx.fill();
    ctx.shadowBlur=3;ctx.fillStyle="#d8c59a";ctx.beginPath();ctx.arc(p.x,p.y-39,9,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=isPlayer?"#f2e6c8":"#241e14";ctx.fillRect(p.x-9,p.y-47,18,5);
    ctx.fillStyle="#d8c59a";ctx.fillRect(p.x-7,p.y-12,5,12);ctx.fillRect(p.x+3,p.y-12,5,12);
  }
  if (!isPlayer) {
    ctx.shadowBlur=0;ctx.font="600 10px Inter, sans-serif";const width=ctx.measureText(actor.name).width+18;
    ctx.fillStyle="rgba(5,12,22,.88)";ctx.beginPath();ctx.roundRect(p.x-width/2,p.y-76,width,20,6);ctx.fill();
    ctx.strokeStyle=actor.color+"88";ctx.stroke();ctx.fillStyle="#e8dfcc";ctx.textAlign="center";ctx.fillText(actor.name,p.x,p.y-62);
    ctx.fillStyle=actor.color;ctx.font="8px monospace";ctx.fillText(actor.role.toUpperCase(),p.x,p.y-82);
  }
  ctx.restore();
}
function renderWorld(ctx: CanvasRenderingContext2D, w: number, h: number, player: Point, floor: number, tick: number) {
  ctx.clearRect(0,0,w,h);
  const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#0a0907");bg.addColorStop(1,"#0e0c09");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const cx=(player.x-player.y)*TILE_W/2, cy=(player.x+player.y)*TILE_H/2;
  const project=(x:number,y:number)=>iso(x,y,cx,cy,w,h);
  ctx.save();
  // Subtle atmospheric light and technical grid.
  const glow=ctx.createRadialGradient(w*.52,h*.46,10,w*.52,h*.46,w*.62);glow.addColorStop(0,"rgba(34,111,137,.15)");glow.addColorStop(1,"rgba(4,10,18,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  for(let y=0;y<18;y++) for(let x=0;x<23;x++) {
    const p=project(x,y);const zone=(x>5&&x<12&&y>4&&y<11)||(x>12&&y>6&&y<13);
    const base=floor===1?(zone?"#211a10":"#17130d"):(zone?"#241e14":"#17140e");
    diamond(ctx,p.x,p.y,base,zone?"rgba(82,199,218,.18)":"rgba(83,135,165,.10)");
    if ((x+y)%7===0) {ctx.fillStyle="rgba(83,207,224,.16)";ctx.fillRect(p.x-1,p.y-1,2,2);}
  }
  // Raised academy wings and laboratories.
  const buildings=floor===1?[
    {x:3,y:2,w:2.3,d:2.1,z:48,c:"#292216"},
    {x:17,y:2.6,w:2.2,d:2.1,z:55,c:"#251f14"},
    {x:9.2,y:12.3,w:2.2,d:1.5,z:42,c:"#2b2418"},
  ]:[{x:3,y:3,w:2.3,d:2.2,z:50,c:"#2b2418"},{x:17,y:3,w:2.2,d:2.1,z:52,c:"#292216"},{x:9,y:12,w:2.4,d:2,z:58,c:"#302718"}];
  buildings.forEach(b=>{const p=project(b.x,b.y);box(ctx,p,b.w,b.d,b.z,b.c);});
  // Lab equipment, planters and glowing terminals.
  const props=[{x:6.0,y:9.0,t:"terminal"},{x:12.8,y:5.0,t:"plant"},{x:18.4,y:10.4,t:"terminal"},{x:8.2,y:14.7,t:"plant"},{x:14.0,y:13.8,t:"plant"},{x:5.2,y:6.8,t:"bench"}];
  props.forEach(o=>{if(floor===2&&o.t==="bench")return;const p=project(o.x,o.y);if(o.t==="plant"){ctx.fillStyle="#302819";ctx.fillRect(p.x-4,p.y-8,8,9);ctx.fillStyle="#74613a";ctx.beginPath();ctx.arc(p.x,p.y-17,10,0,Math.PI*2);ctx.fill();ctx.fillStyle="#b59a62";ctx.beginPath();ctx.arc(p.x-4,p.y-20,4,0,Math.PI*2);ctx.fill();}else if(o.t==="terminal"){ctx.fillStyle="#282113";ctx.fillRect(p.x-8,p.y-30,16,26);ctx.fillStyle="#b89a5d";ctx.shadowColor="#b89a5d";ctx.shadowBlur=12;ctx.fillRect(p.x-5,p.y-26,10,12);ctx.shadowBlur=0;ctx.fillStyle="#806b43";ctx.fillRect(p.x-10,p.y-4,20,4);}else{ctx.fillStyle="#263b4d";ctx.fillRect(p.x-15,p.y-9,30,5);ctx.fillRect(p.x-12,p.y-4,3,8);ctx.fillRect(p.x+9,p.y-4,3,8);}});
  // Elevator portal.
  const lift=project(20,8);ctx.fillStyle="#142f40";ctx.fillRect(lift.x-13,lift.y-54,26,50);ctx.strokeStyle="#5ad9e8";ctx.lineWidth=2;ctx.strokeRect(lift.x-13,lift.y-54,26,50);ctx.fillStyle="rgba(83,220,235,.25)";ctx.fillRect(lift.x-8,lift.y-48,16,39);ctx.fillStyle="#d0b477";ctx.fillRect(lift.x-2,lift.y-30,4,4);
  // Actors are sorted by depth so they pass behind/over props naturally.
  const actors=ACTORS.filter(a=>a.floor===floor).map(a=>({a,p:project(a.x,a.y),depth:a.x+a.y})).sort((a,b)=>a.depth-b.depth);
  actors.forEach(({a,p})=>drawActor(ctx,a,p,false,tick));
  const pp=project(player.x,player.y);drawActor(ctx,{id:"player",name:"Ты",role:"Исследователь",...player,floor,color:"#c0a568",kind:"npc"},pp,true,tick);
  // Location markers.
  const markers=[{x:7,y:6,label:"A"},{x:15,y:10,label:"!"}];
  markers.forEach(m=>{const p=project(m.x,m.y);ctx.strokeStyle="rgba(102,225,237,.45)";ctx.beginPath();ctx.arc(p.x,p.y-48,10+Math.sin(tick*2)*2,0,Math.PI*2);ctx.stroke();});
  ctx.restore();
}
type Dialog = { title: string; subtitle: string; lines: string[]; kind?: "quiz" | "story"; question?: string; answers?: string[]; correct?: number; explanation?: string; questId?: string; reward?: number };
export default function AcademyPage() {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const player=useRef<Point>({x:11.2,y:8.2});
  const keys=useRef<Record<string,boolean>>({});
  const tick=useRef(0);
  const [floor,setFloor]=useState(1);
  const [position,setPosition]=useState<Point>({x:11.2,y:8.2});
  const [dialog,setDialog]=useState<Dialog|null>(null);
  const [answer,setAnswer]=useState<number|null>(null);
  const [toast,setToast]=useState("Добро пожаловать в академию");
  const [showMap,setShowMap]=useState(false);
  const [nearby,setNearby]=useState<Actor|null>(null);
  const [mobileDir,setMobileDir]=useState<Point>({x:0,y:0});
  const xp=useGameStore(s=>s.xp),level=useGameStore(s=>s.level),credits=useGameStore(s=>s.credits),completed=useGameStore(s=>s.completed),completeQuest=useGameStore(s=>s.completeQuest);
  const quests=useMemo(()=>[
    {id:"welcome",title:"Первый день в академии",desc:"Познакомься с профессором Вектором",xp:40,done:completed.includes("welcome")},
    {id:"nova",title:"Сигнал от Новы",desc:"Поговори со студенткой у лаборатории",xp:55,done:completed.includes("nova")},
    {id:"inertia",title:"Испытание инерции",desc:"Победи Стража инерции на втором этаже",xp:100,done:completed.includes("inertia")},
    {id:"energy",title:"Энергия мастерской",desc:"Реши задачу техника Иона",xp:70,done:completed.includes("energy")},
  ],[completed]);
  const activeQuest=quests.find(q=>!q.done);
  const finishQuest=useCallback((id:string,reward:number)=>{completeQuest(id,reward);setToast("Задание выполнено · +"+reward+" XP");setDialog(null);setAnswer(null);},[completeQuest]);
  const interact=useCallback((actor:Actor)=>{
    if(actor.id==="prof") setDialog({title:"Профессор Вектор",subtitle:"НАСТАВНИК · КАФЕДРА МЕХАНИКИ",lines:["Добро пожаловать в NEON ACADEMY. Здесь физика — не набор формул, а инструмент, который меняет мир.","Начнём с простого: найди закономерность, проверь её в эксперименте и только потом делай вывод."],kind:"story",questId:"welcome",reward:40});
    else if(actor.id==="nova") setDialog({title:"Нова",subtitle:"СТУДЕНТКА · ЛАБОРАТОРНЫЙ КОРПУС",lines:["Эй, новичок! Я пытаюсь запустить старый импульсный ускоритель.","Профессор сказал, что сначала нужно вспомнить связь импульса с массой и скоростью."],kind:"quiz",question:"Как вычисляется импульс тела?",answers:["p = mv","p = m / v","p = F / t"],correct:0,explanation:"Импульс тела равен произведению массы на скорость: p = mv.",questId:"nova",reward:55});
    else if(actor.id==="keeper") setDialog({title:"Страж инерции",subtitle:"БОЕВОЕ ИСПЫТАНИЕ · УРОВЕНЬ 02",lines:["СИСТЕМА ОБНАРУЖИЛА НАРУШЕНИЕ ЗАКОНА ИНЕРЦИИ.","Докажи, что понимаешь механику. Ошибка активирует контратаку."],kind:"quiz",question:"Почему пассажир наклоняется вперёд при резком торможении автобуса?",answers:["Тело сохраняет прежнюю скорость по инерции","На пассажира начинает действовать дополнительная сила вперёд","Масса пассажира уменьшается"],correct:0,explanation:"По инерции тело стремится сохранять свою скорость. При торможении автобуса тело пассажира продолжает движение вперёд.",questId:"inertia",reward:100});
    else setDialog({title:"Техник Ион",subtitle:"ИНЖЕНЕРНЫЙ ОТСЕК · ЭНЕРГЕТИКА",lines:["Наконец-то помощь! Я восстанавливаю питание мастерской. Для запуска нужно проверить, как работа связана с изменением энергии.","Реши контрольный вопрос — и я открою тебе доступ к энергетическому сектору."],kind:"quiz",question:"Какую работу совершает сила 10 Н на пути 3 м, если направление силы совпадает с движением?",answers:["30 Дж","13 Дж","0,3 Дж"],correct:0,explanation:"При совпадении направлений A = F · s = 10 · 3 = 30 Дж.",questId:"energy",reward:70});
  },[]);
  const move=useCallback((dx:number,dy:number)=>{const p=player.current;const nx=clamp(p.x+dx,0.7,21.3),ny=clamp(p.y+dy,0.7,16.3);if(!blocked(nx,ny,floor)){p.x=nx;p.y=ny;}},[floor]);
  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;const ctx=canvas.getContext("2d");if(!ctx)return;
    let raf=0;let width=0,height=0;
    const resize=()=>{const rect=canvas.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,2);width=rect.width;height=rect.height;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
    const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
    const frame=()=>{tick.current+=.035;const k=keys.current;const arrowX=Number(k.ArrowRight)-Number(k.ArrowLeft);const arrowY=Number(k.ArrowDown)-Number(k.ArrowUp);const wasdX=Number(k.d||k.D)-Number(k.a||k.A);const wasdY=Number(k.s||k.S)-Number(k.w||k.W);const dx=arrowX+arrowY+wasdX+mobileDir.x;const dy=arrowY-arrowX+wasdY+mobileDir.y;if(dx||dy){const len=Math.hypot(dx,dy)||1;move(dx/len*.075,dy/len*.075);}renderWorld(ctx,width,height,player.current,floor,tick.current);const actor=ACTORS.filter(a=>a.floor===floor).find(a=>Math.hypot(a.x-player.current.x,a.y-player.current.y)<1.65)||null;setNearby(old=>old?.id===actor?.id?old:actor);if(Math.floor(tick.current*10)%8===0)setPosition({x:player.current.x,y:player.current.y});raf=requestAnimationFrame(frame);};
    raf=requestAnimationFrame(frame);return()=>{cancelAnimationFrame(raf);observer.disconnect();};
  },[floor,move,mobileDir]);
  useEffect(()=>{const down=(e:KeyboardEvent)=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();keys.current[e.key]=true;if(e.key.toLowerCase()==="e"&&nearby)interact(nearby);if(e.key==="Escape"){setDialog(null);setAnswer(null);}};const up=(e:KeyboardEvent)=>{keys.current[e.key]=false;};window.addEventListener("keydown",down);window.addEventListener("keyup",up);return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);};},[nearby,interact]);
  const submitAnswer=()=>{if(!dialog||answer===null)return;if(answer===dialog.correct){if(dialog.questId)finishQuest(dialog.questId,dialog.reward||0);else setDialog({...dialog,lines:[dialog.explanation||"Верно!"]});}else{setToast("Неверно. Попробуй ещё раз — изучи подсказку.");setAnswer(null);}};
  const changeFloor=(next:number)=>{setFloor(next);player.current={x:next===1?11.2:12.0,y:next===1?8.2:8.8};setPosition(player.current);setToast(next===1?"Главный кампус · этаж 01":"Исследовательский блок · этаж 02");};
  const setDirection=(x:number,y:number)=>setMobileDir({x,y});
  return <div className="academy-page">
    <div className="academy-heading"><div><span className="academy-kicker"><Sparkles size={13}/> NEON ACADEMY / CAMPUS SIMULATION</span><h2>Физическая академия</h2><p>Исследуй кампус, знакомься с учёными и проходи испытания физикой.</p></div><div className="academy-live"><i/> МИР АКТИВЕН</div></div>
    <div className="academy-stats"><div><span>УРОВЕНЬ</span><b>{String(level).padStart(2,"0")}</b><small>Исследователь</small></div><div><span>ОПЫТ</span><b>{xp}<small> XP</small></b><div className="xp-track"><i style={{width:(xp%100)+"%"}}/></div></div><div><span>КРЕДИТЫ</span><b>{credits.toLocaleString("ru-RU")}</b><small>Академические баллы</small></div><div><span>ЗАДАНИЯ</span><b>{completed.length}<small> / 4</small></b><small>Выполнено</small></div></div>
    <div className="academy-layout">
      <section className="game-column">
        <div className="game-frame">
          <div className="game-topline"><span><Compass size={14}/> СЕКТОР: ЦЕНТРАЛЬНЫЙ КАМПУС</span><span className="floor-switch"><button className={floor===1?"active":""} onClick={()=>changeFloor(1)}>01</button><button className={floor===2?"active":""} onClick={()=>changeFloor(2)}>02</button></span></div>
          <canvas ref={canvasRef} className="academy-canvas" aria-label="Изометрическая карта кампуса NEON ACADEMY"/>
          <div className="game-coords"><span>POS {position.x.toFixed(1)} / {position.y.toFixed(1)}</span><span>CAM · ISO 2.5D</span></div>
          {nearby&&<button className="interact-prompt" onClick={()=>interact(nearby)}><MessageCircle size={15}/> E · ВЗАИМОДЕЙСТВОВАТЬ <b>{nearby.name}</b></button>}
          <div className="mobile-pad" onPointerLeave={()=>setDirection(0,0)}><button onPointerDown={()=>setDirection(0,-1)} onPointerUp={()=>setDirection(0,0)}><MoveUp/></button><div><button onPointerDown={()=>setDirection(-1,0)} onPointerUp={()=>setDirection(0,0)}><ChevronDown className="turn-left"/></button><button onPointerDown={()=>setDirection(0,1)} onPointerUp={()=>setDirection(0,0)}><MoveUp className="turn-down"/></button><button onPointerDown={()=>setDirection(1,0)} onPointerUp={()=>setDirection(0,0)}><ChevronDown className="turn-right"/></button></div></div>
          <button className="map-toggle" onClick={()=>setShowMap(!showMap)}><Map size={15}/>{showMap?"Скрыть карту":"Карта"}</button>
          {showMap&&<div className="mini-map"><div className="mini-map-grid"/><span className="map-you" style={{left:`${8+(position.x/22)*84}%`,top:`${8+(position.y/18)*72}%`}}>●</span><b>ЦЕНТРАЛЬНЫЙ КАМПУС</b><small>Вы на {floor} этаже</small></div>}
        </div>
        <div className="game-controls"><span><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd> перемещение</span><span><kbd>E</kbd> взаимодействие</span><span><kbd>ESC</kbd> закрыть диалог</span></div>
        <div className="academy-toast"><Radio size={14}/>{toast}</div>
      </section>
      <aside className="academy-side">
        <div className="academy-card quest-card"><div className="academy-card-head"><div><span className="academy-kicker">ТЕКУЩАЯ ЦЕЛЬ</span><h3>Журнал заданий</h3></div><BookOpen size={19}/></div>
          {activeQuest?<div className="active-quest"><span className="quest-tag">АКТИВНОЕ ЗАДАНИЕ</span><b>{activeQuest.title}</b><p>{activeQuest.desc}</p><div className="quest-reward"><Zap size={13}/> +{activeQuest.xp} XP</div></div>:<div className="all-done"><Trophy/><b>Все задания главы выполнены!</b><small>Новые миссии скоро появятся.</small></div>}
          <div className="quest-list">{quests.map((q,i)=><div className={"quest-row "+(q.done?"done":"")} key={q.id}><span>{q.done?"✓":String(i+1).padStart(2,"0")}</span><div><b>{q.title}</b><small>{q.done?"Выполнено":q.desc}</small></div></div>)}</div>
        </div>
        <div className="academy-card academy-map-card"><div className="academy-card-head"><div><span className="academy-kicker">НАВИГАЦИЯ</span><h3>Секторы кампуса</h3></div><Compass size={18}/></div>
          <button className={"sector-row "+(floor===1?"selected":"")} onClick={()=>changeFloor(1)}><span className="sector-icon"><GraduationCap/></span><span><b>Главный холл</b><small>Этаж 01 · Учебный корпус</small></span><ChevronDown size={15}/></button>
          <button className={"sector-row "+(floor===2?"selected":"")} onClick={()=>changeFloor(2)}><span className="sector-icon violet"><Shield/></span><span><b>Исследовательский блок</b><small>Этаж 02 · Испытания</small></span><ChevronDown size={15}/></button>
          <div className="sector-locked"><DoorOpen size={15}/><span>Мастерская электричества</span><small>СКОРО</small></div>
        </div>
        <div className="academy-card tip-card"><div className="tip-icon"><CircleHelp/></div><div><b>Подсказка исследователя</b><p>Подойди к персонажу и нажми <kbd>E</kbd>. Диалоги открывают квесты, а правильные ответы дают опыт.</p></div></div>
      </aside>
    </div>
    {dialog&&<div className="academy-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget){setDialog(null);setAnswer(null);}}}><div className="academy-dialog"><button className="dialog-close" onClick={()=>{setDialog(null);setAnswer(null);}}><X size={18}/></button><span className="academy-kicker">{dialog.subtitle}</span><h3>{dialog.title}</h3>{dialog.lines.map(line=><p key={line}>{line}</p>)}{dialog.question&&<div className="quiz-box"><b>{dialog.question}</b><div className="quiz-answers">{dialog.answers?.map((a,i)=><button key={a} className={answer===i?"chosen":""} onClick={()=>setAnswer(i)}><span>{String.fromCharCode(65+i)}</span>{a}</button>)}</div>{answer!==null&&<small className={answer===dialog.correct?"quiz-good":"quiz-hint"}>{answer===dialog.correct?dialog.explanation:"Не совсем. Вспомни определение и попробуй ещё раз."}</small>}<button className="academy-primary" disabled={answer===null} onClick={submitAnswer}>Проверить ответ <Zap size={15}/></button></div>}{!dialog.question&&<button className="academy-primary" onClick={()=>dialog.questId?finishQuest(dialog.questId,dialog.reward||0):setDialog(null)}>Продолжить <ChevronUp size={15}/></button>}</div></div>}
  </div>;
}
