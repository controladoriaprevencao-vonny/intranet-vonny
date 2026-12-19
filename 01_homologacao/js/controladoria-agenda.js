
/* Agenda nativa da Controladoria - homologação */
(function(){
'use strict';
const TABLE='vn_agenda_homologacao';
const colors={'Feriado':'#d34444','Ponto Facultativo':'#d18a15','Data comemorativa':'#5975b5','Inauguração':'#168c70','Reinauguração':'#326ccc','Encerramento':'#a74949','Aniversário':'#a855c5','Nota / Lembrete':'#64748b','Auditoria':'#3979c5','Inventário':'#8054bb','Visita técnica':'#168c96','Reunião':'#b51f6a','Evento':'#cb6c3a','Treinamento':'#4477a4','Férias':'#0e869e','Prazo':'#c67c1d','Outros':'#64748b'};
const statuses=['Registrado','Agendado','Em andamento','Concluído','Cancelado'];
const priorities=['Normal','Alta','Urgente'];
const dayNames=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const date=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12);};
const shift=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const long=s=>date(s).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
const short=s=>date(s).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
const endOf=r=>r.data_fim||r.data;
const unitCategory=r=>r.automatico===true&&['Inauguração','Reinauguração','Encerramento'].includes(r.categoria);
// No calendário resumido, somente feriados ocupam cartões; demais eventos ficam em um contador.
const isHoliday=r=>r.categoria==='Feriado';
const splitDayEvents=list=>({holidays:list.filter(isHoliday),events:list.filter(r=>!isHoliday(r))});
const overlaps=(r,start,end)=>r.data<=end&&endOf(r)>=start;
const dateLabel=s=>date(s).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
const periodLabel=r=>endOf(r)===r.data?dateLabel(r.data):dateLabel(r.data)+' a '+dateLabel(endOf(r));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// Os eventos vinculados são uma projeção da base central; o registro importado fica preservado.
function mergeUnitEvents(manual,central){
  const linked=new Map(manual.filter(r=>r.unidade_vinculada_uid).map(r=>[r.unidade_vinculada_uid+'|'+r.categoria,r]));
  return [...manual.filter(r=>!r.unidade_vinculada_uid),...central.map(r=>{
    const original=linked.get(r.unidade_vinculada_uid+'|'+r.categoria);
    return {...r,observacoes:[original?.observacoes,original?'Registro original da agenda: '+original.titulo:'','Data sincronizada automaticamente com o Painel Geral de Unidades & Redes.'].filter(Boolean).join('\n'),responsavel:original?.responsavel||'',automatico:true};
  })];
}
function recurrenceDates(start,rule,limit=3660){
 const base=date(start),out=[];for(let i=0;i<limit;i++){const d=shift(base,i),v=iso(d);if(rule.until&&v>rule.until)break;const ordinal=Math.ceil(d.getDate()/7),last=shift(d,7).getMonth()!==d.getMonth();const match=rule.freq==='daily'||rule.freq==='weekly'&&d.getDay()===base.getDay()||rule.freq==='monthly'&&d.getDay()===Number(rule.day)&&(Number(rule.ordinal)===-1?last:ordinal===Number(rule.ordinal))||rule.freq==='yearly'&&d.getMonth()===base.getMonth()&&d.getDate()===base.getDate();if(match)out.push(v);if(rule.count&&out.length>=rule.count)break;}return out;
}
const allowed=()=>window.usuarioTemVisaoVonny?.('controladoria-agenda')===true;
window.initAgendaControladoriaVonny=function(){
const root=document.getElementById('vnAgenda');
if(!root||!allowed()||root.dataset.ready)return;
root.dataset.ready='1';
const $=id=>root.querySelector('#'+id);
const client=obterClienteSupabase();
const dialog=$('agDialog'),form=$('agForm');
let selected=today(),view='month',rows=[],loading=false,saving=false,loaded=false,editing=null,unitCache=null;
const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==null)n.textContent=text;if(cls)n.className=cls;if(parent)parent.append(n);return n;};
const options=(node,values,first)=>{node.replaceChildren();if(first){const o=el('option',first,node);o.value='';}for(const value of values){const o=el('option',value,node);o.value=value;}};
options($('agUnit'),[],'Todas as unidades');options($('agOwner'),[],'Todos os responsáveis');options($('agCategory'),Object.keys(colors),'Todas as categorias');options($('agStatus'),statuses,'Todos os status');options($('agPriority'),priorities,'Todas as prioridades');
options(form.elements.categoria,Object.keys(colors));options(form.elements.status,statuses);options(form.elements.prioridade,priorities);
const notice=(t,error=false)=>{$('agNotice').textContent=t;$('agNotice').classList.toggle('ag-error',error);};
const active=()=>root.isConnected&&allowed();
const color=r=>colors[r.categoria]||colors.Outros;
const sort=(a,b)=>a.data.localeCompare(b.data)||(a.hora||'').localeCompare(b.hora||'')||a.titulo.localeCompare(b.titulo,'pt-BR');
const filtered=()=>{const q=norm($('agSearch').value.trim());return rows.filter(r=>(!$('agCategory').value||r.categoria===$('agCategory').value)&&(!$('agStatus').value||r.status===$('agStatus').value)&&(!$('agPriority').value||r.prioridade===$('agPriority').value)&&(!$('agUnit').value||r.unidade===$('agUnit').value)&&(!$('agOwner').value||r.responsavel===$('agOwner').value)&&(!q||norm([r.titulo,r.unidade,r.responsavel,r.observacoes,r.categoria,r.categoria_original].join(' ')).includes(q))).sort(sort);};
const makeItem=(r,parent,withDate=true)=>{const btn=el('button',null,parent,'ag-item');btn.type='button';const bar=el('span','',btn);bar.style.background=color(r);bar.style.borderRadius='6px';const copy=el('span',null,btn);el('strong',r.titulo,copy);el('small',[withDate||endOf(r)!==r.data?periodLabel(r):'',r.hora?.slice(0,5),r.categoria,r.automatico?'Vinculado às unidades':'',r.status,r.prioridade!=='Normal'?r.prioridade:''].filter(Boolean).join(' • '),copy);btn.onclick=()=>open(r);};
const empty=(p,t)=>el('p',t,p,'ag-empty');
const legend=$('agLegend');for(const [c,v] of Object.entries(colors)){const s=el('span',null,legend);const dot=el('i','',s,'ag-dot');dot.style.background=v;el('span',c,s);}
function clearFilters(){['agSearch','agCategory','agStatus','agPriority','agUnit','agOwner'].forEach(id=>$(id).value='');}
function render(){
if(!active())return;
const d=date(selected),y=d.getFullYear(),month=selected.slice(0,7),matches=filtered(),yearStart=String(y)+'-01-01',yearEnd=String(y)+'-12-31',monthStart=month+'-01',monthEnd=iso(new Date(y,d.getMonth()+1,0,12)),yearRows=rows.filter(r=>overlaps(r,yearStart,yearEnd));
const kpis=$('agKpis');kpis.replaceChildren();
const cards=[['Compromissos no ano',yearRows.length,'fa-calendar-days'],['Neste mês',yearRows.filter(r=>overlaps(r,monthStart,monthEnd)).length,'fa-calendar'],['Feriados e pontos',yearRows.filter(r=>['Feriado','Ponto Facultativo'].includes(r.categoria)).length,'fa-flag'],['Inaugurações',yearRows.filter(r=>r.categoria==='Inauguração').length,'fa-store'],['Reinaugurações',yearRows.filter(r=>r.categoria==='Reinauguração').length,'fa-arrows-rotate'],['Encerramentos',yearRows.filter(r=>r.categoria==='Encerramento').length,'fa-store-slash'],['Datas comemorativas',yearRows.filter(r=>r.categoria==='Data comemorativa').length,'fa-star'],['Aniversários',yearRows.filter(r=>r.categoria==='Aniversário').length,'fa-cake-candles'],['Concluídos',yearRows.filter(r=>r.status==='Concluído').length,'fa-circle-check']];
const unitKpis={'Inaugurações':'Inauguração','Reinaugurações':'Reinauguração','Encerramentos':'Encerramento','Datas comemorativas':'Data comemorativa'};
for(const [label,num,icon] of cards){const category=unitKpis[label],card=el(category?'button':'div',null,kpis,'ag-kpi'+(category?' ag-kpi-link':''));el('small',label,card);el('strong',loaded?String(num):'—',card);const i=el('i','',card,'fa-solid '+icon);i.setAttribute('aria-hidden','true');if(category){card.type='button';card.title='Ver '+label.toLowerCase()+' de '+y+' na agenda';el('span','Ver datas →',card,'ag-kpi-hint');card.onclick=()=>{clearFilters();$('agCategory').value=category;view='year';render();};}}
const jump=$('agJumpDate');if(jump)jump.value=selected;
root.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
const cal=$('agCalendar');cal.replaceChildren();
const weekStart=shift(d,-d.getDay());
$('agPeriod').textContent=view==='year'?String(y):view==='day'?long(selected)+' de '+y:view==='week'?short(iso(weekStart))+' – '+short(iso(shift(weekStart,6)))+' · '+y:d.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
const eventsOn=s=>matches.filter(r=>overlaps(r,s,s));
if(view==='month'||view==='week'){
const start=view==='week'?weekStart:shift(new Date(y,d.getMonth(),1,12),-new Date(y,d.getMonth(),1,12).getDay());
const grid=el('div',null,cal,'ag-grid');for(const n of dayNames)el('div',n,grid,'ag-weekday');
const count=view==='week'?7:42;
for(let i=0;i<count;i++){const dt=shift(start,i),s=iso(dt);const cell=el('div',null,grid,'ag-day'+(view==='month'&&dt.getMonth()!==d.getMonth()?' ag-out':'')+(s===selected?' ag-selected':''));
cell.dataset.date=s;const btn=el('button',String(dt.getDate()),cell,'ag-date'+(s===today()?' ag-today':''));btn.type='button';btn.setAttribute('aria-label',long(s));btn.onclick=()=>{selected=s;render();};
const {holidays,events}=splitDayEvents(eventsOn(s));
for(const r of holidays){const e=el('button',r.titulo,cell,'ag-event ag-unit-event');e.type='button';e.dataset.eventId=r.id;e.style.setProperty('--ag-event-color',color(r));e.title=r.titulo+' • '+periodLabel(r);e.setAttribute('aria-label',r.titulo+' • '+periodLabel(r));e.onclick=()=>open(r);}
if(events.length){const more=el('button',null,cell,'ag-day-events');more.type='button';const dots=el('span',null,more,'ag-event-dots');dots.setAttribute('aria-hidden','true');const cats=[...new Set(events.map(r=>r.categoria))];for(const c of cats.slice(0,4)){const dot=el('i','',dots,'ag-dot');dot.style.background=colors[c]||colors.Outros;}el('span',events.length+' '+(events.length===1?'evento':'eventos'),more);more.title=events.slice(0,8).map(r=>r.titulo).join('\n')+(events.length>8?'\n… e mais '+(events.length-8):'');more.setAttribute('aria-label',events.length+' '+(events.length===1?'evento':'eventos')+' em '+dateLabel(s)+'; abrir detalhes');more.onclick=()=>{selected=s;view='day';render();};}
}
}else{
const list=el('div',null,cal,'ag-list');const items=view==='day'?eventsOn(selected):matches.filter(r=>overlaps(r,yearStart,yearEnd));let prev='';
for(const r of items){const groupDate=r.data<yearStart?yearStart:r.data;if(view==='year'&&groupDate!==prev){const heading=el('h4',null,list);const go=el('button',dateLabel(groupDate)+' · '+long(groupDate)+' →',heading,'ag-date-link');go.type='button';go.onclick=()=>{selected=groupDate;view='month';render();};prev=groupDate;}makeItem(r,list,view==='year');}if(!items.length)empty(list,'Nenhum compromisso neste período.');
}
$('agSelectedTitle').textContent=long(selected);const dayList=$('agSelected');dayList.replaceChildren();const sel=eventsOn(selected);sel.forEach(r=>makeItem(r,dayList,false));if(!sel.length)empty(dayList,'Nenhum compromisso neste dia.');
const upcoming=$('agUpcoming');upcoming.replaceChildren();const next=matches.filter(r=>endOf(r)>=today()&&!['Concluído','Cancelado'].includes(r.status)).slice(0,6);next.forEach(r=>makeItem(r,upcoming));if(!next.length)empty(upcoming,'Nenhum compromisso futuro.');
}
let refreshPending=false;
async function expandSeries(target){
 for(let i=0;i<100;i++){
 let pending=false;
 for(let from=0;;from+=500){
 const q=await client.from(TABLE).select('serie_inicio,serie_gerado_ate,serie_encerramento').eq('serie_controlador',true).is('excluido_em',null).or('serie_gerado_ate.is.null,serie_gerado_ate.lt.'+target).lte('serie_inicio',target).order('id',{ascending:true}).range(from,from+499);
 if(q.error)throw q.error;
 pending=q.data.some(r=>r.serie_inicio<=target&&(!r.serie_encerramento||r.serie_encerramento>=r.serie_inicio)&&(!r.serie_gerado_ate||r.serie_gerado_ate<(r.serie_encerramento&&r.serie_encerramento<target?r.serie_encerramento:target)));
 if(pending||q.data.length<500)break;
 }
 if(!pending)return;
 const x=await client.rpc('vn_agenda_expandir_series_homolog',{p_ate:target});if(x.error)throw x.error;
 }throw Error('Geração incompleta: atualize novamente.');
}
async function refresh(){
if(!active())return;if(loading){refreshPending=true;return;}loading=true;notice('Consultando a agenda…');
try{
if(!client)throw Error('Conexão indisponível');
const target=String(Math.max(date(selected).getFullYear(),date(today()).getFullYear())+1)+'-12-31';
await expandSeries(target);
let data=[];for(let from=0;;from+=500){const r=await client.from(TABLE).select('*').eq('serie_controlador',false).is('excluido_em',null).order('data',{ascending:true}).order('id',{ascending:true}).range(from,from+499);if(r.error)throw r.error;data.push(...r.data);if(r.data.length<500)break;}
let syncError=null;
try{const central=await client.rpc('vn_agenda_unidades_homologacao');if(central.error||!Array.isArray(central.data))throw central.error||Error('Dados de unidades indisponíveis');unitCache=central.data;}catch(e){syncError=e;console.error('Sincronização de unidades:',e);}
if(!active())return;
rows=unitCache!==null?mergeUnitEvents(data,unitCache):data.map(r=>r.unidade_vinculada_uid?{...r,automatico:true}:r);
loaded=true;
for(const [id,key,label] of [['agUnit','unidade','Todas as unidades'],['agOwner','responsavel','Todos os responsáveis']]){
const node=$(id),current=node.value,values=[...new Set(rows.map(r=>r[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));options(node,values,label);if(values.includes(current))node.value=current;
}
if(syncError)notice('Agenda disponível, mas as datas vinculadas podem estar incompletas ou desatualizadas. Clique em atualizar.',true);else notice(rows.length+' compromissos • '+rows.filter(r=>r.automatico).length+' vinculados ao Painel Geral de Unidades & Redes • sincronização automática');render();
}catch(e){if(active()){notice('Não foi possível atualizar a agenda e as datas das unidades. Clique em atualizar para tentar novamente.',true);console.error('Agenda:',e);}}finally{loading=false;if(refreshPending){refreshPending=false;void refresh();}}
}
function exportCsv(){
if(!active()||!loaded)return;
const year=selected.slice(0,4);const data=filtered().filter(r=>overlaps(r,year+'-01-01',year+'-12-31'));
const safe=v=>{let s=String(v??'');if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
const lines=[['Data início','Data fim','Hora','Compromisso','Categoria','Status','Prioridade','Unidade','Responsável','Observações','Origem','Categoria original'],...data.map(r=>[r.data,r.data_fim||r.data,r.hora,r.titulo,r.categoria,r.status,r.prioridade,r.unidade,r.responsavel,r.observacoes,r.origem,r.categoria_original])];
const blob=new Blob(['\uFEFF'+lines.map(r=>r.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='agenda-vonny-'+selected.slice(0,4)+'.csv';root.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const repeatBox=el('fieldset',null,null);repeatBox.style.cssText='border:1px solid var(--primary);border-radius:10px;padding:12px;margin:12px 0;display:grid;gap:8px';el('legend','Repetição do evento',repeatBox);
const repeatSelect=(label,entries)=>{const wrap=el('label',label,repeatBox);const select=el('select',null,wrap);for(const [v,t] of entries){const o=el('option',t,select);o.value=v;}return select;};
const freq=repeatSelect('Frequência ',[['none','Não repetir'],['daily','Diariamente'],['weekly','Semanalmente'],['monthly','Mensalmente'],['yearly','Anualmente']]);
const ordinal=repeatSelect('Ocorrência ',[['1','Primeira'],['2','Segunda'],['3','Terceira'],['4','Quarta'],['-1','Última']]);
const weekday=repeatSelect('Dia da semana ',dayNames.map((_,i)=>[String(i),['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'][i]]));
const endMode=repeatSelect('Encerrar repetição ',[['until','Em uma data'],['count','Após quantidade de eventos'],['open','Nunca encerrar a repetição']]);
const untilWrap=el('label','Data de término ',repeatBox),until=el('input',null,untilWrap);until.type='date';
const countWrap=el('label','Quantidade ',repeatBox),count=el('input',null,countWrap);count.type='number';count.min='1';count.max='3660';count.value='12';
const repeatHint=el('small','',repeatBox);
function repeatVisibility(){const on=freq.value!=='none',monthly=freq.value==='monthly';ordinal.parentElement.hidden=!monthly;weekday.parentElement.hidden=!monthly;endMode.parentElement.hidden=!on;untilWrap.hidden=!on||endMode.value!=='until';countWrap.hidden=!on||endMode.value!=='count';repeatHint.textContent=on?'As ocorrências serão cadastradas como uma série.':'';}
freq.onchange=endMode.onchange=repeatVisibility;form.querySelector('button[type=submit]').parentElement.before(repeatBox);repeatVisibility();
const scopeWrap=el('label','Aplicar alteração a ',null);const seriesScope=el('select',null,scopeWrap);for(const [v,t] of [['one','Somente este evento'],['future','Este evento e os próximos'],['all','Todos os eventos da série']]){const o=el('option',t,seriesScope);o.value=v;}repeatBox.before(scopeWrap);scopeWrap.hidden=true;
const duplicateButton=el('button','Duplicar evento',null,'ag-btn');duplicateButton.type='button';duplicateButton.hidden=true;root.querySelector('[data-ag=delete]').before(duplicateButton);
duplicateButton.onclick=()=>{if(!editing||editing.automatico||saving)return;const copy=Object.fromEntries(new FormData(form));dialog.close();open(null);for(const name of ['titulo','data','data_fim','hora','categoria','prioridade','unidade','responsavel','observacoes'])if(form.elements[name])form.elements[name].value=copy[name]??'';form.elements.status.value='Agendado';if(form.elements.data_fim)form.elements.data_fim.min=form.elements.data.value;$('agDialogTitle').textContent='Duplicar compromisso';$('agSource').textContent='Cópia independente. Confira as datas antes de salvar.';form.elements.data.focus();};
function open(r){
if(!active()||!loaded||saving)return;editing=r||null;form.reset();freq.value='none';endMode.value='until';until.value='';count.value='12';repeatBox.hidden=!!r;repeatBox.style.display=r?'none':'grid';scopeWrap.hidden=!r?.serie_id||!!r?.automatico;seriesScope.value='one';repeatVisibility();
const values=r||{titulo:'',data:selected,data_fim:'',hora:'',categoria:'Reunião',prioridade:'Normal',status:'Agendado',unidade:'',responsavel:'',observacoes:''};
for(const name of ['titulo','data','data_fim','hora','categoria','prioridade','status','unidade','responsavel','observacoes']){let v=values[name]??'';if(name==='hora')v=v.slice(0,5);if(form.elements[name])form.elements[name].value=v;}
if(form.elements.data_fim){form.elements.data_fim.min=form.elements.data.value;form.elements.data_fim.setCustomValidity('');}
const linked=!!r?.automatico;duplicateButton.hidden=!r||linked;
$('agDialogTitle').textContent=linked?'Evento vinculado à unidade':r?'Detalhes do compromisso':'Novo compromisso';
$('agSource').textContent=linked?'Origem: Painel Geral de Unidades & Redes • para alterar ou remover esta data, atualize o cadastro da unidade.':r?'Origem: '+r.origem+(r.categoria_original?' • Categoria original: '+r.categoria_original:''):'O compromisso será salvo na agenda compartilhada.';
$('agFormNotice').textContent='';root.querySelector('[data-ag=delete]').hidden=!r||linked;
form.querySelectorAll('input,select,textarea').forEach(n=>n.disabled=linked);
form.querySelector('button[type=submit]').hidden=linked;
root.querySelector('[data-ag=cancel]').textContent=linked?'Fechar':'Cancelar';
dialog.showModal();
}
function lock(b){saving=b;dialog.querySelectorAll('button,input,select,textarea').forEach(n=>n.disabled=b);}
function audit(type,text){try{window.registrarHistoricoVonny?.(type,text,'CONTROLADORIA-AGENDA');}catch(e){console.warn('Histórico da agenda:',e);}}
async function save(remove=false){
if(!active()||saving||!loaded||editing?.automatico)return;
if(remove&&!editing)return;
const scope=editing?.serie_id?seriesScope.value:'one';
if(remove&&!confirm(scope==='all'?'Excluir todos os compromissos desta série?':scope==='future'?'Excluir este compromisso e os próximos da série?':'Excluir este compromisso da agenda?'))return;
if(!remove&&scope!=='one'&&editing&&(form.elements.data.value!==editing.data||(form.elements.data_fim?.value||'')!==(editing.data_fim||''))){$('agFormNotice').textContent='Para alterar datas, selecione somente este evento.';return;}
if(!remove&&form.elements.data_fim){const f=form.elements.data_fim;f.setCustomValidity(f.value&&f.value<form.elements.data.value?'A data fim deve ser igual ou posterior à data início.':'');}
if(!remove&&!form.reportValidity())return;
let payload=Object.fromEntries(new FormData(form));payload.titulo=payload.titulo.trim();payload.hora=payload.hora||null;if('data_fim' in payload)payload.data_fim=payload.data_fim||null;
if(!remove&&!payload.titulo){$('agFormNotice').textContent='Informe um título válido.';return;}
let series=null,controller=null;
if(!remove&&!editing&&freq.value!=='none'){
 const rule={freq:freq.value,ordinal:Number(ordinal.value),day:Number(weekday.value)};
 if(endMode.value==='open'){
 rule.open=true;controller={...payload,serie_id:crypto.randomUUID(),recorrencia:rule,serie_inicio:payload.data,serie_continua:true,serie_controlador:true};
 if(!confirm('Cadastrar uma série sem término?'))return;
 }else{
 if(endMode.value==='until'){rule.until=until.value;if(!rule.until||rule.until<payload.data){$('agFormNotice').textContent='Informe uma data de término válida.';return;}}
 else{rule.count=Number(count.value);if(!Number.isInteger(rule.count)||rule.count<1||rule.count>3660){$('agFormNotice').textContent='Informe uma quantidade válida.';return;}}
 const dates=recurrenceDates(payload.data,rule),horizon=iso(shift(date(payload.data),3659));
 if(!dates.length||(rule.count&&dates.length!==rule.count)||(rule.until&&rule.until>horizon)){$('agFormNotice').textContent='A série excede o horizonte de 3.660 dias ou não contém ocorrências.';return;}
 const duration=payload.data_fim?Math.round((date(payload.data_fim)-date(payload.data))/86400000):0,seriesId=crypto.randomUUID();
 series=dates.map(d=>({...payload,data:d,data_fim:payload.data_fim?iso(shift(date(d),duration)):null,serie_id:seriesId,recorrencia:rule,ocorrencia_data:d}));
 if(!confirm('Cadastrar '+series.length+' ocorrências nesta série?'))return;
 }
}
const previous=editing;lock(true);$('agFormNotice').textContent='Salvando…';
try{
let result;
if(controller){result=await client.from(TABLE).insert(controller).select('id').single();}
else if(previous?.serie_id&&previous.recorrencia?.open&&scope!=='one'){
 const changes={...payload};delete changes.data;delete changes.data_fim;
 result=await client.rpc('vn_agenda_gerenciar_serie_homolog',{p_id:previous.id,p_scope:scope,p_remove:remove,p_changes:remove?{}:changes});
}else if(previous?.serie_id&&scope!=='one'){
 const changes=remove?{excluido_em:new Date().toISOString()}:{...payload};if(!remove){delete changes.data;delete changes.data_fim;}
 let query=client.from(TABLE).update(changes).eq('serie_id',previous.serie_id).is('excluido_em',null);if(scope==='future')query=query.gte('data',previous.data);result=await query.select('id');if(!result.error&&!result.data?.length)throw Error('Nenhum evento alterado.');
}else result=remove?await client.from(TABLE).update({excluido_em:new Date().toISOString()}).eq('id',previous.id).is('excluido_em',null).select('id').single():previous?await client.from(TABLE).update(payload).eq('id',previous.id).is('excluido_em',null).select('id').single():series?await client.from(TABLE).insert(series).select('id'):await client.from(TABLE).insert(payload).select('id').single();
if(result.error||!result.data)throw result.error||Error('Registro não encontrado');
if(!active())return;
audit(remove?'EXCLUIR':previous?'EDITAR':'ADICIONAR',(remove?'Excluiu':previous?'Editou':'Cadastrou')+' compromisso da agenda.');
if(!remove)selected=series?.[0]?.data||payload.data;dialog.close();await refresh();
}catch(e){if(active()){
let unavailable=false;
if(previous){try{const check=await client.from(TABLE).select('id,excluido_em').eq('id',previous.id).maybeSingle();if(!check.error){if(check.data?.excluido_em){dialog.close();await refresh();notice('Este compromisso já foi excluído em outra sessão. A agenda foi consultada novamente.',true);unavailable=true;}else if(!check.data){dialog.close();await refresh();notice('Este compromisso não está mais disponível para você. A agenda foi consultada novamente.',true);unavailable=true;}}}catch(checkError){console.warn('Verificação do compromisso:',checkError);}}
if(!unavailable)$('agFormNotice').textContent=e?.message==='Você não possui permissão para gerenciar todos os compromissos desta série.'?e.message:'Não foi possível salvar. Confira sua conexão e a permissão de acesso.';
console.error('Agenda:',e);
}}finally{lock(false);}
}
if(form.elements.data_fim){const validatePeriod=()=>{const f=form.elements.data_fim;f.min=form.elements.data.value;f.setCustomValidity(f.value&&f.value<form.elements.data.value?'A data fim deve ser igual ou posterior à data início.':'');};form.elements.data.addEventListener('input',validatePeriod);form.elements.data_fim.addEventListener('input',validatePeriod);}
form.addEventListener('submit',e=>{e.preventDefault();void save();});dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault();});
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!root.contains(b))return;if(b.dataset.view){view=b.dataset.view;render();return;}switch(b.dataset.ag){case 'back':loadModule('controladoria');break;case 'new':open(null);break;case 'cancel':if(!saving)dialog.close();break;case 'delete':void save(true);break;case 'refresh':void refresh();break;case 'export':exportCsv();break;case 'print':window.print();break;case 'clear-filters':clearFilters();render();break;case 'today':selected=today();render();void refresh();break;case 'prev':case 'next':{const n=b.dataset.ag==='next'?1:-1,d=date(selected);selected=iso(view==='year'?new Date(d.getFullYear()+n,d.getMonth(),1,12):view==='month'?new Date(d.getFullYear(),d.getMonth()+n,1,12):shift(d,n*(view==='week'?7:1)));render();void refresh();break;}}});
['agSearch','agCategory','agStatus','agPriority','agUnit','agOwner'].forEach(id=>$(id).addEventListener(id==='agSearch'?'input':'change',render));
const jumpInput=$('agJumpDate');if(jumpInput)jumpInput.addEventListener('change',()=>{if(/^\d{4}-\d{2}-\d{2}$/.test(jumpInput.value)){selected=jumpInput.value;view='month';render();void refresh();}});
render();void refresh();
// Atualiza ao abrir a agenda e a cada minuto enquanto ela estiver visível.
const timer=setInterval(()=>{if(!active()){clearInterval(timer);return;}if(!dialog.open&&!saving&&!document.hidden)void refresh();},60000);
};
})();

