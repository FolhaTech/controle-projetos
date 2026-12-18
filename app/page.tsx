'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { installClaudeShim } from '@/lib/db-shim';
import { MARKUP } from './markup';

export default function Home() {
  const [session, setSession] = useState<'loading' | 'out' | 'in'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ? 'in' : 'out'));
    const { data: sub } = supabase.auth.onAuthStateChange((ev, s) => {
      if (ev === 'PASSWORD_RECOVERY') {
        const np = window.prompt('Digite sua nova senha (mínimo 6 caracteres):');
        if (np) supabase.auth.updateUser({ password: np }).then(({ error }) => alert(error ? 'Erro: ' + error.message : 'Senha atualizada.'));
        setSession('in');
      } else if (ev === 'SIGNED_OUT') location.reload();
      else if (s) setSession('in');
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session !== 'in') return;
    installClaudeShim();
    const s = document.createElement('script');
    s.src = '/legacy.js?v=1';
    document.body.appendChild(s);
    document.getElementById('b-logout')?.addEventListener('click', () => supabase.auth.signOut());
  }, [session]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMsg('E-mail ou senha inválidos.');
  }

  async function reset() {
    if (!email) { setMsg('Informe o e-mail e clique de novo em "Esqueci a senha".'); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
    setMsg(error ? 'Não foi possível enviar o e-mail.' : 'Enviamos um link para redefinir a senha.');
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
