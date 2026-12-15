/* Inventários Vonný — piloto em homologação, com persistência de tratamento. */
(function (global) {
'use strict';
const LIMIT=50000, PAGE=100;
const SAP=['EAN','Cod. Mater','Texto breve de material','Util Livre','Depósito','Centro','Pr. médio','Vlr.Ut.Liv','GP Mercad','Denom.Grup'];
const FINAL=[...SAP.slice(0,4),'Contagem','Divergência','Validade','Situação',...SAP.slice(4)];
const FINAL_SHEET='ENVIO PARA PREVENÇÃO DE PERDAS';
const clean=v=>String(v??'').trim();
const normalize=v=>clean(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases=[['ean','codigoean','codigo de barras'],['codmater','material','codigomaterial','código do material'],['textobrevedematerial','textobrevematerial','descricao'],['utillivre','utilizacaolivre','estoque'],['deposito'],['centro','loja'],['prmedio','precomedio'],['vlrutliv','valutilizlivre','valor utilizado livre','valor utilização livre'],['gpmercad','grupodemercadoria','grupodemercadorias'],['denomgrup','denominacaogrupo','denominação do grupo de mercadoria','denominação do grupo de mercadorias']].map(a=>a.map(normalize));
const finalAliases=[...aliases.slice(0,4),['contagem'],['divergencia'],['validade'],['situacao'],...aliases.slice(4)];
// Procura pelas dez colunas do SAP, independentemente das linhas de título/metadados.
function findHeader(input,schema=aliases){
 let best={index:-1,map:schema.map(()=>-1),score:0,duplicate:false};
 for(let index=0;index<input.length;index++){
  const row=input[index];if(!Array.isArray(row)||row.length<2)continue;
  const cols=row.map(normalize);
  const hits=schema.map(a=>cols.reduce((ids,x,j)=>{if(a.includes(x))ids.push(j);return ids;},[]));
  const map=hits.map(ids=>ids[0]??-1),score=map.filter(j=>j>=0).length;
  const duplicate=hits.some(ids=>ids.length>1)||new Set(map.filter(j=>j>=0)).size!==score;
  const candidate={index,map,score,duplicate};
  if(score===schema.length&&!duplicate)return candidate;
  if(score>best.score||(score===best.score&&best.duplicate&&!duplicate))best=candidate;
 }
 return best;
}
function requireHeader(input){
 const header=findHeader(input);
 if(header.score<SAP.length)throw Error(header.score?'Cabeçalho SAP incompleto na linha '+(header.index+1)+'. Faltando: '+SAP.filter((_,i)=>header.map[i]<0).join(', ')+'.':'Não foi localizado o cabeçalho do SAP. Importe o relatório completo (com título e informações iniciais) ou somente a tabela com as 10 colunas.');
 if(header.duplicate)throw Error('Cabeçalho SAP duplicado ou ambíguo na linha '+(header.index+1)+'.');
 return header;
}
function number(v,label,optional=false){
 if(v===null||v===undefined||clean(v)===''){if(optional)return null;throw Error(label+': informe um número.');}
 let s=typeof v==='number'?v:clean(v).replace(/^R\$\s*/,'').replace(/\s/g,'');
 if(typeof s==='string'){
  if(s.includes(',')){if(!/^[+-]?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?$/.test(s))throw Error(label+': número inválido.');s=s.replace(/\./g,'').replace(',','.');}
  else if(!/^[+-]?\d+(?:\.\d+)?$/.test(s))throw Error(label+': número inválido.');
 }
 const n=Number(s);if(!Number.isFinite(n))throw Error(label+': número inválido.');return n;
}
function parseWithDelimiter(text,sep){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else if(quoted||!cell)quoted=!quoted;else cell+=c;}
  else if(!quoted&&c===sep){row.push(cell);cell='';}
  else if(!quoted&&(c==='\r'||c==='\n')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}
  else cell+=c;
 }
 if(quoted)throw Error('Texto com aspas não fechadas.');if(cell||row.length){row.push(cell);rows.push(row);}return rows;
}
function parseDelimited(text){
 text=String(text).replace(/^\uFEFF/,'');
 // Metadados podem estar antes do cabeçalho e não conter delimitadores.
 // Detecta o separador pelo próprio cabeçalho, não pela primeira linha do arquivo.
 let best=null,lastError=null;
 for(const sep of ['\t',';',',']){
  try{
   const rows=parseWithDelimiter(text,sep),header=findHeader(rows);
   if(header.score===SAP.length&&!header.duplicate)return rows;
   const columns=rows.reduce((max,r)=>Math.max(max,r.length),0);
   if(!best||header.score>best.score||(header.score===best.score&&columns>best.columns))best={rows,score:header.score,columns};
  }catch(e){lastError=e;}
 }
 if(best)return best.rows;throw lastError||Error('Texto SAP inválido.');
}
function mergeSheetRows(formatted,raw){
 const header=requireHeader(formatted);
 const numericColumns=[3,6,7].map(i=>header.map[i]);
 // Mantém os identificadores em texto formatado (zeros à esquerda), mas usa números
 // nativos do Excel em quantidades e valores que dependem de formato/região.
 return formatted.map((row,i)=>{
  if(i<=header.index)return row;
  const result=row.slice();
  numericColumns.forEach(j=>{if(typeof raw[i]?.[j]==='number')result[j]=raw[i][j];});
  return result;
 });
}
function importRows(input){
 const {index,map}=requireHeader(input);
 const rows=input.slice(index+1).map((r,i)=>({r,line:index+i+2})).filter(({r})=>r.some(v=>clean(v)!==''));
 if(!rows.length)throw Error('Cabeçalho localizado na linha '+(index+1)+', mas o relatório não contém produtos.');
 if(rows.length>LIMIT)throw Error('Limite de '+LIMIT.toLocaleString('pt-BR')+' registros excedido. Nenhuma linha foi importada.');
 const centers=new Set();
 const result=rows.map(({r,line},i)=>{
  const x=map.map(j=>r[j]);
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
// O arquivo da loja é lido exclusivamente na aba final; nunca se perde a
// contagem ao interpretar a primeira aba de saldo como um novo inventário.
function selectWorkbookSheet(names){
 const finalNames=names.filter(n=>[normalize(FINAL_SHEET),'envioprevencaodeperdas'].includes(normalize(n)));
 if(finalNames.length>1)throw Error('Mais de uma aba de envio encontrada. Mantenha somente a aba final do modelo padrão.');
 if(finalNames.length===1)return {name:finalNames[0],final:true};
 if(names.some(n=>['impressaoparacontagem','inserirvalidades'].includes(normalize(n))))throw Error('Não foi encontrada a aba “'+FINAL_SHEET+'”. Use a planilha padrão completa enviada pela loja.');
 if(!names.length)throw Error('O arquivo Excel não contém abas.');
 return {name:names[0],final:false};
}
function requireFinalHeader(input){
 const h=findHeader(input,finalAliases);
 if(h.score!==FINAL.length)throw Error('Cabeçalho da aba final incompleto. Faltando: '+FINAL.filter((_,i)=>h.map[i]<0).join(', ')+'.');
 if(h.duplicate)throw Error('Cabeçalho da aba final duplicado ou ambíguo na linha '+(h.index+1)+'.');
 return h;
}
function importedDate(value,date1904=false){
 const s=clean(value);
 if(!s||normalize(s)==='colocarvalidade')return '';
 if(typeof value==='number'){
  if(!Number.isInteger(value)||value<(date1904?0:1)||(!date1904&&value===60))throw Error('Data de validade inválida.');
  const base=date1904?Date.UTC(1904,0,1):Date.UTC(1899,11,value<60?31:30);
  const d=new Date(base+value*86400000);
  if(!Number.isFinite(d.valueOf())||d.getUTCFullYear()>9999)throw Error('Data de validade inválida.');
  return dateValue(d.toISOString().slice(0,10));
 }
 const match=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
 return dateValue(match?match[3]+'-'+match[2].padStart(2,'0')+'-'+match[1].padStart(2,'0'):s);
}
function importFinalRows(formatted,raw=formatted,date1904=false){
 const {index,map}=requireFinalHeader(formatted),result=[],centers=new Set();
 const numbers=new Set([3,4,5,6,10,11]);
 for(let i=index+1;i<formatted.length;i++){
  const r=formatted[i]||[],native=raw[i]||[];
  // Ignora as fórmulas auxiliares ocultas e as 30 mil linhas pré-formatadas vazias.
  const x=map.map((j,k)=>numbers.has(k)&&typeof native[j]==='number'?native[j]:r[j]);
  if(x.every(v=>clean(v)===''))continue;
  const line=i+1,material=clean(x[1]),desc=clean(x[2]),dep=clean(x[8]),center=clean(x[9]).toUpperCase();
  if(!material||!desc||!dep||!center)throw Error('Aba final, linha '+line+': material, descrição, depósito ou centro em branco. Confira se a planilha foi calculada e salva.');
  try{
   const row={id:result.length+1,ean:clean(x[0]),material,desc,stock:number(x[3],'Util Livre'),dep:/^\d{1,4}$/.test(dep)?dep.padStart(4,'0'):dep,center,price:number(x[10],'Pr. médio',true),value:number(x[11],'Vlr.Ut.Liv',true),group:clean(x[12]),groupName:clean(x[13]),count:countValue(x[4]),validity:importedDate(x[6],date1904)};
   const actual=diff(row),declared=number(x[5],'Divergência',true);
   if((actual===null)!==(declared===null)||(actual!==null&&Math.abs(actual-declared)>1e-8))throw Error('Divergência não confere com Contagem - Util Livre. Confira se a planilha foi calculada e salva.');
   if(actual<=0&&row.validity)throw Error('Validade preenchida para produto sem sobra.');
   if(normalize(x[7])!==normalize(status(row)))throw Error('Situação não confere com a contagem e a validade. Confira se a planilha foi calculada e salva.');
   centers.add(center);result.push(row);
   if(result.length>LIMIT)throw Error('Limite de '+LIMIT.toLocaleString('pt-BR')+' registros excedido.');
  }catch(e){throw Error('Aba final, linha '+line+': '+e.message);}
 }
 if(!result.length)throw Error('A aba final não contém produtos calculados. Confira o preenchimento e salve a planilha no Excel antes de importar.');
 if(centers.size!==1)throw Error('A aba final contém mais de um centro. Importe uma única loja por inventário.');
 return result;
}
function readWorkbook(X,wb){
 const selected=selectWorkbookSheet(wb.SheetNames),sheet=wb.Sheets[selected.name];
 if(!sheet)throw Error('Não foi possível ler a aba selecionada.');
 const opts={header:1,range:0,defval:'',blankrows:true};
 const formatted=X.utils.sheet_to_json(sheet,{...opts,raw:false}),raw=X.utils.sheet_to_json(sheet,{...opts,raw:true});
 if(selected.final)return {rows:importFinalRows(formatted,raw,!!wb.Workbook?.WBProps?.date1904),headerLine:requireFinalHeader(formatted).index+1,source:selected.name,final:true};
 // Se a planilha tiver as colunas de contagem, não as descarte passando pelo importador de saldo.
 const candidate=findHeader(formatted,finalAliases);
 if(candidate.score>=SAP.length&&candidate.map.slice(4,8).some(j=>j>=0))throw Error('Renomeie a aba final para “'+FINAL_SHEET+'” ou use o modelo padrão.');
 const data=mergeSheetRows(formatted,raw);
 return {rows:importRows(data),headerLine:findHeader(data).index+1,source:selected.name,final:false};
}
function expiryWarning(validity,today=new Date()){
 if(!validity)return '';
 const yyyy=today.getFullYear(),mm=today.getMonth(),dd=today.getDate();
 const iso=d=>[d.getUTCFullYear(),String(d.getUTCMonth()+1).padStart(2,'0'),String(d.getUTCDate()).padStart(2,'0')].join('-');
 const start=new Date(Date.UTC(yyyy,mm,dd));
 return validity<iso(start)?'VENCIDA':'';
}
function setCount(r,n){if(r.count!==n){r.count=n;if(diff(r)<=0||diff(r)===null)r.validity='';}}
const dateBR=v=>v?v.split('-').reverse().join('/'):'';
const finalRow=r=>[r.ean,r.material,r.desc,r.stock,r.count??'',diff(r)??'',diff(r)>0?(r.validity?dateBR(r.validity):'COLOCAR VALIDADE'):'',status(r),r.dep,r.center,r.price??'',r.value??'',r.group,r.groupName];
const ready=rows=>rows.length>0&&rows.every(r=>r.count!==null&&(diff(r)<=0||!!r.validity));
// Importa apenas vendas 251 do centro e dia do inventário, preservando o sinal SAP.
function importSales(text,meta,center,products){
 const schema=[['datadelancamento','datalancamento','data'],['horadoregistro','horaregistro','hora','horarioregistro'],['centro','loja'],['material','codmater','codigodomaterial'],['deposito'],['qtdumregistro','qtd','quantidade','quantidadeumregistro','quantidadenaumregistro'],['montanteemmi','montante','valor'],['tipodemovimento','tipomovimento']].map(a=>a.map(normalize));
 let input,h;
 for(const sep of ['\t',';',',']){const rows=parseWithDelimiter(String(text).replace(/^\uFEFF/,''),sep),header=findHeader(rows,schema);if(header.score===schema.length&&!header.duplicate){input=rows;h=header;break;}}
 if(!input)throw Error('Cabeçalho de vendas SAP incompleto ou ambíguo. Inclua o Tipo de movimento.');
 const time=v=>{const s=clean(v),match=/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);if(!match||+match[1]>23||+match[2]>59||+(match[3]||0)>59)throw Error('Horário inválido: '+s);return +match[1]*3600 + +match[2]*60 + +(match[3]||0);};
 const date=dateValue(meta.date),extraction=time(meta.extraction),start=time(meta.start),end=time(meta.end);
 if(!date||extraction>start||start>end)throw Error('Horários do inventário inconsistentes.');
 center=clean(center).toUpperCase();
 const key=(c,p,d)=>[clean(c).toUpperCase(),clean(p).replace(/^0+(?=\d)/,''),clean(d).padStart(4,'0')].join('|');
 const keys=new Set(products.map(p=>key(p.center||center,p.material,p.dep)));
 const records=[];let ignoredType=0,ignoredDate=0;
 for(const row of input.slice(h.index+1)){
  if(!row.some(v=>clean(v)))continue;
  const x=h.map.map(j=>clean(row[j]));
  if(!x[3]&&row.some(v=>['total','totais','totalgeral'].includes(normalize(v))))continue;
  if(!x[2]||!x[3]||!x[4]||!x[7])throw Error('Registro de venda incompleto.');
  if(x[2].toUpperCase()!==center)throw Error('Relatório contém centro diferente do inventário.');
  if(!/^\d{3}$/.test(x[7]))throw Error('Tipo de movimento inválido.');
  if(x[7]!=='251'){ignoredType++;continue;}
  const day=importedDate(x[0].replace(/\./g,'/'));
  if(!day)throw Error('Data da venda ausente.');
  if(day!==date){ignoredDate++;continue;}
  const hour=time(x[1]);
  const phase=hour<extraction?'Antes da extração':hour>end?'Após término':hour<start?'Entre extração e início':'Durante contagem';
  records.push({date:day,time:x[1],center,material:x[3],dep:x[4],movement:'251',quantity:number(x[5],'Quantidade'),amount:number(x[6],'Montante'),phase,matched:keys.has(key(center,x[3],x[4]))});
 }
 return {records,ignoredType,ignoredDate};
}
const api={importSales,parseDelimited,findHeader,mergeSheetRows,importRows,importFinalRows,selectWorkbookSheet,readWorkbook,importedDate,expiryWarning,number,diff,status,countValue,dateValue,setCount,finalRow,ready,LIMIT,SAP,FINAL,FINAL_SHEET};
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
  if(Array.isArray(data)){
   const finalHeader=findHeader(data,finalAliases);
   data=finalHeader.score>=SAP.length&&finalHeader.map.slice(4,8).some(j=>j>=0)?{rows:importFinalRows(data),headerLine:finalHeader.index+1,source:FINAL_SHEET,final:true}:{rows:importRows(data),headerLine:findHeader(data).index+1,source:'SAP',final:false};
  }
  if(rows.length&&!confirm('Substituir o inventário em andamento? As contagens e validades atuais serão descartadas.'))return;
  rows=data.rows;resetViews();if(data.final)view='final';$('vnInvPaste').value='';render();
  message(rows.length.toLocaleString('pt-BR')+' registros importados '+(data.final?'da aba final “'+data.source+'” (contagens e validades preservadas).': 'do saldo SAP.')+' Cabeçalho na linha '+data.headerLine+'. Centro '+rows[0].center+'.');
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
  $('vnInvFile').disabled=busy;$('vnInvImport').disabled=busy;$('vnInvPaste').disabled=busy;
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
  if(!filtered.length){const tr=el('tr',null,body),td=cell(tr,rows.length?'Nenhum registro nesta visão.':'Importe a planilha padrão ou o saldo SAP para começar.');td.colSpan=headings.length;return;}
  const markValidity=(td,r)=>{const warning=expiryWarning(r.validity);td.className=!r.validity&&diff(r)>0?'vn-inv-missing':warning==='VENCIDA'?'vn-inv-loss':warning?'vn-inv-pending':'';td.querySelector('small')?.remove();if(!r.validity&&diff(r)>0&&view==='validity')el('small','COLOCAR VALIDADE',td);else if(warning)el('small',warning,td);};
  filtered.slice(page*PAGE,(page+1)*PAGE).forEach(r=>{
   const tr=el('tr',null,body);cell(tr,r.id);
   if(view==='final'){finalRow(r).forEach((v,i)=>{const d=cell(tr,typeof v==='number'?fmt.format(v):v);if(i===6)markValidity(d,r);if(i===7)d.className='vn-inv-state '+stateClass(r);});return;}
   [r.ean,r.material,r.desc,fmt.format(r.stock)].forEach(v=>cell(tr,v));
   if(view==='count'){
    const td=cell(tr,'');const input=el('input',null,td);input.type='text';input.inputMode='decimal';input.value=r.count===null?'':String(r.count).replace('.',',');input.setAttribute('aria-label','Contagem do material '+r.material+', linha '+r.id);
    const state=cell(tr,status(r));state.className='vn-inv-state '+stateClass(r);
    input.addEventListener('change',()=>{if(!current())return;try{setCount(r,countValue(input.value));input.value=r.count===null?'':String(r.count).replace('.',',');state.textContent=status(r);state.className='vn-inv-state '+stateClass(r);renderStats();message('Contagem atualizada.');}catch(e){message(e.message,true);input.value=r.count===null?'':String(r.count).replace('.',',');}});
   }else{
    cell(tr,fmt.format(r.count));const d=cell(tr,fmt.format(diff(r)));d.className='vn-inv-state vn-inv-entry';
    const td=cell(tr,'');td.className=r.validity?'':'vn-inv-missing';const input=el('input',null,td);input.type='date';input.min='1900-01-01';input.max='9999-12-31';input.value=r.validity;input.setAttribute('aria-label','Validade do material '+r.material+', linha '+r.id);
    markValidity(td,r);
    input.addEventListener('change',()=>{if(!current())return;try{r.validity=dateValue(input.value);markValidity(td,r);renderStats();message('Validade atualizada.');}catch(e){input.value=r.validity;message(e.message,true);}});
   }
  });
 }
 function stateClass(r){return ({'Entrada':'vn-inv-entry','Saída':'vn-inv-loss','Sem divergência':'vn-inv-equal','Pendente validade':'vn-inv-missing','Pendente contagem':'vn-inv-pending'})[status(r)];}
 $('vnInvPaste').addEventListener('paste',e=>{if(!current()||busy)return;const data=e.clipboardData?.getData('text/plain');if(!data||!data.includes('\t'))return;e.preventDefault();try{importData(parseDelimited(data));}catch(err){message(err.message,true);}});
 $('vnInvImport').onclick=()=>{if(!current()||busy)return;try{importData(parseDelimited($('vnInvPaste').value));}catch(e){message(e.message,true);}};
 $('vnInvFile').onchange=async e=>{if(!current()||busy)return;const file=e.target.files?.[0];e.target.value='';if(!file)return;if(file.size>50*1024*1024){message('Arquivo acima de 50 MB.',true);return;}
  try{busy=true;renderStats();message('Lendo o arquivo de inventário…');let data;if(/\.xlsx$/i.test(file.name)){const X=await excel();const wb=X.read(await file.arrayBuffer(),{type:'array',cellDates:false});data=readWorkbook(X,wb);}else if(/\.(csv|tsv|txt)$/i.test(file.name))data=parseDelimited(await file.text());else throw Error('Utilize XLSX, CSV ou TXT.');if(current())importData(data);}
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
  const wb=X.utils.book_new(),ws=X.utils.aoa_to_sheet([FINAL,...rows.map(finalRow)]);ws['!cols']=[20,14,50,14,14,14,22,22,14,14,14,14,14,25].map(wch=>({wch}));ws['!autofilter']={ref:'A1:N'+(rows.length+1)};X.utils.book_append_sheet(wb,ws,FINAL_SHEET);X.writeFile(wb,'Inventario-Vonny-'+rows[0].center.replace(/[^A-Z0-9_-]/g,'')+'.xlsx');message('Excel gerado. Nenhum dado foi enviado ao servidor.');
 }catch(e){message(e.message,true);}finally{busy=false;if(current())renderStats();}};
 const inbox=el('section',null,null);root.prepend(inbox);
 el('h3','Inventários recebidos das lojas',inbox);
 const refresh=el('button','Consultar recebidos',inbox);refresh.type='button';
 const feedback=el('p','Consulte os envios registrados em homologação.',inbox);
 const list=el('div',null,inbox);
 refresh.onclick=async()=>{
  if(!current())return;
  refresh.disabled=true;list.replaceChildren();
  try{
   const db=global._supabaseCliente;
   if(!db)throw Error('Sessão indisponível. Entre novamente na intranet.');
   const {data,error}=await db.from('vn_inv_recepcao_homolog').select('id,centro,identificacao,recebido_em,inventario_id').order('recebido_em',{ascending:false}).limit(100);
   if(error)throw error;if(!current())return;
   feedback.textContent=data.length+' envio(s) recentes disponíveis para seu perfil.';
   for(const item of data){
    const line=el('div',null,list);
    el('strong',item.centro+' • '+new Date(item.recebido_em).toLocaleString('pt-BR'),line);
    el('p','Protocolo: '+item.id+' • '+(item.inventario_id?'Tratamento iniciado':'Recebido'),line);
    const meta=item.identificacao||{};
    el('p','Data: '+(meta.date||'—')+' | Extração SAP: '+(meta.extraction||'—')+' | Início: '+(meta.start||'—')+' | Término: '+(meta.end||'—'),line);
    if(!item.inventario_id){
     const assume=el('button','Iniciar tratamento',line);assume.type='button';
     assume.onclick=async()=>{
      if(!current()||!confirm('Assumir o tratamento do inventário '+item.centro+'?'))return;
      assume.disabled=true;
      try{
       const {data,error}=await db.rpc('vn_inv_assumir_homolog',{p_id:item.id});
       if(error)throw error;if(!data)throw Error('Tratamento não confirmado.');
       if(current()){feedback.textContent='Tratamento iniciado: '+data;refresh.click();}
      }catch(e){if(current())feedback.textContent='Não foi possível iniciar o tratamento: '+e.message;}
      finally{assume.disabled=false;}
     };
    }
    if(item.inventario_id){
     const treatment=el('button','Consultar tratamento',line);treatment.type='button';
     const panel=el('div',null,line);
     treatment.onclick=async()=>{
      treatment.disabled=true;panel.replaceChildren();
      try{
       const {data:inv,error}=await db.from('vn_inventarios_homologacao').select('id,situacao,responsavel,versao,produtos,vendas,finalizado_em').eq('id',item.inventario_id).single();
       if(error)throw error;if(!current())return;
       el('p','Situação: '+(inv.situacao==='finalizado'?'Finalizado':'Em andamento')+' • Versão '+inv.versao,panel);
       const products=inv.produtos||[];
       const totals=products.reduce((a,p)=>{const d=Number(p.recount??p.count)-Number(p.stock);if(d>0)a[0]++;else if(d<0)a[1]++;else a[2]++;return a;},[0,0,0]);
       el('p','Produtos: '+products.length+' | Sobras: '+totals[0]+' | Faltas: '+totals[1]+' | Sem divergência: '+totals[2],panel);
       el('p','Registros de vendas armazenados: '+(inv.vendas||[]).length,panel);
       if(inv.finalizado_em)el('p','Finalizado em: '+new Date(inv.finalizado_em).toLocaleString('pt-BR'),panel);
       const notes=el('section',null,panel);
       el('h4','Parecer da Controladoria / Prevenção',notes);
       const note=el('textarea',null,notes);note.rows=5;note.maxLength=10000;
       note.placeholder='Registre as divergências analisadas, movimentações e justificativas.';
       const feedback=el('p','',notes);
       const loadNote=async()=>{
        try{
         const {data,error}=await db.from('vn_inventarios_homologacao').select('identificacao,versao').eq('id',inv.id).single();
         if(error)throw error;
         if(data.versao!==inv.versao)throw Error('Versão alterada. Consulte novamente.');
         note.value=data.identificacao?.parecer_controladoria||'';
         if(inv.situacao!=='em_andamento')return;
         const saveNote=el('button','Salvar parecer',notes);saveNote.type='button';note.disabled=false;
         saveNote.onclick=async()=>{
          if(!current())return;
          const value=note.value.trim();if(!value){feedback.textContent='Informe o parecer.';return;}
          saveNote.disabled=true;
          try{
           const {data:auth,error:authError}=await db.auth.getUser();if(authError)throw authError;
           if(auth.user?.id!==inv.responsavel)throw Error('Somente o responsável pode salvar o parecer.');
           const {data:fresh,error:readError}=await db.from('vn_inventarios_homologacao').select('identificacao,versao').eq('id',inv.id).single();
           if(readError)throw readError;
           if(fresh.versao!==inv.versao)throw Error('Versão alterada. Consulte novamente.');
           const identification={...fresh.identificacao,parecer_controladoria:value};
           const {data:updated,error}=await db.from('vn_inventarios_homologacao').update({identificacao:identification}).eq('id',inv.id).eq('versao',fresh.versao).eq('situacao','em_andamento').select('versao').maybeSingle();
           if(error)throw error;if(!updated)throw Error('Versão alterada ou acesso negado.');
           inv.versao=updated.versao;feedback.textContent='Parecer salvo.';
          }catch(e){feedback.textContent=e.message;}finally{saveNote.disabled=false;}
         };
        }catch(e){feedback.textContent=e.message;}
       };
       note.disabled=true;await loadNote();
       const checklist=el('section',null,panel);
       el('h4','Verificação para encerramento',checklist);
       if(inv.situacao==='em_andamento'){
        const confirmSales=el('button','Confirmar conferência das vendas',checklist);confirmSales.type='button';
        const confirmation=el('p','',checklist);
        confirmSales.onclick=async()=>{
         if(!current())return;confirmSales.disabled=true;
         try{
          const {data:auth,error:authError}=await db.auth.getUser();if(authError)throw authError;
          if(auth.user?.id!==inv.responsavel)throw Error('Somente o responsável pode confirmar.');
          const {data:fresh,error:readError}=await db.from('vn_inventarios_homologacao').select('identificacao,vendas,versao,situacao').eq('id',inv.id).single();
          if(readError)throw readError;
          if(fresh.situacao!=='em_andamento'||fresh.versao!==inv.versao)throw Error('Consulte novamente o tratamento.');
          if(!confirm(fresh.vendas.length?'Confirma que o relatório de vendas abrange todo o período necessário?':'Confirma que verificou o SAP e não houve movimentações no período necessário?'))return;
          const identification={...fresh.identificacao,conferencia_vendas:{quantidade:fresh.vendas.length,confirmado_por:auth.user.id,confirmado_em:new Date().toISOString()}};
          const {data,error}=await db.from('vn_inventarios_homologacao').update({identificacao:identification}).eq('id',inv.id).eq('versao',fresh.versao).eq('situacao','em_andamento').select('versao').maybeSingle();
          if(error)throw error;if(!data)throw Error('Versão alterada ou acesso negado.');
          inv.versao=data.versao;confirmation.textContent='Conferência registrada.';
         }catch(e){confirmation.textContent=e.message;}finally{confirmSales.disabled=false;}
        };
       }
       if(inv.situacao==='em_andamento'){
        const finish=el('button','Finalizar inventário',checklist);finish.type='button';
        const finishStatus=el('p','',checklist);
        finish.onclick=async()=>{
         if(!current()||!confirm('Confirma o encerramento definitivo? Esta ação bloqueia novas edições e libera o arquivamento da planilha.'))return;
         finish.disabled=true;
         try{
          const {data:auth,error:authError}=await db.auth.getUser();if(authError)throw authError;
          if(auth.user?.id!==inv.responsavel)throw Error('Somente o responsável pode finalizar.');
          const {data,error}=await db.from('vn_inventarios_homologacao').update({situacao:'finalizado'}).eq('id',inv.id).eq('versao',inv.versao).eq('situacao','em_andamento').select('id,situacao,versao').maybeSingle();
          if(error)throw error;if(!data||data.situacao!=='finalizado')throw Error('Versão alterada ou acesso negado.');
          inv.situacao=data.situacao;inv.versao=data.versao;
          panel.replaceChildren();el('p','Inventário finalizado. Consulte novamente para visualizar o histórico.',panel);
         }catch(e){finishStatus.textContent=e.message;finish.disabled=false;}
        };
       }
       const check=el('button','Verificar pendências',checklist);check.type='button';
       const checkResult=el('div',null,checklist);
       check.onclick=async()=>{
        checkResult.replaceChildren();check.disabled=true;
        try{
         const {data:latest,error}=await db.from('vn_inventarios_homologacao').select('situacao,identificacao,produtos,vendas,versao').eq('id',inv.id).single();
         if(error)throw error;
         const pending=latest.produtos.filter(p=>p.firstCount==null||p.count==null||(Number(p.firstCount)!==Number(p.stock)&&p.recount==null));
         const missingValidity=latest.produtos.filter(p=>p.count!=null&&Number(p.recount??p.count)>Number(p.stock)&&!clean(p.validity));
         const during=latest.vendas.filter(v=>v.phase==='Durante contagem');
         el('p','Contagens/recontagens pendentes: '+pending.length,checkResult);
         el('p','Sobras sem validade: '+missingValidity.length,checkResult);
         el('p','Movimentações durante a contagem: '+during.length,checkResult);
         el('p','Parecer registrado: '+(clean(latest.identificacao?.parecer_controladoria)?'Sim':'Não'),checkResult);
         el('p','Vendas armazenadas: '+latest.vendas.length,checkResult);
         const reasons=latest.identificacao?.justificativas_produtos||{};
         const unresolved=latest.produtos.filter(p=>p.count!=null&&Number(p.recount??p.count)!==Number(p.stock)&&!clean(reasons[String(p.id)]));
         el('p','Produtos divergentes sem justificativa: '+unresolved.length,checkResult);
         el('p','Conferência de vendas: '+(latest.vendas.length?'Registros importados; conferir abrangência do relatório.':'Nenhum registro armazenado; confirmar se não houve vendas.'),checkResult);
         if(unresolved.length)el('p','Materiais pendentes (até 20): '+unresolved.slice(0,20).map(p=>p.material+' / '+p.dep).join(', '),checkResult);

         el('p',latest.situacao==='finalizado'?'Inventário finalizado.':'Encerramento sujeito às validações obrigatórias do servidor.',checkResult);
        }catch(e){checkResult.textContent=e.message;}finally{check.disabled=false;}
       };
       const individual=el('section',null,panel);
       el('h4','Justificativas por produto',individual);
       const choice=el('select',null,individual);
       const candidates=products.filter(p=>Number(p.recount??p.count)!==Number(p.stock)||(inv.vendas||[]).some(v=>v.matched&&clean(v.material).replace(/^0+(?=\d)/,'')===clean(p.material).replace(/^0+(?=\d)/,'')&&clean(v.dep).padStart(4,'0')===clean(p.dep).padStart(4,'0')));
       candidates.forEach(p=>{const o=el('option',p.material+' | '+p.dep+' | '+p.desc,choice);o.value=String(p.id);});
       const reason=el('textarea',null,individual);reason.rows=3;reason.maxLength=2000;
       const saveReason=el('button','Salvar justificativa do produto',individual);saveReason.type='button';
       const reasonStatus=el('p','',individual);
       let loaded=null;
       const readReason=async()=>{saveReason.disabled=true;reason.disabled=true;try{
        const {data,error}=await db.from('vn_inventarios_homologacao').select('identificacao,versao,situacao').eq('id',inv.id).single();
        if(error)throw error;loaded=data;reason.value=data.identificacao?.justificativas_produtos?.[choice.value]||'';
        reason.disabled=data.situacao!=='em_andamento'||!choice.value;saveReason.disabled=reason.disabled;
       }catch(e){reasonStatus.textContent=e.message;}};
       choice.onchange=readReason;
       saveReason.onclick=async()=>{if(!current()||!loaded||!choice.value||!reason.value.trim())return;saveReason.disabled=true;choice.disabled=true;try{
        const identification={...loaded.identificacao,justificativas_produtos:{...loaded.identificacao.justificativas_produtos,[choice.value]:reason.value.trim()}};
        const {data,error}=await db.from('vn_inventarios_homologacao').update({identificacao:identification}).eq('id',inv.id).eq('versao',loaded.versao).eq('situacao','em_andamento').select('versao').maybeSingle();
        if(error)throw error;if(!data)throw Error('Versão alterada ou acesso negado. Consulte novamente.');
        inv.versao=data.versao;reasonStatus.textContent='Justificativa salva.';await readReason();
       }catch(e){reasonStatus.textContent=e.message;}finally{choice.disabled=false;}};
       await readReason();
       const analysis=el('section',null,panel);
       el('h4','Apuração das divergências',analysis);
       const showAnalysis=el('button','Conferir divergências e vendas salvas',analysis);showAnalysis.type='button';
       const output=el('div',null,analysis);
       showAnalysis.onclick=()=>{
        output.replaceChildren();
        const key=(c,m,d)=>[clean(c).toUpperCase(),clean(m).replace(/^0+(?=\d)/,''),clean(d).padStart(4,'0')].join('|');
        const movements=new Map();
        for(const s of inv.vendas||[]){
         const k=key(s.center,s.material,s.dep),a=movements.get(k)||{before:0,during:0,events:0};
         if(s.phase==='Entre extração e início')a.before+=s.quantity;
         if(s.phase==='Durante contagem'){a.during+=s.quantity;a.events++;}
         movements.set(k,a);
        }
        const report=products.map(p=>{
         const initial=p.firstCount==null?null:Number(p.firstCount)-Number(p.stock);
         const pending=initial===null||p.count==null||(initial!==0&&p.recount==null);
         const final=pending?null:Number(p.recount??p.count)-Number(p.stock);
         return {p,initial,final,pending,m:movements.get(key(p.center||item.centro,p.material,p.dep))||{before:0,during:0,events:0}};
        });
        const flagged=report.filter(x=>x.pending||x.final!==0||x.m.before!==0||x.m.events);
        el('p',flagged.length+' produto(s) para conferência; '+report.filter(x=>x.pending).length+' com contagem ou recontagem pendente.',output);
        el('p','Divergência física final = recontagem (quando existente) − saldo SAP. Vendas exibidas com sinal original, sem ajuste automático.',output);
        const table=el('table',null,output),head=el('thead',null,table),hr=el('tr',null,head);
        ['Material','Depósito','Divergência inicial','Divergência física final','Vendas antes do início','Vendas durante','Análise'].forEach(v=>el('th',v,hr));
        const body=el('tbody',null,table);
        let pageIndex=0;
        const nav=el('div',null,output),prev=el('button','Anterior',nav),next=el('button','Próxima',nav),label=el('span','',nav);
        prev.type=next.type='button';
        const draw=()=>{body.replaceChildren();flagged.slice(pageIndex*100,(pageIndex+1)*100).forEach(x=>{const tr=el('tr',null,body);[x.p.material,x.p.dep,x.initial??'Pendente',x.final??'Pendente',x.m.before,x.m.during,x.pending?'Recontagem pendente':x.m.events?'Analisar vendas durante contagem':'Conferir'].forEach(v=>cell(tr,v));});prev.disabled=pageIndex===0;next.disabled=(pageIndex+1)*100>=flagged.length;label.textContent=' Página '+(pageIndex+1)+' de '+Math.max(1,Math.ceil(flagged.length/100));};
        prev.onclick=()=>{pageIndex--;draw();};next.onclick=()=>{pageIndex++;draw();};draw();
       };

       const sales=el('div',null,panel);
       el('h4','Conferência de vendas SAP',sales);
       el('p','Cole o relatório SAP com cabeçalho. Será considerado o movimento 251 na data e centro do inventário, sem alterar automaticamente a contagem.',sales);
       const paste=el('textarea',null,sales);paste.rows=5;paste.placeholder='Data de lançamento, Hora do registro, Centro, Material, Depósito, Qtd. UM registro, Montante em MI, Tipo de movimento';
       const preview=el('button','Conferir vendas',sales);preview.type='button';
       const result=el('div',null,sales);
       preview.onclick=()=>{
        result.replaceChildren();
        try{
         const {records,ignoredType,ignoredDate}=importSales(paste.value,item.identificacao||{},item.centro,products);
         el('p',records.length+' venda(s) 251 na data do inventário; '+records.filter(x=>x.matched).length+' correspondem aos produtos contados.',result);
         el('p','Ignorados: '+ignoredType+' de outros tipos de movimento e '+ignoredDate+' de outras datas.',result);
         if(!records.length)el('p','Nenhuma venda elegível. Confira o relatório antes de confirmar a ausência de vendas.',result);
         const table=el('table',null,result),head=el('thead',null,table),hr=el('tr',null,head);
         ['Material','Depósito','Quantidade','Período','Correspondência'].forEach(v=>el('th',v,hr));
         const body=el('tbody',null,table);
         records.slice(0,100).forEach(x=>{const tr=el('tr',null,body);[x.material,x.dep,x.quantity,x.phase,x.matched?'Sim':'Não'].forEach(v=>cell(tr,v));});
         el('p','Prévia de até 100 registros. Nenhum saldo ou contagem foi alterado.',result);
         if(inv.situacao==='em_andamento'){
          const save=el('button','Salvar vendas conferidas',result);save.type='button';
          save.onclick=async()=>{
           if(!current()||!confirm('Salvar os '+records.length+' registros de vendas, substituindo a importação anterior?'))return;
           save.disabled=true;
           try{
            const {data:session,error:authError}=await db.auth.getUser();
            if(authError)throw authError;
            if(session.user?.id!==inv.responsavel)throw Error('Somente o responsável pelo tratamento pode salvar as vendas.');
            const {data:fresh,error:readError}=await db.from('vn_inventarios_homologacao').select('identificacao,versao').eq('id',inv.id).single();
            if(readError)throw readError;if(fresh.versao!==inv.versao)throw Error('Consulte novamente o tratamento.');
            const identification={...fresh.identificacao};delete identification.conferencia_vendas;
            const {data:updated,error}=await db.from('vn_inventarios_homologacao').update({vendas:records,identificacao:identification}).eq('id',inv.id).eq('versao',inv.versao).eq('situacao','em_andamento').select('id,versao').maybeSingle();
            if(error)throw error;
            if(!updated)throw Error('Inventário alterado ou sem permissão. Consulte novamente antes de salvar.');
            if(current()){inv.versao=updated.versao;inv.vendas=records;el('p','Vendas gravadas com sucesso. Versão '+updated.versao,result);}
           }catch(e){if(current())el('p','Não foi possível salvar: '+e.message,result);}
           finally{save.disabled=false;}
          };
         }

        }catch(e){result.textContent=e.message;}
       };

      }catch(e){panel.textContent='Não foi possível consultar o tratamento: '+e.message;}finally{treatment.disabled=false;}
     };
    }
    const open=el('button','Consultar produtos',line);open.type='button';
    const detail=el('div',null,line);
    open.onclick=async()=>{
     open.disabled=true;detail.replaceChildren();
     try{
      const {data:record,error}=await db.from('vn_inv_recepcao_homolog').select('produtos,identificacao').eq('id',item.id).single();
      if(error)throw error;if(!current())return;
      const products=record.produtos;if(!Array.isArray(products))throw Error('Formato de produtos inválido.');
      el('p',products.length+' produto(s). Exibindo até 100 para conferência.',detail);
      const table=el('table',null,detail),head=el('thead',null,table),hr=el('tr',null,head);
      ['Material','Saldo SAP','Contagem','Recontagem','Validade'].forEach(t=>el('th',t,hr));
      const body=el('tbody',null,table);
      products.slice(0,100).forEach(p=>{const tr=el('tr',null,body);[p.material,p.stock,p.count,p.recount,p.validity].forEach(v=>cell(tr,v));});
     }catch(e){detail.textContent='Não foi possível consultar os produtos: '+e.message;}finally{open.disabled=false;}
    };
   }
  }catch(e){feedback.textContent='Não foi possível consultar os envios: '+e.message;}finally{refresh.disabled=false;}
 };
 render();
}
global.initInventariosVonny=init;
})(typeof window!=='undefined'?window:globalThis);
