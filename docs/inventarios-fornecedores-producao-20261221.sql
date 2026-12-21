SET LOCAL search_path = public, extensions, pg_catalog;

SET LOCAL check_function_bodies = off;

CREATE TABLE public.vn_inv_planilhas_producao ("sheet_id" text NOT NULL,
"centro" text NOT NULL,
"token_hash" text NOT NULL,
"ativa" boolean DEFAULT true NOT NULL);

ALTER TABLE public.vn_inv_planilhas_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_inv_planilhas_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_inv_recepcao_producao ("id" uuid NOT NULL,
"sheet_id" text NOT NULL,
"centro" text NOT NULL,
"identificacao" jsonb NOT NULL,
"produtos" jsonb NOT NULL,
"recebido_em" timestamp with time zone DEFAULT now() NOT NULL,
"inventario_id" uuid,
"processado_por" uuid,
"excluido_em" timestamp with time zone,
"excluido_por" uuid,
"motivo_exclusao" text);

ALTER TABLE public.vn_inv_recepcao_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_inv_recepcao_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_inv_transferencias_producao ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
"inventario_id" uuid NOT NULL,
"anterior" uuid NOT NULL,
"novo" uuid NOT NULL,
"transferido_por" uuid NOT NULL,
"criado_em" timestamp with time zone DEFAULT now() NOT NULL);

ALTER TABLE public.vn_inv_transferencias_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_inv_transferencias_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_inv_config_sap_producao ("loja" text NOT NULL,
"centro_custo" text NOT NULL,
"conta_razao" text NOT NULL,
"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL);

ALTER TABLE public.vn_inv_config_sap_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_inv_config_sap_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_inv_config_sap_audit_producao ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
"loja" text NOT NULL,
"operacao" text NOT NULL,
"anterior" jsonb,
"novo" jsonb,
"autor" uuid,
"criado_em" timestamp with time zone DEFAULT now() NOT NULL);

ALTER TABLE public.vn_inv_config_sap_audit_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_inv_config_sap_audit_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_inventarios_producao ("id" uuid DEFAULT gen_random_uuid() NOT NULL,
"responsavel" uuid DEFAULT auth.uid() NOT NULL,
"centro" text NOT NULL,
"situacao" text DEFAULT 'em_andamento'::text NOT NULL,
"identificacao" jsonb DEFAULT '{}'::jsonb NOT NULL,
"produtos" jsonb NOT NULL,
"vendas" jsonb DEFAULT '[]'::jsonb NOT NULL,
"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
"finalizado_em" timestamp with time zone,
"versao" integer DEFAULT 1 NOT NULL,
"excluido_em" timestamp with time zone,
"excluido_por" uuid,
"motivo_exclusao" text);

ALTER TABLE public.vn_inventarios_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_inventarios_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_fornecedores_producao ("codigo" text NOT NULL,
"nome" text NOT NULL,
"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL);

ALTER TABLE public.vn_fornecedores_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_fornecedores_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_grupos_mercadoria_producao ("codigo" text NOT NULL,
"descricao" text NOT NULL);

ALTER TABLE public.vn_grupos_mercadoria_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_grupos_mercadoria_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_produtos_producao ("codigo" text NOT NULL,
"descricao" text NOT NULL,
"grupo_codigo" text);

ALTER TABLE public.vn_produtos_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_produtos_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_produto_eans_producao ("produto_codigo" text NOT NULL,
"ean" text NOT NULL);

ALTER TABLE public.vn_produto_eans_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_produto_eans_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_produto_fornecedores_producao ("produto_codigo" text NOT NULL,
"fornecedor_codigo" text NOT NULL);

ALTER TABLE public.vn_produto_fornecedores_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_produto_fornecedores_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.vn_fornecedores_importacoes_producao ("id" uuid DEFAULT gen_random_uuid() NOT NULL,
"arquivo" text NOT NULL,
"autor" uuid DEFAULT auth.uid() NOT NULL,
"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
"linhas" integer NOT NULL,
"resumo" jsonb DEFAULT '{}'::jsonb NOT NULL);

ALTER TABLE public.vn_fornecedores_importacoes_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.vn_fornecedores_importacoes_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE vn_privado.vn_fornecedores_stage_producao ("job" uuid NOT NULL,
"produto" text NOT NULL,
"descricao" text NOT NULL,
"fornecedor_codigo" text NOT NULL,
"fornecedor" text NOT NULL,
"grupo_codigo" text NOT NULL,
"grupo" text NOT NULL,
"ean" text);

ALTER TABLE vn_privado.vn_fornecedores_stage_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE vn_privado.vn_fornecedores_stage_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE vn_privado.vn_fornecedores_jobs_producao ("id" uuid NOT NULL,
"autor" uuid NOT NULL,
"arquivo" text NOT NULL,
"total" integer NOT NULL,
"recebidas" integer DEFAULT 0 NOT NULL,
"estado" text DEFAULT 'recebendo'::text NOT NULL,
"atualizado" timestamp with time zone DEFAULT now() NOT NULL,
"resumo" jsonb,
"erro" text);

ALTER TABLE vn_privado.vn_fornecedores_jobs_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE vn_privado.vn_fornecedores_jobs_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE vn_privado.vn_fornecedores_lotes_producao ("job" uuid NOT NULL,
"inicio" integer NOT NULL,
"hash" text NOT NULL);

ALTER TABLE vn_privado.vn_fornecedores_lotes_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE vn_privado.vn_fornecedores_lotes_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE vn_privado.vn_inv_reaberturas_producao ("inventario_id" uuid NOT NULL,
"versao_anterior" integer NOT NULL,
"reaberto_por" uuid NOT NULL,
"reaberto_em" timestamp with time zone DEFAULT now() NOT NULL,
"finalizado_anterior_em" timestamp with time zone,
"motivo" text NOT NULL,
"snapshot_anterior" jsonb NOT NULL);

ALTER TABLE vn_privado.vn_inv_reaberturas_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE vn_privado.vn_inv_reaberturas_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE vn_privado.vn_inv_classificacoes_producao ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
"inventario_id" uuid NOT NULL,
"tipo" text NOT NULL,
"registrado_em" timestamp with time zone DEFAULT now() NOT NULL,
"registrado_por" uuid,
"origem" text NOT NULL);

ALTER TABLE vn_privado.vn_inv_classificacoes_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE vn_privado.vn_inv_classificacoes_producao FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE vn_privado.vn_inv_finalizacao_efetiva_producao ("inventario_id" uuid NOT NULL,
"finalizado_tecnico_em" timestamp with time zone NOT NULL,
"data_efetiva" date NOT NULL,
"motivo" text NOT NULL,
"registrado_em" timestamp with time zone DEFAULT now() NOT NULL,
"origem" text DEFAULT 'correcao_administrativa'::text NOT NULL);

ALTER TABLE vn_privado.vn_inv_finalizacao_efetiva_producao ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE vn_privado.vn_inv_finalizacao_efetiva_producao FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.vn_fornecedores_producao ADD CONSTRAINT "vn_fornecedores_producao_codigo_check" CHECK ((btrim(codigo) <> ''::text));

ALTER TABLE public.vn_fornecedores_producao ADD CONSTRAINT "vn_fornecedores_producao_pkey" PRIMARY KEY (codigo);

ALTER TABLE public.vn_fornecedores_importacoes_producao ADD CONSTRAINT "vn_fornecedores_importacoes_producao_arquivo_check" CHECK ((btrim(arquivo) <> ''::text));

ALTER TABLE public.vn_fornecedores_importacoes_producao ADD CONSTRAINT "vn_fornecedores_importacoes_producao_linhas_check" CHECK ((linhas >= 0));

ALTER TABLE public.vn_fornecedores_importacoes_producao ADD CONSTRAINT "vn_fornecedores_importacoes_producao_resumo_check" CHECK ((jsonb_typeof(resumo) = 'object'::text));

ALTER TABLE public.vn_fornecedores_importacoes_producao ADD CONSTRAINT "vn_fornecedores_importacoes_producao_pkey" PRIMARY KEY (id);

ALTER TABLE public.vn_grupos_mercadoria_producao ADD CONSTRAINT "vn_grupos_mercadoria_producao_codigo_check" CHECK ((btrim(codigo) <> ''::text));

ALTER TABLE public.vn_grupos_mercadoria_producao ADD CONSTRAINT "vn_grupos_mercadoria_producao_pkey" PRIMARY KEY (codigo);

ALTER TABLE public.vn_inv_config_sap_audit_producao ADD CONSTRAINT "vn_inv_config_sap_audit_producao_pkey" PRIMARY KEY (id);

ALTER TABLE public.vn_inv_config_sap_producao ADD CONSTRAINT "vn_inv_config_sap_producao_centro_custo_check" CHECK ((btrim(centro_custo) <> ''::text));

ALTER TABLE public.vn_inv_config_sap_producao ADD CONSTRAINT "vn_inv_config_sap_producao_conta_razao_check" CHECK ((btrim(conta_razao) <> ''::text));

ALTER TABLE public.vn_inv_config_sap_producao ADD CONSTRAINT "vn_inv_config_sap_producao_pkey" PRIMARY KEY (loja);

ALTER TABLE public.vn_inv_planilhas_producao ADD CONSTRAINT "vn_inv_planilhas_producao_token_hash_check" CHECK ((length(token_hash) = 64));

ALTER TABLE public.vn_inv_planilhas_producao ADD CONSTRAINT "vn_inv_planilhas_producao_pkey" PRIMARY KEY (sheet_id);

ALTER TABLE public.vn_inv_recepcao_producao ADD CONSTRAINT "vn_inv_recepcao_exclusao_coerente_producao" CHECK ((((excluido_em IS NULL) AND (excluido_por IS NULL) AND (motivo_exclusao IS NULL)) OR ((excluido_em IS NOT NULL) AND (excluido_por IS NOT NULL) AND (motivo_exclusao IS NOT NULL) AND ((length(btrim(motivo_exclusao)) >= 5) AND (length(btrim(motivo_exclusao)) <= 2000)) AND (inventario_id IS NULL) AND (processado_por IS NULL))));

ALTER TABLE public.vn_inv_recepcao_producao ADD CONSTRAINT "vn_inv_recepcao_producao_identificacao_check" CHECK ((jsonb_typeof(identificacao) = 'object'::text));

ALTER TABLE public.vn_inv_recepcao_producao ADD CONSTRAINT "vn_inv_recepcao_producao_produtos_check" CHECK (((jsonb_typeof(produtos) = 'array'::text) AND ((jsonb_array_length(produtos) >= 1) AND (jsonb_array_length(produtos) <= 30000))));

ALTER TABLE public.vn_inv_recepcao_producao ADD CONSTRAINT "vn_inv_recepcao_producao_pkey" PRIMARY KEY (id);

ALTER TABLE public.vn_inv_recepcao_producao ADD CONSTRAINT "vn_inv_recepcao_producao_inventario_id_key" UNIQUE (inventario_id);

ALTER TABLE public.vn_inv_transferencias_producao ADD CONSTRAINT "vn_inv_transferencias_producao_pkey" PRIMARY KEY (id);

ALTER TABLE public.vn_inventarios_producao ADD CONSTRAINT "vn_inv_exclusao_coerente" CHECK ((((excluido_em IS NULL) AND (excluido_por IS NULL) AND (motivo_exclusao IS NULL)) OR ((excluido_em IS NOT NULL) AND (excluido_por IS NOT NULL) AND (motivo_exclusao IS NOT NULL) AND ((length(btrim(motivo_exclusao)) >= 5) AND (length(btrim(motivo_exclusao)) <= 2000)))));

ALTER TABLE public.vn_inventarios_producao ADD CONSTRAINT "vn_inventarios_producao_centro_check" CHECK (((length(centro) >= 1) AND (length(centro) <= 30)));

ALTER TABLE public.vn_inventarios_producao ADD CONSTRAINT "vn_inventarios_producao_identificacao_check" CHECK ((jsonb_typeof(identificacao) = 'object'::text));

ALTER TABLE public.vn_inventarios_producao ADD CONSTRAINT "vn_inventarios_producao_produtos_check" CHECK (((jsonb_typeof(produtos) = 'array'::text) AND ((jsonb_array_length(produtos) >= 1) AND (jsonb_array_length(produtos) <= 50000))));

ALTER TABLE public.vn_inventarios_producao ADD CONSTRAINT "vn_inventarios_producao_situacao_check" CHECK ((situacao = ANY (ARRAY['em_andamento'::text, 'finalizado'::text])));

ALTER TABLE public.vn_inventarios_producao ADD CONSTRAINT "vn_inventarios_producao_vendas_check" CHECK ((jsonb_typeof(vendas) = 'array'::text));

ALTER TABLE public.vn_inventarios_producao ADD CONSTRAINT "vn_inventarios_producao_pkey" PRIMARY KEY (id);

ALTER TABLE public.vn_produto_eans_producao ADD CONSTRAINT "vn_produto_eans_producao_ean_check" CHECK ((btrim(ean) <> ''::text));

ALTER TABLE public.vn_produto_eans_producao ADD CONSTRAINT "vn_produto_eans_producao_pkey" PRIMARY KEY (produto_codigo, ean);

ALTER TABLE public.vn_produto_fornecedores_producao ADD CONSTRAINT "vn_produto_fornecedores_producao_pkey" PRIMARY KEY (produto_codigo, fornecedor_codigo);

ALTER TABLE public.vn_produtos_producao ADD CONSTRAINT "vn_produtos_producao_codigo_check" CHECK ((btrim(codigo) <> ''::text));

ALTER TABLE public.vn_produtos_producao ADD CONSTRAINT "vn_produtos_producao_pkey" PRIMARY KEY (codigo);

ALTER TABLE vn_privado.vn_fornecedores_jobs_producao ADD CONSTRAINT "vn_fornecedores_jobs_producao_check" CHECK (((recebidas >= 0) AND (recebidas <= total)));

ALTER TABLE vn_privado.vn_fornecedores_jobs_producao ADD CONSTRAINT "vn_fornecedores_jobs_producao_estado_check" CHECK ((estado = ANY (ARRAY['recebendo'::text, 'fila'::text, 'concluido'::text, 'erro'::text])));

ALTER TABLE vn_privado.vn_fornecedores_jobs_producao ADD CONSTRAINT "vn_fornecedores_jobs_producao_total_check" CHECK (((total >= 1) AND (total <= 500000)));

ALTER TABLE vn_privado.vn_fornecedores_jobs_producao ADD CONSTRAINT "vn_fornecedores_jobs_producao_pkey" PRIMARY KEY (id);

ALTER TABLE vn_privado.vn_fornecedores_lotes_producao ADD CONSTRAINT "vn_fornecedores_lotes_producao_pkey" PRIMARY KEY (job, inicio);

ALTER TABLE vn_privado.vn_inv_classificacoes_producao ADD CONSTRAINT "vn_inv_classificacoes_producao_origem_check" CHECK ((origem = ANY (ARRAY['usuario'::text, 'solicitacao_controladoria'::text])));

ALTER TABLE vn_privado.vn_inv_classificacoes_producao ADD CONSTRAINT "vn_inv_classificacoes_producao_tipo_check" CHECK ((tipo = ANY (ARRAY['completo'::text, 'parcial'::text])));

ALTER TABLE vn_privado.vn_inv_classificacoes_producao ADD CONSTRAINT "vn_inv_classificacoes_producao_pkey" PRIMARY KEY (id);

ALTER TABLE vn_privado.vn_inv_finalizacao_efetiva_producao ADD CONSTRAINT "vn_inv_finalizacao_efetiva_producao_check" CHECK ((data_efetiva <= ((finalizado_tecnico_em AT TIME ZONE 'America/Sao_Paulo'::text))::date));

ALTER TABLE vn_privado.vn_inv_finalizacao_efetiva_producao ADD CONSTRAINT "vn_inv_finalizacao_efetiva_producao_motivo_check" CHECK (((length(btrim(motivo)) >= 5) AND (length(btrim(motivo)) <= 2000)));

ALTER TABLE vn_privado.vn_inv_finalizacao_efetiva_producao ADD CONSTRAINT "vn_inv_finalizacao_efetiva_producao_pkey" PRIMARY KEY (inventario_id, finalizado_tecnico_em);

ALTER TABLE vn_privado.vn_inv_reaberturas_producao ADD CONSTRAINT "vn_inv_reaberturas_producao_motivo_check" CHECK (((length(btrim(motivo)) >= 5) AND (length(btrim(motivo)) <= 2000)));

ALTER TABLE vn_privado.vn_inv_reaberturas_producao ADD CONSTRAINT "vn_inv_reaberturas_producao_pkey" PRIMARY KEY (inventario_id, versao_anterior);

ALTER TABLE public.vn_inv_recepcao_producao ADD CONSTRAINT "vn_inv_recepcao_producao_inventario_id_fkey" FOREIGN KEY (inventario_id) REFERENCES vn_inventarios_producao(id);

ALTER TABLE public.vn_inv_recepcao_producao ADD CONSTRAINT "vn_inv_recepcao_producao_sheet_id_fkey" FOREIGN KEY (sheet_id) REFERENCES vn_inv_planilhas_producao(sheet_id);

ALTER TABLE public.vn_inv_transferencias_producao ADD CONSTRAINT "vn_inv_transferencias_producao_inventario_id_fkey" FOREIGN KEY (inventario_id) REFERENCES vn_inventarios_producao(id);

ALTER TABLE public.vn_produto_eans_producao ADD CONSTRAINT "vn_produto_eans_producao_produto_codigo_fkey" FOREIGN KEY (produto_codigo) REFERENCES vn_produtos_producao(codigo);

ALTER TABLE public.vn_produto_fornecedores_producao ADD CONSTRAINT "vn_produto_fornecedores_producao_fornecedor_codigo_fkey" FOREIGN KEY (fornecedor_codigo) REFERENCES vn_fornecedores_producao(codigo);

ALTER TABLE public.vn_produto_fornecedores_producao ADD CONSTRAINT "vn_produto_fornecedores_producao_produto_codigo_fkey" FOREIGN KEY (produto_codigo) REFERENCES vn_produtos_producao(codigo);

ALTER TABLE public.vn_produtos_producao ADD CONSTRAINT "vn_produtos_producao_grupo_codigo_fkey" FOREIGN KEY (grupo_codigo) REFERENCES vn_grupos_mercadoria_producao(codigo);

ALTER TABLE vn_privado.vn_fornecedores_lotes_producao ADD CONSTRAINT "vn_fornecedores_lotes_producao_job_fkey" FOREIGN KEY (job) REFERENCES vn_privado.vn_fornecedores_jobs_producao(id) ON DELETE CASCADE;

ALTER TABLE vn_privado.vn_fornecedores_stage_producao ADD CONSTRAINT "vn_fornecedores_stage_producao_job_fkey" FOREIGN KEY (job) REFERENCES vn_privado.vn_fornecedores_jobs_producao(id) ON DELETE CASCADE;

ALTER TABLE vn_privado.vn_inv_classificacoes_producao ADD CONSTRAINT "vn_inv_classificacoes_producao_inventario_id_fkey" FOREIGN KEY (inventario_id) REFERENCES vn_inventarios_producao(id);

ALTER TABLE vn_privado.vn_inv_finalizacao_efetiva_producao ADD CONSTRAINT "vn_inv_finalizacao_efetiva_producao_inventario_id_fkey" FOREIGN KEY (inventario_id) REFERENCES vn_inventarios_producao(id);

ALTER TABLE vn_privado.vn_inv_reaberturas_producao ADD CONSTRAINT "vn_inv_reaberturas_producao_inventario_id_fkey" FOREIGN KEY (inventario_id) REFERENCES vn_inventarios_producao(id);

CREATE INDEX vn_inv_producao_historico ON public.vn_inventarios_producao USING btree (atualizado_em DESC);

CREATE INDEX vn_inv_producao_responsavel_atualizado ON public.vn_inventarios_producao USING btree (responsavel, atualizado_em DESC);

CREATE INDEX vn_produto_eans_ean_idx ON public.vn_produto_eans_producao USING btree (ean);

CREATE INDEX vn_produto_fornecedores_codigo_idx ON public.vn_produto_fornecedores_producao USING btree (fornecedor_codigo);

CREATE INDEX vn_produtos_grupo_idx ON public.vn_produtos_producao USING btree (grupo_codigo);

CREATE INDEX vn_forn_jobs_fila_producao ON vn_privado.vn_fornecedores_jobs_producao USING btree (estado, atualizado);

CREATE INDEX vn_forn_stage_job_producao ON vn_privado.vn_fornecedores_stage_producao USING btree (job);

CREATE INDEX vn_inv_classificacoes_producao_inv_idx ON vn_privado.vn_inv_classificacoes_producao USING btree (inventario_id, id DESC);

CREATE FUNCTION public.vn_fornecedores_consulta_producao(p_tipo text, p_busca text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$select vn_privado.vn_fornecedores_consulta_producao(p_tipo,p_busca)$function$;

REVOKE ALL ON FUNCTION public.vn_fornecedores_consulta_producao(p_tipo text, p_busca text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_fornecedores_consulta_producao(p_tipo text, p_busca text) TO authenticated;

CREATE FUNCTION public.vn_fornecedores_importar_producao(p_arquivo text, p_linhas jsonb)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select vn_privado.vn_fornecedores_importar_producao(p_arquivo,p_linhas) $function$;

REVOKE ALL ON FUNCTION public.vn_fornecedores_importar_producao(p_arquivo text, p_linhas jsonb) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_fornecedores_importar_producao(p_arquivo text, p_linhas jsonb) TO authenticated;

CREATE FUNCTION public.vn_fornecedores_lote_producao(p_acao text, p_id uuid, p_arquivo text DEFAULT NULL::text, p_total integer DEFAULT NULL::integer, p_inicio integer DEFAULT NULL::integer, p_linhas jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$select vn_privado.vn_fornecedores_lote_producao(p_acao,p_id,p_arquivo,p_total,p_inicio,p_linhas)$function$;

REVOKE ALL ON FUNCTION public.vn_fornecedores_lote_producao(p_acao text, p_id uuid, p_arquivo text, p_total integer, p_inicio integer, p_linhas jsonb) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_fornecedores_lote_producao(p_acao text, p_id uuid, p_arquivo text, p_total integer, p_inicio integer, p_linhas jsonb) TO authenticated;

CREATE FUNCTION public.vn_fornecedores_painel_producao()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$select vn_privado.vn_fornecedores_painel_producao()$function$;

REVOKE ALL ON FUNCTION public.vn_fornecedores_painel_producao() FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_fornecedores_painel_producao() TO authenticated;

CREATE FUNCTION public.vn_inv_assumir_producao(p_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.vn_inv_recepcao_producao%rowtype; novo uuid;
begin
 if auth.uid() is null then raise exception 'Sessão inválida'; end if;
 select * into r from public.vn_inv_recepcao_producao where id=p_id for update;
 if not found then raise exception 'Envio não encontrado'; end if;
 if r.excluido_em is not null then raise exception 'Este envio foi excluído da fila'; end if;
 if r.inventario_id is not null then if not exists(select 1 from public.vn_inventarios_producao where id=r.inventario_id and excluido_em is null) then raise exception 'Inventário excluído ou indisponível';end if;return r.inventario_id; end if;
 insert into public.vn_inventarios_producao(centro,identificacao,produtos) values(r.centro,r.identificacao,r.produtos) returning id into novo;
 update public.vn_inv_recepcao_producao set inventario_id=novo,processado_por=auth.uid() where id=p_id and inventario_id is null and excluido_em is null;
 if not found then raise exception 'Envio já assumido'; end if;
 return novo;
end $function$;

REVOKE ALL ON FUNCTION public.vn_inv_assumir_producao(p_id uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_assumir_producao(p_id uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_bloquear_ajustes_pendentes_producao()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
if new.excluido_em is null and new.situacao='finalizado' and exists(select 1 from jsonb_each(coalesce(new.identificacao->'tratamentos_materiais','{}'::jsonb)) t where t.value->>'situacao'='Autorizado para ajuste SAP') then raise exception 'Existem ajustes SAP autorizados ainda não confirmados'; end if;
return new;
end;$function$;

REVOKE ALL ON FUNCTION public.vn_inv_bloquear_ajustes_pendentes_producao() FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.vn_inv_classificacao_info_producao(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare v public.vn_inventarios_producao%rowtype; m boolean; u uuid:=auth.uid(); t text;
begin
 select perfil_acesso='master' into m from public.intranet_perfis where id=u and status='ATIVO' and grupo_acesso is null and (perfil_acesso='master' or (perfil_acesso='administrador' and 'administrativo'=any(visoes)));
 if u is null or not found then raise exception 'Acesso negado';end if;
 select * into v from public.vn_inventarios_producao where id=p_id;
 if not found then raise exception 'Inventário não encontrado';end if;
 select tipo into t from vn_privado.vn_inv_classificacoes_producao where inventario_id=p_id order by id desc limit 1;
 return jsonb_build_object('tipo',coalesce(t,'nao_informado'),'pode_classificar',v.responsavel=u or m);
end;$function$;

REVOKE ALL ON FUNCTION public.vn_inv_classificacao_info_producao(p_id uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_classificacao_info_producao(p_id uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_classificar_producao(p_id uuid, p_tipo text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$select vn_privado.vn_inv_classificar_producao_impl(p_id,p_tipo);$function$;

REVOKE ALL ON FUNCTION public.vn_inv_classificar_producao(p_id uuid, p_tipo text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_classificar_producao(p_id uuid, p_tipo text) TO authenticated;

CREATE FUNCTION public.vn_inv_config_sap_audit_fn_producao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
insert into public.vn_inv_config_sap_audit_producao(loja,operacao,anterior,novo,autor) values(case when tg_op='DELETE' then old.loja else new.loja end,tg_op,case when tg_op='INSERT' then null else to_jsonb(old) end,case when tg_op='DELETE' then null else to_jsonb(new) end,auth.uid());
if tg_op='DELETE' then return old; end if; return new;
end;$function$;

REVOKE ALL ON FUNCTION public.vn_inv_config_sap_audit_fn_producao() FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.vn_inv_config_sap_historico_producao(p_loja text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m boolean;
begin
select perfil_acesso='master' into m from public.intranet_perfis where id=auth.uid() and upper(status)='ATIVO' and grupo_acesso is null and (perfil_acesso='master' or (perfil_acesso='administrador' and 'administrativo'=any(visoes)));
if not found then raise exception 'Acesso negado'; end if;
return (select coalesce(jsonb_agg(to_jsonb(x) order by x.id desc),'[]'::jsonb) from (select h.id,h.loja,h.operacao,h.anterior,h.novo,h.criado_em,case when m then coalesce(p.nome,'Sistema') when p.perfil_acesso='administrador' then coalesce(p.nome,'Usuário') else 'Registro administrativo' end as responsavel from public.vn_inv_config_sap_audit_producao h left join public.intranet_perfis p on p.id=h.autor where h.loja=p_loja and (m or p.perfil_acesso='administrador') order by h.id desc limit 100) x);
end;$function$;

REVOKE ALL ON FUNCTION public.vn_inv_config_sap_historico_producao(p_loja text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_config_sap_historico_producao(p_loja text) TO authenticated;

CREATE FUNCTION public.vn_inv_config_sap_validar_producao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin
if not exists(select 1 from public.controladoria_lojas l where upper(btrim(l.codigo::text))=new.loja) then raise exception 'Loja inexistente no cadastro central'; end if;
new.atualizado_em=now(); return new; end; $function$;

REVOKE ALL ON FUNCTION public.vn_inv_config_sap_validar_producao() FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.vn_inv_dashboard_ajustes_producao(p_dim text DEFAULT 'loja'::text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if auth.uid() is null or not vn_privado.eh_admin_intranet() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 if p_dim not in ('loja','produto','fornecedor','grupo','deposito','situacao','data','inventario','fornecedor_data') or p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
  select id,centro,produtos,identificacao,finalizado_em from public.vn_inventarios_producao
  where excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja)))
   and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), raw_fact as materialized (
  select i.id,i.centro,i.identificacao->>'date' as dia,i.finalizado_em, regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','') as material,x.prod->>'desc' as descricao,x.prod->>'dep' as deposito,
   coalesce(nullif(btrim(x.prod->>'groupName'),''),nullif(btrim(x.prod->>'group'),''),'Sem grupo') as grupo,
   coalesce(nullif(i.identificacao->'tratamentos_materiais'->regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','')->>'situacao',''),'Sem classificação') as tratamento,
   x.saldo,x.contagem,x.inicial,x.final,(x.prod->>'price')::numeric as preco,(x.prod->>'stock')::numeric as saldo_inicial,(x.prod->>'firstCount')::numeric as primeira_contagem
  from inv i cross join lateral vn_privado.vn_inv_saldos_apuracao_producao(i.produtos,i.identificacao->'analise_sap') x
 ), fact as materialized (
  select id,centro,dia,finalizado_em,material,string_agg(distinct descricao,'; ' order by descricao) as descricao,string_agg(distinct deposito,'; ' order by deposito) as deposito,
  string_agg(distinct grupo,'; ' order by grupo) as grupo,tratamento,sum(saldo) as saldo,sum(contagem) as contagem,
  sum(inicial) as inicial,round(sum(final),9) as final,
  case when count(preco)=count(*) and count(distinct preco)=1 then min(preco) else null end as preco,
  sum(saldo_inicial) as saldo_inicial,sum(primeira_contagem) as primeira_contagem
  from raw_fact where tratamento='Ajustado SAP' group by id,centro,dia,finalizado_em,material,tratamento
  having count(final)=count(*) and round(sum(final),9)<>0
 ), suppliers as materialized (
  select l.produto_codigo,string_agg(distinct f.nome,'; ' order by f.nome) as nome
  from (select distinct material from fact) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo group by l.produto_codigo
 ), filtered as materialized (
  select f.*,coalesce(s.nome,'Sem fornecedor cadastrado') as fornecedor
  from fact f left join suppliers s on s.produto_codigo=f.material
  where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.deposito,f.tratamento,s.nome)),b)>0
 ), grouped_all as materialized (
 select d.dim,d.label,count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial
 from filtered cross join lateral (values
 ('loja',centro),('produto',concat_ws(' · ',material,descricao)),('fornecedor',fornecedor),('grupo',grupo),('deposito',deposito),('situacao',tratamento),
 ('data',dia),('inventario',concat_ws(' · ',centro,dia,id::text)),('fornecedor_data',concat_ws(' · ',dia,centro,fornecedor))
 ) d(dim,label) group by d.dim,d.label
 ), grouped as (select * from grouped_all where dim=p_dim),
 ordered as (select *,row_number() over(order by valor_faltas+valor_sobras desc,divergencia_final_abs desc,label) as pos from grouped),
 ranked as (select *,
 row_number() over(partition by dim order by valor_faltas desc,faltas desc,valor_faltas_iniciais desc,linhas desc,label) as pos_loss,
 row_number() over(partition by dim order by valor_sobras desc,sobras desc,valor_sobras_iniciais desc,linhas desc,label) as pos_gain,
 row_number() over(partition by dim order by linhas desc,label) as pos_volume,
 row_number() over(partition by dim order by label desc) as pos_recent
 from grouped_all),
 totals as (
 select count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial,
 (select count(distinct l.fornecedor_codigo) from (select distinct material from filtered) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material) as fornecedores,
 count(distinct material) filter(where fornecedor='Sem fornecedor cadastrado') as materiais_sem_fornecedor
 from filtered)
 select jsonb_build_object(
 'totais',(select to_jsonb(t) from totals t),'grupos',(select count(*) from grouped),
 'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb),
 'ranking',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos<=10),'[]'::jsonb),
 'fornecedores_inventariados',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='fornecedor' and pos_volume<=12),'[]'::jsonb),
 'faltas_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='fornecedor' and pos_loss<=10),'[]'::jsonb),
 'sobras_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_gain) from ranked o where dim='fornecedor' and pos_gain<=10),'[]'::jsonb),
 'lojas',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='loja' and pos_loss<=10),'[]'::jsonb),
 'grupos_mercadoria',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='grupo' and pos_loss<=10),'[]'::jsonb),
 'produtos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='produto' and pos_loss<=10),'[]'::jsonb),
 'tratamentos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='situacao' and pos_volume<=10),'[]'::jsonb),
 'evolucao',coalesce((select jsonb_agg(to_jsonb(o) order by label) from ranked o where dim='data' and pos_recent<=30),'[]'::jsonb),
 'fornecedor_data',coalesce((select jsonb_agg(to_jsonb(o) order by label desc) from ranked o where dim='fornecedor_data' and pos_recent<=20),'[]'::jsonb)
 ) into r;
 return r;
end $function$;

REVOKE ALL ON FUNCTION public.vn_inv_dashboard_ajustes_producao(p_dim text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_dashboard_ajustes_producao(p_dim text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_dashboard_ajustes_tipo_producao(p_tipo text, p_dim text DEFAULT 'loja'::text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if p_tipo is null or p_tipo not in ('completo','parcial','nao_informado') then raise exception 'Selecione uma abrangência válida';end if;
 if auth.uid() is null or not vn_privado.eh_admin_intranet() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 if p_dim not in ('loja','produto','fornecedor','grupo','deposito','situacao','data','inventario','fornecedor_data') or p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
  select id,centro,produtos,identificacao,finalizado_em from public.vn_inventarios_producao
  where coalesce((select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=vn_inventarios_producao.id order by t.id desc limit 1),'nao_informado')=p_tipo and excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja)))
   and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), raw_fact as materialized (
  select i.id,i.centro,i.identificacao->>'date' as dia,i.finalizado_em, regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','') as material,x.prod->>'desc' as descricao,x.prod->>'dep' as deposito,
   coalesce(nullif(btrim(x.prod->>'groupName'),''),nullif(btrim(x.prod->>'group'),''),'Sem grupo') as grupo,
   coalesce(nullif(i.identificacao->'tratamentos_materiais'->regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','')->>'situacao',''),'Sem classificação') as tratamento,
   x.saldo,x.contagem,x.inicial,x.final,(x.prod->>'price')::numeric as preco,(x.prod->>'stock')::numeric as saldo_inicial,(x.prod->>'firstCount')::numeric as primeira_contagem
  from inv i cross join lateral vn_privado.vn_inv_saldos_apuracao_producao(i.produtos,i.identificacao->'analise_sap') x
 ), fact as materialized (
  select id,centro,dia,finalizado_em,material,string_agg(distinct descricao,'; ' order by descricao) as descricao,string_agg(distinct deposito,'; ' order by deposito) as deposito,
  string_agg(distinct grupo,'; ' order by grupo) as grupo,tratamento,sum(saldo) as saldo,sum(contagem) as contagem,
  sum(inicial) as inicial,round(sum(final),9) as final,
  case when count(preco)=count(*) and count(distinct preco)=1 then min(preco) else null end as preco,
  sum(saldo_inicial) as saldo_inicial,sum(primeira_contagem) as primeira_contagem
  from raw_fact where tratamento='Ajustado SAP' group by id,centro,dia,finalizado_em,material,tratamento
  having count(final)=count(*) and round(sum(final),9)<>0
 ), suppliers as materialized (
  select l.produto_codigo,string_agg(distinct f.nome,'; ' order by f.nome) as nome
  from (select distinct material from fact) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo group by l.produto_codigo
 ), filtered as materialized (
  select f.*,coalesce(s.nome,'Sem fornecedor cadastrado') as fornecedor
  from fact f left join suppliers s on s.produto_codigo=f.material
  where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.deposito,f.tratamento,s.nome)),b)>0
 ), grouped_all as materialized (
 select d.dim,d.label,count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial
 from filtered cross join lateral (values
 ('loja',centro),('produto',concat_ws(' · ',material,descricao)),('fornecedor',fornecedor),('grupo',grupo),('deposito',deposito),('situacao',tratamento),
 ('data',dia),('inventario',concat_ws(' · ',centro,dia,id::text)),('fornecedor_data',concat_ws(' · ',dia,centro,fornecedor))
 ) d(dim,label) group by d.dim,d.label
 ), grouped as (select * from grouped_all where dim=p_dim),
 ordered as (select *,row_number() over(order by valor_faltas+valor_sobras desc,divergencia_final_abs desc,label) as pos from grouped),
 ranked as (select *,
 row_number() over(partition by dim order by valor_faltas desc,faltas desc,valor_faltas_iniciais desc,linhas desc,label) as pos_loss,
 row_number() over(partition by dim order by valor_sobras desc,sobras desc,valor_sobras_iniciais desc,linhas desc,label) as pos_gain,
 row_number() over(partition by dim order by linhas desc,label) as pos_volume,
 row_number() over(partition by dim order by label desc) as pos_recent
 from grouped_all),
 totals as (
 select count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial,
 (select count(distinct l.fornecedor_codigo) from (select distinct material from filtered) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material) as fornecedores,
 count(distinct material) filter(where fornecedor='Sem fornecedor cadastrado') as materiais_sem_fornecedor
 from filtered)
 select jsonb_build_object(
 'totais',(select to_jsonb(t) from totals t),'grupos',(select count(*) from grouped),
 'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb),
 'ranking',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos<=10),'[]'::jsonb),
 'fornecedores_inventariados',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='fornecedor' and pos_volume<=12),'[]'::jsonb),
 'faltas_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='fornecedor' and pos_loss<=10),'[]'::jsonb),
 'sobras_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_gain) from ranked o where dim='fornecedor' and pos_gain<=10),'[]'::jsonb),
 'lojas',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='loja' and pos_loss<=10),'[]'::jsonb),
 'grupos_mercadoria',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='grupo' and pos_loss<=10),'[]'::jsonb),
 'produtos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='produto' and pos_loss<=10),'[]'::jsonb),
 'tratamentos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='situacao' and pos_volume<=10),'[]'::jsonb),
 'evolucao',coalesce((select jsonb_agg(to_jsonb(o) order by label) from ranked o where dim='data' and pos_recent<=30),'[]'::jsonb),
 'fornecedor_data',coalesce((select jsonb_agg(to_jsonb(o) order by label desc) from ranked o where dim='fornecedor_data' and pos_recent<=20),'[]'::jsonb)
 ) into r;
 return r;
end $function$;

REVOKE ALL ON FUNCTION public.vn_inv_dashboard_ajustes_tipo_producao(p_tipo text, p_dim text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_dashboard_ajustes_tipo_producao(p_tipo text, p_dim text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_dashboard_fornecedores_producao(p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if auth.uid() is null or not vn_privado.eh_admin_intranet() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado';end if;
 if p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
 select i.id,i.centro,i.produtos,i.identificacao->>'date' as dia,coalesce(c.data_efetiva,(i.finalizado_em at time zone 'America/Sao_Paulo')::date) as finalizado_data,coalesce(e.tipo,'nao_informado') as tipo from public.vn_inventarios_producao i left join vn_privado.vn_inv_finalizacao_efetiva_producao c on c.inventario_id=i.id and c.finalizado_tecnico_em=i.finalizado_em left join lateral (select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=i.id order by t.id desc limit 1) e on true where excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja))) and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fatos as materialized (
 select i.id,i.centro,i.dia,i.finalizado_data,i.tipo,regexp_replace(btrim(p->>'material'),'^0+(?=[0-9])','') as material,p->>'desc' as descricao,p->>'groupName' as grupo,p->>'group' as codgrupo,p->>'dep' as deposito
 from inv i cross join lateral jsonb_array_elements(i.produtos) p
 ), vinculos as materialized (
 select distinct l.produto_codigo,f.codigo,f.nome from (select distinct material from fatos) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo
 ), filtrados as materialized (
 select distinct f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material,l.codigo,l.nome
 from fatos f left join vinculos l on l.produto_codigo=f.material
 where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.codgrupo,f.deposito,l.codigo,coalesce(l.nome,'Sem fornecedor cadastrado'))),b)>0
 ), agrupados as (
 select codigo,coalesce(nome,'Sem fornecedor cadastrado') as label,count(distinct id) as inventarios,count(distinct centro) as lojas,count(distinct material) as materiais,count(*) as registros,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_data) as ultima_finalizacao,count(distinct id) filter(where tipo='completo') as completos,count(distinct id) filter(where tipo='parcial') as parciais,count(distinct id) filter(where tipo='nao_informado') as nao_informados,max(dia) filter(where tipo='completo') as ultimo_completo from filtrados group by codigo,nome
 ), ordenados as (
 select *,row_number() over(order by codigo is null,lower(label),codigo) as pos from agrupados
 ), totais as (
 select count(distinct codigo) as fornecedores,count(distinct id) as inventarios,count(distinct centro) as lojas,count(distinct material) as materiais,count(distinct (id,material)) as registros,count(distinct material) filter(where codigo is null) as materiais_sem_fornecedor,min(dia) as primeira_data,max(dia) as ultima_data from filtrados
 )
 select jsonb_build_object('totais',(select to_jsonb(t) from totais t),'grupos',(select count(*) from agrupados),'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordenados o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb)) into r;
 return r;
end;$function$;

REVOKE ALL ON FUNCTION public.vn_inv_dashboard_fornecedores_producao(p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_dashboard_fornecedores_producao(p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_dashboard_fornecedores_tipo_producao(p_tipo text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if p_tipo is null or p_tipo not in ('completo','parcial','nao_informado') then raise exception 'Selecione uma abrangência válida';end if;
 if auth.uid() is null or not vn_privado.eh_admin_intranet() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado';end if;
 if p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
 select i.id,i.centro,i.produtos,i.identificacao->>'date' as dia,coalesce(c.data_efetiva,(i.finalizado_em at time zone 'America/Sao_Paulo')::date) as finalizado_data,coalesce(e.tipo,'nao_informado') as tipo from public.vn_inventarios_producao i left join vn_privado.vn_inv_finalizacao_efetiva_producao c on c.inventario_id=i.id and c.finalizado_tecnico_em=i.finalizado_em left join lateral (select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=i.id order by t.id desc limit 1) e on true where coalesce(e.tipo,'nao_informado')=p_tipo and excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja))) and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fatos as materialized (
 select i.id,i.centro,i.dia,i.finalizado_data,i.tipo,regexp_replace(btrim(p->>'material'),'^0+(?=[0-9])','') as material,p->>'desc' as descricao,p->>'groupName' as grupo,p->>'group' as codgrupo,p->>'dep' as deposito
 from inv i cross join lateral jsonb_array_elements(i.produtos) p
 ), vinculos as materialized (
 select distinct l.produto_codigo,f.codigo,f.nome from (select distinct material from fatos) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo
 ), filtrados as materialized (
 select distinct f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material,l.codigo,l.nome
 from fatos f left join vinculos l on l.produto_codigo=f.material
 where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.codgrupo,f.deposito,l.codigo,coalesce(l.nome,'Sem fornecedor cadastrado'))),b)>0
 ), agrupados as (
 select codigo,coalesce(nome,'Sem fornecedor cadastrado') as label,count(distinct id) as inventarios,count(distinct centro) as lojas,count(distinct material) as materiais,count(*) as registros,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_data) as ultima_finalizacao,count(distinct id) filter(where tipo='completo') as completos,count(distinct id) filter(where tipo='parcial') as parciais,count(distinct id) filter(where tipo='nao_informado') as nao_informados,max(dia) filter(where tipo='completo') as ultimo_completo from filtrados group by codigo,nome
 ), ordenados as (
 select *,row_number() over(order by codigo is null,lower(label),codigo) as pos from agrupados
 ), totais as (
 select count(distinct codigo) as fornecedores,count(distinct id) as inventarios,count(distinct centro) as lojas,count(distinct material) as materiais,count(distinct (id,material)) as registros,count(distinct material) filter(where codigo is null) as materiais_sem_fornecedor,min(dia) as primeira_data,max(dia) as ultima_data from filtrados
 )
 select jsonb_build_object('totais',(select to_jsonb(t) from totais t),'grupos',(select count(*) from agrupados),'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordenados o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb)) into r;
 return r;
end;$function$;

REVOKE ALL ON FUNCTION public.vn_inv_dashboard_fornecedores_tipo_producao(p_tipo text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_dashboard_fornecedores_tipo_producao(p_tipo text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_dashboard_producao(p_dim text DEFAULT 'loja'::text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if auth.uid() is null or not vn_privado.eh_admin_intranet() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 if p_dim not in ('loja','produto','fornecedor','grupo','deposito','situacao','data','inventario','fornecedor_data') or p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
  select id,centro,produtos,identificacao,finalizado_em from public.vn_inventarios_producao
  where excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja)))
   and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fact as materialized (
  select i.id,i.centro,i.identificacao->>'date' as dia,i.finalizado_em, x.prod->>'material' as material,x.prod->>'desc' as descricao,x.prod->>'dep' as deposito,
   coalesce(nullif(btrim(x.prod->>'groupName'),''),nullif(btrim(x.prod->>'group'),''),'Sem grupo') as grupo,
   coalesce(nullif(i.identificacao->'tratamentos_materiais'->regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','')->>'situacao',''),'Sem classificação') as tratamento,
   x.saldo,x.contagem,x.inicial,x.final,(x.prod->>'price')::numeric as preco,(x.prod->>'stock')::numeric as saldo_inicial,(x.prod->>'firstCount')::numeric as primeira_contagem
  from inv i cross join lateral vn_privado.vn_inv_saldos_apuracao_producao(i.produtos,i.identificacao->'analise_sap') x
 ), suppliers as materialized (
  select l.produto_codigo,string_agg(distinct f.nome,'; ' order by f.nome) as nome
  from (select distinct material from fact) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo group by l.produto_codigo
 ), filtered as materialized (
  select f.*,coalesce(s.nome,'Sem fornecedor cadastrado') as fornecedor
  from fact f left join suppliers s on s.produto_codigo=f.material
  where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.deposito,f.tratamento,s.nome)),b)>0
 ), grouped_all as materialized (
 select d.dim,d.label,count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial
 from filtered cross join lateral (values
 ('loja',centro),('produto',concat_ws(' · ',material,descricao)),('fornecedor',fornecedor),('grupo',grupo),('deposito',deposito),('situacao',tratamento),
 ('data',dia),('inventario',concat_ws(' · ',centro,dia,id::text)),('fornecedor_data',concat_ws(' · ',dia,centro,fornecedor))
 ) d(dim,label) group by d.dim,d.label
 ), grouped as (select * from grouped_all where dim=p_dim),
 ordered as (select *,row_number() over(order by valor_faltas+valor_sobras desc,divergencia_final_abs desc,label) as pos from grouped),
 ranked as (select *,
 row_number() over(partition by dim order by valor_faltas desc,faltas desc,valor_faltas_iniciais desc,linhas desc,label) as pos_loss,
 row_number() over(partition by dim order by valor_sobras desc,sobras desc,valor_sobras_iniciais desc,linhas desc,label) as pos_gain,
 row_number() over(partition by dim order by linhas desc,label) as pos_volume,
 row_number() over(partition by dim order by label desc) as pos_recent
 from grouped_all),
 totals as (
 select count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial,
 (select count(distinct l.fornecedor_codigo) from (select distinct material from filtered) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material) as fornecedores,
 count(distinct material) filter(where fornecedor='Sem fornecedor cadastrado') as materiais_sem_fornecedor
 from filtered)
 select jsonb_build_object(
 'totais',(select to_jsonb(t) from totals t),'grupos',(select count(*) from grouped),
 'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb),
 'ranking',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos<=10),'[]'::jsonb),
 'fornecedores_inventariados',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='fornecedor' and pos_volume<=12),'[]'::jsonb),
 'faltas_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='fornecedor' and pos_loss<=10),'[]'::jsonb),
 'sobras_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_gain) from ranked o where dim='fornecedor' and pos_gain<=10),'[]'::jsonb),
 'lojas',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='loja' and pos_loss<=10),'[]'::jsonb),
 'grupos_mercadoria',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='grupo' and pos_loss<=10),'[]'::jsonb),
 'produtos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='produto' and pos_loss<=10),'[]'::jsonb),
 'tratamentos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='situacao' and pos_volume<=10),'[]'::jsonb),
 'evolucao',coalesce((select jsonb_agg(to_jsonb(o) order by label) from ranked o where dim='data' and pos_recent<=30),'[]'::jsonb),
 'fornecedor_data',coalesce((select jsonb_agg(to_jsonb(o) order by label desc) from ranked o where dim='fornecedor_data' and pos_recent<=20),'[]'::jsonb)
 ) into r;
 return r;
end $function$;

REVOKE ALL ON FUNCTION public.vn_inv_dashboard_producao(p_dim text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_dashboard_producao(p_dim text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_dashboard_produtos_fornecedor_producao(p_fornecedor text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if auth.uid() is null or not vn_privado.eh_admin_intranet() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado';end if;
 if p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
 select i.id,i.centro,i.produtos,i.identificacao->>'date' as dia,coalesce(c.data_efetiva,(i.finalizado_em at time zone 'America/Sao_Paulo')::date) as finalizado_data,coalesce(e.tipo,'nao_informado') as tipo from public.vn_inventarios_producao i left join vn_privado.vn_inv_finalizacao_efetiva_producao c on c.inventario_id=i.id and c.finalizado_tecnico_em=i.finalizado_em left join lateral (select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=i.id order by t.id desc limit 1)e on true
 where excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja))) and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fatos as materialized (
 select i.id,i.centro,i.dia,i.finalizado_data,i.tipo,regexp_replace(btrim(p->>'material'),'^0+(?=[0-9])','') as material,p->>'desc' as descricao,p->>'groupName' as grupo,p->>'group' as codgrupo,p->>'dep' as deposito from inv i cross join lateral jsonb_array_elements(i.produtos) p
 ), vinculos as materialized (
 select distinct l.produto_codigo,f.codigo,f.nome from (select distinct material from fatos) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo
 ), registros as (
 select f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material,string_agg(distinct f.descricao,'; ' order by f.descricao) as descricao
 from fatos f left join vinculos l on l.produto_codigo=f.material where l.codigo is not distinct from p_fornecedor and (b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.codgrupo,f.deposito,l.codigo,coalesce(l.nome,'Sem fornecedor cadastrado'))),b)>0)
 group by f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material
 ), ordenados as (select *,row_number() over(order by dia desc,centro,material,id) as pos from registros)
 select jsonb_build_object('total',(select count(*) from registros),'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordenados o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb)) into r;
 return r;
end;$function$;

REVOKE ALL ON FUNCTION public.vn_inv_dashboard_produtos_fornecedor_producao(p_fornecedor text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_dashboard_produtos_fornecedor_producao(p_fornecedor text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_dashboard_produtos_fornecedor_tipo_producao(p_tipo text, p_fornecedor text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if p_tipo is null or p_tipo not in ('completo','parcial','nao_informado') then raise exception 'Selecione uma abrangência válida';end if;
 if auth.uid() is null or not vn_privado.eh_admin_intranet() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado';end if;
 if p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
 select i.id,i.centro,i.produtos,i.identificacao->>'date' as dia,coalesce(c.data_efetiva,(i.finalizado_em at time zone 'America/Sao_Paulo')::date) as finalizado_data,coalesce(e.tipo,'nao_informado') as tipo from public.vn_inventarios_producao i left join vn_privado.vn_inv_finalizacao_efetiva_producao c on c.inventario_id=i.id and c.finalizado_tecnico_em=i.finalizado_em left join lateral (select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=i.id order by t.id desc limit 1)e on true
 where coalesce(e.tipo,'nao_informado')=p_tipo and excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja))) and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fatos as materialized (
 select i.id,i.centro,i.dia,i.finalizado_data,i.tipo,regexp_replace(btrim(p->>'material'),'^0+(?=[0-9])','') as material,p->>'desc' as descricao,p->>'groupName' as grupo,p->>'group' as codgrupo,p->>'dep' as deposito from inv i cross join lateral jsonb_array_elements(i.produtos) p
 ), vinculos as materialized (
 select distinct l.produto_codigo,f.codigo,f.nome from (select distinct material from fatos) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo
 ), registros as (
 select f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material,string_agg(distinct f.descricao,'; ' order by f.descricao) as descricao
 from fatos f left join vinculos l on l.produto_codigo=f.material where l.codigo is not distinct from p_fornecedor and (b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.codgrupo,f.deposito,l.codigo,coalesce(l.nome,'Sem fornecedor cadastrado'))),b)>0)
 group by f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material
 ), ordenados as (select *,row_number() over(order by dia desc,centro,material,id) as pos from registros)
 select jsonb_build_object('total',(select count(*) from registros),'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordenados o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb)) into r;
 return r;
end;$function$;

REVOKE ALL ON FUNCTION public.vn_inv_dashboard_produtos_fornecedor_tipo_producao(p_tipo text, p_fornecedor text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_dashboard_produtos_fornecedor_tipo_producao(p_tipo text, p_fornecedor text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_dashboard_tipo_producao(p_tipo text, p_dim text DEFAULT 'loja'::text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if p_tipo is null or p_tipo not in ('completo','parcial','nao_informado') then raise exception 'Selecione uma abrangência válida';end if;
 if auth.uid() is null or not vn_privado.eh_admin_intranet() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 if p_dim not in ('loja','produto','fornecedor','grupo','deposito','situacao','data','inventario','fornecedor_data') or p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
  select id,centro,produtos,identificacao,finalizado_em from public.vn_inventarios_producao
  where coalesce((select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=vn_inventarios_producao.id order by t.id desc limit 1),'nao_informado')=p_tipo and excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja)))
   and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fact as materialized (
  select i.id,i.centro,i.identificacao->>'date' as dia,i.finalizado_em, x.prod->>'material' as material,x.prod->>'desc' as descricao,x.prod->>'dep' as deposito,
   coalesce(nullif(btrim(x.prod->>'groupName'),''),nullif(btrim(x.prod->>'group'),''),'Sem grupo') as grupo,
   coalesce(nullif(i.identificacao->'tratamentos_materiais'->regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','')->>'situacao',''),'Sem classificação') as tratamento,
   x.saldo,x.contagem,x.inicial,x.final,(x.prod->>'price')::numeric as preco,(x.prod->>'stock')::numeric as saldo_inicial,(x.prod->>'firstCount')::numeric as primeira_contagem
  from inv i cross join lateral vn_privado.vn_inv_saldos_apuracao_producao(i.produtos,i.identificacao->'analise_sap') x
 ), suppliers as materialized (
  select l.produto_codigo,string_agg(distinct f.nome,'; ' order by f.nome) as nome
  from (select distinct material from fact) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo group by l.produto_codigo
 ), filtered as materialized (
  select f.*,coalesce(s.nome,'Sem fornecedor cadastrado') as fornecedor
  from fact f left join suppliers s on s.produto_codigo=f.material
  where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.deposito,f.tratamento,s.nome)),b)>0
 ), grouped_all as materialized (
 select d.dim,d.label,count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial
 from filtered cross join lateral (values
 ('loja',centro),('produto',concat_ws(' · ',material,descricao)),('fornecedor',fornecedor),('grupo',grupo),('deposito',deposito),('situacao',tratamento),
 ('data',dia),('inventario',concat_ws(' · ',centro,dia,id::text)),('fornecedor_data',concat_ws(' · ',dia,centro,fornecedor))
 ) d(dim,label) group by d.dim,d.label
 ), grouped as (select * from grouped_all where dim=p_dim),
 ordered as (select *,row_number() over(order by valor_faltas+valor_sobras desc,divergencia_final_abs desc,label) as pos from grouped),
 ranked as (select *,
 row_number() over(partition by dim order by valor_faltas desc,faltas desc,valor_faltas_iniciais desc,linhas desc,label) as pos_loss,
 row_number() over(partition by dim order by valor_sobras desc,sobras desc,valor_sobras_iniciais desc,linhas desc,label) as pos_gain,
 row_number() over(partition by dim order by linhas desc,label) as pos_volume,
 row_number() over(partition by dim order by label desc) as pos_recent
 from grouped_all),
 totals as (
 select count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial,
 (select count(distinct l.fornecedor_codigo) from (select distinct material from filtered) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material) as fornecedores,
 count(distinct material) filter(where fornecedor='Sem fornecedor cadastrado') as materiais_sem_fornecedor
 from filtered)
 select jsonb_build_object(
 'totais',(select to_jsonb(t) from totals t),'grupos',(select count(*) from grouped),
 'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb),
 'ranking',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos<=10),'[]'::jsonb),
 'fornecedores_inventariados',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='fornecedor' and pos_volume<=12),'[]'::jsonb),
 'faltas_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='fornecedor' and pos_loss<=10),'[]'::jsonb),
 'sobras_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_gain) from ranked o where dim='fornecedor' and pos_gain<=10),'[]'::jsonb),
 'lojas',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='loja' and pos_loss<=10),'[]'::jsonb),
 'grupos_mercadoria',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='grupo' and pos_loss<=10),'[]'::jsonb),
 'produtos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='produto' and pos_loss<=10),'[]'::jsonb),
 'tratamentos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='situacao' and pos_volume<=10),'[]'::jsonb),
 'evolucao',coalesce((select jsonb_agg(to_jsonb(o) order by label) from ranked o where dim='data' and pos_recent<=30),'[]'::jsonb),
 'fornecedor_data',coalesce((select jsonb_agg(to_jsonb(o) order by label desc) from ranked o where dim='fornecedor_data' and pos_recent<=20),'[]'::jsonb)
 ) into r;
 return r;
end $function$;

REVOKE ALL ON FUNCTION public.vn_inv_dashboard_tipo_producao(p_tipo text, p_dim text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_dashboard_tipo_producao(p_tipo text, p_dim text, p_loja text, p_de date, p_ate date, p_busca text, p_pagina integer, p_inventario uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_excluir_envio_producao(p_id uuid, p_motivo text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$select vn_privado.vn_inv_excluir_envio_producao_impl(p_id,p_motivo);$function$;

REVOKE ALL ON FUNCTION public.vn_inv_excluir_envio_producao(p_id uuid, p_motivo text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_excluir_envio_producao(p_id uuid, p_motivo text) TO authenticated;

CREATE FUNCTION public.vn_inv_excluir_producao(p_id uuid, p_versao integer, p_motivo text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$select vn_privado.vn_inv_excluir_producao_impl(p_id,p_versao,p_motivo)$function$;

REVOKE ALL ON FUNCTION public.vn_inv_excluir_producao(p_id uuid, p_versao integer, p_motivo text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_excluir_producao(p_id uuid, p_versao integer, p_motivo text) TO authenticated;

CREATE FUNCTION public.vn_inv_exclusao_info_producao(p_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$select vn_privado.vn_inv_exclusao_info_producao_impl(p_id)$function$;

REVOKE ALL ON FUNCTION public.vn_inv_exclusao_info_producao(p_id uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_exclusao_info_producao(p_id uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_fornecedores_material_producao(p_materiais text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare r jsonb;
begin
 if auth.uid() is null or not vn_privado.eh_admin_intranet() then raise exception 'Acesso negado'; end if;
 if p_materiais is null or cardinality(p_materiais)>200 or exists(select 1 from unnest(p_materiais) as x(codigo) where length(codigo)>120) then raise exception 'Consulta limitada a 200 materiais'; end if;
 select coalesce(jsonb_object_agg(x.codigo,x.nomes),'{}'::jsonb) into r from (
  select l.produto_codigo as codigo,string_agg(distinct f.nome,'; ' order by f.nome) as nomes
  from (select distinct btrim(m.codigo) as codigo from unnest(p_materiais) m(codigo) where nullif(btrim(m.codigo),'') is not null) m
  join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.codigo
  join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo
  group by l.produto_codigo
 ) x;
 return r;
end $function$;

REVOKE ALL ON FUNCTION public.vn_inv_fornecedores_material_producao(p_materiais text[]) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_fornecedores_material_producao(p_materiais text[]) TO authenticated;

CREATE FUNCTION public.vn_inv_reabertura_info_producao(p_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$select vn_privado.vn_inv_reabertura_info_producao_impl(p_id);$function$;

REVOKE ALL ON FUNCTION public.vn_inv_reabertura_info_producao(p_id uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_reabertura_info_producao(p_id uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_reabrir_producao(p_id uuid, p_versao integer, p_motivo text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$select vn_privado.vn_inv_reabrir_producao_impl(p_id,p_versao,p_motivo);$function$;

REVOKE ALL ON FUNCTION public.vn_inv_reabrir_producao(p_id uuid, p_versao integer, p_motivo text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_reabrir_producao(p_id uuid, p_versao integer, p_motivo text) TO authenticated;

CREATE FUNCTION public.vn_inv_receber_producao(p_sheet text, p_hash text, p_id uuid, p_meta jsonb, p_rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare cfg public.vn_inv_planilhas_producao%rowtype; r public.vn_inv_recepcao_producao%rowtype;
begin
 select * into cfg from public.vn_inv_planilhas_producao where sheet_id=p_sheet and token_hash=p_hash and ativa for update;
 if not found then raise exception 'Credencial inválida'; end if;
 select * into r from public.vn_inv_recepcao_producao where id=p_id and sheet_id=p_sheet;
 if found then
  if r.excluido_em is not null or exists(select 1 from public.vn_inventarios_producao where id=r.inventario_id and excluido_em is not null) then raise exception 'Envio excluído pela Prevenção. Gere um novo envio com outro identificador.'; end if;
  if r.identificacao<>p_meta or r.produtos<>p_rows then raise exception 'Identificador de envio já utilizado com dados diferentes'; end if;
  return jsonb_build_object('id',r.id,'status','recebido');
 end if;
 if coalesce(p_meta->>'date','') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Data do inventário inválida'; end if;
 if exists(select 1 from public.vn_inv_recepcao_producao s left join public.vn_inventarios_producao i on i.id=s.inventario_id where s.excluido_em is null and s.sheet_id=p_sheet and s.identificacao->>'date'=p_meta->>'date' and i.excluido_em is null and (i.id is null or i.situacao<>'finalizado')) then raise exception 'Existe inventário da mesma data aguardando tratamento'; end if;
 if jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows) not between 1 and 30000 or exists(select 1 from jsonb_array_elements(p_rows) v where v->>'center' is distinct from cfg.centro) then raise exception 'Produtos ou centro inválidos'; end if;
 insert into public.vn_inv_recepcao_producao(id,sheet_id,centro,identificacao,produtos) values(p_id,p_sheet,cfg.centro,p_meta,p_rows);
 return jsonb_build_object('id',p_id,'status','recebido');
end $function$;

REVOKE ALL ON FUNCTION public.vn_inv_receber_producao(p_sheet text, p_hash text, p_id uuid, p_meta jsonb, p_rows jsonb) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_receber_producao(p_sheet text, p_hash text, p_id uuid, p_meta jsonb, p_rows jsonb) TO service_role;

CREATE FUNCTION public.vn_inv_status_producao(p_sheet text, p_hash text, p_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$
 select jsonb_build_object('id',r.id,'status',case when r.excluido_em is not null or i.excluido_em is not null then 'excluido' else coalesce(i.situacao,'recebido') end) from public.vn_inv_recepcao_producao r join public.vn_inv_planilhas_producao p on p.sheet_id=r.sheet_id left join public.vn_inventarios_producao i on i.id=r.inventario_id where p.sheet_id=p_sheet and p.token_hash=p_hash and p.ativa and r.id=p_id
$function$;

REVOKE ALL ON FUNCTION public.vn_inv_status_producao(p_sheet text, p_hash text, p_id uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_status_producao(p_sheet text, p_hash text, p_id uuid) TO service_role;

CREATE FUNCTION public.vn_inv_transferencia_info_producao(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v public.vn_inventarios_producao%rowtype; u uuid:=auth.uid(); m boolean; permitido boolean;
begin
select perfil_acesso='master' into m from public.intranet_perfis where id=u and upper(status)='ATIVO' and grupo_acesso is null and (perfil_acesso='master' or (perfil_acesso='administrador' and 'administrativo'=any(visoes)));
if not found then raise exception 'Acesso negado'; end if;
select * into v from public.vn_inventarios_producao where id=p_id and excluido_em is null;
if not found then raise exception 'Inventário não encontrado'; end if;
permitido:=v.situacao='em_andamento' and (v.responsavel=u or m);
return jsonb_build_object('responsavel',(select case when perfil_acesso='master' and not m then 'Responsável restrito' else coalesce(nullif(nome,''),usuario,id::text) end from public.intranet_perfis where id=v.responsavel),'pode_transferir',permitido,'usuarios',case when permitido then (select coalesce(jsonb_agg(jsonb_build_object('id',id,'nome',coalesce(nullif(nome,''),usuario,id::text)) order by nome),'[]'::jsonb) from public.intranet_perfis where id<>v.responsavel and upper(status)='ATIVO' and grupo_acesso is null and perfil_acesso='administrador' and 'administrativo'=any(visoes)) else '[]'::jsonb end,'historico',(select coalesce(jsonb_agg(jsonb_build_object('anterior',case when a.perfil_acesso='master' and not m then 'Responsável restrito' else coalesce(a.nome,'Usuário indisponível') end,'novo',case when n.perfil_acesso='master' and not m then 'Responsável restrito' else coalesce(n.nome,'Usuário indisponível') end,'por',case when not m then 'Transferência registrada' else coalesce(p.nome,'Usuário indisponível') end,'data',t.criado_em) order by t.id desc),'[]'::jsonb) from public.vn_inv_transferencias_producao t left join public.intranet_perfis a on a.id=t.anterior left join public.intranet_perfis n on n.id=t.novo left join public.intranet_perfis p on p.id=t.transferido_por where t.inventario_id=p_id));
end; $function$;

REVOKE ALL ON FUNCTION public.vn_inv_transferencia_info_producao(p_id uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_transferencia_info_producao(p_id uuid) TO authenticated;

CREATE FUNCTION public.vn_inv_transferir_producao(p_id uuid, p_novo uuid, p_versao integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    inventario public.vn_inventarios_producao%ROWTYPE;
    usuario_atual uuid := auth.uid();
    administrador_master boolean;
BEGIN

    IF usuario_atual IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    SELECT perfil_acesso = 'master'
    INTO administrador_master
    FROM public.intranet_perfis
    WHERE id = usuario_atual
      AND upper(status) = 'ATIVO'
      AND grupo_acesso IS NULL
      AND (
          perfil_acesso = 'master'
          OR (
              perfil_acesso = 'administrador'
              AND 'administrativo' = ANY(visoes)
          )
      );

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Usuário sem permissão para transferir inventários';
    END IF;

    SELECT *
    INTO inventario
    FROM public.vn_inventarios_producao
    where id=p_id and excluido_em is null
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Inventário não encontrado';
    END IF;

    IF inventario.situacao <> 'em_andamento' THEN
        RAISE EXCEPTION 'Inventário finalizado não pode ser transferido';
    END IF;

    IF inventario.responsavel <> usuario_atual
       AND NOT administrador_master THEN
        RAISE EXCEPTION 'Somente o responsável atual ou ADM Master pode transferir';
    END IF;

    IF p_versao IS DISTINCT FROM inventario.versao THEN
        RAISE EXCEPTION 'Inventário atualizado. Recarregue a tela e tente novamente';
    END IF;

    IF EXISTS (SELECT 1 FROM public.intranet_perfis WHERE id=p_novo AND perfil_acesso='master') THEN RAISE EXCEPTION 'Destinatário não autorizado'; END IF; IF p_novo IS NULL THEN
        RAISE EXCEPTION 'Selecione o novo responsável';
    END IF;

    IF p_novo = inventario.responsavel THEN
        RAISE EXCEPTION 'O usuário selecionado já é o responsável pelo inventário';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.intranet_perfis
        WHERE id = p_novo
          AND upper(status) = 'ATIVO'
          AND grupo_acesso IS NULL
          AND (
              perfil_acesso = 'master'
              OR (
                  perfil_acesso = 'administrador'
                  AND 'administrativo' = ANY(visoes)
              )
          )
    ) THEN
        RAISE EXCEPTION 'Novo responsável sem permissão para tratar inventários';
    END IF;

    UPDATE public.vn_inventarios_producao
    SET
        responsavel = p_novo,
        identificacao = identificacao - 'conferencia_vendas'
    WHERE id = p_id;

    INSERT INTO public.vn_inv_transferencias_producao (
        inventario_id,
        anterior,
        novo,
        transferido_por
    )
    VALUES (
        p_id,
        inventario.responsavel,
        p_novo,
        usuario_atual
    );

END;
$function$;

REVOKE ALL ON FUNCTION public.vn_inv_transferir_producao(p_id uuid, p_novo uuid, p_versao integer) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.vn_inv_transferir_producao(p_id uuid, p_novo uuid, p_versao integer) TO authenticated;

CREATE FUNCTION public.vn_inventarios_producao_atualizar()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare origem jsonb; a jsonb; rec jsonb; fonte text; quantidade integer; 
begin
 if old.excluido_em is not null then raise exception 'Inventário excluído e preservado para auditoria';end if;
 if new.excluido_em is not null then
  if current_user<>'postgres' or auth.uid() is null or new.excluido_por is distinct from auth.uid() or (to_jsonb(new)-'excluido_em'-'excluido_por'-'motivo_exclusao') is distinct from (to_jsonb(old)-'excluido_em'-'excluido_por'-'motivo_exclusao') then raise exception 'Exclusão não autorizada';end if;
  new.versao=old.versao+1;new.atualizado_em=now();return new;
 end if;
 if old.situacao='finalizado' then
  if current_user='postgres' and new.situacao='em_andamento' and new.id=old.id and new.responsavel=old.responsavel and new.centro=old.centro and new.criado_em=old.criado_em
   and new.produtos is not distinct from old.produtos and new.vendas is not distinct from old.vendas and new.identificacao is not distinct from (old.identificacao-'conferencia_vendas')
   and exists(select 1 from vn_privado.vn_inv_reaberturas_producao r where r.inventario_id=old.id and r.versao_anterior=old.versao and r.reaberto_por=auth.uid()) then
    new.finalizado_em=null;new.atualizado_em=now();new.versao=old.versao+1;return new;
  end if;
  raise exception 'Inventário finalizado não pode ser alterado diretamente';
 end if;
 if (new.responsavel<>old.responsavel and current_user <> 'postgres') or new.id<>old.id or new.criado_em<>old.criado_em or new.centro<>old.centro then raise exception 'Dados originais imutáveis'; end if;
 select r.identificacao into origem from public.vn_inv_recepcao_producao r where r.inventario_id=old.id;
 if found then
  if new.produtos is distinct from old.produtos or (new.identificacao->'date') is distinct from (origem->'date') or (new.identificacao->'extraction') is distinct from (origem->'extraction') or (new.identificacao->'start') is distinct from (origem->'start') or (new.identificacao->'end') is distinct from (origem->'end') then raise exception 'Dados recebidos da loja são imutáveis'; end if;
 elsif new.produtos is distinct from old.produtos then
  -- Para registros manuais não auditados, somente os campos de entrada são editáveis.
  if jsonb_array_length(new.produtos) <> jsonb_array_length(old.produtos)
     or exists(select 1 from jsonb_array_elements(old.produtos) p where p->>'firstCount' is not null)
     or exists(select 1 from jsonb_array_elements(old.produtos) with ordinality o(p,n) join jsonb_array_elements(new.produtos) with ordinality x(p,n) on x.n=o.n where (x.p-'count'-'validity') is distinct from (o.p-'count'-'validity') or (x.p->>'count' is not null and ((x.p->>'count')::numeric<0 or jsonb_typeof(x.p->'count')<>'number'))) then raise exception 'Dados originais imutáveis'; end if;
 end if;
 if (new.identificacao->'analise_sap') is distinct from (old.identificacao->'analise_sap') or new.vendas is distinct from old.vendas or (new.identificacao->'date') is distinct from (old.identificacao->'date') or (new.identificacao->'extraction') is distinct from (old.identificacao->'extraction') or (new.identificacao->'start') is distinct from (old.identificacao->'start') or (new.identificacao->'end') is distinct from (old.identificacao->'end') then new.identificacao:=new.identificacao-'conferencia_vendas'; end if;
 if new.situacao='finalizado' then
 if coalesce(btrim(new.identificacao->>'parecer_controladoria'),'')='' then raise exception 'Parecer obrigatório'; end if;

 a:=new.identificacao->'analise_sap';
 fonte:='vendas'; quantidade:=jsonb_array_length(new.vendas);
 if jsonb_typeof(a)='object' then
  rec:=a->'recount';
  if jsonb_typeof(a->'mb51') is distinct from 'array' or jsonb_typeof(a->'mb52') is distinct from 'array' or coalesce(a->>'from','')='' or coalesce(a->>'to','')='' or coalesce(new.identificacao->>'date','')='' or not ((new.identificacao->>'date') between (a->>'from') and (a->>'to')) then raise exception 'Relatórios MB51/MB52 ou período SAP incompletos'; end if;
  if exists(select 1 from jsonb_array_elements(new.produtos) p where abs((p->>'firstCount')::numeric-(p->>'stock')::numeric)>0.00000001) then
   if jsonb_typeof(a->'fresh') is distinct from 'array' or coalesce(rec->>'date','')='' or coalesce(rec->>'extraction','')='' or coalesce(rec->>'start','')='' or coalesce(rec->>'end','')='' or not ((rec->>'date') between (a->>'from') and (a->>'to')) or (rec->>'date')<(new.identificacao->>'date') or (rec->>'date' = new.identificacao->>'date' and rec->>'extraction'<new.identificacao->>'end') or rec->>'extraction'>rec->>'start' or rec->>'start'>rec->>'end' then raise exception 'Identificação ou relatório da recontagem pendente'; end if;
  end if;
  fonte:='mb51';quantidade:=jsonb_array_length(a->'mb51');
 end if;
 if new.identificacao->'conferencia_vendas'->>'confirmado_por' is distinct from new.responsavel::text or coalesce(new.identificacao->'conferencia_vendas'->>'fonte','vendas') is distinct from fonte or new.identificacao->'conferencia_vendas'->>'quantidade' is distinct from quantidade::text then raise exception 'Conferência SAP obrigatória'; end if;
 if jsonb_array_length(new.produtos)=0 or exists(
  select 1 from vn_privado.vn_inv_saldos_apuracao_producao(new.produtos,a) x where x.prod->>'firstCount' is null or x.prod->>'count' is null or (abs(x.inicial)>0.00000001 and x.prod->>'recount' is null) or x.final is null or (x.final>0 and coalesce(btrim(x.prod->>'validity'),'')='') or (x.final<>0 and coalesce(btrim(new.identificacao->'justificativas_produtos'->>(x.prod->>'id')),'')='')) then raise exception 'Existem pendências nos produtos ou saldo SAP da recontagem'; end if;
 new.finalizado_em=now();
 else new.finalizado_em=null; end if;
 new.atualizado_em=now(); new.versao=old.versao+1; return new;
end; $function$;

REVOKE ALL ON FUNCTION public.vn_inventarios_producao_atualizar() FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION vn_privado.vn_fornecedores_consulta_producao(p_tipo text, p_busca text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb; b text:=btrim(coalesce(p_busca,''));
begin
 if auth.uid() is null or not vn_privado.eh_admin_intranet() or not exists(select 1 from public.intranet_perfis where id=auth.uid() and grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 if length(b)<2 or length(b)>120 then raise exception 'Informe de 2 a 120 caracteres'; end if;
 if p_tipo='fornecedor' then
  select coalesce(jsonb_agg(to_jsonb(x) order by x.codigo),'[]'::jsonb) into r from (
   select f.codigo,f.nome from public.vn_fornecedores_producao f where strpos(lower(f.codigo),lower(b))>0 or strpos(lower(f.nome),lower(b))>0 order by f.codigo limit 50
  ) x;
 elsif p_tipo='produto' then
  select coalesce(jsonb_agg(to_jsonb(x) order by x.codigo),'[]'::jsonb) into r from (
   select p.codigo,p.descricao,g.descricao as grupo,
   (select string_agg(z.ean,', ' order by z.ean) from (select e.ean from public.vn_produto_eans_producao e where e.produto_codigo=p.codigo order by e.ean limit 10) z) as ean,
   (select string_agg(z.nome,'; ' order by z.nome) from (select f.nome from public.vn_produto_fornecedores_producao l join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo where l.produto_codigo=p.codigo order by f.nome limit 10) z) as fornecedores
   from (select p.* from public.vn_produtos_producao p where strpos(lower(p.codigo),lower(b))>0 or strpos(lower(p.descricao),lower(b))>0 or exists(select 1 from public.vn_produto_eans_producao e where e.produto_codigo=p.codigo and e.ean=b) order by p.codigo limit 50) p
   left join public.vn_grupos_mercadoria_producao g on g.codigo=p.grupo_codigo
  ) x;
 else raise exception 'Tipo de consulta inválido'; end if;
 return r;
end $function$;

REVOKE ALL ON FUNCTION vn_privado.vn_fornecedores_consulta_producao(p_tipo text, p_busca text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_fornecedores_consulta_producao(p_tipo text, p_busca text) TO authenticated;

CREATE FUNCTION vn_privado.vn_fornecedores_importar_producao(p_arquivo text, p_linhas jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n integer; resumo jsonb; iid uuid;
begin
if auth.uid() is null or not vn_privado.eh_admin_intranet() then raise exception 'Acesso negado'; end if;
if p_arquivo is null or btrim(p_arquivo)='' or jsonb_typeof(p_linhas) is distinct from 'array' then raise exception 'Arquivo inválido'; end if;
n:=jsonb_array_length(p_linhas);
if n=0 or n>100000 then raise exception 'Quantidade de linhas inválida'; end if;
perform pg_advisory_xact_lock(72461821);
if exists(select 1 from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,fornecedor_codigo text,fornecedor text,grupo_codigo text,grupo text,ean text) where nullif(btrim(produto),'') is null or nullif(btrim(descricao),'') is null or nullif(btrim(fornecedor_codigo),'') is null or nullif(btrim(fornecedor),'') is null or nullif(btrim(grupo_codigo),'') is null or nullif(btrim(grupo),'') is null) then raise exception 'Campos obrigatórios ausentes'; end if;
if exists(select 1 from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,fornecedor_codigo text,fornecedor text,grupo_codigo text,grupo text) group by btrim(produto) having count(distinct (btrim(descricao),btrim(grupo_codigo)))>1) or exists(select 1 from jsonb_to_recordset(p_linhas) as x(fornecedor_codigo text,fornecedor text) group by btrim(fornecedor_codigo) having count(distinct btrim(fornecedor))>1) or exists(select 1 from jsonb_to_recordset(p_linhas) as x(grupo_codigo text,grupo text) group by btrim(grupo_codigo) having count(distinct btrim(grupo))>1) then raise exception 'Descrições ou grupos conflitantes para o mesmo código'; end if;
insert into public.vn_grupos_mercadoria_producao(codigo,descricao) select distinct btrim(grupo_codigo),btrim(grupo) from jsonb_to_recordset(p_linhas) as x(grupo_codigo text,grupo text) on conflict(codigo) do update set descricao=excluded.descricao;
insert into public.vn_fornecedores_producao(codigo,nome) select distinct btrim(fornecedor_codigo),btrim(fornecedor) from jsonb_to_recordset(p_linhas) as x(fornecedor_codigo text,fornecedor text) on conflict(codigo) do update set nome=excluded.nome,atualizado_em=now();
insert into public.vn_produtos_producao(codigo,descricao,grupo_codigo) select distinct btrim(produto),btrim(descricao),btrim(grupo_codigo) from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,grupo_codigo text) on conflict(codigo) do update set descricao=excluded.descricao,grupo_codigo=excluded.grupo_codigo;
insert into public.vn_produto_eans_producao(produto_codigo,ean) select distinct btrim(produto),btrim(ean) from jsonb_to_recordset(p_linhas) as x(produto text,ean text) where nullif(btrim(ean),'') is not null on conflict do nothing;
insert into public.vn_produto_fornecedores_producao(produto_codigo,fornecedor_codigo) select distinct btrim(produto),btrim(fornecedor_codigo) from jsonb_to_recordset(p_linhas) as x(produto text,fornecedor_codigo text) on conflict do nothing;
select jsonb_build_object('linhas',n,'produtos',count(distinct btrim(produto)),'fornecedores',count(distinct btrim(fornecedor_codigo))) into resumo from jsonb_to_recordset(p_linhas) as x(produto text,fornecedor_codigo text);
insert into public.vn_fornecedores_importacoes_producao(arquivo,autor,linhas,resumo) values(p_arquivo,auth.uid(),n,resumo) returning id into iid;
return resumo||jsonb_build_object('id',iid);
end $function$;

REVOKE ALL ON FUNCTION vn_privado.vn_fornecedores_importar_producao(p_arquivo text, p_linhas jsonb) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_fornecedores_importar_producao(p_arquivo text, p_linhas jsonb) TO authenticated;

CREATE FUNCTION vn_privado.vn_fornecedores_lote_producao(p_acao text, p_id uuid, p_arquivo text, p_total integer, p_inicio integer, p_linhas jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare j vn_privado.vn_fornecedores_jobs_producao%rowtype; n integer; h text;
begin
 if auth.uid() is null or not vn_privado.eh_admin_intranet() then raise exception 'Acesso negado'; end if;
 if p_id is null then raise exception 'Identificador inválido'; end if;
 if p_acao='iniciar' then
  if p_arquivo is null or btrim(p_arquivo)='' or length(p_arquivo)>512 or p_total is null or p_total not between 1 and 500000 then raise exception 'Arquivo ou quantidade inválida (limite 500.000)'; end if;
  insert into vn_privado.vn_fornecedores_jobs_producao(id,autor,arquivo,total) values(p_id,auth.uid(),p_arquivo,p_total) on conflict(id) do nothing;
 end if;
 if p_acao='status' then
  select * into j from vn_privado.vn_fornecedores_jobs_producao where id=p_id and autor=auth.uid();
 else
  select * into j from vn_privado.vn_fornecedores_jobs_producao where id=p_id and autor=auth.uid() for update;
 end if;
 if not found then raise exception 'Importação não encontrada ou expirada'; end if;
 if p_acao='iniciar' then
  if j.arquivo<>p_arquivo or j.total<>p_total then raise exception 'Identificador já utilizado'; end if;
 elsif p_acao='lote' then
  if jsonb_typeof(p_linhas) is distinct from 'array' or p_inicio is null or p_inicio<0 then raise exception 'Lote inválido'; end if;
  n:=jsonb_array_length(p_linhas); h:=md5(p_linhas::text);
  if n not between 1 and 2000 then raise exception 'Lote deve ter de 1 a 2.000 linhas'; end if;
  if exists(select 1 from vn_privado.vn_fornecedores_lotes_producao where job=p_id and inicio=p_inicio and hash=h) then
   null;
  elsif j.estado<>'recebendo' or p_inicio<>j.recebidas or p_inicio+n>j.total then raise exception 'Lote fora de sequência ou importação encerrada';
  else
   if exists(select 1 from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,fornecedor_codigo text,fornecedor text,grupo_codigo text,grupo text,ean text)
    where nullif(btrim(produto),'') is null or nullif(btrim(descricao),'') is null or nullif(btrim(fornecedor_codigo),'') is null or nullif(btrim(fornecedor),'') is null or nullif(btrim(grupo_codigo),'') is null or nullif(btrim(grupo),'') is null) then raise exception 'Campos obrigatórios ausentes no lote'; end if;
   insert into vn_privado.vn_fornecedores_stage_producao(job,produto,descricao,fornecedor_codigo,fornecedor,grupo_codigo,grupo,ean)
    select p_id,btrim(produto),btrim(descricao),btrim(fornecedor_codigo),btrim(fornecedor),btrim(grupo_codigo),btrim(grupo),nullif(btrim(ean),'')
    from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,fornecedor_codigo text,fornecedor text,grupo_codigo text,grupo text,ean text);
   insert into vn_privado.vn_fornecedores_lotes_producao values(p_id,p_inicio,h);
   update vn_privado.vn_fornecedores_jobs_producao set recebidas=recebidas+n,atualizado=now() where id=p_id returning * into j;
  end if;
 elsif p_acao='finalizar' then
  if j.estado='recebendo' then
   if j.recebidas<>j.total then raise exception 'Importação incompleta'; end if;
   update vn_privado.vn_fornecedores_jobs_producao set estado='fila',atualizado=now() where id=p_id returning * into j;
  end if;
 elsif p_acao<>'status' then raise exception 'Ação inválida'; end if;
 return jsonb_build_object('id',j.id,'estado',j.estado,'recebidas',j.recebidas,'total',j.total,'resumo',j.resumo,'erro',j.erro);
end $function$;

REVOKE ALL ON FUNCTION vn_privado.vn_fornecedores_lote_producao(p_acao text, p_id uuid, p_arquivo text, p_total integer, p_inicio integer, p_linhas jsonb) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_fornecedores_lote_producao(p_acao text, p_id uuid, p_arquivo text, p_total integer, p_inicio integer, p_linhas jsonb) TO authenticated;

CREATE FUNCTION vn_privado.vn_fornecedores_painel_producao()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t jsonb; h jsonb;
begin
 if auth.uid() is null or not vn_privado.eh_admin_intranet() or not exists(select 1 from public.intranet_perfis where id=auth.uid() and grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 select jsonb_build_object('produtos',(select count(*) from public.vn_produtos_producao),'fornecedores',(select count(*) from public.vn_fornecedores_producao),'grupos',(select count(*) from public.vn_grupos_mercadoria_producao),'eans',(select count(*) from public.vn_produto_eans_producao),'importacoes',(select count(*) from public.vn_fornecedores_importacoes_producao)) into t;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.criado_em desc,x.id desc),'[]'::jsonb) into h from (
  select i.id,i.arquivo,i.criado_em,i.linhas,i.resumo,case when p.perfil_acesso='master' and i.autor<>auth.uid() then 'Administração' else coalesce(p.nome,'Usuário indisponível') end as autor
  from public.vn_fornecedores_importacoes_producao i left join public.intranet_perfis p on p.id=i.autor order by i.criado_em desc,i.id desc limit 20
 ) x;
 return jsonb_build_object('totais',t,'historico',h);
end $function$;

REVOKE ALL ON FUNCTION vn_privado.vn_fornecedores_painel_producao() FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_fornecedores_painel_producao() TO authenticated;

CREATE FUNCTION vn_privado.vn_fornecedores_processar_producao()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare j vn_privado.vn_fornecedores_jobs_producao%rowtype; r jsonb; iid uuid; msg text;
begin
 select * into j from vn_privado.vn_fornecedores_jobs_producao where estado='fila' order by atualizado limit 1 for update skip locked;
 if not found then
  delete from vn_privado.vn_fornecedores_jobs_producao where estado='recebendo' and atualizado<now()-interval '2 days';
  delete from vn_privado.vn_fornecedores_jobs_producao where estado in ('concluido','erro') and atualizado<now()-interval '7 days';
  return;
 end if;
 begin
  if not exists(select 1 from public.intranet_perfis p join auth.users u on u.id=p.id where p.id=j.autor and p.status='ATIVO' and 'administrativo'=any(p.visoes) and coalesce(u.raw_app_meta_data->'vn_troca_obrigatoria','false'::jsonb)<>'true'::jsonb) then raise exception 'Acesso administrativo revogado'; end if;
  perform pg_advisory_xact_lock(72461821);
  if (select count(*) from vn_privado.vn_fornecedores_stage_producao where job=j.id)<>j.total then raise exception 'Importação incompleta'; end if;
  if exists(select 1 from vn_privado.vn_fornecedores_stage_producao where job=j.id group by produto having min(descricao)<>max(descricao) or min(grupo_codigo)<>max(grupo_codigo))
  or exists(select 1 from vn_privado.vn_fornecedores_stage_producao where job=j.id group by fornecedor_codigo having min(fornecedor)<>max(fornecedor))
  or exists(select 1 from vn_privado.vn_fornecedores_stage_producao where job=j.id group by grupo_codigo having min(grupo)<>max(grupo)) then raise exception 'Descrições ou grupos conflitantes para o mesmo código'; end if;
  insert into public.vn_grupos_mercadoria_producao(codigo,descricao) select distinct grupo_codigo,grupo from vn_privado.vn_fornecedores_stage_producao where job=j.id on conflict(codigo) do update set descricao=excluded.descricao;
  insert into public.vn_fornecedores_producao(codigo,nome) select distinct fornecedor_codigo,fornecedor from vn_privado.vn_fornecedores_stage_producao where job=j.id on conflict(codigo) do update set nome=excluded.nome,atualizado_em=now();
  insert into public.vn_produtos_producao(codigo,descricao,grupo_codigo) select distinct produto,descricao,grupo_codigo from vn_privado.vn_fornecedores_stage_producao where job=j.id on conflict(codigo) do update set descricao=excluded.descricao,grupo_codigo=excluded.grupo_codigo;
  insert into public.vn_produto_eans_producao(produto_codigo,ean) select distinct produto,ean from vn_privado.vn_fornecedores_stage_producao where job=j.id and ean is not null on conflict do nothing;
  insert into public.vn_produto_fornecedores_producao(produto_codigo,fornecedor_codigo) select distinct produto,fornecedor_codigo from vn_privado.vn_fornecedores_stage_producao where job=j.id on conflict do nothing;
  select jsonb_build_object('linhas',j.total,'produtos',count(distinct produto),'fornecedores',count(distinct fornecedor_codigo)) into r from vn_privado.vn_fornecedores_stage_producao where job=j.id;
  insert into public.vn_fornecedores_importacoes_producao(arquivo,autor,linhas,resumo) values(j.arquivo,j.autor,j.total,r) returning id into iid;
  update vn_privado.vn_fornecedores_jobs_producao set estado='concluido',resumo=r||jsonb_build_object('id',iid),atualizado=now() where id=j.id;
 exception when others then
  get stacked diagnostics msg=message_text;
  update vn_privado.vn_fornecedores_jobs_producao set estado='erro',erro=left(msg,500),atualizado=now() where id=j.id;
 end;
 delete from vn_privado.vn_fornecedores_stage_producao where job=j.id;
end $function$;

REVOKE ALL ON FUNCTION vn_privado.vn_fornecedores_processar_producao() FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION vn_privado.vn_inv_classificar_producao_impl(p_id uuid, p_tipo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); m boolean; v public.vn_inventarios_producao%rowtype; t text;
begin
 select perfil_acesso='master' into m from public.intranet_perfis where id=u and status='ATIVO' and grupo_acesso is null and (perfil_acesso='master' or (perfil_acesso='administrador' and 'administrativo'=any(visoes)));
 if u is null or not found then raise exception 'Acesso negado';end if;
 if p_tipo is null or p_tipo not in ('completo','parcial') then raise exception 'Selecione a abrangência do inventário';end if;
 select * into v from public.vn_inventarios_producao where id=p_id and excluido_em is null for update;
 if not found then raise exception 'Inventário não encontrado';end if;
 if v.responsavel<>u and not m then raise exception 'Somente o responsável ou ADM Master pode classificar';end if;
 select tipo into t from vn_privado.vn_inv_classificacoes_producao where inventario_id=p_id order by id desc limit 1;
 if t is distinct from p_tipo then insert into vn_privado.vn_inv_classificacoes_producao(inventario_id,tipo,registrado_por,origem) values(p_id,p_tipo,u,'usuario');end if;
end;$function$;

REVOKE ALL ON FUNCTION vn_privado.vn_inv_classificar_producao_impl(p_id uuid, p_tipo text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_inv_classificar_producao_impl(p_id uuid, p_tipo text) TO authenticated;

CREATE FUNCTION vn_privado.vn_inv_excluir_envio_producao_impl(p_id uuid, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.vn_inv_recepcao_producao%rowtype; u uuid:=auth.uid(); motivo text:=btrim(coalesce(p_motivo,''));
begin
 if u is null or not exists(select 1 from public.intranet_perfis where id=u and status='ATIVO' and grupo_acesso is null and (perfil_acesso='master' or (perfil_acesso='administrador' and 'administrativo'=any(visoes)))) then raise exception 'Acesso negado'; end if;
 if length(motivo) not between 5 and 2000 then raise exception 'Informe uma justificativa de 5 a 2.000 caracteres';end if;
 select * into r from public.vn_inv_recepcao_producao where id=p_id for update;
 if not found then raise exception 'Envio não encontrado';end if;
 if r.inventario_id is not null or r.processado_por is not null then raise exception 'Envio já assumido. O inventário em tratamento não pode ser excluído por esta opção.';end if;
 if r.excluido_em is not null then raise exception 'Este envio já foi excluído';end if;
 update public.vn_inv_recepcao_producao set excluido_em=now(),excluido_por=u,motivo_exclusao=motivo where id=r.id;
end;$function$;

REVOKE ALL ON FUNCTION vn_privado.vn_inv_excluir_envio_producao_impl(p_id uuid, p_motivo text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_inv_excluir_envio_producao_impl(p_id uuid, p_motivo text) TO authenticated;

CREATE FUNCTION vn_privado.vn_inv_excluir_producao_impl(p_id uuid, p_versao integer, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v public.vn_inventarios_producao%rowtype; u uuid:=auth.uid();m boolean;motivo text:=btrim(coalesce(p_motivo,''));
begin select perfil_acesso='master' into m from public.intranet_perfis where id=u and upper(status)='ATIVO' and grupo_acesso is null and (perfil_acesso='master' or (perfil_acesso='administrador' and 'administrativo'=any(visoes)));
 if u is null or not found then raise exception 'Acesso negado';end if;
 if length(motivo) not between 5 and 2000 then raise exception 'Informe uma justificativa de 5 a 2.000 caracteres';end if;
 select * into v from public.vn_inventarios_producao where id=p_id and excluido_em is null for update;
 if not found then raise exception 'Inventário não encontrado ou já excluído';end if;
 if v.responsavel<>u and not m then raise exception 'Somente o responsável atual ou ADM Master pode excluir';end if;
 if v.versao is distinct from p_versao then raise exception 'Inventário atualizado. Recarregue a tela e tente novamente';end if;
 update public.vn_inventarios_producao set excluido_em=now(),excluido_por=u,motivo_exclusao=motivo where id=v.id;
end;$function$;

REVOKE ALL ON FUNCTION vn_privado.vn_inv_excluir_producao_impl(p_id uuid, p_versao integer, p_motivo text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_inv_excluir_producao_impl(p_id uuid, p_versao integer, p_motivo text) TO authenticated;

CREATE FUNCTION vn_privado.vn_inv_exclusao_info_producao_impl(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid();m boolean;v public.vn_inventarios_producao%rowtype;
begin select perfil_acesso='master' into m from public.intranet_perfis where id=u and upper(status)='ATIVO' and grupo_acesso is null and (perfil_acesso='master' or (perfil_acesso='administrador' and 'administrativo'=any(visoes)));
 if u is null or not found then raise exception 'Acesso negado';end if;
 if p_id is not null then
 select * into v from public.vn_inventarios_producao where id=p_id and excluido_em is null;
 if not found then raise exception 'Inventário não encontrado';end if;
 return jsonb_build_object('pode_excluir',v.responsavel=u or m);
 end if;
 return jsonb_build_object('historico',coalesce((select jsonb_agg(to_jsonb(x) order by x.excluido_em desc) from (select i.centro,i.identificacao->>'date' as data_inventario,i.situacao,i.excluido_em,i.motivo_exclusao,coalesce(nullif(p.nome,''),'Usuário indisponível') as por from public.vn_inventarios_producao i left join public.intranet_perfis p on p.id=i.excluido_por where i.excluido_em is not null and (m or (i.responsavel=u and i.excluido_por=u)) order by i.excluido_em desc limit 50)x),'[]'::jsonb));
end;$function$;

REVOKE ALL ON FUNCTION vn_privado.vn_inv_exclusao_info_producao_impl(p_id uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_inv_exclusao_info_producao_impl(p_id uuid) TO authenticated;

CREATE FUNCTION vn_privado.vn_inv_reabertura_info_producao_impl(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v public.vn_inventarios_producao%rowtype; u uuid:=auth.uid(); m boolean;
begin
 select perfil_acesso='master' into m from public.intranet_perfis where id=u and upper(status)='ATIVO' and grupo_acesso is null and (perfil_acesso='master' or (perfil_acesso='administrador' and 'administrativo'=any(visoes)));
 if u is null or not found then raise exception 'Acesso negado';end if;
 select * into v from public.vn_inventarios_producao where id=p_id and excluido_em is null;
 if not found then raise exception 'Inventário não encontrado';end if;
 return jsonb_build_object('pode_reabrir',v.situacao='finalizado' and (v.responsavel=u or m),'historico',(select coalesce(jsonb_agg(jsonb_build_object('data',r.reaberto_em,'finalizado_em',r.finalizado_anterior_em,'motivo',r.motivo,'por',case when p.perfil_acesso='master' and not m then 'Administrador restrito' else coalesce(nullif(p.nome,''),'Usuário indisponível') end) order by r.versao_anterior desc),'[]'::jsonb) from vn_privado.vn_inv_reaberturas_producao r left join public.intranet_perfis p on p.id=r.reaberto_por where r.inventario_id=p_id));
end;$function$;

REVOKE ALL ON FUNCTION vn_privado.vn_inv_reabertura_info_producao_impl(p_id uuid) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_inv_reabertura_info_producao_impl(p_id uuid) TO authenticated;

CREATE FUNCTION vn_privado.vn_inv_reabrir_producao_impl(p_id uuid, p_versao integer, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v public.vn_inventarios_producao%rowtype; u uuid:=auth.uid(); m boolean; motivo text:=btrim(coalesce(p_motivo,''));
begin
 select perfil_acesso='master' into m from public.intranet_perfis where id=u and upper(status)='ATIVO' and grupo_acesso is null and (perfil_acesso='master' or (perfil_acesso='administrador' and 'administrativo'=any(visoes)));
 if u is null or not found then raise exception 'Acesso negado';end if;
 if length(motivo) not between 5 and 2000 then raise exception 'Informe uma justificativa de 5 a 2.000 caracteres';end if;
 select * into v from public.vn_inventarios_producao where id=p_id and excluido_em is null for update;
 if not found then raise exception 'Inventário não encontrado';end if;
 if v.responsavel<>u and not m then raise exception 'Somente o responsável atual ou ADM Master pode reabrir';end if;
 if v.situacao<>'finalizado' then raise exception 'Inventário não está finalizado';end if;
 if v.versao is distinct from p_versao then raise exception 'Inventário atualizado. Recarregue a tela e tente novamente';end if;
 insert into vn_privado.vn_inv_reaberturas_producao(inventario_id,versao_anterior,reaberto_por,finalizado_anterior_em,motivo,snapshot_anterior) values(v.id,v.versao,u,v.finalizado_em,motivo,to_jsonb(v));
 update public.vn_inventarios_producao set situacao='em_andamento',identificacao=identificacao-'conferencia_vendas' where id=v.id;
end;$function$;

REVOKE ALL ON FUNCTION vn_privado.vn_inv_reabrir_producao_impl(p_id uuid, p_versao integer, p_motivo text) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_inv_reabrir_producao_impl(p_id uuid, p_versao integer, p_motivo text) TO authenticated;

CREATE FUNCTION vn_privado.vn_inv_saldos_apuracao_producao(p_produtos jsonb, p_analise jsonb)
 RETURNS TABLE(prod jsonb, saldo numeric, contagem numeric, inicial numeric, final numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with base as (
 select p,upper(btrim(p->>'center'))||'|'||regexp_replace(btrim(p->>'material'),'^0+(?=[0-9])','')||'|'||case when length(btrim(p->>'dep'))<4 then lpad(btrim(p->>'dep'),4,'0') else btrim(p->>'dep') end as k
 from jsonb_array_elements(p_produtos) p
), b as (select *,count(*) over(partition by k) as n from base), fresh as (
 select upper(btrim(p->>'center'))||'|'||regexp_replace(btrim(p->>'material'),'^0+(?=[0-9])','')||'|'||case when length(btrim(p->>'dep'))<4 then lpad(btrim(p->>'dep'),4,'0') else btrim(p->>'dep') end as k,
 sum(nullif(p->>'stock','')::numeric) as s,count(*) filter(where p->>'stock' is null or p->>'stock'='') as invalid
 from jsonb_array_elements(case when jsonb_typeof(p_analise->'fresh')='array' then p_analise->'fresh' else '[]'::jsonb end) p group by 1
), x as (
 select b.p,case when jsonb_typeof(p_analise)='object' and abs((b.p->>'firstCount')::numeric-(b.p->>'stock')::numeric)>0.00000001
 then case when b.n=1 and f.invalid=0 then f.s else null end else (b.p->>'stock')::numeric end as s,
 coalesce((b.p->>'recount')::numeric,(b.p->>'count')::numeric) as c,
 (b.p->>'firstCount')::numeric-(b.p->>'stock')::numeric as ini from b left join fresh f on f.k=b.k
) select p,s,c,ini,round(c-s,9) from x
$function$;

REVOKE ALL ON FUNCTION vn_privado.vn_inv_saldos_apuracao_producao(p_produtos jsonb, p_analise jsonb) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION vn_privado.vn_inv_saldos_apuracao_producao(p_produtos jsonb, p_analise jsonb) TO authenticated;

CREATE FUNCTION vn_privado.vn_hist_evento_operacional_producao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ator uuid:=auth.uid(); nome text; tipo text; origem text:='INVENTARIOS-VONNY'; detalhe text; centro text; inv uuid; 
begin
 if tg_table_name='vn_inventarios_producao' then
  centro:=new.centro;inv:=new.id;
  if tg_op='INSERT' then tipo:='ADICIONAR';detalhe:='Registrou inventário';
  elsif old.excluido_em is null and new.excluido_em is not null then tipo:='EXCLUIR';detalhe:='Excluiu inventário (original preservado)';
  elsif old.situacao='em_andamento' and new.situacao='finalizado' then tipo:='EDITAR';detalhe:='Finalizou inventário';
  elsif old.situacao='finalizado' and new.situacao='em_andamento' then tipo:='EDITAR';detalhe:='Reabriu inventário';
  elsif old.responsavel is distinct from new.responsavel then tipo:='EDITAR';detalhe:='Transferiu responsabilidade do inventário';
  elsif old.identificacao is distinct from new.identificacao or old.produtos is distinct from new.produtos or old.vendas is distinct from new.vendas then
   tipo:='SALVAMENTO';
   detalhe:='Salvou alterações do inventário';
   if old.identificacao->'analise_sap' is distinct from new.identificacao->'analise_sap' then detalhe:=detalhe||' (relatórios ou análise SAP)';end if;
   if old.identificacao->'tratamentos_materiais' is distinct from new.identificacao->'tratamentos_materiais' then detalhe:=detalhe||' (tratamentos de materiais)';end if;
   if old.identificacao->'conferencia_vendas' is distinct from new.identificacao->'conferencia_vendas' then detalhe:=detalhe||' (conferência SAP)';end if;
   if old.identificacao->'parecer_controladoria' is distinct from new.identificacao->'parecer_controladoria' then detalhe:=detalhe||' (parecer da Controladoria)';end if;
   if old.produtos is distinct from new.produtos then detalhe:=detalhe||' (produtos/contagens)';end if;
  else return new;end if;
 elsif tg_table_name='vn_inv_recepcao_producao' then
  centro:=new.centro;inv:=new.inventario_id;
  if tg_op='INSERT' then tipo:='ADICIONAR';detalhe:='Recebeu envio de inventário da loja';
  elsif old.excluido_em is null and new.excluido_em is not null then tipo:='EXCLUIR';detalhe:='Excluiu envio pendente de inventário';
  elsif old.inventario_id is null and new.inventario_id is not null then tipo:='EDITAR';detalhe:='Assumiu envio de inventário da loja';
  else return new;end if;
  detalhe:=detalhe||' · Envio '||new.id::text;
 elsif tg_table_name='vn_inv_classificacoes_producao' then
  inv:=new.inventario_id;select i.centro into centro from public.vn_inventarios_producao i where i.id=inv;
  tipo:='EDITAR';detalhe:='Classificou abrangência do inventário: '||new.tipo;
 elsif tg_table_name='vn_inv_config_sap_audit_producao' then
  centro:=new.loja;tipo:=case upper(new.operacao) when 'INSERT' then 'ADICIONAR' when 'DELETE' then 'EXCLUIR' else 'EDITAR' end;
  detalhe:='Alterou configuração de ajustes SAP ('||new.operacao||')';
 elsif tg_table_name='vn_fornecedores_importacoes_producao' then
  ator:=coalesce(new.autor,ator);origem:='CONTROLADORIA-FORNECEDORES';tipo:='ADICIONAR';detalhe:='Consolidou importação de fornecedores/produtos: '||new.linhas::text||' linhas · Importação '||new.id::text;
 else raise exception 'Origem de auditoria inválida';end if;
 if ator is not null then select p.usuario into nome from public.intranet_perfis p where p.id=ator;
 else ator:='00000000-0000-0000-0000-000000000000'::uuid;nome:='SISTEMA';end if;
 if nome is null then raise exception 'Não foi possível identificar o autor da movimentação';end if;
 detalhe:=detalhe||case when centro is not null then ' · Loja '||centro else '' end||case when inv is not null then ' · Inventário '||inv::text else '' end;
 insert into vn_privado.vn_historico_geral(evento,autor,usuario,tipo,origem,detalhe) values(gen_random_uuid(),ator,nome,tipo,origem,left(detalhe,2000));
 return new;
end;$function$;

REVOKE ALL ON FUNCTION vn_privado.vn_hist_evento_operacional_producao() FROM PUBLIC,anon,authenticated,service_role;

CREATE POLICY "inv_recepcao_assumir" ON public.vn_inv_recepcao_producao AS PERMISSIVE FOR UPDATE TO authenticated USING (((excluido_em IS NULL) AND ((inventario_id IS NULL) AND (EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (p.status = 'ATIVO'::text) AND (p.grupo_acesso IS NULL) AND ((p.perfil_acesso = 'master'::text) OR ((p.perfil_acesso = 'administrador'::text) AND ('administrativo'::text = ANY (p.visoes)))))))))) WITH CHECK (((excluido_em IS NULL) AND ((processado_por = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM vn_inventarios_producao i
  WHERE ((i.id = vn_inv_recepcao_producao.inventario_id) AND (i.responsavel = ( SELECT auth.uid() AS uid)) AND (i.centro = vn_inv_recepcao_producao.centro) AND (i.situacao = 'em_andamento'::text)))))));

CREATE POLICY "inv_recepcao_leitura" ON public.vn_inv_recepcao_producao AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (p.status = 'ATIVO'::text) AND (p.grupo_acesso IS NULL) AND ((p.perfil_acesso = 'master'::text) OR ((p.perfil_acesso = 'administrador'::text) AND ('administrativo'::text = ANY (p.visoes))))))));

CREATE POLICY "config_sap_edicao" ON public.vn_inv_config_sap_producao AS PERMISSIVE FOR ALL TO authenticated USING ((EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = auth.uid()) AND (upper(p.status) = 'ATIVO'::text) AND (p.grupo_acesso IS NULL) AND ((p.perfil_acesso = 'master'::text) OR ((p.perfil_acesso = 'administrador'::text) AND ('administrativo'::text = ANY (p.visoes)))))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = auth.uid()) AND (upper(p.status) = 'ATIVO'::text) AND (p.grupo_acesso IS NULL) AND ((p.perfil_acesso = 'master'::text) OR ((p.perfil_acesso = 'administrador'::text) AND ('administrativo'::text = ANY (p.visoes))))))));

CREATE POLICY "config_sap_leitura" ON public.vn_inv_config_sap_producao AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = auth.uid()) AND (upper(p.status) = 'ATIVO'::text) AND (p.grupo_acesso IS NULL) AND ((p.perfil_acesso = 'master'::text) OR ((p.perfil_acesso = 'administrador'::text) AND ('administrativo'::text = ANY (p.visoes))))))));

CREATE POLICY "inventarios_producao_edicao" ON public.vn_inventarios_producao AS PERMISSIVE FOR UPDATE TO authenticated USING (((excluido_em IS NULL) AND ((responsavel = ( SELECT auth.uid() AS uid)) AND (situacao = 'em_andamento'::text) AND (EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (upper(p.status) = 'ATIVO'::text) AND (p.grupo_acesso IS NULL) AND ((p.perfil_acesso = 'master'::text) OR ((p.perfil_acesso = 'administrador'::text) AND ('administrativo'::text = ANY (p.visoes)))))))))) WITH CHECK (((excluido_em IS NULL) AND ((responsavel = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (upper(p.status) = 'ATIVO'::text) AND (p.grupo_acesso IS NULL) AND ((p.perfil_acesso = 'master'::text) OR ((p.perfil_acesso = 'administrador'::text) AND ('administrativo'::text = ANY (p.visoes))))))))));

CREATE POLICY "inventarios_producao_inclusao" ON public.vn_inventarios_producao AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((excluido_em IS NULL) AND ((responsavel = ( SELECT auth.uid() AS uid)) AND (situacao = 'em_andamento'::text) AND (finalizado_em IS NULL) AND (EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (upper(p.status) = 'ATIVO'::text) AND (p.grupo_acesso IS NULL) AND ((p.perfil_acesso = 'master'::text) OR ((p.perfil_acesso = 'administrador'::text) AND ('administrativo'::text = ANY (p.visoes))))))))));

CREATE POLICY "inventarios_producao_leitura" ON public.vn_inventarios_producao AS PERMISSIVE FOR SELECT TO authenticated USING (((excluido_em IS NULL) AND (EXISTS ( SELECT 1
   FROM intranet_perfis p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (upper(p.status) = 'ATIVO'::text) AND (p.grupo_acesso IS NULL) AND ((p.perfil_acesso = 'master'::text) OR ((p.perfil_acesso = 'administrador'::text) AND ('administrativo'::text = ANY (p.visoes)))))))));

CREATE POLICY "vn_consulta_admin" ON public.vn_fornecedores_producao AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT vn_privado.eh_admin_intranet() AS eh_admin_intranet));

CREATE POLICY "vn_consulta_admin" ON public.vn_grupos_mercadoria_producao AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT vn_privado.eh_admin_intranet() AS eh_admin_intranet));

CREATE POLICY "vn_consulta_admin" ON public.vn_produtos_producao AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT vn_privado.eh_admin_intranet() AS eh_admin_intranet));

CREATE POLICY "vn_consulta_admin" ON public.vn_produto_eans_producao AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT vn_privado.eh_admin_intranet() AS eh_admin_intranet));

CREATE POLICY "vn_consulta_admin" ON public.vn_produto_fornecedores_producao AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT vn_privado.eh_admin_intranet() AS eh_admin_intranet));

CREATE POLICY "vn_inv_classificacoes_producao_leitura" ON vn_privado.vn_inv_classificacoes_producao AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM vn_inventarios_producao i
  WHERE (i.id = vn_inv_classificacoes_producao.inventario_id))));

CREATE POLICY "vn_inv_finalizacao_efetiva_leitura" ON vn_privado.vn_inv_finalizacao_efetiva_producao AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM vn_inventarios_producao i
  WHERE ((i.id = vn_inv_finalizacao_efetiva_producao.inventario_id) AND (i.excluido_em IS NULL) AND (i.situacao = 'finalizado'::text) AND (i.finalizado_em = vn_inv_finalizacao_efetiva_producao.finalizado_tecnico_em)))));

GRANT INSERT ON TABLE public.vn_inv_planilhas_producao TO service_role;

GRANT SELECT ON TABLE public.vn_inv_planilhas_producao TO service_role;

GRANT UPDATE ON TABLE public.vn_inv_planilhas_producao TO service_role;

GRANT INSERT ON TABLE public.vn_inv_recepcao_producao TO service_role;

GRANT SELECT ON TABLE public.vn_inv_recepcao_producao TO service_role;

GRANT UPDATE ON TABLE public.vn_inv_recepcao_producao TO service_role;

GRANT SELECT ON TABLE public.vn_inv_recepcao_producao TO authenticated;

GRANT INSERT ON TABLE public.vn_inv_config_sap_producao TO authenticated;

GRANT SELECT ON TABLE public.vn_inv_config_sap_producao TO authenticated;

GRANT UPDATE ON TABLE public.vn_inv_config_sap_producao TO authenticated;

GRANT DELETE ON TABLE public.vn_inv_config_sap_producao TO authenticated;

GRANT INSERT ON TABLE public.vn_inventarios_producao TO authenticated;

GRANT SELECT ON TABLE public.vn_inventarios_producao TO authenticated;

GRANT UPDATE ON TABLE public.vn_inventarios_producao TO authenticated;

GRANT SELECT ON TABLE public.vn_fornecedores_producao TO authenticated;

GRANT SELECT ON TABLE public.vn_grupos_mercadoria_producao TO authenticated;

GRANT SELECT ON TABLE public.vn_produtos_producao TO authenticated;

GRANT SELECT ON TABLE public.vn_produto_eans_producao TO authenticated;

GRANT SELECT ON TABLE public.vn_produto_fornecedores_producao TO authenticated;

GRANT SELECT ("data_efetiva") ON TABLE vn_privado.vn_inv_finalizacao_efetiva_producao TO authenticated;

GRANT SELECT ("finalizado_tecnico_em") ON TABLE vn_privado.vn_inv_finalizacao_efetiva_producao TO authenticated;

GRANT SELECT ("id") ON TABLE vn_privado.vn_inv_classificacoes_producao TO authenticated;

GRANT SELECT ("inventario_id") ON TABLE vn_privado.vn_inv_classificacoes_producao TO authenticated;

GRANT SELECT ("inventario_id") ON TABLE vn_privado.vn_inv_finalizacao_efetiva_producao TO authenticated;

GRANT UPDATE ("inventario_id") ON TABLE public.vn_inv_recepcao_producao TO authenticated;

GRANT UPDATE ("processado_por") ON TABLE public.vn_inv_recepcao_producao TO authenticated;

GRANT SELECT ("registrado_em") ON TABLE vn_privado.vn_inv_classificacoes_producao TO authenticated;

GRANT SELECT ("tipo") ON TABLE vn_privado.vn_inv_classificacoes_producao TO authenticated;

GRANT SELECT ("id") ON TABLE public.vn_inventarios_producao TO service_role;

GRANT SELECT ("situacao") ON TABLE public.vn_inventarios_producao TO service_role;

CREATE TRIGGER vn_inv_producao_atualizar BEFORE UPDATE ON public.vn_inventarios_producao FOR EACH ROW EXECUTE FUNCTION public.vn_inventarios_producao_atualizar();

CREATE TRIGGER vn_inv_config_sap_audit AFTER INSERT OR DELETE OR UPDATE ON public.vn_inv_config_sap_producao FOR EACH ROW EXECUTE FUNCTION public.vn_inv_config_sap_audit_fn_producao();

CREATE TRIGGER vn_inv_bloquear_ajustes_pendentes BEFORE UPDATE ON public.vn_inventarios_producao FOR EACH ROW EXECUTE FUNCTION public.vn_inv_bloquear_ajustes_pendentes_producao();

CREATE TRIGGER vn_inv_config_sap_validar BEFORE INSERT OR UPDATE ON public.vn_inv_config_sap_producao FOR EACH ROW EXECUTE FUNCTION public.vn_inv_config_sap_validar_producao();

CREATE TRIGGER vn_hist_inv_operacional AFTER INSERT OR UPDATE ON public.vn_inventarios_producao FOR EACH ROW EXECUTE FUNCTION vn_privado.vn_hist_evento_operacional_producao();

CREATE TRIGGER vn_hist_inv_recepcao AFTER INSERT OR UPDATE ON public.vn_inv_recepcao_producao FOR EACH ROW EXECUTE FUNCTION vn_privado.vn_hist_evento_operacional_producao();

CREATE TRIGGER vn_hist_inv_classificar AFTER INSERT ON vn_privado.vn_inv_classificacoes_producao FOR EACH ROW EXECUTE FUNCTION vn_privado.vn_hist_evento_operacional_producao();

CREATE TRIGGER vn_hist_inv_config_sap AFTER INSERT ON public.vn_inv_config_sap_audit_producao FOR EACH ROW EXECUTE FUNCTION vn_privado.vn_hist_evento_operacional_producao();

CREATE TRIGGER vn_hist_fornecedores_importacao AFTER INSERT ON public.vn_fornecedores_importacoes_producao FOR EACH ROW EXECUTE FUNCTION vn_privado.vn_hist_evento_operacional_producao();

NOTIFY pgrst, 'reload schema';

-- Autorização específica dos novos módulos, sem alterar o helper geral.
create function vn_privado.vn_modulos_admin_producao() returns boolean language sql stable security definer set search_path='' as $f$ select exists(select 1 from public.intranet_perfis p join auth.users u on u.id=p.id where p.id=auth.uid() and p.status='ATIVO' and p.grupo_acesso is null and (p.perfil_acesso='master' or (p.perfil_acesso='administrador' and 'administrativo'=any(p.visoes))) and coalesce(u.raw_app_meta_data->>'vn_troca_obrigatoria','false')<>'true') $f$; revoke all on function vn_privado.vn_modulos_admin_producao() from public,anon,authenticated,service_role; grant execute on function vn_privado.vn_modulos_admin_producao() to authenticated;
CREATE OR REPLACE FUNCTION public.vn_inv_dashboard_ajustes_producao(p_dim text DEFAULT 'loja'::text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 if p_dim not in ('loja','produto','fornecedor','grupo','deposito','situacao','data','inventario','fornecedor_data') or p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
  select id,centro,produtos,identificacao,finalizado_em from public.vn_inventarios_producao
  where excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja)))
   and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), raw_fact as materialized (
  select i.id,i.centro,i.identificacao->>'date' as dia,i.finalizado_em, regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','') as material,x.prod->>'desc' as descricao,x.prod->>'dep' as deposito,
   coalesce(nullif(btrim(x.prod->>'groupName'),''),nullif(btrim(x.prod->>'group'),''),'Sem grupo') as grupo,
   coalesce(nullif(i.identificacao->'tratamentos_materiais'->regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','')->>'situacao',''),'Sem classificação') as tratamento,
   x.saldo,x.contagem,x.inicial,x.final,(x.prod->>'price')::numeric as preco,(x.prod->>'stock')::numeric as saldo_inicial,(x.prod->>'firstCount')::numeric as primeira_contagem
  from inv i cross join lateral vn_privado.vn_inv_saldos_apuracao_producao(i.produtos,i.identificacao->'analise_sap') x
 ), fact as materialized (
  select id,centro,dia,finalizado_em,material,string_agg(distinct descricao,'; ' order by descricao) as descricao,string_agg(distinct deposito,'; ' order by deposito) as deposito,
  string_agg(distinct grupo,'; ' order by grupo) as grupo,tratamento,sum(saldo) as saldo,sum(contagem) as contagem,
  sum(inicial) as inicial,round(sum(final),9) as final,
  case when count(preco)=count(*) and count(distinct preco)=1 then min(preco) else null end as preco,
  sum(saldo_inicial) as saldo_inicial,sum(primeira_contagem) as primeira_contagem
  from raw_fact where tratamento='Ajustado SAP' group by id,centro,dia,finalizado_em,material,tratamento
  having count(final)=count(*) and round(sum(final),9)<>0
 ), suppliers as materialized (
  select l.produto_codigo,string_agg(distinct f.nome,'; ' order by f.nome) as nome
  from (select distinct material from fact) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo group by l.produto_codigo
 ), filtered as materialized (
  select f.*,coalesce(s.nome,'Sem fornecedor cadastrado') as fornecedor
  from fact f left join suppliers s on s.produto_codigo=f.material
  where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.deposito,f.tratamento,s.nome)),b)>0
 ), grouped_all as materialized (
 select d.dim,d.label,count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial
 from filtered cross join lateral (values
 ('loja',centro),('produto',concat_ws(' · ',material,descricao)),('fornecedor',fornecedor),('grupo',grupo),('deposito',deposito),('situacao',tratamento),
 ('data',dia),('inventario',concat_ws(' · ',centro,dia,id::text)),('fornecedor_data',concat_ws(' · ',dia,centro,fornecedor))
 ) d(dim,label) group by d.dim,d.label
 ), grouped as (select * from grouped_all where dim=p_dim),
 ordered as (select *,row_number() over(order by valor_faltas+valor_sobras desc,divergencia_final_abs desc,label) as pos from grouped),
 ranked as (select *,
 row_number() over(partition by dim order by valor_faltas desc,faltas desc,valor_faltas_iniciais desc,linhas desc,label) as pos_loss,
 row_number() over(partition by dim order by valor_sobras desc,sobras desc,valor_sobras_iniciais desc,linhas desc,label) as pos_gain,
 row_number() over(partition by dim order by linhas desc,label) as pos_volume,
 row_number() over(partition by dim order by label desc) as pos_recent
 from grouped_all),
 totals as (
 select count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial,
 (select count(distinct l.fornecedor_codigo) from (select distinct material from filtered) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material) as fornecedores,
 count(distinct material) filter(where fornecedor='Sem fornecedor cadastrado') as materiais_sem_fornecedor
 from filtered)
 select jsonb_build_object(
 'totais',(select to_jsonb(t) from totals t),'grupos',(select count(*) from grouped),
 'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb),
 'ranking',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos<=10),'[]'::jsonb),
 'fornecedores_inventariados',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='fornecedor' and pos_volume<=12),'[]'::jsonb),
 'faltas_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='fornecedor' and pos_loss<=10),'[]'::jsonb),
 'sobras_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_gain) from ranked o where dim='fornecedor' and pos_gain<=10),'[]'::jsonb),
 'lojas',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='loja' and pos_loss<=10),'[]'::jsonb),
 'grupos_mercadoria',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='grupo' and pos_loss<=10),'[]'::jsonb),
 'produtos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='produto' and pos_loss<=10),'[]'::jsonb),
 'tratamentos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='situacao' and pos_volume<=10),'[]'::jsonb),
 'evolucao',coalesce((select jsonb_agg(to_jsonb(o) order by label) from ranked o where dim='data' and pos_recent<=30),'[]'::jsonb),
 'fornecedor_data',coalesce((select jsonb_agg(to_jsonb(o) order by label desc) from ranked o where dim='fornecedor_data' and pos_recent<=20),'[]'::jsonb)
 ) into r;
 return r;
end $function$;
CREATE OR REPLACE FUNCTION public.vn_inv_dashboard_ajustes_tipo_producao(p_tipo text, p_dim text DEFAULT 'loja'::text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if p_tipo is null or p_tipo not in ('completo','parcial','nao_informado') then raise exception 'Selecione uma abrangência válida';end if;
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 if p_dim not in ('loja','produto','fornecedor','grupo','deposito','situacao','data','inventario','fornecedor_data') or p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
  select id,centro,produtos,identificacao,finalizado_em from public.vn_inventarios_producao
  where coalesce((select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=vn_inventarios_producao.id order by t.id desc limit 1),'nao_informado')=p_tipo and excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja)))
   and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), raw_fact as materialized (
  select i.id,i.centro,i.identificacao->>'date' as dia,i.finalizado_em, regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','') as material,x.prod->>'desc' as descricao,x.prod->>'dep' as deposito,
   coalesce(nullif(btrim(x.prod->>'groupName'),''),nullif(btrim(x.prod->>'group'),''),'Sem grupo') as grupo,
   coalesce(nullif(i.identificacao->'tratamentos_materiais'->regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','')->>'situacao',''),'Sem classificação') as tratamento,
   x.saldo,x.contagem,x.inicial,x.final,(x.prod->>'price')::numeric as preco,(x.prod->>'stock')::numeric as saldo_inicial,(x.prod->>'firstCount')::numeric as primeira_contagem
  from inv i cross join lateral vn_privado.vn_inv_saldos_apuracao_producao(i.produtos,i.identificacao->'analise_sap') x
 ), fact as materialized (
  select id,centro,dia,finalizado_em,material,string_agg(distinct descricao,'; ' order by descricao) as descricao,string_agg(distinct deposito,'; ' order by deposito) as deposito,
  string_agg(distinct grupo,'; ' order by grupo) as grupo,tratamento,sum(saldo) as saldo,sum(contagem) as contagem,
  sum(inicial) as inicial,round(sum(final),9) as final,
  case when count(preco)=count(*) and count(distinct preco)=1 then min(preco) else null end as preco,
  sum(saldo_inicial) as saldo_inicial,sum(primeira_contagem) as primeira_contagem
  from raw_fact where tratamento='Ajustado SAP' group by id,centro,dia,finalizado_em,material,tratamento
  having count(final)=count(*) and round(sum(final),9)<>0
 ), suppliers as materialized (
  select l.produto_codigo,string_agg(distinct f.nome,'; ' order by f.nome) as nome
  from (select distinct material from fact) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo group by l.produto_codigo
 ), filtered as materialized (
  select f.*,coalesce(s.nome,'Sem fornecedor cadastrado') as fornecedor
  from fact f left join suppliers s on s.produto_codigo=f.material
  where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.deposito,f.tratamento,s.nome)),b)>0
 ), grouped_all as materialized (
 select d.dim,d.label,count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial
 from filtered cross join lateral (values
 ('loja',centro),('produto',concat_ws(' · ',material,descricao)),('fornecedor',fornecedor),('grupo',grupo),('deposito',deposito),('situacao',tratamento),
 ('data',dia),('inventario',concat_ws(' · ',centro,dia,id::text)),('fornecedor_data',concat_ws(' · ',dia,centro,fornecedor))
 ) d(dim,label) group by d.dim,d.label
 ), grouped as (select * from grouped_all where dim=p_dim),
 ordered as (select *,row_number() over(order by valor_faltas+valor_sobras desc,divergencia_final_abs desc,label) as pos from grouped),
 ranked as (select *,
 row_number() over(partition by dim order by valor_faltas desc,faltas desc,valor_faltas_iniciais desc,linhas desc,label) as pos_loss,
 row_number() over(partition by dim order by valor_sobras desc,sobras desc,valor_sobras_iniciais desc,linhas desc,label) as pos_gain,
 row_number() over(partition by dim order by linhas desc,label) as pos_volume,
 row_number() over(partition by dim order by label desc) as pos_recent
 from grouped_all),
 totals as (
 select count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial,
 (select count(distinct l.fornecedor_codigo) from (select distinct material from filtered) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material) as fornecedores,
 count(distinct material) filter(where fornecedor='Sem fornecedor cadastrado') as materiais_sem_fornecedor
 from filtered)
 select jsonb_build_object(
 'totais',(select to_jsonb(t) from totals t),'grupos',(select count(*) from grouped),
 'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb),
 'ranking',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos<=10),'[]'::jsonb),
 'fornecedores_inventariados',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='fornecedor' and pos_volume<=12),'[]'::jsonb),
 'faltas_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='fornecedor' and pos_loss<=10),'[]'::jsonb),
 'sobras_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_gain) from ranked o where dim='fornecedor' and pos_gain<=10),'[]'::jsonb),
 'lojas',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='loja' and pos_loss<=10),'[]'::jsonb),
 'grupos_mercadoria',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='grupo' and pos_loss<=10),'[]'::jsonb),
 'produtos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='produto' and pos_loss<=10),'[]'::jsonb),
 'tratamentos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='situacao' and pos_volume<=10),'[]'::jsonb),
 'evolucao',coalesce((select jsonb_agg(to_jsonb(o) order by label) from ranked o where dim='data' and pos_recent<=30),'[]'::jsonb),
 'fornecedor_data',coalesce((select jsonb_agg(to_jsonb(o) order by label desc) from ranked o where dim='fornecedor_data' and pos_recent<=20),'[]'::jsonb)
 ) into r;
 return r;
end $function$;
CREATE OR REPLACE FUNCTION public.vn_inv_dashboard_fornecedores_producao(p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado';end if;
 if p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
 select i.id,i.centro,i.produtos,i.identificacao->>'date' as dia,coalesce(c.data_efetiva,(i.finalizado_em at time zone 'America/Sao_Paulo')::date) as finalizado_data,coalesce(e.tipo,'nao_informado') as tipo from public.vn_inventarios_producao i left join vn_privado.vn_inv_finalizacao_efetiva_producao c on c.inventario_id=i.id and c.finalizado_tecnico_em=i.finalizado_em left join lateral (select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=i.id order by t.id desc limit 1) e on true where excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja))) and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fatos as materialized (
 select i.id,i.centro,i.dia,i.finalizado_data,i.tipo,regexp_replace(btrim(p->>'material'),'^0+(?=[0-9])','') as material,p->>'desc' as descricao,p->>'groupName' as grupo,p->>'group' as codgrupo,p->>'dep' as deposito
 from inv i cross join lateral jsonb_array_elements(i.produtos) p
 ), vinculos as materialized (
 select distinct l.produto_codigo,f.codigo,f.nome from (select distinct material from fatos) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo
 ), filtrados as materialized (
 select distinct f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material,l.codigo,l.nome
 from fatos f left join vinculos l on l.produto_codigo=f.material
 where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.codgrupo,f.deposito,l.codigo,coalesce(l.nome,'Sem fornecedor cadastrado'))),b)>0
 ), agrupados as (
 select codigo,coalesce(nome,'Sem fornecedor cadastrado') as label,count(distinct id) as inventarios,count(distinct centro) as lojas,count(distinct material) as materiais,count(*) as registros,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_data) as ultima_finalizacao,count(distinct id) filter(where tipo='completo') as completos,count(distinct id) filter(where tipo='parcial') as parciais,count(distinct id) filter(where tipo='nao_informado') as nao_informados,max(dia) filter(where tipo='completo') as ultimo_completo from filtrados group by codigo,nome
 ), ordenados as (
 select *,row_number() over(order by codigo is null,lower(label),codigo) as pos from agrupados
 ), totais as (
 select count(distinct codigo) as fornecedores,count(distinct id) as inventarios,count(distinct centro) as lojas,count(distinct material) as materiais,count(distinct (id,material)) as registros,count(distinct material) filter(where codigo is null) as materiais_sem_fornecedor,min(dia) as primeira_data,max(dia) as ultima_data from filtrados
 )
 select jsonb_build_object('totais',(select to_jsonb(t) from totais t),'grupos',(select count(*) from agrupados),'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordenados o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb)) into r;
 return r;
end;$function$;
CREATE OR REPLACE FUNCTION public.vn_inv_dashboard_fornecedores_tipo_producao(p_tipo text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if p_tipo is null or p_tipo not in ('completo','parcial','nao_informado') then raise exception 'Selecione uma abrangência válida';end if;
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado';end if;
 if p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
 select i.id,i.centro,i.produtos,i.identificacao->>'date' as dia,coalesce(c.data_efetiva,(i.finalizado_em at time zone 'America/Sao_Paulo')::date) as finalizado_data,coalesce(e.tipo,'nao_informado') as tipo from public.vn_inventarios_producao i left join vn_privado.vn_inv_finalizacao_efetiva_producao c on c.inventario_id=i.id and c.finalizado_tecnico_em=i.finalizado_em left join lateral (select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=i.id order by t.id desc limit 1) e on true where coalesce(e.tipo,'nao_informado')=p_tipo and excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja))) and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fatos as materialized (
 select i.id,i.centro,i.dia,i.finalizado_data,i.tipo,regexp_replace(btrim(p->>'material'),'^0+(?=[0-9])','') as material,p->>'desc' as descricao,p->>'groupName' as grupo,p->>'group' as codgrupo,p->>'dep' as deposito
 from inv i cross join lateral jsonb_array_elements(i.produtos) p
 ), vinculos as materialized (
 select distinct l.produto_codigo,f.codigo,f.nome from (select distinct material from fatos) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo
 ), filtrados as materialized (
 select distinct f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material,l.codigo,l.nome
 from fatos f left join vinculos l on l.produto_codigo=f.material
 where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.codgrupo,f.deposito,l.codigo,coalesce(l.nome,'Sem fornecedor cadastrado'))),b)>0
 ), agrupados as (
 select codigo,coalesce(nome,'Sem fornecedor cadastrado') as label,count(distinct id) as inventarios,count(distinct centro) as lojas,count(distinct material) as materiais,count(*) as registros,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_data) as ultima_finalizacao,count(distinct id) filter(where tipo='completo') as completos,count(distinct id) filter(where tipo='parcial') as parciais,count(distinct id) filter(where tipo='nao_informado') as nao_informados,max(dia) filter(where tipo='completo') as ultimo_completo from filtrados group by codigo,nome
 ), ordenados as (
 select *,row_number() over(order by codigo is null,lower(label),codigo) as pos from agrupados
 ), totais as (
 select count(distinct codigo) as fornecedores,count(distinct id) as inventarios,count(distinct centro) as lojas,count(distinct material) as materiais,count(distinct (id,material)) as registros,count(distinct material) filter(where codigo is null) as materiais_sem_fornecedor,min(dia) as primeira_data,max(dia) as ultima_data from filtrados
 )
 select jsonb_build_object('totais',(select to_jsonb(t) from totais t),'grupos',(select count(*) from agrupados),'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordenados o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb)) into r;
 return r;
end;$function$;
CREATE OR REPLACE FUNCTION public.vn_inv_dashboard_producao(p_dim text DEFAULT 'loja'::text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 if p_dim not in ('loja','produto','fornecedor','grupo','deposito','situacao','data','inventario','fornecedor_data') or p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
  select id,centro,produtos,identificacao,finalizado_em from public.vn_inventarios_producao
  where excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja)))
   and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fact as materialized (
  select i.id,i.centro,i.identificacao->>'date' as dia,i.finalizado_em, x.prod->>'material' as material,x.prod->>'desc' as descricao,x.prod->>'dep' as deposito,
   coalesce(nullif(btrim(x.prod->>'groupName'),''),nullif(btrim(x.prod->>'group'),''),'Sem grupo') as grupo,
   coalesce(nullif(i.identificacao->'tratamentos_materiais'->regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','')->>'situacao',''),'Sem classificação') as tratamento,
   x.saldo,x.contagem,x.inicial,x.final,(x.prod->>'price')::numeric as preco,(x.prod->>'stock')::numeric as saldo_inicial,(x.prod->>'firstCount')::numeric as primeira_contagem
  from inv i cross join lateral vn_privado.vn_inv_saldos_apuracao_producao(i.produtos,i.identificacao->'analise_sap') x
 ), suppliers as materialized (
  select l.produto_codigo,string_agg(distinct f.nome,'; ' order by f.nome) as nome
  from (select distinct material from fact) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo group by l.produto_codigo
 ), filtered as materialized (
  select f.*,coalesce(s.nome,'Sem fornecedor cadastrado') as fornecedor
  from fact f left join suppliers s on s.produto_codigo=f.material
  where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.deposito,f.tratamento,s.nome)),b)>0
 ), grouped_all as materialized (
 select d.dim,d.label,count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial
 from filtered cross join lateral (values
 ('loja',centro),('produto',concat_ws(' · ',material,descricao)),('fornecedor',fornecedor),('grupo',grupo),('deposito',deposito),('situacao',tratamento),
 ('data',dia),('inventario',concat_ws(' · ',centro,dia,id::text)),('fornecedor_data',concat_ws(' · ',dia,centro,fornecedor))
 ) d(dim,label) group by d.dim,d.label
 ), grouped as (select * from grouped_all where dim=p_dim),
 ordered as (select *,row_number() over(order by valor_faltas+valor_sobras desc,divergencia_final_abs desc,label) as pos from grouped),
 ranked as (select *,
 row_number() over(partition by dim order by valor_faltas desc,faltas desc,valor_faltas_iniciais desc,linhas desc,label) as pos_loss,
 row_number() over(partition by dim order by valor_sobras desc,sobras desc,valor_sobras_iniciais desc,linhas desc,label) as pos_gain,
 row_number() over(partition by dim order by linhas desc,label) as pos_volume,
 row_number() over(partition by dim order by label desc) as pos_recent
 from grouped_all),
 totals as (
 select count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial,
 (select count(distinct l.fornecedor_codigo) from (select distinct material from filtered) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material) as fornecedores,
 count(distinct material) filter(where fornecedor='Sem fornecedor cadastrado') as materiais_sem_fornecedor
 from filtered)
 select jsonb_build_object(
 'totais',(select to_jsonb(t) from totals t),'grupos',(select count(*) from grouped),
 'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb),
 'ranking',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos<=10),'[]'::jsonb),
 'fornecedores_inventariados',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='fornecedor' and pos_volume<=12),'[]'::jsonb),
 'faltas_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='fornecedor' and pos_loss<=10),'[]'::jsonb),
 'sobras_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_gain) from ranked o where dim='fornecedor' and pos_gain<=10),'[]'::jsonb),
 'lojas',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='loja' and pos_loss<=10),'[]'::jsonb),
 'grupos_mercadoria',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='grupo' and pos_loss<=10),'[]'::jsonb),
 'produtos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='produto' and pos_loss<=10),'[]'::jsonb),
 'tratamentos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='situacao' and pos_volume<=10),'[]'::jsonb),
 'evolucao',coalesce((select jsonb_agg(to_jsonb(o) order by label) from ranked o where dim='data' and pos_recent<=30),'[]'::jsonb),
 'fornecedor_data',coalesce((select jsonb_agg(to_jsonb(o) order by label desc) from ranked o where dim='fornecedor_data' and pos_recent<=20),'[]'::jsonb)
 ) into r;
 return r;
end $function$;
CREATE OR REPLACE FUNCTION public.vn_inv_dashboard_produtos_fornecedor_producao(p_fornecedor text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado';end if;
 if p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
 select i.id,i.centro,i.produtos,i.identificacao->>'date' as dia,coalesce(c.data_efetiva,(i.finalizado_em at time zone 'America/Sao_Paulo')::date) as finalizado_data,coalesce(e.tipo,'nao_informado') as tipo from public.vn_inventarios_producao i left join vn_privado.vn_inv_finalizacao_efetiva_producao c on c.inventario_id=i.id and c.finalizado_tecnico_em=i.finalizado_em left join lateral (select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=i.id order by t.id desc limit 1)e on true
 where excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja))) and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fatos as materialized (
 select i.id,i.centro,i.dia,i.finalizado_data,i.tipo,regexp_replace(btrim(p->>'material'),'^0+(?=[0-9])','') as material,p->>'desc' as descricao,p->>'groupName' as grupo,p->>'group' as codgrupo,p->>'dep' as deposito from inv i cross join lateral jsonb_array_elements(i.produtos) p
 ), vinculos as materialized (
 select distinct l.produto_codigo,f.codigo,f.nome from (select distinct material from fatos) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo
 ), registros as (
 select f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material,string_agg(distinct f.descricao,'; ' order by f.descricao) as descricao
 from fatos f left join vinculos l on l.produto_codigo=f.material where l.codigo is not distinct from p_fornecedor and (b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.codgrupo,f.deposito,l.codigo,coalesce(l.nome,'Sem fornecedor cadastrado'))),b)>0)
 group by f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material
 ), ordenados as (select *,row_number() over(order by dia desc,centro,material,id) as pos from registros)
 select jsonb_build_object('total',(select count(*) from registros),'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordenados o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb)) into r;
 return r;
end;$function$;
CREATE OR REPLACE FUNCTION public.vn_inv_dashboard_produtos_fornecedor_tipo_producao(p_tipo text, p_fornecedor text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if p_tipo is null or p_tipo not in ('completo','parcial','nao_informado') then raise exception 'Selecione uma abrangência válida';end if;
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado';end if;
 if p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
 select i.id,i.centro,i.produtos,i.identificacao->>'date' as dia,coalesce(c.data_efetiva,(i.finalizado_em at time zone 'America/Sao_Paulo')::date) as finalizado_data,coalesce(e.tipo,'nao_informado') as tipo from public.vn_inventarios_producao i left join vn_privado.vn_inv_finalizacao_efetiva_producao c on c.inventario_id=i.id and c.finalizado_tecnico_em=i.finalizado_em left join lateral (select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=i.id order by t.id desc limit 1)e on true
 where coalesce(e.tipo,'nao_informado')=p_tipo and excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja))) and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fatos as materialized (
 select i.id,i.centro,i.dia,i.finalizado_data,i.tipo,regexp_replace(btrim(p->>'material'),'^0+(?=[0-9])','') as material,p->>'desc' as descricao,p->>'groupName' as grupo,p->>'group' as codgrupo,p->>'dep' as deposito from inv i cross join lateral jsonb_array_elements(i.produtos) p
 ), vinculos as materialized (
 select distinct l.produto_codigo,f.codigo,f.nome from (select distinct material from fatos) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo
 ), registros as (
 select f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material,string_agg(distinct f.descricao,'; ' order by f.descricao) as descricao
 from fatos f left join vinculos l on l.produto_codigo=f.material where l.codigo is not distinct from p_fornecedor and (b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.codgrupo,f.deposito,l.codigo,coalesce(l.nome,'Sem fornecedor cadastrado'))),b)>0)
 group by f.id,f.centro,f.dia,f.finalizado_data,f.tipo,f.material
 ), ordenados as (select *,row_number() over(order by dia desc,centro,material,id) as pos from registros)
 select jsonb_build_object('total',(select count(*) from registros),'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordenados o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb)) into r;
 return r;
end;$function$;
CREATE OR REPLACE FUNCTION public.vn_inv_dashboard_tipo_producao(p_tipo text, p_dim text DEFAULT 'loja'::text, p_loja text DEFAULT NULL::text, p_de date DEFAULT NULL::date, p_ate date DEFAULT NULL::date, p_busca text DEFAULT NULL::text, p_pagina integer DEFAULT 0, p_inventario uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
declare r jsonb; b text:=lower(btrim(coalesce(p_busca,'')));
begin
 if p_tipo is null or p_tipo not in ('completo','parcial','nao_informado') then raise exception 'Selecione uma abrangência válida';end if;
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis p where p.id=auth.uid() and p.grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 if p_dim not in ('loja','produto','fornecedor','grupo','deposito','situacao','data','inventario','fornecedor_data') or p_pagina is null or p_pagina not between 0 and 100000 or length(b)>120 or (p_de is not null and p_ate is not null and p_de>p_ate) then raise exception 'Filtros inválidos';end if;
 with inv as materialized (
  select id,centro,produtos,identificacao,finalizado_em from public.vn_inventarios_producao
  where coalesce((select t.tipo from vn_privado.vn_inv_classificacoes_producao t where t.inventario_id=vn_inventarios_producao.id order by t.id desc limit 1),'nao_informado')=p_tipo and excluido_em is null and situacao='finalizado' and (p_inventario is null or id=p_inventario) and (nullif(btrim(p_loja),'') is null or centro=upper(btrim(p_loja)))
   and (p_de is null or identificacao->>'date'>=p_de::text) and (p_ate is null or identificacao->>'date'<=p_ate::text)
 ), fact as materialized (
  select i.id,i.centro,i.identificacao->>'date' as dia,i.finalizado_em, x.prod->>'material' as material,x.prod->>'desc' as descricao,x.prod->>'dep' as deposito,
   coalesce(nullif(btrim(x.prod->>'groupName'),''),nullif(btrim(x.prod->>'group'),''),'Sem grupo') as grupo,
   coalesce(nullif(i.identificacao->'tratamentos_materiais'->regexp_replace(btrim(x.prod->>'material'),'^0+(?=[0-9])','')->>'situacao',''),'Sem classificação') as tratamento,
   x.saldo,x.contagem,x.inicial,x.final,(x.prod->>'price')::numeric as preco,(x.prod->>'stock')::numeric as saldo_inicial,(x.prod->>'firstCount')::numeric as primeira_contagem
  from inv i cross join lateral vn_privado.vn_inv_saldos_apuracao_producao(i.produtos,i.identificacao->'analise_sap') x
 ), suppliers as materialized (
  select l.produto_codigo,string_agg(distinct f.nome,'; ' order by f.nome) as nome
  from (select distinct material from fact) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo group by l.produto_codigo
 ), filtered as materialized (
  select f.*,coalesce(s.nome,'Sem fornecedor cadastrado') as fornecedor
  from fact f left join suppliers s on s.produto_codigo=f.material
  where b='' or strpos(lower(concat_ws(' ',f.material,f.descricao,f.centro,f.grupo,f.deposito,f.tratamento,s.nome)),b)>0
 ), grouped_all as materialized (
 select d.dim,d.label,count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial
 from filtered cross join lateral (values
 ('loja',centro),('produto',concat_ws(' · ',material,descricao)),('fornecedor',fornecedor),('grupo',grupo),('deposito',deposito),('situacao',tratamento),
 ('data',dia),('inventario',concat_ws(' · ',centro,dia,id::text)),('fornecedor_data',concat_ws(' · ',dia,centro,fornecedor))
 ) d(dim,label) group by d.dim,d.label
 ), grouped as (select * from grouped_all where dim=p_dim),
 ordered as (select *,row_number() over(order by valor_faltas+valor_sobras desc,divergencia_final_abs desc,label) as pos from grouped),
 ranked as (select *,
 row_number() over(partition by dim order by valor_faltas desc,faltas desc,valor_faltas_iniciais desc,linhas desc,label) as pos_loss,
 row_number() over(partition by dim order by valor_sobras desc,sobras desc,valor_sobras_iniciais desc,linhas desc,label) as pos_gain,
 row_number() over(partition by dim order by linhas desc,label) as pos_volume,
 row_number() over(partition by dim order by label desc) as pos_recent
 from grouped_all),
 totals as (
 select count(*) as linhas,count(distinct material) as materiais,count(*) filter(where final=0) as exatos,count(*) filter(where final<>0) as divergentes,count(*) filter(where final is null) as pendentes,
  count(distinct id) as inventarios,count(distinct centro) as lojas,min(dia) as primeira_data,max(dia) as ultima_data,max(finalizado_em) as ultima_finalizacao,
  coalesce(sum(saldo),0) as saldo,coalesce(sum(contagem),0) as contagem,coalesce(sum(saldo_inicial),0) as saldo_inicial,coalesce(sum(primeira_contagem),0) as primeira_contagem,coalesce(sum(abs(inicial)),0) as divergencia_inicial_abs,coalesce(sum(abs(final)),0) as divergencia_final_abs,
  coalesce(sum(greatest(-inicial,0)),0) as faltas_iniciais,coalesce(sum(greatest(inicial,0)),0) as sobras_iniciais,
  coalesce(sum(greatest(-inicial,0)*preco),0) as valor_faltas_iniciais,coalesce(sum(greatest(inicial,0)*preco),0) as valor_sobras_iniciais,
  coalesce(sum(greatest(-final,0)),0) as faltas,coalesce(sum(greatest(final,0)),0) as sobras,coalesce(sum(final),0) as liquido,
  coalesce(sum(greatest(-final,0)*preco),0) as valor_faltas,coalesce(sum(greatest(final,0)*preco),0) as valor_sobras,
  coalesce(sum(saldo*preco),0) as valor_estoque_sap,coalesce(sum(contagem*preco),0) as valor_estoque_fisico,
  count(*) filter(where final<>0 and preco is null) as sem_preco,count(*) filter(where inicial<>0 and preco is null) as sem_preco_inicial,
 (select count(distinct l.fornecedor_codigo) from (select distinct material from filtered) m join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.material) as fornecedores,
 count(distinct material) filter(where fornecedor='Sem fornecedor cadastrado') as materiais_sem_fornecedor
 from filtered)
 select jsonb_build_object(
 'totais',(select to_jsonb(t) from totals t),'grupos',(select count(*) from grouped),
 'linhas',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos>p_pagina::bigint*50 and pos<=p_pagina::bigint*50+50),'[]'::jsonb),
 'ranking',coalesce((select jsonb_agg(to_jsonb(o) order by pos) from ordered o where pos<=10),'[]'::jsonb),
 'fornecedores_inventariados',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='fornecedor' and pos_volume<=12),'[]'::jsonb),
 'faltas_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='fornecedor' and pos_loss<=10),'[]'::jsonb),
 'sobras_fornecedor',coalesce((select jsonb_agg(to_jsonb(o) order by pos_gain) from ranked o where dim='fornecedor' and pos_gain<=10),'[]'::jsonb),
 'lojas',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='loja' and pos_loss<=10),'[]'::jsonb),
 'grupos_mercadoria',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='grupo' and pos_loss<=10),'[]'::jsonb),
 'produtos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_loss) from ranked o where dim='produto' and pos_loss<=10),'[]'::jsonb),
 'tratamentos',coalesce((select jsonb_agg(to_jsonb(o) order by pos_volume) from ranked o where dim='situacao' and pos_volume<=10),'[]'::jsonb),
 'evolucao',coalesce((select jsonb_agg(to_jsonb(o) order by label) from ranked o where dim='data' and pos_recent<=30),'[]'::jsonb),
 'fornecedor_data',coalesce((select jsonb_agg(to_jsonb(o) order by label desc) from ranked o where dim='fornecedor_data' and pos_recent<=20),'[]'::jsonb)
 ) into r;
 return r;
end $function$;
CREATE OR REPLACE FUNCTION public.vn_inv_fornecedores_material_producao(p_materiais text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare r jsonb;
begin
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() then raise exception 'Acesso negado'; end if;
 if p_materiais is null or cardinality(p_materiais)>200 or exists(select 1 from unnest(p_materiais) as x(codigo) where length(codigo)>120) then raise exception 'Consulta limitada a 200 materiais'; end if;
 select coalesce(jsonb_object_agg(x.codigo,x.nomes),'{}'::jsonb) into r from (
  select l.produto_codigo as codigo,string_agg(distinct f.nome,'; ' order by f.nome) as nomes
  from (select distinct btrim(m.codigo) as codigo from unnest(p_materiais) m(codigo) where nullif(btrim(m.codigo),'') is not null) m
  join public.vn_produto_fornecedores_producao l on l.produto_codigo=m.codigo
  join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo
  group by l.produto_codigo
 ) x;
 return r;
end $function$;
CREATE OR REPLACE FUNCTION vn_privado.vn_fornecedores_consulta_producao(p_tipo text, p_busca text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb; b text:=btrim(coalesce(p_busca,''));
begin
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis where id=auth.uid() and grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 if length(b)<2 or length(b)>120 then raise exception 'Informe de 2 a 120 caracteres'; end if;
 if p_tipo='fornecedor' then
  select coalesce(jsonb_agg(to_jsonb(x) order by x.codigo),'[]'::jsonb) into r from (
   select f.codigo,f.nome from public.vn_fornecedores_producao f where strpos(lower(f.codigo),lower(b))>0 or strpos(lower(f.nome),lower(b))>0 order by f.codigo limit 50
  ) x;
 elsif p_tipo='produto' then
  select coalesce(jsonb_agg(to_jsonb(x) order by x.codigo),'[]'::jsonb) into r from (
   select p.codigo,p.descricao,g.descricao as grupo,
   (select string_agg(z.ean,', ' order by z.ean) from (select e.ean from public.vn_produto_eans_producao e where e.produto_codigo=p.codigo order by e.ean limit 10) z) as ean,
   (select string_agg(z.nome,'; ' order by z.nome) from (select f.nome from public.vn_produto_fornecedores_producao l join public.vn_fornecedores_producao f on f.codigo=l.fornecedor_codigo where l.produto_codigo=p.codigo order by f.nome limit 10) z) as fornecedores
   from (select p.* from public.vn_produtos_producao p where strpos(lower(p.codigo),lower(b))>0 or strpos(lower(p.descricao),lower(b))>0 or exists(select 1 from public.vn_produto_eans_producao e where e.produto_codigo=p.codigo and e.ean=b) order by p.codigo limit 50) p
   left join public.vn_grupos_mercadoria_producao g on g.codigo=p.grupo_codigo
  ) x;
 else raise exception 'Tipo de consulta inválido'; end if;
 return r;
end $function$;
CREATE OR REPLACE FUNCTION vn_privado.vn_fornecedores_importar_producao(p_arquivo text, p_linhas jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n integer; resumo jsonb; iid uuid;
begin
if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() then raise exception 'Acesso negado'; end if;
if p_arquivo is null or btrim(p_arquivo)='' or jsonb_typeof(p_linhas) is distinct from 'array' then raise exception 'Arquivo inválido'; end if;
n:=jsonb_array_length(p_linhas);
if n=0 or n>100000 then raise exception 'Quantidade de linhas inválida'; end if;
perform pg_advisory_xact_lock(72461821);
if exists(select 1 from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,fornecedor_codigo text,fornecedor text,grupo_codigo text,grupo text,ean text) where nullif(btrim(produto),'') is null or nullif(btrim(descricao),'') is null or nullif(btrim(fornecedor_codigo),'') is null or nullif(btrim(fornecedor),'') is null or nullif(btrim(grupo_codigo),'') is null or nullif(btrim(grupo),'') is null) then raise exception 'Campos obrigatórios ausentes'; end if;
if exists(select 1 from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,fornecedor_codigo text,fornecedor text,grupo_codigo text,grupo text) group by btrim(produto) having count(distinct (btrim(descricao),btrim(grupo_codigo)))>1) or exists(select 1 from jsonb_to_recordset(p_linhas) as x(fornecedor_codigo text,fornecedor text) group by btrim(fornecedor_codigo) having count(distinct btrim(fornecedor))>1) or exists(select 1 from jsonb_to_recordset(p_linhas) as x(grupo_codigo text,grupo text) group by btrim(grupo_codigo) having count(distinct btrim(grupo))>1) then raise exception 'Descrições ou grupos conflitantes para o mesmo código'; end if;
insert into public.vn_grupos_mercadoria_producao(codigo,descricao) select distinct btrim(grupo_codigo),btrim(grupo) from jsonb_to_recordset(p_linhas) as x(grupo_codigo text,grupo text) on conflict(codigo) do update set descricao=excluded.descricao;
insert into public.vn_fornecedores_producao(codigo,nome) select distinct btrim(fornecedor_codigo),btrim(fornecedor) from jsonb_to_recordset(p_linhas) as x(fornecedor_codigo text,fornecedor text) on conflict(codigo) do update set nome=excluded.nome,atualizado_em=now();
insert into public.vn_produtos_producao(codigo,descricao,grupo_codigo) select distinct btrim(produto),btrim(descricao),btrim(grupo_codigo) from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,grupo_codigo text) on conflict(codigo) do update set descricao=excluded.descricao,grupo_codigo=excluded.grupo_codigo;
insert into public.vn_produto_eans_producao(produto_codigo,ean) select distinct btrim(produto),btrim(ean) from jsonb_to_recordset(p_linhas) as x(produto text,ean text) where nullif(btrim(ean),'') is not null on conflict do nothing;
insert into public.vn_produto_fornecedores_producao(produto_codigo,fornecedor_codigo) select distinct btrim(produto),btrim(fornecedor_codigo) from jsonb_to_recordset(p_linhas) as x(produto text,fornecedor_codigo text) on conflict do nothing;
select jsonb_build_object('linhas',n,'produtos',count(distinct btrim(produto)),'fornecedores',count(distinct btrim(fornecedor_codigo))) into resumo from jsonb_to_recordset(p_linhas) as x(produto text,fornecedor_codigo text);
insert into public.vn_fornecedores_importacoes_producao(arquivo,autor,linhas,resumo) values(p_arquivo,auth.uid(),n,resumo) returning id into iid;
return resumo||jsonb_build_object('id',iid);
end $function$;
CREATE OR REPLACE FUNCTION vn_privado.vn_fornecedores_lote_producao(p_acao text, p_id uuid, p_arquivo text, p_total integer, p_inicio integer, p_linhas jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare j vn_privado.vn_fornecedores_jobs_producao%rowtype; n integer; h text;
begin
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() then raise exception 'Acesso negado'; end if;
 if p_id is null then raise exception 'Identificador inválido'; end if;
 if p_acao='iniciar' then
  if p_arquivo is null or btrim(p_arquivo)='' or length(p_arquivo)>512 or p_total is null or p_total not between 1 and 500000 then raise exception 'Arquivo ou quantidade inválida (limite 500.000)'; end if;
  insert into vn_privado.vn_fornecedores_jobs_producao(id,autor,arquivo,total) values(p_id,auth.uid(),p_arquivo,p_total) on conflict(id) do nothing;
 end if;
 if p_acao='status' then
  select * into j from vn_privado.vn_fornecedores_jobs_producao where id=p_id and autor=auth.uid();
 else
  select * into j from vn_privado.vn_fornecedores_jobs_producao where id=p_id and autor=auth.uid() for update;
 end if;
 if not found then raise exception 'Importação não encontrada ou expirada'; end if;
 if p_acao='iniciar' then
  if j.arquivo<>p_arquivo or j.total<>p_total then raise exception 'Identificador já utilizado'; end if;
 elsif p_acao='lote' then
  if jsonb_typeof(p_linhas) is distinct from 'array' or p_inicio is null or p_inicio<0 then raise exception 'Lote inválido'; end if;
  n:=jsonb_array_length(p_linhas); h:=md5(p_linhas::text);
  if n not between 1 and 2000 then raise exception 'Lote deve ter de 1 a 2.000 linhas'; end if;
  if exists(select 1 from vn_privado.vn_fornecedores_lotes_producao where job=p_id and inicio=p_inicio and hash=h) then
   null;
  elsif j.estado<>'recebendo' or p_inicio<>j.recebidas or p_inicio+n>j.total then raise exception 'Lote fora de sequência ou importação encerrada';
  else
   if exists(select 1 from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,fornecedor_codigo text,fornecedor text,grupo_codigo text,grupo text,ean text)
    where nullif(btrim(produto),'') is null or nullif(btrim(descricao),'') is null or nullif(btrim(fornecedor_codigo),'') is null or nullif(btrim(fornecedor),'') is null or nullif(btrim(grupo_codigo),'') is null or nullif(btrim(grupo),'') is null) then raise exception 'Campos obrigatórios ausentes no lote'; end if;
   insert into vn_privado.vn_fornecedores_stage_producao(job,produto,descricao,fornecedor_codigo,fornecedor,grupo_codigo,grupo,ean)
    select p_id,btrim(produto),btrim(descricao),btrim(fornecedor_codigo),btrim(fornecedor),btrim(grupo_codigo),btrim(grupo),nullif(btrim(ean),'')
    from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,fornecedor_codigo text,fornecedor text,grupo_codigo text,grupo text,ean text);
   insert into vn_privado.vn_fornecedores_lotes_producao values(p_id,p_inicio,h);
   update vn_privado.vn_fornecedores_jobs_producao set recebidas=recebidas+n,atualizado=now() where id=p_id returning * into j;
  end if;
 elsif p_acao='finalizar' then
  if j.estado='recebendo' then
   if j.recebidas<>j.total then raise exception 'Importação incompleta'; end if;
   update vn_privado.vn_fornecedores_jobs_producao set estado='fila',atualizado=now() where id=p_id returning * into j;
  end if;
 elsif p_acao<>'status' then raise exception 'Ação inválida'; end if;
 return jsonb_build_object('id',j.id,'estado',j.estado,'recebidas',j.recebidas,'total',j.total,'resumo',j.resumo,'erro',j.erro);
end $function$;
CREATE OR REPLACE FUNCTION vn_privado.vn_fornecedores_painel_producao()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t jsonb; h jsonb;
begin
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis where id=auth.uid() and grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 select jsonb_build_object('produtos',(select count(*) from public.vn_produtos_producao),'fornecedores',(select count(*) from public.vn_fornecedores_producao),'grupos',(select count(*) from public.vn_grupos_mercadoria_producao),'eans',(select count(*) from public.vn_produto_eans_producao),'importacoes',(select count(*) from public.vn_fornecedores_importacoes_producao)) into t;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.criado_em desc,x.id desc),'[]'::jsonb) into h from (
  select i.id,i.arquivo,i.criado_em,i.linhas,i.resumo,case when p.perfil_acesso='master' and i.autor<>auth.uid() then 'Administração' else coalesce(p.nome,'Usuário indisponível') end as autor
  from public.vn_fornecedores_importacoes_producao i left join public.intranet_perfis p on p.id=i.autor order by i.criado_em desc,i.id desc limit 20
 ) x;
 return jsonb_build_object('totais',t,'historico',h);
end $function$;
alter policy "vn_consulta_admin" on public.vn_fornecedores_producao using ((select vn_privado.vn_modulos_admin_producao()));
alter policy "vn_consulta_admin" on public.vn_grupos_mercadoria_producao using ((select vn_privado.vn_modulos_admin_producao()));
alter policy "vn_consulta_admin" on public.vn_produtos_producao using ((select vn_privado.vn_modulos_admin_producao()));
alter policy "vn_consulta_admin" on public.vn_produto_eans_producao using ((select vn_privado.vn_modulos_admin_producao()));
alter policy "vn_consulta_admin" on public.vn_produto_fornecedores_producao using ((select vn_privado.vn_modulos_admin_producao()));

-- Bloqueia novos uploads se o trabalhador produtivo estiver inativo.
CREATE OR REPLACE FUNCTION vn_privado.vn_fornecedores_painel_producao()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t jsonb; h jsonb;
begin
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() or not exists(select 1 from public.intranet_perfis where id=auth.uid() and grupo_acesso is null) then raise exception 'Acesso negado'; end if;
 select jsonb_build_object('produtos',(select count(*) from public.vn_produtos_producao),'fornecedores',(select count(*) from public.vn_fornecedores_producao),'grupos',(select count(*) from public.vn_grupos_mercadoria_producao),'eans',(select count(*) from public.vn_produto_eans_producao),'importacoes',(select count(*) from public.vn_fornecedores_importacoes_producao)) into t;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.criado_em desc,x.id desc),'[]'::jsonb) into h from (
  select i.id,i.arquivo,i.criado_em,i.linhas,i.resumo,case when p.perfil_acesso='master' and i.autor<>auth.uid() then 'Administração' else coalesce(p.nome,'Usuário indisponível') end as autor
  from public.vn_fornecedores_importacoes_producao i left join public.intranet_perfis p on p.id=i.autor order by i.criado_em desc,i.id desc limit 20
 ) x;
 return jsonb_build_object('totais',t,'historico',h,'importacao_disponivel',exists(select 1 from cron.job where jobname='vn_fornecedores_consolidar_producao' and active and command='select vn_privado.vn_fornecedores_processar_producao()'));
end $function$;
CREATE OR REPLACE FUNCTION vn_privado.vn_fornecedores_lote_producao(p_acao text, p_id uuid, p_arquivo text, p_total integer, p_inicio integer, p_linhas jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare j vn_privado.vn_fornecedores_jobs_producao%rowtype; n integer; h text;
begin
 if auth.uid() is null or not vn_privado.vn_modulos_admin_producao() then raise exception 'Acesso negado'; end if;
 if p_acao in ('iniciar','finalizar') and not exists(select 1 from cron.job where jobname='vn_fornecedores_consolidar_producao' and active and command='select vn_privado.vn_fornecedores_processar_producao()') then raise exception 'Novas importações aguardam habilitação do consolidador de produção.'; end if;
 if p_id is null then raise exception 'Identificador inválido'; end if;
 if p_acao='iniciar' then
  if p_arquivo is null or btrim(p_arquivo)='' or length(p_arquivo)>512 or p_total is null or p_total not between 1 and 500000 then raise exception 'Arquivo ou quantidade inválida (limite 500.000)'; end if;
  insert into vn_privado.vn_fornecedores_jobs_producao(id,autor,arquivo,total) values(p_id,auth.uid(),p_arquivo,p_total) on conflict(id) do nothing;
 end if;
 if p_acao='status' then
  select * into j from vn_privado.vn_fornecedores_jobs_producao where id=p_id and autor=auth.uid();
 else
  select * into j from vn_privado.vn_fornecedores_jobs_producao where id=p_id and autor=auth.uid() for update;
 end if;
 if not found then raise exception 'Importação não encontrada ou expirada'; end if;
 if p_acao='iniciar' then
  if j.arquivo<>p_arquivo or j.total<>p_total then raise exception 'Identificador já utilizado'; end if;
 elsif p_acao='lote' then
  if jsonb_typeof(p_linhas) is distinct from 'array' or p_inicio is null or p_inicio<0 then raise exception 'Lote inválido'; end if;
  n:=jsonb_array_length(p_linhas); h:=md5(p_linhas::text);
  if n not between 1 and 2000 then raise exception 'Lote deve ter de 1 a 2.000 linhas'; end if;
  if exists(select 1 from vn_privado.vn_fornecedores_lotes_producao where job=p_id and inicio=p_inicio and hash=h) then
   null;
  elsif j.estado<>'recebendo' or p_inicio<>j.recebidas or p_inicio+n>j.total then raise exception 'Lote fora de sequência ou importação encerrada';
  else
   if exists(select 1 from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,fornecedor_codigo text,fornecedor text,grupo_codigo text,grupo text,ean text)
    where nullif(btrim(produto),'') is null or nullif(btrim(descricao),'') is null or nullif(btrim(fornecedor_codigo),'') is null or nullif(btrim(fornecedor),'') is null or nullif(btrim(grupo_codigo),'') is null or nullif(btrim(grupo),'') is null) then raise exception 'Campos obrigatórios ausentes no lote'; end if;
   insert into vn_privado.vn_fornecedores_stage_producao(job,produto,descricao,fornecedor_codigo,fornecedor,grupo_codigo,grupo,ean)
    select p_id,btrim(produto),btrim(descricao),btrim(fornecedor_codigo),btrim(fornecedor),btrim(grupo_codigo),btrim(grupo),nullif(btrim(ean),'')
    from jsonb_to_recordset(p_linhas) as x(produto text,descricao text,fornecedor_codigo text,fornecedor text,grupo_codigo text,grupo text,ean text);
   insert into vn_privado.vn_fornecedores_lotes_producao values(p_id,p_inicio,h);
   update vn_privado.vn_fornecedores_jobs_producao set recebidas=recebidas+n,atualizado=now() where id=p_id returning * into j;
  end if;
 elsif p_acao='finalizar' then
  if j.estado='recebendo' then
   if j.recebidas<>j.total then raise exception 'Importação incompleta'; end if;
   update vn_privado.vn_fornecedores_jobs_producao set estado='fila',atualizado=now() where id=p_id returning * into j;
  end if;
 elsif p_acao<>'status' then raise exception 'Ação inválida'; end if;
 return jsonb_build_object('id',j.id,'estado',j.estado,'recebidas',j.recebidas,'total',j.total,'resumo',j.resumo,'erro',j.erro);
end $function$;