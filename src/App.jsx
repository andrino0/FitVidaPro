import React, { useState } from "react";

const PIX_KEY = "53991086944";

const features = [
  { icon: "▦", title: "Leitor de código de barras", tag: "Mais praticidade", text: "Registre alimentos industrializados com rapidez e consulte suas informações nutricionais." },
  { icon: "◎", title: "Registro por fotografia", tag: "Recurso planejado", text: "Use fotos das refeições como apoio para identificar alimentos e estimar calorias." },
  { icon: "▤", title: "Planejamento alimentar", tag: "Sem mensalidade", text: "Organize refeições, cardápios e receitas para deixar sua rotina mais simples." },
  { icon: "◒", title: "Calorias e nutrientes", tag: "Controle completo", text: "Acompanhe calorias, proteínas, carboidratos, gorduras e outros nutrientes." },
  { icon: "↗", title: "Relatórios e evolução", tag: "Acompanhe suas metas", text: "Visualize seu histórico de peso, medidas corporais e progresso ao longo do tempo." },
  { icon: "◷", title: "Água, sono e hábitos", tag: "Bem-estar diário", text: "Registre sua hidratação, sono e hábitos que ajudam a cuidar da saúde." },
  { icon: "✳", title: "Treinos e atividades", tag: "Movimente-se", text: "Registre exercícios e atividades físicas de acordo com seus objetivos." },
];

function BrandSymbol({ small = false }) {
  return (
    <svg className={small ? "brand-symbol small" : "brand-symbol"} viewBox="0 0 100 100" role="img" aria-label="Símbolo FitVidaPro">
      <defs>
        <linearGradient id="heartBlue" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#12d8f5"/><stop offset="1" stopColor="#0753c8"/></linearGradient>
        <linearGradient id="leafGreen" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e0ff36"/><stop offset="1" stopColor="#20bf35"/></linearGradient>
      </defs>
      <path d="M50 83C39 72 12 53 12 31 12 13 35 7 50 27 65 7 88 13 88 31c0 22-27 41-38 52Z" fill="none" stroke="url(#heartBlue)" strokeWidth="7" strokeLinecap="round"/>
      <path d="M50 70C30 58 27 42 29 29c15 1 27 10 21 41Z" fill="url(#leafGreen)"/>
      <path d="M51 70C49 47 61 29 78 24c4 18-5 35-27 46Z" fill="#8ee900"/>
      <path d="M50 76c12-16 25-19 39-18" fill="none" stroke="#aaff00" strokeWidth="5" strokeLinecap="round"/>
      <path d="m81 48 9 10-13 2" fill="none" stroke="#aaff00" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function DumbbellMark() {
  return <svg viewBox="0 0 180 54" aria-hidden="true"><path d="M48 27h84" stroke="#d9e8f3" strokeWidth="10" strokeLinecap="round"/><path d="M38 10v34M25 15v24M142 10v34M155 15v24" stroke="#e8f3fb" strokeWidth="9" strokeLinecap="round"/><path d="M48 27h84" stroke="#7c9bb2" strokeWidth="2"/></svg>;
}

function SupportSection() {
  const [copied, setCopied] = useState(false);

  async function copyPixKey() {
    try {
      await navigator.clipboard.writeText(PIX_KEY);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copie a chave Pix:", PIX_KEY);
    }
  }

  return (
    <section className="support-section" id="apoie">
      <div className="support-icon" aria-hidden="true">♡</div>
      <div className="support-copy">
        <div className="eyebrow">APOIO VOLUNTÁRIO</div>
        <h2>Apoie o FitVidaPro</h2>
        <p>O FitVidaPro quer manter seus recursos acessíveis a todos, sem mensalidade e sem funções essenciais bloqueadas. Se você gosta da iniciativa, pode contribuir espontaneamente com qualquer valor.</p>
        <strong className="support-highlight">Pix voluntário de qualquer valor!</strong>
      </div>
      <div className="pix-card">
        <span className="pix-label">CHAVE PIX • CELULAR</span>
        <strong className="pix-number">53 99108-6944</strong>
        <button className="pix-copy-button" type="button" onClick={copyPixKey}>
          {copied ? "✓ Chave copiada!" : "▣ Copiar chave Pix"}
        </button>
        <small>Abra o aplicativo do seu banco, escolha Pix e cole a chave. Confira os dados do destinatário antes de confirmar.</small>
      </div>
      <p className="support-thanks">Toda contribuição é opcional. Obrigado por ajudar a manter o projeto gratuito!</p>
    </section>
  );
}

function App() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#inicio" aria-label="FitVidaPro início"><img className="brand-logo" src="./fitvidapro-logo.svg" alt="Logomarca FitVidaPro" /><span>Fit<span>Vida</span>Pro</span></a>
        <nav><a href="#recursos">Recursos</a><a href="#proposta">Nossa proposta</a><a href="#sobre">Sobre</a><a href="#apoie">Apoie</a></nav>
        <a className="header-cta" href="#download">Baixar aplicativo <span>↓</span></a>
      </header>

      <section className="hero" id="inicio">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse-dot"/> SAÚDE • NUTRIÇÃO • EVOLUÇÃO</div>
          <h1>Mais recursos para cuidar de você. <em>Sem mensalidade.</em></h1>
          <p className="hero-lead">Ferramentas que muitas vezes aparecem em planos Premium, reunidas em uma proposta acessível: ajudar você a cuidar da saúde sem barreiras.</p>
          <div className="hero-actions"><a className="button-primary" href="#download">Baixar o FitVidaPro <span>↓</span></a><a className="button-secondary" href="#apoie">♡ Apoie o projeto</a><span className="hero-note">Aplicativo em desenvolvimento</span></div>
          <div className="hero-points"><span>✓ Alimentação</span><span>✓ Atividade física</span><span>✓ Acompanhamento</span></div>
        </div>
        <div className="hero-art" aria-label="Identidade visual FitVidaPro">
          <div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/>
          <div className="art-arrow">↗</div>
          <div className="art-emblem"><BrandSymbol/><DumbbellMark/></div>
          <div className="art-wordmark">Fit<span>Vida</span>Pro</div>
          <div className="art-caption">SAÚDE <b>•</b> ENERGIA <b>•</b> EVOLUÇÃO</div>
          <div className="art-pulse">⌁ <span>♥</span> ⌁</div>
          <div className="floating-chip chip-top">+ Mais possibilidades</div>
          <div className="floating-chip chip-bottom">100% sem assinatura</div>
        </div>
      </section>

      <section className="promise-strip" id="proposta">
        <div><strong>O que costuma ser Premium</strong><span>Queremos trazer para o acesso gratuito.</span></div>
        <div className="promise-mark">Fit<span>Vida</span>Pro <small>MAIS RECURSOS. MENOS BARREIRAS.</small></div>
      </section>

      <section className="features-section" id="recursos">
        <div className="section-intro">
          <div className="eyebrow">UM APP, VÁRIAS FERRAMENTAS</div>
          <h2>Recursos que fazem a diferença.</h2>
          <p>Conheça as funções que queremos reunir no FitVidaPro. Nosso objetivo é que elas estejam disponíveis sem planos pagos ou bloqueios por assinatura.</p>
        </div>
        <div className="features-grid">
          {features.map((feature, index) => <article className="feature-card" key={feature.title}>
            <div className="feature-top"><span className="feature-icon">{feature.icon}</span><span className="feature-number">0{index + 1}</span></div>
            <span className="feature-tag">{feature.tag}</span>
            <h3>{feature.title}</h3><p>{feature.text}</p>
          </article>)}
        </div>
        <p className="feature-footnote">Algumas funções avançadas dependem de desenvolvimento e validação. A disponibilidade será informada conforme o aplicativo evoluir.</p>
      </section>

      <section className="free-section">
        <div className="free-symbol"><BrandSymbol/></div>
        <div><div className="eyebrow">NOSSO COMPROMISSO</div><h2>Cuidar da saúde não deveria depender de uma assinatura.</h2><p>O FitVidaPro está sendo criado para oferecer ferramentas úteis de alimentação, atividade física e bem-estar com acesso gratuito às funções essenciais.</p></div>
        <div className="free-stamp"><strong>R$ 0</strong><span>de mensalidade</span></div>
      </section>

      <SupportSection />

      <section className="closing" id="download">
        <div className="eyebrow">APLICATIVO FITVIDAPRO</div>
        <h2>Seu cuidado com a saúde.<br/><em>Sem mensalidade.</em></h2>
        <p>Estamos preparando o aplicativo. O download será liberado aqui assim que a primeira versão estiver pronta.</p>
        <span className="coming-soon">↓ DOWNLOAD DO APK EM BREVE</span>
      </section>

      <footer className="site-footer" id="sobre">
        <a className="brand" href="#inicio"><img className="brand-logo" src="./fitvidapro-logo.svg" alt="Logomarca FitVidaPro" /><span>Fit<span>Vida</span>Pro</span></a>
        <p>Saúde • Energia • Evolução</p>
        <small>Informações educativas. O aplicativo não substitui orientação médica, nutricional ou de outros profissionais de saúde.</small>
        <small>© {new Date().getFullYear()} FitVidaPro. Todos os direitos reservados.</small>
      </footer>
    </main>
  );
}

export default App;
