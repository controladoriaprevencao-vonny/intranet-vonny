/* Inventários Vonný — piloto em homologação, sem gravação de dados. */
(function (global) {
'use strict';
const LIMIT=50000, PAGE=100;
const SAP=['EAN','Cod. Mater','Texto breve de material','Util Livre','Depósito','Centro','Pr. médio','Vlr.Ut.Liv','GP Mercad','Denom.Grup'];
const FINAL=[...SAP.slice(0,4),'Contagem','Divergência','Validade','Situação',...SAP.slice(4)];
const clean=v=>String(v??'').trim();
const normalize=v=>clean(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases=[['ean','codigoean','codigo de barras'],['codmater','material','codigomaterial'],['textobrevedematerial','textobrevematerial','descricao'],['utillivre','utilizacaolivre','estoque'],['deposito'],['centro','loja'],['prmedio','precomedio'],['vlrutliv','valutilizlivre'],['gpmercad','grupodemercadorias'],['denomgrup','denominacaogrupo']].map(a=>a.map(normalize));
function number(v,label,optional=false){
 if(v===null||v===undefined||clean(v)===''){if(optional)return null;throw Error(label+': informe um número.');}
 let s=typeof v==='number'?v:clean(v).replace(/^R\$\s*/,'').replace(/\s/g,'');
 if(typeof s==='string'){
  if(s.includes(',')){if(!/^[+-]?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?$/.test(s))throw Error(label+': número inválido.');s=s.replace(/\./g,'').replace(',','.');}
  else if(!/^[+-]?\d+(?:\.\d+)?$/.test(s))throw Error(label+': número inválido.');
 }
 const n=Number(s);if(!Number.isFinite(n))throw Error(label+': número inválido.');return n;
}
function parseDelimited(text){
 text=String(text).replace(/^\uFEFF/,'');const first=text.split(/\r?\n/,1)[0];
 const sep=first.includes('\t')?'\t':first.includes(';')?';':',';
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else if(quoted||!cell)quoted=!quoted;else cell+=c;}
  else if(!quoted&&c===sep){row.push(cell);cell='';}
  else if(!quoted&&(c==='\r'||c==='\n')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}
  else cell+=c;
 }
 if(quoted)throw Error('Texto com aspas não fechadas.');if(cell||row.length){row.push(cell);rows.push(row);}return rows;
}
function importRows(input){
 const rows=input.filter(r=>r.some(v=>clean(v)!==''));
 if(rows.length<2)throw Error('Cole o cabeçalho do SAP e pelo menos uma linha de dados.');
 if(rows.length-1>LIMIT)throw Error('Limite de '+LIMIT.toLocaleString('pt-BR')+' registros excedido. Nenhuma linha foi importada.');
 const cols=rows[0].map(normalize),map=aliases.map(a=>cols.findIndex(x=>a.includes(x)));
 if(map.some(i=>i<0))throw Error('Cabeçalho SAP incompleto. Faltando: '+SAP.filter((_,i)=>map[i]<0).join(', ')+'.');
 if(new Set(map).size!==SAP.length)throw Error('Cabeçalhos duplicados ou ambíguos.');
 const centers=new Set();
 const result=rows.slice(1).map((r,i)=>{
  const x=map.map(j=>r[j]);const line=i+2;
  const material=clean(x[1]),desc=clean(x[2]),dep=clean(x[4]),center=clean(x[5]).toUpperCase();
  if(!material||!desc||!dep||!center)throw Error('Linha '+line+': material, descrição, depósito ou centro em branco.');
  centers.add(center);
  return {id:i+1,ean:clean(x[0]),material,desc,stock:number(x[3],'Linha '+line+' · Util Livre'),dep:/^\d{1,4}$/.test(dep)?dep.padStart(4,'0'):dep,center,price:number(x[6],'Linha '+line+' · Pr. médio',true),value:number(x[7],'Linha '+line+' · Vlr.Ut.Liv',true),group:clean(x[8]),groupName:clean(x[9]),count:null,validity:''};
 });
 if(centers.size!==1)throw Error('A base contém mais de um centro. Importe o saldo de uma única loja por inventário.');
 return result;
}
const diff=r=>r.count===null?null:Math.round((r.count-r.stock)*1e9)/1e9;
const status=r=>r.count===null?'Pendente contagem':diff(r)>0?(r.validity?'Entrada':'Pendente validade'):diff(r)<0?'Saída':'Sem divergência';
function countValue(v){const n=number(v,'Contagem',true);if(n!==null&&n<0)throw Error('A contagem não pode ser negativa.');return n;}
function dateValue(v){
 if(!v)return ''; const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if(!m)throw Error('Data de validade inválida.');
 const d=new Date(v+'T00:00:00Z');if(!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==v||+m[1]<1900)throw Error('Data de validade inválida.');return v;
}
function setCount(r,n){if(r.count!==n){r.count=n;if(diff(r)<=0||diff(r)===null)r.validity='';}}
const dateBR=v=>v?v.split('-').reverse().join('/'):'';
const finalRow=r=>[r.ean,r.material,r.desc,r.stock,r.count??'',diff(r)??'',diff(r)>0?(r.validity?dateBR(r.validity):'COLOCAR VALIDADE'):'',status(r),r.dep,r.center,r.price??'',r.value??'',r.group,r.groupName];
const ready=rows=>rows.length>0&&rows.every(r=>r.count!==null&&(diff(r)<=0||!!r.validity));
const api={parseDelimited,importRows,number,diff,status,countValue,dateValue,setCount,finalRow,ready,LIMIT,SAP,FINAL};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(!global.document)return;
let library;
function excel(){return library||(library=import('https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs').catch(()=>{library=null;throw Error('Não foi possível carregar o leitor de Excel. Confira a conexão ou cole os dados do SAP.');}));}
const allowed=()=>global.usuarioTemVisaoVonny?.('inventarios-vonny')===true;
function init(){
 if(!allowed())return;
 const root=document.getElementById('vnInvRoot');if(!root)return;
 const $=id=>root.querySelector('#'+id);
 let rows=[],view='count',page=0,filtered=[],busy=false;
 const fmt=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:9});
 const current=()=>root.isConnected&&allowed();
 const message=(msg,err=false)=>{if(current()){$('vnInvMsg').textContent=msg;$('vnInvMsg').classList.toggle('vn-inv-error',err);}};
 function resetViews(){view='count';page=0;$('vnInvSearch').value='';$('vnInvStatus').value='all';}
 function importData(data){
  if(!current())return;
  const incoming=importRows(data);
  if(rows.length&&!confirm('Substituir o inventário em andamento? As contagens e validades atuais serão descartadas.'))return;
  rows=incoming;resetViews();$('vnInvPaste').value='';render();message(rows.length.toLocaleString('pt-BR')+' registros importados. Centro '+rows[0].center+'.');
 }
 const el=(tag,text,parent,className)=>{const e=document.createElement(tag);if(text!==null)e.textContent=text;if(className)e.className=className;if(parent)parent.appendChild(e);return e;};
 const cell=(tr,t)=>el('td',String(t??''),tr);
 function renderStats(){
  let counted=0,positive=0,missing=0,negative=0,zero=0;
  for(const r of rows){if(r.count!==null){counted++;const d=diff(r);if(d>0){positive++;if(!r.validity)missing++;}else if(d<0)negative++;else zero++;}}
  const value=(id,n)=>{$(id).textContent=n.toLocaleString('pt-BR');};
  value('vnInvTotal',rows.length);value('vnInvCounted',counted);value('vnInvEntry',positive);value('vnInvMissing',missing);value('vnInvLoss',negative);
  $('vnInvProgress').value=rows.length?counted/rows.length*100:0;
  $('vnInvProgressText').textContent=rows.length?counted.toLocaleString('pt-BR')+' de '+rows.length.toLocaleString('pt-BR')+' contagens realizadas':'Nenhum inventário importado';
  $('vnInvCenter').textContent=rows.length?'Loja / centro: '+rows[0].center:'Aguardando importação';
  $('vnInvExport').disabled=busy||!ready(rows);$('vnInvPrint').disabled=busy||!rows.length;$('vnInvBulk').disabled=busy||!rows.length;$('vnInvClear').disabled=busy||!rows.length;
  $('vnInvFinalHint').textContent=rows.length&&ready(rows)?'Inventário completo. Excel disponível para a Prevenção de Perdas.':'Conclua todas as contagens e informe as validades das sobras para liberar o Excel.';
 }
 function render(){
  if(!current())return;
  renderStats();
  root.querySelectorAll('[data-inv-view]').forEach(b=>{b.classList.toggle('vn-inv-active',b.dataset.invView===view);b.setAttribute('aria-pressed',String(b.dataset.invView===view));});
  $('vnInvStatus').disabled=view==='validity';
  const q=normalize($('vnInvSearch').value),filter=$('vnInvStatus').value;
  filtered=rows.filter(r=>(view!=='validity'||diff(r)>0)&&(!q||[r.ean,r.material,r.desc,r.dep,r.center].some(v=>normalize(v).includes(q)))&&(view==='validity'||filter==='all'||status(r)===filter));
  const pages=Math.max(1,Math.ceil(filtered.length/PAGE));page=Math.min(page,pages-1);
  $('vnInvPage').textContent=(page+1)+' / '+pages+' • '+filtered.length.toLocaleString('pt-BR')+' registro(s)';
  $('vnInvPrev').disabled=page===0;$('vnInvNext').disabled=page>=pages-1;
  const head=$('vnInvHead');head.replaceChildren();const headings=view==='count'?['#','EAN','Cod. Mater','Texto breve de material','Util Livre','Contagem','Situação']:view==='validity'?['#','EAN','Cod. Mater','Texto breve de material','Util Livre','Contagem','Divergência','Validade']:['#',...FINAL];
  headings.forEach(t=>el('th',t,head));
  const body=$('vnInvBody');body.replaceChildren();
  if(!filtered.length){const tr=el('tr',null,body),td=cell(tr,rows.length?'Nenhum registro nesta visão.':'Importe ou cole o relatório SAP para começar.');td.colSpan=headings.length;return;}
  filtered.slice(page*PAGE,(page+1)*PAGE).forEach(r=>{
   const tr=el('tr',null,body);cell(tr,r.id);
   if(view==='final'){finalRow(r).forEach((v,i)=>{const d=cell(tr,typeof v==='number'?fmt.format(v):v);if(i===6&&v==='COLOCAR VALIDADE')d.className='vn-inv-missing';if(i===7)d.className='vn-inv-state '+stateClass(r);});return;}
   [r.ean,r.material,r.desc,fmt.format(r.stock)].forEach(v=>cell(tr,v));
   if(view==='count'){
    const td=cell(tr,'');const input=el('input',null,td);input.type='text';input.inputMode='decimal';input.value=r.count===null?'':String(r.count).replace('.',',');input.setAttribute('aria-label','Contagem do material '+r.material+', linha '+r.id);
    const state=cell(tr,status(r));state.className='vn-inv-state '+stateClass(r);
    input.addEventListener('change',()=>{if(!current())return;try{setCount(r,countValue(input.value));input.value=r.count===null?'':String(r.count).replace('.',',');state.textContent=status(r);state.className='vn-inv-state '+stateClass(r);renderStats();message('Contagem atualizada.');}catch(e){message(e.message,true);input.value=r.count===null?'':String(r.count).replace('.',',');}});
   }else{
    cell(tr,fmt.format(r.count));const d=cell(tr,fmt.format(diff(r)));d.className='vn-inv-state vn-inv-entry';
    const td=cell(tr,'');td.className=r.validity?'':'vn-inv-missing';const input=el('input',null,td);input.type='date';input.min='1900-01-01';input.max='9999-12-31';input.value=r.validity;input.setAttribute('aria-label','Validade do material '+r.material+', linha '+r.id);
    if(!r.validity)el('small','COLOCAR VALIDADE',td);
    input.addEventListener('change',()=>{if(!current())return;try{r.validity=dateValue(input.value);td.className=r.validity?'':'vn-inv-missing';let n=td.querySelector('small');if(r.validity)n?.remove();else if(!n)el('small','COLOCAR VALIDADE',td);renderStats();message('Validade atualizada.');}catch(e){input.value=r.validity;message(e.message,true);}});
   }
  });
 }
 function stateClass(r){return ({'Entrada':'vn-inv-entry','Saída':'vn-inv-loss','Sem divergência':'vn-inv-equal','Pendente validade':'vn-inv-missing','Pendente contagem':'vn-inv-pending'})[status(r)];}
 $('vnInvPaste').addEventListener('paste',e=>{if(!current())return;const data=e.clipboardData?.getData('text/plain');if(!data||!data.includes('\t'))return;e.preventDefault();try{importData(parseDelimited(data));}catch(err){message(err.message,true);}});
 $('vnInvImport').onclick=()=>{if(!current())return;try{importData(parseDelimited($('vnInvPaste').value));}catch(e){message(e.message,true);}};
 $('vnInvFile').onchange=async e=>{if(!current())return;const file=e.target.files?.[0];e.target.value='';if(!file)return;if(file.size>50*1024*1024){message('Arquivo acima de 50 MB.',true);return;}
  try{busy=true;renderStats();message('Lendo o arquivo SAP…');let data;if(/\.xlsx$/i.test(file.name)){const X=await excel();const wb=X.read(await file.arrayBuffer(),{type:'array',cellDates:false});const sheet=wb.Sheets[wb.SheetNames[0]];data=X.utils.sheet_to_json(sheet,{header:1,raw:false,defval:''});const raw=X.utils.sheet_to_json(sheet,{header:1,raw:true,defval:''});const header=data.find(r=>r.some(v=>clean(v)!==''))||[];const numericColumns=[3,6,7].map(i=>header.map(normalize).findIndex(v=>aliases[i].includes(v))).filter(i=>i>=0);data.forEach((row,i)=>{if(row!==header)numericColumns.forEach(j=>{if(typeof raw[i]?.[j]==='number')row[j]=raw[i][j];});});}else if(/\.(csv|tsv|txt)$/i.test(file.name))data=parseDelimited(await file.text());else throw Error('Utilize XLSX, CSV ou TXT.');if(current())importData(data);}
  catch(err){message(err.message,true);}finally{busy=false;if(current())renderStats();}};
 root.querySelectorAll('[data-inv-view]').forEach(b=>b.onclick=()=>{if(!current())return;view=b.dataset.invView;page=0;$('vnInvStatus').value='all';render();});
 $('vnInvSearch').oninput=()=>{page=0;render();};$('vnInvStatus').onchange=()=>{page=0;render();};
 $('vnInvPrev').onclick=()=>{page--;render();};$('vnInvNext').onclick=()=>{page++;render();};
 $('vnInvClear').onclick=()=>{if(current()&&confirm('Descartar todos os dados deste inventário?')){rows=[];resetViews();render();message('Inventário limpo.');}};
 $('vnInvBulk').onclick=()=>{if(!current()||!rows.length)return;const dlg=$('vnInvBulkDialog');$('vnInvBulkStart').value='1';$('vnInvBulkText').value='';$('vnInvBulkError').textContent='';dlg.showModal();};
 $('vnInvBulkCancel').onclick=()=>$('vnInvBulkDialog').close();
 $('vnInvBulkApply').onclick=()=>{if(!current())return;try{
  const start=Number($('vnInvBulkStart').value),raw=$('vnInvBulkText').value.replace(/\r/g,'').replace(/\n$/,'').split('\n');
  if(!Number.isInteger(start)||start<1||start+raw.length-1>rows.length||!$('vnInvBulkText').value.trim())throw Error('Revise a linha inicial e a quantidade de registros.');
  const counts=raw.map((v,i)=>{try{return countValue(v);}catch(e){throw Error('Linha '+(start+i)+': '+e.message);}});
  if(!confirm('Aplicar '+counts.length+' contagem(ns), na ordem original do SAP, a partir da linha '+start+'?'))return;
  counts.forEach((n,i)=>setCount(rows[start-1+i],n));$('vnInvBulkDialog').close();render();message(counts.length+' contagens aplicadas.');
 }catch(e){$('vnInvBulkError').textContent=e.message;}};
 $('vnInvPrint').onclick=()=>{if(!current()||!rows.length)return;
  const frame=document.createElement('iframe');frame.style.cssText='position:fixed;width:0;height:0;border:0;';document.body.appendChild(frame);
  const doc=frame.contentDocument;doc.open();doc.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Inventários Vonný — Contagem</title><style>@page{size:A4 landscape;margin:10mm}body{font:10px Arial;color:#222}h1{font-size:17px;color:#97164f}table{border-collapse:collapse;width:100%}thead{display:table-header-group}th,td{border:1px solid #999;padding:4px}th{background:#eee}tr{break-inside:avoid}td:last-child{width:85px}</style></head><body></body></html>');doc.close();
  el('h1','Inventários Vonný — Relação para contagem',doc.body);el('p','Centro '+rows[0].center+' • '+rows.length.toLocaleString('pt-BR')+' registros • '+new Date().toLocaleDateString('pt-BR'),doc.body);
  const table=el('table',null,doc.body),head=el('thead',null,table),hr=el('tr',null,head);['EAN','Cod. Mater','Texto breve de material','Util Livre','Contagem'].forEach(t=>el('th',t,hr));const body=el('tbody',null,table);
  for(const r of rows){const tr=doc.createElement('tr');for(const v of [r.ean,r.material,r.desc,fmt.format(r.stock),'']){const td=doc.createElement('td');td.textContent=v;tr.append(td);}body.append(tr);}
  frame.contentWindow.addEventListener('afterprint',()=>frame.remove(),{once:true});frame.contentWindow.focus();frame.contentWindow.print();
 };
 $('vnInvExport').onclick=async()=>{if(!current()||!ready(rows))return;try{busy=true;renderStats();message('Gerando Excel…');const X=await excel();if(!current()||!ready(rows))return;
  const wb=X.utils.book_new(),ws=X.utils.aoa_to_sheet([FINAL,...rows.map(finalRow)]);ws['!cols']=[20,14,50,14,14,14,22,22,14,14,14,14,14,25].map(wch=>({wch}));ws['!autofilter']={ref:'A1:N'+(rows.length+1)};X.utils.book_append_sheet(wb,ws,'Envio Prevenção de Perdas');X.writeFile(wb,'Inventario-Vonny-'+rows[0].center.replace(/[^A-Z0-9_-]/g,'')+'.xlsx');message('Excel gerado. Nenhum dado foi enviado ao servidor.');
 }catch(e){message(e.message,true);}finally{busy=false;if(current())renderStats();}};
 render();
}
global.initInventariosVonny=init;
})(typeof window!=='undefined'?window:globalThis);
