create table public.vn_inv_planilhas_homolog (
 sheet_id text primary key, centro text not null, token_hash text not null check(length(token_hash)=64), ativa boolean not null default true
);
alter table public.vn_inv_planilhas_homolog enable row level security;
revoke all on public.vn_inv_planilhas_homolog from public,anon,authenticated;
grant select,insert,update on public.vn_inv_planilhas_homolog to service_role;
create table public.vn_inv_recepcao_homolog (
 id uuid primary key, sheet_id text not null references public.vn_inv_planilhas_homolog(sheet_id), centro text not null, identificacao jsonb not null check(jsonb_typeof(identificacao)='object'), produtos jsonb not null check(jsonb_typeof(produtos)='array' and jsonb_array_length(produtos) between 1 and 30000), recebido_em timestamptz not null default now(), inventario_id uuid unique references public.vn_inventarios_homologacao(id), processado_por uuid
);
alter table public.vn_inv_recepcao_homolog enable row level security;
revoke all on public.vn_inv_recepcao_homolog from public,anon,authenticated;
grant select,update(inventario_id,processado_por) on public.vn_inv_recepcao_homolog to authenticated;
grant select,insert,update on public.vn_inv_recepcao_homolog to service_role;
create policy inv_recepcao_leitura on public.vn_inv_recepcao_homolog for select to authenticated using (exists(select 1 from public.intranet_perfis p where p.id=(select auth.uid()) and p.status='ATIVO' and p.grupo_acesso is null and (p.perfil_acesso='master' or (p.perfil_acesso='administrador' and 'administrativo'=any(p.visoes)))));
create policy inv_recepcao_assumir on public.vn_inv_recepcao_homolog for update to authenticated using (inventario_id is null and exists(select 1 from public.intranet_perfis p where p.id=(select auth.uid()) and p.status='ATIVO' and p.grupo_acesso is null and (p.perfil_acesso='master' or (p.perfil_acesso='administrador' and 'administrativo'=any(p.visoes))))) with check (processado_por=(select auth.uid()) and exists(select 1 from public.vn_inventarios_homologacao i where i.id=inventario_id and i.responsavel=(select auth.uid()) and i.centro=centro and i.situacao='em_andamento'));
create or replace function public.vn_inv_assumir_homolog(p_id uuid) returns uuid language plpgsql security invoker set search_path='' as $$
declare r public.vn_inv_recepcao_homolog%rowtype; novo uuid;
begin
 if auth.uid() is null then raise exception 'Sessão inválida'; end if;
 select * into r from public.vn_inv_recepcao_homolog where id=p_id for update;
 if not found then raise exception 'Envio não encontrado'; end if;
 if r.inventario_id is not null then return r.inventario_id; end if;
 insert into public.vn_inventarios_homologacao(centro,identificacao,produtos) values(r.centro,r.identificacao,r.produtos) returning id into novo;
 update public.vn_inv_recepcao_homolog set inventario_id=novo,processado_por=auth.uid() where id=p_id and inventario_id is null;
 if not found then raise exception 'Envio já assumido'; end if;
 return novo;
end $$;
revoke all on function public.vn_inv_assumir_homolog(uuid) from public,anon;
grant execute on function public.vn_inv_assumir_homolog(uuid) to authenticated;
create or replace function public.vn_inv_receber_homolog(p_sheet text,p_hash text,p_id uuid,p_meta jsonb,p_rows jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare cfg public.vn_inv_planilhas_homolog%rowtype; r public.vn_inv_recepcao_homolog%rowtype; situacao text;
begin
 select * into cfg from public.vn_inv_planilhas_homolog where sheet_id=p_sheet and token_hash=p_hash and ativa for update;
 if not found then raise exception 'Credencial inválida'; end if;
 select * into r from public.vn_inv_recepcao_homolog where id=p_id and sheet_id=p_sheet;
 if found then
  if r.identificacao<>p_meta or r.produtos<>p_rows then raise exception 'Identificador de envio já utilizado com dados diferentes'; end if;
  return jsonb_build_object('id',r.id,'status','recebido');
 end if;
 if exists(select 1 from public.vn_inv_recepcao_homolog s left join public.vn_inventarios_homologacao i on i.id=s.inventario_id where s.sheet_id=p_sheet and (i.id is null or i.situacao<>'finalizado')) then raise exception 'Existe inventário aguardando tratamento'; end if;
 if jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows) not between 1 and 30000 or exists(select 1 from jsonb_array_elements(p_rows) v where v->>'center' is distinct from cfg.centro) then raise exception 'Produtos ou centro inválidos'; end if;
 insert into public.vn_inv_recepcao_homolog(id,sheet_id,centro,identificacao,produtos) values(p_id,p_sheet,cfg.centro,p_meta,p_rows);
 return jsonb_build_object('id',p_id,'status','recebido');
end $$;
revoke all on function public.vn_inv_receber_homolog(text,text,uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.vn_inv_receber_homolog(text,text,uuid,jsonb,jsonb) to service_role;
create or replace function public.vn_inv_status_homolog(p_sheet text,p_hash text,p_id uuid) returns jsonb language sql security invoker set search_path='' as $$
 select jsonb_build_object('id',r.id,'status',coalesce(i.situacao,'recebido')) from public.vn_inv_recepcao_homolog r join public.vn_inv_planilhas_homolog p on p.sheet_id=r.sheet_id left join public.vn_inventarios_homologacao i on i.id=r.inventario_id where p.sheet_id=p_sheet and p.token_hash=p_hash and p.ativa and r.id=p_id
$$;
revoke all on function public.vn_inv_status_homolog(text,text,uuid) from public,anon,authenticated;
grant execute on function public.vn_inv_status_homolog(text,text,uuid) to service_role;