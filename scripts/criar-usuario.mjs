// Cria ou atualiza (troca a senha de) um usuário da equipe.
// Uso: npm run usuario -- email@empresa.com "senha-com-8+-caracteres"
import bcrypt from 'bcryptjs';
import { connect } from './_env.mjs';

const [email, senha] = process.argv.slice(2);
if (!email || !senha || senha.length < 8) { console.error('Uso: npm run usuario -- email "senha (mínimo 8 caracteres)"'); process.exit(1); }
const c = await connect();
const hash = await bcrypt.hash(senha, 10);
await c.query('insert into usuarios (email,senha_hash) values (?,?) on duplicate key update senha_hash=values(senha_hash), ativo=1', [email.trim().toLowerCase(), hash]);
console.log('Usuário salvo:', email.trim().toLowerCase());
await c.end();
