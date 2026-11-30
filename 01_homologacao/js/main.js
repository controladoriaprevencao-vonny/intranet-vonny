/* ==================== SISTEMA VONNY - MAIN.JS COMPLETO E UNIFICADO ==================== */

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
window._VN_LOJAS_CUSTOM_KEY = 'vonny_controladoria_lojas_v2';
window._VN_PONTOS_KEY = 'vonny_controladoria_pontos_salvamento_v1';
window._VN_USUARIOS_KEY = 'vonny_intranet_usuarios_v1';
window._VN_SESSAO_KEY = 'vonny_intranet_sessao_v1';

window._VN_TODAS_VISOES = ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo'];
window._VN_MASCARA_SENHA_ATIVA = '••••••••';
window._VN_LIMITE_HISTORICO_SENHAS = 3;
window._VN_SENHA_EDITADA_NO_FORM = false;
window._VN_VALIDADE_CODIGO_MS = 10 * 60 * 1000;
window._VN_CODIGOS_VERIFICACAO = {};
window._VN_EMAIL_REMETENTE = 'controladoriaprevencao@gmail.com';
window._VN_EMAIL_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbyn6H4r_WOwUKGch9WwpESbEOflyZuBcM8CfFRjiptDkQcebOLY9JCECTzsHDaN3xUN/exec';
window._VN_BOAS_VINDAS_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbyn6H4r_WOwUKGch9WwpESbEOflyZuBcM8CfFRjiptDkQcebOLY9JCECTzsHDaN3xUN/exec';
window._VN_SERAFIM_LOGO_URL = 'https://github.com/controladoriaprevencao-vonny/vonny-foto-email/blob/main/joinha%20circulo%20branco.jpeg?raw=true';
window._VN_SENHAS_TEMP_REVELADAS_TABELA = {};

window._VN_CAPTCHA_ESTADO = {
    modo: 'texto',
    codigoTexto: '',
    alvoNome: '',
    alvoIcone: '',
    selecionados: [],
    resolvido: false
};

window._VN_ROTULOS_VISAO = {
    'inicio': 'Início',
    'controladoria': 'Controladoria',
    'recebimento': 'Recebimento',
    'financeiro': 'Financeiro',
    'historico': 'Histórico',
    'administrativo': 'Administrativo'
};

window._VN_CREDENCIAIS = {
    usuario: 'admin',
    senha: '123',
    nomeExibicao: 'Administrador Vonný',
    email: 'admin@vonny.com.br',
    cargo: 'Administrador',
    departamento: 'Controladoria / Prevenção'
};

function escaparHtmlEmail(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function escaparAtributoJs(val) {
    return JSON.stringify(String(val == null ? '' : val)).replace(/"/g, '&quot;');
}

function obterSrcAvatarSerafimEmail() {
    var logoUrl = String(window._VN_SERAFIM_LOGO_URL || '').trim();
    return /^https?:\/\//i.test(logoUrl) ? logoUrl : '';
}

window.montarEmailBoasVindasSerafimVonny = function(dadosUsuario) {
    var u = dadosUsuario || {};
    var nome = String(u.nome || u.usuario || 'Novo Usuário').trim();
    var email = String(u.email || '').trim();
    var usuarioLogin = String(u.usuario || '').trim();
    var cargo = String(u.cargo || '[preencher]').trim();
    var departamento = String(u.departamento || 'Controladoria / Prevenção de Perdas / Inventários').trim();
    var senhaTemp = String(u.senhaTemporaria || '').trim();
    var visoesArr = Array.isArray(u.visoes) ? u.visoes : [];
    var visoesRotulos = visoesArr.map(function(v) { return window._VN_ROTULOS_VISAO[v] || v; });
    var remetente = window._VN_EMAIL_REMETENTE || 'controladoriaprevencao@gmail.com';
    var avatarSrc = obterSrcAvatarSerafimEmail();

    var assunto = 'Boas-vindas à Controladoria / Prevenção de Perdas / Inventários — Vonný Cosméticos';

    var blocoAvatarHtml = avatarSrc
        ? '<td valign="top" width="116" align="center" bgcolor="#F5F5F5" class="vonny-email-box" style="padding-right:16px;text-align:center;background-color:#F5F5F5;color:#555555;">' +
              '<img src="' + escaparHtmlEmail(avatarSrc) + '" alt="SERAFIM" width="88" height="88" class="vonny-email-avatar" style="width:88px;height:88px;object-fit:cover;border-radius:50%;border:3px solid #E4287E;background-color:#FFFFFF;display:block;margin:0 auto 6px;">' +
              '<div class="vonny-email-accent" style="font-size:11px;font-weight:700;color:#E4287E;text-transform:uppercase;letter-spacing:0.6px;font-family:Roboto,Arial,sans-serif;">SERAFIM</div>' +
              '<div class="vonny-email-sub" style="font-size:10px;color:#555555;font-family:Roboto,Arial,sans-serif;">Será fim das perdas</div>' +
          '</td>'
        : '<td valign="top" width="116" align="center" bgcolor="#F5F5F5" class="vonny-email-box" style="padding-right:16px;text-align:center;background-color:#F5F5F5;color:#555555;">' +
              '<div class="vonny-email-pill" style="width:76px;height:76px;line-height:76px;border-radius:50%;background-color:#FFD2E9;color:#E4287E;font-weight:700;font-size:20px;margin:0 auto 6px;border:2px solid #E4287E;font-family:Roboto,Arial,sans-serif;">V</div>' +
              '<div class="vonny-email-accent" style="font-size:11px;font-weight:700;color:#E4287E;text-transform:uppercase;letter-spacing:0.6px;font-family:Roboto,Arial,sans-serif;">SERAFIM</div>' +
              '<div class="vonny-email-sub" style="font-size:10px;color:#555555;font-family:Roboto,Arial,sans-serif;">Será fim das perdas</div>' +
          '</td>';

    var html =
        '<div class="vonny-email-wrap" bgcolor="#FFFFFF" style="background-color:#FFFFFF;color:#555555;padding:20px 12px;font-family:Roboto,Arial,sans-serif;">' +
            '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#FFFFFF" class="vonny-email-card" style="max-width:620px;margin:0 auto;background-color:#FFFFFF;color:#555555;border:1px solid #FFD2E9;border-radius:12px;overflow:hidden;">' +
                '<tr>' +
                    '<td bgcolor="#E83B84" class="vonny-email-header" style="background-color:#E83B84;padding:18px 24px;color:#FFFFFF;">' +
                        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">' +
                            '<tr>' +
                                '<td valign="middle" style="color:#FFFFFF;">' +
                                    '<div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#FFFFFF;">VONNÝ COSMÉTICOS</div>' +
                                    '<div style="font-size:18px;font-weight:700;text-transform:uppercase;color:#FFFFFF;margin-top:4px;">BOAS-VINDAS AO SISTEMA</div>' +
                                '</td>' +
                                '<td valign="middle" align="right">' +
                                    '<span style="display:inline-block;background-color:#F34691;color:#FFFFFF;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;">CADASTRO ATIVO</span>' +
                                '</td>' +
                            '</tr>' +
                        '</table>' +
                    '</td>' +
                '</tr>' +
                '<tr>' +
                    '<td bgcolor="#FFFFFF" style="padding:24px;">' +
                        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#F5F5F5" style="background-color:#F5F5F5;border:1px solid #FFD2E9;border-radius:10px;margin-bottom:18px;">' +
                            '<tr>' +
                                '<td style="padding:16px;">' +
                                    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">' +
                                        '<tr>' +
                                            blocoAvatarHtml +
                                            '<td valign="top" style="font-family:Roboto,Arial,sans-serif;">' +
                                                '<div style="margin:0 0 8px 0;font-size:17px;font-weight:700;color:#E4287E;text-transform:uppercase;">OLÁ, ' + escaparHtmlEmail(nome.toUpperCase()) + '!</div>' +
                                                '<p style="margin:0 0 8px 0;font-size:13px;line-height:1.55;color:#555555;">' +
                                                    'Que alegria ter você com a gente! Seu acesso foi cadastrado no sistema de <strong>Controladoria / Prevenção de Perdas / Inventários</strong> da <strong>Vonný Cosméticos</strong>.' +
                                                '</p>' +
                                            '</td>' +
                                        '</tr>' +
                                    '</table>' +
                                '</td>' +
                            '</tr>' +
                        '</table>' +
                        '<div style="background-color:#F5F5F5;border:1px solid #FFD2E9;border-radius:10px;padding:16px;margin-bottom:16px;color:#555555;">' +
                            '<div style="font-size:12px;font-weight:700;color:#E4287E;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">DADOS DO SEU ACESSO</div>' +
                            '<div style="font-size:13px;line-height:1.75;">' +
                                '<div><strong>Nome:</strong> ' + escaparHtmlEmail(nome) + '</div>' +
                                '<div><strong>E-mail:</strong> ' + escaparHtmlEmail(email || '[preencher]') + '</div>' +
                                '<div><strong>Usuário (login):</strong> ' + escaparHtmlEmail(usuarioLogin || '[preencher]') + '</div>' +
                                '<div><strong>Cargo:</strong> ' + escaparHtmlEmail(cargo) + '</div>' +
                                '<div><strong>Departamento:</strong> ' + escaparHtmlEmail(departamento) + '</div>' +
                                (senhaTemp ? '<div><strong>Senha temporária:</strong> <span style="background-color:#FFD2E9;color:#E4287E;padding:1px 7px;border-radius:4px;font-weight:700;">' + escaparHtmlEmail(senhaTemp) + '</span></div>' : '') +
                                '<div><strong>Visões liberadas:</strong> ' + escaparHtmlEmail(visoesRotulos.join(', ') || 'Início') + '</div>' +
                            '</div>' +
                        '</div>' +
                    '</td>' +
                '</tr>' +
            '</table>' +
        '</div>';

    return {
        remetente: remetente,
        para: email,
        assunto: assunto,
        html: html,
        texto: 'VONNÝ COSMÉTICOS — BOAS-VINDAS\nOlá, ' + nome + '! Seu acesso foi cadastrado.'
    };
};

window.dispararEmailBoasVindasNovoUsuarioVonny = function(dadosUsuario) {
    var u = dadosUsuario || {};
    var emailDestino = String(u.email || '').trim();
    if (!emailDestino) return;
    var payloadEmail = window.montarEmailBoasVindasSerafimVonny(u);

    if (window._VN_BOAS_VINDAS_WEBHOOK_URL) {
        fetch(window._VN_BOAS_VINDAS_WEBHOOK_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payloadEmail)
        }).catch(function(err) { console.error(err); });
    }
};

window.reenviarEmailUsuarioVonny = function(idUsuario) {
    var usuarios = window.obterUsuariosVonny();
    var alvo = usuarios.find(function(u) { return u.id === idUsuario; });
    if (!alvo) return alert('Usuário não encontrado.');
    if (!alvo.email) return alert('Este usuário não possui e-mail cadastrado.');
    if (!confirm('Reenviar e-mail de boas-vindas para ' + alvo.email + '?')) return;

    window.dispararEmailBoasVindasNovoUsuarioVonny({
        nome: alvo.nome || alvo.usuario,
        email: alvo.email,
        usuario: alvo.usuario,
        cargo: alvo.cargo || '',
        departamento: alvo.departamento || '',
        senhaTemporaria: alvo.exigirTrocaSenha ? (alvo.senha || '') : '',
        visoes: Array.isArray(alvo.visoes) ? alvo.visoes : []
    });
    alert('E-mail reenviado com sucesso!');
};

window.normalizarContaUsuarioVonny = function(u) {
    var copia = Object.assign({}, u || {});
    copia.email = String(copia.email || '').trim();
    var senhaAtual = String(copia.senha || '');
    var hist = Array.isArray(copia.historicoSenhas) ? copia.historicoSenhas.slice() : [];
    if (senhaAtual && hist.indexOf(senhaAtual) === -1) {
        hist.unshift(senhaAtual);
    }
    copia.historicoSenhas = hist.slice(0, window._VN_LIMITE_HISTORICO_SENHAS);
    return copia;
};

window.registrarSenhaNoHistoricoVonny = function(conta, novaSenha) {
    var s = String(novaSenha || '');
    if (!s) return [];
    var atual = Array.isArray(conta && conta.historicoSenhas) ? conta.historicoSenhas.slice() : [];
    var semDuplicata = atual.filter(function(item) { return item !== s; });
    semDuplicata.unshift(s);
    return semDuplicata.slice(0, window._VN_LIMITE_HISTORICO_SENHAS);
};

window.estaNasUltimasTresSenhasVonny = function(conta, senhaCandidata) {
    var s = String(senhaCandidata || '');
    if (!s || !conta) return false;
    var hist = Array.isArray(conta.historicoSenhas) ? conta.historicoSenhas : [];
    if (hist.indexOf(s) !== -1) return true;
    return String(conta.senha || '') === s;
};

window.obterUsuariosVonny = function() {
    var senhaAdmin = window._VN_CREDENCIAIS.senha || '123';
    var padraoAdmin = [window.normalizarContaUsuarioVonny({
        id: 'usr_admin_padrao',
        nome: window._VN_CREDENCIAIS.nomeExibicao || 'Administrador Vonný',
        email: window._VN_CREDENCIAIS.email || 'admin@vonny.com.br',
        cargo: window._VN_CREDENCIAIS.cargo || 'Administrador',
        departamento: window._VN_CREDENCIAIS.departamento || 'Controladoria / Prevenção',
        usuario: window._VN_CREDENCIAIS.usuario || 'admin',
        senha: senhaAdmin,
        historicoSenhas: [senhaAdmin],
        status: 'ATIVO',
        exigirTrocaSenha: false,
        visoes: window._VN_TODAS_VISOES.slice()
    })];

    try {
        var raw = localStorage.getItem(window._VN_USUARIOS_KEY);
        if (!raw) {
            localStorage.setItem(window._VN_USUARIOS_KEY, JSON.stringify(padraoAdmin));
            return padraoAdmin;
        }
        var lista = JSON.parse(raw);
        if (!Array.isArray(lista) || lista.length === 0) {
            localStorage.setItem(window._VN_USUARIOS_KEY, JSON.stringify(padraoAdmin));
            return padraoAdmin;
        }
        return lista.map(window.normalizarContaUsuarioVonny);
    } catch (e) {
        return padraoAdmin;
    }
};

window.salvarUsuariosVonny = function(lista) {
    localStorage.setItem(window._VN_USUARIOS_KEY, JSON.stringify(lista));
};

window.obterSessaoAtualVonny = function() {
    try {
        var raw = sessionStorage.getItem(window._VN_SESSAO_KEY);
        if (!raw) return null;
        var s = JSON.parse(raw);
        return (s && s.autenticado === true) ? s : null;
    } catch (e) {
        return null;
    }
};

window.obterContaLogadaVonny = function() {
    var sessao = window.obterSessaoAtualVonny();
    if (!sessao) return null;
    var usuarios = window.obterUsuariosVonny();
    return usuarios.find(function(u) {
        return String(u.usuario || '').toLowerCase() === String(sessao.usuario || '').toLowerCase();
    }) || null;
};

window.estaAutenticadoVonny = function() {
    var conta = window.obterContaLogadaVonny();
    if (!conta) return false;
    return String(conta.status || 'ATIVO').toUpperCase() === 'ATIVO';
};

window.precisaTrocarSenhaVonny = function() {
    var conta = window.obterContaLogadaVonny();
    if (!conta) return false;
    return Boolean(conta.exigirTrocaSenha === true);
};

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
    var conta = (contaOuSenhaAtual && typeof contaOuSenhaAtual === 'object') ? contaOuSenhaAtual : null;
    var atual = conta ? String(conta.senha || '') : String(contaOuSenhaAtual || '');
    var repetidaNoHistorico = conta ? window.estaNasUltimasTresSenhasVonny(conta, s) : (s.length > 0 && s === atual);

    var checks = {
        tamanho: s.length >= 12,
        maiuscula: /[A-Z]/.test(s),
        minuscula: /[a-z]/.test(s),
        numero: /[0-9]/.test(s),
        especial: /[^A-Za-z0-9]/.test(s),
        diferente: s.length > 0 && !repetidaNoHistorico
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
    setRegra('vnRegraDiferente', res.diferente, 'Diferente das últimas 3 senhas utilizadas');
    return res;
};

function desenharCaptchaTextoCanvas(texto) {
    var canvas = document.getElementById('vnCaptchaTextoCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#F9FAFB';
    ctx.fillText(texto, 20, 28);
}

window.gerarDesafioCaptchaVonny = function(modoEscolhido) {
    var modo = modoEscolhido || 'texto';
    window._VN_CAPTCHA_ESTADO.modo = modo;
    window._VN_CAPTCHA_ESTADO.resolvido = false;
    if (modo === 'texto') {
        var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        var cod = '';
        for (var i = 0; i < 6; i++) cod += chars.charAt(Math.floor(Math.random() * chars.length));
        window._VN_CAPTCHA_ESTADO.codigoTexto = cod;
        desenharCaptchaTextoCanvas(cod);
    }
};

window.validarCaptchaInterativoVonny = function() {
    var inp = document.getElementById('vnCaptchaTextoInput');
    var digitado = inp ? String(inp.value || '').trim().toUpperCase() : '';
    var ok = digitado.length > 0 && digitado === window._VN_CAPTCHA_ESTADO.codigoTexto;
    window._VN_CAPTCHA_ESTADO.resolvido = ok;
    return ok;
};

window.atualizarInterfaceSessaoVonny = function() {
    var loginOverlay = document.getElementById('vnLoginOverlay');
    var trocaOverlay = document.getElementById('vnTrocaSenhaOverlay');
    var nomeSpan = document.getElementById('vnUsuarioLogadoNome');
    var autenticado = window.estaAutenticadoVonny();
    var precisaTrocar = autenticado && window.precisaTrocarSenhaVonny();
    var conta = window.obterContaLogadaVonny();

    if (loginOverlay) loginOverlay.style.display = autenticado ? 'none' : 'flex';
    if (trocaOverlay) trocaOverlay.style.display = precisaTrocar ? 'flex' : 'none';

    if (nomeSpan && autenticado && conta) {
        nomeSpan.textContent = (conta.nome || conta.usuario);
    }

    window._VN_TODAS_VISOES.forEach(function(chave) {
        var navEl = document.getElementById('nav-' + chave);
        if (navEl) {
            var podeVer = autenticado && !precisaTrocar && window.usuarioTemVisaoVonny(chave);
            navEl.style.display = podeVer ? '' : 'none';
        }
    });
};

window.realizarLoginVonny = function(event) {
    if (event) event.preventDefault();
    var usuario = (document.getElementById('vnLoginUsuario').value || '').trim().toLowerCase();
    var senha = document.getElementById('vnLoginSenha').value || '';
    var usuarios = window.obterUsuariosVonny();
    var encontrado = usuarios.find(function(u) { return u.usuario.toLowerCase() === usuario && u.senha === senha; });

    if (!encontrado) return alert('Usuário ou senha inválidos.');
    if (encontrado.status !== 'ATIVO') return alert('Usuário inativo.');

    sessionStorage.setItem(window._VN_SESSAO_KEY, JSON.stringify({ autenticado: true, usuario: encontrado.usuario }));
    window.atualizarInterfaceSessaoVonny();
    loadModule(window.obterPrimeiraVisaoLiberadaVonny() || 'inicio');
};

window.sairLoginVonny = function() {
    sessionStorage.removeItem(window._VN_SESSAO_KEY);
    window.atualizarInterfaceSessaoVonny();
};

function buscarHtmlComFallback(caminhos, idx) {
    idx = idx || 0;
    if (idx >= caminhos.length) return Promise.reject(new Error('Módulo não encontrado'));
    return fetch(caminhos[idx] + '?v=' + Date.now()).then(function(res) {
        if (!res.ok) return buscarHtmlComFallback(caminhos, idx + 1);
        return res.text();
    });
}

function loadModule(moduleName, event) {
    if (event) event.preventDefault();
    if (!window.estaAutenticadoVonny()) return window.atualizarInterfaceSessaoVonny();

    const caminhos = modulePaths[moduleName] || [`modules/${moduleName}.html`];
    buscarHtmlComFallback(caminhos)
        .then(html => {
            const container = document.getElementById('app-container');
            if (container) container.innerHTML = html;
            
            // Inicializa o Painel de Unidades se o módulo carregado for controladoria-unidades
            if (moduleName === 'controladoria-unidades' && typeof window.initControladoriaLojasVonny === 'function') {
                window.initControladoriaLojasVonny();
            }
        })
        .catch(err => {
            console.error(err);
            document.getElementById('app-container').innerHTML = '<div style="padding:20px;">Módulo em desenvolvimento.</div>';
        });
}

function abrirAgendaControladoria() { loadModule('controladoria-agenda'); }
function abrirPainelLojas() { loadModule('controladoria-unidades'); }

window.onload = function() {
    window.obterUsuariosVonny();
    window.atualizarInterfaceSessaoVonny();
    if (window.estaAutenticadoVonny()) {
        loadModule(window.obterPrimeiraVisaoLiberadaVonny() || 'inicio');
    }
};


/* ==================== MÓDULO CONTROLADORIA — UNIDADES (AS 37 LOJAS) ==================== */

window.initControladoriaLojasVonny = function() {
    var W = window;

    W.dadosOficiaisPlanilha = [
        { nLoja: "B001", local: "ARICANDUVA", numero: "01", inauguracao: "30/10/2019", reinauguracao: "", dataEncerramento: "", loja: "B001-ARICANDUVA", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "03490-000", regiao: "SUDESTE", referencia: "VILA CALIFÓRNIA" },
        { nLoja: "B002", local: "SÃO JOSÉ DOS CAMPOS", numero: "02", inauguracao: "30/07/2020", reinauguracao: "", dataEncerramento: "", loja: "B002-SÃO JOSÉ DOS CAMPOS", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "12237-823", regiao: "SUDESTE", referencia: "PALMEIRAS DE SÃO JOSÉ" },
        { nLoja: "B003", local: "OSASCO", numero: "03", inauguracao: "01/09/2021", reinauguracao: "", dataEncerramento: "01/03/2025", loja: "B003-OSASCO", status: "ENCERRADA", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "06013-003", regiao: "SUDESTE", referencia: "CENTRO" },
        { nLoja: "B004E", local: "SANTO AMARO", numero: "4E", inauguracao: "28/09/2021", reinauguracao: "", dataEncerramento: "17/04/2023", loja: "B004E-SANTO AMARO", status: "ENCERRADA", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "SANTO AMARO" },
        { nLoja: "B004", local: "RAGUEB CHOHFI", numero: "04", inauguracao: "12/07/2023", reinauguracao: "", dataEncerramento: "30/04/2024", loja: "B004-RAGUEB CHOHFI", status: "ENCERRADA", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "PARQUE BOA ESPERANÇA" },
        { nLoja: "B005E", local: "GUARULHOS", numero: "5E", inauguracao: "20/10/2021", reinauguracao: "02/05/2023", dataEncerramento: "05/08/2023", loja: "B005E-GUARULHOS", status: "ENCERRADA", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "", regiao: "SUDESTE", referencia: "CENTRO" },
        { nLoja: "B006", local: "SÃO BERNARDO DO CAMPO", numero: "06", inauguracao: "30/11/2021", reinauguracao: "", dataEncerramento: "", loja: "B006-SÃO BERNARDO DO CAMPO", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "09710-000", regiao: "SUDESTE", referencia: "CENTRO" },
        { nLoja: "B007", local: "PINHEIROS", numero: "07", inauguracao: "02/05/2022", reinauguracao: "", dataEncerramento: "", loja: "B007-PINHEIROS", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "05405-250", regiao: "SUDESTE", referencia: "PINHEIROS" },
        { nLoja: "B008", local: "CARAPICUÍBA", numero: "08", inauguracao: "16/02/2022", reinauguracao: "", dataEncerramento: "", loja: "B008-CARAPICUÍBA", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "06311-000", regiao: "SUDESTE", referencia: "CENTRO" },
        { nLoja: "B009", local: "TATUAPÉ", numero: "09", inauguracao: "23/03/2022", reinauguracao: "", dataEncerramento: "", loja: "B009-TATUAPÉ", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "03307-005", regiao: "SUDESTE", referencia: "TATUAPÉ" },
        { nLoja: "B010", local: "BRÁS", numero: "10", inauguracao: "25/10/2022", reinauguracao: "", dataEncerramento: "", loja: "B010-BRÁS", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "03001-000", regiao: "SUDESTE", referencia: "BRAS" },
        { nLoja: "B011", local: "SÃO MIGUEL", numero: "11", inauguracao: "22/11/2022", reinauguracao: "", dataEncerramento: "", loja: "B011-SÃO MIGUEL", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "08010-090", regiao: "SUDESTE", referencia: "SAO MIGUEL PAULISTA" },
        { nLoja: "B012", local: "BRÁS II", numero: "12", inauguracao: "25/04/2023", reinauguracao: "", dataEncerramento: "", loja: "B012-BRÁS II", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "03012-020", regiao: "SUDESTE", referencia: "BRAS" },
        { nLoja: "B013", local: "FLORIANOPOLIS", numero: "13", inauguracao: "21/11/2023", reinauguracao: "", dataEncerramento: "", loja: "B013-FLORIANOPOLIS", status: "ATIVO", nRegional: "1", estado: "SANTA CATARINA", estado2: "SC", cep: "88010-010", regiao: "SUL", referencia: "CENTRO" },
        { nLoja: "B014", local: "BLUMENAU", numero: "14", inauguracao: "23/11/2023", reinauguracao: "", dataEncerramento: "01/03/2025", loja: "B014-BLUMENAU", status: "ENCERRADA", nRegional: "1", estado: "SANTA CATARINA", estado2: "SC", cep: "89010-003", regiao: "SUL", referencia: "CENTRO" },
        { nLoja: "B015", local: "PORTO ALEGRE", numero: "15", inauguracao: "30/11/2023", reinauguracao: "", dataEncerramento: "", loja: "B015-PORTO ALEGRE", status: "ATIVO", nRegional: "1", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-011", regiao: "SUL", referencia: "CENTRO HISTORICO" },
        { nLoja: "B016", local: "BALNEÁRIO CAMBORIÚ", numero: "16", inauguracao: "03/01/2024", reinauguracao: "", dataEncerramento: "", loja: "B016-BALNEÁRIO CAMBORIÚ", status: "ATIVO", nRegional: "1", estado: "SANTA CATARINA", estado2: "SC", cep: "88330-053", regiao: "SUL", referencia: "CENTRO" },
        { nLoja: "B017", local: "SAO LEOPOLDO", numero: "17", inauguracao: "12/03/2024", reinauguracao: "", dataEncerramento: "", loja: "B017-SAO LEOPOLDO", status: "ATIVO", nRegional: "1", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "93020-190", regiao: "SUL", referencia: "CENTRO" },
        { nLoja: "B018", local: "SÃO BERNARDO DO CAMPO 2", numero: "18", inauguracao: "03/09/2024", reinauguracao: "", dataEncerramento: "", loja: "B018-SÃO BERNARDO DO CAMPO 2", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "09710-012", regiao: "SUDESTE", referencia: "CENTRO" },
        { nLoja: "B019", local: "GOIANIA", numero: "19", inauguracao: "03/12/2024", reinauguracao: "", dataEncerramento: "", loja: "B019-GOIANIA", status: "ATIVO", nRegional: "1", estado: "GOIAS", estado2: "GO", cep: "74505-010", regiao: "CENTRO-OESTE", referencia: "SET CAMPINAS" },
        { nLoja: "B020", local: "PORTO ALEGRE 2", numero: "20", inauguracao: "03/12/2024", reinauguracao: "", dataEncerramento: "", loja: "B020-PORTO ALEGRE 2", status: "ATIVO", nRegional: "1", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-002", regiao: "SUL", referencia: "CENTRO HISTORICO" },
        { nLoja: "B021", local: "PORTO ALEGRE 3", numero: "21", inauguracao: "25/03/2025", reinauguracao: "", dataEncerramento: "", loja: "B021-PORTO ALEGRE 3", status: "ATIVO", nRegional: "1", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90020-015", regiao: "SUL", referencia: "CENTRO HISTORICO" },
        { nLoja: "B022", local: "CURITIBA", numero: "22", inauguracao: "04/02/2025", reinauguracao: "", dataEncerramento: "", loja: "B022-CURITIBA", status: "ATIVO", nRegional: "1", estado: "PARANÁ", estado2: "PR", cep: "80020-080", regiao: "SUL", referencia: "CENTRO" },
        { nLoja: "B023", local: "PORTO ALEGRE 4", numero: "23", inauguracao: "22/07/2025", reinauguracao: "", dataEncerramento: "", loja: "B023-PORTO ALEGRE 4", status: "ATIVO", nRegional: "1", estado: "RIO GRANDE DO SUL", estado2: "RS", cep: "90030-001", regiao: "SUL", referencia: "CENTRO HISTORICO" },
        { nLoja: "B024", local: "FORTALEZA", numero: "24", inauguracao: "08/10/2025", reinauguracao: "", dataEncerramento: "", loja: "B024-FORTALEZA", status: "ATIVO", nRegional: "1", estado: "CEARÁ", estado2: "CE", cep: "60176-065", regiao: "NORDESTE", referencia: "PAPICU" },
        { nLoja: "B025", local: "SALVADOR", numero: "25", inauguracao: "04/03/2026", reinauguracao: "", dataEncerramento: "", loja: "B025-SALVADOR", status: "ATIVO", nRegional: "1", estado: "BAHIA", estado2: "BA", cep: "41820-021", regiao: "NORDESTE", referencia: "CAMINHO DAS ARVORES" },
        { nLoja: "B026", local: "SALVADOR 2", numero: "26", inauguracao: "16/12/2025", reinauguracao: "", dataEncerramento: "", loja: "B026-SALVADOR 2", status: "ATIVO", nRegional: "1", estado: "BAHIA", estado2: "BA", cep: "41505-220", regiao: "NORDESTE", referencia: "CASSANGE" },
        { nLoja: "B027", local: "OLINDA", numero: "27", inauguracao: "28/04/2026", reinauguracao: "", dataEncerramento: "", loja: "B027-OLINDA", status: "ATIVO", nRegional: "1", estado: "PERNAMBUCO", estado2: "PE", cep: "53130-645", regiao: "NORDESTE", referencia: "CASA CAIADA" },
        { nLoja: "B028", local: "MARINGA", numero: "28", inauguracao: "28/10/2025", reinauguracao: "", dataEncerramento: "", loja: "B028-MARINGA", status: "ATIVO", nRegional: "1", estado: "PARANÁ", estado2: "PR", cep: "87013-120", regiao: "SUL", referencia: "ZONA 01" },
        { nLoja: "B029", local: "NATAL", numero: "29", inauguracao: "05/05/2026", reinauguracao: "", dataEncerramento: "", loja: "B029-NATAL", status: "ATIVO", nRegional: "1", estado: "RIO GRANDE DO NORTE", estado2: "RN", cep: "59015-900", regiao: "NORDESTE", referencia: "TIROL" },
        { nLoja: "B030", local: "AV PAULISTA", numero: "30", inauguracao: "18/06/2026", reinauguracao: "", dataEncerramento: "", loja: "B030-AV PAULISTA", status: "ATIVO", nRegional: "2", estado: "SÃO PAULO", estado2: "SP", cep: "01311-200", regiao: "SUDESTE", referencia: "AV. PAULISTA" },
        { nLoja: "B031", local: "FORTALEZA 2", numero: "31", inauguracao: "11/06/2026", reinauguracao: "", dataEncerramento: "", loja: "B031-FORTALEZA 2", status: "ATIVO", nRegional: "1", estado: "CEARÁ", estado2: "CE", cep: "60025-100", regiao: "NORDESTE", referencia: "CENTRO" },
        { nLoja: "B032", local: "SALVADOR 3", numero: "32", inauguracao: "25/09/2026", reinauguracao: "", dataEncerramento: "", loja: "B032-SALVADOR 3", status: "ATIVO", nRegional: "1", estado: "BAHIA", estado2: "BA", cep: "40140-400", regiao: "NORDESTE", referencia: "SHOPPING BARRA" },
        { nLoja: "B033", local: "RECIFE", numero: "33", inauguracao: "01/01/2030", reinauguracao: "", dataEncerramento: "", loja: "B033-RECIFE", status: "A INAUGURAR", nRegional: "1", estado: "RECIFE", estado2: "PE", cep: "50110-000", regiao: "NORDESTE", referencia: "SHOPPING TACARUNA" },
        { nLoja: "B034", local: "SALVADOR 4", numero: "34", inauguracao: "15/10/2026", reinauguracao: "", dataEncerramento: "", loja: "B034-SALVADOR 4", status: "ATIVO", nRegional: "1", estado: "BAHIA", estado2: "BA", cep: "40285-600", regiao: "NORDESTE", referencia: "BONOCÔ" },
        { nLoja: "B035", local: "FORTALEZA 3", numero: "35", inauguracao: "29/10/2026", reinauguracao: "", dataEncerramento: "", loja: "B035-FORTALEZA 3", status: "ATIVO", nRegional: "1", estado: "CEARÁ", estado2: "CE", cep: "60355-512", regiao: "NORDESTE", referencia: "RIO MAR KENNEDY" },
        { nLoja: "B036", local: "FORTALEZA 4", numero: "36", inauguracao: "11/11/2026", reinauguracao: "", dataEncerramento: "", loja: "B036-FORTALEZA 4", status: "ATIVO", nRegional: "1", estado: "CEARÁ", estado2: "CE", cep: "60020-030", regiao: "NORDESTE", referencia: "CENTRO II" },
        { nLoja: "B037", local: "FORTALEZA 5", numero: "37", inauguracao: "01/01/2030", reinauguracao: "", dataEncerramento: "", loja: "B037-FORTALEZA 5", status: "A INAUGURAR", nRegional: "1", estado: "CEARÁ", estado2: "CE", cep: "60740-020", regiao: "NORDESTE", referencia: "PARANGABA" }
    ];

    W.renderizarTabelaOficial = function(lista) {
        var tbody = document.getElementById('vnCorpoTabelaOficial');
        var contador = document.getElementById('vnContador');
        var kpiFiltrado = document.getElementById('kpiTotalFiltrado');
        var kpiAtivas = document.getElementById('kpiAtivas');
        var kpiEncerradas = document.getElementById('kpiEncerradas');
        var kpiAInaugurar = document.getElementById('kpiAInaugurar');

        if (!tbody) return;

        if (contador) contador.textContent = lista.length;
        if (kpiFiltrado) kpiFiltrado.textContent = lista.length;

        var ativas = 0, encerradas = 0, aInaugurar = 0;
        lista.forEach(function(l) {
            var st = String(l.status || '').toUpperCase();
            if (st === 'ATIVO') ativas++;
            else if (st === 'ENCERRADA') encerradas++;
            else if (st === 'A INAUGURAR') aInaugurar++;
        });

        if (kpiAtivas) kpiAtivas.textContent = ativas;
        if (kpiEncerradas) kpiEncerradas.textContent = encerradas;
        if (kpiAInaugurar) kpiAInaugurar.textContent = aInaugurar;

        if (!lista.length) {
            tbody.innerHTML = '<tr><td colspan="14" style="padding:16px;text-align:center;opacity:0.7;">Nenhuma unidade encontrada nos filtros.</td></tr>';
            return;
        }

        tbody.innerHTML = lista.map(function(l) {
            var st = String(l.status || '').toUpperCase();
            var stCls = st === 'ATIVO' ? 'ok' : (st === 'ENCERRADA' ? 'enc' : 'ina');
            
            var reInaugHtml = l.reinauguracao ? '<span class="vb ok" style="padding:2px 6px;">' + l.reinauguracao + '</span>' : '—';
            var encHtml = l.dataEncerramento ? '<span class="vb enc" style="padding:2px 6px;">' + l.dataEncerramento + '</span>' : '—';
            var inaHtml = l.inauguracao === '01/01/2030' ? '<span class="vb ina" style="padding:2px 6px;">' + l.inauguracao + '</span>' : l.inauguracao;

            return '<tr>' +
                '<td class="cod">' + (l.nLoja || '') + '</td>' +
                '<td class="nome">' + (l.local || '') + '</td>' +
                '<td class="dim">' + (l.numero || '') + '</td>' +
                '<td class="dim">' + inaHtml + '</td>' +
                '<td class="dim">' + reInaugHtml + '</td>' +
                '<td class="dim">' + encHtml + '</td>' +
                '<td style="font-weight:500;">' + (l.loja || '') + '</td>' +
                '<td><span class="vb ' + stCls + '">' + (l.status || '') + '</span></td>' +
                '<td class="dim" style="text-align:center;">' + (l.nRegional || '') + '</td>' +
                '<td class="dim">' + (l.estado || '') + '</td>' +
                '<td class="uf">' + (l.estado2 || '') + '</td>' +
                '<td class="dim">' + (l.cep || '—') + '</td>' +
                '<td class="dim">' + (l.regiao || '') + '</td>' +
                '<td class="dim">' + (l.referencia || '') + '</td>' +
            '</tr>';
        }).join('');
    };

    W.filtrarLojasVonnyCustom = function() {
        var busca = (document.getElementById('filtroBusca').value || '').toLowerCase();
        var status = document.getElementById('filtroStatus').value;
        var regional = document.getElementById('filtroRegional').value;
        var estado = document.getElementById('filtroEstado').value;
        var regiao = document.getElementById('filtroRegiao').value;

        var filtradas = W.dadosOficiaisPlanilha.filter(function(l) {
            var matchBusca = !busca || 
                (l.nLoja && l.nLoja.toLowerCase().indexOf(busca) !== -1) ||
                (l.local && l.local.toLowerCase().indexOf(busca) !== -1) ||
                (l.loja && l.loja.toLowerCase().indexOf(busca) !== -1) ||
                (l.cep && l.cep.toLowerCase().indexOf(busca) !== -1) ||
                (l.referencia && l.referencia.toLowerCase().indexOf(busca) !== -1);

            var matchStatus = !status || l.status === status;
            var matchRegional = !regional || l.nRegional === regional;
            var matchEstado = !estado || l.estado === estado;
            var matchRegiao = !regiao || l.regiao === regiao;

            return matchBusca && matchStatus && matchRegional && matchEstado && matchRegiao;
        });

        W.renderizarTabelaOficial(filtradas);
    };

    W.limparFiltrosLojasVonnyCustom = function() {
        document.getElementById('filtroBusca').value = '';
        document.getElementById('filtroStatus').value = '';
        document.getElementById('filtroRegional').value = '';
        document.getElementById('filtroEstado').value = '';
        document.getElementById('filtroRegiao').value = '';
        W.renderizarTabelaOficial(W.dadosOficiaisPlanilha);
    };

    W.renderizarTabelaOficial(W.dadosOficiaisPlanilha);
};
