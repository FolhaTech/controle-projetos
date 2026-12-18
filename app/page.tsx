'use client';

import { useEffect, useState } from 'react';
import { installClaudeShim } from '@/lib/db-shim';
import { MARKUP } from './markup';

export default function Home() {
  const [session, setSession] = useState<'loading' | 'out' | 'in'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' }).then((r) => setSession(r.ok ? 'in' : 'out')).catch(() => setSession('out'));
  }, []);

  useEffect(() => {
    if (session !== 'in') return;
    installClaudeShim();
    const s = document.createElement('script');
    s.src = '/legacy.js?v=1';
    document.body.appendChild(s);
    s.onload = () => { const c = document.createElement('script'); c.src = '/configuracoes.js?v=1'; document.body.appendChild(c); };
    document.getElementById('b-logout')?.addEventListener('click', () => fetch('/api/auth/logout', { method: 'POST' }).then(() => location.reload()));
  }, [session]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg('');
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) }).catch(() => null);
    setBusy(false);
    if (r?.ok) setSession('in');
    else setMsg(r ? 'E-mail ou senha inválidos.' : 'Não foi possível conectar. Tente de novo.');
  }

  function reset() {
    setMsg('Para redefinir a senha, peça ao administrador do sistema.');
  }

  if (session === 'loading') return <p style={{ padding: 24 }}>Carregando…</p>;

  if (session === 'out')
    return (
      <main className="login">
        <form onSubmit={login} className="panel">
          <h1>Projetos <span style={{ color: 'var(--acc)' }}>&amp;</span> ROI</h1>
          <p className="note">Entre com o e-mail cadastrado pelo administrador.</p>
          <label htmlFor="em">E-mail</label>
          <input id="em" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="pw" style={{ marginTop: 12 }}>Senha</label>
          <input id="pw" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <p className="status-line err" role="alert">{msg}</p>
          <button className="pri" disabled={busy} style={{ width: '100%' }}>{busy ? 'Entrando…' : 'Entrar'}</button>
          <button type="button" className="ghost" onClick={reset} style={{ width: '100%', marginTop: 8 }}>Esqueci a senha</button>
        </form>
      </main>
    );

  return <div dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
