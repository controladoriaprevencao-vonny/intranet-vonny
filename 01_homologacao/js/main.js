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
