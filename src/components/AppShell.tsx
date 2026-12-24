import {NavLink,Outlet} from "react-router-dom";
import {Atom,BookOpen,GraduationCap,UserRound,FlaskConical,LayoutDashboard} from "lucide-react";

const links=[
  {to:"/",label:"Главная",icon:LayoutDashboard,end:true},
  {to:"/ege",label:"Подготовка к ЕГЭ",icon:GraduationCap},
  {to:"/simulator",label:"Симулятор",icon:FlaskConical},
  {to:"/reference",label:"Справочник",icon:BookOpen},
  {to:"/profile",label:"Профиль",icon:UserRound}
];

export default function AppShell(){
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><Atom/></div><div><b>PHYSLAB</b><small>PHYSICS · EGE TRAINING</small></div></div>
      <div className="nav-caption">ОБУЧЕНИЕ</div>
      <nav>{links.map(({to,label,icon:Icon,end})=><NavLink key={to} to={to} end={end} title={label} aria-label={label} className={({isActive})=>"nav-link "+(isActive?"active":"")}><Icon size={17}/><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-note"><i/> УЧЕБНАЯ СРЕДА<small>Изучай. Экспериментируй. Решай.</small></div>
      <div className="sidebar-bottom"><span>Φ</span><div><b>Мой профиль</b><small>Прогресс сохраняется</small></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><span className="overline">PHYSLAB / ПОДГОТОВКА К ЕГЭ</span><h1>Физика становится понятнее.</h1></div><span className="system-status">● СИСТЕМА ГОТОВА</span></header>
      <Outlet/>
    </main>
  </div>;
}