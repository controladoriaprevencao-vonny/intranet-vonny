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
        senha: '123456',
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
    function injetarAdminNoStorage() {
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
    }

    injetarAdminNoStorage();

    // 2. Cria o botão amarelo dinamicamente assim que o formulário surgir na tela
    function verificarEAdicionarBotao() {
        const form = document.querySelector('#vnLoginOverlay form');
        if (form && !document.getElementById('btnAutoLoginHomolog')) {
            const btnAmarelo = document.createElement('button');
            btnAmarelo.type = 'button';
            btnAmarelo.id = 'btnAutoLoginHomolog';
            btnAmarelo.innerHTML = '<i class="fa-solid fa-bolt"></i> Entrar Automaticamente como Admin';
            btnAmarelo.style.cssText = 'width:100%;margin-top:10px;padding:11px 16px;background:rgba(245,158,11,0.16);color:#F59E0B;border:1px solid rgba(245,158,11,0.45);border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;';
            
            btnAmarelo.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();

                injetarAdminNoStorage();
                localStorage.setItem('vn_usuario_logado', JSON.stringify(adminMaster));
                sessionStorage.setItem('vn_usuario_logado', JSON.stringify(adminMaster));
                localStorage.setItem('usuarioLogado', JSON.stringify(adminMaster));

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
                location.reload();
            };
            form.appendChild(btnAmarelo);
        }
    }

    // Executa imediatamente e fica monitorando caso a tela seja renderizada depois
    window.addEventListener('DOMContentLoaded', verificarEAdicionarBotao);
    setInterval(verificarEAdicionarBotao, 500);
})();
