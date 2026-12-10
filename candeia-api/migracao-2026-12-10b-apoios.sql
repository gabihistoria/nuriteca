-- Apoios voluntários (gorjetas) dos alunos aos professores (10/12/2026).
-- Rodar depois de migracao-2026-12-10-premium.sql e antes de publicar o worker:
--   npx wrangler d1 execute candeia --remote --file=candeia-api/migracao-2026-12-10b-apoios.sql
--
-- O dinheiro passa pela Stripe Connect: o aluno paga, a Stripe separa 15% para a Candeia
-- (application_fee) e manda 85% para a conta Stripe do professor (transfer_data.destination).
-- Os valores ficam guardados em centavos para não haver erro de arredondamento.

ALTER TABLE professores ADD COLUMN stripe_conta TEXT;                       -- conta conectada do professor (acct_...)
ALTER TABLE professores ADD COLUMN stripe_conta_ativa INTEGER NOT NULL DEFAULT 0; -- 1 quando a Stripe libera cobranças e repasses

-- Aceites com data e versão: Termos, Privacidade, Conduta e a comissão dos apoios.
CREATE TABLE IF NOT EXISTS aceites (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id),
  documento TEXT NOT NULL,            -- ex.: 'comissao-apoios'
  versao TEXT NOT NULL,               -- ex.: '2026-12-10'
  aceito_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  ip_hash TEXT,                       -- hash do IP, não o IP
  UNIQUE (usuario_id, documento, versao)
);

CREATE TABLE IF NOT EXISTS apoios (
  id TEXT PRIMARY KEY,
  aluno_id TEXT NOT NULL REFERENCES usuarios(id),
  professor_id TEXT NOT NULL REFERENCES usuarios(id),
  moeda TEXT NOT NULL CHECK (moeda IN ('BRL','USD','EUR')),
  bruto_centavos INTEGER NOT NULL CHECK (bruto_centavos > 0),
  comissao_centavos INTEGER NOT NULL CHECK (comissao_centavos >= 0),   -- 15% da Candeia
  liquido_centavos INTEGER NOT NULL CHECK (liquido_centavos >= 0),     -- 85% do professor
  mensagem TEXT,
  status TEXT NOT NULL DEFAULT 'aguardando' CHECK (status IN ('aguardando','confirmado','falhou','expirado','reembolsado')),
  repasse TEXT NOT NULL DEFAULT 'pendente' CHECK (repasse IN ('pendente','disponivel','repassado','estornado')),
  pais_aluno TEXT,
  stripe_sessao TEXT UNIQUE,
  stripe_pagamento TEXT,
  stripe_conta TEXT,
  confirmado_em TEXT,
  disponivel_em TEXT,
  repassado_em TEXT,
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_apoios_prof ON apoios(professor_id, status, confirmado_em);
CREATE INDEX IF NOT EXISTS idx_apoios_data ON apoios(status, confirmado_em);
CREATE INDEX IF NOT EXISTS idx_apoios_conta ON apoios(stripe_conta, repasse);
