// Importa os projetos iniciais (seed/projetos.json) para o MySQL. Pode rodar mais de uma vez.
// Uso: npm run seed
import { readFileSync } from 'node:fs';
import { connect } from './_env.mjs';

const projetos = JSON.parse(readFileSync(new URL('../seed/projetos.json', import.meta.url), 'utf8'));
const c = await connect();
for (const p of projetos)
  await c.query('insert into projetos (id,data) values (?,?) on duplicate key update data=values(data)', [p.id, JSON.stringify(p)]);
console.log(`${projetos.length} projetos importados.`);
await c.end();
