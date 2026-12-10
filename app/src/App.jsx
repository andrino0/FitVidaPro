import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { supabase } from "./lib/supabase.js";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { LocalNotifications } from "@capacitor/local-notifications";
import OneSignal from "@onesignal/capacitor-plugin";
import appPackage from "../package.json";
import HealthWorkspace from "./HealthWorkspace.jsx";

const initialData = { weight: "", water: 0, calories: "", goal: "" };
let fitvidaProOneSignalInit = null;
const FITVIDAPRO_ONESIGNAL_APP_ID = "e4c9cd48-a767-41df-9b81-fc2bb0dcb9ca";
const sections = [
  { id: "inicio", label: "Início", icon: "⌂" },
  { id: "alimentacao", label: "Alimentação", icon: "◉" },
  { id: "atividade", label: "Atividade", icon: "✳" },
  { id: "evolucao", label: "Evolução", icon: "↗" },
  { id: "habitos", label: "Hábitos", icon: "♡" },
  { id: "relatorios", label: "Relatórios", icon: "▤" },
  { id: "perfil", label: "Perfil", icon: "○" }
];

function isNewerVersion(candidate, current) {
  const parts = value => value.split(".").map(part => Number.parseInt(part, 10) || 0);
  const a = parts(candidate);
  const b = parts(current);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    if ((a[index] || 0) > (b[index] || 0)) return true;
    if ((a[index] || 0) < (b[index] || 0)) return false;
  }
  return false;
}

function readData(userId) {
  try {
    return { ...initialData, ...JSON.parse(localStorage.getItem(`fitvidapro-data-${userId}`) || "{}") };
  } catch {
    return { ...initialData };
  }
}

function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: "https://andrino0.github.io/FitVidaPro/"
          }
        });
        if (authError) throw authError;
        if (data.session) {
          setMessage("Cadastro realizado! Sua conta já está conectada.");
        } else {
          setMessage("Cadastro iniciado! Confira seu e-mail e toque no link de confirmação. Depois volte aqui e entre com sua conta.");
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (authError) throw authError;
      }
    } catch (err) {
      setError(err.message || "Não foi possível concluir. Confira os dados e tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function recoverPassword() {
    if (!email.trim()) {
      setError("Digite seu e-mail primeiro para receber o link de recuperação.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: "https://andrino0.github.io/FitVidaPro/"
    });
    setBusy(false);
    if (authError) setError(authError.message);
    else setMessage("Se esse e-mail estiver cadastrado, você receberá as instruções de recuperação.");
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand auth-brand">
          <div className="brand-mark"><span>♥</span><i>✦</i></div>
          <div><strong>FitVida<span>Pro</span></strong><small>SAÚDE • NUTRIÇÃO • EVOLUÇÃO</small></div>
        </div>
        <span className="eyebrow">SUA JORNADA COMEÇA AQUI</span>
        <h1>{mode === "login" ? "Bem-vindo de volta!" : "Crie sua conta"}</h1>
        <p className="auth-intro">Entre para acompanhar seus registros e sua evolução com segurança.</p>
        <form onSubmit={submit} className="auth-form">
          {mode === "signup" && <label>Como podemos chamar você?<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Seu nome" required /></label>}
          <label>E-mail<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="voce@email.com" required /></label>
          <label>Senha
            <span className="password-field">
              <input type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" minLength={6} required />
              <button className="password-toggle" type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} title={showPassword ? "Ocultar senha" : "Mostrar senha"}>{showPassword ? "◉" : "◎"}</button>
            </span>
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          {message && <p className="auth-message" role="status">{message}</p>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar minha conta"}</button>
        </form>
        {mode === "login" && <button className="text-action" onClick={recoverPassword} disabled={busy}>Esqueci minha senha</button>}
        <div className="auth-switch">
          {mode === "login" ? "Ainda não tem conta?" : "Já tem uma conta?"}
          <button onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); setMessage(""); setShowPassword(false); }}>
            {mode === "login" ? "Cadastre-se" : "Fazer login"}
          </button>
        </div>
        <p className="auth-footnote">Seus dados pessoais ficam associados à sua própria conta.</p>
      </section>
    </main>
  );
}



function SupportSection() {
  const [copied, setCopied] = useState(false);

  async function copyPixKey() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Área de transferência indisponível");
      await navigator.clipboard.writeText("53991086944");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copie a chave Pix:", "53991086944");
    }
  }

  return (
    <section className="support-section app-support-section" aria-label="Apoio voluntário ao FitVidaPro">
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
        <button className="pix-copy-button" type="button" onClick={copyPixKey}>{copied ? "✓ Chave copiada!" : "▣ Copiar chave Pix"}</button>
        <small>Abra o aplicativo do seu banco, escolha Pix e cole a chave. Confira os dados do destinatário antes de confirmar.</small>
      </div>
      <p className="support-thanks">Toda contribuição é opcional. Obrigado por ajudar a manter o projeto gratuito!</p>
    </section>
  );
}

export default function App() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    if (!fitvidaProOneSignalInit) {
      fitvidaProOneSignalInit = OneSignal.initialize(FITVIDAPRO_ONESIGNAL_APP_ID)
        .then(() => OneSignal.Notifications.requestPermission(false))
        .catch(error => {
          fitvidaProOneSignalInit = null;
          console.warn("Não foi possível ativar as notificações do FitVidaPro:", error);
          return false;
        });
    }
  }, []);
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Vincula cada instalação à conta Supabase. O mesmo usuário pode ter vários aparelhos.
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || authLoading) return;
    let cancelled = false;
    const syncOneSignalUser = async () => {
      try {
        if (fitvidaProOneSignalInit) await fitvidaProOneSignalInit;
        if (cancelled) return;
        if (session?.user?.id) {
          await OneSignal.login(session.user.id);
          console.info("FitVidaPro: aparelho associado à conta OneSignal.");
        } else {
          await OneSignal.logout();
          console.info("FitVidaPro: associação OneSignal encerrada neste aparelho.");
        }
      } catch (error) {
        console.warn("Não foi possível sincronizar a conta com o OneSignal:", error);
      }
    };
    syncOneSignalUser();
    return () => { cancelled = true; };
  }, [session?.user?.id, authLoading]);
  const [data, setData] = useState(initialData);
  const [active, setActive] = useState("inicio");
  const [floatingMenuOpen, setFloatingMenuOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const welcomeHeadingRef = useRef(null);
  const [welcomeFontSize, setWelcomeFontSize] = useState(36);
  const [profileMessage, setProfileMessage] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationSettings, setNotificationSettings] = useState({ enabled: true, water: true, meals: true, activity: true, sleep: true, updates: true, reminderTimes: { morning: true, afternoon: true, evening: true } });
  const [latestRelease, setLatestRelease] = useState(null);
  const [notificationsReady, setNotificationsReady] = useState(false);
  const [notificationsOwnerId, setNotificationsOwnerId] = useState(null);
  const [waterReminderMessage, setWaterReminderMessage] = useState("");

  useEffect(() => {
    let active = true;
    let backButtonListener;

    CapacitorApp.addListener("backButton", () => {
      setNotificationsOpen(false);
      setActive("inicio");
    }).then(listener => {
      if (active) backButtonListener = listener;
      else listener.remove();
    }).catch(error => {
      console.warn("Não foi possível registrar o botão Voltar do Android:", error);
    });

    return () => {
      active = false;
      backButtonListener?.remove();
    };
  }, []);

  useEffect(() => {
    let alive = true;
    fetch("https://api.github.com/repos/andrino0/FitVidaPro/releases?per_page=100", { headers: { Accept: "application/vnd.github+json" } })
      .then(response => response.ok ? response.json() : [])
      .then(releases => {
        if (!alive || !Array.isArray(releases)) return;
        const published = releases
          .filter(release => !release.draft && !release.prerelease && /^v?\d+\.\d+\.\d+$/.test(release.tag_name || ""))
          .sort((a, b) => {
            const av = (a.tag_name || "").replace(/^v/, "").split(".").map(Number);
            const bv = (b.tag_name || "").replace(/^v/, "").split(".").map(Number);
            for (let i = 0; i < 3; i++) if (av[i] !== bv[i]) return bv[i] - av[i];
            return 0;
          });
        if (published[0]?.tag_name) setLatestRelease(published[0]);
      })
      .catch(() => {});
    supabase.auth.getSession().then(({ data: result }) => {
      if (alive) {
        setSession(result.session);
        setAuthLoading(false);
      }
    }).catch(() => {
      if (alive) setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const heading = welcomeHeadingRef.current;
    if (!heading) return;
    const fitText = () => {
      const parent = heading.parentElement;
      if (!parent) return;
      const parentStyle = window.getComputedStyle(parent);
      const availableWidth = parent.clientWidth - parseFloat(parentStyle.paddingLeft || 0) - parseFloat(parentStyle.paddingRight || 0);
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context || availableWidth <= 0) return;
      const headingStyle = window.getComputedStyle(heading);
      const maxFontSize = 44;
      context.font = `${headingStyle.fontWeight} ${maxFontSize}px ${headingStyle.fontFamily}`;
      const textWidth = context.measureText(heading.textContent || "").width;
      const letterSpacing = (parseFloat(headingStyle.letterSpacing) || 0) * (maxFontSize / 36);
      const adjustedWidth = textWidth + Math.max(0, (heading.textContent || "").length - 1) * letterSpacing;
      const fittedSize = adjustedWidth > 0 ? Math.min(maxFontSize, maxFontSize * availableWidth / adjustedWidth) : maxFontSize;
      setWelcomeFontSize(Math.max(12, fittedSize));
    };
    fitText();
    const observer = new ResizeObserver(fitText);
    observer.observe(heading.parentElement);
    return () => observer.disconnect();
  }, [profileName]);

  useEffect(() => {
    if (!session?.user) return;
    const userId = session.user.id;
    setNotificationsReady(false);
    setData(readData(userId));
    try {
      const savedNotices = JSON.parse(localStorage.getItem(`fitvidapro-notifications-${userId}`) || "null");
      setNotifications(savedNotices || [{ id: "welcome", title: "Bem-vindo ao FitVidaPro!", body: "Sua jornada de saúde e bem-estar começa aqui. Configure seus lembretes quando essa função estiver disponível.", category: "system", createdAt: new Date().toISOString(), read: false }]);
      const savedSettings = JSON.parse(localStorage.getItem(`fitvidapro-notification-settings-${userId}`) || "null");
      if (savedSettings) setNotificationSettings({ enabled: true, water: true, meals: true, activity: true, sleep: true, updates: true, reminderTimes: { morning: true, afternoon: true, evening: true }, ...savedSettings, reminderTimes: { morning: true, afternoon: true, evening: true, ...(savedSettings.reminderTimes || {}) } });
    } catch { setNotifications([]); }
    setNotificationsOwnerId(userId);
    setNotificationsReady(true);
    setProfileName(session.user.user_metadata?.display_name || "");
    supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle()
      .then(({ data: profile }) => {
        if (profile?.display_name) setProfileName(profile.display_name);
      });
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session?.user?.id || !notificationsReady || notificationsOwnerId !== session.user.id || !latestRelease || !Capacitor.isNativePlatform()) return;
    const latestVersion = latestRelease.tag_name.replace(/^v/, "");
    if (!isNewerVersion(latestVersion, appPackage.version)) {
      const currentUserId = session.user.id;
      const cleaned = notifications.filter(item => item.category !== "update" && !String(item.id || "").startsWith("update-"));
      if (cleaned.length !== notifications.length) {
        setNotifications(cleaned);
        localStorage.setItem(`fitvidapro-notifications-${currentUserId}`, JSON.stringify(cleaned));
      }
      localStorage.removeItem(`fitvidapro-last-update-notified-${currentUserId}`);
      return;
    }
    if (!notificationSettings.enabled || !notificationSettings.updates) return;
    const noticeId = `update-${latestVersion}`;
    const apkAsset = latestRelease?.assets?.find(asset => asset.name === "FitVidaPro.apk");
    if (!apkAsset?.browser_download_url) return;
    const downloadUrl = "https://is.gd/appfitvidapro";
    const lastNotified = localStorage.getItem(`fitvidapro-last-update-notified-${session.user.id}`);
    const existingNotice = notifications.find(item => item.id === noticeId);
    if (existingNotice) {
      const corrected = notifications.map(item => item.id === noticeId ? {
        ...item,
        title: "Atualização disponível",
        body: `Olá, ${(profileName || session.user.user_metadata?.display_name || "usuário").trim().split(/\s+/)[0]}! A versão ${latestVersion} do FitVidaPro já está disponível. Toque no botão abaixo para baixar a atualização.`,
        url: downloadUrl,
        downloadUrl
      } : item);
      if (JSON.stringify(corrected) !== JSON.stringify(notifications)) {
        setNotifications(corrected);
        localStorage.setItem(`fitvidapro-notifications-${session.user.id}`, JSON.stringify(corrected));
      }
      return;
    }
    if (lastNotified === latestVersion) return;
    const next = [{
      id: noticeId,
      title: "Atualização disponível",
      body: `Olá, ${(profileName || session.user.user_metadata?.display_name || "usuário").trim().split(/\s+/)[0]}! A versão ${latestVersion} do FitVidaPro já está disponível. Toque no botão abaixo para baixar a atualização.`,
      category: "update",
      url: downloadUrl,
      downloadUrl,
      version: latestVersion,
      createdAt: new Date().toISOString(),
      read: false
    }, ...notifications];
    localStorage.setItem(`fitvidapro-last-update-notified-${session.user.id}`, latestVersion);
    setNotifications(next);
    localStorage.setItem(`fitvidapro-notifications-${session.user.id}`, JSON.stringify(next));
  }, [session?.user?.id, notificationsReady, notificationsOwnerId, latestRelease, notificationSettings.enabled, notificationSettings.updates, notifications]);


  async function scheduleWaterReminders(settings = notificationSettings) {
    if (!Capacitor.isNativePlatform()) return;
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== "granted") return;
    if (Capacitor.getPlatform() === "android") {
      await LocalNotifications.createChannel({
        id: "water-reminders",
        name: "Lembretes de hidratação",
        description: "Lembretes diários para beber água",
        importance: 4,
        visibility: 1,
        vibration: true
      });
    }
    await LocalNotifications.cancel({ notifications: [800, 1400, 1900].map(id => ({ id })) });
    if (!settings.enabled || !settings.water) return;
    const reminders = [
      { id: 800, enabled: settings.reminderTimes?.morning !== false, title: "Hora de beber água! 💧", body: "Faça uma pausa para se hidratar. Registre sua água no FitVidaPro.", hour: 8 },
      { id: 1400, enabled: settings.reminderTimes?.afternoon !== false, title: "Vamos beber água? 💧", body: "Sua hidratação merece atenção. Beba água e atualize seu registro no FitVidaPro.", hour: 14 },
      { id: 1900, enabled: settings.reminderTimes?.evening !== false, title: "Feche o dia hidratado! 💧", body: "Lembre-se de beber água e registrar seu consumo no FitVidaPro.", hour: 19 }
    ].filter(item => item.enabled).map(({ id, title, body, hour }) => ({ id, title, body, channelId: "water-reminders", schedule: { on: { hour, minute: 0 }, allowWhileIdle: true } }));
    if (reminders.length) await LocalNotifications.schedule({ notifications: reminders });
  }

  async function requestNotificationPermission() {
    setWaterReminderMessage("");
    if (!Capacitor.isNativePlatform()) {
      setWaterReminderMessage("A autorização de notificações está disponível no aplicativo instalado no Android.");
      return;
    }
    try {
      const pushGranted = await OneSignal.Notifications.requestPermission(false);
      let localPermission = await LocalNotifications.checkPermissions();
      if (localPermission.display !== "granted") localPermission = await LocalNotifications.requestPermissions();
      const granted = Boolean(pushGranted) || localPermission.display === "granted";
      setWaterReminderMessage(granted
        ? "Permissão concedida! Você pode escolher abaixo quais avisos deseja receber."
        : "A permissão não foi concedida. Ative as notificações nas configurações do Android: Apps > FitVidaPro > Notificações.");
    } catch (error) {
      console.warn("Não foi possível solicitar permissão de notificações:", error);
      setWaterReminderMessage("Não foi possível solicitar a permissão. Verifique em Configurações do Android > Apps > FitVidaPro > Notificações.");
    }
  }

  async function enableWaterReminders() {
    setWaterReminderMessage("");
    if (!Capacitor.isNativePlatform()) {
      setWaterReminderMessage("Os lembretes programados funcionam no aplicativo instalado no Android.");
      return;
    }
    try {
      let permission = await LocalNotifications.checkPermissions();
      if (permission.display !== "granted") permission = await LocalNotifications.requestPermissions();
      if (permission.display !== "granted") {
        setWaterReminderMessage("Permita as notificações do FitVidaPro nas configurações do Android para receber os lembretes.");
        return;
      }
      const next = { ...notificationSettings, enabled: true, water: true };
      setNotificationSettings(next);
      localStorage.setItem(`fitvidapro-notification-settings-${session.user.id}`, JSON.stringify(next));
      await scheduleWaterReminders();
      const selectedTimes = [next.reminderTimes.morning ? "08:00" : null, next.reminderTimes.afternoon ? "14:00" : null, next.reminderTimes.evening ? "19:00" : null].filter(Boolean);
      setWaterReminderMessage(selectedTimes.length ? `Pronto! Lembretes programados: ${selectedTimes.join(", ")}.` : "Nenhum horário está selecionado. Marque ao menos um horário para receber lembretes.");
    } catch (error) {
      console.error("Falha ao programar lembretes de água:", error);
      setWaterReminderMessage("Não foi possível programar os lembretes. Verifique a permissão de notificações do Android.");
    }
  }

  async function changeWaterReminderTime(key, value) {
    const next = { ...notificationSettings, reminderTimes: { ...notificationSettings.reminderTimes, [key]: value } };
    setNotificationSettings(next);
    localStorage.setItem(`fitvidapro-notification-settings-${session.user.id}`, JSON.stringify(next));
    try { await scheduleWaterReminders(next); } catch (error) { console.warn("Não foi possível atualizar o horário de hidratação:", error); }
  }

  function update(patch) {
    if (!session?.user) return;
    setData(current => {
      const next = { ...current, ...patch };
      localStorage.setItem(`fitvidapro-data-${session.user.id}`, JSON.stringify(next));
      return next;
    });
  }

  async function saveProfile(event) {
    event.preventDefault();
    setProfileMessage("");
    const { error } = await supabase.from("profiles").upsert({
      id: session.user.id,
      display_name: profileName.trim()
    });
    setProfileMessage(error ? "Não foi possível salvar o nome: " + error.message : "Nome do perfil salvo.");
  }

  function saveNotifications(next) {
    setNotifications(next);
    localStorage.setItem(`fitvidapro-notifications-${session.user.id}`, JSON.stringify(next));
  }

  function markAllRead() {
    saveNotifications(notifications.map(item => ({ ...item, read: true })));
  }

  function clearNotifications() { saveNotifications([]); }

  async function changeNotificationSetting(key, value) {
    const next = { ...notificationSettings, [key]: value };
    setNotificationSettings(next);
    localStorage.setItem(`fitvidapro-notification-settings-${session.user.id}`, JSON.stringify(next));
    if (key === "water" || key === "enabled") {
      if (!next.enabled || !next.water) {
        try { await LocalNotifications.cancel({ notifications: [800, 1400, 1900].map(id => ({ id })) }); } catch (error) { console.warn("Não foi possível cancelar lembretes de água:", error); }
      } else {
        try { await scheduleWaterReminders(); } catch (error) { console.warn("Não foi possível atualizar lembretes de água:", error); }
      }
    }
  }

  useEffect(() => {
    if (!session?.user?.id || !notificationsReady || notificationsOwnerId !== session.user.id || !Capacitor.isNativePlatform()) return;
    if (!notificationSettings.enabled || !notificationSettings.water) {
      LocalNotifications.cancel({ notifications: [800, 1400, 1900].map(id => ({ id })) }).catch(() => {});
      return;
    }
    LocalNotifications.checkPermissions().then(permission => {
      if (permission.display === "granted") return scheduleWaterReminders();
    }).catch(error => console.warn("Não foi possível verificar permissão dos lembretes:", error));
  }, [session?.user?.id, notificationsReady, notificationsOwnerId, notificationSettings.enabled, notificationSettings.water, notificationSettings.reminderTimes]);
  // Após cada troca, leva o início da seção selecionada para a área visível.
  // scrollIntoView + scroll-margin-top considera o cabeçalho sticky e a área segura do Android.
  useLayoutEffect(() => {
    if (!session?.user?.id) return undefined;
    let firstFrame = 0;
    let secondFrame = 0;
    firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        const selector = active === "inicio"
          ? ".content .welcome"
          : active === "perfil"
            ? ".content .module-placeholder"
            : ".content .health-module";
        const target = document.querySelector(selector);
        if (!target) return;
        target.scrollIntoView({ behavior: "smooth", block: "start", inline: "nearest" });
      });
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    };
  }, [active, session?.user?.id]);

  function navigateToSection(sectionId) {
    setActive(sectionId);
    setNotificationsOpen(false);
    setFloatingMenuOpen(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setActive("inicio");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (authLoading) return <main className="auth-page"><p className="auth-loading">Carregando sua conta FitVidaPro...</p></main>;
  if (!session) return <AuthScreen />;

  const waterPercent = Math.min(100, Math.round((data.water / 2000) * 100));

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="app-header-branding">
          <img className="app-header-logo" src="./fitvidapro-logo-final.png" alt="Logomarca FitVidaPro" />
          <img className="app-header-categories" src="./fitvidapro-categorias.png" alt="Atividade Física, Nutrição, Saúde, Evolução e Bem-estar" />
        </div>
        <div className="header-actions">
          <button className="notification-bell" onClick={() => setNotificationsOpen(value => !value)} aria-label="Notificações" title="Notificações">🔔{notifications.some(item => !item.read) && <i />}</button>
          <button className="profile-button" onClick={signOut} aria-label="Sair da conta" title="Sair da conta">Sair</button>
        </div>
      </header>

      <nav className="top-nav" aria-label="Navegação principal">
        {sections.map(item => <button key={item.id} className={active === item.id ? "nav-item active" : "nav-item"} onClick={() => navigateToSection(item.id)}><span>{item.icon}</span><small>{item.label}</small></button>)}
      </nav>

      {floatingMenuOpen && <div className="floating-menu-backdrop" onClick={() => setFloatingMenuOpen(false)} aria-hidden="true" />}
      <div className="floating-menu" aria-label="Menu flutuante">
        {floatingMenuOpen && <div className="floating-menu-panel" onClick={event => event.stopPropagation()}>
          <div className="floating-menu-heading"><span>ACESSO RÁPIDO</span><small>FitVidaPro</small></div>
          {sections.map(item => <button key={item.id} className={active === item.id ? "floating-menu-item active" : "floating-menu-item"} onClick={() => navigateToSection(item.id)}><span>{item.icon}</span>{item.label}</button>)}
        </div>}
        <button className={floatingMenuOpen ? "floating-menu-toggle open" : "floating-menu-toggle"} type="button" onClick={() => setFloatingMenuOpen(value => !value)} aria-label={floatingMenuOpen ? "Fechar menu flutuante" : "Abrir menu flutuante"} aria-expanded={floatingMenuOpen} title={floatingMenuOpen ? "Fechar menu" : "Abrir menu"}>
          {floatingMenuOpen ? "×" : "☰"}
        </button>
      </div>

      {notificationsOpen && <div className="notification-backdrop" onClick={() => setNotificationsOpen(false)}>
        <section className="notification-panel" onClick={event => event.stopPropagation()} aria-label="Central de notificações">
          <div className="notification-heading"><div><span className="eyebrow">FITVIDAPRO</span><h2>Notificações</h2></div><button onClick={() => setNotificationsOpen(false)} aria-label="Fechar">×</button></div>
          <div className="notification-tools"><button onClick={markAllRead}>Marcar todas como lidas</button><button onClick={clearNotifications}>Limpar histórico</button></div>
          
          {notifications.length === 0 ? <p className="notification-empty">Você não tem notificações.</p> : <div className="notification-list">{notifications.map(item => <article className={item.read ? "notification-item read" : "notification-item"} key={item.id}><span className="notification-dot"/><div><strong>{item.title}</strong><p>{item.body}</p>{item.category === "update" && <div className="notification-update"><a href={item.downloadUrl || item.url} target="_blank" rel="noreferrer" download>Baixe aqui!!!</a></div>}</div></article>)}</div>}
          <p className="app-version">Versão instalada: {appPackage.version}</p>
        </section>
      </div>}
      
      <main className="content">
        {active === "inicio" && <>
          <section className="welcome">
  
            <span className="eyebrow">SEU ESPAÇO DE BEM-ESTAR</span>
            <h1 ref={welcomeHeadingRef} style={{ fontSize: `${welcomeFontSize}px`, whiteSpace: "nowrap", maxWidth: "100%", letterSpacing: "-0.035em" }}>Olá{profileName ? ", " + profileName.split(" ")[0] : ""}! Vamos começar?</h1>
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
              <button className="quick-card" onClick={() => navigateToSection("alimentacao")}><span className="quick-icon food">◉</span><strong>Alimentação</strong><small>Refeições e nutrientes</small><b>→</b></button>
              <button className="quick-card" onClick={() => navigateToSection("atividade")}><span className="quick-icon move">✳</span><strong>Atividade física</strong><small>Exercícios e movimento</small><b>→</b></button>
              <button className="quick-card" onClick={() => navigateToSection("evolucao")}><span className="quick-icon progress">↗</span><strong>Minha evolução</strong><small>Peso e medidas</small><b>→</b></button>
              <button className="quick-card" onClick={() => navigateToSection("habitos")}><span className="quick-icon habits">♡</span><strong>Hábitos e bem-estar</strong><small>Água, sono e objetivos</small><b>→</b></button>
            </div>
          </section>
          <p className="privacy-note">Sua conta está conectada. Seus registros são vinculados à sua conta e sincronizados pelo FitVidaPro.</p>
        </>}

        {active !== "inicio" && active !== "perfil" && <HealthWorkspace module={active} userId={session.user.id} />}
        {active === "perfil" && <section className="module-placeholder">
          <span className="eyebrow">FITVIDAPRO</span>
          <div className="module-symbol">○</div>
          <h1>Meu perfil</h1>
          <p>Gerencie seu nome, seus objetivos e os dados básicos da sua conta.</p>
          <section className="notification-preferences profile-notification-preferences">
            <h2>Preferências de notificações</h2>
            <p>Escolha quais avisos deseja receber no FitVidaPro.</p>
            <button className="water-reminder-button" type="button" onClick={requestNotificationPermission}>Permitir notificações no celular</button>
            {waterReminderMessage && <p className="water-reminder-message" role="status">{waterReminderMessage}</p>}
            <label><input type="checkbox" checked={notificationSettings.enabled} onChange={e => changeNotificationSetting("enabled", e.target.checked)}/> Ativar notificações</label>
            {[["water","Lembretes de água"],["meals","Alimentação"],["activity","Atividade física"],["sleep","Sono"],["updates","Novidades e atualizações"]].map(([key,label]) => <label key={key}><input type="checkbox" checked={notificationSettings[key]} disabled={!notificationSettings.enabled} onChange={e => changeNotificationSetting(key,e.target.checked)}/> {label}</label>)}
            <p className="water-reminder-schedule">Escolha os horários dos lembretes de hidratação:</p>
            <label><input type="checkbox" checked={notificationSettings.reminderTimes.morning} disabled={!notificationSettings.enabled || !notificationSettings.water} onChange={e => changeWaterReminderTime("morning", e.target.checked)} /> 08:00 — Manhã</label>
            <label><input type="checkbox" checked={notificationSettings.reminderTimes.afternoon} disabled={!notificationSettings.enabled || !notificationSettings.water} onChange={e => changeWaterReminderTime("afternoon", e.target.checked)} /> 14:00 — Tarde</label>
            <label><input type="checkbox" checked={notificationSettings.reminderTimes.evening} disabled={!notificationSettings.enabled || !notificationSettings.water} onChange={e => changeWaterReminderTime("evening", e.target.checked)} /> 19:00 — Noite</label>
            <button className="water-reminder-button" type="button" onClick={enableWaterReminders}>Programar lembretes de água</button>
          </section>
          <form className="profile-form" onSubmit={saveProfile}>
            <label>Nome de exibição<input value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Seu nome" /></label>
            <label>Objetivo pessoal<input placeholder="Ex.: melhorar minha saúde" value={data.goal} onChange={e => update({goal:e.target.value})}/></label>
            <label>Peso atual (kg)<input inputMode="decimal" placeholder="Ex.: 75,5" value={data.weight} onChange={e => update({weight:e.target.value})}/></label>
            <label>Calorias consumidas hoje<input inputMode="numeric" placeholder="Ex.: 1800" value={data.calories} onChange={e => update({calories:e.target.value})}/></label>
            <button className="back-button" type="submit">Salvar perfil</button>
            {profileMessage && <p>{profileMessage}</p>}
          </form>
          <button className="back-button" onClick={() => setActive("inicio")}>Voltar ao início</button>
        </section>}
        <SupportSection />
        <footer className="app-site-footer">
          <small className="app-version">Versão instalada: {appPackage.version}</small>
          <small>© 2026 FitVidaPro. Todos os direitos reservados.</small>
          <small>Informações educativas. O aplicativo não substitui orientação médica, nutricional ou de outros profissionais de saúde.</small>
          <small>Desenvolvido por Andrino Morales Botelho.</small>
        </footer>
      </main>


    </div>
  );
}
