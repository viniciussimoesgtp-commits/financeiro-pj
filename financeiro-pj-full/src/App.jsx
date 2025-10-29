
import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Download, Upload, Filter, PieChart, Settings, Wallet, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const todayISO = () => new Date().toISOString().slice(0, 10);
const monthKey = (d) => `${new Date(d).getFullYear()}-${String(new Date(d).getMonth() + 1).padStart(2, "0")}`;
const uid = () => Math.random().toString(36).slice(2, 10);
const STORAGE_KEY = "financeiroPJ_v1";
const loadState = () => { try { const raw = localStorage.getItem(STORAGE_KEY); return raw? JSON.parse(raw): null; } catch { return null; } };
const saveState = (s) => localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
const defaultCategories = { receita: ["Serviços – Tráfego Pago","Consultorias","Infoprodutos","Outras Receitas"], despesa: ["Verba de Anúncios","Assinaturas (Asaas, Hostinger, etc.)","Impostos (DAS/ISS/PGFN)","Operacional (Aluguel/Internet/Energia)","Pessoal (Pró‑labore/Retiradas)","Equipamentos/Softwares","Transporte/Combustível","Taxas de Plataforma (Hotmart/KeedPay)","Outras Despesas"]};
const defaultAlloc = [{id:"impostos",nome:"Impostos",percent:8},{id:"pro_labore",nome:"Pró‑labore",percent:25},{id:"despesas",nome:"Despesas Fixas",percent:40},{id:"reinvest",nome:"Reinvestimento",percent:27}];
const defaultState = { contas:[{id:"pj",nome:"Conta PJ (CNPJ)",tipo:"pj"},{id:"pf",nome:"Conta Pessoal",tipo:"pf"}], categorias: defaultCategories, meios:["Pix","Boleto","Cartão","Transferência","Dinheiro"], projetos:["JR Reparação","Point do Sushi","Lia Psicóloga"], lancamentos:[], alocacoes: defaultAlloc };
export default function App(){
  const [state,setState]=useState(()=>loadState()||defaultState);
  useEffect(()=>saveState(state),[state]);
  const [tab,setTab]=useState("lancar"); const [filtroMes,setFiltroMes]=useState(monthKey(new Date())); const [q,setQ]=useState("");
  const lancamentosDoMes = useMemo(()=>state.lancamentos.filter(l=>monthKey(l.data)===filtroMes),[state.lancamentos,filtroMes]);
  const totais=useMemo(()=>{const receita=lancamentosDoMes.filter(l=>l.tipo==="receita").reduce((a,b)=>a+b.valor,0); const despesa=lancamentosDoMes.filter(l=>l.tipo==="despesa").reduce((a,b)=>a+b.valor,0); return {receita,despesa,lucro:receita-despesa,margem: receita? ((receita-despesa)/receita)*100:0}},[lancamentosDoMes]);
  const resumoCategorias=useMemo(()=>{const m={}; for(const l of lancamentosDoMes){const k=`${l.tipo}:${l.categoria}`; m[k]=(m[k]||0)+l.valor;} return Object.entries(m).map(([k,v])=>{const [tipo,categoria]=k.split(":"); return {tipo,categoria,valor:v}}).sort((a,b)=>b.valor-a.valor)},[lancamentosDoMes]);
  const resumoProjetos=useMemo(()=>{const map=new Map(); for(const l of lancamentosDoMes){const p=l.projeto||"(Sem projeto)"; if(!map.has(p)) map.set(p,{projeto:p,receita:0,despesa:0}); const r=map.get(p); if(l.tipo==="receita") r.receita+=l.valor; else r.despesa+=l.valor;} return Array.from(map.values()).map(r=>({...r,lucro:r.receita-r.despesa,margem:r.receita?((r.receita-r.despesa)/r.receita)*100:0,roi:r.despesa?((r.receita-r.despesa)/r.despesa)*100:0})).sort((a,b)=>b.receita-a.receita)},[lancamentosDoMes]);
  const filtrados=useMemo(()=>{const t=q.trim().toLowerCase(); if(!t) return lancamentosDoMes; return lancamentosDoMes.filter(l=>[l.descricao,l.categoria,l.contraparte,l.conta,l.meio,l.projeto].some(f=>(f||"").toLowerCase().includes(t)))},[q,lancamentosDoMes]);
  const handleImport=e=>{const file=e.target.files?.[0]; if(!file) return; const r=new FileReader(); r.onload=()=>{try{const data=JSON.parse(r.result); setState(data); alert("Importado com sucesso!")}catch{alert("Arquivo inválido.")}}; r.readAsText(file)};
  const exportJSON=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=`financeiroPJ_${filtroMes}.json`; a.click(); URL.revokeObjectURL(url)};
  return (<div><header className="border"><div className="container" style={{display:"flex",alignItems:"center",gap:"12px",padding:"12px 16px"}}><Wallet size={22}/><h1 style={{fontSize:"18px",fontWeight:600}}>Financeiro PJ – Controle Simples</h1><div className="tabs" style={{marginLeft:"auto",display:"flex",gap:"8px"}}><button onClick={()=>setTab("lancar")} className={tab==="lancar"?"active":""}>Lançar</button><button onClick={()=>setTab("fluxo")} className={tab==="fluxo"?"active":""}>Fluxo</button><button onClick={()=>setTab("projetos")} className={tab==="projetos"?"active":""}>Projetos</button><button onClick={()=>setTab("relatorios")} className={tab==="relatorios"?"active":""}>Relatórios</button><button onClick={()=>setTab("config")} className={tab==="config"?"active":""}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><Settings size={16}/>Config</span></button></div></div></header>
  <main className="container">
    <ResumoMes filtroMes={filtroMes} setFiltroMes={setFiltroMes} totais={totais} alocacoes={state.alocacoes} />
    {tab==="lancar" && (<section style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"16px"}}>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px",display:"flex",alignItems:"center",gap:"8px"}}><Plus size={16}/>Novo lançamento</h3>
        <FormLancamento state={state} onAdd={(l)=>setState(s=>({...s,lancamentos:[l,...s.lancamentos]}))} />
      </Card>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px",display:"flex",alignItems:"center",gap:"8px"}}><Filter size={16}/>Busca rápida</h3>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Pesquisar..." style={{width:"100%",marginBottom:"8px"}} />
        <ListaLancamentos items={filtrados} onDelete={(id)=>setState(s=>({...s,lancamentos:s.lancamentos.filter(x=>x.id!==id)}))} />
      </Card>
    </section>)}
    {tab==="fluxo" && (<section style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:"16px",marginTop:"16px"}}>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px",display:"flex",alignItems:"center",gap:"8px"}}><PieChart size={16}/>Por categoria ({filtroMes})</h3><TabelaCategorias rows={resumoCategorias} /></Card>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px"}}>Sugestão de Alocação (Profit First)</h3><Alocacao totais={totais} alocacoes={state.alocacoes} /></Card>
    </section>)}
    {tab==="projetos" && (<section style={{marginTop:"16px"}}><Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px"}}>Visão por Projeto/Cliente ({filtroMes})</h3><TabelaProjetos rows={resumoProjetos} /></Card></section>)}
    {tab==="relatorios" && (<section style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"16px",marginTop:"16px"}}>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px"}}>Exportar / Importar</h3><div style={{display:"flex",gap:"8px"}}><button onClick={exportJSON}><Download size={16}/> Exportar JSON</button><label><span style={{marginRight:8}}><Upload size={16}/></span> <input type="file" accept="application/json" onChange={handleImport}/></label></div></Card>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px"}}>Resumo Rápido</h3><ul className="text-sm" style={{listStyle:"none",padding:0,margin:0}}><li>Entradas (mês): <b>{BRL.format(totais.receita)}</b></li><li>Saídas (mês): <b>{BRL.format(totais.despesa)}</b></li><li>Lucro (mês): <b style={{color: totais.lucro>=0?"#34d399":"#f87171"}}>{BRL.format(totais.lucro)}</b></li><li>Margem: <b>{totais.margem.toFixed(1)}%</b></li></ul></Card>
    </section>)}
    {tab==="config" && (<section style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"16px",marginTop:"16px"}}>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px"}}>Contas</h3><ListaSimples items={state.contas} fields={[{key:"nome",label:"Nome"},{key:"tipo",label:"Tipo"}]} onAdd={()=>setState(s=>({...s,contas:[...s.contas,{id:uid(),nome:"Nova Conta",tipo:"pj"}]}))} onChange={(i,key,value)=>setState(s=>({...s,contas:s.contas.map((c,idx)=>(idx===i?{...c,[key]:value}:c))}))} onDelete={(i)=>setState(s=>({...s,contas:s.contas.filter((_,idx)=>idx!==i)}))} /></Card>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px"}}>Categorias</h3><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"12px"}}><div><h4 className="text-sm font-semibold" style={{margin:"6px 0"}}>Receita</h4><EditorLista items={state.categorias.receita} onChange={(items)=>setState(s=>({...s,categorias:{...s.categorias,receita:items}}))} /></div><div><h4 className="text-sm font-semibold" style={{margin:"6px 0"}}>Despesa</h4><EditorLista items={state.categorias.despesa} onChange={(items)=>setState(s=>({...s,categorias:{...s.categorias,despesa:items}}))} /></div></div></Card>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px"}}>Meios de pagamento</h3><EditorLista items={state.meios} onChange={(items)=>setState(s=>({...s,meios:items}))} /></Card>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px"}}>Projetos/Clientes</h3><EditorLista items={state.projetos||[]} onChange={(items)=>setState(s=>({...s,projetos:items}))} /></Card>
      <Card><h3 className="text-sm font-semibold" style={{marginBottom:"10px"}}>Alocações (Profit First)</h3><AlocacoesEditor alocacoes={state.alocacoes} onChange={(alocacoes)=>setState(s=>({...s,alocacoes}))} /></Card>
    </section>)}
  </main>
  <footer className="container" style={{opacity:.7,fontSize:".85rem",padding:"24px 16px"}}>Dica: instale como App (PWA) via menu do navegador no celular. Dados ficam apenas no seu dispositivo (localStorage). Faça exportações periódicas para backup.</footer></div>)
}
function ResumoMes({ filtroMes, setFiltroMes, totais }){
  const options = React.useMemo(()=>{const arr=[]; const base=new Date(); for(let i=10;i>=-1;i--){const d=new Date(base.getFullYear(), base.getMonth()-i, 1); const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; const label=d.toLocaleDateString("pt-BR",{month:"long",year:"numeric"}); arr.push({key,label})} return arr},[]);
  return (<section style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:"12px",marginTop:"12px"}}>
    <div style={{gridColumn:"1 / -1", display:"flex", gap:"8px", alignItems:"center"}}><select value={filtroMes} onChange={e=>setFiltroMes(e.target.value)}>{options.map(o=><option key={o.key} value={o.key}>{o.label}</option>)}</select></div>
    <KPICard icon={<ArrowDownCircle size={18}/>} title="Entradas" value={BRL.format(totais.receita)} />
    <KPICard icon={<ArrowUpCircle size={18}/>} title="Saídas" value={BRL.format(totais.despesa)} />
    <KPICard icon={<Wallet size={18}/>} title="Lucro" value={BRL.format(totais.lucro)} highlight={totais.lucro>=0?'positive':'negative'} />
    <KPICard icon={<PieChart size={18}/>} title="Margem" value={`${totais.margem.toFixed(1)}%`} />
  </section>)
}
function KPICard({icon,title,value,highlight}){return (<motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="rounded-2xl p-4 border" style={{background:highlight==='positive'?'rgba(34,197,94,.1)': highlight==='negative'?'rgba(239,68,68,.1)':'#171717'}}><div style={{display:'flex',alignItems:'center',gap:'8px'}}><div className="border rounded-xl p-2">{icon}</div><div style={{marginLeft:'auto',opacity:.8}} className="text-sm">{title}</div></div><div style={{marginTop:'6px'}} className="text-xl font-semibold">{value}</div></motion.div>)}
const Card=({children})=><div className="rounded-2xl border" style={{background:'#171717',padding:'16px'}}>{children}</div>;
function FormLancamento({ state, onAdd }){
  const [tipo,setTipo]=useState("receita"); const [valor,setValor]=useState(""); const [data,setData]=useState(todayISO()); const [descricao,setDescricao]=useState(""); const [categoria,setCategoria]=useState(state.categorias.receita[0]); const [conta,setConta]=useState(state.contas[0]?.id||"pj"); const [meio,setMeio]=useState(state.meios[0]); const [contraparte,setContraparte]=useState(""); const [projeto,setProjeto]=useState(state.projetos?.[0]||"(Sem projeto)"); const [recorrente,setRecorrente]=useState(false);
  useEffect(()=>{setCategoria(tipo==="receita"?state.categorias.receita[0]:state.categorias.despesa[0])},[tipo,state.categorias]);
  const submit=e=>{e.preventDefault(); const v=parseFloat(String(valor).replace(".","").replace(",", ".")); if(!v||v<=0) return alert("Informe um valor válido."); const item={id:uid(), tipo, valor:v, data, descricao, categoria, conta, meio, contraparte, projeto, recorrente}; onAdd(item); setValor(""); setDescricao(""); setContraparte("")};
  return (<form onSubmit={submit} className="text-sm">
    <div style={{display:"flex",gap:"8px",marginBottom:"8px"}}><button type="button" onClick={()=>setTipo("receita")} style={{background:tipo==="receita"?'rgba(34,197,94,.2)':'#171717'}}>Receita</button><button type="button" onClick={()=>setTipo("despesa")} style={{background:tipo==="despesa"?'rgba(239,68,68,.2)':'#171717'}}>Despesa</button></div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"8px"}}><div><label>Valor</label><input value={valor} onChange={e=>setValor(e.target.value)} placeholder="0,00" inputMode="decimal"/></div><div><label>Data</label><input type="date" value={data} onChange={e=>setData(e.target.value)} /></div></div>
    <div style={{marginTop:"8px"}}><label>Descrição</label><input value={descricao} onChange={e=>setDescricao(e.target.value)} placeholder="Ex.: Mensalidade – Cliente X / DAS‑MEI / Hostinger" /></div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"8px",marginTop:"8px"}}><div><label>Categoria</label><select value={categoria} onChange={e=>setCategoria(e.target.value)}>{(tipo==="receita"?state.categorias.receita:state.categorias.despesa).map(c=><option key={c} value={c}>{c}</option>)}</select></div><div><label>Conta</label><select value={conta} onChange={e=>setConta(e.target.value)}>{state.contas.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}</select></div></div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"8px",marginTop:"8px"}}><div><label>Meio</label><select value={meio} onChange={e=>setMeio(e.target.value)}>{state.meios.map(m=><option key={m} value={m}>{m}</option>)}</select></div><div><label>Cliente / Fornecedor</label><input value={contraparte} onChange={e=>setContraparte(e.target.value)} placeholder="Nome" /></div></div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"8px",marginTop:"8px"}}><div><label>Projeto/Cliente</label><select value={projeto} onChange={e=>setProjeto(e.target.value)}>{(state.projetos?.length?state.projetos:["(Sem projeto)"]).map(p=><option key={p} value={p}>{p}</option>)}</select></div><div style={{display:"flex",alignItems:"end"}}><label><input type="checkbox" checked={recorrente} onChange={e=>setRecorrente(e.target.checked)} /> Marcar como recorrente</label></div></div>
    <div style={{paddingTop:"8px"}}><button>Adicionar</button></div>
  </form>)}
function ListaLancamentos({ items, onDelete }){
  if(!items.length) return <p className="text-sm" style={{opacity:.7,marginTop:"8px"}}>Sem lançamentos para este filtro.</p>;
  return (<div style={{marginTop:"8px", maxHeight:"420px", overflow:"auto"}} className="border rounded-xl">
    {items.map(l=>(<div key={l.id} style={{display:"flex",alignItems:"center",gap:"10px",padding:"10px 12px"}}>
      <span className="text-sm" style={{padding:"2px 8px",border:"1px solid #333",borderRadius:8, background: l.tipo==="receita"?'rgba(34,197,94,.2)':'rgba(239,68,68,.2)'}}>{l.tipo}</span>
      <div style={{flex:1}}><div className="text-sm" style={{fontWeight:600}}>{l.descricao || "(Sem descrição)"}</div>
        <div style={{opacity:.7,fontSize:".8rem"}}>{new Date(l.data).toLocaleDateString("pt-BR")} • {l.categoria} • {l.meio} • {l.contraparte || "—"}</div></div>
      <div className="text-sm" style={{fontWeight:600, color: l.tipo==="receita"?"#34d399":"#f87171"}}>{BRL.format(l.valor)}</div>
      <button onClick={()=>onDelete(l.id)} style={{background:"transparent",color:"#a3a3a3"}}>🗑️</button>
    </div>))}
  </div>)}
function TabelaCategorias({ rows }){ if(!rows.length) return <p className="text-sm" style={{opacity:.7}}>Sem dados no mês selecionado.</p>;
  return (<div className="border rounded-xl" style={{overflow:"auto"}}>
    <table><thead><tr><th>Tipo</th><th>Categoria</th><th style={{textAlign:"right"}}>Total</th></tr></thead>
      <tbody>{rows.map((r,i)=>(<tr key={i}><td style={{textTransform:"capitalize"}}>{r.tipo}</td><td>{r.categoria}</td><td style={{textAlign:"right"}}>{BRL.format(r.valor)}</td></tr>))}</tbody>
    </table>
  </div>)}
function TabelaProjetos({ rows }){ if(!rows.length) return <p className="text-sm" style={{opacity:.7}}>Sem dados no mês selecionado.</p>;
  return (<div className="border rounded-xl" style={{overflow:"auto"}}>
    <table><thead><tr><th>Projeto/Cliente</th><th style={{textAlign:"right"}}>Receita</th><th style={{textAlign:"right"}}>Despesa</th><th style={{textAlign:"right"}}>Lucro</th><th style={{textAlign:"right"}}>Margem</th><th style={{textAlign:"right"}}>ROI</th></tr></thead>
      <tbody>{rows.map((r,i)=>(<tr key={i}><td>{r.projeto}</td><td style={{textAlign:"right",color:"#34d399"}}>{BRL.format(r.receita)}</td><td style={{textAlign:"right",color:"#f87171"}}>{BRL.format(r.despesa)}</td><td style={{textAlign:"right",color:r.lucro>=0?"#34d399":"#f87171"}}>{BRL.format(r.lucro)}</td><td style={{textAlign:"right"}}>{r.margem.toFixed(1)}%</td><td style={{textAlign:"right"}}>{r.roi.toFixed(1)}%</td></tr>))}</tbody>
    </table>
  </div>)}
function EditorLista({ items, onChange }){ const [list,setList]=useState(items); useEffect(()=>setList(items),[items]); const add=()=>setList(l=>[...l,"Novo item"]); const del=i=>setList(l=>l.filter((_,idx)=>idx!==i)); useEffect(()=>onChange(list),[list]); return (<div>{list.map((it,i)=>(<div key={i} style={{display:"grid",gridTemplateColumns:"1fr auto",gap:"8px",marginBottom:"8px"}}><input value={it} onChange={e=>setList(l=>l.map((x,idx)=>(idx===i? e.target.value : x)))} /><button onClick={()=>del(i)} style={{background:"transparent",color:"#a3a3a3"}}>🗑️</button></div>))}<button onClick={add}>Adicionar</button></div>)}
function ListaSimples({ items, fields, onAdd, onChange, onDelete }){ return (<div><div>{items.map((it,i)=>(<div key={i} style={{display:"grid",gridTemplateColumns:"1fr 1fr auto",gap:"8px",alignItems:"center",marginBottom:"8px"}}>{fields.map((f,idx)=>(<input key={idx} value={it[f.key]} onChange={e=>onChange(i,f.key,e.target.value)} placeholder={f.label}/>))}<button onClick={()=>onDelete(i)} style={{background:"transparent",color:"#a3a3a3"}}>🗑️</button></div>))}</div><button onClick={onAdd}>Adicionar</button></div>)}
function AlocacoesEditor({ alocacoes, onChange }){ const [list,setList]=useState(alocacoes); useEffect(()=>setList(alocacoes),[alocacoes]); const add=()=>setList(l=>[...l,{id:uid(),nome:"Nova Alocação",percent:0}]); const del=i=>setList(l=>l.filter((_,idx)=>idx!==i)); useEffect(()=>onChange(list),[list]); return (<div>{list.map((a,i)=>(<div key={a.id} style={{display:"grid",gridTemplateColumns:"2fr 1fr auto",gap:"8px",alignItems:"center",marginBottom:"8px"}}><input value={a.nome} onChange={e=>setList(l=>l.map((x,idx)=>(idx===i? {...x, nome:e.target.value}: x)))} /><input type="number" value={a.percent} onChange={e=>setList(l=>l.map((x,idx)=>(idx===i? {...x, percent:Number(e.target.value)}: x)))} /><button onClick={()=>del(i)} style={{background:"transparent",color:"#a3a3a3"}}>🗑️</button></div>))}<button onClick={add}>Adicionar</button></div>)}
function Alocacao({ totais, alocacoes }){ const base=Math.max(0, totais.receita - totais.despesa); return (<ul style={{listStyle:"none",padding:0,margin:0}}>{alocacoes.map(a=>(<li key={a.id} style={{display:"flex",justifyContent:"space-between",marginBottom:"6px"}}><span>{a.nome} ({a.percent}%)</span><b>{BRL.format((base*a.percent)/100)}</b></li>))}</ul>)}
