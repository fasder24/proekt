import {useEffect,useMemo,useState} from "react";
import {Check,ChevronLeft,ChevronRight,Clock3,Lightbulb,RotateCcw,Shuffle,Play,Flag,BookOpen,Keyboard} from "lucide-react";
import {tasks} from "../../data/tasks";
import {useAppStore} from "../../store/useAppStore";
import MathText from "../../components/MathText";
import {Link,useLocation} from "react-router-dom";

type Mode="practice"|"exam";
type Answers=Record<string,number>;
const EXAM_SECONDS=15*60;

export default function EgePage(){
  const location=useLocation();
  const [topic,setTopic]=useState("Все темы");
  const [level,setLevel]=useState("Любой уровень");
  const [index,setIndex]=useState(0);
  const [answers,setAnswers]=useState<Answers>({});
  const [mode,setMode]=useState<Mode>("practice");
  const [examActive,setExamActive]=useState(false);
  const [seconds,setSeconds]=useState(EXAM_SECONDS);
  const [finished,setFinished]=useState(false);
  const [showHint,setShowHint]=useState(false);
  const mark=useAppStore(s=>s.markAnswer);
  const list=useMemo(()=>tasks.filter(t=>(topic==="Все темы"||t.topic===topic)&&(level==="Любой уровень"||String(t.level)===level)),[topic,level]);
  useEffect(()=>{
    const taskId=(location.state as {taskId?:string}|null)?.taskId;
    if(!taskId)return;
    const target=list.findIndex(item=>item.id===taskId);
    if(target>=0)setIndex(target);
  },[location.key,list]);
  const task=list[index];
  const selected=task?answers[task.id]:undefined;
  const answered=task?selected!==undefined:false;
  const correct=task?selected===task.correctIndex:false;
  const answeredCount=list.filter(t=>answers[t.id]!==undefined).length;
  const correctCount=list.filter(t=>answers[t.id]===t.correctIndex).length;
  const accuracy=answeredCount?Math.round(correctCount/answeredCount*100):0;

  useEffect(()=>{
    if(!examActive||finished)return;
    const timer=window.setInterval(()=>setSeconds(s=>{
      if(s<=1){window.clearInterval(timer);setExamActive(false);setFinished(true);return 0;}
      return s-1;
    }),1000);
    return ()=>window.clearInterval(timer);
  },[examActive,finished]);

  useEffect(()=>{
    const onKey=(event:KeyboardEvent)=>{
      if(!task||finished)return;
      const target=event.target as HTMLElement|null;
      if(target&&(target.isContentEditable||["INPUT","TEXTAREA","SELECT","BUTTON"].includes(target.tagName)))return;
      if(["1","2","3","4"].includes(event.key)&&!answered&&(mode!=="exam"||examActive)){
        const n=Number(event.key)-1;
        if(n<task.answers.length)choose(n);
      }
      if(event.key==="ArrowRight"&&answered)go(1);
      if(event.key==="ArrowLeft")go(-1);
      if(event.key==="Escape")setShowHint(false);
    };
    window.addEventListener("keydown",onKey);
    return ()=>window.removeEventListener("keydown",onKey);
  });

  function choose(n:number){
    if(!task||answered||finished||(mode==="exam"&&!examActive))return;
    setAnswers(a=>({...a,[task.id]:n}));
    mark(task.topic,n===task.correctIndex);
  }
  function go(delta:number){
    setIndex(i=>Math.max(0,Math.min(list.length-1,i+delta)));
    setShowHint(false);
  }
  function restart(nextMode:Mode=mode){
    setMode(nextMode);setIndex(0);setAnswers({});setSeconds(EXAM_SECONDS);
    setFinished(false);setShowHint(false);setExamActive(nextMode==="exam");
  }
  function shuffle(){
    if(!list.length)return;
    const next=Math.floor(Math.random()*list.length);
    setIndex(next);setShowHint(false);
  }
  function formatTime(value:number){
    return Math.floor(value/60).toString().padStart(2,"0")+":"+String(value%60).padStart(2,"0");
  }

  if(finished){
    return <div className="page-stack">
      <section className="panel session-result">
        <span className="eyebrow">РЕЗУЛЬТАТ СЕССИИ</span>
        <h2>{mode==="exam"?"Тренировочный экзамен завершён":"Тренировка завершена"}</h2>
        <div className="result-score">{correctCount}<small> / {list.length}</small></div>
        <p>Правильных ответов: {correctCount} из {list.length}. Отвечено: {answeredCount}.</p>
        <div className="result-track"><i style={{width:accuracy+"%"}}/></div>
        <b className="result-accuracy">Точность: {accuracy}%</b>
        <div className="actions">
          <button className="btn primary" onClick={()=>restart(mode)}><RotateCcw/> Пройти ещё раз</button>
          <button className="btn secondary" onClick={()=>{setFinished(false);setExamActive(false);setMode("practice");setIndex(0)}}>К разбору задач</button>
        </div>
      </section>
    </div>;
  }

  return <div className="page-stack">
    <div className="page-heading">
      <div><span className="eyebrow">ЕГЭ ПО ФИЗИКЕ / ТРЕНАЖЁР</span><h2>Подготовка к ЕГЭ</h2><p>Тренируйся по темам, проверяй ответы и разбирай решения.</p></div>
      <div className="session-stat"><b>{correctCount}</b><small>верно</small></div>
    </div>
    <div className="ege-modebar">
      <div className="mode-switch">
        <button className={mode==="practice"?"selected":""} onClick={()=>{setMode("practice");setExamActive(false);setFinished(false)}}><BookOpen size={15}/> Обучение</button>
        <button className={mode==="exam"?"selected":""} onClick={()=>{setMode("exam");setExamActive(false);setFinished(false)}}><Clock3 size={15}/> На время</button>
      </div>
      {mode==="exam"&&<div className="exam-timer"><Clock3 size={15}/><b>{formatTime(seconds)}</b><small>{examActive?"ИДЁТ СЕССИЯ":"15 МИНУТ"}</small></div>}
      {mode==="exam"&&!examActive&&<button className="btn primary" onClick={()=>restart("exam")}><Play size={15}/> Начать сессию</button>}
      {mode==="exam"&&examActive&&<button className="btn secondary" onClick={()=>{setExamActive(false);setFinished(true)}}><Flag size={15}/> Завершить</button>}
    </div>
    <div className="filter-row ege-filters">
      <label>ТЕМА<select value={topic} onChange={e=>{setTopic(e.target.value);setIndex(0);setAnswers({});setShowHint(false);setFinished(false);setExamActive(false)}}><option>Все темы</option>{Array.from(new Set(tasks.map(t=>t.topic))).map(t=><option key={t}>{t}</option>)}</select></label>
      <label>СЛОЖНОСТЬ<select value={level} onChange={e=>{setLevel(e.target.value);setIndex(0);setAnswers({});setShowHint(false);setFinished(false);setExamActive(false)}}><option>Любой уровень</option><option value="1">Базовый</option><option value="2">Средний</option><option value="3">Повышенный</option></select></label>
      <span className="eyebrow">В БАНКЕ: {list.length} ЗАДАЧИ</span>
    </div>
    {list.length===0?<section className="panel empty-state"><h3>В этой категории пока нет задач</h3><p>Выбери другую тему или сложность.</p></section>:<>
      <div className="ege-progress"><div><span>ПРОГРЕСС СЕССИИ</span><b>{answeredCount} / {list.length}</b></div><div className="result-track"><i style={{width:(answeredCount/list.length*100)+"%"}}/></div></div>
      <article className="question panel ege-question">
        <div className="question-meta"><span>{task.section}</span><span>{task.topic}</span><span>{["","БАЗОВЫЙ","СРЕДНИЙ","ПОВЫШЕННЫЙ"][task.level]}</span><small>{index+1} / {list.length}</small></div>
        <div className="question-nav">{list.map((item,i)=><button key={item.id} className={(i===index?"current ":"")+(answers[item.id]!==undefined?"done":"")} onClick={()=>{setIndex(i);setShowHint(false)}} aria-label={"Перейти к задаче "+(i+1)}>{i+1}</button>)}</div>
        <h3>{task.prompt}</h3>
        <div className="answers">{task.answers.map((a,i)=><button key={a} disabled={answered||finished||(mode==="exam"&&!examActive)} onClick={()=>choose(i)} className={answered&&i===task.correctIndex?"correct":answered&&selected===i?"wrong":""}><i>{String.fromCharCode(65+i)}</i>{a}{answered&&i===task.correctIndex&&<Check/>}</button>)}</div>
        {mode==="exam"&&!examActive&&<p className="mode-notice">Чтобы отвечать, нажми «Начать сессию».</p>}
        {mode==="practice"&&!answered&&<div className="hint-area"><button className="text-link" onClick={()=>setShowHint(v=>!v)}><Lightbulb size={15}/>{showHint?"Скрыть подсказку":"Подсказка"}</button>{showHint&&<p>Вспомни физический закон, который связывает величины из условия. Запиши данные в СИ и проверь единицы измерения.</p>}</div>}
        {answered&&<div className={"explanation "+(correct?"answer-correct":"answer-incorrect")}><span className="eyebrow">{correct?"ВЕРНО":"РАЗБОР ОШИБКИ"}</span><p>{task.explanation}</p><MathText formula={task.formula} display/>{task.simulator&&<Link to="/simulator" className="text-link">Проверить в симуляторе <ChevronRight size={14}/></Link>}</div>}
        <div className="question-bottom">
          <span className={answered?(correct?"good":"bad"):"subtle"}>{answered?(correct?"Правильный ответ":"Посмотри разбор и попробуй следующую задачу"):"Выбери ответ или перейди к другой задаче"}</span>
          <div className="question-actions"><button className="btn secondary" disabled={index===0} onClick={()=>go(-1)}><ChevronLeft size={15}/> Назад</button><button className="btn primary" disabled={index===list.length-1} onClick={()=>go(1)}>Далее <ChevronRight size={15}/></button></div>
        </div>
      </article>
      <div className="actions ege-bottom-actions">
        <button className="btn secondary" onClick={shuffle}><Shuffle size={15}/> Случайная задача</button>
        <button className="btn secondary" onClick={()=>restart("practice")}><RotateCcw size={15}/> Сбросить тренировку</button>
        <span className="keyboard-hint"><Keyboard size={13}/> 1–4 — ответ · ← → — навигация · Esc — скрыть подсказку</span>
        {answeredCount===list.length&&<button className="btn primary" onClick={()=>setFinished(true)}>Итоги сессии <Flag size={15}/></button>}
      </div>
    </>}
  </div>;
}