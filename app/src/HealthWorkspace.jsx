import React, { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "fitvidapro-local-records-v1";
const MODULES = {
  alimentacao: { title: "Alimentação completa", intro: "Registre refeições, nutrientes, receitas e planejamento alimentar.", fields: [["tipo","Tipo de registro","select",["Café da manhã","Almoço","Jantar","Lanche","Receita","Planejamento"]],["nome","Alimento ou refeição","text"],["porcao","Porção / quantidade","text"],["calorias","Calorias (kcal)","number"],["proteina","Proteínas (g)","number"],["carboidrato","Carboidratos (g)","number"],["gordura","Gorduras (g)","number"],["fibra","Fibras (g)","number"],["data","Data","date"]], placeholder: "Ex.: arroz, feijão e frango" },
  atividade: { title: "Atividades e treinos", intro: "Registre exercícios, treinos de academia e atividades do dia.", fields: [["tipo","Atividade","select",["Musculação","Caminhada","Corrida","Bicicleta","Natação","Esporte","Alongamento","Outro"]],["nome","Exercício ou treino","text"],["duracao","Duração (minutos)","number"],["distancia","Distância (km)","number"],["calorias","Calorias estimadas","number"],["series","Séries","number"],["repeticoes","Repetições","number"],["carga","Carga (kg)","number"],["data","Data","date"]], placeholder: "Ex.: treino de pernas" },
  evolucao: { title: "Peso e medidas corporais", intro: "Acompanhe seu histórico, medidas, IMC e evolução ao longo do tempo.", fields: [["peso","Peso (kg)","number"],["altura","Altura (cm)","number"],["cintura","Cintura (cm)","number"],["abdomen","Abdômen (cm)","number"],["quadril","Quadril (cm)","number"],["braco","Braço (cm)","number"],["coxa","Coxa (cm)","number"],["gordura","Gordura corporal (%)","number"],["data","Data da medição","date"]], placeholder: "Observações da medição" },
  habitos: { title: "Água, sono e hábitos", intro: "Cuide da hidratação, descanso, rotina e jejum com registros simples.", fields: [["tipo","O que deseja registrar?","select",["Água","Sono","Hábito","Jejum iniciado","Jejum encerrado","Humor"]],["valor","Quantidade / duração / valor","text"],["nome","Descrição","text"],["data","Data","date"],["observacoes","Observações","textarea"]], placeholder: "Ex.: caminhar 20 minutos" }
};
const today = () => { const d = new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); };
const readRecords = () => { try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; } };
const saveRecords = rows => localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
const csvCell = value => '"' + String(value ?? "").replaceAll('"','""') + '"';
const number = value => Number(value || 0);
const fmt = value => number(value).toLocaleString("pt-BR",{maximumFractionDigits:1});
const makeId = () => globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(16).slice(2);

export default function HealthWorkspace({ module }) {
  const config = MODULES[module];
  const [allRecords,setAllRecords] = useState(readRecords);
  const [form,setForm] = useState({data:today()});
  const [saving,setSaving] = useState(false);
  const [message,setMessage] = useState("");
  const [barcode,setBarcode] = useState("");
  const [barcodeBusy,setBarcodeBusy] = useState(false);
  const records = useMemo(() => module === "relatorios" ? allRecords : allRecords.filter(row => row.category === module).sort((a,b) => b.created_at.localeCompare(a.created_at)),[allRecords,module]);
  useEffect(() => { setForm({data:today()}); setMessage(""); setAllRecords(readRecords()); },[module]);
  const mealsToday = allRecords.filter(row => row.category === "alimentacao" && (row.payload?.data || row.created_at?.slice(0,10)) === today());
  const totals = { calories: mealsToday.reduce((s,r)=>s+number(r.payload?.calorias),0), protein: mealsToday.reduce((s,r)=>s+number(r.payload?.proteina),0) };
  function save(event) {
    event.preventDefault(); setSaving(true); setMessage("");
    const payload = {...form};
    if (["alimentacao","atividade","habitos"].includes(module)) payload.tipo = payload.tipo || config.fields.find(f=>f[0]==="tipo")?.[3]?.[0];
    Object.keys(payload).forEach(key=>{if(payload[key]==="") delete payload[key];});
    const row = {id:makeId(),category:module,payload,created_at:new Date().toISOString()};
    const next = [row,...allRecords]; saveRecords(next); setAllRecords(next); setForm({data:today()}); setMessage("Registro salvo neste aparelho."); setSaving(false);
  }
  function remove(id) { const next=allRecords.filter(row=>row.id!==id); saveRecords(next); setAllRecords(next); setMessage("Registro excluído deste aparelho."); }
  async function lookupBarcode(event) {
    event.preventDefault(); if(!barcode.trim()) return; setBarcodeBusy(true); setMessage("");
    try {
      const response=await fetch("https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(barcode.trim())+".json");
      const result=await response.json(); if(result.status!==1 || !result.product) throw new Error("Produto não encontrado. Você pode cadastrá-lo manualmente.");
      const p=result.product,n=p.nutriments||{};
      setForm(current=>({...current,nome:p.product_name_pt||p.product_name||"Produto consultado",porcao:p.serving_size||"100 g",calorias:String(Math.round(n["energy-kcal_100g"]||n["energy-kcal_value"]||0)),proteina:String(n.proteins_100g||""),carboidrato:String(n.carbohydrates_100g||""),gordura:String(n.fat_100g||""),fibra:String(n.fiber_100g||"")}));
      setMessage("Produto encontrado. Confira os dados antes de salvar.");
    } catch(error) { setMessage(error.message||"Falha ao consultar o código."); }
    setBarcodeBusy(false);
  }
  function exportCsv() {
    const rows=[["data","categoria","dados"],...allRecords.map(row=>[row.payload?.data||row.created_at?.slice(0,10)||"",row.category,JSON.stringify(row.payload||{})])];
    const blob=new Blob(["\uFEFF"+rows.map(row=>row.map(csvCell).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob),a=document.createElement("a"); a.href=url; a.download="fitvidapro-registros-"+today()+".csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function exportBackup() {
    const blob=new Blob([JSON.stringify({app:"FitVidaPro",format:1,exportedAt:new Date().toISOString(),records:allRecords},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a"); a.href=url; a.download="fitvidapro-backup-"+today()+".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function importBackup(event) {
    const file=event.target.files?.[0]; if(!file) return;
    const reader=new FileReader();
    reader.onload=()=>{ try { const parsed=JSON.parse(String(reader.result)); if(!Array.isArray(parsed.records)) throw new Error("Arquivo de backup inválido."); const merged=[...parsed.records.filter(row=>row && row.category && row.payload),...allRecords]; const unique=Array.from(new Map(merged.map(row=>[row.id||makeId(),row])).values()); saveRecords(unique); setAllRecords(unique); setMessage("Backup importado. Os registros foram adicionados sem apagar os atuais."); } catch(error) { setMessage(error.message||"Não foi possível importar o backup."); } event.target.value=""; };
    reader.readAsText(file);
  }
  if(module==="relatorios") return <section className="health-module">
    <span className="eyebrow">SEU HISTÓRICO LOCAL</span><h1>Relatórios e análises</h1>
    <p className="health-intro">Seus registros ficam armazenados neste aparelho. Exporte um backup regularmente para não perder seus dados.</p>
    <div className="health-stats"><article><small>Registros de alimentação</small><strong>{allRecords.filter(r=>r.category==="alimentacao").length}</strong></article><article><small>Calorias registradas hoje</small><strong>{fmt(totals.calories)} kcal</strong></article><article><small>Proteínas registradas hoje</small><strong>{fmt(totals.protein)} g</strong></article></div>
    <p><button className="health-secondary" onClick={exportCsv}>Exportar registros (CSV)</button></p>
    <p><button className="health-secondary" onClick={exportBackup}>Fazer backup completo (JSON)</button></p>
    <label className="health-secondary">Restaurar backup JSON <input type="file" accept="application/json,.json" onChange={importBackup}/></label>
    {message && <p className="health-message" role="status">{message}</p>}
    <p className="health-note">Total de registros neste aparelho: {allRecords.length}. O backup é importante ao trocar de celular ou reinstalar o aplicativo.</p>
    <div className="health-records">{allRecords.slice().sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,30).map(row=><article key={row.id}><div><strong>{row.payload?.nome||row.payload?.tipo||row.category}</strong><small>{row.payload?.data||new Date(row.created_at).toLocaleDateString("pt-BR")} · {row.category}</small></div><button onClick={()=>remove(row.id)} aria-label="Excluir registro">Excluir</button></article>)}</div>
  </section>;
  return <section className="health-module">
    <span className="eyebrow">FITVIDAPRO • GRATUITO</span><h1>{config.title}</h1><p className="health-intro">{config.intro}</p>
    {module==="alimentacao" && <form className="barcode-form" onSubmit={lookupBarcode}><label>Consultar alimento pelo código de barras</label><div><input value={barcode} onChange={e=>setBarcode(e.target.value)} inputMode="numeric" placeholder="Digite ou leia o código"/><button disabled={barcodeBusy}>{barcodeBusy?"Consultando...":"Consultar"}</button></div><small>Consulta opcional ao banco aberto Open Food Facts. Confira o rótulo.</small></form>}
    {module==="evolucao" && form.peso && form.altura && number(form.altura)>0 && <div className="bmi-card"><span>IMC estimado para esta medição</span><strong>{fmt(number(form.peso)/Math.pow(number(form.altura)/100,2))}</strong><small>O IMC é uma referência de triagem e não avalia sozinho a saúde individual.</small></div>}
    <form className="health-form" onSubmit={save}><div className="health-fields">{config.fields.map(([key,label,type,options])=><label key={key}>{label}{type==="select"?<select value={form[key]||options[0]} onChange={e=>setForm(current=>({...current,[key]:e.target.value}))}>{options.map(option=><option key={option}>{option}</option>)}</select>:type==="textarea"?<textarea value={form[key]||""} onChange={e=>setForm(current=>({...current,[key]:e.target.value}))} rows="3"/>:<input type={type} step={type==="number"?"any":undefined} value={form[key]||""} onChange={e=>setForm(current=>({...current,[key]:e.target.value}))} required={["nome","peso","data"].includes(key)}/>}</label>)}</div><label>Notas adicionais<textarea rows="3" value={form.observacoes||""} onChange={e=>setForm(current=>({...current,observacoes:e.target.value}))} placeholder={config.placeholder}/></label><button className="health-submit" disabled={saving}>{saving?"Salvando...":"Salvar registro"}</button></form>
    {message&&<p className="health-message" role="status">{message}</p>}
    <div className="health-history-heading"><h2>Histórico</h2><span>{records.length} registros</span></div>
    {records.length===0?<p className="health-empty">Seus registros aparecerão aqui depois que você salvar o primeiro.</p>:<div className="health-records">{records.map(row=><article key={row.id}><div><strong>{row.payload?.nome||row.payload?.tipo||(row.payload?.peso?row.payload.peso+" kg":"Registro")}</strong><small>{row.payload?.data||new Date(row.created_at).toLocaleDateString("pt-BR")} · {Object.entries(row.payload||{}).filter(([key,value])=>!["nome","tipo","data","observacoes"].includes(key)&&value!=="").slice(0,5).map(([key,value])=>key+": "+value).join(" · ")}</small>{row.payload?.observacoes&&<p>{row.payload.observacoes}</p>}</div><button onClick={()=>remove(row.id)} aria-label="Excluir registro">Excluir</button></article>)}</div>}
    {module==="alimentacao"&&<p className="health-note">Receitas e planejamento podem ser salvos escolhendo essas opções em “Tipo de registro”.</p>}
    <p className="health-note">Armazenamento local: os registros ficam neste aparelho e não são sincronizados na nuvem.</p>
  </section>;
}
