/* Aba Configurações: troca da própria senha (todos) e gestão de usuários (administradores). */
(() => {
  const $ = (i) => document.getElementById(i);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (t) => { const e = $('toast'); if (!e) return alert(t); e.textContent = t; e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 3200); };
  let me = null;

  async function call(url, method, body) {
    const r = await fetch(url, { method, credentials: 'same-origin', cache: 'no-store', headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401) { location.reload(); throw new Error('sessão expirada'); }
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data: j };
  }

  function gerarSenha() {
    const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const b = crypto.getRandomValues(new Uint32Array(12));
    return Array.from(b, (n) => a[n % a.length]).join('');
  }

  async function carregarLista() {
    const { ok, data } = await call('/api/usuarios', 'GET');
    if (!ok) return;
    const tb = $('cf-lista').querySelector('tbody');
    tb.innerHTML = data.map((u) => {
      const eu = u.email === me.email;
      return `<tr data-id="${u.id}">
        <td>${esc(u.email)}${eu ? ' <span class="note">(você)</span>' : ''}</td>
        <td>${u.admin ? 'Administrador' : 'Usuário'}</td>
        <td>${u.ativo ? 'Ativo' : 'Desativado'}</td>
        <td>
          <button class="ghost" data-a="senha">Redefinir senha</button>
          ${eu ? '' : `<button class="ghost" data-a="ativo">${u.ativo ? 'Desativar' : 'Ativar'}</button>
          <button class="ghost" data-a="admin">${u.admin ? 'Tornar comum' : 'Tornar admin'}</button>`}
        </td></tr>`;
    }).join('');
    tb.dataset.users = JSON.stringify(data);
  }

  async function iniciar() {
    if ($('cf-trocar').dataset.ok) return;
    $('cf-trocar').dataset.ok = '1';
    const r = await call('/api/auth/me', 'GET');
    me = r.data;
    $('cf-quem').textContent = 'Conectado como ' + me.email + (me.admin ? ' (administrador).' : '.');
    $('cf-admin').hidden = !me.admin;

    $('cf-trocar').addEventListener('click', async () => {
      const atual = $('cf-atual').value, nova = $('cf-nova').value;
      if (nova.length < 8) return toast('A nova senha precisa ter pelo menos 8 caracteres.');
      if (nova !== $('cf-nova2').value) return toast('A confirmação não confere com a nova senha.');
      const res = await call('/api/auth/senha', 'POST', { atual, nova });
      if (res.ok) { ['cf-atual', 'cf-nova', 'cf-nova2'].forEach((i) => ($(i).value = '')); toast('Senha alterada.'); }
      else toast(res.data.error === 'senha_atual' ? 'A senha atual está incorreta.' : 'Não foi possível alterar a senha.');
    });
    if (!me.admin) return;

    $('nu-gerar').addEventListener('click', () => { $('nu-senha').value = gerarSenha(); });
    $('nu-criar').addEventListener('click', async () => {
      const email = $('nu-email').value.trim(), password = $('nu-senha').value;
      if (!email || password.length < 8) return toast('Informe o e-mail e uma senha de pelo menos 8 caracteres.');
      const res = await call('/api/usuarios', 'POST', { email, password, admin: $('nu-admin').value === '1' });
      if (res.ok) { $('nu-email').value = ''; $('nu-senha').value = ''; $('nu-admin').value = '0'; toast('Usuário criado.'); carregarLista(); }
      else toast(res.status === 409 ? 'Já existe um usuário com esse e-mail.' : 'Não foi possível criar o usuário. Confira o e-mail e a senha.');
    });
    $('cf-lista').addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-a]');
      if (!b) return;
      const tr = b.closest('tr');
      const id = tr.dataset.id;
      const u = JSON.parse(tr.parentElement.dataset.users).find((x) => String(x.id) === id);
      let body;
      if (b.dataset.a === 'senha') {
        const nova = prompt('Nova senha para ' + u.email + ' (mínimo de 8 caracteres).\nDeixe em branco para gerar uma automaticamente:');
        if (nova === null) return;
        const senha = nova || gerarSenha();
        if (senha.length < 8) return toast('A senha precisa ter pelo menos 8 caracteres.');
        const res = await call('/api/usuarios/' + id, 'PATCH', { password: senha });
        if (!res.ok) return toast('Não foi possível redefinir a senha.');
        return prompt('Senha redefinida. Copie e repasse à pessoa (ela não será mostrada de novo):', senha);
      }
      if (b.dataset.a === 'ativo') {
        if (u.ativo && !confirm('Desativar ' + u.email + '? Ela perde o acesso imediatamente.')) return;
        body = { ativo: !u.ativo };
      } else body = { admin: !u.admin };
      const res = await call('/api/usuarios/' + id, 'PATCH', body);
      toast(res.ok ? 'Usuário atualizado.' : 'Não foi possível atualizar.');
      carregarLista();
    });
    carregarLista();
  }

  function check() {
    if (location.hash === '#configuracoes') { iniciar().then(() => { if (me?.admin) carregarLista(); }); }
  }
  addEventListener('hashchange', check);
  check();
})();
