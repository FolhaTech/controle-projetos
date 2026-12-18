-- Banco do Controle de projetos (MySQL 5.7+ / 8.x / MariaDB 10.2+)
-- Uso: mysql -u USUARIO -p < mysql/schema.mysql.sql

CREATE DATABASE IF NOT EXISTS controle_projetos
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE controle_projetos;

-- Cada projeto é guardado como JSON, igual ao modelo usado no Supabase.
CREATE TABLE IF NOT EXISTS projetos (
  id          VARCHAR(64)  NOT NULL PRIMARY KEY,
  data        JSON         NOT NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  updated_by  INT UNSIGNED NULL
) ENGINE=InnoDB;

-- Parâmetros de cálculo (encargos, horas/mês, taxa, horizonte).
CREATE TABLE IF NOT EXISTS config (
  id          VARCHAR(64) NOT NULL PRIMARY KEY,
  data        JSON        NOT NULL,
  updated_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO config (id, data)
VALUES ('geral', '{"encargos":1,"horasMes":160,"taxa":12,"horizonte":36}');

-- Usuários da equipe (a senha é guardada só como hash, nunca em texto).
CREATE TABLE IF NOT EXISTS usuarios (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email       VARCHAR(190) NOT NULL UNIQUE,
  senha_hash  VARCHAR(255) NOT NULL,
  ativo       TINYINT(1)   NOT NULL DEFAULT 1,
  admin       TINYINT(1)   NOT NULL DEFAULT 0,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
