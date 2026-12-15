CREATE OR REPLACE FUNCTION public.vn_inventarios_homolog_atualizar()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare origem jsonb; 
begin
 if old.situacao='finalizado' then raise exception 'Inventário finalizado não pode ser alterado'; end if;
 if new.responsavel<>old.responsavel or new.id<>old.id or new.criado_em<>old.criado_em or new.centro<>old.centro then raise exception 'Dados originais imutáveis'; end if;
 select r.identificacao into origem from public.vn_inv_recepcao_homolog r where r.inventario_id=old.id;
 if found then
  if new.produtos is distinct from old.produtos or (new.identificacao->'date') is distinct from (origem->'date') or (new.identificacao->'extraction') is distinct from (origem->'extraction') or (new.identificacao->'start') is distinct from (origem->'start') or (new.identificacao->'end') is distinct from (origem->'end') then raise exception 'Dados recebidos da loja são imutáveis'; end if;
 elsif new.produtos is distinct from old.produtos then
  -- Para registros manuais não auditados, somente os campos de entrada são editáveis.
  if jsonb_array_length(new.produtos) <> jsonb_array_length(old.produtos)
     or exists(select 1 from jsonb_array_elements(old.produtos) p where p->>'firstCount' is not null)
     or exists(select 1 from jsonb_array_elements(old.produtos) with ordinality o(p,n) join jsonb_array_elements(new.produtos) with ordinality x(p,n) on x.n=o.n where (x.p-'count'-'validity') is distinct from (o.p-'count'-'validity') or (x.p->>'count' is not null and ((x.p->>'count')::numeric<0 or jsonb_typeof(x.p->'count')<>'number'))) then raise exception 'Dados originais imutáveis'; end if;
 end if;
 if new.vendas is distinct from old.vendas or (new.identificacao->'date') is distinct from (old.identificacao->'date') or (new.identificacao->'extraction') is distinct from (old.identificacao->'extraction') or (new.identificacao->'start') is distinct from (old.identificacao->'start') or (new.identificacao->'end') is distinct from (old.identificacao->'end') then new.identificacao:=new.identificacao-'conferencia_vendas'; end if;
 if new.situacao='finalizado' then
 if coalesce(btrim(new.identificacao->>'parecer_controladoria'),'')='' then raise exception 'Parecer obrigatório'; end if;
 if new.identificacao->'conferencia_vendas'->>'confirmado_por' is distinct from new.responsavel::text or new.identificacao->'conferencia_vendas'->>'quantidade' is distinct from jsonb_array_length(new.vendas)::text then raise exception 'Conferência SAP obrigatória'; end if;
 if exists(select 1 from jsonb_array_elements(new.produtos) p where p->>'firstCount' is null or p->>'count' is null or ( (p->>'firstCount')::numeric<>(p->>'stock')::numeric and p->>'recount' is null) or (coalesce((p->>'recount')::numeric,(p->>'count')::numeric)>(p->>'stock')::numeric and coalesce(btrim(p->>'validity'),'')='') or (coalesce((p->>'recount')::numeric,(p->>'count')::numeric)<>(p->>'stock')::numeric and coalesce(btrim(new.identificacao->'justificativas_produtos'->>(p->>'id')),'')='')) then raise exception 'Existem pendências nos produtos'; end if;
 new.finalizado_em=now();
 else new.finalizado_em=null; end if;
 new.atualizado_em=now(); new.versao=old.versao+1; return new;
end; $function$
;
