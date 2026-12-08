import React from "react";
import { createRoot } from "react-dom/client";
import { SplashScreen } from "@capacitor/splash-screen";
import { Capacitor } from "@capacitor/core";
import { CapacitorUpdater } from "@capgo/capacitor-updater";
import App from "./App.jsx";
import "./style.css";

// Confirma imediatamente que o JavaScript iniciou corretamente.
// O Capgo usa essa confirmação para evitar manter uma atualização defeituosa.
if (Capacitor.isNativePlatform()) {
  CapacitorUpdater.notifyAppReady().catch(error => {
    console.warn("Não foi possível confirmar a inicialização do atualizador:", error);
  });
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, errorDetails: "" };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("Falha ao abrir o FitVidaPro:", error);
    this.setState({ errorDetails: error?.stack || error?.message || String(error) });
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="startup-error">
          <section>
            <h1>Não foi possível abrir o FitVidaPro</h1>
            <p>O aplicativo encontrou uma falha ao iniciar. O detalhe abaixo vai ajudar a corrigir o problema.</p>
            <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",textAlign:"left",fontSize:11,color:"#ffd6a5",background:"#071525",padding:12,borderRadius:10}}>{this.state.errorDetails || "Erro de inicialização sem detalhes disponíveis."}</pre>
            <button onClick={() => window.location.reload()}>Tentar novamente</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById("root");
try {
  createRoot(rootElement).render(
    <AppErrorBoundary>
      <React.StrictMode>
        <App />
      </React.StrictMode>
    </AppErrorBoundary>
  );
  // Evita que a tela nativa de abertura permaneça cobrindo o aplicativo.
  SplashScreen.hide().catch(() => {});
} catch (error) {
  console.error("Falha ao iniciar o FitVidaPro:", error);
  rootElement.innerHTML = '<main class="startup-error"><section><h1>Não foi possível abrir o FitVidaPro</h1><p>O aplicativo encontrou uma falha ao iniciar. Envie uma captura desta tela para o suporte.</p><button onclick="window.location.reload()">Tentar novamente</button></section></main>';
  SplashScreen.hide().catch(() => {});
}
