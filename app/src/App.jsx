import { useState } from "react";

const initialData = {
  weight: "",
  water: 0,
  calories: "",
  goal: ""
};

const sections = [
  { id: "inicio", label: "Início", icon: "⌂" },
  { id: "alimentacao", label: "Alimentação", icon: "◉" },
  { id: "atividade", label: "Atividade", icon: "✳" },
  { id: "evolucao", label: "Evolução", icon: "↗" },
  { id: "perfil", label: "Perfil", icon: "○" }
];

function readData() {
  try {
    return { ...initialData, ...JSON.parse(localStorage.getItem("fitvidapro-data") || "{}") };
  } catch {
    return initialData;
  }
}

export default function App() {
  const [data, setData] = useState(readData);
  const [active, setActive] = useState("inicio");

  function update(patch) {
    setData(current => {
      const next = { ...current, ...patch };
      localStorage.setItem("fitvidapro-data", JSON.stringify(next));
      return next;
    });
  }

  const waterPercent = Math.min(100, Math.round((data.water / 2000) * 100));

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><span>♥</span><i>✦</i></div>
          <div><strong>FitVida<span>Pro</span></strong><small>SAÚDE • NUTRIÇÃO • EVOLUÇÃO</small></div>
        </div>
        <button className="profile-button" onClick={() => setActive("perfil")} aria-label="Abrir perfil">○</button>
      </header>

      <main className="content">
        {active === "inicio" && <>
          <section className="welcome">
            <span className="eyebrow">SEU ESPAÇO DE BEM-ESTAR</span>
            <h1>Olá! Vamos cuidar <em>de você?</em></h1>
            <p>Um passo de cada vez. Acompanhe seus hábitos e sua evolução.</p>
          </section>

          <section className="daily-card">
            <div className="daily-heading"><div><span className="eyebrow">RESUMO DO DIA</span><h2>Seu progresso</h2></div><span className="date-pill">HOJE</span></div>
            <div className="metrics-grid">
              <label className="metric"><span className="metric-icon green">⚖</span><span className="metric-name">Peso atual</span><strong>{data.weight ? data.weight + " kg" : "—"}</strong><small>Registre seu peso</small><input aria-label="Peso atual em kg" inputMode="decimal" placeholder="Ex.: 75,5 kg" value={data.weight} onChange={e => update({weight:e.target.value})} /></label>
              <div className="metric"><span className="metric-icon blue">◒</span><span className="metric-name">Calorias</span><strong>{data.calories || "—"}</strong><small>Consumo registrado</small></div>
              <div className="metric water-metric"><span className="metric-icon cyan">♧</span><span className="metric-name">Água</span><strong>{(data.water / 1000).toFixed(2).replace(".", ",")} L</strong><small>Meta inicial: 2 litros</small><div className="progress-track"><span style={{width: waterPercent + "%"}} /></div><button className="small-action" onClick={() => update({water:Math.min(5000,data.water+250)})}>+ 250 ml</button></div>
              <div className="metric"><span className="metric-icon lime">◎</span><span className="metric-name">Meta pessoal</span><strong>{data.goal || "—"}</strong><small>Defina no seu perfil</small></div>
            </div>
          </section>

          <section className="quick-section">
            <div className="section-heading"><div><span className="eyebrow">ACESSO RÁPIDO</span><h2>O que vamos fazer hoje?</h2></div></div>
            <div className="quick-grid">
              <button className="quick-card" onClick={() => setActive("alimentacao")}><span className="quick-icon food">◉</span><strong>Alimentação</strong><small>Refeições e nutrientes</small><b>→</b></button>
              <button className="quick-card" onClick={() => setActive("atividade")}><span className="quick-icon move">✳</span><strong>Atividade física</strong><small>Exercícios e movimento</small><b>→</b></button>
              <button className="quick-card" onClick={() => setActive("evolucao")}><span className="quick-icon progress">↗</span><strong>Minha evolução</strong><small>Peso e medidas</small><b>→</b></button>
              <button className="quick-card" onClick={() => setActive("perfil")}><span className="quick-icon habits">♡</span><strong>Hábitos e perfil</strong><small>Água, sono e objetivos</small><b>→</b></button>
            </div>
          </section>
          <p className="privacy-note">Seus primeiros registros ficam salvos neste dispositivo. A sincronização com sua conta será adicionada na próxima etapa.</p>
        </>}

        {active !== "inicio" && <section className="module-placeholder">
          <span className="eyebrow">FITVIDAPRO</span>
          <div className="module-symbol">{sections.find(item => item.id === active)?.icon}</div>
          <h1>{sections.find(item => item.id === active)?.label}</h1>
          <p>Esta área será desenvolvida na próxima etapa. Estamos construindo cada recurso com cuidado para manter o aplicativo simples e completo.</p>
          {active === "perfil" && <div className="profile-form"><label>Objetivo pessoal<input placeholder="Ex.: melhorar minha saúde" value={data.goal} onChange={e => update({goal:e.target.value})}/></label><label>Peso atual (kg)<input inputMode="decimal" placeholder="Ex.: 75,5" value={data.weight} onChange={e => update({weight:e.target.value})}/></label><label>Calorias consumidas hoje<input inputMode="numeric" placeholder="Ex.: 1800" value={data.calories} onChange={e => update({calories:e.target.value})}/></label></div>}
          <button className="back-button" onClick={() => setActive("inicio")}>Voltar ao início</button>
        </section>}
      </main>

      <nav className="bottom-nav" aria-label="Navegação principal">
        {sections.map(item => <button key={item.id} className={active === item.id ? "nav-item active" : "nav-item"} onClick={() => setActive(item.id)}><span>{item.icon}</span><small>{item.label}</small></button>)}
      </nav>
    </div>
  );
}