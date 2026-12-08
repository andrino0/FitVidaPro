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
const dateLabel = value => {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-");
  return day && month ? day + "/" + month : "—";
};

function TrendChart({ title, unit, points, color, emptyText }) {
  const valid = points.filter(point => Number.isFinite(point.value));
  if (!valid.length) return <article className="trend-card"><div className="trend-title"><strong>{title}</strong><span>—</span></div><p className="trend-empty">{emptyText}</p></article>;
  const values = valid.map(point => point.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const spread = high - low || Math.max(Math.abs(high) * 0.08, 1);
  const min = low - spread * 0.18;
  const max = high + spread * 0.18;
  const coords = valid.map((point, index) => ({
    ...point,
    x: valid.length === 1 ? 160 : 16 + index * (288 / (valid.length - 1)),
    y: 92 - ((point.value - min) / (max - min)) * 72
  }));
  const line = coords.map(point => point.x + "," + point.y).join(" ");
  const latest = valid[valid.length - 1];
  const first = valid[0];
  const change = latest.value - first.value;
  return <article className="trend-card">
    <div className="trend-title"><strong>{title}</strong><span>{fmt(latest.value)} {unit}</span></div>
    <svg className="trend-chart" viewBox="0 0 320 116" role="img" aria-label={title + ": " + valid.map(point => dateLabel(point.date) + " " + fmt(point.value) + " " + unit).join(", ")}>
      <line x1="12" y1="100" x2="308" y2="100" stroke="#31516a" strokeWidth="1"/>
      <polyline points={line} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      {coords.map((point,index) => <circle key={point.id || index} cx={point.x} cy={point.y} r="4" fill={color} stroke="#0d2234" strokeWidth="2"><title>{dateLabel(point.date)}: {fmt(point.value)} {unit}</title></circle>)}
      <text x="12" y="113" fill="#8199aa" fontSize="9">{dateLabel(first.date)}</text>
      <text x="308" y="113" fill="#8199aa" fontSize="9" textAnchor="end">{dateLabel(latest.date)}</text>
    </svg>
    <small className="trend-change">{valid.length === 1 ? "Mais um registro para mostrar a tendência." : "Variação no período: " + (change > 0 ? "+" : "") + fmt(change) + " " + unit}</small>
  </article>;
}


export default function HealthWorkspace({ module, userId }) {
  const config = MODULES[module];
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ data: today() });
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [barcode, setBarcode] = useState("");
  const [barcodeBusy, setBarcodeBusy] = useState(false);
  const [goalForm, setGoalForm] = useState({ objetivo: "emagrecer", peso_inicial: "", peso_meta: "" });
  const [goalSaving, setGoalSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);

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

  const goalRecord = records.find(row => row.category === "evolucao" && row.payload?.registro_tipo === "meta");
  const goal = goalRecord?.payload || null;
  const latestMeasurement = records.find(row => row.category === "evolucao" && row.payload?.peso && row.payload?.registro_tipo !== "meta");
  const currentWeight = number(latestMeasurement?.payload?.peso);
  const measurementHistory = records
    .filter(row => row.category === "evolucao" && row.payload?.registro_tipo !== "meta" && (number(row.payload?.peso) > 0 || number(row.payload?.cintura) > 0))
    .map(row => ({ ...row, measurementDate: row.payload?.data || row.created_at?.slice(0, 10) }))
    .sort((a, b) => String(a.measurementDate).localeCompare(String(b.measurementDate)));
  const knownHeight = [...measurementHistory].reverse().find(row => number(row.payload?.altura) > 0)?.payload?.altura;
  const weightPoints = measurementHistory.filter(row => number(row.payload?.peso) > 0).map(row => ({ id: row.id, date: row.measurementDate, value: number(row.payload.peso) }));
  const waistPoints = measurementHistory.filter(row => number(row.payload?.cintura) > 0).map(row => ({ id: row.id, date: row.measurementDate, value: number(row.payload.cintura) }));
  const bmiPoints = measurementHistory.filter(row => number(row.payload?.peso) > 0 && number(row.payload?.altura || knownHeight) > 0).map(row => ({
    id: row.id,
    date: row.measurementDate,
    value: number(row.payload.peso) / Math.pow(number(row.payload.altura || knownHeight) / 100, 2)
  }));

  const goalTarget = number(goal?.peso_meta);
  const goalStart = number(goal?.peso_inicial);
  const goalProgress = goal && currentWeight && goalStart !== goalTarget
    ? Math.max(0, Math.min(100, Math.round((goal.objetivo === "ganhar" ? currentWeight - goalStart : goalStart - currentWeight) / (goal.objetivo === "ganhar" ? goalTarget - goalStart : goalStart - goalTarget) * 100)))
    : goal && currentWeight && goal.objetivo === "manter" && goalTarget > 0
      ? Math.max(0, 100 - Math.round(Math.abs(currentWeight - goalTarget) * 10))
      : 0;

  useEffect(() => {
    if (module !== "evolucao" || !goal) return;
    setGoalForm({ objetivo: goal.objetivo || "emagrecer", peso_inicial: String(goal.peso_inicial || ""), peso_meta: String(goal.peso_meta || "") });
  }, [module, goalRecord?.id]);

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
    const request = editingId
      ? supabase.from("health_records").update({ payload }).eq("id", editingId).eq("user_id", userId).eq("category", module)
      : supabase.from("health_records").insert({ user_id: userId, category: module, payload });
    const { data, error } = await request.select("id, category, payload, created_at").single();
    if (error) setMessage("Erro ao " + (editingId ? "atualizar" : "salvar") + " registro: " + error.message);
    else {
      setRecords(current => editingId ? current.map(row => row.id === editingId ? data : row) : [data, ...current]);
      setForm({ data: today() });
      setEditingId(null);
      setMessage(editingId ? "Registro atualizado com sucesso." : "Registro salvo e sincronizado na sua conta.");
    }
    setSaving(false);
  }

  function startEditing(row) {
    setEditingId(row.id);
    const values = { data: today(), ...(row.payload || {}) };
    setForm(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value == null ? "" : String(value)])));
    setMessage("Editando registro. Altere os campos e toque em Salvar alterações.");
    document.querySelector(".health-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEditing() {
    setEditingId(null);
    setForm({ data: today() });
    setMessage("Edição cancelada. Nenhum dado foi alterado.");
  }

  async function saveGoal(event) {
    event.preventDefault();
    const start = number(goalForm.peso_inicial);
    const target = number(goalForm.peso_meta);
    if (start <= 0 || target <= 0) {
      setMessage("Informe seu peso inicial e seu peso desejado para salvar a meta.");
      return;
    }
    if (goalForm.objetivo === "emagrecer" && target >= start) {
      setMessage("Para emagrecer, o peso desejado precisa ser menor que o peso inicial.");
      return;
    }
    if (goalForm.objetivo === "ganhar" && target <= start) {
      setMessage("Para ganhar massa, informe um peso desejado maior que o peso inicial.");
      return;
    }
    setGoalSaving(true);
    setMessage("");
    const payload = { registro_tipo: "meta", objetivo: goalForm.objetivo, peso_inicial: String(start), peso_meta: String(target), data: today() };
    const { data, error } = await supabase.from("health_records")
      .update({ payload }).eq("id", goalRecord?.id).eq("user_id", userId).eq("category", "evolucao")
      .select("id, category, payload, created_at").single();
    if (error) setMessage("Não foi possível salvar sua meta: " + error.message);
    else {
      setRecords(current => current.some(row => row.id === data.id) ? current.map(row => row.id === data.id ? data : row) : [data, ...current]);
      setMessage("Sua meta pessoal foi atualizada e ficará disponível nos próximos acessos.");
    }
    setGoalSaving(false);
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
          ].join("\r\n");
          const file = new File(["\uFEFF" + csv], "fitvidapro-registros.csv", { type: "text/csv;charset=utf-8" });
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

    {module === "evolucao" && <section className="evolution-dashboard">
      <div className="evolution-dashboard-heading"><span className="eyebrow">ACOMPANHAMENTO VISUAL</span><h2>Sua evolução em gráficos</h2><p>Os gráficos são montados com as medições já salvas na sua conta.</p></div>
      <div className="evolution-summary">
        <article><small>Último peso</small><strong>{weightPoints.length ? fmt(weightPoints[weightPoints.length - 1].value) + " kg" : "—"}</strong></article>
        <article><small>Última cintura</small><strong>{waistPoints.length ? fmt(waistPoints[waistPoints.length - 1].value) + " cm" : "—"}</strong></article>
        <article><small>Último IMC</small><strong>{bmiPoints.length ? fmt(bmiPoints[bmiPoints.length - 1].value) : "—"}</strong></article>
      </div>
      <div className="trend-grid">
        <TrendChart title="Peso corporal" unit="kg" points={weightPoints} color="#b8ef3b" emptyText="Registre seu peso para iniciar este gráfico." />
        <TrendChart title="Medida da cintura" unit="cm" points={waistPoints} color="#11bfe9" emptyText="Informe a cintura em uma medição para acompanhar." />
        <TrendChart title="Índice de massa corporal (IMC)" unit="pontos" points={bmiPoints} color="#c39bff" emptyText="Informe peso e altura para calcular o IMC." />
      </div>
      <p className="evolution-footnote">O IMC é calculado com a altura informada nas medições (ou a última altura registrada). É um indicador geral, não um diagnóstico nem uma avaliação completa da saúde.</p>
    </section>}
    {module === "evolucao" && <section className="goal-card">
      <div className="goal-heading"><span className="eyebrow">SEU OBJETIVO PESSOAL</span><h2>Defina sua meta</h2><p>Escolha o que deseja alcançar. O FitVidaPro acompanhará seu progresso junto com suas medições.</p></div>
      <form className="goal-form" onSubmit={saveGoal}>
        <label>Meu objetivo<select value={goalForm.objetivo} onChange={e => setGoalForm(current => ({ ...current, objetivo: e.target.value }))}><option value="emagrecer">Emagrecer</option><option value="manter">Manter o peso</option><option value="ganhar">Ganhar peso / massa muscular</option></select></label>
        <div className="goal-fields"><label>Peso inicial (kg)<input type="number" min="1" step="0.1" value={goalForm.peso_inicial} onChange={e => setGoalForm(current => ({ ...current, peso_inicial: e.target.value }))} placeholder="Ex.: 90" required /></label><label>Peso desejado (kg)<input type="number" min="1" step="0.1" value={goalForm.peso_meta} onChange={e => setGoalForm(current => ({ ...current, peso_meta: e.target.value }))} placeholder="Ex.: 80" required /></label></div>
        <button className="health-submit" disabled={goalSaving}>{goalSaving ? "Salvando meta..." : goal ? "Atualizar minha meta" : "Salvar minha meta"}</button>
      </form>
      {goal && <div className="goal-progress"><div className="goal-progress-heading"><strong>{goal.objetivo === "emagrecer" ? "Meta de emagrecimento" : goal.objetivo === "ganhar" ? "Meta de ganho de peso" : "Meta de manutenção"}</strong><span>{currentWeight ? fmt(currentWeight) + " kg atual" : "Registre seu peso"}</span></div><div className="goal-track"><span style={{ width: `${goalProgress}%` }} /></div><div className="goal-progress-footer"><span>Início: {fmt(goalStart)} kg</span><strong>{goalProgress}%</strong><span>Meta: {fmt(goalTarget)} kg</span></div><small>{currentWeight ? "Progresso calculado com base na última medição salva." : "Salve sua primeira medição de peso para acompanhar o progresso."}</small></div>}
      <p className="goal-disclaimer">As metas são referências pessoais, não prescrições médicas. Escolha objetivos realistas e procure orientação profissional quando necessário.</p>
    </section>}
    <form className="health-form" onSubmit={save}>
      <div className="health-fields">
        {config.fields.map(([key, label, type, options]) => <label key={key}>{label}
          {type === "select" ? <select value={form[key] || options[0]} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))}>{options.map(option => <option key={option}>{option}</option>)}</select>
          : type === "textarea" ? <textarea value={form[key] || ""} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))} rows="3" />
          : <input type={type} step={type === "number" ? "any" : undefined} value={form[key] || ""} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))} required={["nome","peso","data"].includes(key)} /> }
        </label>)}
      </div>
      <label>Notas adicionais<textarea rows="3" value={form.observacoes || ""} onChange={e => setForm(current => ({ ...current, observacoes: e.target.value }))} placeholder={config.placeholder} /></label>
      <div className="health-form-actions"><button className="health-submit" disabled={saving}>{saving ? (editingId ? "Atualizando..." : "Salvando...") : (editingId ? "Salvar alterações" : "Salvar registro")}</button>{editingId && <button type="button" className="health-cancel-edit" onClick={cancelEditing}>Cancelar edição</button>}</div>
    </form>
    {message && <p className="health-message" role="status">{message}</p>}
    <div className="health-history-heading"><h2>Histórico</h2><span>{records.length} registros</span></div>
    {busy ? <p>Carregando seus dados...</p> : records.length === 0 ? <p className="health-empty">Seus registros aparecerão aqui depois que você salvar o primeiro.</p> :
      <div className="health-records">{records.map(row => <article key={row.id}>
        <div><strong>{row.payload?.registro_tipo === "meta" ? "Meta pessoal" : row.payload?.nome || row.payload?.tipo || (row.payload?.peso ? row.payload.peso + " kg" : "Registro")}</strong>
          <small>{row.payload?.data || new Date(row.created_at).toLocaleDateString("pt-BR")} · {Object.entries(row.payload || {}).filter(([key,value]) => !["nome","tipo","data","observacoes"].includes(key) && value !== "").slice(0,5).map(([key,value]) => key + ": " + value).join(" · ")}</small>
          {row.payload?.observacoes && <p>{row.payload.observacoes}</p>}</div>
        <div className="health-record-actions">
          {row.payload?.registro_tipo !== "meta" && <button type="button" className="health-edit-button" onClick={() => startEditing(row)} aria-label="Editar registro">Editar</button>}
          <button type="button" className="health-delete-button" onClick={() => {
            if (window.confirm("Tem certeza de que deseja excluir este registro? Essa ação não poderá ser desfeita.")) remove(row.id);
          }} aria-label="Excluir registro">Excluir</button>
        </div>
      </article>)}</div>}
    {module === "alimentacao" && <p className="health-note">Receitas e planejamento podem ser salvos escolhendo essas opções em “Tipo de registro”. As informações nutricionais variam conforme a porção e o produto.</p>}
  </section>;
}
