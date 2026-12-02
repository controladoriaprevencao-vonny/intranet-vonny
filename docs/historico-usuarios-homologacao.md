# Exclusão e restauração de usuários — homologação

2026-12-02. Escopo: somente Control 1. Não promover automaticamente para produção.

- Migração aplicada: `vn_historico_exclusao_usuarios_homologacao` (histórico no Supabase, RLS, RPC de preparação exclusiva do servidor e gatilhos de arquivamento e proteção do Master).
- Edge Function `vonny-homologacao-usuarios` v4 ativa, JWT obrigatório. A ação `excluir_usuario` verifica a sessão, o perfil administrativo e a correspondência entre Auth e perfil; a RPC prepara o histórico e desativa o perfil antes da exclusão pelo Auth Admin. A remoção em cascata marca a conclusão no histórico. Se a exclusão falhar, a conta fica inativa e a solicitação arquivada como pendente; não anunciar sucesso. Não copiar senhas nem tokens.
- Frontend em `01_homologacao/js/main.js` e `01_homologacao/modules/Administrativo/administrativo.html`. Restaurar preenche novo cadastro, exige revisão das visões e reutiliza o fluxo de criação e e-mail existente. Histórico mantém registros anteriores. A consulta mostra até 500 entradas recentes; paginação é uma melhoria futura.
- Verificado: sintaxe JS, função v4 ativa, RLS, ausência de inserção direta pelo cliente, RPC restrita ao service_role, recusa de exclusão do Master, duas contas originais ativas, histórico vazio. Não houve exclusão real durante a implantação.
- Aceite pendente: criar conta descartável, confirmar e-mail, excluir, confirmar ausência em Auth e perfil, conferir histórico, cadastrar novamente o mesmo e-mail e usuário, testar restauração em novo ciclo e primeira senha. Testar bloqueio de sessão antiga, falhas e concorrência antes de promoção.
- Produção permanece intacta. A promoção deverá adaptar a política de leitura de histórico e a proteção ao Master oficial de Control 2, preservando a função de e-mail de produção atualmente implantada (inclusive alteração manual da URL), e incluir o histórico nos backups conforme política de retenção aprovada. Não contratar serviços pagos.
