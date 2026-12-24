/* Inventários Vonný — persistência e análise de vendas em produção. */
(function (global) {
'use strict';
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
function localDateSP(now=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(v=>[v.type,v.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
function mb51Period(from,to){
 try{from=dateValue(from);to=dateValue(to);}catch{throw Error('Informe datas válidas para o período da MB51.');}
 if(!from||!to||from>to)throw Error('Informe o período completo da MB51: data inicial e final (em ordem cronológica).');
 return {from,to};
}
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
function importFinalRows(formatted,raw=formatted,date1904=false,freshAudit=[]){
 const freshKeys=new Map();for(const f of freshAudit){const k=[f.center,f.material,f.dep].join("|");const a=freshKeys.get(k)||[];a.push(f.stock);freshKeys.set(k,a);}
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
    if(first===null||initial===null)throw Error('Primeira contagem ou divergência inicial inconsistente.');
    const original=first-initial;
    if(Math.abs(original-row.stock)>1e-8){
     const fresh=freshKeys.get([row.center,row.material,row.dep].join("|"))||[];
     if(Math.abs(initial)<=1e-8||fresh.length!==1||Math.abs(fresh[0]-row.stock)>1e-8)throw Error('Saldo da recontagem não confere com a nova extração SAP.');
     row.appliedStock=row.stock;row.stock=original;
    }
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
const keyOf=r=>[clean(r.center).toUpperCase(),clean(r.material).replace(/^0+(?=\d)/,''),clean(r.dep).padStart(4,'0')].join('|');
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
  if(!/^\d{3}$/.test(clean(v[7])))throw Error('Tipo de movimento ausente ou inválido na linha '+(i+1)+'.');if(clean(v[7])!=='251')continue;
  const date=importedDate(typeof v[0]==='string'?v[0].replace(/\./g,'/'):v[0],date1904);if(!date)throw Error('Data da venda ausente na linha '+(i+1)+'.');if(date!==meta.date)continue;
  const time=clockValue(v[1]),dep=clean(v[4]),phase=time<meta.extraction?'Antes da extração':time<meta.start?'Entre extração e início':time<=meta.end?'Durante a contagem':'Após a contagem';
  out.push({date,time,center,movement:'251',material:clean(v[3]),dep:/^\d{1,4}$/.test(dep)?dep.padStart(4,'0'):dep,qty:number(v[5],'Quantidade da venda'),amount:number(v[6],'Montante em MI'),phase});
 }
 return out;
}
const MOV_CODES=['251','252','311','312','201','202','122','123','Z38','Z40','913','914','861','862','863','864'];
const DEP_CODES=['0010','0020','0030','0035','0040','0050','0060','0070','0090'];
const materialKey=v=>clean(v).replace(/^0+(?=\d)/,'');
const sapNumber=(v,label)=>number(typeof v==='string'&&/^[\d.,]+-$/.test(v.trim())?'-'+v.trim().slice(0,-1):v,label);
function mm60Data(input,raw,center){
 const schema=[['material','codmater'],['centro'],['preco'],['moeda'],['/','unidadedepreco','unidadepreco']].map(x=>x.map(normalize));
 const h=findHeader(input.map(row=>row.map(v=>clean(v)==='/'?'unidadedepreco':v)),schema.map(x=>x.filter(Boolean)));
 if(h.score!==schema.length||h.duplicate)throw Error('Cabeçalho MM60 incompleto ou duplicado: Material, Centro, Preço, Moeda e unidade de preço (/).');
 const result=new Map();center=clean(center).toUpperCase();
 for(let i=h.index+1;i<input.length;i++){
  const row=input[i]||[], n=raw[i]||[], v=h.map.map((j,k)=>[2,4].includes(k)&&typeof n[j]==='number'?n[j]:row[j]);
  if(!clean(v[0])&&!clean(v[1]))continue;
  const material=materialKey(v[0]);
  if(!/^\d+$/.test(material)||clean(v[1]).toUpperCase()!==center)throw Error('MM60 linha '+(i+1)+': material inválido ou centro diferente do inventário.');
  if(clean(v[3]).toUpperCase()!=='BRL')throw Error('MM60 linha '+(i+1)+': moeda diferente de BRL.');
  const amount=sapNumber(v[2],'Preço MM60'),unit=sapNumber(v[4],'Unidade de preço MM60');
  if(!Number.isFinite(amount)||amount<0||!Number.isFinite(unit)||unit<=0)throw Error('MM60 linha '+(i+1)+': preço ou unidade inválida.');
  const price=amount/unit,previous=result.get(material);
  if(previous&&previous.price!==price)throw Error('MM60: preços conflitantes para material '+material+'.');
  result.set(material,{material,center,price,currency:'BRL',status:price===0?'zero_a_conferir':'valido'});
 }
 if(!result.size)throw Error('MM60 sem materiais válidos.');
 return [...result.values()];
}
function reportData(input,raw,center,kind,date1904=false){
 const schema=kind==='MB51'?SALE_HEADER:[['material','codmater'],['centro'],['deposito'],['utilizacaolivre','utillivre']].map(x=>x.map(normalize));
 const h=findHeader(input,schema);if(h.score!==schema.length||h.duplicate)throw Error('Cabeçalho '+kind+' incompleto ou duplicado. Confira os campos: '+schema.filter((_,i)=>h.map[i]<0).map(a=>a[0]).join(', ')+'.');
 const header=input[h.index].map(normalize),optionalIndexes=new Map(),optional=(row,...names)=>{const key=names.join('|');if(!optionalIndexes.has(key)){const targets=names.map(normalize);optionalIndexes.set(key,header.findIndex(x=>targets.includes(x)));}const i=optionalIndexes.get(key);return i<0?'':clean(row[i]);};
 const out=[];center=clean(center).toUpperCase();
 for(let i=h.index+1;i<input.length;i++){
  const r=input[i]||[],n=raw[i]||[],v=h.map.map((j,k)=>((kind==='MB51'?[0,1,5,6]:[3]).includes(k)&&typeof n[j]==='number')?n[j]:r[j]);
  const [m,c,d]=kind==='MB51'?[v[3],v[2],v[4]]:[v[0],v[1],v[2]];
  if(!clean(m)&&!clean(c)&&!clean(d))continue;
  if(!clean(m)||!clean(c)||!clean(d))throw Error(kind+' linha '+(i+1)+': identificação incompleta.');
  if(clean(c).toUpperCase()!==center)throw Error(kind+' linha '+(i+1)+': centro diferente de '+center+'.');
  const item={material:materialKey(m),center,dep:clean(d).padStart(4,'0'),line:i+1};
  if(kind==='MB51'){
   const movement=clean(v[7]).toUpperCase();if(!/^[A-Z0-9]{3}$/.test(movement))throw Error('Movimento inválido na linha '+(i+1));
   Object.assign(item,{date:importedDate(typeof v[0]==='string'?v[0].replace(/\./g,'/'):v[0],date1904),time:clockValue(v[1]),movement,qty:sapNumber(v[5],'Quantidade'),amount:sapNumber(v[6],'Montante'),doc:optional(r,'Doc.material','Documento material'),ref:optional(r,'Referência'),user:optional(r,'Nome do usuário','Usuário'),year:optional(r,'Ano do documento material','Ano documento material','Ano doc.material'),item:optional(r,'Item documento material','Item doc.material','Item do documento'),originalDoc:optional(r,'Documento material estornado','Documento original estornado','Doc.material estornado'),originalYear:optional(r,'Ano do documento estornado','Ano documento estornado'),originalItem:optional(r,'Item do documento estornado','Item documento estornado')});
   if(!item.date)throw Error('Data ausente na linha '+(i+1));
  }else Object.assign(item,{qty:sapNumber(v[3],'Utilização livre'),lot:optional(r,'Lote')});
  out.push(item);
 }
 return out;
}
// O horário vindo do SAP é horário de registro; não comprova a hora da venda.
const MOV_PAIRS={'251':['252'],'252':['251'],'311':['312'],'312':['311'],'201':['202'],'202':['201'],'122':['123'],'123':['122'],'Z38':['914'],'Z40':['914'],'913':['914'],'914':['Z38','Z40','913'],'861':['864'],'864':['861'],'862':['863'],'863':['862']};
const dayDistance=(a,b)=>Math.abs(Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000;
const sourceLink=(a,b)=>!!(a.originalDoc&&a.originalYear&&a.originalItem&&b.doc&&b.year&&b.item&&a.originalDoc===b.doc&&a.originalYear===b.year&&a.originalItem===b.item);
function reversalAlerts(all,active,window){
 const alerts=[],activeSet=new Set(active),keys=new Map(),docs=new Map();
 for(const v of all){
  const k=[v.dep,v.movement,Math.sign(v.qty),v.date].join('|');if(!keys.has(k))keys.set(k,[]);keys.get(k).push(v);
  if(v.doc&&v.year&&v.item){const d=[v.doc,v.year,v.item].join('|');if(!docs.has(d))docs.set(d,[]);docs.get(d).push(v);}
 }
 const allowed=(a,b)=>a!==b&&a.dep===b.dep&&a.qty*b.qty<0&&(MOV_PAIRS[a.movement]||[]).includes(b.movement);
 const linked=new Map(),reverse=new Map();
 for(const v of all){
  if(!v.originalDoc||!v.originalYear||!v.originalItem)continue;
  const candidates=(docs.get([v.originalDoc,v.originalYear,v.originalItem].join('|'))||[]).filter(b=>allowed(v,b)&&sourceLink(v,b));
  if(candidates.length!==1)continue;
  const b=candidates[0];linked.set(v,b);if(!reverse.has(b))reverse.set(b,[]);reverse.get(b).push(v);
 }
 const after=v=>window&&(v.date>window.date||(v.date===window.date&&v.time>window.end));
 for(const v of activeSet){
  if(!v.qty||!MOV_PAIRS[v.movement])continue;
  const original=linked.get(v)||v,confirmed=reverse.get(original)||[];
  if(confirmed.length){
   const q=confirmed.reduce((sum,r)=>sum+Math.abs(r.qty),0),n=Math.abs(original.qty);
   const type=Math.abs(q-n)<1e-8?'Estorno total confirmado':q<n?'Estorno parcial confirmado':'Estornos excedem movimento — revisar';
   alerts.push(type+' '+original.movement+' '+original.dep+' ('+q+'/'+n+')'+(confirmed.some(r=>r.date!==original.date)?' • outro dia':'')+(confirmed.some(after)?' • registro após contagem/recontagem':''));
   continue;
  }
  const candidates=[];
  for(let offset=-2;offset<=2;offset++){
   const day=new Date(v.date+'T00:00:00Z');day.setUTCDate(day.getUTCDate()+offset);
   for(const c of MOV_PAIRS[v.movement])for(const b of keys.get([v.dep,c,-Math.sign(v.qty),day.toISOString().slice(0,10)].join('|'))||[])if(allowed(v,b)&&!linked.has(b)&&!reverse.has(b))candidates.push(b);
  }
  if(candidates.length){
   const equal=candidates.some(b=>Math.abs(b.qty+v.qty)<1e-8),partial=candidates.some(b=>Math.abs(b.qty)<Math.abs(v.qty));
   alerts.push('Possível estorno '+v.movement+' '+v.dep+' ('+candidates.length+' candidato(s)'+(equal?', quantidade compatível com total':partial?', quantidade compatível com parcial':'')+'; vínculo não confirmado)'+(candidates.some(b=>dayDistance(b.date,v.date)>0)?' • outro dia':'')+(candidates.some(after)?' • registro após contagem/recontagem':''));
  }else alerts.push('Sem estorno correspondente no arquivo (±2 dias): '+v.movement+' '+v.dep);
 }
 return [...new Set(alerts)];
}
const isDivergent=p=>p.firstCount!=null&&Math.abs(Number(p.firstCount)-Number(p.stock))>1e-8;
const freshKey=p=>keyOf(p);
function effectiveStockMap(rows,a){
 const fresh=new Map(),duplicates=new Map();
 for(const p of a?.fresh||[]){const k=freshKey(p);fresh.set(k,(fresh.get(k)||0)+Number(p.stock));}
 for(const p of rows){const k=freshKey(p);duplicates.set(k,(duplicates.get(k)||0)+1);}
 return new Map(rows.map(p=>{
  if(!a||!isDivergent(p))return [p.id,p.stock];
  const k=freshKey(p);
  return [p.id,duplicates.get(k)===1&&fresh.has(k)?fresh.get(k):null];
 }));
}
// Agrupa por documento e horário apenas quando há contrapartidas internas
// equilibradas. Operações sem vínculo comprovado continuam separadas por depósito.
function movementRoutes(records){
 const byCode=new Map(),internal=new Set(['311','312','Z38','Z40','913','914']);
 const amounts=(list)=>{const out=new Map(),inc=new Map();for(const v of list){if(!v.qty)continue;const m=v.qty<0?out:inc;m.set(v.dep,(m.get(v.dep)||0)+v.qty);}return {out,inc};};
 const entries=m=>[...m].sort(([a],[b])=>a.localeCompare(b));
 const add=(to,from)=>{for(const [d,q] of from)to.set(d,(to.get(d)||0)+q);};
 const total=m=>[...m.values()].reduce((s,q)=>s+q,0);
 for(const v of records){if(!MOV_CODES.includes(v.movement)||!v.qty)continue;if(!byCode.has(v.movement))byCode.set(v.movement,[]);byCode.get(v.movement).push(v);}
 const result=new Map();
 for(const [code,list] of byCode){
  const docGroups=new Map(),unlinked=[],routes=new Map();
  for(const v of list){if(!internal.has(code)||!v.doc){unlinked.push(v);continue;}const key=JSON.stringify([v.center,v.date,v.time,v.doc,v.year||'']);if(!docGroups.has(key))docGroups.set(key,[]);docGroups.get(key).push(v);}
  for(const group of docGroups.values()){
   const {out,inc}=amounts(group);
   if(!out.size||!inc.size||Math.abs(total(out)+total(inc))>1e-8||[...out.keys()].some(d=>inc.has(d))){unlinked.push(...group);continue;}
   const key=JSON.stringify([entries(out).map(x=>x[0]),entries(inc).map(x=>x[0])]);
   if(!routes.has(key))routes.set(key,{linked:true,out:new Map(),inc:new Map()});const route=routes.get(key);add(route.out,out);add(route.inc,inc);
  }
  const groups=[...routes.values()];if(unlinked.length)groups.push({linked:false,...amounts(unlinked)});
  result.set(code,groups.map(g=>({linked:g.linked,out:entries(g.out),inc:entries(g.inc)})));
 }
 return result;
}
function analysisGrid(rows,analysis,meta){
 const byMaterial=new Map(),mb51=new Map(),mb52=new Map();
 const a=analysis||{},deps=new Set(DEP_CODES),stocks=effectiveStockMap(rows,a),mm60=new Map((a.mm60||[]).map(v=>[v.material,v]));
 for(const p of rows){const k=materialKey(p.material);if(!byMaterial.has(k))byMaterial.set(k,[]);byMaterial.get(k).push(p);}
 for(const v of a.mb51||[]){if(!mb51.has(v.material))mb51.set(v.material,[]);mb51.get(v.material).push(v);}
 for(const v of a.mb52||[]){deps.add(v.dep);const k=v.material+'|'+v.dep;mb52.set(k,(mb52.get(k)||0)+v.qty);}
 const sum=(arr,f)=>arr.every(x=>f(x)!=null)?arr.reduce((s,x)=>s+Number(f(x)),0):null;
 const scope=(v,w)=>w&&v.date===w.date&&v.time>=w.start&&v.time<=w.end;
 const covered=w=>w&&a.mb51&&a.from&&a.to&&w.date>=a.from&&w.date<=a.to;
 return {deps:[...deps].sort(),items:[...byMaterial].map(([material,ps])=>{
  const first=sum(ps,p=>p.firstCount),stock=sum(ps,p=>p.stock),initial=first==null?null:first-stock,divergent=ps.some(isDivergent),recount=sum(ps,p=>p.recount??(!isDivergent(p)?p.firstCount:null)),updated=divergent?sum(ps,p=>stocks.get(p.id)):null;
  const final=divergent?(updated!=null&&recount!=null?Math.round((recount-updated)*1e9)/1e9:null):initial,window=first==null?null:divergent?a.recount:meta;
  const all=mb51.get(material)||[],valid=!!covered(window),reportValid=Array.isArray(a.mb51)&&!!a.from&&!!a.to&&a.from<=a.to;
  const period=reportValid?all.filter(v=>v.date>=a.from&&v.date<=a.to):[],movements=valid?period.filter(v=>scope(v,window)):[];
  const amounts=new Map(),windowAmounts=new Map(),alerts=[],transfers=new Map();
  // Uma transferência interna comprovada fora da janela é histórico, não alerta.
  const internalCodes=new Set(['311','312','Z38','Z40','913','914']),documentGroups=new Map(),normalTransfers=new Set();
  for(const v of period){
   if(!internalCodes.has(v.movement)||!v.doc||!v.qty)continue;
   const key=JSON.stringify([v.movement,v.center,v.date,v.time,v.doc,v.year||'']);
   if(!documentGroups.has(key))documentGroups.set(key,[]);
   documentGroups.get(key).push(v);
  }
  for(const group of documentGroups.values()){
   const routes=movementRoutes(group).get(group[0].movement)||[];
   if(routes.length===1&&routes[0].linked)for(const v of group)normalTransfers.add(v);
  }
  const add=(map,v)=>{const m=map.get(v.movement)||[0,0];m[v.qty<0?0:1]+=v.qty;map.set(v.movement,m);};
  for(const v of period){if(!MOV_CODES.includes(v.movement)){alerts.push('Movimento não classificado '+v.movement);continue;}add(amounts,v);
   if(['311','312','Z38','Z40','913','914'].includes(v.movement)){
    if(valid&&!scope(v,window)&&normalTransfers.has(v))continue;
    const phase=!valid?'Janela não confirmada':scope(v,window)?(divergent?'Durante recontagem':'Durante contagem'):(v.date<window.date||(v.date===window.date&&v.time<window.start))?'Antes da janela':'Após a janela';
    const k=[phase,v.movement,v.dep].join(' | '),m=transfers.get(k)||[0,0];m[v.qty<0?0:1]+=v.qty;transfers.set(k,m);
   }
  }
  for(const v of movements)if(MOV_CODES.includes(v.movement))add(windowAmounts,v);
  for(const [k,[out,inc]] of transfers)alerts.push(k+': '+[out?String(out):'',inc?'+'+inc:''].filter(Boolean).join(' / '));
  alerts.push(...reversalAlerts(all,movements,window));
  return {material,ps,mm60: mm60.get(material),desc:ps[0].desc,stock,first,initial,updated,recount,final,divergent,valid,reportValid,amounts,windowAmounts,routes:movementRoutes(period),history:all,alerts:[...new Set(alerts)],deposits:Object.fromEntries([...deps].map(d=>[d,a.mb52?mb52.get(material+'|'+d)||0:null]))};
 })};
}

// A ausência de dados não é zero; uma coluna só é ocultável quando todos os
// materiais têm dados confirmados e nenhum deles contém entradas OU saídas.
function materialDivergenceValue(p){
 if(!Number.isFinite(p.final))return null;
 if(p.final===0)return 0;
 const prices=p.ps.map(x=>{if(typeof x.price==='number'&&Number.isFinite(x.price)&&x.price>0)return x.price;const m=p.mm60;return m&&m.center===x.center&&m.currency==='BRL'&&m.status==='valido'&&Number.isFinite(m.price)&&m.price>0?m.price:null;});
 if(!prices.length||prices.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0)||new Set(prices).size!==1)return null;
 const value=p.final*prices[0];return Number.isFinite(value)?value:null;
}
function divergenceValueTotals(items){
 const totals={positive:0,negative:0,net:0,pending:0,unpriced:0};
 for(const p of items){if(!Number.isFinite(p.final)){totals.pending++;continue;}
  const v=materialDivergenceValue(p);if(v===null){totals.unpriced++;continue;}
  if(v>0)totals.positive+=v;else if(v<0)totals.negative+=v;
 }
 totals.net=totals.positive+totals.negative;return totals;
}
function adjustedDivergenceValueTotals(items,meta){
 const treatments=meta?.tratamentos_materiais||{};
 const adjusted=items.filter(p=>Object.hasOwn(treatments,p.material)&&treatments[p.material]?.situacao==='Ajustado SAP');
 return {...divergenceValueTotals(adjusted),materials:adjusted.length};
}
function zeroAnalysisColumns(items,deps,codes=MOV_CODES){
 if(!items.length)return {movements:[],deposits:[]};
 return {
  movements:codes.filter(code=>items.every(p=>{const [out,inc]=p.amounts.get(code)||[0,0];return !!p.reportValid&&out===0&&inc===0;})),
  deposits:deps.filter(dep=>items.every(p=>p.deposits[dep]===0))
 };
}
const TREATMENT_STATUS=['Autorizado para ajuste SAP','Ajustado SAP','Não ajustado','Em análise'];
function applyMaterialTreatment(meta,rows,materials,patch,author,at=new Date().toISOString()){
 const hasStatus=Object.hasOwn(patch,'status'),hasNote=Object.hasOwn(patch,'note');
 if(!hasStatus&&!hasNote)throw Error('Informe uma situação ou justificativa.');
 if(hasStatus&&patch.status!==''&&!TREATMENT_STATUS.includes(patch.status))throw Error('Situação inválida.');
 const note=hasNote?clean(patch.note):'';if(note.length>2000)throw Error('A justificativa deve ter até 2.000 caracteres.');
 const selected=new Set(materials.map(materialKey)),grouped=new Map();
 for(const p of rows){const key=materialKey(p.material);if(selected.has(key)){if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(p);}}
 if(!selected.size||grouped.size!==selected.size)throw Error('Seleção de materiais inválida para este inventário.');
 const treatments={...(meta.tratamentos_materiais||{})},justs={...(meta.justificativas_produtos||{})};
 for(const [key,products] of grouped){
  const previous=Object.hasOwn(treatments,key)?treatments[key]:{};
  const entry={...previous,...(hasStatus?{situacao:patch.status}:{}),...(hasNote?{motivo:note}:{}),atualizado_por:author,atualizado_em:at};
  Object.defineProperty(treatments,key,{value:entry,writable:true,enumerable:true,configurable:true});
  if(hasNote)for(const p of products)Object.defineProperty(justs,String(p.id),{value:note,writable:true,enumerable:true,configurable:true});
 }
 return {...meta,tratamentos_materiais:treatments,justificativas_produtos:justs};
}
function readWorkbook(X,wb){
 const selected=selectWorkbookSheet(wb.SheetNames),sheet=wb.Sheets[selected.name];
 if(!sheet)throw Error('Não foi possível ler a aba selecionada.');
 const opts={header:1,range:0,defval:'',blankrows:true};
 const formatted=X.utils.sheet_to_json(sheet,{...opts,raw:false}),raw=X.utils.sheet_to_json(sheet,{...opts,raw:true});
 if(selected.final){
  const date1904=!!wb.Workbook?.WBProps?.date1904,meta=metadataWorkbook(wb);let freshAudit=[];
  const freshSheet=wb.Sheets[wb.SheetNames.find(n=>normalize(n)==='saldosapdarecontagem')];
  if(freshSheet){
   const optsFresh={header:1,range:'A1:J30006',defval:'',blankrows:false};
   const ff=X.utils.sheet_to_json(freshSheet,{...optsFresh,raw:false}),rr=X.utils.sheet_to_json(freshSheet,{...optsFresh,raw:true});
   if(ff.some((r,i)=>i>0&&r.some(v=>clean(v)!=='')))freshAudit=importRows(mergeSheetRows(ff,rr));
  }
  const rows=importFinalRows(formatted,raw,date1904,freshAudit);
  if(freshSheet){
   const timeCells=['M2','M3','M4','M5'].map(k=>freshSheet[k]?.v);
   const optsFresh={header:1,range:'A1:J30006',defval:'',blankrows:false};
   const ff=X.utils.sheet_to_json(freshSheet,{...optsFresh,raw:false}),rr=X.utils.sheet_to_json(freshSheet,{...optsFresh,raw:true});
   const divergent=rows.filter(isDivergent);
   if(divergent.length){
    if(!meta||timeCells.some(v=>v==null||v===''))throw Error('Identificação da recontagem incompleta na aba SALDO SAP DA RECONTAGEM.');
    const recount=identification({date:importedDate(timeCells[0],date1904),extraction:timeCells[1],start:timeCells[2],end:timeCells[3]});
    if(recount.date<meta.date||(recount.date===meta.date&&recount.extraction<meta.end))throw Error('Extração da recontagem anterior ao término da primeira contagem.');
    const fresh=freshAudit,keys=new Set(fresh.map(keyOf)),counts=new Map();
    if(fresh.some(r=>r.center!==rows[0].center))throw Error('Saldo da recontagem contém outro centro.');
    for(const r of rows)counts.set(keyOf(r),(counts.get(keyOf(r))||0)+1);
    for(const r of divergent)if(!keys.has(keyOf(r))||counts.get(keyOf(r))!==1)throw Error('Saldo da recontagem ausente ou identificação duplicada: '+r.material+' / '+r.dep+'.');
    meta.analise_sap={recount,fresh:fresh.map(r=>({material:r.material,dep:r.dep,center:r.center,stock:r.stock}))};
   }
  }
  return {rows,headerLine:requireFinalHeader(formatted).index+1,source:selected.name,final:true,meta};
 }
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
function setCount(r,n){if(r.firstCount!==undefined&&r.count!==n)throw Error('A contagem auditada deve ser corrigida na planilha padrão e importada novamente.');if(r.count!==n){r.count=n;if(diff(r)<=0||diff(r)===null)r.validity='';}}
const dateBR=v=>v?v.split('-').reverse().join('/'):'';
const finalRow=r=>[r.ean,r.material,r.desc,r.stock,r.count??'',diff(r)??'',diff(r)>0?(r.validity?dateBR(r.validity):'COLOCAR VALIDADE'):'',status(r),r.dep,r.center,r.price??'',r.value??'',r.group,r.groupName];
const hasRecountAudit=rows=>rows.length>0&&rows.every(r=>r.firstCount!==undefined);
function hasIntegratedRecount(rows,meta){
 if(!hasRecountAudit(rows)||!meta?.date||rows.some(p=>p.firstCount==null))return false;
 const divergent=rows.filter(isDivergent);
 if(!divergent.length)return true;
 const a=meta.analise_sap;
 if(!Array.isArray(a?.fresh)||!a.recount)return false;
 try{identification(a.recount);}catch{return false;}
 const stocks=effectiveStockMap(rows,a),invalid=new Set(a.fresh.filter(p=>p.stock==null||p.stock===''||!Number.isFinite(Number(p.stock))).map(keyOf));
 return divergent.every(p=>p.recount!=null&&!invalid.has(keyOf(p))&&stocks.get(p.id)!=null&&Number.isFinite(stocks.get(p.id)));
}
const auditedFinalRow=r=>[...finalRow(r),r.firstCount??'',r.recount??'',r.initialDiff??''];
const ready=rows=>rows.length>0&&rows.every(r=>r.count!==null&&(r.count-(r.appliedStock??r.stock)<=0||!!r.validity));
function physicalDiff(p,stock=p.stock){return p.count==null||stock==null?null:Math.round((Number(p.recount??p.count)-Number(stock))*1e9)/1e9;}
function sapAdjustmentBatch(rows,meta,config,direction){
 if(!['entrada','saida'].includes(direction))throw Error('Tipo de ajuste inválido.');
 if(!config?.loja||!config.centro_custo||!config.conta_razao)throw Error('Configuração contábil da loja pendente.');
 if(rows.some(p=>p.center!==config.loja))throw Error('Configuração contábil incompatível com o inventário.');
 const items=analysisGrid(rows,meta.analise_sap,meta).items;
 const batch=[];
 for(const p of items){
  if(meta.tratamentos_materiais?.[p.material]?.situacao!=='Autorizado para ajuste SAP')continue;
  if(p.final==null||!Number.isFinite(p.final))throw Error('Divergência final pendente: '+p.material);
  if(direction==='entrada'?p.final<=0:p.final>=0)continue;
  const dates=[...new Set(p.ps.map(x=>clean(x.validity)).filter(Boolean))];
  if(direction==='entrada'&&(dates.length!==1||p.ps.some(x=>!clean(x.validity))))throw Error('Confira a validade do material '+p.material+' antes de copiar.');
  const fields=[p.material,p.final,20,config.loja,config.centro_custo,config.conta_razao,direction==='entrada'?'Entrada Inventario':'Perda inventário',1];
  if(fields.some(x=>/[\t\r\n]/.test(String(x))))throw Error('Campo inválido no layout SAP.');
  batch.push({material:p.material,quantidade:p.final,validade:direction==='entrada'?dateValue(dates[0]).split('-').reverse().join('.'):'',fields});
 }
 return batch;
}
function sapConference(meta,sales){
 const a=meta.analise_sap;return a?{fonte:'mb51',quantidade:Array.isArray(a.mb51)?a.mb51.length:null}:{fonte:'vendas',quantidade:sales.length};
}
function sapConfirmed(meta,sales,owner){
 const actual=sapConference(meta,sales),saved=meta.conferencia_vendas;
 return !!owner&&actual.quantidade!==null&&saved?.confirmado_por===owner&&(saved.fonte||'vendas')===actual.fonte&&Number(saved.quantidade)===actual.quantidade;
}
function treatmentPending(rows,meta,sales,owner){
 const pending=[],a=meta.analise_sap;
 if(Object.values(meta.tratamentos_materiais||{}).some(t=>t.situacao==='Autorizado para ajuste SAP'))pending.push('Ajustes SAP autorizados ainda não confirmados');
 if(!rows.length||!rows.every(p=>p.firstCount!=null&&p.count!=null&&(!isDivergent(p)||p.recount!=null)))pending.push('Contagem ou recontagem auditada pendente');
 if(a){
  if(!hasIntegratedRecount(rows,meta))pending.push('Saldo SAP ou identificação da recontagem pendente');
  if(!Array.isArray(a.mb51)||!a.from||!a.to||!meta.date||meta.date<a.from||meta.date>a.to||(rows.some(isDivergent)&&(!a.recount?.date||a.recount.date<a.from||a.recount.date>a.to)))pending.push('MB51 ou período SAP incompleto');
  if(!Array.isArray(a.mb52))pending.push('MB52 pendente');
 }
 const stocks=effectiveStockMap(rows,a);
 if(rows.some(p=>physicalDiff(p,stocks.get(p.id))==null))pending.push('Divergência final pendente');
 if(a&&analysisGrid(rows,a,meta).items.some(p=>Number.isFinite(p.final)&&p.final!==0&&materialDivergenceValue(p)===null))pending.push('Preço médio pendente ou conflitante (MM60)');
 if(rows.some(p=>physicalDiff(p,stocks.get(p.id))>0&&!clean(p.validity)))pending.push('Sobras sem validade');
 if(rows.some(p=>{const d=physicalDiff(p,stocks.get(p.id));return d!=null&&d!==0&&!clean(meta.justificativas_produtos?.[String(p.id)]);}))pending.push('Divergências sem justificativa');
 if(!clean(meta.parecer_controladoria))pending.push('Parecer da Controladoria pendente');
 if(!sapConfirmed(meta,sales,owner))pending.push('Conferência SAP pendente');
 return pending;
}
 function sapChecklistState(record,rows,meta,pend,integrated,readonly,saveFailed){
  const a=meta.analise_sap||{},selected=!!record,divergent=rows.some(isDivergent),mb51=Array.isArray(a.mb51),mb52=Array.isArray(a.mb52),periodOK=!!(a.from&&a.to&&a.from<=a.to&&meta.date&&meta.date>=a.from&&meta.date<=a.to&&(!divergent||a.recount?.date&&a.recount.date>=a.from&&a.recount.date<=a.to)),reportsOK=selected&&mb51&&mb52&&periodOK&&integrated;
  const reviewPending=pend.filter(p=>['Contagem ou recontagem auditada pendente','Saldo SAP ou identificação da recontagem pendente','MB51 ou período SAP incompleto','MB52 pendente','Divergência final pendente','Sobras sem validade','Divergências sem justificativa'].includes(p));
  const badges={mode:[!selected?'Aguardando inventário':record.situacao==='finalizado'?'Inventário finalizado':readonly?'Somente consulta':saveFailed?'Falha ao salvar':'Em andamento',!selected||saveFailed?'pending':'neutral'],mb51:[!mb51?'Não importada':!periodOK?'Período a conferir':a.mb51.length+' registros importados',selected&&mb51&&periodOK?'done':'pending'],mb52:[mb52?a.mb52.length+' registros importados':'Não importada',selected&&mb52?'done':'pending'],recount:[integrated?(divergent?'Saldo integrado':'Não necessária — sem divergências iniciais'):Array.isArray(a.fresh)?'Importado — integração pendente':'Pendente de integração',integrated?'done':'pending'],reports:[reportsOK?'Relatórios integrados':'Pendente',reportsOK?'done':'pending'],review:[reportsOK&&!reviewPending.length?'Sem pendências de dados':'Conferir materiais',reportsOK&&!reviewPending.length?'done':'pending']};
  const pending=selected?[...new Set([...(!mb51||!periodOK?['MB51 ou período SAP incompleto']:[]),...(!mb52?['MB52 pendente']:[]),...(!integrated?['Saldo SAP ou identificação da recontagem pendente']:[]),...pend,...(saveFailed?['Alterações não salvas: tente salvar novamente.']:[])])]:['Selecione um inventário para consultar as pendências.'];
  badges.pending=[pending.length?pending.length+' pendência(s)':'Nenhuma pendência',pending.length?'pending':'done'];
  return {badges,pending,integrated,divergent};
 }
const api={sapChecklistState,materialDivergenceValue,divergenceValueTotals,adjustedDivergenceValueTotals,sapAdjustmentBatch,hasIntegratedRecount,movementRoutes,localDateSP,mb51Period,reportData,analysisGrid,reversalAlerts,effectiveStockMap,zeroAnalysisColumns,applyMaterialTreatment,TREATMENT_STATUS,MOV_CODES,physicalDiff,treatmentPending,parseDelimited,findHeader,mergeSheetRows,importRows,importFinalRows,selectWorkbookSheet,readWorkbook,importedDate,expiryWarning,number,diff,status,countValue,dateValue,setCount,finalRow,ready,hasRecountAudit,auditedFinalRow,AUDIT,LIMIT,SAP,FINAL,FINAL_SHEET,clockValue,identification,salesData,keyOf};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(!global.document)return;
let library, dbQueue=Promise.resolve();
function excel(){return library||(library=import('https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs').catch(()=>{library=null;throw Error('Não foi possível carregar o leitor de Excel. Confira a conexão ou cole os dados do SAP.');}));}
const allowed=()=>global.usuarioTemVisaoVonny?.('inventarios-vonny')===true;
function init(){
 if(!allowed())return;
 const root=document.getElementById('vnInvRoot');if(!root)return;
 const $=id=>root.querySelector('#'+id);
 let rows=[],view='count',page=0,filtered=[],busy=true,record=null,owner=null,sales=[],readonly=false,saveFailed=false,treatmentMeta={},sourceLocked=false,treatmentPage=0;
 const requestedConfig=global.vnInvAbrirConfiguracao===true;delete global.vnInvAbrirConfiguracao;let workflowStep=1,workflowReturn=1;
 const selectedMaterials=new Set();let selectionRecord=null,selectionPage=[],selectPageBox=null;
 const db=global.obterClienteSupabase?.(), table='vn_inventarios_producao';
 const transferPanel=document.createElement('div');transferPanel.style.cssText='padding:12px;margin:8px 0;border:1px solid var(--primary);border-radius:8px';transferPanel.hidden=true;
 const transferLabel=document.createElement('div'),transferSelect=document.createElement('select'),transferButton=document.createElement('button'),transferHistory=document.createElement('details'),transferSummary=document.createElement('summary'),transferLog=document.createElement('div');
 transferButton.type='button';transferButton.textContent='Transferir inventário';transferSummary.textContent='Histórico de transferências';transferHistory.append(transferSummary,transferLog);transferPanel.append(transferLabel,transferSelect,transferButton,transferHistory);$('vnInvHistory').parentElement.after(transferPanel);
 const sapPanel=document.createElement('details');sapPanel.style.cssText='padding:12px;margin:8px 0;border:1px solid var(--primary);border-radius:8px';const sapTitle=document.createElement('summary');sapTitle.textContent='Ajustes de inventário no SAP';sapPanel.append(sapTitle);const sapStep=[...root.querySelectorAll('h2,h3,h4,summary')].find(e=>e.textContent.includes('Analisar movimentações e estoques SAP por material'));const sapGrid=$('vnInvSapGrid');let sapAnchor=sapGrid;if(sapStep){let p=sapGrid;while(p.parentElement&&p.parentElement!==root){p=p.parentElement;if(p.contains(sapStep)){sapAnchor=p;break;}}}sapAnchor.after(sapPanel);sapPanel.dataset.invStep='5';sapPanel.hidden=true;sapPanel.open=true;
 const sapNotice=document.createElement('div');sapPanel.append(sapNotice);
 const configPanel=document.createElement('section');configPanel.className='vn-inv-panel';configPanel.dataset.invStep='config';configPanel.hidden=true;sapPanel.after(configPanel);
 const configHead=document.createElement('h3');configHead.textContent='Cadastro de centros de custo SAP';configPanel.append(configHead);
 const configHelp=document.createElement('p');configHelp.className='vn-inv-muted';configHelp.textContent='Cadastre primeiro a nova loja no Painel Geral de Unidades e Redes. Atualize a lista abaixo, selecione a unidade e informe o centro de custo e a conta razão. Nenhum centro de custo é atribuído automaticamente.';configPanel.append(configHelp);
 const configStatus=document.createElement('p');configStatus.className='vn-inv-muted';configStatus.setAttribute('role','status');configPanel.append(configStatus);
 const configForm=document.createElement('div');configForm.className='vn-inv-config-fields';configPanel.append(configForm);
 const configFields=['Loja / centro','Centro de custo','Conta razão'].map((label,i)=>{const wrap=document.createElement('label'),input=document.createElement(i===0?'select':'input');wrap.textContent=label;if(i!==0){input.type='text';input.placeholder=label;input.maxLength=40;}if(i===2)input.value='4121000003';wrap.append(input);configForm.append(wrap);return input;});
 configFields[0].add(new Option('Selecione a unidade',''));
 const configMsg=document.createElement('p');configMsg.setAttribute('role','status');configPanel.append(configMsg);
 const configActions=document.createElement('div');configActions.className='vn-inv-flex';configActions.style.marginTop='12px';configPanel.append(configActions);
 const configHistory=document.createElement('div');configHistory.className='vn-inv-config-history';configPanel.append(configHistory);
 let configEntries=new Map(),configBusy=false,configReady=false;
 function syncConfig(){const selected=configFields[0].value;configFields[0].disabled=configBusy||!configReady;configFields[1].disabled=configFields[2].disabled=configBusy||!configReady||!selected;configRefresh.disabled=configBusy;configSave.disabled=configBusy||!configReady||!selected||!configFields[1].value.trim()||!configFields[2].value.trim();configDelete.disabled=configBusy||!configReady||!configEntries.has(selected);configHistoryBtn.disabled=configBusy||!configReady||!selected;}
 function applyConfigSelection(){const selected=configFields[0].value,row=configEntries.get(selected);configFields[1].value=row?.centro_custo||'';configFields[2].value=row?.conta_razao||'4121000003';configHistory.replaceChildren();configMsg.textContent=selected?(row?'Configuração existente — altere os campos para atualizar.':'Unidade sem configuração — informe o centro de custo para cadastrar.'):'Selecione uma unidade.';syncConfig();}
 async function refreshConfig(){const central=await db.rpc('vn_lojas_estado');if(central.error||!central.data?.inicializado)throw Error('Cadastro central de unidades indisponível.');const {data,error}=await db.from('vn_inv_config_sap_producao').select('loja,centro_custo,conta_razao').order('loja');if(error)throw error;const selected=configFields[0].value;configEntries=new Map(data.map(row=>[row.loja,row]));const units=[...new Set(central.data.lojas.map(l=>String(l.codigo).trim().toUpperCase()).filter(code=>/^B[0-9]{3}$/.test(code)))].sort();const pending=units.filter(code=>!configEntries.has(code));const configured=units.filter(code=>configEntries.has(code));configFields[0].replaceChildren(new Option('Selecione a unidade',''));for(const [label,list] of [['Sem centro de custo cadastrado',pending],['Já configuradas',configured]]){if(!list.length)continue;const group=document.createElement('optgroup');group.label=label;for(const code of list){const row=configEntries.get(code);group.append(new Option(row?code+' — '+row.centro_custo:code,code));}configFields[0].append(group);}configFields[0].value=units.includes(selected)?selected:'';configReady=true;configStatus.textContent=configured.length+' unidades configuradas · '+pending.length+' aguardando cadastro contábil.';applyConfigSelection();}
 async function runConfig(fn){if(configBusy)return;configBusy=true;syncConfig();try{await fn();}catch(e){configMsg.textContent=e.message||'Não foi possível concluir a operação.';}finally{configBusy=false;syncConfig();}}
 const configButton=(label,fn,primary=false)=>{const b=document.createElement('button');b.type='button';b.textContent=label;if(primary)b.className='vn-inv-primary';b.onclick=()=>runConfig(fn);configActions.append(b);return b;};
 const configRefresh=configButton('Atualizar lista de lojas',refreshConfig);
 const configSave=configButton('Salvar configuração',async()=>{const [loja,centro_custo,conta_razao]=configFields.map(x=>x.value.trim().toUpperCase());if(!/^B[0-9]{3}$/.test(loja)||!centro_custo||!conta_razao)throw Error('Informe loja, centro de custo e conta razão válidos.');if(!confirm('Salvar configuração contábil de '+loja+'?'))return;const {error}=await db.from('vn_inv_config_sap_producao').upsert({loja,centro_custo,conta_razao,atualizado_em:new Date().toISOString()});if(error)throw error;await refreshConfig();configMsg.textContent='Configuração salva para '+loja+'.';},true);
 const configDelete=configButton('Excluir configuração',async()=>{const loja=configFields[0].value;if(!configEntries.has(loja)||!confirm('Excluir configuração contábil de '+loja+'?'))return;const {error}=await db.from('vn_inv_config_sap_producao').delete().eq('loja',loja);if(error)throw error;await refreshConfig();configMsg.textContent='Configuração excluída de '+loja+'.';});
 const configHistoryBtn=configButton('Consultar histórico contábil',async()=>{const loja=configFields[0].value.trim().toUpperCase();if(!loja)throw Error('Informe a loja.');const {data,error}=await db.rpc('vn_inv_config_sap_historico_producao',{p_loja:loja});if(error)throw error;configHistory.replaceChildren();if(!data.length){configHistory.textContent='Nenhuma alteração disponível para consulta.';return;}for(const h of data){const line=document.createElement('div');line.textContent=[new Date(h.criado_em).toLocaleString('pt-BR'),h.responsavel,({INSERT:'Inclusão',UPDATE:'Alteração',DELETE:'Exclusão'})[h.operacao]||h.operacao,'Anterior: '+(h.anterior?[h.anterior.centro_custo,h.anterior.conta_razao].join(' / '):'—'),'Novo: '+(h.novo?[h.novo.centro_custo,h.novo.conta_razao].join(' / '):'—')].join(' | ');configHistory.append(line);}});
 configFields[0].onchange=applyConfigSelection;configFields.slice(1).forEach(input=>input.oninput=syncConfig);syncConfig();
 function syncWorkflowControls(){if(workflowStep!=='config'&&workflowStep>1&&!record)workflowStep=1;const isConfig=workflowStep==='config';root.querySelectorAll('[data-inv-step]').forEach(p=>p.hidden=p.dataset.invStep!==String(workflowStep));root.querySelectorAll('[data-inv-go]').forEach(b=>{const n=Number(b.dataset.invGo);b.disabled=busy||(n>1&&!record);if(n===workflowStep)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});$('vnInvWorkflowConfig').hidden=!global.usuarioTemVisaoVonny('administrativo');$('vnInvWorkflowConfig').disabled=busy||isConfig;$('vnInvWorkflowPrev').disabled=busy||(!isConfig&&workflowStep===1);$('vnInvWorkflowPrev').textContent=isConfig?'← Voltar ao inventário':'← Anterior';$('vnInvWorkflowNext').hidden=isConfig||workflowStep===6;$('vnInvWorkflowNext').disabled=busy||!record;$('vnInvWorkflowStage').textContent=isConfig?'Configuração contábil SAP':'Etapa '+workflowStep+' de 6';}
 function setWorkflowStep(step,scroll=true){if(step==='config'&&!global.usuarioTemVisaoVonny('administrativo'))return;if(step!=='config'&&(!Number.isInteger(step)||step<1||step>6||step>1&&!record))return;if(step==='config'&&workflowStep!=='config'){workflowReturn=workflowStep;workflowStep=step;syncWorkflowControls();void runConfig(refreshConfig);}else{workflowStep=step;syncWorkflowControls();}if(scroll)$('vnInvWorkflow').scrollIntoView({block:'start',behavior:'smooth'});}
 function syncWorkflow(counted,missing,pend,integrated){const finalized=record?.situacao==='finalizado',kind=classificationInfo?.id===record?.id?classificationInfo?.tipo:null;const labels=[record?'Registrado':'Aguardando arquivo',record&&validMeta()&&['completo','parcial'].includes(kind)?'Identificado':'Pendente',rows.length&&counted===rows.length&&!missing&&rows.every(p=>p.firstCount!=null&&(!isDivergent(p)||p.recount!=null))?'Contagem auditada':'Pendente',integrated&&Array.isArray(treatmentMeta.analise_sap?.mb51)&&Array.isArray(treatmentMeta.analise_sap?.mb52)?'Relatórios integrados':'Pendente',sapConfirmed(treatmentMeta,sales,owner)&&!pend.length?'Conferido':'Pendente',finalized?'Finalizado':record&&!pend.length&&validMeta()?'Pronto para finalizar':'Pendente'];labels.forEach((label,i)=>{root.querySelector('[data-inv-stage-state="'+(i+1)+'"]').textContent=label;});$('vnInvWorkflowRecord').textContent=record?((finalized?'Finalizado':readonly?'Somente consulta':'Em andamento')+(kind==='parcial'?' · Parcial':kind==='completo'?' · Completo':'') ):'Nenhum inventário selecionado';syncWorkflowControls();}
 root.querySelectorAll('[data-inv-go]').forEach(b=>b.onclick=()=>{if(!busy)setWorkflowStep(Number(b.dataset.invGo));});$('vnInvWorkflowConfig').onclick=()=>{if(!busy)setWorkflowStep('config');};$('vnInvWorkflowPrev').onclick=()=>{if(!busy)setWorkflowStep(workflowStep==='config'?workflowReturn:workflowStep-1);};$('vnInvWorkflowNext').onclick=()=>{if(!busy)setWorkflowStep(workflowStep+1);};

 const sapActions=document.createElement('div');sapActions.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:16px 0';sapPanel.append(sapActions);
 const sapGroups={};for(const [key,title,icon] of [['entrada','Entradas SAP','fa-arrow-down'],['saida','Saídas SAP','fa-arrow-up'],['export','Layout e exportação','fa-file-export']]){const card=document.createElement('div');card.style.cssText='display:flex;flex-direction:column;gap:8px;padding:16px;border:1px solid var(--primary);border-radius:12px';const heading=document.createElement('strong');const glyph=document.createElement('i');glyph.className='fa-solid '+icon;heading.append(glyph,document.createTextNode('  '+title));card.append(heading);sapActions.append(card);sapGroups[key]=card;}
 const sapBtn=(label,fn)=>{const b=document.createElement('button');b.type='button';const confirmAction=label.startsWith('Confirmar'),group=/entradas/i.test(label)?'entrada':/saídas/i.test(label)?'saida':'export';const icon=document.createElement('i');icon.className='fa-solid '+(confirmAction?'fa-circle-check':label.startsWith('Copiar')?'fa-copy':label.startsWith('Exportar')?'fa-file-excel':'fa-eye');b.append(icon,document.createTextNode('  '+label));b.style.cssText='display:flex;align-items:center;gap:8px;text-align:left;justify-content:flex-start;min-height:44px;padding:10px 12px;border-radius:8px;white-space:normal;'+(confirmAction?'background:#166534;color:white;border:1px solid #166534;margin-top:6px;font-weight:600;':'');b.onclick=async()=>{try{await fn();}catch(e){message(e.message,true);}};sapGroups[group].append(b);return b;};
 const batches={};
 async function getSapBatch(direction){
  if(!record||readonly||busy||saveFailed)throw Error('Inventário indisponível para ajuste.');
  await dbQueue;if(saveFailed)throw Error('Existem alterações não salvas.');
  const {data,error}=await db.from('vn_inv_config_sap_producao').select('*').eq('loja',record.centro).single();
  if(error)throw Error('Configuração contábil da loja indisponível.');
  const items=sapAdjustmentBatch(rows,treatmentMeta,data,direction);
  if(!items.length)throw Error('Nenhum material autorizado para '+direction+'.');
  return {id:record.id,items,config:data};
 }
 async function copySap(direction){
  const batch=await getSapBatch(direction);
  await navigator.clipboard.writeText(batch.items.map(x=>x.fields.join('\t')).join('\n'));
  batches[direction]=batch;sapNotice.textContent=batch.items.length+' materiais copiados para '+direction+'.';
 }
 sapBtn('Copiar entradas para o SAP',()=>copySap('entrada'));
 sapBtn('Copiar validades das entradas',async()=>{const b=batches.entrada;if(!b||b.id!==record?.id||readonly)throw Error('Copie as entradas primeiro.');await navigator.clipboard.writeText(b.items.map(x=>x.validade).join('\n'));sapNotice.textContent='Validades copiadas na sequência das entradas (DD.MM.AAAA).';});
 sapBtn('Copiar saídas para o SAP',()=>copySap('saida'));
 async function confirmSap(direction){
  const b=batches[direction];if(!b||b.id!==record?.id)throw Error('Copie o lote antes de confirmar.');
  const fresh=await getSapBatch(direction);
  if(JSON.stringify(fresh.items)!==JSON.stringify(b.items))throw Error('O lote mudou. Copie novamente antes de confirmar.');
  if(!confirm('Confirma que os '+b.items.length+' materiais foram efetivamente ajustados no SAP?'))return;
  const {data:user,error}=await db.auth.getUser();if(error||user.user?.id!==owner)throw Error('Sessão inválida.');
  const {data:profile,error:pe}=await db.from('intranet_perfis').select('nome,usuario').eq('id',owner).single();if(pe||!profile)throw Error('Não foi possível identificar o responsável.');
  if(readonly||busy||record?.id!==b.id)throw Error('Inventário indisponível.');
  const at=new Date().toISOString(),stamp=new Date(at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}),who=profile.nome||profile.usuario;
  const previous=treatmentMeta;let next=treatmentMeta;
  for(const item of b.items){
   next=applyMaterialTreatment(next,rows,[item.material],{status:'Ajustado SAP'},owner,at);
   const suffix='Ajuste de '+direction+' realizado no SAP — '+stamp+' — '+who;
   const notes={...next.justificativas_produtos};
   for(const p of rows.filter(p=>materialKey(p.material)===item.material))notes[String(p.id)]=[notes[String(p.id)],suffix].filter(Boolean).join('\n');
   next={...next,justificativas_produtos:notes,tratamentos_materiais:{...next.tratamentos_materiais,[item.material]:{...next.tratamentos_materiais[item.material],motivo:[next.tratamentos_materiais[item.material].motivo,suffix].filter(Boolean).join('\n')}}};
  }
  treatmentMeta=next;if(!await save()){treatmentMeta=previous;throw Error('Confirmação não salva. Confira o inventário antes de tentar novamente.');}
  delete batches[direction];treatmentRender();renderStats();sapNotice.textContent='Ajustes de '+direction+' confirmados.';
 }
 sapBtn('Confirmar entradas ajustadas no SAP',()=>confirmSap('entrada'));
 sapBtn('Confirmar saídas ajustadas no SAP',()=>confirmSap('saida'));
 const sapPreview=document.createElement('pre');sapPreview.style.cssText='overflow:auto;white-space:pre;max-height:260px';sapPanel.append(sapPreview);
 async function allSap(){
  if(!record||readonly||busy||saveFailed)throw Error('Inventário indisponível.');
  await dbQueue;if(saveFailed)throw Error('Existem alterações não salvas.');
  const {data,error}=await db.from('vn_inv_config_sap_producao').select('*').eq('loja',record.centro).single();if(error)throw Error('Configuração contábil pendente.');
  return {entrada:sapAdjustmentBatch(rows,treatmentMeta,data,'entrada'),saida:sapAdjustmentBatch(rows,treatmentMeta,data,'saida')};
 }
 sapBtn('Visualizar layout SAP',async()=>{const b=await allSap();sapPreview.textContent=['Material\tDivergência\t20\tLoja\tCentro de custo\tConta razão\tDescrição\tMotivo\tValidade',...[...b.entrada,...b.saida].map(x=>[...x.fields,x.validade].join('\t'))].join('\n');});
 sapBtn('Copiar todos os ajustes',async()=>{const b=await allSap();if(!b.entrada.length&&!b.saida.length)throw Error('Nenhum ajuste autorizado.');await navigator.clipboard.writeText([...b.entrada,...b.saida].map(x=>x.fields.join('\t')).join('\n'));for(const d of ['entrada','saida'])if(b[d].length)batches[d]={id:record.id,items:b[d]};sapNotice.textContent='Entradas e saídas copiadas.';});
 sapBtn('Exportar ajustes em Excel',async()=>{const b=await allSap(),X=await excel(),wb=X.utils.book_new(),header=['Material','Divergência','20','Loja','Centro de custo','Conta razão','Descrição','Motivo','Validade'];for(const d of ['entrada','saida'])X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([header,...b[d].map(x=>[...x.fields,x.validade])]),d==='entrada'?'Entradas':'Saídas');X.writeFile(wb,'Ajustes-SAP-'+record.centro+'.xlsx');});

 const inventoryTypeLabel=t=>t==='completo'?'Completo do fornecedor':t==='parcial'?'Parcial':'Não informado';
 let classificationInfo=null;
 function updateClassificationControls(){
  const active=!!record&&classificationInfo?.id===record.id,s=$('vnInvClassification'),b=$('vnInvClassificationSave');
  if(!active)s.value='';s.disabled=busy||!active||!classificationInfo?.pode_classificar;b.disabled=s.disabled||!s.value||s.value===classificationInfo?.tipo;
  if(!record)$('vnInvClassificationStatus').textContent='Selecione ou importe um inventário para classificá-lo.';
 }
 async function refreshClassification(){
  const id=record?.id;classificationInfo=null;updateClassificationControls();if(!id)return;
  $('vnInvClassificationStatus').textContent='Consultando abrangência…';
  try{const {data,error}=await db.rpc('vn_inv_classificacao_info_producao',{p_id:id});if(error)throw error;if(!current()||record?.id!==id)return;
   classificationInfo={...data,id};$('vnInvClassification').value=data.tipo==='nao_informado'?'':data.tipo;$('vnInvClassificationStatus').textContent='Classificação registrada: '+inventoryTypeLabel(data.tipo)+(data.pode_classificar?'':' · somente consulta');updateClassificationControls();
  }catch(e){if(current()&&record?.id===id)$('vnInvClassificationStatus').textContent='Não foi possível consultar a abrangência: '+e.message;}
 }
 $('vnInvClassification').onchange=updateClassificationControls;
 $('vnInvClassificationSave').onclick=async()=>{
  if(busy||!record||classificationInfo?.id!==record.id||!classificationInfo.pode_classificar)return;
  const id=record.id,tipo=$('vnInvClassification').value;if(!['completo','parcial'].includes(tipo))return;busy=true;renderStats();$('vnInvClassificationStatus').textContent='Salvando classificação…';
  try{if(!db||new URL(db.supabaseUrl).hostname!=='jbpckngsrpkkiibpevwb.supabase.co')throw Error('Ambiente de produção não confirmado.');
   const {error}=await db.rpc('vn_inv_classificar_producao',{p_id:id,p_tipo:tipo});if(error)throw error;await refreshClassification();message('Abrangência do inventário registrada: '+inventoryTypeLabel(tipo)+'.');
  }catch(e){$('vnInvClassificationStatus').textContent='Não foi possível salvar: '+e.message;}
  finally{busy=false;renderStats();}
 };
 let transferInfo=null,reopenInfo=null,inventoryExclusionInfo=null;
 const inventoryDeleteDialog=$('vnInvDeleteDialog');
 function syncInventoryDelete(){
  const button=$('vnInvDelete'),permitted=!!record&&inventoryExclusionInfo?.id===record.id&&inventoryExclusionInfo.pode_excluir;
  button.disabled=busy||saveFailed||!permitted;
  button.title=record&&!permitted?'Somente o responsável atual ou ADM Master pode excluir.':'Excluir o inventário selecionado, preservando a auditoria';
 }
 async function refreshInventoryExclusion(){
  const id=record?.id;inventoryExclusionInfo=null;syncInventoryDelete();if(!id)return;
  try{const {data,error}=await db.rpc('vn_inv_exclusao_info_producao',{p_id:id});if(error)throw error;if(!current()||record?.id!==id)return;inventoryExclusionInfo={...data,id};syncInventoryDelete();}
  catch(e){console.warn('Permissão de exclusão indisponível',e);}
 }
 async function refreshDeletedInventories(){
  const log=$('vnInvDeletedLog');log.textContent='Consultando exclusões…';
  try{const {data,error}=await db.rpc('vn_inv_exclusao_info_producao',{p_id:null});if(error)throw error;if(!current())return;log.replaceChildren();
   if(!data.historico?.length){log.textContent='Nenhum inventário excluído disponível para seu perfil.';return;}
   for(const v of data.historico){const line=el('div',null,log,'vn-inv-reopen-event');el('strong',v.centro+' · '+(v.data_inventario||'—')+' · '+(v.situacao==='finalizado'?'Finalizado':'Em andamento'),line);el('p','Excluído em '+new Date(v.excluido_em).toLocaleString('pt-BR')+' por '+v.por,line);el('p','Motivo: '+v.motivo_exclusao,line);}
  }catch(e){if(current())log.textContent='Não foi possível consultar exclusões: '+e.message;}
 }
 $('vnInvDeletedHistory').addEventListener('toggle',()=>{if($('vnInvDeletedHistory').open)refreshDeletedInventories();});
 function clearCurrentInventory(){inventoryExclusionInfo=null;classificationInfo=null;reopenInfo=null;record=null;transferPanel.hidden=true;transferInfo=null;rows=[];sales=[];readonly=false;sourceLocked=false;treatmentMeta={};treatmentPage=0;setMeta();resetViews();render();saleRender();treatmentRender();saveNotice('Aguardando novo inventário'); $('vnInvHistory').value='';$('vnInvReopenLog').replaceChildren();syncInventoryDelete();}
 $('vnInvDelete').onclick=()=>{
  if(busy||saveFailed||!record||inventoryExclusionInfo?.id!==record.id||!inventoryExclusionInfo.pode_excluir)return;
  if($('vnInvHistory').value!==record.id){message('Aguarde a abertura do inventário selecionado antes de excluir.',true);return;}
  $('vnInvDeleteTarget').textContent=$('vnInvHistory').selectedOptions[0]?.text||rows[0]?.center||'Inventário selecionado';
  $('vnInvDeleteReason').value='';$('vnInvDeleteError').textContent='';inventoryDeleteDialog.showModal();
 };
 $('vnInvDeleteCancel').onclick=()=>{if(!busy)inventoryDeleteDialog.close();};
 inventoryDeleteDialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 $('vnInvDeleteApply').onclick=async()=>{
  if(busy||!record||inventoryExclusionInfo?.id!==record.id||!inventoryExclusionInfo.pode_excluir)return;
  const id=record.id,reason=$('vnInvDeleteReason').value.trim(),err=$('vnInvDeleteError');
  if(reason.length<5||reason.length>2000){err.textContent='Informe uma justificativa de 5 a 2.000 caracteres.';return;}
  busy=true;renderStats();$('vnInvDeleteApply').disabled=true;$('vnInvDeleteCancel').disabled=true;err.textContent='Excluindo inventário…';let deleted=false;
  try{await dbQueue;if(saveFailed||record?.id!==id)throw Error('Salve as alterações e tente novamente.');
   const {error}=await db.rpc('vn_inv_excluir_producao',{p_id:id,p_versao:record.versao,p_motivo:reason});if(error)throw error;deleted=true;inventoryDeleteDialog.close();clearCurrentInventory();
   await history();if($('vnInvDeletedHistory').open)await refreshDeletedInventories();message('Inventário excluído. Dados originais preservados para auditoria; dashboards atualizados na próxima consulta.');
  }catch(e){if(deleted)message('Inventário excluído no banco. Atualize a página para consultar o histórico.',true);else err.textContent=e.message||String(e);}
  finally{busy=false;$('vnInvDeleteApply').disabled=false;$('vnInvDeleteCancel').disabled=false;renderStats();}
 };

 const reopenDialog=$('vnInvReopenDialog');
 function updateReopenButton(){
  const b=$('vnInvReopen');b.hidden=!(record?.situacao==='finalizado'&&reopenInfo?.id===record.id&&reopenInfo?.pode_reabrir);b.disabled=busy||saveFailed||b.hidden;
  $('vnInvReopenHistory').hidden=!(record&&reopenInfo?.id===record.id&&(reopenInfo.historico||[]).length);
 }
 async function refreshReopen(){
  const id=record?.id;reopenInfo=null;updateReopenButton();$('vnInvReopenLog').replaceChildren();if(!id||!db)return;
  try{const {data,error}=await db.rpc('vn_inv_reabertura_info_producao',{p_id:id});if(error)throw error;
   if(!current()||record?.id!==id)return;reopenInfo={...data,id};
   for(const event of data.historico||[]){const item=el('div',null,$('vnInvReopenLog'),'vn-inv-reopen-event');el('strong',new Date(event.data).toLocaleString('pt-BR')+' · '+event.por,item);el('p','Motivo: '+event.motivo,item);if(event.finalizado_em)el('small','Finalização anterior: '+new Date(event.finalizado_em).toLocaleString('pt-BR'),item);}
   updateReopenButton();
  }catch(e){if(current()&&record?.id===id){console.warn('Reabertura indisponível',e);updateReopenButton();}}
 }
 $('vnInvReopen').onclick=()=>{
  if(busy||saveFailed||record?.situacao!=='finalizado'||reopenInfo?.id!==record.id||!reopenInfo.pode_reabrir)return;
  $('vnInvReopenReason').value='';$('vnInvReopenError').textContent='';$('vnInvReopenApply').disabled=false;$('vnInvReopenCancel').disabled=false;reopenDialog.showModal();
 };
 $('vnInvReopenCancel').onclick=()=>{if(!busy)reopenDialog.close();};
 reopenDialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 $('vnInvReopenApply').onclick=async()=>{
  if(busy||saveFailed||record?.situacao!=='finalizado'||reopenInfo?.id!==record.id||!reopenInfo.pode_reabrir)return;
  const reason=$('vnInvReopenReason').value.trim(),errorNode=$('vnInvReopenError');if(reason.length<5||reason.length>2000){errorNode.textContent='Informe uma justificativa de 5 a 2.000 caracteres.';return;}
  const id=record.id,version=record.versao;let reopened=false;busy=true;renderStats();$('vnInvReopenApply').disabled=true;$('vnInvReopenCancel').disabled=true;errorNode.textContent='Reabrindo inventário…';
  try{await dbQueue;if(saveFailed||record?.id!==id||record.versao!==version)throw Error('O inventário mudou. Recarregue e tente novamente.');
   if(new URL(db.supabaseUrl).hostname!=='jbpckngsrpkkiibpevwb.supabase.co')throw Error('Ambiente de produção não confirmado.');
   const {error}=await db.rpc('vn_inv_reabrir_producao',{p_id:id,p_versao:version,p_motivo:reason});if(error)throw error;
   reopened=true;reopenInfo=null;reopenDialog.close();await loadRecord(id);await history();message(readonly?'Inventário reaberto. O responsável atual poderá editá-lo.':'Inventário reaberto. Confirme novamente a conferência SAP antes de finalizar.');
  }catch(e){if(reopened){message('Inventário reaberto no banco. Recarregue a página para atualizar a exibição.',true);readonly=true;}else errorNode.textContent=e.message||String(e);}
  finally{busy=false;$('vnInvReopenApply').disabled=false;$('vnInvReopenCancel').disabled=false;renderStats();}
 };

 async function refreshTransfer(){
  const id=record?.id;transferInfo=null;transferPanel.hidden=!id;transferButton.disabled=true;transferSelect.hidden=true;transferButton.hidden=true;transferLog.replaceChildren();if(!id)return;
  transferLabel.textContent='Consultando responsável…';
  const {data,error}=await db.rpc('vn_inv_transferencia_info_producao',{p_id:id});
  if(record?.id!==id||!current())return;
  if(error){transferLabel.textContent='Não foi possível consultar responsável: '+error.message;return;}
  transferInfo=data;transferLabel.textContent='Responsável atual: '+(data.responsavel||'Não identificado');
  transferSelect.replaceChildren(new Option('Selecione o novo responsável',''));
  for(const u of data.usuarios||[])transferSelect.add(new Option(u.nome,u.id));
  transferSelect.hidden=transferButton.hidden=!data.pode_transferir;
  transferButton.disabled=busy||!transferSelect.value;
  for(const h of data.historico||[]){const line=document.createElement('div');line.textContent=new Date(h.data).toLocaleString('pt-BR')+' — '+h.anterior+' → '+h.novo+' (por '+h.por+')';transferLog.append(line);}
  if(!transferLog.childNodes.length)transferLog.textContent='Nenhuma transferência registrada.';
 }
 transferSelect.onchange=()=>{transferButton.disabled=busy||!transferSelect.value||!transferInfo?.pode_transferir;};
 transferButton.onclick=async()=>{
  if(busy||!record||!transferInfo?.pode_transferir||!transferSelect.value)return;
  const id=record.id,target=transferSelect.value,name=transferSelect.selectedOptions[0].text;
  if(!confirm('Transferir este inventário para '+name+'? O responsável anterior ficará somente com acesso de consulta.'))return;
  busy=true;renderStats();
  try{await dbQueue;if(saveFailed||record?.id!==id)throw Error('Existem alterações não salvas ou o inventário mudou.');
   const {error}=await db.rpc('vn_inv_transferir_producao',{p_id:id,p_novo:target,p_versao:record.versao});if(error)throw error;
   readonly=true;transferInfo=null;await loadRecord(id);await history();message('Inventário transferido para '+name+'.');
  }catch(e){message(e.message,true);}finally{busy=false;render();saleRender();treatmentRender();await refreshTransfer();}
 };
 const metaInputs=['Date','Extraction','Start','End'];
 const readMeta=()=>Object.fromEntries(['date','extraction','start','end'].map((k,i)=>[k,$('vnInv'+metaInputs[i]).value]));
 function setMeta(meta={}){['date','extraction','start','end'].forEach((k,i)=>$('vnInv'+metaInputs[i]).value=meta[k]||'');}
 const validMeta=()=>{try{return identification(readMeta());}catch{return null;}};
 const saveNotice=t=>{if(root.isConnected)$('vnInvSaveState').textContent=t;};
 function save(finalize=false){
  if(!record||readonly||!db)return Promise.resolve(false);if(finalize){busy=true;renderStats();}
  const id=record.id,snapshot={centro:rows[0].center,identificacao:{...treatmentMeta,...(sourceLocked?{}:(validMeta()||readMeta()))},produtos:rows,vendas:sales,situacao:finalize?'finalizado':'em_andamento'};
  // Snapshot immediately; serializing prevents mutations while the request waits.
  const frozen=JSON.parse(JSON.stringify(snapshot));saveNotice('Salvando no banco…');
  dbQueue=dbQueue.catch(()=>{}).then(async()=>{
   if(record?.id!==id)throw Error('Inventário alterado durante a gravação.');
   const {data,error}=await db.from(table).update(frozen).eq('id',id).eq('versao',record.versao).select('id,versao,situacao,atualizado_em').single();
   if(error||!data)throw Error('Não foi possível salvar. Outra sessão pode ter alterado o inventário. '+(error?.message||''));
   Object.assign(record,data);saveFailed=false;if(finalize){readonly=true;busy=false;treatmentRender();}saveNotice('Salvo no banco • '+new Date(data.atualizado_em).toLocaleString('pt-BR'));if(current())renderStats();return true;
  }).catch(e=>{saveFailed=true;if(finalize)busy=false;saveNotice('ERRO AO SALVAR — não feche a tela. '+e.message);if(current()){message(e.message,true);renderStats();}return false;});
  return dbQueue;
 }
 async function history(){
  const {data,error}=await db.from(table).select('id,responsavel,centro,situacao,atualizado_em,criado_em').order('atualizado_em',{ascending:false}).limit(200);
  if(error)throw error;
  const select=$('vnInvHistory');select.replaceChildren(new Option('Selecione um inventário do histórico',''));
  for(const item of data)select.add(new Option(item.centro+' · '+(item.situacao==='finalizado'?'Finalizado':'Em andamento')+' · '+new Date(item.atualizado_em).toLocaleString('pt-BR'),item.id));if(record?.id&&data.some(x=>x.id===record.id))select.value=record.id;
  return data;
 }
 function syncInboxButtons(){
  const disabled=busy||!$('vnInvReceived').value;$('vnInvClaim').disabled=disabled;$('vnInvExcludeReceived').hidden=!global.usuarioTemVisaoVonny('administrativo');$('vnInvExcludeReceived').disabled=disabled;
 }
 async function refreshExcludedInbox(){
  const log=$('vnInvExcludedLog');log.textContent='Consultando exclusões…';
  try{const {data,error}=await db.from('vn_inv_recepcao_producao').select('id,centro,identificacao,recebido_em,excluido_em,motivo_exclusao').not('excluido_em','is',null).order('excluido_em',{ascending:false}).limit(50);
   if(!current())return;if(error)throw error;log.replaceChildren();
   if(!data.length){log.textContent='Nenhum envio excluído.';return;}
   for(const v of data){const line=el('div',null,log,'vn-inv-reopen-event');el('strong',v.centro+' · Inventário: '+(v.identificacao?.date||'—')+' · Excluído em '+new Date(v.excluido_em).toLocaleString('pt-BR'),line);el('p','Motivo: '+v.motivo_exclusao,line);}
  }catch(e){if(current())log.textContent='Não foi possível consultar as exclusões: '+e.message;}
 }
 const excludeDialog=$('vnInvExcludeDialog');let excludeId=null;
 $('vnInvExcludeReceived').onclick=()=>{
  if(busy||!global.usuarioTemVisaoVonny('administrativo')||!$('vnInvReceived').value)return;excludeId=$('vnInvReceived').value;
  $('vnInvExcludeTarget').textContent=$('vnInvReceived').selectedOptions[0]?.text||'';$('vnInvExcludeReason').value='';$('vnInvExcludeError').textContent='';excludeDialog.showModal();
 };
 $('vnInvExcludeCancel').onclick=()=>{if(!busy)excludeDialog.close();};
 excludeDialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 $('vnInvExcludeApply').onclick=async()=>{
  if(busy||!excludeId)return;const reason=$('vnInvExcludeReason').value.trim(),err=$('vnInvExcludeError');if(reason.length<5||reason.length>2000){err.textContent='Informe uma justificativa de 5 a 2.000 caracteres.';return;}
  const id=excludeId;busy=true;renderStats();$('vnInvExcludeApply').disabled=true;$('vnInvExcludeCancel').disabled=true;err.textContent='Excluindo envio…';
  try{
   if(!db||new URL(db.supabaseUrl).hostname!=='jbpckngsrpkkiibpevwb.supabase.co')throw Error('Ambiente de produção não confirmado.');
   const {error}=await db.rpc('vn_inv_excluir_envio_producao',{p_id:id,p_motivo:reason});if(error)throw error;
   excludeId=null;excludeDialog.close();$('vnInvReceived').value='';await refreshInbox();if($('vnInvExcludedHistory').open)await refreshExcludedInbox();message('Envio excluído da fila. Registro original preservado no histórico.');
  }catch(e){if(excludeDialog.open)err.textContent=e.message||String(e);else message('Envio excluído. Atualize a fila para conferir.',true);}
  finally{busy=false;$('vnInvExcludeApply').disabled=false;$('vnInvExcludeCancel').disabled=false;renderStats();syncInboxButtons();}
 };
 $('vnInvExcludedHistory').addEventListener('toggle',()=>{if($('vnInvExcludedHistory').open)void refreshExcludedInbox();});
 async function refreshInbox(){
  if(!current())return;
  const target=$('vnInvInbox'),select=$('vnInvReceived'),selected=select.value;
  const {data,error}=await db.from('vn_inv_recepcao_producao').select('id,centro,recebido_em,identificacao,inventario_id').is('inventario_id',null).is('excluido_em',null).order('recebido_em',{ascending:false}).limit(200);
  if(!current())return;
  if(error){target.textContent='Não foi possível consultar os envios: '+error.message;select.replaceChildren(new Option('Selecione um inventário recebido',''));syncInboxButtons();return;}
  select.replaceChildren(new Option('Selecione um inventário recebido',''));
  for(const v of data)select.add(new Option(v.centro+' · '+(v.identificacao?.date||'')+' · Recebido '+new Date(v.recebido_em).toLocaleString('pt-BR'),v.id));
  if(data.some(v=>v.id===selected))select.value=selected;
  target.textContent=data.length?data.length+' inventário(s) aguardando tratamento.':'Nenhum inventário aguardando tratamento.';
  syncInboxButtons();
 }
 async function claimInbox(){
  const id=$('vnInvReceived').value;if(!id||busy||!current())return;
  await dbQueue;if(saveFailed){message('Salve o inventário atual antes de assumir outro.',true);return;}
  if(!confirm('Assumir o inventário enviado pela loja? O inventário anterior permanece no histórico.'))return;
  busy=true;renderStats();$('vnInvClaim').disabled=true;
  try{const {data,error}=await db.rpc('vn_inv_assumir_producao',{p_id:id});if(error||!data)throw Error(error?.message||'Recebimento não confirmado.');await loadRecord(data);await history();await refreshInbox();message('Inventário recebido da loja e aberto para tratamento.');setWorkflowStep(2);}
  catch(e){message(e.message,true);}finally{busy=false;renderStats();syncInboxButtons();}
 }
 async function loadRecord(id){
  await dbQueue;if(saveFailed)throw Error('Há alterações não salvas. Tente salvar novamente antes de trocar de inventário.');
  const {data,error}=await db.from(table).select('*').eq('id',id).single();if(error)throw error;
  record=data;rows=data.produtos;sales=data.vendas||[];treatmentMeta=data.identificacao||{};sourceLocked=hasRecountAudit(rows)&&!!treatmentMeta.date;treatmentPage=0;readonly=data.situacao==='finalizado'||data.responsavel!==owner;setMeta(treatmentMeta);resetViews();view=sourceLocked||readonly?'final':'count';render();saleRender();treatmentRender();saveNotice(readonly?'Histórico em modo somente leitura':'Inventário recuperado do banco');await Promise.all([refreshTransfer(),refreshReopen(),refreshClassification(),refreshInventoryExclusion()]);
 }
 async function startRecord(data){
  await dbQueue;if(saveFailed)throw Error('Há alterações não salvas. Salve antes de iniciar outro inventário.');
  const {data:newRecord,error}=await db.from(table).insert({centro:data.rows[0].center,produtos:data.rows,identificacao:data.meta||{},vendas:[]}).select('id,versao,situacao,responsavel').single();
  if(error)throw Error('Não foi possível registrar o inventário: '+error.message);
  record=newRecord;rows=data.rows;readonly=false;sales=[];treatmentMeta=data.meta||{};sourceLocked=hasRecountAudit(rows)&&!!treatmentMeta.date;treatmentPage=0;setMeta(treatmentMeta);await history();saleRender();treatmentRender();saveNotice('Inventário registrado no banco');await Promise.all([refreshTransfer(),refreshReopen(),refreshClassification(),refreshInventoryExclusion()]);
 }
 function saleRender(){
  const target=$('vnInvSalesResult');target.replaceChildren();if(!sales.length){target.textContent='Nenhuma venda importada.';return;}
  const keys=new Set(rows.map(keyOf)),matched=sales.filter(v=>keys.has(keyOf(v))),phases=['Antes da extração','Entre extração e início','Durante a contagem','Após a contagem'];
  const summary=phases.map(p=>p+': '+matched.filter(v=>v.phase===p).length+' movimento(s)').join(' • ');
  el('p',summary,target);el('p',sales.length+' vendas importadas; '+(sales.length-matched.length)+' sem correspondência de centro, material e depósito.',target);
  const box=el('div',null,target,'vn-inv-table-wrap'),t=el('table',null,box),tr=el('tr',null,el('thead',null,t));['Material','Depósito','Hora','Quantidade','Montante em MI','Período'].forEach(v=>el('th',v,tr));
  const body=el('tbody',null,t);for(const v of matched.slice(0,500)){const tr=el('tr',null,body);[v.material,v.dep,v.time,fmt.format(v.qty??v.quantity),fmt.format(v.amount),v.phase].forEach(x=>cell(tr,x));}
  if(matched.length>500)el('p','Exibindo as primeiras 500 vendas correspondentes; o conjunto completo permanece salvo.',target);
 }

 const fmt=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:9});
 const current=()=>root.isConnected&&allowed();
 const message=(msg,err=false)=>{if(current()){$('vnInvMsg').textContent=msg;$('vnInvMsg').classList.toggle('vn-inv-error',err);}};
 function resetViews(){view='count';page=0;$('vnInvSearch').value='';$('vnInvStatus').value='all';}
 async function importData(data){
  if(!current())return;
  if(Array.isArray(data)){
   const finalHeader=findHeader(data,finalAliases);
   data=finalHeader.score>=SAP.length&&finalHeader.map.slice(4,8).some(j=>j>=0)?{rows:importFinalRows(data),headerLine:finalHeader.index+1,source:FINAL_SHEET,final:true}:{rows:importRows(data),headerLine:findHeader(data).index+1,source:'SAP',final:false};
  }
  if(rows.length&&!confirm('Iniciar outro inventário? O atual permanecerá salvo no histórico.'))return;
  busy=true;renderStats();try{await startRecord(data);}finally{busy=false;renderStats();}resetViews();if(data.final)view='final';$('vnInvPaste').value='';render();setWorkflowStep(2);
  message(rows.length.toLocaleString('pt-BR')+' registros importados '+(data.final?'da aba final “'+data.source+'” (contagens e validades preservadas).': 'do saldo SAP.')+' Cabeçalho na linha '+data.headerLine+'. Centro '+rows[0].center+'.');
 }
 const el=(tag,text,parent,className)=>{const e=document.createElement(tag);if(text!==null)e.textContent=text;if(className)e.className=className;if(parent)parent.appendChild(e);return e;};
 const cell=(tr,t)=>el('td',String(t??''),tr);
 // Cadastro central: busca somente materiais exibidos, sem alterar o inventário salvo.
 const supplierCache=new Map(),supplierPending=new Set(),supplierQueue=new Set();let supplierTimer=null;
 function supplierCell(tr,material){
  const code=clean(material),td=cell(tr,supplierCache.has(code)?supplierCache.get(code):'Consultando…');
  td.classList.add('vn-inv-supplier');td.dataset.vnSupplierMaterial=code;
  if(!code){td.textContent='Sem fornecedor cadastrado';return td;}
  if(!supplierCache.has(code)&&!supplierPending.has(code)){supplierQueue.add(code);if(supplierTimer===null)supplierTimer=setTimeout(flushSuppliers,0);}
  return td;
 }
 function updateSupplierCells(codes,failed=false){
  const set=new Set(codes);
  for(const td of root.querySelectorAll('[data-vn-supplier-material]')){
   const code=td.dataset.vnSupplierMaterial;if(set.has(code))td.textContent=failed?'Consulta indisponível':supplierCache.get(code);
  }
 }
 async function flushSuppliers(){
  supplierTimer=null;if(!current())return;
  const codes=[...supplierQueue].filter(c=>!supplierCache.has(c)&&!supplierPending.has(c));supplierQueue.clear();
  for(let i=0;i<codes.length;i+=200){
   if(!current())return;const batch=codes.slice(i,i+200);batch.forEach(c=>supplierPending.add(c));
   try{
    if(!db||new URL(db.supabaseUrl).hostname!=='jbpckngsrpkkiibpevwb.supabase.co')throw Error('Ambiente de produção não confirmado');
    const {data,error}=await db.rpc('vn_inv_fornecedores_material_producao',{p_materiais:batch});
    if(error||!data)throw Error(error?.message||'Consulta indisponível');
    for(const code of batch)supplierCache.set(code,Object.hasOwn(data,code)&&data[code]?String(data[code]):'Sem fornecedor cadastrado');
    if(current())updateSupplierCells(batch);
   }catch(err){console.warn('Consulta de fornecedor do material',err);if(current())updateSupplierCells(batch,true);}
   finally{batch.forEach(c=>supplierPending.delete(c));}
  }
 }

 function syncSapChecklist(pend,integrated){
  syncSapSections();
  const state=sapChecklistState(record,rows,treatmentMeta,pend,integrated,readonly,saveFailed);
  for(const [key,id] of Object.entries({mode:'vnInvSapMode',mb51:'vnInvSapMb51State',mb52:'vnInvSapMb52State',recount:'vnInvSapRecountState',reports:'vnInvSapReportsState',review:'vnInvSapReviewState',pending:'vnInvSapPendingState'})){
   const node=$(id),[label,tone]=state.badges[key];node.textContent=label;node.dataset.state=tone;
  }
  $('vnInvSapRecountHelp').textContent=state.integrated?(state.divergent?'Saldo e identificação da recontagem já integrados. Consulte os dados abaixo.':'Não é necessário importar saldo de recontagem: não houve divergências iniciais.'):'Quando houver divergências iniciais, confira data, horários e saldo SAP da recontagem.';
  const list=$('vnInvSapPendingList');list.replaceChildren();if(state.pending.length){for(const p of state.pending){const li=document.createElement('li');li.textContent=p;list.append(li);}}else{const li=document.createElement('li');li.dataset.state='done';li.textContent='Nenhuma pendência identificada pelas validações do inventário. Prossiga para a conferência e os ajustes.';list.append(li);}
  $('vnInvSapNextStage').disabled=busy||!record;
 }
 const sapSections=['vnInvSapReports','vnInvSapReview','vnInvSapPending'];
 let sapSection=sapSections[0],sapSectionRecord=null;
 function syncSapSections(){
  const id=record?.id??null;
  if(sapSectionRecord!==id){sapSectionRecord=id;sapSection=sapSections[0];}
  for(const key of sapSections)$(key).hidden=key!==sapSection;
  root.querySelectorAll('.vn-sap-guide [data-sap-jump]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sapJump===sapSection)));
 }
 function selectSapSection(key,fromFooter=false){
  if(!sapSections.includes(key))return;
  syncSapSections();sapSection=key;syncSapSections();
  if(fromFooter)root.querySelector('.vn-sap-guide [data-sap-jump="'+key+'"]')?.focus({preventScroll:true});
 }
 root.querySelectorAll('[data-sap-jump]').forEach(button=>button.onclick=()=>selectSapSection(button.dataset.sapJump,!button.closest('.vn-sap-guide')));
 syncSapSections();
 $('vnInvSapNextStage').onclick=()=>{if(!busy&&record)setWorkflowStep(5);};
 function renderStats(){syncInventoryDelete();updateClassificationControls();syncInboxButtons();updateReopenButton();transferButton.disabled=busy||!transferSelect.value||!transferInfo?.pode_transferir;
  syncTreatmentSelection();
  let counted=0,positive=0,missing=0,negative=0,zero=0;const stocks=effectiveStockMap(rows,treatmentMeta.analise_sap);
  for(const r of rows){if(r.count!==null){counted++;const d=physicalDiff(r,stocks.get(r.id));if(d==null)continue;if(d>0){positive++;if(!r.validity)missing++;}else if(d<0)negative++;else zero++;}}
  const value=(id,n)=>{$(id).textContent=n.toLocaleString('pt-BR');};
  value('vnInvTotal',rows.length);value('vnInvCounted',counted);value('vnInvEntry',positive);value('vnInvMissing',missing);value('vnInvLoss',negative);
  $('vnInvProgress').value=rows.length?counted/rows.length*100:0;
  $('vnInvProgressText').textContent=rows.length?counted.toLocaleString('pt-BR')+' de '+rows.length.toLocaleString('pt-BR')+' contagens realizadas':'Nenhum inventário importado';
  $('vnInvCenter').textContent=rows.length?'Loja / centro: '+rows[0].center:'Aguardando importação';
  $('vnInvExport').disabled=busy||!ready(rows)||!validMeta()||!!treatmentMeta.analise_sap;$('vnInvFinalize').disabled=busy||readonly||saveFailed||!validMeta()||treatmentPending(rows,treatmentMeta,sales,owner).length>0;$('vnInvConfirmSales').disabled=busy||readonly||!record||!validMeta()||saveFailed||sapConference(treatmentMeta,sales).quantidade===null;$('vnInvOpinion').disabled=busy||readonly||!record;$('vnInvTreatmentSave').disabled=busy||readonly||!record;$('vnInvSave').disabled=busy||readonly||!rows.length;$('vnInvSalesFile').disabled=true;metaInputs.forEach(k=>$('vnInv'+k).disabled=readonly||busy||sourceLocked);$('vnInvPrint').disabled=busy||!rows.length;$('vnInvBulk').disabled=busy||readonly||!rows.length||hasRecountAudit(rows);$('vnInvClear').disabled=busy||!rows.length;
  const integrated=!!record&&hasIntegratedRecount(rows,treatmentMeta),freshInput=$('vnInvSapFresh');
  for(const id of ['SapFrom','SapTo','SapPeriod','SapMb51','SapMb52','SapMm60'])$('vnInv'+id).disabled=busy||readonly||!record||!validMeta();
  for(const id of ['SapRecountDate','SapRecountExtract','SapRecountStart','SapRecountEnd','SapFresh'])$('vnInv'+id).disabled=busy||readonly||!record||!validMeta()||integrated;
  freshInput.closest('label').style.display=integrated?'none':'';
  $('vnInvFile').disabled=busy;$('vnInvImport').disabled=busy;$('vnInvPaste').disabled=busy;
  const pend=treatmentPending(rows,treatmentMeta,sales,owner);$('vnInvFinalHint').textContent=!record?'Selecione um inventário.':readonly?(record.situacao==='finalizado'?'Inventário finalizado e disponível para consulta.':'Inventário de outro responsável — somente consulta.'):pend.length?pend.join(' • ')+(validMeta()?'':' • Identificação incompleta'):'Conferências concluídas. Finalize para registrar no dashboard.'; $('vnInvSalesConfirmed').textContent=sapConfirmed(treatmentMeta,sales,owner)?'Conferência registrada.':'Conferência SAP não confirmada.';syncWorkflow(counted,missing,pend,integrated);syncSapChecklist(pend,integrated);
 }
 function render(){
  if(!current())return;
  renderStats();
  root.querySelectorAll('[data-inv-view]').forEach(b=>{b.classList.toggle('vn-inv-active',b.dataset.invView===view);b.setAttribute('aria-pressed',String(b.dataset.invView===view));});
  $('vnInvStatus').disabled=view==='validity';
  const q=normalize($('vnInvSearch').value),filter=$('vnInvStatus').value,stocks=effectiveStockMap(rows,treatmentMeta.analise_sap),corrected=!!treatmentMeta.analise_sap;
  const displayDiff=r=>corrected?physicalDiff(r,stocks.get(r.id)):diff(r);
  const displayStatus=r=>displayDiff(r)==null?(r.count==null?'Pendente contagem':'Saldo da recontagem pendente'):displayDiff(r)>0?(r.validity?'Entrada':'Pendente validade'):displayDiff(r)<0?'Saída':'Sem divergência';
  const displayClass=r=>({'Entrada':'vn-inv-entry','Saída':'vn-inv-loss','Sem divergência':'vn-inv-equal','Pendente validade':'vn-inv-missing','Pendente contagem':'vn-inv-pending','Saldo da recontagem pendente':'vn-inv-pending'})[displayStatus(r)];
  filtered=rows.filter(r=>(view!=='validity'||displayDiff(r)>0)&&(!q||[r.ean,r.material,r.desc,r.dep,r.center].some(v=>normalize(v).includes(q)))&&(view==='validity'||filter==='all'||displayStatus(r)===filter));
  const pages=Math.max(1,Math.ceil(filtered.length/PAGE));page=Math.min(page,pages-1);
  $('vnInvPage').textContent=(page+1)+' / '+pages+' • '+filtered.length.toLocaleString('pt-BR')+' registro(s)';
  $('vnInvPrev').disabled=page===0;$('vnInvNext').disabled=page>=pages-1;
  const head=$('vnInvHead');head.replaceChildren();const headings=view==='count'?['#','EAN','Cod. Mater','Texto breve de material','Util Livre','Contagem','Situação']:view==='validity'?['#','EAN','Cod. Mater','Texto breve de material','Util Livre','Contagem','Divergência','Validade']:['#',...FINAL,...(hasRecountAudit(rows)?AUDIT:[])];
  headings.splice(4,0,'Fornecedor');if(corrected){headings[headings.indexOf('Util Livre')]='Saldo SAP aplicável';}headings.forEach(t=>el('th',t,head));
  const body=$('vnInvBody');body.replaceChildren();
  if(!filtered.length){const tr=el('tr',null,body),td=cell(tr,rows.length?'Nenhum registro nesta visão.':'Importe a planilha padrão ou o saldo SAP para começar.');td.colSpan=headings.length;return;}
  const markValidity=(td,r)=>{const warning=expiryWarning(r.validity);td.className=!r.validity&&displayDiff(r)>0?'vn-inv-missing':warning==='VENCIDA'?'vn-inv-loss':warning?'vn-inv-pending':'';td.querySelector('small')?.remove();if(!r.validity&&displayDiff(r)>0&&view==='validity')el('small','COLOCAR VALIDADE',td);else if(warning)el('small',warning,td);};
  filtered.slice(page*PAGE,(page+1)*PAGE).forEach(r=>{
   const tr=el('tr',null,body);cell(tr,r.id);
   if(view==='final'){const vals=hasRecountAudit(rows)?auditedFinalRow(r):finalRow(r);if(corrected){vals[3]=stocks.get(r.id)??'Pendente';vals[5]=displayDiff(r)??'Pendente';vals[6]=displayDiff(r)>0?(r.validity?dateBR(r.validity):'COLOCAR VALIDADE'):'';vals[7]=displayStatus(r);}vals.forEach((v,i)=>{const d=cell(tr,typeof v==='number'?fmt.format(v):v);if(i===6)markValidity(d,r);if(i===7)d.className='vn-inv-state '+displayClass(r);if(i===2)supplierCell(tr,r.material);});return;}
   [r.ean,r.material,r.desc].forEach(v=>cell(tr,v));supplierCell(tr,r.material);cell(tr,stocks.get(r.id)==null?'Pendente':fmt.format(stocks.get(r.id)));
   if(view==='count'){
    const td=cell(tr,'');const input=el('input',null,td);input.disabled=readonly||busy||r.firstCount!==undefined;input.type='text';input.inputMode='decimal';input.value=r.count===null?'':String(r.count).replace('.',',');input.setAttribute('aria-label','Contagem do material '+r.material+', linha '+r.id);
    const state=cell(tr,displayStatus(r));state.className='vn-inv-state '+displayClass(r);
    input.addEventListener('change',()=>{if(!current())return;try{setCount(r,countValue(input.value));input.value=r.count===null?'':String(r.count).replace('.',',');state.textContent=status(r);state.className='vn-inv-state '+stateClass(r);renderStats();message('Contagem atualizada.');save();}catch(e){message(e.message,true);input.value=r.count===null?'':String(r.count).replace('.',',');}});
   }else{
    cell(tr,fmt.format(r.count));const d=cell(tr,fmt.format(displayDiff(r)));d.className='vn-inv-state vn-inv-entry';
    const td=cell(tr,'');td.className=r.validity?'':'vn-inv-missing';const input=el('input',null,td);input.disabled=readonly||busy||sourceLocked||r.firstCount!==undefined;input.type='date';input.min='1900-01-01';input.max='9999-12-31';input.value=r.validity;input.setAttribute('aria-label','Validade do material '+r.material+', linha '+r.id);
    markValidity(td,r);
    input.addEventListener('change',()=>{if(!current())return;try{r.validity=dateValue(input.value);markValidity(td,r);renderStats();message('Validade atualizada.');save();}catch(e){input.value=r.validity;message(e.message,true);}});
   }
  });
 }
 function treatmentRender(){
   renderSapGrid();
   const stocks=effectiveStockMap(rows,treatmentMeta.analise_sap);
   const target=$('vnInvReasons');target.replaceChildren();
   const preview=!!treatmentMeta.analise_sap||!!Object.keys(treatmentMeta.tratamentos_materiais||{}).length;for(const id of ['vnInvReasons','vnInvTreatmentCount','vnInvReasonPrev','vnInvReasonNext'])$(id).hidden=preview;
   $('vnInvOpinion').value=treatmentMeta.parecer_controladoria||'';
   if(!record){$('vnInvTreatmentCount').textContent='Selecione um inventário.';$('vnInvReasonPrev').disabled=true;$('vnInvReasonNext').disabled=true;return;}
   const movements=new Map();
   for(const v of sales){const k=keyOf(v),a=movements.get(k)||{before:0,during:0};if(v.phase==='Entre extração e início')a.before+=Number(v.qty??v.quantity??0);if(['Durante a contagem','Durante contagem'].includes(v.phase))a.during+=Number(v.qty??v.quantity??0);movements.set(k,a);}
   const candidates=rows.filter(p=>physicalDiff(p,stocks.get(p.id))!==0||movements.has(keyOf(p)));
   const pages=Math.max(1,Math.ceil(candidates.length/PAGE));treatmentPage=Math.min(treatmentPage,pages-1);
   $('vnInvTreatmentCount').textContent=candidates.length+' produto(s) para análise — página '+(treatmentPage+1)+' de '+pages;
   $('vnInvReasonPrev').disabled=treatmentPage===0;$('vnInvReasonNext').disabled=treatmentPage+1>=pages;
   const t=el('table',null,target),head=el('tr',null,el('thead',null,t));['Material / depósito','Fornecedor','Saldo','1ª contagem','Recontagem','Divergência final','Vendas antes do início','Vendas durante','Justificativa'].forEach(v=>el('th',v,head));
   const body=el('tbody',null,t);
   for(const p of candidates.slice(treatmentPage*PAGE,(treatmentPage+1)*PAGE)){const tr=el('tr',null,body),m=movements.get(keyOf(p))||{before:0,during:0};
    cell(tr,p.material+' / '+p.dep);supplierCell(tr,p.material);[stocks.get(p.id)??'Pendente',p.firstCount??'Pendente',p.recount??'—',physicalDiff(p,stocks.get(p.id))??'Pendente',m.before,m.during].forEach(v=>cell(tr,v));
    const td=cell(tr,''),input=el('textarea',null,td);input.rows=2;input.maxLength=2000;input.disabled=readonly;input.value=treatmentMeta.justificativas_produtos?.[String(p.id)]||'';input.setAttribute('aria-label','Justificativa do material '+p.material+' linha '+p.id);
    input.onchange=()=>{if(readonly)return;treatmentMeta.justificativas_produtos={...(treatmentMeta.justificativas_produtos||{}),[String(p.id)]:input.value.trim()};renderStats();save();};
   }
  }
 function syncTreatmentSelection(){
  if(selectionRecord!==record?.id){selectionRecord=record?.id;selectedMaterials.clear();selectionPage=[];selectPageBox=null;$('vnInvBatchStatus').value='';$('vnInvBatchNote').value='';}
  const editable=!!record&&!readonly&&!busy&&$('vnInvSapRenderError').hidden,total=selectedMaterials.size;
  const selectedOnPage=selectionPage.filter(p=>selectedMaterials.has(p.material)).length;
  $('vnInvSelected').textContent=total+' material(is) selecionado(s)'+(total>selectedOnPage?' • '+(total-selectedOnPage)+' fora desta página':'');
  $('vnInvBatchStatus').disabled=!editable||!total;$('vnInvBatchNote').disabled=!editable||!total;
  $('vnInvClearSelection').disabled=!total||!editable;
  $('vnInvBatchApply').disabled=!editable||!total||(!$('vnInvBatchStatus').value&&!$('vnInvBatchNote').value.trim());
  if(selectPageBox){selectPageBox.checked=!!selectionPage.length&&selectedOnPage===selectionPage.length;selectPageBox.indeterminate=selectedOnPage>0&&selectedOnPage<selectionPage.length;selectPageBox.disabled=!editable||!selectionPage.length;}
  for(const elem of $('vnInvSapGrid').querySelectorAll('[data-treatment-control]'))elem.disabled=!editable;
  for(const elem of $('vnInvSapGrid').querySelectorAll('[data-material-select]'))elem.checked=selectedMaterials.has(elem.dataset.materialSelect);
 }
 function updateMaterialTreatment(materials,patch){
  if(!record||readonly||busy)return Promise.resolve(false);
  treatmentMeta=applyMaterialTreatment(treatmentMeta,rows,materials,patch,owner);
  for(const id of ['vnInvReasons','vnInvTreatmentCount','vnInvReasonPrev','vnInvReasonNext'])$(id).hidden=true;
  renderStats();
  return save();
 }
 $('vnInvBatchStatus').onchange=syncTreatmentSelection;
 $('vnInvBatchNote').oninput=syncTreatmentSelection;
 $('vnInvClearSelection').onclick=()=>{selectedMaterials.clear();syncTreatmentSelection();};
 $('vnInvBatchApply').onclick=async()=>{
  if(!record||readonly||busy||!selectedMaterials.size)return;
  const status=$('vnInvBatchStatus').value,note=$('vnInvBatchNote').value.trim(),materials=[...selectedMaterials];
  if(!status&&!note)return;
  const patch={...(status?{status:status==='__clear__'?'':status}:{}),...(note?{note}:{})};
  if(note&&!confirm('Aplicar a justificativa aos '+materials.length+' materiais selecionados? Justificativas anteriores desses materiais serão substituídas.'))return;
  try{
   const pending=updateMaterialTreatment(materials,patch);busy=true;renderStats();
   if(await pending){selectedMaterials.clear();$('vnInvBatchStatus').value='';$('vnInvBatchNote').value='';message('Tratamento salvo para '+materials.length+' materiais.');}
  }catch(e){message(e.message,true);}finally{busy=false;renderSapGrid(false);renderStats();}
 };
 let hideZeroMoves=false,hideZeroDeps=false;
 const divergenceBRL=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',signDisplay:'exceptZero'});
 function divergenceMoney(v){return divergenceBRL.format(Math.abs(v)<0.005?0:v);}
 function renderDivergenceTotals(items){
  const panel=$('vnInvSapValueSummary'),t=divergenceValueTotals(items),a=adjustedDivergenceValueTotals(items,treatmentMeta);panel.hidden=false;
  for(const [id,value] of [['vnInvSapValuePositive',t.positive],['vnInvSapValueNegative',t.negative],['vnInvSapValueNet',t.net],['vnInvSapAdjustedPositive',a.positive],['vnInvSapAdjustedNegative',a.negative],['vnInvSapAdjustedNet',a.net]]){
   const node=$(id);node.textContent=divergenceMoney(value);node.className='vn-inv-value '+(value>0?'vn-inv-entry':value<0?'vn-inv-loss':'vn-inv-equal');
  }
  $('vnInvSapValueNote').textContent='Todo o inventário selecionado, independente da pesquisa e da paginação. Valores estimados pelo preço médio registrado; não representam necessariamente ajustes efetuados no SAP.'+(t.unpriced?' '+t.unpriced+' material(is) divergente(s) sem preço médio único válido, excluído(s) do total.':'')+(t.pending?' '+t.pending+' material(is) com apuração pendente, excluído(s) do total.':'');
  $('vnInvSapAdjustedNote').textContent=a.materials?fmt.format(a.materials)+' material(is) marcado(s) como Ajustado SAP. Valores estimados pelo preço médio; não há verificação independente do lançamento no SAP.'+(a.unpriced?' '+a.unpriced+' material(is) sem preço médio único válido, excluído(s) do total.':'')+(a.pending?' '+a.pending+' material(is) com apuração pendente, excluído(s) do total.':''):'Nenhum material marcado como Ajustado SAP. Os demais tratamentos não entram neste resumo.';
 }
 function renderSapGrid(refreshFields=true){
  const target=$('vnInvSapGrid'),warning=$('vnInvSapRenderError'),oldBox=selectPageBox,oldPage=selectionPage;
  try{
  syncTreatmentSelection();
  const a=treatmentMeta.analise_sap||{};
  const initial=record?validMeta()?.date:'',today=localDateSP();
  if(refreshFields)for(const [id,value] of Object.entries({SapFrom:a.from||initial,SapTo:a.to||(initial&&initial<=today?today:''),SapRecountDate:a.recount?.date,SapRecountExtract:a.recount?.extraction,SapRecountStart:a.recount?.start,SapRecountEnd:a.recount?.end}))$('vnInv'+id).value=value||'';
  const mmState=$('vnInvSapMm60State'),mmHelp=$('vnInvSapMm60Help');
  if(mmHelp&&!$('vnInvSapMm60Copy')){
   const btn=document.createElement('button');btn.type='button';btn.id='vnInvSapMm60Copy';btn.textContent='Copiar materiais com preço médio pendente';mmHelp.after(btn);
   btn.onclick=async()=>{try{if(!record||busy)return;const a=treatmentMeta.analise_sap||{},prices=new Map((a.mm60||[]).map(v=>[v.material,v]));const pending=[...new Set(rows.filter(x=>!(Number.isFinite(x.price)&&x.price>0)&&!(prices.get(materialKey(x.material))?.price>0&&prices.get(materialKey(x.material))?.center===x.center)).map(x=>materialKey(x.material)))];if(!pending.length){message('Nenhum material com preço médio pendente.');return;}await navigator.clipboard.writeText(pending.join('\n'));message(pending.length+' materiais copiados para seleção no SAP.');}catch(e){message(e.message,true);}};
  }
  if($('vnInvSapMm60Copy'))$('vnInvSapMm60Copy').disabled=!record||busy;
  if(mmState){mmState.textContent=Array.isArray(a.mm60)?a.mm60.length+' registros':'Não importada';mmState.dataset.state=Array.isArray(a.mm60)?'done':'pending';}if(mmHelp)mmHelp.textContent=Array.isArray(a.mm60)?'Preços zerados para conferência: '+a.mm60.filter(v=>v.status==='zero_a_conferir').length:'Importe a MM60 para complementar preços pendentes.';
  $('vnInvSapStatus').textContent='MB51: '+(a.mb51? a.mb51.length+' registros':'não importada')+' • MB52: '+(a.mb52?a.mb52.length+' registros':'não importada')+' • Saldo da recontagem: '+(hasIntegratedRecount(rows,treatmentMeta)?(rows.some(isDivergent)?a.fresh.length+' registros já integrados ao inventário':'não necessária — sem divergências iniciais'):(a.fresh?a.fresh.length+' registros':'não importado'));
  if(!record){$('vnInvSapValueSummary').hidden=true;for(const id of ['vnInvZeroMoves','vnInvZeroDeps','vnInvSapPrev','vnInvSapNext'])$(id).disabled=true;$('vnInvSapPage').textContent='';target.replaceChildren(el('p','Selecione um inventário para analisar.'));delete target.dataset.renderedRecord;selectionPage=[];selectPageBox=null;warning.hidden=true;return;}
  const {deps,items}=analysisGrid(rows,a,validMeta()),q=normalize($('vnInvSapSearch').value),filtered=items.filter(p=>!q||normalize(p.material+' '+p.desc).includes(q)),pages=Math.max(1,Math.ceil(filtered.length/PAGE));
  renderDivergenceTotals(items);
  const zero=zeroAnalysisColumns(items,deps),visibleMoves=hideZeroMoves?MOV_CODES.filter(c=>!zero.movements.includes(c)):MOV_CODES,visibleDeps=hideZeroDeps?deps.filter(d=>!zero.deposits.includes(d)):deps;
  for(const [id,hidden,count,label] of [['vnInvZeroMoves',hideZeroMoves,zero.movements.length,'movimentações'],['vnInvZeroDeps',hideZeroDeps,zero.deposits.length,'depósitos']]){
   const button=$(id);button.textContent=(hidden?'Reexibir zeros':'Ocultar zeros')+' — '+label+' ('+count+')';button.setAttribute('aria-pressed',String(hidden));button.disabled=!hidden&&count===0;
  }
  const index=Math.min(Number(target.dataset.page||0),pages-1);target.dataset.page=index;
  $('vnInvSapPage').textContent=filtered.length+' materiais · página '+(index+1)+' de '+pages;
  $('vnInvSapPrev').disabled=index===0;$('vnInvSapNext').disabled=index+1>=pages;
  selectionPage=filtered.slice(index*PAGE,(index+1)*PAGE);
  const t=el('table',null,null),h=el('tr',null,el('thead',null,t));
  const selectHead=el('th',null,h);selectPageBox=el('input',null,selectHead);selectPageBox.type='checkbox';selectPageBox.setAttribute('aria-label','Selecionar materiais desta página');selectPageBox.title='Selecionar materiais desta página';
  selectPageBox.onchange=()=>{if(readonly||busy)return;for(const p of selectionPage){if(selectPageBox.checked)selectedMaterials.add(p.material);else selectedMaterials.delete(p.material);}syncTreatmentSelection();};
  ['Material','Descrição','Fornecedor','Saldo inicial','1ª contagem','Divergência inicial','Saldo SAP recontagem','Recontagem','Divergência apurada',...visibleMoves,...visibleDeps.map(d=>'Dep. '+d),'Alertas','Divergência apurada (R$)','Situação Prevenção','Justificativa / motivo'].forEach(v=>el('th',v,h));
  const body=el('tbody',null,t);
  for(const p of selectionPage){
   const tr=el('tr',null,body);
   const check=el('input',null,cell(tr,''));check.type='checkbox';check.dataset.materialSelect=p.material;check.dataset.treatmentControl='1';check.setAttribute('aria-label','Selecionar material '+p.material);
   check.onchange=()=>{if(readonly||busy)return;if(check.checked)selectedMaterials.add(p.material);else selectedMaterials.delete(p.material);syncTreatmentSelection();};
   [p.material,p.desc].forEach(v=>cell(tr,v??'—'));supplierCell(tr,p.material);[p.stock,p.first,p.initial,p.updated,p.divergent?p.recount:null,p.final].forEach(v=>cell(tr,v??'—'));
   const showHistory=(parent,history)=>{if(history.length){const detail=el('details',null,parent);el('summary','Histórico MB51 ('+history.length+')',detail);const list=el('div',null,detail);let cursor=0;const more=el('button','Exibir próximas movimentações',detail);more.type='button';const load=()=>{for(const v of history.slice(cursor,cursor+50))el('div',[v.date,v.time,v.movement,v.dep,v.qty,'Doc. '+(v.doc||'—')].join(' · '),list);cursor+=50;more.hidden=cursor>=history.length;};detail.addEventListener('toggle',()=>{if(detail.open&&cursor===0)load();});more.onclick=load;}};
   const otherHistory=p.history.filter(v=>!visibleMoves.includes(v.movement));
   if(otherHistory.length)showHistory(tr.cells[2],otherHistory);
   for(const code of visibleMoves){
    const [out,inc]=p.amounts.get(code)||[0,0],td=cell(tr,!p.reportValid?'—':!out&&!inc?'0':'');
    if(p.reportValid&&(out||inc)){
     td.classList.add('vn-inv-sap-highlight');
     const routes=p.routes.get(code)||[];
     const showRoute=(route,parent)=>{
      const group=el('div',null,parent,'vn-inv-move-route');
      for(const [dep,qty] of route.out){const x=el('div',dep+' '+qty,group,'vn-inv-sap-out');x.title='Saída do depósito '+dep;}
      if(route.linked)el('div','para',group,'vn-inv-move-direction');
      for(const [dep,qty] of route.inc){const x=el('div',dep+' +'+qty,group,'vn-inv-sap-in');x.title='Entrada no depósito '+dep;}
      if(!route.linked&&['311','312','Z38','Z40','913','914'].includes(code))el('div','Vínculo não confirmado',group,'vn-inv-move-window');
     };
     for(const route of routes.slice(0,4))showRoute(route,td);
     if(routes.length>4){const detail=el('details',null,td);el('summary','Mais '+(routes.length-4)+' trajetos',detail);for(const route of routes.slice(4))showRoute(route,detail);}
     const [wo,wi]=p.windowAmounts.get(code)||[0,0];
     // Não exibir zero na janela: transferência não é compensação de saldo.
     if(p.valid&&(wo||wi)){
      const windowText=p.divergent?'Recontagem':'Contagem';
      const sub=el('small',windowText+': '+[wo?String(wo):'',wi?'+'+wi:''].filter(Boolean).join(' / '),td,'vn-inv-move-window');
      sub.title='Somente registros SAP durante o horário da '+windowText.toLowerCase()+'; não altera a divergência física.';
     }
    }
    showHistory(td,p.history.filter(v=>v.movement===code));
   }
   for(const d of visibleDeps){const n=p.deposits[d],td=cell(tr,n??'—');if(n){td.style.background='#fff0a6';td.style.color='#533a00';}}
   const alertCell=cell(tr,[p.divergent&&!p.updated&&p.updated!==0?'Saldo da recontagem pendente':'',!p.reportValid?'Período MB51 não confirmado':!p.valid?'Janela da contagem/recontagem não coberta pelo relatório':'',...p.alerts].filter(Boolean).join(' • ')||'—');

   const value=materialDivergenceValue(p),valueCell=cell(tr,value===null?(p.final==null?'Pendente':'Sem preço válido'):divergenceMoney(value));
   valueCell.classList.add('vn-inv-value',value===null?'vn-inv-pending':value>0?'vn-inv-entry':value<0?'vn-inv-loss':'vn-inv-equal');
   if(p.final!=null)el('small',(p.final>0?'+':'')+fmt.format(p.final)+' un.',valueCell);
   valueCell.title='Divergência apurada líquida do material × preço médio registrado. Não é confirmação de lançamento SAP.';
   const treatment=Object.hasOwn(treatmentMeta.tratamentos_materiais||{},p.material)?treatmentMeta.tratamentos_materiais[p.material]:{};
   const select=el('select',null,cell(tr,''));select.dataset.treatmentControl='1';select.setAttribute('aria-label','Situação Prevenção do material '+p.material);
   select.add(new Option('Sem classificação',''));for(const status of TREATMENT_STATUS)select.add(new Option(status,status));select.value=treatment.situacao||'';
   select.onchange=()=>{if(readonly||busy)return;try{const pending=updateMaterialTreatment([p.material],{status:select.value});renderDivergenceTotals(items);pending.catch(e=>message(e.message,true));}catch(e){message(e.message,true);}};
   const td=cell(tr,''),input=el('textarea',null,td);input.rows=2;input.maxLength=2000;input.dataset.treatmentControl='1';input.setAttribute('aria-label','Justificativa do material '+p.material);input.placeholder='Escreva a justificativa';
   const previousNotes=[...new Set(p.ps.map(src=>treatmentMeta.justificativas_produtos?.[String(src.id)]||''))];
   input.value=previousNotes.length===1?previousNotes[0]:(treatment.motivo||'');
   if(previousNotes.length>1){const detail=el('details',null,td);el('summary','Justificativas anteriores por depósito',detail);for(const src of p.ps)el('div',src.dep+': '+(treatmentMeta.justificativas_produtos?.[String(src.id)]||'—'),detail);}
   input.onchange=()=>{if(readonly||busy)return;updateMaterialTreatment([p.material],{note:input.value}).catch(e=>message(e.message,true));};
  }
  if(!selectionPage.length){const td=cell(el('tr',null,body),q?'Nenhum material corresponde à pesquisa.':'Nenhum material registrado neste inventário.');td.colSpan=h.children.length;}
  target.replaceChildren(t);target.dataset.renderedRecord=String(record.id);warning.hidden=true;
  syncTreatmentSelection();
  }catch(err){
   console.error('Falha na exibição da análise SAP',err);
   if(target.dataset.renderedRecord!==String(record?.id)){target.replaceChildren();selectPageBox=null;selectionPage=[];}
   else{selectPageBox=oldBox;selectionPage=oldPage;}
   warning.textContent='Não foi possível atualizar a tabela de análise. Os dados gravados não foram apagados. Reabra o inventário no histórico para tentar novamente.';
   warning.hidden=false;$('vnInvSapValueSummary').hidden=true;
   $('vnInvSapPage').textContent='Exibição não atualizada.';
   for(const elem of target.querySelectorAll('input,select,textarea,button'))elem.disabled=true;
   return false;
  }
  return true;
 }
 $('vnInvZeroMoves').onclick=()=>{hideZeroMoves=!hideZeroMoves;renderSapGrid(false);};
 $('vnInvZeroDeps').onclick=()=>{hideZeroDeps=!hideZeroDeps;renderSapGrid(false);};
 $('vnInvSapSearch').oninput=()=>{$('vnInvSapGrid').dataset.page=0;renderSapGrid(false);};
 $('vnInvSapPrev').onclick=()=>{$('vnInvSapGrid').dataset.page=Number($('vnInvSapGrid').dataset.page||0)-1;renderSapGrid(false);};
 $('vnInvSapNext').onclick=()=>{$('vnInvSapGrid').dataset.page=Number($('vnInvSapGrid').dataset.page||0)+1;renderSapGrid(false);};
 $('vnInvSapPeriod').onclick=async()=>{
  if(readonly||busy||!record)return;
  try{const from=dateValue($('vnInvSapFrom').value),to=dateValue($('vnInvSapTo').value);if(!from||!to||from>to)throw Error('Informe o período completo da MB51.');
   const date=$('vnInvSapRecountDate').value,integrated=hasIntegratedRecount(rows,treatmentMeta),recount=integrated?(treatmentMeta.analise_sap?.recount||null):date?identification({date,extraction:$('vnInvSapRecountExtract').value,start:$('vnInvSapRecountStart').value,end:$('vnInvSapRecountEnd').value}):null;
   if(recount&&(recount.date<validMeta().date||(recount.date===validMeta().date&&recount.extraction<validMeta().end)))throw Error('A extração da recontagem é anterior ao término da primeira contagem.');
   const old=treatmentMeta.analise_sap||{},changed=(old.from!==from||old.to!==to),recountChanged=['date','extraction','start','end'].some(k=>(old.recount?.[k]||'')!==(recount?.[k]||''));
   if((changed&&old.mb51||recountChanged&&old.fresh)&&!confirm('Alterar o período ou a identificação invalida o relatório correspondente. Confirma que deseja continuar?'))return;
   treatmentMeta.analise_sap={...old,from,to,recount};if(changed)delete treatmentMeta.analise_sap.mb51;if(recountChanged)delete treatmentMeta.analise_sap.fresh;delete treatmentMeta.conferencia_vendas;
   treatmentRender();render();await save();
  }catch(e){message(e.message,true);}
 };
 function importProgress(title,status,finished=false,failed=false){
  const dlg=$('vnInvImportProgress');if(!dlg)return;
  $('vnInvImportProgressTitle').textContent=title;$('vnInvImportProgressStatus').textContent=status;
  $('vnInvImportProgressBar').hidden=finished;$('vnInvImportProgressClose').hidden=!finished;
  $('vnInvImportProgressStatus').style.color=failed?'#b52c45':'';
  if(!dlg.open)dlg.showModal();
 }
 const uiYield=()=>new Promise(resolve=>setTimeout(resolve,50));
 $('vnInvImportProgressClose')?.addEventListener('click',()=>$('vnInvImportProgress').close());
 $('vnInvImportProgress')?.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 $('vnInvImportProgress')?.addEventListener('close',()=>{if(current()){const status=$('vnInvSapStatus');if(workflowStep===4&&sapSection==='vnInvSapReports')status.focus({preventScroll:true});}});
 async function importSap(f,kind,key){
  if(!f||readonly||busy||!record||!current())return;
  if(kind==='ZPIT'&&hasIntegratedRecount(rows,treatmentMeta))return;
  const title='Importação '+kind;let previous=null,committed=false,finish='';
  busy=true;
  try{
   importProgress(title,'Preparando leitura do arquivo…');renderStats();await uiYield();
   let a=treatmentMeta.analise_sap||{};
   if(kind==='MB51')a={...a,...mb51Period($('vnInvSapFrom').value,$('vnInvSapTo').value)};
   if(kind==='ZPIT'&&!a.recount)throw Error('Salve primeiro a identificação da recontagem.');
   if(!/\.xlsx$/i.test(f.name))throw Error('Selecione o arquivo Excel .xlsx exportado do SAP.');
   if(f.size>50*1024*1024)throw Error('O arquivo supera 50 MB. Gere uma extração menor, mantendo o período completo.');
   importProgress(title,'Carregando leitor de Excel…');await uiYield();
   const X=await excel(),buffer=await f.arrayBuffer();if(!current())return;
   importProgress(title,'Lendo planilha SAP e reconhecendo colunas…');await uiYield();
   const wb=X.read(buffer,{type:'array',dense:true}),sh=wb.Sheets[wb.SheetNames[0]];
   if(!sh||!sh['!ref'])throw Error('Nenhuma tabela localizada no arquivo.');
   const range=X.utils.decode_range(sh['!ref']);
   if(range.e.r>250000||range.e.c>200)throw Error('Área da planilha excessiva. Exporte apenas as colunas do relatório SAP, sem formatação de linhas ou colunas vazias.');
   const opts={header:1,defval:'',blankrows:true},formatted=X.utils.sheet_to_json(sh,{...opts,raw:false}),raw=X.utils.sheet_to_json(sh,{...opts,raw:true});
   importProgress(title,'Validando material, centro, depósitos e movimentos…');await uiYield();
   const data=kind==='ZPIT'?importRows(mergeSheetRows(formatted,raw)):kind==='MM60'?mm60Data(formatted,raw,rows[0].center):reportData(formatted,raw,rows[0].center,kind,!!wb.Workbook?.WBProps?.date1904);
   if(data.some(v=>v.center!==rows[0].center))throw Error('Centro diferente do inventário.');
   if(kind==='MB51'&&data.some(v=>v.date<a.from||v.date>a.to))throw Error('O arquivo contém datas fora do período informado.');
   if(kind==='MB52'&&!confirm('Confirma que a MB52 foi extraída para todos os depósitos deste centro?')){finish='Importação cancelada. Nenhum relatório substituído.';return;}
   if(kind==='MB51'&&!confirm('Confirma que a MB51 foi extraída de '+a.from.split('-').reverse().join('/')+' até '+a.to.split('-').reverse().join('/')+', incluindo todos os movimentos acordados?')){finish='Importação cancelada. Nenhum relatório substituído.';return;}
   previous=treatmentMeta;treatmentMeta={...previous,analise_sap:{...a,[key]:data}};delete treatmentMeta.conferencia_vendas;
   importProgress(title,'Salvando '+data.length.toLocaleString('pt-BR')+' registros no banco de produção…');await uiYield();
   if(!await save()){treatmentMeta=previous;throw Error('Não foi possível confirmar a gravação. O relatório anterior foi mantido nesta sessão; consulte o histórico antes de tentar novamente.');}
   committed=true;importProgress(title,'Dados salvos. Atualizando a tabela de análise…');await uiYield();
   if(current()){treatmentRender();render();if(!$('vnInvSapRenderError').hidden)throw Error('Reabra o inventário no histórico para atualizar a tabela.');}
   finish=kind+' importado com sucesso: '+data.length.toLocaleString('pt-BR')+' registros. Dados salvos no banco.';message(finish);
  }catch(err){
   if(previous&&!committed)treatmentMeta=previous;
   const msg=(committed?'Relatório salvo, mas não foi possível atualizar a exibição: ':'Falha na importação: ')+(err.message||String(err));
   message(msg,true);importProgress(title,msg,true,true);
  }finally{busy=false;if(current()){try{renderStats();}catch(e){console.error('Falha ao atualizar indicadores',e);}if(finish)importProgress(title,finish,true);}}
 }
 for(const [id,kind,key] of [['SapMb51','MB51','mb51'],['SapMb52','MB52','mb52'],['SapMm60','MM60','mm60'],['SapFresh','ZPIT','fresh']]){
  $('vnInv'+id).onchange=e=>{const f=e.target.files?.[0];e.target.value='';return importSap(f,kind,key);};
 }
  $('vnInvReasonPrev').onclick=()=>{treatmentPage--;treatmentRender();};
  $('vnInvReasonNext').onclick=()=>{treatmentPage++;treatmentRender();};
  $('vnInvOpinion').onchange=()=>{if(readonly)return;treatmentMeta.parecer_controladoria=$('vnInvOpinion').value.trim();renderStats();save();};
  $('vnInvTreatmentSave').onclick=()=>{if(readonly)return;treatmentMeta.parecer_controladoria=$('vnInvOpinion').value.trim();renderStats();save();};
 $('vnInvConfirmSales').onclick=async()=>{if(readonly||busy||!record||!validMeta())return;const id=record.id;busy=true;renderStats();try{await dbQueue;if(saveFailed||record?.id!==id)return;const c=sapConference(treatmentMeta,sales);if(c.quantidade===null)throw Error('Importe a MB51 antes de confirmar a conferência.');const msg=c.fonte==='mb51'?'Confirma a conferência SAP dos '+c.quantidade+' registros MB51 no período '+treatmentMeta.analise_sap.from+' a '+treatmentMeta.analise_sap.to+'?':sales.length?'Confirma que o relatório SAP abrange o período do inventário?':'Confirma que consultou o SAP e não houve vendas no período do inventário?';if(!confirm(msg))return;treatmentMeta.conferencia_vendas={confirmado_por:owner,...c,confirmado_em:new Date().toISOString()};if(!await save()){delete treatmentMeta.conferencia_vendas;}else message('Conferência SAP registrada.');}catch(e){message(e.message,true);}finally{busy=false;renderStats();}};
function stateClass(r){return ({'Entrada':'vn-inv-entry','Saída':'vn-inv-loss','Sem divergência':'vn-inv-equal','Pendente validade':'vn-inv-missing','Pendente contagem':'vn-inv-pending'})[status(r)];}
 $('vnInvPaste').addEventListener('paste',e=>{if(!current()||busy)return;const data=e.clipboardData?.getData('text/plain');if(!data||!data.includes('\t'))return;e.preventDefault();try{importData(parseDelimited(data)).catch(err=>message(err.message,true));}catch(err){message(err.message,true);}});
 $('vnInvImport').onclick=()=>{if(!current()||busy)return;try{importData(parseDelimited($('vnInvPaste').value)).catch(e=>message(e.message,true));}catch(e){message(e.message,true);}};
 $('vnInvFile').onchange=async e=>{if(!current()||busy)return;const file=e.target.files?.[0];e.target.value='';if(!file)return;if(file.size>50*1024*1024){message('Arquivo acima de 50 MB.',true);return;}
  try{busy=true;renderStats();message('Lendo o arquivo de inventário…');let data;if(/\.xlsx$/i.test(file.name)){const X=await excel();const wb=X.read(await file.arrayBuffer(),{type:'array',cellDates:false});data=readWorkbook(X,wb);}else if(/\.(csv|tsv|txt)$/i.test(file.name))data=parseDelimited(await file.text());else throw Error('Utilize XLSX, CSV ou TXT.');if(current())await importData(data);}
  catch(err){message(err.message,true);}finally{busy=false;if(current())renderStats();}};
 root.querySelectorAll('[data-inv-view]').forEach(b=>b.onclick=()=>{if(!current())return;view=b.dataset.invView;page=0;$('vnInvStatus').value='all';render();});
 $('vnInvSearch').oninput=()=>{page=0;render();};$('vnInvStatus').onchange=()=>{page=0;render();};
 $('vnInvPrev').onclick=()=>{page--;render();};$('vnInvNext').onclick=()=>{page++;render();};
 $('vnInvClear').onclick=async()=>{if(!current()||!confirm('Iniciar um novo inventário mantendo o anterior no histórico?'))return;await dbQueue;if(saveFailed){message('Salve as alterações antes de iniciar outro inventário.',true);return;}clearCurrentInventory();};
 $('vnInvHistory').onchange=async e=>{if(busy){e.target.value=record?.id||'';return;}if(!e.target.value)return;try{await loadRecord(e.target.value);}catch(err){message(err.message,true);}};
 $('vnInvRefreshInbox').onclick=()=>refreshInbox().catch(e=>message(e.message,true));
 $('vnInvReceived').onchange=syncInboxButtons;
 $('vnInvClaim').onclick=claimInbox;
 const inboxTimer=setInterval(()=>{if(!current()){clearInterval(inboxTimer);return;}if(!busy)refreshInbox().catch(()=>{});},30000);
 $('vnInvSave').onclick=()=>save();

 // Dashboard consulta exclusivamente registros finalizados e respeita RLS.
 const dash=$('vnInvDashboard'),dashForm=$('vnInvDashFilters'),dashMoney=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}),dashPct=new Intl.NumberFormat('pt-BR',{style:'percent',maximumFractionDigits:2});
 let dashPage=0,dashParams=null,dashSeq=0,dashBusy=false,dashScrollDetail=false,dashMode="adjusted",dashType="completo";
 const dashNum=x=>fmt.format(Number(x||0)),dashBRL=x=>dashMoney.format(Number(x||0)),dashAccuracy=x=>Number(x.linhas)>0?dashPct.format(Number(x.exatos)/Number(x.linhas)):'—';
 const dashDimLabel=()=>{const s=$('vnInvDashDim');return s.options[s.selectedIndex]?.text||'Grupo';};
 function setDashType(tipo){dashType=['completo','parcial','nao_informado'].includes(tipo)?tipo:'completo';for(const b of dash.querySelectorAll('[data-vd-type]')){const active=b.dataset.vdType===dashType;b.classList.toggle('vn-inv-active',active);b.setAttribute('aria-pressed',String(active));}}
 function dashDefaults(scope='all'){
  $('vnInvDashScope').value=scope;$('vnInvDashLoja').value='';$('vnInvDashDe').value='';$('vnInvDashAte').value='';$('vnInvDashYear').value='';$('vnInvDashMonth').value='';$('vnInvDashBusca').value='';$('vnInvDashDim').value='fornecedor';dashPage=0;
 }
 function openDashboard(onlyCurrent=false){
  if(!current()||!db)return;
  const option=$('vnInvDashScope').options[1];option.disabled=record?.situacao!=='finalizado';
  setDashMode('adjusted');setDashType(onlyCurrent&&!option.disabled?(classificationInfo?.tipo||'nao_informado'):'completo');dashDefaults(onlyCurrent&&!option.disabled?'current':'all');if(!dash.open)dash.showModal();dash.scrollTop=0;void dashboardQuery(true);
 }
 function dashboardPeriod(year,month,de,ate){
  if(year&&!/^[1-9]\d{3}$/.test(year))throw Error('Informe um ano válido (quatro dígitos).');
  if(month&&(!year||!/^([1-9]|1[0-2])$/.test(month)))throw Error('Selecione um ano para filtrar por mês.');
  if(de&&ate&&de>ate)throw Error('A data inicial deve ser anterior ou igual à data final.');
  if(year){let first=year+'-01-01',last=year+'-12-31';
   if(month){const m=Number(month),mm=String(m).padStart(2,'0'),days=new Date(Date.UTC(Number(year),m,0)).getUTCDate();first=year+'-'+mm+'-01';last=year+'-'+mm+'-'+String(days).padStart(2,'0');}
   de=de&&de>first?de:first;ate=ate&&ate<last?ate:last;
  }
  if(de&&ate&&de>ate)throw Error('O período informado não coincide com o ano/mês selecionado.');
  return {p_de:de||null,p_ate:ate||null};
 }
 function dashboardFilters(){return {p_tipo:dashType,p_dim:$('vnInvDashDim').value,p_loja:$('vnInvDashLoja').value.trim()||null,...dashboardPeriod($('vnInvDashYear').value,$('vnInvDashMonth').value,$('vnInvDashDe').value,$('vnInvDashAte').value),p_busca:$('vnInvDashBusca').value.trim()||null,p_inventario:$('vnInvDashScope').value==='current'&&record?.situacao==='finalizado'?record.id:null};}
 function dashBar(parent,label,formatted,parts,max){
  const row=el('div',null,parent,'vd-bar-row'),head=el('div',null,row,'vd-label');el('span',label,head);el('strong',formatted,head);const track=el('div',null,row,'vd-track');track.setAttribute('aria-hidden','true');
  for(const [value,css] of parts){const bar=el('div',null,track,'vd-fill '+css);bar.style.width=(max>0?Math.max(0,Math.min(100,100*Number(value)/max)):0)+'%';}
 }

 const dashDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||''))?String(v).split('-').reverse().join('/'):'—';
 function dashKpi(parent,label,value,tone='',note=''){
  const item=el('article',null,parent,'vd-kpi');item.dataset.tone=tone;el('span',label,item);el('strong',value,item);if(note)el('span',note,item);
 }
 function dashValuePairs(parent,rows,kind){
  parent.replaceChildren();const initial=kind==='gain'?'valor_sobras_iniciais':'valor_faltas_iniciais',final=kind==='gain'?'valor_sobras':'valor_faltas',css=kind==='gain'?'vd-final-gain':'vd-final-loss';
  const visible=rows.filter(x=>Number(x[initial])>0||Number(x[final])>0),max=Math.max(0,...visible.flatMap(x=>[Number(x[initial]),Number(x[final])]));
  if(!visible.length){el('p',kind==='gain'?'Nenhuma sobra com valor apurado neste recorte.':'Nenhuma falta com valor apurado neste recorte.',parent,'vn-inv-muted');return;}
  for(const x of visible){const block=el('div',null,parent,'vd-bar-row');el('strong',x.label,block,'vd-label');const pair=el('div',null,block,'vd-pair');for(const [label,value,color] of [['Inicial',x[initial],'vd-initial'],['Final',x[final],css]]){const row=el('div',null,pair,'vd-pair-row');el('span',label,row);const track=el('div',null,row,'vd-track');const fill=el('div',null,track,'vd-fill '+color);fill.style.width=(max?100*Number(value)/max:0)+'%';track.setAttribute('aria-hidden','true');el('strong',dashBRL(value),row);}}
 }
 function dashResultTable(body,rows,values){
  body.replaceChildren();for(const x of rows){const tr=el('tr',null,body);for(const v of values(x))cell(tr,v);}
 }
 function setDashMode(mode){
  dashMode=mode;$('vnInvDashDimLabel').hidden=mode==='coverage';for(const b of dash.querySelectorAll('[data-vd-mode]')){const active=b.dataset.vdMode===mode;b.classList.toggle('vn-inv-active',active);b.setAttribute('aria-pressed',String(active));}
 }
 function dashAdjustedBars(parent,rows,kind='both',dates=false){
  parent.replaceChildren();const loss=kind!=='gain',gain=kind!=='loss';
  const visible=rows.filter(x=>(loss&&Number(x.faltas)>0)||(gain&&Number(x.sobras)>0));
  const max=Math.max(0,...visible.map(x=>(loss?Number(x.valor_faltas):0)+(gain?Number(x.valor_sobras):0)));
  if(!visible.length){el('p','Nenhum '+(kind==='loss'?'ajuste de saída':kind==='gain'?'ajuste de entrada':'ajuste')+' neste recorte.',parent,'vn-inv-muted');return;}
  for(const x of visible){const l=Number(x.valor_faltas),g=Number(x.valor_sobras),parts=[],labels=[];
   if(loss&&Number(x.faltas)>0){parts.push([l,'vd-red']);labels.push('Saídas: '+dashNum(x.faltas)+' un. · '+dashBRL(l));}
   if(gain&&Number(x.sobras)>0){parts.push([g,'vd-green']);labels.push('Entradas: '+dashNum(x.sobras)+' un. · '+dashBRL(g));}
   dashBar(parent,dates?dashDate(x.label):x.label,labels.join(' | '),parts,max);
  }
 }
 function renderAdjustedDashboard(data){
  const t=data.totais,hero=$('vnInvDashAdjustedHero'),kpis=$('vnInvDashAdjustedKpis'),net=x=>dashBRL(Number(x.valor_sobras)-Number(x.valor_faltas)),amounts=x=>[dashNum(x.faltas),dashBRL(x.valor_faltas),dashNum(x.sobras),dashBRL(x.valor_sobras)];
  hero.replaceChildren();kpis.replaceChildren();
  for(const v of [
   ['Inventários com ajustes',dashNum(t.inventarios),'',dashNum(t.lojas)+' loja(s) com ajustes'],
   ['Fornecedores com ajustes',dashNum(t.fornecedores),'',dashNum(t.materiais)+' materiais distintos'],
   ['Materiais ajustados',dashNum(t.materiais),'',dashNum(t.linhas)+' registros de ajuste'],
   ['Saídas ajustadas estimadas',dashBRL(t.valor_faltas),'loss',dashNum(t.faltas)+' unidades'],
   ['Entradas ajustadas estimadas',dashBRL(t.valor_sobras),'gain',dashNum(t.sobras)+' unidades']
  ])dashKpi(hero,...v);
  for(const v of [
   ['Resultado líquido estimado',net(t),'','Entradas menos saídas'],
   ['Registros de ajuste',dashNum(t.linhas),'','Por material e inventário'],
   ['Materiais sem fornecedor',dashNum(t.materiais_sem_fornecedor),'','Sem vínculo no cadastro atual'],
   ['Registros sem preço utilizável',dashNum(t.sem_preco),'','Excluídos dos valores estimados']
  ])dashKpi(kpis,...v);
  $('vnInvDashAdjustedNote').textContent='Somente inventários finalizados e materiais classificados como Ajustado SAP, com quantidade líquida de ajuste diferente de zero. Quantidades calculadas pela apuração registrada por material e inventário; valores estimados pelo preço médio disponível. A classificação registrada não é uma confirmação independente do lançamento no SAP. Fornecedores refletem o cadastro atual; vínculos múltiplos são agrupados sem duplicar valores.'+(Number(t.sem_preco)>0?' Atenção: há ajustes sem preço utilizável; os valores monetários são parciais.':'');
  dashResultTable($('vnInvDashAdjustedSuppliers'),data.fornecedores_inventariados||[],x=>[x.label,dashDate(x.primeira_data),dashDate(x.ultima_data),dashNum(x.inventarios),dashNum(x.lojas),dashNum(x.materiais),...amounts(x),net(x)]);
  dashResultTable($('vnInvDashAdjustedDates'),data.fornecedor_data||[],x=>[x.label,dashNum(x.materiais),...amounts(x),net(x)]);
  dashAdjustedBars($('vnInvDashAdjustedLoss'),data.faltas_fornecedor||[],'loss');
  dashAdjustedBars($('vnInvDashAdjustedGain'),data.sobras_fornecedor||[],'gain');
  dashAdjustedBars($('vnInvDashAdjustedStores'),data.lojas||[]);
  dashAdjustedBars($('vnInvDashAdjustedGroups'),data.grupos_mercadoria||[]);
  dashAdjustedBars($('vnInvDashAdjustedProducts'),data.produtos||[]);
  dashAdjustedBars($('vnInvDashAdjustedTrend'),data.evolucao||[],'both',true);
  dashResultTable($('vnInvDashAdjustedBody'),data.linhas||[],x=>[x.label,dashDate(x.primeira_data),dashDate(x.ultima_data),dashNum(x.inventarios),dashNum(x.lojas),dashNum(x.materiais),dashNum(x.linhas),...amounts(x),dashNum(x.liquido),net(x)]);
  $('vnInvDashAdjustedTitle').textContent='Ajustes por '+dashDimLabel().toLowerCase();
  const total=Number(data.grupos||0),pages=Math.max(1,Math.ceil(total/50));
  $('vnInvDashAdjustedPage').textContent=(dashPage+1)+' / '+pages+' · '+dashNum(total)+' grupos';
  $('vnInvDashAdjustedPrev').disabled=dashPage===0;$('vnInvDashAdjustedNext').disabled=dashPage+1>=pages;
  $('vnInvDashStatus').textContent=Number(t.inventarios)?dashNum(t.inventarios)+' inventário(s) com ajustes registrados · '+dashDate(t.primeira_data)+' a '+dashDate(t.ultima_data):'Nenhum ajuste SAP registrado corresponde aos filtros. Consulte a análise detalhada para visualizar as contagens.';
  $('vnInvDashAdjustedContent').hidden=!Number(t.inventarios);
 }
 function hideDashContents(){$('vnInvDashContent').hidden=true;$('vnInvDashAdjustedContent').hidden=true;$('vnInvDashCoverage').hidden=true;}
 function disableDashPages(){for(const id of ['vnInvDashPrev','vnInvDashNext','vnInvDashAdjustedPrev','vnInvDashAdjustedNext','vnInvDashCoveragePrev','vnInvDashCoverageNext'])$(id).disabled=true;}
 function elapsedInventory(date,today=localDateSP()){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!/^\d{4}-\d{2}-\d{2}$/.test(today||'')||date>today)return ['—','—','—'];
  const [y,m,d]=date.split('-').map(Number),[ty,tm,td]=today.split('-').map(Number),days=Math.round((Date.UTC(ty,tm-1,td)-Date.UTC(y,m-1,d))/86400000);
  let months=(ty-y)*12+tm-m;if(td<Math.min(d,new Date(Date.UTC(ty,tm,0)).getUTCDate()))months--;
  return [days,Math.max(0,months),Math.floor(Math.max(0,months)/12)];
 }
 const productDialog=$('vnInvDashProductDialog');let productContext=null,productPage=0,productSeq=0,productBusy=false;
 function openCoverageProducts(row){
  if(dashBusy||!dashParams)return;const {p_dim,...filters}=dashParams;
  productContext={p_fornecedor:row.codigo??null,...filters};productPage=0;$('vnInvDashProductTitle').textContent='Produtos inventariados · '+row.label+' · '+inventoryTypeLabel(dashParams.p_tipo);
  if(!productDialog.open)productDialog.showModal();void loadCoverageProducts();
 }
 async function loadCoverageProducts(){
  if(!productDialog.open||!productContext||productBusy)return;const seq=++productSeq;productBusy=true;
  const body=$('vnInvDashProductBody');body.replaceChildren();$('vnInvDashProductStatus').textContent='Consultando produtos…';$('vnInvDashProductPage').textContent='';$('vnInvDashProductPrev').disabled=$('vnInvDashProductNext').disabled=true;
  try{const {data,error}=await db.rpc('vn_inv_dashboard_produtos_fornecedor_tipo_producao',{...productContext,p_pagina:productPage});if(error||!data)throw Error(error?.message||'Dados indisponíveis');
   if(!current()||seq!==productSeq||!productDialog.open)return;dashResultTable(body,data.linhas||[],x=>[x.material,x.descricao,dashDate(x.dia),dashDate(x.finalizado_data),x.centro,inventoryTypeLabel(x.tipo)]);
   const total=Number(data.total||0),pages=Math.max(1,Math.ceil(total/50));$('vnInvDashProductStatus').textContent=dashNum(total)+' registro(s) de produto por inventário, conforme os filtros aplicados.';$('vnInvDashProductPage').textContent=(productPage+1)+' / '+pages;$('vnInvDashProductPrev').disabled=productPage===0;$('vnInvDashProductNext').disabled=productPage+1>=pages;
   if(!total){const td=cell(el('tr',null,body),'Nenhum produto correspondente.');td.colSpan=6;}
  }catch(e){if(seq===productSeq&&productDialog.open)$('vnInvDashProductStatus').textContent='Não foi possível consultar os produtos: '+e.message;}
  finally{if(seq===productSeq)productBusy=false;}
 }
 $('vnInvDashProductClose').onclick=()=>productDialog.close();
 productDialog.addEventListener('close',()=>{productSeq++;productBusy=false;productContext=null;});
 $('vnInvDashProductPrev').onclick=()=>{if(!productBusy&&productPage>0){productPage--;void loadCoverageProducts();}};
 $('vnInvDashProductNext').onclick=()=>{if(!productBusy){productPage++;void loadCoverageProducts();}};
 function renderCoverageDashboard(data){
  const t=data.totais,grid=$('vnInvDashCoverageKpis');grid.replaceChildren();
  for(const v of [
   ['Fornecedores inventariados',dashNum(t.fornecedores),'',inventoryTypeLabel(dashParams.p_tipo)+' · fornecedores distintos'],
   ['Inventários finalizados',dashNum(t.inventarios),'','Independente do resultado'],
   ['Lojas inventariadas',dashNum(t.lojas)],
   ['Materiais inventariados',dashNum(t.materiais),'',dashNum(t.registros)+' registros por material e inventário'],
   ['Materiais sem fornecedor',dashNum(t.materiais_sem_fornecedor),'','Sem vínculo no cadastro atual']
  ])dashKpi(grid,...v);
  const lines=data.linhas||[],body=$('vnInvDashCoverageBody');
  body.replaceChildren();for(const x of lines){const tr=el('tr',null,body),types=[Number(x.completos)?'Completo ('+dashNum(x.completos)+')':'',Number(x.parciais)?'Parcial ('+dashNum(x.parciais)+')':'',Number(x.nao_informados)?'Não informado ('+dashNum(x.nao_informados)+')':''].filter(Boolean).join(' · ');
   const elapsed=elapsedInventory(x.ultima_finalizacao).map(n=>n==='—'?n:dashNum(n));
   for(const v of [x.codigo??'—',x.label,dashDate(x.primeira_data),dashDate(x.ultima_data),dashDate(x.ultima_finalizacao),...elapsed,types||'Não informado',dashNum(x.inventarios),dashNum(x.lojas),dashNum(x.materiais),dashNum(x.registros)])cell(tr,v);
   const b=el('button','Ver produtos',cell(tr,''));b.type='button';b.setAttribute('aria-label','Ver produtos inventariados de '+x.label);b.onclick=()=>openCoverageProducts(x);
  }
  if(!lines.length){const td=cell(el('tr',null,body),'Nenhum fornecedor ou material sem vínculo nesta abrangência e recorte.');td.colSpan=14;}
  const groups=Number(data.grupos||0),pages=Math.max(1,Math.ceil(groups/50));
  $('vnInvDashCoveragePage').textContent=(dashPage+1)+' / '+pages+' · '+dashNum(groups)+' grupo(s)';
  $('vnInvDashCoveragePrev').disabled=dashPage===0;$('vnInvDashCoverageNext').disabled=dashPage+1>=pages;
  $('vnInvDashStatus').textContent=Number(t.inventarios)?dashNum(t.inventarios)+' inventário(s) finalizado(s) · '+dashDate(t.primeira_data)+' a '+dashDate(t.ultima_data):'Nenhum inventário finalizado corresponde aos filtros.';
  $('vnInvDashCoverage').hidden=false;
 }
 function renderDashboard(data){
  const t=data.totais,lines=data.linhas||[],total=Number(data.grupos||0),hero=$('vnInvDashHeroKpis'),kpis=$('vnInvDashKpis');hero.replaceChildren();kpis.replaceChildren();
  const valueLoss=Number(t.valor_faltas),valueGain=Number(t.valor_sobras);
  for(const v of [
   ['Inventários finalizados',dashNum(t.inventarios),'',dashNum(t.lojas)+' loja(s) inventariada(s)'],
   ['Fornecedores inventariados',dashNum(t.fornecedores),'',dashNum(t.materiais)+' materiais distintos'],
   ['Faltas finais estimadas',dashBRL(t.valor_faltas),'loss',dashNum(t.faltas)+' unidades em falta'],
   ['Sobras finais estimadas',dashBRL(t.valor_sobras),'gain',dashNum(t.sobras)+' unidades de sobra'],
   ['Acuracidade por linha',dashAccuracy(t),'',dashNum(t.exatos)+' de '+dashNum(t.linhas)+' linhas sem divergência']
  ])dashKpi(hero,...v);
  for(const v of [
   ['Faltas na primeira contagem',dashBRL(t.valor_faltas_iniciais),'loss',dashNum(t.faltas_iniciais)+' un.'],
   ['Sobras na primeira contagem',dashBRL(t.valor_sobras_iniciais),'gain',dashNum(t.sobras_iniciais)+' un.'],
   ['Resultado líquido final',dashBRL(valueGain-valueLoss),'','Sobras menos faltas'],
   ['Divergência absoluta final',dashNum(t.divergencia_final_abs),'','unidades · inicial '+dashNum(t.divergencia_inicial_abs)],
   ['Linhas divergentes',dashNum(t.divergentes),'',dashNum(t.linhas)+' linhas inventariadas'],
   ['Saldo SAP aplicável',dashNum(t.saldo),'',dashBRL(t.valor_estoque_sap)+' estimado'],
   ['Quantidade física final',dashNum(t.contagem),'',dashBRL(t.valor_estoque_fisico)+' estimado'],
   ['Materiais sem fornecedor',dashNum(t.materiais_sem_fornecedor),'','Sem vínculo no cadastro atual']
  ])dashKpi(kpis,...v);
  const cmp=$('vnInvDashCompare');cmp.replaceChildren();const max=Math.max(Number(t.divergencia_inicial_abs),Number(t.divergencia_final_abs),1);
  dashBar(cmp,'Primeira contagem',dashNum(t.divergencia_inicial_abs)+' un.',[[t.divergencia_inicial_abs,'vd-initial']],max);
  dashBar(cmp,'Resultado final',dashNum(t.divergencia_final_abs)+' un.',[[t.divergencia_final_abs,'vd-final-gain']],max);
  const reduction=Number(t.divergencia_inicial_abs)>0?(Number(t.divergencia_inicial_abs)-Number(t.divergencia_final_abs))/Number(t.divergencia_inicial_abs):null;
  el('p',reduction===null?'Sem divergência inicial para comparação.':(reduction>=0?'Redução da divergência absoluta: ':'Aumento da divergência absoluta: ')+dashPct.format(Math.abs(reduction)),cmp,'vd-period');
  dashValuePairs($('vnInvDashSupplierLoss'),data.faltas_fornecedor||[],'loss');
  dashValuePairs($('vnInvDashSupplierGain'),data.sobras_fornecedor||[],'gain');
  dashValuePairs($('vnInvDashStores'),data.lojas||[],'loss');
  dashValuePairs($('vnInvDashGroups'),data.grupos_mercadoria||[],'loss');
  dashValuePairs($('vnInvDashProducts'),data.produtos||[],'loss');
  const treatment=$('vnInvDashTreatment');treatment.replaceChildren();const tx=data.tratamentos||[],tm=Math.max(0,...tx.map(x=>Number(x.linhas)));
  if(!tx.length)el('p','Nenhum tratamento neste recorte.',treatment,'vn-inv-muted');else for(const x of tx)dashBar(treatment,x.label,dashNum(x.linhas)+' linha(s)',[[x.linhas,'']],tm);
  const trend=$('vnInvDashTrend');trend.replaceChildren();const days=data.evolucao||[],daymax=Math.max(0,...days.map(x=>Number(x.valor_faltas)+Number(x.valor_sobras)));
  if(!days.length)el('p','Nenhuma data inventariada.',trend,'vn-inv-muted');else for(const x of days)dashBar(trend,dashDate(x.label),dashBRL(Number(x.valor_faltas)+Number(x.valor_sobras)),[[x.valor_faltas,'vd-red'],[x.valor_sobras,'vd-green']],daymax);
  dashResultTable($('vnInvDashSupplierBody'),data.fornecedores_inventariados||[],x=>[x.label,dashDate(x.primeira_data),dashDate(x.ultima_data),dashNum(x.inventarios),dashNum(x.lojas),dashNum(x.materiais),dashNum(x.linhas),dashNum(x.faltas_iniciais),dashBRL(x.valor_faltas_iniciais),dashNum(x.faltas),dashBRL(x.valor_faltas),dashBRL(x.valor_sobras),dashAccuracy(x)]);
  dashResultTable($('vnInvDashSupplierDates'),data.fornecedor_data||[],x=>[x.label,dashNum(x.inventarios),dashNum(x.materiais),dashNum(x.faltas_iniciais),dashBRL(x.valor_faltas_iniciais),dashNum(x.faltas),dashBRL(x.valor_faltas),dashBRL(x.valor_sobras)]);
  dashResultTable($('vnInvDashBody'),lines,x=>[x.label,dashDate(x.primeira_data),dashDate(x.ultima_data),dashNum(x.inventarios),dashNum(x.lojas),dashNum(x.linhas),dashNum(x.materiais),dashNum(x.exatos),dashNum(x.divergentes),dashNum(x.saldo_inicial),dashNum(x.primeira_contagem),dashNum(x.saldo),dashNum(x.contagem),dashNum(x.faltas_iniciais),dashBRL(x.valor_faltas_iniciais),dashNum(x.sobras_iniciais),dashBRL(x.valor_sobras_iniciais),dashNum(x.faltas),dashBRL(x.valor_faltas),dashNum(x.sobras),dashBRL(x.valor_sobras),dashNum(x.liquido),dashAccuracy(x)]);
  $('vnInvDashTableTitle').textContent='Detalhamento por '+dashDimLabel().toLowerCase();
  const pages=Math.max(1,Math.ceil(total/50));$('vnInvDashPage').textContent=(dashPage+1)+' / '+pages+' · '+dashNum(total)+' grupos';
  $('vnInvDashPrev').disabled=dashPage===0;$('vnInvDashNext').disabled=dashPage+1>=pages;
  $('vnInvDashNotes').textContent='Faltas e sobras são divergências físicas, não perdas contábeis confirmadas. Valores estimados pelo preço médio registrado no inventário; não há compensação entre depósitos ou inventários. Fornecedores refletem o cadastro atual; vínculos múltiplos são agrupados em conjunto para evitar dupla contagem. Acuracidade = linhas sem divergência ÷ linhas inventariadas.'+(Number(t.sem_preco)>0||Number(t.sem_preco_inicial)>0?' Há linhas divergentes sem preço; seus valores não foram calculados.':'')+(Number(t.pendentes)>0?' Aviso: '+dashNum(t.pendentes)+' linha(s) sem apuração final.':'');
  $('vnInvDashStatus').textContent=Number(t.inventarios)?dashNum(t.inventarios)+' inventário(s) finalizado(s) · período inventariado: '+dashDate(t.primeira_data)+' a '+dashDate(t.ultima_data):'Nenhum inventário finalizado corresponde aos filtros.';
  $('vnInvDashContent').hidden=!Number(t.inventarios);
 }
 async function dashboardQuery(reset=false){
  if(!current()||!dash.open||dashBusy)return;
  if(reset){dashPage=0;try{dashParams=dashboardFilters();}catch(e){dashParams=null;$('vnInvDashStatus').textContent=e.message;hideDashContents();disableDashPages();return;}}
  if(!dashParams)return;
  if(dashParams.p_de&&dashParams.p_ate&&dashParams.p_de>dashParams.p_ate){$('vnInvDashStatus').textContent='A data inicial deve ser anterior ou igual à data final.';hideDashContents();disableDashPages();return;}
  const seq=++dashSeq;dashBusy=true;
  const controls=[...dashForm.querySelectorAll('input,select,button'),...dash.querySelectorAll('[data-vd-mode],[data-vd-type]')];controls.forEach(e=>e.disabled=true);disableDashPages();
  $('vnInvDashStatus').textContent='Consultando inventários: '+inventoryTypeLabel(dashParams.p_tipo)+'…';hideDashContents();
  try{
   if(!db||new URL(db.supabaseUrl).hostname!=='jbpckngsrpkkiibpevwb.supabase.co')throw Error('Ambiente de produção não confirmado');
   const {p_dim,...coverageParams}=dashParams;
   const {data,error}=await db.rpc(dashMode==='coverage'?'vn_inv_dashboard_fornecedores_tipo_producao':dashMode==='adjusted'?'vn_inv_dashboard_ajustes_tipo_producao':'vn_inv_dashboard_tipo_producao',{...(dashMode==='coverage'?coverageParams:dashParams),p_pagina:dashPage});
   if(error||!data?.totais)throw Error(error?.message||'Dados indisponíveis');
   if(current()&&seq===dashSeq&&dash.open){(dashMode==='coverage'?renderCoverageDashboard:dashMode==='adjusted'?renderAdjustedDashboard:renderDashboard)(data);$('vnInvDashStatus').textContent=inventoryTypeLabel(dashParams.p_tipo)+' · '+$('vnInvDashStatus').textContent;if(dashScrollDetail){dashScrollDetail=false;$(dashMode==='adjusted'?'vnInvDashAdjustedDetail':'vnInvDashDetail').scrollIntoView({block:'start',behavior:'smooth'});}}
  }catch(e){if(current()&&seq===dashSeq&&dash.open)$('vnInvDashStatus').textContent='Não foi possível carregar o dashboard: '+(e.message||String(e));}
  finally{if(seq===dashSeq){dashBusy=false;controls.forEach(e=>e.disabled=false);}}
 }
 let planilhaRows=[];
 const drawPlanilhaLinks=()=>{const q=normalize($('vnInvPlanilhasSearch').value);const body=$('vnInvPlanilhasRows');body.replaceChildren();const rows=planilhaRows.filter(x=>!q||normalize(x.loja+' '+x.nome+' '+x.regional).includes(q));const link=(id,kind,label)=>{if(!/^[A-Za-z0-9_-]+$/.test(id||''))return document.createTextNode('A preparar');const a=document.createElement('a');a.href=(kind==='sheet'?'https://docs.google.com/spreadsheets/d/':'https://drive.google.com/drive/folders/')+id+(kind==='sheet'?'/edit':'');a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;return a;};for(const x of rows){const tr=document.createElement('tr');for(const value of [x.loja+' — '+x.nome,x.regional,link(x.planilha_id,'sheet','Abrir planilha'),link(x.pasta_id,'folder','Abrir pasta')]){const td=document.createElement('td');if(typeof value==='string')td.textContent=value;else td.append(value);tr.append(td);}body.append(tr);}$('vnInvPlanilhasStatus').textContent=rows.length+' loja(s) · '+rows.filter(x=>x.planilha_id).length+' planilha(s) disponível(is).';};
 $('vnInvPlanilhasSearch').oninput=drawPlanilhaLinks;
 $('vnInvPlanilhasClose').onclick=()=>$('vnInvPlanilhasDialog').close();
 $('vnInvPlanilhasOpen').onclick=async()=>{const dlg=$('vnInvPlanilhasDialog');if(dlg.open)return;planilhaRows=[];$('vnInvPlanilhasSearch').value='';$('vnInvPlanilhasRows').replaceChildren();$('vnInvPlanilhasStatus').textContent='Carregando lojas...';dlg.showModal();try{const {data,error}=await db.from('vn_inv_links_planilhas_prod').select('loja,nome,regional,pasta_id,planilha_id').order('loja');if(error)throw error;if(!dlg.open)return;planilhaRows=data??[];drawPlanilhaLinks();if(!planilhaRows.length)$('vnInvPlanilhasStatus').textContent='Nenhum link disponível para seu perfil.';}catch(e){if(dlg.open)$('vnInvPlanilhasStatus').textContent='Não foi possível carregar as planilhas. Feche e tente novamente.';}};
 $('vnInvDashboardOpen').onclick=()=>openDashboard(false);
 $('vnInvDashClose').onclick=()=>dash.close();
 dash.addEventListener('close',()=>{if(productDialog.open)productDialog.close();dashSeq++;dashBusy=false;dashScrollDetail=false;for(const e of [...dashForm.querySelectorAll('input,select,button'),...dash.querySelectorAll('[data-vd-mode],[data-vd-type]')])e.disabled=false;});
 dashForm.onsubmit=e=>{e.preventDefault();void dashboardQuery(true);};
 $('vnInvDashReset').onclick=()=>{dashDefaults();void dashboardQuery(true);};
 for(const id of ['vnInvDashPrev','vnInvDashAdjustedPrev','vnInvDashCoveragePrev'])$(id).onclick=()=>{if(!dashBusy&&dashPage>0){dashPage--;void dashboardQuery();}};
 for(const id of ['vnInvDashNext','vnInvDashAdjustedNext','vnInvDashCoverageNext'])$(id).onclick=()=>{if(!dashBusy){dashPage++;void dashboardQuery();}};
 for(const b of dash.querySelectorAll('[data-vd-mode]'))b.onclick=()=>{if(dashBusy||dashMode===b.dataset.vdMode)return;setDashMode(b.dataset.vdMode);dashScrollDetail=false;void dashboardQuery(true);};
 for(const b of dash.querySelectorAll('[data-vd-type]'))b.onclick=()=>{if(dashBusy||dashType===b.dataset.vdType)return;setDashType(b.dataset.vdType);dashScrollDetail=false;void dashboardQuery(true);};
 for(const b of dash.querySelectorAll('[data-vd-dim]'))b.onclick=()=>{if(dashBusy)return;$('vnInvDashDim').value=b.dataset.vdDim;dashScrollDetail=true;void dashboardQuery(true);};
 $('vnInvDashMonth').addEventListener('change',()=>{if($('vnInvDashMonth').value&&!$('vnInvDashYear').value)$('vnInvDashYear').value=localDateSP().slice(0,4);disableDashPages();});
 dashForm.addEventListener('input',disableDashPages);

 $('vnInvFinalize').onclick=async()=>{if(readonly||busy||saveFailed||!validMeta()||treatmentPending(rows,treatmentMeta,sales,owner).length)return;if(!confirm('Finalizar inventário? Ele ficará somente para consulta e entrará no dashboard. Para editar novamente, será necessário reabri-lo com justificativa.'))return;if(await save(true)){message('Inventário finalizado com sucesso.');render();openDashboard(true);try{await history();await refreshInbox();await refreshReopen();}catch(e){console.warn('Falha ao atualizar histórico',e);}}else render();};
 metaInputs.forEach(k=>$('vnInv'+k).onchange=()=>{if(readonly||sourceLocked)return;delete treatmentMeta.conferencia_vendas;const m=validMeta();if(m&&sales.length&&sales.some(v=>v.date!==m.date)){message('A data mudou: importe novamente as vendas do dia correto.',true);sales=[];}if(m&&sales.length){for(const v of sales)v.phase=v.time<m.extraction?'Antes da extração':v.time<m.start?'Entre extração e início':v.time<=m.end?'Durante a contagem':'Após a contagem';}renderStats();saleRender();save();});
 $('vnInvSalesFile').onchange=e=>{const f=e.target.files?.[0];e.target.value='';return importSap(f,'MB51','mb51');};

 $('vnInvBulk').onclick=()=>{if(!current()||!rows.length)return;const dlg=$('vnInvBulkDialog');$('vnInvBulkStart').value='1';$('vnInvBulkText').value='';$('vnInvBulkError').textContent='';dlg.showModal();};
 $('vnInvBulkCancel').onclick=()=>$('vnInvBulkDialog').close();
 $('vnInvBulkApply').onclick=()=>{if(!current())return;try{
  const start=Number($('vnInvBulkStart').value),raw=$('vnInvBulkText').value.replace(/\r/g,'').replace(/\n$/,'').split('\n');
  if(!Number.isInteger(start)||start<1||start+raw.length-1>rows.length||!$('vnInvBulkText').value.trim())throw Error('Revise a linha inicial e a quantidade de registros.');
  const counts=raw.map((v,i)=>{try{return countValue(v);}catch(e){throw Error('Linha '+(start+i)+': '+e.message);}});
  if(!confirm('Aplicar '+counts.length+' contagem(ns), na ordem original do SAP, a partir da linha '+start+'?'))return;
  counts.forEach((n,i)=>setCount(rows[start-1+i],n));$('vnInvBulkDialog').close();render();message(counts.length+' contagens aplicadas.');save();
 }catch(e){$('vnInvBulkError').textContent=e.message;}};
 $('vnInvPrint').onclick=()=>{if(!current()||!rows.length)return;
  const frame=document.createElement('iframe');frame.style.cssText='position:fixed;width:0;height:0;border:0;';document.body.appendChild(frame);
  const doc=frame.contentDocument;doc.open();doc.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Inventários Vonný — Contagem</title><style>@page{size:A4 landscape;margin:10mm}body{font:10px Arial;color:#222}h1{font-size:17px;color:#97164f}table{border-collapse:collapse;width:100%}thead{display:table-header-group}th,td{border:1px solid #999;padding:4px}th{background:#eee}tr{break-inside:avoid}td:last-child{width:85px}</style></head><body></body></html>');doc.close();
  el('h1','Inventários Vonný — Relação para contagem',doc.body);el('p','Centro '+rows[0].center+' • '+rows.length.toLocaleString('pt-BR')+' registros • '+new Date().toLocaleDateString('pt-BR'),doc.body);
  const table=el('table',null,doc.body),head=el('thead',null,table),hr=el('tr',null,head);['EAN','Cod. Mater','Texto breve de material','Util Livre','Contagem','Depósito'].forEach(t=>el('th',t,hr));const body=el('tbody',null,table);
  for(const r of rows){const tr=doc.createElement('tr');for(const v of [r.ean,r.material,r.desc,fmt.format(r.stock),'',r.dep]){const td=doc.createElement('td');td.textContent=v;tr.append(td);}body.append(tr);}
  frame.contentWindow.addEventListener('afterprint',()=>frame.remove(),{once:true});frame.contentWindow.focus();frame.contentWindow.print();
 };
 $('vnInvExport').onclick=async()=>{if(!current()||!ready(rows))return;try{busy=true;renderStats();message('Gerando Excel…');const X=await excel();if(!current()||!ready(rows))return;
  const wb=X.utils.book_new(),audit=hasRecountAudit(rows),ws=X.utils.aoa_to_sheet([audit?[...FINAL,...AUDIT]:FINAL,...rows.map(audit?auditedFinalRow:finalRow)]);ws['!cols']=[20,14,50,14,14,14,22,22,14,14,14,14,14,25,...(audit?[15,15,18]:[])].map(wch=>({wch}));ws['!autofilter']={ref:'A1:'+(audit?'Q':'N')+(rows.length+1)};X.utils.book_append_sheet(wb,ws,FINAL_SHEET);const m=validMeta();const ident=X.utils.aoa_to_sheet([['IDENTIFICAÇÃO DO INVENTÁRIO'],[],['Data do inventário *',m.date],['Horário da extração do saldo SAP (ZPIT_SALDO_ESTOQUE)*',m.extraction],['Horário de início da contagem *',m.start],['Horário de término da contagem *',m.end]]);X.utils.book_append_sheet(wb,ident,'IDENTIFICAÇÃO DO INVENTÁRIO');if(sales.length)X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['Data','Hora','Centro','Material','Depósito','Quantidade','Montante em MI','Período'],...sales.map(v=>[v.date,v.time,v.center,v.material,v.dep,v.qty??v.quantity,v.amount,v.phase])]),'ANÁLISE DE VENDAS');X.writeFile(wb,'Inventario-Vonny-'+rows[0].center.replace(/[^A-Z0-9_-]/g,'')+'.xlsx');message('Excel gerado. O inventário permanece salvo no histórico.');
 }catch(e){message(e.message,true);}finally{busy=false;if(current())renderStats();}};
 (async()=>{try{if(!db||new URL(db.supabaseUrl).hostname!=='jbpckngsrpkkiibpevwb.supabase.co')throw Error('Conexão com o banco de produção não confirmada.');const {data,error}=await db.auth.getUser();if(error||!data.user)throw Error('Sessão inválida.');owner=data.user.id;await dbQueue;const list=await history();await refreshInbox();const active=list.find(x=>x.responsavel===owner&&x.situacao==='em_andamento');if(active&&current())await loadRecord(active.id);}catch(e){message('Não foi possível carregar o histórico: '+e.message,true);}finally{busy=false;if(current()){render();saleRender();treatmentRender();if(requestedConfig)setWorkflowStep('config',false);}}})();
 render();
}
global.initInventariosVonny=init;
})(typeof window!=='undefined'?window:globalThis);


