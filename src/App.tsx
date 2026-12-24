import {Navigate,Route,Routes} from "react-router-dom";
import {useEffect} from "react";
import AppShell from "./components/AppShell";
import DashboardPage from "./features/dashboard/DashboardPage";
import SimulatorPage from "./features/simulator/SimulatorPage";
import EgePage from "./features/ege/EgePage";
import ReferencePage from "./features/reference/ReferencePage";
import ProfilePage from "./features/profile/ProfilePage";
import {useAppStore} from "./store/useAppStore";

export default function App(){
  const theme=useAppStore(s=>s.theme);
  useEffect(()=>{document.documentElement.classList.toggle("light",theme==="light")},[theme]);
  return <Routes><Route element={<AppShell/>}>
    <Route index element={<DashboardPage/>}/>
    <Route path="ege" element={<EgePage/>}/>
    <Route path="simulator" element={<SimulatorPage/>}/>
    <Route path="reference" element={<ReferencePage/>}/>
    <Route path="profile" element={<ProfilePage/>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Route></Routes>;
}