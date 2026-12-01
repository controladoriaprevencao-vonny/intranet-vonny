const rotulosVisao = {inicio:'Início',controladoria:'Controladoria',recebimento:'Recebimento',financeiro:'Financeiro',historico:'Histórico',administrativo:'Administrativo'};
function escaparHtmlEmail(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function montarEmailBoasVindasSerafimVonny(dadosUsuario) {
    var u = dadosUsuario || {};
    var nome = String(u.nome || u.usuario || 'Novo Usuário').trim();
    var email = String(u.email || '').trim();
    var usuarioLogin = String(u.usuario || '').trim();
    var cargo = String(u.cargo || '[preencher]').trim();
    var departamento = String(u.departamento || 'Controladoria / Prevenção de Perdas / Inventários').trim();
    var linkSenha = String(u.linkSenha || '').trim();
    var reset = u.reset === true;
    var titulo = reset ? 'REDEFINIÇÃO DE SENHA' : 'BOAS-VINDAS AO SISTEMA';
    var visoesArr = Array.isArray(u.visoes) ? u.visoes : [];
    var visoesRotulos = visoesArr.map(function(v) { return rotulosVisao[v] || v; });
    var remetente = 'controladoriaprevencao@gmail.com';
    var avatarSrc = 'https://github.com/controladoriaprevencao-vonny/vonny-foto-email/blob/main/joinha%20circulo%20branco.jpeg?raw=true';

    // --- DETECÇÃO DINÂMICA DE AMBIENTE (HOMOLOGAÇÃO vs PRODUÇÃO) ---
    var ehHomologacao = true;
    var linkIntranet = 'https://controladoriaprevencao-vonny.github.io/intranet-vonny/01_homologacao/';
    var nomeAmbiente = 'Ambiente de Homologação';
    var rotuloBotao = 'Acessar Intranet (Homologação)';
    var assunto = reset ? 'Redefinição de senha — Intranet Vonný Cosméticos (Homologação)' : 'Boas-vindas à Controladoria / Prevenção de Perdas / Inventários — Vonný Cosméticos (' + (ehHomologacao ? 'Homologação' : 'Produção') + ')';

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
                                    '<div class="vonny-email-header-title" style="font-size:18px;font-weight:700;text-transform:uppercase;color:#FFFFFF;margin-top:4px;font-family:Roboto,Arial,sans-serif;">' + titulo + '</div>' +
                                '</td>' +
                                '<td valign="middle" align="right">' +
                                    '<span class="vonny-email-badge" style="display:inline-block;background-color:#F34691;color:#FFFFFF;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:Roboto,Arial,sans-serif;">' + (reset ? 'REDEFINIÇÃO SOLICITADA' : 'CADASTRO ATIVO') + '</span>' +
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
                                                    (reset ? 'O administrador solicitou a redefinição da sua senha. Utilize o link individual deste e-mail para criar uma nova senha. ' : 'Que alegria ter você com a gente! Seu acesso foi cadastrado no sistema de ') + '<strong class="vonny-email-text" style="color:#555555;">Controladoria / Prevenção de Perdas / Inventários</strong> da <strong class="vonny-email-text" style="color:#555555;">Vonný Cosméticos</strong> (' + nomeAmbiente + ').' +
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
                                '<div><strong class="vonny-email-text" style="color:#555555;">Usuário (login):</strong> ' + escaparHtmlEmail(email || '[preencher]') + '</div>' +
                                '<div><strong class="vonny-email-text" style="color:#555555;">Cargo:</strong> ' + escaparHtmlEmail(cargo) + '</div>' +
                                '<div><strong class="vonny-email-text" style="color:#555555;">Departamento:</strong> ' + escaparHtmlEmail(departamento) + '</div>' +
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
                        '<div style="text-align:center;margin:12px 0 20px;"><a href="' + escaparHtmlEmail(linkSenha) + '" style="background-color:#2563EB;color:#ffffff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:bold;display:inline-block;">Definir / recuperar minha senha</a></div>' +
                        /* ------------------------------------------ */

                        '<p class="vonny-email-text" style="margin:0;font-size:12px;line-height:1.55;color:#555555;font-family:Roboto,Arial,sans-serif;">' +
                            'Para definir ou recuperar sua senha com segurança, utilize o link individual abaixo. Ele é de uso único e tem validade limitada. Se já possui senha, utilize o acesso normal.' +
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
        'VONNÝ COSMÉTICOS — ' + titulo + ' (' + nomeAmbiente.toUpperCase() + ')\n' +
        'Controladoria / Prevenção de Perdas / Inventários\n\n' +
        'Olá, ' + nome + '!\n' +
        (reset ? 'O administrador solicitou a redefinição de sua senha. Utilize o link para definir uma nova senha.\n\n' : 'Seu acesso foi cadastrado no sistema de Controladoria / Prevenção de Perdas / Inventários da Vonný Cosméticos.\n\n') +
        'Acesse o sistema pelo link:\n' + linkIntranet + '\n\n' +
        'Dados do seu acesso:\n' +
        '- Nome: ' + nome + '\n' +
        '- E-mail: ' + (email || '[preencher]') + '\n' +
        '- Usuário (login): ' + (email || '[preencher]') + '\n' +
        '- Cargo: ' + cargo + '\n' +
        '- Departamento: ' + departamento + '\n' +
        '- Visões liberadas: ' + (visoesRotulos.join(', ') || 'Início') + '\n\n' +
        'Defina ou recupere sua senha pelo link individual de uso único:\n' + linkSenha + '\n\n' +
        'Vonný Cosméticos • Controladoria / Prevenção de Perdas / Inventários';

    return {
        remetente: remetente,
        para: email,
        assunto: assunto,
        html: html,
        texto: texto
    };
};

export { montarEmailBoasVindasSerafimVonny };
