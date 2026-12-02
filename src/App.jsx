import { useState } from "react";

const shortcuts = [
  ["⚖️", "Peso e medidas"],
  ["🥗", "Alimentação"],
  ["🔥", "Calorias"],
  ["💧", "Água"],
  ["🏃", "Atividades"],
  ["📈", "Evolução"],
  ["😴", "Sono"],
  ["📋", "Relatórios"],
];

export default function App() {
  const [active, setActive] = useState("Início");

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark">FV</div>
        <div>
          <p className="eyebrow">SAÚDE • BEM-ESTAR • EVOLUÇÃO</p>
          <h1>FitVidaPro</h1>
        </div>
        <button className="profile-button" aria-label="Perfil">☺</button>
      </header>

      <section className="welcome">
        <p className="eyebrow">SEU ESPAÇO DE CUIDADO</p>
        <h2>Pequenos passos.<br /><span>Grandes conquistas.</span></h2>
        <p>Cuide da sua saúde no seu ritmo. Acompanhe seus hábitos e celebre sua evolução.</p>
      </section>

      <section className="summary-grid" aria-label="Resumo diário">
        <article className="summary-card">
          <span>⚖️ Peso atual</span>
          <strong>-- <small>kg</small></strong>
          <small>Adicione sua primeira pesagem</small>
        </article>
        <article className="summary-card">
          <span>🔥 Calorias hoje</span>
          <strong>-- <small>kcal</small></strong>
          <small>Registre sua alimentação</small>
        </article>
        <article className="summary-card">
          <span>💧 Água hoje</span>
          <strong>0 <small>ml</small></strong>
          <small>Acompanhe sua hidratação</small>
        </article>
        <article className="summary-card">
          <span>🎯 Sua meta</span>
          <strong>--</strong>
          <small>Defina um objetivo pessoal</small>
        </article>
      </section>

      <section className="section-heading">
        <div>
          <p className="eyebrow">TUDO EM UM SÓ LUGAR</p>
          <h2>Suas ferramentas</h2>
        </div>
      </section>

      <section className="tools-grid">
        {shortcuts.map(([icon, label]) => (
          <button className="tool-card" key={label} onClick={() => setActive(label)}>
            <span className="tool-icon">{icon}</span>
            <span>{label}</span>
            <span className="tool-arrow">›</span>
          </button>
        ))}
      </section>

      {active !== "Início" && (
        <div className="notice" role="status">
          <strong>{active}</strong>
          <p>Esta ferramenta será ativada nas próximas etapas do projeto.</p>
          <button onClick={() => setActive("Início")}>Voltar ao início</button>
        </div>
      )}

      <footer>
        <p>FitVidaPro · Ferramentas gratuitas para cuidar de você.</p>
        <p className="disclaimer">Informações educativas. Não substituem orientação de profissionais de saúde.</p>
      </footer>
    </main>
  );
}