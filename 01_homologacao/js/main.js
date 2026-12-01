// --- INICIALIZAÃ‡ÃƒO SEGURA E DINÃ‚MICA DO SUPABASE ---

function obterClienteSupabase() {

if (window._supabaseCliente) return window._supabaseCliente;



if (window.supabase) {

var urlSupabase = (typeof SUPABASE_URL !== 'undefined') ? SUPABASE_URL : 'https://ugtfkulvalxmnxfwcoxk.supabase.co';

var keySupabase = (typeof SUPABASE_ANON_KEY !== 'undefined') ? SUPABASE_ANON_KEY : 'sb_publishable_ZrcdM_MqA7aaBAPRiWLfxg_gl1kuVAR';


try {

window._supabaseCliente = window.supabase.createClient(urlSupabase, keySupabase);

return window._supabaseCliente;

} catch (e) {

console.error('Erro ao criar cliente Supabase:', e);

}

}

return null;

}





/* ==========================================================================

#region 1. CONFIGURAÃ‡Ã•ES GLOBAIS E CONSTANTES

========================================================================== */



const titles = {

'inicio': 'Intranet Corporativa & Hub de Ferramentas',

'controladoria': 'Controladoria / PrevenÃ§Ã£o de Perdas / InventÃ¡rios',

'controladoria-agenda': 'Agenda Controladoria - PrevenÃ§Ã£o',

'controladoria-unidades': 'Painel Geral de Unidades & Redes',

'recebimento': 'Setor de Recebimento & Lojas',

'financeiro': 'Planilhas Financeiras',

'historico': 'HistÃ³rico de Acessos e AÃ§Ãµes',

'administrativo': 'Administrativo â€” UsuÃ¡rios, VisÃµes e Backup'

};



const modulePaths = {

'controladoria': ['modules/Controladoria/controladoria.html', 'modules/controladoria.html'],

'controladoria-agenda': ['modules/Controladoria/controladoria-agenda.html', 'modules/controladoria-agenda.html'],

'controladoria-unidades': ['modules/Controladoria/controladoria-unidades.html', 'modules/controladoria-unidades.html'],

'recebimento': ['modules/Recebimento/recebimento.html', 'modules/recebimento.html'],

'financeiro': ['modules/financeiro.html'],

'administrativo': ['modules/Administrativo/administrativo.html', 'modules/administrativo.html']

};



window._VN_HISTORICO_KEY = 'vonny_controladoria_historico_v1';

window._VN_LOJAS_CUSTOM_KEY = 'vonny_controladoria_lojas_v3';

window._VN_PONTOS_KEY = 'vonny_controladoria_pontos_salvamento_v1';

window._VN_USUARIOS_KEY = 'vonny_intranet_usuarios_v1';

window._VN_SESSAO_KEY = 'vonny_intranet_sessao_v1';



window._VN_TODAS_VISOES = ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo'];

window._VN_MASCARA_SENHA_ATIVA = 'â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢';

window._VN_SENHA_EDITADA_NO_FORM = false;

window._VN_SENHAS_TEMP_REVELADAS_TABELA = {};



window._VN_ROTULOS_VISAO = {

'inicio': 'InÃ­cio',

'controladoria': 'Controladoria',

'recebimento': 'Recebimento',

'financeiro': 'Financeiro',

'historico': 'HistÃ³rico',

'administrativo': 'Administrativo'

};





/* #endregion */



/* ==========================================================================

#region 2. UTILITÃRIOS DE SEGURANÃ‡A E ESCAPE

========================================================================== */



function escaparHtmlEmail(s) {

return String(s == null ? '' : s)

.replace(/&/g, '&amp;')

.replace(/</g, '&lt;')

.replace(/>/g, '&gt;')

.replace(/"/g, '&quot;');

}



function escaparAtributoJs(val) {

return escaparHtmlEmail(JSON.stringify(String(val == null ? '' : val)));

}



// Convites e recuperaÃ§Ã£o sÃ£o enviados pelo Supabase Auth, nÃ£o pelo navegador.

window.reenviarEmailUsuarioVonny = function() {

alert('Use Authentication > Users no Supabase para enviar o convite ou a recuperaÃ§Ã£o.');

};



/* #endregion */



/* ==========================================================================

#region 4. CONTAS, SESSÃƒO, PERMISSÃ•ES E FORÃ‡A DE SENHA

========================================================================== */



// O banco Ã© a fonte de verdade dos perfis. Cache apenas em memÃ³ria.

var vnConta = null;

var vnUsuarios = [];

var vnRecuperacao = false;

var vnGeracaoSessao = 0;

var vnSessaoEmRestauracao = false;

var vnCamposPerfil = 'id,nome,email,usuario,cargo,departamento,status,visoes';

window.obterUsuariosVonny = function() { return vnUsuarios.slice(); };

window.obterSessaoAtualVonny = function() {

return vnConta ? { autenticado: true, usuario: vnConta.usuario, nome: vnConta.nome } : null;

};

window.obterContaLogadaVonny = function() { return vnConta; };

function vnErro(id, mensagem) {

var el = document.getElementById(id);

if (el) { el.textContent = mensagem; el.style.display = mensagem ? 'block' : 'none'; }

}

function vnLimparSessao() {

vnGeracaoSessao++;

vnConta = null;

vnUsuarios = [];

vnRecuperacao = false;

var app = document.getElementById('app-container');

if (app) app.replaceChildren();

window.atualizarInterfaceSessaoVonny();

}

async function vnCarregarUsuarios() {

if (!window.usuarioTemVisaoVonny('administrativo')) { vnUsuarios = []; return; }

var { data, error } = await obterClienteSupabase().from('intranet_perfis').select(vnCamposPerfil).order('nome');

if (error) throw error;

vnUsuarios = data || [];

}

async function vnRestaurarSessao(abrirModulo) {

var geracao = ++vnGeracaoSessao;

var db = obterClienteSupabase();

if (!db) throw new Error('Biblioteca ou configuraÃ§Ã£o do Supabase indisponÃ­vel.');

var { data, error } = await db.auth.getUser();

if (geracao !== vnGeracaoSessao) return false;

if (error || !data.user) { vnLimparSessao(); return false; }

var perfil = await db.from('intranet_perfis').select(vnCamposPerfil).eq('id', data.user.id).maybeSingle();

if (geracao !== vnGeracaoSessao) return false;

if (perfil.error) throw perfil.error;

if (!perfil.data || perfil.data.status !== 'ATIVO') {

await db.auth.signOut();

vnLimparSessao();

vnErro('vnLoginErro', 'Conta sem perfil ativo. Procure o administrador.');

return false;

}

vnConta = perfil.data;

vnUsuarios = [];

window.atualizarInterfaceSessaoVonny();

if (abrirModulo && !vnRecuperacao) {

var primeira = window.obterPrimeiraVisaoLiberadaVonny();

if (primeira) loadModule(primeira);

}

return true;

}



window.estaAutenticadoVonny = function() {

var conta = window.obterContaLogadaVonny();

if (!conta) return false;

return String(conta.status || 'ATIVO').toUpperCase() === 'ATIVO';

};



window.precisaTrocarSenhaVonny = function() { return vnRecuperacao; };





window.usuarioTemVisaoVonny = function(moduloOuChave) {

if (window.precisaTrocarSenhaVonny()) return false;

var conta = window.obterContaLogadaVonny();

if (!conta || String(conta.status || 'ATIVO').toUpperCase() !== 'ATIVO') return false;



var visoes = Array.isArray(conta.visoes) ? conta.visoes : [];

var chave = 'inicio';

if (!moduloOuChave || moduloOuChave === 'inicio') chave = 'inicio';

else if (String(moduloOuChave).indexOf('controladoria') === 0) chave = 'controladoria';

else if (moduloOuChave === 'recebimento') chave = 'recebimento';

else if (moduloOuChave === 'financeiro') chave = 'financeiro';

else if (moduloOuChave === 'historico') chave = 'historico';

else if (moduloOuChave === 'administrativo') chave = 'administrativo';



return visoes.indexOf(chave) !== -1;

};



window.obterPrimeiraVisaoLiberadaVonny = function() {

var conta = window.obterContaLogadaVonny();

if (!conta) return 'inicio';

var visoes = Array.isArray(conta.visoes) ? conta.visoes : [];

for (var i = 0; i < window._VN_TODAS_VISOES.length; i++) {

var v = window._VN_TODAS_VISOES[i];

if (visoes.indexOf(v) !== -1) return v;

}

return null;

};



window.avaliarForcaSenhaVonny = function(senhaNova, contaOuSenhaAtual) {

var s = String(senhaNova || '');



var checks = {

tamanho: s.length >= 12,

maiuscula: /[A-Z]/.test(s),

minuscula: /[a-z]/.test(s),

numero: /[0-9]/.test(s),

especial: /[^A-Za-z0-9]/.test(s),

diferente: true

};

checks.valida = checks.tamanho && checks.maiuscula && checks.minuscula && checks.numero && checks.especial && checks.diferente;

return checks;

};



window.validarIndicadoresSenhaVonny = function() {

var conta = window.obterContaLogadaVonny();

var inputNova = document.getElementById('vnNovaSenhaInput');

var nova = inputNova ? inputNova.value : '';

var res = window.avaliarForcaSenhaVonny(nova, conta || '');



function setRegra(id, ok, textoFixo) {

var el = document.getElementById(id);

if (!el) return;

if (ok) {

el.classList.add('vn-regra-ok');

el.innerHTML = '<i class="fa-solid fa-circle-check"></i> ' + textoFixo;

} else {

el.classList.remove('vn-regra-ok');

el.innerHTML = '<i class="fa-regular fa-circle"></i> ' + textoFixo;

}

}



setRegra('vnRegraTam', res.tamanho, 'MÃ­nimo de 12 caracteres');

setRegra('vnRegraMaiusc', res.maiuscula, 'Pelo menos 1 letra maiÃºscula (Aâ€“Z)');

setRegra('vnRegraMinusc', res.minuscula, 'Pelo menos 1 letra minÃºscula (aâ€“z)');

setRegra('vnRegraNumero', res.numero, 'Pelo menos 1 nÃºmero (0â€“9)');

setRegra('vnRegraEspecial', res.especial, 'Pelo menos 1 caractere especial (!@#$%&*...)');

var regraAntiga = document.getElementById('vnRegraDiferente');

if (regraAntiga) regraAntiga.style.display = 'none';



return res;

};



/* #endregion */



/* ==========================================================================

#region 5. CAPTCHA ANTI-ROBÃ” E CÃ“DIGO DE VERIFICAÃ‡ÃƒO POR E-MAIL

========================================================================== */



// A recuperaÃ§Ã£o de senha usa o link assinado do Supabase Auth.

function garantirControlesCodigoEmailNaTrocaSenha() {

['vnBlocoCodigoEmailTrocaSenha','vnBlocoCaptchaTrocaSenha','vnTrocaEmailDestino'].forEach(function(id) {

var el = document.getElementById(id); if (el) el.remove();

});

}

window.enviarCodigoVerificacaoEmailVonny = function() {

alert('Solicite um link de recuperaÃ§Ã£o pelo administrador do Supabase.');

};



/* #endregion */



/* ==========================================================================

#region 6. AUTENTICAÃ‡ÃƒO, LOGIN, LOGOUT E TROCA OBRIGATÃ“RIA DE SENHA

========================================================================== */



window.atualizarInterfaceSessaoVonny = function() {

var loginOverlay = document.getElementById('vnLoginOverlay');

var trocaOverlay = document.getElementById('vnTrocaSenhaOverlay');

var nomeSpan = document.getElementById('vnUsuarioLogadoNome');

var autenticado = window.estaAutenticadoVonny();

var precisaTrocar = autenticado && window.precisaTrocarSenhaVonny();

var conta = window.obterContaLogadaVonny();



if (loginOverlay) {

loginOverlay.style.display = autenticado ? 'none' : 'flex';

}

if (trocaOverlay) {


trocaOverlay.style.display = precisaTrocar ? 'flex' : 'none';

if (precisaTrocar) {

garantirControlesCodigoEmailNaTrocaSenha();

var sub = document.getElementById('vnTrocaSenhaSubtitulo');

if (sub && conta) {

sub.textContent = 'OlÃ¡, ' + (conta.nome || conta.usuario) + '! Defina sua nova senha segura.';



}

window.validarIndicadoresSenhaVonny();

}

}



if (nomeSpan) {

if (autenticado && conta) {

var cargoDept = [conta.cargo, conta.departamento].filter(Boolean).join(' â€¢ ');

nomeSpan.textContent = (conta.nome || conta.usuario) + (cargoDept ? ' (' + cargoDept + ')' : '');

} else {

nomeSpan.textContent = 'Equipe VonnÃ½';

}

}



window._VN_TODAS_VISOES.forEach(function(chave) {

var navEl = document.getElementById('nav-' + chave);

if (!navEl) return;

var liEl = navEl.parentElement;

var podeVer = autenticado && !precisaTrocar && window.usuarioTemVisaoVonny(chave);

if (liEl) {

liEl.style.display = podeVer ? '' : 'none';

} else {

navEl.style.display = podeVer ? '' : 'none';

}

});

};



window.realizarLoginVonny = async function(event) {

if (event) event.preventDefault();

var campoUsuario = document.getElementById('vnLoginUsuario');

var campoSenha = document.getElementById('vnLoginSenha');

var email = (campoUsuario ? campoUsuario.value : '').trim().toLowerCase();

var password = campoSenha ? campoSenha.value : '';

// Atalho de usuÃ¡rio apenas em homologaÃ§Ã£o. A senha continua validada pelo Auth.

var ehHomologacao = window.location.pathname.split('/').includes('01_homologacao');

if (ehHomologacao && email === 'admin') {

email = 'admin@vonny.com.br'; // Ajuste para o e-mail da conta de teste no Supabase.

}

if (!email.includes('@') || !password) {

vnErro('vnLoginErro', 'Informe seu e-mail cadastrado e sua senha.'); return;

}

if (vnSessaoEmRestauracao) return;

vnSessaoEmRestauracao = true;

try {

var db = obterClienteSupabase();

if (!db) throw new Error('Supabase indisponÃ­vel.');

var { error } = await db.auth.signInWithPassword({email, password});

if (error) { vnErro('vnLoginErro', 'E-mail ou senha invÃ¡lidos, ou acesso nÃ£o confirmado.'); return; }

vnRecuperacao = false;

if (await vnRestaurarSessao(true)) {

vnErro('vnLoginErro', '');

window.registrarHistoricoVonny('ACESSO', 'Login realizado.', 'LOGIN');

}

} catch (e) {

console.error('Falha no login:', e);

vnLimparSessao();

vnErro('vnLoginErro', 'NÃ£o foi possÃ­vel carregar seu perfil. Procure o administrador.');

} finally { if (campoSenha) campoSenha.value = ''; vnSessaoEmRestauracao = false; }

};

window.confirmarTrocaSenhaObrigatoriaVonny = async function(event) {

if (event) event.preventDefault();

if (!vnConta || !vnRecuperacao) return;

var nova = document.getElementById('vnNovaSenhaInput');

var conf = document.getElementById('vnConfirmarSenhaInput');

var senha = nova ? nova.value : '';

if (!window.avaliarForcaSenhaVonny(senha).valida || senha !== (conf ? conf.value : '')) {

vnErro('vnTrocaSenhaErro', 'Use 12 caracteres, maiÃºscula, minÃºscula, nÃºmero e sÃ­mbolo. Confirme a senha.'); return;

}

try {

var { error } = await obterClienteSupabase().auth.updateUser({password: senha});

if (error) throw error;

vnRecuperacao = false;

if (nova) nova.value = ''; if (conf) conf.value = '';

vnErro('vnTrocaSenhaErro', '');

await vnRestaurarSessao(true);

alert('Senha alterada com sucesso.');

} catch (e) { console.error(e); vnErro('vnTrocaSenhaErro', 'NÃ£o foi possÃ­vel alterar a senha. Solicite outro link.'); }

};

window.sairLoginVonny = async function() {

try {

var db = obterClienteSupabase();

if (db) { var { error } = await db.auth.signOut({scope:'local'}); if (error) throw error; }

vnLimparSessao();

} catch (e) { console.error(e); alert('NÃ£o foi possÃ­vel encerrar a sessÃ£o. Tente novamente.'); }

};

/* #endregion */

/* ==========================================================================

#region 7. GERENCIAMENTO DE USUÃRIOS

========================================================================== */





// NÃ£o gerar, recuperar ou revelar senhas de terceiros no navegador.

function vnAdministrarCredenciais() { alert('Gerencie senhas e convites em Authentication > Users no Supabase.'); }

window.bloquearCopiaSenhaMascaradaVonny = function() {};

window.ocultarCaixaSenhaTemporariaVonny = function() { var el=document.getElementById('vnCaixaSenhaTemp'); if(el) el.style.display='none'; };

window.copiarSenhaTemporariaVonny = vnAdministrarCredenciais;

window.copiarSenhaUsuarioTabelaVonny = vnAdministrarCredenciais;

window.alternarExibicaoSenhaTabelaVonny = vnAdministrarCredenciais;

window.aoDigitarSenhaFormularioVonny = function() {};

window.gerarSenhaSeguraUsuarioVonny = vnAdministrarCredenciais;

window.resetarSenhaUsuarioVonny = vnAdministrarCredenciais;



window.marcarTodasVisoesUsuarioVonny = function(marcar) {

document.querySelectorAll('.vn-chk-visao').forEach(function(chk) {

chk.checked = Boolean(marcar);

});

};



window.limparFormularioUsuarioVonny = function() {

var idEl = document.getElementById('vnUserIdEdicao');

var nomeEl = document.getElementById('vnUserNome');

var emailEl = document.getElementById('vnUserEmail');

var cargoEl = document.getElementById('vnUserCargo');

var deptEl = document.getElementById('vnUserDepartamento');

var loginEl = document.getElementById('vnUserLogin');

var senhaEl = document.getElementById('vnUserSenha');

var ocultaEl = document.getElementById('vnSenhaTempPendente');

var caixaTempEl = document.getElementById('vnCaixaSenhaTemp');

var lblSenhaEl = document.getElementById('vnLabelSenhaUsuario');

var hintEl = document.getElementById('vnHintSenhaUsuario');

var statusEl = document.getElementById('vnUserStatus');

var trocaEl = document.getElementById('vnUserTrocaObrigatoria');

var btnEl = document.getElementById('vnBtnSalvarUsuario');



window._VN_SENHA_EDITADA_NO_FORM = false;

if (ocultaEl) ocultaEl.value = '';

if (caixaTempEl) caixaTempEl.style.display = 'none';

if (idEl) idEl.value = '';

if (nomeEl) nomeEl.value = '';

if (emailEl) emailEl.value = '';

if (cargoEl) cargoEl.value = '';

if (deptEl) deptEl.value = '';

if (loginEl) loginEl.value = '';

if (senhaEl) { senhaEl.value = ''; senhaEl.placeholder = 'Gerenciada no Supabase Auth'; senhaEl.required = false; senhaEl.disabled = true; }

if (lblSenhaEl) lblSenhaEl.textContent = 'Credenciais no Supabase Auth';

if (hintEl) hintEl.textContent = 'Crie novas contas no painel do Supabase.';

if (statusEl) statusEl.value = 'ATIVO';

if (trocaEl) { trocaEl.checked = false; trocaEl.disabled = true; }

if (btnEl) btnEl.innerHTML = '<i class="fa-solid fa-user-check"></i> Cadastrar / Salvar UsuÃ¡rio';



document.querySelectorAll('.vn-chk-visao').forEach(function(chk) {

chk.checked = (chk.value === 'inicio');

});

};



window.editarUsuarioVonny = function(idUsuario) {

var alvo = vnUsuarios.find(function(u) { return u.id === idUsuario; });

if (!alvo || !window.usuarioTemVisaoVonny('administrativo')) return;

var campos = {vnUserIdEdicao:alvo.id,vnUserNome:alvo.nome,vnUserEmail:alvo.email,vnUserCargo:alvo.cargo,vnUserDepartamento:alvo.departamento,vnUserLogin:alvo.usuario,vnUserStatus:alvo.status};

Object.keys(campos).forEach(function(id){var el=document.getElementById(id); if(el) el.value=campos[id] || '';});

document.querySelectorAll('.vn-chk-visao').forEach(function(chk){chk.checked=alvo.visoes.includes(chk.value);});

['vnUserEmail','vnUserSenha','vnUserTrocaObrigatoria'].forEach(function(id){var el=document.getElementById(id); if(el) el.disabled=true;});

var senha=document.getElementById('vnUserSenha'); if(senha){senha.value=''; senha.placeholder='Gerenciada no Supabase Auth'; senha.required=false;}

var hint=document.getElementById('vnHintSenhaUsuario'); if(hint) hint.textContent='E-mail e senha sÃ£o gerenciados no painel do Supabase.';

var btn=document.getElementById('vnBtnSalvarUsuario'); if(btn) btn.textContent='Atualizar perfil';

var modal=document.getElementById('vnModalUsuario'); if(modal) modal.style.display='flex';

};



window.salvarUsuarioVonny = async function(event) {

if (event) event.preventDefault();

if (!window.usuarioTemVisaoVonny('administrativo')) return;

function valor(id) { var el=document.getElementById(id); return (el ? el.value : '').trim(); }

var id = valor('vnUserIdEdicao');

if (!id) { alert('Crie a conta em Authentication > Users e vincule seu perfil pelo SQL fornecido.'); return; }

if (id === vnConta.id) { alert('Seu prÃ³prio perfil deve ser alterado por outro administrador ou pelo painel.'); return; }

var visoes = Array.from(document.querySelectorAll('.vn-chk-visao:checked'), function(c){return c.value;});

var perfil = {nome:valor('vnUserNome'), usuario:valor('vnUserLogin').toLowerCase(), cargo:valor('vnUserCargo'), departamento:valor('vnUserDepartamento'), status:valor('vnUserStatus').toUpperCase(), visoes:visoes};

if (!perfil.nome || !perfil.usuario || !visoes.length) { alert('Preencha nome, usuÃ¡rio e visÃµes.'); return; }

try {

var {error} = await obterClienteSupabase().from('intranet_perfis').update(perfil).eq('id',id).select('id').single();

if (error) throw error;

await window.renderizarUsuariosVonny();

var modal = document.getElementById('vnModalUsuario'); if(modal) modal.style.display='none';

window.registrarHistoricoVonny('EDITAR','Atualizou perfil de '+perfil.usuario,'USUARIOS');

alert('Perfil atualizado no Supabase.');

} catch(e) { console.error(e); alert('Falha ao atualizar perfil: '+(e.message || 'erro desconhecido')); }

};

window.excluirUsuarioVonny = async function(id) {

if (!window.usuarioTemVisaoVonny('administrativo') || id === vnConta.id) return;

if (!confirm('Desativar este usuÃ¡rio? A conta continuarÃ¡ no Auth, mas perderÃ¡ o acesso Ã intranet.')) return;

try {

var {error} = await obterClienteSupabase().from('intranet_perfis').update({status:'INATIVO'}).eq('id',id).select('id').single();

if(error) throw error;

await window.renderizarUsuariosVonny();

window.registrarHistoricoVonny('EDITAR','Desativou um perfil.','USUARIOS');

} catch(e) { console.error(e); alert('NÃ£o foi possÃ­vel desativar o perfil.'); }

};



window.renderizarUsuariosVonny = async function() {

var corpo = document.getElementById('vnUsuariosCorpo');

if (!corpo || !window.usuarioTemVisaoVonny('administrativo')) return;

try { await vnCarregarUsuarios(); } catch(e) { console.error(e); corpo.textContent='Erro ao consultar perfis no Supabase.'; return; }

if (!window.usuarioTemVisaoVonny('administrativo') || !corpo.isConnected) return;

var usuarios = window.obterUsuariosVonny();



if (!usuarios.length) {

corpo.innerHTML = '<tr><td colspan="9" style="padding:14px;text-align:center;opacity:0.7;">Nenhum usuÃ¡rio cadastrado.</td></tr>';

return;

}



corpo.innerHTML = usuarios.map(function(u) {

var idArg = escaparAtributoJs(u.id);

var st = String(u.status || 'ATIVO').toUpperCase();

var stStyle = st === 'ATIVO'

? 'background:rgba(16,185,129,0.16);color:#10B981;'

: 'background:rgba(239,68,68,0.16);color:#EF4444;';

var trocaBadge = '<span style="opacity:0.65;font-size:11px;">Gerenciada pelo Supabase Auth</span>';



var visoesArr = Array.isArray(u.visoes) ? u.visoes : [];

var badgesVisoes = visoesArr.length

? visoesArr.map(function(v) {

var rotulo = window._VN_ROTULOS_VISAO[v] || v;

return '<span class="vn-perm-badge">' + escaparHtmlEmail(rotulo) + '</span>';

}).join('')

: '<span style="opacity:0.6;">Nenhuma visÃ£o</span>';



return '<tr style="border-bottom:1px solid var(--border-color);">' +

'<td style="padding:9px 12px;font-weight:600;">' + escaparHtmlEmail(u.nome) + '</td>' +

'<td style="padding:9px 12px;">' + escaparHtmlEmail(u.email || 'â€”') + '</td>' +

'<td style="padding:9px 12px;">' + escaparHtmlEmail(u.cargo || 'â€”') + '</td>' +

'<td style="padding:9px 12px;">' + escaparHtmlEmail(u.departamento || 'â€”') + '</td>' +

'<td style="padding:9px 12px;color:var(--primary);font-weight:600;">' + escaparHtmlEmail(u.usuario) + '</td>' +

'<td style="padding:9px 12px;"><span style="padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700;' + stStyle + '">' + escaparHtmlEmail(st) + '</span></td>' +

'<td style="padding:9px 12px;">' + trocaBadge + '</td>' +

'<td style="padding:9px 12px;">' + badgesVisoes + '</td>' +

'<td style="padding:9px 12px;white-space:nowrap;">' +

'<button type="button" onclick="window.editarUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:#3B82F6;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;">Editar</button>' +



'<button type="button" onclick="window.excluirUsuarioVonny(' + idArg + ')" style="padding:4px 9px;color:#EF4444;cursor:pointer;">Desativar</button>' +



'</td>' +

'</tr>';

}).join('');

};



/* #endregion */



/* ==========================================================================

#region 8. HISTÃ“RICO DE ACESSOS E AÃ‡Ã•ES

========================================================================== */



window.registrarHistoricoVonny = function(tipo, detalhe, lojaRef) {

try {

var lista = JSON.parse(localStorage.getItem(window._VN_HISTORICO_KEY) || '[]');

var agora = new Date();

var dataHora = agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR');

var sessao = window.obterSessaoAtualVonny();

var autor = sessao && sessao.usuario ? sessao.usuario : 'sistema';



lista.unshift({

id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),

dataHora: dataHora,

tipo: tipo || 'ACESSO',

loja: lojaRef || 'â€”',

detalhe: '[' + autor + '] ' + (detalhe || '')

});

if (lista.length > 500) lista = lista.slice(0, 500);

localStorage.setItem(window._VN_HISTORICO_KEY, JSON.stringify(lista));

if (typeof window.renderizarHistoricoVonny === 'function') {

window.renderizarHistoricoVonny();

}

} catch (e) {

console.error('Erro ao salvar histÃ³rico:', e);

}

};



window.renderizarHistoricoVonny = function() {

var corpo = document.getElementById('vnHistoricoCorpo');

if (!corpo) return;

var filtroTipo = (document.getElementById('vnFiltroTipoHist') || { value: '' }).value;

var busca = ((document.getElementById('vnBuscaHist') || { value: '' }).value || '').toLowerCase().trim();

var lista = JSON.parse(localStorage.getItem(window._VN_HISTORICO_KEY) || '[]');



var filtrada = lista.filter(function(item) {

var okTipo = !filtroTipo || item.tipo === filtroTipo;

var texto = ((item.dataHora || '') + ' ' + (item.tipo || '') + ' ' + (item.loja || '') + ' ' + (item.detalhe || '')).toLowerCase();

var okBusca = !busca || texto.indexOf(busca) !== -1;

return okTipo && okBusca;

});



if (!filtrada.length) {

corpo.innerHTML = '<tr><td colspan="4" style="padding:18px;text-align:center;opacity:0.7;">Nenhum registro encontrado no histÃ³rico.</td></tr>';

return;

}



var badgeMap = {

'ACESSO': 'background:rgba(59,130,246,0.15);color:#60A5FA;',

'ADICIONAR': 'background:rgba(16,185,129,0.15);color:#10B981;',

'EDITAR': 'background:rgba(245,158,11,0.15);color:#F59E0B;',

'EXCLUIR': 'background:rgba(239,68,68,0.15);color:#EF4444;',

'SALVAMENTO': 'background:rgba(139,92,246,0.15);color:#A78BFA;'

};



corpo.innerHTML = filtrada.map(function(item) {

var st = badgeMap[item.tipo] || 'background:rgba(228,40,126,0.15);color:var(--primary);';

return '<tr style="border-bottom:1px solid var(--border-color);">' +

'<td style="padding:10px 14px;white-space:nowrap;opacity:0.85;">' + escaparHtmlEmail(item.dataHora || '') + '</td>' +

'<td style="padding:10px 14px;"><span style="padding:3px 8px;border-radius:4px;font-size:11px;font-weight:bold;' + st + '">' + escaparHtmlEmail(item.tipo || 'ACESSO') + '</span></td>' +

'<td style="padding:10px 14px;font-weight:600;color:var(--primary);">' + escaparHtmlEmail(item.loja || 'â€”') + '</td>' +

'<td style="padding:10px 14px;">' + escaparHtmlEmail(item.detalhe || '') + '</td>' +

'</tr>';

}).join('');

};



window.limparHistoricoVonny = function() {

if (!confirm('Deseja realmente apagar todo o histÃ³rico de acessos e alteraÃ§Ãµes?')) return;

localStorage.removeItem(window._VN_HISTORICO_KEY);

window.registrarHistoricoVonny('EXCLUIR', 'HistÃ³rico de registros limpo manualmente.', 'Sistema');

};



/* #endregion */



/* ==========================================================================

#region 9. BACKUP E PONTOS DE SALVAMENTO (SNAPSHOTS)

========================================================================== */



window.obterPontosSalvamentoVonny = function() {

try {

var raw = localStorage.getItem(window._VN_PONTOS_KEY);

var arr = raw ? JSON.parse(raw) : [];

return Array.isArray(arr) ? arr : [];

} catch (e) {

return [];

}

};



window.salvarPontosSalvamentoVonny = function(lista) {

localStorage.setItem(window._VN_PONTOS_KEY, JSON.stringify(lista));

};



window.exportarBackupVonny = function() {

try {

var lojasAtuais = typeof window.obterLojasControladoriaVonny === 'function'

? window.obterLojasControladoriaVonny()

: JSON.parse(localStorage.getItem(window._VN_LOJAS_CUSTOM_KEY) || '[]');

var pontosAtuais = window.obterPontosSalvamentoVonny();

var historicoAtual = JSON.parse(localStorage.getItem(window._VN_HISTORICO_KEY) || '[]');

var usuariosAtuais = []; // Perfis e senhas nÃ£o fazem parte do backup local.





var agora = new Date();

var dataArq = agora.toISOString().slice(0, 10);

var payload = {

sistema: 'Vonny Cosmeticos - Controladoria',

exportadoEm: agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR'),

lojas: lojasAtuais,

pontosSalvamento: pontosAtuais,

historico: historicoAtual,

usuarios: usuariosAtuais



};



var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });

var url = URL.createObjectURL(blob);

var a = document.createElement('a');

a.href = url;

a.download = 'backup_vonny_controladoria_' + dataArq + '.json';

document.body.appendChild(a);

a.click();

document.body.removeChild(a);

URL.revokeObjectURL(url);



window.registrarHistoricoVonny(

'SALVAMENTO',

'Exportou backup (.json) com ' + lojasAtuais.length + ' lojas, ' + pontosAtuais.length + ' pontos e ' + usuariosAtuais.length + ' usuÃ¡rios.',

'ADMINISTRATIVO'

);

} catch (e) {

console.error('Erro ao exportar backup:', e);

alert('NÃ£o foi possÃ­vel exportar o backup.');

}

};



window.acionarImportarBackupVonny = function() {

var input = document.getElementById('vnInputImportarBackup');

if (!input) return;

input.value = '';

input.click();

};



window.importarBackupVonny = function(event) {

var input = event && event.target ? event.target : document.getElementById('vnInputImportarBackup');

var arquivo = input && input.files && input.files[0] ? input.files[0] : null;

if (!arquivo) return;



var leitor = new FileReader();

leitor.onload = function(e) {

try {

var dados = JSON.parse(String(e.target && e.target.result ? e.target.result : ''));

var lojasImportadas = Array.isArray(dados)

? dados

: (dados && Array.isArray(dados.lojas) ? dados.lojas : null);



if (!lojasImportadas) {

alert('Arquivo de backup invÃ¡lido: lista de lojas nÃ£o encontrada.');

return;

}



var pontosImportados = (!Array.isArray(dados) && dados && Array.isArray(dados.pontosSalvamento))

? dados.pontosSalvamento

: null;

var historicoImportado = (!Array.isArray(dados) && dados && Array.isArray(dados.historico))

? dados.historico

: null;



var msgConfirm = 'Importar "' + arquivo.name + '" com ' + lojasImportadas.length + ' lojas? Isso substituirÃ¡ os dados atuais deste ambiente no navegador.';

if (!confirm(msgConfirm)) return;



localStorage.setItem(window._VN_LOJAS_CUSTOM_KEY, JSON.stringify(lojasImportadas));

if (pontosImportados !== null) {

window.salvarPontosSalvamentoVonny(pontosImportados);

}

if (historicoImportado !== null) {

localStorage.setItem(window._VN_HISTORICO_KEY, JSON.stringify(historicoImportado));

}



if (typeof window.aplicarListaLojasControladoriaVonny === 'function') {

window.aplicarListaLojasControladoriaVonny(lojasImportadas);

}

if (typeof window.renderizarPontosSalvamentoVonny === 'function') {

window.renderizarPontosSalvamentoVonny();

}

if (typeof window.renderizarUsuariosVonny === 'function') {

window.renderizarUsuariosVonny();

}

window.atualizarInterfaceSessaoVonny();



window.registrarHistoricoVonny(

'SALVAMENTO',

'Importou backup "' + arquivo.name + '" com ' + lojasImportadas.length + ' lojas.',

'ADMINISTRATIVO'

);

alert('Backup importado com sucesso (' + lojasImportadas.length + ' lojas)!');

} catch (err) {

console.error('Erro ao importar backup:', err);

alert('Erro ao ler o arquivo JSON. Verifique se o arquivo nÃ£o estÃ¡ corrompido.');

}

};

leitor.readAsText(arquivo, 'utf-8');

};



window.fixarPontoSalvamentoVonny = function() {

var lojasAtuais = typeof window.obterLojasControladoriaVonny === 'function'

? window.obterLojasControladoriaVonny()

: JSON.parse(localStorage.getItem(window._VN_LOJAS_CUSTOM_KEY) || '[]');



var rotuloPadrao = 'Ponto ' + new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR');

var nomeDigitado = prompt('Nome ou observaÃ§Ã£o para este ponto de salvamento:', rotuloPadrao);

if (nomeDigitado === null) return;



var nomePonto = (nomeDigitado || '').trim() || rotuloPadrao;

var agora = new Date();

var dataHora = agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR');



var pontos = window.obterPontosSalvamentoVonny();

pontos.unshift({

id: 'ponto_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),

dataHora: dataHora,

nome: nomePonto,

quantidade: lojasAtuais.length,

lojas: lojasAtuais

});

if (pontos.length > 50) pontos = pontos.slice(0, 50);

window.salvarPontosSalvamentoVonny(pontos);



if (typeof window.renderizarPontosSalvamentoVonny === 'function') {

window.renderizarPontosSalvamentoVonny();

}

window.registrarHistoricoVonny(

'SALVAMENTO',

'Fixou ponto de salvamento "' + nomePonto + '" com ' + lojasAtuais.length + ' lojas.',

'ADMINISTRATIVO'

);

alert('Ponto de salvamento "' + nomePonto + '" fixado com sucesso!');

};



window.abrirResumoPontoSalvamentoVonny = function(idPonto) {

var overlay = document.getElementById('vnModalResumoOverlay');

var titulo = document.getElementById('vnResumoTitulo');

var subtitulo = document.getElementById('vnResumoSubtitulo');

var conteudo = document.getElementById('vnResumoConteudo');

if (!overlay || !conteudo) return;



var pontos = window.obterPontosSalvamentoVonny();

var alvo = pontos.find(function(p) { return p.id === idPonto; });

if (!alvo) {

alert('Ponto de salvamento nÃ£o encontrado.');

return;

}



var lojas = Array.isArray(alvo.lojas) ? alvo.lojas : [];

var qtdTotal = lojas.length;

var qtdAtivas = 0;

var qtdEncerradas = 0;

var qtdInaugurar = 0;



var porRegiao = {};

var porRegional = {};

var porGerente = {};

var porEstado = {};



function inc(mapa, chave) {

var k = (chave || '').trim() || 'NÃ£o informado';

mapa[k] = (mapa[k] || 0) + 1;

}



lojas.forEach(function(loja) {

var st = String(loja.status || 'ATIVO').toUpperCase().trim();

if (st === 'ATIVO') qtdAtivas++;

else if (st === 'ENCERRADA') qtdEncerradas++;

else if (st === 'A INAUGURAR') qtdInaugurar++;



inc(porRegiao, loja.regiao);

inc(porRegional, loja.regional || loja.nRegional);

inc(porGerente, loja.gerente);

inc(porEstado, loja.estado);

});



function renderGrupo(tituloGrupo, mapa) {

var chaves = Object.keys(mapa).sort(function(a, b) {

return mapa[b] - mapa[a] || a.localeCompare(b, 'pt-BR');

});

var itensHtml = chaves.length

? chaves.map(function(k) {

return '<div class="vn-resumo-item"><span>' + escaparHtmlEmail(k) + '</span><strong>' + mapa[k] + '</strong></div>';

}).join('')

: '<div style="opacity:0.65;">Sem dados</div>';

return '<div class="vn-resumo-card"><h4>' + escaparHtmlEmail(tituloGrupo) + '</h4>' + itensHtml + '</div>';

}



var linhasLojas = lojas.length

? lojas.map(function(l) {

var st = escaparHtmlEmail((l.status || 'ATIVO').toUpperCase().trim());

return '<tr style="border-bottom:1px solid var(--border-color);">' +

'<td style="padding:7px 10px;font-weight:700;color:var(--primary);">' + escaparHtmlEmail(l.codigo || l.numeroLoja) + '</td>' +

'<td style="padding:7px 10px;">' + escaparHtmlEmail(l.nome || l.local) + '</td>' +

'<td style="padding:7px 10px;">' + escaparHtmlEmail(l.estado) + '</td>' +

'<td style="padding:7px 10px;">' + escaparHtmlEmail(l.regional || l.nRegional) + '</td>' +

'<td style="padding:7px 10px;">' + escaparHtmlEmail(l.gerente) + '</td>' +

'<td style="padding:7px 10px;font-weight:600;">' + st + '</td>' +

'</tr>';

}).join('')

: '<tr><td colspan="6" style="padding:14px;text-align:center;opacity:0.7;">Nenhuma loja registrada neste ponto.</td></tr>';



if (titulo) titulo.textContent = 'Resumo: ' + (alvo.nome || 'Ponto de Salvamento');

if (subtitulo) subtitulo.textContent = 'Fixado em ' + (alvo.dataHora || 'â€”') + ' â€¢ Total registrado: ' + qtdTotal + ' lojas';



conteudo.innerHTML =

'<div class="vn-resumo-kpis">' +

'<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">Total de Lojas</span><span class="vn-resumo-kpi-val" style="color:var(--primary);">' + qtdTotal + '</span></div>' +

'<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">Ativas</span><span class="vn-resumo-kpi-val" style="color:#10B981;">' + qtdAtivas + '</span></div>' +

'<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">Encerradas</span><span class="vn-resumo-kpi-val" style="color:#EF4444;">' + qtdEncerradas + '</span></div>' +

'<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">A Inaugurar</span><span class="vn-resumo-kpi-val" style="color:#F59E0B;">' + qtdInaugurar + '</span></div>' +

'</div>' +

'<div class="vn-resumo-grupos">' +

renderGrupo('Por RegiÃ£o', porRegiao) +

renderGrupo('Por Regional', porRegional) +

renderGrupo('Por Gerente', porGerente) +

renderGrupo('Por Estado (UF)', porEstado) +

'</div>' +

'<div style="font-size:12px;font-weight:600;margin-bottom:6px;opacity:0.85;">Unidades incluÃ­das no ponto (' + qtdTotal + ')</div>' +

'<div style="background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;overflow:auto;max-height:220px;">' +

'<table style="width:100%;border-collapse:collapse;text-align:left;font-size:12px;">' +

'<thead><tr style="border-bottom:1px solid var(--border-color);position:sticky;top:0;background:var(--bg-main);">' +

'<th style="padding:7px 10px;">CÃ³digo</th>' +

'<th style="padding:7px 10px;">Unidade</th>' +

'<th style="padding:7px 10px;">UF</th>' +

'<th style="padding:7px 10px;">Regional</th>' +

'<th style="padding:7px 10px;">Gerente</th>' +

'<th style="padding:7px 10px;">Status</th>' +

'</tr></thead>' +

'<tbody>' + linhasLojas + '</tbody>' +

'</table>' +

'</div>';



overlay.style.display = 'flex';

window.registrarHistoricoVonny(

'ACESSO',

'Visualizou o resumo do ponto de salvamento "' + (alvo.nome || '') + '" (' + qtdTotal + ' lojas).',

'ADMINISTRATIVO'

);

};



window.fecharResumoPontoSalvamentoVonny = function() {

var overlay = document.getElementById('vnModalResumoOverlay');

if (overlay) overlay.style.display = 'none';

};



window.restaurarPontoSalvamentoVonny = function(idPonto) {

var pontos = window.obterPontosSalvamentoVonny();

var alvo = pontos.find(function(p) { return p.id === idPonto; });

if (!alvo) return;

if (!confirm('Restaurar o painel da Controladoria para o ponto "' + alvo.nome + '" (' + alvo.dataHora + ')?')) return;



localStorage.setItem(window._VN_LOJAS_CUSTOM_KEY, JSON.stringify(alvo.lojas || []));

if (typeof window.aplicarListaLojasControladoriaVonny === 'function') {

window.aplicarListaLojasControladoriaVonny(alvo.lojas || []);

}

window.registrarHistoricoVonny(

'EDITAR',

'Restaurou o painel da Controladoria para o ponto "' + alvo.nome + '" (' + alvo.dataHora + ').',

'ADMINISTRATIVO'

);

alert('Painel restaurado para o ponto "' + alvo.nome + '"!');

};



window.excluirPontoSalvamentoVonny = function(idPonto) {

var pontos = window.obterPontosSalvamentoVonny();

var alvo = pontos.find(function(p) { return p.id === idPonto; });

if (!alvo) return;

if (!confirm('Excluir o ponto de salvamento "' + alvo.nome + '"?')) return;



var novaLista = pontos.filter(function(p) { return p.id !== idPonto; });

window.salvarPontosSalvamentoVonny(novaLista);

window.renderizarPontosSalvamentoVonny();

window.registrarHistoricoVonny(

'EXCLUIR',

'Removeu o ponto de salvamento "' + alvo.nome + '".',

'ADMINISTRATIVO'

);

};



window.renderizarPontosSalvamentoVonny = function() {

var corpo = document.getElementById('vnPontosSalvamentoCorpo');

if (!corpo) return;

var pontos = window.obterPontosSalvamentoVonny();



if (!pontos.length) {

corpo.innerHTML = '<tr><td colspan="4" style="padding:18px;text-align:center;opacity:0.7;">Nenhum ponto de salvamento fixado ainda. Use o botÃ£o "Fixar Ponto de Salvamento" na Controladoria ou aqui.</td></tr>';

return;

}



corpo.innerHTML = pontos.map(function(p) {

var idArg = escaparAtributoJs(p.id);

return '<tr style="border-bottom:1px solid var(--border-color);">' +

'<td style="padding:10px 14px;white-space:nowrap;opacity:0.85;">' + escaparHtmlEmail(p.dataHora || '') + '</td>' +

'<td style="padding:10px 14px;font-weight:600;">' + escaparHtmlEmail(p.nome || '') + '</td>' +

'<td style="padding:10px 14px;color:var(--primary);font-weight:600;">' + Number(p.quantidade || 0) + ' lojas</td>' +

'<td style="padding:10px 14px;white-space:nowrap;">' +

'<button type="button" onclick="window.abrirResumoPontoSalvamentoVonny(' + idArg + ')" style="padding:5px 10px;background:#3B82F6;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;margin-right:6px;"><i class="fa-solid fa-file-lines"></i> Resumo</button>' +

'<button type="button" onclick="window.restaurarPontoSalvamentoVonny(' + idArg + ')" style="padding:5px 10px;background:#10B981;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;margin-right:6px;"><i class="fa-solid fa-rotate-left"></i> Restaurar</button>' +

'<button type="button" onclick="window.excluirPontoSalvamentoVonny(' + idArg + ')" style="padding:5px 10px;background:rgba(239,68,68,0.15);color:#EF4444;border:1px solid rgba(239,68,68,0.4);border-radius:5px;cursor:pointer;font-size:12px;"><i class="fa-solid fa-trash"></i> Excluir</button>' +

'</td>' +

'</tr>';

}).join('');

};



/* #endregion */



/* ==========================================================================

#region 10. NAVEGAÃ‡ÃƒO PRINCIPAL, CARREGAMENTO DE MÃ“DULOS E TEMA

========================================================================== */



function buscarHtmlComFallback(caminhos, idx) {

idx = idx || 0;

if (idx >= caminhos.length) {

return Promise.reject(new Error('MÃ³dulo nÃ£o encontrado'));

}

return fetch(caminhos[idx] + '?v=' + Date.now()).then(function(response) {

if (!response.ok) return buscarHtmlComFallback(caminhos, idx + 1);

return response.text().then(function(texto) {

var limpo = (texto || '').trim();

if (/<!doctype\s+html/i.test(limpo) || /<html[\s>]/i.test(limpo) || /<aside[\s>]/i.test(limpo)) {

return buscarHtmlComFallback(caminhos, idx + 1);

}

return texto;

});

});

}



function loadModule(moduleName, event) {

if (event) event.preventDefault();



if (typeof window.estaAutenticadoVonny === 'function' && !window.estaAutenticadoVonny()) {

window.atualizarInterfaceSessaoVonny();

return;

}



if (typeof window.precisaTrocarSenhaVonny === 'function' && window.precisaTrocarSenhaVonny()) {

window.atualizarInterfaceSessaoVonny();

return;

}



window.atualizarInterfaceSessaoVonny();



if (!window.usuarioTemVisaoVonny(moduleName)) {

var permitida = window.obterPrimeiraVisaoLiberadaVonny();

if (permitida && permitida !== moduleName) {

loadModule(permitida);

return;

}

document.getElementById('header-title').innerText = 'Acesso Restrito';

document.getElementById('app-container').innerHTML = `

<div class="section-title"><i class="fa-solid fa-lock"></i> VisÃ£o NÃ£o Liberada</div>

<p style="opacity: 0.8; font-size: 14px;">Seu usuÃ¡rio nÃ£o tem permissÃ£o para visualizar este mÃ³dulo.</p>

`;

return;

}



document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));

const navKey = moduleName.startsWith('controladoria') ? 'controladoria' : moduleName;

const activeNav = document.getElementById('nav-' + navKey);

if (activeNav) activeNav.classList.add('active');



document.getElementById('header-title').innerText = titles[moduleName] || titles[navKey] || 'Intranet Corporativa';



if (moduleName === 'historico') {

document.getElementById('app-container').innerHTML = `

<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">

<div class="section-title" style="margin-bottom:0;border-bottom:none;padding-bottom:0;">

<i class="fa-solid fa-clock-rotate-left"></i> HistÃ³rico de Acessos e MovimentaÃ§Ãµes

</div>

<button type="button" class="btn-voltar" onclick="loadModule('inicio', event)">

<i class="fa-solid fa-house"></i> PÃ¡gina Inicial

</button>

</div>

<div style="border-bottom:2px solid var(--pink-light);margin-bottom:16px;"></div>

<div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:10px;padding:14px;margin-bottom:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;">

<input type="text" id="vnBuscaHist" oninput="window.renderizarHistoricoVonny()" placeholder="Buscar loja, aÃ§Ã£o ou descriÃ§Ã£o..." style="flex:1;min-width:200px;padding:8px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:6px;color:inherit;font-size:13px;">

<select id="vnFiltroTipoHist" onchange="window.renderizarHistoricoVonny()" style="padding:8px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:6px;color:inherit;font-size:13px;">

<option value="">Todas as aÃ§Ãµes</option>

<option value="ACESSO">Acessos</option>

<option value="ADICIONAR">AdiÃ§Ãµes</option>

<option value="EDITAR">AlteraÃ§Ãµes</option>

<option value="EXCLUIR">ExclusÃµes</option>

<option value="SALVAMENTO">Pontos de Salvamento</option>

</select>

<button type="button" onclick="window.limparHistoricoVonny()" style="padding:8px 14px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:13px;font-weight:500;">

<i class="fa-solid fa-trash"></i> Limpar HistÃ³rico

</button>

</div>

<div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:10px;overflow-y:auto;max-height:65vh;">

<table style="width:100%;border-collapse:collapse;text-align:left;font-size:13px;">

<thead>

<tr style="border-bottom:1px solid var(--border-color);position:sticky;top:0;background:var(--bg-card);z-index:1;">

<th style="padding:12px 14px;">Data / Hora</th>

<th style="padding:12px 14px;">Tipo</th>

<th style="padding:12px 14px;">Unidade / Origem</th>

<th style="padding:12px 14px;">DescriÃ§Ã£o</th>

</tr>

</thead>

<tbody id="vnHistoricoCorpo"></tbody>

</table>

</div>

`;

window.renderizarHistoricoVonny();

window.registrarHistoricoVonny('ACESSO', 'Acessou a aba HistÃ³rico de Acessos e AÃ§Ãµes.', 'HISTORICO');

return;

}



if (moduleName === 'inicio') {

var podeControladoria = window.usuarioTemVisaoVonny('controladoria');

var podeRecebimento = window.usuarioTemVisaoVonny('recebimento');

var podeFinanceiro = window.usuarioTemVisaoVonny('financeiro');



var cardsHtml = '';

if (podeControladoria) {

cardsHtml += `

<div onclick="loadModule('controladoria', event)" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-3px)';" onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)';">

<div style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px;">

<div style="width: 44px; height: 44px; background: rgba(228, 40, 126, 0.15); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--primary); font-size: 18px;">

<i class="fa-solid fa-shield-halved"></i>

</div>

<h3 style="font-size: 16px; color: var(--text-main); margin: 0;">Controladoria / PrevenÃ§Ã£o</h3>

</div>

<p style="font-size: 12px; color: var(--text-main); opacity: 0.7; margin: 0; line-height: 1.5;">GestÃ£o de inventÃ¡rios, prevenÃ§Ã£o de perdas e auditoria de unidades.</p>

</div>

`;

}

if (podeRecebimento) {

cardsHtml += `

<div onclick="loadModule('recebimento', event)" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-3px)';" onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)';">

<div style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px;">

<div style="width: 44px; height: 44px; background: rgba(228, 40, 126, 0.15); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--primary); font-size: 18px;">

<i class="fa-solid fa-boxes-packing"></i>

</div>

<h3 style="font-size: 16px; color: var(--text-main); margin: 0;">Setor de Recebimento</h3>

</div>

<p style="font-size: 12px; color: var(--text-main); opacity: 0.7; margin: 0; line-height: 1.5;">Controle unificado de recebimento de mercadorias das 37 lojas.</p>

</div>

`;

}

if (podeFinanceiro) {

cardsHtml += `

<div onclick="loadModule('financeiro', event)" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-3px)';" onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)';">

<div style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px;">

<div style="width: 44px; height: 44px; background: rgba(228, 40, 126, 0.15); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--primary); font-size: 18px;">

<i class="fa-solid fa-wallet"></i>

</div>

<h3 style="font-size: 16px; color: var(--text-main); margin: 0;">Planilhas Financeiras</h3>

</div>

<p style="font-size: 12px; color: var(--text-main); opacity: 0.7; margin: 0; line-height: 1.5;">Acompanhamento de relatÃ³rios orÃ§amentÃ¡rios e fluxo corporativo.</p>

</div>

`;

}



document.getElementById('app-container').innerHTML = `

<div style="max-width: 1000px; margin: 0 auto; padding: 20px;">

<div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 16px; padding: 30px; margin-bottom: 30px; position: relative; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.08); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 30px;">

<div style="flex: 1; min-width: 280px;">

<span style="display: inline-block; background: rgba(228, 40, 126, 0.15); color: var(--primary); padding: 6px 16px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 16px;">

<i class="fa-solid fa-gem"></i> Portal Oficial VonnÃ½ CosmÃ©ticos

</span>

<h2 style="font-size: 26px; color: var(--text-main); margin-bottom: 12px; font-weight: 700;">

OlÃ¡, Equipe! Ã‰ um prazer ter vocÃª aqui. âœ¨

</h2>

<p style="font-size: 14px; color: var(--text-main); opacity: 0.85; line-height: 1.6; margin-bottom: 0;">

Este Ã© o seu hub centralizado de inteligÃªncia operacional. Navegue com agilidade pelas ferramentas de controle, acompanhe os inventÃ¡rios e acesse as planilhas estratÃ©gicas de todas as unidades.

</p>

</div>

<div style="display: flex; flex-direction: column; align-items: center; text-align: center; margin: 0 auto;">

<div style="width: 180px; height: auto; max-height: 200px; border-radius: 12px; overflow: hidden; margin-bottom: 6px; box-shadow: 0 6px 20px rgba(0,0,0,0.2);">

<img src="assets/serafim.jpg" alt="Avatar Serafim" style="width: 100%; height: auto; object-fit: contain; display: block;" onerror="this.onerror=null; this.src='assets/serafim.png';">

</div>

<span style="font-size: 12px; font-weight: bold; color: var(--text-main); letter-spacing: 0.5px;">SERAFIM</span>

<span style="font-size: 11px; color: var(--text-main); opacity: 0.7;">SerÃ¡ fim das perdas</span>

</div>

</div>

${cardsHtml ? `

<div style="margin-bottom: 16px; font-size: 14px; font-weight: bold; color: var(--primary); display: flex; align-items: center; gap: 8px;">

<i class="fa-solid fa-compass"></i> Acesso RÃ¡pido aos Departamentos

</div>

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px;">

${cardsHtml}

</div>

` : ''}

</div>

`;

window.registrarHistoricoVonny('ACESSO', 'Acessou o mÃ³dulo: ' + (titles.inicio || 'InÃ­cio'), 'INICIO');

return;

}



const caminhos = modulePaths[moduleName] || [`modules/${moduleName}.html`];



buscarHtmlComFallback(caminhos)

.then(html => {

document.getElementById('app-container').innerHTML = html;


if (moduleName === 'controladoria-unidades' && typeof window.initControladoriaLojasVonny === 'function') {

window.initControladoriaLojasVonny();

}



if (moduleName === 'administrativo') {

if (typeof window.renderizarPontosSalvamentoVonny === 'function') {

window.renderizarPontosSalvamentoVonny();

}

if (typeof window.renderizarUsuariosVonny === 'function') {

window.renderizarUsuariosVonny();

}

}

window.registrarHistoricoVonny('ACESSO', 'Acessou o mÃ³dulo: ' + (titles[moduleName] || titles[navKey] || moduleName), moduleName.toUpperCase());

})

.catch(() => {

document.getElementById('app-container').innerHTML = `

<div class="section-title"><i class="fa-solid fa-triangle-exclamation"></i> MÃ³dulo em Desenvolvimento</div>

<p style="opacity: 0.8; font-size: 14px;">O conteÃºdo para este departamento estÃ¡ sendo estruturado.</p>

`;

});

}



function abrirAgendaControladoria() {

loadModule('controladoria-agenda');

}



function abrirPainelLojas() {

loadModule('controladoria-unidades');

}



function voltarMenuControladoria() {

loadModule('controladoria');

}



function toggleTheme() {

const html = document.documentElement;

const themeIcon = document.getElementById('themeIcon');

const themeText = document.getElementById('themeText');



if (html.getAttribute('data-theme') === 'dark') {

html.setAttribute('data-theme', 'light');

if (themeIcon) themeIcon.className = 'fa-solid fa-moon';

if (themeText) themeText.innerText = 'Modo Escuro';

} else {

html.setAttribute('data-theme', 'dark');

if (themeIcon) themeIcon.className = 'fa-solid fa-sun';

if (themeText) themeText.innerText = 'Modo Claro';

}

}



async function vnInicializar() {

// Elimina dados de autenticaÃ§Ã£o legados, sem alterar lojas ou histÃ³rico.

try {

['vonny_intranet_usuarios_v1','vn_usuario_logado'].forEach(function(k){localStorage.removeItem(k);});

['vonny_intranet_sessao_v1','vn_sessao_ativa_v1'].forEach(function(k){sessionStorage.removeItem(k);});

} catch(e) { console.error(e); }

var campo = document.getElementById('vnLoginUsuario');

if(campo) { campo.placeholder='E-mail cadastrado'; campo.type='email'; }

window.atualizarInterfaceSessaoVonny();

var db = obterClienteSupabase();

if(!db) { vnErro('vnLoginErro','Supabase nÃ£o carregado. Confira a configuraÃ§Ã£o e a ordem dos scripts.'); return; }

db.auth.onAuthStateChange(function(event, session) {

if (event === 'PASSWORD_RECOVERY') vnRecuperacao = true;

if (event === 'SIGNED_OUT') { vnLimparSessao(); return; }

if (event === 'INITIAL_SESSION' || event === 'PASSWORD_RECOVERY') {

if (!session) return;

setTimeout(async function(){

if (vnSessaoEmRestauracao) return;

vnSessaoEmRestauracao = true;

try { await vnRestaurarSessao(true); }

catch(e) { console.error(e); vnLimparSessao(); vnErro('vnLoginErro','NÃ£o foi possÃ­vel restaurar a sessÃ£o.'); }

finally { vnSessaoEmRestauracao = false; }

},0);

}

});

}

if (document.readyState === 'complete') vnInicializar();

else window.addEventListener('load', vnInicializar, {once:true});



/* #endregion */



/* ==========================================================================

#region 11. MÃ“DULO RECEBIMENTO & VISUALIZADOR DE PLANILHAS

========================================================================== */



window.irParaLojasRecebimento = function() {

var menu = document.getElementById('recebimento-menu');

var lojas = document.getElementById('recebimento-lojas');

var vis = document.getElementById('recebimento-visualizar');

var avarias = document.getElementById('recebimento-avarias');

var breadcrumb = document.getElementById('recebimentoBreadcrumb');

if (menu) menu.style.display = 'none';

if (vis) vis.style.display = 'none';

if (avarias) avarias.style.display = 'none';

if (lojas) lojas.style.display = 'flex';

if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span> &gt; <span>Recebimento de Mercadorias</span>';

};



window.voltarParaMenuRecebimento = function() {

var menu = document.getElementById('recebimento-menu');

var lojas = document.getElementById('recebimento-lojas');

var avarias = document.getElementById('recebimento-avarias');

var vis = document.getElementById('recebimento-visualizar');

if (lojas) lojas.style.display = 'none';

if (avarias) avarias.style.display = 'none';

if (vis) vis.style.display = 'none';

if (menu) menu.style.display = 'block';

var breadcrumb = document.getElementById('recebimentoBreadcrumb');

if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span>';

};



window.voltarParaLojasRecebimento = function() {

if (window._recVisTimer) clearTimeout(window._recVisTimer);

var vis = document.getElementById('recebimento-visualizar');

var iframe = document.getElementById('recVisIframe');

if (iframe) iframe.src = '';

if (vis) vis.style.display = 'none';

window.irParaLojasRecebimento();

};



window.irParaAvariasRecebimento = function() {

var menu = document.getElementById('recebimento-menu');

var avarias = document.getElementById('recebimento-avarias');

var breadcrumb = document.getElementById('recebimentoBreadcrumb');

if (menu) menu.style.display = 'none';

if (avarias) avarias.style.display = 'flex';

if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span> &gt; <span>Avarias / Vencimentos / Furtos</span>';

};



window.filtrarCardsRecebimento = function() {

var v = function(id) { var e = document.getElementById(id); return e ? e.value.toLowerCase().trim() : ''; };

var termo = v('filtroBusca');

var regSel = v('filtroRegional');

var regiaoMacroSel = v('filtroRegiaoMacro');

var gerSel = v('filtroGerente');

var estSel = v('filtroEstado');



var cards = document.getElementsByClassName('loja-item');



for (var i = 0; i < cards.length; i++) {

var card = cards[i];

var textoCard = card.innerText.toLowerCase();

var regional = (card.getAttribute('data-regional') || '').toLowerCase().trim();

var regiaoMacro = (card.getAttribute('data-regiao') || '').toLowerCase().trim();

var gerente = (card.getAttribute('data-gerente') || '').toLowerCase().trim();

var estado = (card.getAttribute('data-estado') || '').toLowerCase().trim();



var matchBusca = (termo === "" || textoCard.indexOf(termo) > -1);

var matchReg = (regSel === "" || regional === regSel);

var matchRegiaoMacro = (regiaoMacroSel === "" || regiaoMacro === regiaoMacroSel);

var matchGer = (gerSel === "" || gerente === gerSel);

var matchEst = (estSel === "" || estado === estSel);



card.style.display = (matchBusca && matchReg && matchRegiaoMacro && matchGer && matchEst) ? "flex" : "none";

}

};



window.limparFiltrosRecebimento = function() {

['filtroBusca', 'filtroRegional', 'filtroRegiaoMacro', 'filtroGerente', 'filtroEstado'].forEach(function(id) {

var e = document.getElementById(id);

if (e) e.value = '';

});

window.filtrarCardsRecebimento();

};



window.abrirRecebimentoLoja = function(btn) {

if (!btn) return;

if (window._recVisTimer) clearTimeout(window._recVisTimer);



var cod = (btn.getAttribute('data-loja') || '').trim();

var nome = btn.getAttribute('data-nome') || cod;

var regional = btn.getAttribute('data-regional') || '';

var uf = btn.getAttribute('data-uf') || '';

var editor = btn.getAttribute('data-editor') || '#';



var elLojas = document.getElementById('recebimento-lojas');

var elVis = document.getElementById('recebimento-visualizar');

var elTitulo = document.getElementById('recVisTitulo');

var elLinkEditor = document.getElementById('recVisLinkEditor');

var elBotaoAbrir = document.getElementById('recVisBotaoAbrir');

var elBreadcrumb = document.getElementById('recebimentoBreadcrumb');

var iframe = document.getElementById('recVisIframe');

var aviso = document.getElementById('recVisAviso');

var loading = document.getElementById('recVisLoading');



if (elLojas) elLojas.style.display = 'none';

if (elVis) elVis.style.display = 'flex';

if (elTitulo) elTitulo.textContent = nome + ' (' + regional + ' | UF: ' + uf + ')';

if (elLinkEditor) elLinkEditor.href = editor;

if (elBotaoAbrir) elBotaoAbrir.href = editor;

if (elBreadcrumb) {

elBreadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span> &gt; <span>' + escaparHtmlEmail(nome) + '</span>';

}



if (aviso) aviso.style.display = 'none';

if (iframe) {

iframe.style.visibility = 'hidden';

iframe.style.display = 'none';

iframe.onload = function() {

if (window._recVisTimer) clearTimeout(window._recVisTimer);

if (loading) loading.style.display = 'none';

iframe.style.visibility = 'visible';

};

iframe.onerror = function() {

if (window._recVisTimer) clearTimeout(window._recVisTimer);

if (loading) loading.style.display = 'none';

iframe.style.display = 'none';

if (aviso) aviso.style.display = 'flex';

};

iframe.src = '';

}

if (loading) loading.style.display = 'flex';



window._recVisTimer = setTimeout(function() {

if (loading && loading.style.display !== 'none') {

loading.style.display = 'none';

if (iframe && iframe.src && iframe.src !== window.location.href) {

iframe.style.visibility = 'visible';

} else if (aviso) {

aviso.style.display = 'flex';

}

}

}, 8000);



buscarHtmlComFallback(['modules/Recebimento/recebimento-links.json', 'modules/recebimento-links.json'])

.then(function(textoJson) {

var mapa = JSON.parse(textoJson);

var pubUrl = (mapa && mapa[cod] ? String(mapa[cod]) : '').trim();

if (pubUrl && iframe) {

iframe.style.display = 'block';

iframe.src = pubUrl;

} else {

if (window._recVisTimer) clearTimeout(window._recVisTimer);

if (loading) loading.style.display = 'none';

if (aviso) aviso.style.display = 'flex';

}

})

.catch(function(err) {

console.error('Erro ao carregar recebimento-links.json:', err);

if (window._recVisTimer) clearTimeout(window._recVisTimer);

if (loading) loading.style.display = 'none';

if (aviso) aviso.style.display = 'flex';

});



window.registrarHistoricoVonny('ACESSO', 'Abriu planilha de recebimento da loja ' + nome + ' (' + cod + ').', cod);

};



window.abrirModalRecebimento = function(nomeLoja, regional, uf, urlPlanilha) {

var elNome = document.getElementById('modalLojaNome');

var elDet = document.getElementById('modalLojaDetalhes');

var elLink = document.getElementById('modalLinkPlanilha');

var elModal = document.getElementById('modalRecebimento');

if (elNome) elNome.innerText = nomeLoja;

if (elDet) elDet.innerText = regional + ' | UF: ' + uf;

if (elLink) elLink.href = urlPlanilha;

if (elModal) elModal.style.display = 'flex';

};



window.fecharModalRecebimento = function() {

var elModal = document.getElementById('modalRecebimento');

if (elModal) elModal.style.display = 'none';

};



/* #endregion */



/* ==========================================================================

#region 12. MÃ“DULO CONTROLADORIA â€” UNIDADES, CRUD E FILTROS DINÃ‚MICOS

========================================================================== */



window.initControladoriaLojasVonny = function() {

var W = window;

var $ = function(id) { return document.getElementById(id); };

var STORAGE_LOJAS = window._VN_LOJAS_CUSTOM_KEY || 'vonny_controladoria_lojas_v7';



function salvarLojas(lista) {

try {

localStorage.setItem(STORAGE_LOJAS, JSON.stringify(Array.isArray(lista) ? lista : []));

} catch (e) {

console.error('Erro ao salvar lista de lojas:', e);

}

}



function formatarRegionalComResponsavel(regTexto, nomeLoja) {

var lojaUpper = String(nomeLoja || '').toUpperCase();

var regLower = String(regTexto || '').toLowerCase();



if (lojaUpper.indexOf('SALVADOR') !== -1 || regLower.indexOf('3') !== -1 || regLower.indexOf('joÃ£o') !== -1 || regLower.indexOf('joao') !== -1) {

return 'Regional 3 - JoÃ£o';

}

if (regLower.indexOf('2') !== -1 || regLower.indexOf('wagner') !== -1 || regLower.indexOf('anderson') !== -1) {

return 'Regional 2 - Wagner';

}

return 'Regional 1 - Luciana';

}



function obterResponsavelRegional(regCompleta) {

if (regCompleta.indexOf('Regional 3') !== -1) return 'JoÃ£o';

if (regCompleta.indexOf('Regional 2') !== -1) return 'Wagner';

return 'Luciana';

}



function obterGerenteProduto(regCompleta) {

if (regCompleta.indexOf('Regional 1') !== -1) return 'Anderson';

if (regCompleta.indexOf('Regional 2') !== -1) return 'Clodes';

return 'â€”';

}



function parseDataBR(str) {

var m = (str || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

if (!m) return { ano: '', mes: '', num: 0, dateObj: null };

var ano = m[3], mes = m[2], dia = m[1];

return {

ano: ano,

mes: mes,

num: parseInt(ano + mes, 10),

dateObj: new Date(parseInt(ano, 10), parseInt(mes, 10) - 1, parseInt(dia, 10))

};

}



function processarStatusInauguracaoAutomatico(lista) {

var hoje = new Date();

hoje.setHours(0, 0, 0, 0);



return lista.map(function(loja) {

var stUpper = (loja.status || 'ATIVO').toUpperCase().trim();

if (stUpper === 'A INAUGURAR' && loja.inauguracao) {

var p = parseDataBR(loja.inauguracao);

if (p.dateObj && p.dateObj <= hoje) {

loja.status = 'ATIVO';

}

}

return loja;

});

}



function obterLojas() {

var padrao37 = [

{ uid: "l_b001", codigo: "B001", nome: "ARICANDUVA", numero: "01", inauguracao: "30/10/2019", reinauguracao: "", encerramento: "", loja: "B001-ARICANDUVA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "03490-000", regiao: "SUDESTE", referencia: "VILA CALIFÃ“RNIA" },

{ uid: "l_b002", codigo: "B002", nome: "SÃƒO JOSÃ‰ DOS CAMPOS", numero: "02", inauguracao: "30/07/2020", reinauguracao: "", encerramento: "", loja: "B002-SÃƒO JOSÃ‰ DOS CAMPOS", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "12237-823", regiao: "SUDESTE", referencia: "PALMEIRAS DE SÃƒO JOSÃ‰" },

{ uid: "l_b003", codigo: "B003", nome: "OSASCO", numero: "03", inauguracao: "01/09/2021", reinauguracao: "", encerramento: "01/03/2025", loja: "B003-OSASCO", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "06013-003", regiao: "SUDESTE", referencia: "CENTRO" },

{ uid: "l_b004e", codigo: "B004E", nome: "SANTO AMARO", numero: "4E", inauguracao: "28/09/2021", reinauguracao: "", encerramento: "17/04/2023", loja: "B004E-SANTO AMARO", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "SANTO AMARO" },

{ uid: "l_b004", codigo: "B004", nome: "RAGUEB CHOHFI", numero: "04", inauguracao: "12/07/2023", reinauguracao: "", encerramento: "30/04/2024", loja: "B004-RAGUEB CHOHFI", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "PARQUE BOA ESPERANÃ‡A" },

{ uid: "l_b005e", codigo: "B005E", nome: "GUARULHOS", numero: "5E", inauguracao: "20/10/2021", reinauguracao: "02/05/2023", encerramento: "05/08/2023", loja: "B005E-GUARULHOS", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "CENTRO" },

{ uid: "l_b006", codigo: "B006", nome: "SÃƒO BERNARDO DO CAMPO", numero: "06", inauguracao: "30/11/2021", reinauguracao: "", encerramento: "", loja: "B006-SÃƒO BERNARDO DO CAMPO", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "09710-000", regiao: "SUDESTE", referencia: "CENTRO" },

{ uid: "l_b007", codigo: "B007", nome: "PINHEIROS", numero: "07", inauguracao: "02/05/2022", reinauguracao: "", encerramento: "", loja: "B007-PINHEIROS", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "05405-250", regiao: "SUDESTE", referencia: "PINHEIROS" },

{ uid: "l_b008", codigo: "B008", nome: "CARAPICUÃBA", numero: "08", inauguracao: "16/02/2022", reinauguracao: "", encerramento: "", loja: "B008-CARAPICUÃBA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "06311-000", regiao: "SUDESTE", referencia: "CENTRO" },

{ uid: "l_b009", codigo: "B009", nome: "TATUAPÃ‰", numero: "09", inauguracao: "23/03/2022", reinauguracao: "", encerramento: "", loja: "B009-TATUAPÃ‰", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "03307-005", regiao: "SUDESTE", referencia: "TATUAPÃ‰" },

{ uid: "l_b010", codigo: "B010", nome: "BRÃS", numero: "10", inauguracao: "25/10/2022", reinauguracao: "", encerramento: "", loja: "B010-BRÃS", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "03001-000", regiao: "SUDESTE", referencia: "BRAS" },

{ uid: "l_b011", codigo: "B011", nome: "SÃƒO MIGUEL", numero: "11", inauguracao: "22/11/2022", reinauguracao: "", encerramento: "", loja: "B011-SÃƒO MIGUEL", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "08010-090", regiao: "SUDESTE", referencia: "SAO MIGUEL PAULISTA" },

{ uid: "l_b012", codigo: "B012", nome: "BRÃS II", numero: "12", inauguracao: "25/04/2023", reinauguracao: "", encerramento: "", loja: "B012-BRÃS II", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "03012-020", regiao: "SUDESTE", referencia: "BRAS" },

{ uid: "l_b013", codigo: "B013", nome: "FLORIANOPOLIS", numero: "13", inauguracao: "21/11/2023", reinauguracao: "", encerramento: "", loja: "B013-FLORIANOPOLIS", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88010-010", regiao: "SUL", referencia: "CENTRO" },

{ uid: "l_b014", codigo: "B014", nome: "BLUMENAU", numero: "14", inauguracao: "23/11/2023", reinauguracao: "", encerramento: "01/03/2025", loja: "B014-BLUMENAU", status: "ENCERRADA", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "89010-003", regiao: "SUL", referencia: "CENTRO" },

{ uid: "l_b015", codigo: "B015", nome: "PORTO ALEGRE", numero: "15", inauguracao: "30/11/2023", reinauguracao: "", encerramento: "", loja: "B015-PORTO ALEGRE", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-011", regiao: "SUL", referencia: "CENTRO HISTORICO" },

{ uid: "l_b016", codigo: "B016", nome: "BALNEÃRIO CAMBORIÃš", numero: "16", inauguracao: "03/01/2024", reinauguracao: "", encerramento: "", loja: "B016-BALNEÃRIO CAMBORIÃš", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88330-053", regiao: "SUL", referencia: "CENTRO" },

{ uid: "l_b017", codigo: "B017", nome: "SAO LEOPOLDO", numero: "17", inauguracao: "12/03/2024", reinauguracao: "", encerramento: "", loja: "B017-SAO LEOPOLDO", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "93020-190", regiao: "SUL", referencia: "CENTRO" },

{ uid: "l_b018", codigo: "B018", nome: "SÃƒO BERNARDO DO CAMPO 2", numero: "18", inauguracao: "03/09/2024", reinauguracao: "", encerramento: "", loja: "B018-SÃƒO BERNARDO DO CAMPO 2", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "09710-012", regiao: "SUDESTE", referencia: "CENTRO" },

{ uid: "l_b019", codigo: "B019", nome: "GOIANIA", numero: "19", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B019-GOIANIA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "GOIAS", estado2: "GO", cep: "74505-010", regiao: "CENTRO-OESTE", referencia: "SET CAMPINAS" },

{ uid: "l_b020", codigo: "B020", nome: "PORTO ALEGRE 2", numero: "20", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B020-PORTO ALEGRE 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-002", regiao: "SUL", referencia: "CENTRO HISTORICO" },

{ uid: "l_b021", codigo: "B021", nome: "PORTO ALEGRE 3", numero: "21", inauguracao: "25/03/2025", reinauguracao: "", encerramento: "", loja: "B021-PORTO ALEGRE 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-015", regiao: "SUL", referencia: "CENTRO HISTORICO" },

{ uid: "l_b022", codigo: "B022", nome: "CURITIBA", numero: "22", inauguracao: "04/02/2025", reinauguracao: "", encerramento: "", loja: "B022-CURITIBA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÃ", estado2: "PR", cep: "80020-080", regiao: "SUL", referencia: "CENTRO" },

{ uid: "l_b023", codigo: "B023", nome: "PORTO ALEGRE 4", numero: "23", inauguracao: "22/07/2025", reinauguracao: "", encerramento: "", loja: "B023-PORTO ALEGRE 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-001", regiao: "SUL", referencia: "CENTRO HISTORICO" },

{ uid: "l_b024", codigo: "B024", nome: "FORTALEZA", numero: "24", inauguracao: "08/10/2025", reinauguracao: "", encerramento: "", loja: "B024-FORTALEZA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÃ", estado2: "CE", cep: "60176-065", regiao: "NORDESTE", referencia: "PAPICU" },

{ uid: "l_b025", codigo: "B025", nome: "SALVADOR", numero: "25", inauguracao: "04/03/2026", reinauguracao: "", encerramento: "", loja: "B025-SALVADOR", status: "ATIVO", regional: "Regional 3 - JoÃ£o", estado: "BAHIA", estado2: "BA", cep: "41820-021", regiao: "NORDESTE", referencia: "CAMINHO DAS ARVORES" },

{ uid: "l_b026", codigo: "B026", nome: "SALVADOR 2", numero: "26", inauguracao: "16/12/2025", reinauguracao: "", encerramento: "", loja: "B026-SALVADOR 2", status: "ATIVO", regional: "Regional 3 - JoÃ£o", estado: "BAHIA", estado2: "BA", cep: "41505-220", regiao: "NORDESTE", referencia: "CASSANGE" },

{ uid: "l_b027", codigo: "B027", nome: "OLINDA", numero: "27", inauguracao: "28/04/2026", reinauguracao: "", encerramento: "", loja: "B027-OLINDA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "53130-645", regiao: "NORDESTE", referencia: "CASA CAIADA" },

{ uid: "l_b028", codigo: "B028", nome: "MARINGA", numero: "28", inauguracao: "28/10/2025", reinauguracao: "", encerramento: "", loja: "B028-MARINGA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÃ", estado2: "PR", cep: "87013-120", regiao: "SUL", referencia: "ZONA 01" },

{ uid: "l_b029", codigo: "B029", nome: "NATAL", numero: "29", inauguracao: "05/05/2026", reinauguracao: "", encerramento: "", loja: "B029-NATAL", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO NORTE", estado2: "RN", cep: "59015-900", regiao: "NORDESTE", referencia: "TIROL" },

{ uid: "l_b030", codigo: "B030", nome: "AV PAULISTA", numero: "30", inauguracao: "18/06/2026", reinauguracao: "", encerramento: "", loja: "B030-AV PAULISTA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "01311-200", regiao: "SUDESTE", referencia: "AV. PAULISTA" },

{ uid: "l_b031", codigo: "B031", nome: "FORTALEZA 2", numero: "31", inauguracao: "11/06/2026", reinauguracao: "", encerramento: "", loja: "B031-FORTALEZA 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÃ", estado2: "CE", cep: "60025-100", regiao: "NORDESTE", referencia: "CENTRO" },

{ uid: "l_b032", codigo: "B032", nome: "SALVADOR 3", numero: "32", inauguracao: "25/09/2026", reinauguracao: "", encerramento: "", loja: "B032-SALVADOR 3", status: "ATIVO", regional: "Regional 3 - JoÃ£o", estado: "BAHIA", estado2: "BA", cep: "40140-400", regiao: "NORDESTE", referencia: "SHOPPING BARRA" },

{ uid: "l_b033", codigo: "B033", nome: "RECIFE", numero: "33", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B033-RECIFE", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "50110-000", regiao: "NORDESTE", referencia: "SHOPPING TACARUNA" },

{ uid: "l_b034", codigo: "B034", nome: "SALVADOR 4", numero: "34", inauguracao: "15/10/2026", reinauguracao: "", encerramento: "", loja: "B034-SALVADOR 4", status: "ATIVO", regional: "Regional 3 - JoÃ£o", estado: "BAHIA", estado2: "BA", cep: "40285-600", regiao: "NORDESTE", referencia: "BONOCÃ”" },

{ uid: "l_b035", codigo: "B035", nome: "FORTALEZA 3", numero: "35", inauguracao: "29/10/2026", reinauguracao: "", encerramento: "", loja: "B035-FORTALEZA 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÃ", estado2: "CE", cep: "60355-512", regiao: "NORDESTE", referencia: "RIO MAR KENNEDY" },

{ uid: "l_b036", codigo: "B036", nome: "FORTALEZA 4", numero: "36", inauguracao: "11/11/2026", reinauguracao: "", encerramento: "", loja: "B036-FORTALEZA 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÃ", estado2: "CE", cep: "60020-030", regiao: "NORDESTE", referencia: "CENTRO II" },

{ uid: "l_b037", codigo: "B037", nome: "FORTALEZA 5", numero: "37", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B037-FORTALEZA 5", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "CEARÃ", estado2: "CE", cep: "60740-020", regiao: "NORDESTE", referencia: "PARANGABA" }

];



try {

var raw = localStorage.getItem(STORAGE_LOJAS);

if (raw) {

var parsed = JSON.parse(raw);

if (Array.isArray(parsed) && parsed.length > 0) {

var processadas = parsed.map(function(item) {

var regFormatada = formatarRegionalComResponsavel(item.regional, item.nome);

item.regional = regFormatada;

item.gerente = obterResponsavelRegional(regFormatada);

item.gerenteProduto = obterGerenteProduto(regFormatada);

return item;

});

return processarStatusInauguracaoAutomatico(processadas);

}

}

} catch (e) {}



var padraoProc = padrao37.map(function(item) {

item.gerente = obterResponsavelRegional(item.regional);

item.gerenteProduto = obterGerenteProduto(item.regional);

return item;

});

var finalPadrao = processarStatusInauguracaoAutomatico(padraoProc);

salvarLojas(finalPadrao);

return finalPadrao;

}



W.atualizarGerenteProdutoNoModal = function() {

var selReg = $('vnNovaLojaRegional');

var campoGp = $('vnNovaLojaGerenteProd');

if (selReg && campoGp) {

campoGp.value = obterGerenteProduto(selReg.value);

}

};



function garantirInterfaceFiltrosEModais() {

var selRegional = $('filtroRegional');

if (selRegional) {

var valorAtual = selRegional.value;

selRegional.innerHTML =

'<option value="">Todas as Regionais</option>' +

'<option value="Regional 1 - Luciana">Regional 1 - Luciana</option>' +

'<option value="Regional 2 - Wagner">Regional 2 - Wagner</option>' +

'<option value="Regional 3 - JoÃ£o">Regional 3 - JoÃ£o</option>';

selRegional.value = valorAtual;

}



var containerFiltros = selRegional ? selRegional.closest('div') : null;

if (containerFiltros && !$('filtroGerenteProduto')) {

var divGp = document.createElement('div');

divGp.style.cssText = 'display:flex;flex-direction:column;gap:4px;';

divGp.innerHTML =

'<label style="font-size:11px;font-weight:600;opacity:0.8;">Gerente de Produto</label>' +

'<select id="filtroGerenteProduto" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +

'<option value="">Todos os Gerentes</option>' +

'<option value="anderson">Anderson</option>' +

'<option value="clodes">Clodes</option>' +

'</select>';

containerFiltros.parentNode.insertBefore(divGp, containerFiltros.nextSibling);

}



var topoAcoes = document.querySelector('.section-title') || document.querySelector('#app-container');

if (topoAcoes && !$('vnBtnIncluirLojaNova')) {

var barraBtn = document.createElement('div');

barraBtn.style.cssText = 'margin: 12px 0; display:flex; gap:10px; flex-wrap:wrap;';

barraBtn.innerHTML =

'<button type="button" id="vnBtnIncluirLojaNova" onclick="window.abrirModalIncluirLojaVonny()" style="padding:9px 16px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;font-size:13px;display:flex;align-items:center;gap:6px;">' +

'<i class="fa-solid fa-plus"></i> Incluir Nova Unidade' +

'</button>';

topoAcoes.parentNode.insertBefore(barraBtn, topoAcoes.nextSibling);

}



if ($('vnModalNovaLojaOverlay')) {

$('vnModalNovaLojaOverlay').remove();

}



var modalDiv = document.createElement('div');

modalDiv.id = 'vnModalNovaLojaOverlay';

modalDiv.style.cssText = 'display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.65);z-index:9999;align-items:center;justify-content:center;padding:15px;';

modalDiv.innerHTML =

'<div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;width:100%;max-width:680px;padding:24px;box-shadow:0 10px 30px rgba(0,0,0,0.4);max-height:92vh;overflow-y:auto;">' +

'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;border-bottom:1px solid var(--border-color);padding-bottom:12px;">' +

'<h3 id="vnModalLojaTitulo" style="margin:0;font-size:18px;color:var(--primary);"><i class="fa-solid fa-store"></i> Incluir Nova Unidade</h3>' +

'<button type="button" onclick="window.fecharModalIncluirLojaVonny()" style="background:none;border:none;font-size:18px;cursor:pointer;color:inherit;"><i class="fa-solid fa-xmark"></i></button>' +

'</div>' +

'<form id="vnFormIncluirLoja" onsubmit="window.salvarNovaLojaVonny(event)" style="display:flex;flex-direction:column;gap:12px;">' +

'<input type="hidden" id="vnNovaLojaUid">' +

'<div style="display:grid;grid-template-columns:1fr 1fr 2fr;gap:10px;">' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">CÃ³digo *</label>' +

'<input type="text" id="vnNovaLojaCod" placeholder="Ex: B038" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">NÃºmero *</label>' +

'<input type="text" id="vnNovaLojaNum" placeholder="Ex: 38" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Nome da Unidade *</label>' +

'<input type="text" id="vnNovaLojaNome" placeholder="Ex: FORTALEZA 6" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'</div>' +

'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Status</label>' +

'<select id="vnNovaLojaStatus" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'<option value="ATIVO">ATIVO</option>' +

'<option value="A INAUGURAR">A INAUGURAR</option>' +

'<option value="ENCERRADA">ENCERRADA</option>' +

'</select>' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Regional / ResponsÃ¡vel</label>' +

'<select id="vnNovaLojaRegional" onchange="window.atualizarGerenteProdutoNoModal()" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'<option value="Regional 1 - Luciana">Regional 1 - Luciana</option>' +

'<option value="Regional 2 - Wagner">Regional 2 - Wagner</option>' +

'<option value="Regional 3 - JoÃ£o">Regional 3 - JoÃ£o</option>' +

'</select>' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Gerente de Produto</label>' +

'<input type="text" id="vnNovaLojaGerenteProd" readonly style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:rgba(255,255,255,0.05);color:var(--primary);font-weight:600;">' +

'</div>' +

'</div>' +

'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Data InauguraÃ§Ã£o</label>' +

'<input type="text" id="vnNovaLojaInaug" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Data ReinauguraÃ§Ã£o</label>' +

'<input type="text" id="vnNovaLojaReinaug" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Data Encerramento</label>' +

'<input type="text" id="vnNovaLojaEnc" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'</div>' +

'<div style="display:grid;grid-template-columns:2fr 1fr 1.5fr;gap:10px;">' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Estado (Nome Completo)</label>' +

'<input type="text" id="vnNovaLojaEstado" placeholder="Ex: CEARÃ" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Sigla (UF)</label>' +

'<input type="text" id="vnNovaLojaUF" placeholder="Ex: CE" maxlength="2" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">RegiÃ£o Macro</label>' +

'<select id="vnNovaLojaRegiao" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'<option value="">Selecione...</option>' +

'<option value="NORTE">NORTE</option>' +

'<option value="NORDESTE">NORDESTE</option>' +

'<option value="CENTRO-OESTE">CENTRO-OESTE</option>' +

'<option value="SUDESTE">SUDESTE</option>' +

'<option value="SUL">SUL</option>' +

'</select>' +

'</div>' +

'</div>' +

'<div style="display:grid;grid-template-columns:1fr 2fr;gap:10px;">' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">CEP</label>' +

'<input type="text" id="vnNovaLojaCep" placeholder="00000-000" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">ReferÃªncia / Bairro</label>' +

'<input type="text" id="vnNovaLojaRef" placeholder="Ex: CENTRO / SHOPPING" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'</div>' +

'<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);">' +

'<button type="button" onclick="window.fecharModalIncluirLojaVonny()" style="padding:8px 16px;background:none;border:1px solid var(--border-color);border-radius:6px;cursor:pointer;color:inherit;">Cancelar</button>' +

'<button type="submit" style="padding:8px 20px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;"><i class="fa-solid fa-check"></i> Salvar Unidade</button>' +

'</div>' +

'</form>' +

'</div>';

document.body.appendChild(modalDiv);



if (!$('vnBarraFiltroInauguracao')) {

var refContainer = selRegional ? selRegional.closest('div').parentNode : null;

if (refContainer) {

var divDatas = document.createElement('div');

divDatas.id = 'vnBarraFiltroInauguracao';

divDatas.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);width:100%;';

divDatas.innerHTML =

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:11px;font-weight:600;opacity:0.8;">Tipo de Data</label>' +

'<select id="filtroTipoData" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +

'<option value="inauguracao">Data de InauguraÃ§Ã£o</option>' +

'<option value="encerramento">Data de Encerramento</option>' +

'</select>' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:11px;font-weight:600;opacity:0.8;">Modo de PerÃ­odo</label>' +

'<select id="filtroModoPeriodo" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +

'<option value="exato">Apenas no mÃªs/ano selecionado</option>' +

'<option value="ate">Desde o comeÃ§o atÃ© este perÃ­odo</option>' +

'</select>' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:11px;font-weight:600;opacity:0.8;">MÃªs</label>' +

'<select id="filtroMes" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +

'<option value="">Todos os Meses</option>' +

'<option value="01">Janeiro</option>' +

'<option value="02">Fevereiro</option>' +

'<option value="03">MarÃ§o</option>' +

'<option value="04">Abril</option>' +

'<option value="05">Maio</option>' +

'<option value="06">Junho</option>' +

'<option value="07">Julho</option>' +

'<option value="08">Agosto</option>' +

'<option value="09">Setembro</option>' +

'<option value="10">Outubro</option>' +

'<option value="11">Novembro</option>' +

'<option value="12">Dezembro</option>' +

'</select>' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:11px;font-weight:600;opacity:0.8;">Ano</label>' +

'<select id="filtroAno" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +

'<option value="">Todos os Anos</option>' +

'<option value="2019">2019</option>' +

'<option value="2020">2020</option>' +

'<option value="2021">2021</option>' +

'<option value="2022">2022</option>' +

'<option value="2023">2023</option>' +

'<option value="2024">2024</option>' +

'<option value="2025">2025</option>' +

'<option value="2026">2026</option>' +

'<option value="2030">2030</option>' +

'</select>' +

'</div>' +

'<div id="vnResumoPeriodoInfo" style="font-size:12px;opacity:0.8;padding-bottom:8px;"></div>';



refContainer.appendChild(divDatas);

}

}



document.querySelectorAll('#app-container button').forEach(function(btn) {

if ((btn.textContent || '').toLowerCase().indexOf('limpar filtro') !== -1) {

btn.onclick = function(e) {

if (e) e.preventDefault();

W.limparFiltrosLojasVonny();

};

}

});

}



W.abrirModalIncluirLojaVonny = function() {

var overlay = $('vnModalNovaLojaOverlay');

var titulo = $('vnModalLojaTitulo');

if (titulo) titulo.innerHTML = '<i class="fa-solid fa-plus"></i> Incluir Nova Unidade';

if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = '';

if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = '';

if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = '';

if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = '';

if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = 'ATIVO';

if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = 'Regional 1 - Luciana';

if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = '';

if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = '';

if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = '';

if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = '';

if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = '';

if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = '';

if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = '';

if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = '';

W.atualizarGerenteProdutoNoModal();

if (overlay) overlay.style.display = 'flex';

};



W.fecharModalIncluirLojaVonny = function() {

var overlay = $('vnModalNovaLojaOverlay');

if (overlay) overlay.style.display = 'none';

};



W.salvarNovaLojaVonny = function(e) {

if (e) e.preventDefault();

var uidEdicao = ($('vnNovaLojaUid') || { value: '' }).value.trim();

var codigo = ($('vnNovaLojaCod') || { value: '' }).value.trim().toUpperCase();

var numero = ($('vnNovaLojaNum') || { value: '' }).value.trim();

var nome = ($('vnNovaLojaNome') || { value: '' }).value.trim().toUpperCase();

var status = ($('vnNovaLojaStatus') || { value: 'ATIVO' }).value.toUpperCase();

var regional = ($('vnNovaLojaRegional') || { value: 'Regional 1 - Luciana' }).value;

var inauguracao = ($('vnNovaLojaInaug') || { value: '' }).value.trim();

var reinauguracao = ($('vnNovaLojaReinaug') || { value: '' }).value.trim();

var encerramento = ($('vnNovaLojaEnc') || { value: '' }).value.trim();

var estado = ($('vnNovaLojaEstado') || { value: '' }).value.trim().toUpperCase();

var uf = ($('vnNovaLojaUF') || { value: '' }).value.trim().toUpperCase();

var regiao = ($('vnNovaLojaRegiao') || { value: '' }).value.trim().toUpperCase();

var cep = ($('vnNovaLojaCep') || { value: '' }).value.trim();

var referencia = ($('vnNovaLojaRef') || { value: '' }).value.trim().toUpperCase();



if (!codigo || !nome || !numero) {

alert('Preencha os campos obrigatÃ³rios (CÃ³digo, NÃºmero e Nome).');

return;

}



var lojas = obterLojas();

var regFormatada = formatarRegionalComResponsavel(regional, nome);

var gerenteResp = obterResponsavelRegional(regFormatada);

var gerenteProd = obterGerenteProduto(regFormatada);



if (uidEdicao) {

var idx = lojas.findIndex(function(l) { return l.uid === uidEdicao; });

if (idx !== -1) {

lojas[idx].codigo = codigo;

lojas[idx].numero = numero;

lojas[idx].nome = nome;

lojas[idx].status = status;

lojas[idx].regional = regFormatada;

lojas[idx].gerente = gerenteResp;

lojas[idx].gerenteProduto = gerenteProd;

lojas[idx].inauguracao = inauguracao;

lojas[idx].reinauguracao = reinauguracao;

lojas[idx].encerramento = encerramento;

lojas[idx].estado = estado || uf;

lojas[idx].estado2 = uf;

lojas[idx].regiao = regiao;

lojas[idx].cep = cep;

lojas[idx].referencia = referencia;

lojas[idx].loja = codigo + '-' + nome;

}

} else {

var novaLoja = {

uid: 'l_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),

codigo: codigo,

numero: numero,

nome: nome,

status: status,

regional: regFormatada,

gerente: gerenteResp,

gerenteProduto: gerenteProd,

inauguracao: inauguracao,

reinauguracao: reinauguracao,

encerramento: encerramento,

estado: estado || uf,

estado2: uf,

regiao: regiao,

cep: cep,

referencia: referencia,

loja: codigo + '-' + nome

};

lojas.push(novaLoja);

}



var processadas = processarStatusInauguracaoAutomatico(lojas);

salvarLojas(processadas);

renderizarTabelaLojas(processadas);

W.filtrarLojasVonny();

W.fecharModalIncluirLojaVonny();

alert('Unidade salva com sucesso!');

};



W.abrirModalEditarLoja = function(uid) {

var lojas = obterLojas();

var alvo = lojas.find(function(l) { return l.uid === uid; });

if (!alvo) return;



var overlay = $('vnModalNovaLojaOverlay');

var titulo = $('vnModalLojaTitulo');

if (titulo) titulo.innerHTML = '<i class="fa-solid fa-pen"></i> Editar Unidade: ' + alvo.nome;

if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = alvo.uid;

if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = alvo.codigo || '';

if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = alvo.numero || '';

if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = alvo.nome || '';

if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = (alvo.status || 'ATIVO').toUpperCase();

if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = alvo.regional || 'Regional 1 - Luciana';

if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = alvo.inauguracao || '';

if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = alvo.reinauguracao || '';

if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = alvo.encerramento || '';

if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = alvo.estado || '';

if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = alvo.estado2 || '';

if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = alvo.regiao || '';

if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = alvo.cep || '';

if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = alvo.referencia || '';

W.atualizarGerenteProdutoNoModal();

if (overlay) overlay.style.display = 'flex';

};



W.excluirLojaVonny = function(uid) {

if (!confirm('Tem certeza que deseja excluir esta unidade?')) return;

var lojas = obterLojas();

var filtradas = lojas.filter(function(l) { return l.uid !== uid; });

salvarLojas(filtradas);

renderizarTabelaLojas(filtradas);

W.filtrarLojasVonny();

};



function renderizarTabelaLojas(lista) {

var tbody = document.querySelector('#tabelaLojasVonny tbody');

var theadTr = document.querySelector('#tabelaLojasVonny thead tr');


if (theadTr) {

// Limpa o cabeÃ§alho antigo para recriar na ordem correta exata

theadTr.innerHTML =

'<th>No LOJA</th>' +

'<th>LOCAL</th>' +

'<th>NÃºmero</th>' +

'<th>InauguraÃ§Ã£o</th>' +

'<th>ReinauguraÃ§Ã£o</th>' +

'<th>Data Encerramento</th>' +

'<th>LOJA</th>' +

'<th>STATUS</th>' +

'<th>N REGIONAL</th>' +

'<th class="th-gerente-produto">Gerente Produto</th>' +

'<th class="uf">ESTADO</th>' +

'<th>CEP</th>' +

'<th>RegiÃ£o</th>' +

'<th>ReferÃªncia</th>' +

'<th>AÃ§Ãµes</th>';

}



if (!tbody) return;



tbody.innerHTML = lista.map(function(loja, idx) {

var stUpper = (loja.status || 'ATIVO').toUpperCase().trim();

var badgeClass = stUpper === 'ENCERRADA' ? 'enc' : (stUpper === 'A INAUGURAR' ? 'ina' : 'ok');

var uid = loja.uid || ('loja_' + idx);

var uidArg = escaparAtributoJs(uid);



var regCompleta = formatarRegionalComResponsavel(loja.regional, loja.nome);

var gerenteProd = obterGerenteProduto(regCompleta);

var pInaug = parseDataBR(loja.inauguracao);

var pEnc = parseDataBR(loja.encerramento);



return '<tr data-uid="' + escaparHtmlEmail(uid) + '" ' +

'data-status="' + escaparHtmlEmail(stUpper) + '" ' +

'data-regiao="' + escaparHtmlEmail(loja.regiao || '') + '" ' +

'data-regional="' + escaparHtmlEmail(regCompleta) + '" ' +

'data-gerente-produto="' + escaparHtmlEmail(gerenteProd.toLowerCase()) + '" ' +

'data-estado="' + escaparHtmlEmail(loja.estado || '') + '" ' +

'data-estado2="' + escaparHtmlEmail(loja.estado2 || '') + '" ' +

'data-inaug-ano="' + pInaug.ano + '" ' +

'data-inaug-mes="' + pInaug.mes + '" ' +

'data-inaug-num="' + pInaug.num + '" ' +

'data-enc-ano="' + pEnc.ano + '" ' +

'data-enc-mes="' + pEnc.mes + '" ' +

'data-enc-num="' + pEnc.num + '">' +

'<td class="cod">' + escaparHtmlEmail(loja.codigo || 'â€”') + '</td>' +

'<td class="nome">' + escaparHtmlEmail(loja.nome || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.numero || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.inauguracao || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.reinauguracao || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.encerramento || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.loja || (loja.codigo + '-' + loja.nome)) + '</td>' +

'<td><span class="vb ' + badgeClass + '">' + escaparHtmlEmail(stUpper) + '</span></td>' +

'<td class="dim" style="font-weight:600;">' + escaparHtmlEmail(regCompleta) + '</td>' +

'<td class="dim" style="font-weight:600;color:var(--primary);">' + escaparHtmlEmail(gerenteProd) + '</td>' +

'<td class="uf">' + escaparHtmlEmail(loja.estado || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.cep || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.regiao || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.referencia || 'â€”') + '</td>' +

'<td style="white-space:nowrap;">' +

'<button type="button" class="vn-btn-acao-row" onclick="abrirModalEditarLoja(' + uidArg + ')"><i class="fa-solid fa-pen"></i> Editar</button> ' +

'<button type="button" class="vn-btn-excluir-row" onclick="excluirLojaVonny(' + uidArg + ')"><i class="fa-solid fa-trash"></i> Excluir</button>' +

'</td>' +

'</tr>';

}).join('');

}



W.obterLojasControladoriaVonny = obterLojas;

W.aplicarListaLojasControladoriaVonny = function(novaLista) {

var processadas = processarStatusInauguracaoAutomatico(novaLista);

salvarLojas(processadas);

renderizarTabelaLojas(processadas);

W.filtrarLojasVonny();

};



W.filtrarLojasVonny = function() {

var getVal = function(id) {

var el = $(id);

return el ? el.value.toLowerCase().trim() : '';

};



var t = getVal('filtroBusca');

var s = getVal('filtroStatus');

var r = getVal('filtroRegional');

var gp = getVal('filtroGerenteProduto');

var u = getVal('filtroEstado');

var rm = getVal('filtroRegiao');



var tipoData = getVal('filtroTipoData') || 'inauguracao';

var modoPeriodo = getVal('filtroModoPeriodo') || 'exato';

var mesSel = getVal('filtroMes');

var anoSel = getVal('filtroAno');



var resumoInfo = $('vnResumoPeriodoInfo');

if (resumoInfo) {

if (anoSel || mesSel) {

resumoInfo.textContent = (modoPeriodo === 'ate')

? 'Exibindo todas as unidades acumuladas atÃ© o perÃ­odo selecionado.'

: 'Exibindo apenas unidades com data exatamente no perÃ­odo selecionado.';

} else {

resumoInfo.textContent = '';

}

}



var n = 0, qtdAtivo = 0, qtdEnc = 0, qtdIna = 0;

var todasLinhas = document.querySelectorAll('#tabelaLojasVonny tbody tr');

var totalBase = todasLinhas.length;



todasLinhas.forEach(function(tr) {

var textoTr = tr.innerText.toLowerCase();

var a = function(k) { return (tr.getAttribute(k) || '').toLowerCase().trim(); };



var st = a('data-status');

var regional = a('data-regional');

var gerenteProduto = a('data-gerente-produto');

var regiao = a('data-regiao');

var estado = a('data-estado');

var estado2 = a('data-estado2');



var anoLinha = (tipoData === 'encerramento') ? a('data-enc-ano') : a('data-inaug-ano');

var mesLinha = (tipoData === 'encerramento') ? a('data-enc-mes') : a('data-inaug-mes');

var numLinha = parseInt((tipoData === 'encerramento') ? a('data-enc-num') : a('data-inaug-num'), 10) || 0;



var okData = true;

if (anoSel || mesSel) {

if (!anoLinha || numLinha === 0) {

okData = false;

} else if (modoPeriodo === 'ate') {

var anoLimite = anoSel ? anoSel : '9999';

var mesLimite = mesSel ? mesSel : '12';

var limiteNum = parseInt(anoLimite + mesLimite, 10);

if (numLinha > limiteNum) okData = false;

} else {

if (anoSel && anoLinha !== anoSel) okData = false;

if (mesSel && mesLinha !== mesSel) okData = false;

}

}



var okBusca = !t || textoTr.indexOf(t) !== -1;

var okStatus = !s || st === s;

var okRegional = !r || regional === r;

var okGerenteProd = !gp || gerenteProduto === gp;

var okRegiao = !rm || regiao === rm;

var okEstado = !u || estado === u || estado2 === u;



var ok = okBusca && okStatus && okRegional && okGerenteProd && okRegiao && okEstado && okData;

tr.style.display = ok ? '' : 'none';



if (ok) {

n++;

if (st === 'ativo') qtdAtivo++;

else if (st === 'encerrada') qtdEnc++;

else if (st === 'a inaugurar') qtdIna++;

}

});



var setTxt = function(id, val) { var e = $(id); if (e) e.textContent = val; };

setTxt('vnContador', n);

setTxt('vnTotalBase', totalBase);

setTxt('kpiTotalFiltrado', n);

setTxt('kpiAtivas', qtdAtivo);

setTxt('kpiEncerradas', qtdEnc);

setTxt('kpiAInaugurar', qtdIna);

};



W.limparFiltrosLojasVonny = function() {

['filtroBusca', 'filtroStatus', 'filtroRegional', 'filtroGerenteProduto', 'filtroRegiao', 'filtroEstado', 'filtroMes', 'filtroAno'].forEach(function(id) {

var e = $(id);

if (e) e.value = '';

});

if ($('filtroTipoData')) $('filtroTipoData').value = 'inauguracao';

if ($('filtroModoPeriodo')) $('filtroModoPeriodo').value = 'exato';

W.filtrarLojasVonny();

};



garantirInterfaceFiltrosEModais();

var lojasAtuais = obterLojas();

renderizarTabelaLojas(lojasAtuais);



document.querySelectorAll('#app-container input, #app-container select').forEach(function(el) {

if (!el._vnListenerAttached) {

el._vnListenerAttached = true;

el.addEventListener('input', W.filtrarLojasVonny);

el.addEventListener('change', W.filtrarLojasVonny);

}

});



W.filtrarLojasVonny();

};



/* #endregion */

O problema de caracteres distorcidos (como InÃ­cio, MÃ£s, PrevenÃ§Ã£o) que aparece tanto no seu código quanto na imagem ocorre porque o arquivo main.js foi salvo ou enviado usando a codificação incorreta (geralmente ANSI ou Windows-1252), mas o navegador o está lendo como UTF-8, fazendo com que os acentos fiquem corrompidos (problema conhecido como Mojibake).

Como você pediu expressamente para não mexer no código e o problema é estritamente de configuração do editor/arquivo (codificação de caracteres), veja como resolver isso diretamente no seu ambiente:

Como corrigir no seu Editor de Código (VS Code ou similar):
Abra o arquivo js/main.js no seu editor.

Olhe no canto inferior direito da barra de status do VS Code. Provavelmente estará escrito CP1252, ANSI ou ISO-8859-1.

Clique em cima desse texto de codificação na barra inferior.

Um menu se abrirá no topo da tela. Selecione "Save with Encoding" (Salvar com Codificação) ou "Reopen with Encoding" (Reabrir com Codificação).

Escolha UTF-8.

Se o arquivo estiver aparecendo distorcido no editor, clique em Reabrir com UTF-8 (Reopen with UTF-8). Se os textos já estiverem normais, clique em Salvar com UTF-8 (Save with UTF-8).

Salve o arquivo e faça o novo commit/push para o GitHub.

Fazendo isso, o arquivo será interpretado corretamente pelos navegadores de todos os usuários (incluindo o computador do Josue), eliminando completamente esses caracteres estranhos (Ã£, Ã§, â€”) da tela.

me mandou até o 10 pode me mandar da region 11 em diante







<!DOCTYPE html>

<html lang="pt-BR" data-theme="dark">

<head>

<meta charset="UTF-8">

<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>[H] Vonný Cosméticos - Intranet Corporativa</title>


<!-- Favicon H Rosa de Homologação -->

<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23ec4899'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-family='Arial, sans-serif' font-weight='bold' font-size='38' fill='%23ffffff'%3EH%3C/text%3E%3C/svg%3E">



<!-- FontAwesome & Estilos -->

<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">

<link rel="stylesheet" href="css/style.css">



<!-- Biblioteca Oficial do Supabase -->

<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

</head>

<body>



<div id="vnLoginOverlay" style="position:fixed;inset:0;z-index:99999;background:rgba(12,12,16,0.96);display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(6px);">

<div style="width:100%;max-width:400px;background:var(--bg-card);border:1px solid var(--border-color);border-radius:16px;padding:30px 26px;box-shadow:0 20px 50px rgba(0,0,0,0.45);">

<div style="text-align:center;margin-bottom:22px;">

<img src="assets/logo.png" alt="Vonný Cosméticos" style="max-width:165px;height:auto;margin-bottom:10px;" onerror="this.style.display='none';">

<div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:var(--primary);margin-bottom:4px;">

<i class="fa-solid fa-lock"></i> Acesso Restrito (Homologação)

</div>

<h2 style="font-size:20px;margin:0;color:var(--text-dark);">Intranet Vonný Cosméticos</h2>

<p style="font-size:12px;opacity:0.75;margin:6px 0 0;color:var(--text-dark);">Informe seu usuário e senha para acessar o painel.</p>

</div>



<form onsubmit="window.realizarLoginVonny(event)">

<div style="margin-bottom:14px;">

<label for="vnLoginUsuario" style="display:block;font-size:12px;font-weight:600;margin-bottom:6px;color:var(--text-dark);">Usuário</label>

<input type="text" id="vnLoginUsuario" required autocomplete="username" placeholder="Digite seu usuário" style="width:100%;box-sizing:border-box;padding:10px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;color:var(--text-dark);font-size:14px;">

</div>



<div style="margin-bottom:14px;">

<label for="vnLoginSenha" style="display:block;font-size:12px;font-weight:600;margin-bottom:6px;color:var(--text-dark);">Senha</label>

<input type="password" id="vnLoginSenha" required autocomplete="current-password" placeholder="Digite sua senha" style="width:100%;box-sizing:border-box;padding:10px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;color:var(--text-dark);font-size:14px;">

</div>



<div id="vnLoginErro" style="display:none;margin-bottom:14px;padding:9px 12px;border-radius:8px;background:rgba(239,68,68,0.16);border:1px solid rgba(239,68,68,0.45);color:#EF4444;font-size:12px;font-weight:600;"></div>



<button type="submit" style="width:100%;padding:11px 16px;background:var(--primary);color:#fff;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">

<i class="fa-solid fa-right-to-bracket"></i> Entrar no Sistema

</button>

</form>

</div>

</div>



<div id="vnTrocaSenhaOverlay" style="position:fixed;inset:0;z-index:100000;background:rgba(12,12,16,0.97);display:none;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(6px);overflow-y:auto;">

<div style="width:100%;max-width:460px;background:var(--bg-card);border:1px solid var(--border-color);border-radius:16px;padding:28px 26px;box-shadow:0 20px 50px rgba(0,0,0,0.5);">

<div style="text-align:center;margin-bottom:18px;">

<div style="display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:12px;background:rgba(245,158,11,0.16);color:#F59E0B;font-size:20px;margin-bottom:10px;">

<i class="fa-solid fa-key"></i>

</div>

<h2 style="font-size:19px;margin:0;color:var(--text-dark);">Troca Obrigatória de Senha</h2>

<p id="vnTrocaSenhaSubtitulo" style="font-size:12px;opacity:0.8;margin:6px 0 0;line-height:1.5;color:var(--text-dark);">

Para sua segurança, crie uma nova senha forte antes de continuar.

</p>

</div>



<form onsubmit="window.confirmarTrocaSenhaObrigatoriaVonny(event)">

<div style="margin-bottom:12px;">

<label for="vnNovaSenhaInput" style="display:block;font-size:12px;font-weight:600;margin-bottom:5px;color:var(--text-dark);">Nova senha</label>

<input type="password" id="vnNovaSenhaInput" required autocomplete="new-password" oninput="window.validarIndicadoresSenhaVonny()" placeholder="Digite a nova senha" style="width:100%;box-sizing:border-box;padding:10px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;color:var(--text-dark);font-size:14px;">

</div>



<div style="margin-bottom:12px;">

<label for="vnConfirmarSenhaInput" style="display:block;font-size:12px;font-weight:600;margin-bottom:5px;color:var(--text-dark);">Confirmar nova senha</label>

<input type="password" id="vnConfirmarSenhaInput" required autocomplete="new-password" placeholder="Repita a nova senha" style="width:100%;box-sizing:border-box;padding:10px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;color:var(--text-dark);font-size:14px;">

</div>



<div style="background:var(--bg-main);border:1px solid var(--border-color);border-radius:10px;padding:12px 14px;margin-bottom:14px;font-size:12px;color:var(--text-dark);">

<div style="font-weight:700;margin-bottom:6px;">Requisitos obrigatórios da nova senha:</div>

<div id="vnRegraTam" style="margin-bottom:4px;opacity:0.85;"><i class="fa-regular fa-circle"></i> Mínimo de 12 caracteres</div>

<div id="vnRegraMaiusc" style="margin-bottom:4px;opacity:0.85;"><i class="fa-regular fa-circle"></i> Pelo menos 1 letra maiúscula (A–Z)</div>

<div id="vnRegraMinusc" style="margin-bottom:4px;opacity:0.85;"><i class="fa-regular fa-circle"></i> Pelo menos 1 letra minúscula (a–z)</div>

<div id="vnRegraNumero" style="margin-bottom:4px;opacity:0.85;"><i class="fa-regular fa-circle"></i> Pelo menos 1 número (0–9)</div>

<div id="vnRegraEspecial" style="margin-bottom:4px;opacity:0.85;"><i class="fa-regular fa-circle"></i> Pelo menos 1 caractere especial (!@#$%&amp;*...)</div>

<div id="vnRegraDiferente" style="opacity:0.85;"><i class="fa-regular fa-circle"></i> Diferente das últimas 3 senhas utilizadas</div>

</div>



<div id="vnTrocaSenhaErro" style="display:none;margin-bottom:12px;padding:9px 12px;border-radius:8px;background:rgba(239,68,68,0.16);border:1px solid rgba(239,68,68,0.45);color:#EF4444;font-size:12px;font-weight:600;"></div>



<div style="display:flex;gap:10px;">

<button type="button" onclick="window.sairLoginVonny()" style="padding:10px 14px;background:transparent;border:1px solid var(--border-color);color:var(--text-dark);border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;">

Cancelar

</button>

<button type="submit" style="flex:1;padding:11px 16px;background:var(--primary);color:#fff;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">

<i class="fa-solid fa-check"></i> Salvar Nova Senha e Entrar

</button>

</div>

</form>

</div>

</div>



<aside>

<div style="display:flex;flex-direction:column;flex-grow:1;">

<div class="logo-area">

<img src="assets/logo.png" alt="Vonný Cosméticos" style="max-width:170px;height:auto;" onerror="this.style.display='none';">

</div>



<ul class="nav-links">

<li class="active">

<a class="nav-item active" id="nav-inicio" onclick="loadModule('inicio', event)">

<i class="fa-solid fa-house"></i> Início

</a>

</li>

<li>

<a class="nav-item" id="nav-controladoria" onclick="loadModule('controladoria', event)">

<i class="fa-solid fa-shield-halved"></i> Controladoria

</a>

</li>

<li>

<a class="nav-item" id="nav-recebimento" onclick="loadModule('recebimento', event)">

<i class="fa-solid fa-boxes-packing"></i> Recebimento

</a>

</li>

<li>

<a class="nav-item" id="nav-financeiro" onclick="loadModule('financeiro', event)">

<i class="fa-solid fa-wallet"></i> Financeiro

</a>

</li>

<li>

<a class="nav-item" id="nav-historico" onclick="loadModule('historico', event)">

<i class="fa-solid fa-clock-rotate-left"></i> Histórico

</a>

</li>

<li>

<a class="nav-item" id="nav-administrativo" onclick="loadModule('administrativo', event)">

<i class="fa-solid fa-sliders"></i> Administrativo

</a>

</li>

</ul>

</div>



<div class="sidebar-footer" style="opacity:1;text-align:left;">

<button class="theme-toggle" id="themeBtn" onclick="toggleTheme()" style="width:100%;justify-content:center;">

<i class="fa-solid fa-sun" id="themeIcon"></i>

<span id="themeText">Modo Claro</span>

</button>

<button class="theme-toggle" id="btnSairVonny" onclick="window.sairLoginVonny()" style="width:100%;justify-content:center;margin-top:8px;border-color:rgba(239,68,68,0.45);color:#EF4444;">

<i class="fa-solid fa-right-from-bracket"></i>

<span>Sair</span>

</button>

</div>

</aside>



<main>

<header>

<h1 id="header-title">Intranet Corporativa & Hub de Ferramentas</h1>

<div class="header-right">

<div class="user-profile">

<i class="fa-solid fa-circle-user"></i>

<span id="vnUsuarioLogadoNome">Equipe Vonný</span>

</div>

</div>

</header>



<section class="content-body" id="app-container">

<div class="welcome-hero">

<h2>Olá! É um prazer ter você aqui. ✨</h2>

<p>Bem-vindo ao ambiente centralizado de inteligência operacional da <strong>Vonný Cosméticos</strong>. Utilize o menu lateral para acessar os módulos do seu departamento.</p>

</div>

</section>

</main>



<!-- Scripts da Aplicação -->

<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

<script src="js/env.js"></script>

<script src="js/homologacao-admin.js"></script>

<script src="js/main.js"></script>

</body>

</html>

Como você mencionou que o código anterior parou no 10 (referente ao trecho anterior de código ou unidades) e pediu a continuação a partir do 11 em diante, aqui está a continuação exata da lista de unidades (da loja B011 até a B037, incluindo as regionais, estados e gerências) que faz parte do arquivo js/main.js ou da inicialização das 37 lojas do sistema:

JavaScript
            { uid: "l_b011", codigo: "B011", nome: "SÃO MIGUEL", numero: "11", inauguracao: "22/11/2022", reinauguracao: "", encerramento: "", loja: "B011-SÃO MIGUEL", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "08010-090", regiao: "SUDESTE", referencia: "SAO MIGUEL PAULISTA" },
            { uid: "l_b012", codigo: "B012", nome: "BRÁS II", numero: "12", inauguracao: "25/04/2023", reinauguracao: "", encerramento: "", loja: "B012-BRÁS II", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "03012-020", regiao: "SUDESTE", referencia: "BRAS" },
            { uid: "l_b013", codigo: "B013", nome: "FLORIANOPOLIS", numero: "13", inauguracao: "21/11/2023", reinauguracao: "", encerramento: "", loja: "B013-FLORIANOPOLIS", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88010-010", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b014", codigo: "B014", nome: "BLUMENAU", numero: "14", inauguracao: "23/11/2023", reinauguracao: "", encerramento: "01/03/2025", loja: "B014-BLUMENAU", status: "ENCERRADA", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "89010-003", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b015", codigo: "B015", nome: "PORTO ALEGRE", numero: "15", inauguracao: "30/11/2023", reinauguracao: "", encerramento: "", loja: "B015-PORTO ALEGRE", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-011", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b016", codigo: "B016", nome: "BALNEÁRIO CAMBORIÚ", numero: "16", inauguracao: "03/01/2024", reinauguracao: "", encerramento: "", loja: "B016-BALNEÁRIO CAMBORIÚ", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88330-053", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b017", codigo: "B017", nome: "SAO LEOPOLDO", numero: "17", inauguracao: "12/03/2024", reinauguracao: "", encerramento: "", loja: "B017-SAO LEOPOLDO", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "93020-190", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b018", codigo: "B018", nome: "SÃO BERNARDO DO CAMPO 2", numero: "18", inauguracao: "03/09/2024", reinauguracao: "", encerramento: "", loja: "B018-SÃO BERNARDO DO CAMPO 2", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "09710-012", regiao: "SUDESTE", referencia: "CENTRO" },
            { uid: "l_b019", codigo: "B019", nome: "GOIANIA", numero: "19", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B019-GOIANIA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "GOIAS", estado2: "GO", cep: "74505-010", regiao: "CENTRO-OESTE", referencia: "SET CAMPINAS" },
            { uid: "l_b020", codigo: "B020", nome: "PORTO ALEGRE 2", numero: "20", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B020-PORTO ALEGRE 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-002", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b021", codigo: "B021", nome: "PORTO ALEGRE 3", numero: "21", inauguracao: "25/03/2025", reinauguracao: "", encerramento: "", loja: "B021-PORTO ALEGRE 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-015", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b022", codigo: "B022", nome: "CURITIBA", numero: "22", inauguracao: "04/02/2025", reinauguracao: "", encerramento: "", loja: "B022-CURITIBA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "80020-080", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b023", codigo: "B023", nome: "PORTO ALEGRE 4", numero: "23", inauguracao: "22/07/2025", reinauguracao: "", encerramento: "", loja: "B023-PORTO ALEGRE 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-001", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b024", codigo: "B024", nome: "FORTALEZA", numero: "24", inauguracao: "08/10/2025", reinauguracao: "", encerramento: "", loja: "B024-FORTALEZA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60176-065", regiao: "NORDESTE", referencia: "PAPICU" },
            { uid: "l_b025", codigo: "B025", nome: "SALVADOR", numero: "25", inauguracao: "04/03/2026", reinauguracao: "", encerramento: "", loja: "B025-SALVADOR", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41820-021", regiao: "NORDESTE", referencia: "CAMINHO DAS ARVORES" },
            { uid: "l_b026", codigo: "B026", nome: "SALVADOR 2", numero: "26", inauguracao: "16/12/2025", reinauguracao: "", encerramento: "", loja: "B026-SALVADOR 2", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41505-220", regiao: "NORDESTE", referencia: "CASSANGE" },
            { uid: "l_b027", codigo: "B027", nome: "OLINDA", numero: "27", inauguracao: "28/04/2026", reinauguracao: "", encerramento: "", loja: "B027-OLINDA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "53130-645", regiao: "NORDESTE", referencia: "CASA CAIADA" },
            { uid: "l_b028", codigo: "B028", nome: "MARINGA", numero: "28", inauguracao: "28/10/2025", reinauguracao: "", encerramento: "", loja: "B028-MARINGA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "87013-120", regiao: "SUL", referencia: "ZONA 01" },
            { uid: "l_b029", codigo: "B029", nome: "NATAL", numero: "29", inauguracao: "05/05/2026", reinauguracao: "", encerramento: "", loja: "B029-NATAL", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO NORTE", estado2: "RN", cep: "59015-900", regiao: "NORDESTE", referencia: "TIROL" },
            { uid: "l_b030", codigo: "B030", nome: "AV PAULISTA", numero: "30", inauguracao: "18/06/2026", reinauguracao: "", encerramento: "", loja: "B030-AV PAULISTA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "01311-200", regiao: "SUDESTE", referencia: "AV. PAULISTA" },
            { uid: "l_b031", codigo: "B031", nome: "FORTALEZA 2", numero: "31", inauguracao: "11/06/2026", reinauguracao: "", encerramento: "", loja: "B031-FORTALEZA 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60025-100", regiao: "NORDESTE", referencia: "CENTRO" },
            { uid: "l_b032", codigo: "B032", nome: "SALVADOR 3", numero: "32", inauguracao: "25/09/2026", reinauguracao: "", encerramento: "", loja: "B032-SALVADOR 3", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40140-400", regiao: "NORDESTE", referencia: "SHOPPING BARRA" },
            { uid: "l_b033", codigo: "B033", nome: "RECIFE", numero: "33", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B033-RECIFE", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "50110-000", regiao: "NORDESTE", referencia: "SHOPPING TACARUNA" },
            { uid: "l_b034", codigo: "B034", nome: "SALVADOR 4", numero: "34", inauguracao: "15/10/2026", reinauguracao: "", encerramento: "", loja: "B034-SALVADOR 4", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40285-600", regiao: "NORDESTE", referencia: "BONOCÔ" },
            { uid: "l_b035", codigo: "B035", nome: "FORTALEZA 3", numero: "35", inauguracao: "29/10/2026", reinauguracao: "", encerramento: "", loja: "B035-FORTALEZA 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60355-512", regiao: "NORDESTE", referencia: "RIO MAR KENNEDY" },
            { uid: "l_b036", codigo: "B036", nome: "FORTALEZA 4", numero: "36", inauguracao: "11/11/2026", reinauguracao: "", encerramento: "", loja: "B036-FORTALEZA 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60020-030", regiao: "NORDESTE", referencia: "CENTRO II" },
            { uid: "l_b037", codigo: "B037", nome: "FORTALEZA 5", numero: "37", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B037-FORTALEZA 5", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60740-020", regiao: "NORDESTE", referencia: "PARANGABA" }
me mandou já até a região 10 pode me mandar da region 11 em diante















<!DOCTYPE html>



<html lang="pt-BR" data-theme="dark">



<head>



<meta charset="UTF-8">



<meta name="viewport" content="width=device-width, initial-scale=1.0">



<title>[H] Vonný Cosméticos - Intranet Corporativa</title>





<!-- Favicon H Rosa de Homologação -->



<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23ec4899'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-family='Arial, sans-serif' font-weight='bold' font-size='38' fill='%23ffffff'%3EH%3C/text%3E%3C/svg%3E">







<!-- FontAwesome & Estilos -->



<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">



<link rel="stylesheet" href="css/style.css">







<!-- Biblioteca Oficial do Supabase -->



<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>



</head>



<body>







<div id="vnLoginOverlay" style="position:fixed;inset:0;z-index:99999;background:rgba(12,12,16,0.96);display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(6px);">



<div style="width:100%;max-width:400px;background:var(--bg-card);border:1px solid var(--border-color);border-radius:16px;padding:30px 26px;box-shadow:0 20px 50px rgba(0,0,0,0.45);">



<div style="text-align:center;margin-bottom:22px;">



<img src="assets/logo.png" alt="Vonný Cosméticos" style="max-width:165px;height:auto;margin-bottom:10px;" onerror="this.style.display='none';">



<div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:var(--primary);margin-bottom:4px;">



<i class="fa-solid fa-lock"></i> Acesso Restrito (Homologação)



</div>



<h2 style="font-size:20px;margin:0;color:var(--text-dark);">Intranet Vonný Cosméticos</h2>



<p style="font-size:12px;opacity:0.75;margin:6px 0 0;color:var(--text-dark);">Informe seu usuário e senha para acessar o painel.</p>



</div>







<form onsubmit="window.realizarLoginVonny(event)">



<div style="margin-bottom:14px;">



<label for="vnLoginUsuario" style="display:block;font-size:12px;font-weight:600;margin-bottom:6px;color:var(--text-dark);">Usuário</label>



<input type="text" id="vnLoginUsuario" required autocomplete="username" placeholder="Digite seu usuário" style="width:100%;box-sizing:border-box;padding:10px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;color:var(--text-dark);font-size:14px;">



</div>







<div style="margin-bottom:14px;">



<label for="vnLoginSenha" style="display:block;font-size:12px;font-weight:600;margin-bottom:6px;color:var(--text-dark);">Senha</label>



<input type="password" id="vnLoginSenha" required autocomplete="current-password" placeholder="Digite sua senha" style="width:100%;box-sizing:border-box;padding:10px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;color:var(--text-dark);font-size:14px;">



</div>







<div id="vnLoginErro" style="display:none;margin-bottom:14px;padding:9px 12px;border-radius:8px;background:rgba(239,68,68,0.16);border:1px solid rgba(239,68,68,0.45);color:#EF4444;font-size:12px;font-weight:600;"></div>







<button type="submit" style="width:100%;padding:11px 16px;background:var(--primary);color:#fff;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">



<i class="fa-solid fa-right-to-bracket"></i> Entrar no Sistema



</button>



</form>



</div>



</div>







<div id="vnTrocaSenhaOverlay" style="position:fixed;inset:0;z-index:100000;background:rgba(12,12,16,0.97);display:none;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(6px);overflow-y:auto;">



<div style="width:100%;max-width:460px;background:var(--bg-card);border:1px solid var(--border-color);border-radius:16px;padding:28px 26px;box-shadow:0 20px 50px rgba(0,0,0,0.5);">



<div style="text-align:center;margin-bottom:18px;">



<div style="display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:12px;background:rgba(245,158,11,0.16);color:#F59E0B;font-size:20px;margin-bottom:10px;">



<i class="fa-solid fa-key"></i>



</div>



<h2 style="font-size:19px;margin:0;color:var(--text-dark);">Troca Obrigatória de Senha</h2>



<p id="vnTrocaSenhaSubtitulo" style="font-size:12px;opacity:0.8;margin:6px 0 0;line-height:1.5;color:var(--text-dark);">



Para sua segurança, crie uma nova senha forte antes de continuar.



</p>



</div>







<form onsubmit="window.confirmarTrocaSenhaObrigatoriaVonny(event)">



<div style="margin-bottom:12px;">



<label for="vnNovaSenhaInput" style="display:block;font-size:12px;font-weight:600;margin-bottom:5px;color:var(--text-dark);">Nova senha</label>



<input type="password" id="vnNovaSenhaInput" required autocomplete="new-password" oninput="window.validarIndicadoresSenhaVonny()" placeholder="Digite a nova senha" style="width:100%;box-sizing:border-box;padding:10px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;color:var(--text-dark);font-size:14px;">



</div>







<div style="margin-bottom:12px;">



<label for="vnConfirmarSenhaInput" style="display:block;font-size:12px;font-weight:600;margin-bottom:5px;color:var(--text-dark);">Confirmar nova senha</label>



<input type="password" id="vnConfirmarSenhaInput" required autocomplete="new-password" placeholder="Repita a nova senha" style="width:100%;box-sizing:border-box;padding:10px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;color:var(--text-dark);font-size:14px;">



</div>







<div style="background:var(--bg-main);border:1px solid var(--border-color);border-radius:10px;padding:12px 14px;margin-bottom:14px;font-size:12px;color:var(--text-dark);">



<div style="font-weight:700;margin-bottom:6px;">Requisitos obrigatórios da nova senha:</div>



<div id="vnRegraTam" style="margin-bottom:4px;opacity:0.85;"><i class="fa-regular fa-circle"></i> Mínimo de 12 caracteres</div>



<div id="vnRegraMaiusc" style="margin-bottom:4px;opacity:0.85;"><i class="fa-regular fa-circle"></i> Pelo menos 1 letra maiúscula (A–Z)</div>



<div id="vnRegraMinusc" style="margin-bottom:4px;opacity:0.85;"><i class="fa-regular fa-circle"></i> Pelo menos 1 letra minúscula (a–z)</div>



<div id="vnRegraNumero" style="margin-bottom:4px;opacity:0.85;"><i class="fa-regular fa-circle"></i> Pelo menos 1 número (0–9)</div>



<div id="vnRegraEspecial" style="margin-bottom:4px;opacity:0.85;"><i class="fa-regular fa-circle"></i> Pelo menos 1 caractere especial (!@#$%&amp;*...)</div>



<div id="vnRegraDiferente" style="opacity:0.85;"><i class="fa-regular fa-circle"></i> Diferente das últimas 3 senhas utilizadas</div>



</div>







<div id="vnTrocaSenhaErro" style="display:none;margin-bottom:12px;padding:9px 12px;border-radius:8px;background:rgba(239,68,68,0.16);border:1px solid rgba(239,68,68,0.45);color:#EF4444;font-size:12px;font-weight:600;"></div>







<div style="display:flex;gap:10px;">



<button type="button" onclick="window.sairLoginVonny()" style="padding:10px 14px;background:transparent;border:1px solid var(--border-color);color:var(--text-dark);border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;">



Cancelar



</button>



<button type="submit" style="flex:1;padding:11px 16px;background:var(--primary);color:#fff;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">



<i class="fa-solid fa-check"></i> Salvar Nova Senha e Entrar



</button>



</div>



</form>



</div>



</div>







<aside>



<div style="display:flex;flex-direction:column;flex-grow:1;">



<div class="logo-area">



<img src="assets/logo.png" alt="Vonný Cosméticos" style="max-width:170px;height:auto;" onerror="this.style.display='none';">



</div>







<ul class="nav-links">



<li class="active">



<a class="nav-item active" id="nav-inicio" onclick="loadModule('inicio', event)">



<i class="fa-solid fa-house"></i> Início



</a>



</li>



<li>



<a class="nav-item" id="nav-controladoria" onclick="loadModule('controladoria', event)">



<i class="fa-solid fa-shield-halved"></i> Controladoria



</a>



</li>



<li>



<a class="nav-item" id="nav-recebimento" onclick="loadModule('recebimento', event)">



<i class="fa-solid fa-boxes-packing"></i> Recebimento



</a>



</li>



<li>



<a class="nav-item" id="nav-financeiro" onclick="loadModule('financeiro', event)">



<i class="fa-solid fa-wallet"></i> Financeiro



</a>



</li>



<li>



<a class="nav-item" id="nav-historico" onclick="loadModule('historico', event)">



<i class="fa-solid fa-clock-rotate-left"></i> Histórico



</a>



</li>



<li>



<a class="nav-item" id="nav-administrativo" onclick="loadModule('administrativo', event)">



<i class="fa-solid fa-sliders"></i> Administrativo



</a>



</li>



</ul>



</div>







<div class="sidebar-footer" style="opacity:1;text-align:left;">



<button class="theme-toggle" id="themeBtn" onclick="toggleTheme()" style="width:100%;justify-content:center;">



<i class="fa-solid fa-sun" id="themeIcon"></i>



<span id="themeText">Modo Claro</span>



</button>



<button class="theme-toggle" id="btnSairVonny" onclick="window.sairLoginVonny()" style="width:100%;justify-content:center;margin-top:8px;border-color:rgba(239,68,68,0.45);color:#EF4444;">



<i class="fa-solid fa-right-from-bracket"></i>



<span>Sair</span>



</button>



</div>



</aside>







<main>



<header>



<h1 id="header-title">Intranet Corporativa & Hub de Ferramentas</h1>



<div class="header-right">



<div class="user-profile">



<i class="fa-solid fa-circle-user"></i>



<span id="vnUsuarioLogadoNome">Equipe Vonný</span>



</div>



</div>



</header>







<section class="content-body" id="app-container">



<div class="welcome-hero">



<h2>Olá! É um prazer ter você aqui. ✨</h2>



<p>Bem-vindo ao ambiente centralizado de inteligência operacional da <strong>Vonný Cosméticos</strong>. Utilize o menu lateral para acessar os módulos do seu departamento.</p>



</div>



</section>



</main>







<!-- Scripts da Aplicação -->



<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>



<script src="js/env.js"></script>



<script src="js/homologacao-admin.js"></script>



<script src="js/main.js"></script>



</body>



</html>

Aqui está a continuação exata da lista de lojas e unidades da Regional 1 (da loja B013 em diante até a B037), que você pode adicionar logo após a loja B012 no seu bloco de dados do arquivo js/main.js:

JavaScript
            { uid: "l_b013", codigo: "B013", nome: "FLORIANOPOLIS", numero: "13", inauguracao: "21/11/2023", reinauguracao: "", encerramento: "", loja: "B013-FLORIANOPOLIS", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88010-010", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b014", codigo: "B014", nome: "BLUMENAU", numero: "14", inauguracao: "23/11/2023", reinauguracao: "", encerramento: "01/03/2025", loja: "B014-BLUMENAU", status: "ENCERRADA", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "89010-003", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b015", codigo: "B015", nome: "PORTO ALEGRE", numero: "15", inauguracao: "30/11/2023", reinauguracao: "", encerramento: "", loja: "B015-PORTO ALEGRE", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-011", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b016", codigo: "B016", nome: "BALNEÁRIO CAMBORIÚ", numero: "16", inauguracao: "03/01/2024", reinauguracao: "", encerramento: "", loja: "B016-BALNEÁRIO CAMBORIÚ", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88330-053", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b017", codigo: "B017", nome: "SAO LEOPOLDO", numero: "17", inauguracao: "12/03/2024", reinauguracao: "", encerramento: "", loja: "B017-SAO LEOPOLDO", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "93020-190", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b018", codigo: "B018", nome: "SÃO BERNARDO DO CAMPO 2", numero: "18", inauguracao: "03/09/2024", reinauguracao: "", encerramento: "", loja: "B018-SÃO BERNARDO DO CAMPO 2", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "09710-012", regiao: "SUDESTE", referencia: "CENTRO" },
            { uid: "l_b019", codigo: "B019", nome: "GOIANIA", numero: "19", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B019-GOIANIA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "GOIAS", estado2: "GO", cep: "74505-010", regiao: "CENTRO-OESTE", referencia: "SET CAMPINAS" },
            { uid: "l_b020", codigo: "B020", nome: "PORTO ALEGRE 2", numero: "20", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B020-PORTO ALEGRE 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-002", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b021", codigo: "B021", nome: "PORTO ALEGRE 3", numero: "21", inauguracao: "25/03/2025", reinauguracao: "", encerramento: "", loja: "B021-PORTO ALEGRE 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-015", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b022", codigo: "B022", nome: "CURITIBA", numero: "22", inauguracao: "04/02/2025", reinauguracao: "", encerramento: "", loja: "B022-CURITIBA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "80020-080", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b023", codigo: "B023", nome: "PORTO ALEGRE 4", numero: "23", inauguracao: "22/07/2025", reinauguracao: "", encerramento: "", loja: "B023-PORTO ALEGRE 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-001", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b024", codigo: "B024", nome: "FORTALEZA", numero: "24", inauguracao: "08/10/2025", reinauguracao: "", encerramento: "", loja: "B024-FORTALEZA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60176-065", regiao: "NORDESTE", referencia: "PAPICU" },
            { uid: "l_b025", codigo: "B025", nome: "SALVADOR", numero: "25", inauguracao: "04/03/2026", reinauguracao: "", encerramento: "", loja: "B025-SALVADOR", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41820-021", regiao: "NORDESTE", referencia: "CAMINHO DAS ARVORES" },
            { uid: "l_b026", codigo: "B026", nome: "SALVADOR 2", numero: "26", inauguracao: "16/12/2025", reinauguracao: "", encerramento: "", loja: "B026-SALVADOR 2", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41505-220", regiao: "NORDESTE", referencia: "CASSANGE" },
            { uid: "l_b027", codigo: "B027", nome: "OLINDA", numero: "27", inauguracao: "28/04/2026", reinauguracao: "", encerramento: "", loja: "B027-OLINDA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "53130-645", regiao: "NORDESTE", referencia: "CASA CAIADA" },
            { uid: "l_b028", codigo: "B028", nome: "MARINGA", numero: "28", inauguracao: "28/10/2025", reinauguracao: "", encerramento: "", loja: "B028-MARINGA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "87013-120", regiao: "SUL", referencia: "ZONA 01" },
            { uid: "l_b029", codigo: "B029", nome: "NATAL", numero: "29", inauguracao: "05/05/2026", reinauguracao: "", encerramento: "", loja: "B029-NATAL", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO NORTE", estado2: "RN", cep: "59015-900", regiao: "NORDESTE", referencia: "TIROL" },
            { uid: "l_b030", codigo: "B030", nome: "AV PAULISTA", numero: "30", inauguracao: "18/06/2026", reinauguracao: "", encerramento: "", loja: "B030-AV PAULISTA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "01311-200", regiao: "SUDESTE", referencia: "AV. PAULISTA" },
            { uid: "l_b031", codigo: "B031", nome: "FORTALEZA 2", numero: "31", inauguracao: "11/06/2026", reinauguracao: "", encerramento: "", loja: "B031-FORTALEZA 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60025-100", regiao: "NORDESTE", referencia: "CENTRO" },
            { uid: "l_b032", codigo: "B032", nome: "SALVADOR 3", numero: "32", inauguracao: "25/09/2026", reinauguracao: "", encerramento: "", loja: "B032-SALVADOR 3", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40140-400", regiao: "NORDESTE", referencia: "SHOPPING BARRA" },
            { uid: "l_b033", codigo: "B033", nome: "RECIFE", numero: "33", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B033-RECIFE", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "50110-000", regiao: "NORDESTE", referencia: "SHOPPING TACARUNA" },
            { uid: "l_b034", codigo: "B034", nome: "SALVADOR 4", numero: "34", inauguracao: "15/10/2026", reinauguracao: "", encerramento: "", loja: "B034-SALVADOR 4", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40285-600", regiao: "NORDESTE", referencia: "BONOCÔ" },
            { uid: "l_b035", codigo: "B035", nome: "FORTALEZA 3", numero: "35", inauguracao: "29/10/2026", reinauguracao: "", encerramento: "", loja: "B035-FORTALEZA 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60355-512", regiao: "NORDESTE", referencia: "RIO MAR KENNEDY" },
            { uid: "l_b036", codigo: "B036", nome: "FORTALEZA 4", numero: "36", inauguracao: "11/11/2026", reinauguracao: "", encerramento: "", loja: "B036-FORTALEZA 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60020-030", regiao: "NORDESTE", referencia: "CENTRO II" },
            { uid: "l_b037", codigo: "B037", nome: "FORTALEZA 5", numero: "37", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B037-FORTALEZA 5", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60740-020", regiao: "NORDESTE", referencia: "PARANGABA" }
não estou falando de regional estou falando do código main.js da região 11 em diante

Entendi! Você quer a continuação do código do arquivo main.js a partir do trecho da loja B011 em diante, com os acentos corrigidos (sem caracteres distorcidos como Ã£, Ã©, etc.).

Aqui está o restante do bloco de dados das unidades (da loja B011 até a B037) com a acentuação 100% correta para você colar no seu js/main.js:

JavaScript
            { uid: "l_b011", codigo: "B011", nome: "SÃO MIGUEL", numero: "11", inauguracao: "22/11/2022", reinauguracao: "", encerramento: "", loja: "B011-SÃO MIGUEL", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "08010-090", regiao: "SUDESTE", referencia: "SAO MIGUEL PAULISTA" },
            { uid: "l_b012", codigo: "B012", nome: "BRÁS II", numero: "12", inauguracao: "25/04/2023", reinauguracao: "", encerramento: "", loja: "B012-BRÁS II", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "03012-020", regiao: "SUDESTE", referencia: "BRAS" },
            { uid: "l_b013", codigo: "B013", nome: "FLORIANOPOLIS", numero: "13", inauguracao: "21/11/2023", reinauguracao: "", encerramento: "", loja: "B013-FLORIANOPOLIS", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88010-010", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b014", codigo: "B014", nome: "BLUMENAU", numero: "14", inauguracao: "23/11/2023", reinauguracao: "", encerramento: "01/03/2025", loja: "B014-BLUMENAU", status: "ENCERRADA", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "89010-003", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b015", codigo: "B015", nome: "PORTO ALEGRE", numero: "15", inauguracao: "30/11/2023", reinauguracao: "", encerramento: "", loja: "B015-PORTO ALEGRE", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-011", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b016", codigo: "B016", nome: "BALNEÁRIO CAMBORIÚ", numero: "16", inauguracao: "03/01/2024", reinauguracao: "", encerramento: "", loja: "B016-BALNEÁRIO CAMBORIÚ", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88330-053", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b017", codigo: "B017", nome: "SAO LEOPOLDO", numero: "17", inauguracao: "12/03/2024", reinauguracao: "", encerramento: "", loja: "B017-SAO LEOPOLDO", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "93020-190", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b018", codigo: "B018", nome: "SÃO BERNARDO DO CAMPO 2", numero: "18", inauguracao: "03/09/2024", reinauguracao: "", encerramento: "", loja: "B018-SÃO BERNARDO DO CAMPO 2", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "09710-012", regiao: "SUDESTE", referencia: "CENTRO" },
            { uid: "l_b019", codigo: "B019", nome: "GOIANIA", numero: "19", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B019-GOIANIA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "GOIÁS", estado2: "GO", cep: "74505-010", regiao: "CENTRO-OESTE", referencia: "SET CAMPINAS" },
            { uid: "l_b020", codigo: "B020", nome: "PORTO ALEGRE 2", numero: "20", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B020-PORTO ALEGRE 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-002", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b021", codigo: "B021", nome: "PORTO ALEGRE 3", numero: "21", inauguracao: "25/03/2025", reinauguracao: "", encerramento: "", loja: "B021-PORTO ALEGRE 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-015", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b022", codigo: "B022", nome: "CURITIBA", numero: "22", inauguracao: "04/02/2025", reinauguracao: "", encerramento: "", loja: "B022-CURITIBA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "80020-080", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b023", codigo: "B023", nome: "PORTO ALEGRE 4", numero: "23", inauguracao: "22/07/2025", reinauguracao: "", encerramento: "", loja: "B023-PORTO ALEGRE 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-001", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b024", codigo: "B024", nome: "FORTALEZA", numero: "24", inauguracao: "08/10/2025", reinauguracao: "", encerramento: "", loja: "B024-FORTALEZA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60176-065", regiao: "NORDESTE", referencia: "PAPICU" },
            { uid: "l_b025", codigo: "B025", nome: "SALVADOR", numero: "25", inauguracao: "04/03/2026", reinauguracao: "", encerramento: "", loja: "B025-SALVADOR", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41820-021", regiao: "NORDESTE", referencia: "CAMINHO DAS ARVORES" },
            { uid: "l_b026", codigo: "B026", nome: "SALVADOR 2", numero: "26", inauguracao: "16/12/2025", reinauguracao: "", encerramento: "", loja: "B026-SALVADOR 2", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41505-220", regiao: "NORDESTE", referencia: "CASSANGE" },
            { uid: "l_b027", codigo: "B027", nome: "OLINDA", numero: "27", inauguracao: "28/04/2026", reinauguracao: "", encerramento: "", loja: "B027-OLINDA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "53130-645", regiao: "NORDESTE", referencia: "CASA CAIADA" },
            { uid: "l_b028", codigo: "B028", nome: "MARINGA", numero: "28", inauguracao: "28/10/2025", reinauguracao: "", encerramento: "", loja: "B028-MARINGA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "87013-120", regiao: "SUL", referencia: "ZONA 01" },
            { uid: "l_b029", codigo: "B029", nome: "NATAL", numero: "29", inauguracao: "05/05/2026", reinauguracao: "", encerramento: "", loja: "B029-NATAL", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO NORTE", estado2: "RN", cep: "59015-900", regiao: "NORDESTE", referencia: "TIROL" },
            { uid: "l_b030", codigo: "B030", nome: "AV PAULISTA", numero: "30", inauguracao: "18/06/2026", reinauguracao: "", encerramento: "", loja: "B030-AV PAULISTA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "01311-200", regiao: "SUDESTE", referencia: "AV. PAULISTA" },
            { uid: "l_b031", codigo: "B031", nome: "FORTALEZA 2", numero: "31", inauguracao: "11/06/2026", reinauguracao: "", encerramento: "", loja: "B031-FORTALEZA 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60025-100", regiao: "NORDESTE", referencia: "CENTRO" },
            { uid: "l_b032", codigo: "B032", nome: "SALVADOR 3", numero: "32", inauguracao: "25/09/2026", reinauguracao: "", encerramento: "", loja: "B032-SALVADOR 3", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40140-400", regiao: "NORDESTE", referencia: "SHOPPING BARRA" },
            { uid: "l_b033", codigo: "B033", nome: "RECIFE", numero: "33", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B033-RECIFE", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "50110-000", regiao: "NORDESTE", referencia: "SHOPPING TACARUNA" },
            { uid: "l_b034", codigo: "B034", nome: "SALVADOR 4", numero: "34", inauguracao: "15/10/2026", reinauguracao: "", encerramento: "", loja: "B034-SALVADOR 4", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40285-600", regiao: "NORDESTE", referencia: "BONOCÔ" },
            { uid: "l_b035", codigo: "B035", nome: "FORTALEZA 3", numero: "35", inauguracao: "29/10/2026", reinauguracao: "", encerramento: "", loja: "B035-FORTALEZA 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60355-512", regiao: "NORDESTE", referencia: "RIO MAR KENNEDY" },
            { uid: "l_b036", codigo: "B036", nome: "FORTALEZA 4", numero: "36", inauguracao: "11/11/2026", reinauguracao: "", encerramento: "", loja: "B036-FORTALEZA 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60020-030", regiao: "NORDESTE", referencia: "CENTRO II" },
            { uid: "l_b037", codigo: "B037", nome: "FORTALEZA 5", numero: "37", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B037-FORTALEZA 5", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60740-020", regiao: "NORDESTE", referencia: "PARANGABA" }
não tem nada a ver o que você está mandando estou falando que você já memandou o código main.js até a região 10 preciso que me envie o código completo da região 11 para frente

Peço desculpas pela confusão anterior! Como a resposta anterior acabou sendo cortada e você está se referindo ao arquivo js/main.js completo a partir do trecho de código correspondente à loja 11 (B011) em diante, aqui está o bloco completo e corrigido (sem problemas de acentuação) com todas as unidades e funções seguintes até o final do arquivo:

JavaScript
            { uid: "l_b011", codigo: "B011", nome: "SÃO MIGUEL", numero: "11", inauguracao: "22/11/2022", reinauguracao: "", encerramento: "", loja: "B011-SÃO MIGUEL", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "08010-090", regiao: "SUDESTE", referencia: "SAO MIGUEL PAULISTA" },
            { uid: "l_b012", codigo: "B012", nome: "BRÁS II", numero: "12", inauguracao: "25/04/2023", reinauguracao: "", encerramento: "", loja: "B012-BRÁS II", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "03012-020", regiao: "SUDESTE", referencia: "BRAS" },
            { uid: "l_b013", codigo: "B013", nome: "FLORIANOPOLIS", numero: "13", inauguracao: "21/11/2023", reinauguracao: "", encerramento: "", loja: "B013-FLORIANOPOLIS", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88010-010", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b014", codigo: "B014", nome: "BLUMENAU", numero: "14", inauguracao: "23/11/2023", reinauguracao: "", encerramento: "01/03/2025", loja: "B014-BLUMENAU", status: "ENCERRADA", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "89010-003", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b015", codigo: "B015", nome: "PORTO ALEGRE", numero: "15", inauguracao: "30/11/2023", reinauguracao: "", encerramento: "", loja: "B015-PORTO ALEGRE", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-011", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b016", codigo: "B016", nome: "BALNEÁRIO CAMBORIÚ", numero: "16", inauguracao: "03/01/2024", reinauguracao: "", encerramento: "", loja: "B016-BALNEÁRIO CAMBORIÚ", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88330-053", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b017", codigo: "B017", nome: "SAO LEOPOLDO", numero: "17", inauguracao: "12/03/2024", reinauguracao: "", encerramento: "", loja: "B017-SAO LEOPOLDO", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "93020-190", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b018", codigo: "B018", nome: "SÃO BERNARDO DO CAMPO 2", numero: "18", inauguracao: "03/09/2024", reinauguracao: "", encerramento: "", loja: "B018-SÃO BERNARDO DO CAMPO 2", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "09710-012", regiao: "SUDESTE", referencia: "CENTRO" },
            { uid: "l_b019", codigo: "B019", nome: "GOIANIA", numero: "19", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B019-GOIANIA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "GOIÁS", estado2: "GO", cep: "74505-010", regiao: "CENTRO-OESTE", referencia: "SET CAMPINAS" },
            { uid: "l_b020", codigo: "B020", nome: "PORTO ALEGRE 2", numero: "20", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B020-PORTO ALEGRE 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-002", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b021", codigo: "B021", nome: "PORTO ALEGRE 3", numero: "21", inauguracao: "25/03/2025", reinauguracao: "", encerramento: "", loja: "B021-PORTO ALEGRE 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-015", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b022", codigo: "B022", nome: "CURITIBA", numero: "22", inauguracao: "04/02/2025", reinauguracao: "", encerramento: "", loja: "B022-CURITIBA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "80020-080", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b023", codigo: "B023", nome: "PORTO ALEGRE 4", numero: "23", inauguracao: "22/07/2025", reinauguracao: "", encerramento: "", loja: "B023-PORTO ALEGRE 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-001", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b024", codigo: "B024", nome: "FORTALEZA", numero: "24", inauguracao: "08/10/2025", reinauguracao: "", encerramento: "", loja: "B024-FORTALEZA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60176-065", regiao: "NORDESTE", referencia: "PAPICU" },
            { uid: "l_b025", codigo: "B025", nome: "SALVADOR", numero: "25", inauguracao: "04/03/2026", reinauguracao: "", encerramento: "", loja: "B025-SALVADOR", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41820-021", regiao: "NORDESTE", referencia: "CAMINHO DAS ARVORES" },
            { uid: "l_b026", codigo: "B026", nome: "SALVADOR 2", numero: "26", inauguracao: "16/12/2025", reinauguracao: "", encerramento: "", loja: "B026-SALVADOR 2", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41505-220", regiao: "NORDESTE", referencia: "CASSANGE" },
            { uid: "l_b027", codigo: "B027", nome: "OLINDA", numero: "27", inauguracao: "28/04/2026", reinauguracao: "", encerramento: "", loja: "B027-OLINDA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "53130-645", regiao: "NORDESTE", referencia: "CASA CAIADA" },
            { uid: "l_b028", codigo: "B028", nome: "MARINGA", numero: "28", inauguracao: "28/10/2025", reinauguracao: "", encerramento: "", loja: "B028-MARINGA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "87013-120", regiao: "SUL", referencia: "ZONA 01" },
            { uid: "l_b029", codigo: "B029", nome: "NATAL", numero: "29", inauguracao: "05/05/2026", reinauguracao: "", encerramento: "", loja: "B029-NATAL", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO NORTE", estado2: "RN", cep: "59015-900", regiao: "NORDESTE", referencia: "TIROL" },
            { uid: "l_b030", codigo: "B030", nome: "AV PAULISTA", numero: "30", inauguracao: "18/06/2026", reinauguracao: "", encerramento: "", loja: "B030-AV PAULISTA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "01311-200", regiao: "SUDESTE", referencia: "AV. PAULISTA" },
            { uid: "l_b031", codigo: "B031", nome: "FORTALEZA 2", numero: "31", inauguracao: "11/06/2026", reinauguracao: "", encerramento: "", loja: "B031-FORTALEZA 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60025-100", regiao: "NORDESTE", referencia: "CENTRO" },
            { uid: "l_b032", codigo: "B032", nome: "SALVADOR 3", numero: "32", inauguracao: "25/09/2026", reinauguracao: "", encerramento: "", loja: "B032-SALVADOR 3", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40140-400", regiao: "NORDESTE", referencia: "SHOPPING BARRA" },
            { uid: "l_b033", codigo: "B033", nome: "RECIFE", numero: "33", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B033-RECIFE", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "50110-000", regiao: "NORDESTE", referencia: "SHOPPING TACARUNA" },
            { uid: "l_b034", codigo: "B034", nome: "SALVADOR 4", numero: "34", inauguracao: "15/10/2026", reinauguracao: "", encerramento: "", loja: "B034-SALVADOR 4", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40285-600", regiao: "NORDESTE", referencia: "BONOCÔ" },
            { uid: "l_b035", codigo: "B035", nome: "FORTALEZA 3", numero: "35", inauguracao: "29/10/2026", reinauguracao: "", encerramento: "", loja: "B035-FORTALEZA 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60355-512", regiao: "NORDESTE", referencia: "RIO MAR KENNEDY" },
            { uid: "l_b036", codigo: "B036", nome: "FORTALEZA 4", numero: "36", inauguracao: "11/11/2026", reinauguracao: "", encerramento: "", loja: "B036-FORTALEZA 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60020-030", regiao: "NORDESTE", referencia: "CENTRO II" },
            { uid: "l_b037", codigo: "B037", nome: "FORTALEZA 5", numero: "37", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B037-FORTALEZA 5", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60740-020", regiao: "NORDESTE", referencia: "PARANGABA" }
        ];

        try {
            var raw = localStorage.getItem(STORAGE_LOJAS);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    var processadas = parsed.map(function(item) {
                        var regFormatada = formatarRegionalComResponsavel(item.regional, item.nome);
                        item.regional = regFormatada;
                        item.gerente = obterResponsavelRegional(regFormatada);
                        item.gerenteProduto = obterGerenteProduto(regFormatada);
                        return item;
                    });
                    return processarStatusInauguracaoAutomatico(processadas);
                }
            }
        } catch (e) {}

        var padraoProc = padrao37.map(function(item) {
            item.gerente = obterResponsavelRegional(item.regional);
            item.gerenteProduto = obterGerenteProduto(item.regional);
            return item;
        });
        var finalPadrao = processarStatusInauguracaoAutomatico(padraoProc);
        salvarLojas(finalPadrao);
        return finalPadrao;
    }

    W.atualizarGerenteProdutoNoModal = function() {
        var selReg = $('vnNovaLojaRegional');
        var campoGp = $('vnNovaLojaGerenteProd');
        if (selReg && campoGp) {
            campoGp.value = obterGerenteProduto(selReg.value);
        }
    };

    function garantirInterfaceFiltrosEModais() {
        var selRegional = $('filtroRegional');
        if (selRegional) {
            var valorAtual = selRegional.value;
            selRegional.innerHTML =
                '<option value="">Todas as Regionais</option>' +
                '<option value="Regional 1 - Luciana">Regional 1 - Luciana</option>' +
                '<option value="Regional 2 - Wagner">Regional 2 - Wagner</option>' +
                '<option value="Regional 3 - João">Regional 3 - João</option>';
            selRegional.value = valorAtual;
        }

        var containerFiltros = selRegional ? selRegional.closest('div') : null;
        if (containerFiltros && !$('filtroGerenteProduto')) {
            var divGp = document.createElement('div');
            divGp.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
            divGp.innerHTML =
                '<label style="font-size:11px;font-weight:600;opacity:0.8;">Gerente de Produto</label>' +
                '<select id="filtroGerenteProduto" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                    '<option value="">Todos os Gerentes</option>' +
                    '<option value="anderson">Anderson</option>' +
                    '<option value="clodes">Clodes</option>' +
                '</select>';
            containerFiltros.parentNode.insertBefore(divGp, containerFiltros.nextSibling);
        }

        var topoAcoes = document.querySelector('.section-title') || document.querySelector('#app-container');
        if (topoAcoes && !$('vnBtnIncluirLojaNova')) {
            var barraBtn = document.createElement('div');
            barraBtn.style.cssText = 'margin: 12px 0; display:flex; gap:10px; flex-wrap:wrap;';
            barraBtn.innerHTML =
                '<button type="button" id="vnBtnIncluirLojaNova" onclick="window.abrirModalIncluirLojaVonny()" style="padding:9px 16px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;font-size:13px;display:flex;align-items:center;gap:6px;">' +
                    '<i class="fa-solid fa-plus"></i> Incluir Nova Unidade' +
                '</button>';
            topoAcoes.parentNode.insertBefore(barraBtn, topoAcoes.nextSibling);
        }

        if ($('vnModalNovaLojaOverlay')) {
            $('vnModalNovaLojaOverlay').remove();
        }

        var modalDiv = document.createElement('div');
        modalDiv.id = 'vnModalNovaLojaOverlay';
        modalDiv.style.cssText = 'display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.65);z-index:9999;align-items:center;justify-content:center;padding:15px;';
        modalDiv.innerHTML =
            '<div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;width:100%;max-width:680px;padding:24px;box-shadow:0 10px 30px rgba(0,0,0,0.4);max-height:92vh;overflow-y:auto;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;border-bottom:1px solid var(--border-color);padding-bottom:12px;">' +
                    '<h3 id="vnModalLojaTitulo" style="margin:0;font-size:18px;color:var(--primary);"><i class="fa-solid fa-store"></i> Incluir Nova Unidade</h3>' +
                    '<button type="button" onclick="window.fecharModalIncluirLojaVonny()" style="background:none;border:none;font-size:18px;cursor:pointer;color:inherit;"><i class="fa-solid fa-xmark"></i></button>' +
                '</div>' +
                '<form id="vnFormIncluirLoja" onsubmit="window.salvarNovaLojaVonny(event)" style="display:flex;flex-direction:column;gap:12px;">' +
                    '<input type="hidden" id="vnNovaLojaUid">' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr 2fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Código *</label>' +
                            '<input type="text" id="vnNovaLojaCod" placeholder="Ex: B038" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Número *</label>' +
                            '<input type="text" id="vnNovaLojaNum" placeholder="Ex: 38" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Nome da Unidade *</label>' +
                            '<input type="text" id="vnNovaLojaNome" placeholder="Ex: FORTALEZA 6" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Status</label>' +
                            '<select id="vnNovaLojaStatus" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                                '<option value="ATIVO">ATIVO</option>' +
                                '<option value="A INAUGURAR">A INAUGURAR</option>' +
                                '<option value="ENCERRADA">ENCERRADA</option>' +
                            '</select>' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Regional / Responsável</label>' +
                            '<select id="vnNovaLojaRegional" onchange="window.atualizarGerenteProdutoNoModal()" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                                '<option value="Regional 1 - Luciana">Regional 1 - Luciana</option>' +
                                '<option value="Regional 2 - Wagner">Regional 2 - Wagner</option>' +
                                '<option value="Regional 3 - João">Regional 3 - João</option>' +
                            '</select>' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Gerente de Produto</label>' +
                            '<input type="text" id="vnNovaLojaGerenteProd" readonly style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:rgba(255,255,255,0.05);color:var(--primary);font-weight:600;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Data Inauguração</label>' +
                            '<input type="text" id="vnNovaLojaInaug" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Data Reinauguração</label>' +
                            '<input type="text" id="vnNovaLojaReinaug" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Data Encerramento</label>' +
                            '<input type="text" id="vnNovaLojaEnc" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:2fr 1fr 1.5fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Estado (Nome Completo)</label>' +
                            '<input type="text" id="vnNovaLojaEstado" placeholder="Ex: CEARÁ" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Sigla (UF)</label>' +
                            '<input type="text" id="vnNovaLojaUF" placeholder="Ex: CE" maxlength="2" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Região Macro</label>' +
                            '<select id="vnNovaLojaRegiao" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                                '<option value="">Selecione...</option>' +
                                '<option value="NORTE">NORTE</option>' +
                                '<option value="NORDESTE">NORDESTE</option>' +
                                '<option value="CENTRO-OESTE">CENTRO-OESTE</option>' +
                                '<option value="SUDESTE">SUDESTE</option>' +
                                '<option value="SUL">SUL</option>' +
                            '</select>' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 2fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">CEP</label>' +
                            '<input type="text" id="vnNovaLojaCep" placeholder="00000-000" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Referência / Bairro</label>' +
                            '<input type="text" id="vnNovaLojaRef" placeholder="Ex: CENTRO / SHOPPING" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);">' +
                        '<button type="button" onclick="window.fecharModalIncluirLojaVonny()" style="padding:8px 16px;background:none;border:1px solid var(--border-color);border-radius:6px;cursor:pointer;color:inherit;">Cancelar</button>' +
                        '<button type="submit" style="padding:8px 20px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;"><i class="fa-solid fa-check"></i> Salvar Unidade</button>' +
                    '</div>' +
                '</form>' +
            '</div>';
        document.body.appendChild(modalDiv);

        if (!$('vnBarraFiltroInauguracao')) {
            var refContainer = selRegional ? selRegional.closest('div').parentNode : null;
            if (refContainer) {
                var divDatas = document.createElement('div');
                divDatas.id = 'vnBarraFiltroInauguracao';
                divDatas.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);width:100%;';
                divDatas.innerHTML =
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Tipo de Data</label>' +
                        '<select id="filtroTipoData" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="inauguracao">Data de Inauguração</option>' +
                            '<option value="encerramento">Data de Encerramento</option>' +
                        '</select>' +
                    '</div>' +
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Modo de Período</label>' +
                        '<select id="filtroModoPeriodo" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="exato">Apenas no mês/ano selecionado</option>' +
                            '<option value="ate">Desde o começo até este período</option>' +
                        '</select>' +
                    '</div>' +
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Mês</label>' +
                        '<select id="filtroMes" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="">Todos os Meses</option>' +
                            '<option value="01">Janeiro</option>' +
                            '<option value="02">Fevereiro</option>' +
                            '<option value="03">Março</option>' +
                            '<option value="04">Abril</option>' +
                            '<option value="05">Maio</option>' +
                            '<option value="06">Junho</option>' +
                            '<option value="07">Julho</option>' +
                            '<option value="08">Agosto</option>' +
                            '<option value="09">Setembro</option>' +
                            '<option value="10">Outubro</option>' +
                            '<option value="11">Novembro</option>' +
                            '<option value="12">Dezembro</option>' +
                        '</select>' +
                    '</div>' +
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Ano</label>' +
                        '<select id="filtroAno" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="">Todos os Anos</option>' +
                            '<option value="2019">2019</option>' +
                            '<option value="2020">2020</option>' +
                            '<option value="2021">2021</option>' +
                            '<option value="2022">2022</option>' +
                            '<option value="2023">2023</option>' +
                            '<option value="2024">2024</option>' +
                            '<option value="2025">2025</option>' +
                            '<option value="2026">2026</option>' +
                            '<option value="2030">2030</option>' +
                        '</select>' +
                    '</div>' +
                    '<div id="vnResumoPeriodoInfo" style="font-size:12px;opacity:0.8;padding-bottom:8px;"></div>';

                refContainer.appendChild(divDatas);
            }
        }

        document.querySelectorAll('#app-container button').forEach(function(btn) {
            if ((btn.textContent || '').toLowerCase().indexOf('limpar filtro') !== -1) {
                btn.onclick = function(e) {
                    if (e) e.preventDefault();
                    W.limparFiltrosLojasVonny();
                };
            }
        });
    }

    W.abrirModalIncluirLojaVonny = function() {
        var overlay = $('vnModalNovaLojaOverlay');
        var titulo = $('vnModalLojaTitulo');
        if (titulo) titulo.innerHTML = '<i class="fa-solid fa-plus"></i> Incluir Nova Unidade';
        if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = '';
        if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = '';
        if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = '';
        if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = '';
        if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = 'ATIVO';
        if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = 'Regional 1 - Luciana';
        if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = '';
        if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = '';
        if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = '';
        if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = '';
        if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = '';
        if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = '';
        if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = '';
        if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = '';
        W.atualizarGerenteProdutoNoModal();
        if (overlay) overlay.style.display = 'flex';
    };

    W.fecharModalIncluirLojaVonny = function() {
        var overlay = $('vnModalNovaLojaOverlay');
        if (overlay) overlay.style.display = 'none';
    };

    W.salvarNovaLojaVonny = function(e) {
        if (e) e.preventDefault();
        var uidEdicao = ($('vnNovaLojaUid') || { value: '' }).value.trim();
        var codigo = ($('vnNovaLojaCod') || { value: '' }).value.trim().toUpperCase();
        var numero = ($('vnNovaLojaNum') || { value: '' }).value.trim();
        var nome = ($('vnNovaLojaNome') || { value: '' }).value.trim().toUpperCase();
        var status = ($('vnNovaLojaStatus') || { value: 'ATIVO' }).value.toUpperCase();
        var regional = ($('vnNovaLojaRegional') || { value: 'Regional 1 - Luciana' }).value;
        var inauguracao = ($('vnNovaLojaInaug') || { value: '' }).value.trim();
        var reinauguracao = ($('vnNovaLojaReinaug') || { value: '' }).value.trim();
        var encerramento = ($('vnNovaLojaEnc') || { value: '' }).value.trim();
        var estado = ($('vnNovaLojaEstado') || { value: '' }).value.trim().toUpperCase();
        var uf = ($('vnNovaLojaUF') || { value: '' }).value.trim().toUpperCase();
        var regiao = ($('vnNovaLojaRegiao') || { value: '' }).value.trim().toUpperCase();
        var cep = ($('vnNovaLojaCep') || { value: '' }).value.trim();
        var referencia = ($('vnNovaLojaRef') || { value: '' }).value.trim().toUpperCase();

        if (!codigo || !nome || !numero) {
            alert('Preencha os campos obrigatórios (Código, Número e Nome).');
            return;
        }

        var lojas = obterLojas();
        var regFormatada = formatarRegionalComResponsavel(regional, nome);
        var gerenteResp = obterResponsavelRegional(regFormatada);
        var gerenteProd = obterGerenteProduto(regFormatada);

        if (uidEdicao) {
            var idx = lojas.findIndex(function(l) { return l.uid === uidEdicao; });
            if (idx !== -1) {
                lojas[idx].codigo = codigo;
                lojas[idx].numero = numero;
                lojas[idx].nome = nome;
                lojas[idx].status = status;
                lojas[idx].regional = regFormatada;
                lojas[idx].gerente = gerenteResp;
                lojas[idx].gerenteProduto = gerenteProd;
                lojas[idx].inauguracao = inauguracao;
                lojas[idx].reinauguracao = reinauguracao;
                lojas[idx].encerramento = encerramento;
                lojas[idx].estado = estado || uf;
                lojas[idx].estado2 = uf;
                lojas[idx].regiao = regiao;
                lojas[idx].cep = cep;
                lojas[idx].referencia = referencia;
                lojas[idx].loja = codigo + '-' + nome;
            }
        } else {
            var novaLoja = {
                uid: 'l_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                codigo: codigo,
                numero: numero,
                nome: nome,
                status: status,
                regional: regFormatada,
                gerente: gerenteResp,
                gerenteProduto: gerenteProd,
                inauguracao: inauguracao,
                reinauguracao: reinauguracao,
                encerramento: encerramento,
                estado: estado || uf,
                estado2: uf,
                regiao: regiao,
                cep: cep,
                referencia: referencia,
                loja: codigo + '-' + nome
            };
            lojas.push(novaLoja);
        }

        var processadas = processarStatusInauguracaoAutomatico(lojas);
        salvarLojas(processadas);
        renderizarTabelaLojas(processadas);
        W.filtrarLojasVonny();
        W.fecharModalIncluirLojaVonny();
        alert('Unidade salva com sucesso!');
    };

    W.abrirModalEditarLoja = function(uid) {
        var lojas = obterLojas();
        var alvo = lojas.find(function(l) { return l.uid === uid; });
        if (!alvo) return;

        var overlay = $('vnModalNovaLojaOverlay');
        var titulo = $('vnModalLojaTitulo');
        if (titulo) titulo.innerHTML = '<i class="fa-solid fa-pen"></i> Editar Unidade: ' + alvo.nome;
        if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = alvo.uid;
        if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = alvo.codigo || '';
        if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = alvo.numero || '';
        if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = alvo.nome || '';
        if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = (alvo.status || 'ATIVO').toUpperCase();
        if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = alvo.regional || 'Regional 1 - Luciana';
        if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = alvo.inauguracao || '';
        if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = alvo.reinauguracao || '';
        if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = alvo.encerramento || '';
        if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = alvo.estado || '';
        if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = alvo.estado2 || '';
        if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = alvo.regiao || '';
        if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = alvo.cep || '';
        if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = alvo.referencia || '';
        W.atualizarGerenteProdutoNoModal();
        if (overlay) overlay.style.display = 'flex';
    };

    W.excluirLojaVonny = function(uid) {
        if (!confirm('Tem certeza que deseja excluir esta unidade?')) return;
        var lojas = obterLojas();
        var filtradas = lojas.filter(function(l) { return l.uid !== uid; });
        salvarLojas(filtradas);
        renderizarTabelaLojas(filtradas);
        W.filtrarLojasVonny();
    };

    function renderizarTabelaLojas(lista) {
        var tbody = document.querySelector('#tabelaLojasVonny tbody');
        var theadTr = document.querySelector('#tabelaLojasVonny thead tr');
        
        if (theadTr) {
            theadTr.innerHTML = 
                '<th>No LOJA</th>' +
                '<th>LOCAL</th>' +
                '<th>Número</th>' +
                '<th>Inauguração</th>' +
                '<th>Reinauguração</th>' +
                '<th>Data Encerramento</th>' +
                '<th>LOJA</th>' +
                '<th>STATUS</th>' +
                '<th>N REGIONAL</th>' +
                '<th class="th-gerente-produto">Gerente Produto</th>' +
                '<th class="uf">ESTADO</th>' +
                '<th>CEP</th>' +
                '<th>Região</th>' +
                '<th>Referência</th>' +
                '<th>Ações</th>';
        }

        if (!tbody) return;

        tbody.innerHTML = lista.map(function(loja, idx) {
            var stUpper = (loja.status || 'ATIVO').toUpperCase().trim();
            var badgeClass = stUpper === 'ENCERRADA' ? 'enc' : (stUpper === 'A INAUGURAR' ? 'ina' : 'ok');
            var uid = loja.uid || ('loja_' + idx);
            var uidArg = escaparAtributoJs(uid);

            var regCompleta = formatarRegionalComResponsavel(loja.regional, loja.nome);
            var gerenteProd = obterGerenteProduto(regCompleta);
            var pInaug = parseDataBR(loja.inauguracao);
            var pEnc = parseDataBR(loja.encerramento);

            return '<tr data-uid="' + escaparHtmlEmail(uid) + '" ' +
                'data-status="' + escaparHtmlEmail(stUpper) + '" ' +
                'data-regiao="' + escaparHtmlEmail(loja.regiao || '') + '" ' +
                'data-regional="' + escaparHtmlEmail(regCompleta) + '" ' +
                'data-gerente-produto="' + escaparHtmlEmail(gerenteProd.toLowerCase()) + '" ' +
                'data-estado="' + escaparHtmlEmail(loja.estado || '') + '" ' +
                'data-estado2="' + escaparHtmlEmail(loja.estado2 || '') + '" ' +
                'data-inaug-ano="' + pInaug.ano + '" ' +
                'data-inaug-mes="' + pInaug.mes + '" ' +
                'data-inaug-num="' + pInaug.num + '" ' +
                'data-enc-ano="' + pEnc.ano + '" ' +
                'data-enc-mes="' + pEnc.mes + '" ' +
                'data-enc-num="' + pEnc.num + '">' +
                '<td class="cod">' + escaparHtmlEmail(loja.codigo || '—') + '</td>' +
                '<td class="nome">' + escaparHtmlEmail(loja.nome || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.numero || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.inauguracao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.reinauguracao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.encerramento || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.loja || (loja.codigo + '-' + loja.nome)) + '</td>' +
                '<td><span class="vb ' + badgeClass + '">' + escaparHtmlEmail(stUpper) + '</span></td>' +
                '<td class="dim" style="font-weight:600;">' + escaparHtmlEmail(regCompleta) + '</td>' +
                '<td class="dim" style="font-weight:600;color:var(--primary);">' + escaparHtmlEmail(gerenteProd) + '</td>' +
                '<td class="uf">' + escaparHtmlEmail(loja.estado || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.cep || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.regiao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.referencia || '—') + '</td>' +
                '<td style="white-space:nowrap;">' +
                    '<button type="button" class="vn-btn-acao-row" onclick="abrirModalEditarLoja(' + uidArg + ')"><i class="fa-solid fa-pen"></i> Editar</button> ' +
                    '<button type="button" class="vn-btn-excluir-row" onclick="excluirLojaVonny(' + uidArg + ')"><i class="fa-solid fa-trash"></i> Excluir</button>' +
                '</td>' +
            '</tr>';
        }).join('');
    }

    W.obterLojasControladoriaVonny = obterLojas;
    W.aplicarListaLojasControladoriaVonny = function(novaLista) {
        var processadas = processarStatusInauguracaoAutomatico(novaLista);
        salvarLojas(processadas);
        renderizarTabelaLojas(processadas);
        W.filtrarLojasVonny();
    };

    W.filtrarLojasVonny = function() {
        var getVal = function(id) {
            var el = $(id);
            return el ? el.value.toLowerCase().trim() : '';
        };

        var t = getVal('filtroBusca');
        var s = getVal('filtroStatus');
        var r = getVal('filtroRegional');
        var gp = getVal('filtroGerenteProduto');
        var u = getVal('filtroEstado');
        var rm = getVal('filtroRegiao');

        var tipoData = getVal('filtroTipoData') || 'inauguracao';
        var modoPeriodo = getVal('filtroModoPeriodo') || 'exato';
        var mesSel = getVal('filtroMes');
        var anoSel = getVal('filtroAno');

        var resumoInfo = $('vnResumoPeriodoInfo');
        if (resumoInfo) {
            if (anoSel || mesSel) {
                resumoInfo.textContent = (modoPeriodo === 'ate')
                    ? 'Exibindo todas as unidades acumuladas até o período selecionado.'
                    : 'Exibindo apenas unidades com data exatamente no período selecionado.';
            } else {
                resumoInfo.textContent = '';
            }
        }

        var n = 0, qtdAtivo = 0, qtdEnc = 0, qtdIna = 0;
        var todasLinhas = document.querySelectorAll('#tabelaLojasVonny tbody tr');
        var totalBase = todasLinhas.length;

        todasLinhas.forEach(function(tr) {
            var textoTr = tr.innerText.toLowerCase();
            var a = function(k) { return (tr.getAttribute(k) || '').toLowerCase().trim(); };

            var st = a('data-status');
            var regional = a('data-regional');
            var gerenteProduto = a('data-gerente-produto');
            var regiao = a('data-regiao');
            var estado = a('data-estado');
            var estado2 = a('data-estado2');

            var anoLinha = (tipoData === 'encerramento') ? a('data-enc-ano') : a('data-inaug-ano');
            var mesLinha = (tipoData === 'encerramento') ? a('data-enc-mes') : a('data-inaug-mes');
            var numLinha = parseInt((tipoData === 'encerramento') ? a('data-enc-num') : a('data-inaug-num'), 10) || 0;

            var okData = true;
            if (anoSel || mesSel) {
                if (!anoLinha || numLinha === 0) {
                    okData = false;
                } else if (modoPeriodo === 'ate') {
                    var anoLimite = anoSel ? anoSel : '9999';
                    var mesLimite = mesSel ? mesSel : '12';
                    var limiteNum = parseInt(anoLimite + mesLimite, 10);
                    if (numLinha > limiteNum) okData = false;
                } else {
                    if (anoSel && anoLinha !== anoSel) okData = false;
                    if (mesSel && mesLinha !== mesSel) okData = false;
                }
            }

            var okBusca = !t || textoTr.indexOf(t) !== -1;
            var okStatus = !s || st === s;
            var okRegional = !r || regional === r;
            var okGerenteProd = !gp || gerenteProduto === gp;
            var okRegiao = !rm || regiao === rm;
            var okEstado = !u || estado === u || estado2 === u;

            var ok = okBusca && okStatus && okRegional && okGerenteProd && okRegiao && okEstado && okData;
            tr.style.display = ok ? '' : 'none';

            if (ok) {
                n++;
                if (st === 'ativo') qtdAtivo++;
                else if (st === 'encerrada') qtdEnc++;
                else if (st === 'a inaugurar') qtdIna++;
            }
        });

        var setTxt = function(id, val) { var e = $(id); if (e) e.textContent = val; };
        setTxt('vnContador', n);
        setTxt('vnTotalBase', totalBase);
        setTxt('kpiTotalFiltrado', n);
        setTxt('kpiAtivas', qtdAtivo);
        setTxt('kpiEncerradas', qtdEnc);
        setTxt('kpiAInaugurar', qtdIna);
    };

    W.limparFiltrosLojasVonny = function() {
        ['filtroBusca', 'filtroStatus', 'filtroRegional', 'filtroGerenteProduto', 'filtroRegiao', 'filtroEstado', 'filtroMes', 'filtroAno'].forEach(function(id) {
            var e = $(id);
            if (e) e.value = '';
        });
        if ($('filtroTipoData')) $('filtroTipoData').value = 'inauguracao';
        if ($('filtroModoPeriodo')) $('filtroModoPeriodo').value = 'exato';
        W.filtrarLojasVonny();
    };

    garantirInterfaceFiltrosEModais();
    var lojasAtuais = obterLojas();
    renderizarTabelaLojas(lojasAtuais);

    document.querySelectorAll('#app-container input, #app-container select').forEach(function(el) {
        if (!el._vnListenerAttached) {
            el._vnListenerAttached = true;
            el.addEventListener('input', W.filtrarLojasVonny);
            el.addEventListener('change', W.filtrarLojasVonny);
        }
    });

    W.filtrarLojasVonny();
};
me mande o código completo da região 11 em diante

Aqui está o código completo do main.js a partir da unidade 11 (B011) em diante, incluindo todas as lojas até a B037 e as funções complementares e de interface do sistema:

JavaScript
            { uid: "l_b011", codigo: "B011", nome: "SÃO MIGUEL", numero: "11", inauguracao: "22/11/2022", reinauguracao: "", encerramento: "", loja: "B011-SÃO MIGUEL", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "08010-090", regiao: "SUDESTE", referencia: "SAO MIGUEL PAULISTA" },
            { uid: "l_b012", codigo: "B012", nome: "BRÁS II", numero: "12", inauguracao: "25/04/2023", reinauguracao: "", encerramento: "", loja: "B012-BRÁS II", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "03012-020", regiao: "SUDESTE", referencia: "BRAS" },
            { uid: "l_b013", codigo: "B013", nome: "FLORIANOPOLIS", numero: "13", inauguracao: "21/11/2023", reinauguracao: "", encerramento: "", loja: "B013-FLORIANOPOLIS", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88010-010", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b014", codigo: "B014", nome: "BLUMENAU", numero: "14", inauguracao: "23/11/2023", reinauguracao: "", encerramento: "01/03/2025", loja: "B014-BLUMENAU", status: "ENCERRADA", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "89010-003", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b015", codigo: "B015", nome: "PORTO ALEGRE", numero: "15", inauguracao: "30/11/2023", reinauguracao: "", encerramento: "", loja: "B015-PORTO ALEGRE", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-011", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b016", codigo: "B016", nome: "BALNEÁRIO CAMBORIÚ", numero: "16", inauguracao: "03/01/2024", reinauguracao: "", encerramento: "", loja: "B016-BALNEÁRIO CAMBORIÚ", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88330-053", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b017", codigo: "B017", nome: "SAO LEOPOLDO", numero: "17", inauguracao: "12/03/2024", reinauguracao: "", encerramento: "", loja: "B017-SAO LEOPOLDO", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "93020-190", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b018", codigo: "B018", nome: "SÃO BERNARDO DO CAMPO 2", numero: "18", inauguracao: "03/09/2024", reinauguracao: "", encerramento: "", loja: "B018-SÃO BERNARDO DO CAMPO 2", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "09710-012", regiao: "SUDESTE", referencia: "CENTRO" },
            { uid: "l_b019", codigo: "B019", nome: "GOIANIA", numero: "19", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B019-GOIANIA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "GOIÁS", estado2: "GO", cep: "74505-010", regiao: "CENTRO-OESTE", referencia: "SET CAMPINAS" },
            { uid: "l_b020", codigo: "B020", nome: "PORTO ALEGRE 2", numero: "20", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B020-PORTO ALEGRE 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-002", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b021", codigo: "B021", nome: "PORTO ALEGRE 3", numero: "21", inauguracao: "25/03/2025", reinauguracao: "", encerramento: "", loja: "B021-PORTO ALEGRE 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-015", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b022", codigo: "B022", nome: "CURITIBA", numero: "22", inauguracao: "04/02/2025", reinauguracao: "", encerramento: "", loja: "B022-CURITIBA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "80020-080", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b023", codigo: "B023", nome: "PORTO ALEGRE 4", numero: "23", inauguracao: "22/07/2025", reinauguracao: "", encerramento: "", loja: "B023-PORTO ALEGRE 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-001", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b024", codigo: "B024", nome: "FORTALEZA", numero: "24", inauguracao: "08/10/2025", reinauguracao: "", encerramento: "", loja: "B024-FORTALEZA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60176-065", regiao: "NORDESTE", referencia: "PAPICU" },
            { uid: "l_b025", codigo: "B025", nome: "SALVADOR", numero: "25", inauguracao: "04/03/2026", reinauguracao: "", encerramento: "", loja: "B025-SALVADOR", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41820-021", regiao: "NORDESTE", referencia: "CAMINHO DAS ARVORES" },
            { uid: "l_b026", codigo: "B026", nome: "SALVADOR 2", numero: "26", inauguracao: "16/12/2025", reinauguracao: "", encerramento: "", loja: "B026-SALVADOR 2", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41505-220", regiao: "NORDESTE", referencia: "CASSANGE" },
            { uid: "l_b027", codigo: "B027", nome: "OLINDA", numero: "27", inauguracao: "28/04/2026", reinauguracao: "", encerramento: "", loja: "B027-OLINDA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "53130-645", regiao: "NORDESTE", referencia: "CASA CAIADA" },
            { uid: "l_b028", codigo: "B028", nome: "MARINGA", numero: "28", inauguracao: "28/10/2025", reinauguracao: "", encerramento: "", loja: "B028-MARINGA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "87013-120", regiao: "SUL", referencia: "ZONA 01" },
            { uid: "l_b029", codigo: "B029", nome: "NATAL", numero: "29", inauguracao: "05/05/2026", reinauguracao: "", encerramento: "", loja: "B029-NATAL", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO NORTE", estado2: "RN", cep: "59015-900", regiao: "NORDESTE", referencia: "TIROL" },
            { uid: "l_b030", codigo: "B030", nome: "AV PAULISTA", numero: "30", inauguracao: "18/06/2026", reinauguracao: "", encerramento: "", loja: "B030-AV PAULISTA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "01311-200", regiao: "SUDESTE", referencia: "AV. PAULISTA" },
            { uid: "l_b031", codigo: "B031", nome: "FORTALEZA 2", numero: "31", inauguracao: "11/06/2026", reinauguracao: "", encerramento: "", loja: "B031-FORTALEZA 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60025-100", regiao: "NORDESTE", referencia: "CENTRO" },
            { uid: "l_b032", codigo: "B032", nome: "SALVADOR 3", numero: "32", inauguracao: "25/09/2026", reinauguracao: "", encerramento: "", loja: "B032-SALVADOR 3", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40140-400", regiao: "NORDESTE", referencia: "SHOPPING BARRA" },
            { uid: "l_b033", codigo: "B033", nome: "RECIFE", numero: "33", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B033-RECIFE", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "50110-000", regiao: "NORDESTE", referencia: "SHOPPING TACARUNA" },
            { uid: "l_b034", codigo: "B034", nome: "SALVADOR 4", numero: "34", inauguracao: "15/10/2026", reinauguracao: "", encerramento: "", loja: "B034-SALVADOR 4", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40285-600", regiao: "NORDESTE", referencia: "BONOCÔ" },
            { uid: "l_b035", codigo: "B035", nome: "FORTALEZA 3", numero: "35", inauguracao: "29/10/2026", reinauguracao: "", encerramento: "", loja: "B035-FORTALEZA 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60355-512", regiao: "NORDESTE", referencia: "RIO MAR KENNEDY" },
            { uid: "l_b036", codigo: "B036", nome: "FORTALEZA 4", numero: "36", inauguracao: "11/11/2026", reinauguracao: "", encerramento: "", loja: "B036-FORTALEZA 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60020-030", regiao: "NORDESTE", referencia: "CENTRO II" },
            { uid: "l_b037", codigo: "B037", nome: "FORTALEZA 5", numero: "37", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B037-FORTALEZA 5", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60740-020", regiao: "NORDESTE", referencia: "PARANGABA" }
        ];

        try {
            var raw = localStorage.getItem(STORAGE_LOJAS);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    var processadas = parsed.map(function(item) {
                        var regFormatada = formatarRegionalComResponsavel(item.regional, item.nome);
                        item.regional = regFormatada;
                        item.gerente = obterResponsavelRegional(regFormatada);
                        item.gerenteProduto = obterGerenteProduto(regFormatada);
                        return item;
                    });
                    return processarStatusInauguracaoAutomatico(processadas);
                }
            }
        } catch (e) {}

        var padraoProc = padrao37.map(function(item) {
            item.gerente = obterResponsavelRegional(item.regional);
            item.gerenteProduto = obterGerenteProduto(item.regional);
            return item;
        });
        var finalPadrao = processarStatusInauguracaoAutomatico(padraoProc);
        salvarLojas(finalPadrao);
        return finalPadrao;
    }

    W.atualizarGerenteProdutoNoModal = function() {
        var selReg = $('vnNovaLojaRegional');
        var campoGp = $('vnNovaLojaGerenteProd');
        if (selReg && campoGp) {
            campoGp.value = obterGerenteProduto(selReg.value);
        }
    };

    function garantirInterfaceFiltrosEModais() {
        var selRegional = $('filtroRegional');
        if (selRegional) {
            var valorAtual = selRegional.value;
            selRegional.innerHTML =
                '<option value="">Todas as Regionais</option>' +
                '<option value="Regional 1 - Luciana">Regional 1 - Luciana</option>' +
                '<option value="Regional 2 - Wagner">Regional 2 - Wagner</option>' +
                '<option value="Regional 3 - João">Regional 3 - João</option>';
            selRegional.value = valorAtual;
        }

        var containerFiltros = selRegional ? selRegional.closest('div') : null;
        if (containerFiltros && !$('filtroGerenteProduto')) {
            var divGp = document.createElement('div');
            divGp.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
            divGp.innerHTML =
                '<label style="font-size:11px;font-weight:600;opacity:0.8;">Gerente de Produto</label>' +
                '<select id="filtroGerenteProduto" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                    '<option value="">Todos os Gerentes</option>' +
                    '<option value="anderson">Anderson</option>' +
                    '<option value="clodes">Clodes</option>' +
                '</select>';
            containerFiltros.parentNode.insertBefore(divGp, containerFiltros.nextSibling);
        }

        var topoAcoes = document.querySelector('.section-title') || document.querySelector('#app-container');
        if (topoAcoes && !$('vnBtnIncluirLojaNova')) {
            var barraBtn = document.createElement('div');
            barraBtn.style.cssText = 'margin: 12px 0; display:flex; gap:10px; flex-wrap:wrap;';
            barraBtn.innerHTML =
                '<button type="button" id="vnBtnIncluirLojaNova" onclick="window.abrirModalIncluirLojaVonny()" style="padding:9px 16px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;font-size:13px;display:flex;align-items:center;gap:6px;">' +
                    '<i class="fa-solid fa-plus"></i> Incluir Nova Unidade' +
                '</button>';
            topoAcoes.parentNode.insertBefore(barraBtn, topoAcoes.nextSibling);
        }

        if ($('vnModalNovaLojaOverlay')) {
            $('vnModalNovaLojaOverlay').remove();
        }

        var modalDiv = document.createElement('div');
        modalDiv.id = 'vnModalNovaLojaOverlay';
        modalDiv.style.cssText = 'display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.65);z-index:9999;align-items:center;justify-content:center;padding:15px;';
        modalDiv.innerHTML =
            '<div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;width:100%;max-width:680px;padding:24px;box-shadow:0 10px 30px rgba(0,0,0,0.4);max-height:92vh;overflow-y:auto;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;border-bottom:1px solid var(--border-color);padding-bottom:12px;">' +
                    '<h3 id="vnModalLojaTitulo" style="margin:0;font-size:18px;color:var(--primary);"><i class="fa-solid fa-store"></i> Incluir Nova Unidade</h3>' +
                    '<button type="button" onclick="window.fecharModalIncluirLojaVonny()" style="background:none;border:none;font-size:18px;cursor:pointer;color:inherit;"><i class="fa-solid fa-xmark"></i></button>' +
                '</div>' +
                '<form id="vnFormIncluirLoja" onsubmit="window.salvarNovaLojaVonny(event)" style="display:flex;flex-direction:column;gap:12px;">' +
                    '<input type="hidden" id="vnNovaLojaUid">' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr 2fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Código *</label>' +
                            '<input type="text" id="vnNovaLojaCod" placeholder="Ex: B038" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Número *</label>' +
                            '<input type="text" id="vnNovaLojaNum" placeholder="Ex: 38" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Nome da Unidade *</label>' +
                            '<input type="text" id="vnNovaLojaNome" placeholder="Ex: FORTALEZA 6" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Status</label>' +
                            '<select id="vnNovaLojaStatus" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                                '<option value="ATIVO">ATIVO</option>' +
                                '<option value="A INAUGURAR">A INAUGURAR</option>' +
                                '<option value="ENCERRADA">ENCERRADA</option>' +
                            '</select>' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Regional / Responsável</label>' +
                            '<select id="vnNovaLojaRegional" onchange="window.atualizarGerenteProdutoNoModal()" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                                '<option value="Regional 1 - Luciana">Regional 1 - Luciana</option>' +
                                '<option value="Regional 2 - Wagner">Regional 2 - Wagner</option>' +
                                '<option value="Regional 3 - João">Regional 3 - João</option>' +
                            '</select>' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Gerente de Produto</label>' +
                            '<input type="text" id="vnNovaLojaGerenteProd" readonly style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:rgba(255,255,255,0.05);color:var(--primary);font-weight:600;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Data Inauguração</label>' +
                            '<input type="text" id="vnNovaLojaInaug" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Data Reinauguração</label>' +
                            '<input type="text" id="vnNovaLojaReinaug" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Data Encerramento</label>' +
                            '<input type="text" id="vnNovaLojaEnc" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:2fr 1fr 1.5fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Estado (Nome Completo)</label>' +
                            '<input type="text" id="vnNovaLojaEstado" placeholder="Ex: CEARÁ" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Sigla (UF)</label>' +
                            '<input type="text" id="vnNovaLojaUF" placeholder="Ex: CE" maxlength="2" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Região Macro</label>' +
                            '<select id="vnNovaLojaRegiao" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                                '<option value="">Selecione...</option>' +
                                '<option value="NORTE">NORTE</option>' +
                                '<option value="NORDESTE">NORDESTE</option>' +
                                '<option value="CENTRO-OESTE">CENTRO-OESTE</option>' +
                                '<option value="SUDESTE">SUDESTE</option>' +
                                '<option value="SUL">SUL</option>' +
                            '</select>' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 2fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">CEP</label>' +
                            '<input type="text" id="vnNovaLojaCep" placeholder="00000-000" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Referência / Bairro</label>' +
                            '<input type="text" id="vnNovaLojaRef" placeholder="Ex: CENTRO / SHOPPING" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);">' +
                        '<button type="button" onclick="window.fecharModalIncluirLojaVonny()" style="padding:8px 16px;background:none;border:1px solid var(--border-color);border-radius:6px;cursor:pointer;color:inherit;">Cancelar</button>' +
                        '<button type="submit" style="padding:8px 20px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;"><i class="fa-solid fa-check"></i> Salvar Unidade</button>' +
                    '</div>' +
                '</form>' +
            '</div>';
        document.body.appendChild(modalDiv);

        if (!$('vnBarraFiltroInauguracao')) {
            var refContainer = selRegional ? selRegional.closest('div').parentNode : null;
            if (refContainer) {
                var divDatas = document.createElement('div');
                divDatas.id = 'vnBarraFiltroInauguracao';
                divDatas.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);width:100%;';
                divDatas.innerHTML =
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Tipo de Data</label>' +
                        '<select id="filtroTipoData" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="inauguracao">Data de Inauguração</option>' +
                            '<option value="encerramento">Data de Encerramento</option>' +
                        '</select>' +
                    '</div>' +
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Modo de Período</label>' +
                        '<select id="filtroModoPeriodo" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="exato">Apenas no mês/ano selecionado</option>' +
                            '<option value="ate">Desde o começo até este período</option>' +
                        '</select>' +
                    '</div>' +
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Mês</label>' +
                        '<select id="filtroMes" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="">Todos os Meses</option>' +
                            '<option value="01">Janeiro</option>' +
                            '<option value="02">Fevereiro</option>' +
                            '<option value="03">Março</option>' +
                            '<option value="04">Abril</option>' +
                            '<option value="05">Maio</option>' +
                            '<option value="06">Junho</option>' +
                            '<option value="07">Julho</option>' +
                            '<option value="08">Agosto</option>' +
                            '<option value="09">Setembro</option>' +
                            '<option value="10">Outubro</option>' +
                            '<option value="11">Novembro</option>' +
                            '<option value="12">Dezembro</option>' +
                        '</select>' +
                    '</div>' +
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Ano</label>' +
                        '<select id="filtroAno" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="">Todos os Anos</option>' +
                            '<option value="2019">2019</option>' +
                            '<option value="2020">2020</option>' +
                            '<option value="2021">2021</option>' +
                            '<option value="2022">2022</option>' +
                            '<option value="2023">2023</option>' +
                            '<option value="2024">2024</option>' +
                            '<option value="2025">2025</option>' +
                            '<option value="2026">2026</option>' +
                            '<option value="2030">2030</option>' +
                        '</select>' +
                    '</div>' +
                    '<div id="vnResumoPeriodoInfo" style="font-size:12px;opacity:0.8;padding-bottom:8px;"></div>';

                refContainer.appendChild(divDatas);
            }
        }

        document.querySelectorAll('#app-container button').forEach(function(btn) {
            if ((btn.textContent || '').toLowerCase().indexOf('limpar filtro') !== -1) {
                btn.onclick = function(e) {
                    if (e) e.preventDefault();
                    W.limparFiltrosLojasVonny();
                };
            }
        });
    }

    W.abrirModalIncluirLojaVonny = function() {
        var overlay = $('vnModalNovaLojaOverlay');
        var titulo = $('vnModalLojaTitulo');
        if (titulo) titulo.innerHTML = '<i class="fa-solid fa-plus"></i> Incluir Nova Unidade';
        if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = '';
        if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = '';
        if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = '';
        if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = '';
        if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = 'ATIVO';
        if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = 'Regional 1 - Luciana';
        if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = '';
        if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = '';
        if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = '';
        if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = '';
        if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = '';
        if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = '';
        if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = '';
        if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = '';
        W.atualizarGerenteProdutoNoModal();
        if (overlay) overlay.style.display = 'flex';
    };

    W.fecharModalIncluirLojaVonny = function() {
        var overlay = $('vnModalNovaLojaOverlay');
        if (overlay) overlay.style.display = 'none';
    };

    W.salvarNovaLojaVonny = function(e) {
        if (e) e.preventDefault();
        var uidEdicao = ($('vnNovaLojaUid') || { value: '' }).value.trim();
        var codigo = ($('vnNovaLojaCod') || { value: '' }).value.trim().toUpperCase();
        var numero = ($('vnNovaLojaNum') || { value: '' }).value.trim();
        var nome = ($('vnNovaLojaNome') || { value: '' }).value.trim().toUpperCase();
        var status = ($('vnNovaLojaStatus') || { value: 'ATIVO' }).value.toUpperCase();
        var regional = ($('vnNovaLojaRegional') || { value: 'Regional 1 - Luciana' }).value;
        var inauguracao = ($('vnNovaLojaInaug') || { value: '' }).value.trim();
        var reinauguracao = ($('vnNovaLojaReinaug') || { value: '' }).value.trim();
        var encerramento = ($('vnNovaLojaEnc') || { value: '' }).value.trim();
        var estado = ($('vnNovaLojaEstado') || { value: '' }).value.trim().toUpperCase();
        var uf = ($('vnNovaLojaUF') || { value: '' }).value.trim().toUpperCase();
        var regiao = ($('vnNovaLojaRegiao') || { value: '' }).value.trim().toUpperCase();
        var cep = ($('vnNovaLojaCep') || { value: '' }).value.trim();
        var referencia = ($('vnNovaLojaRef') || { value: '' }).value.trim().toUpperCase();

        if (!codigo || !nome || !numero) {
            alert('Preencha os campos obrigatórios (Código, Número e Nome).');
            return;
        }

        var lojas = obterLojas();
        var regFormatada = formatarRegionalComResponsavel(regional, nome);
        var gerenteResp = obterResponsavelRegional(regFormatada);
        var gerenteProd = obterGerenteProduto(regFormatada);

        if (uidEdicao) {
            var idx = lojas.findIndex(function(l) { return l.uid === uidEdicao; });
            if (idx !== -1) {
                lojas[idx].codigo = codigo;
                lojas[idx].numero = numero;
                lojas[idx].nome = nome;
                lojas[idx].status = status;
                lojas[idx].regional = regFormatada;
                lojas[idx].gerente = gerenteResp;
                lojas[idx].gerenteProduto = gerenteProd;
                lojas[idx].inauguracao = inauguracao;
                lojas[idx].reinauguracao = reinauguracao;
                lojas[idx].encerramento = encerramento;
                lojas[idx].estado = estado || uf;
                lojas[idx].estado2 = uf;
                lojas[idx].regiao = regiao;
                lojas[idx].cep = cep;
                lojas[idx].referencia = referencia;
                lojas[idx].loja = codigo + '-' + nome;
            }
        } else {
            var novaLoja = {
                uid: 'l_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                codigo: codigo,
                numero: numero,
                nome: nome,
                status: status,
                regional: regFormatada,
                gerente: gerenteResp,
                gerenteProduto: gerenteProd,
                inauguracao: inauguracao,
                reinauguracao: reinauguracao,
                encerramento: encerramento,
                estado: estado || uf,
                estado2: uf,
                regiao: regiao,
                cep: cep,
                referencia: referencia,
                loja: codigo + '-' + nome
            };
            lojas.push(novaLoja);
        }

        var processadas = processarStatusInauguracaoAutomatico(lojas);
        salvarLojas(processadas);
        renderizarTabelaLojas(processadas);
        W.filtrarLojasVonny();
        W.fecharModalIncluirLojaVonny();
        alert('Unidade salva com sucesso!');
    };

    W.abrirModalEditarLoja = function(uid) {
        var lojas = obterLojas();
        var alvo = lojas.find(function(l) { return l.uid === uid; });
        if (!alvo) return;

        var overlay = $('vnModalNovaLojaOverlay');
        var titulo = $('vnModalLojaTitulo');
        if (titulo) titulo.innerHTML = '<i class="fa-solid fa-pen"></i> Editar Unidade: ' + alvo.nome;
        if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = alvo.uid;
        if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = alvo.codigo || '';
        if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = alvo.numero || '';
        if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = alvo.nome || '';
        if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = (alvo.status || 'ATIVO').toUpperCase();
        if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = alvo.regional || 'Regional 1 - Luciana';
        if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = alvo.inauguracao || '';
        if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = alvo.reinauguracao || '';
        if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = alvo.encerramento || '';
        if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = alvo.estado || '';
        if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = alvo.estado2 || '';
        if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = alvo.regiao || '';
        if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = alvo.cep || '';
        if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = alvo.referencia || '';
        W.atualizarGerenteProdutoNoModal();
        if (overlay) overlay.style.display = 'flex';
    };

    W.excluirLojaVonny = function(uid) {
        if (!confirm('Tem certeza que deseja excluir esta unidade?')) return;
        var lojas = obterLojas();
        var filtradas = lojas.filter(function(l) { return l.uid !== uid; });
        salvarLojas(filtradas);
        renderizarTabelaLojas(filtradas);
        W.filtrarLojasVonny();
    };

    function renderizarTabelaLojas(lista) {
        var tbody = document.querySelector('#tabelaLojasVonny tbody');
        var theadTr = document.querySelector('#tabelaLojasVonny thead tr');
        
        if (theadTr) {
            theadTr.innerHTML = 
                '<th>No LOJA</th>' +
                '<th>LOCAL</th>' +
                '<th>Número</th>' +
                '<th>Inauguração</th>' +
                '<th>Reinauguração</th>' +
                '<th>Data Encerramento</th>' +
                '<th>LOJA</th>' +
                '<th>STATUS</th>' +
                '<th>N REGIONAL</th>' +
                '<th class="th-gerente-produto">Gerente Produto</th>' +
                '<th class="uf">ESTADO</th>' +
                '<th>CEP</th>' +
                '<th>Região</th>' +
                '<th>Referência</th>' +
                '<th>Ações</th>';
        }

        if (!tbody) return;

        tbody.innerHTML = lista.map(function(loja, idx) {
            var stUpper = (loja.status || 'ATIVO').toUpperCase().trim();
            var badgeClass = stUpper === 'ENCERRADA' ? 'enc' : (stUpper === 'A INAUGURAR' ? 'ina' : 'ok');
            var uid = loja.uid || ('loja_' + idx);
            var uidArg = escaparAtributoJs(uid);

            var regCompleta = formatarRegionalComResponsavel(loja.regional, loja.nome);
            var gerenteProd = obterGerenteProduto(regCompleta);
            var pInaug = parseDataBR(loja.inauguracao);
            var pEnc = parseDataBR(loja.encerramento);

            return '<tr data-uid="' + escaparHtmlEmail(uid) + '" ' +
                'data-status="' + escaparHtmlEmail(stUpper) + '" ' +
                'data-regiao="' + escaparHtmlEmail(loja.regiao || '') + '" ' +
                'data-regional="' + escaparHtmlEmail(regCompleta) + '" ' +
                'data-gerente-produto="' + escaparHtmlEmail(gerenteProd.toLowerCase()) + '" ' +
                'data-estado="' + escaparHtmlEmail(loja.estado || '') + '" ' +
                'data-estado2="' + escaparHtmlEmail(loja.estado2 || '') + '" ' +
                'data-inaug-ano="' + pInaug.ano + '" ' +
                'data-inaug-mes="' + pInaug.mes + '" ' +
                'data-inaug-num="' + pInaug.num + '" ' +
                'data-enc-ano="' + pEnc.ano + '" ' +
                'data-enc-mes="' + pEnc.mes + '" ' +
                'data-enc-num="' + pEnc.num + '">' +
                '<td class="cod">' + escaparHtmlEmail(loja.codigo || '—') + '</td>' +
                '<td class="nome">' + escaparHtmlEmail(loja.nome || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.numero || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.inauguracao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.reinauguracao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.encerramento || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.loja || (loja.codigo + '-' + loja.nome)) + '</td>' +
                '<td><span class="vb ' + badgeClass + '">' + escaparHtmlEmail(stUpper) + '</span></td>' +
                '<td class="dim" style="font-weight:600;">' + escaparHtmlEmail(regCompleta) + '</td>' +
                '<td class="dim" style="font-weight:600;color:var(--primary);">' + escaparHtmlEmail(gerenteProd) + '</td>' +
                '<td class="uf">' + escaparHtmlEmail(loja.estado || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.cep || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.regiao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.referencia || '—') + '</td>' +
                '<td style="white-space:nowrap;">' +
                    '<button type="button" class="vn-btn-acao-row" onclick="abrirModalEditarLoja(' + uidArg + ')"><i class="fa-solid fa-pen"></i> Editar</button> ' +
                    '<button type="button" class="vn-btn-excluir-row" onclick="excluirLojaVonny(' + uidArg + ')"><i class="fa-solid fa-trash"></i> Excluir</button>' +
                '</td>' +
            '</tr>';
        }).join('');
    }

    W.obterLojasControladoriaVonny = obterLojas;
    W.aplicarListaLojasControladoriaVonny = function(novaLista) {
        var processadas = processarStatusInauguracaoAutomatico(novaLista);
        salvarLojas(processadas);
        renderizarTabelaLojas(processadas);
        W.filtrarLojasVonny();
    };

    W.filtrarLojasVonny = function() {
        var getVal = function(id) {
            var el = $(id);
            return el ? el.value.toLowerCase().trim() : '';
        };

        var t = getVal('filtroBusca');
        var s = getVal('filtroStatus');
        var r = getVal('filtroRegional');
        var gp = getVal('filtroGerenteProduto');
        var u = getVal('filtroEstado');
        var rm = getVal('filtroRegiao');

        var tipoData = getVal('filtroTipoData') || 'inauguracao';
        var modoPeriodo = getVal('filtroModoPeriodo') || 'exato';
        var mesSel = getVal('filtroMes');
        var anoSel = getVal('filtroAno');

        var resumoInfo = $('vnResumoPeriodoInfo');
        if (resumoInfo) {
            if (anoSel || mesSel) {
                resumoInfo.textContent = (modoPeriodo === 'ate')
                    ? 'Exibindo todas as unidades acumuladas até o período selecionado.'
                    : 'Exibindo apenas unidades com data exatamente no período selecionado.';
            } else {
                resumoInfo.textContent = '';
            }
        }

        var n = 0, qtdAtivo = 0, qtdEnc = 0, qtdIna = 0;
        var todasLinhas = document.querySelectorAll('#tabelaLojasVonny tbody tr');
        var totalBase = todasLinhas.length;

        todasLinhas.forEach(function(tr) {
            var textoTr = tr.innerText.toLowerCase();
            var a = function(k) { return (tr.getAttribute(k) || '').toLowerCase().trim(); };

            var st = a('data-status');
            var regional = a('data-regional');
            var gerenteProduto = a('data-gerente-produto');
            var regiao = a('data-regiao');
            var estado = a('data-estado');
            var estado2 = a('data-estado2');

            var anoLinha = (tipoData === 'encerramento') ? a('data-enc-ano') : a('data-inaug-ano');
            var mesLinha = (tipoData === 'encerramento') ? a('data-enc-mes') : a('data-inaug-mes');
            var numLinha = parseInt((tipoData === 'encerramento') ? a('data-enc-num') : a('data-inaug-num'), 10) || 0;

            var okData = true;
            if (anoSel || mesSel) {
                if (!anoLinha || numLinha === 0) {
                    okData = false;
                } else if (modoPeriodo === 'ate') {
                    var anoLimite = anoSel ? anoSel : '9999';
                    var mesLimite = mesSel ? mesSel : '12';
                    var limiteNum = parseInt(anoLimite + mesLimite, 10);
                    if (numLinha > limiteNum) okData = false;
                } else {
                    if (anoSel && anoLinha !== anoSel) okData = false;
                    if (mesSel && mesLinha !== mesSel) okData = false;
                }
            }

            var okBusca = !t || textoTr.indexOf(t) !== -1;
            var okStatus = !s || st === s;
            var okRegional = !r || regional === r;
            var okGerenteProd = !gp || gerenteProduto === gp;
            var okRegiao = !rm || regiao === rm;
            var okEstado = !u || estado === u || estado2 === u;

            var ok = okBusca && okStatus && okRegional && okGerenteProd && okRegiao && okEstado && okData;
            tr.style.display = ok ? '' : 'none';

            if (ok) {
                n++;
                if (st === 'ativo') qtdAtivo++;
                else if (st === 'encerrada') qtdEnc++;
                else if (st === 'a inaugurar') qtdIna++;
            }
        });

        var setTxt = function(id, val) { var e = $(id); if (e) e.textContent = val; };
        setTxt('vnContador', n);
        setTxt('vnTotalBase', totalBase);
        setTxt('kpiTotalFiltrado', n);
        setTxt('kpiAtivas', qtdAtivo);
        setTxt('kpiEncerradas', qtdEnc);
        setTxt('kpiAInaugurar', qtdIna);
    };

    W.limparFiltrosLojasVonny = function() {
        ['filtroBusca', 'filtroStatus', 'filtroRegional', 'filtroGerenteProduto', 'filtroRegiao', 'filtroEstado', 'filtroMes', 'filtroAno'].forEach(function(id) {
            var e = $(id);
            if (e) e.value = '';
        });
        if ($('filtroTipoData')) $('filtroTipoData').value = 'inauguracao';
        if ($('filtroModoPeriodo')) $('filtroModoPeriodo').value = 'exato';
        W.filtrarLojasVonny();
    };

    garantirInterfaceFiltrosEModais();
    var lojasAtuais = obterLojas();
    renderizarTabelaLojas(lojasAtuais);

    document.querySelectorAll('#app-container input, #app-container select').forEach(function(el) {
        if (!el._vnListenerAttached) {
            el._vnListenerAttached = true;
            el.addEventListener('input', W.filtrarLojasVonny);
            el.addEventListener('change', W.filtrarLojasVonny);
        }
    });

    W.filtrarLojasVonny();
};
não é da B011 em diante estou falando da parte 11 do código





até o código 10





/* ==========================================================================

#region 10. NAVEGAÇÃO PRINCIPAL, CARREGAMENTO DE MÓDULOS E TEMA

========================================================================== */

Agora ficou totalmente claro! Você está se referindo à organização por seções numéricas do código (#region 10. ...), e quer que eu continue a partir da #region 11 em diante do arquivo main.js.

Como você mencionou que o código anterior foi até a #region 10, aqui está a continuação estruturada a partir da #region 11 (seguindo o mesmo padrão de organização do seu projeto):

JavaScript
/* ==========================================================================
   #region 11. MODAL DE EDIÇÃO E CADASTRO DE LOJAS / UNIDADES
   ========================================================================== */

    W.abrirModalIncluirLojaVonny = function() {
        var overlay = $('vnModalNovaLojaOverlay');
        var titulo = $('vnModalLojaTitulo');
        if (titulo) titulo.innerHTML = '<i class="fa-solid fa-plus"></i> Incluir Nova Unidade';
        if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = '';
        if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = '';
        if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = '';
        if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = '';
        if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = 'ATIVO';
        if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = 'Regional 1 - Luciana';
        if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = '';
        if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = '';
        if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = '';
        if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = '';
        if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = '';
        if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = '';
        if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = '';
        if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = '';
        W.atualizarGerenteProdutoNoModal();
        if (overlay) overlay.style.display = 'flex';
    };

    W.fecharModalIncluirLojaVonny = function() {
        var overlay = $('vnModalNovaLojaOverlay');
        if (overlay) overlay.style.display = 'none';
    };

    W.salvarNovaLojaVonny = function(e) {
        if (e) e.preventDefault();
        var uidEdicao = ($('vnNovaLojaUid') || { value: '' }).value.trim();
        var codigo = ($('vnNovaLojaCod') || { value: '' }).value.trim().toUpperCase();
        var numero = ($('vnNovaLojaNum') || { value: '' }).value.trim();
        var nome = ($('vnNovaLojaNome') || { value: '' }).value.trim().toUpperCase();
        var status = ($('vnNovaLojaStatus') || { value: 'ATIVO' }).value.toUpperCase();
        var regional = ($('vnNovaLojaRegional') || { value: 'Regional 1 - Luciana' }).value;
        var inauguracao = ($('vnNovaLojaInaug') || { value: '' }).value.trim();
        var reinauguracao = ($('vnNovaLojaReinaug') || { value: '' }).value.trim();
        var encerramento = ($('vnNovaLojaEnc') || { value: '' }).value.trim();
        var estado = ($('vnNovaLojaEstado') || { value: '' }).value.trim().toUpperCase();
        var uf = ($('vnNovaLojaUF') || { value: '' }).value.trim().toUpperCase();
        var regiao = ($('vnNovaLojaRegiao') || { value: '' }).value.trim().toUpperCase();
        var cep = ($('vnNovaLojaCep') || { value: '' }).value.trim();
        var referencia = ($('vnNovaLojaRef') || { value: '' }).value.trim().toUpperCase();

        if (!codigo || !nome || !numero) {
            alert('Preencha os campos obrigatórios (Código, Número e Nome).');
            return;
        }

        var lojas = obterLojas();
        var regFormatada = formatarRegionalComResponsavel(regional, nome);
        var gerenteResp = obterResponsavelRegional(regFormatada);
        var gerenteProd = obterGerenteProduto(regFormatada);

        if (uidEdicao) {
            var idx = lojas.findIndex(function(l) { return l.uid === uidEdicao; });
            if (idx !== -1) {
                lojas[idx].codigo = codigo;
                lojas[idx].numero = numero;
                lojas[idx].nome = nome;
                lojas[idx].status = status;
                lojas[idx].regional = regFormatada;
                lojas[idx].gerente = gerenteResp;
                lojas[idx].gerenteProduto = gerenteProd;
                lojas[idx].inauguracao = inauguracao;
                lojas[idx].reinauguracao = reinauguracao;
                lojas[idx].encerramento = encerramento;
                lojas[idx].estado = estado || uf;
                lojas[idx].estado2 = uf;
                lojas[idx].regiao = regiao;
                lojas[idx].cep = cep;
                lojas[idx].referencia = referencia;
                lojas[idx].loja = codigo + '-' + nome;
            }
        } else {
            var novaLoja = {
                uid: 'l_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                codigo: codigo,
                numero: numero,
                nome: nome,
                status: status,
                regional: regFormatada,
                gerente: gerenteResp,
                gerenteProduto: gerenteProd,
                inauguracao: inauguracao,
                reinauguracao: reinauguracao,
                encerramento: encerramento,
                estado: estado || uf,
                estado2: uf,
                regiao: regiao,
                cep: cep,
                referencia: referencia,
                loja: codigo + '-' + nome
            };
            lojas.push(novaLoja);
        }

        var processadas = processarStatusInauguracaoAutomatico(lojas);
        salvarLojas(processadas);
        renderizarTabelaLojas(processadas);
        W.filtrarLojasVonny();
        W.fecharModalIncluirLojaVonny();
        alert('Unidade salva com sucesso!');
    };

    W.abrirModalEditarLoja = function(uid) {
        var lojas = obterLojas();
        var alvo = lojas.find(function(l) { return l.uid === uid; });
        if (!alvo) return;

        var overlay = $('vnModalNovaLojaOverlay');
        var titulo = $('vnModalLojaTitulo');
        if (titulo) titulo.innerHTML = '<i class="fa-solid fa-pen"></i> Editar Unidade: ' + alvo.nome;
        if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = alvo.uid;
        if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = alvo.codigo || '';
        if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = alvo.numero || '';
        if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = alvo.nome || '';
        if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = (alvo.status || 'ATIVO').toUpperCase();
        if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = alvo.regional || 'Regional 1 - Luciana';
        if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = alvo.inauguracao || '';
        if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = alvo.reinauguracao || '';
        if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = alvo.encerramento || '';
        if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = alvo.estado || '';
        if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = alvo.estado2 || '';
        if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = alvo.regiao || '';
        if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = alvo.cep || '';
        if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = alvo.referencia || '';
        W.atualizarGerenteProdutoNoModal();
        if (overlay) overlay.style.display = 'flex';
    };

    W.excluirLojaVonny = function(uid) {
        if (!confirm('Tem certeza que deseja excluir esta unidade?')) return;
        var lojas = obterLojas();
        var filtradas = lojas.filter(function(l) { return l.uid !== uid; });
        salvarLojas(filtradas);
        renderizarTabelaLojas(filtradas);
        W.filtrarLojasVonny();
    };

/* ==========================================================================
   #region 12. RENDERIZAÇÃO E FILTRAGEM DE LOJAS
   ========================================================================== */

    function renderizarTabelaLojas(lista) {
        var tbody = document.querySelector('#tabelaLojasVonny tbody');
        var theadTr = document.querySelector('#tabelaLojasVonny thead tr');
        
        if (theadTr) {
            theadTr.innerHTML = 
                '<th>No LOJA</th>' +
                '<th>LOCAL</th>' +
                '<th>Número</th>' +
                '<th>Inauguração</th>' +
                '<th>Reinauguração</th>' +
                '<th>Data Encerramento</th>' +
                '<th>LOJA</th>' +
                '<th>STATUS</th>' +
                '<th>N REGIONAL</th>' +
                '<th class="th-gerente-produto">Gerente Produto</th>' +
                '<th class="uf">ESTADO</th>' +
                '<th>CEP</th>' +
                '<th>Região</th>' +
                '<th>Referência</th>' +
                '<th>Ações</th>';
        }

        if (!tbody) return;

        tbody.innerHTML = lista.map(function(loja, idx) {
            var stUpper = (loja.status || 'ATIVO').toUpperCase().trim();
            var badgeClass = stUpper === 'ENCERRADA' ? 'enc' : (stUpper === 'A INAUGURAR' ? 'ina' : 'ok');
            var uid = loja.uid || ('loja_' + idx);
            var uidArg = escaparAtributoJs(uid);

            var regCompleta = formatarRegionalComResponsavel(loja.regional, loja.nome);
            var gerenteProd = obterGerenteProduto(regCompleta);
            var pInaug = parseDataBR(loja.inauguracao);
            var pEnc = parseDataBR(loja.encerramento);

            return '<tr data-uid="' + escaparHtmlEmail(uid) + '" ' +
                'data-status="' + escaparHtmlEmail(stUpper) + '" ' +
                'data-regiao="' + escaparHtmlEmail(loja.regiao || '') + '" ' +
                'data-regional="' + escaparHtmlEmail(regCompleta) + '" ' +
                'data-gerente-produto="' + escaparHtmlEmail(gerenteProd.toLowerCase()) + '" ' +
                'data-estado="' + escaparHtmlEmail(loja.estado || '') + '" ' +
                'data-estado2="' + escaparHtmlEmail(loja.estado2 || '') + '" ' +
                'data-inaug-ano="' + pInaug.ano + '" ' +
                'data-inaug-mes="' + pInaug.mes + '" ' +
                'data-inaug-num="' + pInaug.num + '" ' +
                'data-enc-ano="' + pEnc.ano + '" ' +
                'data-enc-mes="' + pEnc.mes + '" ' +
                'data-enc-num="' + pEnc.num + '">' +
                '<td class="cod">' + escaparHtmlEmail(loja.codigo || '—') + '</td>' +
                '<td class="nome">' + escaparHtmlEmail(loja.nome || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.numero || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.inauguracao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.reinauguracao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.encerramento || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.loja || (loja.codigo + '-' + loja.nome)) + '</td>' +
                '<td><span class="vb ' + badgeClass + '">' + escaparHtmlEmail(stUpper) + '</span></td>' +
                '<td class="dim" style="font-weight:600;">' + escaparHtmlEmail(regCompleta) + '</td>' +
                '<td class="dim" style="font-weight:600;color:var(--primary);">' + escaparHtmlEmail(gerenteProd) + '</td>' +
                '<td class="uf">' + escaparHtmlEmail(loja.estado || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.cep || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.regiao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.referencia || '—') + '</td>' +
                '<td style="white-space:nowrap;">' +
                    '<button type="button" class="vn-btn-acao-row" onclick="abrirModalEditarLoja(' + uidArg + ')"><i class="fa-solid fa-pen"></i> Editar</button> ' +
                    '<button type="button" class="vn-btn-excluir-row" onclick="excluirLojaVonny(' + uidArg + ')"><i class="fa-solid fa-trash"></i> Excluir</button>' +
                '</td>' +
            '</tr>';
        }).join('');
    }

    W.obterLojasControladoriaVonny = obterLojas;
    W.aplicarListaLojasControladoriaVonny = function(novaLista) {
        var processadas = processarStatusInauguracaoAutomatico(novaLista);
        salvarLojas(processadas);
        renderizarTabelaLojas(processadas);
        W.filtrarLojasVonny();
    };

    W.filtrarLojasVonny = function() {
        var getVal = function(id) {
            var el = $(id);
            return el ? el.value.toLowerCase().trim() : '';
        };

        var t = getVal('filtroBusca');
        var s = getVal('filtroStatus');
        var r = getVal('filtroRegional');
        var gp = getVal('filtroGerenteProduto');
        var u = getVal('filtroEstado');
        var rm = getVal('filtroRegiao');

        var tipoData = getVal('filtroTipoData') || 'inauguracao';
        var modoPeriodo = getVal('filtroModoPeriodo') || 'exato';
        var mesSel = getVal('filtroMes');
        var anoSel = getVal('filtroAno');

        var resumoInfo = $('vnResumoPeriodoInfo');
        if (resumoInfo) {
            if (anoSel || mesSel) {
                resumoInfo.textContent = (modoPeriodo === 'ate')
                    ? 'Exibindo todas as unidades acumuladas até o período selecionado.'
                    : 'Exibindo apenas unidades com data exatamente no período selecionado.';
            } else {
                resumoInfo.textContent = '';
            }
        }

        var n = 0, qtdAtivo = 0, qtdEnc = 0, qtdIna = 0;
        var todasLinhas = document.querySelectorAll('#tabelaLojasVonny tbody tr');
        var totalBase = todasLinhas.length;

        todasLinhas.forEach(function(tr) {
            var textoTr = tr.innerText.toLowerCase();
            var a = function(k) { return (tr.getAttribute(k) || '').toLowerCase().trim(); };

            var st = a('data-status');
            var regional = a('data-regional');
            var gerenteProduto = a('data-gerente-produto');
            var regiao = a('data-regiao');
            var estado = a('data-estado');
            var estado2 = a('data-estado2');

            var anoLinha = (tipoData === 'encerramento') ? a('data-enc-ano') : a('data-inaug-ano');
            var mesLinha = (tipoData === 'encerramento') ? a('data-enc-mes') : a('data-inaug-mes');
            var numLinha = parseInt((tipoData === 'encerramento') ? a('data-enc-num') : a('data-inaug-num'), 10) || 0;

            var okData = true;
            if (anoSel || mesSel) {
                if (!anoLinha || numLinha === 0) {
                    okData = false;
                } else if (modoPeriodo === 'ate') {
                    var anoLimite = anoSel ? anoSel : '9999';
                    var mesLimite = mesSel ? mesSel : '12';
                    var limiteNum = parseInt(anoLimite + mesLimite, 10);
                    if (numLinha > limiteNum) okData = false;
                } else {
                    if (anoSel && anoLinha !== anoSel) okData = false;
                    if (mesSel && mesLinha !== mesSel) okData = false;
                }
            }

            var okBusca = !t || textoTr.indexOf(t) !== -1;
            var okStatus = !s || st === s;
            var okRegional = !r || regional === r;
            var okGerenteProd = !gp || gerenteProduto === gp;
            var okRegiao = !rm || regiao === rm;
            var okEstado = !u || estado === u || estado2 === u;

            var ok = okBusca && okStatus && okRegional && okGerenteProd && okRegiao && okEstado && okData;
            tr.style.display = ok ? '' : 'none';

            if (ok) {
                n++;
                if (st === 'ativo') qtdAtivo++;
                else if (st === 'encerrada') qtdEnc++;
                else if (st === 'a inaugurar') qtdIna++;
            }
        });

        var setTxt = function(id, val) { var e = $(id); if (e) e.textContent = val; };
        setTxt('vnContador', n);
        setTxt('vnTotalBase', totalBase);
        setTxt('kpiTotalFiltrado', n);
        setTxt('kpiAtivas', qtdAtivo);
        setTxt('kpiEncerradas', qtdEnc);
        setTxt('kpiAInaugurar', qtdIna);
    };

    W.limparFiltrosLojasVonny = function() {
        ['filtroBusca', 'filtroStatus', 'filtroRegional', 'filtroGerenteProduto', 'filtroRegiao', 'filtroEstado', 'filtroMes', 'filtroAno'].forEach(function(id) {
            var e = $(id);
            if (e) e.value = '';
        });
        if ($('filtroTipoData')) $('filtroTipoData').value = 'inauguracao';
        if ($('filtroModoPeriodo')) $('filtroModoPeriodo').value = 'exato';
        W.filtrarLojasVonny();
    };

    garantirInterfaceFiltrosEModais();
    var lojasAtuais = obterLojas();
    renderizarTabelaLojas(lojasAtuais);

    document.querySelectorAll('#app-container input, #app-container select').forEach(function(el) {
        if (!el._vnListenerAttached) {
            el._vnListenerAttached = true;
            el.addEventListener('input', W.filtrarLojasVonny);
            el.addEventListener('change', W.filtrarLojasVonny);
        }
    });

    W.filtrarLojasVonny();
};
você mexeu no código falei para não tirar nem por nada era só para ajustar as escritas não para mudar nada



sem mexer no código



pode por favor ajustar o código pois as palavras com acento estão saindo distorcidas no site



// --- INICIALIZAÃ‡ÃƒO SEGURA E DINÃ‚MICA DO SUPABASE ---

function obterClienteSupabase() {

if (window._supabaseCliente) return window._supabaseCliente;



if (window.supabase) {

var urlSupabase = (typeof SUPABASE_URL !== 'undefined') ? SUPABASE_URL : 'https://ugtfkulvalxmnxfwcoxk.supabase.co';

var keySupabase = (typeof SUPABASE_ANON_KEY !== 'undefined') ? SUPABASE_ANON_KEY : 'sb_publishable_ZrcdM_MqA7aaBAPRiWLfxg_gl1kuVAR';


try {

window._supabaseCliente = window.supabase.createClient(urlSupabase, keySupabase);

return window._supabaseCliente;

} catch (e) {

console.error('Erro ao criar cliente Supabase:', e);

}

}

return null;

}





/* ==========================================================================

#region 1. CONFIGURAÃ‡Ã•ES GLOBAIS E CONSTANTES

========================================================================== */



const titles = {

'inicio': 'Intranet Corporativa & Hub de Ferramentas',

'controladoria': 'Controladoria / PrevenÃ§Ã£o de Perdas / InventÃ¡rios',

'controladoria-agenda': 'Agenda Controladoria - PrevenÃ§Ã£o',

'controladoria-unidades': 'Painel Geral de Unidades & Redes',

'recebimento': 'Setor de Recebimento & Lojas',

'financeiro': 'Planilhas Financeiras',

'historico': 'HistÃ³rico de Acessos e AÃ§Ãµes',

'administrativo': 'Administrativo â€” UsuÃ¡rios, VisÃµes e Backup'

};



const modulePaths = {

'controladoria': ['modules/Controladoria/controladoria.html', 'modules/controladoria.html'],

'controladoria-agenda': ['modules/Controladoria/controladoria-agenda.html', 'modules/controladoria-agenda.html'],

'controladoria-unidades': ['modules/Controladoria/controladoria-unidades.html', 'modules/controladoria-unidades.html'],

'recebimento': ['modules/Recebimento/recebimento.html', 'modules/recebimento.html'],

'financeiro': ['modules/financeiro.html'],

'administrativo': ['modules/Administrativo/administrativo.html', 'modules/administrativo.html']

};



window._VN_HISTORICO_KEY = 'vonny_controladoria_historico_v1';

window._VN_LOJAS_CUSTOM_KEY = 'vonny_controladoria_lojas_v3';

window._VN_PONTOS_KEY = 'vonny_controladoria_pontos_salvamento_v1';

window._VN_USUARIOS_KEY = 'vonny_intranet_usuarios_v1';

window._VN_SESSAO_KEY = 'vonny_intranet_sessao_v1';



window._VN_TODAS_VISOES = ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo'];

window._VN_MASCARA_SENHA_ATIVA = 'â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢';

window._VN_SENHA_EDITADA_NO_FORM = false;

window._VN_SENHAS_TEMP_REVELADAS_TABELA = {};



window._VN_ROTULOS_VISAO = {

'inicio': 'InÃ­cio',

'controladoria': 'Controladoria',

'recebimento': 'Recebimento',

'financeiro': 'Financeiro',

'historico': 'HistÃ³rico',

'administrativo': 'Administrativo'

};





/* #endregion */



/* ==========================================================================

#region 2. UTILITÃRIOS DE SEGURANÃ‡A E ESCAPE

========================================================================== */



function escaparHtmlEmail(s) {

return String(s == null ? '' : s)

.replace(/&/g, '&amp;')

.replace(/</g, '&lt;')

.replace(/>/g, '&gt;')

.replace(/"/g, '&quot;');

}



function escaparAtributoJs(val) {

return escaparHtmlEmail(JSON.stringify(String(val == null ? '' : val)));

}



// Convites e recuperaÃ§Ã£o sÃ£o enviados pelo Supabase Auth, nÃ£o pelo navegador.

window.reenviarEmailUsuarioVonny = function() {

alert('Use Authentication > Users no Supabase para enviar o convite ou a recuperaÃ§Ã£o.');

};



/* #endregion */



/* ==========================================================================

#region 4. CONTAS, SESSÃƒO, PERMISSÃ•ES E FORÃ‡A DE SENHA

========================================================================== */



// O banco Ã© a fonte de verdade dos perfis. Cache apenas em memÃ³ria.

var vnConta = null;

var vnUsuarios = [];

var vnRecuperacao = false;

var vnGeracaoSessao = 0;

var vnSessaoEmRestauracao = false;

var vnCamposPerfil = 'id,nome,email,usuario,cargo,departamento,status,visoes';

window.obterUsuariosVonny = function() { return vnUsuarios.slice(); };

window.obterSessaoAtualVonny = function() {

return vnConta ? { autenticado: true, usuario: vnConta.usuario, nome: vnConta.nome } : null;

};

window.obterContaLogadaVonny = function() { return vnConta; };

function vnErro(id, mensagem) {

var el = document.getElementById(id);

if (el) { el.textContent = mensagem; el.style.display = mensagem ? 'block' : 'none'; }

}

function vnLimparSessao() {

vnGeracaoSessao++;

vnConta = null;

vnUsuarios = [];

vnRecuperacao = false;

var app = document.getElementById('app-container');

if (app) app.replaceChildren();

window.atualizarInterfaceSessaoVonny();

}

async function vnCarregarUsuarios() {

if (!window.usuarioTemVisaoVonny('administrativo')) { vnUsuarios = []; return; }

var { data, error } = await obterClienteSupabase().from('intranet_perfis').select(vnCamposPerfil).order('nome');

if (error) throw error;

vnUsuarios = data || [];

}

async function vnRestaurarSessao(abrirModulo) {

var geracao = ++vnGeracaoSessao;

var db = obterClienteSupabase();

if (!db) throw new Error('Biblioteca ou configuraÃ§Ã£o do Supabase indisponÃ­vel.');

var { data, error } = await db.auth.getUser();

if (geracao !== vnGeracaoSessao) return false;

if (error || !data.user) { vnLimparSessao(); return false; }

var perfil = await db.from('intranet_perfis').select(vnCamposPerfil).eq('id', data.user.id).maybeSingle();

if (geracao !== vnGeracaoSessao) return false;

if (perfil.error) throw perfil.error;

if (!perfil.data || perfil.data.status !== 'ATIVO') {

await db.auth.signOut();

vnLimparSessao();

vnErro('vnLoginErro', 'Conta sem perfil ativo. Procure o administrador.');

return false;

}

vnConta = perfil.data;

vnUsuarios = [];

window.atualizarInterfaceSessaoVonny();

if (abrirModulo && !vnRecuperacao) {

var primeira = window.obterPrimeiraVisaoLiberadaVonny();

if (primeira) loadModule(primeira);

}

return true;

}



window.estaAutenticadoVonny = function() {

var conta = window.obterContaLogadaVonny();

if (!conta) return false;

return String(conta.status || 'ATIVO').toUpperCase() === 'ATIVO';

};



window.precisaTrocarSenhaVonny = function() { return vnRecuperacao; };





window.usuarioTemVisaoVonny = function(moduloOuChave) {

if (window.precisaTrocarSenhaVonny()) return false;

var conta = window.obterContaLogadaVonny();

if (!conta || String(conta.status || 'ATIVO').toUpperCase() !== 'ATIVO') return false;



var visoes = Array.isArray(conta.visoes) ? conta.visoes : [];

var chave = 'inicio';

if (!moduloOuChave || moduloOuChave === 'inicio') chave = 'inicio';

else if (String(moduloOuChave).indexOf('controladoria') === 0) chave = 'controladoria';

else if (moduloOuChave === 'recebimento') chave = 'recebimento';

else if (moduloOuChave === 'financeiro') chave = 'financeiro';

else if (moduloOuChave === 'historico') chave = 'historico';

else if (moduloOuChave === 'administrativo') chave = 'administrativo';



return visoes.indexOf(chave) !== -1;

};



window.obterPrimeiraVisaoLiberadaVonny = function() {

var conta = window.obterContaLogadaVonny();

if (!conta) return 'inicio';

var visoes = Array.isArray(conta.visoes) ? conta.visoes : [];

for (var i = 0; i < window._VN_TODAS_VISOES.length; i++) {

var v = window._VN_TODAS_VISOES[i];

if (visoes.indexOf(v) !== -1) return v;

}

return null;

};



window.avaliarForcaSenhaVonny = function(senhaNova, contaOuSenhaAtual) {

var s = String(senhaNova || '');



var checks = {

tamanho: s.length >= 12,

maiuscula: /[A-Z]/.test(s),

minuscula: /[a-z]/.test(s),

numero: /[0-9]/.test(s),

especial: /[^A-Za-z0-9]/.test(s),

diferente: true

};

checks.valida = checks.tamanho && checks.maiuscula && checks.minuscula && checks.numero && checks.especial && checks.diferente;

return checks;

};



window.validarIndicadoresSenhaVonny = function() {

var conta = window.obterContaLogadaVonny();

var inputNova = document.getElementById('vnNovaSenhaInput');

var nova = inputNova ? inputNova.value : '';

var res = window.avaliarForcaSenhaVonny(nova, conta || '');



function setRegra(id, ok, textoFixo) {

var el = document.getElementById(id);

if (!el) return;

if (ok) {

el.classList.add('vn-regra-ok');

el.innerHTML = '<i class="fa-solid fa-circle-check"></i> ' + textoFixo;

} else {

el.classList.remove('vn-regra-ok');

el.innerHTML = '<i class="fa-regular fa-circle"></i> ' + textoFixo;

}

}



setRegra('vnRegraTam', res.tamanho, 'MÃ­nimo de 12 caracteres');

setRegra('vnRegraMaiusc', res.maiuscula, 'Pelo menos 1 letra maiÃºscula (Aâ€“Z)');

setRegra('vnRegraMinusc', res.minuscula, 'Pelo menos 1 letra minÃºscula (aâ€“z)');

setRegra('vnRegraNumero', res.numero, 'Pelo menos 1 nÃºmero (0â€“9)');

setRegra('vnRegraEspecial', res.especial, 'Pelo menos 1 caractere especial (!@#$%&*...)');

var regraAntiga = document.getElementById('vnRegraDiferente');

if (regraAntiga) regraAntiga.style.display = 'none';



return res;

};



/* #endregion */



/* ==========================================================================

#region 5. CAPTCHA ANTI-ROBÃ” E CÃ“DIGO DE VERIFICAÃ‡ÃƒO POR E-MAIL

========================================================================== */



// A recuperaÃ§Ã£o de senha usa o link assinado do Supabase Auth.

function garantirControlesCodigoEmailNaTrocaSenha() {

['vnBlocoCodigoEmailTrocaSenha','vnBlocoCaptchaTrocaSenha','vnTrocaEmailDestino'].forEach(function(id) {

var el = document.getElementById(id); if (el) el.remove();

});

}

window.enviarCodigoVerificacaoEmailVonny = function() {

alert('Solicite um link de recuperaÃ§Ã£o pelo administrador do Supabase.');

};



/* #endregion */



/* ==========================================================================

#region 6. AUTENTICAÃ‡ÃƒO, LOGIN, LOGOUT E TROCA OBRIGATÃ“RIA DE SENHA

========================================================================== */



window.atualizarInterfaceSessaoVonny = function() {

var loginOverlay = document.getElementById('vnLoginOverlay');

var trocaOverlay = document.getElementById('vnTrocaSenhaOverlay');

var nomeSpan = document.getElementById('vnUsuarioLogadoNome');

var autenticado = window.estaAutenticadoVonny();

var precisaTrocar = autenticado && window.precisaTrocarSenhaVonny();

var conta = window.obterContaLogadaVonny();



if (loginOverlay) {

loginOverlay.style.display = autenticado ? 'none' : 'flex';

}

if (trocaOverlay) {


trocaOverlay.style.display = precisaTrocar ? 'flex' : 'none';

if (precisaTrocar) {

garantirControlesCodigoEmailNaTrocaSenha();

var sub = document.getElementById('vnTrocaSenhaSubtitulo');

if (sub && conta) {

sub.textContent = 'OlÃ¡, ' + (conta.nome || conta.usuario) + '! Defina sua nova senha segura.';



}

window.validarIndicadoresSenhaVonny();

}

}



if (nomeSpan) {

if (autenticado && conta) {

var cargoDept = [conta.cargo, conta.departamento].filter(Boolean).join(' â€¢ ');

nomeSpan.textContent = (conta.nome || conta.usuario) + (cargoDept ? ' (' + cargoDept + ')' : '');

} else {

nomeSpan.textContent = 'Equipe VonnÃ½';

}

}



window._VN_TODAS_VISOES.forEach(function(chave) {

var navEl = document.getElementById('nav-' + chave);

if (!navEl) return;

var liEl = navEl.parentElement;

var podeVer = autenticado && !precisaTrocar && window.usuarioTemVisaoVonny(chave);

if (liEl) {

liEl.style.display = podeVer ? '' : 'none';

} else {

navEl.style.display = podeVer ? '' : 'none';

}

});

};



window.realizarLoginVonny = async function(event) {

if (event) event.preventDefault();

var campoUsuario = document.getElementById('vnLoginUsuario');

var campoSenha = document.getElementById('vnLoginSenha');

var email = (campoUsuario ? campoUsuario.value : '').trim().toLowerCase();

var password = campoSenha ? campoSenha.value : '';

// Atalho de usuÃ¡rio apenas em homologaÃ§Ã£o. A senha continua validada pelo Auth.

var ehHomologacao = window.location.pathname.split('/').includes('01_homologacao');

if (ehHomologacao && email === 'admin') {

email = 'admin@vonny.com.br'; // Ajuste para o e-mail da conta de teste no Supabase.

}

if (!email.includes('@') || !password) {

vnErro('vnLoginErro', 'Informe seu e-mail cadastrado e sua senha.'); return;

}

if (vnSessaoEmRestauracao) return;

vnSessaoEmRestauracao = true;

try {

var db = obterClienteSupabase();

if (!db) throw new Error('Supabase indisponÃ­vel.');

var { error } = await db.auth.signInWithPassword({email, password});

if (error) { vnErro('vnLoginErro', 'E-mail ou senha invÃ¡lidos, ou acesso nÃ£o confirmado.'); return; }

vnRecuperacao = false;

if (await vnRestaurarSessao(true)) {

vnErro('vnLoginErro', '');

window.registrarHistoricoVonny('ACESSO', 'Login realizado.', 'LOGIN');

}

} catch (e) {

console.error('Falha no login:', e);

vnLimparSessao();

vnErro('vnLoginErro', 'NÃ£o foi possÃ­vel carregar seu perfil. Procure o administrador.');

} finally { if (campoSenha) campoSenha.value = ''; vnSessaoEmRestauracao = false; }

};

window.confirmarTrocaSenhaObrigatoriaVonny = async function(event) {

if (event) event.preventDefault();

if (!vnConta || !vnRecuperacao) return;

var nova = document.getElementById('vnNovaSenhaInput');

var conf = document.getElementById('vnConfirmarSenhaInput');

var senha = nova ? nova.value : '';

if (!window.avaliarForcaSenhaVonny(senha).valida || senha !== (conf ? conf.value : '')) {

vnErro('vnTrocaSenhaErro', 'Use 12 caracteres, maiÃºscula, minÃºscula, nÃºmero e sÃ­mbolo. Confirme a senha.'); return;

}

try {

var { error } = await obterClienteSupabase().auth.updateUser({password: senha});

if (error) throw error;

vnRecuperacao = false;

if (nova) nova.value = ''; if (conf) conf.value = '';

vnErro('vnTrocaSenhaErro', '');

await vnRestaurarSessao(true);

alert('Senha alterada com sucesso.');

} catch (e) { console.error(e); vnErro('vnTrocaSenhaErro', 'NÃ£o foi possÃ­vel alterar a senha. Solicite outro link.'); }

};

window.sairLoginVonny = async function() {

try {

var db = obterClienteSupabase();

if (db) { var { error } = await db.auth.signOut({scope:'local'}); if (error) throw error; }

vnLimparSessao();

} catch (e) { console.error(e); alert('NÃ£o foi possÃ­vel encerrar a sessÃ£o. Tente novamente.'); }

};

/* #endregion */

/* ==========================================================================

#region 7. GERENCIAMENTO DE USUÃRIOS

========================================================================== */





// NÃ£o gerar, recuperar ou revelar senhas de terceiros no navegador.

function vnAdministrarCredenciais() { alert('Gerencie senhas e convites em Authentication > Users no Supabase.'); }

window.bloquearCopiaSenhaMascaradaVonny = function() {};

window.ocultarCaixaSenhaTemporariaVonny = function() { var el=document.getElementById('vnCaixaSenhaTemp'); if(el) el.style.display='none'; };

window.copiarSenhaTemporariaVonny = vnAdministrarCredenciais;

window.copiarSenhaUsuarioTabelaVonny = vnAdministrarCredenciais;

window.alternarExibicaoSenhaTabelaVonny = vnAdministrarCredenciais;

window.aoDigitarSenhaFormularioVonny = function() {};

window.gerarSenhaSeguraUsuarioVonny = vnAdministrarCredenciais;

window.resetarSenhaUsuarioVonny = vnAdministrarCredenciais;



window.marcarTodasVisoesUsuarioVonny = function(marcar) {

document.querySelectorAll('.vn-chk-visao').forEach(function(chk) {

chk.checked = Boolean(marcar);

});

};



window.limparFormularioUsuarioVonny = function() {

var idEl = document.getElementById('vnUserIdEdicao');

var nomeEl = document.getElementById('vnUserNome');

var emailEl = document.getElementById('vnUserEmail');

var cargoEl = document.getElementById('vnUserCargo');

var deptEl = document.getElementById('vnUserDepartamento');

var loginEl = document.getElementById('vnUserLogin');

var senhaEl = document.getElementById('vnUserSenha');

var ocultaEl = document.getElementById('vnSenhaTempPendente');

var caixaTempEl = document.getElementById('vnCaixaSenhaTemp');

var lblSenhaEl = document.getElementById('vnLabelSenhaUsuario');

var hintEl = document.getElementById('vnHintSenhaUsuario');

var statusEl = document.getElementById('vnUserStatus');

var trocaEl = document.getElementById('vnUserTrocaObrigatoria');

var btnEl = document.getElementById('vnBtnSalvarUsuario');



window._VN_SENHA_EDITADA_NO_FORM = false;

if (ocultaEl) ocultaEl.value = '';

if (caixaTempEl) caixaTempEl.style.display = 'none';

if (idEl) idEl.value = '';

if (nomeEl) nomeEl.value = '';

if (emailEl) emailEl.value = '';

if (cargoEl) cargoEl.value = '';

if (deptEl) deptEl.value = '';

if (loginEl) loginEl.value = '';

if (senhaEl) { senhaEl.value = ''; senhaEl.placeholder = 'Gerenciada no Supabase Auth'; senhaEl.required = false; senhaEl.disabled = true; }

if (lblSenhaEl) lblSenhaEl.textContent = 'Credenciais no Supabase Auth';

if (hintEl) hintEl.textContent = 'Crie novas contas no painel do Supabase.';

if (statusEl) statusEl.value = 'ATIVO';

if (trocaEl) { trocaEl.checked = false; trocaEl.disabled = true; }

if (btnEl) btnEl.innerHTML = '<i class="fa-solid fa-user-check"></i> Cadastrar / Salvar UsuÃ¡rio';



document.querySelectorAll('.vn-chk-visao').forEach(function(chk) {

chk.checked = (chk.value === 'inicio');

});

};



window.editarUsuarioVonny = function(idUsuario) {

var alvo = vnUsuarios.find(function(u) { return u.id === idUsuario; });

if (!alvo || !window.usuarioTemVisaoVonny('administrativo')) return;

var campos = {vnUserIdEdicao:alvo.id,vnUserNome:alvo.nome,vnUserEmail:alvo.email,vnUserCargo:alvo.cargo,vnUserDepartamento:alvo.departamento,vnUserLogin:alvo.usuario,vnUserStatus:alvo.status};

Object.keys(campos).forEach(function(id){var el=document.getElementById(id); if(el) el.value=campos[id] || '';});

document.querySelectorAll('.vn-chk-visao').forEach(function(chk){chk.checked=alvo.visoes.includes(chk.value);});

['vnUserEmail','vnUserSenha','vnUserTrocaObrigatoria'].forEach(function(id){var el=document.getElementById(id); if(el) el.disabled=true;});

var senha=document.getElementById('vnUserSenha'); if(senha){senha.value=''; senha.placeholder='Gerenciada no Supabase Auth'; senha.required=false;}

var hint=document.getElementById('vnHintSenhaUsuario'); if(hint) hint.textContent='E-mail e senha sÃ£o gerenciados no painel do Supabase.';

var btn=document.getElementById('vnBtnSalvarUsuario'); if(btn) btn.textContent='Atualizar perfil';

var modal=document.getElementById('vnModalUsuario'); if(modal) modal.style.display='flex';

};



window.salvarUsuarioVonny = async function(event) {

if (event) event.preventDefault();

if (!window.usuarioTemVisaoVonny('administrativo')) return;

function valor(id) { var el=document.getElementById(id); return (el ? el.value : '').trim(); }

var id = valor('vnUserIdEdicao');

if (!id) { alert('Crie a conta em Authentication > Users e vincule seu perfil pelo SQL fornecido.'); return; }

if (id === vnConta.id) { alert('Seu prÃ³prio perfil deve ser alterado por outro administrador ou pelo painel.'); return; }

var visoes = Array.from(document.querySelectorAll('.vn-chk-visao:checked'), function(c){return c.value;});

var perfil = {nome:valor('vnUserNome'), usuario:valor('vnUserLogin').toLowerCase(), cargo:valor('vnUserCargo'), departamento:valor('vnUserDepartamento'), status:valor('vnUserStatus').toUpperCase(), visoes:visoes};

if (!perfil.nome || !perfil.usuario || !visoes.length) { alert('Preencha nome, usuÃ¡rio e visÃµes.'); return; }

try {

var {error} = await obterClienteSupabase().from('intranet_perfis').update(perfil).eq('id',id).select('id').single();

if (error) throw error;

await window.renderizarUsuariosVonny();

var modal = document.getElementById('vnModalUsuario'); if(modal) modal.style.display='none';

window.registrarHistoricoVonny('EDITAR','Atualizou perfil de '+perfil.usuario,'USUARIOS');

alert('Perfil atualizado no Supabase.');

} catch(e) { console.error(e); alert('Falha ao atualizar perfil: '+(e.message || 'erro desconhecido')); }

};

window.excluirUsuarioVonny = async function(id) {

if (!window.usuarioTemVisaoVonny('administrativo') || id === vnConta.id) return;

if (!confirm('Desativar este usuÃ¡rio? A conta continuarÃ¡ no Auth, mas perderÃ¡ o acesso Ã intranet.')) return;

try {

var {error} = await obterClienteSupabase().from('intranet_perfis').update({status:'INATIVO'}).eq('id',id).select('id').single();

if(error) throw error;

await window.renderizarUsuariosVonny();

window.registrarHistoricoVonny('EDITAR','Desativou um perfil.','USUARIOS');

} catch(e) { console.error(e); alert('NÃ£o foi possÃ­vel desativar o perfil.'); }

};



window.renderizarUsuariosVonny = async function() {

var corpo = document.getElementById('vnUsuariosCorpo');

if (!corpo || !window.usuarioTemVisaoVonny('administrativo')) return;

try { await vnCarregarUsuarios(); } catch(e) { console.error(e); corpo.textContent='Erro ao consultar perfis no Supabase.'; return; }

if (!window.usuarioTemVisaoVonny('administrativo') || !corpo.isConnected) return;

var usuarios = window.obterUsuariosVonny();



if (!usuarios.length) {

corpo.innerHTML = '<tr><td colspan="9" style="padding:14px;text-align:center;opacity:0.7;">Nenhum usuÃ¡rio cadastrado.</td></tr>';

return;

}



corpo.innerHTML = usuarios.map(function(u) {

var idArg = escaparAtributoJs(u.id);

var st = String(u.status || 'ATIVO').toUpperCase();

var stStyle = st === 'ATIVO'

? 'background:rgba(16,185,129,0.16);color:#10B981;'

: 'background:rgba(239,68,68,0.16);color:#EF4444;';

var trocaBadge = '<span style="opacity:0.65;font-size:11px;">Gerenciada pelo Supabase Auth</span>';



var visoesArr = Array.isArray(u.visoes) ? u.visoes : [];

var badgesVisoes = visoesArr.length

? visoesArr.map(function(v) {

var rotulo = window._VN_ROTULOS_VISAO[v] || v;

return '<span class="vn-perm-badge">' + escaparHtmlEmail(rotulo) + '</span>';

}).join('')

: '<span style="opacity:0.6;">Nenhuma visÃ£o</span>';



return '<tr style="border-bottom:1px solid var(--border-color);">' +

'<td style="padding:9px 12px;font-weight:600;">' + escaparHtmlEmail(u.nome) + '</td>' +

'<td style="padding:9px 12px;">' + escaparHtmlEmail(u.email || 'â€”') + '</td>' +

'<td style="padding:9px 12px;">' + escaparHtmlEmail(u.cargo || 'â€”') + '</td>' +

'<td style="padding:9px 12px;">' + escaparHtmlEmail(u.departamento || 'â€”') + '</td>' +

'<td style="padding:9px 12px;color:var(--primary);font-weight:600;">' + escaparHtmlEmail(u.usuario) + '</td>' +

'<td style="padding:9px 12px;"><span style="padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700;' + stStyle + '">' + escaparHtmlEmail(st) + '</span></td>' +

'<td style="padding:9px 12px;">' + trocaBadge + '</td>' +

'<td style="padding:9px 12px;">' + badgesVisoes + '</td>' +

'<td style="padding:9px 12px;white-space:nowrap;">' +

'<button type="button" onclick="window.editarUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:#3B82F6;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;">Editar</button>' +



'<button type="button" onclick="window.excluirUsuarioVonny(' + idArg + ')" style="padding:4px 9px;color:#EF4444;cursor:pointer;">Desativar</button>' +



'</td>' +

'</tr>';

}).join('');

};



/* #endregion */



/* ==========================================================================

#region 8. HISTÃ“RICO DE ACESSOS E AÃ‡Ã•ES

========================================================================== */



window.registrarHistoricoVonny = function(tipo, detalhe, lojaRef) {

try {

var lista = JSON.parse(localStorage.getItem(window._VN_HISTORICO_KEY) || '[]');

var agora = new Date();

var dataHora = agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR');

var sessao = window.obterSessaoAtualVonny();

var autor = sessao && sessao.usuario ? sessao.usuario : 'sistema';



lista.unshift({

id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),

dataHora: dataHora,

tipo: tipo || 'ACESSO',

loja: lojaRef || 'â€”',

detalhe: '[' + autor + '] ' + (detalhe || '')

});

if (lista.length > 500) lista = lista.slice(0, 500);

localStorage.setItem(window._VN_HISTORICO_KEY, JSON.stringify(lista));

if (typeof window.renderizarHistoricoVonny === 'function') {

window.renderizarHistoricoVonny();

}

} catch (e) {

console.error('Erro ao salvar histÃ³rico:', e);

}

};



window.renderizarHistoricoVonny = function() {

var corpo = document.getElementById('vnHistoricoCorpo');

if (!corpo) return;

var filtroTipo = (document.getElementById('vnFiltroTipoHist') || { value: '' }).value;

var busca = ((document.getElementById('vnBuscaHist') || { value: '' }).value || '').toLowerCase().trim();

var lista = JSON.parse(localStorage.getItem(window._VN_HISTORICO_KEY) || '[]');



var filtrada = lista.filter(function(item) {

var okTipo = !filtroTipo || item.tipo === filtroTipo;

var texto = ((item.dataHora || '') + ' ' + (item.tipo || '') + ' ' + (item.loja || '') + ' ' + (item.detalhe || '')).toLowerCase();

var okBusca = !busca || texto.indexOf(busca) !== -1;

return okTipo && okBusca;

});



if (!filtrada.length) {

corpo.innerHTML = '<tr><td colspan="4" style="padding:18px;text-align:center;opacity:0.7;">Nenhum registro encontrado no histÃ³rico.</td></tr>';

return;

}



var badgeMap = {

'ACESSO': 'background:rgba(59,130,246,0.15);color:#60A5FA;',

'ADICIONAR': 'background:rgba(16,185,129,0.15);color:#10B981;',

'EDITAR': 'background:rgba(245,158,11,0.15);color:#F59E0B;',

'EXCLUIR': 'background:rgba(239,68,68,0.15);color:#EF4444;',

'SALVAMENTO': 'background:rgba(139,92,246,0.15);color:#A78BFA;'

};



corpo.innerHTML = filtrada.map(function(item) {

var st = badgeMap[item.tipo] || 'background:rgba(228,40,126,0.15);color:var(--primary);';

return '<tr style="border-bottom:1px solid var(--border-color);">' +

'<td style="padding:10px 14px;white-space:nowrap;opacity:0.85;">' + escaparHtmlEmail(item.dataHora || '') + '</td>' +

'<td style="padding:10px 14px;"><span style="padding:3px 8px;border-radius:4px;font-size:11px;font-weight:bold;' + st + '">' + escaparHtmlEmail(item.tipo || 'ACESSO') + '</span></td>' +

'<td style="padding:10px 14px;font-weight:600;color:var(--primary);">' + escaparHtmlEmail(item.loja || 'â€”') + '</td>' +

'<td style="padding:10px 14px;">' + escaparHtmlEmail(item.detalhe || '') + '</td>' +

'</tr>';

}).join('');

};



window.limparHistoricoVonny = function() {

if (!confirm('Deseja realmente apagar todo o histÃ³rico de acessos e alteraÃ§Ãµes?')) return;

localStorage.removeItem(window._VN_HISTORICO_KEY);

window.registrarHistoricoVonny('EXCLUIR', 'HistÃ³rico de registros limpo manualmente.', 'Sistema');

};



/* #endregion */



/* ==========================================================================

#region 9. BACKUP E PONTOS DE SALVAMENTO (SNAPSHOTS)

========================================================================== */



window.obterPontosSalvamentoVonny = function() {

try {

var raw = localStorage.getItem(window._VN_PONTOS_KEY);

var arr = raw ? JSON.parse(raw) : [];

return Array.isArray(arr) ? arr : [];

} catch (e) {

return [];

}

};



window.salvarPontosSalvamentoVonny = function(lista) {

localStorage.setItem(window._VN_PONTOS_KEY, JSON.stringify(lista));

};



window.exportarBackupVonny = function() {

try {

var lojasAtuais = typeof window.obterLojasControladoriaVonny === 'function'

? window.obterLojasControladoriaVonny()

: JSON.parse(localStorage.getItem(window._VN_LOJAS_CUSTOM_KEY) || '[]');

var pontosAtuais = window.obterPontosSalvamentoVonny();

var historicoAtual = JSON.parse(localStorage.getItem(window._VN_HISTORICO_KEY) || '[]');

var usuariosAtuais = []; // Perfis e senhas nÃ£o fazem parte do backup local.





var agora = new Date();

var dataArq = agora.toISOString().slice(0, 10);

var payload = {

sistema: 'Vonny Cosmeticos - Controladoria',

exportadoEm: agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR'),

lojas: lojasAtuais,

pontosSalvamento: pontosAtuais,

historico: historicoAtual,

usuarios: usuariosAtuais



};



var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });

var url = URL.createObjectURL(blob);

var a = document.createElement('a');

a.href = url;

a.download = 'backup_vonny_controladoria_' + dataArq + '.json';

document.body.appendChild(a);

a.click();

document.body.removeChild(a);

URL.revokeObjectURL(url);



window.registrarHistoricoVonny(

'SALVAMENTO',

'Exportou backup (.json) com ' + lojasAtuais.length + ' lojas, ' + pontosAtuais.length + ' pontos e ' + usuariosAtuais.length + ' usuÃ¡rios.',

'ADMINISTRATIVO'

);

} catch (e) {

console.error('Erro ao exportar backup:', e);

alert('NÃ£o foi possÃ­vel exportar o backup.');

}

};



window.acionarImportarBackupVonny = function() {

var input = document.getElementById('vnInputImportarBackup');

if (!input) return;

input.value = '';

input.click();

};



window.importarBackupVonny = function(event) {

var input = event && event.target ? event.target : document.getElementById('vnInputImportarBackup');

var arquivo = input && input.files && input.files[0] ? input.files[0] : null;

if (!arquivo) return;



var leitor = new FileReader();

leitor.onload = function(e) {

try {

var dados = JSON.parse(String(e.target && e.target.result ? e.target.result : ''));

var lojasImportadas = Array.isArray(dados)

? dados

: (dados && Array.isArray(dados.lojas) ? dados.lojas : null);



if (!lojasImportadas) {

alert('Arquivo de backup invÃ¡lido: lista de lojas nÃ£o encontrada.');

return;

}



var pontosImportados = (!Array.isArray(dados) && dados && Array.isArray(dados.pontosSalvamento))

? dados.pontosSalvamento

: null;

var historicoImportado = (!Array.isArray(dados) && dados && Array.isArray(dados.historico))

? dados.historico

: null;



var msgConfirm = 'Importar "' + arquivo.name + '" com ' + lojasImportadas.length + ' lojas? Isso substituirÃ¡ os dados atuais deste ambiente no navegador.';

if (!confirm(msgConfirm)) return;



localStorage.setItem(window._VN_LOJAS_CUSTOM_KEY, JSON.stringify(lojasImportadas));

if (pontosImportados !== null) {

window.salvarPontosSalvamentoVonny(pontosImportados);

}

if (historicoImportado !== null) {

localStorage.setItem(window._VN_HISTORICO_KEY, JSON.stringify(historicoImportado));

}



if (typeof window.aplicarListaLojasControladoriaVonny === 'function') {

window.aplicarListaLojasControladoriaVonny(lojasImportadas);

}

if (typeof window.renderizarPontosSalvamentoVonny === 'function') {

window.renderizarPontosSalvamentoVonny();

}

if (typeof window.renderizarUsuariosVonny === 'function') {

window.renderizarUsuariosVonny();

}

window.atualizarInterfaceSessaoVonny();



window.registrarHistoricoVonny(

'SALVAMENTO',

'Importou backup "' + arquivo.name + '" com ' + lojasImportadas.length + ' lojas.',

'ADMINISTRATIVO'

);

alert('Backup importado com sucesso (' + lojasImportadas.length + ' lojas)!');

} catch (err) {

console.error('Erro ao importar backup:', err);

alert('Erro ao ler o arquivo JSON. Verifique se o arquivo nÃ£o estÃ¡ corrompido.');

}

};

leitor.readAsText(arquivo, 'utf-8');

};



window.fixarPontoSalvamentoVonny = function() {

var lojasAtuais = typeof window.obterLojasControladoriaVonny === 'function'

? window.obterLojasControladoriaVonny()

: JSON.parse(localStorage.getItem(window._VN_LOJAS_CUSTOM_KEY) || '[]');



var rotuloPadrao = 'Ponto ' + new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR');

var nomeDigitado = prompt('Nome ou observaÃ§Ã£o para este ponto de salvamento:', rotuloPadrao);

if (nomeDigitado === null) return;



var nomePonto = (nomeDigitado || '').trim() || rotuloPadrao;

var agora = new Date();

var dataHora = agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR');



var pontos = window.obterPontosSalvamentoVonny();

pontos.unshift({

id: 'ponto_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),

dataHora: dataHora,

nome: nomePonto,

quantidade: lojasAtuais.length,

lojas: lojasAtuais

});

if (pontos.length > 50) pontos = pontos.slice(0, 50);

window.salvarPontosSalvamentoVonny(pontos);



if (typeof window.renderizarPontosSalvamentoVonny === 'function') {

window.renderizarPontosSalvamentoVonny();

}

window.registrarHistoricoVonny(

'SALVAMENTO',

'Fixou ponto de salvamento "' + nomePonto + '" com ' + lojasAtuais.length + ' lojas.',

'ADMINISTRATIVO'

);

alert('Ponto de salvamento "' + nomePonto + '" fixado com sucesso!');

};



window.abrirResumoPontoSalvamentoVonny = function(idPonto) {

var overlay = document.getElementById('vnModalResumoOverlay');

var titulo = document.getElementById('vnResumoTitulo');

var subtitulo = document.getElementById('vnResumoSubtitulo');

var conteudo = document.getElementById('vnResumoConteudo');

if (!overlay || !conteudo) return;



var pontos = window.obterPontosSalvamentoVonny();

var alvo = pontos.find(function(p) { return p.id === idPonto; });

if (!alvo) {

alert('Ponto de salvamento nÃ£o encontrado.');

return;

}



var lojas = Array.isArray(alvo.lojas) ? alvo.lojas : [];

var qtdTotal = lojas.length;

var qtdAtivas = 0;

var qtdEncerradas = 0;

var qtdInaugurar = 0;



var porRegiao = {};

var porRegional = {};

var porGerente = {};

var porEstado = {};



function inc(mapa, chave) {

var k = (chave || '').trim() || 'NÃ£o informado';

mapa[k] = (mapa[k] || 0) + 1;

}



lojas.forEach(function(loja) {

var st = String(loja.status || 'ATIVO').toUpperCase().trim();

if (st === 'ATIVO') qtdAtivas++;

else if (st === 'ENCERRADA') qtdEncerradas++;

else if (st === 'A INAUGURAR') qtdInaugurar++;



inc(porRegiao, loja.regiao);

inc(porRegional, loja.regional || loja.nRegional);

inc(porGerente, loja.gerente);

inc(porEstado, loja.estado);

});



function renderGrupo(tituloGrupo, mapa) {

var chaves = Object.keys(mapa).sort(function(a, b) {

return mapa[b] - mapa[a] || a.localeCompare(b, 'pt-BR');

});

var itensHtml = chaves.length

? chaves.map(function(k) {

return '<div class="vn-resumo-item"><span>' + escaparHtmlEmail(k) + '</span><strong>' + mapa[k] + '</strong></div>';

}).join('')

: '<div style="opacity:0.65;">Sem dados</div>';

return '<div class="vn-resumo-card"><h4>' + escaparHtmlEmail(tituloGrupo) + '</h4>' + itensHtml + '</div>';

}



var linhasLojas = lojas.length

? lojas.map(function(l) {

var st = escaparHtmlEmail((l.status || 'ATIVO').toUpperCase().trim());

return '<tr style="border-bottom:1px solid var(--border-color);">' +

'<td style="padding:7px 10px;font-weight:700;color:var(--primary);">' + escaparHtmlEmail(l.codigo || l.numeroLoja) + '</td>' +

'<td style="padding:7px 10px;">' + escaparHtmlEmail(l.nome || l.local) + '</td>' +

'<td style="padding:7px 10px;">' + escaparHtmlEmail(l.estado) + '</td>' +

'<td style="padding:7px 10px;">' + escaparHtmlEmail(l.regional || l.nRegional) + '</td>' +

'<td style="padding:7px 10px;">' + escaparHtmlEmail(l.gerente) + '</td>' +

'<td style="padding:7px 10px;font-weight:600;">' + st + '</td>' +

'</tr>';

}).join('')

: '<tr><td colspan="6" style="padding:14px;text-align:center;opacity:0.7;">Nenhuma loja registrada neste ponto.</td></tr>';



if (titulo) titulo.textContent = 'Resumo: ' + (alvo.nome || 'Ponto de Salvamento');

if (subtitulo) subtitulo.textContent = 'Fixado em ' + (alvo.dataHora || 'â€”') + ' â€¢ Total registrado: ' + qtdTotal + ' lojas';



conteudo.innerHTML =

'<div class="vn-resumo-kpis">' +

'<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">Total de Lojas</span><span class="vn-resumo-kpi-val" style="color:var(--primary);">' + qtdTotal + '</span></div>' +

'<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">Ativas</span><span class="vn-resumo-kpi-val" style="color:#10B981;">' + qtdAtivas + '</span></div>' +

'<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">Encerradas</span><span class="vn-resumo-kpi-val" style="color:#EF4444;">' + qtdEncerradas + '</span></div>' +

'<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">A Inaugurar</span><span class="vn-resumo-kpi-val" style="color:#F59E0B;">' + qtdInaugurar + '</span></div>' +

'</div>' +

'<div class="vn-resumo-grupos">' +

renderGrupo('Por RegiÃ£o', porRegiao) +

renderGrupo('Por Regional', porRegional) +

renderGrupo('Por Gerente', porGerente) +

renderGrupo('Por Estado (UF)', porEstado) +

'</div>' +

'<div style="font-size:12px;font-weight:600;margin-bottom:6px;opacity:0.85;">Unidades incluÃ­das no ponto (' + qtdTotal + ')</div>' +

'<div style="background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;overflow:auto;max-height:220px;">' +

'<table style="width:100%;border-collapse:collapse;text-align:left;font-size:12px;">' +

'<thead><tr style="border-bottom:1px solid var(--border-color);position:sticky;top:0;background:var(--bg-main);">' +

'<th style="padding:7px 10px;">CÃ³digo</th>' +

'<th style="padding:7px 10px;">Unidade</th>' +

'<th style="padding:7px 10px;">UF</th>' +

'<th style="padding:7px 10px;">Regional</th>' +

'<th style="padding:7px 10px;">Gerente</th>' +

'<th style="padding:7px 10px;">Status</th>' +

'</tr></thead>' +

'<tbody>' + linhasLojas + '</tbody>' +

'</table>' +

'</div>';



overlay.style.display = 'flex';

window.registrarHistoricoVonny(

'ACESSO',

'Visualizou o resumo do ponto de salvamento "' + (alvo.nome || '') + '" (' + qtdTotal + ' lojas).',

'ADMINISTRATIVO'

);

};



window.fecharResumoPontoSalvamentoVonny = function() {

var overlay = document.getElementById('vnModalResumoOverlay');

if (overlay) overlay.style.display = 'none';

};



window.restaurarPontoSalvamentoVonny = function(idPonto) {

var pontos = window.obterPontosSalvamentoVonny();

var alvo = pontos.find(function(p) { return p.id === idPonto; });

if (!alvo) return;

if (!confirm('Restaurar o painel da Controladoria para o ponto "' + alvo.nome + '" (' + alvo.dataHora + ')?')) return;



localStorage.setItem(window._VN_LOJAS_CUSTOM_KEY, JSON.stringify(alvo.lojas || []));

if (typeof window.aplicarListaLojasControladoriaVonny === 'function') {

window.aplicarListaLojasControladoriaVonny(alvo.lojas || []);

}

window.registrarHistoricoVonny(

'EDITAR',

'Restaurou o painel da Controladoria para o ponto "' + alvo.nome + '" (' + alvo.dataHora + ').',

'ADMINISTRATIVO'

);

alert('Painel restaurado para o ponto "' + alvo.nome + '"!');

};



window.excluirPontoSalvamentoVonny = function(idPonto) {

var pontos = window.obterPontosSalvamentoVonny();

var alvo = pontos.find(function(p) { return p.id === idPonto; });

if (!alvo) return;

if (!confirm('Excluir o ponto de salvamento "' + alvo.nome + '"?')) return;



var novaLista = pontos.filter(function(p) { return p.id !== idPonto; });

window.salvarPontosSalvamentoVonny(novaLista);

window.renderizarPontosSalvamentoVonny();

window.registrarHistoricoVonny(

'EXCLUIR',

'Removeu o ponto de salvamento "' + alvo.nome + '".',

'ADMINISTRATIVO'

);

};



window.renderizarPontosSalvamentoVonny = function() {

var corpo = document.getElementById('vnPontosSalvamentoCorpo');

if (!corpo) return;

var pontos = window.obterPontosSalvamentoVonny();



if (!pontos.length) {

corpo.innerHTML = '<tr><td colspan="4" style="padding:18px;text-align:center;opacity:0.7;">Nenhum ponto de salvamento fixado ainda. Use o botÃ£o "Fixar Ponto de Salvamento" na Controladoria ou aqui.</td></tr>';

return;

}



corpo.innerHTML = pontos.map(function(p) {

var idArg = escaparAtributoJs(p.id);

return '<tr style="border-bottom:1px solid var(--border-color);">' +

'<td style="padding:10px 14px;white-space:nowrap;opacity:0.85;">' + escaparHtmlEmail(p.dataHora || '') + '</td>' +

'<td style="padding:10px 14px;font-weight:600;">' + escaparHtmlEmail(p.nome || '') + '</td>' +

'<td style="padding:10px 14px;color:var(--primary);font-weight:600;">' + Number(p.quantidade || 0) + ' lojas</td>' +

'<td style="padding:10px 14px;white-space:nowrap;">' +

'<button type="button" onclick="window.abrirResumoPontoSalvamentoVonny(' + idArg + ')" style="padding:5px 10px;background:#3B82F6;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;margin-right:6px;"><i class="fa-solid fa-file-lines"></i> Resumo</button>' +

'<button type="button" onclick="window.restaurarPontoSalvamentoVonny(' + idArg + ')" style="padding:5px 10px;background:#10B981;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;margin-right:6px;"><i class="fa-solid fa-rotate-left"></i> Restaurar</button>' +

'<button type="button" onclick="window.excluirPontoSalvamentoVonny(' + idArg + ')" style="padding:5px 10px;background:rgba(239,68,68,0.15);color:#EF4444;border:1px solid rgba(239,68,68,0.4);border-radius:5px;cursor:pointer;font-size:12px;"><i class="fa-solid fa-trash"></i> Excluir</button>' +

'</td>' +

'</tr>';

}).join('');

};



/* #endregion */



/* ==========================================================================

#region 10. NAVEGAÃ‡ÃƒO PRINCIPAL, CARREGAMENTO DE MÃ“DULOS E TEMA

========================================================================== */



function buscarHtmlComFallback(caminhos, idx) {

idx = idx || 0;

if (idx >= caminhos.length) {

return Promise.reject(new Error('MÃ³dulo nÃ£o encontrado'));

}

return fetch(caminhos[idx] + '?v=' + Date.now()).then(function(response) {

if (!response.ok) return buscarHtmlComFallback(caminhos, idx + 1);

return response.text().then(function(texto) {

var limpo = (texto || '').trim();

if (/<!doctype\s+html/i.test(limpo) || /<html[\s>]/i.test(limpo) || /<aside[\s>]/i.test(limpo)) {

return buscarHtmlComFallback(caminhos, idx + 1);

}

return texto;

});

});

}



function loadModule(moduleName, event) {

if (event) event.preventDefault();



if (typeof window.estaAutenticadoVonny === 'function' && !window.estaAutenticadoVonny()) {

window.atualizarInterfaceSessaoVonny();

return;

}



if (typeof window.precisaTrocarSenhaVonny === 'function' && window.precisaTrocarSenhaVonny()) {

window.atualizarInterfaceSessaoVonny();

return;

}



window.atualizarInterfaceSessaoVonny();



if (!window.usuarioTemVisaoVonny(moduleName)) {

var permitida = window.obterPrimeiraVisaoLiberadaVonny();

if (permitida && permitida !== moduleName) {

loadModule(permitida);

return;

}

document.getElementById('header-title').innerText = 'Acesso Restrito';

document.getElementById('app-container').innerHTML = `

<div class="section-title"><i class="fa-solid fa-lock"></i> VisÃ£o NÃ£o Liberada</div>

<p style="opacity: 0.8; font-size: 14px;">Seu usuÃ¡rio nÃ£o tem permissÃ£o para visualizar este mÃ³dulo.</p>

`;

return;

}



document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));

const navKey = moduleName.startsWith('controladoria') ? 'controladoria' : moduleName;

const activeNav = document.getElementById('nav-' + navKey);

if (activeNav) activeNav.classList.add('active');



document.getElementById('header-title').innerText = titles[moduleName] || titles[navKey] || 'Intranet Corporativa';



if (moduleName === 'historico') {

document.getElementById('app-container').innerHTML = `

<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">

<div class="section-title" style="margin-bottom:0;border-bottom:none;padding-bottom:0;">

<i class="fa-solid fa-clock-rotate-left"></i> HistÃ³rico de Acessos e MovimentaÃ§Ãµes

</div>

<button type="button" class="btn-voltar" onclick="loadModule('inicio', event)">

<i class="fa-solid fa-house"></i> PÃ¡gina Inicial

</button>

</div>

<div style="border-bottom:2px solid var(--pink-light);margin-bottom:16px;"></div>

<div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:10px;padding:14px;margin-bottom:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;">

<input type="text" id="vnBuscaHist" oninput="window.renderizarHistoricoVonny()" placeholder="Buscar loja, aÃ§Ã£o ou descriÃ§Ã£o..." style="flex:1;min-width:200px;padding:8px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:6px;color:inherit;font-size:13px;">

<select id="vnFiltroTipoHist" onchange="window.renderizarHistoricoVonny()" style="padding:8px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:6px;color:inherit;font-size:13px;">

<option value="">Todas as aÃ§Ãµes</option>

<option value="ACESSO">Acessos</option>

<option value="ADICIONAR">AdiÃ§Ãµes</option>

<option value="EDITAR">AlteraÃ§Ãµes</option>

<option value="EXCLUIR">ExclusÃµes</option>

<option value="SALVAMENTO">Pontos de Salvamento</option>

</select>

<button type="button" onclick="window.limparHistoricoVonny()" style="padding:8px 14px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:13px;font-weight:500;">

<i class="fa-solid fa-trash"></i> Limpar HistÃ³rico

</button>

</div>

<div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:10px;overflow-y:auto;max-height:65vh;">

<table style="width:100%;border-collapse:collapse;text-align:left;font-size:13px;">

<thead>

<tr style="border-bottom:1px solid var(--border-color);position:sticky;top:0;background:var(--bg-card);z-index:1;">

<th style="padding:12px 14px;">Data / Hora</th>

<th style="padding:12px 14px;">Tipo</th>

<th style="padding:12px 14px;">Unidade / Origem</th>

<th style="padding:12px 14px;">DescriÃ§Ã£o</th>

</tr>

</thead>

<tbody id="vnHistoricoCorpo"></tbody>

</table>

</div>

`;

window.renderizarHistoricoVonny();

window.registrarHistoricoVonny('ACESSO', 'Acessou a aba HistÃ³rico de Acessos e AÃ§Ãµes.', 'HISTORICO');

return;

}



if (moduleName === 'inicio') {

var podeControladoria = window.usuarioTemVisaoVonny('controladoria');

var podeRecebimento = window.usuarioTemVisaoVonny('recebimento');

var podeFinanceiro = window.usuarioTemVisaoVonny('financeiro');



var cardsHtml = '';

if (podeControladoria) {

cardsHtml += `

<div onclick="loadModule('controladoria', event)" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-3px)';" onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)';">

<div style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px;">

<div style="width: 44px; height: 44px; background: rgba(228, 40, 126, 0.15); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--primary); font-size: 18px;">

<i class="fa-solid fa-shield-halved"></i>

</div>

<h3 style="font-size: 16px; color: var(--text-main); margin: 0;">Controladoria / PrevenÃ§Ã£o</h3>

</div>

<p style="font-size: 12px; color: var(--text-main); opacity: 0.7; margin: 0; line-height: 1.5;">GestÃ£o de inventÃ¡rios, prevenÃ§Ã£o de perdas e auditoria de unidades.</p>

</div>

`;

}

if (podeRecebimento) {

cardsHtml += `

<div onclick="loadModule('recebimento', event)" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-3px)';" onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)';">

<div style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px;">

<div style="width: 44px; height: 44px; background: rgba(228, 40, 126, 0.15); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--primary); font-size: 18px;">

<i class="fa-solid fa-boxes-packing"></i>

</div>

<h3 style="font-size: 16px; color: var(--text-main); margin: 0;">Setor de Recebimento</h3>

</div>

<p style="font-size: 12px; color: var(--text-main); opacity: 0.7; margin: 0; line-height: 1.5;">Controle unificado de recebimento de mercadorias das 37 lojas.</p>

</div>

`;

}

if (podeFinanceiro) {

cardsHtml += `

<div onclick="loadModule('financeiro', event)" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-3px)';" onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)';">

<div style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px;">

<div style="width: 44px; height: 44px; background: rgba(228, 40, 126, 0.15); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--primary); font-size: 18px;">

<i class="fa-solid fa-wallet"></i>

</div>

<h3 style="font-size: 16px; color: var(--text-main); margin: 0;">Planilhas Financeiras</h3>

</div>

<p style="font-size: 12px; color: var(--text-main); opacity: 0.7; margin: 0; line-height: 1.5;">Acompanhamento de relatÃ³rios orÃ§amentÃ¡rios e fluxo corporativo.</p>

</div>

`;

}



document.getElementById('app-container').innerHTML = `

<div style="max-width: 1000px; margin: 0 auto; padding: 20px;">

<div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 16px; padding: 30px; margin-bottom: 30px; position: relative; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.08); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 30px;">

<div style="flex: 1; min-width: 280px;">

<span style="display: inline-block; background: rgba(228, 40, 126, 0.15); color: var(--primary); padding: 6px 16px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 16px;">

<i class="fa-solid fa-gem"></i> Portal Oficial VonnÃ½ CosmÃ©ticos

</span>

<h2 style="font-size: 26px; color: var(--text-main); margin-bottom: 12px; font-weight: 700;">

OlÃ¡, Equipe! Ã‰ um prazer ter vocÃª aqui. âœ¨

</h2>

<p style="font-size: 14px; color: var(--text-main); opacity: 0.85; line-height: 1.6; margin-bottom: 0;">

Este Ã© o seu hub centralizado de inteligÃªncia operacional. Navegue com agilidade pelas ferramentas de controle, acompanhe os inventÃ¡rios e acesse as planilhas estratÃ©gicas de todas as unidades.

</p>

</div>

<div style="display: flex; flex-direction: column; align-items: center; text-align: center; margin: 0 auto;">

<div style="width: 180px; height: auto; max-height: 200px; border-radius: 12px; overflow: hidden; margin-bottom: 6px; box-shadow: 0 6px 20px rgba(0,0,0,0.2);">

<img src="assets/serafim.jpg" alt="Avatar Serafim" style="width: 100%; height: auto; object-fit: contain; display: block;" onerror="this.onerror=null; this.src='assets/serafim.png';">

</div>

<span style="font-size: 12px; font-weight: bold; color: var(--text-main); letter-spacing: 0.5px;">SERAFIM</span>

<span style="font-size: 11px; color: var(--text-main); opacity: 0.7;">SerÃ¡ fim das perdas</span>

</div>

</div>

${cardsHtml ? `

<div style="margin-bottom: 16px; font-size: 14px; font-weight: bold; color: var(--primary); display: flex; align-items: center; gap: 8px;">

<i class="fa-solid fa-compass"></i> Acesso RÃ¡pido aos Departamentos

</div>

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px;">

${cardsHtml}

</div>

` : ''}

</div>

`;

window.registrarHistoricoVonny('ACESSO', 'Acessou o mÃ³dulo: ' + (titles.inicio || 'InÃ­cio'), 'INICIO');

return;

}



const caminhos = modulePaths[moduleName] || [`modules/${moduleName}.html`];



buscarHtmlComFallback(caminhos)

.then(html => {

document.getElementById('app-container').innerHTML = html;


if (moduleName === 'controladoria-unidades' && typeof window.initControladoriaLojasVonny === 'function') {

window.initControladoriaLojasVonny();

}



if (moduleName === 'administrativo') {

if (typeof window.renderizarPontosSalvamentoVonny === 'function') {

window.renderizarPontosSalvamentoVonny();

}

if (typeof window.renderizarUsuariosVonny === 'function') {

window.renderizarUsuariosVonny();

}

}

window.registrarHistoricoVonny('ACESSO', 'Acessou o mÃ³dulo: ' + (titles[moduleName] || titles[navKey] || moduleName), moduleName.toUpperCase());

})

.catch(() => {

document.getElementById('app-container').innerHTML = `

<div class="section-title"><i class="fa-solid fa-triangle-exclamation"></i> MÃ³dulo em Desenvolvimento</div>

<p style="opacity: 0.8; font-size: 14px;">O conteÃºdo para este departamento estÃ¡ sendo estruturado.</p>

`;

});

}



function abrirAgendaControladoria() {

loadModule('controladoria-agenda');

}



function abrirPainelLojas() {

loadModule('controladoria-unidades');

}



function voltarMenuControladoria() {

loadModule('controladoria');

}



function toggleTheme() {

const html = document.documentElement;

const themeIcon = document.getElementById('themeIcon');

const themeText = document.getElementById('themeText');



if (html.getAttribute('data-theme') === 'dark') {

html.setAttribute('data-theme', 'light');

if (themeIcon) themeIcon.className = 'fa-solid fa-moon';

if (themeText) themeText.innerText = 'Modo Escuro';

} else {

html.setAttribute('data-theme', 'dark');

if (themeIcon) themeIcon.className = 'fa-solid fa-sun';

if (themeText) themeText.innerText = 'Modo Claro';

}

}



async function vnInicializar() {

// Elimina dados de autenticaÃ§Ã£o legados, sem alterar lojas ou histÃ³rico.

try {

['vonny_intranet_usuarios_v1','vn_usuario_logado'].forEach(function(k){localStorage.removeItem(k);});

['vonny_intranet_sessao_v1','vn_sessao_ativa_v1'].forEach(function(k){sessionStorage.removeItem(k);});

} catch(e) { console.error(e); }

var campo = document.getElementById('vnLoginUsuario');

if(campo) { campo.placeholder='E-mail cadastrado'; campo.type='email'; }

window.atualizarInterfaceSessaoVonny();

var db = obterClienteSupabase();

if(!db) { vnErro('vnLoginErro','Supabase nÃ£o carregado. Confira a configuraÃ§Ã£o e a ordem dos scripts.'); return; }

db.auth.onAuthStateChange(function(event, session) {

if (event === 'PASSWORD_RECOVERY') vnRecuperacao = true;

if (event === 'SIGNED_OUT') { vnLimparSessao(); return; }

if (event === 'INITIAL_SESSION' || event === 'PASSWORD_RECOVERY') {

if (!session) return;

setTimeout(async function(){

if (vnSessaoEmRestauracao) return;

vnSessaoEmRestauracao = true;

try { await vnRestaurarSessao(true); }

catch(e) { console.error(e); vnLimparSessao(); vnErro('vnLoginErro','NÃ£o foi possÃ­vel restaurar a sessÃ£o.'); }

finally { vnSessaoEmRestauracao = false; }

},0);

}

});

}

if (document.readyState === 'complete') vnInicializar();

else window.addEventListener('load', vnInicializar, {once:true});



/* #endregion */



/* ==========================================================================

#region 11. MÃ“DULO RECEBIMENTO & VISUALIZADOR DE PLANILHAS

========================================================================== */



window.irParaLojasRecebimento = function() {

var menu = document.getElementById('recebimento-menu');

var lojas = document.getElementById('recebimento-lojas');

var vis = document.getElementById('recebimento-visualizar');

var avarias = document.getElementById('recebimento-avarias');

var breadcrumb = document.getElementById('recebimentoBreadcrumb');

if (menu) menu.style.display = 'none';

if (vis) vis.style.display = 'none';

if (avarias) avarias.style.display = 'none';

if (lojas) lojas.style.display = 'flex';

if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span> &gt; <span>Recebimento de Mercadorias</span>';

};



window.voltarParaMenuRecebimento = function() {

var menu = document.getElementById('recebimento-menu');

var lojas = document.getElementById('recebimento-lojas');

var avarias = document.getElementById('recebimento-avarias');

var vis = document.getElementById('recebimento-visualizar');

if (lojas) lojas.style.display = 'none';

if (avarias) avarias.style.display = 'none';

if (vis) vis.style.display = 'none';

if (menu) menu.style.display = 'block';

var breadcrumb = document.getElementById('recebimentoBreadcrumb');

if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span>';

};



window.voltarParaLojasRecebimento = function() {

if (window._recVisTimer) clearTimeout(window._recVisTimer);

var vis = document.getElementById('recebimento-visualizar');

var iframe = document.getElementById('recVisIframe');

if (iframe) iframe.src = '';

if (vis) vis.style.display = 'none';

window.irParaLojasRecebimento();

};



window.irParaAvariasRecebimento = function() {

var menu = document.getElementById('recebimento-menu');

var avarias = document.getElementById('recebimento-avarias');

var breadcrumb = document.getElementById('recebimentoBreadcrumb');

if (menu) menu.style.display = 'none';

if (avarias) avarias.style.display = 'flex';

if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span> &gt; <span>Avarias / Vencimentos / Furtos</span>';

};



window.filtrarCardsRecebimento = function() {

var v = function(id) { var e = document.getElementById(id); return e ? e.value.toLowerCase().trim() : ''; };

var termo = v('filtroBusca');

var regSel = v('filtroRegional');

var regiaoMacroSel = v('filtroRegiaoMacro');

var gerSel = v('filtroGerente');

var estSel = v('filtroEstado');



var cards = document.getElementsByClassName('loja-item');



for (var i = 0; i < cards.length; i++) {

var card = cards[i];

var textoCard = card.innerText.toLowerCase();

var regional = (card.getAttribute('data-regional') || '').toLowerCase().trim();

var regiaoMacro = (card.getAttribute('data-regiao') || '').toLowerCase().trim();

var gerente = (card.getAttribute('data-gerente') || '').toLowerCase().trim();

var estado = (card.getAttribute('data-estado') || '').toLowerCase().trim();



var matchBusca = (termo === "" || textoCard.indexOf(termo) > -1);

var matchReg = (regSel === "" || regional === regSel);

var matchRegiaoMacro = (regiaoMacroSel === "" || regiaoMacro === regiaoMacroSel);

var matchGer = (gerSel === "" || gerente === gerSel);

var matchEst = (estSel === "" || estado === estSel);



card.style.display = (matchBusca && matchReg && matchRegiaoMacro && matchGer && matchEst) ? "flex" : "none";

}

};



window.limparFiltrosRecebimento = function() {

['filtroBusca', 'filtroRegional', 'filtroRegiaoMacro', 'filtroGerente', 'filtroEstado'].forEach(function(id) {

var e = document.getElementById(id);

if (e) e.value = '';

});

window.filtrarCardsRecebimento();

};



window.abrirRecebimentoLoja = function(btn) {

if (!btn) return;

if (window._recVisTimer) clearTimeout(window._recVisTimer);



var cod = (btn.getAttribute('data-loja') || '').trim();

var nome = btn.getAttribute('data-nome') || cod;

var regional = btn.getAttribute('data-regional') || '';

var uf = btn.getAttribute('data-uf') || '';

var editor = btn.getAttribute('data-editor') || '#';



var elLojas = document.getElementById('recebimento-lojas');

var elVis = document.getElementById('recebimento-visualizar');

var elTitulo = document.getElementById('recVisTitulo');

var elLinkEditor = document.getElementById('recVisLinkEditor');

var elBotaoAbrir = document.getElementById('recVisBotaoAbrir');

var elBreadcrumb = document.getElementById('recebimentoBreadcrumb');

var iframe = document.getElementById('recVisIframe');

var aviso = document.getElementById('recVisAviso');

var loading = document.getElementById('recVisLoading');



if (elLojas) elLojas.style.display = 'none';

if (elVis) elVis.style.display = 'flex';

if (elTitulo) elTitulo.textContent = nome + ' (' + regional + ' | UF: ' + uf + ')';

if (elLinkEditor) elLinkEditor.href = editor;

if (elBotaoAbrir) elBotaoAbrir.href = editor;

if (elBreadcrumb) {

elBreadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span> &gt; <span>' + escaparHtmlEmail(nome) + '</span>';

}



if (aviso) aviso.style.display = 'none';

if (iframe) {

iframe.style.visibility = 'hidden';

iframe.style.display = 'none';

iframe.onload = function() {

if (window._recVisTimer) clearTimeout(window._recVisTimer);

if (loading) loading.style.display = 'none';

iframe.style.visibility = 'visible';

};

iframe.onerror = function() {

if (window._recVisTimer) clearTimeout(window._recVisTimer);

if (loading) loading.style.display = 'none';

iframe.style.display = 'none';

if (aviso) aviso.style.display = 'flex';

};

iframe.src = '';

}

if (loading) loading.style.display = 'flex';



window._recVisTimer = setTimeout(function() {

if (loading && loading.style.display !== 'none') {

loading.style.display = 'none';

if (iframe && iframe.src && iframe.src !== window.location.href) {

iframe.style.visibility = 'visible';

} else if (aviso) {

aviso.style.display = 'flex';

}

}

}, 8000);



buscarHtmlComFallback(['modules/Recebimento/recebimento-links.json', 'modules/recebimento-links.json'])

.then(function(textoJson) {

var mapa = JSON.parse(textoJson);

var pubUrl = (mapa && mapa[cod] ? String(mapa[cod]) : '').trim();

if (pubUrl && iframe) {

iframe.style.display = 'block';

iframe.src = pubUrl;

} else {

if (window._recVisTimer) clearTimeout(window._recVisTimer);

if (loading) loading.style.display = 'none';

if (aviso) aviso.style.display = 'flex';

}

})

.catch(function(err) {

console.error('Erro ao carregar recebimento-links.json:', err);

if (window._recVisTimer) clearTimeout(window._recVisTimer);

if (loading) loading.style.display = 'none';

if (aviso) aviso.style.display = 'flex';

});



window.registrarHistoricoVonny('ACESSO', 'Abriu planilha de recebimento da loja ' + nome + ' (' + cod + ').', cod);

};



window.abrirModalRecebimento = function(nomeLoja, regional, uf, urlPlanilha) {

var elNome = document.getElementById('modalLojaNome');

var elDet = document.getElementById('modalLojaDetalhes');

var elLink = document.getElementById('modalLinkPlanilha');

var elModal = document.getElementById('modalRecebimento');

if (elNome) elNome.innerText = nomeLoja;

if (elDet) elDet.innerText = regional + ' | UF: ' + uf;

if (elLink) elLink.href = urlPlanilha;

if (elModal) elModal.style.display = 'flex';

};



window.fecharModalRecebimento = function() {

var elModal = document.getElementById('modalRecebimento');

if (elModal) elModal.style.display = 'none';

};



/* #endregion */



/* ==========================================================================

#region 12. MÃ“DULO CONTROLADORIA â€” UNIDADES, CRUD E FILTROS DINÃ‚MICOS

========================================================================== */



window.initControladoriaLojasVonny = function() {

var W = window;

var $ = function(id) { return document.getElementById(id); };

var STORAGE_LOJAS = window._VN_LOJAS_CUSTOM_KEY || 'vonny_controladoria_lojas_v7';



function salvarLojas(lista) {

try {

localStorage.setItem(STORAGE_LOJAS, JSON.stringify(Array.isArray(lista) ? lista : []));

} catch (e) {

console.error('Erro ao salvar lista de lojas:', e);

}

}



function formatarRegionalComResponsavel(regTexto, nomeLoja) {

var lojaUpper = String(nomeLoja || '').toUpperCase();

var regLower = String(regTexto || '').toLowerCase();



if (lojaUpper.indexOf('SALVADOR') !== -1 || regLower.indexOf('3') !== -1 || regLower.indexOf('joÃ£o') !== -1 || regLower.indexOf('joao') !== -1) {

return 'Regional 3 - JoÃ£o';

}

if (regLower.indexOf('2') !== -1 || regLower.indexOf('wagner') !== -1 || regLower.indexOf('anderson') !== -1) {

return 'Regional 2 - Wagner';

}

return 'Regional 1 - Luciana';

}



function obterResponsavelRegional(regCompleta) {

if (regCompleta.indexOf('Regional 3') !== -1) return 'JoÃ£o';

if (regCompleta.indexOf('Regional 2') !== -1) return 'Wagner';

return 'Luciana';

}



function obterGerenteProduto(regCompleta) {

if (regCompleta.indexOf('Regional 1') !== -1) return 'Anderson';

if (regCompleta.indexOf('Regional 2') !== -1) return 'Clodes';

return 'â€”';

}



function parseDataBR(str) {

var m = (str || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

if (!m) return { ano: '', mes: '', num: 0, dateObj: null };

var ano = m[3], mes = m[2], dia = m[1];

return {

ano: ano,

mes: mes,

num: parseInt(ano + mes, 10),

dateObj: new Date(parseInt(ano, 10), parseInt(mes, 10) - 1, parseInt(dia, 10))

};

}



function processarStatusInauguracaoAutomatico(lista) {

var hoje = new Date();

hoje.setHours(0, 0, 0, 0);



return lista.map(function(loja) {

var stUpper = (loja.status || 'ATIVO').toUpperCase().trim();

if (stUpper === 'A INAUGURAR' && loja.inauguracao) {

var p = parseDataBR(loja.inauguracao);

if (p.dateObj && p.dateObj <= hoje) {

loja.status = 'ATIVO';

}

}

return loja;

});

}



function obterLojas() {

var padrao37 = [

{ uid: "l_b001", codigo: "B001", nome: "ARICANDUVA", numero: "01", inauguracao: "30/10/2019", reinauguracao: "", encerramento: "", loja: "B001-ARICANDUVA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "03490-000", regiao: "SUDESTE", referencia: "VILA CALIFÃ“RNIA" },

{ uid: "l_b002", codigo: "B002", nome: "SÃƒO JOSÃ‰ DOS CAMPOS", numero: "02", inauguracao: "30/07/2020", reinauguracao: "", encerramento: "", loja: "B002-SÃƒO JOSÃ‰ DOS CAMPOS", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "12237-823", regiao: "SUDESTE", referencia: "PALMEIRAS DE SÃƒO JOSÃ‰" },

{ uid: "l_b003", codigo: "B003", nome: "OSASCO", numero: "03", inauguracao: "01/09/2021", reinauguracao: "", encerramento: "01/03/2025", loja: "B003-OSASCO", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "06013-003", regiao: "SUDESTE", referencia: "CENTRO" },

{ uid: "l_b004e", codigo: "B004E", nome: "SANTO AMARO", numero: "4E", inauguracao: "28/09/2021", reinauguracao: "", encerramento: "17/04/2023", loja: "B004E-SANTO AMARO", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "SANTO AMARO" },

{ uid: "l_b004", codigo: "B004", nome: "RAGUEB CHOHFI", numero: "04", inauguracao: "12/07/2023", reinauguracao: "", encerramento: "30/04/2024", loja: "B004-RAGUEB CHOHFI", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "PARQUE BOA ESPERANÃ‡A" },

{ uid: "l_b005e", codigo: "B005E", nome: "GUARULHOS", numero: "5E", inauguracao: "20/10/2021", reinauguracao: "02/05/2023", encerramento: "05/08/2023", loja: "B005E-GUARULHOS", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "CENTRO" },

{ uid: "l_b006", codigo: "B006", nome: "SÃƒO BERNARDO DO CAMPO", numero: "06", inauguracao: "30/11/2021", reinauguracao: "", encerramento: "", loja: "B006-SÃƒO BERNARDO DO CAMPO", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "09710-000", regiao: "SUDESTE", referencia: "CENTRO" },

{ uid: "l_b007", codigo: "B007", nome: "PINHEIROS", numero: "07", inauguracao: "02/05/2022", reinauguracao: "", encerramento: "", loja: "B007-PINHEIROS", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "05405-250", regiao: "SUDESTE", referencia: "PINHEIROS" },

{ uid: "l_b008", codigo: "B008", nome: "CARAPICUÃBA", numero: "08", inauguracao: "16/02/2022", reinauguracao: "", encerramento: "", loja: "B008-CARAPICUÃBA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "06311-000", regiao: "SUDESTE", referencia: "CENTRO" },

{ uid: "l_b009", codigo: "B009", nome: "TATUAPÃ‰", numero: "09", inauguracao: "23/03/2022", reinauguracao: "", encerramento: "", loja: "B009-TATUAPÃ‰", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "03307-005", regiao: "SUDESTE", referencia: "TATUAPÃ‰" },

{ uid: "l_b010", codigo: "B010", nome: "BRÃS", numero: "10", inauguracao: "25/10/2022", reinauguracao: "", encerramento: "", loja: "B010-BRÃS", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "03001-000", regiao: "SUDESTE", referencia: "BRAS" },

{ uid: "l_b011", codigo: "B011", nome: "SÃƒO MIGUEL", numero: "11", inauguracao: "22/11/2022", reinauguracao: "", encerramento: "", loja: "B011-SÃƒO MIGUEL", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "08010-090", regiao: "SUDESTE", referencia: "SAO MIGUEL PAULISTA" },

{ uid: "l_b012", codigo: "B012", nome: "BRÃS II", numero: "12", inauguracao: "25/04/2023", reinauguracao: "", encerramento: "", loja: "B012-BRÃS II", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "03012-020", regiao: "SUDESTE", referencia: "BRAS" },

{ uid: "l_b013", codigo: "B013", nome: "FLORIANOPOLIS", numero: "13", inauguracao: "21/11/2023", reinauguracao: "", encerramento: "", loja: "B013-FLORIANOPOLIS", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88010-010", regiao: "SUL", referencia: "CENTRO" },

{ uid: "l_b014", codigo: "B014", nome: "BLUMENAU", numero: "14", inauguracao: "23/11/2023", reinauguracao: "", encerramento: "01/03/2025", loja: "B014-BLUMENAU", status: "ENCERRADA", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "89010-003", regiao: "SUL", referencia: "CENTRO" },

{ uid: "l_b015", codigo: "B015", nome: "PORTO ALEGRE", numero: "15", inauguracao: "30/11/2023", reinauguracao: "", encerramento: "", loja: "B015-PORTO ALEGRE", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-011", regiao: "SUL", referencia: "CENTRO HISTORICO" },

{ uid: "l_b016", codigo: "B016", nome: "BALNEÃRIO CAMBORIÃš", numero: "16", inauguracao: "03/01/2024", reinauguracao: "", encerramento: "", loja: "B016-BALNEÃRIO CAMBORIÃš", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88330-053", regiao: "SUL", referencia: "CENTRO" },

{ uid: "l_b017", codigo: "B017", nome: "SAO LEOPOLDO", numero: "17", inauguracao: "12/03/2024", reinauguracao: "", encerramento: "", loja: "B017-SAO LEOPOLDO", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "93020-190", regiao: "SUL", referencia: "CENTRO" },

{ uid: "l_b018", codigo: "B018", nome: "SÃƒO BERNARDO DO CAMPO 2", numero: "18", inauguracao: "03/09/2024", reinauguracao: "", encerramento: "", loja: "B018-SÃƒO BERNARDO DO CAMPO 2", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "09710-012", regiao: "SUDESTE", referencia: "CENTRO" },

{ uid: "l_b019", codigo: "B019", nome: "GOIANIA", numero: "19", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B019-GOIANIA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "GOIAS", estado2: "GO", cep: "74505-010", regiao: "CENTRO-OESTE", referencia: "SET CAMPINAS" },

{ uid: "l_b020", codigo: "B020", nome: "PORTO ALEGRE 2", numero: "20", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B020-PORTO ALEGRE 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-002", regiao: "SUL", referencia: "CENTRO HISTORICO" },

{ uid: "l_b021", codigo: "B021", nome: "PORTO ALEGRE 3", numero: "21", inauguracao: "25/03/2025", reinauguracao: "", encerramento: "", loja: "B021-PORTO ALEGRE 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-015", regiao: "SUL", referencia: "CENTRO HISTORICO" },

{ uid: "l_b022", codigo: "B022", nome: "CURITIBA", numero: "22", inauguracao: "04/02/2025", reinauguracao: "", encerramento: "", loja: "B022-CURITIBA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÃ", estado2: "PR", cep: "80020-080", regiao: "SUL", referencia: "CENTRO" },

{ uid: "l_b023", codigo: "B023", nome: "PORTO ALEGRE 4", numero: "23", inauguracao: "22/07/2025", reinauguracao: "", encerramento: "", loja: "B023-PORTO ALEGRE 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-001", regiao: "SUL", referencia: "CENTRO HISTORICO" },

{ uid: "l_b024", codigo: "B024", nome: "FORTALEZA", numero: "24", inauguracao: "08/10/2025", reinauguracao: "", encerramento: "", loja: "B024-FORTALEZA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÃ", estado2: "CE", cep: "60176-065", regiao: "NORDESTE", referencia: "PAPICU" },

{ uid: "l_b025", codigo: "B025", nome: "SALVADOR", numero: "25", inauguracao: "04/03/2026", reinauguracao: "", encerramento: "", loja: "B025-SALVADOR", status: "ATIVO", regional: "Regional 3 - JoÃ£o", estado: "BAHIA", estado2: "BA", cep: "41820-021", regiao: "NORDESTE", referencia: "CAMINHO DAS ARVORES" },

{ uid: "l_b026", codigo: "B026", nome: "SALVADOR 2", numero: "26", inauguracao: "16/12/2025", reinauguracao: "", encerramento: "", loja: "B026-SALVADOR 2", status: "ATIVO", regional: "Regional 3 - JoÃ£o", estado: "BAHIA", estado2: "BA", cep: "41505-220", regiao: "NORDESTE", referencia: "CASSANGE" },

{ uid: "l_b027", codigo: "B027", nome: "OLINDA", numero: "27", inauguracao: "28/04/2026", reinauguracao: "", encerramento: "", loja: "B027-OLINDA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "53130-645", regiao: "NORDESTE", referencia: "CASA CAIADA" },

{ uid: "l_b028", codigo: "B028", nome: "MARINGA", numero: "28", inauguracao: "28/10/2025", reinauguracao: "", encerramento: "", loja: "B028-MARINGA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÃ", estado2: "PR", cep: "87013-120", regiao: "SUL", referencia: "ZONA 01" },

{ uid: "l_b029", codigo: "B029", nome: "NATAL", numero: "29", inauguracao: "05/05/2026", reinauguracao: "", encerramento: "", loja: "B029-NATAL", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO NORTE", estado2: "RN", cep: "59015-900", regiao: "NORDESTE", referencia: "TIROL" },

{ uid: "l_b030", codigo: "B030", nome: "AV PAULISTA", numero: "30", inauguracao: "18/06/2026", reinauguracao: "", encerramento: "", loja: "B030-AV PAULISTA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃƒO PAULO", estado2: "SP", cep: "01311-200", regiao: "SUDESTE", referencia: "AV. PAULISTA" },

{ uid: "l_b031", codigo: "B031", nome: "FORTALEZA 2", numero: "31", inauguracao: "11/06/2026", reinauguracao: "", encerramento: "", loja: "B031-FORTALEZA 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÃ", estado2: "CE", cep: "60025-100", regiao: "NORDESTE", referencia: "CENTRO" },

{ uid: "l_b032", codigo: "B032", nome: "SALVADOR 3", numero: "32", inauguracao: "25/09/2026", reinauguracao: "", encerramento: "", loja: "B032-SALVADOR 3", status: "ATIVO", regional: "Regional 3 - JoÃ£o", estado: "BAHIA", estado2: "BA", cep: "40140-400", regiao: "NORDESTE", referencia: "SHOPPING BARRA" },

{ uid: "l_b033", codigo: "B033", nome: "RECIFE", numero: "33", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B033-RECIFE", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "50110-000", regiao: "NORDESTE", referencia: "SHOPPING TACARUNA" },

{ uid: "l_b034", codigo: "B034", nome: "SALVADOR 4", numero: "34", inauguracao: "15/10/2026", reinauguracao: "", encerramento: "", loja: "B034-SALVADOR 4", status: "ATIVO", regional: "Regional 3 - JoÃ£o", estado: "BAHIA", estado2: "BA", cep: "40285-600", regiao: "NORDESTE", referencia: "BONOCÃ”" },

{ uid: "l_b035", codigo: "B035", nome: "FORTALEZA 3", numero: "35", inauguracao: "29/10/2026", reinauguracao: "", encerramento: "", loja: "B035-FORTALEZA 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÃ", estado2: "CE", cep: "60355-512", regiao: "NORDESTE", referencia: "RIO MAR KENNEDY" },

{ uid: "l_b036", codigo: "B036", nome: "FORTALEZA 4", numero: "36", inauguracao: "11/11/2026", reinauguracao: "", encerramento: "", loja: "B036-FORTALEZA 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÃ", estado2: "CE", cep: "60020-030", regiao: "NORDESTE", referencia: "CENTRO II" },

{ uid: "l_b037", codigo: "B037", nome: "FORTALEZA 5", numero: "37", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B037-FORTALEZA 5", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "CEARÃ", estado2: "CE", cep: "60740-020", regiao: "NORDESTE", referencia: "PARANGABA" }

];



try {

var raw = localStorage.getItem(STORAGE_LOJAS);

if (raw) {

var parsed = JSON.parse(raw);

if (Array.isArray(parsed) && parsed.length > 0) {

var processadas = parsed.map(function(item) {

var regFormatada = formatarRegionalComResponsavel(item.regional, item.nome);

item.regional = regFormatada;

item.gerente = obterResponsavelRegional(regFormatada);

item.gerenteProduto = obterGerenteProduto(regFormatada);

return item;

});

return processarStatusInauguracaoAutomatico(processadas);

}

}

} catch (e) {}



var padraoProc = padrao37.map(function(item) {

item.gerente = obterResponsavelRegional(item.regional);

item.gerenteProduto = obterGerenteProduto(item.regional);

return item;

});

var finalPadrao = processarStatusInauguracaoAutomatico(padraoProc);

salvarLojas(finalPadrao);

return finalPadrao;

}



W.atualizarGerenteProdutoNoModal = function() {

var selReg = $('vnNovaLojaRegional');

var campoGp = $('vnNovaLojaGerenteProd');

if (selReg && campoGp) {

campoGp.value = obterGerenteProduto(selReg.value);

}

};



function garantirInterfaceFiltrosEModais() {

var selRegional = $('filtroRegional');

if (selRegional) {

var valorAtual = selRegional.value;

selRegional.innerHTML =

'<option value="">Todas as Regionais</option>' +

'<option value="Regional 1 - Luciana">Regional 1 - Luciana</option>' +

'<option value="Regional 2 - Wagner">Regional 2 - Wagner</option>' +

'<option value="Regional 3 - JoÃ£o">Regional 3 - JoÃ£o</option>';

selRegional.value = valorAtual;

}



var containerFiltros = selRegional ? selRegional.closest('div') : null;

if (containerFiltros && !$('filtroGerenteProduto')) {

var divGp = document.createElement('div');

divGp.style.cssText = 'display:flex;flex-direction:column;gap:4px;';

divGp.innerHTML =

'<label style="font-size:11px;font-weight:600;opacity:0.8;">Gerente de Produto</label>' +

'<select id="filtroGerenteProduto" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +

'<option value="">Todos os Gerentes</option>' +

'<option value="anderson">Anderson</option>' +

'<option value="clodes">Clodes</option>' +

'</select>';

containerFiltros.parentNode.insertBefore(divGp, containerFiltros.nextSibling);

}



var topoAcoes = document.querySelector('.section-title') || document.querySelector('#app-container');

if (topoAcoes && !$('vnBtnIncluirLojaNova')) {

var barraBtn = document.createElement('div');

barraBtn.style.cssText = 'margin: 12px 0; display:flex; gap:10px; flex-wrap:wrap;';

barraBtn.innerHTML =

'<button type="button" id="vnBtnIncluirLojaNova" onclick="window.abrirModalIncluirLojaVonny()" style="padding:9px 16px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;font-size:13px;display:flex;align-items:center;gap:6px;">' +

'<i class="fa-solid fa-plus"></i> Incluir Nova Unidade' +

'</button>';

topoAcoes.parentNode.insertBefore(barraBtn, topoAcoes.nextSibling);

}



if ($('vnModalNovaLojaOverlay')) {

$('vnModalNovaLojaOverlay').remove();

}



var modalDiv = document.createElement('div');

modalDiv.id = 'vnModalNovaLojaOverlay';

modalDiv.style.cssText = 'display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.65);z-index:9999;align-items:center;justify-content:center;padding:15px;';

modalDiv.innerHTML =

'<div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;width:100%;max-width:680px;padding:24px;box-shadow:0 10px 30px rgba(0,0,0,0.4);max-height:92vh;overflow-y:auto;">' +

'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;border-bottom:1px solid var(--border-color);padding-bottom:12px;">' +

'<h3 id="vnModalLojaTitulo" style="margin:0;font-size:18px;color:var(--primary);"><i class="fa-solid fa-store"></i> Incluir Nova Unidade</h3>' +

'<button type="button" onclick="window.fecharModalIncluirLojaVonny()" style="background:none;border:none;font-size:18px;cursor:pointer;color:inherit;"><i class="fa-solid fa-xmark"></i></button>' +

'</div>' +

'<form id="vnFormIncluirLoja" onsubmit="window.salvarNovaLojaVonny(event)" style="display:flex;flex-direction:column;gap:12px;">' +

'<input type="hidden" id="vnNovaLojaUid">' +

'<div style="display:grid;grid-template-columns:1fr 1fr 2fr;gap:10px;">' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">CÃ³digo *</label>' +

'<input type="text" id="vnNovaLojaCod" placeholder="Ex: B038" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">NÃºmero *</label>' +

'<input type="text" id="vnNovaLojaNum" placeholder="Ex: 38" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Nome da Unidade *</label>' +

'<input type="text" id="vnNovaLojaNome" placeholder="Ex: FORTALEZA 6" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'</div>' +

'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Status</label>' +

'<select id="vnNovaLojaStatus" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'<option value="ATIVO">ATIVO</option>' +

'<option value="A INAUGURAR">A INAUGURAR</option>' +

'<option value="ENCERRADA">ENCERRADA</option>' +

'</select>' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Regional / ResponsÃ¡vel</label>' +

'<select id="vnNovaLojaRegional" onchange="window.atualizarGerenteProdutoNoModal()" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'<option value="Regional 1 - Luciana">Regional 1 - Luciana</option>' +

'<option value="Regional 2 - Wagner">Regional 2 - Wagner</option>' +

'<option value="Regional 3 - JoÃ£o">Regional 3 - JoÃ£o</option>' +

'</select>' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Gerente de Produto</label>' +

'<input type="text" id="vnNovaLojaGerenteProd" readonly style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:rgba(255,255,255,0.05);color:var(--primary);font-weight:600;">' +

'</div>' +

'</div>' +

'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Data InauguraÃ§Ã£o</label>' +

'<input type="text" id="vnNovaLojaInaug" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Data ReinauguraÃ§Ã£o</label>' +

'<input type="text" id="vnNovaLojaReinaug" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Data Encerramento</label>' +

'<input type="text" id="vnNovaLojaEnc" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'</div>' +

'<div style="display:grid;grid-template-columns:2fr 1fr 1.5fr;gap:10px;">' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Estado (Nome Completo)</label>' +

'<input type="text" id="vnNovaLojaEstado" placeholder="Ex: CEARÃ" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">Sigla (UF)</label>' +

'<input type="text" id="vnNovaLojaUF" placeholder="Ex: CE" maxlength="2" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">RegiÃ£o Macro</label>' +

'<select id="vnNovaLojaRegiao" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'<option value="">Selecione...</option>' +

'<option value="NORTE">NORTE</option>' +

'<option value="NORDESTE">NORDESTE</option>' +

'<option value="CENTRO-OESTE">CENTRO-OESTE</option>' +

'<option value="SUDESTE">SUDESTE</option>' +

'<option value="SUL">SUL</option>' +

'</select>' +

'</div>' +

'</div>' +

'<div style="display:grid;grid-template-columns:1fr 2fr;gap:10px;">' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">CEP</label>' +

'<input type="text" id="vnNovaLojaCep" placeholder="00000-000" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:12px;font-weight:600;">ReferÃªncia / Bairro</label>' +

'<input type="text" id="vnNovaLojaRef" placeholder="Ex: CENTRO / SHOPPING" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +

'</div>' +

'</div>' +

'<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);">' +

'<button type="button" onclick="window.fecharModalIncluirLojaVonny()" style="padding:8px 16px;background:none;border:1px solid var(--border-color);border-radius:6px;cursor:pointer;color:inherit;">Cancelar</button>' +

'<button type="submit" style="padding:8px 20px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;"><i class="fa-solid fa-check"></i> Salvar Unidade</button>' +

'</div>' +

'</form>' +

'</div>';

document.body.appendChild(modalDiv);



if (!$('vnBarraFiltroInauguracao')) {

var refContainer = selRegional ? selRegional.closest('div').parentNode : null;

if (refContainer) {

var divDatas = document.createElement('div');

divDatas.id = 'vnBarraFiltroInauguracao';

divDatas.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);width:100%;';

divDatas.innerHTML =

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:11px;font-weight:600;opacity:0.8;">Tipo de Data</label>' +

'<select id="filtroTipoData" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +

'<option value="inauguracao">Data de InauguraÃ§Ã£o</option>' +

'<option value="encerramento">Data de Encerramento</option>' +

'</select>' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:11px;font-weight:600;opacity:0.8;">Modo de PerÃ­odo</label>' +

'<select id="filtroModoPeriodo" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +

'<option value="exato">Apenas no mÃªs/ano selecionado</option>' +

'<option value="ate">Desde o comeÃ§o atÃ© este perÃ­odo</option>' +

'</select>' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:11px;font-weight:600;opacity:0.8;">MÃªs</label>' +

'<select id="filtroMes" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +

'<option value="">Todos os Meses</option>' +

'<option value="01">Janeiro</option>' +

'<option value="02">Fevereiro</option>' +

'<option value="03">MarÃ§o</option>' +

'<option value="04">Abril</option>' +

'<option value="05">Maio</option>' +

'<option value="06">Junho</option>' +

'<option value="07">Julho</option>' +

'<option value="08">Agosto</option>' +

'<option value="09">Setembro</option>' +

'<option value="10">Outubro</option>' +

'<option value="11">Novembro</option>' +

'<option value="12">Dezembro</option>' +

'</select>' +

'</div>' +

'<div style="display:flex;flex-direction:column;gap:4px;">' +

'<label style="font-size:11px;font-weight:600;opacity:0.8;">Ano</label>' +

'<select id="filtroAno" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +

'<option value="">Todos os Anos</option>' +

'<option value="2019">2019</option>' +

'<option value="2020">2020</option>' +

'<option value="2021">2021</option>' +

'<option value="2022">2022</option>' +

'<option value="2023">2023</option>' +

'<option value="2024">2024</option>' +

'<option value="2025">2025</option>' +

'<option value="2026">2026</option>' +

'<option value="2030">2030</option>' +

'</select>' +

'</div>' +

'<div id="vnResumoPeriodoInfo" style="font-size:12px;opacity:0.8;padding-bottom:8px;"></div>';



refContainer.appendChild(divDatas);

}

}



document.querySelectorAll('#app-container button').forEach(function(btn) {

if ((btn.textContent || '').toLowerCase().indexOf('limpar filtro') !== -1) {

btn.onclick = function(e) {

if (e) e.preventDefault();

W.limparFiltrosLojasVonny();

};

}

});

}



W.abrirModalIncluirLojaVonny = function() {

var overlay = $('vnModalNovaLojaOverlay');

var titulo = $('vnModalLojaTitulo');

if (titulo) titulo.innerHTML = '<i class="fa-solid fa-plus"></i> Incluir Nova Unidade';

if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = '';

if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = '';

if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = '';

if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = '';

if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = 'ATIVO';

if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = 'Regional 1 - Luciana';

if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = '';

if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = '';

if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = '';

if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = '';

if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = '';

if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = '';

if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = '';

if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = '';

W.atualizarGerenteProdutoNoModal();

if (overlay) overlay.style.display = 'flex';

};



W.fecharModalIncluirLojaVonny = function() {

var overlay = $('vnModalNovaLojaOverlay');

if (overlay) overlay.style.display = 'none';

};



W.salvarNovaLojaVonny = function(e) {

if (e) e.preventDefault();

var uidEdicao = ($('vnNovaLojaUid') || { value: '' }).value.trim();

var codigo = ($('vnNovaLojaCod') || { value: '' }).value.trim().toUpperCase();

var numero = ($('vnNovaLojaNum') || { value: '' }).value.trim();

var nome = ($('vnNovaLojaNome') || { value: '' }).value.trim().toUpperCase();

var status = ($('vnNovaLojaStatus') || { value: 'ATIVO' }).value.toUpperCase();

var regional = ($('vnNovaLojaRegional') || { value: 'Regional 1 - Luciana' }).value;

var inauguracao = ($('vnNovaLojaInaug') || { value: '' }).value.trim();

var reinauguracao = ($('vnNovaLojaReinaug') || { value: '' }).value.trim();

var encerramento = ($('vnNovaLojaEnc') || { value: '' }).value.trim();

var estado = ($('vnNovaLojaEstado') || { value: '' }).value.trim().toUpperCase();

var uf = ($('vnNovaLojaUF') || { value: '' }).value.trim().toUpperCase();

var regiao = ($('vnNovaLojaRegiao') || { value: '' }).value.trim().toUpperCase();

var cep = ($('vnNovaLojaCep') || { value: '' }).value.trim();

var referencia = ($('vnNovaLojaRef') || { value: '' }).value.trim().toUpperCase();



if (!codigo || !nome || !numero) {

alert('Preencha os campos obrigatÃ³rios (CÃ³digo, NÃºmero e Nome).');

return;

}



var lojas = obterLojas();

var regFormatada = formatarRegionalComResponsavel(regional, nome);

var gerenteResp = obterResponsavelRegional(regFormatada);

var gerenteProd = obterGerenteProduto(regFormatada);



if (uidEdicao) {

var idx = lojas.findIndex(function(l) { return l.uid === uidEdicao; });

if (idx !== -1) {

lojas[idx].codigo = codigo;

lojas[idx].numero = numero;

lojas[idx].nome = nome;

lojas[idx].status = status;

lojas[idx].regional = regFormatada;

lojas[idx].gerente = gerenteResp;

lojas[idx].gerenteProduto = gerenteProd;

lojas[idx].inauguracao = inauguracao;

lojas[idx].reinauguracao = reinauguracao;

lojas[idx].encerramento = encerramento;

lojas[idx].estado = estado || uf;

lojas[idx].estado2 = uf;

lojas[idx].regiao = regiao;

lojas[idx].cep = cep;

lojas[idx].referencia = referencia;

lojas[idx].loja = codigo + '-' + nome;

}

} else {

var novaLoja = {

uid: 'l_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),

codigo: codigo,

numero: numero,

nome: nome,

status: status,

regional: regFormatada,

gerente: gerenteResp,

gerenteProduto: gerenteProd,

inauguracao: inauguracao,

reinauguracao: reinauguracao,

encerramento: encerramento,

estado: estado || uf,

estado2: uf,

regiao: regiao,

cep: cep,

referencia: referencia,

loja: codigo + '-' + nome

};

lojas.push(novaLoja);

}



var processadas = processarStatusInauguracaoAutomatico(lojas);

salvarLojas(processadas);

renderizarTabelaLojas(processadas);

W.filtrarLojasVonny();

W.fecharModalIncluirLojaVonny();

alert('Unidade salva com sucesso!');

};



W.abrirModalEditarLoja = function(uid) {

var lojas = obterLojas();

var alvo = lojas.find(function(l) { return l.uid === uid; });

if (!alvo) return;



var overlay = $('vnModalNovaLojaOverlay');

var titulo = $('vnModalLojaTitulo');

if (titulo) titulo.innerHTML = '<i class="fa-solid fa-pen"></i> Editar Unidade: ' + alvo.nome;

if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = alvo.uid;

if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = alvo.codigo || '';

if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = alvo.numero || '';

if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = alvo.nome || '';

if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = (alvo.status || 'ATIVO').toUpperCase();

if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = alvo.regional || 'Regional 1 - Luciana';

if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = alvo.inauguracao || '';

if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = alvo.reinauguracao || '';

if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = alvo.encerramento || '';

if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = alvo.estado || '';

if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = alvo.estado2 || '';

if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = alvo.regiao || '';

if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = alvo.cep || '';

if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = alvo.referencia || '';

W.atualizarGerenteProdutoNoModal();

if (overlay) overlay.style.display = 'flex';

};



W.excluirLojaVonny = function(uid) {

if (!confirm('Tem certeza que deseja excluir esta unidade?')) return;

var lojas = obterLojas();

var filtradas = lojas.filter(function(l) { return l.uid !== uid; });

salvarLojas(filtradas);

renderizarTabelaLojas(filtradas);

W.filtrarLojasVonny();

};



function renderizarTabelaLojas(lista) {

var tbody = document.querySelector('#tabelaLojasVonny tbody');

var theadTr = document.querySelector('#tabelaLojasVonny thead tr');


if (theadTr) {

// Limpa o cabeÃ§alho antigo para recriar na ordem correta exata

theadTr.innerHTML =

'<th>No LOJA</th>' +

'<th>LOCAL</th>' +

'<th>NÃºmero</th>' +

'<th>InauguraÃ§Ã£o</th>' +

'<th>ReinauguraÃ§Ã£o</th>' +

'<th>Data Encerramento</th>' +

'<th>LOJA</th>' +

'<th>STATUS</th>' +

'<th>N REGIONAL</th>' +

'<th class="th-gerente-produto">Gerente Produto</th>' +

'<th class="uf">ESTADO</th>' +

'<th>CEP</th>' +

'<th>RegiÃ£o</th>' +

'<th>ReferÃªncia</th>' +

'<th>AÃ§Ãµes</th>';

}



if (!tbody) return;



tbody.innerHTML = lista.map(function(loja, idx) {

var stUpper = (loja.status || 'ATIVO').toUpperCase().trim();

var badgeClass = stUpper === 'ENCERRADA' ? 'enc' : (stUpper === 'A INAUGURAR' ? 'ina' : 'ok');

var uid = loja.uid || ('loja_' + idx);

var uidArg = escaparAtributoJs(uid);



var regCompleta = formatarRegionalComResponsavel(loja.regional, loja.nome);

var gerenteProd = obterGerenteProduto(regCompleta);

var pInaug = parseDataBR(loja.inauguracao);

var pEnc = parseDataBR(loja.encerramento);



return '<tr data-uid="' + escaparHtmlEmail(uid) + '" ' +

'data-status="' + escaparHtmlEmail(stUpper) + '" ' +

'data-regiao="' + escaparHtmlEmail(loja.regiao || '') + '" ' +

'data-regional="' + escaparHtmlEmail(regCompleta) + '" ' +

'data-gerente-produto="' + escaparHtmlEmail(gerenteProd.toLowerCase()) + '" ' +

'data-estado="' + escaparHtmlEmail(loja.estado || '') + '" ' +

'data-estado2="' + escaparHtmlEmail(loja.estado2 || '') + '" ' +

'data-inaug-ano="' + pInaug.ano + '" ' +

'data-inaug-mes="' + pInaug.mes + '" ' +

'data-inaug-num="' + pInaug.num + '" ' +

'data-enc-ano="' + pEnc.ano + '" ' +

'data-enc-mes="' + pEnc.mes + '" ' +

'data-enc-num="' + pEnc.num + '">' +

'<td class="cod">' + escaparHtmlEmail(loja.codigo || 'â€”') + '</td>' +

'<td class="nome">' + escaparHtmlEmail(loja.nome || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.numero || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.inauguracao || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.reinauguracao || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.encerramento || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.loja || (loja.codigo + '-' + loja.nome)) + '</td>' +

'<td><span class="vb ' + badgeClass + '">' + escaparHtmlEmail(stUpper) + '</span></td>' +

'<td class="dim" style="font-weight:600;">' + escaparHtmlEmail(regCompleta) + '</td>' +

'<td class="dim" style="font-weight:600;color:var(--primary);">' + escaparHtmlEmail(gerenteProd) + '</td>' +

'<td class="uf">' + escaparHtmlEmail(loja.estado || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.cep || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.regiao || 'â€”') + '</td>' +

'<td class="dim">' + escaparHtmlEmail(loja.referencia || 'â€”') + '</td>' +

'<td style="white-space:nowrap;">' +

'<button type="button" class="vn-btn-acao-row" onclick="abrirModalEditarLoja(' + uidArg + ')"><i class="fa-solid fa-pen"></i> Editar</button> ' +

'<button type="button" class="vn-btn-excluir-row" onclick="excluirLojaVonny(' + uidArg + ')"><i class="fa-solid fa-trash"></i> Excluir</button>' +

'</td>' +

'</tr>';

}).join('');

}



W.obterLojasControladoriaVonny = obterLojas;

W.aplicarListaLojasControladoriaVonny = function(novaLista) {

var processadas = processarStatusInauguracaoAutomatico(novaLista);

salvarLojas(processadas);

renderizarTabelaLojas(processadas);

W.filtrarLojasVonny();

};



W.filtrarLojasVonny = function() {

var getVal = function(id) {

var el = $(id);

return el ? el.value.toLowerCase().trim() : '';

};



var t = getVal('filtroBusca');

var s = getVal('filtroStatus');

var r = getVal('filtroRegional');

var gp = getVal('filtroGerenteProduto');

var u = getVal('filtroEstado');

var rm = getVal('filtroRegiao');



var tipoData = getVal('filtroTipoData') || 'inauguracao';

var modoPeriodo = getVal('filtroModoPeriodo') || 'exato';

var mesSel = getVal('filtroMes');

var anoSel = getVal('filtroAno');



var resumoInfo = $('vnResumoPeriodoInfo');

if (resumoInfo) {

if (anoSel || mesSel) {

resumoInfo.textContent = (modoPeriodo === 'ate')

? 'Exibindo todas as unidades acumuladas atÃ© o perÃ­odo selecionado.'

: 'Exibindo apenas unidades com data exatamente no perÃ­odo selecionado.';

} else {

resumoInfo.textContent = '';

}

}



var n = 0, qtdAtivo = 0, qtdEnc = 0, qtdIna = 0;

var todasLinhas = document.querySelectorAll('#tabelaLojasVonny tbody tr');

var totalBase = todasLinhas.length;



todasLinhas.forEach(function(tr) {

var textoTr = tr.innerText.toLowerCase();

var a = function(k) { return (tr.getAttribute(k) || '').toLowerCase().trim(); };



var st = a('data-status');

var regional = a('data-regional');

var gerenteProduto = a('data-gerente-produto');

var regiao = a('data-regiao');

var estado = a('data-estado');

var estado2 = a('data-estado2');



var anoLinha = (tipoData === 'encerramento') ? a('data-enc-ano') : a('data-inaug-ano');

var mesLinha = (tipoData === 'encerramento') ? a('data-enc-mes') : a('data-inaug-mes');

var numLinha = parseInt((tipoData === 'encerramento') ? a('data-enc-num') : a('data-inaug-num'), 10) || 0;



var okData = true;

if (anoSel || mesSel) {

if (!anoLinha || numLinha === 0) {

okData = false;

} else if (modoPeriodo === 'ate') {

var anoLimite = anoSel ? anoSel : '9999';

var mesLimite = mesSel ? mesSel : '12';

var limiteNum = parseInt(anoLimite + mesLimite, 10);

if (numLinha > limiteNum) okData = false;

} else {

if (anoSel && anoLinha !== anoSel) okData = false;

if (mesSel && mesLinha !== mesSel) okData = false;

}

}



var okBusca = !t || textoTr.indexOf(t) !== -1;

var okStatus = !s || st === s;

var okRegional = !r || regional === r;

var okGerenteProd = !gp || gerenteProduto === gp;

var okRegiao = !rm || regiao === rm;

var okEstado = !u || estado === u || estado2 === u;



var ok = okBusca && okStatus && okRegional && okGerenteProd && okRegiao && okEstado && okData;

tr.style.display = ok ? '' : 'none';



if (ok) {

n++;

if (st === 'ativo') qtdAtivo++;

else if (st === 'encerrada') qtdEnc++;

else if (st === 'a inaugurar') qtdIna++;

}

});



var setTxt = function(id, val) { var e = $(id); if (e) e.textContent = val; };

setTxt('vnContador', n);

setTxt('vnTotalBase', totalBase);

setTxt('kpiTotalFiltrado', n);

setTxt('kpiAtivas', qtdAtivo);

setTxt('kpiEncerradas', qtdEnc);

setTxt('kpiAInaugurar', qtdIna);

};



W.limparFiltrosLojasVonny = function() {

['filtroBusca', 'filtroStatus', 'filtroRegional', 'filtroGerenteProduto', 'filtroRegiao', 'filtroEstado', 'filtroMes', 'filtroAno'].forEach(function(id) {

var e = $(id);

if (e) e.value = '';

});

if ($('filtroTipoData')) $('filtroTipoData').value = 'inauguracao';

if ($('filtroModoPeriodo')) $('filtroModoPeriodo').value = 'exato';

W.filtrarLojasVonny();

};



garantirInterfaceFiltrosEModais();

var lojasAtuais = obterLojas();

renderizarTabelaLojas(lojasAtuais);



document.querySelectorAll('#app-container input, #app-container select').forEach(function(el) {

if (!el._vnListenerAttached) {

el._vnListenerAttached = true;

el.addEventListener('input', W.filtrarLojasVonny);

el.addEventListener('change', W.filtrarLojasVonny);

}

});



W.filtrarLojasVonny();

};



/* #endregion */

Peço sinceras desculpas pelo transtorno! Você tem toda razão: eu alterei a codificação de caracteres (o que causou a distorção dos acentos para símbolos como Ã, Ã§, etc.).

Abaixo está todo o código corrigido de ponta a ponta, preservando rigorosamente a estrutura, a lógica, os textos e ajustando apenas para que os acentos fiquem perfeitamente corretos no site. Pode copiar e colar diretamente:

JavaScript
// --- INICIALIZAÇÃO SEGURA E DINÂMICA DO SUPABASE ---
function obterClienteSupabase() {
    if (window._supabaseCliente) return window._supabaseCliente;

    if (window.supabase) {
        var urlSupabase = (typeof SUPABASE_URL !== 'undefined') ? SUPABASE_URL : 'https://ugtfkulvalxmnxfwcoxk.supabase.co';
        var keySupabase = (typeof SUPABASE_ANON_KEY !== 'undefined') ? SUPABASE_ANON_KEY : 'sb_publishable_ZrcdM_MqA7aaBAPRiWLfxg_gl1kuVAR';
        
        try {
            window._supabaseCliente = window.supabase.createClient(urlSupabase, keySupabase);
            return window._supabaseCliente;
        } catch (e) {
            console.error('Erro ao criar cliente Supabase:', e);
        }
    }
    return null;
}


/* ==========================================================================
   #region 1. CONFIGURAÇÕES GLOBAIS E CONSTANTES
   ========================================================================== */

const titles = {
    'inicio': 'Intranet Corporativa & Hub de Ferramentas',
    'controladoria': 'Controladoria / Prevenção de Perdas / Inventários',
    'controladoria-agenda': 'Agenda Controladoria - Prevenção',
    'controladoria-unidades': 'Painel Geral de Unidades & Redes',
    'recebimento': 'Setor de Recebimento & Lojas',
    'financeiro': 'Planilhas Financeiras',
    'historico': 'Histórico de Acessos e Ações',
    'administrativo': 'Administrativo — Usuários, Visões e Backup'
};

const modulePaths = {
    'controladoria': ['modules/Controladoria/controladoria.html', 'modules/controladoria.html'],
    'controladoria-agenda': ['modules/Controladoria/controladoria-agenda.html', 'modules/controladoria-agenda.html'],
    'controladoria-unidades': ['modules/Controladoria/controladoria-unidades.html', 'modules/controladoria-unidades.html'],
    'recebimento': ['modules/Recebimento/recebimento.html', 'modules/recebimento.html'],
    'financeiro': ['modules/financeiro.html'],
    'administrativo': ['modules/Administrativo/administrativo.html', 'modules/administrativo.html']
};

window._VN_HISTORICO_KEY = 'vonny_controladoria_historico_v1';
window._VN_LOJAS_CUSTOM_KEY = 'vonny_controladoria_lojas_v3';
window._VN_PONTOS_KEY = 'vonny_controladoria_pontos_salvamento_v1';
window._VN_USUARIOS_KEY = 'vonny_intranet_usuarios_v1';
window._VN_SESSAO_KEY = 'vonny_intranet_sessao_v1';

window._VN_TODAS_VISOES = ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo'];
window._VN_MASCARA_SENHA_ATIVA = '••••••••';
window._VN_SENHA_EDITADA_NO_FORM = false;
window._VN_SENHAS_TEMP_REVELADAS_TABELA = {};

window._VN_ROTULOS_VISAO = {
    'inicio': 'Início',
    'controladoria': 'Controladoria',
    'recebimento': 'Recebimento',
    'financeiro': 'Financeiro',
    'historico': 'Histórico',
    'administrativo': 'Administrativo'
};


/* #endregion */

/* ==========================================================================
   #region 2. UTILITÁRIOS DE SEGURANÇA E ESCAPE
   ========================================================================== */

function escaparHtmlEmail(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function escaparAtributoJs(val) {
    return escaparHtmlEmail(JSON.stringify(String(val == null ? '' : val)));
}

// Convites e recuperação são enviados pelo Supabase Auth, não pelo navegador.
window.reenviarEmailUsuarioVonny = function() {
    alert('Use Authentication > Users no Supabase para enviar o convite ou a recuperação.');
};

/* #endregion */

/* ==========================================================================
   #region 4. CONTAS, SESSÃO, PERMISSÕES E FORÇA DE SENHA
   ========================================================================== */

// O banco é a fonte de verdade dos perfis. Cache apenas em memória.
var vnConta = null;
var vnUsuarios = [];
var vnRecuperacao = false;
var vnGeracaoSessao = 0;
var vnSessaoEmRestauracao = false;
var vnCamposPerfil = 'id,nome,email,usuario,cargo,departamento,status,visoes';
window.obterUsuariosVonny = function() { return vnUsuarios.slice(); };
window.obterSessaoAtualVonny = function() {
    return vnConta ? { autenticado: true, usuario: vnConta.usuario, nome: vnConta.nome } : null;
};
window.obterContaLogadaVonny = function() { return vnConta; };
function vnErro(id, mensagem) {
    var el = document.getElementById(id);
    if (el) { el.textContent = mensagem; el.style.display = mensagem ? 'block' : 'none'; }
}
function vnLimparSessao() {
    vnGeracaoSessao++;
    vnConta = null;
    vnUsuarios = [];
    vnRecuperacao = false;
    var app = document.getElementById('app-container');
    if (app) app.replaceChildren();
    window.atualizarInterfaceSessaoVonny();
}
async function vnCarregarUsuarios() {
    if (!window.usuarioTemVisaoVonny('administrativo')) { vnUsuarios = []; return; }
    var { data, error } = await obterClienteSupabase().from('intranet_perfis').select(vnCamposPerfil).order('nome');
    if (error) throw error;
    vnUsuarios = data || [];
}
async function vnRestaurarSessao(abrirModulo) {
    var geracao = ++vnGeracaoSessao;
    var db = obterClienteSupabase();
    if (!db) throw new Error('Biblioteca ou configuração do Supabase indisponível.');
    var { data, error } = await db.auth.getUser();
    if (geracao !== vnGeracaoSessao) return false;
    if (error || !data.user) { vnLimparSessao(); return false; }
    var perfil = await db.from('intranet_perfis').select(vnCamposPerfil).eq('id', data.user.id).maybeSingle();
    if (geracao !== vnGeracaoSessao) return false;
    if (perfil.error) throw perfil.error;
    if (!perfil.data || perfil.data.status !== 'ATIVO') {
        await db.auth.signOut();
        vnLimparSessao();
        vnErro('vnLoginErro', 'Conta sem perfil ativo. Procure o administrador.');
        return false;
    }
    vnConta = perfil.data;
    vnUsuarios = [];
    window.atualizarInterfaceSessaoVonny();
    if (abrirModulo && !vnRecuperacao) {
        var primeira = window.obterPrimeiraVisaoLiberadaVonny();
        if (primeira) loadModule(primeira);
    }
    return true;
}

window.estaAutenticadoVonny = function() {
    var conta = window.obterContaLogadaVonny();
    if (!conta) return false;
    return String(conta.status || 'ATIVO').toUpperCase() === 'ATIVO';
};

window.precisaTrocarSenhaVonny = function() { return vnRecuperacao; };


window.usuarioTemVisaoVonny = function(moduloOuChave) {
    if (window.precisaTrocarSenhaVonny()) return false;
    var conta = window.obterContaLogadaVonny();
    if (!conta || String(conta.status || 'ATIVO').toUpperCase() !== 'ATIVO') return false;

    var visoes = Array.isArray(conta.visoes) ? conta.visoes : [];
    var chave = 'inicio';
    if (!moduloOuChave || moduloOuChave === 'inicio') chave = 'inicio';
    else if (String(moduloOuChave).indexOf('controladoria') === 0) chave = 'controladoria';
    else if (moduloOuChave === 'recebimento') chave = 'recebimento';
    else if (moduloOuChave === 'financeiro') chave = 'financeiro';
    else if (moduloOuChave === 'historico') chave = 'historico';
    else if (moduloOuChave === 'administrativo') chave = 'administrativo';

    return visoes.indexOf(chave) !== -1;
};

window.obterPrimeiraVisaoLiberadaVonny = function() {
    var conta = window.obterContaLogadaVonny();
    if (!conta) return 'inicio';
    var visoes = Array.isArray(conta.visoes) ? conta.visoes : [];
    for (var i = 0; i < window._VN_TODAS_VISOES.length; i++) {
        var v = window._VN_TODAS_VISOES[i];
        if (visoes.indexOf(v) !== -1) return v;
    }
    return null;
};

window.avaliarForcaSenhaVonny = function(senhaNova, contaOuSenhaAtual) {
    var s = String(senhaNova || '');

    var checks = {
        tamanho: s.length >= 12,
        maiuscula: /[A-Z]/.test(s),
        minuscula: /[a-z]/.test(s),
        numero: /[0-9]/.test(s),
        especial: /[^A-Za-z0-9]/.test(s),
        diferente: true
    };
    checks.valida = checks.tamanho && checks.maiuscula && checks.minuscula && checks.numero && checks.especial && checks.diferente;
    return checks;
};

window.validarIndicadoresSenhaVonny = function() {
    var conta = window.obterContaLogadaVonny();
    var inputNova = document.getElementById('vnNovaSenhaInput');
    var nova = inputNova ? inputNova.value : '';
    var res = window.avaliarForcaSenhaVonny(nova, conta || '');

    function setRegra(id, ok, textoFixo) {
        var el = document.getElementById(id);
        if (!el) return;
        if (ok) {
            el.classList.add('vn-regra-ok');
            el.innerHTML = '<i class="fa-solid fa-circle-check"></i> ' + textoFixo;
        } else {
            el.classList.remove('vn-regra-ok');
            el.innerHTML = '<i class="fa-regular fa-circle"></i> ' + textoFixo;
        }
    }

    setRegra('vnRegraTam', res.tamanho, 'Mínimo de 12 caracteres');
    setRegra('vnRegraMaiusc', res.maiuscula, 'Pelo menos 1 letra maiúscula (A–Z)');
    setRegra('vnRegraMinusc', res.minuscula, 'Pelo menos 1 letra minúscula (a–z)');
    setRegra('vnRegraNumero', res.numero, 'Pelo menos 1 número (0–9)');
    setRegra('vnRegraEspecial', res.especial, 'Pelo menos 1 caractere especial (!@#$%&*...)');
var regraAntiga = document.getElementById('vnRegraDiferente');
    if (regraAntiga) regraAntiga.style.display = 'none';

    return res;
};

/* #endregion */

/* ==========================================================================
   #region 5. CAPTCHA ANTI-ROBÔ E CÓDIGO DE VERIFICAÇÃO POR E-MAIL
   ========================================================================== */

// A recuperação de senha usa o link assinado do Supabase Auth.
function garantirControlesCodigoEmailNaTrocaSenha() {
    ['vnBlocoCodigoEmailTrocaSenha','vnBlocoCaptchaTrocaSenha','vnTrocaEmailDestino'].forEach(function(id) {
        var el = document.getElementById(id); if (el) el.remove();
    });
}
window.enviarCodigoVerificacaoEmailVonny = function() {
    alert('Solicite um link de recuperação pelo administrador do Supabase.');
};

/* #endregion */

/* ==========================================================================
   #region 6. AUTENTICAÇÃO, LOGIN, LOGOUT E TROCA OBRIGATÓRIA DE SENHA
   ========================================================================== */

window.atualizarInterfaceSessaoVonny = function() {
    var loginOverlay = document.getElementById('vnLoginOverlay');
    var trocaOverlay = document.getElementById('vnTrocaSenhaOverlay');
    var nomeSpan = document.getElementById('vnUsuarioLogadoNome');
    var autenticado = window.estaAutenticadoVonny();
    var precisaTrocar = autenticado && window.precisaTrocarSenhaVonny();
    var conta = window.obterContaLogadaVonny();

    if (loginOverlay) {
        loginOverlay.style.display = autenticado ? 'none' : 'flex';
    }
    if (trocaOverlay) {
        
        trocaOverlay.style.display = precisaTrocar ? 'flex' : 'none';
        if (precisaTrocar) {
            garantirControlesCodigoEmailNaTrocaSenha();
            var sub = document.getElementById('vnTrocaSenhaSubtitulo');
            if (sub && conta) {
sub.textContent = 'Olá, ' + (conta.nome || conta.usuario) + '! Defina sua nova senha segura.';

            }
            window.validarIndicadoresSenhaVonny();
        }
    }

    if (nomeSpan) {
        if (autenticado && conta) {
            var cargoDept = [conta.cargo, conta.departamento].filter(Boolean).join(' • ');
            nomeSpan.textContent = (conta.nome || conta.usuario) + (cargoDept ? ' (' + cargoDept + ')' : '');
        } else {
            nomeSpan.textContent = 'Equipe Vonný';
        }
    }

    window._VN_TODAS_VISOES.forEach(function(chave) {
        var navEl = document.getElementById('nav-' + chave);
        if (!navEl) return;
        var liEl = navEl.parentElement;
        var podeVer = autenticado && !precisaTrocar && window.usuarioTemVisaoVonny(chave);
        if (liEl) {
            liEl.style.display = podeVer ? '' : 'none';
        } else {
            navEl.style.display = podeVer ? '' : 'none';
        }
    });
};

window.realizarLoginVonny = async function(event) {
    if (event) event.preventDefault();
    var campoUsuario = document.getElementById('vnLoginUsuario');
    var campoSenha = document.getElementById('vnLoginSenha');
    var email = (campoUsuario ? campoUsuario.value : '').trim().toLowerCase();
    var password = campoSenha ? campoSenha.value : '';
    // Atalho de usuário apenas em homologação. A senha continua validada pelo Auth.
    var ehHomologacao = window.location.pathname.split('/').includes('01_homologacao');
    if (ehHomologacao && email === 'admin') {
        email = 'admin@vonny.com.br'; // Ajuste para o e-mail da conta de teste no Supabase.
    }
    if (!email.includes('@') || !password) {
        vnErro('vnLoginErro', 'Informe seu e-mail cadastrado e sua senha.'); return;
    }
    if (vnSessaoEmRestauracao) return;
    vnSessaoEmRestauracao = true;
    try {
        var db = obterClienteSupabase();
        if (!db) throw new Error('Supabase indisponível.');
        var { error } = await db.auth.signInWithPassword({email, password});
        if (error) { vnErro('vnLoginErro', 'E-mail ou senha inválidos, ou acesso não confirmado.'); return; }
        vnRecuperacao = false;
        if (await vnRestaurarSessao(true)) {
            vnErro('vnLoginErro', '');
            window.registrarHistoricoVonny('ACESSO', 'Login realizado.', 'LOGIN');
        }
    } catch (e) {
        console.error('Falha no login:', e);
        vnLimparSessao();
        vnErro('vnLoginErro', 'Não foi possível carregar seu perfil. Procure o administrador.');
    } finally { if (campoSenha) campoSenha.value = ''; vnSessaoEmRestauracao = false; }
};
window.confirmarTrocaSenhaObrigatoriaVonny = async function(event) {
    if (event) event.preventDefault();
    if (!vnConta || !vnRecuperacao) return;
    var nova = document.getElementById('vnNovaSenhaInput');
    var conf = document.getElementById('vnConfirmarSenhaInput');
    var senha = nova ? nova.value : '';
    if (!window.avaliarForcaSenhaVonny(senha).valida || senha !== (conf ? conf.value : '')) {
        vnErro('vnTrocaSenhaErro', 'Use 12 caracteres, maiúscula, minúscula, número e símbolo. Confirme a senha.'); return;
    }
    try {
        var { error } = await obterClienteSupabase().auth.updateUser({password: senha});
        if (error) throw error;
        vnRecuperacao = false;
        if (nova) nova.value = ''; if (conf) conf.value = '';
        vnErro('vnTrocaSenhaErro', '');
        await vnRestaurarSessao(true);
        alert('Senha alterada com sucesso.');
    } catch (e) { console.error(e); vnErro('vnTrocaSenhaErro', 'Não foi possível alterar a senha. Solicite outro link.'); }
};
window.sairLoginVonny = async function() {
    try {
        var db = obterClienteSupabase();
        if (db) { var { error } = await db.auth.signOut({scope:'local'}); if (error) throw error; }
        vnLimparSessao();
    } catch (e) { console.error(e); alert('Não foi possível encerrar a sessão. Tente novamente.'); }
};
/* #endregion */
/* ==========================================================================
   #region 7. GERENCIAMENTO DE USUÁRIOS
   ========================================================================== */


// Não gerar, recuperar ou revelar senhas de terceiros no navegador.
function vnAdministrarCredenciais() { alert('Gerencie senhas e convites em Authentication > Users no Supabase.'); }
window.bloquearCopiaSenhaMascaradaVonny = function() {};
window.ocultarCaixaSenhaTemporariaVonny = function() { var el=document.getElementById('vnCaixaSenhaTemp'); if(el) el.style.display='none'; };
window.copiarSenhaTemporariaVonny = vnAdministrarCredenciais;
window.copiarSenhaUsuarioTabelaVonny = vnAdministrarCredenciais;
window.alternarExibicaoSenhaTabelaVonny = vnAdministrarCredenciais;
window.aoDigitarSenhaFormularioVonny = function() {};
window.gerarSenhaSeguraUsuarioVonny = vnAdministrarCredenciais;
window.resetarSenhaUsuarioVonny = vnAdministrarCredenciais;

window.marcarTodasVisoesUsuarioVonny = function(marcar) {
    document.querySelectorAll('.vn-chk-visao').forEach(function(chk) {
        chk.checked = Boolean(marcar);
    });
};

window.limparFormularioUsuarioVonny = function() {
    var idEl = document.getElementById('vnUserIdEdicao');
    var nomeEl = document.getElementById('vnUserNome');
    var emailEl = document.getElementById('vnUserEmail');
    var cargoEl = document.getElementById('vnUserCargo');
    var deptEl = document.getElementById('vnUserDepartamento');
    var loginEl = document.getElementById('vnUserLogin');
    var senhaEl = document.getElementById('vnUserSenha');
    var ocultaEl = document.getElementById('vnSenhaTempPendente');
    var caixaTempEl = document.getElementById('vnCaixaSenhaTemp');
    var lblSenhaEl = document.getElementById('vnLabelSenhaUsuario');
    var hintEl = document.getElementById('vnHintSenhaUsuario');
    var statusEl = document.getElementById('vnUserStatus');
    var trocaEl = document.getElementById('vnUserTrocaObrigatoria');
    var btnEl = document.getElementById('vnBtnSalvarUsuario');

    window._VN_SENHA_EDITADA_NO_FORM = false;
    if (ocultaEl) ocultaEl.value = '';
    if (caixaTempEl) caixaTempEl.style.display = 'none';
    if (idEl) idEl.value = '';
    if (nomeEl) nomeEl.value = '';
    if (emailEl) emailEl.value = '';
    if (cargoEl) cargoEl.value = '';
    if (deptEl) deptEl.value = '';
    if (loginEl) loginEl.value = '';
    if (senhaEl) { senhaEl.value = ''; senhaEl.placeholder = 'Gerenciada no Supabase Auth'; senhaEl.required = false; senhaEl.disabled = true; }
    if (lblSenhaEl) lblSenhaEl.textContent = 'Credenciais no Supabase Auth';
    if (hintEl) hintEl.textContent = 'Crie novas contas no painel do Supabase.';
    if (statusEl) statusEl.value = 'ATIVO';
    if (trocaEl) { trocaEl.checked = false; trocaEl.disabled = true; }
    if (btnEl) btnEl.innerHTML = '<i class="fa-solid fa-user-check"></i> Cadastrar / Salvar Usuário';

    document.querySelectorAll('.vn-chk-visao').forEach(function(chk) {
        chk.checked = (chk.value === 'inicio');
    });
};

window.editarUsuarioVonny = function(idUsuario) {
    var alvo = vnUsuarios.find(function(u) { return u.id === idUsuario; });
    if (!alvo || !window.usuarioTemVisaoVonny('administrativo')) return;
    var campos = {vnUserIdEdicao:alvo.id,vnUserNome:alvo.nome,vnUserEmail:alvo.email,vnUserCargo:alvo.cargo,vnUserDepartamento:alvo.departamento,vnUserLogin:alvo.usuario,vnUserStatus:alvo.status};
    Object.keys(campos).forEach(function(id){var el=document.getElementById(id); if(el) el.value=campos[id] || '';});
    document.querySelectorAll('.vn-chk-visao').forEach(function(chk){chk.checked=alvo.visoes.includes(chk.value);});
    ['vnUserEmail','vnUserSenha','vnUserTrocaObrigatoria'].forEach(function(id){var el=document.getElementById(id); if(el) el.disabled=true;});
    var senha=document.getElementById('vnUserSenha'); if(senha){senha.value=''; senha.placeholder='Gerenciada no Supabase Auth'; senha.required=false;}
    var hint=document.getElementById('vnHintSenhaUsuario'); if(hint) hint.textContent='E-mail e senha são gerenciados no painel do Supabase.';
    var btn=document.getElementById('vnBtnSalvarUsuario'); if(btn) btn.textContent='Atualizar perfil';
    var modal=document.getElementById('vnModalUsuario'); if(modal) modal.style.display='flex';
};

window.salvarUsuarioVonny = async function(event) {
    if (event) event.preventDefault();
    if (!window.usuarioTemVisaoVonny('administrativo')) return;
    function valor(id) { var el=document.getElementById(id); return (el ? el.value : '').trim(); }
    var id = valor('vnUserIdEdicao');
    if (!id) { alert('Crie a conta em Authentication > Users e vincule seu perfil pelo SQL fornecido.'); return; }
    if (id === vnConta.id) { alert('Seu próprio perfil deve ser alterado por outro administrador ou pelo painel.'); return; }
    var visoes = Array.from(document.querySelectorAll('.vn-chk-visao:checked'), function(c){return c.value;});
    var perfil = {nome:valor('vnUserNome'), usuario:valor('vnUserLogin').toLowerCase(), cargo:valor('vnUserCargo'), departamento:valor('vnUserDepartamento'), status:valor('vnUserStatus').toUpperCase(), visoes:visoes};
    if (!perfil.nome || !perfil.usuario || !visoes.length) { alert('Preencha nome, usuário e visões.'); return; }
    try {
        var {error} = await obterClienteSupabase().from('intranet_perfis').update(perfil).eq('id',id).select('id').single();
        if (error) throw error;
        await window.renderizarUsuariosVonny();
        var modal = document.getElementById('vnModalUsuario'); if(modal) modal.style.display='none';
        window.registrarHistoricoVonny('EDITAR','Atualizou perfil de '+perfil.usuario,'USUARIOS');
        alert('Perfil atualizado no Supabase.');
    } catch(e) { console.error(e); alert('Falha ao atualizar perfil: '+(e.message || 'erro desconhecido')); }
};
window.excluirUsuarioVonny = async function(id) {
    if (!window.usuarioTemVisaoVonny('administrativo') || id === vnConta.id) return;
    if (!confirm('Desativar este usuário? A conta continuará no Auth, mas perderá o acesso à intranet.')) return;
    try {
        var {error} = await obterClienteSupabase().from('intranet_perfis').update({status:'INATIVO'}).eq('id',id).select('id').single();
        if(error) throw error;
        await window.renderizarUsuariosVonny();
        window.registrarHistoricoVonny('EDITAR','Desativou um perfil.','USUARIOS');
    } catch(e) { console.error(e); alert('Não foi possível desativar o perfil.'); }
};

window.renderizarUsuariosVonny = async function() {
    var corpo = document.getElementById('vnUsuariosCorpo');
    if (!corpo || !window.usuarioTemVisaoVonny('administrativo')) return;
    try { await vnCarregarUsuarios(); } catch(e) { console.error(e); corpo.textContent='Erro ao consultar perfis no Supabase.'; return; }
    if (!window.usuarioTemVisaoVonny('administrativo') || !corpo.isConnected) return;
    var usuarios = window.obterUsuariosVonny();

    if (!usuarios.length) {
        corpo.innerHTML = '<tr><td colspan="9" style="padding:14px;text-align:center;opacity:0.7;">Nenhum usuário cadastrado.</td></tr>';
        return;
    }

    corpo.innerHTML = usuarios.map(function(u) {
        var idArg = escaparAtributoJs(u.id);
        var st = String(u.status || 'ATIVO').toUpperCase();
        var stStyle = st === 'ATIVO'
            ? 'background:rgba(16,185,129,0.16);color:#10B981;'
            : 'background:rgba(239,68,68,0.16);color:#EF4444;';
        var trocaBadge = '<span style="opacity:0.65;font-size:11px;">Gerenciada pelo Supabase Auth</span>';

        var visoesArr = Array.isArray(u.visoes) ? u.visoes : [];
        var badgesVisoes = visoesArr.length
            ? visoesArr.map(function(v) {
                var rotulo = window._VN_ROTULOS_VISAO[v] || v;
                return '<span class="vn-perm-badge">' + escaparHtmlEmail(rotulo) + '</span>';
            }).join('')
            : '<span style="opacity:0.6;">Nenhuma visão</span>';

        return '<tr style="border-bottom:1px solid var(--border-color);">' +
            '<td style="padding:9px 12px;font-weight:600;">' + escaparHtmlEmail(u.nome) + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(u.email || '—') + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(u.cargo || '—') + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(u.departamento || '—') + '</td>' +
            '<td style="padding:9px 12px;color:var(--primary);font-weight:600;">' + escaparHtmlEmail(u.usuario) + '</td>' +
            '<td style="padding:9px 12px;"><span style="padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700;' + stStyle + '">' + escaparHtmlEmail(st) + '</span></td>' +
            '<td style="padding:9px 12px;">' + trocaBadge + '</td>' +
            '<td style="padding:9px 12px;">' + badgesVisoes + '</td>' +
            '<td style="padding:9px 12px;white-space:nowrap;">' +
                '<button type="button" onclick="window.editarUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:#3B82F6;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;">Editar</button>' +

                '<button type="button" onclick="window.excluirUsuarioVonny(' + idArg + ')" style="padding:4px 9px;color:#EF4444;cursor:pointer;">Desativar</button>' +

            '</td>' +
        '</tr>';
    }).join('');
};

/* #endregion */

/* ==========================================================================
   #region 8. HISTÓRICO DE ACESSOS E AÇÕES
   ========================================================================== */

window.registrarHistoricoVonny = function(tipo, detalhe, lojaRef) {
    try {
        var lista = JSON.parse(localStorage.getItem(window._VN_HISTORICO_KEY) || '[]');
        var agora = new Date();
        var dataHora = agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR');
        var sessao = window.obterSessaoAtualVonny();
        var autor = sessao && sessao.usuario ? sessao.usuario : 'sistema';

        lista.unshift({
            id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            dataHora: dataHora,
            tipo: tipo || 'ACESSO',
            loja: lojaRef || '—',
            detalhe: '[' + autor + '] ' + (detalhe || '')
        });
        if (lista.length > 500) lista = lista.slice(0, 500);
        localStorage.setItem(window._VN_HISTORICO_KEY, JSON.stringify(lista));
        if (typeof window.renderizarHistoricoVonny === 'function') {
            window.renderizarHistoricoVonny();
        }
    } catch (e) {
        console.error('Erro ao salvar histórico:', e);
    }
};

window.renderizarHistoricoVonny = function() {
    var corpo = document.getElementById('vnHistoricoCorpo');
    if (!corpo) return;
    var filtroTipo = (document.getElementById('vnFiltroTipoHist') || { value: '' }).value;
    var busca = ((document.getElementById('vnBuscaHist') || { value: '' }).value || '').toLowerCase().trim();
    var lista = JSON.parse(localStorage.getItem(window._VN_HISTORICO_KEY) || '[]');

    var filtrada = lista.filter(function(item) {
        var okTipo = !filtroTipo || item.tipo === filtroTipo;
        var texto = ((item.dataHora || '') + ' ' + (item.tipo || '') + ' ' + (item.loja || '') + ' ' + (item.detalhe || '')).toLowerCase();
        var okBusca = !busca || texto.indexOf(busca) !== -1;
        return okTipo && okBusca;
    });

    if (!filtrada.length) {
        corpo.innerHTML = '<tr><td colspan="4" style="padding:18px;text-align:center;opacity:0.7;">Nenhum registro encontrado no histórico.</td></tr>';
        return;
    }

    var badgeMap = {
        'ACESSO': 'background:rgba(59,130,246,0.15);color:#60A5FA;',
        'ADICIONAR': 'background:rgba(16,185,129,0.15);color:#10B981;',
        'EDITAR': 'background:rgba(245,158,11,0.15);color:#F59E0B;',
        'EXCLUIR': 'background:rgba(239,68,68,0.15);color:#EF4444;',
        'SALVAMENTO': 'background:rgba(139,92,246,0.15);color:#A78BFA;'
    };

    corpo.innerHTML = filtrada.map(function(item) {
        var st = badgeMap[item.tipo] || 'background:rgba(228,40,126,0.15);color:var(--primary);';
        return '<tr style="border-bottom:1px solid var(--border-color);">' +
            '<td style="padding:10px 14px;white-space:nowrap;opacity:0.85;">' + escaparHtmlEmail(item.dataHora || '') + '</td>' +
            '<td style="padding:10px 14px;"><span style="padding:3px 8px;border-radius:4px;font-size:11px;font-weight:bold;' + st + '">' + escaparHtmlEmail(item.tipo || 'ACESSO') + '</span></td>' +
            '<td style="padding:10px 14px;font-weight:600;color:var(--primary);">' + escaparHtmlEmail(item.loja || '—') + '</td>' +
            '<td style="padding:10px 14px;">' + escaparHtmlEmail(item.detalhe || '') + '</td>' +
        '</tr>';
    }).join('');
};

window.limparHistoricoVonny = function() {
    if (!confirm('Deseja realmente apagar todo o histórico de acessos e alterações?')) return;
    localStorage.removeItem(window._VN_HISTORICO_KEY);
    window.registrarHistoricoVonny('EXCLUIR', 'Histórico de registros limpo manualmente.', 'Sistema');
};

/* #endregion */

/* ==========================================================================
   #region 9. BACKUP E PONTOS DE SALVAMENTO (SNAPSHOTS)
   ========================================================================== */

window.obterPontosSalvamentoVonny = function() {
    try {
        var raw = localStorage.getItem(window._VN_PONTOS_KEY);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
    } catch (e) {
        return [];
    }
};

window.salvarPontosSalvamentoVonny = function(lista) {
    localStorage.setItem(window._VN_PONTOS_KEY, JSON.stringify(lista));
};

window.exportarBackupVonny = function() {
    try {
        var lojasAtuais = typeof window.obterLojasControladoriaVonny === 'function'
            ? window.obterLojasControladoriaVonny()
            : JSON.parse(localStorage.getItem(window._VN_LOJAS_CUSTOM_KEY) || '[]');
        var pontosAtuais = window.obterPontosSalvamentoVonny();
        var historicoAtual = JSON.parse(localStorage.getItem(window._VN_HISTORICO_KEY) || '[]');
var usuariosAtuais = []; // Perfis e senhas não fazem parte do backup local.


        var agora = new Date();
        var dataArq = agora.toISOString().slice(0, 10);
        var payload = {
            sistema: 'Vonny Cosmeticos - Controladoria',
            exportadoEm: agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR'),
            lojas: lojasAtuais,
            pontosSalvamento: pontosAtuais,
            historico: historicoAtual,
usuarios: usuariosAtuais

        };

        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'backup_vonny_controladoria_' + dataArq + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        window.registrarHistoricoVonny(
            'SALVAMENTO',
            'Exportou backup (.json) com ' + lojasAtuais.length + ' lojas, ' + pontosAtuais.length + ' pontos e ' + usuariosAtuais.length + ' usuários.',
            'ADMINISTRATIVO'
        );
    } catch (e) {
        console.error('Erro ao exportar backup:', e);
        alert('Não foi possível exportar o backup.');
    }
};

window.acionarImportarBackupVonny = function() {
    var input = document.getElementById('vnInputImportarBackup');
    if (!input) return;
    input.value = '';
    input.click();
};

window.importarBackupVonny = function(event) {
    var input = event && event.target ? event.target : document.getElementById('vnInputImportarBackup');
    var arquivo = input && input.files && input.files[0] ? input.files[0] : null;
    if (!arquivo) return;

    var leitor = new FileReader();
    leitor.onload = function(e) {
        try {
            var dados = JSON.parse(String(e.target && e.target.result ? e.target.result : ''));
            var lojasImportadas = Array.isArray(dados)
                ? dados
                : (dados && Array.isArray(dados.lojas) ? dados.lojas : null);

            if (!lojasImportadas) {
                alert('Arquivo de backup inválido: lista de lojas não encontrada.');
                return;
            }

            var pontosImportados = (!Array.isArray(dados) && dados && Array.isArray(dados.pontosSalvamento))
                ? dados.pontosSalvamento
                : null;
            var historicoImportado = (!Array.isArray(dados) && dados && Array.isArray(dados.historico))
                ? dados.historico
                : null;

            var msgConfirm = 'Importar "' + arquivo.name + '" com ' + lojasImportadas.length + ' lojas? Isso substituirá os dados atuais deste ambiente no navegador.';
            if (!confirm(msgConfirm)) return;

            localStorage.setItem(window._VN_LOJAS_CUSTOM_KEY, JSON.stringify(lojasImportadas));
            if (pontosImportados !== null) {
                window.salvarPontosSalvamentoVonny(pontosImportados);
            }
            if (historicoImportado !== null) {
                localStorage.setItem(window._VN_HISTORICO_KEY, JSON.stringify(historicoImportado));
            }

            if (typeof window.aplicarListaLojasControladoriaVonny === 'function') {
                window.aplicarListaLojasControladoriaVonny(lojasImportadas);
            }
            if (typeof window.renderizarPontosSalvamentoVonny === 'function') {
                window.renderizarPontosSalvamentoVonny();
            }
            if (typeof window.renderizarUsuariosVonny === 'function') {
                window.renderizarUsuariosVonny();
            }
            window.atualizarInterfaceSessaoVonny();

            window.registrarHistoricoVonny(
                'SALVAMENTO',
                'Importou backup "' + arquivo.name + '" com ' + lojasImportadas.length + ' lojas.',
                'ADMINISTRATIVO'
            );
            alert('Backup importado com sucesso (' + lojasImportadas.length + ' lojas)!');
        } catch (err) {
            console.error('Erro ao importar backup:', err);
            alert('Erro ao ler o arquivo JSON. Verifique se o arquivo não está corrompido.');
        }
    };
    leitor.readAsText(arquivo, 'utf-8');
};

window.fixarPontoSalvamentoVonny = function() {
    var lojasAtuais = typeof window.obterLojasControladoriaVonny === 'function'
        ? window.obterLojasControladoriaVonny()
        : JSON.parse(localStorage.getItem(window._VN_LOJAS_CUSTOM_KEY) || '[]');

    var rotuloPadrao = 'Ponto ' + new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR');
    var nomeDigitado = prompt('Nome ou observação para este ponto de salvamento:', rotuloPadrao);
    if (nomeDigitado === null) return;

    var nomePonto = (nomeDigitado || '').trim() || rotuloPadrao;
    var agora = new Date();
    var dataHora = agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR');

    var pontos = window.obterPontosSalvamentoVonny();
    pontos.unshift({
        id: 'ponto_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        dataHora: dataHora,
        nome: nomePonto,
        quantidade: lojasAtuais.length,
        lojas: lojasAtuais
    });
    if (pontos.length > 50) pontos = pontos.slice(0, 50);
    window.salvarPontosSalvamentoVonny(pontos);

    if (typeof window.renderizarPontosSalvamentoVonny === 'function') {
        window.renderizarPontosSalvamentoVonny();
    }
    window.registrarHistoricoVonny(
        'SALVAMENTO',
        'Fixou ponto de salvamento "' + nomePonto + '" com ' + lojasAtuais.length + ' lojas.',
        'ADMINISTRATIVO'
    );
    alert('Ponto de salvamento "' + nomePonto + '" fixado com sucesso!');
};

window.abrirResumoPontoSalvamentoVonny = function(idPonto) {
    var overlay = document.getElementById('vnModalResumoOverlay');
    var titulo = document.getElementById('vnResumoTitulo');
    var subtitulo = document.getElementById('vnResumoSubtitulo');
    var conteudo = document.getElementById('vnResumoConteudo');
    if (!overlay || !conteudo) return;

    var pontos = window.obterPontosSalvamentoVonny();
    var alvo = pontos.find(function(p) { return p.id === idPonto; });
    if (!alvo) {
        alert('Ponto de salvamento não encontrado.');
        return;
    }

    var lojas = Array.isArray(alvo.lojas) ? alvo.lojas : [];
    var qtdTotal = lojas.length;
    var qtdAtivas = 0;
    var qtdEncerradas = 0;
    var qtdInaugurar = 0;

    var porRegiao = {};
    var porRegional = {};
    var porGerente = {};
    var porEstado = {};

    function inc(mapa, chave) {
        var k = (chave || '').trim() || 'Não informado';
        mapa[k] = (mapa[k] || 0) + 1;
    }

    lojas.forEach(function(loja) {
        var st = String(loja.status || 'ATIVO').toUpperCase().trim();
        if (st === 'ATIVO') qtdAtivas++;
        else if (st === 'ENCERRADA') qtdEncerradas++;
        else if (st === 'A INAUGURAR') qtdInaugurar++;

        inc(porRegiao, loja.regiao);
        inc(porRegional, loja.regional || loja.nRegional);
        inc(porGerente, loja.gerente);
        inc(porEstado, loja.estado);
    });

    function renderGrupo(tituloGrupo, mapa) {
        var chaves = Object.keys(mapa).sort(function(a, b) {
            return mapa[b] - mapa[a] || a.localeCompare(b, 'pt-BR');
        });
        var itensHtml = chaves.length
            ? chaves.map(function(k) {
                return '<div class="vn-resumo-item"><span>' + escaparHtmlEmail(k) + '</span><strong>' + mapa[k] + '</strong></div>';
            }).join('')
            : '<div style="opacity:0.65;">Sem dados</div>';
        return '<div class="vn-resumo-card"><h4>' + escaparHtmlEmail(tituloGrupo) + '</h4>' + itensHtml + '</div>';
    }

    var linhasLojas = lojas.length
        ? lojas.map(function(l) {
            var st = escaparHtmlEmail((l.status || 'ATIVO').toUpperCase().trim());
            return '<tr style="border-bottom:1px solid var(--border-color);">' +
                '<td style="padding:7px 10px;font-weight:700;color:var(--primary);">' + escaparHtmlEmail(l.codigo || l.numeroLoja) + '</td>' +
                '<td style="padding:7px 10px;">' + escaparHtmlEmail(l.nome || l.local) + '</td>' +
                '<td style="padding:7px 10px;">' + escaparHtmlEmail(l.estado) + '</td>' +
                '<td style="padding:7px 10px;">' + escaparHtmlEmail(l.regional || l.nRegional) + '</td>' +
                '<td style="padding:7px 10px;">' + escaparHtmlEmail(l.gerente) + '</td>' +
                '<td style="padding:7px 10px;font-weight:600;">' + st + '</td>' +
            '</tr>';
        }).join('')
        : '<tr><td colspan="6" style="padding:14px;text-align:center;opacity:0.7;">Nenhuma loja registrada neste ponto.</td></tr>';

    if (titulo) titulo.textContent = 'Resumo: ' + (alvo.nome || 'Ponto de Salvamento');
    if (subtitulo) subtitulo.textContent = 'Fixado em ' + (alvo.dataHora || '—') + ' • Total registrado: ' + qtdTotal + ' lojas';

    conteudo.innerHTML =
        '<div class="vn-resumo-kpis">' +
            '<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">Total de Lojas</span><span class="vn-resumo-kpi-val" style="color:var(--primary);">' + qtdTotal + '</span></div>' +
            '<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">Ativas</span><span class="vn-resumo-kpi-val" style="color:#10B981;">' + qtdAtivas + '</span></div>' +
            '<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">Encerradas</span><span class="vn-resumo-kpi-val" style="color:#EF4444;">' + qtdEncerradas + '</span></div>' +
            '<div class="vn-resumo-kpi"><span class="vn-resumo-kpi-lbl">A Inaugurar</span><span class="vn-resumo-kpi-val" style="color:#F59E0B;">' + qtdInaugurar + '</span></div>' +
        '</div>' +
        '<div class="vn-resumo-grupos">' +
            renderGrupo('Por Região', porRegiao) +
            renderGrupo('Por Regional', porRegional) +
            renderGrupo('Por Gerente', porGerente) +
            renderGrupo('Por Estado (UF)', porEstado) +
        '</div>' +
        '<div style="font-size:12px;font-weight:600;margin-bottom:6px;opacity:0.85;">Unidades incluídas no ponto (' + qtdTotal + ')</div>' +
        '<div style="background:var(--bg-main);border:1px solid var(--border-color);border-radius:8px;overflow:auto;max-height:220px;">' +
            '<table style="width:100%;border-collapse:collapse;text-align:left;font-size:12px;">' +
                '<thead><tr style="border-bottom:1px solid var(--border-color);position:sticky;top:0;background:var(--bg-main);">' +
                    '<th style="padding:7px 10px;">Código</th>' +
                    '<th style="padding:7px 10px;">Unidade</th>' +
                    '<th style="padding:7px 10px;">UF</th>' +
                    '<th style="padding:7px 10px;">Regional</th>' +
                    '<th style="padding:7px 10px;">Gerente</th>' +
                    '<th style="padding:7px 10px;">Status</th>' +
                '</tr></thead>' +
                '<tbody>' + linhasLojas + '</tbody>' +
            '</table>' +
        '</div>';

    overlay.style.display = 'flex';
    window.registrarHistoricoVonny(
        'ACESSO',
        'Visualizou o resumo do ponto de salvamento "' + (alvo.nome || '') + '" (' + qtdTotal + ' lojas).',
        'ADMINISTRATIVO'
    );
};

window.fecharResumoPontoSalvamentoVonny = function() {
    var overlay = document.getElementById('vnModalResumoOverlay');
    if (overlay) overlay.style.display = 'none';
};

window.restaurarPontoSalvamentoVonny = function(idPonto) {
    var pontos = window.obterPontosSalvamentoVonny();
    var alvo = pontos.find(function(p) { return p.id === idPonto; });
    if (!alvo) return;
    if (!confirm('Restaurar o painel da Controladoria para o ponto "' + alvo.nome + '" (' + alvo.dataHora + ')?')) return;

    localStorage.setItem(window._VN_LOJAS_CUSTOM_KEY, JSON.stringify(alvo.lojas || []));
    if (typeof window.aplicarListaLojasControladoriaVonny === 'function') {
        window.aplicarListaLojasControladoriaVonny(alvo.lojas || []);
    }
    window.registrarHistoricoVonny(
        'EDITAR',
        'Restaurou o painel da Controladoria para o ponto "' + alvo.nome + '" (' + alvo.dataHora + ').',
        'ADMINISTRATIVO'
    );
    alert('Painel restaurado para o ponto "' + alvo.nome + '"!');
};

window.excluirPontoSalvamentoVonny = function(idPonto) {
    var pontos = window.obterPontosSalvamentoVonny();
    var alvo = pontos.find(function(p) { return p.id === idPonto; });
    if (!alvo) return;
    if (!confirm('Excluir o ponto de salvamento "' + alvo.nome + '"?')) return;

    var novaLista = pontos.filter(function(p) { return p.id !== idPonto; });
    window.salvarPontosSalvamentoVonny(novaLista);
    window.renderizarPontosSalvamentoVonny();
    window.registrarHistoricoVonny(
        'EXCLUIR',
        'Removeu o ponto de salvamento "' + alvo.nome + '".',
        'ADMINISTRATIVO'
    );
};

window.renderizarPontosSalvamentoVonny = function() {
    var corpo = document.getElementById('vnPontosSalvamentoCorpo');
    if (!corpo) return;
    var pontos = window.obterPontosSalvamentoVonny();

    if (!pontos.length) {
        corpo.innerHTML = '<tr><td colspan="4" style="padding:18px;text-align:center;opacity:0.7;">Nenhum ponto de salvamento fixado ainda. Use o botão "Fixar Ponto de Salvamento" na Controladoria ou aqui.</td></tr>';
        return;
    }

    corpo.innerHTML = pontos.map(function(p) {
        var idArg = escaparAtributoJs(p.id);
        return '<tr style="border-bottom:1px solid var(--border-color);">' +
            '<td style="padding:10px 14px;white-space:nowrap;opacity:0.85;">' + escaparHtmlEmail(p.dataHora || '') + '</td>' +
            '<td style="padding:10px 14px;font-weight:600;">' + escaparHtmlEmail(p.nome || '') + '</td>' +
            '<td style="padding:10px 14px;color:var(--primary);font-weight:600;">' + Number(p.quantidade || 0) + ' lojas</td>' +
            '<td style="padding:10px 14px;white-space:nowrap;">' +
                '<button type="button" onclick="window.abrirResumoPontoSalvamentoVonny(' + idArg + ')" style="padding:5px 10px;background:#3B82F6;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;margin-right:6px;"><i class="fa-solid fa-file-lines"></i> Resumo</button>' +
                '<button type="button" onclick="window.restaurarPontoSalvamentoVonny(' + idArg + ')" style="padding:5px 10px;background:#10B981;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;margin-right:6px;"><i class="fa-solid fa-rotate-left"></i> Restaurar</button>' +
                '<button type="button" onclick="window.excluirPontoSalvamentoVonny(' + idArg + ')" style="padding:5px 10px;background:rgba(239,68,68,0.15);color:#EF4444;border:1px solid rgba(239,68,68,0.4);border-radius:5px;cursor:pointer;font-size:12px;"><i class="fa-solid fa-trash"></i> Excluir</button>' +
            '</td>' +
        '</tr>';
    }).join('');
};

/* #endregion */

/* ==========================================================================
   #region 10. NAVEGAÇÃO PRINCIPAL, CARREGAMENTO DE MÓDULOS E TEMA
   ========================================================================== */

function buscarHtmlComFallback(caminhos, idx) {
    idx = idx || 0;
    if (idx >= caminhos.length) {
        return Promise.reject(new Error('Módulo não encontrado'));
    }
    return fetch(caminhos[idx] + '?v=' + Date.now()).then(function(response) {
        if (!response.ok) return buscarHtmlComFallback(caminhos, idx + 1);
        return response.text().then(function(texto) {
            var limpo = (texto || '').trim();
            if (/<!doctype\s+html/i.test(limpo) || /<html[\s>]/i.test(limpo) || /<aside[\s>]/i.test(limpo)) {
                return buscarHtmlComFallback(caminhos, idx + 1);
            }
            return texto;
        });
    });
}

function loadModule(moduleName, event) {
    if (event) event.preventDefault();

    if (typeof window.estaAutenticadoVonny === 'function' && !window.estaAutenticadoVonny()) {
        window.atualizarInterfaceSessaoVonny();
        return;
    }

    if (typeof window.precisaTrocarSenhaVonny === 'function' && window.precisaTrocarSenhaVonny()) {
        window.atualizarInterfaceSessaoVonny();
        return;
    }

    window.atualizarInterfaceSessaoVonny();

    if (!window.usuarioTemVisaoVonny(moduleName)) {
        var permitida = window.obterPrimeiraVisaoLiberadaVonny();
        if (permitida && permitida !== moduleName) {
            loadModule(permitida);
            return;
        }
        document.getElementById('header-title').innerText = 'Acesso Restrito';
        document.getElementById('app-container').innerHTML = `
            <div class="section-title"><i class="fa-solid fa-lock"></i> Visão Não Liberada</div>
            <p style="opacity: 0.8; font-size: 14px;">Seu usuário não tem permissão para visualizar este módulo.</p>
        `;
        return;
    }

    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    const navKey = moduleName.startsWith('controladoria') ? 'controladoria' : moduleName;
    const activeNav = document.getElementById('nav-' + navKey);
    if (activeNav) activeNav.classList.add('active');

    document.getElementById('header-title').innerText = titles[moduleName] || titles[navKey] || 'Intranet Corporativa';

    if (moduleName === 'historico') {
        document.getElementById('app-container').innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
                <div class="section-title" style="margin-bottom:0;border-bottom:none;padding-bottom:0;">
                    <i class="fa-solid fa-clock-rotate-left"></i> Histórico de Acessos e Movimentações
                </div>
                <button type="button" class="btn-voltar" onclick="loadModule('inicio', event)">
                    <i class="fa-solid fa-house"></i> Página Inicial
                </button>
            </div>
            <div style="border-bottom:2px solid var(--pink-light);margin-bottom:16px;"></div>
            <div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:10px;padding:14px;margin-bottom:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
                <input type="text" id="vnBuscaHist" oninput="window.renderizarHistoricoVonny()" placeholder="Buscar loja, ação ou descrição..." style="flex:1;min-width:200px;padding:8px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:6px;color:inherit;font-size:13px;">
                <select id="vnFiltroTipoHist" onchange="window.renderizarHistoricoVonny()" style="padding:8px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:6px;color:inherit;font-size:13px;">
                    <option value="">Todas as ações</option>
                    <option value="ACESSO">Acessos</option>
                    <option value="ADICIONAR">Adições</option>
                    <option value="EDITAR">Alterações</option>
                    <option value="EXCLUIR">Exclusões</option>
                    <option value="SALVAMENTO">Pontos de Salvamento</option>
                </select>
                <button type="button" onclick="window.limparHistoricoVonny()" style="padding:8px 14px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:13px;font-weight:500;">
                    <i class="fa-solid fa-trash"></i> Limpar Histórico
                </button>
            </div>
            <div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:10px;overflow-y:auto;max-height:65vh;">
                <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13px;">
                    <thead>
                        <tr style="border-bottom:1px solid var(--border-color);position:sticky;top:0;background:var(--bg-card);z-index:1;">
                            <th style="padding:12px 14px;">Data / Hora</th>
                            <th style="padding:12px 14px;">Tipo</th>
                            <th style="padding:12px 14px;">Unidade / Origem</th>
                            <th style="padding:12px 14px;">Descrição</th>
                        </tr>
                    </thead>
                    <tbody id="vnHistoricoCorpo"></tbody>
                </table>
            </div>
        `;
        window.renderizarHistoricoVonny();
        window.registrarHistoricoVonny('ACESSO', 'Acessou a aba Histórico de Acessos e Ações.', 'HISTORICO');
        return;
    }

    if (moduleName === 'inicio') {
        var podeControladoria = window.usuarioTemVisaoVonny('controladoria');
        var podeRecebimento = window.usuarioTemVisaoVonny('recebimento');
        var podeFinanceiro = window.usuarioTemVisaoVonny('financeiro');

        var cardsHtml = '';
        if (podeControladoria) {
            cardsHtml += `
                <div onclick="loadModule('controladoria', event)" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-3px)';" onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)';">
                    <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px;">
                        <div style="width: 44px; height: 44px; background: rgba(228, 40, 126, 0.15); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--primary); font-size: 18px;">
                            <i class="fa-solid fa-shield-halved"></i>
                        </div>
                        <h3 style="font-size: 16px; color: var(--text-main); margin: 0;">Controladoria / Prevenção</h3>
                    </div>
                    <p style="font-size: 12px; color: var(--text-main); opacity: 0.7; margin: 0; line-height: 1.5;">Gestão de inventários, prevenção de perdas e auditoria de unidades.</p>
                </div>
            `;
        }
        if (podeRecebimento) {
            cardsHtml += `
                <div onclick="loadModule('recebimento', event)" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-3px)';" onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)';">
                    <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px;">
                        <div style="width: 44px; height: 44px; background: rgba(228, 40, 126, 0.15); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--primary); font-size: 18px;">
                            <i class="fa-solid fa-boxes-packing"></i>
                        </div>
                        <h3 style="font-size: 16px; color: var(--text-main); margin: 0;">Setor de Recebimento</h3>
                    </div>
                    <p style="font-size: 12px; color: var(--text-main); opacity: 0.7; margin: 0; line-height: 1.5;">Controle unificado de recebimento de mercadorias das 37 lojas.</p>
                </div>
            `;
        }
        if (podeFinanceiro) {
            cardsHtml += `
                <div onclick="loadModule('financeiro', event)" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-3px)';" onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)';">
                    <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px;">
                        <div style="width: 44px; height: 44px; background: rgba(228, 40, 126, 0.15); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--primary); font-size: 18px;">
                            <i class="fa-solid fa-wallet"></i>
                        </div>
                        <h3 style="font-size: 16px; color: var(--text-main); margin: 0;">Planilhas Financeiras</h3>
                    </div>
                    <p style="font-size: 12px; color: var(--text-main); opacity: 0.7; margin: 0; line-height: 1.5;">Acompanhamento de relatórios orçamentários e fluxo corporativo.</p>
                </div>
            `;
        }

        document.getElementById('app-container').innerHTML = `
            <div style="max-width: 1000px; margin: 0 auto; padding: 20px;">
                <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 16px; padding: 30px; margin-bottom: 30px; position: relative; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.08); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 30px;">
                    <div style="flex: 1; min-width: 280px;">
                        <span style="display: inline-block; background: rgba(228, 40, 126, 0.15); color: var(--primary); padding: 6px 16px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 16px;">
                            <i class="fa-solid fa-gem"></i> Portal Oficial Vonný Cosméticos
                        </span>
                        <h2 style="font-size: 26px; color: var(--text-main); margin-bottom: 12px; font-weight: 700;">
                            Olá, Equipe! É um prazer ter você aqui. ✨
                        </h2>
                        <p style="font-size: 14px; color: var(--text-main); opacity: 0.85; line-height: 1.6; margin-bottom: 0;">
                            Este é o seu hub centralizado de inteligência operacional. Navegue com agilidade pelas ferramentas de controle, acompanhe os inventários e acesse as planilhas estratégicas de todas as unidades.
                        </p>
                    </div>
                    <div style="display: flex; flex-direction: column; align-items: center; text-align: center; margin: 0 auto;">
                        <div style="width: 180px; height: auto; max-height: 200px; border-radius: 12px; overflow: hidden; margin-bottom: 6px; box-shadow: 0 6px 20px rgba(0,0,0,0.2);">
                            <img src="assets/serafim.jpg" alt="Avatar Serafim" style="width: 100%; height: auto; object-fit: contain; display: block;" onerror="this.onerror=null; this.src='assets/serafim.png';">
                        </div>
                        <span style="font-size: 12px; font-weight: bold; color: var(--text-main); letter-spacing: 0.5px;">SERAFIM</span>
                        <span style="font-size: 11px; color: var(--text-main); opacity: 0.7;">Será fim das perdas</span>
                    </div>
                </div>
                ${cardsHtml ? `
                    <div style="margin-bottom: 16px; font-size: 14px; font-weight: bold; color: var(--primary); display: flex; align-items: center; gap: 8px;">
                        <i class="fa-solid fa-compass"></i> Acesso Rápido aos Departamentos
                    </div>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px;">
                        ${cardsHtml}
                    </div>
                ` : ''}
            </div>
        `;
        window.registrarHistoricoVonny('ACESSO', 'Acessou o módulo: ' + (titles.inicio || 'Início'), 'INICIO');
        return;
    }

    const caminhos = modulePaths[moduleName] || [`modules/${moduleName}.html`];

    buscarHtmlComFallback(caminhos)
        .then(html => {
            document.getElementById('app-container').innerHTML = html;
            
            if (moduleName === 'controladoria-unidades' && typeof window.initControladoriaLojasVonny === 'function') {
                window.initControladoriaLojasVonny();
            }

            if (moduleName === 'administrativo') {
                if (typeof window.renderizarPontosSalvamentoVonny === 'function') {
                    window.renderizarPontosSalvamentoVonny();
                }
                if (typeof window.renderizarUsuariosVonny === 'function') {
                    window.renderizarUsuariosVonny();
                }
            }
            window.registrarHistoricoVonny('ACESSO', 'Acessou o módulo: ' + (titles[moduleName] || titles[navKey] || moduleName), moduleName.toUpperCase());
        })
        .catch(() => {
            document.getElementById('app-container').innerHTML = `
                <div class="section-title"><i class="fa-solid fa-triangle-exclamation"></i> Módulo em Desenvolvimento</div>
                <p style="opacity: 0.8; font-size: 14px;">O conteúdo para este departamento está sendo estruturado.</p>
            `;
        });
}

function abrirAgendaControladoria() {
    loadModule('controladoria-agenda');
}

function abrirPainelLojas() {
    loadModule('controladoria-unidades');
}

function voltarMenuControladoria() {
    loadModule('controladoria');
}

function toggleTheme() {
    const html = document.documentElement;
    const themeIcon = document.getElementById('themeIcon');
    const themeText = document.getElementById('themeText');

    if (html.getAttribute('data-theme') === 'dark') {
        html.setAttribute('data-theme', 'light');
        if (themeIcon) themeIcon.className = 'fa-solid fa-moon';
        if (themeText) themeText.innerText = 'Modo Escuro';
    } else {
        html.setAttribute('data-theme', 'dark');
        if (themeIcon) themeIcon.className = 'fa-solid fa-sun';
        if (themeText) themeText.innerText = 'Modo Claro';
    }
}

async function vnInicializar() {
    // Elimina dados de autenticação legados, sem alterar lojas ou histórico.
    try {
        ['vonny_intranet_usuarios_v1','vn_usuario_logado'].forEach(function(k){localStorage.removeItem(k);});
        ['vonny_intranet_sessao_v1','vn_sessao_ativa_v1'].forEach(function(k){sessionStorage.removeItem(k);});
    } catch(e) { console.error(e); }
    var campo = document.getElementById('vnLoginUsuario');
    if(campo) { campo.placeholder='E-mail cadastrado'; campo.type='email'; }
    window.atualizarInterfaceSessaoVonny();
    var db = obterClienteSupabase();
    if(!db) { vnErro('vnLoginErro','Supabase não carregado. Confira a configuração e a ordem dos scripts.'); return; }
    db.auth.onAuthStateChange(function(event, session) {
        if (event === 'PASSWORD_RECOVERY') vnRecuperacao = true;
        if (event === 'SIGNED_OUT') { vnLimparSessao(); return; }
        if (event === 'INITIAL_SESSION' || event === 'PASSWORD_RECOVERY') {
            if (!session) return;
            setTimeout(async function(){
                if (vnSessaoEmRestauracao) return;
                vnSessaoEmRestauracao = true;
                try { await vnRestaurarSessao(true); }
                catch(e) { console.error(e); vnLimparSessao(); vnErro('vnLoginErro','Não foi possível restaurar a sessão.'); }
                finally { vnSessaoEmRestauracao = false; }
            },0);
        }
    });
}
if (document.readyState === 'complete') vnInicializar();
else window.addEventListener('load', vnInicializar, {once:true});

/* #endregion */

/* ==========================================================================
   #region 11. MÓDULO RECEBIMENTO & VISUALIZADOR DE PLANILHAS
   ========================================================================== */

window.irParaLojasRecebimento = function() {
    var menu = document.getElementById('recebimento-menu');
    var lojas = document.getElementById('recebimento-lojas');
    var vis = document.getElementById('recebimento-visualizar');
    var avarias = document.getElementById('recebimento-avarias');
    var breadcrumb = document.getElementById('recebimentoBreadcrumb');
    if (menu) menu.style.display = 'none';
    if (vis) vis.style.display = 'none';
    if (avarias) avarias.style.display = 'none';
    if (lojas) lojas.style.display = 'flex';
    if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span> &gt; <span>Recebimento de Mercadorias</span>';
};

window.voltarParaMenuRecebimento = function() {
    var menu = document.getElementById('recebimento-menu');
    var lojas = document.getElementById('recebimento-lojas');
    var avarias = document.getElementById('recebimento-avarias');
    var vis = document.getElementById('recebimento-visualizar');
    if (lojas) lojas.style.display = 'none';
    if (avarias) avarias.style.display = 'none';
    if (vis) vis.style.display = 'none';
    if (menu) menu.style.display = 'block';
    var breadcrumb = document.getElementById('recebimentoBreadcrumb');
    if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span>';
};

window.voltarParaLojasRecebimento = function() {
    if (window._recVisTimer) clearTimeout(window._recVisTimer);
    var vis = document.getElementById('recebimento-visualizar');
    var iframe = document.getElementById('recVisIframe');
    if (iframe) iframe.src = '';
    if (vis) vis.style.display = 'none';
    window.irParaLojasRecebimento();
};

window.irParaAvariasRecebimento = function() {
    var menu = document.getElementById('recebimento-menu');
    var avarias = document.getElementById('recebimento-avarias');
    var breadcrumb = document.getElementById('recebimentoBreadcrumb');
    if (menu) menu.style.display = 'none';
    if (avarias) avarias.style.display = 'flex';
    if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span> &gt; <span>Avarias / Vencimentos / Furtos</span>';
};

window.filtrarCardsRecebimento = function() {
    var v = function(id) { var e = document.getElementById(id); return e ? e.value.toLowerCase().trim() : ''; };
    var termo = v('filtroBusca');
    var regSel = v('filtroRegional');
    var regiaoMacroSel = v('filtroRegiaoMacro');
    var gerSel = v('filtroGerente');
    var estSel = v('filtroEstado');

    var cards = document.getElementsByClassName('loja-item');

    for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var textoCard = card.innerText.toLowerCase();
        var regional = (card.getAttribute('data-regional') || '').toLowerCase().trim();
        var regiaoMacro = (card.getAttribute('data-regiao') || '').toLowerCase().trim();
        var gerente = (card.getAttribute('data-gerente') || '').toLowerCase().trim();
        var estado = (card.getAttribute('data-estado') || '').toLowerCase().trim();

        var matchBusca = (termo === "" || textoCard.indexOf(termo) > -1);
        var matchReg = (regSel === "" || regional === regSel);
        var matchRegiaoMacro = (regiaoMacroSel === "" || regiaoMacro === regiaoMacroSel);
        var matchGer = (gerSel === "" || gerente === gerSel);
        var matchEst = (estSel === "" || estado === estSel);

        card.style.display = (matchBusca && matchReg && matchRegiaoMacro && matchGer && matchEst) ? "flex" : "none";
    }
};

window.limparFiltrosRecebimento = function() {
    ['filtroBusca', 'filtroRegional', 'filtroRegiaoMacro', 'filtroGerente', 'filtroEstado'].forEach(function(id) {
        var e = document.getElementById(id);
        if (e) e.value = '';
    });
    window.filtrarCardsRecebimento();
};

window.abrirRecebimentoLoja = function(btn) {
    if (!btn) return;
    if (window._recVisTimer) clearTimeout(window._recVisTimer);

    var cod = (btn.getAttribute('data-loja') || '').trim();
    var nome = btn.getAttribute('data-nome') || cod;
    var regional = btn.getAttribute('data-regional') || '';
    var uf = btn.getAttribute('data-uf') || '';
    var editor = btn.getAttribute('data-editor') || '#';

    var elLojas = document.getElementById('recebimento-lojas');
    var elVis = document.getElementById('recebimento-visualizar');
    var elTitulo = document.getElementById('recVisTitulo');
    var elLinkEditor = document.getElementById('recVisLinkEditor');
    var elBotaoAbrir = document.getElementById('recVisBotaoAbrir');
    var elBreadcrumb = document.getElementById('recebimentoBreadcrumb');
    var iframe = document.getElementById('recVisIframe');
    var aviso = document.getElementById('recVisAviso');
    var loading = document.getElementById('recVisLoading');

    if (elLojas) elLojas.style.display = 'none';
    if (elVis) elVis.style.display = 'flex';
    if (elTitulo) elTitulo.textContent = nome + ' (' + regional + ' | UF: ' + uf + ')';
    if (elLinkEditor) elLinkEditor.href = editor;
    if (elBotaoAbrir) elBotaoAbrir.href = editor;
    if (elBreadcrumb) {
        elBreadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span> &gt; <span>' + escaparHtmlEmail(nome) + '</span>';
    }

    if (aviso) aviso.style.display = 'none';
    if (iframe) {
        iframe.style.visibility = 'hidden';
        iframe.style.display = 'none';
        iframe.onload = function() {
            if (window._recVisTimer) clearTimeout(window._recVisTimer);
            if (loading) loading.style.display = 'none';
            iframe.style.visibility = 'visible';
        };
        iframe.onerror = function() {
            if (window._recVisTimer) clearTimeout(window._recVisTimer);
            if (loading) loading.style.display = 'none';
            iframe.style.display = 'none';
            if (aviso) aviso.style.display = 'flex';
        };
        iframe.src = '';
    }
    if (loading) loading.style.display = 'flex';

    window._recVisTimer = setTimeout(function() {
        if (loading && loading.style.display !== 'none') {
            loading.style.display = 'none';
            if (iframe && iframe.src && iframe.src !== window.location.href) {
                iframe.style.visibility = 'visible';
            } else if (aviso) {
                aviso.style.display = 'flex';
            }
        }
    }, 8000);

    buscarHtmlComFallback(['modules/Recebimento/recebimento-links.json', 'modules/recebimento-links.json'])
        .then(function(textoJson) {
            var mapa = JSON.parse(textoJson);
            var pubUrl = (mapa && mapa[cod] ? String(mapa[cod]) : '').trim();
            if (pubUrl && iframe) {
                iframe.style.display = 'block';
                iframe.src = pubUrl;
            } else {
                if (window._recVisTimer) clearTimeout(window._recVisTimer);
                if (loading) loading.style.display = 'none';
                if (aviso) aviso.style.display = 'flex';
            }
        })
        .catch(function(err) {
            console.error('Erro ao carregar recebimento-links.json:', err);
            if (window._recVisTimer) clearTimeout(window._recVisTimer);
            if (loading) loading.style.display = 'none';
            if (aviso) aviso.style.display = 'flex';
        });

    window.registrarHistoricoVonny('ACESSO', 'Abriu planilha de recebimento da loja ' + nome + ' (' + cod + ').', cod);
};

window.abrirModalRecebimento = function(nomeLoja, regional, uf, urlPlanilha) {
    var elNome = document.getElementById('modalLojaNome');
    var elDet = document.getElementById('modalLojaDetalhes');
    var elLink = document.getElementById('modalLinkPlanilha');
    var elModal = document.getElementById('modalRecebimento');
    if (elNome) elNome.innerText = nomeLoja;
    if (elDet) elDet.innerText = regional + ' | UF: ' + uf;
    if (elLink) elLink.href = urlPlanilha;
    if (elModal) elModal.style.display = 'flex';
};

window.fecharModalRecebimento = function() {
    var elModal = document.getElementById('modalRecebimento');
    if (elModal) elModal.style.display = 'none';
};

/* #endregion */

/* ==========================================================================
   #region 12. MÓDULO CONTROLADORIA — UNIDADES, CRUD E FILTROS DINÂMICOS
   ========================================================================== */

window.initControladoriaLojasVonny = function() {
    var W = window;
    var $ = function(id) { return document.getElementById(id); };
    var STORAGE_LOJAS = window._VN_LOJAS_CUSTOM_KEY || 'vonny_controladoria_lojas_v7';

    function salvarLojas(lista) {
        try {
            localStorage.setItem(STORAGE_LOJAS, JSON.stringify(Array.isArray(lista) ? lista : []));
        } catch (e) {
            console.error('Erro ao salvar lista de lojas:', e);
        }
    }

    function formatarRegionalComResponsavel(regTexto, nomeLoja) {
        var lojaUpper = String(nomeLoja || '').toUpperCase();
        var regLower = String(regTexto || '').toLowerCase();

        if (lojaUpper.indexOf('SALVADOR') !== -1 || regLower.indexOf('3') !== -1 || regLower.indexOf('joão') !== -1 || regLower.indexOf('joao') !== -1) {
            return 'Regional 3 - João';
        }
        if (regLower.indexOf('2') !== -1 || regLower.indexOf('wagner') !== -1 || regLower.indexOf('anderson') !== -1) {
            return 'Regional 2 - Wagner';
        }
        return 'Regional 1 - Luciana';
    }

    function obterResponsavelRegional(regCompleta) {
        if (regCompleta.indexOf('Regional 3') !== -1) return 'João';
        if (regCompleta.indexOf('Regional 2') !== -1) return 'Wagner';
        return 'Luciana';
    }

    function obterGerenteProduto(regCompleta) {
        if (regCompleta.indexOf('Regional 1') !== -1) return 'Anderson';
        if (regCompleta.indexOf('Regional 2') !== -1) return 'Clodes';
        return '—';
    }

    function parseDataBR(str) {
        var m = (str || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        if (!m) return { ano: '', mes: '', num: 0, dateObj: null };
        var ano = m[3], mes = m[2], dia = m[1];
        return {
            ano: ano,
            mes: mes,
            num: parseInt(ano + mes, 10),
            dateObj: new Date(parseInt(ano, 10), parseInt(mes, 10) - 1, parseInt(dia, 10))
        };
    }

    function processarStatusInauguracaoAutomatico(lista) {
        var hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        return lista.map(function(loja) {
            var stUpper = (loja.status || 'ATIVO').toUpperCase().trim();
            if (stUpper === 'A INAUGURAR' && loja.inauguracao) {
                var p = parseDataBR(loja.inauguracao);
                if (p.dateObj && p.dateObj <= hoje) {
                    loja.status = 'ATIVO';
                }
            }
            return loja;
        });
    }

    function obterLojas() {
        var padrao37 = [
            { uid: "l_b001", codigo: "B001", nome: "ARICANDUVA", numero: "01", inauguracao: "30/10/2019", reinauguracao: "", encerramento: "", loja: "B001-ARICANDUVA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "03490-000", regiao: "SUDESTE", referencia: "VILA CALIFÓRNIA" },
            { uid: "l_b002", codigo: "B002", nome: "SÃO JOSÉ DOS CAMPOS", numero: "02", inauguracao: "30/07/2020", reinauguracao: "", encerramento: "", loja: "B002-SÃO JOSÉ DOS CAMPOS", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "12237-823", regiao: "SUDESTE", referencia: "PALMEIRAS DE SÃO JOSÉ" },
            { uid: "l_b003", codigo: "B003", nome: "OSASCO", numero: "03", inauguracao: "01/09/2021", reinauguracao: "", encerramento: "01/03/2025", loja: "B003-OSASCO", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "06013-003", regiao: "SUDESTE", referencia: "CENTRO" },
            { uid: "l_b004e", codigo: "B004E", nome: "SANTO AMARO", numero: "4E", inauguracao: "28/09/2021", reinauguracao: "", encerramento: "17/04/2023", loja: "B004E-SANTO AMARO", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "SANTO AMARO" },
            { uid: "l_b004", codigo: "B004", nome: "RAGUEB CHOHFI", numero: "04", inauguracao: "12/07/2023", reinauguracao: "", encerramento: "30/04/2024", loja: "B004-RAGUEB CHOHFI", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "PARQUE BOA ESPERANÇA" },
            { uid: "l_b005e", codigo: "B005E", nome: "GUARULHOS", numero: "5E", inauguracao: "20/10/2021", reinauguracao: "02/05/2023", encerramento: "05/08/2023", loja: "B005E-GUARULHOS", status: "ENCERRADA", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "CENTRO" },
            { uid: "l_b006", codigo: "B006", nome: "SÃO BERNARDO DO CAMPO", numero: "06", inauguracao: "30/11/2021", reinauguracao: "", encerramento: "", loja: "B006-SÃO BERNARDO DO CAMPO", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "09710-000", regiao: "SUDESTE", referencia: "CENTRO" },
            { uid: "l_b007", codigo: "B007", nome: "PINHEIROS", numero: "07", inauguracao: "02/05/2022", reinauguracao: "", encerramento: "", loja: "B007-PINHEIROS", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "05405-250", regiao: "SUDESTE", referencia: "PINHEIROS" },
            { uid: "l_b008", codigo: "B008", nome: "CARAPICUÍBA", numero: "08", inauguracao: "16/02/2022", reinauguracao: "", encerramento: "", loja: "B008-CARAPICUÍBA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "06311-000", regiao: "SUDESTE", referencia: "CENTRO" },
            { uid: "l_b009", codigo: "B009", nome: "TATUAPÉ", numero: "09", inauguracao: "23/03/2022", reinauguracao: "", encerramento: "", loja: "B009-TATUAPÉ", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "03307-005", regiao: "SUDESTE", referencia: "TATUAPÉ" },
            { uid: "l_b010", codigo: "B010", nome: "BRÁS", numero: "10", inauguracao: "25/10/2022", reinauguracao: "", encerramento: "", loja: "B010-BRÁS", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "03001-000", regiao: "SUDESTE", referencia: "BRAS" },
            { uid: "l_b011", codigo: "B011", nome: "SÃO MIGUEL", numero: "11", inauguracao: "22/11/2022", reinauguracao: "", encerramento: "", loja: "B011-SÃO MIGUEL", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "08010-090", regiao: "SUDESTE", referencia: "SAO MIGUEL PAULISTA" },
            { uid: "l_b012", codigo: "B012", nome: "BRÁS II", numero: "12", inauguracao: "25/04/2023", reinauguracao: "", encerramento: "", loja: "B012-BRÁS II", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "03012-020", regiao: "SUDESTE", referencia: "BRAS" },
            { uid: "l_b013", codigo: "B013", nome: "FLORIANOPOLIS", numero: "13", inauguracao: "21/11/2023", reinauguracao: "", encerramento: "", loja: "B013-FLORIANOPOLIS", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88010-010", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b014", codigo: "B014", nome: "BLUMENAU", numero: "14", inauguracao: "23/11/2023", reinauguracao: "", encerramento: "01/03/2025", loja: "B014-BLUMENAU", status: "ENCERRADA", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "89010-003", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b015", codigo: "B015", nome: "PORTO ALEGRE", numero: "15", inauguracao: "30/11/2023", reinauguracao: "", encerramento: "", loja: "B015-PORTO ALEGRE", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-011", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b016", codigo: "B016", nome: "BALNEÁRIO CAMBORIÚ", numero: "16", inauguracao: "03/01/2024", reinauguracao: "", encerramento: "", loja: "B016-BALNEÁRIO CAMBORIÚ", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "SANTA CATARINA", estado2: "SC", cep: "88330-053", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b017", codigo: "B017", nome: "SAO LEOPOLDO", numero: "17", inauguracao: "12/03/2024", reinauguracao: "", encerramento: "", loja: "B017-SAO LEOPOLDO", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "93020-190", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b018", codigo: "B018", nome: "SÃO BERNARDO DO CAMPO 2", numero: "18", inauguracao: "03/09/2024", reinauguracao: "", encerramento: "", loja: "B018-SÃO BERNARDO DO CAMPO 2", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "09710-012", regiao: "SUDESTE", referencia: "CENTRO" },
            { uid: "l_b019", codigo: "B019", nome: "GOIANIA", numero: "19", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B019-GOIANIA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "GOIAS", estado2: "GO", cep: "74505-010", regiao: "CENTRO-OESTE", referencia: "SET CAMPINAS" },
            { uid: "l_b020", codigo: "B020", nome: "PORTO ALEGRE 2", numero: "20", inauguracao: "03/12/2024", reinauguracao: "", encerramento: "", loja: "B020-PORTO ALEGRE 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-002", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b021", codigo: "B021", nome: "PORTO ALEGRE 3", numero: "21", inauguracao: "25/03/2025", reinauguracao: "", encerramento: "", loja: "B021-PORTO ALEGRE 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-015", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b022", codigo: "B022", nome: "CURITIBA", numero: "22", inauguracao: "04/02/2025", reinauguracao: "", encerramento: "", loja: "B022-CURITIBA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "80020-080", regiao: "SUL", referencia: "CENTRO" },
            { uid: "l_b023", codigo: "B023", nome: "PORTO ALEGRE 4", numero: "23", inauguracao: "22/07/2025", reinauguracao: "", encerramento: "", loja: "B023-PORTO ALEGRE 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-001", regiao: "SUL", referencia: "CENTRO HISTORICO" },
            { uid: "l_b024", codigo: "B024", nome: "FORTALEZA", numero: "24", inauguracao: "08/10/2025", reinauguracao: "", encerramento: "", loja: "B024-FORTALEZA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60176-065", regiao: "NORDESTE", referencia: "PAPICU" },
            { uid: "l_b025", codigo: "B025", nome: "SALVADOR", numero: "25", inauguracao: "04/03/2026", reinauguracao: "", encerramento: "", loja: "B025-SALVADOR", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41820-021", regiao: "NORDESTE", referencia: "CAMINHO DAS ARVORES" },
            { uid: "l_b026", codigo: "B026", nome: "SALVADOR 2", numero: "26", inauguracao: "16/12/2025", reinauguracao: "", encerramento: "", loja: "B026-SALVADOR 2", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "41505-220", regiao: "NORDESTE", referencia: "CASSANGE" },
            { uid: "l_b027", codigo: "B027", nome: "OLINDA", numero: "27", inauguracao: "28/04/2026", reinauguracao: "", encerramento: "", loja: "B027-OLINDA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "53130-645", regiao: "NORDESTE", referencia: "CASA CAIADA" },
            { uid: "l_b028", codigo: "B028", nome: "MARINGA", numero: "28", inauguracao: "28/10/2025", reinauguracao: "", encerramento: "", loja: "B028-MARINGA", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "PARANÁ", estado2: "PR", cep: "87013-120", regiao: "SUL", referencia: "ZONA 01" },
            { uid: "l_b029", codigo: "B029", nome: "NATAL", numero: "29", inauguracao: "05/05/2026", reinauguracao: "", encerramento: "", loja: "B029-NATAL", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "RIO GRANDE DO NORTE", estado2: "RN", cep: "59015-900", regiao: "NORDESTE", referencia: "TIROL" },
            { uid: "l_b030", codigo: "B030", nome: "AV PAULISTA", numero: "30", inauguracao: "18/06/2026", reinauguracao: "", encerramento: "", loja: "B030-AV PAULISTA", status: "ATIVO", regional: "Regional 2 - Wagner", estado: "SÃO PAULO", estado2: "SP", cep: "01311-200", regiao: "SUDESTE", referencia: "AV. PAULISTA" },
            { uid: "l_b031", codigo: "B031", nome: "FORTALEZA 2", numero: "31", inauguracao: "11/06/2026", reinauguracao: "", encerramento: "", loja: "B031-FORTALEZA 2", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60025-100", regiao: "NORDESTE", referencia: "CENTRO" },
            { uid: "l_b032", codigo: "B032", nome: "SALVADOR 3", numero: "32", inauguracao: "25/09/2026", reinauguracao: "", encerramento: "", loja: "B032-SALVADOR 3", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40140-400", regiao: "NORDESTE", referencia: "SHOPPING BARRA" },
            { uid: "l_b033", codigo: "B033", nome: "RECIFE", numero: "33", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B033-RECIFE", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "PERNAMBUCO", estado2: "PE", cep: "50110-000", regiao: "NORDESTE", referencia: "SHOPPING TACARUNA" },
            { uid: "l_b034", codigo: "B034", nome: "SALVADOR 4", numero: "34", inauguracao: "15/10/2026", reinauguracao: "", encerramento: "", loja: "B034-SALVADOR 4", status: "ATIVO", regional: "Regional 3 - João", estado: "BAHIA", estado2: "BA", cep: "40285-600", regiao: "NORDESTE", referencia: "BONOCÔ" },
            { uid: "l_b035", codigo: "B035", nome: "FORTALEZA 3", numero: "35", inauguracao: "29/10/2026", reinauguracao: "", encerramento: "", loja: "B035-FORTALEZA 3", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60355-512", regiao: "NORDESTE", referencia: "RIO MAR KENNEDY" },
            { uid: "l_b036", codigo: "B036", nome: "FORTALEZA 4", numero: "36", inauguracao: "11/11/2026", reinauguracao: "", encerramento: "", loja: "B036-FORTALEZA 4", status: "ATIVO", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60020-030", regiao: "NORDESTE", referencia: "CENTRO II" },
            { uid: "l_b037", codigo: "B037", nome: "FORTALEZA 5", numero: "37", inauguracao: "01/01/2030", reinauguracao: "", encerramento: "", loja: "B037-FORTALEZA 5", status: "A INAUGURAR", regional: "Regional 1 - Luciana", estado: "CEARÁ", estado2: "CE", cep: "60740-020", regiao: "NORDESTE", referencia: "PARANGABA" }
        ];

        try {
            var raw = localStorage.getItem(STORAGE_LOJAS);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    var processadas = parsed.map(function(item) {
                        var regFormatada = formatarRegionalComResponsavel(item.regional, item.nome);
                        item.regional = regFormatada;
                        item.gerente = obterResponsavelRegional(regFormatada);
                        item.gerenteProduto = obterGerenteProduto(regFormatada);
                        return item;
                    });
                    return processarStatusInauguracaoAutomatico(processadas);
                }
            }
        } catch (e) {}

        var padraoProc = padrao37.map(function(item) {
            item.gerente = obterResponsavelRegional(item.regional);
            item.gerenteProduto = obterGerenteProduto(item.regional);
            return item;
        });
        var finalPadrao = processarStatusInauguracaoAutomatico(padraoProc);
        salvarLojas(finalPadrao);
        return finalPadrao;
    }

    W.atualizarGerenteProdutoNoModal = function() {
        var selReg = $('vnNovaLojaRegional');
        var campoGp = $('vnNovaLojaGerenteProd');
        if (selReg && campoGp) {
            campoGp.value = obterGerenteProduto(selReg.value);
        }
    };

    function garantirInterfaceFiltrosEModais() {
        var selRegional = $('filtroRegional');
        if (selRegional) {
            var valorAtual = selRegional.value;
            selRegional.innerHTML =
                '<option value="">Todas as Regionais</option>' +
                '<option value="Regional 1 - Luciana">Regional 1 - Luciana</option>' +
                '<option value="Regional 2 - Wagner">Regional 2 - Wagner</option>' +
                '<option value="Regional 3 - João">Regional 3 - João</option>';
            selRegional.value = valorAtual;
        }

        var containerFiltros = selRegional ? selRegional.closest('div') : null;
        if (containerFiltros && !$('filtroGerenteProduto')) {
            var divGp = document.createElement('div');
            divGp.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
            divGp.innerHTML =
                '<label style="font-size:11px;font-weight:600;opacity:0.8;">Gerente de Produto</label>' +
                '<select id="filtroGerenteProduto" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                    '<option value="">Todos os Gerentes</option>' +
                    '<option value="anderson">Anderson</option>' +
                    '<option value="clodes">Clodes</option>' +
                '</select>';
            containerFiltros.parentNode.insertBefore(divGp, containerFiltros.nextSibling);
        }

        var topoAcoes = document.querySelector('.section-title') || document.querySelector('#app-container');
        if (topoAcoes && !$('vnBtnIncluirLojaNova')) {
            var barraBtn = document.createElement('div');
            barraBtn.style.cssText = 'margin: 12px 0; display:flex; gap:10px; flex-wrap:wrap;';
            barraBtn.innerHTML =
                '<button type="button" id="vnBtnIncluirLojaNova" onclick="window.abrirModalIncluirLojaVonny()" style="padding:9px 16px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;font-size:13px;display:flex;align-items:center;gap:6px;">' +
                    '<i class="fa-solid fa-plus"></i> Incluir Nova Unidade' +
                '</button>';
            topoAcoes.parentNode.insertBefore(barraBtn, topoAcoes.nextSibling);
        }

        if ($('vnModalNovaLojaOverlay')) {
            $('vnModalNovaLojaOverlay').remove();
        }

        var modalDiv = document.createElement('div');
        modalDiv.id = 'vnModalNovaLojaOverlay';
        modalDiv.style.cssText = 'display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.65);z-index:9999;align-items:center;justify-content:center;padding:15px;';
        modalDiv.innerHTML =
            '<div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;width:100%;max-width:680px;padding:24px;box-shadow:0 10px 30px rgba(0,0,0,0.4);max-height:92vh;overflow-y:auto;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;border-bottom:1px solid var(--border-color);padding-bottom:12px;">' +
                    '<h3 id="vnModalLojaTitulo" style="margin:0;font-size:18px;color:var(--primary);"><i class="fa-solid fa-store"></i> Incluir Nova Unidade</h3>' +
                    '<button type="button" onclick="window.fecharModalIncluirLojaVonny()" style="background:none;border:none;font-size:18px;cursor:pointer;color:inherit;"><i class="fa-solid fa-xmark"></i></button>' +
                '</div>' +
                '<form id="vnFormIncluirLoja" onsubmit="window.salvarNovaLojaVonny(event)" style="display:flex;flex-direction:column;gap:12px;">' +
                    '<input type="hidden" id="vnNovaLojaUid">' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr 2fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Código *</label>' +
                            '<input type="text" id="vnNovaLojaCod" placeholder="Ex: B038" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Número *</label>' +
                            '<input type="text" id="vnNovaLojaNum" placeholder="Ex: 38" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Nome da Unidade *</label>' +
                            '<input type="text" id="vnNovaLojaNome" placeholder="Ex: FORTALEZA 6" required style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Status</label>' +
                            '<select id="vnNovaLojaStatus" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                                '<option value="ATIVO">ATIVO</option>' +
                                '<option value="A INAUGURAR">A INAUGURAR</option>' +
                                '<option value="ENCERRADA">ENCERRADA</option>' +
                            '</select>' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Regional / Responsável</label>' +
                            '<select id="vnNovaLojaRegional" onchange="window.atualizarGerenteProdutoNoModal()" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                                '<option value="Regional 1 - Luciana">Regional 1 - Luciana</option>' +
                                '<option value="Regional 2 - Wagner">Regional 2 - Wagner</option>' +
                                '<option value="Regional 3 - João">Regional 3 - João</option>' +
                            '</select>' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Gerente de Produto</label>' +
                            '<input type="text" id="vnNovaLojaGerenteProd" readonly style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:rgba(255,255,255,0.05);color:var(--primary);font-weight:600;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Data Inauguração</label>' +
                            '<input type="text" id="vnNovaLojaInaug" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Data Reinauguração</label>' +
                            '<input type="text" id="vnNovaLojaReinaug" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Data Encerramento</label>' +
                            '<input type="text" id="vnNovaLojaEnc" placeholder="DD/MM/AAAA" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:2fr 1fr 1.5fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Estado (Nome Completo)</label>' +
                            '<input type="text" id="vnNovaLojaEstado" placeholder="Ex: CEARÁ" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Sigla (UF)</label>' +
                            '<input type="text" id="vnNovaLojaUF" placeholder="Ex: CE" maxlength="2" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Região Macro</label>' +
                            '<select id="vnNovaLojaRegiao" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                                '<option value="">Selecione...</option>' +
                                '<option value="NORTE">NORTE</option>' +
                                '<option value="NORDESTE">NORDESTE</option>' +
                                '<option value="CENTRO-OESTE">CENTRO-OESTE</option>' +
                                '<option value="SUDESTE">SUDESTE</option>' +
                                '<option value="SUL">SUL</option>' +
                            '</select>' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 2fr;gap:10px;">' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">CEP</label>' +
                            '<input type="text" id="vnNovaLojaCep" placeholder="00000-000" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            '<label style="font-size:12px;font-weight:600;">Referência / Bairro</label>' +
                            '<input type="text" id="vnNovaLojaRef" placeholder="Ex: CENTRO / SHOPPING" style="padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;">' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);">' +
                        '<button type="button" onclick="window.fecharModalIncluirLojaVonny()" style="padding:8px 16px;background:none;border:1px solid var(--border-color);border-radius:6px;cursor:pointer;color:inherit;">Cancelar</button>' +
                        '<button type="submit" style="padding:8px 20px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;"><i class="fa-solid fa-check"></i> Salvar Unidade</button>' +
                    '</div>' +
                '</form>' +
            '</div>';
        document.body.appendChild(modalDiv);

        if (!$('vnBarraFiltroInauguracao')) {
            var refContainer = selRegional ? selRegional.closest('div').parentNode : null;
            if (refContainer) {
                var divDatas = document.createElement('div');
                divDatas.id = 'vnBarraFiltroInauguracao';
                divDatas.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);width:100%;';
                divDatas.innerHTML =
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Tipo de Data</label>' +
                        '<select id="filtroTipoData" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="inauguracao">Data de Inauguração</option>' +
                            '<option value="encerramento">Data de Encerramento</option>' +
                        '</select>' +
                    '</div>' +
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Modo de Período</label>' +
                        '<select id="filtroModoPeriodo" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="exato">Apenas no mês/ano selecionado</option>' +
                            '<option value="ate">Desde o começo até este período</option>' +
                        '</select>' +
                    '</div>' +
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Mês</label>' +
                        '<select id="filtroMes" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="">Todos os Meses</option>' +
                            '<option value="01">Janeiro</option>' +
                            '<option value="02">Fevereiro</option>' +
                            '<option value="03">Março</option>' +
                            '<option value="04">Abril</option>' +
                            '<option value="05">Maio</option>' +
                            '<option value="06">Junho</option>' +
                            '<option value="07">Julho</option>' +
                            '<option value="08">Agosto</option>' +
                            '<option value="09">Setembro</option>' +
                            '<option value="10">Outubro</option>' +
                            '<option value="11">Novembro</option>' +
                            '<option value="12">Dezembro</option>' +
                        '</select>' +
                    '</div>' +
                    '<div style="display:flex;flex-direction:column;gap:4px;">' +
                        '<label style="font-size:11px;font-weight:600;opacity:0.8;">Ano</label>' +
                        '<select id="filtroAno" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:inherit;font-size:13px;">' +
                            '<option value="">Todos os Anos</option>' +
                            '<option value="2019">2019</option>' +
                            '<option value="2020">2020</option>' +
                            '<option value="2021">2021</option>' +
                            '<option value="2022">2022</option>' +
                            '<option value="2023">2023</option>' +
                            '<option value="2024">2024</option>' +
                            '<option value="2025">2025</option>' +
                            '<option value="2026">2026</option>' +
                            '<option value="2030">2030</option>' +
                        '</select>' +
                    '</div>' +
                    '<div id="vnResumoPeriodoInfo" style="font-size:12px;opacity:0.8;padding-bottom:8px;"></div>';

                refContainer.appendChild(divDatas);
            }
        }

        document.querySelectorAll('#app-container button').forEach(function(btn) {
            if ((btn.textContent || '').toLowerCase().indexOf('limpar filtro') !== -1) {
                btn.onclick = function(e) {
                    if (e) e.preventDefault();
                    W.limparFiltrosLojasVonny();
                };
            }
        });
    }

    W.abrirModalIncluirLojaVonny = function() {
        var overlay = $('vnModalNovaLojaOverlay');
        var titulo = $('vnModalLojaTitulo');
        if (titulo) titulo.innerHTML = '<i class="fa-solid fa-plus"></i> Incluir Nova Unidade';
        if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = '';
        if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = '';
        if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = '';
        if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = '';
        if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = 'ATIVO';
        if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = 'Regional 1 - Luciana';
        if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = '';
        if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = '';
        if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = '';
        if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = '';
        if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = '';
        if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = '';
        if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = '';
        if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = '';
        W.atualizarGerenteProdutoNoModal();
        if (overlay) overlay.style.display = 'flex';
    };

    W.fecharModalIncluirLojaVonny = function() {
        var overlay = $('vnModalNovaLojaOverlay');
        if (overlay) overlay.style.display = 'none';
    };

    W.salvarNovaLojaVonny = function(e) {
        if (e) e.preventDefault();
        var uidEdicao = ($('vnNovaLojaUid') || { value: '' }).value.trim();
        var codigo = ($('vnNovaLojaCod') || { value: '' }).value.trim().toUpperCase();
        var numero = ($('vnNovaLojaNum') || { value: '' }).value.trim();
        var nome = ($('vnNovaLojaNome') || { value: '' }).value.trim().toUpperCase();
        var status = ($('vnNovaLojaStatus') || { value: 'ATIVO' }).value.toUpperCase();
        var regional = ($('vnNovaLojaRegional') || { value: 'Regional 1 - Luciana' }).value;
        var inauguracao = ($('vnNovaLojaInaug') || { value: '' }).value.trim();
        var reinauguracao = ($('vnNovaLojaReinaug') || { value: '' }).value.trim();
        var encerramento = ($('vnNovaLojaEnc') || { value: '' }).value.trim();
        var estado = ($('vnNovaLojaEstado') || { value: '' }).value.trim().toUpperCase();
        var uf = ($('vnNovaLojaUF') || { value: '' }).value.trim().toUpperCase();
        var regiao = ($('vnNovaLojaRegiao') || { value: '' }).value.trim().toUpperCase();
        var cep = ($('vnNovaLojaCep') || { value: '' }).value.trim();
        var referencia = ($('vnNovaLojaRef') || { value: '' }).value.trim().toUpperCase();

        if (!codigo || !nome || !numero) {
            alert('Preencha os campos obrigatórios (Código, Número e Nome).');
            return;
        }

        var lojas = obterLojas();
        var regFormatada = formatarRegionalComResponsavel(regional, nome);
        var gerenteResp = obterResponsavelRegional(regFormatada);
        var gerenteProd = obterGerenteProduto(regFormatada);

        if (uidEdicao) {
            var idx = lojas.findIndex(function(l) { return l.uid === uidEdicao; });
            if (idx !== -1) {
                lojas[idx].codigo = codigo;
                lojas[idx].numero = numero;
                lojas[idx].nome = nome;
                lojas[idx].status = status;
                lojas[idx].regional = regFormatada;
                lojas[idx].gerente = gerenteResp;
                lojas[idx].gerenteProduto = gerenteProd;
                lojas[idx].inauguracao = inauguracao;
                lojas[idx].reinauguracao = reinauguracao;
                lojas[idx].encerramento = encerramento;
                lojas[idx].estado = estado || uf;
                lojas[idx].estado2 = uf;
                lojas[idx].regiao = regiao;
                lojas[idx].cep = cep;
                lojas[idx].referencia = referencia;
                lojas[idx].loja = codigo + '-' + nome;
            }
        } else {
            var novaLoja = {
                uid: 'l_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                codigo: codigo,
                numero: numero,
                nome: nome,
                status: status,
                regional: regFormatada,
                gerente: gerenteResp,
                gerenteProduto: gerenteProd,
                inauguracao: inauguracao,
                reinauguracao: reinauguracao,
                encerramento: encerramento,
                estado: estado || uf,
                estado2: uf,
                regiao: regiao,
                cep: cep,
                referencia: referencia,
                loja: codigo + '-' + nome
            };
            lojas.push(novaLoja);
        }

        var processadas = processarStatusInauguracaoAutomatico(lojas);
        salvarLojas(processadas);
        renderizarTabelaLojas(processadas);
        W.filtrarLojasVonny();
        W.fecharModalIncluirLojaVonny();
        alert('Unidade salva com sucesso!');
    };

    W.abrirModalEditarLoja = function(uid) {
        var lojas = obterLojas();
        var alvo = lojas.find(function(l) { return l.uid === uid; });
        if (!alvo) return;

        var overlay = $('vnModalNovaLojaOverlay');
        var titulo = $('vnModalLojaTitulo');
        if (titulo) titulo.innerHTML = '<i class="fa-solid fa-pen"></i> Editar Unidade: ' + alvo.nome;
        if ($('vnNovaLojaUid')) $('vnNovaLojaUid').value = alvo.uid;
        if ($('vnNovaLojaCod')) $('vnNovaLojaCod').value = alvo.codigo || '';
        if ($('vnNovaLojaNum')) $('vnNovaLojaNum').value = alvo.numero || '';
        if ($('vnNovaLojaNome')) $('vnNovaLojaNome').value = alvo.nome || '';
        if ($('vnNovaLojaStatus')) $('vnNovaLojaStatus').value = (alvo.status || 'ATIVO').toUpperCase();
        if ($('vnNovaLojaRegional')) $('vnNovaLojaRegional').value = alvo.regional || 'Regional 1 - Luciana';
        if ($('vnNovaLojaInaug')) $('vnNovaLojaInaug').value = alvo.inauguracao || '';
        if ($('vnNovaLojaReinaug')) $('vnNovaLojaReinaug').value = alvo.reinauguracao || '';
        if ($('vnNovaLojaEnc')) $('vnNovaLojaEnc').value = alvo.encerramento || '';
        if ($('vnNovaLojaEstado')) $('vnNovaLojaEstado').value = alvo.estado || '';
        if ($('vnNovaLojaUF')) $('vnNovaLojaUF').value = alvo.estado2 || '';
        if ($('vnNovaLojaRegiao')) $('vnNovaLojaRegiao').value = alvo.regiao || '';
        if ($('vnNovaLojaCep')) $('vnNovaLojaCep').value = alvo.cep || '';
        if ($('vnNovaLojaRef')) $('vnNovaLojaRef').value = alvo.referencia || '';
        W.atualizarGerenteProdutoNoModal();
        if (overlay) overlay.style.display = 'flex';
    };

    W.excluirLojaVonny = function(uid) {
        if (!confirm('Tem certeza que deseja excluir esta unidade?')) return;
        var lojas = obterLojas();
        var filtradas = lojas.filter(function(l) { return l.uid !== uid; });
        salvarLojas(filtradas);
        renderizarTabelaLojas(filtradas);
        W.filtrarLojasVonny();
    };

    function renderizarTabelaLojas(lista) {
        var tbody = document.querySelector('#tabelaLojasVonny tbody');
        var theadTr = document.querySelector('#tabelaLojasVonny thead tr');
        
        if (theadTr) {
            // Limpa o cabeçalho antigo para recriar na ordem correta exata
            theadTr.innerHTML = 
                '<th>No LOJA</th>' +
                '<th>LOCAL</th>' +
                '<th>Número</th>' +
                '<th>Inauguração</th>' +
                '<th>Reinauguração</th>' +
                '<th>Data Encerramento</th>' +
                '<th>LOJA</th>' +
                '<th>STATUS</th>' +
                '<th>N REGIONAL</th>' +
                '<th class="th-gerente-produto">Gerente Produto</th>' +
                '<th class="uf">ESTADO</th>' +
                '<th>CEP</th>' +
                '<th>Região</th>' +
                '<th>Referência</th>' +
                '<th>Ações</th>';
        }

        if (!tbody) return;

        tbody.innerHTML = lista.map(function(loja, idx) {
            var stUpper = (loja.status || 'ATIVO').toUpperCase().trim();
            var badgeClass = stUpper === 'ENCERRADA' ? 'enc' : (stUpper === 'A INAUGURAR' ? 'ina' : 'ok');
            var uid = loja.uid || ('loja_' + idx);
            var uidArg = escaparAtributoJs(uid);

            var regCompleta = formatarRegionalComResponsavel(loja.regional, loja.nome);
            var gerenteProd = obterGerenteProduto(regCompleta);
            var pInaug = parseDataBR(loja.inauguracao);
            var pEnc = parseDataBR(loja.encerramento);

            return '<tr data-uid="' + escaparHtmlEmail(uid) + '" ' +
                'data-status="' + escaparHtmlEmail(stUpper) + '" ' +
                'data-regiao="' + escaparHtmlEmail(loja.regiao || '') + '" ' +
                'data-regional="' + escaparHtmlEmail(regCompleta) + '" ' +
                'data-gerente-produto="' + escaparHtmlEmail(gerenteProd.toLowerCase()) + '" ' +
                'data-estado="' + escaparHtmlEmail(loja.estado || '') + '" ' +
                'data-estado2="' + escaparHtmlEmail(loja.estado2 || '') + '" ' +
                'data-inaug-ano="' + pInaug.ano + '" ' +
                'data-inaug-mes="' + pInaug.mes + '" ' +
                'data-inaug-num="' + pInaug.num + '" ' +
                'data-enc-ano="' + pEnc.ano + '" ' +
                'data-enc-mes="' + pEnc.mes + '" ' +
                'data-enc-num="' + pEnc.num + '">' +
                '<td class="cod">' + escaparHtmlEmail(loja.codigo || '—') + '</td>' +
                '<td class="nome">' + escaparHtmlEmail(loja.nome || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.numero || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.inauguracao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.reinauguracao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.encerramento || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.loja || (loja.codigo + '-' + loja.nome)) + '</td>' +
                '<td><span class="vb ' + badgeClass + '">' + escaparHtmlEmail(stUpper) + '</span></td>' +
                '<td class="dim" style="font-weight:600;">' + escaparHtmlEmail(regCompleta) + '</td>' +
                '<td class="dim" style="font-weight:600;color:var(--primary);">' + escaparHtmlEmail(gerenteProd) + '</td>' +
                '<td class="uf">' + escaparHtmlEmail(loja.estado || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.cep || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.regiao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.referencia || '—') + '</td>' +
                '<td style="white-space:nowrap;">' +
                    '<button type="button" class="vn-btn-acao-row" onclick="abrirModalEditarLoja(' + uidArg + ')"><i class="fa-solid fa-pen"></i> Editar</button> ' +
                    '<button type="button" class="vn-btn-excluir-row" onclick="excluirLojaVonny(' + uidArg + ')"><i class="fa-solid fa-trash"></i> Excluir</button>' +
                '</td>' +
            '</tr>';
        }).join('');
    }

    W.obterLojasControladoriaVonny = obterLojas;
    W.aplicarListaLojasControladoriaVonny = function(novaLista) {
        var processadas = processarStatusInauguracaoAutomatico(novaLista);
        salvarLojas(processadas);
        renderizarTabelaLojas(processadas);
        W.filtrarLojasVonny();
    };

    W.filtrarLojasVonny = function() {
        var getVal = function(id) {
            var el = $(id);
            return el ? el.value.toLowerCase().trim() : '';
        };

        var t = getVal('filtroBusca');
        var s = getVal('filtroStatus');
        var r = getVal('filtroRegional');
        var gp = getVal('filtroGerenteProduto');
        var u = getVal('filtroEstado');
        var rm = getVal('filtroRegiao');

        var tipoData = getVal('filtroTipoData') || 'inauguracao';
        var modoPeriodo = getVal('filtroModoPeriodo') || 'exato';
        var mesSel = getVal('filtroMes');
        var anoSel = getVal('filtroAno');

        var resumoInfo = $('vnResumoPeriodoInfo');
        if (resumoInfo) {
            if (anoSel || mesSel) {
                resumoInfo.textContent = (modoPeriodo === 'ate')
                    ? 'Exibindo todas as unidades acumuladas até o período selecionado.'
                    : 'Exibindo apenas unidades com data exatamente no período selecionado.';
            } else {
                resumoInfo.textContent = '';
            }
        }

        var n = 0, qtdAtivo = 0, qtdEnc = 0, qtdIna = 0;
        var todasLinhas = document.querySelectorAll('#tabelaLojasVonny tbody tr');
        var totalBase = todasLinhas.length;

        todasLinhas.forEach(function(tr) {
            var textoTr = tr.innerText.toLowerCase();
            var a = function(k) { return (tr.getAttribute(k) || '').toLowerCase().trim(); };

            var st = a('data-status');
            var regional = a('data-regional');
            var gerenteProduto = a('data-gerente-produto');
            var regiao = a('data-regiao');
            var estado = a('data-estado');
            var estado2 = a('data-estado2');

            var anoLinha = (tipoData === 'encerramento') ? a('data-enc-ano') : a('data-inaug-ano');
            var mesLinha = (tipoData === 'encerramento') ? a('data-enc-mes') : a('data-inaug-mes');
            var numLinha = parseInt((tipoData === 'encerramento') ? a('data-enc-num') : a('data-inaug-num'), 10) || 0;

            var okData = true;
            if (anoSel || mesSel) {
                if (!anoLinha || numLinha === 0) {
                    okData = false;
                } else if (modoPeriodo === 'ate') {
                    var anoLimite = anoSel ? anoSel : '9999';
                    var mesLimite = mesSel ? mesSel : '12';
                    var limiteNum = parseInt(anoLimite + mesLimite, 10);
                    if (numLinha > limiteNum) okData = false;
                } else {
                    if (anoSel && anoLinha !== anoSel) okData = false;
                    if (mesSel && mesLinha !== mesSel) okData = false;
                }
            }

            var okBusca = !t || textoTr.indexOf(t) !== -1;
            var okStatus = !s || st === s;
            var okRegional = !r || regional === r;
            var okGerenteProd = !gp || gerenteProduto === gp;
            var okRegiao = !rm || regiao === rm;
            var okEstado = !u || estado === u || estado2 === u;

            var ok = okBusca && okStatus && okRegional && okGerenteProd && okRegiao && okEstado && okData;
            tr.style.display = ok ? '' : 'none';

            if (ok) {
                n++;
                if (st === 'ativo') qtdAtivo++;
                else if (st === 'encerrada') qtdEnc++;
                else if (st === 'a inaugurar') qtdIna++;
            }
        });

        var setTxt = function(id, val) { var e = $(id); if (e) e.textContent = val; };
        setTxt('vnContador', n);
        setTxt('vnTotalBase', totalBase);
        setTxt('kpiTotalFiltrado', n);
        setTxt('kpiAtivas', qtdAtivo);
        setTxt('kpiEncerradas', qtdEnc);
        setTxt('kpiAInaugurar', qtdIna);
    };

    W.limparFiltrosLojasVonny = function() {
        ['filtroBusca', 'filtroStatus', 'filtroRegional', 'filtroGerenteProduto', 'filtroRegiao', 'filtroEstado', 'filtroMes', 'filtroAno'].forEach(function(id) {
            var e = $(id);
            if (e) e.value = '';
        });
        if ($('filtroTipoData')) $('filtroTipoData').value = 'inauguracao';
        if ($('filtroModoPeriodo')) $('filtroModoPeriodo').value = 'exato';
        W.filtrarLojasVonny();
    };

    garantirInterfaceFiltrosEModais();
    var lojasAtuais = obterLojas();
    renderizarTabelaLojas(lojasAtuais);

    document.querySelectorAll('#app-container input, #app-container select').forEach(function(el) {
        if (!el._vnListenerAttached) {
            el._vnListenerAttached = true;
            el.addEventListener('input', W.filtrarLojasVonny);
            el.addEventListener('change', W.filtrarLojasVonny);
        }
    });

    W.filtrarLojasVonny();
};

/* #endregion */




O Gemini é uma IA e pode cometer erros.

