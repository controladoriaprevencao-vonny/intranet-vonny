-- Migração aplicada exclusivamente na homologação em 03/12/2026.
-- Para produção, adaptar a identidade do ambiente e testar; não aplicar diretamente.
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
      CASE WHEN ambiente IS DISTINCT FROM 'homologacao' OR lojas IS NULL OR perfis IS NULL OR lojas=0 OR perfis=0 THEN 'REVISAR'
           WHEN lojas<lojas_anteriores OR perfis<perfis_anteriores THEN 'REVISAR'
           ELSE 'REGISTRADO' END AS estado
    FROM comparado ORDER BY id DESC LIMIT 50
  )
  SELECT jsonb_build_object(
    'ambiente','homologacao',
    'escopo','unidades e perfis',
    'total',(SELECT count(*) FROM historico),
    'ultimo',(SELECT max(criado_em) FROM historico),
    'versoes',COALESCE((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.id DESC) FROM recentes r),'[]'::jsonb)
  ) INTO saida;
  RETURN saida;
END;
$function$;
REVOKE ALL ON FUNCTION vn_privado.vn_backup_status() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION vn_privado.vn_backup_status() TO authenticated;

CREATE OR REPLACE FUNCTION public.vn_backup_status()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  SELECT vn_privado.vn_backup_status()
$function$;
REVOKE ALL ON FUNCTION public.vn_backup_status() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.vn_backup_status() TO authenticated;
