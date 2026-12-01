# Cadastro de usuários — homologação

A branch prepara cadastro de novas contas pelo formulário e troca de senha no primeiro acesso. Não publique a interface antes de instalar e validar a Edge Function no projeto correto.

## Implantação

1. Confirme que o projeto Supabase é `intranet-vonny-db` (ref `ugtfkulvalxmnxfwcoxk`). Se produção compartilhar o mesmo projeto, as contas e perfis também serão compartilhados. Use um projeto de teste separado se precisar de isolamento real.
2. Faça backup e confira o esquema e as políticas RLS existentes de `public.intranet_perfis`. A função espera os campos id (UUID do Auth), email, nome, usuario, cargo, departamento, status e visoes. Verifique unicidade de email e usuario. Não desative RLS.
3. Publique a função `vonny-homologacao-usuarios` a partir de `supabase/functions/vonny-homologacao-usuarios/index.ts`, com verificação JWT habilitada quando compatível com os tokens do projeto. A função valida o token novamente com Auth. As variáveis de ambiente SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY devem existir exclusivamente no ambiente de execução da função. Nunca copie a chave service role para o GitHub ou JavaScript público.
4. Teste com dados fictícios em projeto isolado antes de integrar esta branch. Confira que a função retorna 401 para token inválido, 403 para usuário sem perfil administrativo ativo e 201 para cadastro autorizado. Confira duplicidade e falhas de vinculação. Não teste em contas reais sem autorização.
5. Revise as políticas RLS dos dados e dos perfis: a flag de primeira troca é mantida em app_metadata, que não pode ser alterada pelo usuário, e bloqueia o acesso pela interface e o cadastro privilegiado na função. Políticas de banco devem impedir operações de contas com troca pendente conforme as regras de negócio, permitindo leitura do próprio perfil para login. Tokens antigos podem conter metadados desatualizados. A proteção dos demais módulos e arquivos estáticos não está demonstrada.
6. Após validar a função e as políticas, integre a branch. Abra a homologação e teste cadastro com e sem a opção de troca obrigatória. Teste recarregar a página antes da troca, senha fraca, nova senha diferente e novo login. Confirme que o administrador permanece conectado após criar uma conta.

## Comportamento

- O administrador gera uma senha e copia antes de salvar; entrega por canal seguro. Não há disparo automático de e-mail nesta entrega.
- Contas criadas por administrador recebem email_confirm: true; não é verificação de posse do e-mail. Confira a identidade e o endereço antes de criar.
- A opção de troca é habilitada para novos usuários. A edição de contas existentes continua com as credenciais gerenciadas pelo Auth.
- A Edge Function usa a API Auth para mudar a senha do próprio usuário autenticado e só depois limpa a flag. Caso a atualização do marcador falhe, suporte deve revisar a conta; não desative a obrigação sem confirmar a alteração.
- A chave privilegiada nunca vai ao navegador. A restrição de origem CORS não separa produção e homologação no mesmo domínio; a autorização real usa token e perfil ativo.
- Não há migração de esquema aplicada, deploy realizado, nem teste real de Auth ou RLS nesta branch. Teste do JavaScript: análise sintática.
