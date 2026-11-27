/* ============================================================================
   ARQUIVO EXCLUSIVO DE HOMOLOGACAO: js/homologacao-admin.js
   NAO INCLUIR ESTE SCRIPT NO AMBIENTE DE PRODUCAO.
   ============================================================================ */
(function() {
    window.entrarAdminRapidoVonny = function() {
        if (typeof window.obterUsuariosVonny !== 'function' || typeof window.realizarLoginVonny !== 'function') {
            alert('O script principal (js/main.js) ainda não foi carregado.');
            return;
        }

        var usrPadrao = (window._VN_CREDENCIAIS && window._VN_CREDENCIAIS.usuario) || 'admin';
        var senPadrao = (window._VN_CREDENCIAIS && window._VN_CREDENCIAIS.senha) || '123';
        var todasVisoes = Array.isArray(window._VN_TODAS_VISOES)
            ? window._VN_TODAS_VISOES.slice()
            : ['inicio', 'controladoria', 'recebimento', 'financeiro', 'historico', 'administrativo'];

        var usuarios = window.obterUsuariosVonny();
        var idx = usuarios.findIndex(function(u) {
            return String(u.usuario || '').toLowerCase() === String(usrPadrao).toLowerCase();
        });

        var contaAdmin = {
            id: (idx !== -1 && usuarios[idx].id) ? usuarios[idx].id : 'usr_admin_padrao',
            nome: (window._VN_CREDENCIAIS && window._VN_CREDENCIAIS.nomeExibicao) || 'Administrador Vonný',
            email: (window._VN_CREDENCIAIS && window._VN_CREDENCIAIS.email) || 'admin@vonny.com.br',
            cargo: (window._VN_CREDENCIAIS && window._VN_CREDENCIAIS.cargo) || 'Administrador',
            departamento: (window._VN_CREDENCIAIS && window._VN_CREDENCIAIS.departamento) || 'Controladoria / Prevenção',
            usuario: usrPadrao,
            senha: senPadrao,
            historicoSenhas: [senPadrao],
            status: 'ATIVO',
            exigirTrocaSenha: false,
            visoes: todasVisoes
        };

        if (typeof window.normalizarContaUsuarioVonny === 'function') {
            contaAdmin = window.normalizarContaUsuarioVonny(contaAdmin);
        }

        if (idx !== -1) {
            usuarios[idx] = contaAdmin;
        } else {
            usuarios.unshift(contaAdmin);
        }

        if (typeof window.salvarUsuariosVonny === 'function') {
            window.salvarUsuariosVonny(usuarios);
        }

        var campoUsuario = document.getElementById('vnLoginUsuario');
        var campoSenha = document.getElementById('vnLoginSenha');
        if (campoUsuario) campoUsuario.value = usrPadrao;
        if (campoSenha) campoSenha.value = senPadrao;

        window.realizarLoginVonny();
    };

    window.injetarBotaoHomologacaoAdminVonny = function() {
        var overlay = document.getElementById('vnLoginOverlay');
        if (!overlay || document.getElementById('vnBtnAcessoRapidoAdmin')) return;

        var form = overlay.querySelector('form') || overlay;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'vnBtnAcessoRapidoAdmin';
        btn.innerHTML = '<i class="fa-solid fa-bolt"></i> Acesso Rápido Homologação (admin / 123)';
        btn.style.cssText = 'margin-top:10px;width:100%;padding:10px 14px;background:transparent;color:inherit;border:1px dashed var(--border-color);border-radius:8px;cursor:pointer;font-size:12px;opacity:0.85;';
        btn.onclick = window.entrarAdminRapidoVonny;
        form.appendChild(btn);
    };

    function iniciarObservadorHomologacao() {
        window.injetarBotaoHomologacaoAdminVonny();
        if (!document.body || typeof MutationObserver === 'undefined') return;
        var obs = new MutationObserver(function() {
            window.injetarBotaoHomologacaoAdminVonny();
        });
        obs.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciarObservadorHomologacao);
    } else {
        iniciarObservadorHomologacao();
    }
    window.addEventListener('load', window.injetarBotaoHomologacaoAdminVonny);
})();
