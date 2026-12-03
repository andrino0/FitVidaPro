import React, { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import appPackage from "../package.json";
import HealthWorkspace from "./HealthWorkspace.jsx";

const DATA_KEY = "fitvidapro-local-dashboard-v1";
const NAME_KEY = "fitvidapro-local-profile-name-v1";
const NOTICE_KEY = "fitvidapro-local-notifications-v1";
const SETTINGS_KEY = "fitvidapro-local-notification-settings-v1";
const initialData = { weight: "", water: 0, calories: "", goal: "" };
const sections = [
  { id: "inicio", label: "Início", icon: "⌂" },
  { id: "alimentacao", label: "Alimentação", icon: "◉" },
  { id: "atividade", label: "Atividade", icon: "✳" },
  { id: "evolucao", label: "Evolução", icon: "↗" },
  { id: "habitos", label: "Hábitos", icon: "♡" },
  { id: "relatorios", label: "Relatórios", icon: "▤" },
  { id: "perfil", label: "Perfil", icon: "○" }
];
function loadJson(key, fallback) { try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; } catch { return fallback; } }
function migrateDashboardData() {
  const existing = loadJson(DATA_KEY, null);
  if (existing) return { ...initialData, ...existing };
  let legacy = null;
  try {
    for (let i=0;i<localStorage.length;i++) {
      const key=localStorage.key(i);
      if (key && key.startsWith("fitvidapro-data-")) { const candidate=loadJson(key,null); if(candidate && typeof candidate==="object") { legacy=candidate; break; } }
    }
  } catch {}
  const data={...initialData,...(legacy||{})};
  localStorage.setItem(DATA_KEY,JSON.stringify(data));
  return data;
}
function isNewerVersion(candidate,current) {
  const parts=value=>value.split(".").map(part=>Number.parseInt(part,10)||0),a=parts(candidate),b=parts(current);
  for(let i=0;i<Math.max(a.length,b.length);i++){if((a[i]||0)>(b[i]||0))return true;if((a[i]||0)<(b[i]||0))return false;}
  return false;
}
export default function App() {
  const [data,setData]=useState(migrateDashboardData);
  const [active,setActive]=useState("inicio");
  const [profileName,setProfileName]=useState(()=>localStorage.getItem(NAME_KEY)||"");
  const [profileMessage,setProfileMessage]=useState("");
  const [welcomeFontSize,setWelcomeFontSize]=useState(36);
  const [notificationsOpen,setNotificationsOpen]=useState(false);
  const [notifications,setNotifications]=useState(()=>loadJson(NOTICE_KEY,[]));
  const [notificationSettings,setNotificationSettings]=useState(()=>({enabled:true,water:true,meals:true,activity:true,sleep:true,updates:true,...loadJson(SETTINGS_KEY,{})}));
  const [latestRelease,setLatestRelease]=useState(null);
  const welcomeHeadingRef=useRef(null);
  useEffect(()=>{
    let alive=true;
    fetch("https://api.github.com/repos/andrino0/FitVidaPro/releases?per_page=100",{headers:{Accept:"application/vnd.github+json"}})
      .then(response=>response.ok?response.json():[])
      .then(releases=>{
        if(!alive||!Array.isArray(releases))return;
        const published=releases.filter(r=>!r.draft&&!r.prerelease&&/^v?\\d+\\.\\d+\\.\\d+$/.test(r.tag_name||"")).sort((a,b)=>{
          const av=(a.tag_name||"").replace(/^v/,"").split(".").map(Number),bv=(b.tag_name||"").replace(/^v/,"").split(".").map(Number);
          for(let i=0;i<3;i++)if(av[i]!==bv[i])return bv[i]-av[i];return 0;
        });
        if(published[0]?.tag_name)setLatestRelease(published[0]);
      }).catch(()=>{});
    return ()=>{alive=false;};
  },[]);
  useEffect(()=>{
    const heading=welcomeHeadingRef.current;if(!heading)return;
    const fitText=()=>{
      const parent=heading.parentElement;if(!parent)return;
      const style=window.getComputedStyle(parent),width=parent.clientWidth-parseFloat(style.paddingLeft||0)-parseFloat(style.paddingRight||0);
      const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");if(!ctx||width<=0)return;
      const hs=window.getComputedStyle(heading),max=44;ctx.font=hs.fontWeight+" "+max+"px "+hs.fontFamily;
      const label=heading.textContent||"",textWidth=ctx.measureText(label).width,spacing=(parseFloat(hs.letterSpacing)||0)*(max/36);
      const measured=textWidth+Math.max(0,label.length-1)*spacing;
      setWelcomeFontSize(Math.max(12,measured>0?Math.min(max,max*width/measured):max));
    };
    fitText();const observer=new ResizeObserver(fitText);observer.observe(heading.parentElement);return()=>observer.disconnect();
  },[profileName,active]);
  useEffect(()=>{
    if(!latestRelease||!Capacitor.isNativePlatform()||!notificationSettings.enabled||!notificationSettings.updates)return;
    const version=latestRelease.tag_name.replace(/^v/,"");if(!isNewerVersion(version,appPackage.version))return;
    const id="update-"+version;if(notifications.some(item=>item.id===id))return;
    const url=latestRelease.assets?.find(asset=>asset.name==="FitVidaPro.apk")?.browser_download_url||"https://github.com/andrino0/FitVidaPro/releases/latest/download/FitVidaPro.apk";
    const next=[{id,title:"Atualização disponível",body:"FitVidaPro "+version+" já está disponível. Toque para baixar o APK.",category:"update",url,downloadUrl:url,version,createdAt:new Date().toISOString(),read:false},...notifications];
    setNotifications(next);localStorage.setItem(NOTICE_KEY,JSON.stringify(next));
  },[latestRelease,notificationSettings.enabled,notificationSettings.updates,notifications]);
  function update(patch){setData(current=>{const next={...current,...patch};localStorage.setItem(DATA_KEY,JSON.stringify(next));return next;});}
  function saveProfile(event){event.preventDefault();localStorage.setItem(NAME_KEY,profileName.trim());setProfileMessage("Perfil salvo neste aparelho.");}
  function saveNotifications(next){setNotifications(next);localStorage.setItem(NOTICE_KEY,JSON.stringify(next));}
  function changeNotificationSetting(key,value){const next={...notificationSettings,[key]:value};setNotificationSettings(next);localStorage.setItem(SETTINGS_KEY,JSON.stringify(next));}
  const waterPercent=Math.min(100,Math.round((data.water/2000)*100));
  return <div className="app-shell">
    <header className="topbar">
      <div className="app-header-branding"><img className="app-header-logo" src="./fitvidapro-logo-final.png" alt="Logomarca FitVidaPro"/><img className="app-header-categories" src="./fitvidapro-categorias.png" alt="Atividade Física, Nutrição, Saúde, Evolução e Bem-estar"/></div>
      <div className="header-actions"><button className="notification-bell" onClick={()=>setNotificationsOpen(value=>!value)} aria-label="Notificações" title="Notificações">🔔{notifications.some(item=>!item.read)&&<i/>}</button><button className="profile-button" onClick={()=>setActive("perfil")} aria-label="Meu perfil" title="Meu perfil">Perfil</button></div>
    </header>
    {notificationsOpen&&<div className="notification-backdrop" onClick={()=>setNotificationsOpen(false)}><section className="notification-panel" onClick={event=>event.stopPropagation()} aria-label="Central de notificações">
      <div className="notification-heading"><div><span className="eyebrow">FITVIDAPRO</span><h2>Notificações</h2></div><button onClick={()=>setNotificationsOpen(false)} aria-label="Fechar">×</button></div>
      <div className="notification-tools"><button onClick={()=>saveNotifications(notifications.map(item=>({...item,read:true})))}>Marcar todas como lidas</button><button onClick={()=>saveNotifications([])}>Limpar histórico</button></div>
      {notifications.length===0?<p className="notification-empty">Você não tem notificações.</p>:<div className="notification-list">{notifications.map(item=><article className={item.read?"notification-item read":"notification-item"} key={item.id}><span className="notification-dot"/><div><strong>{item.title}</strong><p>{item.body}</p><small>{new Date(item.createdAt).toLocaleString("pt-BR")}</small>{item.category==="update"&&<p><a href={item.downloadUrl||item.url} target="_blank" rel="noreferrer" download>Baixar atualização</a></p>}</div></article>)}</div>}
      <div className="notification-preferences"><h3>Preferências de avisos</h3><label><input type="checkbox" checked={notificationSettings.enabled} onChange={e=>changeNotificationSetting("enabled",e.target.checked)}/> Ativar notificações</label>{[["water","Água"],["meals","Alimentação"],["activity","Atividade física"],["sleep","Sono"],["updates","Novidades e atualizações"]].map(([key,label])=><label key={key}><input type="checkbox" checked={notificationSettings[key]} disabled={!notificationSettings.enabled} onChange={e=>changeNotificationSetting(key,e.target.checked)}/> {label}</label>)}</div>
      <p className="app-version">Versão instalada: {appPackage.version}</p>
    </section></div>}
    <main className="content">
      {active==="inicio"&&<>
        <section className="welcome"><span className="eyebrow">SEU ESPAÇO DE BEM-ESTAR</span><h1 ref={welcomeHeadingRef} style={{fontSize:welcomeFontSize+"px",whiteSpace:"nowrap",maxWidth:"100%",letterSpacing:"-0.035em"}}>Olá{profileName?", "+profileName.split(" ")[0]:""}! Vamos começar?</h1><p>Um passo de cada vez. Acompanhe seus hábitos e sua evolução.</p></section>
        <section className="daily-card"><div className="daily-heading"><div><span className="eyebrow">RESUMO DO DIA</span><h2>Seu progresso</h2></div><span className="date-pill">HOJE</span></div>
          <div className="metrics-grid">
            <label className="metric"><span className="metric-icon green">⚖</span><span className="metric-name">Peso atual</span><strong>{data.weight?data.weight+" kg":"—"}</strong><small>Registre seu peso</small><input aria-label="Peso atual em kg" inputMode="decimal" placeholder="Ex.: 75,5 kg" value={data.weight} onChange={e=>update({weight:e.target.value})}/></label>
            <div className="metric"><span className="metric-icon blue">◒</span><span className="metric-name">Calorias</span><strong>{data.calories||"—"}</strong><small>Consumo registrado</small></div>
            <div className="metric water-metric"><span className="metric-icon cyan">♧</span><span className="metric-name">Água</span><strong>{(data.water/1000).toFixed(2).replace(".",",")} L</strong><small>Meta inicial: 2 litros</small><div className="progress-track"><span style={{width:waterPercent+"%"}}/></div><button className="small-action" onClick={()=>update({water:Math.min(5000,data.water+250)})}>+ 250 ml</button></div>
            <div className="metric"><span className="metric-icon lime">◎</span><span className="metric-name">Meta pessoal</span><strong>{data.goal||"—"}</strong><small>Defina no seu perfil</small></div>
          </div>
        </section>
        <section className="quick-section"><div className="section-heading"><div><span className="eyebrow">ACESSO RÁPIDO</span><h2>O que vamos fazer hoje?</h2></div></div><div className="quick-grid">
          <button className="quick-card" onClick={()=>setActive("alimentacao")}><span className="quick-icon food">◉</span><strong>Alimentação</strong><small>Refeições e nutrientes</small><b>→</b></button>
          <button className="quick-card" onClick={()=>setActive("atividade")}><span className="quick-icon move">✳</span><strong>Atividade física</strong><small>Exercícios e movimento</small><b>→</b></button>
          <button className="quick-card" onClick={()=>setActive("evolucao")}><span className="quick-icon progress">↗</span><strong>Minha evolução</strong><small>Peso e medidas</small><b>→</b></button>
          <button className="quick-card" onClick={()=>setActive("habitos")}><span className="quick-icon habits">♡</span><strong>Hábitos e bem-estar</strong><small>Água, sono e objetivos</small><b>→</b></button>
        </div></section>
        <p className="privacy-note">Seus registros ficam salvos neste aparelho. Não é necessário criar conta ou conectar serviços externos.</p>
      </>}
      {active!=="inicio"&&active!=="perfil"&&<HealthWorkspace module={active}/>}
      {active==="perfil"&&<section className="module-placeholder"><span className="eyebrow">FITVIDAPRO</span><div className="module-symbol">○</div><h1>Meu perfil</h1><p>Personalize seu nome e seus objetivos. Os dados ficam neste aparelho.</p>
        <form className="profile-form" onSubmit={saveProfile}><label>Nome de exibição<input value={profileName} onChange={e=>setProfileName(e.target.value)} placeholder="Seu nome"/></label><label>Objetivo pessoal<input placeholder="Ex.: melhorar minha saúde" value={data.goal} onChange={e=>update({goal:e.target.value})}/></label><label>Peso atual (kg)<input inputMode="decimal" placeholder="Ex.: 75,5" value={data.weight} onChange={e=>update({weight:e.target.value})}/></label><label>Calorias consumidas hoje<input inputMode="numeric" placeholder="Ex.: 1800" value={data.calories} onChange={e=>update({calories:e.target.value})}/></label><button className="back-button" type="submit">Salvar perfil</button>{profileMessage&&<p>{profileMessage}</p>}</form><button className="back-button" onClick={()=>setActive("inicio")}>Voltar ao início</button>
      </section>}
      <footer className="app-site-footer"><small>© 2026 FitVidaPro. Todos os direitos reservados.</small><small>Informações educativas. O aplicativo não substitui orientação médica, nutricional ou de outros profissionais de saúde.</small><small>Desenvolvido por Andrino Morales Botelho.</small></footer>
    </main>
    <nav className="bottom-nav" aria-label="Navegação principal">{sections.map(item=><button key={item.id} className={active===item.id?"nav-item active":"nav-item"} onClick={()=>setActive(item.id)}><span>{item.icon}</span><small>{item.label}</small></button>)}</nav>
  </div>;
}
