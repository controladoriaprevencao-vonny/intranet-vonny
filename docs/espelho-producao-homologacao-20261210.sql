create table vn_privado.vn_espelho_unidades_producao(uid text primary key, assinatura text not null, espelhado_em timestamptz not null default now());
alter table vn_privado.vn_espelho_unidades_producao enable row level security;
revoke all on vn_privado.vn_espelho_unidades_producao from public,anon,authenticated;
create function vn_privado.vn_espelhar_unidades_producao(snapshot jsonb, quantidade integer, assinatura text) returns jsonb language plpgsql set search_path='' as $$
declare n integer:=0; removidas integer:=0; total integer; registro record;
begin
if jsonb_typeof(snapshot) is distinct from 'array' or quantidade not between 1 and 500 or jsonb_array_length(snapshot)<>quantidade or md5(snapshot::text)<>assinatura then raise exception 'Snapshot incompleto ou inválido'; end if;
if (select count(distinct l.uid) from jsonb_populate_recordset(null::public.controladoria_lojas,snapshot) l)<>quantidade or exists(select 1 from jsonb_populate_recordset(null::public.controladoria_lojas,snapshot) l where nullif(trim(l.uid),'') is null or nullif(trim(l.codigo),'') is null) then raise exception 'Chaves inválidas'; end if;
perform 1 from vn_privado.vn_lojas_controle where id=true for update;
for registro in select l.*, md5((to_jsonb(l)-'created_at')::text) as hash from jsonb_populate_recordset(null::public.controladoria_lojas,snapshot) l loop
 if not exists(select 1 from vn_privado.vn_espelho_unidades_producao e where e.uid=registro.uid and e.assinatura=registro.hash) then
 insert into public.controladoria_lojas as destino(uid,codigo,numero,nome,status,regional,gerente,gerente_produto,inauguracao,reinauguracao,encerramento,estado,estado2,cep,regiao,referencia,loja,created_at)
 values(registro.uid,registro.codigo,registro.numero,registro.nome,registro.status,registro.regional,registro.gerente,registro.gerente_produto,registro.inauguracao,registro.reinauguracao,registro.encerramento,registro.estado,registro.estado2,registro.cep,registro.regiao,registro.referencia,registro.loja,registro.created_at)
 on conflict(uid) do update set codigo=excluded.codigo,numero=excluded.numero,nome=excluded.nome,status=excluded.status,regional=excluded.regional,gerente=excluded.gerente,gerente_produto=excluded.gerente_produto,inauguracao=excluded.inauguracao,reinauguracao=excluded.reinauguracao,encerramento=excluded.encerramento,estado=excluded.estado,estado2=excluded.estado2,cep=excluded.cep,regiao=excluded.regiao,referencia=excluded.referencia,loja=excluded.loja
 where (to_jsonb(destino)-'created_at') is distinct from (to_jsonb(excluded)-'created_at');
 get diagnostics total=row_count; n:=n+total;
 insert into vn_privado.vn_espelho_unidades_producao values(registro.uid,registro.hash,now()) on conflict(uid) do update set assinatura=excluded.assinatura,espelhado_em=excluded.espelhado_em;
 end if;
end loop;
delete from public.controladoria_lojas l using vn_privado.vn_espelho_unidades_producao e where l.uid=e.uid and not exists(select 1 from jsonb_to_recordset(snapshot) x(uid text) where x.uid=l.uid);
get diagnostics removidas=row_count;
delete from vn_privado.vn_espelho_unidades_producao e where not exists(select 1 from jsonb_to_recordset(snapshot) x(uid text) where x.uid=e.uid);
if n+removidas>0 then update vn_privado.vn_lojas_controle set revisao=revisao+1 where id=true; end if;
return jsonb_build_object('alteradas',n,'removidas',removidas,'origem',quantidade,'homologacao',(select count(*) from public.controladoria_lojas));
end $$;
revoke all on function vn_privado.vn_espelhar_unidades_producao(jsonb,integer,text) from public,anon,authenticated;
create table vn_privado.vn_espelho_agenda_producao(id_origem uuid primary key,id_destino uuid not null unique,assinatura text not null,espelhado_em timestamptz not null default now());
alter table vn_privado.vn_espelho_agenda_producao enable row level security;
revoke all on vn_privado.vn_espelho_agenda_producao from public,anon,authenticated;
create function vn_privado.vn_espelhar_agenda_producao(snapshot jsonb, quantidade integer, assinatura text) returns jsonb language plpgsql set search_path='' as $$
declare r record; destino uuid; n integer:=0; removidas integer:=0; total integer; 
begin
if jsonb_typeof(snapshot) is distinct from 'array' or quantidade not between 1 and 5000 or jsonb_array_length(snapshot)<>quantidade or md5(snapshot::text)<>assinatura then raise exception 'Snapshot incompleto ou inválido'; end if;
if (select count(distinct l.id) from jsonb_populate_recordset(null::public.vn_agenda_homologacao,snapshot) l)<>quantidade then raise exception 'Chaves inválidas'; end if;
perform pg_catalog.pg_advisory_xact_lock(26012026,12);
for r in select l.*,md5((to_jsonb(l)-'alterado_por'-'criado_em'-'atualizado_em')::text) as hash from jsonb_populate_recordset(null::public.vn_agenda_homologacao,snapshot) l loop
 select e.id_destino into destino from vn_privado.vn_espelho_agenda_producao e where e.id_origem=r.id;
 if exists(select 1 from vn_privado.vn_espelho_agenda_producao e where e.id_origem=r.id and e.assinatura=r.hash) then continue; end if;
 if destino is null and (r.origem ~ '^Calendário [0-9]{4} • Vonný$' or r.origem='Google Planilhas • Agenda Vonný 2026') then
   select a.id into destino from public.vn_agenda_homologacao a where a.data=r.data and a.titulo=r.titulo and a.unidade=r.unidade and a.origem=r.origem and not exists(select 1 from vn_privado.vn_espelho_agenda_producao e where e.id_destino=a.id) order by a.criado_em,a.id limit 1;
 end if;
 if destino is null then destino:=gen_random_uuid(); end if;
 insert into public.vn_agenda_homologacao as a(id,data,data_fim,hora,titulo,categoria,categoria_original,unidade,responsavel,observacoes,prioridade,status,origem,unidade_vinculada_uid,excluido_em)
 values(destino,r.data,r.data_fim,r.hora,r.titulo,r.categoria,r.categoria_original,r.unidade,r.responsavel,r.observacoes,r.prioridade,r.status,r.origem,r.unidade_vinculada_uid,r.excluido_em)
 on conflict(id) do update set data=excluded.data,data_fim=excluded.data_fim,hora=excluded.hora,titulo=excluded.titulo,categoria=excluded.categoria,unidade=excluded.unidade,responsavel=excluded.responsavel,observacoes=excluded.observacoes,prioridade=excluded.prioridade,status=excluded.status,unidade_vinculada_uid=excluded.unidade_vinculada_uid,excluido_em=excluded.excluido_em
 where (a.data,a.data_fim,a.hora,a.titulo,a.categoria,a.unidade,a.responsavel,a.observacoes,a.prioridade,a.status,a.unidade_vinculada_uid,a.excluido_em) is distinct from (excluded.data,excluded.data_fim,excluded.hora,excluded.titulo,excluded.categoria,excluded.unidade,excluded.responsavel,excluded.observacoes,excluded.prioridade,excluded.status,excluded.unidade_vinculada_uid,excluded.excluido_em);
 get diagnostics total=row_count; n:=n+total;
 insert into vn_privado.vn_espelho_agenda_producao values(r.id,destino,r.hash,now()) on conflict(id_origem) do update set assinatura=excluded.assinatura,espelhado_em=excluded.espelhado_em;
end loop;
update public.vn_agenda_homologacao a set excluido_em=now() from vn_privado.vn_espelho_agenda_producao e where a.id=e.id_destino and a.excluido_em is null and not exists(select 1 from jsonb_to_recordset(snapshot) x(id uuid) where x.id=e.id_origem);
get diagnostics removidas=row_count;
delete from vn_privado.vn_espelho_agenda_producao e where not exists(select 1 from jsonb_to_recordset(snapshot) x(id uuid) where x.id=e.id_origem);
return jsonb_build_object('alteradas',n,'removidas',removidas,'origem',quantidade,'mapeadas',(select count(*) from vn_privado.vn_espelho_agenda_producao));
end $$;
revoke all on function vn_privado.vn_espelhar_agenda_producao(jsonb,integer,text) from public,anon,authenticated;