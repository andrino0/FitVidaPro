import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase.js";

const MODULES = {
  alimentacao: {
    title: "Alimentação completa",
    intro: "Registre refeições, nutrientes, receitas e planejamento alimentar.",
    fields: [
      ["tipo", "Tipo de registro", "select", ["Café da manhã", "Almoço", "Jantar", "Lanche", "Receita", "Planejamento"]],
      ["nome", "Alimento ou refeição", "text"],
      ["porcao", "Porção / quantidade", "text"],
      ["calorias", "Calorias (kcal)", "number"],
      ["proteina", "Proteínas (g)", "number"],
      ["carboidrato", "Carboidratos (g)", "number"],
      ["gordura", "Gorduras (g)", "number"],
      ["fibra", "Fibras (g)", "number"],
      ["data", "Data", "date"]
    ],
    placeholder: "Ex.: arroz, feijão e frango"
  },
  atividade: {
    title: "Atividades e treinos",
    intro: "Registre exercícios, treinos de academia e atividades do dia.",
    fields: [
      ["tipo", "Atividade", "select", ["Musculação", "Caminhada", "Corrida", "Bicicleta", "Natação", "Esporte", "Alongamento", "Outro"]],
      ["nome", "Exercício ou treino", "text"],
      ["duracao", "Duração (minutos)", "number"],
      ["distancia", "Distância (km)", "number"],
      ["calorias", "Calorias estimadas", "number"],
      ["series", "Séries", "number"],
      ["repeticoes", "Repetições", "number"],
      ["carga", "Carga (kg)", "number"],
      ["data", "Data", "date"]
    ],
    placeholder: "Ex.: treino de pernas"
  },
  evolucao: {
    title: "Peso e medidas corporais",
    intro: "Acompanhe seu histórico, medidas, IMC e evolução ao longo do tempo.",
    fields: [
      ["peso", "Peso (kg)", "number"],
      ["altura", "Altura (cm)", "number"],
      ["cintura", "Cintura (cm)", "number"],
      ["abdomen", "Abdômen (cm)", "number"],
      ["quadril", "Quadril (cm)", "number"],
      ["braco", "Braço (cm)", "number"],
      ["coxa", "Coxa (cm)", "number"],
      ["gordura", "Gordura corporal (%)", "number"],
      ["data", "Data da medição", "date"]
    ],
    placeholder: "Observações da medição"
  },
  habitos: {
    title: "Água, sono e hábitos",
    intro: "Cuide da hidratação, descanso, rotina e jejum com registros simples.",
    fields: [
      ["tipo", "O que deseja registrar?", "select", ["Água", "Sono", "Hábito", "Jejum iniciado", "Jejum encerrado", "Humor"]],
      ["valor", "Quantidade / duração / valor", "text"],
      ["nome", "Descrição", "text"],
      ["data", "Data", "date"],
      ["observacoes", "Observações", "textarea"]
    ],
    placeholder: "Ex.: caminhar 20 minutos"
  }
};

const today = () => new Date().toISOString().slice(0, 10);
const number = value => Number(value || 0);
const fmt = value => number(value).toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export default function HealthWorkspace({ module, userId }) {
  const config = MODULES[module];
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ data: today() });
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [barcode, setBarcode] = useState("");
  const [barcodeBusy, setBarcodeBusy] = useState(false);

  async function load() {
    setBusy(true);
    let query = supabase.from("health_records")
      .select("id, category, payload, created_at")
      .eq("user_id", userId);
    if (module !== "relatorios") query = query.eq("category", module);
    const { data, error } = await query.order("created_at", { ascending: false }).limit(500);
    if (error) setMessage("Não foi possível carregar os registros. Confira se a atualização do banco foi aplicada.");
    else setRecords(data || []);
    setBusy(false);
  }

  useEffect(() => {
    setForm({ data: today() });
    setMessage("");
    load();
  }, [module, userId]);

  const totals = useMemo(() => {
    const day = today();
    const todayRecords = records.filter(row => row.category === "alimentacao" && (row.payload?.data || row.created_at?.slice(0, 10)) === day);
    return {
      calories: todayRecords.reduce((sum, row) => sum + number(row.payload?.calorias), 0),
      protein: todayRecords.reduce((sum, row) => sum + number(row.payload?.proteina), 0),
      count: todayRecords.length
    };
  }, [records]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const payload = { ...form };
    if (module === "alimentacao" || module === "atividade" || module === "habitos") payload.tipo = payload.tipo || config.fields.find(field => field[0] === "tipo")?.[3]?.[0];
    Object.keys(payload).forEach(key => { if (payload[key] === "") delete payload[key]; });
    const { data, error } = await supabase.from("health_records")
      .insert({ user_id: userId, category: module, payload })
      .select("id, category, payload, created_at").single();
    if (error) setMessage("Erro ao salvar: " + error.message);
    else {
      setRecords(current => [data, ...current]);
      setForm({ data: today() });
      setMessage("Registro salvo e sincronizado na sua conta.");
    }
    setSaving(false);
  }

  async function remove(id) {
    const { error } = await supabase.from("health_records").delete().eq("id", id).eq("user_id", userId);
    if (error) setMessage("Não foi possível excluir: " + error.message);
    else setRecords(current => current.filter(row => row.id !== id));
  }

  async function lookupBarcode(event) {
    event.preventDefault();
    if (!barcode.trim()) return;
    setBarcodeBusy(true);
    setMessage("");
    try {
      const response = await fetch("https://world.openfoodfacts.org/api/v2/product/" + encodeURIComponent(barcode.trim()) + ".json");
      const result = await response.json();
      if (result.status !== 1 || !result.product) throw new Error("Produto não encontrado. Você pode cadastrá-lo manualmente.");
      const product = result.product;
      const n = product.nutriments || {};
      setForm(current => ({
        ...current,
        nome: product.product_name_pt || product.product_name || "Produto consultado",
        porcao: product.serving_size || "100 g",
        calorias: String(Math.round(n["energy-kcal_100g"] || n["energy-kcal_value"] || 0)),
        proteina: String(n.proteins_100g || ""),
        carboidrato: String(n.carbohydrates_100g || ""),
        gordura: String(n.fat_100g || ""),
        fibra: String(n.fiber_100g || "")
      }));
      setMessage("Produto encontrado. Confira a porção e os valores antes de salvar.");
    } catch (error) { setMessage(error.message || "Falha ao consultar o código."); }
    setBarcodeBusy(false);
  }

  if (module === "relatorios") {
    const meals = records.filter(row => row.category === "alimentacao");
    return <section className="health-module">
      <span className="eyebrow">SEU HISTÓRICO</span><h1>Relatórios e análises</h1>
      <p className="health-intro">Resumo dos registros disponíveis na sua conta. Os valores são estimativas e dependem dos dados informados.</p>
      <div className="health-stats">
        <article><small>Registros de alimentação</small><strong>{meals.length}</strong></article>
        <article><small>Calorias registradas hoje</small><strong>{fmt(totals.calories)} kcal</strong></article>
        <article><small>Proteínas registradas hoje</small><strong>{fmt(totals.protein)} g</strong></article>
      </div>
      <button className="health-secondary" onClick={async () => {
        try {
          const escapeCsv = value => '"' + String(value ?? "").replaceAll('"', '""') + '"';
          const csv = [
            ["data", "categoria", "dados"].map(escapeCsv).join(","),
            ...records.map(row => [
              row.payload?.data || row.created_at?.slice(0, 10),
              row.category,
              JSON.stringify(row.payload || {})
            ].map(escapeCsv).join(","))
          ].join("\\r\\n");
          const file = new File(["\\uFEFF" + csv], "fitvidapro-registros.csv", { type: "text/csv;charset=utf-8" });
          if (navigator.canShare?.({ files: [file] }) && navigator.share) {
            await navigator.share({ files: [file], title: "Relatório FitVidaPro", text: "Exportação dos meus registros de saúde." });
            setMessage("Arquivo preparado. Escolha onde salvar ou compartilhar o CSV.");
          } else {
            const url = URL.createObjectURL(file);
            const link = document.createElement("a");
            link.href = url;
            link.download = file.name;
            link.style.display = "none";
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 60000);
            setMessage("Exportação iniciada. Verifique a pasta Downloads do celular.");
          }
        } catch (error) {
          if (error?.name !== "AbortError") setMessage("Não foi possível exportar o CSV: " + (error?.message || "tente novamente."));
        }
      }}>Exportar registros desta área (CSV)</button>
      <p className="health-note">Os relatórios consolidados entre todas as áreas serão ampliados conforme os demais módulos forem sendo preenchidos.</p>
    </section>;
  }

  return <section className="health-module">
    <span className="eyebrow">FITVIDAPRO • GRATUITO</span>
    <h1>{config.title}</h1><p className="health-intro">{config.intro}</p>
    {module === "alimentacao" && <form className="barcode-form" onSubmit={lookupBarcode}>
      <label>Consultar alimento pelo código de barras</label>
      <div><input value={barcode} onChange={e => setBarcode(e.target.value)} inputMode="numeric" placeholder="Digite ou leia o código" /><button disabled={barcodeBusy}>{barcodeBusy ? "Consultando..." : "Consultar"}</button></div>
      <small>Consulta ao banco aberto Open Food Facts. Confira os dados do rótulo antes de registrar.</small>
    </form>}
    {module === "evolucao" && form.peso && form.altura && number(form.altura) > 0 && <div className="bmi-card"><span>IMC estimado para esta medição</span><strong>{fmt(number(form.peso) / Math.pow(number(form.altura) / 100, 2))}</strong><small>O IMC é uma referência de triagem e não avalia sozinho a saúde individual.</small></div>}
    <form className="health-form" onSubmit={save}>
      <div className="health-fields">
        {config.fields.map(([key, label, type, options]) => <label key={key}>{label}
          {type === "select" ? <select value={form[key] || options[0]} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))}>{options.map(option => <option key={option}>{option}</option>)}</select>
          : type === "textarea" ? <textarea value={form[key] || ""} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))} rows="3" />
          : <input type={type} step={type === "number" ? "any" : undefined} value={form[key] || ""} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))} required={["nome","peso","data"].includes(key)} /> }
        </label>)}
      </div>
      <label>Notas adicionais<textarea rows="3" value={form.observacoes || ""} onChange={e => setForm(current => ({ ...current, observacoes: e.target.value }))} placeholder={config.placeholder} /></label>
      <button className="health-submit" disabled={saving}>{saving ? "Salvando..." : "Salvar registro"}</button>
    </form>
    {message && <p className="health-message" role="status">{message}</p>}
    <div className="health-history-heading"><h2>Histórico</h2><span>{records.length} registros</span></div>
    {busy ? <p>Carregando seus dados...</p> : records.length === 0 ? <p className="health-empty">Seus registros aparecerão aqui depois que você salvar o primeiro.</p> :
      <div className="health-records">{records.map(row => <article key={row.id}>
        <div><strong>{row.payload?.nome || row.payload?.tipo || (row.payload?.peso ? row.payload.peso + " kg" : "Registro")}</strong>
          <small>{row.payload?.data || new Date(row.created_at).toLocaleDateString("pt-BR")} · {Object.entries(row.payload || {}).filter(([key,value]) => !["nome","tipo","data","observacoes"].includes(key) && value !== "").slice(0,5).map(([key,value]) => key + ": " + value).join(" · ")}</small>
          {row.payload?.observacoes && <p>{row.payload.observacoes}</p>}</div>
        <button onClick={() => remove(row.id)} aria-label="Excluir registro">Excluir</button>
      </article>)}</div>}
    {module === "alimentacao" && <p className="health-note">Receitas e planejamento podem ser salvos escolhendo essas opções em “Tipo de registro”. As informações nutricionais variam conforme a porção e o produto.</p>}
  </section>;
}
