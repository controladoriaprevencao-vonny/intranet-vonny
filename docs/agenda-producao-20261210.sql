create table public.vn_agenda_producao (
id uuid default gen_random_uuid() not null,
data date not null,
hora time without time zone,
titulo text not null,
categoria text not null,
categoria_original text,
unidade text default ''::text not null,
responsavel text default ''::text not null,
observacoes text default ''::text not null,
prioridade text default 'Normal'::text not null,
status text default 'Agendado'::text not null,
origem text default 'Intranet'::text not null,
criado_em timestamp with time zone default now() not null,
atualizado_em timestamp with time zone default now() not null,
alterado_por uuid default auth.uid(),
excluido_em timestamp with time zone,
data_fim date,
unidade_vinculada_uid text,
CHECK (((char_length(categoria) >= 1) AND (char_length(categoria) <= 60))),
CHECK ((char_length(observacoes) <= 4000)),
CHECK (((data_fim IS NULL) OR (data_fim >= data))),
PRIMARY KEY (id),
CHECK ((prioridade = ANY (ARRAY['Normal'::text, 'Alta'::text, 'Urgente'::text]))),
CHECK ((char_length(responsavel) <= 160)),
CHECK ((status = ANY (ARRAY['Registrado'::text, 'Agendado'::text, 'Em andamento'::text, 'Concluído'::text, 'Cancelado'::text]))),
CHECK (((char_length(btrim(titulo)) >= 1) AND (char_length(btrim(titulo)) <= 250))),
CHECK ((char_length(unidade) <= 120))
);
alter table public.vn_agenda_producao enable row level security;
revoke all on public.vn_agenda_producao from public,anon,authenticated;
grant select,insert,update on public.vn_agenda_producao to authenticated;
create policy agenda_acesso on public.vn_agenda_producao for all to authenticated using ((EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (upper(p.status) = 'ATIVO'::text) AND (p.visoes && ARRAY['controladoria-agenda'::text, 'controladoria'::text])))) AND coalesce(auth.jwt()->'app_metadata'->>'vn_troca_obrigatoria','false') <> 'true') with check ((EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (upper(p.status) = 'ATIVO'::text) AND (p.visoes && ARRAY['controladoria-agenda'::text, 'controladoria'::text])))) AND coalesce(auth.jwt()->'app_metadata'->>'vn_troca_obrigatoria','false') <> 'true');
CREATE OR REPLACE FUNCTION vn_privado.vn_agenda_unidades_producao()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is null or not exists (
    select 1 from public.intranet_perfis p join auth.users u on u.id=p.id
    where p.id=auth.uid() and upper(p.status)='ATIVO'
    and p.visoes && array['controladoria-agenda','controladoria']::text[]
    and coalesce(u.raw_app_meta_data->>'vn_troca_obrigatoria','false')<>'true'
  ) then raise exception 'Acesso negado' using errcode='42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id','unidade:'||l.uid||':'||v.tipo, 'unidade_vinculada_uid',l.uid,
      'data',v.data,'categoria',v.tipo,'unidade',l.codigo,
      'titulo',v.tipo||' — '||concat_ws(' · ',nullif(l.codigo,''),nullif(l.nome,'')),
      'origem','Painel Geral de Unidades & Redes','prioridade','Normal',
      'status',case when v.data>(now() at time zone 'America/Sao_Paulo')::date then 'Agendado' else 'Registrado' end,
      'automatico',true
    ) order by v.data,l.uid,v.tipo)
    from public.controladoria_lojas l cross join lateral (values
      ('Inauguração',vn_privado.vn_data_loja(l.inauguracao)),
      ('Reinauguração',vn_privado.vn_data_loja(l.reinauguracao)),
      ('Encerramento',vn_privado.vn_data_loja(l.encerramento))
    ) v(tipo,data) where v.data is not null
  ),'[]'::jsonb);
end $function$
;
CREATE OR REPLACE FUNCTION vn_privado.vn_backup_status()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE saida jsonb;
BEGIN
  IF (SELECT auth.uid()) IS NULL OR NOT vn_privado.eh_admin_intranet() THEN
    RAISE EXCEPTION 'Acesso restrito ao administrativo ativo.' USING ERRCODE='42501';
  END IF;
  WITH historico AS (
    SELECT id, criado_em,
      CASE WHEN jsonb_typeof(dados->'lojas')='array' THEN jsonb_array_length(dados->'lojas') END AS lojas,
      CASE WHEN jsonb_typeof(dados->'perfis')='array' THEN jsonb_array_length(dados->'perfis') END AS perfis,
      dados->>'ambiente' AS ambiente
    FROM vn_privado.vn_backups_minuto
  ), comparado AS (
    SELECT *, lag(lojas) over(order by id) AS lojas_anteriores,
      lag(perfis) over(order by id) AS perfis_anteriores
    FROM historico
  ), recentes AS (
    SELECT id, criado_em, lojas, perfis,
      CASE WHEN ambiente IS DISTINCT FROM 'producao' OR lojas IS NULL OR perfis IS NULL OR lojas=0 OR perfis=0 THEN 'REVISAR'
           WHEN lojas<lojas_anteriores OR perfis<perfis_anteriores THEN 'REVISAR'
           ELSE 'REGISTRADO' END AS estado
    FROM comparado ORDER BY id DESC LIMIT 50
  )
  SELECT jsonb_build_object(
    'ambiente','producao',
    'escopo','unidades e perfis',
    'total',(SELECT count(*) FROM historico),
    'ultimo',(SELECT max(criado_em) FROM historico),
    'versoes',COALESCE((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.id DESC) FROM recentes r),'[]'::jsonb)
  ) INTO saida;
  RETURN saida;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.vn_agenda_producao_stamp()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$ begin new.atualizado_em=now(); new.alterado_por=auth.uid(); if tg_op='UPDATE' then new.criado_em=old.criado_em; new.origem=old.origem; new.categoria_original=old.categoria_original; end if; return new; end $function$
;
CREATE OR REPLACE FUNCTION public.vn_agenda_unidades_producao()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
select vn_privado.vn_agenda_unidades_producao()
$function$
;
CREATE OR REPLACE FUNCTION public.vn_backup_status()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  SELECT vn_privado.vn_backup_status()
$function$
;
CREATE TRIGGER agenda_stamp BEFORE INSERT OR UPDATE ON public.vn_agenda_producao FOR EACH ROW EXECUTE FUNCTION vn_agenda_producao_stamp();
CREATE INDEX vn_agenda_producao_data_idx ON public.vn_agenda_producao USING btree (data) WHERE (excluido_em IS NULL);
CREATE UNIQUE INDEX vn_agenda_producao_calendario_sem_duplicata ON public.vn_agenda_producao USING btree (data, titulo, COALESCE(unidade, ''::text)) WHERE (origem ~ '^Calendário [0-9]{4} • Vonný$'::text);
create table vn_privado.vn_agenda_feriados_unidades_producao (uid text not null,
assinatura text not null,
municipio text,
uf text,
data_inauguracao date,
processado_em timestamp with time zone default now() not null,
PRIMARY KEY (uid));
alter table vn_privado.vn_agenda_feriados_unidades_producao enable row level security;
create view vn_privado.vn_agenda_feriados_pendentes_producao with (security_invoker=true) as  SELECT l.uid,
    l.codigo,
    l.nome,
    l.estado,
    l.estado2,
    l.cep,
    l.referencia,
    l.status,
    vn_privado.vn_data_loja(l.inauguracao) AS data_inauguracao,
    md5(jsonb_build_array(l.codigo, l.nome, l.estado2, l.estado, l.cep, l.referencia, l.inauguracao)::text) AS assinatura,
    p.municipio AS municipio_anterior,
    p.uf AS uf_anterior,
    p.data_inauguracao AS data_anterior
   FROM public.controladoria_lojas l
     LEFT JOIN vn_privado.vn_agenda_feriados_unidades_producao p ON p.uid = l.uid
  WHERE (l.status = ANY (ARRAY['ATIVO'::text, 'A INAUGURAR'::text])) AND vn_privado.vn_data_loja(l.inauguracao) IS NOT NULL AND (p.assinatura IS DISTINCT FROM md5(jsonb_build_array(l.codigo, l.nome, l.estado2, l.estado, l.cep, l.referencia, l.inauguracao)::text) OR p.municipio IS NULL OR p.uf IS NULL);
revoke all on vn_privado.vn_agenda_feriados_unidades_producao, vn_privado.vn_agenda_feriados_pendentes_producao from public,anon,authenticated;
revoke all on function public.vn_agenda_unidades_producao(),vn_privado.vn_agenda_unidades_producao(),public.vn_backup_status(),vn_privado.vn_backup_status(),public.vn_agenda_producao_stamp() from public,anon,authenticated;
grant execute on function public.vn_agenda_unidades_producao(),vn_privado.vn_agenda_unidades_producao(),public.vn_backup_status(),vn_privado.vn_backup_status() to authenticated;
