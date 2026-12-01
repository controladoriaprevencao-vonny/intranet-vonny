(function() {
    const CHAVE_USUARIOS = 'vonny_intranet_usuarios_v1';
    const TODAS_VISOES = [
        'inicio', 'controladoria', 'controladoria-agenda', 'controladoria-unidades',
        'recebimento', 'financeiro', 'historico', 'administrativo', 'admin', 'todas', '*'
    ];

    const adminMaster = {
        id: 'admin_master_1',
        nome: 'Administrador Master',
        usuario: 'admin',
        login: 'admin',
        email: 'admin@vonny.com.br',
        senha: '123',
        perfil: 'admin',
        nivel: 'admin',
        role: 'admin',
        isAdmin: true,
        admin: true,
        status: 'ATIVO',
        ativo: true,
        trocarSenha: false,
        visoes: TODAS_VISOES,
        permissoes: TODAS_VISOES,
        modulos: TODAS_VISOES
    };

    // 1. Garante o usuário Admin Master na lista local
    let lista = [];
    try {
        lista = JSON.parse(localStorage.getItem(CHAVE_USUARIOS) || '[]');
    } catch (e) {
        lista = [];
    }

    const idx = lista.findIndex(u => u.usuario === 'admin' || u.login === 'admin');
    if (idx >= 0) {
        lista[idx] = { ...lista[idx], ...adminMaster };
    } else {
        lista.unshift(adminMaster);
    }
    localStorage.setItem(CHAVE_USUARIOS, JSON.stringify(lista));

    // 2. Cria e ativa o botão amarelo na tela de login
    function montarBotaoHomologacao() {
        const form = document.querySelector('#vnLoginOverlay form');
        if (!form) return;

        // Evita duplicar se já existir
        let btnAmarelo = document.getElementById('btnAutoLoginHomolog');
        if (!btnAmarelo) {
            btnAmarelo = document.createElement('button');
            btnAmarelo.type = 'button';
            btnAmarelo.id = 'btnAutoLoginHomolog';
            btnAmarelo.innerHTML = '<i class="fa-solid fa-bolt"></i> Entrar Automaticamente como Admin';
            btnAmarelo.style.cssText = 'width:100%;margin-top:10px;padding:11px 16px;background:rgba(245,158,11,0.16);color:#F59E0B;border:1px solid rgba(245,158,11,0.45);border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;';
            form.appendChild(btnAmarelo);
        }

        btnAmarelo.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();

            const inputUser = document.getElementById('vnLoginUsuario');
            const inputPass = document.getElementById('vnLoginSenha');
            if (inputUser && inputPass) {
                inputUser.value = 'admin';
                inputPass.value = '123';
                if (typeof window.realizarLoginVonny === 'function') {
                    window.realizarLoginVonny(new Event('submit'));
                    return;
                }
            }

            // Fallback direto caso a função de submit não responda
            localStorage.setItem('vn_usuario_logado', JSON.stringify(adminMaster));
            sessionStorage.setItem('vn_usuario_logado', JSON.stringify(adminMaster));
            localStorage.setItem('usuarioLogado', JSON.stringify(adminMaster));
            location.reload();
        };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', montarBotaoHomologacao);
    } else {
        montarBotaoHomologacao();
    }
})();
