(function(){
'use strict';
window.initFornecedoresVonny=function(){
 const root=document.getElementById('vnFornecedoresRoot');
 if(!root||!window.usuarioTemVisaoVonny('controladoria-fornecedores'))return;
 const q=s=>root.querySelector(s),file=q('[data-arquivo]'),preview=q('[data-previa]'),status=q('[data-importacao-estado]'),send=q('[data-importar]'),modal=q('dialog'),stage=q('[data-etapa]'),bar=q('progress');
 const MAX=500000,BATCH=2000,fmt=n=>Number(n).toLocaleString('pt-BR'),pause=ms=>new Promise(r=>setTimeout(r,ms));
 let rows=[],name='',busy=false,job=null,client=null,storageKey=null,importEnabled=false;file.disabled=true;
 const keys=['produto','descricao','fornecedor_codigo','fornecedor','grupo_codigo','grupo','ean'];
const aliases=[['produto','material','cod mater','codigo material','codigo produto'],['descricao','texto breve de material','descricao produto'],['fornecedor codigo','codigo fornecedor','cod fornecedor','codfornecedor'],['fornecedor','nome fornecedor','razao social'],['grupo codigo','codigo grupo','grupo mercadoria codigo','grupo de mercadoria'],['grupo','descricao grupo','grupo de mercadorias','desc grupo de mercadoria','descricao grupo de mercadoria'],['ean','codigo ean','codigo de barras']];
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

 function progress(label,pct){busy=true;file.disabled=true;send.disabled=true;stage.textContent=label;if(pct==null)bar.removeAttribute('value');else{bar.max=100;bar.value=pct;}if(!modal.open)modal.showModal();}
 function finish(){busy=false;file.disabled=!importEnabled;send.disabled=(!importEnabled&&!job)||(!rows.length&&!job);send.textContent=job?'Retomar / consultar importação':'Confirmar importação';if(modal.open)modal.close();}
 function reset(){rows=[];job=null;file.value='';preview.replaceChildren();q('[data-previa-wrap]').hidden=true;try{if(storageKey)localStorage.removeItem(storageKey);}catch(_){}}
 async function connect(){
  if(!window.usuarioTemVisaoVonny('controladoria-fornecedores'))throw Error('Acesso negado.');
  client=obterClienteSupabase();
  if(!client||new URL(client.supabaseUrl).hostname!=='jbpckngsrpkkiibpevwb.supabase.co')throw Error('Ambiente de produção não confirmado.');
  const {data,error}=await client.auth.getSession();if(error||!data?.session?.user?.id)throw Error('Sessão expirada. Entre novamente.');
  storageKey='vn-fornecedores-producao-job:'+data.session.user.id;
 }

 const dateLabel=v=>v?new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(new Date(v)):'—';
 function cellRow(body,values,tag='td'){const tr=document.createElement('tr');for(const value of values){const td=document.createElement(tag);td.textContent=value??'—';if(tag==='th')td.scope='col';tr.append(td);}body.append(tr);}
 function labelCount(v){return v==null?'—':fmt(v);}
 let refreshing=false;
 async function refreshPanel(){
  if(refreshing||!root.isConnected)return;refreshing=true;const button=q('[data-atualizar]');button.disabled=true;
  const msg=q('[data-painel-estado]');msg.textContent='Consultando cadastro…';
  try{
   await connect();const {data,error}=await client.rpc('vn_fornecedores_painel_producao');if(error||!data)throw Error(error?.message||'Resposta indisponível');
   if(!root.isConnected)return;
   importEnabled=data.importacao_disponivel===true;file.disabled=busy||!importEnabled;send.disabled=busy||(!importEnabled&&!job)||(!rows.length&&!job);q('[data-import-gate]').hidden=importEnabled;
   for(const el of root.querySelectorAll('[data-total]'))el.textContent=labelCount(data.totais?.[el.dataset.total]);
   const hist=Array.isArray(data.historico)?data.historico:[];const body=q('[data-historico]');body.replaceChildren();
   q('[data-historico-estado]').textContent=hist.length?'Exibindo '+fmt(hist.length)+' de '+fmt(data.totais.importacoes)+' importações concluídas (mais recentes).':'Nenhuma importação concluída.';
   q('[data-historico-wrap]').hidden=!hist.length;
   for(const h of hist)cellRow(body,[dateLabel(h.criado_em),h.arquivo,h.autor,labelCount(h.linhas),labelCount(h.resumo?.produtos),labelCount(h.resumo?.fornecedores),'Consolidada']);
   const latest=hist[0];q('[data-ultima]').hidden=!latest;q('[data-ultima-status]').hidden=!latest;
   if(latest){const v={arquivo:latest.arquivo,data:dateLabel(latest.criado_em),autor:latest.autor,linhas:labelCount(latest.linhas),produtos:labelCount(latest.resumo?.produtos),fornecedores:labelCount(latest.resumo?.fornecedores)};for(const [k,val] of Object.entries(v))q('[data-ultimo="'+k+'"]').textContent=val;msg.textContent='Arquivo importado e consolidado no banco de produção.';}
   else msg.textContent='Nenhum arquivo importado até o momento.';
  }catch(e){importEnabled=false;file.disabled=true;send.disabled=!job;q('[data-import-gate]').hidden=false;msg.textContent='Não foi possível atualizar os dados: '+(e.message||String(e));}
  finally{refreshing=false;button.disabled=false;}
 }
 q('[data-atualizar]').onclick=()=>void refreshPanel();
 const form=q('[data-consulta]'),tipo=q('[data-tipo]'),busca=q('[data-busca]'),consultaEstado=q('[data-consulta-estado]'),consultaBody=q('[data-consulta-body]'),consultaHead=q('[data-consulta-head]'),consultaWrap=q('[data-consulta-wrap]');
 let searching=false;
 tipo.onchange=()=>{busca.placeholder=tipo.value==='produto'?'Código, descrição ou EAN':'Código ou nome do fornecedor';consultaWrap.hidden=true;consultaEstado.textContent='Informe pelo menos 2 caracteres.';};
 form.onsubmit=async e=>{
  e.preventDefault();if(searching)return;const term=busca.value.trim(),kind=tipo.value;if(term.length<2){consultaEstado.textContent='Informe pelo menos 2 caracteres.';return;}
  searching=true;const btn=form.querySelector('button');btn.disabled=true;tipo.disabled=true;busca.disabled=true;consultaWrap.hidden=true;consultaEstado.textContent='Pesquisando no cadastro…';
  try{
   await connect();const {data,error}=await client.rpc('vn_fornecedores_consulta_producao',{p_tipo:kind,p_busca:term});if(error)throw Error(error.message);if(!root.isConnected)return;
   consultaHead.replaceChildren();consultaBody.replaceChildren();
   const found=Array.isArray(data)?data:[];
   if(kind==='produto'){cellRow(consultaHead,['Código','Descrição','Grupo','EAN','Fornecedores'],'th');for(const r of found)cellRow(consultaBody,[r.codigo,r.descricao,r.grupo,r.ean,r.fornecedores]);}
   else{cellRow(consultaHead,['Código','Fornecedor'],'th');for(const r of found)cellRow(consultaBody,[r.codigo,r.nome]);}
   consultaWrap.hidden=!found.length;
   consultaEstado.textContent=found.length?(found.length===50?'Exibindo até 50 resultados. Refine a pesquisa se necessário.':fmt(found.length)+' resultado(s).')+(kind==='produto'?' Até 10 EANs e 10 fornecedores exibidos por produto.':''):'Nenhum registro encontrado.';
  }catch(e){consultaEstado.textContent='Falha na consulta: '+(e.message||String(e));}
  finally{searching=false;btn.disabled=false;tipo.disabled=false;busca.disabled=false;}
 };
 async function rpc(acao,params={}){
  let failure;
  for(let attempt=0;attempt<3;attempt++){
   try{const {data,error}=await client.rpc('vn_fornecedores_lote_producao',{p_acao:acao,p_id:job,...params});
    if(error){if(error.code&&/^P0001$|^22|^23|^42/.test(error.code))throw Object.assign(Error(error.message),{definitivo:true});throw Error(error.message||'Falha de comunicação');}
    if(!data)throw Error('Resposta vazia do servidor');return data;
   }catch(e){if(e.definitivo)throw e;failure=e;if(attempt<2)await pause(1000*(attempt+1));}
  }
  throw failure;
 }
 function showResult(r){
  if(r.estado==='erro'){
   const msg=r.erro||'Falha na consolidação.';
   reset();throw Object.assign(Error('Consolidação rejeitada: '+msg+'. Nenhum registro deste arquivo foi consolidado.'),{definitivo:true});
  }
  if(r.estado!=='concluido')return false;
  const d=r.resumo;status.textContent='Importação concluída: '+fmt(d.linhas)+' linhas, '+fmt(d.produtos)+' produtos e '+fmt(d.fornecedores)+' fornecedores.';
  reset();void refreshPanel();return true;
 }
 async function monitor(r){
  const deadline=Date.now()+15*60*1000;
  while(!showResult(r)){
   if(r.estado!=='fila')throw Error('Envio ainda incompleto. Retome a importação.');
   progress('100% dos registros recebidos. Consolidando no banco de produção… Aguarde a confirmação.',null);
   if(Date.now()>deadline)throw Error('A consolidação ainda está em processamento. Consulte novamente.');
   await pause(2500);r=await rpc('status');
  }
 }
 modal.addEventListener('cancel',e=>e.preventDefault());
 file.onchange=async()=>{
  if(busy||!importEnabled)return;
  if(job){status.textContent='Existe uma importação em andamento. Use Retomar / consultar importação antes de selecionar outro arquivo.';file.value='';return;}
  rows=[];preview.replaceChildren();q('[data-previa-wrap]').hidden=true;send.disabled=true;const f=file.files[0];if(!f)return;
  try{
   progress('Lendo arquivo Excel…',null);await pause(50);
   if(!/\.(xlsx|xlsm)$/i.test(f.name))throw Error('Selecione um arquivo .xlsx ou .xlsm.');
   const X=await import('https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs');
   const wb=X.read(await f.arrayBuffer(),{type:'array',dense:true,cellFormula:false,cellHTML:false,cellStyles:false});
   const sheet=wb.Sheets[wb.SheetNames[0]];if(!sheet||!sheet['!ref'])throw Error('Planilha vazia.');
   const range=X.utils.decode_range(sheet['!ref']);
   const read=(start,end)=>X.utils.sheet_to_json(sheet,{header:1,raw:false,defval:'',blankrows:true,range:{s:{r:start,c:0},e:{r:end,c:range.e.c}}});
   const head=read(0,Math.min(29,range.e.r));let h=-1,idx=[];
   for(let i=0;i<head.length;i++){const n=head[i].map(norm);const ix=aliases.map(a=>n.findIndex(v=>a.includes(v)));if(ix.slice(0,6).every(v=>v>=0)){h=i;idx=ix;break;}}
   if(h<0)throw Error('Cabeçalho não reconhecido. Confira os seis campos obrigatórios.');
   const parsed=[];
   for(let start=h+1;start<=range.e.r;start+=BATCH){
    const end=Math.min(range.e.r,start+BATCH-1),data=read(start,end);
    for(let i=0;i<data.length;i++){
     const r=data[i];if(!r.some(v=>String(v).trim()))continue;
     const obj=Object.fromEntries(keys.map((k,j)=>[k,String(r[idx[j]]??'').trim()]));
     if(keys.slice(0,6).some(k=>!obj[k]))throw Error('Campos obrigatórios ausentes na linha '+(start+i+1));
     parsed.push(obj);if(parsed.length>MAX)throw Error('Limite de 500.000 registros excedido.');
    }
    const pct=Math.floor(100*(end-h)/Math.max(1,range.e.r-h));progress('Validando arquivo: '+pct+'% — '+fmt(parsed.length)+' registros encontrados.',pct);await pause(0);
   }
   if(!parsed.length)throw Error('Nenhum registro encontrado após o cabeçalho.');
   rows=parsed;name=f.name;
   for(const r of rows.slice(0,100)){const tr=document.createElement('tr');for(const k of keys){const td=document.createElement('td');td.textContent=r[k];tr.append(td);}preview.append(tr);}
   q('[data-previa-wrap]').hidden=false;status.textContent=fmt(rows.length)+' registros válidos para envio. Prévia de até 100 linhas. Nenhum dado consolidado. Conflitos de código serão verificados no banco.';
  }catch(e){rows=[];status.textContent=e.message||String(e);}finally{finish();}
 };
 send.onclick=async()=>{
  if(busy||(!importEnabled&&!job)||(!rows.length&&!job))return;
  try{
   progress('Conectando ao banco de produção…',null);await connect();
   if(!job)job=crypto.randomUUID();
   let r=rows.length?await rpc('iniciar',{p_arquivo:name,p_total:rows.length}):await rpc('status');
   if(showResult(r))return;
   if(r.estado==='recebendo'){
    if(!rows.length||r.total!==rows.length)throw Error('Arquivo original indisponível. Esta importação não foi consolidada.');
    for(let offset=r.recebidas;offset<rows.length;){
     const pct=Math.floor(100*offset/rows.length);
     progress('Enviando lotes: '+pct+'% — '+fmt(offset)+' de '+fmt(rows.length)+' registros recebidos.',pct);
     r=await rpc('lote',{p_inicio:offset,p_linhas:rows.slice(offset,offset+BATCH)});
     if(r.recebidas<=offset||r.recebidas>rows.length)throw Error('Confirmação de lote inválida.');
     offset=r.recebidas;
    }
    progress('100% dos registros recebidos. Solicitando consolidação…',100);
    try{localStorage.setItem(storageKey,job);}catch(_){}
    r=await rpc('finalizar');
   }
   await monitor(r);
  }catch(e){status.textContent=(job?'Importação ainda não confirmada. Use Retomar / consultar importação. ':'')+(e.message||String(e));}
  finally{finish();}
 };
 // Recuperar confirmação de uma consolidação mesmo após fechar ou recarregar a página.
 (async()=>{let restoring=false;try{await connect();void refreshPanel();const pending=localStorage.getItem(storageKey);if(pending&&!busy&&!rows.length){restoring=true;job=pending;progress('Consultando importação anterior…',null);let r=await rpc('status');if(r.estado==='recebendo'&&r.recebidas===r.total)r=await rpc('finalizar');await monitor(r);}}catch(e){if(job){if(e.definitivo&&/não encontrada|expirada/.test(e.message))reset();status.textContent=e.message||String(e);}}finally{if(restoring)finish();}})();
};
})();