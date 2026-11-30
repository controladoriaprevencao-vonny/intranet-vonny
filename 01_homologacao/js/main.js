// =========================================================================
// INTRANET VONNY COSMÉTICOS - MAIN.JS UNIFICADO
// =========================================================================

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

// #region 2. HISTÓRICO DE ATIVIDADES E AUDITORIA
window.obterHistoricoVonny = function() {
    try {
        var raw = localStorage.getItem(window._VN_HISTORICO_KEY);
        var parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
};

window.salvarHistoricoVonny = function(lista) {
    localStorage.setItem(window._VN_HISTORICO_KEY, JSON.stringify(Array.isArray(lista) ? lista : []));
};

window.registrarHistoricoVonny = function(acao, descricao, modulo) {
    var hist = window.obterHistoricoVonny();
    var sessao = window.obterSessaoAtualVonny();
    var usuarioNome = sessao ? (sessao.nome + ' (' + sessao.usuario + ')') : 'Sistema / Automático';

    var novoRegistro = {
        id: 'hist_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        dataHora: new Date().toLocaleString('pt-BR'),
        usuario: usuarioNome,
        acao: acao || 'INFO',
        descricao: descricao || '',
        modulo: modulo || 'GERAL'
    };

    hist.unshift(novoRegistro);
    if (hist.length > 300) hist = hist.slice(0, 300);
    window.salvarHistoricoVonny(hist);
    if (typeof window.renderizarHistoricoVonny === 'function') {
        window.renderizarHistoricoVonny();
    }
};

window.renderizarHistoricoVonny = function() {
    var corpo = document.getElementById('vnHistoricoCorpo');
    if (!corpo) return;

    var hist = window.obterHistoricoVonny();
    if (!hist.length) {
        corpo.innerHTML = '<tr><td colspan="5" style="padding:14px;text-align:center;opacity:0.7;">Nenhum registro no histórico.</td></tr>';
        return;
    }

    corpo.innerHTML = hist.map(function(h) {
        return '<tr style="border-bottom:1px solid var(--border-color);">' +
            '<td style="padding:9px 12px;font-size:12px;white-space:nowrap;">' + escaparHtmlEmail(h.dataHora) + '</td>' +
            '<td style="padding:9px 12px;font-weight:600;">' + escaparHtmlEmail(h.usuario) + '</td>' +
            '<td style="padding:9px 12px;"><span style="padding:2px 7px;border-radius:4px;font-size:10px;font-weight:700;background:rgba(228,40,126,0.15);color:var(--primary);">' + escaparHtmlEmail(h.acao) + '</span></td>' +
            '<td style="padding:9px 12px;font-size:13px;">' + escaparHtmlEmail(h.descricao) + '</td>' +
            '<td style="padding:9px 12px;font-size:12px;opacity:0.8;">' + escaparHtmlEmail(h.modulo) + '</td>' +
        '</tr>';
    }).join('');
};
// #endregion

// #region 3. AUTENTICAÇÃO, SESSÃO, CRIPTOGRAFIA SHA-256 E TROCA DE SENHA
window._VN_PREFIXO_HASH = 'sha256:';

window.ehHashSenhaVonny = function(valor) {
    return typeof valor === 'string' && valor.indexOf(window._VN_PREFIXO_HASH) === 0 && valor.length >= 71;
};

window.gerarHashSenhaVonny = async function(textoPlano) {
    var str = String(textoPlano || '');
    if (!str) return '';
    if (window.ehHashSenhaVonny(str)) return str;

    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
        var bytes = new TextEncoder().encode('VN_SALT_2026_' + str);
        var digest = await window.crypto.subtle.digest('SHA-256', bytes);
        var hex = Array.from(new Uint8Array(digest)).map(function(b) {
            return b.toString(16).padStart(2, '0');
        }).join('');
        return window._VN_PREFIXO_HASH + hex;
    }

    var h1 = 0x811c9dc5;
    var h2 = 0x01000193;
    var entrada = 'VN_SALT_2026_' + str;
    for (var i = 0; i < entrada.length; i++) {
        var c = entrada.charCodeAt(i);
        h1 ^= c;
        h1 = Math.imul(h1, 0x01000193);
        h2 ^= (c + i);
        h2 = Math.imul(h2, 0x85ebca6b);
    }
    var fallbackHex = ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')).repeat(4);
    return window._VN_PREFIXO_HASH + fallbackHex;
};

window.verificarSenhaContraArmazenadaVonny = async function(senhaDigitada, senhaArmazenada) {
    var dig = String(senhaDigitada || '');
    var arm = String(senhaArmazenada || '');
    if (!dig || !arm) return false;
    if (window.ehHashSenhaVonny(arm)) {
        var hashDigitado = await window.gerarHashSenhaVonny(dig);
        return hashDigitado === arm;
    }
    return dig === arm;
};

window.blindarSenhasDefinitivasListaVonny = async function(lista) {
    if (!Array.isArray(lista)) return { lista: [], alterou: false };
    var alterou = false;
    var novaLista = [];

    for (var i = 0; i < lista.length; i++) {
        var conta = window.normalizarContaUsuarioVonny(lista[i]);
        if (!conta.exigirTrocaSenha) {
            if (conta.senha && !window.ehHashSenhaVonny(conta.senha)) {
                conta.senha = await window.gerarHashSenhaVonny(conta.senha);
                alterou = true;
            }
            var histBlindado = [];
            for (var j = 0; j < conta.historicoSenhas.length; j++) {
                var itemH = conta.historicoSenhas[j];
                if (itemH && !window.ehHashSenhaVonny(itemH)) {
                    histBlindado.push(await window.gerarHashSenhaVonny(itemH));
                    alterou = true;
                } else if (itemH) {
                    histBlindado.push(itemH);
                }
            }
            if (conta.senha && histBlindado[0] !== conta.senha) {
                histBlindado = histBlindado.filter(function(h) { return h !== conta.senha; });
                histBlindado.unshift(conta.senha);
            }
            conta.historicoSenhas = histBlindado.slice(0, 3);
        }
        novaLista.push(conta);
    }

    return { lista: novaLista, alterou: alterou };
};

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
    if (campoSenha) campoSenha.value = '••••••••••••';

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

window.realizarLoginVonny = async function(event) {
    if (event) event.preventDefault();
    var campoUsuario = document.getElementById('vnLoginUsuario');
    var campoSenha = document.getElementById('vnLoginSenha');
    var erroBox = document.getElementById('vnLoginErro');

    var usr = ((campoUsuario && campoUsuario.value) || '').trim();
    var pwd = (campoSenha && campoSenha.value) || '';

    var usuarios = window.obterUsuariosVonny();
    var candidato = usuarios.find(function(u) {
        return String(u.usuario || '').trim().toLowerCase() === usr.toLowerCase();
    });

    var senhaConfere = false;
    if (candidato) {
        senhaConfere = await window.verificarSenhaContraArmazenadaVonny(pwd, candidato.senha);
    }

    if (!candidato || !senhaConfere) {
        if (erroBox) {
            erroBox.textContent = 'Usuário ou senha inválidos.';
            erroBox.style.display = 'block';
        }
        return;
    }

    if (String(candidato.status || 'ATIVO').toUpperCase() !== 'ATIVO') {
        if (erroBox) {
            erroBox.textContent = 'Este usuário está INATIVO. Procure o Administrador.';
            erroBox.style.display = 'block';
        }
        return;
    }

    if (!candidato.exigirTrocaSenha && !window.ehHashSenhaVonny(candidato.senha)) {
        var idxMigrar = usuarios.findIndex(function(u) { return u.id === candidato.id; });
        if (idxMigrar !== -1) {
            var hashMig = await window.gerarHashSenhaVonny(pwd);
            usuarios[idxMigrar].senha = hashMig;
            usuarios[idxMigrar].historicoSenhas = [hashMig];
            window.salvarUsuariosVonny(usuarios);
        }
    }

    if (erroBox) {
        erroBox.style.display = 'none';
        erroBox.textContent = '';
    }

    sessionStorage.setItem(window._VN_SESSAO_KEY, JSON.stringify({
        id: candidato.id,
        usuario: candidato.usuario,
        nome: candidato.nome
    }));

    window.atualizarInterfaceSessaoVonny();
    window.registrarHistoricoVonny('ACESSO', 'Login realizado pelo usuário "' + candidato.usuario + '" (' + candidato.nome + ').', 'LOGIN');

    if (candidato.exigirTrocaSenha) {
        window.validarIndicadoresSenhaVonny();
        return;
    }

    var primeira = window.obterPrimeiraVisaoLiberadaVonny();
    if (primeira) {
        loadModule(primeira);
    }
};

window.estaNasUltimasTresSenhasVonny = async function(conta, senhaCandidata) {
    if (!conta) return false;
    var cand = String(senhaCandidata || '');
    if (!cand) return false;
    var hashCand = await window.gerarHashSenhaVonny(cand);

    var hist = Array.isArray(conta.historicoSenhas) ? conta.historicoSenhas.slice(0, 3) : [];
    if (conta.senha && hist.indexOf(conta.senha) === -1) {
        hist.unshift(conta.senha);
        hist = hist.slice(0, 3);
    }

    for (var i = 0; i < hist.length; i++) {
        var item = String(hist[i] || '');
        if (!item) continue;
        if (window.ehHashSenhaVonny(item)) {
            if (item === hashCand) return true;
        } else if (item === cand) {
            return true;
        }
    }
    return false;
};

window.registrarSenhaNoHistoricoVonny = async function(conta, novaSenhaHash) {
    var hist = Array.isArray(conta && conta.historicoSenhas) ? conta.historicoSenhas.slice() : [];
    if (conta && conta.senha) {
        var atualH = window.ehHashSenhaVonny(conta.senha)
            ? conta.senha
            : await window.gerarHashSenhaVonny(conta.senha);
        if (hist[0] !== atualH) {
            hist.unshift(atualH);
        }
    }
    var histNormalizado = [];
    for (var i = 0; i < hist.length; i++) {
        var item = hist[i];
        if (!item) continue;
        var h = window.ehHashSenhaVonny(item) ? item : await window.gerarHashSenhaVonny(item);
        if (h !== novaSenhaHash && histNormalizado.indexOf(h) === -1) {
            histNormalizado.push(h);
        }
    }
    histNormalizado.unshift(novaSenhaHash);
    return histNormalizado.slice(0, 3);
};

window.avaliarRegrasSenhaVonny = async function(novaSenha, conta) {
    var s = String(novaSenha || '');
    var repetida = s.length > 0 ? await window.estaNasUltimasTresSenhasVonny(conta, s) : true;
    return {
        tamanho: s.length >= 12,
        maiuscula: /[A-Z]/.test(s),
        minuscula: /[a-z]/.test(s),
        numero: /[0-9]/.test(s),
        especial: /[^A-Za-z0-9\s]/.test(s),
        diferenteUltimas3: s.length > 0 && !repetida
    };
};

window.validarIndicadoresSenhaVonny = async function() {
    var conta = window.obterSessaoAtualVonny();
    var nova = ((document.getElementById('vnNovaSenhaInput') || { value: '' }).value || '');
    var res = await window.avaliarRegrasSenhaVonny(nova, conta);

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

window.confirmarTrocaSenhaObrigatoriaVonny = async function(event) {
    if (event) event.preventDefault();
    var conta = window.obterSessaoAtualVonny();
    if (!conta) return;

    var novaInput = document.getElementById('vnNovaSenhaInput');
    var confInput = document.getElementById('vnConfirmarSenhaInput');
    var erroBox = document.getElementById('vnTrocaSenhaErro');

    var novaSenha = (novaInput && novaInput.value) || '';
    var confirmarSenha = (confInput && confInput.value) || '';
    var res = await window.avaliarRegrasSenhaVonny(novaSenha, conta);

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

    var senhaHash = await window.gerarHashSenhaVonny(novaSenha);
    var usuarios = window.obterUsuariosVonny();
    var idx = usuarios.findIndex(function(u) { return u.id === conta.id; });
    if (idx !== -1) {
        usuarios[idx].historicoSenhas = await window.registrarSenhaNoHistoricoVonny(usuarios[idx], senhaHash);
        usuarios[idx].senha = senhaHash;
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
    window.registrarHistoricoVonny('EDITAR', 'Usuário "' + conta.usuario + '" concluiu a troca obrigatória de senha (criptografada).', 'SEGURANCA');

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
            hintEl.textContent = 'Senha ativa já configurada (criptografada). Mantenha assim ou clique em Gerar Senha.';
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
        hintEl.textContent = 'Senha temporária pronta. Ao salvar, ela ficará visível na linha do usuário cadastrado até o 1º acesso.';
    }
    if (chkTroca) {
        chkTroca.checked = true;
    }
};

window.resetarSenhaUsuarioVonny = async function(idUsuario) {
    var usuarios = window.obterUsuariosVonny();
    var idx = usuarios.findIndex(function(u) { return u.id === idUsuario; });
    if (idx === -1) return;

    var alvo = usuarios[idx];
    if (!confirm('Resetar a senha do usuário "' + alvo.usuario + '" (' + (alvo.nome || '') + ')? A senha temporária aparecerá na linha do usuário cadastrado e ele deverá trocá-la no próximo acesso.')) {
        return;
    }

    var novaTemp = criarSenhaTemporariaAleatoria();
    var tentativas = 0;
    while ((await window.estaNasUltimasTresSenhasVonny(alvo, novaTemp)) && tentativas < 15) {
        novaTemp = criarSenhaTemporariaAleatoria();
        tentativas++;
    }

    var novaTempHash = await window.gerarHashSenhaVonny(novaTemp);
    usuarios[idx].historicoSenhas = await window.registrarSenhaNoHistoricoVonny(alvo, novaTempHash);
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
            senhaEl.placeholder = 'Senha ativa (criptografada)';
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
                ? 'Senha pessoal criptografada (SHA-256 irreversível).'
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

window.salvarUsuarioVonny = async function(event) {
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
            var trocaFinal = senhaDigitada ? true : exigirTroca;
            var senhaFinal = atualConta.senha;
            var historicoFinal = atualConta.historicoSenhas;

            if (senhaDigitada) {
                var hashNova = await window.gerarHashSenhaVonny(senhaDigitada);
                historicoFinal = await window.registrarSenhaNoHistoricoVonny(atualConta, hashNova);
                senhaFinal = trocaFinal ? senhaDigitada : hashNova;
            } else if (!trocaFinal && senhaFinal && !window.ehHashSenhaVonny(senhaFinal)) {
                senhaFinal = await window.gerarHashSenhaVonny(senhaFinal);
                historicoFinal = await window.registrarSenhaNoHistoricoVonny(atualConta, senhaFinal);
            }

            if (trocaFinal && senhaFinal && !window.ehHashSenhaVonny(senhaFinal)) {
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
        var hashInicial = await window.gerarHashSenhaVonny(senhaDigitada);
        var senhaArmazenadaNovo = exigirTroca ? senhaDigitada : hashInicial;

        var novoUsuario = {
            id: novoId,
            nome: nome,
            email: email,
            cargo: cargo,
            departamento: departamento,
            usuario: usuario,
            senha: senhaArmazenadaNovo,
            historicoSenhas: [hashInicial],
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
        if (typeof window.dispararEmailBoasVindasNovoUsuarioVonny === 'function') {
            window.dispararEmailBoasVindasNovoUsuarioVonny({
                nome: nome,
                email: email,
                usuario: usuario,
                cargo: cargo,
                departamento: departamento,
                senhaTemporaria: exigirTroca ? senhaDigitada : '',
                visoes: visoesSelecionadas
            });
        }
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
        if (u.exigirTrocaSenha && !window.ehHashSenhaVonny(u.senha)) {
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
            trocaBadge = '<span style="color:#10B981;font-size:11px;font-weight:600;"><i class="fa-solid fa-lock"></i> Criptografada (SHA-256)</span>';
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
                '<button type="button" onclick="window.resetarSenhaUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:rgba(245,158,11,0.18);color:#F59E0B;border:1px solid rgba(245,158,11,0.45);border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-rotate"></i> Resetar Senha</button>' +
                '<button type="button" onclick="window.excluirUsuarioVonny(' + idArg + ')" style="padding:4px 9px;background:rgba(239,68,68,0.15);color:#EF4444;border:1px solid rgba(239,68,68,0.4);border-radius:5px;cursor:pointer;font-size:11px;"><i class="fa-solid fa-trash"></i> Excluir</button>' +
            '</td>' +
        '</tr>';
    }).join('');
};
// #endregion

// #region 5. GESTÃO DE UNIDADES, LOJAS E CUSTOMIZAÇÕES DE CONTROLADORIA
window.obterLojasControladoriaVonny = function() {
    try {
        var raw = localStorage.getItem(window._VN_LOJAS_CUSTOM_KEY);
        var parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
};

window.salvarLojasControladoriaVonny = function(lista) {
    localStorage.setItem(window._VN_LOJAS_CUSTOM_KEY, JSON.stringify(Array.isArray(lista) ? lista : []));
};

window.initControladoriaLojasVonny = function() {
    var tbody = document.querySelector('#tabelaLojasVonny tbody');
    if (!tbody) return;

    var lojas = window.obterLojasControladoriaVonny();
    if (!lojas.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="padding:14px;text-align:center;opacity:0.7;">Nenhuma unidade cadastrada.</td></tr>';
        return;
    }

    tbody.innerHTML = lojas.map(function(l) {
        var idArg = escaparAtributoJs(l.id || l.codigo);
        return '<tr style="border-bottom:1px solid var(--border-color);">' +
            '<td style="padding:9px 12px;font-weight:700;">' + escaparHtmlEmail(l.codigo || '—') + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(l.nome || '—') + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(l.regional || '—') + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(l.gerente || '—') + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(l.status || 'Ativa') + '</td>' +
            '<td style="padding:9px 12px;">' + escaparHtmlEmail(l.observacao || '—') + '</td>' +
            '<td style="padding:9px 12px;white-space:nowrap;">' +
                '<button type="button" onclick="window.editarLojaControladoriaVonny(' + idArg + ')" style="padding:4px 9px;background:#3B82F6;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-pen"></i> Editar</button>' +
            '</td>' +
        '</tr>';
    }).join('');
};

window.abrirAgendaControladoria = function() {
    loadModule('controladoria-agenda');
};

window.abrirPainelLojas = function() {
    loadModule('controladoria-unidades');
};
// #endregion

// #region 6. CARREGAMENTO DINÂMICO DE MÓDULOS (UI MODULAR)
function loadModule(moduleName, event) {
    if (event && typeof event.preventDefault === 'function') {
        event.preventDefault();
    }

    if (moduleName !== 'inicio' && !window.usuarioTemVisaoVonny(moduleName)) {
        alert('Você não tem permissão para acessar este módulo.');
        return;
    }

    if (window.precisaTrocarSenhaVonny() && moduleName !== 'inicio') {
        alert('Por favor, conclua a troca obrigatória de senha antes de navegar pelo sistema.');
        return;
    }

    const container = document.getElementById('app-container');
    const headerTitle = document.getElementById('header-title');

    if (headerTitle) {
        headerTitle.innerText = titles[moduleName] || 'Intranet Corporativa';
    }

    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.parentElement) item.parentElement.classList.remove('active');
    });

    const navKey = moduleName.startsWith('controladoria') ? 'controladoria' : moduleName;
    const activeNav = document.getElementById('nav-' + navKey);
    if (activeNav) {
        activeNav.classList.add('active');
        if (activeNav.parentElement) activeNav.parentElement.classList.add('active');
    }

    if (moduleName === 'inicio') {
        container.innerHTML = `
            <div class="welcome-hero">
                <h2>Olá! É um prazer ter você aqui. ✨</h2>
                <p>Bem-vindo ao ambiente centralizado de inteligência operacional da <strong>Vonný Cosméticos</strong>. Utilize o menu lateral para acessar os módulos do seu departamento.</p>
            </div>
        `;
        window.registrarHistoricoVonny('ACESSO', 'Abriu a página Início.', 'INICIO');
        return;
    }

    if (moduleName === 'historico') {
        container.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
                <div class="section-title" style="margin-bottom:0;border-bottom:none;padding-bottom:0;">
                    <i class="fa-solid fa-clock-rotate-left"></i> Histórico de Acessos e Alterações
                </div>
                <button type="button" class="btn-voltar" onclick="loadModule('inicio', event)">
                    <i class="fa-solid fa-house"></i> Página Inicial
                </button>
            </div>
            <div style="border-bottom:2px solid var(--pink-light);margin-bottom:16px;"></div>
            <div class="breadcrumb">
                <i class="fa-solid fa-folder-tree"></i> Caminho: <span>Início</span> &gt; <span>Histórico</span>
            </div>
            <div style="background-color:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;overflow:hidden;">
                <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13px;">
                    <thead>
                        <tr style="background:rgba(228,40,126,0.1);border-bottom:1px solid var(--border-color);">
                            <th style="padding:10px 12px;">Data / Hora</th>
                            <th style="padding:10px 12px;">Usuário</th>
                            <th style="padding:10px 12px;">Ação</th>
                            <th style="padding:10px 12px;">Descrição</th>
                            <th style="padding:10px 12px;">Módulo</th>
                        </tr>
                    </thead>
                    <tbody id="vnHistoricoCorpo">
                        <tr><td colspan="5" style="padding:14px;text-align:center;opacity:0.7;">Carregando histórico...</td></tr>
                    </tbody>
                </table>
            </div>
        `;
        window.renderizarHistoricoVonny();
        window.registrarHistoricoVonny('ACESSO', 'Abriu o módulo de Histórico.', 'HISTORICO');
        return;
    }

    const paths = modulePaths[moduleName] || ['modules/' + moduleName + '.html'];

    function tentarCarregar(index) {
        if (index >= paths.length) {
            container.innerHTML = '<div class="welcome-hero"><h2>Módulo não encontrado</h2><p>O arquivo HTML correspondente a <strong>' + moduleName + '</strong> não foi localizado.</p></div>';
            return;
        }

        fetch(paths[index])
            .then(res => {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.text();
            })
            .then(html => {
                container.innerHTML = html;
                window.registrarHistoricoVonny('ACESSO', 'Abriu o módulo "' + moduleName + '".', moduleName.toUpperCase());

                if (moduleName === 'controladoria' || moduleName === 'controladoria-unidades') {
                    if (typeof window.initControladoriaLojasVonny === 'function') {
                        window.initControladoriaLojasVonny();
                    }
                }
                if (moduleName === 'administrativo') {
                    if (typeof window.renderizarUsuariosVonny === 'function') {
                        window.renderizarUsuariosVonny();
                    }
                    if (typeof window.renderizarPontosSalvamentoVonny === 'function') {
                        window.renderizarPontosSalvamentoVonny();
                    }
                }
            })
            .catch(() => {
                tentarCarregar(index + 1);
            });
    }

    tentarCarregar(0);
}
// #endregion

// #region 7. PONTOS DE SALVAMENTO E SNAPSHOTS DE DADOS
window.obterPontosSalvamentoVonny = function() {
    try {
        var raw = localStorage.getItem(window._VN_PONTOS_KEY);
        var parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
};

window.salvarPontosSalvamentoVonny = function(lista) {
    localStorage.setItem(window._VN_PONTOS_KEY, JSON.stringify(Array.isArray(lista) ? lista : []));
};

window.renderizarPontosSalvamentoVonny = function() {
    var corpo = document.getElementById('vnPontosSalvamentoCorpo');
    if (!corpo) return;

    var pontos = window.obterPontosSalvamentoVonny();
    if (!pontos.length) {
        corpo.innerHTML = '<tr><td colspan="4" style="padding:14px;text-align:center;opacity:0.7;">Nenhum ponto de salvamento fixado. Use o botão "Fixar Ponto de Salvamento" na Controladoria ou aqui.</td></tr>';
        return;
    }

    corpo.innerHTML = pontos.map(function(p) {
        var idArg = escaparAtributoJs(p.id);
        var qtdLojas = Array.isArray(p.lojas) ? p.lojas.length : 0;
        return '<tr style="border-bottom:1px solid var(--border-color);">' +
            '<td style="padding:9px 12px;font-size:12px;white-space:nowrap;">' + escaparHtmlEmail(p.dataHora) + '</td>' +
            '<td style="padding:9px 12px;font-weight:600;">' + escaparHtmlEmail(p.nome) + '</td>' +
            '<td style="padding:9px 12px;">' + qtdLojas + ' unidades salvas</td>' +
            '<td style="padding:9px 12px;white-space:nowrap;">' +
                '<button type="button" onclick="window.restaurarPontoSalvamentoVonny(' + idArg + ')" style="padding:4px 9px;background:#10B981;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:11px;margin-right:5px;"><i class="fa-solid fa-rotate-left"></i> Restaurar</button>' +
                '<button type="button" onclick="window.excluirPontoSalvamentoVonny(' + idArg + ')" style="padding:4px 9px;background:rgba(239,68,68,0.15);color:#EF4444;border:1px solid rgba(239,68,68,0.4);border-radius:5px;cursor:pointer;font-size:11px;"><i class="fa-solid fa-trash"></i> Excluir</button>' +
            '</td>' +
        '</tr>';
    }).join('');
};

window.fixarPontoSalvamentoVonny = function() {
    var nomePonto = prompt('Informe um nome descritivo para este ponto de salvamento:', 'Snapshot ' + new Date().toLocaleString('pt-BR'));
    if (!nomePonto) return;

    var pontos = window.obterPontosSalvamentoVonny();
    var novoPonto = {
        id: 'pto_' + Date.now(),
        dataHora: new Date().toLocaleString('pt-BR'),
        nome: nomePonto,
        lojas: window.obterLojasControladoriaVonny(),
        usuarios: window.obterUsuariosVonny()
    };

    pontos.unshift(novoPonto);
    window.salvarPontosSalvamentoVonny(pontos);
    window.renderizarPontosSalvamentoVonny();
    window.registrarHistoricoVonny('ADICIONAR', 'Fixou o ponto de salvamento "' + nomePonto + '".', 'BACKUP');
    alert('Ponto de salvamento fixado com sucesso!');
};

window.restaurarPontoSalvamentoVonny = function(idPonto) {
    var pontos = window.obterPontosSalvamentoVonny();
    var alvo = pontos.find(function(p) { return p.id === idPonto; });
    if (!alvo) return;

    if (!confirm('Deseja restaurar o estado "' + alvo.nome + '"? Os dados atuais serão substituídos pelas informações deste ponto.')) return;

    if (Array.isArray(alvo.lojas)) {
        window.salvarLojasControladoriaVonny(alvo.lojas);
    }
    if (Array.isArray(alvo.usuarios)) {
        window.salvarUsuariosVonny(alvo.usuarios);
    }

    window.renderizarPontosSalvamentoVonny();
    if (typeof window.initControladoriaLojasVonny === 'function') {
        window.initControladoriaLojasVonny();
    }
    window.registrarHistoricoVonny('EDITAR', 'Restaurou o ponto de salvamento "' + alvo.nome + '".', 'BACKUP');
    alert('Estado restaurado com sucesso!');
};

window.excluirPontoSalvamentoVonny = function(idPonto) {
    var pontos = window.obterPontosSalvamentoVonny();
    var novaLista = pontos.filter(function(p) { return p.id !== idPonto; });
    window.salvarPontosSalvamentoVonny(novaLista);
    window.renderizarPontosSalvamentoVonny();
    window.registrarHistoricoVonny('EXCLUIR', 'Excluiu um ponto de salvamento.', 'BACKUP');
};
// #endregion

// #region 8. EXPORTAÇÃO E IMPORTAÇÃO DE BACKUP COMPLETO (.JSON)
window.exportarBackupVonny = function() {
    var estadoCompleto = {
        versao: '2.6',
        ambiente: _VN_CFG.ambiente,
        geradoEm: new Date().toLocaleString('pt-BR'),
        lojas: window.obterLojasControladoriaVonny(),
        historico: window.obterHistoricoVonny(),
        pontosSalvamento: window.obterPontosSalvamentoVonny(),
        usuarios: window.obterUsuariosVonny()
    };

    var dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(estadoCompleto, null, 2));
    var downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', _VN_CFG.nomeArquivoBackup + new Date().toISOString().slice(0, 10) + '.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    window.registrarHistoricoVonny('EXPORTAR', 'Exportou backup completo do sistema em arquivo .json.', 'BACKUP');
};

window.importarBackupVonny = function(event) {
    var arquivo = event.target.files && event.target.files[0];
    if (!arquivo) return;

    var reader = new FileReader();
    reader.onload = async function(e) {
        try {
            var conteudo = JSON.parse(e.target.result);
            if (!conteudo || typeof conteudo !== 'object') {
                throw new Error('Arquivo JSON inválido.');
            }

            if (Array.isArray(conteudo.lojas)) {
                window.salvarLojasControladoriaVonny(conteudo.lojas);
            }
            if (Array.isArray(conteudo.historico)) {
                window.salvarHistoricoVonny(conteudo.historico);
            }
            if (Array.isArray(conteudo.pontosSalvamento)) {
                window.salvarPontosSalvamentoVonny(conteudo.pontosSalvamento);
            }
            if (Array.isArray(conteudo.usuarios)) {
                var usuariosImp = conteudo.usuarios;
                if (typeof window.blindarSenhasDefinitivasListaVonny === 'function') {
                    var resImp = await window.blindarSenhasDefinitivasListaVonny(usuariosImp);
                    usuariosImp = resImp.lista;
                }
                window.salvarUsuariosVonny(usuariosImp);
            }

            window.renderizarPontosSalvamentoVonny();
            if (typeof window.renderizarUsuariosVonny === 'function') {
                window.renderizarUsuariosVonny();
            }
            if (typeof window.initControladoriaLojasVonny === 'function') {
                window.initControladoriaLojasVonny();
            }

            window.registrarHistoricoVonny('IMPORTAR', 'Importou backup completo de arquivo .json (' + arquivo.name + ').', 'BACKUP');
            alert('Backup importado e sincronizado com sucesso!');
        } catch (err) {
            alert('Erro ao importar arquivo JSON: ' + err.message);
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(arquivo);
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

    window.enviarEstadoParaNuvemVonny = async function(acao, detalhe, lojaRef, forcar) {
        if (!urlValida(VN_SYNC_URL)) return false;
        if (!forcar && !_leituraInicialConcluida) return false;

        var usuariosLocais = lerArrayLocal(KEY_USUARIOS);
        var apenasAdminPadraoLocal = (usuariosLocais.length === 1 && usuariosLocais[0].id === 'usr_admin_padrao');
        if (!forcar && apenasAdminPadraoLocal && _qtdUsuariosRemotos > 1) {
            return false;
        }

        if (typeof window.blindarSenhasDefinitivasListaVonny === 'function' && usuariosLocais.length > 0) {
            var resBlind = await window.blindarSenhasDefinitivasListaVonny(usuariosLocais);
            if (resBlind.alterou) {
                usuariosLocais = resBlind.lista;
                salvarArrayLocalSilencioso(KEY_USUARIOS, usuariosLocais);
            }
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
            if (exibirAviso) alert('Configure a URL /exec no arquivo js/env.js antes de sincronizar.');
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
        .then(async function(data) {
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

            var precisouBlindarRemoto = false;
            if (Array.isArray(data.usuarios) && data.usuarios.length > 0) {
                var usuariosRemotos = data.usuarios;
                if (typeof window.blindarSenhasDefinitivasListaVonny === 'function') {
                    var resRemoto = await window.blindarSenhasDefinitivasListaVonny(usuariosRemotos);
                    usuariosRemotos = resRemoto.lista;
                    precisouBlindarRemoto = resRemoto.alterou;
                }
                salvarArrayLocalSilencioso(KEY_USUARIOS, usuariosRemotos);
            }

            try {
                _setItemOriginal(KEY_SYNC_META, JSON.stringify({
                    ultimaLeitura: new Date().toLocaleString('pt-BR'),
                    atualizadoEmNuvem: data.atualizadoEm || ''
                }));
            } catch (e) {}

            if (mudou) atualizarTelaSeAberta();
            if (precisouBlindarRemoto) {
                window.enviarEstadoParaNuvemVonny('BLINDAGEM_SENHAS', 'Converteu senhas definitivas em hash SHA-256.', 'SEGURANCA', true);
            }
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
