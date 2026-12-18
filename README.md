# Controle de projetos e ROI

Sistema para cadastrar projetos de automação e calcular ROI, payback, VPL e TIR, com painel consolidado, filtros e exportação para Excel (CSV).
Stack: **Next.js** (Vercel) + **Supabase** (Postgres + Auth por e-mail/senha). Vários usuários logados enxergam e editam os mesmos dados, com atualização em tempo real.

## Passo a passo

### 1. Criar o projeto no Supabase
1. Acesse https://supabase.com, entre e clique em **New project** (escolha nome, senha do banco e região, ex.: South America).
2. Com o projeto pronto, abra **SQL Editor > New query**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**. Isso cria as tabelas `projetos` e `config`, as regras de acesso (só usuários logados) e o tempo real.
3. Em **Project Settings > API**, copie: **Project URL**, **anon public key** e **service_role key** (esta é secreta).

### 2. Criar os usuários da equipe
1. **Authentication > Sign In / Providers > Email**: mantenha Email ligado e **desative "Allow new users to sign up"** (assim só entra quem você convidar).
2. **Authentication > Users > Add user** (ou *Invite user*): informe e-mail e senha de cada pessoa. Marque "Auto Confirm User" se criar com senha.
3. Depois de publicar, em **Authentication > URL Configuration**, ajuste **Site URL** para o endereço da Vercel (necessário para o "Esqueci a senha").

### 3. Rodar localmente e importar os 10 projetos
```bash
cp .env.example .env.local   # preencha com os valores do passo 1.3
npm install
npm run seed                 # importa os 10 projetos de seed/projetos.json (pode rodar mais de uma vez)
npm run dev                  # http://localhost:3000
```

### 4. Publicar na Vercel
1. Suba esta pasta para um repositório no GitHub (ex.: `controle-projetos`).
2. Na Vercel (conta suporte@folhatech.com.br): **Add New > Project**, importe o repositório (framework Next.js é detectado sozinho).
3. Em **Environment Variables**, adicione **somente**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

   (Não coloque a `SUPABASE_SERVICE_ROLE_KEY` na Vercel.)
4. Clique em **Deploy**. Abra o endereço gerado e entre com um dos usuários criados no passo 2.
5. Volte ao Supabase e coloque esse endereço em **Authentication > URL Configuration > Site URL**.

## Estrutura
- `app/page.tsx`: login e carregamento da tela. `app/markup.ts` e `public/legacy.js`: telas e cálculos (idênticos ao protótipo).
- `lib/db-shim.ts`: liga a tela ao Supabase (leitura, gravação e tempo real).
- `supabase/schema.sql`: tabelas e permissões. `seed/projetos.json` + `scripts/seed.mjs`: importação inicial.

## Observações
- Todo usuário logado pode editar e excluir qualquer projeto. Se precisar de perfis (só leitura, admin), dá para evoluir as políticas RLS.
- Parâmetros de cálculo (encargos, horas/mês, taxa, horizonte) ficam na tabela `config` e valem para todos.
