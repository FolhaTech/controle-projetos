import mysql from 'mysql2/promise';

declare global { var __pool: mysql.Pool | undefined; }

// Pool reaproveitado entre requisições (evita abrir conexão a cada chamada).
export function pool() {
  if (!globalThis.__pool) {
    globalThis.__pool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE || 'controle_projetos',
      connectionLimit: 5,
      connectTimeout: 15000,
      // MYSQL_SSL=off desliga TLS; MYSQL_SSL_VERIFY=on exige certificado válido.
      ssl: process.env.MYSQL_SSL === 'off' ? undefined : { rejectUnauthorized: process.env.MYSQL_SSL_VERIFY === 'on' },
    });
  }
  return globalThis.__pool;
}
