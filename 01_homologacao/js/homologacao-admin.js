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

    // Garante que o admin master sempre exista na lista de homologação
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

    // Assume o controle do botão amarelo existente na tela para logar direto com a senha 123
    window.addEventListener('DOMContentLoaded', () => {
        const botoes = Array.from(document.querySelectorAll('#vnLoginOverlay button'));
        const btnAmarelo = botoes.find(b => b.textContent.includes('Automaticamente'));

        if (btnAmarelo) {
            btnAmarelo.type = 'button';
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

                // Fallback de segurança se necessário
                localStorage.setItem('vn_usuario_logado', JSON.stringify(adminMaster));
                sessionStorage.setItem('vn_usuario_logado', JSON.stringify(adminMaster));
                location.reload();
            };
        }
    });
})();
