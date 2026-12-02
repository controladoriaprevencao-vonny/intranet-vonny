import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { montarEmailBoasVindasSerafimVonny } from "./email.ts";

// CORS is not an authorization boundary. Every POST validates the JWT and profile.
const origin = "https://controladoriaprevencao-vonny.github.io";
const cors = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
  "Cache-Control": "no-store",
};
function reply(status: number, message: string, extra: Record<string, unknown> = {}) {
  return new Response(JSON.stringify({ ok: status < 400, message, ...extra }), {
    status, headers: { ...cors, "Content-Type": "application/json" },
  });
}
// Reutiliza o endpoint de boas-vindas configurado na intranet original.
const webhookBoasVindas = "https://script.google.com/macros/s/AKfycbyn6H4r_WOwUKGch9WwpESbEOflyZuBcM8CfFRjiptDkQcebOLY9JCECTzsHDaN3xUN/exec";
const site = "https://controladoriaprevencao-vonny.github.io/intranet-vonny/";
async function enviarBoasVindas(db: ReturnType<typeof createClient>, alvo: any, reset = false): Promise<string> {
  if (alvo.status !== "ATIVO") return "inativo";
  try {
    const conta = await db.auth.admin.getUserById(alvo.id);
    if (conta.error || !conta.data.user || conta.data.user.email?.toLowerCase() !== alvo.email.toLowerCase()) return "falhou";
    const link = await db.auth.admin.generateLink({ type: "recovery", email: alvo.email });
    if (link.error || !link.data.properties?.hashed_token) return "falhou";
    const linkSenha = site + "#vn_recuperacao=" + encodeURIComponent(link.data.properties.hashed_token);
    const payload = montarEmailBoasVindasSerafimVonny({ ...alvo, linkSenha, reset });
    const response = await fetch(webhookBoasVindas, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...payload, usuario: {
        nome: alvo.nome, email: alvo.email, usuario: alvo.usuario, cargo: alvo.cargo,
        departamento: alvo.departamento, visoes: alvo.visoes
      }}),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok || response.url.includes("accounts.google.com")) return "falhou";
    const raw = await response.text();
    try {
      const body = JSON.parse(raw);
      if (body.ok === false || body.success === false || body.error || ["error","erro","failed"].includes(String(body.status).toLowerCase())) return "falhou";
      if (body.ok === true || body.success === true || ["ok","success","sent","sucesso"].includes(String(body.status).toLowerCase())) return "aceito";
    } catch { /* Existing Apps Script may return text rather than JSON. */ }
    if (/<!doctype html|<html/i.test(raw)) return "falhou";
    // HTTP success is not proof that a message reached the inbox.
    return "solicitado";
  } catch { return "falhou"; }
}
const views = ["inicio","controladoria","controladoria-agenda","controladoria-unidades","recebimento","recebimento-mercadorias","recebimento-avarias","financeiro","auditoria-lojas","auditoria-usuarios","auditoria-deposito-perdas","auditoria-depositos-multiplos","historico","administrativo","conhecendo-vonny"];
const strong = (s: unknown): s is string => typeof s === "string" &&
  s.length >= 12 && new TextEncoder().encode(s).length <= 72 &&
  /[A-Z]/.test(s) && /[a-z]/.test(s) && /[0-9]/.test(s) && /[^A-Za-z0-9]/.test(s);
// Random credential exists only in server memory; neither the admin nor the user receives it.
function credencialInterna() {
  return "Aa9!" + crypto.randomUUID() + crypto.randomUUID().slice(0, 16);
}
const str = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";
Deno.serve(async (req) => {
  if (req.headers.get("origin") !== origin) return reply(403, "Origem não autorizada.");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return reply(405, "Método não permitido.");
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    if (!url || !key || !anon || url !== "https://jbpckngsrpkkiibpevwb.supabase.co") return reply(503, "Configuração exclusiva de produção obrigatória.");
    const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return reply(401, "Sessão inválida.");
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) return reply(401, "Sessão inválida.");
    const user = data.user;
    const { data: perfil, error: profileError } = await db.from("intranet_perfis")
      .select("id,status,visoes").eq("id", user.id).maybeSingle();
    if (profileError) return reply(503, "Não foi possível verificar o perfil.");
    if (!perfil || perfil.status !== "ATIVO") return reply(403, "Perfil inativo.");
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return reply(400, "Solicitação inválida.");

    if (body.acao === "trocar_senha") {
      if (user.app_metadata?.vn_troca_obrigatoria !== true) return reply(409, "Não há troca obrigatória pendente.");
      if (!strong(body.senha)) return reply(400, "A nova senha precisa atender aos requisitos de segurança.");
      // Use the user's own token so Auth applies its normal password-change checks.
      // Do not clear the server-owned flag unless Auth confirms the password update.
      const changed = await fetch(url + "/auth/v1/user", {
        method: "PUT",
        headers: { Authorization: "Bearer " + token, apikey: anon, "Content-Type": "application/json" },
        body: JSON.stringify({ password: body.senha }),
      });
      if (!changed.ok) {
        const failure = await changed.json().catch(() => ({}));
        if (failure.code === "same_password" || failure.error_code === "same_password") {
          return reply(400, "Escolha uma senha diferente da atual.");
        }
        return reply(400, "O Auth não aceitou a nova senha. Confira os requisitos ou entre novamente.");
      }
      const { error: flagError } = await db.auth.admin.updateUserById(user.id, {
        app_metadata: { vn_troca_obrigatoria: false },
      });
      if (flagError) return reply(503, "Senha atualizada, mas a liberação não foi concluída. Entre novamente e solicite suporte.");
      return reply(200, "Senha alterada.");
    }

    if (!["criar_usuario","reenviar_email","resetar_senha","excluir_usuario"].includes(body.acao)) return reply(400, "Ação inválida.");
    if (user.app_metadata?.vn_troca_obrigatoria === true ||
        !Array.isArray(perfil.visoes) || !perfil.visoes.includes("administrativo")) {
      return reply(403, "Somente administradores ativos podem cadastrar usuários.");
    }
    if (body.acao === "excluir_usuario") {
      if (typeof body.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.id) || body.id === user.id) return reply(400, "Usuário inválido ou conta própria.");
      const { data: alvo, error: alvoError } = await db.from("intranet_perfis").select("id,email").eq("id", body.id).maybeSingle();
      if (alvoError || !alvo) return reply(404, "Perfil não encontrado.");
      const conta = await db.auth.admin.getUserById(alvo.id);
      if (conta.error || conta.data.user?.email?.toLowerCase() !== alvo.email.toLowerCase()) return reply(409, "Conta e perfil não correspondem.");
      const prep = await db.rpc("vn_preparar_exclusao_usuario", { alvo: alvo.id, autor: user.id });
      if (prep.error || prep.data !== true) return reply(403, "Não foi possível preparar a exclusão. Administrador Master protegido.");
      const result = await db.auth.admin.deleteUser(alvo.id, false);
      if (result.error) return reply(502, "Conta desativada e histórico preservado, mas Auth não confirmou a exclusão. Tente excluir novamente.");
      const hist = await db.from("intranet_usuarios_excluidos").select("excluido_em").eq("id", alvo.id).maybeSingle();
      if (hist.error || !hist.data?.excluido_em) return reply(503, "Auth concluiu a exclusão, mas o histórico precisa ser conferido.");
      return reply(200, "Usuário excluído e arquivado. E-mail liberado para novo cadastro.");
    }
    if (body.acao === "reenviar_email" || body.acao === "resetar_senha") {
      if (typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id)) return reply(400, "Usuário inválido.");
      const { data: alvo, error: alvoError } = await db.from("intranet_perfis")
        .select("id,email,nome,usuario,cargo,departamento,status,visoes").eq("id", body.id).maybeSingle();
      if (alvoError || !alvo) return reply(404, "Perfil não encontrado.");
      if (alvo.status !== "ATIVO") return reply(409, "Ative o usuário antes de enviar o e-mail.");
      if (body.acao === "resetar_senha") {
        if (alvo.id === user.id) return reply(409, "Peça a outro administrador para redefinir sua própria senha.");
        const conta = await db.auth.admin.getUserById(alvo.id);
        if (conta.error || !conta.data.user || conta.data.user.email?.toLowerCase() !== alvo.email.toLowerCase()) {
          return reply(409, "O e-mail do perfil não corresponde à conta de autenticação.");
        }
        const { error: resetError } = await db.auth.admin.updateUserById(alvo.id, {
          password: credencialInterna(),
          app_metadata: { vn_troca_obrigatoria: true },
        });
        if (resetError) return reply(502, "Não foi possível redefinir a senha. Nenhum envio foi solicitado.");
        const emailStatus = await enviarBoasVindas(db, alvo, true);
        // The reset is already applied even if delivery fails; do not report it as unperformed.
        return reply(200, "Senha redefinida. O usuário precisa definir outra.", { emailStatus, resetAplicado: true });
      }
      const emailStatus = await enviarBoasVindas(db, alvo);
      if (emailStatus === "falhou") return reply(502, "Não foi possível enviar o e-mail. Confira a integração de envio.");
      return reply(200, "Solicitação de e-mail processada.", { emailStatus });
    }
    const email = str(body.email, 254).toLowerCase();
    const nome = str(body.nome, 150);
    const usuario = str(body.usuario, 100).toLowerCase();
    const cargo = str(body.cargo, 150);
    const departamento = str(body.departamento, 150);
    const status = body.status;
    const visoes = body.visoes;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !nome || !usuario ||
        !["ATIVO","INATIVO"].includes(status) ||
        !Array.isArray(visoes) || !visoes.length || visoes.some(v => !views.includes(v))) return reply(400, "Confira os campos e as permissões.");
    // Refuse a duplicate profile before creating a new Auth account.
    const { data: duplicado, error: duplicateError } = await db.from("intranet_perfis")
      .select("id").eq("usuario", usuario).limit(1);
    if (duplicateError) return reply(503, "Não foi possível verificar o cadastro.");
    if (duplicado?.length) return reply(409, "Nome de usuário já cadastrado.");
    // Administrator-provisioned account; no public signup and no plaintext password column.
    const { data: criado, error: createError } = await db.auth.admin.createUser({
      email, password: credencialInterna(), email_confirm: true,
      app_metadata: { vn_troca_obrigatoria: true },
    });
    if (createError || !criado.user) return reply(400, "O Auth não aceitou o cadastro. Confira se o e-mail já existe e a política de senha.");
    const id = criado.user.id;
    const { error: insertError } = await db.from("intranet_perfis").insert({
      id, email, nome, usuario, cargo, departamento, status, visoes: [...new Set(visoes)],
    });
    if (insertError) {
      // Only undo the Auth account created by this request.
      const { error: rollbackError } = await db.auth.admin.deleteUser(id);
      if (rollbackError) return reply(503, "Falha no perfil e na reversão da nova conta. Consulte Authentication > Users antes de repetir.");
      return reply(409, "Não foi possível vincular o perfil. A nova conta foi revertida.");
    }
    const emailStatus = await enviarBoasVindas(db, { id, email, nome, usuario, cargo, departamento, status, visoes });
    return reply(201, "Usuário cadastrado com sucesso.", { emailStatus });
  } catch {
    return reply(500, "Falha no servidor. Não repita automaticamente; consulte o cadastro.");
  }
});
