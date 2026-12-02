/* Auditoria de depósito — análise de uma fotografia de estoque, não de movimentações. */
(function(){
"use strict";
const fields=[["material","Material"],["descricao","Texto breve material"],["centro","Centro"],["deposito","Depósito"],["descDeposito","Descrição do depósito"],["quantidade","Utilização livre"],["valor","Val.utiliz.livre"],["grupo","Grupo de mercadorias"],["transito","Estoque em trânsito"],["lote","Lote"]];
const norm=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const str=v=>String(v??"").trim();
function numero(v){if(typeof v==="number")return Number.isFinite(v)?v:null;let t=str(v).replace(/\s/g,"").replace(/^R\$/,"");if(!t)return null;if(t.includes(","))t=t.replace(/\./g,"").replace(",",".");if(!/^[+-]?\d+(\.\d+)?$/.test(t))return null;let n=Number(t);return Number.isFinite(n)?n:null;}
function parse(matrix,formatted){
 const hi=matrix.findIndex((r,i)=>i<40&&fields.every(([,label])=>r.some(v=>norm(v)===norm(label))));
 if(hi<0)throw Error("Cabeçalho não encontrado. Confira as 10 colunas do modelo SAP.");
 const ix=Object.fromEntries(fields.map(([k,label])=>[k,matrix[hi].findIndex(v=>norm(v)===norm(label))]));
 const rows=[],issues=[],seen=new Set();
 for(let i=hi+1;i<matrix.length;i++){
  const r=matrix[i]||[];if(!r.some(v=>str(v)))continue;
  const f=formatted?.[i]||r, x={linha:i+1};
  fields.forEach(([k])=>x[k]=["quantidade","valor","transito"].includes(k)?numero(r[ix[k]]):str(f[ix[k]]??r[ix[k]]));
  x.centro=x.centro.toUpperCase();x.deposito=x.deposito.padStart(4,"0");
  if(!x.material||!x.centro||!str(r[ix.deposito])||[x.quantidade,x.valor,x.transito].some(v=>v===null)){issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Campo obrigatório ausente ou número inválido; linha não somada"});continue;}
  const key=JSON.stringify(fields.map(([k])=>x[k]));
  if(seen.has(key))issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Linha idêntica repetida; incluída no total para conferência"});
  seen.add(key);
  if(x.quantidade<0||x.valor<0||x.transito<0)issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Saldo ou valor negativo"});
  if(x.quantidade===0&&x.valor!==0)issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Valor sem quantidade"});
  if(x.quantidade>0&&x.valor===0)issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Quantidade sem valor"});
  rows.push(x);
 }
 return {rows,issues,linhas:matrix.slice(hi+1).filter(r=>r.some(v=>str(v))).length};
}
function aggregate(rows,key){
 const m=new Map();for(const r of rows){const k=key(r);let a=m.get(k);if(!a){a={chave:k,centro:r.centro,material:r.material,descricao:r.descricao,grupo:r.grupo,quantidade:0,valor:0,transito:0,linhas:0,produtos:new Set(),centros:new Set()};m.set(k,a);}a.quantidade+=r.quantidade;a.valor+=r.valor;a.transito+=r.transito;a.linhas++;a.produtos.add(r.material);a.centros.add(r.centro);}return [...m.values()];
}
function mediana(a){const v=a.slice().sort((x,y)=>x-y);return v.length?(v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2:0;}
function gaps(rows,fator,minimo){
 const pares=aggregate(rows,r=>JSON.stringify([r.centro,r.material]));
 const porMaterial=new Map();for(const a of pares){if(!porMaterial.has(a.material))porMaterial.set(a.material,[]);porMaterial.get(a.material).push(a);}
 return pares.map(a=>{const paresComparaveis=porMaterial.get(a.material).filter(b=>b.centro!==a.centro&&b.quantidade>0);const med=mediana(paresComparaveis.map(b=>b.quantidade));return {...a,mediana:med,pares:paresComparaveis.length,excesso:a.quantidade-med,razao:med>0?a.quantidade/med:0,alerta:paresComparaveis.length>=3&&med>0&&a.quantidade>=med*fator&&a.quantidade-med>=minimo};}).filter(a=>a.alerta).sort((a,b)=>b.valor-a.valor);
}
const vnAuditCollator=new Intl.Collator("pt-BR",{numeric:true,sensitivity:"base"});
function vnAuditSortRows(rows,col,direction){
 return rows.map((row,index)=>({row,index})).sort((a,b)=>{
   const x=a.row[col],y=b.row[col],empty=v=>v===null||v===undefined||v==="";
   if(empty(x)||empty(y))return empty(x)&&empty(y)?a.index-b.index:empty(x)?1:-1;
   const cmp=typeof x==="number"&&typeof y==="number"?x-y:vnAuditCollator.compare(String(x),String(y));
   return cmp*direction||a.index-b.index;
 }).map(a=>a.row);
}
window.vnAuditoriaDepositoCore={parse,aggregate,gaps,sortRows:vnAuditSortRows};
window.vnAbrirAuditoriaDeposito=function(){
 if(!window.usuarioTemVisaoVonny("auditoria-deposito-perdas"))return;
 const app=document.getElementById("app-container");app.replaceChildren();
 const root=document.createElement("section");root.style.cssText="max-width:1600px;margin:auto;display:flex;flex-direction:column;gap:14px;";app.appendChild(root);
 const el=(tag,text,parent,css)=>{const e=document.createElement(tag);if(text!==null)e.textContent=text;if(css)e.style.cssText=css;parent.appendChild(e);return e;};
 const panel=(parent=root)=>el("div",null,parent,"background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;padding:16px;");
 const button=(text,parent,fn)=>{const b=el('button',text,parent);b.type='button';b.className='vn-brand-btn';b.style.margin='4px';b.onclick=fn;return b;};
 const num=n=>n.toLocaleString("pt-BR",{maximumFractionDigits:3});
 const money=n=>n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
 const head=panel();button("← Auditoria",head,()=>window.loadModule("auditoria"));el("h2","Auditoria de Depósitos de Perdas",head,"color:var(--primary);margin:12px 0 6px;");
 el("p","Importe o relatório de estoque SAP (.xlsx). A análise considera o saldo disponível, não a perda ocorrida no período. As importações confirmadas são preservadas no Supabase de homologação. A última base é recuperada automaticamente.",head,"font-size:13px;line-height:1.6;");
 const input=el("input",null,head);input.type="file";input.accept=".xlsx";input.style.margin="10px 0";const status=el("p","Nenhum arquivo importado.",head,"font-size:13px;");
 const controls=panel(), cards=el("div",null,root,"display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;"), results=panel();
 let imported=null,filtered=[],currentExport=[],catalogo={},busy=false,showDash=false;
 controls.hidden=true;results.hidden=true;
 const historyLabel=el("label","Histórico de importações",head,"display:block;font-size:12px;font-weight:700;margin-top:12px;");const history=el("select",null,historyLabel,"display:block;width:100%;max-width:650px;padding:9px;background:var(--bg-card);color:var(--text-dark);border:1px solid var(--border-color);border-radius:8px;margin-top:5px;");history.disabled=true;
 const dashboardButton=button("Dashboards",head,()=>{showDash=!showDash;dashboardButton.textContent=showDash?"Voltar à tabela":"Dashboards";render();});dashboardButton.disabled=true;
 const dashboard=panel();dashboard.hidden=true;dashboard.className="vn-loss-dashboard";
 const filterGrid=el("div",null,controls,"display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px;");
 function control(label,type){const l=el("label",label,filterGrid,"display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:600;");const x=el(type,null,l,"padding:8px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-card);color:var(--text-main);min-width:0;");x.addEventListener(type==="select"?"change":"input",render);return x;}
 const dep=control("Depósito","select"),centro=control("Centro / loja","select"),grupo=control("Grupo de mercadorias","select"),busca=control("Material ou descrição","input");
 const fator=control("Múltiplo da mediana","input");fator.type="number";fator.min="1.1";fator.step="0.1";fator.value="2";
 const minimo=control("Diferença mínima (unidades)","input");minimo.type="number";minimo.min="0";minimo.step="1";minimo.value="5";
 const mode=control("Exibir","select");[["gaps","Alertas fora do padrão"],["lojas","Ranking de lojas"],["produtos","Ranking de materiais"],["grupos","Ranking de grupos"],["transito","Estoque em trânsito"],["qualidade","Qualidade dos dados"],["base","Base detalhada"]].forEach(([v,t])=>mode.add(new Option(t,v)));
 const rule=el("p","Regra inicial: 3 outras lojas com saldo positivo do mesmo produto; comparação com a mediana dessas lojas. Saldo ausente não é zero. Alertas são indícios para investigação.",controls,"font-size:12px;opacity:.8;margin-top:12px;");
 const title=el("h3","",results);const tableBox=el("div",null,results,"overflow:auto;max-height:650px;");
 const table=el("table",null,tableBox,"border-collapse:collapse;width:100%;font-size:13px;white-space:nowrap;");
 const footer=el("p","",results,"font-size:12px;opacity:.8;");
 button("Exportar visão em Excel",results,async()=>{try{const XLSX=await lib();if(!currentExport.length){alert("Nenhum registro para exportar.");return;}const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(currentExport),"Auditoria");XLSX.writeFile(wb,"auditoria-deposito.xlsx");}catch(e){alert(e.message);}});
 function grupoCodigo(v){const t=str(v).toUpperCase();return /^\d+$/.test(t)?t.replace(/^0+(?=\d)/,"").padStart(3,"0"):t;}
 function grupoNome(v){const k=grupoCodigo(v);return (k||"(vazio)")+" — "+(catalogo[k]||"Não cadastrado");}
 function fill(select,values,preferred){select.replaceChildren(new Option("Todos",""));[...new Set(values)].sort(vnAuditCollator.compare).forEach(v=>select.add(new Option(select===grupo?grupoNome(v):v||"(vazio)",v)));if(values.includes(preferred))select.value=preferred;}
 async function rpc(name,args={}){const r=await obterClienteSupabase().rpc(name,args);if(r.error)throw Error(r.error.message);return r.data;}
 function active(){return root.isConnected&&window.usuarioTemVisaoVonny("auditoria-deposito-perdas");}
 function useData(record){if(!active())return;imported=record.dados;imported.rows=imported.rows.map(r=>({...r,grupo:grupoCodigo(r.grupo)}));fill(dep,imported.rows.map(r=>r.deposito),"0050");fill(centro,imported.rows.map(r=>r.centro));fill(grupo,imported.rows.map(r=>r.grupo));controls.hidden=false;dashboardButton.disabled=false;status.textContent=record.arquivo+" • "+new Date(record.criado_em).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})+" • "+num(imported.rows.length)+" linhas válidas • "+num(imported.issues.length)+" ocorrências • Salvo no Supabase";render();}
 async function loadHistory(id){const items=await rpc("vn_deposito_historico");if(!active())return;history.replaceChildren(new Option("Selecione uma importação",""));for(const a of items)history.add(new Option(new Date(a.criado_em).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})+" — "+a.arquivo+" ("+num(a.linhas)+" linhas)",a.id));history.disabled=!items.length;if(items.length){history.value=id&&items.some(a=>a.id===id)?id:items[0].id;const rec=await rpc("vn_deposito_abrir",{ref:history.value});if(rec)useData(rec);}else status.textContent="Nenhuma importação salva. Importe o primeiro Excel.";}
 history.onchange=async()=>{if(!history.value||busy)return;busy=true;history.disabled=true;input.disabled=true;try{const rec=await rpc("vn_deposito_abrir",{ref:history.value});if(!rec)throw Error("Importação não encontrada.");useData(rec);}catch(e){status.textContent=e.message;}finally{busy=false;history.disabled=false;input.disabled=false;}};
 
 let library;
 function lib(){return library||(library=import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs").catch(e=>{library=null;throw Error("Não foi possível carregar o leitor de Excel. Confira a conexão.");}));}
 input.onchange=async()=>{const file=input.files?.[0];if(!file||busy)return;busy=true;input.disabled=true;history.disabled=true;status.textContent="Lendo planilha...";
 try{
   if(!/\.xlsx$/i.test(file.name)||file.size>20*1024*1024)throw Error("Selecione um .xlsx de até 20 MB.");
   const XLSX=await lib();const wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellFormula:false,sheetRows:50002});
   let found=[];for(const name of wb.SheetNames){const sheet=wb.Sheets[name];const raw=XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,defval:"",blankrows:true});const fmt=XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:"",blankrows:true});if(raw.length>=50002)throw Error("Arquivo acima do limite de 50 mil linhas por aba.");try{found.push({name,...parse(raw,fmt)});}catch(e){if(!e.message.startsWith("Cabeçalho"))throw e;}}
   if(found.length!==1)throw Error(found.length?"Mais de uma aba contém o modelo SAP. Mantenha apenas uma aba de dados.":"Nenhuma aba contém as 10 colunas esperadas.");
   if(!found[0].rows.length)throw Error("Nenhuma linha válida encontrada.");
   if(!root.isConnected||!window.usuarioTemVisaoVonny("auditoria-deposito-perdas"))return;
   if(!confirm("Salvar "+num(found[0].rows.length)+" linhas no banco de HOMOLOGAÇÃO? A importação anterior será preservada.")){status.textContent="Importação cancelada; base anterior preservada.";return;}
   status.textContent="Gravando no Supabase...";
   const id=await rpc("vn_deposito_salvar",{arquivo:file.name,dados:found[0]});
   await loadHistory(id);
 }catch(e){status.textContent="Importação não confirmada: "+(e.message||"Falha na leitura.")+" • base anterior preservada.";}finally{busy=false;input.value="";input.disabled=false;history.disabled=history.options.length<=1;}};
 function kpi(label,value,detail){const c=panel(cards);el("div",label,c,"font-size:11px;font-weight:700;text-transform:uppercase;opacity:.8");el("div",value,c,"font-weight:800;font-size:23px;color:var(--primary);margin:8px 0;");el("div",detail,c,"font-size:11px;opacity:.75");}
 const ordenacaoPorVisao=new Map();
 function draw(headers,rows){
  const chave=mode.value,ordem=ordenacaoPorVisao.get(chave);
  const ordenadas=ordem&&ordem.col<headers.length?vnAuditSortRows(rows,ordem.col,ordem.direction):rows;
  table.replaceChildren();currentExport=[headers,...ordenadas];
  const h=el("thead",null,table),tr=el("tr",null,h);
  headers.forEach((t,col)=>{
   const ativo=ordem&&ordem.col===col;
   const th=el("th",null,tr,"text-align:center;padding:0;border-bottom:1px solid var(--border-color);position:sticky;top:0;background:var(--bg-card);z-index:1;");
   th.setAttribute("scope","col");th.setAttribute("aria-sort",ativo?(ordem.direction===1?"ascending":"descending"):"none");
   const btn=el("button",null,th,"display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:10px;background:transparent;border:0;color:var(--text-main);font:inherit;font-weight:700;cursor:pointer;text-align:center;white-space:nowrap;");
   btn.type="button";btn.title="Ordenar "+t+(ativo?(ordem.direction===1?" do maior para o menor":" do menor para o maior"):"");
   btn.setAttribute("aria-label",t+" — "+(ativo?(ordem.direction===1?"crescente; inverter":"decrescente; inverter"):"ordenar"));
   el("span",t,btn);el("span",ativo?(ordem.direction===1?"▲":"▼"):"↕",btn,"font-size:12px;color:"+(ativo?"var(--primary)":"var(--text-main)")+";opacity:"+(ativo?"1":".55")+";");
   btn.onclick=()=>{
    const numerica=rows.some(r=>typeof r[col]==="number");
    ordenacaoPorVisao.set(chave,{col,direction:ativo?-ordem.direction:(numerica?-1:1)});
    draw(headers,rows);
    table.querySelectorAll("thead button")[col]?.focus({preventScroll:true});
   };
  });
  const tb=el("tbody",null,table);
  ordenadas.slice(0,500).forEach(r=>{const tr=el("tr",null,tb);r.forEach((v,i)=>el("td",typeof v==="number"?(/valor|val\.utiliz/i.test(headers[i])?money(v):num(v)):String(v??""),tr,"text-align:center;padding:8px 10px;border-bottom:1px solid var(--border-color);"));});
  footer.textContent=num(rows.length)+" registros • "+(ordem?"Ordenado por "+headers[ordem.col]+" ("+(ordem.direction===1?"crescente":"decrescente")+") • ":"")+"exibição limitada a 500; exportação inclui todos os resultados na mesma ordem.";
 }
 function render(){
  if(!imported||!root.isConnected||!window.usuarioTemVisaoVonny("auditoria-deposito-perdas"))return;
  const term=norm(busca.value),context=imported.rows.filter(r=>(!dep.value||r.deposito===dep.value)&&(!grupo.value||r.grupo===grupo.value)&&(!term||norm(r.material+" "+r.descricao).includes(term)));
  filtered=context.filter(r=>!centro.value||r.centro===centro.value);
  const total=filtered.reduce((a,r)=>({q:a.q+r.quantidade,v:a.v+r.valor,t:a.t+r.transito}),{q:0,v:0,t:0});
  const f=Math.max(1.1,Number(fator.value)||2),m=Math.max(0,Number(minimo.value)||0);
  const alerts=gaps(context,f,m).filter(r=>!centro.value||r.centro===centro.value);
  cards.replaceChildren();kpi("Saldo no depósito",num(total.q),"Utilização livre");kpi("Valor acumulado",money(total.v),"Val.utiliz.livre");kpi("Lojas",num(new Set(filtered.map(r=>r.centro)).size),"Centros no filtro");kpi("Materiais",num(new Set(filtered.map(r=>r.material)).size),"Materiais distintos");kpi("Alertas comparativos",num(alerts.length),"Investigar, não concluir erro");kpi("Em trânsito",num(total.t),"Saldo informado pelo SAP");
  dashboard.hidden=!showDash;results.hidden=showDash; if(showDash)drawDash(filtered,alerts); const v=mode.value;title.textContent=mode.selectedOptions[0].text;
  if(v==="gaps")draw(["Centro","Material","Descrição","Qtd.","Mediana pares","Excesso","Múltiplo","Outras lojas","Valor (R$)"],alerts.map(a=>[a.centro,a.material,a.descricao,a.quantidade,a.mediana,a.excesso,Number(a.razao.toFixed(2)),a.pares,Number(a.valor.toFixed(2))]));
  else if(["lojas","produtos","grupos"].includes(v)){const key=v==="lojas"?r=>r.centro:v==="produtos"?r=>r.material:r=>r.grupo;const rows=aggregate(filtered,key).sort((a,b)=>b.valor-a.valor);draw([v==="lojas"?"Centro":v==="produtos"?"Material":"Grupo",...(v==="produtos"?["Descrição"]:[]),"Qtd.","Valor (R$)","Materiais distintos","Lojas distintas"],rows.map(a=>[v==="grupos"?grupoNome(a.chave):a.chave,...(v==="produtos"?[a.descricao]:[]),a.quantidade,Number(a.valor.toFixed(2)),a.produtos.size,a.centros.size]));}
  else if(v==="qualidade")draw(["Linha","Material","Centro","Ocorrência"],imported.issues.filter(a=>!centro.value||a.centro===centro.value).map(a=>[a.linha,a.material,a.centro,a.motivo]));
  else{const r=v==="transito"?filtered.filter(r=>r.transito!==0):filtered;draw(fields.map(f=>f[1]),r.map(a=>fields.map(([k])=>k==="grupo"?grupoNome(a[k]):a[k])));}
 }
 function drawDash(rows,alerts){
  dashboard.replaceChildren();el("h3","Dashboards • base selecionada",dashboard,"margin:0 0 12px;color:var(--primary);");
  const grid=el("div",null,dashboard,"display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr));gap:14px;");
  function chart(title,data,label,value,format){
   const c=panel(grid);el("h4",title,c,"margin-bottom:12px;");
   const top=data.filter(a=>value(a)>0).sort((a,b)=>value(b)-value(a)).slice(0,10),max=Math.max(1,...top.map(value));
   for(const a of top){const line=el("div",null,c,"margin:9px 0;");const caption=el("div",null,line,"display:flex;justify-content:space-between;gap:10px;font-size:12px;margin-bottom:4px;");el("span",label(a),caption,"overflow-wrap:anywhere;");el("strong",format(value(a)),caption,"white-space:nowrap;");const track=el("div",null,line,"height:9px;background:var(--pink-light);border-radius:8px;overflow:hidden;");el("div",null,track,"height:100%;background:var(--primary);border-radius:8px;width:"+100*value(a)/max+"%;");}
   if(!top.length)el("p","Sem valores positivos neste filtro.",c,"font-size:12px;");
  }
  chart("Top 10 lojas • valor acumulado",aggregate(rows,r=>r.centro),a=>a.chave,a=>a.valor,money);
  chart("Top 10 materiais • valor acumulado",aggregate(rows,r=>r.material),a=>a.material+" · "+a.descricao,a=>a.valor,money);
  chart("Top 10 grupos • saldo",aggregate(rows,r=>r.grupo),a=>grupoNome(a.chave),a=>a.quantidade,num);
  const counts=new Map();alerts.forEach(a=>counts.set(a.centro,(counts.get(a.centro)||0)+1));
  chart("Alertas comparativos por loja",[...counts].map(([centro,n])=>({centro,n})),a=>a.centro,a=>a.n,num);
  el("p","Os gráficos respeitam os filtros atuais. Saldos positivos exibidos nos rankings; não representam perdas ocorridas no período.",dashboard,"font-size:12px;margin-top:14px;opacity:.8;");
 }
 (async()=>{busy=true;input.disabled=true;try{catalogo=await rpc("vn_deposito_grupos");await loadHistory();}catch(e){if(active())status.textContent="Não foi possível recuperar a base: "+e.message;}finally{busy=false;input.disabled=false;}})();
};
})();