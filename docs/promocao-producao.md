# Promoção da homologação para produção

Base validada de código: 1440dd0824420dbe3bbefe3526c00eb9fd09cb3d. Não mesclar antes de configurar e validar um projeto Supabase exclusivo de produção. O projeto de testes existente é explicitamente rejeitado tanto no frontend quanto na função de produção. O login de produção antigo é local e tem erro de sintaxe; a versão candidata usa Auth.

## Antes da publicação

- Criar ou conectar um projeto Supabase exclusivo de produção; verificar custo e autorização. Configurar somente a URL e a chave publishable em js/env.js. Nunca publicar service role.
- Configurar Auth, RLS, perfis, função de produção e backup por minuto; criar administrador oficial verificado sem copiar contas ou senhas de testes. Testar login, recuperação, cadastro, e-mail, reset, permissões, bloqueio de troca inicial e isolamento com dados fictícios autorizados.
- Exportar os dados oficiais do navegador de produção e revisar antes de importar para a futura base centralizada. Esta versão preserva as chaves locais de lojas, histórico e pontos existentes para evitar perda de dados; a origem do navegador pode conter misturas antigas. Não importar automaticamente os dados de homologação.
- A sincronização centralizada produção → homologação ainda depende da migração dos dados locais para as duas bases e de uma rotina unidirecional autorizada, sem sincronizar senhas, sessões ou credenciais. Recomenda-se origem web separada para isolar o armazenamento de forma robusta.
- O backup local das lojas verifica alterações a cada minuto enquanto a página estiver aberta; a retenção é de dez pontos automáticos. Backup no servidor requer implantação no projeto de produção. Nenhum dado real foi transferido por esta branch.
- Verificar aparência, funcionalidade e publicação em ambiente controlado antes do merge. A faixa e o favicon de homologação não são promovidos. Não publicar a configuração vazia.
