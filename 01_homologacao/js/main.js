// Link individual: separar a sessão antes de qualquer inicialização do SDK.
// O marcador de URL não contém credenciais e mantém a aba isolada ao recarregar.
var vnUrlAcesso = new URL(window.location.href);
var vnTokenLinkInicial = new URLSearchParams(vnUrlAcesso.hash.slice(1)).get('vn_recuperacao');
var vnAbaRecuperacao = vnTokenLinkInicial !== null || vnUrlAcesso.searchParams.get('vn_acesso') === 'isolado';
var vnLinkEmValidacao = vnTokenLinkInicial !== null;
if (vnLinkEmValidacao) document.documentElement.setAttribute('data-vn-verificando-link','');
function vnFinalizarValidacaoLink() {
    vnLinkEmValidacao = false;
    // Renderiza a tela correta antes de retirar a proteção visual.
    window.atualizarInterfaceSessaoVonny();
    document.documentElement.removeAttribute('data-vn-verificando-link');
}
if (vnTokenLinkInicial !== null) {
    vnUrlAcesso.hash = '';
    vnUrlAcesso.searchParams.set('vn_acesso','isolado');
    window.history.replaceState(null,'',vnUrlAcesso.pathname + vnUrlAcesso.search);
}
// Sem localStorage, sem canal de sessão compartilhado; chave distinta a cada página.
var vnChaveAbaRecuperacao = vnAbaRecuperacao ? 'vn-acesso-isolado-' + crypto.randomUUID() : null;
function vnOpcoesAuth(normal) {
    return vnAbaRecuperacao ? {auth:{storageKey:vnChaveAbaRecuperacao,persistSession:false,detectSessionInUrl:false,autoRefreshToken:true}} : normal;
}
// --- INICIALIZAÇÃO SEGURA E DINÂMICA DO SUPABASE ---
function obterClienteSupabase(opcoesIsoladas) {
    if (!opcoesIsoladas && window._supabaseCliente) return window._supabaseCliente;

    if (window.supabase) {
        var urlSupabase = (typeof SUPABASE_URL !== 'undefined') ? SUPABASE_URL : 'https://ugtfkulvalxmnxfwcoxk.supabase.co';
        var keySupabase = (typeof SUPABASE_ANON_KEY !== 'undefined') ? SUPABASE_ANON_KEY : 'sb_publishable_ZrcdM_MqA7aaBAPRiWLfxg_gl1kuVAR';
        
        try {
            if (opcoesIsoladas) return window.supabase.createClient(urlSupabase, keySupabase, opcoesIsoladas);
            window._supabaseCliente = window.supabase.createClient(urlSupabase, keySupabase, vnOpcoesAuth({auth:{detectSessionInUrl:false}}));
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
    'controladoria-fornecedores': 'Painel Geral de Fornecedores e Produtos',
    'inventarios-vonny': 'Inventários Vonný',
    'recebimento': 'Setor de Recebimento & Lojas',
    'auditoria': 'Auditoria',
    'auditoria-lojas': 'Auditoria de unidades',
    'auditoria-administracao': 'Administração da Auditoria',
    'auditoria-deposito-perdas': 'Auditoria de Depósito Individual',
    'auditoria-depositos-multiplos': 'Auditoria de Múltiplos Depósitos',
    'auditoria-usuarios': 'Auditoria de usuários excluídos',
    'historico': 'Histórico de Acessos e Ações',
    'conhecendo-vonny': 'Conhecendo a Vonný',
    'administrativo': 'Administrativo — Usuários, Visões e Backup'
};

const modulePaths = {
    'controladoria': ['modules/Controladoria/controladoria.html', 'modules/controladoria.html'],
    'controladoria-agenda': ['modules/Controladoria/controladoria-agenda.html', 'modules/controladoria-agenda.html'],
    'controladoria-unidades': ['modules/Controladoria/controladoria-unidades.html', 'modules/controladoria-unidades.html'],
    'controladoria-fornecedores': ['modules/Controladoria/controladoria-fornecedores.html'],
    'inventarios-vonny': ['modules/Inventarios/inventarios-vonny.html'],
    'recebimento': ['modules/Recebimento/recebimento.html', 'modules/recebimento.html'],

    'administrativo': ['modules/Administrativo/administrativo.html', 'modules/administrativo.html']
};

window._VN_HISTORICO_KEY = 'homologacao:vonny_controladoria_historico_v1';
window._VN_LOJAS_CUSTOM_KEY = 'homologacao:vonny_controladoria_lojas_v3';
window._VN_PONTOS_KEY = 'homologacao:vonny_controladoria_pontos_salvamento_v1';
// Usuários e sessão são gerenciados exclusivamente pelo Supabase Auth.

window._VN_TODAS_VISOES = ['inicio', 'controladoria', 'recebimento', 'auditoria', 'historico', 'administrativo','conhecendo-vonny','inventarios-vonny','controladoria-fornecedores'];
// Catálogo único de visões da interface. Novas rotas protegidas devem ser registradas aqui e validadas no banco e na função de cadastro.
const VN_CATALOGO_VISOES=[["Geral","inicio","Início e Boas-Vindas"],["Geral","historico","Histórico de acessos"],["Controladoria","controladoria-agenda","Agenda Controladoria - Prevenção"],["Controladoria","controladoria-unidades","Painel Geral de Unidades & Redes"],["Recebimento","recebimento-mercadorias","Recebimento de mercadorias"],["Recebimento","recebimento-avarias","Avarias / Vencimentos / Furtos"],["Auditoria","auditoria-deposito-perdas","Auditoria de Depósito Individual"],["Auditoria","auditoria-depositos-multiplos","Auditoria de Múltiplos Depósitos"],["Auditoria","auditoria-lojas","Alterações e exclusões de unidades"],["Auditoria","auditoria-usuarios","Usuários excluídos"],["Conhecendo a Vonný","conhecendo-vonny","Informações dos depósitos"],["Inventários","inventarios-vonny","Inventários Vonný (sem restrição de lojas)"],["Controladoria","controladoria-fornecedores","Painel Geral de Fornecedores e Produtos (sem restrição de lojas)"],["Administrativo","administrativo","Gestão de usuários e backup — acesso completo"]];
const VN_VISOES_CHAVES=new Set(VN_CATALOGO_VISOES.map(x=>x[1]));
const VN_VISOES_LABELS=Object.fromEntries(VN_CATALOGO_VISOES.map(x=>[x[1],x[2]]));
const vnGruposVisoes=Object.fromEntries([['controladoria','Controladoria'],['recebimento','Recebimento'],['auditoria','Auditoria']].map(([k,n])=>[k,VN_CATALOGO_VISOES.filter(x=>x[0]===n).map(x=>x[1])]));

// Aliases históricos cobrem apenas as visões originais, nunca permissões novas.
const VN_ALIASES_LEGADOS={controladoria:['controladoria-agenda','controladoria-unidades'],recebimento:['recebimento-mercadorias','recebimento-avarias']};
function vnExpandirVisoes(visoes){var v=new Set(visoes||[]);Object.entries(VN_ALIASES_LEGADOS).forEach(([g,keys])=>{if(v.has(g))keys.forEach(k=>v.add(k));});return v;}
window._VN_MASCARA_SENHA_ATIVA = '••••••••';
window._VN_SENHA_EDITADA_NO_FORM = false;
window._VN_SENHAS_TEMP_REVELADAS_TABELA = {};

window._VN_ROTULOS_VISAO = {
    'inicio': 'Início',
    'controladoria': 'Controladoria',
    'recebimento': 'Recebimento',
    'financeiro': 'Financeiro (legado)',
    'controladoria-agenda':'Controladoria · Agenda', 'controladoria-unidades':'Controladoria · Unidades',
    'recebimento-mercadorias':'Recebimento · Mercadorias', 'recebimento-avarias':'Recebimento · Avarias',
    'auditoria-deposito-perdas':'Auditoria · Depósito Individual', 'auditoria-depositos-multiplos':'Auditoria · Múltiplos Depósitos', 'auditoria-lojas':'Auditoria · Unidades', 'auditoria-usuarios':'Auditoria · Usuários excluídos',
    'historico': 'Histórico',
    'administrativo': 'Administrativo', 'conhecendo-vonny':'Conhecendo a Vonný','inventarios-vonny':'Inventários Vonný','controladoria-fornecedores':'Fornecedores e Produtos'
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
    if (!vnPodeGerirPerfil(alvo) || alvo.status !== 'ATIVO') { alert('Selecione um usuário ativo e autorizado.'); return; }
    if (vnEmailsEmEnvio.has(idUsuario)) return;
    if (!confirm('Reenviar o e-mail de acesso para '+alvo.email+'? Um novo link individual será gerado.')) return;
    vnEmailsEmEnvio.add(idUsuario);
    try {
        var resposta = await vnChamarGestaoUsuarios({acao:'reenviar_email',id:idUsuario});
        alert(vnMensagemEmail(resposta.emailStatus));
        window.registrarHistoricoVonny('EDITAR','Solicitou reenvio de e-mail para '+alvo.usuario,'USUARIOS');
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
var vnIdRecuperacao = null;
var vnTrocaObrigatoria = false;
var vnGeracaoSessao = 0;
var vnSessaoEmRestauracao = false;
var vnCamposPerfil = 'id,nome,email,usuario,cargo,departamento,status,visoes,perfil_acesso,grupo_acesso,modelo_visoes_id';
const VN_MASTER_PERFIL_ID='8e039fbd-d9ab-437a-8dca-41468afc8d40';
function vnEhMaster(u=vnConta){return !!u&&(u.perfil_acesso==='master'||u.id===VN_MASTER_PERFIL_ID);}
function vnPodeVerPerfil(u){return !!vnConta&&!!u&&(!vnEhMaster(u)||vnEhMaster());}
function vnPodeGerirPerfil(u){return vnPodeVerPerfil(u)&&!vnEhMaster(u)&&u.id!==vnConta.id&&(vnEhMaster()||u.perfil_acesso==='usuario');}
function vnPodeEditarPerfil(u){return vnPodeVerPerfil(u)&&(vnEhMaster()||vnPodeGerirPerfil(u));}
window.obterUsuariosVonny = function() { return vnUsuarios.filter(vnPodeVerPerfil); };
window.obterSessaoAtualVonny = function() {
    return vnConta ? { autenticado: true, usuario: vnConta.usuario, nome: vnConta.nome } : null;
};
window.obterContaLogadaVonny = function() { return vnConta; };
function vnErro(id, mensagem) {
    var el = document.getElementById(id);
    if (el) { el.textContent = mensagem; el.style.display = mensagem ? 'block' : 'none'; }
}
function vnLimparSessao() {
    vnPararNarracaoSerafim();
    vnGeracaoSessao++;
    vnConta = null;
    document.documentElement.removeAttribute('data-vn-grupo-restrito');
    vnUsuarios = [];
    vnRecuperacao = false;
    vnIdRecuperacao = null;
    vnTrocaObrigatoria = false;
    var app = document.getElementById('app-container');
    if (app) app.replaceChildren();
    window.atualizarInterfaceSessaoVonny();
}
async function vnCarregarUsuarios() {
    if (!window.usuarioTemVisaoVonny('administrativo')) { vnUsuarios = []; return; }
    var { data, error } = await obterClienteSupabase().from('intranet_perfis').select(vnCamposPerfil).order('nome');
    if (error) throw error;
    vnUsuarios = (data || []).filter(vnPodeVerPerfil);
}
async function vnRestaurarSessao(abrirModulo) {
    var geracao = ++vnGeracaoSessao;
    var db = obterClienteSupabase();
    if (!db) throw new Error('Biblioteca ou configuração do Supabase indisponível.');
    var { data, error } = await db.auth.getUser();
    if (geracao !== vnGeracaoSessao) return false;
    if (error || !data.user) { vnLimparSessao(); return false; }
    if (vnRecuperacao && (!vnAbaRecuperacao || !vnIdRecuperacao || data.user.id !== vnIdRecuperacao)) throw Error('A sessão não pertence à conta do link.');
    var perfil = await db.from('intranet_perfis').select(vnCamposPerfil).eq('id', data.user.id).maybeSingle();
    if (geracao !== vnGeracaoSessao) return false;
    if (perfil.error) throw perfil.error;
    if (!perfil.data || perfil.data.status !== 'ATIVO') {
        await db.auth.signOut({scope:'local'});
        vnLimparSessao();
        vnErro('vnLoginErro', 'Conta sem perfil ativo. Procure o administrador.');
        return false;
    }
    vnConta = perfil.data;
    document.documentElement.toggleAttribute('data-vn-grupo-restrito',!!vnConta.grupo_acesso);
    vnTrocaObrigatoria = data.user.app_metadata?.vn_troca_obrigatoria === true;
    if (vnTrocaObrigatoria || vnRecuperacao) { var app = document.getElementById('app-container'); if (app) app.replaceChildren(); }
    vnUsuarios = [];
    window.atualizarInterfaceSessaoVonny();
    if(!window.precisaTrocarSenhaVonny())void vnHistSincronizar();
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


window.usuarioTemVisaoVonny = function(chave) {
    if(window.precisaTrocarSenhaVonny())return false;
    var conta=window.obterContaLogadaVonny();
    if(!conta||String(conta.status||'').toUpperCase()!=='ATIVO')return false;
    var v=vnExpandirVisoes(conta.visoes);
    // Módulos operacionais de rede: autorização explícita ou administrativa, sem escopo regional.
    if(chave==='inventarios-vonny'||chave==='controladoria-fornecedores')return !conta.grupo_acesso&&(conta.perfil_acesso==='master'||(conta.perfil_acesso==='administrador'&&v.has('administrativo'))||(conta.perfil_acesso==='usuario'&&v.has(chave)));
    if(chave==='vonny-life')return true;
    if(chave==='auditoria-administracao')return v.has('auditoria-lojas')||v.has('auditoria-usuarios');
    if(vnGruposVisoes[chave])return vnGruposVisoes[chave].some(k=>k==='controladoria-fornecedores'?window.usuarioTemVisaoVonny(k):v.has(k));
    return VN_VISOES_CHAVES.has(chave)&&v.has(chave);
};

window.obterPrimeiraVisaoLiberadaVonny = function() {
    var conta = window.obterContaLogadaVonny();
    if (!conta) return 'inicio';
    var visoes = Array.isArray(conta.visoes) ? conta.visoes : [];
    for (var i = 0; i < window._VN_TODAS_VISOES.length; i++) {
        var v = window._VN_TODAS_VISOES[i];
        if (window.usuarioTemVisaoVonny(v)) return v;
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
        loginOverlay.style.display = autenticado || vnLinkEmValidacao ? 'none' : 'flex';
        if(autenticado&&document.getElementById('vnRecuperarForm')&&!document.getElementById('vnRecuperarForm').hidden)window.voltarLoginVonny?.();
    }
    if (trocaOverlay) {
        
        trocaOverlay.style.display = precisaTrocar ? 'flex' : 'none';
        if (precisaTrocar) {
            garantirControlesCodigoEmailNaTrocaSenha();
            var sub = document.getElementById('vnTrocaSenhaSubtitulo');
            if (sub && conta) {
sub.textContent = 'Olá, ' + (conta.nome || conta.usuario) + '! Defina sua nova senha segura.' + (vnRecuperacao ? ' Conta vinculada ao link: ' + conta.email : '');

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

    vnAtualizarConfiguracoes(autenticado && !precisaTrocar, conta);
    if(!window.usuarioTemVisaoVonny('inventarios-vonny'))document.getElementById('vnInvRoot')?.remove();
    [...window._VN_TODAS_VISOES,'vonny-life','inventarios-vonny'].forEach(function(chave) {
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



// Configurações pessoais: independentes das visões e do grupo de lojas.
var vnConfigOcupado=false, vnConfigId=null;
function vnConfigEl(id){return document.getElementById(id);}
function vnConfigStatus(msg,erro=false){
    const el=vnConfigEl('vnConfigStatus');if(el){el.textContent=msg;el.classList.toggle('vn-config-error',erro);}
}
function vnConfigRegrasSenha(atual,nova,conf){
    const regras=window.avaliarForcaSenhaVonny(nova);
    return {...regras,diferente:!!atual&&!!nova&&nova!==atual,confirmacao:!!nova&&nova===conf};
}
window.validarSenhaConfiguracoesVonny=function(){
    const atual=vnConfigEl('vnConfigSenhaAtual')?.value||'',nova=vnConfigEl('vnConfigSenhaNova')?.value||'',conf=vnConfigEl('vnConfigSenhaConfirmar')?.value||'';
    const regras=vnConfigRegrasSenha(atual,nova,conf);
    vnConfigEl('vnConfigSenhaRegras')?.querySelectorAll('[data-regra]').forEach(el=>{
        const ok=!!regras[el.dataset.regra];el.classList.toggle('vn-config-ok',ok);
        el.setAttribute('aria-label',el.textContent+(ok?' — atendido':' — pendente'));
    });
    return regras;
};
function vnConfigMensagemAuth(erro,etapa){
    const codigo=erro?.code, status=Number(erro?.status);
    const mensagens={
        current_password_required:'O serviço exigiu a confirmação da senha atual na alteração. Atualize a página e tente novamente. Se persistir, contate o administrador.',
        current_password_invalid:'Senha atual incorreta.',
        invalid_credentials:'Senha atual incorreta.',
        same_password:'A nova senha precisa ser diferente da atual.',
        weak_password:'O serviço de segurança recusou a nova senha. Escolha uma senha mais forte e não utilizada anteriormente.',
        reauthentication_needed:'O serviço exige uma nova confirmação de identidade. Entre novamente; se persistir, use a recuperação de senha.',
        reauthentication_not_valid:'A confirmação de identidade expirou ou não foi aceita. Entre novamente.',
        session_not_found:'A sessão expirou. Entre novamente e tente alterar sua senha.',
        session_expired:'A sessão expirou. Entre novamente e tente alterar sua senha.',
        bad_jwt:'A sessão não é mais válida. Entre novamente.',
        refresh_token_not_found:'A sessão expirou. Entre novamente.',
        user_banned:'O acesso está bloqueado. Contate o responsável pela intranet.',
        email_not_confirmed:'Seu e-mail ainda não foi confirmado. Procure o responsável pela intranet.',
        over_request_rate_limit:'Muitas tentativas em pouco tempo. Aguarde alguns minutos antes de tentar novamente.',
        request_timeout:'O serviço demorou para responder. Confira a conexão e tente novamente.'
    };
    if(Object.prototype.hasOwnProperty.call(mensagens,codigo))return mensagens[codigo];
    if(status===429)return mensagens.over_request_rate_limit;
    if(erro?.name==='AuthRetryableFetchError'||erro instanceof TypeError||status>=500)return 'Falha de conexão com o serviço de segurança. Aguarde e tente novamente.';
    const fases={identidade:'Não foi possível confirmar a sessão atual.',credencial:'Não foi possível confirmar sua senha atual.',perfil:'Não foi possível consultar o status da sua conta.',alteracao:'O serviço não confirmou a alteração da senha.'};
    return (fases[etapa]||'Não foi possível concluir a alteração.')+' Tente novamente ou contate o administrador.'+(status>=400&&status<600?' (HTTP '+status+')':'');
}
function vnConfigLimparCampos(){
    ['vnConfigSenhaAtual','vnConfigSenhaNova','vnConfigSenhaConfirmar'].forEach(id=>{const e=vnConfigEl(id);if(e)e.value='';});
    window.validarSenhaConfiguracoesVonny();
}
function vnConfigBloquear(estado){
    vnConfigOcupado=estado;
    ['vnConfigFechar','vnConfigAbrirSenha','vnConfigCancelarSenha','vnConfigSalvarSenha','vnConfigSenhaAtual','vnConfigSenhaNova','vnConfigSenhaConfirmar','btnSairVonny'].forEach(id=>{const e=vnConfigEl(id);if(e)e.disabled=estado;});
}
function vnAtualizarConfiguracoes(liberado,conta){
    const btn=vnConfigEl('vnBtnConfiguracoes'),d=vnConfigEl('vnConfigDialog');
    if(btn)btn.hidden=!liberado;
    if(d?.open&&(!liberado||conta?.id!==vnConfigId)){d.close();window.limparConfiguracoesVonny();}
}
window.limparConfiguracoesVonny=function(){
    vnConfigId=null;vnConfigLimparCampos();vnConfigStatus('');
    const f=vnConfigEl('vnConfigSenhaForm');if(f)f.hidden=true;
    const n=vnConfigEl('vnConfigNome'),e=vnConfigEl('vnConfigEmail');if(n)n.textContent='Minha conta';if(e)e.textContent='';
};
window.abrirConfiguracoesVonny=function(){
    if(!window.estaAutenticadoVonny()||window.precisaTrocarSenhaVonny()||vnConfigOcupado)return;
    const d=vnConfigEl('vnConfigDialog');if(!d||d.open||!vnConta)return;
    window.limparConfiguracoesVonny();vnConfigId=vnConta.id;
    vnConfigEl('vnConfigNome').textContent=vnConta.nome||vnConta.usuario||'Minha conta';
    vnConfigEl('vnConfigEmail').textContent=vnConta.email||'';
    vnConfigEl('vnThemeSelect').value=document.documentElement.getAttribute('data-theme')||'dark';
    d.showModal();
};
window.fecharConfiguracoesVonny=function(){if(!vnConfigOcupado)vnConfigEl('vnConfigDialog')?.close();};
window.cancelarConfiguracoesVonny=function(event){if(vnConfigOcupado)event.preventDefault();};
window.abrirSenhaConfiguracoesVonny=function(){
    if(vnConfigOcupado||!vnConfigEl('vnConfigDialog')?.open||vnConta?.id!==vnConfigId||!window.estaAutenticadoVonny()||window.precisaTrocarSenhaVonny())return;
    vnConfigStatus('');vnConfigEl('vnConfigSenhaForm').hidden=false;window.validarSenhaConfiguracoesVonny();vnConfigEl('vnConfigSenhaAtual').focus();
};
window.cancelarSenhaConfiguracoesVonny=function(){
    if(vnConfigOcupado)return;vnConfigLimparCampos();vnConfigStatus('');vnConfigEl('vnConfigSenhaForm').hidden=true;
};
window.alterarSenhaConfiguracoesVonny=async function(event){
    event.preventDefault();
    if(vnConfigOcupado||!vnConfigEl('vnConfigDialog')?.open||!window.estaAutenticadoVonny()||window.precisaTrocarSenhaVonny()||!vnConfigId||vnConta?.id!==vnConfigId)return;
    const id=vnConfigId,geracao=vnGeracaoSessao;
    const atual=vnConfigEl('vnConfigSenhaAtual').value,nova=vnConfigEl('vnConfigSenhaNova').value,conf=vnConfigEl('vnConfigSenhaConfirmar').value;
    const regras=window.validarSenhaConfiguracoesVonny();
    if(!atual){vnConfigStatus('Informe sua senha atual.',true);vnConfigEl('vnConfigSenhaAtual').focus();return;}
    if(!nova){vnConfigStatus('Informe a nova senha.',true);vnConfigEl('vnConfigSenhaNova').focus();return;}
    const faltam=[['tamanho','12 caracteres'],['maiuscula','letra maiúscula'],['minuscula','letra minúscula'],['numero','número'],['especial','caractere especial']].filter(([regra])=>!regras[regra]).map(([,texto])=>texto);
    if(faltam.length){vnConfigStatus('A nova senha ainda precisa de: '+faltam.join(', ')+'.',true);vnConfigEl('vnConfigSenhaNova').focus();return;}
    if(!regras.diferente){vnConfigStatus('A nova senha precisa ser diferente da atual.',true);vnConfigEl('vnConfigSenhaNova').focus();return;}
    if(!regras.confirmacao){vnConfigStatus('A confirmação deve ser idêntica à nova senha.',true);vnConfigEl('vnConfigSenhaConfirmar').focus();return;}
    let cliente=null,alterada=false,etapa='identidade';
    const aindaMesmaConta=()=>vnConfigId===id&&vnConta?.id===id&&vnGeracaoSessao===geracao&&window.estaAutenticadoVonny()&&!window.precisaTrocarSenhaVonny();
    vnConfigBloquear(true);vnConfigStatus('Confirmando sua identidade…');
    try{
        const db=obterClienteSupabase();
        if(!db)throw Error('servico');
        const identidade=await db.auth.getUser();
        if(identidade.error)throw identidade.error;
        if(identidade.data?.user?.id!==id||!identidade.data?.user?.email||!aindaMesmaConta())throw Error('sessao');
        // Reautenticação em memória: jamais troca a sessão da aplicação ou de outra aba.
        cliente=obterClienteSupabase({auth:{storageKey:'vn-config-'+crypto.randomUUID(),persistSession:false,detectSessionInUrl:false,autoRefreshToken:false}});
        if(!cliente)throw Error('servico');
        etapa='credencial';
        const login=await cliente.auth.signInWithPassword({email:identidade.data.user.email,password:atual});
        if(login.error)throw login.error;
        if(!login.data?.session||login.data?.user?.id!==id||login.data?.session?.user?.id!==id)throw Error('sessao');
        if(!aindaMesmaConta())throw Error('sessao');
        etapa='perfil';
        const perfil=await cliente.from('intranet_perfis').select('id,status').eq('id',id).maybeSingle();
        if(perfil.error)throw perfil.error;
        if(perfil.data?.id!==id||perfil.data.status!=='ATIVO'||!aindaMesmaConta())throw Error('sessao');
        vnConfigStatus('Salvando nova senha…');
        etapa='alteracao';
        // O Auth exige current_password nesta mesma solicitação, mesmo após a reautenticação.
        const resultado=await cliente.auth.updateUser({password:nova,current_password:atual});
        if(resultado.error)throw resultado.error;
        if(resultado.data?.user?.id!==id)throw Error('sessao');
        alterada=true;
        if(aindaMesmaConta()&&typeof window.registrarHistoricoVonny==='function'){try{window.registrarHistoricoVonny('EDITAR','Alterou a própria senha.','SEGURANCA');}catch(_){}}
    }catch(e){
        if(vnConfigId===id)vnConfigStatus(e.message==='sessao'?'A sessão mudou ou a conta não está ativa. Entre novamente.':e.message==='servico'?'O serviço de segurança está indisponível. Atualize a página e tente novamente.':vnConfigMensagemAuth(e,etapa),true);
    }finally{
        if(cliente){try{await cliente.auth.signOut({scope:'local'});}catch(_){}}
        vnConfigLimparCampos();vnConfigBloquear(false);
    }
    if(alterada&&aindaMesmaConta()){
        // Não encerra uma conta diferente que possa ter assumido a aba.
        const db=obterClienteSupabase();
        try{
            const sessao=await db.auth.getSession();
            if(aindaMesmaConta()&&sessao.data.session?.user?.id===id){
                await window.sairLoginVonny();
                if(vnConta?.id===id)vnConfigStatus('Senha alterada. Saia e entre novamente com a nova senha.');
                else alert('Senha alterada com sucesso. Entre novamente com a nova senha.');
            }else if(aindaMesmaConta()){
                vnLimparSessao();alert('Senha alterada com sucesso. Entre novamente com a nova senha.');
            }
        }catch(_){if(vnConfigId===id)vnConfigStatus('Senha alterada. Saia e entre novamente com a nova senha.');}
    }
};

/* Recuperação individual: apenas Supabase Auth, sem consultar cadastros. */
var vnRecuperacaoEmEnvio=false, vnRecuperacaoProximoEnvio=0;
window.abrirRecuperacaoVonny=function(){
    if(window.estaAutenticadoVonny())return;
    const login=document.getElementById('vnLoginForm'),form=document.getElementById('vnRecuperarForm'),email=document.getElementById('vnRecuperarEmail'),senha=document.getElementById('vnLoginSenha');
    if(!login||!form||!email)return;
    const origem=document.getElementById('vnLoginUsuario');email.value=origem?.validity.valid?origem.value.trim():'';
    if(senha)senha.value='';
    document.getElementById('vnRecuperarStatus').textContent='';
    login.hidden=true;form.hidden=false;email.focus();
};
window.voltarLoginVonny=function(){
    const login=document.getElementById('vnLoginForm'),form=document.getElementById('vnRecuperarForm');
    if(!login||!form)return;form.hidden=true;login.hidden=false;document.getElementById('vnRecuperarEmail').value='';document.getElementById('vnRecuperarStatus').textContent='';document.getElementById('vnLoginUsuario')?.focus();
};
window.solicitarRecuperacaoVonny=async function(event){
    event.preventDefault();if(window.estaAutenticadoVonny()||vnRecuperacaoEmEnvio)return;
    const email=document.getElementById('vnRecuperarEmail'),status=document.getElementById('vnRecuperarStatus'),btn=document.getElementById('vnRecuperarEnviar');
    if(!email?.checkValidity()){email?.reportValidity();return;}
    if(Date.now()<vnRecuperacaoProximoEnvio){status.textContent='Aguarde um minuto antes de solicitar novamente.';return;}
    vnRecuperacaoEmEnvio=true;vnRecuperacaoProximoEnvio=Date.now()+60000;btn.disabled=true;status.textContent='Processando solicitação…';
    const mensagem='Se houver uma conta apta à recuperação, verifique sua caixa de entrada e o spam. Se não receber o link, aguarde e procure o responsável pela intranet.';
    try{
        const db=obterClienteSupabase();
        if(!db)throw Error('Auth indisponível');
        const destino=new URL('./',window.location.href);
        if(!destino.pathname.split('/').includes('01_homologacao'))throw Error('Ambiente inválido');
        await db.auth.resetPasswordForEmail(email.value.trim().toLowerCase(),{redirectTo:destino.href});
        status.textContent=mensagem;
    }catch{status.textContent=mensagem;}
    finally{vnRecuperacaoEmEnvio=false;btn.disabled=false;}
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
    if (vnSessaoEmRestauracao || vnRecuperacao || vnIdRecuperacao) return;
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
    if (!vnConta || !window.precisaTrocarSenhaVonny() || vnSessaoEmRestauracao) return;
    var nova = document.getElementById('vnNovaSenhaInput');
    var conf = document.getElementById('vnConfirmarSenhaInput');
    var senha = nova ? nova.value : '';
    if (!window.avaliarForcaSenhaVonny(senha).valida || senha !== (conf ? conf.value : '')) {
        vnErro('vnTrocaSenhaErro', 'Use 12 caracteres, maiúscula, minúscula, número e símbolo. Confirme a senha.'); return;
    }
    vnSessaoEmRestauracao = true;
    var acessoIndividual = vnRecuperacao;
    try {
        if (acessoIndividual) {
            var db = obterClienteSupabase();
            var identidade = await db.auth.getUser();
            if (!vnAbaRecuperacao || !vnIdRecuperacao || vnConta?.id !== vnIdRecuperacao ||
                identidade.error || identidade.data.user?.id !== vnIdRecuperacao) {
                try { await db.auth.signOut({scope:'local'}); } catch(_) {}
                vnLimparSessao();
                vnErro('vnLoginErro','Conta do link não confirmada. Solicite outro e-mail.');
                return;
            }
        }
        if (vnTrocaObrigatoria) {
            await vnChamarGestaoUsuarios({acao:'trocar_senha', senha:senha});
            var refresh = await obterClienteSupabase().auth.refreshSession();
            if (refresh.error) { await window.sairLoginVonny(); return; }
        } else {
            var { error } = await obterClienteSupabase().auth.updateUser({password: senha});
            if (error) throw error;
        }
        if (nova) nova.value = ''; if (conf) conf.value = '';
        vnErro('vnTrocaSenhaErro', '');
        if (acessoIndividual) {
            var emailConfirmado = vnConta?.email || '';
            try { await obterClienteSupabase().auth.signOut({scope:'local'}); } catch(_) {}
            vnLimparSessao();
            var campoLogin = document.getElementById('vnLoginUsuario');
            if (campoLogin) campoLogin.value = emailConfirmado;
            vnErro('vnLoginErro','');
            alert('Senha alterada com sucesso. Entre com seu e-mail e a nova senha.');
            return;
        }
        vnRecuperacao = false;
        vnIdRecuperacao = null;
        await vnRestaurarSessao(true);
        if (!window.precisaTrocarSenhaVonny()) alert('Senha alterada com sucesso.');
    } catch (e) { vnErro('vnTrocaSenhaErro', e.message || 'Não foi possível alterar a senha.'); }
    finally { vnSessaoEmRestauracao = false; }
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
    if (!vnPodeGerirPerfil(alvo) || alvo.status !== 'ATIVO') { alert('Selecione um usuário ativo e autorizado.'); return; }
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

var vnCadastroVisoesAntes=null, vnCadastroPerfilAntes=null, vnModeloCadastro=null, vnModelosCadastro=[];
var vnEdicaoUsuarioEmAndamento=false;
function vnCadastroOcupado(){return vnCadastroEmAndamento||vnEdicaoUsuarioEmAndamento;}
function vnChecksCadastro(){return Array.from(document.querySelectorAll('#vnFormUsuario .vn-chk-visao'));}
function vnMontarVisoesCadastro(){
 vnMontarPerfilCampos();
 const box=document.getElementById('vnCadastroCatalogo');if(!box)return;
 box.replaceChildren();
 for(const g of vnCatalogoVisoes()){
  const f=document.createElement('fieldset');f.style.cssText='min-width:0;border:1px solid var(--border-color);border-radius:8px;padding:10px;';
  const l=document.createElement('legend');l.textContent=g.nome;l.style.cssText='font-weight:700;color:var(--primary);padding:0 5px;';f.appendChild(l);
  for(const k of g.keys){const label=document.createElement('label');label.className='vn-visao-check';label.style.cssText='display:flex;gap:6px;margin:6px 0;white-space:normal;';const c=document.createElement('input');c.type='checkbox';c.className='vn-chk-visao';c.value=k;c.checked=k==='inicio';c.onchange=vnAtualizarResumoCadastro;label.append(c,document.createTextNode(VN_VISOES_LABELS[k]));f.appendChild(label);}
  box.appendChild(f);
 }
 vnAtualizarResumoCadastro();
}
function vnAtualizarResumoCadastro(){
    const checks=vnChecksCadastro(), n=checks.filter(c=>c.checked).length;
    const resumo=document.getElementById('vnCadastroVisoesResumo'), contagem=document.getElementById('vnCadastroVisoesContagem');
    if(resumo)resumo.textContent=n+' '+(n===1?'visão liberada':'visões liberadas')+' de '+checks.length;
    if(contagem)contagem.textContent=n+' de '+checks.length+' selecionadas';
}
window.abrirVisoesCadastroVonny=function(){
    const modal=document.getElementById('vnModalVisoesCadastro'), pai=document.getElementById('vnModalUsuario');
    if(!window.usuarioTemVisaoVonny('administrativo')||vnCadastroOcupado()||!pai?.open||!modal||modal.open)return;
    const checks=vnChecksCadastro();vnCadastroVisoesAntes=checks.map(c=>c.checked);vnCadastroPerfilAntes={role:document.getElementById('vnUserPerfilAcesso')?.value,grupo:document.getElementById('vnUserGrupoAcesso')?.value,modelo:vnModeloCadastro};
    checks.forEach(c=>c.onchange=vnAtualizarResumoCadastro);vnAtualizarResumoCadastro();modal.showModal();
};
window.fecharVisoesCadastroVonny=function(aplicar){
    const modal=document.getElementById('vnModalVisoesCadastro');if(!modal?.open)return;
    if(!aplicar&&vnCadastroVisoesAntes){const r=document.getElementById('vnUserPerfilAcesso'),g=document.getElementById('vnUserGrupoAcesso');if(r&&g&&vnCadastroPerfilAntes){r.value=vnCadastroPerfilAntes.role;g.value=vnCadastroPerfilAntes.grupo;vnModeloCadastro=vnCadastroPerfilAntes.modelo;}vnChecksCadastro().forEach((c,i)=>c.checked=vnCadastroVisoesAntes[i]);vnSincronizarCampoPerfil();}
    vnCadastroVisoesAntes=null;vnCadastroPerfilAntes=null;modal.close();vnAtualizarResumoCadastro();
};
function vnAbrirCadastroUsuario(titulo){
    const modal=document.getElementById('vnModalUsuario');
    if(!modal||!window.usuarioTemVisaoVonny('administrativo')||vnCadastroOcupado())return;
    const t=document.getElementById('vnTituloCadastroUsuario');if(t)t.textContent=titulo;
    vnAtualizarResumoCadastro();if(!modal.open)modal.showModal();
    document.getElementById('vnUserNome')?.focus();
}
window.novoCadastroUsuarioVonny=function(){
    if(!window.usuarioTemVisaoVonny('administrativo')||vnCadastroOcupado())return;
    window.limparFormularioUsuarioVonny();vnAbrirCadastroUsuario('Novo cadastro');
};
window.fecharCadastroUsuarioVonny=function(){
    if(vnCadastroOcupado())return;
    const modal=document.getElementById('vnModalUsuario');if(!modal?.open)return;
    window.fecharVisoesCadastroVonny(false);modal.close();window.limparFormularioUsuarioVonny();
};
function vnFecharCadastroSalvo(){
    const modal=document.getElementById('vnModalUsuario');
    if(modal?.open)modal.close();
    window.limparFormularioUsuarioVonny();
}
window.marcarTodasVisoesUsuarioVonny = function(marcar) {
    document.querySelectorAll('.vn-chk-visao').forEach(function(chk) {
        if(!chk.disabled)chk.checked = Boolean(marcar);
    });
    vnAtualizarResumoCadastro();
};

window.limparFormularioUsuarioVonny = function() {
    void vnPreencherPerfilCampos(null);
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
    vnAtualizarResumoCadastro();
};

window.editarUsuarioVonny = function(idUsuario) {
    var alvo = vnUsuarios.find(function(u) { return u.id === idUsuario; });
    if (!vnPodeEditarPerfil(alvo) || !window.usuarioTemVisaoVonny('administrativo') || vnCadastroOcupado()) return;
    var campos = {vnUserIdEdicao:alvo.id,vnUserNome:alvo.nome,vnUserEmail:alvo.email,vnUserCargo:alvo.cargo,vnUserDepartamento:alvo.departamento,vnUserLogin:alvo.usuario,vnUserStatus:alvo.status};
    Object.keys(campos).forEach(function(id){var el=document.getElementById(id); if(el) el.value=campos[id] || '';});
    document.querySelectorAll('.vn-chk-visao').forEach(function(chk){chk.checked=vnExpandirVisoes(alvo.visoes).has(chk.value);});
    ['vnUserSenha','vnUserTrocaObrigatoria'].forEach(function(id){var el=document.getElementById(id); if(el) el.disabled=true;});
    var senha=document.getElementById('vnUserSenha'); if(senha){senha.value=''; senha.placeholder='Gerenciada no Supabase Auth'; senha.required=false;}
    var hint=document.getElementById('vnHintSenhaUsuario'); if(hint) hint.textContent='A senha não é exibida. Alterar e-mail exige confirmação de identidade.';
    document.getElementById('vnUserEmail').disabled=false;void vnPreencherPerfilCampos(alvo);
    var btn=document.getElementById('vnBtnSalvarUsuario'); if(btn) btn.textContent='Atualizar perfil';
    vnAbrirCadastroUsuario('Editar cadastro');
};

var vnCadastroEmAndamento = false;
async function vnChamarGestaoUsuarios(payload) {
    if(['excluir_usuario','reenviar_email','resetar_senha'].includes(payload?.acao)&&!vnPodeGerirPerfil(window.obterUsuariosVonny().find(u=>u.id===payload.id)))throw Error('Perfil protegido pela hierarquia administrativa.');
    if(payload?.acao==='criar_usuario'&&Array.isArray(payload.visoes)&&payload.visoes.includes('administrativo')&&vnConta?.id!==VN_MASTER_PERFIL_ID)throw Error('Apenas o Master pode conceder acesso administrativo.');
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
    event?.preventDefault();
    if(!window.usuarioTemVisaoVonny('administrativo')||vnCadastroOcupado()||!document.getElementById('vnModalUsuario')?.open||document.getElementById('vnModalVisoesCadastro')?.open)return;
    const valor=id=>(document.getElementById(id)?.value||'').trim(),id=valor('vnUserIdEdicao');
    const perfil={modelo:vnModeloCadastro,nome:valor('vnUserNome'),email:valor('vnUserEmail').toLowerCase(),usuario:valor('vnUserLogin').toLowerCase(),cargo:valor('vnUserCargo'),departamento:valor('vnUserDepartamento'),status:valor('vnUserStatus'),role:valor('vnUserPerfilAcesso')||'usuario',grupo:valor('vnUserGrupoAcesso')||null,visoes:vnChecksCadastro().filter(c=>c.checked).map(c=>c.value)};
    if(!vnPerfilFormReady){alert('Aguarde a consulta dos grupos de acesso.');return;}
    if(!perfil.nome||!perfil.usuario||!perfil.email||!perfil.visoes.length){alert('Confira nome, usuário, e-mail e visões.');return;}
    if(perfil.role==='master'&&!vnEhMaster()){alert('Somente o Master pode conceder o perfil Master.');return;}
    const alvo=id?vnUsuarios.find(u=>u.id===id):null;
    if(id&&!vnPodeEditarPerfil(alvo))return;
    const emailMudou=!!alvo&&alvo.email.toLowerCase()!==perfil.email;
    if(emailMudou&&!confirm('Confirma alterar o e-mail de acesso? O novo endereço deverá ser usado no próximo login. Confira cuidadosamente o endereço.'))return;
    vnCadastroEmAndamento=true;const btn=document.getElementById('vnBtnSalvarUsuario');if(btn)btn.disabled=true;
    let criado=false, emailAlterado=false;
    try{
      let target=id, statusEmail='';
      if(!target){
        const resposta=await vnChamarGestaoUsuarios({acao:'criar_usuario',nome:perfil.nome,email:perfil.email,usuario:perfil.usuario,cargo:perfil.cargo,departamento:perfil.departamento,status:perfil.status,visoes:['inicio']});
        criado=true;statusEmail=vnMensagemEmail(resposta.emailStatus);
        const r=await obterClienteSupabase().from('intranet_perfis').select('id').eq('usuario',perfil.usuario).eq('email',perfil.email).single();if(r.error||!r.data)throw Error('Cadastro criado; não foi possível confirmar o perfil.');
        target=r.data.id;
      }
      if(emailMudou){await vnAlterarEmailPerfil(target,perfil.email);emailAlterado=true;}
      const r=await obterClienteSupabase().rpc('vn_perfil_configurar_modelo',{p_modelo:perfil.modelo,p_id:target,p_nome:perfil.nome,p_usuario:perfil.usuario,p_cargo:perfil.cargo,p_departamento:perfil.departamento,p_status:perfil.status,p_role:perfil.role,p_grupo:perfil.grupo,p_visoes:perfil.visoes});
      if(r.error||r.data!==true)throw r.error||Error('Permissão não confirmada.');
      if(target===vnConta?.id){await vnRestaurarSessao(false);}
      vnFecharCadastroSalvo();await window.renderizarUsuariosVonny();
      window.registrarHistoricoVonny(id?'EDITAR':'ADICIONAR','Configurou perfil e visões.','USUARIOS');
      alert((id?'Perfil atualizado.':'Usuário cadastrado. ')+statusEmail+(emailAlterado?' Novo e-mail atualizado no Auth.':''));
    }catch(e){alert((criado?'Cadastro criado com acesso inicial; revise o perfil antes de repetir. ':emailAlterado?'E-mail atualizado; outras alterações não confirmadas. ':'')+(e.message||'Operação não confirmada.'));}
    finally{vnCadastroEmAndamento=false;if(btn)btn.disabled=false;}
};
var vnStatusUsuariosEmAndamento = new Set();
async function vnAlterarStatusUsuario(id, novoStatus) {
    if (!window.usuarioTemVisaoVonny('administrativo') || !vnConta || id === vnConta.id || id === '8e039fbd-d9ab-437a-8dca-41468afc8d40' || vnStatusUsuariosEmAndamento.has(id)) return;
    if (novoStatus !== 'ATIVO' && novoStatus !== 'INATIVO') return;
    var alvo = window.obterUsuariosVonny().find(function(u){return u.id === id;});
    if (!vnPodeGerirPerfil(alvo) || alvo.status === novoStatus) return;
    var reativar = novoStatus === 'ATIVO';
    var mensagem = reativar ? 'Reativar o acesso de '+alvo.nome+'? A senha e as permissões existentes serão mantidas.' : 'Desativar o acesso de '+alvo.nome+'? A conta continuará cadastrada no Supabase.';
    if (!confirm(mensagem)) return;
    vnStatusUsuariosEmAndamento.add(id);
    try {
        var {data,error} = await obterClienteSupabase().from('intranet_perfis').update({status:novoStatus}).eq('id',id).eq('status',alvo.status).select('id,status').single();
        if(error || !data || data.status !== novoStatus) throw Error('Alteração não confirmada pelo banco. Atualize a lista e tente novamente.');
        window.registrarHistoricoVonny('EDITAR', reativar ? 'Reativou um perfil.' : 'Desativou um perfil.','USUARIOS');
        alert(reativar ? 'Usuário reativado com sucesso!' : 'Usuário desativado com sucesso!');
    } catch(e) { console.error(e); alert(e.message || 'Não foi possível alterar o status do perfil.'); }
    finally { vnStatusUsuariosEmAndamento.delete(id); await window.renderizarUsuariosVonny(); }
}
window.desativarUsuarioVonny = function(id) { return vnAlterarStatusUsuario(id,'INATIVO'); };
window.reativarUsuarioVonny = function(id) { return vnAlterarStatusUsuario(id,'ATIVO'); };

var vnExclusoesEmAndamento = new Set();
var vnUsuariosArquivados = [];
window.excluirUsuarioVonny = async function(id) {
    if (!window.usuarioTemVisaoVonny('administrativo') || !vnConta || id === vnConta.id || id === '8e039fbd-d9ab-437a-8dca-41468afc8d40' || vnExclusoesEmAndamento.has(id)) return;
    var alvo = window.obterUsuariosVonny().find(function(u){return u.id===id;});
    if (!vnPodeGerirPerfil(alvo) || !confirm('Excluir definitivamente o acesso de '+alvo.nome+'? O cadastro será preservado no histórico e o e-mail poderá ser reutilizado.')) return;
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
        vnUsuariosArquivados=(r.data||[]).filter(vnPodeVerPerfil);
        var atuais=window.obterUsuariosVonny();
        corpo.innerHTML=vnUsuariosArquivados.map(function(u){
            var existe=atuais.some(function(a){return a.email.toLowerCase()===u.email.toLowerCase() || a.usuario.toLowerCase()===u.usuario.toLowerCase();});
            var estado=!u.excluido_em?'Exclusão pendente':existe?'Recadastrado ou em uso':'Excluído';
            return '<tr><td>'+escaparHtmlEmail(u.nome)+'</td><td>'+escaparHtmlEmail(u.email)+'</td><td>'+escaparHtmlEmail(u.usuario)+'</td><td>'+escaparHtmlEmail(u.excluido_em?new Date(u.excluido_em).toLocaleString('pt-BR'):'—')+'</td><td>'+escaparHtmlEmail(estado)+'</td><td>'+((u.excluido_em&&!existe)?'<button type="button" onclick="window.restaurarUsuarioVonny('+escaparAtributoJs(u.id)+')">Restaurar cadastro</button>':'—')+'</td></tr>';
        }).join('') || '<tr><td colspan="6">Nenhum usuário excluído.</td></tr>';
    } catch(e) { if(corpo.isConnected) corpo.textContent='Não foi possível consultar o histórico de excluídos.'; }
};
window.restaurarUsuarioVonny = function(id) {
    if(!window.usuarioTemVisaoVonny('administrativo')||vnCadastroOcupado()) return;
    var alvo=vnUsuariosArquivados.find(function(u){return u.id===id && u.excluido_em;});
    if(!alvo) return;
    if(window.obterUsuariosVonny().some(function(u){return u.email.toLowerCase()===alvo.email.toLowerCase() || u.usuario.toLowerCase()===alvo.usuario.toLowerCase();})) {alert('E-mail ou usuário já está cadastrado.');return;}
    if(!confirm('Restaurar os dados do cadastro? Revise as permissões antes de salvar. Uma nova senha será definida pelo usuário.')) return;
    window.limparFormularioUsuarioVonny();
    var campos={vnUserNome:alvo.nome,vnUserEmail:alvo.email,vnUserCargo:alvo.cargo,vnUserDepartamento:alvo.departamento,vnUserLogin:alvo.usuario,vnUserStatus:'ATIVO'};
    Object.keys(campos).forEach(function(k){var el=document.getElementById(k);if(el)el.value=campos[k]||'';});
    document.querySelectorAll('.vn-chk-visao').forEach(function(chk){chk.checked=false;});
    vnAbrirCadastroUsuario('Restaurar cadastro');
    alert('Selecione as visões permitidas e clique em Cadastrar / Salvar Usuário. O e-mail será enviado automaticamente.');
};

function vnCatalogoVisoes(){
    return [...new Set(VN_CATALOGO_VISOES.map(x=>x[0]))].map(nome=>({nome,keys:VN_CATALOGO_VISOES.filter(x=>x[0]===nome).map(x=>x[1])}));
}
function vnContarVisoes(visoes){
    const exp=vnExpandirVisoes(visoes);
    return vnCatalogoVisoes().flatMap(g=>g.keys).filter(k=>exp.has(k)).length;
}
function vnVisoesParaSalvar(original,selecionadas){
    const keys=vnCatalogoVisoes().flatMap(g=>g.keys);
    // Preserve legacy keys not displayed, except broad group aliases which would re-enable removed children.
    return [...new Set([...keys.filter(k=>selecionadas.has(k)),...(original||[]).filter(k=>!keys.includes(k)&&!['controladoria','recebimento'].includes(k))])];
}
window.abrirVisoesUsuarioVonny=async function(id){
    if(!vnConta||!window.usuarioTemVisaoVonny('administrativo')||document.getElementById('vnDialogVisoesUsuario'))return;
    const tabela=document.getElementById('vnUsuariosCorpo');
    const actor=vnConta.id;
    try{
        const res=await obterClienteSupabase().from('intranet_perfis').select('id,nome,usuario,visoes,perfil_acesso,grupo_acesso,modelo_visoes_id').eq('id',id).single();
        if(res.error)throw res.error;
        if(!tabela?.isConnected||vnConta?.id!==actor||!window.usuarioTemVisaoVonny('administrativo')||document.getElementById('vnDialogVisoesUsuario'))return;
        const alvo=res.data, original=Array.isArray(alvo.visoes)?alvo.visoes.slice():[], exp=vnExpandirVisoes(original);
        const protegido=!vnPodeGerirPerfil(alvo)||alvo.perfil_acesso!=='usuario';
        const dlg=document.createElement('dialog');
        dlg.id='vnDialogVisoesUsuario';dlg.style.cssText='margin:auto;width:min(94vw,760px);max-height:85vh;overflow:auto;padding:22px;border:1px solid var(--border-color);border-radius:14px;background:var(--bg-card);color:var(--text-dark);';
        function el(tag,text,parent,css){const e=document.createElement(tag);if(text!==null)e.textContent=text;if(css)e.style.cssText=css;parent.appendChild(e);return e;}
        function button(text,parent,fn){const b=el('button',text,parent);b.type='button';b.className='vn-brand-btn';b.onclick=fn;return b;}
        el('h2','Visões permitidas',dlg,'color:var(--primary);margin:0 0 6px;');
        el('p',alvo.nome+' · '+alvo.usuario,dlg,'font-weight:700;margin-bottom:8px;');
        el('p',protegido?'Consulta somente leitura: este perfil está protegido pela hierarquia administrativa.':'Marque ou desmarque as funcionalidades desejadas. As alterações só serão aplicadas ao salvar.',dlg,'font-size:13px;margin-bottom:12px;');
        const resumo=el('p','',dlg,'font-size:13px;font-weight:700;color:var(--primary);margin-bottom:10px;');
        const ferramentas=el('div',null,dlg,'display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;');
        if(vnPodeEditarPerfil(alvo))button('Configurar perfil / regionais',dlg,()=>{dlg.close();window.editarUsuarioVonny(id);});
        const grid=el('div',null,dlg,'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:12px;');
        const checks=[],groups=[];
        const labels=VN_VISOES_LABELS;
        let saving=false,save,modelo=alvo.modelo_visoes_id||null,modelos=[];
        const atual=()=>new Set(checks.filter(c=>c.checked).map(c=>c.value));
        const initial=new Set(vnCatalogoVisoes().flatMap(g=>g.keys).filter(k=>exp.has(k)));
        function mudou(){const v=atual();return modelo!==(alvo.modelo_visoes_id||null)||v.size!==initial.size||[...v].some(k=>!initial.has(k));}
        function refresh(){resumo.textContent=atual().size+' de '+checks.length+' visões liberadas'+(modelo?' · Modelo: '+(modelos.find(m=>m.id===modelo)?.nome||'vinculado')+' (atualização automática)':' · Visões individuais');checks.forEach(c=>c.disabled=protegido||saving||!!modelo);for(const g of groups){const n=g.items.filter(c=>c.checked).length;g.check.checked=n===g.items.length;g.check.indeterminate=n>0&&n<g.items.length;g.check.disabled=protegido||saving||!!modelo;}if(save)save.disabled=protegido||saving||!mudou()||!atual().size;}
        for(const g of vnCatalogoVisoes().filter(g=>protegido||g.nome!=='Administrativo')){
            const field=el('fieldset',null,grid,'min-width:0;padding:12px;border:1px solid var(--border-color);border-radius:10px;');
            el('legend',g.nome,field,'font-weight:700;color:var(--primary);padding:0 6px;');
            const label=el('label',null,field,'display:flex;gap:8px;align-items:center;font-size:12px;font-weight:700;margin-bottom:10px;');
            const all=el('input',null,label);all.type='checkbox';all.disabled=protegido;all.setAttribute('aria-label','Liberar todas as visões de '+g.nome);el('span','Todas deste grupo',label);
            const items=[];groups.push({check:all,items});
            for(const k of g.keys.filter(k=>protegido||k!=='administrativo')){const l=el('label',null,field,'display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.4;margin:8px 0;');
                const c=el('input',null,l);c.type='checkbox';c.value=k;c.checked=initial.has(k);c.disabled=protegido;c.onchange=refresh;el('span',labels[k]||k,l);checks.push(c);items.push(c);}
            all.onchange=()=>{items.forEach(c=>c.checked=all.checked);refresh();};
        }
        const liberar=button('Liberar todas',ferramentas,()=>{if(modelo)return;checks.forEach(c=>c.checked=true);refresh();});
        const desmarcar=button('Desmarcar todas',ferramentas,()=>{if(modelo)return;checks.forEach(c=>c.checked=false);refresh();});
        liberar.disabled=desmarcar.disabled=protegido;
        if(!protegido){try{modelos=await vnLerModelosVisoes();button('Personalizar / desvincular',ferramentas,()=>{modelo=null;refresh();});modelos.forEach(m=>button(m.nome,ferramentas,()=>{modelo=m.id;checks.forEach(c=>c.checked=m.visoes.includes(c.value));refresh();}));}catch(e){console.warn('Modelos indisponíveis');}}
        const msg=el('p','',dlg,'font-size:13px;margin-top:12px;');msg.setAttribute('role','status');
        const foot=el('div',null,dlg,'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:14px;');
        const cancel=button(protegido?'Fechar':'Cancelar',foot,()=>{if(!saving)dlg.close();});
        save=button('Salvar visões',foot,async()=>{
            if(saving||protegido||!mudou()||!atual().size||vnConta?.id!==actor||!window.usuarioTemVisaoVonny('administrativo'))return;
            const visoes=[...atual()];
            if(!confirm('Salvar as novas permissões de '+alvo.nome+'?'))return;
            saving=true;cancel.disabled=true;checks.forEach(c=>c.disabled=true);groups.forEach(g=>g.check.disabled=true);liberar.disabled=desmarcar.disabled=true;refresh();msg.textContent='Salvando no Supabase…';
            let gravado=false;
            try{
                if(original.some(k=>!/^[-a-z]+$/.test(k)))throw Error('Permissões antigas inválidas. Consulte o administrador.');
                const r=await obterClienteSupabase().rpc('vn_perfil_visoes_modelo',{p_id:id,p_modelo:modelo,p_visoes:visoes,p_antes:original,p_modelo_antes:alvo.modelo_visoes_id||null});
                if(r.error||r.data!==true)throw r.error||Error('Alteração não confirmada. Feche e reabra a janela.');
                gravado=true;
                window.registrarHistoricoVonny('EDITAR','Atualizou visões de '+alvo.usuario,'USUARIOS');
                dlg.close();
                await window.renderizarUsuariosVonny();
                alert('Visões atualizadas no Supabase.');
            }catch(e){if(gravado){alert('Visões salvas. Atualize a lista para visualizar.');}else{msg.textContent=e.message||'Não foi possível salvar.';}}
            finally{saving=false;cancel.disabled=false;checks.forEach(c=>c.disabled=protegido);groups.forEach(g=>g.check.disabled=protegido);liberar.disabled=desmarcar.disabled=protegido;refresh();}
        });
        save.style.cssText+=';background:var(--vn-brand-action,#B91E63);color:white;';
        if(protegido){save.hidden=true;ferramentas.hidden=true;}
        dlg.addEventListener('cancel',e=>{if(saving)e.preventDefault();});
        dlg.addEventListener('close',()=>dlg.remove(),{once:true});
        document.body.appendChild(dlg);refresh();dlg.showModal();
    }catch(e){alert('Não foi possível consultar as visões: '+(e.message||'erro desconhecido'));}
};

function vnIndicadoresUsuarios(lista) {
    const total=lista.length;
    const ativos=lista.filter(u=>String(u.status||'').toUpperCase()==='ATIVO').length;
    const inativos=lista.filter(u=>String(u.status||'').toUpperCase()==='INATIVO').length;
    return {total,ativos,inativos,admin:lista.filter(u=>Array.isArray(u.visoes)&&u.visoes.includes('administrativo')).length,dept:new Set(lista.map(u=>String(u.departamento||'').trim().toLocaleLowerCase('pt-BR')).filter(Boolean)).size,outros:total-ativos-inativos};
}
function vnAtualizarPainelUsuarios(lista, mensagem) {
    const painel=document.getElementById('vnPainelUsuariosKpis');
    if(!painel||!window.usuarioTemVisaoVonny('administrativo'))return;
    const dados=Array.isArray(lista)?vnIndicadoresUsuarios(lista):null;
    painel.querySelectorAll('[data-vn-kpi]').forEach(el=>{el.textContent=dados?String(dados[el.dataset.vnKpi]):'—';});
    const pct=dados?.total?Math.round(dados.ativos/dados.total*100):0;
    const barra=document.getElementById('vnPainelUsuariosBarra');if(barra)barra.style.width=pct+'%';
    const estado=document.getElementById('vnPainelUsuariosEstado');
    if(estado)estado.textContent=mensagem||(pct+'% dos perfis ativos • Atualizado às '+new Date().toLocaleTimeString('pt-BR'));
}

window.renderizarUsuariosVonny = async function() {
    var corpo = document.getElementById('vnUsuariosCorpo');
    if (!corpo || !window.usuarioTemVisaoVonny('administrativo')) return;
    vnAtualizarPainelUsuarios(null,'Consultando o Supabase…');
    try { await vnCarregarUsuarios(); } catch(e) { console.error(e); if(corpo.isConnected){corpo.textContent='Erro ao consultar perfis no Supabase.';vnAtualizarPainelUsuarios(null,'Não foi possível consultar os perfis. Tente atualizar.');} return; }
    if (!window.usuarioTemVisaoVonny('administrativo') || !corpo.isConnected) return;
    var usuarios = window.obterUsuariosVonny();
    vnAtualizarPainelUsuarios(usuarios);
    await window.renderizarUsuariosArquivadosVonny();

    if (!usuarios.length) {
        corpo.innerHTML = '<tr><td colspan="10" style="padding:14px;text-align:center;opacity:0.7;">Nenhum usuário cadastrado.</td></tr>';
        return;
    }

    corpo.innerHTML = usuarios.map(function(u) {
        var idArg = escaparAtributoJs(u.id);
        var st = String(u.status || 'ATIVO').toUpperCase();
        var stStyle = st === 'ATIVO'
            ? 'background:rgba(16,185,129,0.16);color:#10B981;'
            : 'background:rgba(239,68,68,0.16);color:#EF4444;';
        var trocaBadge = '<span style="opacity:0.65;font-size:11px;">Gerenciada pelo Supabase Auth</span>';

        var perfilAcesso=vnNomePerfilAcesso(u), podeGerir=vnPodeGerirPerfil(u), podeEditar=vnPodeEditarPerfil(u);
        var totalVisoes=vnContarVisoes(u.visoes);
        var badgesVisoes=(u.modelo_visoes_id?'<span style="display:block;font-size:10px;color:var(--primary);margin-bottom:3px;">Modelo vinculado</span>':'')+'<button type="button" class="vn-brand-btn" style="white-space:nowrap;min-height:30px;padding:6px 10px;font-size:11px;" onclick="window.abrirVisoesUsuarioVonny('+idArg+')" title="Consultar e gerenciar visões"><i class="fa-solid fa-sliders" aria-hidden="true"></i> Visões ('+totalVisoes+')</button>';

        return '<tr style="border-bottom:1px solid var(--border-color);">' +
            '<td style="padding:9px 12px;font-weight:600;">' + escaparHtmlEmail(u.nome) + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(u.email || '—') + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(u.cargo || '—') + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(u.departamento || '—') + '</td>' +
            '<td style="padding:9px 12px;color:var(--primary);font-weight:600;">' + escaparHtmlEmail(u.usuario) + '</td>' +
            '<td style="padding:9px 12px;"><span style="display:inline-block;padding:4px 8px;border-radius:6px;border:1px solid var(--border-color);font-weight:700;font-size:11px;white-space:nowrap;color:var(--primary);">' + perfilAcesso + '</span></td>' +
            '<td style="padding:9px 12px;"><span style="padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700;' + stStyle + '">' + escaparHtmlEmail(st) + '</span></td>' +
            '<td style="padding:9px 12px;">' + trocaBadge + '</td>' +
            '<td style="padding:9px 12px;">' + badgesVisoes + '</td>' +
            '<td style="padding:9px 12px;white-space:nowrap;">' +
                (podeEditar ? '<button type="button" onclick="window.editarUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:#3B82F6;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;">Editar</button>' : '<span style="opacity:.7">Perfil protegido</span>') +

                (podeGerir && u.status === 'ATIVO' ? '<button type="button" onclick="window.reenviarEmailUsuarioVonny(' + idArg + ')" title="Reenviar e-mail de acesso" style="padding:4px 9px;background:#E83B84;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-envelope"></i> Reenviar E-mail</button>' : '') +
                (podeGerir && u.status === 'ATIVO' ? '<button type="button" onclick="window.resetarSenhaUsuarioVonny(' + idArg + ')" title="Resetar senha e enviar link de redefinição" style="padding:4px 9px;background:#B45309;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-key"></i> Resetar Senha</button>' : '') +
                (podeGerir ? (st === 'INATIVO' ? '<button type="button" onclick="window.reativarUsuarioVonny(' + idArg + ')" title="Reativar acesso existente" style="padding:4px 9px;background:#15803D;color:#fff;border:0;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-user-check"></i> Reativar</button>' : '<button type="button" onclick="window.desativarUsuarioVonny(' + idArg + ')" style="padding:4px 9px;color:#B45309;cursor:pointer;margin-right:5px;">Desativar</button>') + '<button type="button" onclick="window.excluirUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:#B91C1C;color:white;border:0;border-radius:5px;cursor:pointer;">Excluir</button>' : '') +

            '</td>' +
        '</tr>';
    }).join('');
};

/* #endregion */

/* ==========================================================================
   #region 8. HISTÓRICO DE ACESSOS E AÇÕES
   ========================================================================== */

// O histórico anterior permanece local; eventos novos são enviados com identidade autenticada.
var vnHistPendentes=new Map(),vnHistSincronizando=new Set(),vnHistFalha='';
function vnHistChave(id){return 'homologacao:vn_hist_pendentes:'+id;}
function vnHistFila(id){
 if(!vnHistPendentes.has(id)){let q=[];try{q=JSON.parse(localStorage.getItem(vnHistChave(id))||'[]');}catch(e){vnHistFalha='Não foi possível ler a fila local.';}vnHistPendentes.set(id,Array.isArray(q)?q:[]);}
 return vnHistPendentes.get(id);
}
function vnHistPersistir(id){try{localStorage.setItem(vnHistChave(id),JSON.stringify(vnHistFila(id)));}catch(e){vnHistFalha='Não foi possível proteger a fila no navegador; mantenha a página aberta.';}}
function vnHistAviso(){
 const el=document.getElementById('vnHistoricoAviso');if(!el)return;
 const n=vnConta?.id?vnHistFila(vnConta.id).length:0;
 el.textContent=(vnHistLocal?'Histórico antigo deste navegador • autoria não verificada no servidor.':'Histórico central • registros conforme sua autorização • horário de Brasília.')+(n?' • '+n+' evento(s) pendente(s) de envio.':'')+(vnHistFalha?' • '+vnHistFalha:'');
}
async function vnHistSincronizar(){
 const id=vnConta?.id;if(!id||window.precisaTrocarSenhaVonny()||vnHistSincronizando.has(id))return;
 const q=vnHistFila(id);if(!q.length)return;
 vnHistSincronizando.add(id);let alterou=false;
 try{
  while(q.length&&vnConta?.id===id&&!window.precisaTrocarSenhaVonny()){
   const item=q[0];const r=await obterClienteSupabase().rpc('vn_historico_registrar_conta',{autor_esperado:id,...item});
   if(r.error||r.data!==true)throw Error(r.error?.message||'Envio não confirmado.');
   q.shift();vnHistPersistir(id);alterou=true;
  }
  if(!q.length)vnHistFalha='';
 }catch(e){vnHistFalha='Falha de sincronização: '+(e.message||'tente novamente');console.warn('Histórico pendente:',e.message);}
 finally{vnHistSincronizando.delete(id);vnHistAviso();if(alterou&&!vnHistLocal&&document.getElementById('vnHistoricoCorpo'))window.renderizarHistoricoVonny();}
}
window.registrarHistoricoVonny=function(tipo,detalhe,lojaRef){
 const id=vnConta?.id;if(!id||window.precisaTrocarSenhaVonny())return;
 const evento={evento:crypto.randomUUID(),tipo:String(tipo||'ACESSO').toUpperCase(),origem:String(lojaRef||'—').slice(0,160),detalhe:String(detalhe||'').slice(0,2000)};
 vnHistFila(id).push(evento);vnHistPersistir(id);vnHistAviso();void vnHistSincronizar();
};
window.addEventListener('online',()=>void vnHistSincronizar());

const vnTiposHistoricoPadrao=['ACESSO','ADICIONAR','EDITAR','EXCLUIR','SALVAMENTO'];
function vnTipoHistorico(item){return String(item.tipo||'ACESSO').trim().toUpperCase()||'ACESSO';}
function vnTiposHistorico(lista){return [...new Set([...vnTiposHistoricoPadrao,...lista.map(vnTipoHistorico)])];}
function vnHistoricoSelecao(lista,estado){for(const t of vnTiposHistorico(lista))if(!estado.has(t))estado.set(t,t!=='ACESSO');return estado;}
function vnHistoricoFiltrar(lista,estado,busca){return lista.filter(item=>estado.get(vnTipoHistorico(item))===true&&(!busca||[item.dataHora,vnTipoHistorico(item),item.loja,item.detalhe].join(' ').toLowerCase().includes(busca)));}
var vnHistoricoTiposSelecionados=new Map(),vnHistLocal=false,vnHistTiposServidor=[],vnHistCursor=null,vnHistProximo=null,vnHistRequisicao=0,vnHistTimer=null;
function vnHistListaLocal(){if(!vnEhMaster())return [];try{return JSON.parse(localStorage.getItem(window._VN_HISTORICO_KEY)||'[]');}catch(e){return [];}}
function vnHistListaTipos(){return vnHistLocal?vnHistListaLocal():vnHistTiposServidor.map(tipo=>({tipo}));}
window.vnAlternarHistoricoLocal=function(){if(!vnEhMaster())return;vnHistLocal=!vnHistLocal;vnHistCursor=null;vnHistProximo=null;vnHistoricoTiposSelecionados=new Map();const b=document.getElementById('vnHistFonte');if(b)b.textContent=vnHistLocal?'Voltar ao histórico central':'Consultar histórico antigo local';window.renderizarHistoricoVonny();};
window.vnHistBuscar=function(){clearTimeout(vnHistTimer);vnHistCursor=null;vnHistTimer=setTimeout(()=>window.renderizarHistoricoVonny(),250);};
window.vnHistPagina=function(){if(vnHistProximo===null)return;vnHistCursor=vnHistProximo;window.renderizarHistoricoVonny();};
function vnAtualizarBotaoTiposHist(lista){
    vnHistoricoSelecao(lista,vnHistoricoTiposSelecionados);
    const b=document.getElementById('vnFiltroTipoHist');if(!b)return;
    const tipos=vnTiposHistorico(lista),n=tipos.filter(t=>vnHistoricoTiposSelecionados.get(t)).length;
    b.textContent='Tipos de histórico ('+n+'/'+tipos.length+')';
}
window.vnAbrirTiposHistorico=function(){
    if(!document.getElementById('vnHistoricoCorpo')||!window.usuarioTemVisaoVonny('historico')||document.getElementById('vnTiposHistDialog'))return;
    const lista=vnHistListaTipos(),tipos=vnTiposHistorico(lista);
    vnHistoricoSelecao(lista,vnHistoricoTiposSelecionados);
    const dlg=document.createElement('dialog');dlg.id='vnTiposHistDialog';dlg.className='vn-admin-dialog';dlg.style.cssText='margin:auto;width:min(92vw,440px);max-height:85vh;overflow:auto;padding:22px;box-sizing:border-box;background:var(--bg-card);color:var(--text-dark);border:1px solid var(--border-color);border-radius:14px;';
    const el=(tag,t,p)=>{const e=document.createElement(tag);if(t!==null)e.textContent=t;p.appendChild(e);return e;};
    const btn=(t,p,fn)=>{const b=el('button',t,p);b.type='button';b.className='vn-brand-btn';b.onclick=fn;return b;};
    const h=el('h3','Tipos de histórico',dlg);h.id='vnTiposHistTitulo';h.style.color='var(--primary)';dlg.setAttribute('aria-labelledby',h.id);
    el('p','Selecione os tipos que deseja visualizar. Nenhum registro será apagado.',dlg).style.cssText='font-size:13px;margin:8px 0 14px;';
    const bar=el('div',null,dlg);bar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;';
    const checks=tipos.map(t=>{const l=el('label',null,dlg);l.style.cssText='display:flex;gap:9px;align-items:center;padding:9px;border-bottom:1px solid var(--border-color);';const c=el('input',null,l);c.type='checkbox';c.checked=vnHistoricoTiposSelecionados.get(t);el('span',t,l);return [t,c];});
    btn('Todos',bar,()=>checks.forEach(([,c])=>c.checked=true));btn('Nenhum',bar,()=>checks.forEach(([,c])=>c.checked=false));btn('Padrão',bar,()=>checks.forEach(([t,c])=>c.checked=t!=='ACESSO'));
    const foot=el('div',null,dlg);foot.style.cssText='display:flex;justify-content:flex-end;gap:8px;margin-top:16px;';
    btn('Cancelar',foot,()=>dlg.close());const apply=btn('Aplicar filtros',foot,()=>{for(const [t,c] of checks)vnHistoricoTiposSelecionados.set(t,c.checked);dlg.close();vnHistCursor=null;window.renderizarHistoricoVonny();});apply.style.cssText='background:var(--vn-brand-action,#B91E63);color:#fff;';
    dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.getElementById('app-container').appendChild(dlg);dlg.showModal();
};
window.renderizarHistoricoVonny = async function() {
    const corpo=document.getElementById('vnHistoricoCorpo');
    if(!corpo||!window.usuarioTemVisaoVonny('historico'))return;
    if(!vnEhMaster())vnHistLocal=false;
    const token=++vnHistRequisicao,local=vnHistLocal,actor=vnConta?.id;
    const busca=((document.getElementById('vnBuscaHist')||{value:''}).value||'').toLowerCase().trim().slice(0,200);
    const next=document.getElementById('vnHistMais'),first=document.getElementById('vnHistRecentes');
    if(next)next.disabled=true;if(first)first.disabled=true;vnHistAviso();
    let filtrada;
    if(local){const lista=vnHistListaLocal();vnAtualizarBotaoTiposHist(lista);filtrada=vnHistoricoFiltrar(lista,vnHistoricoTiposSelecionados,busca);}
    else{
     try{
      const db=obterClienteSupabase();vnHistoricoSelecao(vnHistListaTipos(),vnHistoricoTiposSelecionados);
      const args=()=>({tipos:[...vnHistoricoTiposSelecionados].filter(([,v])=>v).map(([k])=>k),busca,antes:vnHistCursor});
      let r=await db.rpc('vn_historico_listar',args());if(r.error)throw r.error;
      if(token!==vnHistRequisicao||!corpo.isConnected||vnConta?.id!==actor)return;
      const novos=(r.data.tipos||[]).some(t=>!vnHistoricoTiposSelecionados.has(t));vnHistTiposServidor=r.data.tipos||[];vnAtualizarBotaoTiposHist(vnHistListaTipos());
      if(novos){r=await db.rpc('vn_historico_listar',args());if(r.error)throw r.error;}
      if(token!==vnHistRequisicao||!corpo.isConnected||vnConta?.id!==actor)return;
      const rows=r.data.registros||[];const page=rows.slice(0,200);
      vnHistProximo=rows.length>200?page[page.length-1].id:null;
      if(next)next.disabled=vnHistProximo===null;if(first)first.disabled=vnHistCursor===null;
      filtrada=page.map(h=>({tipo:h.tipo,loja:h.origem,detalhe:'['+h.usuario+'] '+h.detalhe,dataHora:new Date(h.ocorrido_em).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}));
     }catch(e){if(token===vnHistRequisicao&&corpo.isConnected)corpo.innerHTML='<tr><td colspan="4" style="padding:16px;">'+escaparHtmlEmail('Não foi possível consultar o Supabase: '+(e.message||'erro'))+'</td></tr>';return;}
    }
    if(token!==vnHistRequisicao||!corpo.isConnected||vnConta?.id!==actor)return;
    vnHistAviso();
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

window.limparHistoricoVonny=function(){alert('O histórico de auditoria é preservado. Use os filtros para alterar a visualização.');};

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

window.exportarBackupVonny = async function() {
    try {
        var dbBackup=await obterClienteSupabase().rpc('vn_lojas_estado');if(dbBackup.error)throw dbBackup.error;
        var lojasAtuais=dbBackup.data.inicializado?dbBackup.data.lojas.map(l=>({...l,gerenteProduto:l.gerente_produto})):JSON.parse(localStorage.getItem(window._VN_LOJAS_CUSTOM_KEY)||'[]');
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
    alert('Importação de backup temporariamente bloqueada na homologação durante a migração para o banco central.');return;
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
    alert('Pontos manuais temporariamente bloqueados na homologação até a integração do backup central. O backup automático do servidor continua ativo.');return;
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
    alert('Restauração de backup temporariamente bloqueada na homologação durante a migração para o banco central.');return;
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

let vnModuloAtual=null,vnRotaGeracao=0;
window.vnEmailsLojasAtalho=function(tipo,loja){if(!(vnConta&&!vnConta.grupo_acesso&&String(vnConta.status).toUpperCase()==='ATIVO'&&(vnConta.perfil_acesso==='master'||(vnConta.perfil_acesso==='administrador'&&vnConta.visoes?.includes('administrativo')))&&window.usuarioTemVisaoVonny('administrativo')))return;window.vnEmailsLojasConsultaRapida?.(tipo,loja);};
function loadModule(moduleName, event) {
    const consultaEmail=document.getElementById('vnEmailConsultaRapida');if(consultaEmail){if(consultaEmail.open)consultaEmail.close();consultaEmail.remove();}
    vnPararNarracaoSerafim();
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

    vnModuloAtual=moduleName;const rota=++vnRotaGeracao;
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    const navKey = moduleName==='controladoria-fornecedores'?(window.usuarioTemVisaoVonny('administrativo')?'administrativo':'controladoria'):moduleName==='conhecendo-vonny'?'vonny-life':moduleName==='auditoria-administracao'?'auditoria':(Object.keys(vnGruposVisoes).find(g=>vnGruposVisoes[g].includes(moduleName)) || moduleName);
    const activeNav = document.getElementById('nav-' + navKey);
    if (activeNav) activeNav.classList.add('active');

    document.getElementById('header-title').innerText = titles[moduleName] || titles[navKey] || 'Intranet Corporativa';

    if(moduleName==='vonny-life'){void vnAbrirManualPorVisao(rota);return;}
    if(moduleName==='conhecendo-vonny'){
        document.getElementById('header-title').textContent='Vonný Life — Conhecendo a Vonný';
        const app=document.getElementById('app-container');app.replaceChildren();
        const box=document.createElement('section');box.style.cssText='width:100%;max-width:1100px;margin:0 auto;padding:20px;box-sizing:border-box;background:var(--bg-card);border:1px solid var(--border-color);border-radius:14px;';app.appendChild(box);
        const el=(tag,t,p)=>{const e=document.createElement(tag);if(t!==null)e.textContent=t;p.appendChild(e);return e;};
        const voltar=el('button','← Voltar ao Vonný Life',box);voltar.type='button';voltar.className='vn-brand-btn';voltar.onclick=()=>loadModule('vonny-life');
        el('h2','Conhecendo a Vonný',box).style.color='var(--primary)';
        el('p','Seu espaço de consulta sobre os processos e a operação da Vonný.',box).style.cssText='font-size:14px;margin:8px 0;';
        const grid=el('div',null,box);grid.className='vn-audit-grid';const card=el('button',null,grid);card.type='button';card.className='vn-audit-card';card.onclick=()=>window.vnAbrirGuiaDepositos();
        const icon=el('span',null,card);icon.className='vn-audit-icon';const i=el('i',null,icon);i.className='fa-solid fa-book-open';i.setAttribute('aria-hidden','true');
        const copy=el('span',null,card);copy.className='vn-audit-copy';el('strong','Informações dos depósitos',copy);el('small','Entenda a finalidade dos depósitos SAP e como interpretar seus saldos.',copy);
        const arrow=el('i',null,card);arrow.className='fa-solid fa-chevron-right vn-audit-arrow';arrow.setAttribute('aria-hidden','true');
        window.registrarHistoricoVonny('ACESSO','Acessou Conhecendo a Vonný.','CONHECENDO A VONNY');return;
    }
    if (moduleName === 'historico') {
        vnHistoricoTiposSelecionados=new Map();vnHistLocal=false;vnHistCursor=null;vnHistProximo=null;vnHistTiposServidor=[];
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
                <input type="text" id="vnBuscaHist" maxlength="200" oninput="window.vnHistBuscar()" placeholder="Buscar loja, ação ou descrição..." style="flex:1;min-width:200px;padding:8px 12px;background:var(--bg-main);border:1px solid var(--border-color);border-radius:6px;color:inherit;font-size:13px;">
                <button type="button" id="vnFiltroTipoHist" class="vn-brand-btn" onclick="window.vnAbrirTiposHistorico()" aria-haspopup="dialog">Tipos de histórico</button>
                <button type="button" class="vn-brand-btn" onclick="vnHistCursor=null;window.renderizarHistoricoVonny();void vnHistSincronizar();">Atualizar</button>
                ${vnEhMaster()?'<button type="button" id="vnHistFonte" class="vn-brand-btn" onclick="window.vnAlternarHistoricoLocal()">Consultar histórico antigo local</button>':''}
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
            <p id="vnHistoricoAviso" role="status" style="font-size:12px;margin:10px 0;"></p><div style="display:flex;gap:8px;flex-wrap:wrap;"><button id="vnHistRecentes" type="button" class="vn-brand-btn" onclick="vnHistCursor=null;window.renderizarHistoricoVonny()">Mais recentes</button><button id="vnHistMais" type="button" class="vn-brand-btn" onclick="window.vnHistPagina()">Registros anteriores</button></div>
        `;
        window.renderizarHistoricoVonny();
        window.registrarHistoricoVonny('ACESSO', 'Acessou a aba Histórico de Acessos e Ações.', 'HISTORICO');
        return;
    }

    if (moduleName === 'inicio') {
        var podeControladoria = window.usuarioTemVisaoVonny('controladoria');
        var podeRecebimento = window.usuarioTemVisaoVonny('recebimento');
        var podeAuditoria = window.usuarioTemVisaoVonny('auditoria');

        var cardsHtml = '';
        if(window.usuarioTemVisaoVonny('inventarios-vonny')){
            cardsHtml += `<button type="button" onclick="loadModule('inventarios-vonny',event)" style="text-align:left;background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;padding:24px;cursor:pointer;color:var(--text-main);"><div style="display:flex;align-items:center;gap:14px;margin-bottom:12px;"><span style="width:44px;height:44px;background:rgba(228,40,126,.15);border-radius:10px;display:grid;place-items:center;color:var(--primary);font-size:18px;"><i class="fa-solid fa-boxes-stacked"></i></span><h3 style="font-size:16px;margin:0;">Inventários Vonný</h3></div><p style="font-size:12px;opacity:.7;margin:0;line-height:1.5;">Piloto de contagem, validades e exportação para Prevenção de Perdas.</p></button>`;
        }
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
        if (podeAuditoria) {
            cardsHtml += `
                <div onclick="loadModule('auditoria', event)" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-3px)';" onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)';">
                    <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px;">
                        <div style="width: 44px; height: 44px; background: rgba(228, 40, 126, 0.15); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--primary); font-size: 18px;">
                            <i class="fa-solid fa-clipboard-check"></i>
                        </div>
                        <h3 style="font-size: 16px; color: var(--text-main); margin: 0;">Auditoria</h3>
                    </div>
                    <p style="font-size: 12px; color: var(--text-main); opacity: 0.7; margin: 0; line-height: 1.5;">Consulta de alterações e exclusões registradas no banco.</p>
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
                <blockquote style="margin:0 0 24px;padding:18px 22px;border-left:4px solid var(--primary);border-radius:0 10px 10px 0;background:var(--bg-card);text-align:center;"><p style="margin:0 0 8px;font-size:16px;font-weight:600;line-height:1.6;">“Quem não vive o processo, não dá valor para o resultado.”</p><cite style="display:block;text-align:center;font-size:12px;color:var(--primary);font-style:normal;">— Second house</cite></blockquote>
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

    if(moduleName==='auditoria-deposito-perdas'||moduleName==='auditoria-depositos-multiplos'){if(typeof window.vnAbrirAuditoriaDeposito==='function')window.vnAbrirAuditoriaDeposito(moduleName==='auditoria-depositos-multiplos');return;}
    if(moduleName==='auditoria'||moduleName.startsWith('auditoria-')){vnAbrirAuditoria(moduleName);return;}
    if(!Object.prototype.hasOwnProperty.call(modulePaths,moduleName))return;
    const caminhos = modulePaths[moduleName];

    buscarHtmlComFallback(caminhos)
        .then(html => {
            if(rota!==vnRotaGeracao||!window.usuarioTemVisaoVonny(moduleName))return;
            document.getElementById('app-container').innerHTML = html;
            document.querySelectorAll('#app-container [data-vn-visao]').forEach(el=>{if(!window.usuarioTemVisaoVonny(el.dataset.vnVisao))el.remove();});
            
            if (moduleName === 'controladoria') {
                if(window.usuarioTemVisaoVonny('controladoria-fornecedores')&&!window.usuarioTemVisaoVonny('administrativo')){
                    const grid=document.querySelector('.vn-module-card-panel .vn-audit-grid');
                    if(grid){const card=document.createElement('button');card.type='button';card.className='vn-audit-card';card.innerHTML='<span class="vn-audit-icon"><i class="fa-solid fa-boxes-stacked" aria-hidden="true"></i></span><span class="vn-audit-copy"><strong>Painel Geral de Fornecedores e Produtos</strong><small>Cadastro central, consulta e importações.</small></span><i class="fa-solid fa-chevron-right vn-audit-arrow" aria-hidden="true"></i>';card.onclick=e=>loadModule('controladoria-fornecedores',e);grid.appendChild(card);}
                }
                const badge=document.getElementById('vnTotalUnidadesCard');
                if(badge&&window.usuarioTemVisaoVonny('controladoria-unidades')){
                    obterClienteSupabase().rpc('vn_lojas_estado').then(r=>{
                        if(!badge.isConnected)return;
                        if(r.error||!r.data?.inicializado||!Array.isArray(r.data.lojas)){badge.textContent='Total indisponível';return;}
                        const total=r.data.lojas.length;badge.textContent=total+' '+(total===1?'Unidade':'Unidades');
                    }).catch(()=>{if(badge.isConnected)badge.textContent='Total indisponível';});
                }
            }
            if(moduleName==='controladoria-fornecedores')window.initFornecedoresVonny?.();
            if (moduleName === 'inventarios-vonny' && typeof window.initInventariosVonny === 'function') {
                window.initInventariosVonny();
            }
            if (moduleName === 'controladoria-agenda' && typeof window.initAgendaControladoriaVonny === 'function') {
                window.initAgendaControladoriaVonny();
            }

            if (moduleName === 'controladoria-unidades' && typeof window.initControladoriaLojasVonny === 'function') {
                window.initControladoriaLojasVonny();
            }

            if (moduleName === 'administrativo') {
                vnMontarVisoesCadastro();
                vnMontarGruposAcesso();vnMontarModelosVisoes();
                if(window.usuarioTemVisaoVonny('controladoria-fornecedores')){
                    const grid=document.querySelector('#vnAdminCentral [data-pane="menu"] .vn-audit-grid');
                    if(grid&&!grid.querySelector('[data-vn-fornecedores-card]')){
                        const card=document.createElement('button');
                        card.type='button';card.className='vn-audit-card';card.dataset.vnFornecedoresCard='true';
                        card.innerHTML='<span class="vn-audit-icon"><i class="fa-solid fa-boxes-stacked" aria-hidden="true"></i></span><span class="vn-audit-copy"><strong>Painel Geral de Fornecedores e Produtos</strong><small>Cadastro central, consulta e histórico de importações Excel.</small></span><i class="fa-solid fa-chevron-right vn-audit-arrow" aria-hidden="true"></i>';
                        card.onclick=e=>loadModule('controladoria-fornecedores',e);
                        grid.prepend(card);
                    }
                }
                vnMontarCentralMaster();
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
            if(rota!==vnRotaGeracao)return;
            document.getElementById('app-container').innerHTML = `
                <div class="section-title"><i class="fa-solid fa-triangle-exclamation"></i> Módulo em Desenvolvimento</div>
                <p style="opacity: 0.8; font-size: 14px;">O conteúdo para este departamento está sendo estruturado.</p>
            `;
        });
}

async function vnAbrirAuditoria(chave){
    if(!window.usuarioTemVisaoVonny(chave))return;
    var app=document.getElementById('app-container');
    var box=document.createElement('section');box.style.cssText='padding:18px;background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;';
    app.replaceChildren(box);
    function el(tag,t,parent){var n=document.createElement(tag);n.textContent=t;parent.appendChild(n);return n;}
    el('h2',titles[chave]||'Auditoria',box);
    if(chave==='auditoria'||chave==='auditoria-administracao'){
        const meta={
            'auditoria-deposito-perdas':['Auditoria de Depósito Individual','Selecione um depósito, importe o SAP e consulte seu histórico exclusivo.','fa-chart-column'],
            'auditoria-depositos-multiplos':['Auditoria de Múltiplos Depósitos','Analise uma extração com vários depósitos e compare os saldos.','fa-layer-group'],
            'auditoria-administracao':['Administração','Consulte os históricos de unidades e usuários excluídos.','fa-shield-halved'],
            'auditoria-lojas':['Auditoria de unidades','Acompanhe inclusões, alterações e exclusões de lojas.','fa-store'],
            'auditoria-usuarios':['Auditoria de usuários excluídos','Consulte os registros de contas removidas.','fa-user-clock']
        };
        if(chave==='auditoria-administracao'){var back=el('button','Voltar para Auditoria',box);back.type='button';back.className='vn-brand-btn';back.style.marginTop='12px';back.onclick=()=>loadModule('auditoria');}
        var grid=el('div','',box);grid.className='vn-audit-grid';
        (chave==='auditoria'?['auditoria-deposito-perdas','auditoria-depositos-multiplos','auditoria-administracao']:['auditoria-lojas','auditoria-usuarios']).filter(k=>window.usuarioTemVisaoVonny(k)).forEach(k=>{
            var card=el('button','',grid);card.type='button';card.className='vn-audit-card';card.onclick=()=>loadModule(k);
            var ico=el('span','',card);ico.className='vn-audit-icon';var i=el('i','',ico);i.className='fa-solid '+meta[k][2];i.setAttribute('aria-hidden','true');
            var copy=el('span','',card);copy.className='vn-audit-copy';el('strong',meta[k][0],copy);el('small',meta[k][1],copy);
            var arrow=el('i','',card);arrow.className='fa-solid fa-chevron-right vn-audit-arrow';arrow.setAttribute('aria-hidden','true');
        });
        return;
    }
    var voltar=el('button','Voltar para Auditoria',box);voltar.className='btn-voltar';voltar.onclick=()=>loadModule('auditoria-administracao');
    var status=el('p','Consultando registros do Supabase...',box);
    try{
        var r=await obterClienteSupabase().rpc('vn_consultar_auditoria',{chave:chave});
        if(r.error)throw r.error;
        if(!box.isConnected||!window.usuarioTemVisaoVonny(chave))return;
        var rows=r.data||[];status.textContent=rows.length+' registros recentes • somente leitura (até 200)';
        var busca=el('input','',box);busca.placeholder='Pesquisar registros';busca.style.cssText='width:100%;max-width:380px;padding:10px;margin:10px 0;';
        var lista=el('div','',box);lista.style.cssText='max-height:650px;overflow:auto;';
        function render(){
            lista.replaceChildren();var termo=busca.value.toLowerCase();
            rows.filter(a=>JSON.stringify(a).toLowerCase().includes(termo)).forEach(a=>{
                var card=el('details','',lista);card.style.cssText='padding:10px;margin:6px 0;border:1px solid var(--border-color);border-radius:8px;';
                var data=new Date(a.ocorrido_em||a.excluido_em).toLocaleString('pt-BR');
                var acao={INSERT:'Inclusão',UPDATE:'Alteração',DELETE:'Exclusão'}[a.acao]||'Exclusão de usuário';
                var nome=a.depois?.nome||a.antes?.nome||a.nome||a.uid;
                el('summary',data+' • '+acao+' • '+nome,card);
                el('p','Responsável (ID): '+(a.autor||a.solicitado_por||'Automação / servidor'),card);
                var pre=el('pre',JSON.stringify(chave==='auditoria-lojas'?{antes:a.antes,depois:a.depois}:a,null,2),card);pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;';
            });if(!lista.childNodes.length)el('p','Nenhum registro encontrado.',lista);
        }
        busca.addEventListener('input',render);render();
    }catch(e){status.textContent='Não foi possível consultar a auditoria: '+(e.message||'acesso negado');}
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

function vnAplicarTema(theme){
    if(!['dark','light','vonny'].includes(theme))theme='dark';
    document.documentElement.setAttribute('data-theme',theme);
    ['vnThemeSelect','vnLoginThemeSelect'].forEach(function(id){var select=document.getElementById(id);if(select)select.value=theme;});
    try{localStorage.setItem('homologacao:vn_tema_visual',theme);}catch(e){}
}
function toggleTheme(){var t=document.documentElement.getAttribute('data-theme');vnAplicarTema(t==='dark'?'light':t==='light'?'vonny':'dark');}
try{vnAplicarTema(localStorage.getItem('homologacao:vn_tema_visual')||'dark');}catch(e){vnAplicarTema('dark');}

// Revalidação de permissões na sessão aberta; sem conceder novas visões por conta própria.
let vnAtualizandoPermissoes=false;
async function vnAtualizarPermissoesSessao(){
 if(vnAtualizandoPermissoes||!vnConta||window.precisaTrocarSenhaVonny()||document.hidden)return;
 const id=vnConta.id;vnAtualizandoPermissoes=true;
 try{
  const r=await obterClienteSupabase().from('intranet_perfis').select(vnCamposPerfil).eq('id',id).maybeSingle();
  if(r.error)throw r.error;if(vnConta?.id!==id)return;
  if(!r.data||r.data.status!=='ATIVO'){await window.sairLoginVonny();return;}
  const antes=JSON.stringify(vnConta.visoes||[]),depois=JSON.stringify(r.data.visoes||[]);
  vnConta=r.data;window.atualizarInterfaceSessaoVonny();
  if(antes!==depois){
   if(!window.usuarioTemVisaoVonny('administrativo'))document.getElementById('vnDialogVisoesUsuario')?.remove();
   if(vnModuloAtual&&!window.usuarioTemVisaoVonny(vnModuloAtual)){const k=window.obterPrimeiraVisaoLiberadaVonny();if(k)loadModule(k);else document.getElementById('app-container').replaceChildren();}
   else if(['controladoria','recebimento','auditoria','auditoria-administracao','vonny-life'].includes(vnModuloAtual))loadModule(vnModuloAtual);
  }
  if(vnModuloAtual==='administrativo'&&window.usuarioTemVisaoVonny('administrativo')&&!vnCadastroOcupado()&&!document.querySelector('dialog[open]')&&document.getElementById('vnUsuariosCorpo'))await window.renderizarUsuariosVonny();
 }catch(e){console.warn('Revalidação de permissões indisponível:',e.message);}
 finally{vnAtualizandoPermissoes=false;}
}
window.addEventListener('focus',()=>void vnAtualizarPermissoesSessao());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void vnAtualizarPermissoesSessao();});
setInterval(()=>void vnAtualizarPermissoesSessao(),30000);

async function vnInicializar() {
    var tokenAcesso = vnTokenLinkInicial;
    vnTokenLinkInicial = null;
    var campo = document.getElementById('vnLoginUsuario');
    if(campo) { campo.placeholder='E-mail cadastrado'; campo.type='email'; }
    window.atualizarInterfaceSessaoVonny();
    var db = obterClienteSupabase();
    if(!db) { vnErro('vnLoginErro','Não foi possível validar o acesso. Confira sua conexão e solicite um novo link se necessário.'); if(vnLinkEmValidacao)vnFinalizarValidacaoLink(); return; }
    if (vnAbaRecuperacao) {
        // O único caminho para a sessão inicial é a verificação do token nesta aba.
        db.auth.onAuthStateChange(function(event) {
            if (event === 'SIGNED_OUT') vnLimparSessao();
        });
        if (tokenAcesso === null) {
            vnErro('vnLoginErro','Aba de acesso individual. Entre com seu e-mail e senha ou solicite um novo link.');
            return;
        }
        vnSessaoEmRestauracao = true;
        try {
            if (!/^[A-Za-z0-9_-]{16,256}$/.test(tokenAcesso)) throw Error('Link inválido ou expirado. Solicite outro e-mail.');
            var resultado = await db.auth.verifyOtp({token_hash:tokenAcesso,type:'recovery'});
            if (resultado.error || !resultado.data.session || !resultado.data.user ||
                resultado.data.user.id !== resultado.data.session.user?.id) throw Error('Link inválido ou expirado. Solicite outro e-mail.');
            vnIdRecuperacao = resultado.data.user.id;
            vnRecuperacao = true;
            if (!await vnRestaurarSessao(false) || !vnConta || vnConta.id !== vnIdRecuperacao) throw Error('Não foi possível confirmar a conta do link.');
            window.atualizarInterfaceSessaoVonny();
        } catch(e) {
            try { await db.auth.signOut({scope:'local'}); } catch(_) {}
            vnLimparSessao();
            vnErro('vnLoginErro','Link inválido, expirado ou conta indisponível. Solicite um novo e-mail de acesso.');
        } finally {
            tokenAcesso = null;
            vnSessaoEmRestauracao = false;
            vnFinalizarValidacaoLink();
        }
        return;
    }
    db.auth.onAuthStateChange(function(event, session) {
        if (event === 'SIGNED_OUT') { vnLimparSessao(); return; }
        if (event === 'INITIAL_SESSION' && session) {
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
else if (vnLinkEmValidacao) {
    // O fluxo individual não espera imagens externas e outros recursos terminarem de carregar.
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded',vnInicializar,{once:true});
    else setTimeout(vnInicializar,0);
}
else window.addEventListener('load', vnInicializar, {once:true});

/* #endregion */

/* ==========================================================================
   #region 11. MÓDULO RECEBIMENTO & VISUALIZADOR DE PLANILHAS
   ========================================================================== */

async function vnRecebimentoCodigosEscopo(){
 const r=await obterClienteSupabase().rpc('vn_recebimento_lojas_permitidas');if(r.error||!Array.isArray(r.data))throw r.error||Error('Escopo indisponível');return new Set(r.data.map(x=>String(x).trim().toUpperCase()));
}
window.irParaLojasRecebimento = async function() {
    if(!window.usuarioTemVisaoVonny('recebimento-mercadorias'))return;
    var menu = document.getElementById('recebimento-menu');
    var lojas = document.getElementById('recebimento-lojas');
    var vis = document.getElementById('recebimento-visualizar');
    var avarias = document.getElementById('recebimento-avarias');
    var breadcrumb = document.getElementById('recebimentoBreadcrumb');
    if (menu) menu.style.display = 'none';
    if (vis) vis.style.display = 'none';
    if (avarias) avarias.style.display = 'none';
    if(vnConta?.grupo_acesso){
        const actor=vnConta.id;try{const allowed=await vnRecebimentoCodigosEscopo();if(vnConta?.id!==actor||!lojas?.isConnected)return;lojas.querySelectorAll('.loja-item').forEach(card=>{const code=card.querySelector('[data-loja]')?.getAttribute('data-loja')||card.getAttribute('data-loja')||'';if(!allowed.has(code.trim().toUpperCase()))card.remove();});}catch(e){if(menu)menu.style.display='block';alert('Não foi possível confirmar as lojas liberadas.');return;}
    }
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
    if(!window.usuarioTemVisaoVonny('recebimento-avarias'))return;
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

window.abrirRecebimentoLoja = async function(btn) {
    if(!window.usuarioTemVisaoVonny('recebimento-mercadorias'))return;
    if (!btn) return;
    if (window._recVisTimer) clearTimeout(window._recVisTimer);

    var cod = (btn.getAttribute('data-loja') || '').trim();
    if(vnConta?.grupo_acesso){const actor=vnConta.id;try{const allowed=await vnRecebimentoCodigosEscopo();if(vnConta?.id!==actor||!btn.isConnected||!allowed.has(cod.toUpperCase())){alert('Loja não liberada para seu grupo.');return;}}catch(e){alert('Não foi possível confirmar seu escopo de lojas.');return;}}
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
    if(vnConta?.grupo_acesso||!window.usuarioTemVisaoVonny('recebimento-mercadorias'))return;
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
    barra.style.cssText = 'box-sizing:border-box;max-width:100%;padding:4px 10px 5px;margin-bottom:6px;border:1px solid var(--border-color);border-radius:8px;background:var(--bg-card);';
    var rotulo=document.createElement('label');
    rotulo.htmlFor='vnControleRolagemLojas';
    rotulo.textContent='↔  ROLAGEM HORIZONTAL — arraste para ver mais colunas';
    rotulo.style.cssText='display:block;font-size:11px;font-weight:700;letter-spacing:.3px;color:var(--text-main,var(--text-color,inherit));margin-bottom:2px;';
    var controle=document.createElement('input');
    controle.type='range';controle.id='vnControleRolagemLojas';controle.min='0';controle.max='0';controle.step='1';controle.value='0';
    controle.setAttribute('aria-label','Rolagem horizontal da tabela de unidades');
    var estilo=document.createElement('style');
    estilo.textContent='#vnControleRolagemLojas{appearance:none;-webkit-appearance:none;display:block;width:100%;height:19px;margin:0;cursor:ew-resize;background:transparent;outline-offset:3px}#vnControleRolagemLojas::-webkit-slider-runnable-track{height:10px;border-radius:10px;background:#70747d;border:1px solid #a3a7af;box-sizing:border-box}#vnControleRolagemLojas::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:var(--vn-thumb-width,60px);height:16px;margin-top:-4px;background:#e83b84;border:2px solid #fff;border-radius:9px;box-sizing:border-box;box-shadow:0 1px 4px #0005}#vnControleRolagemLojas::-moz-range-track{height:10px;border-radius:10px;background:#70747d;border:1px solid #a3a7af}#vnControleRolagemLojas::-moz-range-thumb{width:var(--vn-thumb-width,60px);height:16px;background:#e83b84;border:2px solid #fff;border-radius:9px;box-shadow:0 1px 4px #0005}#vnControleRolagemLojas:focus-visible{outline:2px solid #e83b84;border-radius:5px}';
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

window.initControladoriaLojasVonny = async function() {
    if(!window.usuarioTemVisaoVonny('controladoria-unidades'))return;
    var W = window;
    var $ = function(id) { return document.getElementById(id); };
    var STORAGE_LOJAS = window._VN_LOJAS_CUSTOM_KEY || 'homologacao:vonny_controladoria_lojas_v7';

    var estadoCentral=null, gravando=false, consultando=false, revisaoModal=null;
    var tabelaInicial=document.getElementById('tabelaLojasVonny');
    var aviso=document.createElement('div');
    aviso.style.cssText='padding:12px 14px;margin:10px 0;border:1px solid var(--border-color);border-radius:9px;color:var(--text-main);background:var(--bg-card);font-weight:600;';
    tabelaInicial.parentElement.parentElement.insertBefore(aviso,tabelaInicial.parentElement);
    var textoAviso=document.createElement('span');aviso.appendChild(textoAviso);
    function informar(t){textoAviso.textContent=t;}
    function converter(l){return Object.assign({},l,{gerenteProduto:l.gerente_produto??l.gerenteProduto??''});}
    function listaServidor(){return estadoCentral?estadoCentral.lojas.map(converter):[];}
    async function consultar(){if(consultando)throw Error('Consulta em andamento.');consultando=true;try{var r=await obterClienteSupabase().rpc('vn_lojas_estado');if(r.error)throw r.error;estadoCentral=r.data;return estadoCentral;}finally{consultando=false;}}
    async function salvarLojas(lista,inicializar){
        if(vnConta?.grupo_acesso)throw Error('Seu grupo possui acesso de consulta.');
        if(gravando||consultando||!estadoCentral)throw Error('Aguarde a conexão com o banco.');
        gravando=true;informar('Salvando no Supabase...');
        try{
            var dados=lista.map(function(l){return {uid:l.uid,codigo:l.codigo,numero:l.numero,nome:l.nome,status:l.status,regional:l.regional,gerente:l.gerente,gerente_produto:l.gerenteProduto??l.gerente_produto,inauguracao:l.inauguracao,reinauguracao:l.reinauguracao,encerramento:l.encerramento,estado:l.estado,estado2:l.estado2,cep:l.cep,regiao:l.regiao,referencia:l.referencia,loja:l.loja};});
            var r=await obterClienteSupabase().rpc('vn_lojas_gravar',{esperada:estadoCentral.revisao,lista:dados,inicializar:!!inicializar});
            if(r.error)throw r.error;
            estadoCentral=r.data;
            informar('Salvo no Supabase • revisão '+estadoCentral.revisao);
            return listaServidor();
        }catch(e){informar('Não salvo no banco. '+(e.message||'Falha de conexão'));throw e;}
        finally{gravando=false;}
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
        var m=String(str||'').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        if(!m)return {ano:'',mes:'',num:0,dateObj:null};
        var dt=new Date(Date.UTC(+m[3],+m[2]-1,+m[1]));
        if(dt.getUTCFullYear()!==+m[3]||dt.getUTCMonth()!==+m[2]-1||dt.getUTCDate()!==+m[1])return {ano:'',mes:'',num:0,dateObj:null};
        return {ano:m[3],mes:m[2],num:+(m[3]+m[2]),dateObj:dt};
    }
    function hojeSP(){var p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());var get=k=>+p.find(x=>x.type===k).value;return new Date(Date.UTC(get('year'),get('month')-1,get('day')));}
    function tempoLoja(l){
        var inicio=parseDataBR(l.inauguracao).dateObj, fim=String(l.status).toUpperCase()==='ENCERRADA'?parseDataBR(l.encerramento).dateObj:hojeSP();
        if(!inicio||!fim||fim<inicio||String(l.status).toUpperCase()==='A INAUGURAR')return null;
        function aniversario(meses){
            var primeiro=new Date(Date.UTC(inicio.getUTCFullYear(),inicio.getUTCMonth()+meses,1));
            var ultimo=new Date(Date.UTC(primeiro.getUTCFullYear(),primeiro.getUTCMonth()+1,0)).getUTCDate();
            primeiro.setUTCDate(Math.min(inicio.getUTCDate(),ultimo));
            return primeiro;
        }
        var meses=(fim.getUTCFullYear()-inicio.getUTCFullYear())*12+fim.getUTCMonth()-inicio.getUTCMonth();
        if(aniversario(meses)>fim)meses--;
        return {anos:Math.floor(meses/12),meses:meses%12,dias:Math.floor((fim-aniversario(meses))/86400000)};
    }
    function obterLojas(){return listaServidor();}
    function instalarIndicadoresExpansao(){
        if($('vnIndicadoresExpansao'))return;
        const btn=document.createElement('button');
        btn.id='vnIndicadoresExpansao';btn.type='button';btn.className='vn-brand-btn';btn.textContent='📊 Indicadores de Expansão';
        aviso.appendChild(btn);btn.style.marginLeft='12px';
        btn.addEventListener('click',()=>{
            if(!tabelaInicial.isConnected||!W.usuarioTemVisaoVonny('controladoria-unidades'))return;
            if(!estadoCentral||!estadoCentral.inicializado){informar('Base de unidades ainda indisponível.');return;}
            const hoje=hojeSP(), anoAtual=hoje.getUTCFullYear(), dia=86400000;
            const base=obterLojas().map(l=>({l,d:parseDataBR(l.inauguracao).dateObj,reg:formatarRegionalComResponsavel(l.regional,l.nome),status:String(l.status||'').trim().toUpperCase()}));
            const realizadas=base.filter(x=>x.d&&x.d<=hoje&&['ATIVO','ENCERRADA'].includes(x.status));
            const dlg=document.createElement('dialog');dlg.className='vn-upload-dialog vn-exp-dashboard';dlg.style.cssText='width:97vw;max-width:1800px;height:95vh;max-height:95vh;text-align:left;';
            function el(tag,t,parent){const e=document.createElement(tag);if(t!=null)e.textContent=t;if(parent)parent.appendChild(e);return e;}
            const fechar=el('button','Fechar',dlg);fechar.type='button';fechar.className='vn-brand-btn';fechar.style.float='right';fechar.onclick=()=>dlg.close();
            el('h2','Inteligência de Expansão & Redes',dlg);
            el('p','Fonte: cadastro central de unidades • inaugurações originais realizadas, incluindo unidades posteriormente encerradas.',dlg);
            const filtros=el('div',null,dlg);filtros.style.cssText='display:flex;gap:12px;flex-wrap:wrap;margin:16px 0';
            function seletor(nome,opcoes,valor){const label=el('label',nome+' ',filtros);const s=el('select',null,label);s.style.cssText='padding:8px;background:var(--bg-card);color:var(--text-dark);border:1px solid var(--border-color);border-radius:6px';opcoes.forEach(([v,t])=>{const o=el('option',t,s);o.value=v;});s.value=valor;s.onchange=render;return s;}
            const meses=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
            const dias=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
            const anos=[...new Set([anoAtual,...realizadas.map(x=>x.d.getUTCFullYear())])].sort((a,b)=>b-a);
            const ano=seletor('Ano',[['','Todos'],...anos.map(a=>[String(a),String(a)])],String(anoAtual));
            const mes=seletor('Mês',[['','Todos'],...meses.map((m,i)=>[String(i),m])],'');
            const reg=seletor('Regional',[['','Todas'],...[...new Set(base.map(x=>x.reg))].sort().map(v=>[v,v])],'');
            const limpar=el('button','Limpar filtros',filtros);limpar.className='vn-brand-btn';limpar.onclick=()=>{ano.value=mes.value=reg.value='';render();};
            const corpo=el('div',null,dlg);corpo.className='vn-exp-body';
            function render(){
                corpo.replaceChildren();
                const universo=base.filter(x=>!reg.value||x.reg===reg.value);
                const hist=realizadas.filter(x=>!reg.value||x.reg===reg.value).sort((a,b)=>a.d-b.d);
                const lista=hist.filter(x=>(!ano.value||x.d.getUTCFullYear()===+ano.value)&&(!mes.value||x.d.getUTCMonth()===+mes.value));
                const atual=hist.filter(x=>x.d.getUTCFullYear()===anoAtual);
                const anterior=hist.filter(x=>x.d.getUTCFullYear()===anoAtual-1&& (x.d.getUTCMonth()<hoje.getUTCMonth()||(x.d.getUTCMonth()===hoje.getUTCMonth()&&x.d.getUTCDate()<=hoje.getUTCDate())));
                const cards=el('div',null,corpo);cards.className='vn-exp-kpis';
                function k(t,v){const c=el('div',null,cards);c.className='vn-module-card-panel vn-exp-kpi';el('small',t,c);const h=el('h2',String(v),c);h.style.color='var(--primary)';}
                k('Unidades cadastradas (regional)',universo.length);k('Ativas',universo.filter(x=>x.status==='ATIVO').length);k('A inaugurar',universo.filter(x=>x.status==='A INAUGURAR').length);k('Encerradas',universo.filter(x=>x.status==='ENCERRADA').length);
                k('Inaugurações no período',lista.length);k('Inaugurações no ano atual',atual.length);k('Inaugurações no mês atual',atual.filter(x=>x.d.getUTCMonth()===hoje.getUTCMonth()).length);
                k('Variação anual até hoje',anterior.length?((atual.length/anterior.length-1)*100).toFixed(1)+'%':'—');
                k('Sem data válida',universo.filter(x=>!x.d).length);
                const ultimo=hist[hist.length-1];k('Última inauguração',ultimo?ultimo.l.nome:'—');k('Dias desde a última',ultimo?Math.floor((hoje-ultimo.d)/dia):'—');k('Intervalo médio (dias)',hist.length>1?Math.round((ultimo.d-hist[0].d)/dia/(hist.length-1)):'—');k('Unidade mais antiga registrada',hist.length?hist[0].l.nome:'—');
                const charts=el('div',null,corpo);charts.className='vn-exp-charts';const detalhe=el('div',null,corpo);detalhe.className='vn-exp-panel vn-exp-details';
                function mostrar(t,rows){detalhe.replaceChildren();el('h3',t+' ('+rows.length+')',detalhe);const ul=el('ul',null,detalhe);ul.className='vn-exp-list';rows.forEach(x=>el('li',(x.l.codigo||'')+' • '+(x.l.nome||'—')+' • '+(x.l.inauguracao||'—'),ul));}
                function graf(t,grupos,modo='horizontal'){
                    const painel=el('section',null,charts);painel.className='vn-exp-panel';el('h3',t,painel);
                    const max=Math.max(1,...grupos.map(g=>g[1].length)),total=grupos.reduce((a,g)=>a+g[1].length,0);
                    const plot=el('div',null,painel);plot.className='vn-exp-plot '+(modo==='vertical'?'vn-exp-columns':'');
                    const selecionar=(nome,rows)=>{mostrar(t+' — '+nome,rows);detalhe.scrollIntoView({block:'nearest'});};
                    if(modo==='linha'&&grupos.length){
                        const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 210');svg.setAttribute('role','img');svg.setAttribute('aria-label',t);svg.style.width='100%';plot.appendChild(svg);
                        const pontos=grupos.map((g,i)=>[30+i*580/Math.max(1,grupos.length-1),175-145*g[1].length/max]);
                        function shape(tag,attrs){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));svg.appendChild(e);return e;}
                        [30,78,126,175].forEach(y=>shape('line',{x1:30,x2:610,y1:y,y2:y,stroke:'var(--border-color)'}));
                        shape('polygon',{points:'30,175 '+pontos.map(p=>p.join(',')).join(' ')+' '+pontos[pontos.length-1][0]+',175',fill:'var(--primary)','fill-opacity':'.12'});
                        shape('polyline',{points:pontos.map(p=>p.join(',')).join(' '),fill:'none',stroke:'var(--primary)','stroke-width':3});
                        pontos.forEach(([x,y],i)=>{shape('circle',{cx:x,cy:y,r:5,fill:'var(--primary)'});const tx=shape('text',{x,y:y-10,'text-anchor':'middle',fill:'var(--text-dark)','font-size':12});tx.textContent=grupos[i][1].length;});
                        const legend=el('div',null,painel);legend.className='vn-exp-legend';grupos.forEach(([nome,rows])=>{const b=el('button',nome+' · '+rows.length,legend);b.className='vn-brand-btn';b.onclick=()=>selecionar(nome,rows);});return;
                    }
                    if(modo==='donut'){
                        const pal=['#16a34a','#d97706','#dc2626','#64748b'];let acc=0;
                        const stops=grupos.map((g,i)=>{const ini=acc;acc+=total?100*g[1].length/total:0;return pal[i%pal.length]+' '+ini+'% '+acc+'%';});
                        const ring=el('div',null,plot);ring.className='vn-exp-ring';ring.style.background=total?'conic-gradient('+stops.join(',')+')':'var(--border-color)';const center=el('div',String(total),ring);center.className='vn-exp-ring-center';
                        grupos.forEach(([nome,rows],i)=>{const b=el('button',nome+' · '+rows.length,plot);b.className='vn-brand-btn';b.style.borderLeft='5px solid '+pal[i%pal.length];b.onclick=()=>selecionar(nome,rows);});return;
                    }
                    grupos.forEach(([nome,rows])=>{const b=el('button',null,plot);b.type='button';b.className='vn-exp-bar';b.title=nome+': '+rows.length;const label=el('span',modo==='vertical'?nome.slice(0,3):nome,b);label.className='vn-exp-bar-label';const trilho=el('span',null,b);trilho.className='vn-exp-track';const barra=el('span',null,trilho);barra.className='vn-exp-fill';barra.style.setProperty('--pct',100*rows.length/max+'%');el('strong',String(rows.length),b);b.onclick=()=>selecionar(nome,rows);});
                }
                graf('Inaugurações por mês',meses.map((m,i)=>[m,lista.filter(x=>x.d.getUTCMonth()===i)]),'vertical');
                graf('Inaugurações por dia da semana',[1,2,3,4,5,6,0].map(i=>[dias[i],lista.filter(x=>x.d.getUTCDay()===i)]));
                graf('Evolução histórica (regional)',anos.map(a=>[String(a),hist.filter(x=>x.d.getUTCFullYear()===a)]),'linha');
                function agrupar(fn){const m=new Map();lista.forEach(x=>{const k=fn(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x);});return [...m].sort((a,b)=>b[1].length-a[1].length);}
                graf('Inaugurações por regional',agrupar(x=>x.reg));graf('Inaugurações por estado',agrupar(x=>x.l.estado||'Não informado'));
                graf('Situação das unidades',['ATIVO','A INAUGURAR','ENCERRADA','OUTROS'].map(st=>[st,universo.filter(x=>st==='OUTROS'?!['ATIVO','A INAUGURAR','ENCERRADA'].includes(x.status):x.status===st)]),'donut');
                const festa=el('section',null,charts);festa.className='vn-exp-panel vn-exp-birthdays';el('h3','🎂 Próximos aniversários • 30 dias',festa);
                const anivers=hist.filter(x=>x.status==='ATIVO').map(x=>{function data(a){const m=x.d.getUTCMonth();return new Date(Date.UTC(a,m,Math.min(x.d.getUTCDate(),new Date(Date.UTC(a,m+1,0)).getUTCDate())));}let d=data(anoAtual);if(d<hoje)d=data(anoAtual+1);return {x,d};}).filter(x=>x.d-hoje<=30*dia).sort((a,b)=>a.d-b.d);
                if(!anivers.length)el('p','Nenhum aniversário no período.',festa);
                anivers.forEach(({x,d})=>{const item=el('div',null,festa);item.className='vn-exp-birthday';el('strong',d.toLocaleDateString('pt-BR',{timeZone:'UTC',day:'2-digit',month:'2-digit'}),item);el('span',x.l.nome||'—',item);el('b',(d.getUTCFullYear()-x.d.getUTCFullYear())+' anos',item);});
                mostrar('Unidades do período',lista);
            }
            dlg.addEventListener('close',()=>dlg.remove(),{once:true});aviso.appendChild(dlg);render();dlg.showModal();
        });
    }
    instalarIndicadoresExpansao();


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
        if(!estadoCentral?.inicializado||gravando||consultando){alert('Inicialize a base e aguarde a conexão.');return;}revisaoModal=estadoCentral.revisao;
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

    W.salvarNovaLojaVonny = async function(e) {
        if (e) e.preventDefault();
        if(!estadoCentral?.inicializado||revisaoModal!==estadoCentral.revisao){alert('A base foi atualizada. Feche e reabra o formulário antes de salvar.');return;}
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

        var processadas;
        try {processadas=await salvarLojas(lojas,false);}catch(e){alert(e.message||'Não foi possível salvar no banco.');return;}
        renderizarTabelaLojas(processadas);
        W.filtrarLojasVonny();
        W.fecharModalIncluirLojaVonny();
        alert('Unidade salva com sucesso!');
    };

    W.abrirModalEditarLoja = function(uid) {
        if(!estadoCentral?.inicializado||gravando||consultando)return;revisaoModal=estadoCentral.revisao;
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

    W.excluirLojaVonny = async function(uid) {
        if (!confirm('Tem certeza que deseja excluir esta unidade?')) return;
        var lojas = obterLojas();
        var filtradas = lojas.filter(function(l) { return l.uid !== uid; });
        try {filtradas=await salvarLojas(filtradas,false);}catch(e){alert(e.message||'Não foi possível excluir no banco.');return;}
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
                '<th title="Anos completos desde a inauguração">Anos</th><th title="Meses restantes após os anos completos">Meses</th><th title="Dias restantes após os meses completos">Dias</th>' +
                '<th>N REGIONAL</th>' +
                '<th class="th-gerente-produto">Gerente Produto</th>' +
                '<th class="uf">ESTADO</th>' +
                '<th>CEP</th>' +
                '<th>Região</th>' +
                '<th>Referência</th>' +
                ((vnConta&&!vnConta.grupo_acesso&&String(vnConta.status).toUpperCase()==='ATIVO'&&(vnConta.perfil_acesso==='master'||(vnConta.perfil_acesso==='administrador'&&vnConta.visoes?.includes('administrativo')))&&window.usuarioTemVisaoVonny('administrativo'))?'<th>E-mails das lojas</th>':'') +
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
            var tempo=tempoLoja(loja);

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
                ['anos','meses','dias'].map(function(k){return '<td style="text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap;"><span style="display:inline-block;padding:4px 9px;border:1px solid var(--border-color);border-radius:7px;color:var(--primary);font-weight:700;">'+(tempo?tempo[k].toLocaleString('pt-BR'):'—')+'</span></td>';}).join('') +
                '<td class="dim" style="font-weight:600;">' + escaparHtmlEmail(regCompleta) + '</td>' +
                '<td class="dim" style="font-weight:600;color:var(--primary);">' + escaparHtmlEmail(gerenteProd) + '</td>' +
                '<td class="uf">' + escaparHtmlEmail(loja.estado || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.cep || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.regiao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.referencia || '—') + '</td>' +
                ((vnConta&&!vnConta.grupo_acesso&&String(vnConta.status).toUpperCase()==='ATIVO'&&(vnConta.perfil_acesso==='master'||(vnConta.perfil_acesso==='administrador'&&vnConta.visoes?.includes('administrativo')))&&window.usuarioTemVisaoVonny('administrativo'))?'<td style="white-space:nowrap;">'+(/^B[0-9]{3}$/.test(loja.codigo||'')?'<button type="button" class="vn-btn-acao-row" onclick="vnEmailsLojasAtalho(\'RECEBIMENTO\','+escaparAtributoJs(loja.codigo)+')">Recebimento</button> <button type="button" class="vn-btn-acao-row" onclick="vnEmailsLojasAtalho(\'LIDERES\','+escaparAtributoJs(loja.codigo)+')">Líderes</button>':'—')+'</td>':'') +
                '<td style="white-space:nowrap;">' +
                    '<button type="button" class="vn-btn-acao-row" onclick="abrirModalEditarLoja(' + uidArg + ')"><i class="fa-solid fa-pen"></i> Editar</button> ' +
                    '<button type="button" class="vn-btn-excluir-row" onclick="excluirLojaVonny(' + uidArg + ')"><i class="fa-solid fa-trash"></i> Excluir</button>' +
                '</td>' +
            '</tr>';
        }).join('');
    }

    W.obterLojasControladoriaVonny = obterLojas;
    W.aplicarListaLojasControladoriaVonny = async function(novaLista) {
        await consultar();
        if(!estadoCentral.inicializado)throw Error('Inicialize a base pelo painel de unidades.');
        var processadas=await salvarLojas(novaLista,false);
        if(tabelaInicial.isConnected){renderizarTabelaLojas(processadas);W.filtrarLojasVonny();}
        return processadas;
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
    informar('Consultando banco de homologação...');
    try{await consultar();}catch(e){informar('Banco indisponível. Nenhuma alteração foi gravada.');return;}
    if(!tabelaInicial.isConnected)return;
    if(!estadoCentral.inicializado){
        informar('Banco de testes ainda não inicializado. Nenhum dado local foi enviado. ');
        var btn=document.createElement('button');btn.type='button';btn.textContent='Importar minha lista local para homologação';btn.style.cssText='margin-left:10px;padding:8px;border:0;border-radius:6px;background:var(--primary);color:white;cursor:pointer';aviso.appendChild(btn);
        btn.disabled=!window.usuarioTemVisaoVonny('administrativo');btn.onclick=async function(){try{var raw=JSON.parse(localStorage.getItem(STORAGE_LOJAS)||'null');if(!Array.isArray(raw)||!raw.length)throw Error('Nenhuma lista local de homologação localizada.');if(!confirm('Importar '+raw.length+' lojas locais para o banco de HOMOLOGAÇÃO?'))return;await salvarLojas(raw,true);btn.remove();renderizarTabelaLojas(obterLojas());W.filtrarLojasVonny();}catch(e){alert(e.message);}};
    }else informar('Dados do Supabase • revisão '+estadoCentral.revisao);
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
    var timer=setInterval(async function(){if(!tabelaInicial.isConnected){clearInterval(timer);return;}if(gravando||consultando||!estadoCentral?.inicializado||$('vnModalNovaLojaOverlay')?.style.display==='flex'||!window.usuarioTemVisaoVonny('controladoria')&&!window.usuarioTemVisaoVonny('administrativo'))return;try{await consultar();if(tabelaInicial.isConnected){renderizarTabelaLojas(obterLojas());W.filtrarLojasVonny();informar('Dados do Supabase • revisão '+estadoCentral.revisao);}}catch(e){informar('Conexão indisponível. Atualize antes de alterar.');}},60000);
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
// O backup do banco é a referência após a centralização; pontos locais antigos preservados.

// Central exclusiva: a autorização de leitura e mutação permanece no Supabase.
function vnMontarCentralMaster() {
    if (!window.usuarioTemVisaoVonny('administrativo') || !vnEhMaster()) return;
    const grid=document.querySelector('#vnAdminCentral [data-pane="menu"] .vn-audit-grid');
    if(!grid || document.getElementById('vnCentralMasterCard')) return;
    const card=document.createElement('button');card.type='button';card.id='vnCentralMasterCard';card.className='vn-audit-card';
    card.innerHTML='<span class="vn-audit-icon"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></span><span class="vn-audit-copy"><strong>Central Administrador Master</strong><small>Gestão exclusiva de administradores e segurança.</small></span><i class="fa-solid fa-chevron-right vn-audit-arrow" aria-hidden="true"></i>';
    grid.appendChild(card);
    card.onclick=async()=>{
        if(!vnEhMaster()||!window.usuarioTemVisaoVonny('administrativo'))return;
        const dialog=document.createElement('dialog');dialog.className='vn-admin-dialog';dialog.setAttribute('aria-label','Central Administrador Master');
        const title=document.createElement('h3');title.textContent='Central Administrador Master';dialog.appendChild(title);
        const info=document.createElement('p');info.textContent='Consultando administradores…';dialog.appendChild(info);
        const list=document.createElement('div');dialog.appendChild(list);
        const close=document.createElement('button');close.type='button';close.className='vn-brand-btn';close.textContent='Fechar';close.onclick=()=>dialog.close();dialog.appendChild(close);
        dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.appendChild(dialog);dialog.showModal();
        try {
            await vnCarregarUsuarios();
            if(!dialog.open||!vnEhMaster())return;
            const admins=window.obterUsuariosVonny().filter(u=>u.id!==vnConta.id&&Array.isArray(u.visoes)&&u.visoes.includes('administrativo'));
            info.textContent=admins.length+' administrador(es) delegado(s). Somente o Master pode alterar suas permissões.';
            admins.forEach(u=>{
                const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--border-color);';
                const name=document.createElement('span');name.textContent=u.nome+' — '+u.status;row.appendChild(name);
                const edit=document.createElement('button');edit.type='button';edit.className='vn-brand-btn';edit.textContent='Gerenciar perfil';edit.onclick=()=>{dialog.close();document.getElementById('vnAdminCentral').dataset.area='usuarios';window.editarUsuarioVonny(u.id);};row.appendChild(edit);list.appendChild(row);
            });
        } catch(e){info.textContent='Não foi possível consultar os administradores.';}
    };
}

function vnNomePerfilAcesso(u){
    if(vnEhMaster(u))return 'Administrador Master';
    if(u?.grupo_acesso)return 'Usuário • grupo restrito';
    return Array.isArray(u?.visoes)&&u.visoes.includes('administrativo')?'Administrador':'Usuário';
}
async function vnAbrirManualPorVisao(rota){
    const app=document.getElementById('app-container'),actor=vnConta?.id;
    document.getElementById('header-title').textContent='Vonný Life — Manual Completo';
    app.textContent='Carregando manual…';
    try{
        const html=await buscarHtmlComFallback(modulePaths.administrativo);
        if(rota!==vnRotaGeracao||vnConta?.id!==actor||!window.usuarioTemVisaoVonny('vonny-life'))return;
        const doc=new DOMParser().parseFromString(html,'text/html');
        const reader=doc.querySelector('[data-pane="manual"] .vn-life-reader');
        if(!reader)throw Error('Manual indisponível');
        const can=k=>window.usuarioTemVisaoVonny(k),admin=can('administrativo'),master=vnNomePerfilAcesso(vnConta)==='Administrador Master';
        const depI=can('auditoria-deposito-perdas'),depM=can('auditoria-depositos-multiplos'),auditL=can('auditoria-lojas'),auditU=can('auditoria-usuarios');
        const agenda=can('controladoria-agenda'),unidades=can('controladoria-unidades'),rec=can('recebimento-mercadorias'),ava=can('recebimento-avarias');
        const keep=new Set([1,2,9,13]);
        if(agenda||unidades||auditL)keep.add(3);if(rec||ava)keep.add(4);if(depI||depM||auditL||auditU)keep.add(5);
        if(can('conhecendo-vonny'))keep.add(6);if(can('historico'))keep.add(7);if(admin){keep.add(8);keep.add(10);keep.add(11);}if(can('inventarios-vonny')||can('controladoria-fornecedores'))keep.add(14);
        reader.querySelectorAll('.vn-life-chapter').forEach(sec=>{
            const n=Number(sec.id.split('-').pop());if(!keep.has(n)){sec.remove();return;}
            const li=[...sec.querySelectorAll('.vn-life-prose li')];
            const filter=allowed=>li.forEach((x,i)=>{if(!allowed(i))x.remove();});
            if(n===3){filter(i=>i===0?agenda:i===1||i===2?unidades:auditL);if(!(agenda&&unidades&&auditL))sec.querySelector('.vn-life-flow')?.remove();}
            if(n===4){filter(i=>i===0?rec:ava);if(!(rec&&ava))sec.querySelector('.vn-life-flow')?.remove();}
            if(n===5){filter(i=>i===0?depI:i===1?depM:i===8?false:depI||depM);if(!(depI&&depM))sec.querySelector('.vn-life-flow')?.remove();
                if(auditL||auditU){const p=doc.createElement('p');p.textContent='Auditoria administrativa: '+[auditL?'consulte alterações e exclusões de unidades':'',auditU?'consulte os registros autorizados de usuários excluídos':''].filter(Boolean).join('; ')+'.';sec.querySelector('.vn-life-prose').appendChild(p);}}
            if(n===11&&!master){filter(i=>i===0);sec.querySelector('.vn-life-flow')?.remove();sec.querySelector('h3').textContent='Painel administrativo';}
            if(n===9&&!admin){sec.querySelector('.vn-life-flow')?.remove();sec.querySelector('.vn-life-prose').textContent='Não compartilhe senhas, tokens ou dados confidenciais. Em caso de erro, informe ambiente, tela, horário e mensagem ao responsável, sem incluir credenciais.';} if(n===1&&!admin){sec.querySelector('.vn-life-prose').textContent='A intranet reúne as ferramentas corporativas liberadas ao seu perfil. Utilize o menu e os capítulos deste manual conforme suas permissões.';}
        });

        // Falas derivadas exclusivamente das visões efetivas, nunca do cargo informado.
        const saida = [
          [1,'Oi, pessoal! Eu sou o Serafim. Que bom ter você aqui! Vamos conhecer as ferramentas que estão liberadas para você. Bora começar?'],
          [2,'Primeiro, entre com a sua própria conta. Se esquecer a senha, use a opção Esqueci minha senha na tela de acesso. Viu o menu? Ele mostra as opções que você pode usar. E lembre-se: ao terminar, saia da intranet. Combinado?'],
          [3,'Vamos organizar nossa rotina! '+[agenda?'Na agenda, confira os compromissos.':'',unidades?'No painel de unidades, confira os dados antes de fazer alterações.':'',auditL?'Na auditoria de unidades, consulte os registros disponíveis.':''].filter(Boolean).join(' ')+' Tudo certo? Vamos em frente!'],
          [4,'Hora de conferir! '+[rec?'No recebimento, escolha a unidade e consulte a planilha disponível.':'',ava?'Na área de avarias, vencimentos e furtos, consulte os registros disponíveis.':''].filter(Boolean).join(' ')+' Sempre confira as informações com atenção.'],
          [5,'Vamos juntos conferir os resultados! '+[depI?'No depósito individual, selecione o depósito antes de importar.':'',depM?'Na análise de múltiplos depósitos, confira o escopo do arquivo.':'',auditL?'Consulte os registros autorizados de unidades.':'',auditU?'Consulte os registros autorizados de usuários excluídos.':''].filter(Boolean).join(' ')+' Revise os dados antes de concluir.'],
          [6,'Que tal conhecer melhor a Vonný? Aqui você encontra orientações sobre as operações. Consulte as informações com calma e use o que for importante para sua rotina.'],
          [7,'Precisa lembrar o que aconteceu? O histórico ajuda você a conferir os registros disponíveis. Se aparecer um aviso de sincronização, aguarde a confirmação. Beleza?'],
          [8,'Vamos cuidar dos cadastros! Confira os dados e as permissões que você pode administrar. Antes de salvar, revise tudo com atenção.'],
          [9,'Uma dica de amigo: sua senha é só sua! Se acontecer algum erro, anote a tela, o horário e a mensagem. Não envie dados confidenciais.'],
          [10,'Antes de considerar uma novidade pronta, confira o status e os testes. Assim, a gente mantém a intranet organizada e confiável.'],
          [11,master?'Vamos à sua central exclusiva. Confira os indicadores e gerencie os administradores delegados com atenção.':'Aqui você acompanha os indicadores autorizados da Central Administrativa. Atualize a consulta e confira os resultados.'],
          [13,'Muito bem! Agora você já sabe como navegar pelo nosso guia. Sempre que precisar, volte aqui e escolha o assunto que deseja revisar. Até a próxima!']
        ];
        const falas=new Map(saida);
        reader.querySelectorAll('.vn-life-chapter').forEach(sec=>{
            const n=Number(sec.id.split('-').pop()),tip=sec.querySelector('.vn-serafim-text');
            if(tip&&falas.has(n))tip.textContent=falas.get(n);
            if(n===1){sec.querySelector('.vn-life-prose').textContent='A intranet reúne as ferramentas corporativas liberadas ao seu perfil. Utilize o menu e os capítulos deste manual conforme suas permissões. Escolha a opção com som ou sem som para acompanhar o Serafim.';}
            if(n===8&&!master){sec.querySelectorAll('.vn-life-prose li').forEach(el=>{el.textContent=el.textContent.replace('O próprio perfil e a conta master têm proteções específicas.','O próprio perfil tem proteções específicas.');});}
        });
        [...reader.querySelectorAll('.vn-life-index-item')].forEach((b,i)=>{if(!keep.has(i+1))b.remove();});
        if(!master){const b=[...reader.querySelectorAll('.vn-life-index-item')].find(x=>x.getAttribute('onclick')?.includes('vnLife-manual-11'));if(b)b.textContent='11 · Painel administrativo';}
        const intro=reader.querySelector('.vn-life-intro');if(intro)intro.textContent='Manual personalizado conforme as visões liberadas ao seu perfil. Não concede acesso a funcionalidades.';
        const meta=reader.querySelector('.vn-life-meta span');if(meta)meta.textContent=reader.querySelectorAll('.vn-life-chapter').length+' capítulos disponíveis';
        const central=document.createElement('div');central.id='vnAdminCentral';central.dataset.area='manual';
        const section=document.createElement('section');section.className='vn-admin-pane';section.dataset.pane='manual';
        const tools=document.createElement('div');tools.className='vn-admin-tools';
        const btn=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='vn-brand-btn';b.textContent=label;b.onclick=fn;tools.appendChild(b);};
        const exportText=()=> '# Vonný Life — Manual do meu perfil\n\n'+[...section.querySelectorAll('.vn-life-chapter')].map(c=>'## '+c.querySelector('h3').textContent+'\n'+[...c.querySelectorAll('.vn-life-prose p,.vn-life-prose li,.vn-serafim-text')].map(t=>t.textContent).join('\n')).join('\n\n');
        btn('Copiar manual',async()=>{try{await navigator.clipboard.writeText(exportText());alert('Manual copiado.');}catch{alert('Não foi possível copiar.');}});
        btn('Exportar Markdown',()=>{const url=URL.createObjectURL(new Blob([exportText()],{type:'text/markdown;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='vonny-life-manual-do-perfil.md';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
        btn('Imprimir / PDF',()=>{vnPararNarracaoSerafim();window.print();});
        if(admin)btn('Central Administrativa',()=>loadModule('administrativo'));
        section.append(tools);
        if(can('conhecendo-vonny')){const card=document.createElement('button');card.type='button';card.className='vn-audit-card';card.style.cssText='width:100%;margin:0 0 16px;text-align:left';card.innerHTML='<span class="vn-audit-icon"><i class="fa-solid fa-book-open" aria-hidden="true"></i></span><span class="vn-audit-copy"><strong>Conhecendo a Vonný</strong><small>Informações dos depósitos e conhecimentos sobre a operação.</small></span><i class="fa-solid fa-chevron-right vn-audit-arrow" aria-hidden="true"></i>';card.onclick=()=>loadModule('conhecendo-vonny');section.append(card);}
        section.append(document.importNode(reader,true));central.appendChild(section);
        const styles=[...doc.querySelectorAll('style')].map(s=>document.importNode(s,true));app.replaceChildren(...styles,central);
        vnMontarJornadaSerafim(central);
    }catch(e){if(rota===vnRotaGeracao)app.textContent='Não foi possível carregar o manual. Tente novamente.';}
}

// Vonný Life: narração opcional, exclusivamente por voz local.
var vnSerafimAtivo=null;
function vnPararNarracaoSerafim(){
    const anterior=vnSerafimAtivo;vnSerafimAtivo=null;
    if(anterior){anterior.observer.disconnect();anterior.status.closest('.vn-serafim-guide')?.classList.remove('vn-serafim-speaking');anterior.status.textContent='Narração encerrada.';try{window.speechSynthesis.cancel();}catch{}}
}
function vnOuvirSerafim(btn){
    vnPararNarracaoSerafim();
    const card=btn.closest('.vn-serafim-guide'),status=card?.querySelector('.vn-serafim-status');
    if(!status||!card.getClientRects().length)return;
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){status.textContent='Narração indisponível neste navegador. Leia a dica acima.';return;}
    const voices=window.speechSynthesis.getVoices().filter(v=>v.localService===true&&/^pt(?:-|$)/i.test(v.lang));
    // Prioriza qualidade observável pelo nome, pt-BR e nomes de vozes masculinas comuns.
    // O navegador não informa gênero/qualidade de modo padronizado.
    const rank=v=> (/^pt-BR$/i.test(v.lang)?100:0)+(/natural|neural|enhanced|premium|online natural/i.test(v.name)?40:0)+(/antonio|antônio|daniel|ricardo|felipe|diego|joão|joao|male|masculin/i.test(v.name)?25:0)+(v.default?2:0);
    const voice=voices.sort((a,b)=>rank(b)-rank(a))[0];
    if(!voice){status.textContent='Nenhuma voz local em português disponível. Leia a dica acima ou tente novamente.';return;}
    const speech=new SpeechSynthesisUtterance(card.querySelector('.vn-serafim-text').textContent);speech.voice=voice;speech.lang=voice.lang;speech.rate=.96;speech.pitch=1.04;speech.volume=1;
    const central=card.closest('#vnAdminCentral');
    const observer=new MutationObserver(()=>{if(!card.isConnected||central?.dataset.area!=='manual')vnPararNarracaoSerafim();});
    observer.observe(document.getElementById('app-container'),{childList:true,subtree:true,attributes:true,attributeFilter:['data-area']});
    vnSerafimAtivo={speech,status,observer};
    const done=msg=>{if(vnSerafimAtivo?.speech!==speech)return;observer.disconnect();card.classList.remove('vn-serafim-speaking');vnSerafimAtivo=null;status.textContent=msg;};
    speech.onend=()=>done('Narração concluída.');speech.onerror=()=>done('Não foi possível narrar. Leia a dica acima.');
    card.classList.add('vn-serafim-speaking');status.textContent='Serafim está falando…';try{window.speechSynthesis.speak(speech);}catch{done('Narração indisponível.');}
}

function vnMontarJornadaSerafim(central){
    // Antecipar inicialização do catálogo local antes da escolha de áudio.
    try{window.speechSynthesis?.getVoices();}catch{}
    const reader=central.querySelector('.vn-life-reader'),chapters=[...reader.querySelectorAll('.vn-life-chapter')],index=[...reader.querySelectorAll('.vn-life-index-item')];
    if(!chapters.length)return;
    central.classList.add('vn-jornada');
    const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el;};
    const button=(label,cls,fn)=>{const b=make('button',cls,label);b.type='button';b.onclick=fn;return b;};
    const welcome=make('div','vn-jornada-welcome'), image=make('img');
    image.src='assets/serafim-guia.webp';image.alt='Serafim apontando para as opções';
    const bubble=make('div','vn-jornada-welcome-copy');
    bubble.append(make('span','vn-jornada-eyebrow','VONNÝ LIFE • SEU GUIA INTERATIVO'),make('h2','','Olá! Eu sou o Serafim.'),make('p','','Vamos aprender juntos? Escolha como prefere acompanhar as orientações. Você pode mudar o som a qualquer momento.'));
    const options=make('div','vn-jornada-buttons');
    welcome.append(image,bubble);bubble.append(options);
    reader.prepend(welcome);
    const layout=reader.querySelector('.vn-life-layout'),hero=reader.querySelector('.vn-life-hero'),intro=reader.querySelector('.vn-life-intro');
    const bar=make('div','vn-jornada-bar'),progress=make('div','vn-jornada-progress'),fill=make('div','vn-jornada-fill'),counter=make('span','vn-jornada-counter'),sound=button('','vn-jornada-btn',()=>{audio=!audio;refreshSound();if(audio)read();else vnPararNarracaoSerafim();});
    progress.append(fill);bar.append(counter,progress,sound);layout.before(bar);
    const controls=make('div','vn-jornada-nav'),prev=button('← Anterior','vn-jornada-btn',()=>show(current-1)),next=button('Próximo →','vn-jornada-btn vn-jornada-primary',()=>{if(current===chapters.length-1){show(0);}else show(current+1);});
    controls.append(prev,next);layout.after(controls);
    let current=0,audio=false;
    function refreshSound(){sound.textContent=audio?'🔊 Som ligado':'🔇 Som desligado';sound.setAttribute('aria-pressed',String(audio));}
    function read(){if(!audio)return;const card=chapters[current].querySelector('.vn-serafim-guide');if(card)vnOuvirSerafim(card);}
    function show(n){if(n<0||n>=chapters.length)return;vnPararNarracaoSerafim();current=n;chapters.forEach((c,k)=>{c.hidden=k!==n;});index.forEach((b,k)=>{b.classList.toggle('vn-jornada-selected',k===n);b.setAttribute('aria-current',k===n?'step':'false');});counter.textContent='Capítulo '+(n+1)+' de '+chapters.length;fill.style.width=((n+1)/chapters.length*100)+'%';prev.disabled=n===0;next.textContent=n===chapters.length-1?'Recomeçar ↻':'Próximo →';if(audio)read();}
    function start(withAudio){audio=withAudio;welcome.hidden=true;[layout,hero,intro,bar,controls].forEach(e=>{if(e)e.hidden=false;});refreshSound();show(0);}
    options.append(button('🔊 Começar com som','vn-jornada-btn vn-jornada-primary',()=>start(true)),button('🔇 Começar sem som','vn-jornada-btn',()=>start(false)));
    index.forEach((b,k)=>{b.removeAttribute('onclick');b.onclick=()=>show(k);});
    chapters.forEach(c=>{const guide=c.querySelector('.vn-serafim-guide');if(!guide)return;const flow=c.querySelector('.vn-life-flow');if(flow)flow.before(guide);guide.querySelectorAll('.vn-serafim-actions button').forEach(b=>b.remove());});
    [layout,hero,intro,bar,controls].forEach(e=>{if(e)e.hidden=true;});
}


/* Perfis e grupos de acesso — homologação. A autorização e o escopo são aplicados no servidor. */
let vnGruposCache=null,vnPerfilFormReady=false;
async function vnLerGruposAcesso(){
 const r=await obterClienteSupabase().rpc('vn_grupos_acesso_estado');
 if(r.error||!Array.isArray(r.data?.grupos)||!Array.isArray(r.data?.lojas))throw r.error||Error('Grupos indisponíveis.');
 return vnGruposCache=r.data;
}
function vnElemento(tag,texto,pai){const e=document.createElement(tag);if(texto!=null)e.textContent=texto;if(pai)pai.append(e);return e;}
function vnOpcao(select,val,label){const o=vnElemento('option',label,select);o.value=val;return o;}
function vnButton(pai,label,fn){const b=vnElemento('button',label,pai);b.type='button';b.className='vn-brand-btn';b.onclick=fn;return b;}
function vnPerfilPreset(role,visoes=null,modelo=null){
 const estado=document.getElementById('vnUserPerfilAcesso'),escopo=document.getElementById('vnUserGrupoAcesso');
 if(!estado||!escopo||estado.disabled||(role==='master'&&!vnEhMaster()))return;
 estado.value=role;vnModeloCadastro=role==='usuario'?modelo:null;
 if(role!=='usuario')escopo.value='';
 if(visoes)vnChecksCadastro().forEach(c=>c.checked=visoes.includes(c.value));
 vnSincronizarCampoPerfil();
}
function vnSincronizarCampoPerfil(){
 const role=document.getElementById('vnUserPerfilAcesso'),group=document.getElementById('vnUserGrupoAcesso');if(!role||!group)return;
 const full=role.value!=='usuario';if(full){group.value='';vnModeloCadastro=null;}group.disabled=full;
 const modelo=vnModelosCadastro.find(m=>m.id===vnModeloCadastro);
 vnChecksCadastro().forEach(c=>{if(full)c.checked=true;else if(modelo)c.checked=modelo.visoes.includes(c.value);else if(c.value==='administrativo')c.checked=false;c.disabled=full||!!modelo||c.value==='administrativo';});
 const info=document.getElementById('vnCadastroModeloInfo');if(info)info.textContent=modelo?'Modelo vinculado: '+modelo.nome+' • atualizações automáticas':'Visões individuais • sem modelo vinculado';
 vnAtualizarResumoCadastro();
}
async function vnLerModelosVisoes(){const r=await obterClienteSupabase().rpc('vn_modelos_visoes_estado');if(r.error||!Array.isArray(r.data))throw r.error||Error('Modelos indisponíveis.');return r.data;}
function vnRenderPresets(presets,modelos){
 presets.replaceChildren();vnElemento('span','MODELOS DE VISÕES · sem vínculo com lojas',presets).className='vn-access-kicker';vnElemento('p','',presets).id='vnCadastroModeloInfo';
 const buttons=vnElemento('div',null,presets);buttons.className='vn-access-wrap';
 if(vnEhMaster())vnButton(buttons,'Administrador Master',()=>vnPerfilPreset('master'));
 vnButton(buttons,'Administrador',()=>vnPerfilPreset('administrador'));
 vnButton(buttons,'Usuário personalizado / desvincular',()=>vnPerfilPreset('usuario',null,null));
 modelos.forEach(m=>vnButton(buttons,m.nome,()=>vnPerfilPreset('usuario',m.visoes,m.id)));
}
function vnMontarPerfilCampos(){
 const form=document.querySelector('#vnFormUsuario .vn-user-grid'),catalogo=document.getElementById('vnCadastroCatalogo');
 if(!form||document.getElementById('vnUserPerfilAcesso'))return;
 const a=vnElemento('div',null,form);a.className='vn-user-field';vnElemento('label','Perfil de acesso',a).htmlFor='vnUserPerfilAcesso';
 const r=vnElemento('select',null,a);r.id='vnUserPerfilAcesso';vnOpcao(r,'usuario','Usuário');
 vnOpcao(r,'administrador','Administrador');if(vnEhMaster())vnOpcao(r,'master','Administrador Master');
 const b=vnElemento('div',null,form);b.className='vn-user-field';vnElemento('label','Grupo de lojas (opcional)',b).htmlFor='vnUserGrupoAcesso';
 const g=vnElemento('select',null,b);g.id='vnUserGrupoAcesso';vnOpcao(g,'','Sem restrição por grupo');
 const help=vnElemento('small','Define somente as lojas que o usuário pode consultar. As funcionalidades são liberadas separadamente.',b);help.style.opacity='.8';
 r.onchange=()=>vnSincronizarCampoPerfil();g.onchange=()=>vnSincronizarCampoPerfil();
 const presets=vnElemento('div');presets.id='vnPerfilPresets';presets.className='vn-access-presets';
 catalogo?.before(presets);void vnPreencherPerfilCampos(null);
}
async function vnPreencherPerfilCampos(alvo){
 const r=document.getElementById('vnUserPerfilAcesso'),g=document.getElementById('vnUserGrupoAcesso'),presets=document.getElementById('vnPerfilPresets');if(!r||!g)return;
 vnPerfilFormReady=false;vnModeloCadastro=alvo?.modelo_visoes_id||null;const alvoId=alvo?.id||'';r.value=alvo?.perfil_acesso||'usuario';r.disabled=!!alvo&&alvo.id===VN_MASTER_PERFIL_ID;
 try{
   const [dados,modelos]=await Promise.all([vnLerGruposAcesso(),vnLerModelosVisoes()]);
   if(!r.isConnected||(document.getElementById('vnUserIdEdicao')?.value||'')!==alvoId)return;
   g.replaceChildren();vnOpcao(g,'','Sem restrição por grupo');
   dados.grupos.forEach(x=>vnOpcao(g,x.id,x.nome+' • '+x.lojas.length+' lojas'));
   g.value=alvo?.grupo_acesso||'';
   vnModelosCadastro=modelos;if(vnModeloCadastro&&!modelos.some(m=>m.id===vnModeloCadastro))vnModeloCadastro=null;if(presets)vnRenderPresets(presets,modelos);
   vnSincronizarCampoPerfil();vnPerfilFormReady=true;
 }catch(e){g.replaceChildren();vnOpcao(g,'','Grupos indisponíveis');g.disabled=true;console.error('Grupos indisponíveis');}
}
function vnAlterarEmailPerfil(id,email){
 return new Promise((resolve,reject)=>{
 const d=vnElemento('dialog',null,document.body);d.className='vn-admin-dialog';vnElemento('h3','Confirmar alteração de e-mail',d);
 vnElemento('p','Informe novamente o novo e-mail e sua própria senha administrativa. Nenhuma senha é armazenada pelo sistema.',d);
 const f=vnElemento('form',null,d);f.style.cssText='display:grid;gap:12px';
 const l1=vnElemento('label','Novo e-mail',f),c=vnElemento('input',null,l1);c.type='email';c.required=true;c.autocomplete='off';
 const l2=vnElemento('label','Sua senha atual',f),p=vnElemento('input',null,l2);p.type='password';p.required=true;p.autocomplete='current-password';
 const msg=vnElemento('p','',f);msg.setAttribute('role','status');
 const b=vnElemento('button','Confirmar alteração',f);b.type='submit';b.className='vn-brand-btn vn-admin-primary';
 let ok=false,busy=false;
 const cancelar=vnButton(f,'Cancelar',()=>{if(!busy)d.close()});
 f.onsubmit=async(ev)=>{ev.preventDefault();if(busy)return;if(c.value.trim().toLowerCase()!==email){msg.textContent='Os e-mails não coincidem.';return;}
  busy=true;b.disabled=cancelar.disabled=true;msg.textContent='Validando identidade e atualizando Auth…';
  try{const r=await obterClienteSupabase().functions.invoke('vonny-homologacao-perfil-email',{body:{id,email,confirmacao:c.value,senha:p.value}});p.value='';if(r.error||!r.data?.ok){let m=r.data?.message;try{if(!m)m=(await r.error?.context?.json())?.message;}catch{}throw Error(m||'E-mail não confirmado.');}ok=true;d.close();}catch(e){msg.textContent=e.message;}finally{busy=false;b.disabled=cancelar.disabled=false;p.value='';}
 };
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});d.addEventListener('close',()=>{p.value='';d.remove();ok?resolve():reject(Error('Alteração de e-mail cancelada.'));},{once:true});d.showModal();
 });
}
function vnMontarGruposAcesso(){
 const grid=document.querySelector('#vnAdminCentral [data-pane="menu"] .vn-audit-grid');if(!grid||document.getElementById('vnGruposAcessoCard')||!window.usuarioTemVisaoVonny('administrativo'))return;
 const card=vnElemento('button',null,grid);card.id='vnGruposAcessoCard';card.type='button';card.className='vn-audit-card';
 card.innerHTML='<span class="vn-audit-icon"><i class="fa-solid fa-layer-group"></i></span><span class="vn-audit-copy"><strong>Regionais e Grupos de Acesso</strong><small>Associe unidades a regionais, gerentes de produtos e outros grupos.</small></span><i class="fa-solid fa-chevron-right vn-audit-arrow"></i>';
 card.onclick=vnAbrirGruposAcesso;
}

function vnAccessDialog(titulo,subtitulo,icone){
 const d=vnElemento('dialog',null,document.body);d.className='vn-admin-dialog vn-access-dialog';d.setAttribute('aria-label',titulo);
 const head=vnElemento('header',null,d);head.className='vn-access-head';
 const text=vnElemento('div',null,head);vnElemento('span',icone+'  ADMINISTRATIVO',text).className='vn-access-kicker';vnElemento('h2',titulo,text);vnElemento('p',subtitulo,text);
 vnButton(head,'Fechar',()=>d.close());d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
function vnAccessField(parent,label,tag){const l=vnElemento('label',null,parent);l.className='vn-access-field';vnElemento('span',label,l);return vnElemento(tag,null,l);}
function vnAccessCard(parent,label,number){const c=vnElemento('div',null,parent);c.className='vn-access-stat';vnElemento('span',label,c);const n=vnElemento('strong',String(number),c);return n;}
async function vnAbrirGruposAcesso(){
 if(!window.usuarioTemVisaoVonny('administrativo'))return;
 const d=vnAccessDialog('Regionais e Grupos de Lojas','Defina quais unidades cada grupo pode consultar. As visões da intranet são independentes.','▦');
 const conteudo=vnElemento('div','Consultando grupos…',d);
 try{
 let dados=await vnLerGruposAcesso();if(!d.open)return;conteudo.replaceChildren();
 const stats=vnElemento('div',null,conteudo);stats.className='vn-access-stats';
 const nGrupos=vnAccessCard(stats,'Grupos cadastrados',dados.grupos.length),nLojas=vnAccessCard(stats,'Unidades disponíveis',dados.lojas.length),nSel=vnAccessCard(stats,'Lojas vinculadas',0);
 const toolbar=vnElemento('div',null,conteudo);toolbar.className='vn-access-toolbar';
 const sel=vnAccessField(toolbar,'Selecionar grupo','select');
 const novo=vnButton(toolbar,'+ Novo grupo / regional',()=>{sel.value='';preencher();nome.focus();});novo.classList.add('vn-admin-primary');
 const fields=vnElemento('div',null,conteudo);fields.className='vn-access-fields';
 const nome=vnAccessField(fields,'Nome do grupo','input'),tipo=vnAccessField(fields,'Categoria','select');
 nome.placeholder='Ex.: Regional 4';nome.maxLength=120;
 vnOpcao(tipo,'regional','Regional');vnOpcao(tipo,'gerente_produto','Gerente de produtos');vnOpcao(tipo,'outro','Outro grupo');
 const panel=vnElemento('section',null,conteudo);panel.className='vn-access-panel';
 vnElemento('h3','Unidades do grupo',panel);
 const filter=vnElemento('div',null,panel);filter.className='vn-access-toolbar';
 const search=vnAccessField(filter,'Pesquisar unidades','input');search.placeholder='Número, código ou nome…';
 const mode=vnAccessField(filter,'Exibir','select');vnOpcao(mode,'todas','Todas as lojas');vnOpcao(mode,'selecionadas','Somente vinculadas');vnOpcao(mode,'livres','Não vinculadas');
 const lojas=vnElemento('div',null,panel);lojas.className='vn-access-stores';
 const checks=new Map();
 for(const l of dados.lojas){
   const label=vnElemento('label',null,lojas);label.className='vn-access-store';
   const c=vnElemento('input',null,label);c.type='checkbox';c.value=l.uid;
   const info=vnElemento('div',null,label);vnElemento('strong',l.nome||'Unidade',info);vnElemento('small',[l.numero,l.codigo].filter(Boolean).join(' · '),info);
   checks.set(l.uid,{c,label});c.onchange=()=>{updateCount();filtrar();};
 }
 const norm=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function filtrar(){const q=norm(search.value.trim());checks.forEach(x=>{x.label.hidden=!norm(x.label.textContent).includes(q)||(mode.value==='selecionadas'&&!x.c.checked)||(mode.value==='livres'&&x.c.checked);x.label.classList.toggle('is-selected',x.c.checked);});}
 function updateCount(){nSel.textContent=[...checks.values()].filter(x=>x.c.checked).length;}
 function render(){sel.replaceChildren();vnOpcao(sel,'','Novo grupo');dados.grupos.forEach(g=>vnOpcao(sel,g.id,g.nome+' · '+g.lojas.length+' lojas'));nGrupos.textContent=dados.grupos.length;nLojas.textContent=dados.lojas.length;}
 function preencher(){const g=dados.grupos.find(x=>x.id===sel.value);nome.value=g?.nome||'';tipo.value=g?.tipo||'regional';search.value='';mode.value='todas';checks.forEach((x,k)=>x.c.checked=!!g?.lojas.includes(k));updateCount();filtrar();del.disabled=!sel.value;}
 sel.onchange=preencher;search.oninput=filtrar;mode.onchange=filtrar;
 const foot=vnElemento('footer',null,conteudo);foot.className='vn-access-foot';const aviso=vnElemento('p','',foot);aviso.setAttribute('role','status');
 const del=vnButton(foot,'Excluir grupo',async()=>{const g=dados.grupos.find(x=>x.id===sel.value);if(!g||!confirm('Excluir o grupo '+g.nome+'? Vincular lojas não exclui o cadastro oficial. Grupos associados a usuários estão protegidos.'))return;
 del.disabled=save.disabled=novo.disabled=sel.disabled=true;try{const r=await obterClienteSupabase().rpc('vn_grupos_acesso_excluir',{p_id:g.id});if(r.error||r.data!==true)throw r.error||Error('Exclusão não confirmada.');dados=await vnLerGruposAcesso();render();sel.value='';preencher();aviso.textContent='Grupo excluído. Nenhuma loja foi excluída.';}catch(e){aviso.textContent=e.message||'Não foi possível excluir.';}finally{save.disabled=novo.disabled=sel.disabled=false;del.disabled=!sel.value;}});del.classList.add('vn-access-danger');
 const save=vnButton(foot,'Salvar grupo e lojas',async()=>{if(!nome.value.trim()){aviso.textContent='Informe um nome.';return;}if(!confirm('Salvar composição do grupo? O escopo dos usuários vinculados será atualizado.'))return;
 save.disabled=del.disabled=novo.disabled=sel.disabled=true;try{const r=await obterClienteSupabase().rpc('vn_grupos_acesso_salvar',{p_id:sel.value||null,p_nome:nome.value.trim(),p_tipo:tipo.value,p_lojas:[...checks].filter(([k,x])=>x.c.checked).map(([k])=>k)});if(r.error)throw r.error;dados=await vnLerGruposAcesso();render();sel.value=r.data;preencher();aviso.textContent='Grupo salvo com sucesso.';window.registrarHistoricoVonny('EDITAR','Atualizou composição de grupo de acesso.','ADMINISTRATIVO');}catch(e){aviso.textContent=e.message||'Não foi possível salvar.';}finally{save.disabled=novo.disabled=sel.disabled=false;del.disabled=!sel.value;}});save.classList.add('vn-admin-primary');
 render();if(dados.grupos.length)sel.value=dados.grupos.find(x=>x.tipo==='regional')?.id||dados.grupos[0].id;preencher();
 }catch(e){conteudo.textContent='Não foi possível consultar os grupos: '+(e.message||'erro');}
}
function vnMontarModelosVisoes(){
 const grid=document.querySelector('#vnAdminCentral [data-pane="menu"] .vn-audit-grid');if(!grid||document.getElementById('vnModelosVisoesCard')||!window.usuarioTemVisaoVonny('administrativo'))return;
 const card=vnElemento('button',null,grid);card.id='vnModelosVisoesCard';card.type='button';card.className='vn-audit-card';
 card.innerHTML='<span class="vn-audit-icon"><i class="fa-solid fa-list-check"></i></span><span class="vn-audit-copy"><strong>Modelos de Visões</strong><small>Crie combinações reutilizáveis de funcionalidades para usuários.</small></span><i class="fa-solid fa-chevron-right vn-audit-arrow"></i>';
 card.onclick=vnAbrirModelosVisoes;
}
async function vnAbrirModelosVisoes(){
 if(!window.usuarioTemVisaoVonny('administrativo'))return;
 const d=vnAccessDialog('Modelos de Visões','Crie modelos reutilizáveis. Alterar as visões de um modelo atualiza automaticamente os usuários vinculados, sem alterar seus grupos de lojas.','☷');
 const body=vnElemento('div','Consultando modelos…',d);
 try{
 let modelos=await vnLerModelosVisoes();if(!d.open)return;body.replaceChildren();
 const stats=vnElemento('div',null,body);stats.className='vn-access-stats';const total=vnAccessCard(stats,'Modelos salvos',modelos.length),selected=vnAccessCard(stats,'Visões selecionadas',0),vinculados=vnAccessCard(stats,'Usuários vinculados',0);
 const tool=vnElemento('div',null,body);tool.className='vn-access-toolbar';const sel=vnAccessField(tool,'Modelo','select');const novo=vnButton(tool,'+ Novo modelo',()=>{sel.value='';preencher();nome.focus();});novo.classList.add('vn-admin-primary');
 const nome=vnAccessField(body,'Nome do modelo','input');nome.placeholder='Ex.: Operações, Prevenção, Regional';nome.maxLength=100;
 const panel=vnElemento('div',null,body);panel.className='vn-access-model-grid';const checks=[];
 for(const g of vnCatalogoVisoes().filter(x=>x.nome!=='Administrativo')){
 const f=vnElemento('fieldset',null,panel);vnElemento('legend',g.nome,f);for(const k of g.keys){const label=vnElemento('label',null,f);const c=vnElemento('input',null,label);c.type='checkbox';c.value=k;checks.push(c);vnElemento('span',VN_VISOES_LABELS[k],label);c.onchange=contar;}
 }
 function contar(){selected.textContent=checks.filter(c=>c.checked).length;}
 function render(){sel.replaceChildren();vnOpcao(sel,'','Novo modelo');modelos.forEach(m=>vnOpcao(sel,m.id,m.nome+' · '+m.visoes.length+' visões · '+(m.usuarios_vinculados||0)+' usuário(s)'));total.textContent=modelos.length;}
 function preencher(){const m=modelos.find(x=>x.id===sel.value);nome.value=m?.nome||'';vinculados.textContent=m?.usuarios_vinculados||0;checks.forEach(c=>c.checked=m?m.visoes.includes(c.value):c.value==='inicio');contar();del.disabled=!sel.value;}
 sel.onchange=preencher;
 const foot=vnElemento('footer',null,body);foot.className='vn-access-foot';const status=vnElemento('p','',foot);status.setAttribute('role','status');
 const del=vnButton(foot,'Excluir modelo',async()=>{const m=modelos.find(x=>x.id===sel.value);if(!m||!confirm('Excluir o modelo '+m.nome+'? Os usuários serão desvinculados e manterão as visões atuais.'))return;del.disabled=save.disabled=novo.disabled=sel.disabled=true;try{const res=await obterClienteSupabase().rpc('vn_modelos_visoes_excluir',{p_id:m.id});if(res.error||res.data!==true)throw res.error||Error('Exclusão não confirmada.');modelos=await vnLerModelosVisoes();render();sel.value='';preencher();status.textContent='Modelo excluído. Os acessos existentes foram preservados.';}catch(e){status.textContent=e.message||'Não foi possível excluir.';}finally{save.disabled=novo.disabled=sel.disabled=false;del.disabled=!sel.value;}});del.classList.add('vn-access-danger');
 const save=vnButton(foot,'Salvar modelo',async()=>{const visoes=checks.filter(c=>c.checked).map(c=>c.value);if(!nome.value.trim()||!visoes.length){status.textContent='Informe um nome e selecione pelo menos uma visão.';return;}const m=modelos.find(x=>x.id===sel.value);if(m&&!confirm('Salvar alterações? As visões serão atualizadas automaticamente para todos os '+(m.usuarios_vinculados||0)+' usuário(s) vinculados.'))return;save.disabled=del.disabled=novo.disabled=sel.disabled=true;try{const res=await obterClienteSupabase().rpc('vn_modelos_visoes_salvar',{p_id:sel.value||null,p_nome:nome.value.trim(),p_visoes:visoes});if(res.error)throw res.error;modelos=await vnLerModelosVisoes();render();sel.value=res.data;preencher();status.textContent='Modelo salvo. Visões dos usuários vinculados atualizadas automaticamente.';window.registrarHistoricoVonny('EDITAR','Salvou modelo de visões de acesso.','ADMINISTRATIVO');}catch(e){status.textContent=e.message||'Não foi possível salvar.';}finally{save.disabled=novo.disabled=sel.disabled=false;del.disabled=!sel.value;}});save.classList.add('vn-admin-primary');render();preencher();
 }catch(e){body.textContent='Não foi possível consultar os modelos: '+(e.message||'erro');}
}
