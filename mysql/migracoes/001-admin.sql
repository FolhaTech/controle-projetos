-- Adiciona perfil de administrador (quem pode criar usuários e redefinir senhas).
ALTER TABLE usuarios ADD COLUMN admin TINYINT(1) NOT NULL DEFAULT 0 AFTER ativo;
