# Controle de projetos e ROI

Sistema para cadastrar projetos de automação e calcular ROI, payback, VPL e TIR, com painel consolidado, filtros e exportação para Excel (CSV).
Stack: **Next.js** + **MySQL** (VPS). Login por e-mail e senha; vários usuários enxergam e editam os mesmos dados (a tela se atualiza sozinha a cada poucos segundos).

## Como funciona
O navegador só fala com as rotas `/api` do Next.js. Elas validam a sessão (cookie httpOnly assinado) e acessam o MySQL. O banco nunca é acessado direto pelo navegador.

## Passo a passo

### 1. Banco de dados (MySQL na VPS)
Rode `mysql/schema.mysql.sql` com um usuário que possa criar bancos. Ele cria o banco `controle_projetos` e as tabelas `projetos`, `config` e `usuarios`.
O usuário do app precisa de permissão no banco: `GRANT ALL PRIVILEGES ON controle_projetos.* TO 'usuario'@'%';`

### 2. Variáveis de ambiente
```bash
cp .env.example .env.local   # preencha MYSQL_* e gere o JWT_SECRET
npm install
```

### 3. Importar projetos e criar usuários
```bash
npm run seed                                  # importa seed/projetos.json (pode repetir)
npm run usuario -- email@empresa.com "senha-com-8-ou-mais-caracteres"
```
Rode `npm run usuario` de novo com o mesmo e-mail para trocar a senha. Para desativar alguém: `update usuarios set ativo=0 where email='...'`.

### 4. Rodar localmente
```bash
npm run dev    # http://localhost:3000
```

### 5. Publicar na Vercel
1. Suba o repositório no GitHub e importe na Vercel.
2. Em **Environment Variables** cadastre: `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` e `JWT_SECRET`.
3. O MySQL da VPS precisa aceitar conexões vindas da Vercel (que não tem IP fixo). Use uma senha forte, um usuário com permissão só no banco `controle_projetos` e TLS.

## Estrutura
- `app/page.tsx`: login e carregamento da tela. `app/markup.ts` e `public/legacy.js`: telas e cálculos.
- `app/api/auth/*`: login, logout e sessão. `app/api/data/*`: leitura e gravação de `projetos` e `config`.
- `lib/db.ts` (MySQL), `lib/auth.ts` (sessão JWT), `lib/db-shim.ts` (liga a tela à API).
- `mysql/schema.mysql.sql`: tabelas. `seed/` e `scripts/`: importação e criação de usuários.

## Observações
- Todo usuário logado pode editar e excluir qualquer projeto. Perfis (só leitura/admin) podem ser adicionados depois.
- Parâmetros de cálculo (encargos, horas/mês, taxa, horizonte) ficam na tabela `config` e valem para todos.
- "Esqueci a senha": não há envio de e-mail; o administrador troca a senha com `npm run usuario`.
- TLS: por padrão a conexão com o MySQL é cifrada sem validar o certificado. Para validar, use `MYSQL_SSL_VERIFY=on`.
