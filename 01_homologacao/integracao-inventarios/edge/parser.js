const LIMIT=50000, PAGE=100;
const SAP=['EAN','Cod. Mater','Texto breve de material','Util Livre','Depósito','Centro','Pr. médio','Vlr.Ut.Liv','GP Mercad','Denom.Grup'];
const FINAL=[...SAP.slice(0,4),'Contagem','Divergência','Validade','Situação',...SAP.slice(4)];
const AUDIT=['1ª contagem','Recontagem','Divergência inicial'];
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
 const header=formatted[index].map(normalize), auditMap=AUDIT.map(x=>header.indexOf(normalize(x)));
 const hasAudit=auditMap.some(i=>i>=0);
 if(hasAudit&&(auditMap.some(i=>i<0)||AUDIT.some(x=>header.filter(h=>h===normalize(x)).length!==1)))throw Error('Colunas de auditoria de recontagem incompletas ou duplicadas.');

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
   if(hasAudit){
    const a=auditMap.map(j=>typeof native[j]==='number'?native[j]:r[j]);
    const first=countValue(a[0]),recount=countValue(a[1]),initial=number(a[2],'Divergência inicial',true);
    if(first===null||initial===null||Math.abs(first-row.stock-initial)>1e-8)throw Error('Primeira contagem ou divergência inicial inconsistente.');
    if(Math.abs(initial)>1e-8?(recount===null||recount!==row.count):(recount!==null||first!==row.count))throw Error('Recontagem obrigatória ausente ou incompatível com a contagem final.');
    row.firstCount=first;row.recount=recount;row.initialDiff=initial;
   }
   centers.add(center);result.push(row);
   if(result.length>LIMIT)throw Error('Limite de '+LIMIT.toLocaleString('pt-BR')+' registros excedido.');
  }catch(e){throw Error('Aba final, linha '+line+': '+e.message);}
 }
 if(!result.length)throw Error('A aba final não contém produtos calculados. Confira o preenchimento e salve a planilha no Excel antes de importar.');
 if(centers.size!==1)throw Error('A aba final contém mais de um centro. Importe uma única loja por inventário.');
 return result;
}
function clockValue(v){
 if(typeof v==='number'&&v>=0&&v<1){const t=Math.round(v*86400);if(t>=86400)throw Error('Horário inválido.');return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(x=>String(x).padStart(2,'0')).join(':');}
 const m=/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(clean(v));if(!m||+m[1]>23||+m[2]>59||+(m[3]||0)>59)throw Error('Horário inválido: '+clean(v));return [m[1].padStart(2,'0'),m[2],m[3]||'00'].join(':');
}
function identification(value){
 const date=dateValue(value.date),extraction=clockValue(value.extraction),start=clockValue(value.start),end=clockValue(value.end);
 if(!date||extraction>start||start>end)throw Error('Informe data e horários na ordem: extração SAP, início e término da contagem (mesmo dia).');
 return {date,extraction,start,end};
}
function metadataWorkbook(wb){
 const sheet=wb.Sheets[wb.SheetNames.find(n=>normalize(n)==='identificacaodoinventario')];if(!sheet)return null;
 try{return identification({date:importedDate(sheet.B3?.v,!!wb.Workbook?.WBProps?.date1904),extraction:sheet.B4?.v,start:sheet.B5?.v,end:sheet.B6?.v});}catch(e){throw Error('Identificação do inventário incompleta ou inválida: '+e.message);}
}
const SALE_HEADER=[['datadelancamento','datalancamento','data'],['horadoregistro','horaregistro','hora','horarioregistro'],['centro','loja'],['material','codmater','codigodomaterial'],['deposito'],['qtdumregistro','qtd','quantidade','quantidadeumregistro','quantidadenaumregistro'],['montanteemmi','montante','valor'],['tipodemovimento','tipomovimento']].map(a=>a.map(normalize));
const keyOf=r=>[r.center,r.material,r.dep].join('|');
function salesData(input,raw=input,meta,center,date1904=false){
 const h=findHeader(input,SALE_HEADER);if(h.score!==SALE_HEADER.length||h.duplicate)throw Error('Cabeçalho de vendas incompleto. São necessários data, hora, centro, material, depósito, quantidade, montante em MI e tipo de movimento.');
 const out=[];
 for(let i=h.index+1;i<input.length;i++){
  const row=input[i]||[],n=raw[i]||[],v=h.map.map((j,k)=>[0,1,5,6].includes(k)&&typeof n[j]==='number'?n[j]:row[j]);
  if(v.every(x=>clean(x)==='')||(!clean(v[3])&&row.some(x=>/^(total|totais|totalgeral)$/.test(normalize(x)))))continue;
  // SAP costuma apresentar uma linha de total sem material, centro ou data.
  if(!clean(v[3])&&!clean(v[2])&&(!clean(v[0])||/total/i.test(clean(v[0]))))continue;
  if(!clean(v[3])||!clean(v[2])||!clean(v[4]))throw Error('Vendas, linha '+(i+1)+': material, centro ou depósito ausente.');
  if(clean(v[2]).toUpperCase()!==center)throw Error('Relatório contém centro diferente do inventário, linha '+(i+1)+'.');
  if(clean(v[7])!=='251')continue;
  const date=importedDate(typeof v[0]==='string'?v[0].replace(/\./g,'/'):v[0],date1904);if(!date)throw Error('Data da venda ausente na linha '+(i+1)+'.');if(date!==meta.date)continue;
  const time=clockValue(v[1]),dep=clean(v[4]),phase=time<meta.extraction?'Antes da extração':time<meta.start?'Entre extração e início':time<=meta.end?'Durante a contagem':'Após a contagem';
  out.push({date,time,center,material:clean(v[3]),dep:/^\d{1,4}$/.test(dep)?dep.padStart(4,'0'):dep,qty:number(v[5],'Quantidade da venda'),amount:number(v[6],'Montante em MI'),phase});
 }
 return out;
}
function readWorkbook(X,wb){
 const selected=selectWorkbookSheet(wb.SheetNames),sheet=wb.Sheets[selected.name];
 if(!sheet)throw Error('Não foi possível ler a aba selecionada.');
 const opts={header:1,range:0,defval:'',blankrows:true};
 const formatted=X.utils.sheet_to_json(sheet,{...opts,raw:false}),raw=X.utils.sheet_to_json(sheet,{...opts,raw:true});
 if(selected.final)return {rows:importFinalRows(formatted,raw,!!wb.Workbook?.WBProps?.date1904),headerLine:requireFinalHeader(formatted).index+1,source:selected.name,final:true,meta:metadataWorkbook(wb)};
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
 const end=new Date(Date.UTC(yyyy,mm+6,Math.min(dd,new Date(Date.UTC(yyyy,mm+7,0)).getUTCDate())));
 return validity<iso(start)?'VENCIDA':validity<iso(end)?'VENCE EM MENOS DE 6 MESES':'';
}
function setCount(r,n){if(r.firstCount!==undefined&&r.count!==n)throw Error('A contagem auditada deve ser corrigida na planilha padrão e importada novamente.');if(r.count!==n){r.count=n;if(diff(r)<=0||diff(r)===null)r.validity='';}}
const dateBR=v=>v?v.split('-').reverse().join('/'):'';
const finalRow=r=>[r.ean,r.material,r.desc,r.stock,r.count??'',diff(r)??'',diff(r)>0?(r.validity?dateBR(r.validity):'COLOCAR VALIDADE'):'',status(r),r.dep,r.center,r.price??'',r.value??'',r.group,r.groupName];
const hasRecountAudit=rows=>rows.length>0&&rows.every(r=>r.firstCount!==undefined);
const auditedFinalRow=r=>[...finalRow(r),r.firstCount??'',r.recount??'',r.initialDiff??''];
const ready=rows=>rows.length>0&&rows.every(r=>r.count!==null&&(diff(r)<=0||!!r.validity));

export {importFinalRows,identification,ready,hasRecountAudit};
