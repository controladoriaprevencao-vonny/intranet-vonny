// =========================================================================
// ACESSO RÁPIDO ADMINISTRATIVO - EXCLUSIVO AMBIENTE DE HOMOLOGAÇÃO
// =========================================================================
(function() {
    function eHomologacao() {
        var cfg = window._VN_ENV || {};
        return cfg.ambiente === 'HOMOLOGACAO' || window.location.pathname.indexOf('01_homologacao') !== -1;
    }

    function executarAutoLoginAdmin() {
        if (!eHomologacao()) return;

        if (typeof window.entrarAutomaticoAdminHomologVonny === 'function') {
            window.entrarAutomaticoAdminHomologVonny();
            return;
        }

        var usuarios = typeof window.obterUsuariosVonny === 'function' ? window.obterUsuariosVonny() : [];
        var admin = usuarios.find(function(u) {
            return String(u.usuario || '').trim().toLowerCase() === 'admin' && String(u.status || 'ATIVO').toUpperCase() === 'ATIVO';
        }) || {
            id: 'usr_admin_padrao',
            usuario: 'admin',
            nome: 'Administrador Geral',
            senha: '123'
        };

        var campoUsuario = document.getElementById('vnLoginUsuario');
        var campoSenha = document.getElementById('vnLoginSenha');
        if (campoUsuario) campoUsuario.value = admin.usuario;
        if (campoSenha) campoSenha.value = admin.senha;

        if (typeof window.realizarLoginVonny === 'function') {
            window.realizarLoginVonny();
        }
    }

    function criarBotaoAutoLogin() {
        if (!eHomologacao()) return;
        if (document.getElementById('vnBtnAutoLoginHomolog')) return;

        var formLogin = document.querySelector('#vnLoginOverlay form');
        if (!formLogin) return;

        var btnAuto = document.createElement('button');
        btnAuto.type = 'button';
        btnAuto.id = 'vnBtnAutoLoginHomolog';
        btnAuto.style.cssText = 'display:flex;width:100%;margin-top:10px;padding:10px 16px;background:rgba(245,158,11,0.18);color:#F59E0B;border:1px solid rgba(245,158,11,0.55);border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;align-items:center;justify-content:center;gap:8px;';
        btnAuto.innerHTML = '<i class="fa-solid fa-bolt"></i> Entrar Automaticamente como Admin';
        btnAuto.onclick = executarAutoLoginAdmin;

        formLogin.appendChild(btnAuto);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', criarBotaoAutoLogin);
    } else {
        criarBotaoAutoLogin();
    }
})();
