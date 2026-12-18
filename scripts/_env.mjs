import { readFileSync, existsSync } from 'node:fs';
import mysql from 'mysql2/promise';

// Lê .env.local e .env.vps (nesta ordem; variáveis já definidas no ambiente têm prioridade).
export function loadEnv() {
  for (const f of ['.env.local', '.env.vps', '.env']) {
    if (!existsSync(f)) continue;
    for (const l of readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(l);
      if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

export async function connect() {
  loadEnv();
  const e = process.env;
  if (!e.MYSQL_HOST || !e.MYSQL_USER) { console.error('Defina MYSQL_HOST, MYSQL_USER e MYSQL_PASSWORD no .env.local (ou .env.vps).'); process.exit(1); }
  return mysql.createConnection({
    host: e.MYSQL_HOST, port: Number(e.MYSQL_PORT || 3306), user: e.MYSQL_USER, password: e.MYSQL_PASSWORD,
    database: e.MYSQL_DATABASE || 'controle_projetos', connectTimeout: 15000,
    ssl: e.MYSQL_SSL === 'off' ? undefined : { rejectUnauthorized: e.MYSQL_SSL_VERIFY === 'on' },
  });
}
