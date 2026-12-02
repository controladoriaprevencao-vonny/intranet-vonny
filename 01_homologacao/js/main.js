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

window._VN_HISTORICO_KEY = 'homologacao:vonny_controladoria_historico_v1';
window._VN_LOJAS_CUSTOM_KEY = 'homologacao:vonny_controladoria_lojas_v3';
window._VN_PONTOS_KEY = 'homologacao:vonny_controladoria_pontos_salvamento_v1';
window._VN_USUARIOS_KEY = 'homologacao:vonny_intranet_usuarios_v1';
window._VN_SESSAO_KEY = 'homologacao:vonny_intranet_sessao_v1';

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
var vnEmailsEmEnvio = new Set();
function vnMensagemEmail(status) {
    if (status === 'aceito') return 'O serviço de e-mail aceitou o envio. Confira a caixa de entrada e o spam.';
    if (status === 'solicitado') return 'Envio solicitado ao serviço de e-mail; a entrega ainda não foi confirmada.';
    if (status === 'inativo') return 'E-mail não enviado: cadastro inativo.';
    return 'Não foi possível enviar o e-mail. Use Reenviar E-mail para tentar novamente.';
}
window.reenviarEmailUsuarioVonny = async function(idUsuario) {
    if (!window.usuarioTemVisaoVonny('administrativo')) return;
    var alvo = window.obterUsuariosVonny().find(function(u){return u.id === idUsuario;});
    if (!alvo || alvo.status !== 'ATIVO') { alert('Selecione um usuário ativo.'); return; }
    if (vnEmailsEmEnvio.has(idUsuario)) return;
    if (!confirm('Reenviar o e-mail de acesso para '+alvo.email+'? Um novo link individual será gerado.')) return;
    vnEmailsEmEnvio.add(idUsuario);
    try {
        var resposta = await vnChamarGestaoUsuarios({acao:'reenviar_email',id:idUsuario});
        alert(vnMensagemEmail(resposta.emailStatus));
        window.registrarHistoricoVonny('ACESSO','Solicitou reenvio de e-mail para '+alvo.usuario,'USUARIOS');
    } catch(e) { alert(e.message || 'Não foi possível reenviar o e-mail.'); }
    finally { vnEmailsEmEnvio.delete(idUsuario); }
};

/* #endregion */

/* ==========================================================================
   #region 4. CONTAS, SESSÃO, PERMISSÕES E FORÇA DE SENHA
   ========================================================================== */

// O banco é a fonte de verdade dos perfis. Cache apenas em memória.
var vnConta = null;
var vnUsuarios = [];
var vnRecuperacao = false;
var vnTrocaObrigatoria = false;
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
    vnTrocaObrigatoria = false;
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
    vnTrocaObrigatoria = data.user.app_metadata?.vn_troca_obrigatoria === true;
    if (vnTrocaObrigatoria) { var app = document.getElementById('app-container'); if (app) app.replaceChildren(); }
    vnUsuarios = [];
    window.atualizarInterfaceSessaoVonny();
    if (abrirModulo && !window.precisaTrocarSenhaVonny()) {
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

window.precisaTrocarSenhaVonny = function() { return vnRecuperacao || vnTrocaObrigatoria; };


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
    if (!vnConta || !window.precisaTrocarSenhaVonny()) return;
    var nova = document.getElementById('vnNovaSenhaInput');
    var conf = document.getElementById('vnConfirmarSenhaInput');
    var senha = nova ? nova.value : '';
    if (!window.avaliarForcaSenhaVonny(senha).valida || senha !== (conf ? conf.value : '')) {
        vnErro('vnTrocaSenhaErro', 'Use 12 caracteres, maiúscula, minúscula, número e símbolo. Confirme a senha.'); return;
    }
    try {
        if (vnTrocaObrigatoria) {
            await vnChamarGestaoUsuarios({acao:'trocar_senha', senha:senha});
            var refresh = await obterClienteSupabase().auth.refreshSession();
            if (refresh.error) { await window.sairLoginVonny(); return; }
        } else {
            var { error } = await obterClienteSupabase().auth.updateUser({password: senha});
            if (error) throw error;
        }
        vnRecuperacao = false;
        if (nova) nova.value = ''; if (conf) conf.value = '';
        vnErro('vnTrocaSenhaErro', '');
        await vnRestaurarSessao(true);
        if (!window.precisaTrocarSenhaVonny()) alert('Senha alterada com sucesso.');
    } catch (e) { vnErro('vnTrocaSenhaErro', e.message || 'Não foi possível alterar a senha.'); }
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
function vnAdministrarCredenciais() { alert('A senha é definida pelo próprio usuário por e-mail. Atualize a página se ainda visualizar o gerador antigo.'); }
window.bloquearCopiaSenhaMascaradaVonny = function() {};
window.ocultarCaixaSenhaTemporariaVonny = function() { var el=document.getElementById('vnCaixaSenhaTemp'); if(el) el.style.display='none'; };
window.copiarSenhaTemporariaVonny = vnAdministrarCredenciais;
window.copiarSenhaUsuarioTabelaVonny = vnAdministrarCredenciais;
window.alternarExibicaoSenhaTabelaVonny = vnAdministrarCredenciais;
window.aoDigitarSenhaFormularioVonny = function() {};
window.gerarSenhaSeguraUsuarioVonny = vnAdministrarCredenciais;
window.resetarSenhaUsuarioVonny = async function(idUsuario) {
    if (!window.usuarioTemVisaoVonny('administrativo')) return;
    if (vnConta && idUsuario === vnConta.id) { alert('Peça a outro administrador para redefinir sua própria senha.'); return; }
    var alvo = window.obterUsuariosVonny().find(function(u){return u.id === idUsuario;});
    if (!alvo || alvo.status !== 'ATIVO') { alert('Selecione um usuário ativo.'); return; }
    if (vnEmailsEmEnvio.has(idUsuario)) return;
    if (!confirm('Resetar a senha de '+alvo.nome+'? A senha atual deixará de funcionar em novos logins. Será enviado um link de redefinição para '+alvo.email+'.')) return;
    vnEmailsEmEnvio.add(idUsuario);
    try {
        var resposta = await vnChamarGestaoUsuarios({acao:'resetar_senha',id:idUsuario});
        if (resposta.resetAplicado !== true) throw new Error('Reset não confirmado pelo servidor.');
        alert('Senha resetada. O usuário deverá definir uma nova senha. '+vnMensagemEmail(resposta.emailStatus));
        window.registrarHistoricoVonny('EDITAR','Resetou a senha do usuário '+alvo.usuario+' e solicitou e-mail de redefinição.','USUARIOS');
    } catch(e) { alert(e.message || 'Não foi possível redefinir a senha.'); }
    finally { vnEmailsEmEnvio.delete(idUsuario); }
};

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
    if (emailEl) { emailEl.value = ''; emailEl.disabled = false; }
    if (cargoEl) cargoEl.value = '';
    if (deptEl) deptEl.value = '';
    if (loginEl) loginEl.value = '';
    if (senhaEl) { senhaEl.value = ''; senhaEl.placeholder = 'Gerenciada no Supabase Auth'; senhaEl.required = false; senhaEl.disabled = true; }
    if (lblSenhaEl) lblSenhaEl.textContent = 'Credenciais no Supabase Auth';
    if (hintEl) hintEl.textContent = 'O usuário receberá um link individual por e-mail para definir sua senha.';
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
    var hint=document.getElementById('vnHintSenhaUsuario'); if(hint) hint.textContent='Para redefinir o acesso, utilize Resetar Senha na tabela.';
    var btn=document.getElementById('vnBtnSalvarUsuario'); if(btn) btn.textContent='Atualizar perfil';
    var modal=document.getElementById('vnModalUsuario'); if(modal) modal.style.display='flex';
};

var vnCadastroEmAndamento = false;
async function vnChamarGestaoUsuarios(payload) {
    var db = obterClienteSupabase();
    var result = await db.functions.invoke('vonny-homologacao-usuarios', {body:payload});
    if (result.error) {
        var msg = 'Não foi possível concluir. Verifique se a função vonny-homologacao-usuarios foi publicada no Supabase.';
        if (result.error.context && typeof result.error.context.json === 'function') {
            try { var resposta = await result.error.context.json(); if (resposta.message) msg = resposta.message; } catch (_) {}
        }
        throw new Error(msg);
    }
    if (!result.data || result.data.ok !== true) throw new Error('Operação não confirmada pelo servidor.');
    return result.data;
}
window.salvarUsuarioVonny = async function(event) {
    if (event) event.preventDefault();
    if (!window.usuarioTemVisaoVonny('administrativo')) return;
    function valor(id) { var el=document.getElementById(id); return (el ? el.value : '').trim(); }
    var id = valor('vnUserIdEdicao');
    if (!id) {
        if (vnCadastroEmAndamento) return;
        var novoPerfil = {
            acao:'criar_usuario', nome:valor('vnUserNome'), email:valor('vnUserEmail').toLowerCase(),
            usuario:valor('vnUserLogin').toLowerCase(), cargo:valor('vnUserCargo'),
            departamento:valor('vnUserDepartamento'), status:valor('vnUserStatus').toUpperCase(),
            visoes:Array.from(document.querySelectorAll('.vn-chk-visao:checked'), function(c){return c.value;})
        };
        if (!novoPerfil.nome || !novoPerfil.usuario || !novoPerfil.email || !novoPerfil.visoes.length) {
            alert('Preencha nome, e-mail, usuário e visões.'); return;
        }
        vnCadastroEmAndamento = true;
        var btn = document.getElementById('vnBtnSalvarUsuario');
        if (btn) btn.disabled = true;
        try {
            var resposta = await vnChamarGestaoUsuarios(novoPerfil);
            window.limparFormularioUsuarioVonny();
            alert('Usuário cadastrado com sucesso. ' + vnMensagemEmail(resposta.emailStatus));
            await window.renderizarUsuariosVonny();
            window.registrarHistoricoVonny('ACESSO','Cadastrou perfil de '+novoPerfil.usuario,'USUARIOS');
        } catch(e) {
            alert(e.message || 'Não foi possível cadastrar. Confira o Supabase antes de repetir.');
        } finally {
            vnCadastroEmAndamento = false;
            if (btn) btn.disabled = false;
        }
        return;
    }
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
window.desativarUsuarioVonny = async function(id) {
    if (!window.usuarioTemVisaoVonny('administrativo') || id === vnConta.id || id === '8e039fbd-d9ab-437a-8dca-41468afc8d40') return;
    if (!confirm('Desativar este usuário? A conta continuará no Auth, mas perderá o acesso à intranet.')) return;
    try {
        var {error} = await obterClienteSupabase().from('intranet_perfis').update({status:'INATIVO'}).eq('id',id).select('id').single();
        if(error) throw error;
        await window.renderizarUsuariosVonny();
        window.registrarHistoricoVonny('EDITAR','Desativou um perfil.','USUARIOS');
    } catch(e) { console.error(e); alert('Não foi possível desativar o perfil.'); }
};

var vnExclusoesEmAndamento = new Set();
var vnUsuariosArquivados = [];
window.excluirUsuarioVonny = async function(id) {
    if (!window.usuarioTemVisaoVonny('administrativo') || !vnConta || id === vnConta.id || id === '8e039fbd-d9ab-437a-8dca-41468afc8d40' || vnExclusoesEmAndamento.has(id)) return;
    var alvo = window.obterUsuariosVonny().find(function(u){return u.id===id;});
    if (!alvo || !confirm('Excluir definitivamente o acesso de '+alvo.nome+'? O cadastro será preservado no histórico e o e-mail poderá ser reutilizado.')) return;
    vnExclusoesEmAndamento.add(id);
    try {
        var resposta = await vnChamarGestaoUsuarios({acao:'excluir_usuario',id:id});
        window.registrarHistoricoVonny('EXCLUIR','Excluiu e arquivou um perfil.','USUARIOS');
        alert(resposta.message);
    } catch(e) { alert(e.message || 'Não foi possível excluir o usuário.'); }
    finally { vnExclusoesEmAndamento.delete(id); await window.renderizarUsuariosVonny(); }
};
window.renderizarUsuariosArquivadosVonny = async function() {
    var corpo=document.getElementById('vnUsuariosArquivadosCorpo');
    if (!corpo || !window.usuarioTemVisaoVonny('administrativo')) return;
    vnUsuariosArquivados=[];
    try {
        var r=await obterClienteSupabase().from('intranet_usuarios_excluidos').select('id,nome,email,usuario,cargo,departamento,visoes,excluido_em,solicitado_em').order('solicitado_em',{ascending:false}).limit(500);
        if (r.error) throw r.error;
        if(!corpo.isConnected || !window.usuarioTemVisaoVonny('administrativo')) return;
        vnUsuariosArquivados=r.data||[];
        var atuais=window.obterUsuariosVonny();
        corpo.innerHTML=vnUsuariosArquivados.map(function(u){
            var existe=atuais.some(function(a){return a.email.toLowerCase()===u.email.toLowerCase() || a.usuario.toLowerCase()===u.usuario.toLowerCase();});
            var estado=!u.excluido_em?'Exclusão pendente':existe?'Recadastrado ou em uso':'Excluído';
            return '<tr><td>'+escaparHtmlEmail(u.nome)+'</td><td>'+escaparHtmlEmail(u.email)+'</td><td>'+escaparHtmlEmail(u.usuario)+'</td><td>'+escaparHtmlEmail(u.excluido_em?new Date(u.excluido_em).toLocaleString('pt-BR'):'—')+'</td><td>'+escaparHtmlEmail(estado)+'</td><td>'+((u.excluido_em&&!existe)?'<button type="button" onclick="window.restaurarUsuarioVonny('+escaparAtributoJs(u.id)+')">Restaurar cadastro</button>':'—')+'</td></tr>';
        }).join('') || '<tr><td colspan="6">Nenhum usuário excluído.</td></tr>';
    } catch(e) { if(corpo.isConnected) corpo.textContent='Não foi possível consultar o histórico de excluídos.'; }
};
window.restaurarUsuarioVonny = function(id) {
    if(!window.usuarioTemVisaoVonny('administrativo')) return;
    var alvo=vnUsuariosArquivados.find(function(u){return u.id===id && u.excluido_em;});
    if(!alvo) return;
    if(window.obterUsuariosVonny().some(function(u){return u.email.toLowerCase()===alvo.email.toLowerCase() || u.usuario.toLowerCase()===alvo.usuario.toLowerCase();})) {alert('E-mail ou usuário já está cadastrado.');return;}
    if(!confirm('Restaurar os dados do cadastro? Revise as permissões antes de salvar. Uma nova senha será definida pelo usuário.')) return;
    window.limparFormularioUsuarioVonny();
    var campos={vnUserNome:alvo.nome,vnUserEmail:alvo.email,vnUserCargo:alvo.cargo,vnUserDepartamento:alvo.departamento,vnUserLogin:alvo.usuario,vnUserStatus:'ATIVO'};
    Object.keys(campos).forEach(function(k){var el=document.getElementById(k);if(el)el.value=campos[k]||'';});
    document.querySelectorAll('.vn-chk-visao').forEach(function(chk){chk.checked=false;});
    var nome=document.getElementById('vnUserNome');if(nome){nome.scrollIntoView({behavior:'smooth',block:'center'});nome.focus();}
    alert('Selecione as visões permitidas e clique em Cadastrar / Salvar Usuário. O e-mail será enviado automaticamente.');
};

window.renderizarUsuariosVonny = async function() {
    var corpo = document.getElementById('vnUsuariosCorpo');
    if (!corpo || !window.usuarioTemVisaoVonny('administrativo')) return;
    try { await vnCarregarUsuarios(); } catch(e) { console.error(e); corpo.textContent='Erro ao consultar perfis no Supabase.'; return; }
    if (!window.usuarioTemVisaoVonny('administrativo') || !corpo.isConnected) return;
    var usuarios = window.obterUsuariosVonny();
    await window.renderizarUsuariosArquivadosVonny();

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

                (u.status === 'ATIVO' ? '<button type="button" onclick="window.reenviarEmailUsuarioVonny(' + idArg + ')" title="Reenviar e-mail de acesso" style="padding:4px 9px;background:#E83B84;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-envelope"></i> Reenviar E-mail</button>' : '') +
                (u.status === 'ATIVO' && vnConta && u.id !== vnConta.id ? '<button type="button" onclick="window.resetarSenhaUsuarioVonny(' + idArg + ')" title="Resetar senha e enviar link de redefinição" style="padding:4px 9px;background:#B45309;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-key"></i> Resetar Senha</button>' : '') +
                (vnConta && u.id !== vnConta.id && u.id !== '8e039fbd-d9ab-437a-8dca-41468afc8d40' ? '<button type="button" onclick="window.desativarUsuarioVonny(' + idArg + ')" style="padding:4px 9px;color:#B45309;cursor:pointer;margin-right:5px;">Desativar</button><button type="button" onclick="window.excluirUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:#B91C1C;color:white;border:0;border-radius:5px;cursor:pointer;">Excluir</button>' : '') +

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
    var manuais = 0, automaticos = 0;
    pontos = pontos.filter(function(p){return p && (p.automatico === true ? ++automaticos <= 10 : ++manuais <= 50);});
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
                        <div style="width: 180px; height: auto; max-height: 200px; margin-bottom: 6px; background: transparent;">
                            <img src="assets/serafim-transparente.svg" alt="Avatar Serafim" style="width: 100%; height: auto; object-fit: contain; display: block; background: transparent;">
                        </div>
                        <span style="font-size: 12px; font-weight: bold; color: var(--text-dark); letter-spacing: 0.5px;">SERAFIM</span>
                        <span style="font-size: 11px; color: var(--text-dark); opacity: 0.7;">Será fim das perdas</span>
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
    // O link recebido por e-mail contém um token de uso único no fragmento.
    var hashAcesso = new URLSearchParams(window.location.hash.slice(1));
    var tokenAcesso = hashAcesso.get('vn_recuperacao');
    if (tokenAcesso) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        if (!confirm('Abrir o link de acesso recebido por e-mail para definir uma senha? Isso trocará a sessão atual, se houver.')) tokenAcesso = null;
    }
    // Nunca remover dados legados de produção: os ambientes compartilham a origem do navegador.
    var campo = document.getElementById('vnLoginUsuario');
    if(campo) { campo.placeholder='E-mail cadastrado'; campo.type='email'; }
    window.atualizarInterfaceSessaoVonny();
    var db = obterClienteSupabase();
    if(!db) { vnErro('vnLoginErro','Supabase não carregado. Confira a configuração e a ordem dos scripts.'); return; }
    if (tokenAcesso) vnSessaoEmRestauracao = true;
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
    if (tokenAcesso) {
        try {
            var resultado = await db.auth.verifyOtp({token_hash:tokenAcesso,type:'recovery'});
            if (resultado.error || !resultado.data.session) throw new Error('Link inválido ou expirado. Solicite o reenvio ao administrador.');
            vnRecuperacao = true;
            if (!await vnRestaurarSessao(false)) return;
            window.atualizarInterfaceSessaoVonny();
        } catch(e) {
            vnErro('vnLoginErro',e.message || 'Não foi possível validar o link. Solicite outro e-mail.');
        } finally {
            tokenAcesso = null;
            vnSessaoEmRestauracao = false;
        }
    }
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


// A produção legada ainda é local ao navegador. Importação exclusivamente de leitura.
// Preserva alterações de teste: não sobrescreve registros modificados na homologação.
function vnSincronizarLojasProducaoLocal() {
    var origem = 'vonny_controladoria_lojas_v3';
    var destino = window._VN_LOJAS_CUSTOM_KEY;
    var baseKey = 'homologacao:lojas_ultima_origem_v1';
    try {
        var raw = localStorage.getItem(origem);
        if (!raw) return;
        var prod = JSON.parse(raw);
        if (!Array.isArray(prod) || !prod.length || prod.some(function(x){return !x || typeof x.uid !== 'string' || !x.uid;})) return;
        var atualRaw = localStorage.getItem(destino);
        var baseRaw = localStorage.getItem(baseKey);
        if (!atualRaw) {
            localStorage.setItem(destino, raw);
            localStorage.setItem(baseKey, raw);
            return;
        }
        if (raw === baseRaw) return;
        var atual = JSON.parse(atualRaw);
        var base = baseRaw ? JSON.parse(baseRaw) : [];
        if (!Array.isArray(atual) || !Array.isArray(base)) return;
        function indice(lista) { return new Map(lista.filter(function(x){return x && x.uid;}).map(function(x){return [x.uid,x];})); }
        function comparar(x) {
            return JSON.stringify(Object.keys(x || {}).filter(function(k){return k !== 'gerente' && k !== 'gerenteProduto';}).sort().map(function(k){return [k,x[k]];}));
        }
        var anterior = indice(base), local = indice(atual);
        var alterou = false;
        prod.forEach(function(x){
            var l = local.get(x.uid), a = anterior.get(x.uid);
            if (!l && !a && !atual.some(function(y){return y.codigo && y.codigo === x.codigo;})) { atual.push(x); alterou = true; }
            else if (l && a && comparar(l) === comparar(a) && comparar(x) !== comparar(a)) {
                atual[atual.indexOf(l)] = x; alterou = true;
            }
        });
        if (alterou) localStorage.setItem(destino, JSON.stringify(atual));
        localStorage.setItem(baseKey, raw);
    } catch(e) { console.warn('Não foi possível consultar a base local de produção.'); }
}

// Barra superior sempre visível, com controle horizontal sincronizado.
var vnDesligarRolagemSuperior = null;
function vnInstalarRolagemSuperior() {
    if (vnDesligarRolagemSuperior) { vnDesligarRolagemSuperior(); vnDesligarRolagemSuperior = null; }
    var tabela = document.getElementById('tabelaLojasVonny');
    if (!tabela || !tabela.parentElement) return;
    var painel = tabela.parentElement;
    painel.style.overflowX = 'auto';
    var barra = document.createElement('div');
    barra.id = 'vnRolagemSuperiorLojas';
    barra.style.cssText = 'box-sizing:border-box;max-width:100%;padding:7px 12px 9px;margin-bottom:7px;border:1px solid var(--border-color);border-radius:8px;background:var(--bg-card);';
    var rotulo=document.createElement('label');
    rotulo.htmlFor='vnControleRolagemLojas';
    rotulo.textContent='↔  ROLAGEM HORIZONTAL — arraste para ver mais colunas';
    rotulo.style.cssText='display:block;font-size:11px;font-weight:700;letter-spacing:.3px;color:var(--text-main,var(--text-color,inherit));margin-bottom:4px;';
    var controle=document.createElement('input');
    controle.type='range';controle.id='vnControleRolagemLojas';controle.min='0';controle.max='0';controle.step='1';controle.value='0';
    controle.setAttribute('aria-label','Rolagem horizontal da tabela de unidades');
    var estilo=document.createElement('style');
    estilo.textContent='#vnControleRolagemLojas{appearance:none;-webkit-appearance:none;display:block;width:100%;height:30px;margin:0;cursor:ew-resize;background:transparent;outline-offset:3px}#vnControleRolagemLojas::-webkit-slider-runnable-track{height:18px;border-radius:10px;background:#70747d;border:1px solid #a3a7af;box-sizing:border-box}#vnControleRolagemLojas::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:var(--vn-thumb-width,60px);height:26px;margin-top:-5px;background:#e83b84;border:2px solid #fff;border-radius:9px;box-sizing:border-box;box-shadow:0 1px 4px #0005}#vnControleRolagemLojas::-moz-range-track{height:16px;border-radius:10px;background:#70747d;border:1px solid #a3a7af}#vnControleRolagemLojas::-moz-range-thumb{width:var(--vn-thumb-width,60px);height:22px;background:#e83b84;border:2px solid #fff;border-radius:9px;box-shadow:0 1px 4px #0005}#vnControleRolagemLojas:focus-visible{outline:2px solid #e83b84;border-radius:5px}';
    barra.append(estilo,rotulo,controle);
    painel.parentNode.insertBefore(barra,painel);
    function ajustar() {
        if (!painel.isConnected) { if(vnDesligarRolagemSuperior) vnDesligarRolagemSuperior(); return; }
        var max=Math.max(0,painel.scrollWidth-painel.clientWidth);
        barra.hidden=max<=1;
        barra.style.width=painel.clientWidth+'px';
        controle.max=String(max);
        controle.style.setProperty('--vn-thumb-width',Math.max(44,Math.round(controle.clientWidth*painel.clientWidth/Math.max(1,painel.scrollWidth)))+'px');
        controle.value=String(Math.min(max,Math.round(painel.scrollLeft)));
    }
    function cima(){painel.scrollLeft=Number(controle.value);}
    function baixo(){controle.value=String(Math.round(painel.scrollLeft));}
    function teclado(e){var step=e.key==='ArrowLeft'?-80:e.key==='ArrowRight'?80:0;if(step){e.preventDefault();painel.scrollLeft+=step;baixo();}}
    controle.addEventListener('input',cima);
    controle.addEventListener('keydown',teclado);
    painel.addEventListener('scroll',baixo,{passive:true});
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(ajustar) : null;
    if(ro){ro.observe(tabela);ro.observe(painel);}
    var mo = typeof MutationObserver === 'function' ? new MutationObserver(ajustar) : null;
    if(mo)mo.observe(tabela,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});
    window.addEventListener('resize',ajustar);
    vnDesligarRolagemSuperior=function(){if(ro)ro.disconnect();if(mo)mo.disconnect();window.removeEventListener('resize',ajustar);painel.removeEventListener('scroll',baixo);controle.removeEventListener('input',cima);controle.removeEventListener('keydown',teclado);barra.remove();};
    ajustar();
}

window.initControladoriaLojasVonny = function() {
    vnSincronizarLojasProducaoLocal();
    var W = window;
    var $ = function(id) { return document.getElementById(id); };
    var STORAGE_LOJAS = window._VN_LOJAS_CUSTOM_KEY || 'homologacao:vonny_controladoria_lojas_v7';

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
    vnInstalarRolagemSuperior();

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

// Pontos automáticos locais de lojas: a cada minuto, apenas quando há alteração.
// Não contém senhas, sessões ou contas. Preserva os pontos manuais existentes.
function vnBackupAutomaticoLojasLocal() {
    if (!window.usuarioTemVisaoVonny('administrativo') && !window.usuarioTemVisaoVonny('controladoria')) return;
    try {
        var raw = localStorage.getItem(window._VN_LOJAS_CUSTOM_KEY);
        if (!raw) return;
        var lojas = JSON.parse(raw);
        if (!Array.isArray(lojas) || !lojas.length) return;
        var pontos = window.obterPontosSalvamentoVonny();
        var ultimo = pontos.find(function(p){return p && p.automatico === true;});
        if (ultimo && JSON.stringify(ultimo.lojas) === JSON.stringify(lojas)) return;
        var agora = new Date();
        pontos.unshift({
            id:'auto_local_'+Date.now()+'_'+Math.random().toString(36).slice(2,8),
            dataHora:agora.toLocaleDateString('pt-BR')+' '+agora.toLocaleTimeString('pt-BR'),
            nome:'Backup automático (local)',
            quantidade:lojas.length,lojas:lojas,automatico:true
        });
        var autos=0;
        pontos=pontos.filter(function(p){return !p || p.automatico!==true || ++autos<=10;});
        window.salvarPontosSalvamentoVonny(pontos);
        if(document.getElementById('vnPontosSalvamentoCorpo') && typeof window.renderizarPontosSalvamentoVonny==='function')window.renderizarPontosSalvamentoVonny();
    } catch(e){console.warn('Backup automático local indisponível; confira o espaço do navegador e exporte um backup manual.');}
}
window.setInterval(vnBackupAutomaticoLojasLocal,60000);
