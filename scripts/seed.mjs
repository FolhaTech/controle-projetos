// Importa os 10 projetos iniciais (seed/projetos.json) para o Supabase.
// Uso: npm run seed   (precisa de .env.local com URL e SUPABASE_SERVICE_ROLE_KEY)
import { createClient } from '@supabase/supabase-js';
import { readFileSync, existsSync } from 'node:fs';

for (const f of ['.env.local', '.env']) {
  if (!existsSync(f)) continue;
  for (const l of readFileSync(f, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(l);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local'); process.exit(1); }

const sb = createClient(url, key, { auth: { persistSession: false } });
const projetos = JSON.parse(readFileSync(new URL('../seed/projetos.json', import.meta.url), 'utf8'));
const rows = projetos.map((p) => ({ id: p.id, data: p }));
const { error } = await sb.from('projetos').upsert(rows, { onConflict: 'id' });
if (error) { console.error('Erro:', error.message); process.exit(1); }
console.log(`${rows.length} projetos importados.`);
