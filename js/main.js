// #region 1. CONFIGURAÇÃO DE AMBIENTE, CONSTANTES E TEMA
const _VN_CFG = window._VN_ENV || {
    ambiente: 'PRODUCAO',
    sufixoChave: '',
    webhookUrl: '',
    nomeArquivoBackup: 'backup_vonny_producao_'
};

window._VN_LOJAS_CUSTOM_KEY = 'vonny_controladoria_lojas_custom' + _VN_CFG.sufixoChave + '_v1';
window._VN_HISTORICO_KEY = 'vonny_controladoria_historico' + _VN_CFG.sufixoChave + '_v1';
window._VN_PONTOS_KEY = 'vonny_controladoria_pontos_salvamento' + _VN_CFG.sufixoChave + '_v1';
window._VN_USUARIOS_KEY = 'vonny_controladoria_usuarios' + _VN_CFG.sufixoChave + '_v1';
window._VN_SESSAO_KEY = 'vonny_controladoria_sessao_atual' + _VN_CFG.sufixoChave + '_v1';

const modulePaths = {
    'controladoria': ['modules/Controladoria/controladoria.html', 'modules/controladoria.html'],
    'controladoria-agenda': ['modules/Controladoria/controladoria-agenda.html', 'modules/controladoria-agenda.html'],
    'controladoria-unidades': ['modules/Controladoria/controladoria-unidades.html', 'modules/controladoria-unidades.html'],
    'recebimento': ['modules/Recebimento/recebimento.html', 'modules/recebimento.html'],
    'financeiro': ['modules/Financeiro/financeiro.html', 'modules/financeiro.html'],
    'administrativo': ['modules/Administrativo/administrativo.html', 'modules/administrativo.html']
};

const titles = {
    'inicio': 'Intranet Corporativa & Hub de Ferramentas',
    'controladoria': 'Controladoria & Prevenção de Perdas',
    'controladoria-agenda': 'Agenda Oficial de Inventários - 2026',
    'controladoria-unidades': 'Unidades & Lojas - Controladoria',
    'recebimento': 'Setor de Recebimento de Mercadorias',
    'financeiro': 'Planilhas Financeiras & Orçamento',
    'historico': 'Histórico de Acessos e Alterações',
    'administrativo': 'Configurações & Administrativo'
};

window._VN_ROTULOS_VISAO = {
    'inicio': 'Início',
    'controladoria': 'Controladoria',
    'recebimento': 'Recebimento',
    'financeiro': 'Financeiro',
    'historico': 'Histórico',
    'administrativo': 'Administrativo'
};

window._VN_CODIGOS_VERIFICACAO = window._VN_CODIGOS_VERIFICACAO || {};
window._VN_DESAFIO_CAPTCHA = window._VN_DESAFIO_CAPTCHA || { a: 0, b: 0, soma: 0 };
window._VN_MASCARA_SENHA_ATIVA = '••••••••••••';
window._VN_SENHA_EDITADA_NO_FORM = false;
window._VN_SENHAS_TEMP_REVELADAS_TABELA = window._VN_SENHAS_TEMP_REVELADAS_TABELA || {};

function escaparHtmlEmail(texto) {
    return String(texto == null ? '' : texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function escaparAtributoJs(texto) {
    return JSON.stringify(String(texto == null ? '' : texto)).replace(/"/g, '&quot;');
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
// #endregion
// #region 2. ENVIO DE E-MAILS (BOAS-VINDAS E CÓDIGO DE VERIFICAÇÃO)
function enviarEmailViaWebhookVonny(payload) {
    var url = (_VN_CFG.webhookUrl || '').trim();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(url)) {
        return Promise.resolve({ ok: false, motivo: 'SEM_URL' });
    }
    return fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
    })
    .then(function() { return { ok: true }; })
    .catch(function(err) {
        console.warn('Erro ao acionar envio de e-mail:', err);
        return { ok: false, motivo: 'ERRO_REDE' };
    });
}

window.dispararEmailBoasVindasNovoUsuarioVonny = function(dados) {
    if (!dados || !dados.email) return;
    var linkSistema = window.location.origin + window.location.pathname;
    var visoesNomes = Array.isArray(dados.visoes)
        ? dados.visoes.map(function(v) { return window._VN_ROTULOS_VISAO[v] || v; }).join(', ')
        : 'Início';

    var assunto = 'Acesso Liberado - Intranet Vonný Cosméticos (' + _VN_CFG.ambiente + ')';
    var corpoTexto =
        'Olá, ' + dados.nome + '!\n\n' +
        'Seu acesso à Intranet Corporativa da Vonný Cosméticos (' + _VN_CFG.ambiente + ') foi criado.\n\n' +
        'Link de acesso: ' + linkSistema + '\n' +
        'Usuário: ' + dados.usuario + '\n' +
        (dados.senhaTemporaria ? 'Senha temporária (troca obrigatória no 1º acesso): ' + dados.senhaTemporaria + '\n' : '') +
        'Cargo / Departamento: ' + (dados.cargo || '—') + ' / ' + (dados.departamento || '—') + '\n' +
        'Módulos liberados: ' + visoesNomes + '\n\n' +
        'Atenciosamente,\nControladoria / Prevenção de Perdas - Vonný Cosméticos';

    var corpoHtml =
        '<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">' +
            '<h2 style="color:#E83B84;margin:0 0 12px;">Bem-vindo(a) à Intranet Vonný Cosméticos</h2>' +
            '<p style="font-size:14px;color:#333;">Olá, <strong>' + escaparHtmlEmail(dados.nome) + '</strong>! Seu acesso foi cadastrado no ambiente <strong>' + escaparHtmlEmail(_VN_CFG.ambiente) + '</strong>.</p>' +
            '<div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:14px;margin:16px 0;font-size:13px;color:#111;">' +
                '<div><strong>Link:</strong> <a href="' + escaparHtmlEmail(linkSistema) + '">' + escaparHtmlEmail(linkSistema) + '</a></div>' +
                '<div style="margin-top:6px;"><strong>Usuário:</strong> ' + escaparHtmlEmail(dados.usuario) + '</div>' +
                (dados.senhaTemporaria ? '<div style="margin-top:6px;"><strong>Senha temporária:</strong> <code>' + escaparHtmlEmail(dados.senhaTemporaria) + '</code> (troca obrigatória no 1º acesso)</div>' : '') +
                '<div style="margin-top:6px;"><strong>Módulos liberados:</strong> ' + escaparHtmlEmail(visoesNomes) + '</div>' +
            '</div>' +
            '<p style="font-size:12px;color:#6b7280;">Mensagem automática enviada pela Intranet Vonný Cosméticos.</p>' +
        '</div>';

    enviarEmailViaWebhookVonny({
        acao: 'ENVIAR_EMAIL',
        destinatario: dados.email,
        assunto: assunto,
        corpoTexto: corpoTexto,
        corpoHtml: corpoHtml
    });
};

window.reenviarEmailUsuarioVonny = function(idUsuario) {
    var usuarios = window.obterUsuariosVonny();
    var alvo = usuarios.find(function(u) { return u.id === idUsuario; });
    if (!alvo) return;
    if (!alvo.email) {
        alert('Este usuário não possui e-mail cadastrado. Clique em Editar e informe o e-mail primeiro.');
        return;
    }
    window.dispararEmailBoasVindasNovoUsuarioVonny({
        nome: alvo.nome,
        email: alvo.email,
        usuario: alvo.usuario,
        cargo: alvo.cargo,
        departamento: alvo.departamento,
        senhaTemporaria: alvo.exigirTrocaSenha ? alvo.senha : '',
        visoes: alvo.visoes
    });
    window.registrarHistoricoVonny('ACESSO', 'Reenviou e-mail de acesso para "' + alvo.usuario + '" (' + alvo.email + ').', 'USUARIOS');
    alert('Solicitação de envio de e-mail disparada para ' + alvo.email + '!');
};
// #endregion

// #region 3. AUTENTICAÇÃO, SESSÃO, AUTO-LOGIN HOMOLOGAÇÃO E TROCA DE SENHA
window.normalizarContaUsuarioVonny = function(u) {
    var historico = Array.isArray(u && u.historicoSenhas)
        ? u.historicoSenhas.map(function(s) { return String(s || ''); }).filter(Boolean)
        : [];
    var senhaAtual = String((u && u.senha) || '');
    if (senhaAtual && historico[0] !== senhaAtual) {
        historico.unshift(senhaAtual);
    }
    historico = historico.slice(0, 3);

    return {
        id: (u && u.id) || ('usr_' + Date.now()),
        nome: (u && u.nome) || 'Usuário',
        email: (u && u.email) || '',
        cargo: (u && u.cargo) || '',
        departamento: (u && u.departamento) || '',
        usuario: (u && u.usuario) || '',
        senha: senhaAtual,
        historicoSenhas: historico,
        status: String((u && u.status) || 'ATIVO').toUpperCase(),
        exigirTrocaSenha: Boolean(u && u.exigirTrocaSenha),
        visoes: Array.isArray(u && u.visoes) && u.visoes.length ? u.visoes : ['inicio']
    };
};

window.obterUsuariosVonny = function() {
    var padrao = [{
        id: 'usr_admin_padrao',
        nome: 'Administrador Geral',
        email: 'controladoria@vonny.com.br',
        cargo: 'Administrador',
        departamento: 'Controladoria',
        usuario: 'admin',
        senha: '123',
        historicoSenhas: ['123'],
        status: 'ATIVO',
        exigirTrocaSenha: false,
        visoes: ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo']
    }];

    try {
        var raw = localStorage.getItem(window._VN_USUARIOS_KEY);
        if (raw) {
            var parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed.map(window.normalizarContaUsuarioVonny);
            }
        }
    } catch (e) {}

    if (typeof window._VN_SET_ITEM_SILENCIOSO === 'function') {
        window._VN_SET_ITEM_SILENCIOSO(window._VN_USUARIOS_KEY, JSON.stringify(padrao));
    } else {
        localStorage.setItem(window._VN_USUARIOS_KEY, JSON.stringify(padrao));
    }
    return padrao;
};

window.salvarUsuariosVonny = function(lista) {
    var normalizada = (Array.isArray(lista) ? lista : []).map(window.normalizarContaUsuarioVonny);
    localStorage.setItem(window._VN_USUARIOS_KEY, JSON.stringify(normalizada));
};

window.obterSessaoAtualVonny = function() {
    try {
        var raw = sessionStorage.getItem(window._VN_SESSAO_KEY);
        if (!raw) return null;
        var s = JSON.parse(raw);
        if (!s || !s.usuario) return null;

        var usuarios = window.obterUsuariosVonny();
        var contaAtual = usuarios.find(function(u) {
            return String(u.usuario || '').trim().toLowerCase() === String(s.usuario || '').trim().toLowerCase();
        });
        if (!contaAtual || String(contaAtual.status || 'ATIVO').toUpperCase() !== 'ATIVO') {
            sessionStorage.removeItem(window._VN_SESSAO_KEY);
            return null;
        }
        return contaAtual;
    } catch (e) {
        return null;
    }
};

window.estaAutenticadoVonny = function() {
    return window.obterSessaoAtualVonny() !== null;
};

window.precisaTrocarSenhaVonny = function() {
    var conta = window.obterSessaoAtualVonny();
    return Boolean(conta && conta.exigirTrocaSenha);
};

window.usuarioTemVisaoVonny = function(moduleName) {
    var conta = window.obterSessaoAtualVonny();
    if (!conta) return false;
    var chave = String(moduleName || '').startsWith('controladoria') ? 'controladoria' : String(moduleName || '');
    return Array.isArray(conta.visoes) && conta.visoes.indexOf(chave) !== -1;
};

window.obterPrimeiraVisaoLiberadaVonny = function() {
    var conta = window.obterSessaoAtualVonny();
    if (!conta || !Array.isArray(conta.visoes) || !conta.visoes.length) return null;
    var ordem = ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo'];
    for (var i = 0; i < ordem.length; i++) {
        if (conta.visoes.indexOf(ordem[i]) !== -1) return ordem[i];
    }
    return conta.visoes[0];
};

window.configurarBotaoAutoLoginHomologVonny = function() {
    var btnAuto = document.getElementById('vnBtnAutoLoginHomolog');
    if (!btnAuto) return;
    if (_VN_CFG.ambiente === 'HOMOLOGACAO') {
        btnAuto.style.display = 'flex';
    } else {
        btnAuto.style.display = 'none';
    }
};

window.entrarAutomaticoAdminHomologVonny = function() {
    if (_VN_CFG.ambiente !== 'HOMOLOGACAO') return;

    var usuarios = window.obterUsuariosVonny();
    var contaAdmin = usuarios.find(function(u) {
        return String(u.usuario || '').trim().toLowerCase() === 'admin' && String(u.status || 'ATIVO').toUpperCase() === 'ATIVO';
    }) || usuarios.find(function(u) {
        return Array.isArray(u.visoes) && u.visoes.indexOf('administrativo') !== -1 && String(u.status || 'ATIVO').toUpperCase() === 'ATIVO';
    });

    if (!contaAdmin) {
        alert('Nenhuma conta administrativa ativa encontrada na Homologação.');
        return;
    }

    var campoUsuario = document.getElementById('vnLoginUsuario');
    var campoSenha = document.getElementById('vnLoginSenha');
    if (campoUsuario) campoUsuario.value = contaAdmin.usuario;
    if (campoSenha) campoSenha.value = contaAdmin.senha;

    sessionStorage.setItem(window._VN_SESSAO_KEY, JSON.stringify({
        id: contaAdmin.id,
        usuario: contaAdmin.usuario,
        nome: contaAdmin.nome
    }));

    window.atualizarInterfaceSessaoVonny();
    window.registrarHistoricoVonny('ACESSO', 'Login rápido automático de homologação como "' + contaAdmin.usuario + '".', 'LOGIN');

    if (contaAdmin.exigirTrocaSenha) {
        window.validarIndicadoresSenhaVonny();
        return;
    }

    var primeira = window.obterPrimeiraVisaoLiberadaVonny();
    if (primeira) {
        loadModule(primeira);
    }
};

window.atualizarInterfaceSessaoVonny = function() {
    window.configurarBotaoAutoLoginHomologVonny();

    var overlay = document.getElementById('vnLoginOverlay');
    var overlayTroca = document.getElementById('vnTrocaSenhaOverlay');
    var badgeNome = document.getElementById('vnUsuarioLogadoNome');
    var conta = window.obterSessaoAtualVonny();

    if (!conta) {
        if (overlay) overlay.style.display = 'flex';
        if (overlayTroca) overlayTroca.style.display = 'none';
        if (badgeNome) badgeNome.textContent = _VN_CFG.ambiente === 'HOMOLOGACAO' ? 'Equipe Vonný [HOMOLOG]' : 'Equipe Vonný';
        return;
    }

    if (overlay) overlay.style.display = 'none';

    if (badgeNome) {
        var extra = conta.cargo ? ' • ' + conta.cargo : '';
        badgeNome.textContent = conta.nome + ' (' + conta.usuario + extra + ')';
    }

    if (conta.exigirTrocaSenha) {
        if (overlayTroca) {
            overlayTroca.style.display = 'flex';
            var sub = document.getElementById('vnTrocaSenhaSubtitulo');
            if (sub) {
                sub.textContent = 'Olá, ' + conta.nome + '! Por segurança, crie uma nova senha forte antes de acessar a intranet.';
            }
        }
    } else if (overlayTroca) {
        overlayTroca.style.display = 'none';
    }

    var navIds = ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo'];
    navIds.forEach(function(mod) {
        var el = document.getElementById('nav-' + mod);
        if (!el) return;
        var li = el.closest('li') || el;
        var permitido = Array.isArray(conta.visoes) && conta.visoes.indexOf(mod) !== -1;
        li.style.display = permitido ? '' : 'none';
    });
};

window.realizarLoginVonny = function(event) {
    if (event) event.preventDefault();
    var campoUsuario = document.getElementById('vnLoginUsuario');
    var campoSenha = document.getElementById('vnLoginSenha');
    var erroBox = document.getElementById('vnLoginErro');

    var usr = ((campoUsuario && campoUsuario.value) || '').trim();
    var pwd = (campoSenha && campoSenha.value) || '';

    var usuarios = window.obterUsuariosVonny();
    var encontrado = usuarios.find(function(u) {
        return String(u.usuario || '').trim().toLowerCase() === usr.toLowerCase() && String(u.senha || '') === pwd;
    });

    if (!encontrado) {
        if (erroBox) {
            erroBox.textContent = 'Usuário ou senha inválidos.';
            erroBox.style.display = 'block';
        }
        return;
    }

    if (String(encontrado.status || 'ATIVO').toUpperCase() !== 'ATIVO') {
        if (erroBox) {
            erroBox.textContent = 'Este usuário está INATIVO. Procure o Administrador.';
            erroBox.style.display = 'block';
        }
        return;
    }

    if (erroBox) {
        erroBox.style.display = 'none';
        erroBox.textContent = '';
    }

    sessionStorage.setItem(window._VN_SESSAO_KEY, JSON.stringify({
        id: encontrado.id,
        usuario: encontrado.usuario,
        nome: encontrado.nome
    }));

    window.atualizarInterfaceSessaoVonny();
    window.registrarHistoricoVonny('ACESSO', 'Login realizado pelo usuário "' + encontrado.usuario + '" (' + encontrado.nome + ').', 'LOGIN');

    if (encontrado.exigirTrocaSenha) {
        window.validarIndicadoresSenhaVonny();
        return;
    }

    var primeira = window.obterPrimeiraVisaoLiberadaVonny();
    if (primeira) {
        loadModule(primeira);
    }
};

window.estaNasUltimasTresSenhasVonny = function(conta, senhaCandidata) {
    if (!conta) return false;
    var hist = Array.isArray(conta.historicoSenhas) ? conta.historicoSenhas.slice(0, 3) : [];
    if (conta.senha && hist.indexOf(conta.senha) === -1) {
        hist.unshift(conta.senha);
        hist = hist.slice(0, 3);
    }
    return hist.indexOf(String(senhaCandidata || '')) !== -1;
};

window.registrarSenhaNoHistoricoVonny = function(conta, novaSenha) {
    var hist = Array.isArray(conta && conta.historicoSenhas) ? conta.historicoSenhas.slice() : [];
    if (conta && conta.senha && hist[0] !== conta.senha) {
        hist.unshift(conta.senha);
    }
    hist = hist.filter(function(s) { return s !== novaSenha; });
    hist.unshift(novaSenha);
    return hist.slice(0, 3);
};

window.avaliarRegrasSenhaVonny = function(novaSenha, conta) {
    var s = String(novaSenha || '');
    return {
        tamanho: s.length >= 12,
        maiuscula: /[A-Z]/.test(s),
        minuscula: /[a-z]/.test(s),
        numero: /[0-9]/.test(s),
        especial: /[^A-Za-z0-9\s]/.test(s),
        diferenteUltimas3: s.length > 0 && !window.estaNasUltimasTresSenhasVonny(conta, s)
    };
};

window.validarIndicadoresSenhaVonny = function() {
    var conta = window.obterSessaoAtualVonny();
    var nova = ((document.getElementById('vnNovaSenhaInput') || { value: '' }).value || '');
    var res = window.avaliarRegrasSenhaVonny(nova, conta);

    function marcar(id, ok, texto) {
        var el = document.getElementById(id);
        if (!el) return;
        el.style.color = ok ? '#10B981' : 'inherit';
        el.style.opacity = ok ? '1' : '0.8';
        el.innerHTML = '<i class="fa-solid ' + (ok ? 'fa-circle-check' : 'fa-circle-dot') + '"></i> ' + texto;
    }

    marcar('vnRegraTam', res.tamanho, 'Mínimo de 12 caracteres');
    marcar('vnRegraMaiusc', res.maiuscula, 'Pelo menos 1 letra maiúscula (A–Z)');
    marcar('vnRegraMinusc', res.minuscula, 'Pelo menos 1 letra minúscula (a–z)');
    marcar('vnRegraNumero', res.numero, 'Pelo menos 1 número (0–9)');
    marcar('vnRegraEspecial', res.especial, 'Pelo menos 1 caractere especial (!@#$%&*...)');
    marcar('vnRegraDiferente', res.diferenteUltimas3, 'Diferente das últimas 3 senhas utilizadas');
};

window.confirmarTrocaSenhaObrigatoriaVonny = function(event) {
    if (event) event.preventDefault();
    var conta = window.obterSessaoAtualVonny();
    if (!conta) return;

    var novaInput = document.getElementById('vnNovaSenhaInput');
    var confInput = document.getElementById('vnConfirmarSenhaInput');
    var erroBox = document.getElementById('vnTrocaSenhaErro');

    var novaSenha = (novaInput && novaInput.value) || '';
    var confirmarSenha = (confInput && confInput.value) || '';
    var res = window.avaliarRegrasSenhaVonny(novaSenha, conta);

    function mostrarErro(msg) {
        if (erroBox) {
            erroBox.textContent = msg;
            erroBox.style.display = 'block';
        }
    }

    if (!res.tamanho || !res.maiuscula || !res.minuscula || !res.numero || !res.especial) {
        mostrarErro('A nova senha deve ter no mínimo 12 caracteres, incluindo maiúscula, minúscula, número e caractere especial.');
        return;
    }

    if (!res.diferenteUltimas3) {
        mostrarErro('A nova senha não pode ser igual a nenhuma das suas últimas 3 senhas.');
        return;
    }

    if (novaSenha !== confirmarSenha) {
        mostrarErro('A confirmação da nova senha não confere.');
        return;
    }

    var usuarios = window.obterUsuariosVonny();
    var idx = usuarios.findIndex(function(u) { return u.id === conta.id; });
    if (idx !== -1) {
        usuarios[idx].historicoSenhas = window.registrarSenhaNoHistoricoVonny(usuarios[idx], novaSenha);
        usuarios[idx].senha = novaSenha;
        usuarios[idx].exigirTrocaSenha = false;
        window.salvarUsuariosVonny(usuarios);
    }

    delete window._VN_SENHAS_TEMP_REVELADAS_TABELA[conta.id];
    if (typeof window.renderizarUsuariosVonny === 'function') {
        window.renderizarUsuariosVonny();
    }

    if (erroBox) {
        erroBox.style.display = 'none';
        erroBox.textContent = '';
    }
    if (novaInput) novaInput.value = '';
    if (confInput) confInput.value = '';

    window.atualizarInterfaceSessaoVonny();
    window.registrarHistoricoVonny('EDITAR', 'Usuário "' + conta.usuario + '" concluiu a troca obrigatória de senha.', 'SEGURANCA');

    var primeira = window.obterPrimeiraVisaoLiberadaVonny();
    if (primeira) {
        loadModule(primeira);
    }
};

window.sairLoginVonny = function() {
    var sessao = window.obterSessaoAtualVonny();
    var usrTxt = sessao && sessao.usuario ? sessao.usuario : 'desconhecido';
    window.registrarHistoricoVonny('ACESSO', 'Encerrou a sessão do usuário "' + usrTxt + '".', 'LOGOUT');
    sessionStorage.removeItem(window._VN_SESSAO_KEY);
    window.atualizarInterfaceSessaoVonny();
    var campoUsuario = document.getElementById('vnLoginUsuario');
    var campoSenha = document.getElementById('vnLoginSenha');
    if (campoSenha) campoSenha.value = '';
    if (campoUsuario) campoUsuario.focus();
};
// #endregion
// #region 4. GESTÃO DE USUÁRIOS E SENHAS TEMPORÁRIAS
function criarSenhaTemporariaAleatoria() {
    var maiusc = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    var minusc = 'abcdefghijkmnopqrstuvwxyz';
    var nums = '23456789';
    var espec = '!@#$%&*?';
    var todos = maiusc + minusc + nums + espec;

    function randChar(conjunto) {
        return conjunto.charAt(Math.floor(Math.random() * conjunto.length));
    }

    var chars = [
        randChar(maiusc),
        randChar(minusc),
        randChar(nums),
        randChar(espec)
    ];
    for (var i = chars.length; i < 14; i++) {
        chars.push(randChar(todos));
    }
    for (var j = chars.length - 1; j > 0; j--) {
        var k = Math.floor(Math.random() * (j + 1));
        var tmp = chars[j];
        chars[j] = chars[k];
        chars[k] = tmp;
    }
    return chars.join('');
}

window.bloquearCopiaSenhaMascaradaVonny = function(event) {
    var senhaEl = document.getElementById('vnUserSenha');
    var val = senhaEl ? String(senhaEl.value || '') : '';
    if (val === window._VN_MASCARA_SENHA_ATIVA || /^\*+$/.test(val)) {
        if (event) event.preventDefault();
        if (event && event.clipboardData && typeof event.clipboardData.setData === 'function') {
            event.clipboardData.setData('text/plain', '');
        }
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText('').catch(function() {});
        }
        return false;
    }
    return true;
};

function copiarTextoFallbackVonny(texto) {
    var tempInput = document.createElement('textarea');
    tempInput.value = texto;
    tempInput.setAttribute('readonly', '');
    tempInput.style.position = 'fixed';
    tempInput.style.opacity = '0';
    document.body.appendChild(tempInput);
    tempInput.select();
    try {
        document.execCommand('copy');
    } catch (e) {}
    document.body.removeChild(tempInput);
}

window.ocultarCaixaSenhaTemporariaVonny = function() {
    var caixaTempEl = document.getElementById('vnCaixaSenhaTemp');
    if (caixaTempEl) caixaTempEl.style.display = 'none';
};

window.copiarSenhaTemporariaVonny = function() {
    var ocultaEl = document.getElementById('vnSenhaTempPendente');
    var textoEl = document.getElementById('vnTextoSenhaTemp');
    var senha = (ocultaEl && ocultaEl.value) || (textoEl && textoEl.textContent) || '';
    if (!senha) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(senha).then(function() {
            alert('Senha temporária copiada!');
        }).catch(function() {
            copiarTextoFallbackVonny(senha);
            alert('Senha temporária copiada!');
        });
    } else {
        copiarTextoFallbackVonny(senha);
        alert('Senha temporária copiada!');
    }
};

window.copiarSenhaUsuarioTabelaVonny = function(idUsuario) {
    var usuarios = window.obterUsuariosVonny();
    var alvo = usuarios.find(function(u) { return u.id === idUsuario; });
    if (!alvo || !alvo.exigirTrocaSenha || !alvo.senha) return;
    var senha = String(alvo.senha);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(senha).then(function() {
            alert('Senha temporária copiada!');
        }).catch(function() {
            copiarTextoFallbackVonny(senha);
            alert('Senha temporária copiada!');
        });
    } else {
        copiarTextoFallbackVonny(senha);
        alert('Senha temporária copiada!');
    }
};

window.alternarExibicaoSenhaTabelaVonny = function(idUsuario) {
    window._VN_SENHAS_TEMP_REVELADAS_TABELA[idUsuario] = !Boolean(window._VN_SENHAS_TEMP_REVELADAS_TABELA[idUsuario]);
    window.renderizarUsuariosVonny();
};

window.aoDigitarSenhaFormularioVonny = function() {
    var idEdicao = ((document.getElementById('vnUserIdEdicao') || { value: '' }).value || '').trim();
    var senhaEl = document.getElementById('vnUserSenha');
    var hintEl = document.getElementById('vnHintSenhaUsuario');
    var val = senhaEl ? senhaEl.value : '';

    if (!idEdicao) {
        window._VN_SENHA_EDITADA_NO_FORM = val.length > 0;
        if (hintEl) {
            hintEl.textContent = val.length > 0 ? 'Nova senha definida para o cadastro.' : 'Nenhuma senha definida ainda.';
        }
        return;
    }

    if (val === window._VN_MASCARA_SENHA_ATIVA) {
        window._VN_SENHA_EDITADA_NO_FORM = false;
        if (hintEl) {
            hintEl.textContent = 'Senha ativa já configurada (não copiável). Mantenha assim ou clique em Gerar Senha.';
        }
        return;
    }

    window._VN_SENHA_EDITADA_NO_FORM = val.length > 0;
    if (hintEl) {
        hintEl.textContent = val.length > 0
            ? 'Nova senha será aplicada ao salvar.'
            : 'Campo vazio: se salvar assim, a senha atual será mantida.';
    }
};

window.gerarSenhaSeguraUsuarioVonny = function() {
    var senhaGerada = criarSenhaTemporariaAleatoria();
    var campoSenha = document.getElementById('vnUserSenha');
    var ocultaEl = document.getElementById('vnSenhaTempPendente');
    var caixaTempEl = document.getElementById('vnCaixaSenhaTemp');
    var textoTempEl = document.getElementById('vnTextoSenhaTemp');
    var chkTroca = document.getElementById('vnUserTrocaObrigatoria');
    var hintEl = document.getElementById('vnHintSenhaUsuario');

    if (ocultaEl) ocultaEl.value = senhaGerada;
    if (textoTempEl) textoTempEl.textContent = senhaGerada;
    if (caixaTempEl) caixaTempEl.style.display = 'block';
    if (campoSenha) {
        campoSenha.value = senhaGerada;
        campoSenha.placeholder = 'Senha temporária gerada';
    }
    window._VN_SENHA_EDITADA_NO_FORM = true;
    if (hintEl) {
        hintEl.textContent = 'Senha temporária pronta. Ao salvar, ela ficará visível na linha do usuário cadastrado.';
    }
    if (chkTroca) {
        chkTroca.checked = true;
    }
};

window.resetarSenhaUsuarioVonny = function(idUsuario) {
    var usuarios = window.obterUsuariosVonny();
    var idx = usuarios.findIndex(function(u) { return u.id === idUsuario; });
    if (idx === -1) return;

    var alvo = usuarios[idx];
    if (!confirm('Resetar a senha do usuário "' + alvo.usuario + '" (' + (alvo.nome || '') + ')? A senha temporária aparecerá na linha do usuário cadastrado e ele deverá trocá-la no próximo acesso.')) {
        return;
    }

    var novaTemp = criarSenhaTemporariaAleatoria();
    var tentativas = 0;
    while (window.estaNasUltimasTresSenhasVonny(alvo, novaTemp) && tentativas < 15) {
        novaTemp = criarSenhaTemporariaAleatoria();
        tentativas++;
    }

    usuarios[idx].historicoSenhas = window.registrarSenhaNoHistoricoVonny(alvo, novaTemp);
    usuarios[idx].senha = novaTemp;
    usuarios[idx].exigirTrocaSenha = true;
    window._VN_SENHAS_TEMP_REVELADAS_TABELA[idUsuario] = true;
    window.salvarUsuariosVonny(usuarios);
    window.renderizarUsuariosVonny();
    window.limparFormularioUsuarioVonny();

    window.registrarHistoricoVonny(
        'EDITAR',
        'Resetou a senha do usuário "' + alvo.usuario + '" e exigiu troca no próximo acesso.',
        'SEGURANCA'
    );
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
    if (emailEl) emailEl.value = '';
    if (cargoEl) cargoEl.value = '';
    if (deptEl) deptEl.value = '';
    if (loginEl) loginEl.value = '';
    if (senhaEl) {
        senhaEl.value = '';
        senhaEl.placeholder = 'Defina ou gere uma senha';
    }
    if (lblSenhaEl) lblSenhaEl.textContent = 'Senha inicial / temporária';
    if (hintEl) hintEl.textContent = 'Nenhuma senha definida ainda.';
    if (statusEl) statusEl.value = 'ATIVO';
    if (trocaEl) trocaEl.checked = true;
    if (btnEl) btnEl.innerHTML = '<i class="fa-solid fa-user-check"></i> Cadastrar / Salvar Usuário';

    document.querySelectorAll('.vn-chk-visao').forEach(function(chk) {
        chk.checked = (chk.value === 'inicio');
    });
};

window.editarUsuarioVonny = function(idUsuario) {
    var usuarios = window.obterUsuariosVonny();
    var alvo = usuarios.find(function(u) { return u.id === idUsuario; });
    if (!alvo) return;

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
    if (idEl) idEl.value = alvo.id;
    if (nomeEl) nomeEl.value = alvo.nome || '';
    if (emailEl) emailEl.value = alvo.email || '';
    if (cargoEl) cargoEl.value = alvo.cargo || '';
    if (deptEl) deptEl.value = alvo.departamento || '';
    if (loginEl) loginEl.value = alvo.usuario || '';

    var senhaPendenteTroca = Boolean(alvo.exigirTrocaSenha);
    if (senhaEl) {
        if (senhaPendenteTroca) {
            senhaEl.value = '';
            senhaEl.placeholder = 'Aguardando troca no 1º acesso';
        } else {
            senhaEl.value = alvo.senha ? window._VN_MASCARA_SENHA_ATIVA : '';
            senhaEl.placeholder = 'Senha ativa (não copiável)';
        }
    }
    if (lblSenhaEl) {
        lblSenhaEl.textContent = senhaPendenteTroca ? 'Senha inicial / temporária' : 'Senha ativa do usuário';
    }
    if (hintEl) {
        if (senhaPendenteTroca) {
            hintEl.textContent = 'Senha temporária em aberto: exibida na tabela do usuário cadastrado.';
        } else {
            hintEl.textContent = alvo.senha
                ? 'Senha já alterada pelo usuário (marcador protegido, não copiável).'
                : 'Nenhuma senha ativa.';
        }
    }

    if (statusEl) statusEl.value = (alvo.status || 'ATIVO').toUpperCase();
    if (trocaEl) trocaEl.checked = senhaPendenteTroca;
    if (btnEl) btnEl.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Atualizar Usuário';

    var visoesAlvo = Array.isArray(alvo.visoes) ? alvo.visoes : [];
    document.querySelectorAll('.vn-chk-visao').forEach(function(chk) {
        chk.checked = visoesAlvo.indexOf(chk.value) !== -1;
    });
};

window.salvarUsuarioVonny = function(event) {
    if (event) event.preventDefault();

    var idEdicao = (document.getElementById('vnUserIdEdicao') || { value: '' }).value.trim();
    var nome = ((document.getElementById('vnUserNome') || { value: '' }).value || '').trim();
    var email = ((document.getElementById('vnUserEmail') || { value: '' }).value || '').trim();
    var cargo = ((document.getElementById('vnUserCargo') || { value: '' }).value || '').trim();
    var departamento = ((document.getElementById('vnUserDepartamento') || { value: '' }).value || '').trim();
    var usuario = ((document.getElementById('vnUserLogin') || { value: '' }).value || '').trim();
    var rawSenha = (document.getElementById('vnUserSenha') || { value: '' }).value || '';
    var senhaTempPendente = ((document.getElementById('vnSenhaTempPendente') || { value: '' }).value || '').trim();
    var status = ((document.getElementById('vnUserStatus') || { value: 'ATIVO' }).value || 'ATIVO').toUpperCase();
    var exigirTroca = Boolean((document.getElementById('vnUserTrocaObrigatoria') || { checked: false }).checked);

    var senhaDigitada = '';
    if (!idEdicao) {
        senhaDigitada = rawSenha || senhaTempPendente;
    } else if (senhaTempPendente) {
        senhaDigitada = senhaTempPendente;
    } else if (window._VN_SENHA_EDITADA_NO_FORM && rawSenha && rawSenha !== window._VN_MASCARA_SENHA_ATIVA) {
        senhaDigitada = rawSenha;
    }

    var visoesSelecionadas = [];
    document.querySelectorAll('.vn-chk-visao:checked').forEach(function(chk) {
        visoesSelecionadas.push(chk.value);
    });

    if (!nome || !email || !cargo || !departamento || !usuario) {
        alert('Preencha Nome, E-mail, Cargo, Departamento e Usuário.');
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert('Informe um endereço de e-mail válido.');
        return;
    }

    if (!idEdicao && !senhaDigitada) {
        alert('Informe ou gere uma senha inicial para o novo usuário.');
        return;
    }

    if (!visoesSelecionadas.length) {
        alert('Selecione pelo menos uma visão que este usuário pode ver.');
        return;
    }

    var usuarios = window.obterUsuariosVonny();
    var duplicado = usuarios.find(function(u) {
        return String(u.usuario || '').trim().toLowerCase() === usuario.toLowerCase() && u.id !== idEdicao;
    });
    if (duplicado) {
        alert('Já existe outro usuário cadastrado com o login "' + usuario + '".');
        return;
    }

    if (idEdicao) {
        var idx = usuarios.findIndex(function(u) { return u.id === idEdicao; });
        if (idx !== -1) {
            var atualConta = window.normalizarContaUsuarioVonny(usuarios[idx]);
            var senhaFinal = senhaDigitada ? senhaDigitada : atualConta.senha;
            var historicoFinal = senhaDigitada
                ? window.registrarSenhaNoHistoricoVonny(atualConta, senhaDigitada)
                : atualConta.historicoSenhas;
            var trocaFinal = senhaDigitada ? true : exigirTroca;

            if (trocaFinal && senhaFinal) {
                window._VN_SENHAS_TEMP_REVELADAS_TABELA[idEdicao] = true;
            } else {
                delete window._VN_SENHAS_TEMP_REVELADAS_TABELA[idEdicao];
            }

            usuarios[idx] = {
                id: idEdicao,
                nome: nome,
                email: email,
                cargo: cargo,
                departamento: departamento,
                usuario: usuario,
                senha: senhaFinal,
                historicoSenhas: historicoFinal,
                status: status,
                exigirTrocaSenha: trocaFinal,
                visoes: visoesSelecionadas
            };
            window.salvarUsuariosVonny(usuarios);
            window.renderizarUsuariosVonny();
            window.atualizarInterfaceSessaoVonny();
            if (status === 'INATIVO') {
                var sessao = window.obterSessaoAtualVonny();
                if (sessao && String(sessao.usuario || '').toLowerCase() === usuario.toLowerCase()) {
                    window.limparFormularioUsuarioVonny();
                    window.sairLoginVonny();
                    return;
                }
            }
            window.registrarHistoricoVonny(
                'EDITAR',
                'Atualizou usuário "' + usuario + '" (' + nome + ' | ' + email + ' | ' + cargo + ' | ' + departamento + ' | ' + status + ')' + (senhaDigitada ? ' com nova senha definida.' : '.') + ' Visões: ' + visoesSelecionadas.join(', ') + '.',
                'USUARIOS'
            );
            window.limparFormularioUsuarioVonny();
        }
    } else {
        var novoId = 'usr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        var novoUsuario = {
            id: novoId,
            nome: nome,
            email: email,
            cargo: cargo,
            departamento: departamento,
            usuario: usuario,
            senha: senhaDigitada,
            historicoSenhas: [senhaDigitada],
            status: status,
            exigirTrocaSenha: exigirTroca,
            visoes: visoesSelecionadas
        };
        if (exigirTroca && senhaDigitada) {
            window._VN_SENHAS_TEMP_REVELADAS_TABELA[novoId] = true;
        }
        usuarios.push(novoUsuario);
        window.salvarUsuariosVonny(usuarios);
        window.renderizarUsuariosVonny();
        window.registrarHistoricoVonny(
            'ADICIONAR',
            'Cadastrou usuário "' + usuario + '" (' + nome + ' | ' + email + ' | ' + cargo + ' | ' + departamento + ') com visões: ' + visoesSelecionadas.join(', ') + '.',
            'USUARIOS'
        );
        window.dispararEmailBoasVindasNovoUsuarioVonny({
            nome: nome,
            email: email,
            usuario: usuario,
            cargo: cargo,
            departamento: departamento,
            senhaTemporaria: exigirTroca ? senhaDigitada : '',
            visoes: visoesSelecionadas
        });
        window.limparFormularioUsuarioVonny();
    }
};

window.excluirUsuarioVonny = function(idUsuario) {
    var usuarios = window.obterUsuariosVonny();
    var alvo = usuarios.find(function(u) { return u.id === idUsuario; });
    if (!alvo) return;

    if (usuarios.length <= 1) {
        alert('É necessário manter pelo menos um usuário cadastrado no sistema.');
        return;
    }

    var sessao = window.obterSessaoAtualVonny();
    if (sessao && String(sessao.usuario || '').toLowerCase() === String(alvo.usuario || '').toLowerCase()) {
        alert('Você não pode excluir o usuário que está logado no momento.');
        return;
    }

    if (!confirm('Tem certeza que deseja excluir o usuário "' + alvo.usuario + '"?')) return;

    delete window._VN_SENHAS_TEMP_REVELADAS_TABELA[idUsuario];
    var novaLista = usuarios.filter(function(u) { return u.id !== idUsuario; });
    window.salvarUsuariosVonny(novaLista);
    window.renderizarUsuariosVonny();
    window.registrarHistoricoVonny('EXCLUIR', 'Excluiu o usuário "' + alvo.usuario + '".', 'USUARIOS');
};

window.renderizarUsuariosVonny = function() {
    var corpo = document.getElementById('vnUsuariosCorpo');
    if (!corpo) return;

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

        var trocaBadge = '';
        if (u.exigirTrocaSenha) {
            var revelada = Boolean(window._VN_SENHAS_TEMP_REVELADAS_TABELA[u.id]);
            var senhaExibida = revelada ? escaparHtmlEmail(u.senha || '') : '••••••••';
            trocaBadge =
                '<div style="display:flex;flex-direction:column;gap:4px;">' +
                    '<span style="padding:2px 7px;border-radius:4px;font-size:10px;font-weight:700;background:rgba(245,158,11,0.16);color:#F59E0B;width:fit-content;">Senha temp. (troca no 1º acesso)</span>' +
                    '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">' +
                        '<code style="padding:2px 6px;border-radius:4px;background:rgba(16,185,129,0.14);color:#10B981;font-size:11px;font-weight:700;">' + senhaExibida + '</code>' +
                        '<button type="button" onclick="window.alternarExibicaoSenhaTabelaVonny(' + idArg + ')" title="Mostrar ou ocultar senha temporária" style="padding:2px 6px;background:rgba(255,255,255,0.08);color:inherit;border:1px solid var(--border-color);border-radius:4px;cursor:pointer;font-size:10px;"><i class="fa-solid ' + (revelada ? 'fa-eye-slash' : 'fa-eye') + '"></i></button>' +
                        '<button type="button" onclick="window.copiarSenhaUsuarioTabelaVonny(' + idArg + ')" title="Copiar senha temporária" style="padding:2px 6px;background:#10B981;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:10px;font-weight:700;"><i class="fa-regular fa-copy"></i> Copiar</button>' +
                    '</div>' +
                '</div>';
        } else {
            trocaBadge = '<span style="opacity:0.65;font-size:11px;">Senha ativa (protegida)</span>';
        }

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
                '<button type="button" onclick="window.editarUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:#3B82F6;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-pen"></i> Editar</button>' +
                '<button type="button" onclick="window.reenviarEmailUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:#E83B84;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-paper-plane"></i> Reenviar E-mail</button>' +
                '<button type="button" onclick="window.resetarSenhaUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:rgba(245,158,11,0.18);color:#F59E0B;border:1px solid rgba(245,158,11,0.45);border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-rotate"></i> Resetar Senha</button>' +
                '<button type="button" onclick="window.excluirUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:rgba(239,68,68,0.15);color:#EF4444;border:1px solid rgba(239,68,68,0.4);border-radius:5px;cursor:pointer;font-size:11px;"><i class="fa-solid fa-trash"></i> Excluir</button>' +
            '</td>' +
        '</tr>';
    }).join('');
};
// #endregion

// #region 5. HISTÓRICO, BACKUPS (.JSON) E PONTOS DE SALVAMENTO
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
        var usuariosAtuais = window.obterUsuariosVonny();

        var agora = new Date();
        var dataArq = agora.toISOString().slice(0, 10);
        var payload = {
            sistema: 'Vonny Cosmeticos - Controladoria (' + _VN_CFG.ambiente + ')',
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
        a.download = (_VN_CFG.nomeArquivoBackup || 'backup_vonny_') + dataArq + '.json';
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
            var usuariosImportados = (!Array.isArray(dados) && dados && Array.isArray(dados.usuarios) && dados.usuarios.length > 0)
                ? dados.usuarios
                : null;

            var msgConfirm = 'Importar "' + arquivo.name + '" com ' + lojasImportadas.length + ' lojas em ' + _VN_CFG.ambiente + '? Isso substituirá os dados atuais deste ambiente.';
            if (!confirm(msgConfirm)) return;

            localStorage.setItem(window._VN_LOJAS_CUSTOM_KEY, JSON.stringify(lojasImportadas));
            if (pontosImportados !== null) {
                window.salvarPontosSalvamentoVonny(pontosImportados);
            }
            if (historicoImportado !== null) {
                localStorage.setItem(window._VN_HISTORICO_KEY, JSON.stringify(historicoImportado));
            }
            if (usuariosImportados !== null) {
                window.salvarUsuariosVonny(usuariosImportados);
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
            if (typeof window.enviarEstadoParaNuvemVonny === 'function') {
                window.enviarEstadoParaNuvemVonny('IMPORTACAO_BACKUP', 'Importou backup "' + arquivo.name + '"', 'ADMINISTRATIVO', true);
            }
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
        inc(porRegional, loja.regional);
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
                '<td style="padding:7px 10px;font-weight:700;color:var(--primary);">' + escaparHtmlEmail(l.codigo) + '</td>' +
                '<td style="padding:7px 10px;">' + escaparHtmlEmail(l.nome) + '</td>' +
                '<td style="padding:7px 10px;">' + escaparHtmlEmail(l.estado) + '</td>' +
                '<td style="padding:7px 10px;">' + escaparHtmlEmail(l.regional) + '</td>' +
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
// #endregion
// #region 6. NAVEGAÇÃO ENTRE MÓDULOS E INICIALIZAÇÃO DA PÁGINA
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

window.onload = () => {
    window.obterUsuariosVonny();
    window.atualizarInterfaceSessaoVonny();
    if (window.estaAutenticadoVonny()) {
        if (window.precisaTrocarSenhaVonny()) {
            window.validarIndicadoresSenhaVonny();
            return;
        }
        var primeira = window.obterPrimeiraVisaoLiberadaVonny();
        loadModule(primeira || 'inicio');
    } else {
        var campoUsuario = document.getElementById('vnLoginUsuario');
        if (campoUsuario) campoUsuario.focus();
    }
};
// #endregion

// #region 7. SETOR DE RECEBIMENTO (NAVEGAÇÃO, FILTROS E VISUALIZAÇÃO DE PLANILHAS)
window.irParaLojasRecebimento = function() {
    var menu = document.getElementById('recebimento-menu');
    var lojas = document.getElementById('recebimento-lojas');
    var breadcrumb = document.getElementById('recebimentoBreadcrumb');
    if (menu) menu.style.display = 'none';
    if (lojas) lojas.style.display = 'flex';
    if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span> &gt; <span>Recebimento de Mercadorias</span>';
};

window.voltarParaMenuRecebimento = function() {
    var menu = document.getElementById('recebimento-menu');
    var lojas = document.getElementById('recebimento-lojas');
    var avarias = document.getElementById('recebimento-avarias');
    if (lojas) lojas.style.display = 'none';
    if (avarias) avarias.style.display = 'none';
    if (menu) menu.style.display = 'block';
    var breadcrumb = document.getElementById('recebimentoBreadcrumb');
    if (breadcrumb) breadcrumb.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Caminho: <span>Lojas</span> &gt; <span>Recebimento</span>';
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
        iframe.src = '';
    }
    if (loading) loading.style.display = 'flex';

    buscarHtmlComFallback(['modules/Recebimento/recebimento-links.json', 'modules/recebimento-links.json'])
        .then(function(textoJson) {
            var mapa = JSON.parse(textoJson);
            var pubUrl = (mapa && mapa[cod] ? String(mapa[cod]) : '').trim();
            if (pubUrl && iframe) {
                iframe.style.display = 'block';
                iframe.src = pubUrl;
            } else {
                if (loading) loading.style.display = 'none';
                if (aviso) aviso.style.display = 'flex';
            }
        })
        .catch(function(err) {
            console.error('Erro ao carregar recebimento-links.json:', err);
            if (loading) loading.style.display = 'none';
            if (aviso) aviso.style.display = 'flex';
        });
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
// #endregion
// #region 8. CONTROLADORIA (PAINEL DE LOJAS, CRUD E FILTROS)
window.initControladoriaLojasVonny = function() {
    var W = window;
    var $ = function(id) { return document.getElementById(id); };
    var STORAGE_LOJAS = window._VN_LOJAS_CUSTOM_KEY;

    function parseDataBR(str) {
        var m = (str || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        if (!m) return { ano: '', mes: '' };
        return { ano: m[3], mes: m[2] };
    }

    function extrairRegionalFiltro(regionalTexto) {
        var t = (regionalTexto || '').toLowerCase();
        if (t.indexOf('regional 1') !== -1) return 'Regional 1';
        if (t.indexOf('regional 2') !== -1) return 'Regional 2';
        if (t.indexOf('regional 3') !== -1) return 'Regional 3';
        return (regionalTexto || '').trim();
    }

    function extrairLojasDoDOM() {
        var arr = [];
        document.querySelectorAll('#tabelaLojasVonny tbody tr').forEach(function(tr) {
            var tds = tr.querySelectorAll('td');
            if (tds.length < 10) return;
            var encTexto = (tds[9].textContent || '').trim();
            var encFmt = (encTexto === '—') ? '' : encTexto;
            arr.push({
                uid: tr.getAttribute('data-uid') || ((tds[0].textContent || '').trim() + '_' + (tds[1].textContent || '').trim()),
                codigo: (tds[0].textContent || '').trim(),
                nome: (tds[1].textContent || '').trim(),
                referencia: (tds[2].textContent || '').trim(),
                estado: (tds[3].textContent || '').trim(),
                regiao: (tds[4].textContent || '').trim(),
                regional: (tds[5].textContent || '').trim(),
                gerente: (tds[6].textContent || '').trim(),
                status: (tr.getAttribute('data-status') || (tds[7].textContent || '')).trim(),
                inauguracao: (tds[8].textContent || '').trim(),
                encerramento: encFmt
            });
        });
        return arr;
    }

    function obterLojas() {
        try {
            var raw = localStorage.getItem(STORAGE_LOJAS);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (e) {}
        var inicial = extrairLojasDoDOM();
        if (inicial.length > 0) {
            if (typeof window._VN_SET_ITEM_SILENCIOSO === 'function') {
                window._VN_SET_ITEM_SILENCIOSO(STORAGE_LOJAS, JSON.stringify(inicial));
            } else {
                localStorage.setItem(STORAGE_LOJAS, JSON.stringify(inicial));
            }
        }
        return inicial;
    }

    function salvarLojas(lista) {
        localStorage.setItem(STORAGE_LOJAS, JSON.stringify(lista));
    }

    function renderizarTabelaLojas(lista) {
        var tbody = document.querySelector('#tabelaLojasVonny tbody');
        if (!tbody) return;
        tbody.innerHTML = lista.map(function(loja, idx) {
            var stUpper = (loja.status || 'ATIVO').toUpperCase().trim();
            var badgeClass = 'ok';
            if (stUpper === 'ENCERRADA') badgeClass = 'enc';
            else if (stUpper === 'A INAUGURAR') badgeClass = 'ina';

            var pInaug = parseDataBR(loja.inauguracao);
            var pEnc = parseDataBR(loja.encerramento);
            var encDisplay = (loja.encerramento || '').trim() || '—';
            var uid = loja.uid || ('loja_' + idx);
            var uidArg = escaparAtributoJs(uid);
            var regFiltro = extrairRegionalFiltro(loja.regional);

            return '<tr data-uid="' + escaparHtmlEmail(uid) + '" data-status="' + escaparHtmlEmail(stUpper) + '" data-regiao="' + escaparHtmlEmail(loja.regiao) + '" data-regional="' + escaparHtmlEmail(regFiltro) + '" data-gerente="' + escaparHtmlEmail(loja.gerente) + '" data-estado="' + escaparHtmlEmail(loja.estado) + '" data-inaug-ano="' + escaparHtmlEmail(pInaug.ano) + '" data-inaug-mes="' + escaparHtmlEmail(pInaug.mes) + '" data-enc-ano="' + escaparHtmlEmail(pEnc.ano) + '" data-enc-mes="' + escaparHtmlEmail(pEnc.mes) + '">' +
                '<td class="cod">' + escaparHtmlEmail(loja.codigo) + '</td>' +
                '<td class="nome">' + escaparHtmlEmail(loja.nome) + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.referencia) + '</td>' +
                '<td class="uf">' + escaparHtmlEmail(loja.estado) + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.regiao) + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.regional) + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.gerente) + '</td>' +
                '<td><span class="vb ' + badgeClass + '">' + escaparHtmlEmail(stUpper) + '</span></td>' +
                '<td class="dim">' + escaparHtmlEmail(loja.inauguracao || '—') + '</td>' +
                '<td class="dim">' + escaparHtmlEmail(encDisplay) + '</td>' +
                '<td style="white-space:nowrap;">' +
                    '<button type="button" class="vn-btn-acao-row" onclick="abrirModalEditarLoja(' + uidArg + ')"><i class="fa-solid fa-pen"></i> Editar</button>' +
                    '<button type="button" class="vn-btn-excluir-row" onclick="excluirLojaVonny(' + uidArg + ')"><i class="fa-solid fa-trash"></i> Excluir</button>' +
                '</td>' +
            '</tr>';
        }).join('');
    }

    W.obterLojasControladoriaVonny = obterLojas;
    W.aplicarListaLojasControladoriaVonny = function(novaLista) {
        salvarLojas(novaLista);
        if ($('tabelaLojasVonny')) {
            renderizarTabelaLojas(novaLista);
            W.filtrarLojasVonny();
        }
    };

    W.abrirModalNovaLoja = function() {
        $('vnModalTitulo').textContent = 'Incluir Nova Loja';
        $('vnEditUid').value = '';
        $('vnCampoCodigo').value = '';
        $('vnCampoNome').value = '';
        $('vnCampoRef').value = '';
        $('vnCampoEstado').value = 'SP';
        $('vnCampoRegiao').value = 'Sudeste';
        $('vnCampoRegional').value = 'Regional 1 (Luciana)';
        $('vnCampoGerente').value = 'Anderson';
        $('vnCampoStatus').value = 'ATIVO';
        $('vnCampoInaug').value = '';
        $('vnCampoEnc').value = '';
        $('vnModalLojaOverlay').style.display = 'flex';
    };

    W.abrirModalEditarLoja = function(uid) {
        var lista = obterLojas();
        var loja = lista.find(function(item) { return item.uid === uid; });
        if (!loja) return;
        $('vnModalTitulo').textContent = 'Editar Loja (' + (loja.codigo || '') + ')';
        $('vnEditUid').value = loja.uid;
        $('vnCampoCodigo').value = loja.codigo || '';
        $('vnCampoNome').value = loja.nome || '';
        $('vnCampoRef').value = loja.referencia || '';
        $('vnCampoEstado').value = loja.estado || 'SP';
        $('vnCampoRegiao').value = loja.regiao || 'Sudeste';
        $('vnCampoRegional').value = loja.regional || 'Regional 1 (Luciana)';
        $('vnCampoGerente').value = loja.gerente || 'Sem Gerente';
        $('vnCampoStatus').value = (loja.status || 'ATIVO').toUpperCase();
        $('vnCampoInaug').value = loja.inauguracao || '';
        $('vnCampoEnc').value = loja.encerramento || '';
        $('vnModalLojaOverlay').style.display = 'flex';
    };

    W.fecharModalLoja = function() {
        var ov = $('vnModalLojaOverlay');
        if (ov) ov.style.display = 'none';
    };

    W.salvarLojaModal = function(ev) {
        if (ev) ev.preventDefault();
        var uid = $('vnEditUid').value.trim();
        var nova = {
            uid: uid || ('loja_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5)),
            codigo: $('vnCampoCodigo').value.trim(),
            nome: $('vnCampoNome').value.trim(),
            referencia: $('vnCampoRef').value.trim(),
            estado: $('vnCampoEstado').value.trim().toUpperCase(),
            regiao: $('vnCampoRegiao').value.trim(),
            regional: $('vnCampoRegional').value.trim(),
            gerente: $('vnCampoGerente').value.trim(),
            status: $('vnCampoStatus').value.trim().toUpperCase(),
            inauguracao: $('vnCampoInaug').value.trim(),
            encerramento: $('vnCampoEnc').value.trim()
        };

        if (!nova.codigo || !nova.nome) {
            alert('Preencha pelo menos o Código e o Nome da loja.');
            return;
        }

        var lista = obterLojas();
        if (uid) {
            var idx = lista.findIndex(function(item) { return item.uid === uid; });
            if (idx !== -1) {
                var antiga = lista[idx];
                var mudancas = [];
                ['codigo', 'nome', 'referencia', 'estado', 'regiao', 'regional', 'gerente', 'status', 'inauguracao', 'encerramento'].forEach(function(k) {
                    var vAnt = (antiga[k] || '').trim();
                    var vNov = (nova[k] || '').trim();
                    if (vAnt !== vNov) mudancas.push(k + ': "' + (vAnt || '—') + '" → "' + (vNov || '—') + '"');
                });
                lista[idx] = nova;
                salvarLojas(lista);
                renderizarTabelaLojas(lista);
                W.filtrarLojasVonny();
                W.registrarHistoricoVonny(
                    'EDITAR',
                    mudancas.length ? 'Alterou colunas: ' + mudancas.join('; ') : 'Salvou edição sem alteração de campos.',
                    nova.codigo + ' - ' + nova.nome
                );
            }
        } else {
            lista.push(nova);
            salvarLojas(lista);
            renderizarTabelaLojas(lista);
            W.filtrarLojasVonny();
            W.registrarHistoricoVonny(
                'ADICIONAR',
                'Incluiu nova loja (' + nova.estado + ' | ' + nova.regiao + ' | ' + nova.regional + ' | ' + nova.status + ').',
                nova.codigo + ' - ' + nova.nome
            );
        }
        W.fecharModalLoja();
    };

    W.excluirLojaVonny = function(uid) {
        var lista = obterLojas();
        var alvo = lista.find(function(item) { return item.uid === uid; });
        if (!alvo) return;
        var rotulo = (alvo.codigo || '') + ' - ' + (alvo.nome || '');
        if (!confirm('Tem certeza que deseja excluir a loja ' + rotulo + '?')) return;
        var novaLista = lista.filter(function(item) { return item.uid !== uid; });
        salvarLojas(novaLista);
        renderizarTabelaLojas(novaLista);
        W.filtrarLojasVonny();
        W.registrarHistoricoVonny('EXCLUIR', 'Excluiu a loja do painel.', rotulo);
    };

    W.restaurarBasePadraoVonny = function() {
        if (!confirm('Restaurar a lista original de lojas salva no código? Alterações manuais locais serão substituídas.')) return;
        localStorage.removeItem(STORAGE_LOJAS);
        var original = extrairLojasDoDOM();
        salvarLojas(original);
        if ($('tabelaLojasVonny')) {
            renderizarTabelaLojas(original);
            W.limparFiltrosLojasVonny();
        }
        W.registrarHistoricoVonny('EDITAR', 'Restaurou a base padrão de lojas.', 'ADMINISTRATIVO');
        alert('Base padrão original restaurada!');
    };

    W.atualizarResumoDataFiltro = function() {
        var eTipo = $('filtroTipoData');
        var eModo = $('filtroModoAno');
        var eResumo = $('vnResumoFiltroData');
        if (!eResumo) return;
        var tipo = (eTipo && eTipo.value === 'encerramento') ? 'Encerramento' : 'Inauguração';
        var modo = (eModo && eModo.value === 'ate') ? 'até o ano selecionado' : 'apenas o ano selecionado';
        eResumo.textContent = 'Critério ativo: data de ' + tipo + ' (' + modo + ').';
    };

    W.filtrarLojasVonny = function() {
        W.atualizarResumoDataFiltro();
        var v = function(id) { var e = $(id); return e ? e.value.toLowerCase().trim() : ''; };
        var t = v('filtroBusca'),
            s = v('filtroStatus'),
            r = v('filtroRegional'),
            rm = v('filtroRegiao'),
            g = v('filtroGerente'),
            u = v('filtroEstado'),
            tipoData = v('filtroTipoData') || 'inauguracao',
            modoAno = v('filtroModoAno') || 'exato',
            ano = v('filtroAno'),
            mes = v('filtroMes'),
            n = 0,
            qtdAtivo = 0,
            qtdEnc = 0,
            qtdIna = 0;

        var anoNum = ano ? parseInt(ano, 10) : NaN;
        var todasLinhas = document.querySelectorAll('#tabelaLojasVonny tbody tr');
        var totalBase = todasLinhas.length;

        todasLinhas.forEach(function(tr) {
            var a = function(k) { return (tr.getAttribute(k) || '').toLowerCase().trim(); };

            var anoLinha = (tipoData === 'encerramento') ? a('data-enc-ano') : a('data-inaug-ano');
            var mesLinha = (tipoData === 'encerramento') ? a('data-enc-mes') : a('data-inaug-mes');

            var okData = true;
            if (ano || mes) {
                if (!anoLinha) {
                    okData = false;
                } else {
                    if (ano) {
                        var anoLinhaNum = parseInt(anoLinha, 10);
                        if (modoAno === 'ate') {
                            if (isNaN(anoLinhaNum) || isNaN(anoNum) || anoLinhaNum > anoNum) okData = false;
                        } else {
                            if (anoLinha !== ano) okData = false;
                        }
                    }
                    if (okData && mes) {
                        if (mesLinha !== mes) okData = false;
                    }
                }
            }

            var testes = [
                (!t || tr.textContent.toLowerCase().indexOf(t) !== -1),
                (!s || a('data-status') === s),
                (!r || a('data-regional') === r),
                (!rm || a('data-regiao') === rm),
                (!g || a('data-gerente') === g),
                (!u || a('data-estado') === u),
                okData
            ];
            var ok = testes.indexOf(false) === -1;
            tr.style.display = ok ? '' : 'none';
            if (ok) {
                n++;
                var st = a('data-status');
                if (st === 'ativo') qtdAtivo++;
                else if (st === 'encerrada') qtdEnc++;
                else if (st === 'a inaugurar') qtdIna++;
            }
        });

        var c = $('vnContador');
        if (c) c.textContent = n;

        var eTotalBase = $('vnTotalBase');
        if (eTotalBase) eTotalBase.textContent = totalBase;

        var kTotal = $('kpiTotalFiltrado');
        var kAtivo = $('kpiAtivas');
        var kEnc = $('kpiEncerradas');
        var kIna = $('kpiAInaugurar');
        var kSub = $('kpiTotalSub');

        if (kTotal) kTotal.textContent = n;
        if (kAtivo) kAtivo.textContent = qtdAtivo;
        if (kEnc) kEnc.textContent = qtdEnc;
        if (kIna) kIna.textContent = qtdIna;

        var temFiltro = Boolean(t || s || r || rm || g || u || ano || mes);
        if (kSub) {
            kSub.textContent = temFiltro
                ? 'Com filtros aplicados (base ' + totalBase + ' unidades)'
                : 'Base completa (' + totalBase + ' unidades)';
        }
    };

    W.limparFiltrosLojasVonny = function() {
        ['filtroBusca', 'filtroStatus', 'filtroRegional', 'filtroRegiao', 'filtroGerente', 'filtroEstado', 'filtroAno', 'filtroMes'].forEach(function(id) {
            var e = $(id);
            if (e) e.value = '';
        });
        var eTipo = $('filtroTipoData');
        var eModo = $('filtroModoAno');
        if (eTipo) eTipo.value = 'inauguracao';
        if (eModo) eModo.value = 'exato';
        W.filtrarLojasVonny();
    };

    if (localStorage.getItem(STORAGE_LOJAS)) {
        renderizarTabelaLojas(obterLojas());
    }
    W.filtrarLojasVonny();
};
// #endregion

// #region 9. SINCRONIZAÇÃO COMPARTILHADA VIA GOOGLE APPS SCRIPT (BLINDADA POR AMBIENTE)
(function() {
    var VN_SYNC_URL = _VN_CFG.webhookUrl || '';
    var KEY_LOJAS = window._VN_LOJAS_CUSTOM_KEY;
    var KEY_HIST = window._VN_HISTORICO_KEY;
    var KEY_PONTOS = window._VN_PONTOS_KEY;
    var KEY_USUARIOS = window._VN_USUARIOS_KEY;
    var KEY_SYNC_META = 'vonny_controladoria_sync_meta' + _VN_CFG.sufixoChave + '_v1';
    var _aplicandoRemoto = false;
    var _leituraInicialConcluida = false;
    var _ultimoJsonRemoto = '';
    var _qtdUsuariosRemotos = 0;

    function urlValida(u) {
        return typeof u === 'string' && /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(u.trim());
    }

    function lerArrayLocal(chave) {
        try {
            var raw = localStorage.getItem(chave);
            var parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    var _setItemOriginal = localStorage.setItem.bind(localStorage);

    window._VN_SET_ITEM_SILENCIOSO = function(chave, valor) {
        _aplicandoRemoto = true;
        try {
            _setItemOriginal(chave, valor);
        } catch (e) {} finally {
            _aplicandoRemoto = false;
        }
    };

    function salvarArrayLocalSilencioso(chave, arr) {
        window._VN_SET_ITEM_SILENCIOSO(chave, JSON.stringify(Array.isArray(arr) ? arr : []));
    }

    function atualizarTelaSeAberta() {
        try {
            if (document.querySelector('#tabelaLojasVonny tbody') && typeof window.initControladoriaLojasVonny === 'function') {
                window.initControladoriaLojasVonny();
            }
            if (typeof window.renderizarHistoricoVonny === 'function') {
                window.renderizarHistoricoVonny();
            }
            if (typeof window.renderizarPontosSalvamentoVonny === 'function') {
                window.renderizarPontosSalvamentoVonny();
            }
            if (typeof window.renderizarUsuariosVonny === 'function') {
                window.renderizarUsuariosVonny();
            }
            if (typeof window.atualizarInterfaceSessaoVonny === 'function') {
                window.atualizarInterfaceSessaoVonny();
            }
        } catch (e) {}
    }

    window.enviarEstadoParaNuvemVonny = function(acao, detalhe, lojaRef, forcar) {
        if (!urlValida(VN_SYNC_URL)) return Promise.resolve(false);
        if (!forcar && !_leituraInicialConcluida) return Promise.resolve(false);

        var usuariosLocais = lerArrayLocal(KEY_USUARIOS);
        var apenasAdminPadraoLocal = (usuariosLocais.length === 1 && usuariosLocais[0].id === 'usr_admin_padrao');
        if (!forcar && apenasAdminPadraoLocal && _qtdUsuariosRemotos > 1) {
            return Promise.resolve(false);
        }

        var payload = {
            acao: acao || 'SYNC_ESTADO',
            detalhe: detalhe || '',
            lojaRef: lojaRef || '—',
            lojas: lerArrayLocal(KEY_LOJAS),
            historico: lerArrayLocal(KEY_HIST),
            pontosSalvamento: lerArrayLocal(KEY_PONTOS),
            usuarios: usuariosLocais
        };

        return fetch(VN_SYNC_URL.trim(), {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
        })
        .then(function() {
            try {
                _setItemOriginal(KEY_SYNC_META, JSON.stringify({
                    ultimoEnvio: new Date().toLocaleString('pt-BR'),
                    acao: payload.acao
                }));
            } catch (e) {}
            return true;
        })
        .catch(function(err) {
            console.warn('Falha ao enviar para nuvem:', err);
            return false;
        });
    };

    window.baixarEstadoDaNuvemVonny = function(exibirAviso) {
        if (!urlValida(VN_SYNC_URL)) {
            _leituraInicialConcluida = true;
            if (exibirAviso) alert('Configure a URL /exec no arquivo js/config.js antes de sincronizar.');
            return Promise.resolve(false);
        }

        return fetch(VN_SYNC_URL.trim() + '?t=' + Date.now(), {
            method: 'GET',
            cache: 'no-store'
        })
        .then(function(res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
        })
        .then(function(data) {
            _leituraInicialConcluida = true;
            if (!data || data.ok === false) return false;

            if (Array.isArray(data.usuarios)) {
                _qtdUsuariosRemotos = data.usuarios.length;
            }

            var snapshot = JSON.stringify({
                lojas: data.lojas || null,
                historico: data.historico || [],
                pontosSalvamento: data.pontosSalvamento || [],
                usuarios: data.usuarios || null
            });

            var mudou = (snapshot !== _ultimoJsonRemoto);
            _ultimoJsonRemoto = snapshot;

            if (Array.isArray(data.lojas) && data.lojas.length > 0) {
                salvarArrayLocalSilencioso(KEY_LOJAS, data.lojas);
            }
            if (Array.isArray(data.historico)) {
                salvarArrayLocalSilencioso(KEY_HIST, data.historico);
            }
            if (Array.isArray(data.pontosSalvamento)) {
                salvarArrayLocalSilencioso(KEY_PONTOS, data.pontosSalvamento);
            }
            if (Array.isArray(data.usuarios) && data.usuarios.length > 0) {
                salvarArrayLocalSilencioso(KEY_USUARIOS, data.usuarios);
            }

            try {
                _setItemOriginal(KEY_SYNC_META, JSON.stringify({
                    ultimaLeitura: new Date().toLocaleString('pt-BR'),
                    atualizadoEmNuvem: data.atualizadoEm || ''
                }));
            } catch (e) {}

            if (mudou) atualizarTelaSeAberta();
            if (exibirAviso) alert('Dados (' + _VN_CFG.ambiente + ') sincronizados com sucesso!');
            return true;
        })
        .catch(function(err) {
            _leituraInicialConcluida = true;
            console.warn('Falha ao ler da nuvem:', err);
            if (exibirAviso) alert('Não foi possível ler os dados da planilha agora. Verifique a publicação do Apps Script.');
            return false;
        });
    };

    var _envioTimer = null;

    localStorage.setItem = function(chave, valor) {
        _setItemOriginal(chave, valor);
        if (_aplicandoRemoto || !_leituraInicialConcluida) return;
        if (chave === KEY_LOJAS || chave === KEY_HIST || chave === KEY_PONTOS || chave === KEY_USUARIOS) {
            clearTimeout(_envioTimer);
            _envioTimer = setTimeout(function() {
                var acaoMap = {};
                acaoMap[KEY_LOJAS] = 'ATUALIZA_LOJAS';
                acaoMap[KEY_HIST] = 'ATUALIZA_HISTORICO';
                acaoMap[KEY_PONTOS] = 'ATUALIZA_PONTOS';
                acaoMap[KEY_USUARIOS] = 'ATUALIZA_USUARIOS';
                window.enviarEstadoParaNuvemVonny(acaoMap[chave] || 'SYNC_ESTADO', 'Alteração salva na chave ' + chave, chave);
            }, 350);
        }
    };

    function iniciarSincronizacaoAutomatica() {
        window.baixarEstadoDaNuvemVonny(false);
        setInterval(function() {
            if (!document.hidden) {
                window.baixarEstadoDaNuvemVonny(false);
            }
        }, 15000);
        document.addEventListener('visibilitychange', function() {
            if (!document.hidden) {
                window.baixarEstadoDaNuvemVonny(false);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciarSincronizacaoAutomatica);
    } else {
        iniciarSincronizacaoAutomatica();
    }
})();
// #endregion

