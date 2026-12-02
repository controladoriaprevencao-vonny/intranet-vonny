/* Auditoria de depósito — análise de uma fotografia de estoque, não de movimentações. */
(function(){
"use strict";
const DEPOSITOS={"0010":"Recebimento","0020":"Disponível Loja","0030":"DevForn(avaria)","0035":"DevForn(falta)","0040":"Investigação","0050":"Perdas e Avarias","0060":"Baixas","0070":"Avaria Loja","0090":"Reposição","EM_TRANSITO":"Em trânsito"};
const depositoNome=c=>c==="EM_TRANSITO"?"Em trânsito (sem depósito físico)":c+" — "+(DEPOSITOS[c]||"Não cadastrado");
const VN_GUIA_DEPOSITOS=[["0010","Recebimento","Produtos que chegam à loja e estão em processo de recebimento.","Acompanhar saldos pendentes de conferência e conclusão do recebimento."],["0020","Disponível Loja","Produtos apropriados para venda, expostos na loja ou no estoque.","Saldo é estoque disponível, não perda. Investigar divergências com inventário e vendas."],["0030","DevForn(avaria)","Mercadorias avariadas no ato da entrega, direcionadas durante a conferência. A loja comunica o fornecedor, que orienta a devolução ou ajuste. Também recebe automaticamente produtos com validade abaixo de oito meses, conforme a regra informada; pode haver negociação entre Compras e fornecedor para venda promocional, com retorno ao 0020 quando autorizado.","Verificar tratativas do fornecedor, validades e negociações autorizadas; não classificar automaticamente como perda."],["0035","DevForn(falta)","Lançamento dos produtos não entregues que geraram falta no recebimento.","Conferir divergências da entrega, documentação e resolução com fornecedor."],["0040","Investigação","Produtos trocados pelos clientes aguardando investigação do líder. Após análise, podem seguir ao 0020 (em condição de venda), 0050 (perda) ou 0070 (tratativa com fornecedor).","Acompanhar itens pendentes de conclusão e destino definido."],["0050","Perdas e Avarias","Produtos identificados como avariados na loja, perdas identificadas em contagens, furtos, perdas não identificadas e outras perdas.","Único depósito classificado como perdas nesta auditoria. Saldo não é necessariamente perda ocorrida no período."],["0060","Baixas","Trocas negociadas com fornecedor de produtos já existentes na loja, não no ato da entrega. Sem emissão de nota fiscal quando o fornecedor não a solicita, conforme processo informado.","Acompanhar tratativa e evidências; não interpretar o saldo como perda automática ou como orientação fiscal."],["0070","Avaria Loja","Produtos vencidos ou com defeito de fábrica identificados na loja, com tratativa, não no recebimento.","Verificar conclusão da tratativa e destino dos itens."],["0090","Reposição","Depósito de uma determinada loja que funciona como ponto de distribuição, semelhante a um CD, para redistribuir produtos a outras lojas.","Acompanhar saldos de reposição e transferências; não classificar como perda."],["EM_TRANSITO","Em trânsito","Categoria lógica para linhas sem depósito físico e com estoque em trânsito positivo na coluna I.","Acompanhar movimentações em trânsito separadamente, sem somar ao saldo disponível."]];
window.vnAbrirGuiaDepositos=function(){
 if(!window.usuarioTemVisaoVonny('conhecendo-vonny')||document.getElementById('vnGuiaDepositos'))return;
 const dlg=document.createElement('dialog');dlg.id='vnGuiaDepositos';dlg.style.cssText='margin:auto;width:min(94vw,900px);max-height:85vh;overflow:auto;box-sizing:border-box;padding:22px;border:1px solid var(--border-color);border-radius:14px;background:var(--bg-card);color:var(--text-dark);';
 const el=(tag,t,p)=>{const e=document.createElement(tag);if(t!==null)e.textContent=t;p.appendChild(e);return e;};
 const h=el('h2','Informações dos depósitos',dlg);h.id='vnGuiaDepositosTitulo';h.style.color='var(--primary)';dlg.setAttribute('aria-labelledby',h.id);
 const b=el('button','Fechar',dlg);b.type='button';b.className='vn-brand-btn';b.style.cssText='float:right;margin:8px 0;';b.onclick=()=>dlg.close();
 el('p','Somente o depósito 0050 é de perdas. Os demais representam estoques, processos ou tratativas diferentes.',dlg).style.cssText='font-size:13px;line-height:1.6;margin:10px 0 18px;';
 for(const [codigo,nome,descricao,analise] of VN_GUIA_DEPOSITOS){
   const d=el('details',null,dlg);d.style.cssText='clear:both;border:1px solid var(--border-color);border-radius:9px;padding:12px;margin:8px 0;';
   const label=el('summary',(codigo==='EM_TRANSITO'?'':codigo+' — ')+nome,d);label.style.cssText='cursor:pointer;font-weight:700;color:var(--primary);';
   el('p',descricao,d).style.cssText='font-size:13px;line-height:1.6;margin:10px 0;';
   el('p','Foco da auditoria: '+analise,d).style.cssText='font-size:12px;line-height:1.6;';
 }
 el('p','Fonte: orientações operacionais fornecidas em 02/12/2026. Os focos de auditoria são sugestões de acompanhamento, não regras automáticas de perda.',dlg).style.cssText='font-size:12px;opacity:.8;margin:14px 0;';
 dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.getElementById('app-container').appendChild(dlg);dlg.showModal();
};
const fields=[["material","Material"],["descricao","Texto breve material"],["centro","Centro"],["deposito","Depósito"],["descDeposito","Descrição do depósito"],["quantidade","Utilização livre"],["valor","Val.utiliz.livre"],["grupo","Grupo de mercadorias"],["transito","Estoque em trânsito"],["lote","Lote"]];
const norm=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const str=v=>String(v??"").trim();
function numero(v){if(typeof v==="number")return Number.isFinite(v)?v:null;let t=str(v).replace(/\s/g,"").replace(/^R\$/,"");if(!t)return null;if(t.includes(","))t=t.replace(/\./g,"").replace(",",".");if(!/^[+-]?\d+(\.\d+)?$/.test(t))return null;let n=Number(t);return Number.isFinite(n)?n:null;}
function parse(matrix,formatted){
 const hi=matrix.findIndex((r,i)=>i<40&&fields.every(([,label])=>r.some(v=>norm(v)===norm(label))));
 if(hi<0)throw Error("Cabeçalho não encontrado. Confira as 10 colunas do modelo SAP.");
 const ix=Object.fromEntries(fields.map(([k,label])=>[k,matrix[hi].findIndex(v=>norm(v)===norm(label))]));
 const rows=[],issues=[],seen=new Set(),depositosOriginais=new Set();
 for(let i=hi+1;i<matrix.length;i++){
  const r=matrix[i]||[];if(!r.some(v=>str(v)))continue;
  const f=formatted?.[i]||r, x={linha:i+1};
  fields.forEach(([k])=>x[k]=["quantidade","valor","transito"].includes(k)?numero(r[ix[k]]):str(f[ix[k]]??r[ix[k]]));
  x.centro=x.centro.toUpperCase();
  const originalDeposito=str(x.deposito),originalDescricao=x.descDeposito;
  x.deposito=originalDeposito?/^\d{1,4}$/.test(originalDeposito)?originalDeposito.padStart(4,"0"):originalDeposito.toUpperCase():"";
  if(!x.deposito&&x.transito>0){x.deposito="EM_TRANSITO";x.descDeposito="Em trânsito";x.depositoOriginal="";x.descDepositoOriginal=originalDescricao;
   if(originalDescricao||x.quantidade!==0||x.valor!==0)issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Sem depósito físico, com trânsito positivo e descrição/saldo/valor não zerado; conferir origem."});
  }
  if(x.deposito)depositosOriginais.add(x.deposito);
  if(!x.material||!x.centro||[x.quantidade,x.valor,x.transito].some(v=>v===null)){issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Campo obrigatório ausente ou número inválido; linha não somada"});continue;}
  if(!x.deposito){issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Depósito vazio sem estoque em trânsito positivo; linha não somada"});continue;}
  if(x.deposito==="EM_TRANSITO"&&x.transito<=0){issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Em trânsito sem quantidade positiva; linha não somada"});continue;}
  const key=JSON.stringify(fields.map(([k])=>x[k]));
  if(seen.has(key))issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Linha idêntica repetida; incluída no total para conferência"});
  seen.add(key);
  if(x.quantidade<0||x.valor<0||x.transito<0)issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Saldo ou valor negativo"});
  if(x.quantidade===0&&x.valor!==0)issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Valor sem quantidade"});
  if(x.quantidade>0&&x.valor===0)issues.push({linha:i+1,material:x.material,centro:x.centro,motivo:"Quantidade sem valor"});
  rows.push(x);
 }
 return {rows,issues,depositosOriginais:[...depositosOriginais],linhas:matrix.slice(hi+1).filter(r=>r.some(v=>str(v))).length};
}
function aggregate(rows,key){
 const m=new Map();for(const r of rows){const k=key(r);let a=m.get(k);if(!a){a={chave:k,centro:r.centro,material:r.material,descricao:r.descricao,grupo:r.grupo,deposito:r.deposito,quantidade:0,valor:0,transito:0,linhas:0,produtos:new Set(),centros:new Set()};m.set(k,a);}a.quantidade+=r.quantidade;a.valor+=r.valor;a.transito+=r.transito;a.linhas++;a.produtos.add(r.material);a.centros.add(r.centro);}return [...m.values()];
}
function mediana(a){const v=a.slice().sort((x,y)=>x-y);return v.length?(v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2:0;}
function gaps(rows,fator,minimo){
 const pares=aggregate(rows.filter(r=>r.deposito!=="EM_TRANSITO"),r=>JSON.stringify([r.deposito,r.centro,r.material]));
 const porMaterial=new Map();for(const a of pares){const k=JSON.stringify([a.deposito,a.material]);if(!porMaterial.has(k))porMaterial.set(k,[]);porMaterial.get(k).push(a);}
 return pares.map(a=>{const paresComparaveis=porMaterial.get(JSON.stringify([a.deposito,a.material])).filter(b=>b.centro!==a.centro&&b.quantidade>0);const med=mediana(paresComparaveis.map(b=>b.quantidade));return {...a,mediana:med,pares:paresComparaveis.length,excesso:a.quantidade-med,razao:med>0?a.quantidade/med:0,alerta:paresComparaveis.length>=3&&med>0&&a.quantidade>=med*fator&&a.quantidade-med>=minimo};}).filter(a=>a.alerta).sort((a,b)=>b.valor-a.valor);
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
window.vnAbrirAuditoriaDeposito=function(multi=false){
 const permissao=multi?"auditoria-depositos-multiplos":"auditoria-deposito-perdas";
 if(!window.usuarioTemVisaoVonny(permissao))return;
 const app=document.getElementById("app-container");app.replaceChildren();
 const root=document.createElement("section");root.style.cssText="width:100%;max-width:1600px;min-width:0;box-sizing:border-box;margin:auto;display:flex;flex-direction:column;gap:14px;";app.appendChild(root);
 const el=(tag,text,parent,css)=>{const e=document.createElement(tag);if(text!==null)e.textContent=text;if(css)e.style.cssText=css;parent.appendChild(e);return e;};
 const panel=(parent=root)=>el("div",null,parent,"background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;padding:16px;min-width:0;box-sizing:border-box;");
 const button=(text,parent,fn)=>{const b=el('button',text,parent);b.type='button';b.className='vn-brand-btn';b.style.margin='4px';b.onclick=fn;return b;};
 const num=n=>n.toLocaleString("pt-BR",{maximumFractionDigits:3});
 const money=n=>n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
 const head=panel();button("← Auditoria",head,()=>window.loadModule("auditoria"));el("h2",multi?"Auditoria de Múltiplos Depósitos":"Auditoria de Depósito Individual",head,"color:var(--primary);margin:12px 0 6px;");
 el("p",multi?"Importe um relatório SAP (.xlsx) com pelo menos dois depósitos cadastrados. O histórico múltiplo é independente dos históricos individuais.":"Selecione o depósito antes de importar o relatório SAP (.xlsx). Cada depósito possui histórico próprio e recupera a última base automaticamente. Saldo não equivale a perda no período.",head,"font-size:13px;line-height:1.6;");
 const scopeLabel=el("label",multi?"Tipo de relatório":"Depósito a auditar",head,"display:block;font-size:13px;font-weight:700;margin-top:12px;");const scopeSelect=el("select",null,scopeLabel,"display:block;width:100%;max-width:480px;margin:5px 0;padding:10px;border:1px solid var(--border-color);border-radius:8px;background:var(--bg-card);color:var(--text-dark);");if(multi){scopeSelect.add(new Option("Múltiplos depósitos","MULTI"));scopeSelect.disabled=true;}else{scopeSelect.add(new Option("Selecione um depósito",""));Object.keys(DEPOSITOS).forEach(c=>scopeSelect.add(new Option(depositoNome(c),c)));scopeSelect.value="0050";}const scope=()=>scopeSelect.value;
 const input=el("input",null,head);input.type="file";input.accept=".xlsx";input.style.margin="10px 0";el("p","Excel até 50 MB • gravação em lotes • sujeito à capacidade disponível do banco e do computador.",head,"font-size:12px;opacity:.8;");const status=el("p","Nenhum arquivo importado.",head,"font-size:13px;");
 const loading=el("dialog",null,root);loading.className="vn-upload-dialog";loading.setAttribute("aria-labelledby","vn-upload-title");loading.addEventListener("cancel",e=>e.preventDefault());
 const mascot=el("img",null,loading);mascot.className="vn-upload-mascot";mascot.src="assets/serafim-transparente.svg";mascot.alt="Serafim, mascote da Vonný";mascot.onerror=()=>{mascot.hidden=true;};
 const loaderTitle=el("h3","Serafim está cuidando da sua auditoria",loading);loaderTitle.id="vn-upload-title";
 const loaderFile=el("p","",loading);loaderFile.className="vn-upload-file";
 const loaderText=el("p","Preparando o relatório...",loading);loaderText.setAttribute("role","status");loaderText.setAttribute("aria-live","polite");
 const progress=el("progress",null,loading);progress.max=100;progress.setAttribute("aria-label","Progresso da gravação no Supabase");
 const progressCaption=el("p","",loading);progressCaption.className="vn-upload-caption";
 el("p","Não feche a página durante o processamento.",loading).className="vn-upload-caption";
 function etapa(msg,percent=null){status.textContent=msg;loaderText.textContent=msg;if(percent===null){progress.removeAttribute("value");progressCaption.textContent="Processando…";}else{progress.value=Math.max(0,Math.min(100,percent));progressCaption.textContent=Math.floor(progress.value)+"% dos registros enviados";}}
 function abrirLoading(file){loaderFile.textContent=file.name;etapa("Preparando o arquivo...");if(!loading.open)loading.showModal();}
 function fecharLoading(){if(loading.open)loading.close();}
 function lerArquivoWorker(file){
  return new Promise((resolve,reject)=>{
   const worker=new Worker(new URL("js/auditoria-deposito-worker.js?v=20261202-v8-transito-serafim",document.baseURI),{type:"module"});
   worker.onmessage=e=>{const d=e.data;if(d.tipo==="etapa"){etapa(d.msg);return;}worker.terminate();if(d.tipo==="ok")resolve(d.dados);else reject(Error(d.msg||"Falha na leitura do Excel."));};
   worker.onerror=e=>{worker.terminate();reject(Error("Não foi possível processar o Excel. Confira a conexão e atualize a página."));};
   worker.onmessageerror=()=>{worker.terminate();reject(Error("Não foi possível recuperar os dados processados."));};
   worker.postMessage(file);
  });
 }
 const controls=panel(), cards=el("div",null,root,"display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:12px;min-width:0;"), results=panel();
 let imported=null,filtered=[],currentExport=[],catalogo={},busy=false,showDash=false,showAttention=false,selectedRecord=null,historyItems=[];
 controls.hidden=true;results.hidden=true;
 const historyLabel=el("label","Histórico de importações",head,"display:block;font-size:12px;font-weight:700;margin-top:12px;");const history=el("select",null,historyLabel,"display:block;width:100%;max-width:650px;padding:9px;background:var(--bg-card);color:var(--text-dark);border:1px solid var(--border-color);border-radius:8px;margin-top:5px;");history.disabled=true;
 const management=el("div",null,head,"display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;");
 const deleteButton=button("Excluir importação selecionada",management,()=>manageDelete());deleteButton.style.cssText+=";color:#B91C1C;border-color:#B91C1C;";deleteButton.disabled=true;
 const archiveButton=button("Importações excluídas",management,()=>openArchive());archiveButton.disabled=true;
 management.hidden=!window.usuarioTemVisaoVonny("administrativo");
 const dashboardButton=button("Dashboards",head,()=>{showDash=!showDash;showAttention=false;dashboardButton.textContent=showDash?"Voltar à tabela":"Dashboards";attentionButton.textContent="Painel de atenção";render();});dashboardButton.disabled=true;
 const attentionButton=button("Painel de atenção",head,()=>{showAttention=!showAttention;showDash=false;attentionButton.textContent=showAttention?"Voltar à tabela":"Painel de atenção";dashboardButton.textContent="Dashboards";render();});attentionButton.disabled=true;
 const dashboard=panel();dashboard.hidden=true;dashboard.className="vn-loss-dashboard";
 const filterGrid=el("div",null,controls,"display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px;");
 function control(label,type){const l=el("label",label,filterGrid,"display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:600;");const x=el(type,null,l,"padding:8px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-card);color:var(--text-main);min-width:0;");x.addEventListener(type==="select"?"change":"input",render);return x;}
 const dep=control("Depósito","select"),centro=control("Centro / loja","select"),grupo=control("Grupo de mercadorias","select"),busca=control("Material ou descrição","input");
 const fator=control("Múltiplo da mediana","input");fator.type="number";fator.min="1.1";fator.step="0.1";fator.value="2";fator.title="Quantidade da loja dividida pela mediana do mesmo material nas demais lojas com saldo positivo.";
 const minimo=control("Diferença mínima (unidades)","input");minimo.type="number";minimo.min="0";minimo.step="1";minimo.value="5";minimo.title="Excesso absoluto mínimo de unidades acima da mediana. Ambos os critérios precisam ser atendidos.";
 const mode=control("Exibir","select");[["gaps","Alertas fora do padrão"],["lojas","Ranking de lojas"],["produtos","Ranking de materiais"],["grupos","Ranking de grupos"],["depositos","Ranking de depósitos"],["transito","Estoque em trânsito"],["qualidade","Qualidade dos dados"],["base","Base detalhada"]].forEach(([v,t])=>mode.add(new Option(t,v)));
 const clear=button("Limpar filtros",controls,()=>{dep.value=multi?"":scope();centro.value="";grupo.value="";busca.value="";fator.value="2";minimo.value="5";mode.value="gaps";render();});clear.style.margin="12px 0 0";
 const rule=el("p","Exemplo: mediana 4, múltiplo 2x e mínimo 5 → alerta a partir de 9 unidades. Exigimos 3 outras lojas com saldo positivo do material. Saldo ausente não é zero. Alertas são indícios, não prova de erro.",controls,"font-size:12px;opacity:.8;margin-top:12px;");
 const title=el("h3","",results);const tableBox=el("div",null,results,"overflow:auto;max-height:650px;");
 const table=el("table",null,tableBox,"border-collapse:collapse;width:100%;font-size:13px;white-space:nowrap;");
 const footer=el("p","",results,"font-size:12px;opacity:.8;");
 button("Exportar visão em Excel",results,async()=>{try{const XLSX=await lib();if(!currentExport.length){alert("Nenhum registro para exportar.");return;}const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(currentExport),"Auditoria");XLSX.writeFile(wb,"auditoria-deposito.xlsx");}catch(e){alert(e.message);}});
 function grupoCodigo(v){const t=str(v).toUpperCase();return /^\d+$/.test(t)?t.replace(/^0+(?=\d)/,"").padStart(3,"0"):t;}
 function grupoNome(v){const k=grupoCodigo(v);return (k||"(vazio)")+" — "+(catalogo[k]||"Não cadastrado");}
 function fill(select,values,preferred){select.replaceChildren(new Option("Todos",""));[...new Set(values)].sort(vnAuditCollator.compare).forEach(v=>select.add(new Option(select===grupo?grupoNome(v):select===dep?depositoNome(v):v||"(vazio)",v)));if(values.includes(preferred))select.value=preferred;}
 async function rpc(name,args={}){const r=await obterClienteSupabase().rpc(name,args);if(r.error)throw Error(r.error.message);return r.data;}
 function active(){return root.isConnected&&window.usuarioTemVisaoVonny(permissao);}
 function lote(acao,escopo,ref,payload={}){return rpc("vn_deposito_lotes_rpc",{acao,escopo,ref,payload});}
 async function abrirBase(escopo,id,local){
  const rec=await lote("ABRIR",escopo,id);
  if(rec.dados.formato!=="lotes-v1")return rec;
  if(local){if(local.rows.length!==rec.dados.total||local.issues.length!==rec.dados.totalIssues)throw Error("Contagem divergente após salvar.");rec.dados={...rec.dados,rows:local.rows,issues:local.issues};return rec;}
  const rows=[],issues=[];
  for(let seq=0;seq<rec.dados.lotes;seq++){
   if(!active())throw Error("Consulta interrompida.");
   const b=await lote("LER",escopo,id,{seq});
   rows.push(...b.rows);issues.push(...b.issues);
   if(seq%10===0&&active())status.textContent="Recuperando base salva • "+num(rows.length)+" / "+num(rec.dados.total)+" linhas";
  }
  if(rows.length!==rec.dados.total||issues.length!==rec.dados.totalIssues)throw Error("Base incompleta; tente novamente.");
  rec.dados={...rec.dados,rows,issues};return rec;
 }
 async function salvarBase(escopo,arquivo,dados){
  let id=null,finalizando=false;
  try{
   id=await lote("INICIAR",escopo,null,{arquivo,total:dados.rows.length,issues:dados.issues.length,name:dados.name,linhas:dados.linhas});
   let seq=0,ri=0,ii=0;
   while(ri<dados.rows.length||ii<dados.issues.length){
    if(!active())throw Error("Importação interrompida.");
    const rows=dados.rows.slice(ri,ri+2000),issues=dados.issues.slice(ii,ii+1000);
    if(await lote("ENVIAR",escopo,id,{seq,rows,issues})!==true)throw Error("Lote não confirmado.");
    ri+=rows.length;ii+=issues.length;seq++;
    etapa("Gravando no Supabase • "+num(ri)+" / "+num(dados.rows.length)+" linhas",100*(ri+ii)/(dados.rows.length+dados.issues.length));
   }
   finalizando=true;etapa("Confirmando e finalizando o histórico no Supabase...");
   const result=await lote("FINALIZAR",escopo,id);
   if(result!==id)throw Error("Finalização não confirmada.");
   return id;
  }catch(e){
   if(id&&!finalizando){try{await lote("CANCELAR",escopo,id);}catch(cancelError){throw Error(e.message+" • Não foi possível limpar a importação incompleta. Nenhuma base parcial será exibida.");}}
   if(finalizando){try{const rec=await lote("ABRIR",escopo,id);if(rec?.id===id)return id;}catch(checkError){}throw Error("Não foi possível confirmar a finalização. Consulte o histórico antes de repetir.");}
   throw e;
  }
 }
 function admin(){return active()&&window.usuarioTemVisaoVonny("administrativo");}
 function refreshManagement(){management.hidden=!admin();deleteButton.disabled=!admin()||busy||!scope()||!selectedRecord||selectedRecord.id!==history.value;archiveButton.disabled=!admin()||busy||!scope();}
 function clearData(){imported=null;selectedRecord=null;filtered=[];currentExport=[];controls.hidden=true;results.hidden=true;dashboard.hidden=true;dashboard.replaceChildren();table.replaceChildren();cards.replaceChildren();dashboardButton.disabled=true;attentionButton.disabled=true;}
 function lockManagement(value){busy=value;input.disabled=value||!scope();scopeSelect.disabled=multi||value;history.disabled=value||history.options.length<=1;refreshManagement();}
 async function manageDelete(){
  if(!admin()||busy||!selectedRecord||selectedRecord.id!==history.value)return;
  const record=selectedRecord,chosen=scope();
  if(!confirm("Excluir a importação "+record.arquivo+" do histórico "+(multi?"MÚLTIPLOS DEPÓSITOS":depositoNome(chosen))+"? Ela deixará de participar dos relatórios e será preservada em Importações excluídas."))return;
  lockManagement(true);let done=false;
  try{if(await rpc("vn_deposito_gerenciar",{escopo:chosen,ref:record.id,acao:"EXCLUIR"})!==true)throw Error("Exclusão não confirmada.");
    done=true;window.registrarHistoricoVonny?.("EXCLUIR","Importação arquivada: "+record.arquivo+" • "+chosen,"AUDITORIA DE DEPÓSITOS");clearData();historyItems=[];history.replaceChildren();await loadHistory();
    if(active())status.textContent="Importação excluída e arquivada. "+status.textContent;
  }catch(e){if(active())status.textContent=(done?"Exclusão confirmada; falha ao atualizar a lista: ":"Exclusão não confirmada: ")+e.message;}
  finally{lockManagement(false);}
 }
 async function openArchive(){
  if(!admin()||busy||!scope())return;
  const chosen=scope();lockManagement(true);
  try{
   const items=await rpc("vn_deposito_excluidas",{escopo:chosen});if(!admin()||chosen!==scope())return;
   const dlg=el("dialog",null,root,"margin:auto;width:min(92vw,850px);max-height:80vh;overflow:auto;padding:22px;border:1px solid var(--border-color);border-radius:14px;background:var(--bg-card);color:var(--text-dark);");
   const close=button("Fechar",dlg,()=>dlg.close());close.style.float="right";
   el("h3","Importações excluídas",dlg,"color:var(--primary);margin-bottom:10px;");
   el("p",(multi?"Múltiplos depósitos":depositoNome(chosen))+" • arquivos arquivados, não incluídos nos indicadores. Até 100 registros recentes.",dlg,"font-size:13px;margin-bottom:14px;");
   const notice=el("p","",dlg);
   const wrap=el("div",null,dlg,"overflow:auto;");
   const t=el("table",null,wrap,"width:100%;border-collapse:collapse;font-size:12px;");
   const hr=el("tr",null,el("thead",null,t));["Arquivo","Importado em","Excluído em","Linhas","Ação"].forEach(v=>el("th",v,hr,"text-align:center;padding:8px;"));
   const tbody=el("tbody",null,t);const date=v=>new Date(v).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"});
   if(!items.length)notice.textContent="Nenhuma importação excluída neste histórico.";
   for(const a of items){const tr=el("tr",null,tbody);[a.arquivo,date(a.criado_em),date(a.excluido_em),num(a.linhas)].forEach(v=>el("td",v,tr,"text-align:center;padding:8px;border-top:1px solid var(--border-color);"));
    const td=el("td",null,tr,"text-align:center;padding:8px;");const btn=button("Restaurar",td,async()=>{
      if(!admin()||busy||scope()!==chosen||!confirm("Restaurar "+a.arquivo+" ao histórico original?"))return;
      lockManagement(true);close.disabled=true;tbody.querySelectorAll("button").forEach(b=>b.disabled=true);let done=false;
      try{if(await rpc("vn_deposito_gerenciar",{escopo:chosen,ref:a.id,acao:"RESTAURAR"})!==true)throw Error("Restauração não confirmada.");
       done=true;window.registrarHistoricoVonny?.("RESTAURAR","Importação restaurada: "+a.arquivo+" • "+chosen,"AUDITORIA DE DEPÓSITOS");await loadHistory(a.id);if(active())status.textContent="Importação restaurada. "+status.textContent;dlg.close();
      }catch(e){notice.textContent=(done?"Restauração confirmada; recarregue a página: ":"Restauração não confirmada: ")+e.message;if(done)btn.remove();}
      finally{lockManagement(false);close.disabled=false;tbody.querySelectorAll("button").forEach(b=>b.disabled=false);}
    });
   }
   dlg.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
   dlg.addEventListener("close",()=>dlg.remove(),{once:true});dlg.showModal();
  }catch(e){status.textContent="Não foi possível consultar as excluídas: "+e.message;}
  finally{lockManagement(false);}
 }
 function useData(record){if(!active())return;if(record.escopo!==scope())return;selectedRecord=record;imported=record.dados;for(const row of imported.rows)row.grupo=grupoCodigo(row.grupo);fill(dep,imported.rows.map(r=>r.deposito),multi?"":scope());dep.disabled=!multi;fill(centro,imported.rows.map(r=>r.centro));fill(grupo,imported.rows.map(r=>r.grupo));controls.hidden=false;dashboardButton.disabled=false;attentionButton.disabled=false;status.textContent=record.arquivo+" • "+new Date(record.criado_em).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})+" • "+num(imported.rows.length)+" linhas válidas • "+num(imported.issues.length)+" ocorrências • Salvo no Supabase";render();}
 async function loadHistory(id,local){const chosen=scope();if(!chosen)return;const items=await rpc("vn_deposito_historico_escopo",{escopo:chosen});if(!active()||chosen!==scope())return;historyItems=items;history.replaceChildren(new Option("Selecione uma importação",""));for(const a of items)history.add(new Option(new Date(a.criado_em).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})+" — "+a.arquivo+" ("+num(a.linhas)+" linhas)",a.id));history.disabled=!items.length;if(items.length){history.value=id&&items.some(a=>a.id===id)?id:items[0].id;const rec=await abrirBase(chosen,history.value,history.value===id?local:null);if(rec)useData(rec);}else{clearData();status.textContent="Nenhuma importação salva neste histórico. Importe o primeiro Excel.";}refreshManagement();}
 history.onchange=async()=>{if(busy)return;if(!history.value){clearData();refreshManagement();return;}busy=true;refreshManagement();history.disabled=true;input.disabled=true;scopeSelect.disabled=true;try{const rec=await abrirBase(scope(),history.value);if(!rec)throw Error("Importação não encontrada.");useData(rec);}catch(e){status.textContent=e.message;}finally{busy=false;history.disabled=false;input.disabled=!scope();scopeSelect.disabled=multi;refreshManagement();}};
 
 scopeSelect.onchange=async()=>{if(busy)return;busy=true;refreshManagement();scopeSelect.disabled=true;input.disabled=true;history.disabled=true;imported=null;selectedRecord=null;historyItems=[];history.replaceChildren();controls.hidden=true;results.hidden=true;dashboard.hidden=true;cards.replaceChildren();dashboardButton.disabled=true;attentionButton.disabled=true;status.textContent=scope()?"Consultando histórico do depósito...":"Selecione um depósito antes de importar.";try{if(scope())await loadHistory();}catch(e){status.textContent=e.message;}finally{busy=false;scopeSelect.disabled=multi;input.disabled=!scope();refreshManagement();}};
 let library;
 function lib(){return library||(library=import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs").catch(e=>{library=null;throw Error("Não foi possível carregar o leitor de Excel. Confira a conexão.");}));}
 input.onchange=async()=>{const file=input.files?.[0];if(!file||busy||!scope())return;busy=true;refreshManagement();input.disabled=true;history.disabled=true;scopeSelect.disabled=true;status.textContent="Lendo planilha...";
 try{
   if(!/\.xlsx$/i.test(file.name)||file.size>50*1024*1024)throw Error("Selecione um .xlsx de até 50 MB.");
   abrirLoading(file);
   const found=[await lerArquivoWorker(file)];
   etapa("Validando os depósitos e separando o estoque em trânsito...");
   if(!found[0].rows.length)throw Error("Nenhuma linha válida encontrada.");const codigos=found[0].depositosOriginais;const invalidos=codigos.filter(c=>!Object.prototype.hasOwnProperty.call(DEPOSITOS,c));if(invalidos.length)throw Error("Depósito desconhecido ou vazio: "+invalidos.map(c=>c||"(vazio)").join(", "));if(!multi&&codigos.some(c=>c!==scope()))throw Error("Arquivo incompatível com "+depositoNome(scope())+". Encontrado: "+codigos.map(depositoNome).join("; ")+". Nenhum dado foi salvo.");if(multi&&new Set(found[0].rows.map(r=>r.deposito)).size<2)throw Error("O relatório múltiplo precisa conter linhas válidas de pelo menos dois depósitos.");
   if(!root.isConnected||!window.usuarioTemVisaoVonny(permissao))return;
   const omitidas=found[0].linhas-found[0].rows.length;const transito=found[0].rows.reduce((n,r)=>n+(r.deposito==="EM_TRANSITO"?1:0),0);etapa("Validação concluída. Confirme a gravação.");
   if(!confirm("Salvar "+num(found[0].rows.length)+" linhas no histórico "+(multi?"MÚLTIPLOS DEPÓSITOS":depositoNome(scope()))+" de HOMOLOGAÇÃO?\n"+num(transito)+" linhas em trânsito sem depósito físico.\n"+num(omitidas)+" linhas inválidas não serão somadas; consulte Qualidade dos dados.\nA importação anterior será preservada.")){status.textContent="Importação cancelada; base anterior preservada.";return;}
   etapa("Preparando gravação em lotes no Supabase...",0);
   const id=await salvarBase(scope(),file.name,found[0]);
   window.registrarHistoricoVonny?.("ADICIONAR","Importação SAP confirmada: "+file.name+" • "+scope()+" • "+num(found[0].rows.length)+" linhas.","AUDITORIA DE DEPÓSITOS");
   etapa("Importação confirmada. Preparando os indicadores...");
   await loadHistory(id,found[0]);
 }catch(e){status.textContent="Importação não confirmada: "+(e.message||"Falha na leitura.")+" • base anterior preservada.";}finally{fecharLoading();busy=false;input.value="";input.disabled=!scope();scopeSelect.disabled=multi;history.disabled=history.options.length<=1;refreshManagement();}};
 function kpi(label,value,detail){const c=panel(cards);c.classList.add("vn-audit-kpi");el("div",label,c,"font-size:11px;font-weight:700;text-transform:uppercase;opacity:.8");const v=el("div",value,c,"font-weight:800;font-size:clamp(16px,1.4vw,23px);color:var(--primary);margin:8px 0;line-height:1.25;overflow-wrap:anywhere;white-space:normal;");v.title=value;el("div",detail,c,"font-size:11px;opacity:.75;overflow-wrap:anywhere;");}
 const ordenacaoPorVisao=new Map();
 function draw(headers,rows,details){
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
    draw(headers,rows,details);
    table.querySelectorAll("thead button")[col]?.focus({preventScroll:true});
   };
  });
  const tb=el("tbody",null,table);
  ordenadas.slice(0,500).forEach(r=>{const tr=el("tr",null,tb);r.forEach((v,i)=>{
    const td=el("td",null,tr,"text-align:center;padding:8px 10px;border-bottom:1px solid var(--border-color);");
    if(details&&headers[i]==="Lojas distintas"){const b=button(num(v)+" lojas ↗",td,()=>openStores(details.get(r)));b.style.margin="0";b.title="Ver lojas, saldos e valores";}else td.textContent=typeof v==="number"?(/valor|val\.utiliz/i.test(headers[i])?money(v):num(v)):String(v??"");
  });});
  footer.textContent=num(rows.length)+" registros • "+(ordem?"Ordenado por "+headers[ordem.col]+" ("+(ordem.direction===1?"crescente":"decrescente")+") • ":"")+"exibição limitada a 500; exportação inclui todos os resultados na mesma ordem.";
 }
 function render(){
  if(!imported||!root.isConnected||!window.usuarioTemVisaoVonny(permissao))return;
  const term=norm(busca.value),context=imported.rows.filter(r=>(!dep.value||r.deposito===dep.value)&&(!grupo.value||r.grupo===grupo.value)&&(!term||norm(r.material+" "+r.descricao).includes(term)));
  filtered=context.filter(r=>!centro.value||r.centro===centro.value);
  const total=filtered.reduce((a,r)=>({q:a.q+r.quantidade,v:a.v+r.valor,t:a.t+r.transito}),{q:0,v:0,t:0});
  const f=Math.max(1.1,Number(fator.value)||2),m=Math.max(0,Number(minimo.value)||0);
  const alerts=gaps(context,f,m).filter(r=>!centro.value||r.centro===centro.value);
  cards.replaceChildren();kpi("Saldo no depósito",num(total.q),"Utilização livre; não é perda automaticamente");kpi("Valor acumulado",money(total.v),"Val.utiliz.livre");kpi("Lojas",num(new Set(filtered.map(r=>r.centro)).size),"Centros no filtro");kpi("Materiais",num(new Set(filtered.map(r=>r.material)).size),"Materiais distintos");kpi("Alertas comparativos",num(alerts.length),"Investigar, não concluir erro");kpi("Em trânsito",num(total.t),"Saldo informado pelo SAP");if((multi&&!dep.value)||dep.value==="0050"){const perdas=filtered.reduce((acc,r)=>r.deposito==="0050"?{q:acc.q+r.quantidade,v:acc.v+r.valor}:acc,{q:0,v:0});kpi("Saldo de perdas • 0050",num(perdas.q),"Apenas depósito 0050");kpi("Valor de perdas • 0050",money(perdas.v),"Saldo valorizado, não perda do período");}
  dashboard.hidden=!(showDash||showAttention);results.hidden=showDash||showAttention; if(showDash)drawDash(filtered,alerts);if(showAttention)drawAttention(filtered,alerts); const v=mode.value;title.textContent=mode.selectedOptions[0].text;
  if(v==="gaps")draw(["Depósito","Centro","Material","Descrição","Qtd.","Mediana pares","Excesso","Múltiplo","Outras lojas","Valor (R$)"],alerts.map(a=>[depositoNome(a.deposito),a.centro,a.material,a.descricao,a.quantidade,a.mediana,a.excesso,Number(a.razao.toFixed(2)),a.pares,Number(a.valor.toFixed(2))]));
  else if(["lojas","produtos","grupos"].includes(v)){
   const key=v==="lojas"?r=>r.centro:v==="produtos"?r=>r.material:r=>r.grupo;
   const ranked=aggregate(filtered,key).sort((a,b)=>b.valor-a.valor), details=new Map(),byKey=new Map();
   if(v!=="lojas")for(const x of filtered){const k=key(x);if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(x);}
   const rows=ranked.map(a=>{const row=[v==="grupos"?grupoNome(a.chave):a.chave,...(v==="produtos"?[a.descricao]:[]),a.quantidade,a.transito,Number(a.valor.toFixed(2)),a.produtos.size,...(v==="lojas"?[]:[a.centros.size])];if(v!=="lojas")details.set(row,{title:v==="grupos"?grupoNome(a.chave):a.material+" — "+a.descricao,rows:byKey.get(a.chave)});return row;});
   draw([v==="lojas"?"Centro":v==="produtos"?"Material":"Grupo",...(v==="produtos"?["Descrição"]:[]),"Qtd.","Em trânsito","Valor (R$)","Materiais distintos",...(v==="lojas"?[]:["Lojas distintas"])],rows,details);
  }
  else if(v==="depositos"){const a=aggregate(filtered,r=>r.deposito).sort((a,b)=>b.valor-a.valor);draw(["Depósito","Qtd.","Em trânsito","Valor (R$)","Materiais distintos","Lojas distintas"],a.map(x=>[depositoNome(x.chave),x.quantidade,x.transito,Number(x.valor.toFixed(2)),x.produtos.size,x.centros.size]));}
  else if(v==="qualidade"){title.textContent="Qualidade dos dados — inconsistências do relatório";draw(["Linha","Material","Centro","Ocorrência"],imported.issues.filter(a=>!centro.value||a.centro===centro.value).map(a=>[a.linha,a.material,a.centro,a.motivo]));}
  else{const r=v==="transito"?filtered.filter(r=>r.transito!==0):filtered;draw(fields.map(f=>f[1]),r.map(a=>fields.map(([k])=>k==="grupo"?grupoNome(a[k]):k==="deposito"&&a[k]==="EM_TRANSITO"?"Em trânsito":a[k])));}
 }
 function openStores(info){
  if(!info||!active())return;
  const dlg=el("dialog",null,root,"margin:auto;max-width:min(92vw,780px);max-height:80vh;overflow:auto;padding:22px;border:1px solid var(--border-color);border-radius:14px;background:var(--bg-card);color:var(--text-dark);");
  const close=button("Fechar",dlg,()=>dlg.close());close.style.float="right";
  el("h3",info.title,dlg,"color:var(--primary);margin:8px 0 14px;");
  const stores=aggregate(info.rows,r=>r.centro).sort((a,b)=>b.valor-a.valor);
  el("p",stores.length+" centros na seleção atual. Valores e saldos da extração selecionada.",dlg,"margin-bottom:12px;font-size:13px;");
  const t=el("table",null,dlg,"width:100%;border-collapse:collapse;");
  const h=el("tr",null,el("thead",null,t));["Centro","Quantidade","Valor","Materiais"].forEach(x=>el("th",x,h,"text-align:center;padding:10px;"));
  const body=el("tbody",null,t);stores.forEach(a=>{const tr=el("tr",null,body);[a.chave,num(a.quantidade),money(a.valor),num(a.produtos.size)].forEach(x=>el("td",x,tr,"text-align:center;padding:10px;border-top:1px solid var(--border-color);"));});
  dlg.addEventListener("close",()=>dlg.remove(),{once:true});dlg.showModal();
 }
 function drawAttention(rows,alerts){
  dashboard.replaceChildren();
  el("h3","Painel de atenção • prioridades de auditoria",dashboard,"color:var(--primary);margin-bottom:10px;");
  el("p","Atenção operacional: somente 0050 é depósito de perdas. Os demais saldos devem ser avaliados conforme sua finalidade; valores elevados não comprovam erro nem perda nova.",dashboard,"font-size:13px;margin-bottom:14px;");
  const grid=el("div",null,dashboard,"display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:14px;");
  const pairs=aggregate(rows,r=>JSON.stringify([r.deposito,r.centro,r.material]));
  function mini(title,items,metric,format){
   const c=panel(grid);el("h4",title,c,"margin-bottom:10px;");
   const t=el("table",null,c,"width:100%;border-collapse:collapse;font-size:12px;");
   const h=el("tr",null,el("thead",null,t));["Depósito","Centro","Material","Indicador"].forEach(x=>el("th",x,h,"text-align:center;padding:8px;"));
   const body=el("tbody",null,t);
   items.slice().filter(x=>metric(x)>0).sort((a,b)=>metric(b)-metric(a)).slice(0,10).forEach(a=>{const tr=el("tr",null,body);el("td",a.deposito,tr,"padding:7px;text-align:center;border-top:1px solid var(--border-color);");const x=el("td",a.centro,tr,"padding:7px;text-align:center;border-top:1px solid var(--border-color);");const desc=el("td",null,tr,"padding:7px;text-align:center;border-top:1px solid var(--border-color);");el("strong",a.material,desc);el("div",a.descricao,desc,"font-size:11px;white-space:normal;");el("td",format(metric(a)),tr,"padding:7px;text-align:center;font-weight:700;color:var(--primary);border-top:1px solid var(--border-color);");});
   if(!body.childNodes.length)el("p","Sem registros positivos.",c,"font-size:12px;");
  }
  mini("Maior saldo por loja e material",pairs,a=>a.quantidade,num);
  mini("Maior valor de estoque por loja e material",pairs,a=>a.valor,money);
  if(rows.some(r=>r.deposito==="0050")){const perdas=pairs.filter(r=>r.deposito==="0050");mini("0050 • maiores saldos de perdas",perdas,a=>a.quantidade,num);mini("0050 • maior valor de perdas",perdas,a=>a.valor,money);}
  mini("Maiores excessos acima da mediana",alerts,a=>a.excesso,num);
  const h=panel();dashboard.appendChild(h);
  el("h4","Histórico de presença e crescimento",h);
  el("p","Compara até 10 importações, uma por dia de envio (horário de Brasília), até a base selecionada. Datas de envio não são necessariamente datas da extração SAP. Não confundir saldo persistente com perda recorrente.",h,"font-size:12px;margin:8px 0;");
  const out=el("div",null,h);
  const b=button("Analisar histórico",h,async()=>{
   b.disabled=true;out.textContent="Consultando importações...";
   try{
    const list=historyItems.filter(i=>new Date(i.criado_em)<=new Date(selectedRecord.criado_em)),days=new Set(), chosen=[];
    for(const i of list){const day=new Date(i.criado_em).toLocaleDateString("en-CA",{timeZone:"America/Sao_Paulo"});if(days.has(day))continue;days.add(day);chosen.push(i);if(chosen.length===10)break;}
    if(chosen.length<2){out.textContent="São necessárias importações em pelo menos dois dias diferentes.";return;}
    const hist=new Map(),snapshotId=selectedRecord.id;
    const filter={scope:scope(),dep:dep.value,centro:centro.value,grupo:grupo.value,term:norm(busca.value)};
    for(const i of chosen.reverse()){
     const rec=i.id===snapshotId?selectedRecord:await abrirBase(filter.scope,i.id);
     if(!active()||!out.isConnected)return;
     if(!rec?.dados?.rows)throw Error("Uma importação não pôde ser recuperada.");
     const source=rec.dados.rows.filter(r=>(!filter.dep||r.deposito===filter.dep)&&(!filter.centro||r.centro===filter.centro)&&(!filter.grupo||grupoCodigo(r.grupo)===filter.grupo)&&(!filter.term||norm(r.material+" "+r.descricao).includes(filter.term)));
     for(const a of aggregate(source,r=>JSON.stringify([r.deposito,r.centro,r.material]))){
      if(!hist.has(a.chave))hist.set(a.chave,{deposito:a.deposito,centro:a.centro,material:a.material,descricao:a.descricao,observacoes:[],presencas:0});
      const item=hist.get(a.chave);item.observacoes.push({id:i.id,q:a.quantidade,v:a.valor});if(a.quantidade>0)item.presencas++;
     }
    }
    if(!out.isConnected)return;
    out.replaceChildren();
    el("p",chosen.length+" dias de importação analisados. Ausência de registro não é tratada como zero. Crescimento líquido calculado somente quando o par aparece nas duas bases extremas.",out,"font-size:12px;margin:10px 0;");
    const first=chosen[0].id,last=chosen[chosen.length-1].id;
    const items=[...hist.values()].map(a=>{const inicio=a.observacoes.find(x=>x.id===first),fim=a.observacoes.find(x=>x.id===last);return {...a,delta:inicio&&fim?fim.q-inicio.q:null,deltaV:inicio&&fim?fim.v-inicio.v:null,atual:fim?.q??null};}).filter(a=>a.presencas>=2||a.delta>0||a.deltaV>0).sort((a,b)=>b.presencas-a.presencas||(b.deltaV??0)-(a.deltaV??0));
    const wrap=el("div",null,out,"overflow:auto;max-height:480px;");const t=el("table",null,wrap,"width:100%;border-collapse:collapse;font-size:12px;");const hr=el("tr",null,el("thead",null,t));
    ["Depósito","Centro","Material","Descrição","Dias com saldo positivo","Saldo final","Variação qtd.","Variação valor"].forEach(x=>el("th",x,hr,"text-align:center;padding:8px;"));
    const tb=el("tbody",null,t);items.slice(0,200).forEach(a=>{const tr=el("tr",null,tb);[a.deposito,a.centro,a.material,a.descricao,a.presencas+" / "+chosen.length,a.atual===null?"—":num(a.atual),a.delta===null?"—":num(a.delta),a.deltaV===null?"—":money(a.deltaV)].forEach(x=>el("td",String(x),tr,"text-align:center;padding:8px;border-top:1px solid var(--border-color);"));});
    el("p",items.length+" pares loja/material identificados • até 200 exibidos. Não soma os saldos de dias diferentes.",out,"font-size:12px;margin-top:10px;");
   }catch(e){if(out.isConnected)out.textContent="Não foi possível analisar: "+e.message;}finally{b.disabled=false;}
  });
 }
 function drawDash(rows,alerts){
  dashboard.replaceChildren();el("h3","Dashboards • base selecionada",dashboard,"margin:0 0 12px;color:var(--primary);");
  const grid=el("div",null,dashboard,"display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:14px;min-width:0;");
  const palette=["#E73582","#8B5CF6","#0E7490","#D97706","#16805A","#64748B","#BE185D","#2563EB"];
  const sorted=(data,value)=>data.filter(a=>value(a)>0).sort((a,b)=>value(b)-value(a));
  function chart(title,data,label,value,format){
   const c=panel(grid);c.classList.add("vn-audit-chart");el("h4",title,c,"margin-bottom:12px;");
   const top=sorted(data,value).slice(0,10),max=Math.max(1,...top.map(value));
   for(const a of top){const line=el("div",null,c,"margin:9px 0;");const caption=el("div",null,line,"display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 10px;font-size:12px;margin-bottom:4px;");el("span",label(a),caption,"overflow-wrap:anywhere;min-width:0;");el("strong",format(value(a)),caption,"overflow-wrap:anywhere;");const track=el("div",null,line,"height:9px;background:var(--pink-light);border-radius:8px;overflow:hidden;");el("div",null,track,"height:100%;background:var(--primary);border-radius:8px;width:"+100*value(a)/max+"%;");}
   if(!top.length)el("p","Sem valores positivos neste filtro.",c,"font-size:12px;");
  }
  function donut(title,data,label,value,format){
   const c=panel(grid);c.classList.add("vn-audit-chart");el("h4",title,c,"margin-bottom:12px;");
   const positive=sorted(data,value),total=positive.reduce((sum,x)=>sum+value(x),0);
   if(!total){el("p","Sem valores positivos neste filtro.",c);return;}
   const parts=positive.slice(0,7).map(x=>({name:label(x),v:value(x)}));const rest=positive.slice(7).reduce((sum,x)=>sum+value(x),0);if(rest>0)parts.push({name:"Outros",v:rest});
   let offset=0;const gradient=parts.map((x,i)=>{const start=offset;offset+=x.v/total*100;return palette[i]+" "+start+"% "+offset+"%";}).join(",");
   const ring=el("div",null,c,"width:min(100%,180px);aspect-ratio:1;margin:10px auto 18px;border-radius:50%;display:grid;place-items:center;background:conic-gradient("+gradient+");");
   const center=el("div",null,ring,"width:66%;height:66%;border-radius:50%;background:var(--bg-card);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;box-sizing:border-box;padding:9px;");
   el("span","Total positivo",center,"font-size:10px;");el("strong",format(total),center,"font-size:12px;overflow-wrap:anywhere;max-width:100%;");
   parts.forEach((x,i)=>{const line=el("div",null,c,"display:grid;grid-template-columns:12px minmax(0,1fr) auto;gap:7px;align-items:center;margin:7px 0;font-size:12px;");el("span",null,line,"width:10px;height:10px;border-radius:3px;background:"+palette[i]);el("span",x.name,line,"overflow-wrap:anywhere;");el("strong",(100*x.v/total).toLocaleString("pt-BR",{maximumFractionDigits:1})+"%",line);line.title=format(x.v);});
   el("p","Participação dos valores positivos; negativos ficam fora da distribuição.",c,"font-size:11px;opacity:.75;margin-top:10px;");
  }
  function columns(title,data,label,value,format){
   const c=panel(grid);c.classList.add("vn-audit-chart");el("h4",title,c,"margin-bottom:12px;");
   const top=sorted(data,value).slice(0,10),max=Math.max(1,...top.map(value));
   if(!top.length){el("p","Sem valores positivos neste filtro.",c);return;}
   const wrap=el("div",null,c,"overflow:auto;");const plot=el("div",null,wrap,"display:grid;grid-template-columns:repeat("+top.length+",minmax(46px,1fr));gap:6px;min-width:"+top.length*49+"px;align-items:end;");
   top.forEach((x,i)=>{const col=el("div",null,plot,"display:flex;flex-direction:column;align-items:center;min-width:0;gap:5px;");
    el("span",format(value(x)),col,"font-size:10px;overflow-wrap:anywhere;text-align:center;");const track=el("div",null,col,"height:124px;width:100%;display:flex;align-items:flex-end;justify-content:center;border-bottom:1px solid var(--border-color);");
    el("div",null,track,"height:"+Math.max(1,100*value(x)/max)+"%;width:64%;max-width:38px;background:"+palette[i%palette.length]+";border-radius:5px 5px 0 0;");el("span",label(x),col,"font-size:10px;text-align:center;overflow-wrap:anywhere;");});
  }
  const stores=aggregate(rows,r=>r.centro),groups=aggregate(rows,r=>r.grupo),materials=aggregate(rows,r=>r.material),depos=aggregate(rows,r=>r.deposito);
  if(multi)donut("Distribuição financeira por depósito",depos,a=>depositoNome(a.chave),a=>a.valor,money);
  donut("Composição do saldo por grupo",groups,a=>grupoNome(a.chave),a=>a.quantidade,num);
  chart("Top 10 lojas • valor acumulado",stores,a=>a.chave,a=>a.valor,money);
  chart("Top 10 materiais • valor acumulado",materials,a=>a.material+" · "+a.descricao,a=>a.valor,money);
  columns("Top 10 lojas • estoque em trânsito",stores,a=>a.chave,a=>a.transito,num);
  const counts=new Map();alerts.forEach(a=>counts.set(a.centro,(counts.get(a.centro)||0)+1));
  columns("Alertas comparativos por loja",[...counts].map(([centro,n])=>({centro,n})),a=>a.centro,a=>a.n,num);
  if(rows.some(r=>r.deposito==="0050"))chart("0050 • maiores saldos valorizados por loja",aggregate(rows.filter(r=>r.deposito==="0050"),r=>r.centro),a=>a.chave,a=>a.valor,money);
  el("p","Os gráficos respeitam os filtros atuais. Somente 0050 é depósito de perdas; os demais são estoques ou processos distintos. Os saldos não representam perdas ocorridas no período.",dashboard,"font-size:12px;margin-top:14px;opacity:.8;");
 }
 (async()=>{busy=true;refreshManagement();scopeSelect.disabled=true;input.disabled=true;try{catalogo=await rpc("vn_deposito_grupos");await loadHistory();}catch(e){if(active())status.textContent="Não foi possível recuperar a base: "+e.message;}finally{busy=false;scopeSelect.disabled=multi;input.disabled=!scope();refreshManagement();}})();
};
})();