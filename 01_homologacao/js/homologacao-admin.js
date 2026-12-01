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

    // Configura o botão amarelo para logar direto sem bloquear
    window.addEventListener('DOMContentLoaded', () => {
        const form = document.querySelector('#vnLoginOverlay form');
        if (form && !document.getElementById('btnAutoLoginHomolog')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'btnAutoLoginHomolog';
            btn.innerHTML = '<i class="fa-solid fa-bolt"></i> Entrar Automaticamente como Admin';
            btn.style.cssText = 'width:100%;margin-top:10px;padding:10px 16px;background:rgba(245,158,11,0.16);color:#F59E0B;border:1px solid rgba(245,158,11,0.45);border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;';
            
            btn.onclick = () => {
                localStorage.setItem('vn_usuario_logado', JSON.stringify(adminMaster));
                sessionStorage.setItem('vn_usuario_logado', JSON.stringify(adminMaster));
                localStorage.setItem('usuarioLogado', JSON.stringify(adminMaster));
                location.reload();
            };
            form.appendChild(btn);
        }
    });
})();
