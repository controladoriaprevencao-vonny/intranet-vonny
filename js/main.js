// Consulta no Supabase segura para os demais usuários
var clienteDb = typeof obterClienteSupabase === 'function' ? obterClienteSupabase() : null;
if (!clienteDb) {
    if (erroBox) {
        erroBox.textContent = 'Erro de conexão com o Supabase.';
        erroBox.style.display = 'block';
    }
    return;
}

// Tenta buscar primeiro pelo campo 'usuario' e se não achar, tenta pelo 'email'
clienteDb
    .from('intranet_usuarios')
    .select('*')
    .eq('usuario', usuarioDigitado)
    .then(function(resUsuario) {
        var encontrado = resUsuario.data && resUsuario.data.length > 0 ? resUsuario.data[0] : null;

        if (encontrado) {
            validarEfetivarLogin(encontrado, senhaDigitada, erroBox);
        } else {
            // Se não achou por usuário, tenta por e-mail
            clienteDb
                .from('intranet_usuarios')
                .select('*')
                .eq('email', usuarioDigitado)
                .then(function(resEmail) {
                    var encontradoEmail = resEmail.data && resEmail.data.length > 0 ? resEmail.data[0] : null;
                    if (encontradoEmail) {
                        validarEfetivarLogin(encontradoEmail, senhaDigitada, erroBox);
                    } else {
                        if (erroBox) {
                            erroBox.textContent = 'Usuário ou senha inválidos.';
                            erroBox.style.display = 'block';
                        }
                    }
                })
                .catch(function() {
                    if (erroBox) {
                        erroBox.textContent = 'Erro ao validar acesso.';
                        erroBox.style.display = 'block';
                    }
                });
        }
    })
    .catch(function() {
        if (erroBox) {
            erroBox.textContent = 'Erro ao validar acesso.';
            erroBox.style.display = 'block';
        }
    });

    // Atalho de segurança para o Admin Master nunca falhar
    if ((usuarioDigitado === 'admin' || usuarioDigitado === 'admin@vonny.com.br') && senhaDigitada === '123') {
        var contaAdmin = {
            id: 'usr_admin_padrao',
            nome: 'Administrador Master',
            email: 'admin@vonny.com.br',
            usuario: 'admin',
            status: 'ATIVO',
            visoes: ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo']
        };

        sessionStorage.setItem('vn_sessao_ativa_v1', JSON.stringify({
            autenticado: true,
            usuario: 'admin',
            nome: 'Administrador Master',
            loginEm: new Date().toLocaleString('pt-BR')
        }));
        localStorage.setItem('vn_usuario_logado', JSON.stringify(contaAdmin));

        if (erroBox) { erroBox.style.display = 'none'; erroBox.textContent = ''; }
        if (campoSenha) campoSenha.value = '';
        if (typeof window.atualizarInterfaceSessaoVonny === 'function') window.atualizarInterfaceSessaoVonny();
        
        window.location.reload();
        return;
    }

    // Consulta no Supabase para os demais usuários
    var clienteDb = typeof obterClienteSupabase === 'function' ? obterClienteSupabase() : null;
    if (!clienteDb) {
        if (erroBox) {
            erroBox.textContent = 'Erro de conexão com o Supabase.';
            erroBox.style.display = 'block';
        }
        return;
    }

    clienteDb
        .from('intranet_usuarios')
        .select('*')
        .or('email.eq.' + usuarioDigitado + ',usuario.eq.' + usuarioDigitado)
        .single()
        .then(function(response) {
            var encontrado = response.data;
            var erro = response.error;

            if (erro || !encontrado || String(encontrado.senha || '') !== senhaDigitada) {
                if (erroBox) {
                    erroBox.textContent = 'Usuário ou senha inválidos.';
                    erroBox.style.display = 'block';
                }
                return;
            }

            sessionStorage.setItem('vn_sessao_ativa_v1', JSON.stringify({
                autenticado: true,
                usuario: encontrado.usuario || encontrado.email,
                nome: encontrado.nome || encontrado.usuario,
                loginEm: new Date().toLocaleString('pt-BR')
            }));
            localStorage.setItem('vn_usuario_logado', JSON.stringify(encontrado));

            window.location.reload();
        })
        .catch(function(err) {
            console.error('Erro na consulta:', err);
            if (erroBox) {
                erroBox.textContent = 'Usuário ou senha inválidos.';
                erroBox.style.display = 'block';
            }
        });
};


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
window._VN_LIMITE_HISTORICO_SENHAS = 3;
window._VN_SENHA_EDITADA_NO_FORM = false;
window._VN_VALIDADE_CODIGO_MS = 10 * 60 * 1000;
window._VN_CODIGOS_VERIFICACAO = {};
window._VN_EMAIL_REMETENTE = 'controladoriaprevencao@gmail.com';
window._VN_EMAIL_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbyn6H4r_WOwUKGch9WwpESbEOflyZuBcM8CfFRjiptDkQcebOLY9JCECTzsHDaN3xUN/exec';
window._VN_BOAS_VINDAS_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbyn6H4r_WOwUKGch9WwpESbEOflyZuBcM8CfFRjiptDkQcebOLY9JCECTzsHDaN3xUN/exec';
window._VN_SERAFIM_LOGO_URL = 'https://github.com/controladoriaprevencao-vonny/vonny-foto-email/blob/main/joinha%20circulo%20branco.jpeg?raw=true';
window._VN_SERAFIM_LOGO_BASE64 = '';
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
    return JSON.stringify(String(val == null ? '' : val)).replace(/"/g, '&quot;');
}

function obterSrcAvatarSerafimEmail() {
    var logoUrl = String(window._VN_SERAFIM_LOGO_URL || '').trim();
    return /^https?:\/\//i.test(logoUrl) ? logoUrl : '';
}

/* #endregion */

/* ==========================================================================
   #region 3. E-MAIL DE BOAS-VINDAS (SERAFIM)
   ========================================================================== */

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

    // --- DETECÇÃO DINÂMICA DE AMBIENTE (HOMOLOGAÇÃO vs PRODUÇÃO) ---
    var urlAtual = window.location.href;
    var ehHomologacao = urlAtual.includes('01_homologacao');

    var linkIntranet = ehHomologacao 
        ? 'https://controladoriaprevencao-vonny.github.io/intranet-vonny/01_homologacao/' 
        : 'https://controladoriaprevencao-vonny.github.io/intranet-vonny/';

    var nomeAmbiente = ehHomologacao ? 'Ambiente de Homologação' : 'Ambiente de Produção';
    var rotuloBotao = ehHomologacao ? 'Acessar Intranet (Homologação)' : 'Acessar Intranet (Produção)';

    var assunto = 'Boas-vindas à Controladoria / Prevenção de Perdas / Inventários — Vonný Cosméticos (' + (ehHomologacao ? 'Homologação' : 'Produção') + ')';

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
        '<meta name="color-scheme" content="light dark">' +
        '<meta name="supported-color-schemes" content="light dark">' +
        '<style>' +
            ':root { color-scheme: light dark; supported-color-schemes: light dark; }' +
            '@media (prefers-color-scheme: dark) {' +
                'body, .vonny-email-wrap, .vonny-email-card { background-color: #121212 !important; color: #e0e0e0 !important; }' +
                '.vonny-email-card { border-color: #3a1c2d !important; }' +
                '.vonny-email-header { background-color: #1a1a1a !important; color: #F34691 !important; border-bottom: 2px solid #E4287E !important; }' +
                '.vonny-email-header-title, .vonny-email-header-sub { color: #F34691 !important; }' +
                '.vonny-email-badge { background-color: #3a1c2d !important; color: #FFD2E9 !important; border: 1px solid #F34691 !important; }' +
                '.vonny-email-divider { background-color: #E4287E !important; }' +
                '.vonny-email-box, .vonny-email-footer { background-color: #1e1e1e !important; color: #e0e0e0 !important; border-color: #333333 !important; }' +
                '.vonny-email-text, .vonny-email-sub { color: #e0e0e0 !important; }' +
                '.vonny-email-accent { color: #F34691 !important; }' +
                '.vonny-email-pill { background-color: #3a1c2d !important; color: #FFD2E9 !important; border: 1px solid #F34691 !important; }' +
                '.vonny-email-avatar { border-color: #F34691 !important; background-color: #1e1e1e !important; }' +
            '}' +
        '</style>' +
        '<div class="vonny-email-wrap" bgcolor="#FFFFFF" style="background-color:#FFFFFF;color:#555555;padding:20px 12px;font-family:Roboto,Arial,sans-serif;">' +
            '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#FFFFFF" class="vonny-email-card" style="max-width:620px;margin:0 auto;background-color:#FFFFFF;color:#555555;border:1px solid #FFD2E9;border-radius:12px;overflow:hidden;">' +
                '<tr>' +
                    '<td bgcolor="#E83B84" class="vonny-email-header" style="background-color:#E83B84;padding:18px 24px;color:#FFFFFF;">' +
                        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">' +
                            '<tr>' +
                                '<td valign="middle" style="color:#FFFFFF;">' +
                                    '<div class="vonny-email-header-sub" style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#FFFFFF;font-family:Roboto,Arial,sans-serif;">VONNÝ COSMÉTICOS • ' + nomeAmbiente.toUpperCase() + '</div>' +
                                    '<div class="vonny-email-header-title" style="font-size:18px;font-weight:700;text-transform:uppercase;color:#FFFFFF;margin-top:4px;font-family:Roboto,Arial,sans-serif;">BOAS-VINDAS AO SISTEMA</div>' +
                                '</td>' +
                                '<td valign="middle" align="right">' +
                                    '<span class="vonny-email-badge" style="display:inline-block;background-color:#F34691;color:#FFFFFF;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:Roboto,Arial,sans-serif;">CADASTRO ATIVO</span>' +
                                '</td>' +
                            '</tr>' +
                        '</table>' +
                    '</td>' +
                '</tr>' +
                '<tr>' +
                    '<td bgcolor="#E4287E" class="vonny-email-divider" style="height:3px;background-color:#E4287E;font-size:0;line-height:0;">&nbsp;</td>' +
                '</tr>' +
                '<tr>' +
                    '<td bgcolor="#FFFFFF" class="vonny-email-wrap" style="padding:24px;background-color:#FFFFFF;color:#555555;">' +
                        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#F5F5F5" class="vonny-email-box" style="background-color:#F5F5F5;color:#555555;border:1px solid #FFD2E9;border-radius:10px;margin-bottom:18px;">' +
                            '<tr>' +
                                '<td bgcolor="#F5F5F5" class="vonny-email-box" style="padding:16px;background-color:#F5F5F5;color:#555555;">' +
                                    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">' +
                                        '<tr>' +
                                            blocoAvatarHtml +
                                            '<td valign="top" bgcolor="#F5F5F5" class="vonny-email-box vonny-email-text" style="background-color:#F5F5F5;color:#555555;font-family:Roboto,Arial,sans-serif;">' +
                                                '<div class="vonny-email-accent" style="margin:0 0 8px 0;font-size:17px;font-weight:700;color:#E4287E;text-transform:uppercase;font-family:Roboto,Arial,sans-serif;">OLÁ, ' + escaparHtmlEmail(nome.toUpperCase()) + '!</div>' +
                                                '<p class="vonny-email-text" style="margin:0 0 8px 0;font-size:13px;line-height:1.55;color:#555555;font-family:Roboto,Arial,sans-serif;">' +
                                                    'Que alegria ter você com a gente! Seu acesso foi cadastrado no sistema de <strong class="vonny-email-text" style="color:#555555;">Controladoria / Prevenção de Perdas / Inventários</strong> da <strong class="vonny-email-text" style="color:#555555;">Vonný Cosméticos</strong> (' + nomeAmbiente + ').' +
                                                '</p>' +
                                                '<p class="vonny-email-text" style="margin:0;font-size:13px;line-height:1.55;color:#555555;font-family:Roboto,Arial,sans-serif;">' +
                                                    'Conte com a nossa equipe no dia a dia para cuidar dos processos e fortalecer nossos resultados.' +
                                                '</p>' +
                                            '</td>' +
                                        '</tr>' +
                                    '</table>' +
                                '</td>' +
                            '</tr>' +
                        '</table>' +
                        '<div bgcolor="#F5F5F5" class="vonny-email-box vonny-email-text" style="background-color:#F5F5F5;border:1px solid #FFD2E9;border-radius:10px;padding:16px;margin-bottom:16px;color:#555555;">' +
                            '<div class="vonny-email-accent" style="font-size:12px;font-weight:700;color:#E4287E;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;font-family:Roboto,Arial,sans-serif;">DADOS DO SEU ACESSO</div>' +
                            '<div class="vonny-email-text" style="font-size:13px;line-height:1.75;color:#555555;font-family:Roboto,Arial,sans-serif;">' +
                                '<div><strong class="vonny-email-text" style="color:#555555;">Nome:</strong> ' + escaparHtmlEmail(nome) + '</div>' +
                                '<div><strong class="vonny-email-text" style="color:#555555;">E-mail:</strong> ' + escaparHtmlEmail(email || '[preencher]') + '</div>' +
                                '<div><strong class="vonny-email-text" style="color:#555555;">Usuário (login):</strong> ' + escaparHtmlEmail(usuarioLogin || '[preencher]') + '</div>' +
                                '<div><strong class="vonny-email-text" style="color:#555555;">Cargo:</strong> ' + escaparHtmlEmail(cargo) + '</div>' +
                                '<div><strong class="vonny-email-text" style="color:#555555;">Departamento:</strong> ' + escaparHtmlEmail(departamento) + '</div>' +
                                (senhaTemp ? '<div><strong class="vonny-email-text" style="color:#555555;">Senha temporária:</strong> <span class="vonny-email-pill" style="display:inline-block;background-color:#FFD2E9;color:#E4287E;padding:1px 7px;border-radius:4px;font-weight:700;font-family:Roboto,Arial,sans-serif;">' + escaparHtmlEmail(senhaTemp) + '</span></div>' : '') +
                                '<div><strong class="vonny-email-text" style="color:#555555;">Visões liberadas:</strong> ' + escaparHtmlEmail(visoesRotulos.join(', ') || 'Início') + '</div>' +
                            '</div>' +
                        '</div>' +
                        
                        /* --- BOTÃO DE ACESSO AO SISTEMA DINÂMICO --- */
                        '<div style="text-align:center;margin:24px 0 16px 0;">' +
                            '<a href="' + linkIntranet + '" target="_blank" style="background-color:#E4287E;color:#ffffff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:bold;font-size:14px;display:inline-block;box-shadow:0 4px 10px rgba(228,40,126,0.3);font-family:Roboto,Arial,sans-serif;">' +
                                '🚀 ' + rotuloBotao +
                            '</a>' +
                        '</div>' +
                        '<div style="text-align:center;margin-bottom:16px;font-size:11px;color:#777777;">' +
                            'Link direto: <a href="' + linkIntranet + '" target="_blank" style="color:#E4287E;word-break:break-all;">' + linkIntranet + '</a>' +
                        '</div>' +
                        /* ------------------------------------------ */

                        '<p class="vonny-email-text" style="margin:0;font-size:12px;line-height:1.55;color:#555555;font-family:Roboto,Arial,sans-serif;">' +
                            'No seu primeiro acesso, caso uma senha temporária tenha sido informada, o sistema pedirá a troca por uma senha segura e a confirmação do código enviado ao seu e-mail.' +
                        '</p>' +
                    '</td>' +
                '</tr>' +
                '<tr>' +
                    '<td bgcolor="#F5F5F5" class="vonny-email-footer vonny-email-text" style="background-color:#F5F5F5;border-top:1px solid #FFD2E9;padding:12px 24px;font-size:11px;color:#555555;text-align:center;font-family:Roboto,Arial,sans-serif;">' +
                        '<strong class="vonny-email-accent" style="color:#E4287E;">Vonný Cosméticos</strong> • Controladoria / Prevenção de Perdas / Inventários (' + nomeAmbiente + ')' +
                    '</td>' +
                '</tr>' +
            '</table>' +
        '</div>';

    var texto =
        'VONNÝ COSMÉTICOS — BOAS-VINDAS AO SISTEMA (' + nomeAmbiente.toUpperCase() + ')\n' +
        'Controladoria / Prevenção de Perdas / Inventários\n\n' +
        'Olá, ' + nome + '! Que alegria ter você com a gente!\n' +
        'Seu acesso foi cadastrado no sistema de Controladoria / Prevenção de Perdas / Inventários da Vonný Cosméticos.\n\n' +
        'Acesse o sistema pelo link:\n' + linkIntranet + '\n\n' +
        'Dados do seu acesso:\n' +
        '- Nome: ' + nome + '\n' +
        '- E-mail: ' + (email || '[preencher]') + '\n' +
        '- Usuário (login): ' + (usuarioLogin || '[preencher]') + '\n' +
        '- Cargo: ' + cargo + '\n' +
        '- Departamento: ' + departamento + '\n' +
        (senhaTemp ? '- Senha temporária: ' + senhaTemp + '\n' : '') +
        '- Visões liberadas: ' + (visoesRotulos.join(', ') || 'Início') + '\n\n' +
        'Vonný Cosméticos • Controladoria / Prevenção de Perdas / Inventários';

    return {
        remetente: remetente,
        para: email,
        assunto: assunto,
        html: html,
        texto: texto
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
            body: JSON.stringify({
                remetente: payloadEmail.remetente,
                para: payloadEmail.para,
                assunto: payloadEmail.assunto,
                html: payloadEmail.html,
                texto: payloadEmail.texto,
                usuario: {
                    nome: u.nome || '',
                    email: emailDestino,
                    usuario: u.usuario || '',
                    cargo: u.cargo || '',
                    departamento: u.departamento || '',
                    visoes: Array.isArray(u.visoes) ? u.visoes : []
                }
            })
        }).catch(function(err) {
            console.error('Erro ao disparar webhook de boas-vindas:', err);
        });
    }

    window.registrarHistoricoVonny(
        'ACESSO',
        'Disparo automático de boas-vindas (' + payloadEmail.remetente + ' -> ' + emailDestino + ') para o usuário "' + (u.usuario || '') + '" no sistema Controladoria / Prevenção de Perdas / Inventários.',
        'USUARIOS'
    );
};

window.reenviarEmailUsuarioVonny = function(idUsuario) {
    var usuarios = window.obterUsuariosVonny();
    var alvo = usuarios.find(function(u) { return u.id === idUsuario; });
    if (!alvo) {
        alert('Usuário não encontrado.');
        return;
    }

    var emailDestino = String(alvo.email || '').trim();
    if (!emailDestino) {
        alert('Este usuário não possui e-mail cadastrado. Edite o cadastro para informar um e-mail.');
        return;
    }

    if (!confirm('Reenviar o e-mail de boas-vindas para "' + emailDestino + '" (' + (alvo.nome || alvo.usuario) + ')?')) {
        return;
    }

    window.dispararEmailBoasVindasNovoUsuarioVonny({
        nome: alvo.nome || alvo.usuario,
        email: emailDestino,
        usuario: alvo.usuario,
        cargo: alvo.cargo || '',
        departamento: alvo.departamento || '',
        senhaTemporaria: alvo.exigirTrocaSenha ? (alvo.senha || '') : '',
        visoes: Array.isArray(alvo.visoes) ? alvo.visoes : []
    });

    window.registrarHistoricoVonny(
        'ACESSO',
        'Reenviou manualmente o e-mail de boas-vindas para "' + emailDestino + '" (usuário "' + (alvo.usuario || '') + '").',
        'USUARIOS'
    );

    alert('E-mail de boas-vindas reenviado para ' + emailDestino + '!');
};

/* #endregion */

/* ==========================================================================
   #region 4. CONTAS, SESSÃO, PERMISSÕES E FORÇA DE SENHA
   ========================================================================== */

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

/* #endregion */

/* ==========================================================================
   #region 5. CAPTCHA ANTI-ROBÔ E CÓDIGO DE VERIFICAÇÃO POR E-MAIL
   ========================================================================== */

function desenharCaptchaTextoCanvas(texto) {
    var canvas = document.getElementById('vnCaptchaTextoCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var w = canvas.width;
    var h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);

    for (var i = 0; i < 8; i++) {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(96, 165, 250, 0.35)' : 'rgba(244, 114, 182, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(Math.random() * w, Math.random() * h);
        ctx.lineTo(Math.random() * w, Math.random() * h);
        ctx.stroke();
    }

    for (var p = 0; p < 35; p++) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }

    ctx.font = 'bold 22px ui-monospace, Menlo, Consolas, monospace';
    ctx.textBaseline = 'middle';
    var passo = (w - 24) / Math.max(texto.length, 1);
    for (var c = 0; c < texto.length; c++) {
        var ch = texto.charAt(c);
        var ang = (Math.random() - 0.5) * 0.38;
        var px = 14 + c * passo + (Math.random() - 0.5) * 4;
        var py = h / 2 + (Math.random() - 0.5) * 6;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.fillStyle = c % 2 === 0 ? '#F9FAFB' : '#93C5FD';
        ctx.fillText(ch, 0, 0);
        ctx.restore();
    }
}

window.gerarDesafioCaptchaVonny = function(modoEscolhido) {
    var modo = modoEscolhido || window._VN_CAPTCHA_ESTADO.modo || 'texto';
    window._VN_CAPTCHA_ESTADO.modo = modo;
    window._VN_CAPTCHA_ESTADO.resolvido = false;
    window._VN_CAPTCHA_ESTADO.selecionados = [];

    var btnTexto = document.getElementById('vnBtnModoCaptchaTexto');
    var btnImg = document.getElementById('vnBtnModoCaptchaImg');
    var boxTexto = document.getElementById('vnCaptchaPainelTexto');
    var boxImg = document.getElementById('vnCaptchaPainelImagem');
    var statusEl = document.getElementById('vnCaptchaStatus');

    if (btnTexto) {
        btnTexto.style.background = modo === 'texto' ? '#3B82F6' : 'transparent';
        btnTexto.style.color = modo === 'texto' ? '#fff' : 'inherit';
    }
    if (btnImg) {
        btnImg.style.background = modo === 'imagem' ? '#3B82F6' : 'transparent';
        btnImg.style.color = modo === 'imagem' ? '#fff' : 'inherit';
    }
    if (boxTexto) boxTexto.style.display = modo === 'texto' ? 'block' : 'none';
    if (boxImg) boxImg.style.display = modo === 'imagem' ? 'block' : 'none';
    if (statusEl) {
        statusEl.style.color = '#9CA3AF';
        statusEl.innerHTML = '<i class="fa-regular fa-circle-question"></i> Verificação pendente: conclua o desafio "Não sou um robô".';
    }

    if (modo === 'texto') {
        var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        var cod = '';
        for (var i = 0; i < 6; i++) {
            cod += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        window._VN_CAPTCHA_ESTADO.codigoTexto = cod;
        var inp = document.getElementById('vnCaptchaTextoInput');
        if (inp) inp.value = '';
        desenharCaptchaTextoCanvas(cod);
    } else {
        var catalogo = [
            { nome: 'Chave', icone: 'fa-key' },
            { nome: 'Estrela', icone: 'fa-star' },
            { nome: 'Coração', icone: 'fa-heart' },
            { nome: 'Escudo', icone: 'fa-shield-halved' },
            { nome: 'Sol', icone: 'fa-sun' },
            { nome: 'Caixa', icone: 'fa-box-open' }
        ];
        var alvo = catalogo[Math.floor(Math.random() * catalogo.length)];
        window._VN_CAPTCHA_ESTADO.alvoNome = alvo.nome;
        window._VN_CAPTCHA_ESTADO.alvoIcone = alvo.icone;

        var grade = [];
        for (var k = 0; k < 2; k++) grade.push(alvo);
        while (grade.length < 6) {
            var cand = catalogo[Math.floor(Math.random() * catalogo.length)];
            var jaTemAlvo = grade.filter(function(item) { return item.nome === alvo.nome; }).length;
            if (cand.nome === alvo.nome && jaTemAlvo >= 2) continue;
            grade.push(cand);
        }
        for (var j = grade.length - 1; j > 0; j--) {
            var r = Math.floor(Math.random() * (j + 1));
            var tmp = grade[j];
            grade[j] = grade[r];
            grade[r] = tmp;
        }

        var instrucaoEl = document.getElementById('vnCaptchaImgInstrucao');
        if (instrucaoEl) {
            instrucaoEl.innerHTML = 'Selecione os <strong>2 quadrados</strong> com o ícone de <strong>' + escaparHtmlEmail(alvo.nome) + '</strong>:';
        }

        var gridEl = document.getElementById('vnCaptchaImgGrid');
        if (gridEl) {
            gridEl.innerHTML = grade.map(function(item, idx) {
                return '<button type="button" data-idx="' + idx + '" data-nome="' + escaparHtmlEmail(item.nome) + '" onclick="window.alternarTileCaptchaImagemVonny(this)" style="padding:12px 6px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-card);color:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;font-weight:600;">' +
                    '<i class="fa-solid ' + escaparHtmlEmail(item.icone) + '" style="font-size:18px;"></i>' +
                    '<span>' + escaparHtmlEmail(item.nome) + '</span>' +
                '</button>';
            }).join('');
        }
    }
};

window.alternarTileCaptchaImagemVonny = function(btn) {
    if (!btn) return;
    var idx = Number(btn.getAttribute('data-idx'));
    var sel = window._VN_CAPTCHA_ESTADO.selecionados;
    var pos = sel.indexOf(idx);

    if (pos !== -1) {
        sel.splice(pos, 1);
        btn.style.borderColor = 'var(--border-color)';
        btn.style.background = 'var(--bg-card)';
    } else {
        if (sel.length >= 2) {
            var primeiroIdx = sel.shift();
            var antBtn = document.querySelector('#vnCaptchaImgGrid button[data-idx="' + primeiroIdx + '"]');
            if (antBtn) {
                antBtn.style.borderColor = 'var(--border-color)';
                antBtn.style.background = 'var(--bg-card)';
            }
        }
        sel.push(idx);
        btn.style.borderColor = '#3B82F6';
        btn.style.background = 'rgba(59, 130, 246, 0.18)';
    }

    window.validarCaptchaInterativoVonny();
};

window.validarCaptchaInterativoVonny = function() {
    var statusEl = document.getElementById('vnCaptchaStatus');
    var modo = window._VN_CAPTCHA_ESTADO.modo;
    var ok = false;

    if (modo === 'texto') {
        var inp = document.getElementById('vnCaptchaTextoInput');
        var digitado = inp ? String(inp.value || '').trim().toUpperCase() : '';
        ok = digitado.length > 0 && digitado === window._VN_CAPTCHA_ESTADO.codigoTexto;
    } else {
        var sel = window._VN_CAPTCHA_ESTADO.selecionados || [];
        var alvoNome = window._VN_CAPTCHA_ESTADO.alvoNome;
        if (sel.length === 2) {
            var b1 = document.querySelector('#vnCaptchaImgGrid button[data-idx="' + sel[0] + '"]');
            var b2 = document.querySelector('#vnCaptchaImgGrid button[data-idx="' + sel[1] + '"]');
            var n1 = b1 ? b1.getAttribute('data-nome') : '';
            var n2 = b2 ? b2.getAttribute('data-nome') : '';
            ok = (n1 === alvoNome && n2 === alvoNome);
        }
    }

    window._VN_CAPTCHA_ESTADO.resolvido = ok;
    if (statusEl) {
        if (ok) {
            statusEl.style.color = '#10B981';
            statusEl.innerHTML = '<i class="fa-solid fa-circle-check"></i> Verificação "Não sou um robô" concluída.';
        } else {
            statusEl.style.color = '#9CA3AF';
            statusEl.innerHTML = '<i class="fa-regular fa-circle-question"></i> Verificação pendente: conclua o desafio "Não sou um robô".';
        }
    }
    return ok;
};

function garantirControlesCodigoEmailNaTrocaSenha() {
    var trocaOverlay = document.getElementById('vnTrocaSenhaOverlay');
    if (!trocaOverlay) return;

    var conta = window.obterContaLogadaVonny();
    var emailConta = (conta && conta.email) ? String(conta.email).trim() : '';

    var infoEmailEl = document.getElementById('vnTrocaEmailDestino');
    if (!infoEmailEl) {
        var sub = document.getElementById('vnTrocaSenhaSubtitulo');
        infoEmailEl = document.createElement('div');
        infoEmailEl.id = 'vnTrocaEmailDestino';
        infoEmailEl.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius:7px;background:rgba(59,130,246,0.12);border:1px solid rgba(59,130,246,0.35);font-size:12px;line-height:1.45;';
        if (sub && sub.parentNode) {
            sub.parentNode.insertBefore(infoEmailEl, sub.nextSibling);
        }
    }

    if (infoEmailEl) {
        infoEmailEl.innerHTML = emailConta
            ? '<i class="fa-solid fa-envelope"></i> Código será enviado para: <strong>' + escaparHtmlEmail(emailConta) + '</strong>'
            : '<i class="fa-solid fa-triangle-exclamation" style="color:#F59E0B;"></i> Nenhum e-mail cadastrado nesta conta. Solicite ao Administrador o cadastro do seu e-mail.';
    }

    var form = trocaOverlay.querySelector('form');
    var inputNova = document.getElementById('vnNovaSenhaInput');
    var containerAlvo = inputNova ? (inputNova.closest('.vn-login-field') || inputNova.closest('.vn-user-field') || inputNova.parentNode) : null;

    var campoCodigo = document.getElementById('vnCodigoEmailTrocaSenha');
    if (!campoCodigo) {
        var blocoCodigo = document.createElement('div');
        blocoCodigo.id = 'vnBlocoCodigoEmailTrocaSenha';
        blocoCodigo.style.cssText = 'margin:10px 0;padding:10px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-main);';
        blocoCodigo.innerHTML =
            '<label for="vnCodigoEmailTrocaSenha" style="display:block;font-size:12px;font-weight:600;margin-bottom:6px;">Código enviado para o e-mail</label>' +
            '<div style="display:flex;gap:8px;align-items:center;">' +
                '<input type="text" id="vnCodigoEmailTrocaSenha" maxlength="8" autocomplete="one-time-code" placeholder="Digite o código de 6 dígitos" style="flex:1;padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-card);color:inherit;font-size:13px;letter-spacing:2px;font-weight:700;">' +
                '<button type="button" id="vnBtnEnviarCodigoEmail" onclick="window.enviarCodigoVerificacaoEmailVonny()" style="padding:8px 12px;background:#3B82F6;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:12px;font-weight:600;white-space:nowrap;">' +
                    '<i class="fa-solid fa-paper-plane"></i> Enviar Código' +
                '</button>' +
            '</div>' +
            '<div id="vnStatusEnvioCodigoEmail" style="margin-top:6px;font-size:11px;opacity:0.85;"></div>';

        if (form && containerAlvo && containerAlvo.parentNode) {
            containerAlvo.parentNode.insertBefore(blocoCodigo, containerAlvo);
        } else if (form) {
            form.insertBefore(blocoCodigo, form.firstChild);
        }
    }

    var blocoCaptcha = document.getElementById('vnBlocoCaptchaTrocaSenha');
    if (!blocoCaptcha && form) {
        blocoCaptcha = document.createElement('div');
        blocoCaptcha.id = 'vnBlocoCaptchaTrocaSenha';
        blocoCaptcha.style.cssText = 'margin:10px 0;padding:10px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-main);';
        blocoCaptcha.innerHTML =
            '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
                '<span style="font-size:12px;font-weight:700;"><i class="fa-solid fa-robot"></i> Não sou um robô</span>' +
                '<div style="display:flex;gap:6px;align-items:center;">' +
                    '<button type="button" id="vnBtnModoCaptchaTexto" onclick="window.gerarDesafioCaptchaVonny(\'texto\')" style="padding:4px 8px;border-radius:5px;border:1px solid var(--border-color);cursor:pointer;font-size:11px;font-weight:600;">Letras e Números</button>' +
                    '<button type="button" id="vnBtnModoCaptchaImg" onclick="window.gerarDesafioCaptchaVonny(\'imagem\')" style="padding:4px 8px;border-radius:5px;border:1px solid var(--border-color);cursor:pointer;font-size:11px;font-weight:600;">Clicar em Imagens</button>' +
                    '<button type="button" onclick="window.gerarDesafioCaptchaVonny()" title="Novo desafio" style="padding:4px 8px;border-radius:5px;border:1px solid var(--border-color);background:transparent;color:inherit;cursor:pointer;font-size:11px;"><i class="fa-solid fa-rotate"></i></button>' +
                '</div>' +
            '</div>' +
            '<div id="vnCaptchaPainelTexto">' +
                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                    '<canvas id="vnCaptchaTextoCanvas" width="160" height="44" style="border-radius:6px;border:1px solid var(--border-color);display:block;"></canvas>' +
                    '<input type="text" id="vnCaptchaTextoInput" maxlength="8" autocomplete="off" oninput="window.validarCaptchaInterativoVonny()" placeholder="Digite o código" style="flex:1;min-width:120px;padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-card);color:inherit;font-size:13px;letter-spacing:2px;font-weight:700;text-transform:uppercase;">' +
                '</div>' +
            '</div>' +
            '<div id="vnCaptchaPainelImagem" style="display:none;">' +
                '<div id="vnCaptchaImgInstrucao" style="font-size:12px;margin-bottom:8px;"></div>' +
                '<div id="vnCaptchaImgGrid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;"></div>' +
            '</div>' +
            '<div id="vnCaptchaStatus" style="margin-top:8px;font-size:11px;font-weight:600;"></div>';

        var submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn && submitBtn.parentNode) {
            submitBtn.parentNode.insertBefore(blocoCaptcha, submitBtn);
        } else {
            form.appendChild(blocoCaptcha);
        }
        window.gerarDesafioCaptchaVonny('texto');
    }
}

window.enviarCodigoVerificacaoEmailVonny = function() {
    var conta = window.obterContaLogadaVonny();
    var statusEl = document.getElementById('vnStatusEnvioCodigoEmail');
    var erroBox = document.getElementById('vnTrocaSenhaErro');

    if (!conta) {
        alert('Sessão inválida. Faça login novamente.');
        return;
    }

    var emailDestino = String(conta.email || '').trim();
    if (!emailDestino) {
        if (erroBox) {
            erroBox.textContent = 'Este usuário não possui e-mail cadastrado. Peça ao Administrador para preencher o campo E-mail.';
            erroBox.style.display = 'block';
        }
        return;
    }

    var codigo = String(Math.floor(100000 + Math.random() * 900000));
    var expiraEm = Date.now() + window._VN_VALIDADE_CODIGO_MS;
    var chave = String(conta.id || conta.usuario || '').toLowerCase();

    window._VN_CODIGOS_VERIFICACAO[chave] = {
        codigo: codigo,
        email: emailDestino,
        expiraEm: expiraEm
    };

    var inputCod = document.getElementById('vnCodigoEmailTrocaSenha');
    if (inputCod) {
        inputCod.value = '';
        inputCod.focus();
    }
    if (erroBox) {
        erroBox.style.display = 'none';
        erroBox.textContent = '';
    }

    if (window._VN_EMAIL_WEBHOOK_URL) {
        fetch(window._VN_EMAIL_WEBHOOK_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
                remetente: window._VN_EMAIL_REMETENTE || 'controladoriaprevencao@gmail.com',
                para: emailDestino,
                usuario: conta.usuario,
                nome: conta.nome || conta.usuario,
                codigo: codigo,
                validadeMinutos: 10
            })
        }).catch(function(err) {
            console.error('Falha ao chamar webhook de e-mail:', err);
        });
        if (statusEl) {
            statusEl.style.color = '#10B981';
            statusEl.innerHTML = '<i class="fa-solid fa-circle-check"></i> Código enviado para <strong>' + escaparHtmlEmail(emailDestino) + '</strong> (válido por 10 minutos).';
        }
    } else {
        if (statusEl) {
            statusEl.style.color = '#60A5FA';
            statusEl.innerHTML =
                '<i class="fa-solid fa-envelope-open-text"></i> Código gerado para <strong>' + escaparHtmlEmail(emailDestino) + '</strong> (válido por 10 min). ' +
                'Modo local sem servidor de e-mail — código de teste: <code style="font-size:12px;font-weight:700;padding:1px 5px;border-radius:4px;background:rgba(59,130,246,0.2);">' + escaparHtmlEmail(codigo) + '</code>';
        }
    }

    window.registrarHistoricoVonny(
        'ACESSO',
        'Solicitou código de verificação por e-mail (' + emailDestino + ') para alterar a senha.',
        'SEGURANCA'
    );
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
        var jaEstavaVisivel = trocaOverlay.style.display === 'flex';
        trocaOverlay.style.display = precisaTrocar ? 'flex' : 'none';
        if (precisaTrocar) {
            garantirControlesCodigoEmailNaTrocaSenha();
            if (!jaEstavaVisivel) {
                window.gerarDesafioCaptchaVonny(window._VN_CAPTCHA_ESTADO.modo || 'texto');
            }
            var sub = document.getElementById('vnTrocaSenhaSubtitulo');
            if (sub && conta) {
                sub.textContent = 'Olá, ' + (conta.nome || conta.usuario) + '! Informe o código enviado por e-mail, conclua a verificação anti-robô e defina uma nova senha segura.';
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

window.realizarLoginVonny = function(event) {
    if (event) event.preventDefault();
    var campoUsuario = document.getElementById('vnLoginUsuario');
    var campoSenha = document.getElementById('vnLoginSenha');
    var erroBox = document.getElementById('vnLoginErro');

    var usuarioDigitado = (campoUsuario && campoUsuario.value ? campoUsuario.value : '').trim();
    var senhaDigitada = campoSenha && campoSenha.value ? campoSenha.value : '';

    if (!usuarioDigitado || !senhaDigitada) {
        if (erroBox) {
            erroBox.textContent = 'Preencha o usuário e a senha.';
            erroBox.style.display = 'block';
        }
        return;
    }

    // Acesso master imediato para você não ficar trancado
    if ((usuarioDigitado === 'admin' || usuarioDigitado === 'admin@vonny.com.br') && senhaDigitada === '123') {
        var contaAdmin = {
            id: 'usr_admin_padrao',
            nome: 'Administrador Master',
            email: 'admin@vonny.com.br',
            usuario: 'admin',
            status: 'ATIVO',
            visoes: ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo']
        };

        sessionStorage.setItem(window._VN_SESSAO_KEY, JSON.stringify({
            autenticado: true,
            usuario: 'admin',
            nome: 'Administrador Master',
            loginEm: new Date().toLocaleString('pt-BR')
        }));

        localStorage.setItem('vn_usuario_logado', JSON.stringify(contaAdmin));

        if (erroBox) {
            erroBox.style.display = 'none';
            erroBox.textContent = '';
        }
        if (campoSenha) campoSenha.value = '';
        window.atualizarInterfaceSessaoVonny();
        window.registrarHistoricoVonny('ACESSO', 'Login realizado pelo Administrador Master.', 'LOGIN');

        var primeiraVisao = window.obterPrimeiraVisaoLiberadaVonny ? window.obterPrimeiraVisaoLiberadaVonny() : 'inicio';
        if (primeiraVisao) {
            loadModule(primeiraVisao);
        }
        return;
    }

    // Consulta no Supabase segura para os demais usuários (como o Josue)
    var clienteDb = typeof obterClienteSupabase === 'function' ? obterClienteSupabase() : null;
    if (!clienteDb) {
        if (erroBox) {
            erroBox.textContent = 'Erro de conexão com o banco.';
            erroBox.style.display = 'block';
        }
        return;
    }

    clienteDb
        .from('intranet_usuarios')
        .select('*')
        .eq('usuario', usuarioDigitado)
        .then(function(resUsuario) {
            var encontrado = resUsuario.data && resUsuario.data.length > 0 ? resUsuario.data[0] : null;

            if (encontrado) {
                validarEfetivarLogin(encontrado, senhaDigitada, erroBox);
            } else {
                clienteDb
                    .from('intranet_usuarios')
                    .select('*')
                    .eq('email', usuarioDigitado)
                    .then(function(resEmail) {
                        var encontradoEmail = resEmail.data && resEmail.data.length > 0 ? resEmail.data[0] : null;
                        if (encontradoEmail) {
                            validarEfetivarLogin(encontradoEmail, senhaDigitada, erroBox);
                        } else {
                            if (erroBox) {
                                erroBox.textContent = 'Usuário ou senha inválidos.';
                                erroBox.style.display = 'block';
                            }
                        }
                    })
                    .catch(function() {
                        if (erroBox) {
                            erroBox.textContent = 'Erro ao validar acesso.';
                            erroBox.style.display = 'block';
                        }
                    });
            }
        })
        .catch(function() {
            if (erroBox) {
                erroBox.textContent = 'Erro ao validar acesso.';
                erroBox.style.display = 'block';
            }
        });
};

function validarEfetivarLogin(encontrado, senhaDigitada, erroBox) {
    if (String(encontrado.senha || '') !== senhaDigitada) {
        if (erroBox) {
            erroBox.textContent = 'Usuário ou senha inválidos.';
            erroBox.style.display = 'block';
        }
        return;
    }

    sessionStorage.setItem(window._VN_SESSAO_KEY, JSON.stringify({
        autenticado: true,
        usuario: encontrado.usuario || encontrado.email,
        nome: encontrado.nome || encontrado.usuario,
        loginEm: new Date().toLocaleString('pt-BR')
    }));
    localStorage.setItem('vn_usuario_logado', JSON.stringify(encontrado));
    location.reload();
}
    // Acesso master imediato para você não ficar trancado
    if ((usuarioDigitado === 'admin' || usuarioDigitado === 'admin@vonny.com.br') && senhaDigitada === '123') {
        var contaAdmin = {
            id: 'usr_admin_padrao',
            nome: 'Administrador Master',
            email: 'admin@vonny.com.br',
            usuario: 'admin',
            status: 'ATIVO',
            visoes: ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo']
        };

        sessionStorage.setItem(window._VN_SESSAO_KEY, JSON.stringify({
            autenticado: true,
            usuario: 'admin',
            nome: 'Administrador Master',
            loginEm: new Date().toLocaleString('pt-BR')
        }));

        localStorage.setItem('vn_usuario_logado', JSON.stringify(contaAdmin));

        if (erroBox) {
            erroBox.style.display = 'none';
            erroBox.textContent = '';
        }
        if (campoSenha) campoSenha.value = '';
        window.atualizarInterfaceSessaoVonny();
        window.registrarHistoricoVonny('ACESSO', 'Login realizado pelo Administrador Master.', 'LOGIN');

        var primeiraVisao = window.obterPrimeiraVisaoLiberadaVonny ? window.obterPrimeiraVisaoLiberadaVonny() : 'inicio';
        if (primeiraVisao) {
            loadModule(primeiraVisao);
        }
        return;
    }

    // Demais usuários buscam no Supabase ou na base local
    var clienteDb = typeof obterClienteSupabase === 'function' ? obterClienteSupabase() : null;

    if (clienteDb) {
        clienteDb
            .from('intranet_usuarios')
            .select('*')
            .or('email.eq.' + usuarioDigitado + ',usuario.eq.' + usuarioDigitado)
            .single()
            .then(function(response) {
                var encontrado = response.data;
                var erro = response.error;

                if (!erro && encontrado && String(encontrado.senha || '') === senhaDigitada) {
                    sessionStorage.setItem(window._VN_SESSAO_KEY, JSON.stringify({
                        autenticado: true,
                        usuario: encontrado.usuario || encontrado.email,
                        nome: encontrado.nome || encontrado.usuario,
                        loginEm: new Date().toLocaleString('pt-BR')
                    }));
                    localStorage.setItem('vn_usuario_logado', JSON.stringify(encontrado));
                    location.reload();
                    return;
                }

                if (erroBox) {
                    erroBox.textContent = 'Usuário ou senha inválidos.';
                    erroBox.style.display = 'block';
                }
            })
            .catch(function() {
                if (erroBox) {
                    erroBox.textContent = 'Erro ao validar acesso.';
                    erroBox.style.display = 'block';
                }
            });
    } else {
        if (erroBox) {
            erroBox.textContent = 'Erro de conexão com o banco.';
            erroBox.style.display = 'block';
        }
    }
};

window.confirmarTrocaSenhaObrigatoriaVonny = function(event) {
    if (event) event.preventDefault();
    garantirControlesCodigoEmailNaTrocaSenha();

    var conta = window.obterContaLogadaVonny();
    var erroBox = document.getElementById('vnTrocaSenhaErro');
    var codInput = document.getElementById('vnCodigoEmailTrocaSenha');
    var novaInput = document.getElementById('vnNovaSenhaInput');
    var confInput = document.getElementById('vnConfirmarSenhaInput');

    if (!conta) {
        window.sairLoginVonny();
        return;
    }

    if (!String(conta.email || '').trim()) {
        if (erroBox) {
            erroBox.textContent = 'Sua conta não possui e-mail cadastrado. Solicite ao Administrador o cadastro do seu e-mail.';
            erroBox.style.display = 'block';
        }
        return;
    }

    var chave = String(conta.id || conta.usuario || '').toLowerCase();
    var registroCod = window._VN_CODIGOS_VERIFICACAO[chave];
    var codigoDigitado = codInput ? String(codInput.value || '').trim() : '';

    if (!registroCod) {
        if (erroBox) {
            erroBox.textContent = 'Clique em "Enviar Código" para receber o código de verificação no seu e-mail antes de alterar a senha.';
            erroBox.style.display = 'block';
        }
        return;
    }

    if (Date.now() > registroCod.expiraEm) {
        delete window._VN_CODIGOS_VERIFICACAO[chave];
        if (erroBox) {
            erroBox.textContent = 'O código enviado para o e-mail expirou. Clique em "Enviar Código" novamente.';
            erroBox.style.display = 'block';
        }
        return;
    }

    if (!codigoDigitado || codigoDigitado !== registroCod.codigo) {
        if (erroBox) {
            erroBox.textContent = 'Código de verificação inválido. Confira o código enviado para o seu e-mail.';
            erroBox.style.display = 'block';
        }
        return;
    }

    if (!window.validarCaptchaInterativoVonny()) {
        if (erroBox) {
            erroBox.textContent = 'Conclua corretamente a verificação "Não sou um robô" antes de alterar a senha.';
            erroBox.style.display = 'block';
        }
        return;
    }

    var novaSenha = novaInput ? novaInput.value : '';
    var confSenha = confInput ? confInput.value : '';
    var avaliacao = window.avaliarForcaSenhaVonny(novaSenha, conta);

    if (!avaliacao.valida) {
        if (erroBox) {
            erroBox.textContent = 'A nova senha não atende a todos os requisitos (mínimo 12 caracteres, maiúscula, minúscula, número, caractere especial e não pode ser igual às últimas 3 senhas).';
            erroBox.style.display = 'block';
        }
        return;
    }

    if (novaSenha !== confSenha) {
        if (erroBox) {
            erroBox.textContent = 'A confirmação da nova senha não confere.';
            erroBox.style.display = 'block';
        }
        return;
    }

    delete window._VN_CODIGOS_VERIFICACAO[chave];
    delete window._VN_SENHAS_TEMP_REVELADAS_TABELA[conta.id];

    var usuarios = window.obterUsuariosVonny();
    var idx = usuarios.findIndex(function(u) { return u.id === conta.id; });
    if (idx !== -1) {
        usuarios[idx].historicoSenhas = window.registrarSenhaNoHistoricoVonny(usuarios[idx], novaSenha);
        usuarios[idx].senha = novaSenha;
        usuarios[idx].exigirTrocaSenha = false;
        window.salvarUsuariosVonny(usuarios);
    }

    if (typeof window.renderizarUsuariosVonny === 'function') {
        window.renderizarUsuariosVonny();
    }

    if (erroBox) {
        erroBox.style.display = 'none';
        erroBox.textContent = '';
    }
    if (codInput) codInput.value = '';
    if (novaInput) novaInput.value = '';
    if (confInput) confInput.value = '';

    window.atualizarInterfaceSessaoVonny();
    window.registrarHistoricoVonny('EDITAR', 'Validou código por e-mail (' + conta.email + '), concluiu verificação anti-robô e alterou a senha.', 'SEGURANCA');
    alert('Código validado e senha alterada com sucesso! Agora seu acesso está liberado.');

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

/* #endregion */

/* ==========================================================================
   #region 7. GERENCIAMENTO DE USUÁRIOS (ADMINISTRATIVO)
   ========================================================================== */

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

    var modalEl = document.getElementById('vnModalUsuario');
    if (modalEl) modalEl.style.display = 'flex';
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

    var clienteDb = typeof obterClienteSupabase === 'function' ? obterClienteSupabase() : null;
    if (!clienteDb) {
        alert('Erro de conexão com o Supabase.');
        return;
    }

    var dadosUsuarioSupabase = {
        nome: nome,
        email: email,
        usuario: usuario,
        cargo: cargo,
        departamento: departamento,
        status: status,
        visoes: visoesSelecionadas,
        exigir_troca_senha: exigirTroca
    };
    if (senhaDigitada) {
        dadosUsuarioSupabase.senha = senhaDigitada;
    }

    var querySupabase = idEdicao 
        ? clienteDb.from('intranet_usuarios').update(dadosUsuarioSupabase).eq('id', idEdicao)
        : clienteDb.from('intranet_usuarios').insert([dadosUsuarioSupabase]);

    querySupabase.then(function(response) {
        var erro = response.error;
        if (erro) {
            console.error('Erro ao salvar no Supabase:', erro);
            alert('Erro ao salvar no banco de dados: ' + erro.message);
            return;
        }

        alert(idEdicao ? 'Usuário atualizado com sucesso no Supabase!' : 'Usuário cadastrado com sucesso no Supabase!');

        var modalEl = document.getElementById('vnModalUsuario');
        if (modalEl) modalEl.style.display = 'none';

        if (!idEdicao && typeof window.dispararEmailBoasVindasNovoUsuarioVonny === 'function') {
            window.dispararEmailBoasVindasNovoUsuarioVonny({
                nome: nome,
                email: email,
                usuario: usuario,
                cargo: cargo,
                departamento: departamento,
                senhaTemporaria: senhaDigitada,
                visoes: visoesSelecionadas
            });
        }

        if (typeof window.renderizarUsuariosVonny === 'function') {
            window.renderizarUsuariosVonny();
        }
        window.limparFormularioUsuarioVonny();
    }).catch(function(err) {
        console.error('Erro crítico ao salvar usuário:', err);
        alert('Erro ao comunicar com o servidor.');
    });
};
            window.salvarUsuariosVonny(usuarios);
            window.renderizarUsuariosVonny();
            window.atualizarInterfaceSessaoVonny();
            if (status === 'INATIVO') {
                var sessao = window.obterSessaoAtualVonny();
                if (sessao && String(sessao.usuario || '').toLowerCase() === usuario.toLowerCase()) {
                    window.limparFormularioUsuarioVonny();
                    window.sairLoginVonny();
                }
            }
            window.registrarHistoricoVonny(
                'EDITAR',
                'Atualizou usuário "' + usuario + '" (' + nome + ' | ' + email + ' | ' + cargo + ' | ' + departamento + ' | ' + status + ')' + (senhaDigitada ? ' com nova senha definida.' : '.') + ' Visões: ' + visoesSelecionadas.join(', ') + '.',
                'USUARIOS'
            );
            window.limparFormularioUsuarioVonny();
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
        var usuariosAtuais = window.obterUsuariosVonny();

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
            var usuariosImportados = (!Array.isArray(dados) && dados && Array.isArray(dados.usuarios) && dados.usuarios.length > 0)
                ? dados.usuarios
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

window.onload = () => {
    try { localStorage.removeItem('vonny_controladoria_lojas_v1'); } catch (e) {}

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
