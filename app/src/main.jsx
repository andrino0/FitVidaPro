import React from "react";
import { createRoot } from "react-dom/client";
import { SplashScreen } from "@capacitor/splash-screen";
import App from "./App.jsx";
import "./style.css";

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("Falha ao abrir o FitVidaPro:", error);
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="startup-error">
          <section>
            <h1>Não foi possível abrir o FitVidaPro</h1>
            <p>O aplicativo encontrou uma falha ao iniciar. Feche e abra novamente. Se continuar, envie uma captura desta tela para o suporte.</p>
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
