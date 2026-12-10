-- Candeia Premium e painel do professor (10/12/2026).
-- Rodar UMA vez no banco que já existe, ANTES de publicar o worker novo:
--   npx wrangler d1 execute candeia --remote --file=candeia-api/migracao-2026-12-10-premium.sql
--
-- Premium vale enquanto premium_ate (fim do ciclo pago) for maior que agora.
-- Cada ciclo tem 30 dias e começa na confirmação do pagamento (é o período da fatura na Stripe).
-- premium_matches_usados conta os matches do ciclo: os 20 primeiros são inclusos, do 21º em diante são excedentes.
-- O contador volta a zero só quando a Stripe confirma a renovação (invoice.paid). Nada acumula.

ALTER TABLE professores ADD COLUMN premium_ate TEXT;
ALTER TABLE professores ADD COLUMN premium_ciclo_inicio TEXT;
ALTER TABLE professores ADD COLUMN premium_cancelado INTEGER NOT NULL DEFAULT 0;
ALTER TABLE professores ADD COLUMN premium_matches_usados INTEGER NOT NULL DEFAULT 0;
ALTER TABLE professores ADD COLUMN premium_assinatura TEXT;      -- id da assinatura na Stripe (sub_...)
ALTER TABLE professores ADD COLUMN stripe_cliente TEXT;          -- id do cliente na Stripe (cus_...)

-- Como cada match aceito foi pago: incluso no Premium, excedente (cobrado no fim do ciclo) ou avulso.
ALTER TABLE interesses ADD COLUMN cobranca TEXT CHECK (cobranca IN ('incluso','excedente','avulso'));
ALTER TABLE interesses ADD COLUMN ciclo_inicio TEXT;
ALTER TABLE interesses ADD COLUMN excedente_reportado INTEGER NOT NULL DEFAULT 0; -- 1 quando a Stripe já registrou o excedente

-- Pagamentos do professor à Candeia (assinatura, excedentes e matches avulsos), espelho da Stripe.
CREATE TABLE IF NOT EXISTS pagamentos (
  id TEXT PRIMARY KEY,                 -- id da fatura ou do pagamento na Stripe (in_..., pi_...)
  professor_id TEXT NOT NULL REFERENCES usuarios(id),
  tipo TEXT NOT NULL CHECK (tipo IN ('premium','excedentes','avulso','reembolso')),
  descricao TEXT,
  moeda TEXT NOT NULL CHECK (moeda IN ('BRL','USD','EUR')),
  valor REAL NOT NULL,
  excedentes INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('pago','pendente','falhou','reembolsado')),
  periodo_inicio TEXT, periodo_fim TEXT,
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_pagamentos_prof ON pagamentos(professor_id, criado_em);

-- Eventos da Stripe já processados: o mesmo aviso nunca é aplicado duas vezes.
CREATE TABLE IF NOT EXISTS stripe_eventos (id TEXT PRIMARY KEY, tipo TEXT, recebido_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));

-- Avisos ao professor. A chave impede aviso repetido (ex.: "faltam 4 matches" uma vez por ciclo).
CREATE TABLE IF NOT EXISTS notificacoes (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id),
  chave TEXT NOT NULL,
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL,
  lida INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (usuario_id, chave)
);
CREATE INDEX IF NOT EXISTS idx_notif_usuario ON notificacoes(usuario_id, lida, criado_em);

-- Gestão financeira opcional do professor: tudo o que ele mesmo registra (as aulas são pagas fora da Candeia).
CREATE TABLE IF NOT EXISTS lancamentos (
  id TEXT PRIMARY KEY,
  professor_id TEXT NOT NULL REFERENCES usuarios(id),
  tipo TEXT NOT NULL CHECK (tipo IN ('receita','despesa')),
  categoria TEXT,
  descricao TEXT,
  aluno TEXT,
  aulas INTEGER NOT NULL DEFAULT 0,
  moeda TEXT NOT NULL DEFAULT 'BRL' CHECK (moeda IN ('BRL','USD','EUR')),
  valor REAL NOT NULL CHECK (valor >= 0),
  data TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'recebido' CHECK (status IN ('recebido','pendente','pago','a_pagar')),
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_lanc_prof ON lancamentos(professor_id, data);
CREATE INDEX IF NOT EXISTS idx_prof_premium ON professores(premium_ate);
