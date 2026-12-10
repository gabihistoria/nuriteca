// Candeia by Nuriteca: programa que conversa com o banco de dados (Cloudflare Worker + D1).
//
// O que já faz:
// - Vitrine: lista os professores, com os Premium primeiro, em rodízio.
// - Premium: assinatura na Stripe (ciclo de 30 dias), ativação e renovação automáticas pelo aviso da Stripe,
//   20 matches inclusos por ciclo, excedentes medidos e cobrados pela Stripe no fim do ciclo, avisos ao professor.
// - Painel do professor: os dados dele e a gestão financeira que ele mesmo preenche.
// - Apoios (gorjetas): o aluno paga pela Stripe Connect; 15% ficam com a Candeia e 85% vão direto para a conta Stripe do professor.
//
// Segredos (wrangler secret put ...): STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_WEBHOOK_SECRET_CONNECT.
// Variáveis (wrangler.jsonc): STRIPE_PRECO_PREMIUM_BRL/USD/EUR, STRIPE_PRECO_EXCEDENTE_BRL/USD/EUR,
//   STRIPE_MEDIDOR (nome do evento do medidor de excedentes), SITE.
// Login e chat ainda não existem: as rotas do professor já exigem sessão e passam a funcionar quando o login entrar.

const ORIGENS = ["https://nuriteca.com.br", "https://www.nuriteca.com.br"];
export const INCLUSOS = 20;          // matches inclusos por ciclo
export const AVISO_FALTAM = 4;       // avisa quando faltarem 4
export const PRECO_EXCEDENTE = { BRL: 2.99, USD: 0.99, EUR: 0.99 };
export const PRECO_PREMIUM = { BRL: 49.9, USD: 12.99, EUR: 12.99 };
const SIMB = { BRL: "R$", USD: "US$", EUR: "€" };

/* ---------- utilidades ---------- */
const agora = () => new Date().toISOString();
const iso = (segundos) => new Date(segundos * 1000).toISOString();
const dinheiro = (v, m) => `${SIMB[m]} ${Number(v).toFixed(2).replace(".", ",")}`;
const dataBR = (s) => new Date(s).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const uid = () => crypto.randomUUID();

function cors(req) {
  const o = req.headers.get("Origin");
  return {
    "Access-Control-Allow-Origin": ORIGENS.includes(o) ? o : ORIGENS[0],
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}
function json(req, dados, status = 200) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...cors(req) },
  });
}
async function sha256hex(texto) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/* ---------- sessão ---------- */
async function usuarioDaSessao(req, env) {
  const m = (req.headers.get("Authorization") || "").match(/^Bearer\s+(\S{20,})$/);
  if (!m) return null;
  const h = await sha256hex(m[1]);
  return env.DB.prepare(
    `SELECT u.* FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id
      WHERE s.token_hash = ?1 AND s.expira_em > ?2 AND u.bloqueado = 0`
  ).bind(h, agora()).first();
}

/* ---------- Stripe ---------- */
function formulario(obj, prefixo = "", saida = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const chave = prefixo ? `${prefixo}[${k}]` : k;
    if (typeof v === "object") formulario(v, chave, saida);
    else saida.append(chave, String(v));
  }
  return saida;
}
export async function stripe(env, metodo, caminho, params, idempotencia) {
  const r = await fetch(`https://api.stripe.com/v1/${caminho}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
      ...(idempotencia ? { "Idempotency-Key": idempotencia } : {}),
    },
    body: metodo === "GET" ? undefined : formulario(params || {}).toString(),
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Stripe ${r.status}: ${dados?.error?.message || "erro"}`);
  return dados;
}

// Confere a assinatura do aviso da Stripe (cabeçalho Stripe-Signature), com tolerância de 5 minutos.
export async function avisoStripeValido(corpo, cabecalho, segredo, tolerancia = 300) {
  if (!cabecalho || !segredo) return false;
  const partes = Object.fromEntries([]);
  const v1 = [];
  for (const p of cabecalho.split(",")) {
    const [k, v] = p.split("=");
    if (k === "t") partes.t = v;
    if (k === "v1") v1.push(v);
  }
  if (!partes.t || !v1.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(partes.t)) > tolerancia) return false;
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(`${partes.t}.${corpo}`));
  const esperado = [...new Uint8Array(sig)].map((x) => x.toString(16).padStart(2, "0")).join("");
  return v1.some((s) => s.length === esperado.length && [...s].reduce((d, c, i) => d | (c.charCodeAt(0) ^ esperado.charCodeAt(i)), 0) === 0);
}

/* ---------- avisos ao professor ---------- */
async function avisar(env, usuarioId, chave, titulo, texto) {
  // A chave é única por professor: o mesmo aviso nunca sai duas vezes.
  await env.DB.prepare(
    `INSERT OR IGNORE INTO notificacoes (id, usuario_id, chave, titulo, texto) VALUES (?1, ?2, ?3, ?4, ?5)`
  ).bind(uid(), usuarioId, chave, titulo, texto).run();
}

/* ---------- Premium: estado ---------- */
export function estadoPremium(p, quando = agora()) {
  const ativo = !!(p && p.premium_ate && p.premium_ate > quando);
  const usados = ativo ? p.premium_matches_usados || 0 : 0;
  const moeda = p?.moeda || "BRL";
  const excedentes = Math.max(0, usados - INCLUSOS);
  return {
    ativo,
    cancelado: ativo && !!p.premium_cancelado,
    ciclo_inicio: ativo ? p.premium_ciclo_inicio : null,
    ciclo_fim: ativo ? p.premium_ate : null,
    renovacao: ativo && !p.premium_cancelado ? p.premium_ate : null,
    inclusos: INCLUSOS,
    inclusos_usados: Math.min(usados, INCLUSOS),
    inclusos_disponiveis: ativo ? Math.max(0, INCLUSOS - usados) : 0,
    excedentes,
    moeda,
    preco_excedente: PRECO_EXCEDENTE[moeda],
    valor_excedentes: Math.round(excedentes * PRECO_EXCEDENTE[moeda] * 100) / 100,
    mensalidade: PRECO_PREMIUM[moeda],
    proxima_cobranca: ativo
      ? Math.round(((p.premium_cancelado ? 0 : PRECO_PREMIUM[moeda]) + excedentes * PRECO_EXCEDENTE[moeda]) * 100) / 100
      : 0,
  };
}

/* ---------- Premium: aceitar interesse (o match) ---------- */
// Idempotente: aceitar duas vezes o mesmo interesse não conta dois matches nem cobra duas vezes.
export async function aceitarInteresse(env, professorId, interesseId) {
  const i = await env.DB.prepare(`SELECT * FROM interesses WHERE id = ?1 AND professor_id = ?2`).bind(interesseId, professorId).first();
  if (!i) return { status: 404, erro: "interesse não encontrado" };
  if (i.status === "aceito") return { status: 200, ja_aceito: true, cobranca: i.cobranca };
  if (i.status !== "pendente") return { status: 409, erro: "este interesse já foi respondido" };

  const p = await env.DB.prepare(`SELECT * FROM professores WHERE usuario_id = ?1`).bind(professorId).first();
  if (!estadoPremium(p).ativo) {
    // Fora do Premium, o match é avulso e pago na hora (fluxo de pagamento avulso: próxima fase).
    return { status: 402, precisa_pagar: true, valor: PRECO_EXCEDENTE[p?.moeda || "BRL"], moeda: p?.moeda || "BRL" };
  }

  const t = agora();
  // 1) Marca o interesse como aceito só se ainda estiver pendente (trava contra clique duplo).
  const r1 = await env.DB.prepare(
    `UPDATE interesses SET status = 'aceito', respondido_em = ?3 WHERE id = ?1 AND professor_id = ?2 AND status = 'pendente'`
  ).bind(interesseId, professorId, t).run();
  if (!r1.meta?.changes) {
    const de = await env.DB.prepare(`SELECT status, cobranca FROM interesses WHERE id = ?1`).bind(interesseId).first();
    return { status: 200, ja_aceito: de?.status === "aceito", cobranca: de?.cobranca };
  }
  // 2) Soma um match no ciclo, só se o Premium ainda estiver valendo neste instante.
  const c = await env.DB.prepare(
    `UPDATE professores SET premium_matches_usados = premium_matches_usados + 1
      WHERE usuario_id = ?1 AND premium_ate > ?2
      RETURNING premium_matches_usados AS usados, premium_ciclo_inicio AS ciclo, premium_ate AS fim, moeda, stripe_cliente`
  ).bind(professorId, t).first();
  if (!c) {
    // O ciclo acabou no meio do caminho: desfaz e pede o pagamento avulso.
    await env.DB.prepare(`UPDATE interesses SET status = 'pendente', respondido_em = NULL WHERE id = ?1`).bind(interesseId).run();
    return { status: 402, precisa_pagar: true, valor: PRECO_EXCEDENTE[p.moeda], moeda: p.moeda };
  }
  const cobranca = c.usados <= INCLUSOS ? "incluso" : "excedente";
  await env.DB.prepare(`UPDATE interesses SET cobranca = ?2, ciclo_inicio = ?3 WHERE id = ?1`).bind(interesseId, cobranca, c.ciclo).run();

  // 3) Excedente: registra no medidor da Stripe, que soma e cobra no fim do ciclo.
  if (cobranca === "excedente") await reportarExcedente(env, { id: interesseId, stripe_cliente: c.stripe_cliente });

  // 4) Avisos.
  const preco = dinheiro(PRECO_EXCEDENTE[c.moeda], c.moeda);
  if (c.usados === INCLUSOS - AVISO_FALTAM)
    await avisar(env, professorId, `faltam-${c.ciclo}`, `Faltam ${AVISO_FALTAM} matches inclusos`,
      `Você já usou ${c.usados} dos ${INCLUSOS} matches deste ciclo. Depois do ${INCLUSOS}º, cada match custa ${preco}, cobrado no fim do ciclo (${dataBR(c.fim)}).`);
  if (c.usados === INCLUSOS)
    await avisar(env, professorId, `esgotou-${c.ciclo}`, "Você usou os 20 matches inclusos",
      `Os próximos matches deste ciclo custam ${preco} cada e serão somados na cobrança de ${dataBR(c.fim)}.`);
  if (c.usados === INCLUSOS + 1)
    await avisar(env, professorId, `excedente-${c.ciclo}`, "Começaram os matches adicionais",
      `Este foi seu primeiro match além dos ${INCLUSOS} inclusos. Cada adicional custa ${preco} e entra na cobrança de ${dataBR(c.fim)}.`);

  return { status: 200, aceito: true, cobranca, usados: c.usados, disponiveis: Math.max(0, INCLUSOS - c.usados) };
}

// O identificador do evento é o id do interesse: se a mesma chamada for repetida, a Stripe conta uma vez só.
async function reportarExcedente(env, interesse) {
  if (!interesse.stripe_cliente) return false;
  try {
    await stripe(env, "POST", "billing/meter_events", {
      event_name: env.STRIPE_MEDIDOR || "candeia_match_excedente",
      identifier: `excedente-${interesse.id}`,
      payload: { stripe_customer_id: interesse.stripe_cliente, value: 1 },
    }, `excedente-${interesse.id}`);
    await env.DB.prepare(`UPDATE interesses SET excedente_reportado = 1 WHERE id = ?1`).bind(interesse.id).run();
    return true;
  } catch (e) {
    return false; // fica com excedente_reportado = 0 e a rotina diária tenta de novo
  }
}

/* ---------- Premium: avisos da Stripe ---------- */
function precosPremium(env) { return new Set(["BRL", "USD", "EUR"].map((m) => env[`STRIPE_PRECO_PREMIUM_${m}`]).filter(Boolean)); }
function precosExcedente(env) { return new Set(["BRL", "USD", "EUR"].map((m) => env[`STRIPE_PRECO_EXCEDENTE_${m}`]).filter(Boolean)); }
const precoDaLinha = (l) => l?.pricing?.price_details?.price || l?.price?.id || l?.plan?.id || null;
const assinaturaDaFatura = (f) => f.subscription || f.parent?.subscription_details?.subscription || null;
const metaDaFatura = (f) => f.subscription_details?.metadata || f.parent?.subscription_details?.metadata || {};

async function professorDoEvento(env, { usuarioId, assinatura, cliente }) {
  if (usuarioId) { const p = await env.DB.prepare(`SELECT * FROM professores WHERE usuario_id = ?1`).bind(usuarioId).first(); if (p) return p; }
  if (assinatura) { const p = await env.DB.prepare(`SELECT * FROM professores WHERE premium_assinatura = ?1`).bind(assinatura).first(); if (p) return p; }
  if (cliente) { const p = await env.DB.prepare(`SELECT * FROM professores WHERE stripe_cliente = ?1`).bind(cliente).first(); if (p) return p; }
  return null;
}

export async function processarEventoStripe(env, evento) {
  // Evento já processado: não faz nada (a Stripe pode reenviar o mesmo aviso).
  const ja = await env.DB.prepare(`SELECT 1 FROM stripe_eventos WHERE id = ?1`).bind(evento.id).first();
  if (ja) return { duplicado: true };

  const o = evento.data?.object || {};
  let resultado = (await eventoApoio(env, evento)) || { ignorado: true };

  if (resultado.ignorado === undefined) { /* já tratado como apoio */ }
  else if (evento.type === "invoice.paid") resultado = await faturaPaga(env, o);
  else if (evento.type === "invoice.payment_failed") resultado = await faturaFalhou(env, o);
  else if (evento.type === "customer.subscription.updated") resultado = await assinaturaMudou(env, o);
  else if (evento.type === "customer.subscription.deleted") resultado = await assinaturaEncerrada(env, o);
  else if (evento.type === "charge.refunded") resultado = await cobrancaDevolvida(env, o);

  await env.DB.prepare(`INSERT OR IGNORE INTO stripe_eventos (id, tipo) VALUES (?1, ?2)`).bind(evento.id, evento.type).run();
  return resultado;
}

async function faturaPaga(env, f) {
  const assinatura = assinaturaDaFatura(f);
  if (!assinatura) return { ignorado: "fatura sem assinatura" };
  const p = await professorDoEvento(env, { usuarioId: metaDaFatura(f).usuario_id, assinatura, cliente: f.customer });
  if (!p) return { erro: "professor não encontrado" };

  const linhas = f.lines?.data || [];
  const lp = linhas.find((l) => precosPremium(env).has(precoDaLinha(l)));
  const le = linhas.filter((l) => precosExcedente(env).has(precoDaLinha(l)));
  const excedentes = le.reduce((s, l) => s + (l.quantity || 0), 0);
  const moeda = String(f.currency || "brl").toUpperCase();

  // Segunda assinatura por engano (dois cliques, duas abas): cancela a nova e devolve o dinheiro.
  if (lp && f.billing_reason === "subscription_create" && p.premium_assinatura && p.premium_assinatura !== assinatura && estadoPremium(p).ativo) {
    await stripe(env, "DELETE", `subscriptions/${assinatura}`, {}, `dup-cancel-${assinatura}`);
    const pi = f.payment_intent || f.payments?.data?.[0]?.payment?.payment_intent;
    if (pi) await stripe(env, "POST", "refunds", { payment_intent: pi, reason: "duplicate" }, `dup-refund-${f.id}`);
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pagamentos (id, professor_id, tipo, descricao, moeda, valor, status) VALUES (?1, ?2, 'reembolso', ?3, ?4, ?5, 'reembolsado')`
    ).bind(f.id, p.usuario_id, "Assinatura duplicada cancelada e devolvida", moeda, (f.amount_paid || 0) / 100).run();
    await avisar(env, p.usuario_id, `duplicada-${assinatura}`, "Cobrança duplicada devolvida",
      "Identificamos uma segunda assinatura Premium na sua conta. Ela foi cancelada e o valor está sendo devolvido. Seu Premium segue normalmente.");
    return { duplicada: true };
  }

  if (lp) {
    const inicio = iso(lp.period.start), fim = iso(lp.period.end);
    // Só avança o ciclo se o fim novo for depois do atual: aviso repetido ou fora de ordem não zera o contador.
    const r = await env.DB.prepare(
      `UPDATE professores SET premium_ate = ?2, premium_ciclo_inicio = ?3, premium_matches_usados = 0,
              premium_assinatura = ?4, stripe_cliente = ?5,
              premium_cancelado = CASE WHEN ?6 = 'subscription_create' THEN 0 ELSE premium_cancelado END,
              atualizado_em = ?7
        WHERE usuario_id = ?1 AND (premium_ate IS NULL OR premium_ate < ?2)`
    ).bind(p.usuario_id, fim, inicio, assinatura, f.customer, f.billing_reason, agora()).run();
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pagamentos (id, professor_id, tipo, descricao, moeda, valor, excedentes, status, periodo_inicio, periodo_fim)
       VALUES (?1, ?2, 'premium', ?3, ?4, ?5, ?6, 'pago', ?7, ?8)`
    ).bind(f.id, p.usuario_id, excedentes ? `Premium + ${excedentes} matches adicionais do ciclo anterior` : "Premium", moeda, (f.amount_paid || 0) / 100, excedentes, inicio, fim).run();
    if (r.meta?.changes) {
      const novo = f.billing_reason === "subscription_create";
      await avisar(env, p.usuario_id, `ciclo-${inicio}`, novo ? "Premium ativado" : "Premium renovado",
        `${novo ? "Seu cartão já aparece com o selo dourado e em destaque na vitrine." : "Seu saldo voltou para 20 matches inclusos."} O ciclo vai até ${dataBR(fim)}.`);
    }
    return { ciclo: r.meta?.changes ? "avançou" : "mantido", inicio, fim, excedentes };
  }

  // Fatura só de excedentes (a final, depois de um cancelamento): registra o pagamento, sem mexer no ciclo.
  await env.DB.prepare(
    `INSERT OR IGNORE INTO pagamentos (id, professor_id, tipo, descricao, moeda, valor, excedentes, status) VALUES (?1, ?2, 'excedentes', ?3, ?4, ?5, ?6, 'pago')`
  ).bind(f.id, p.usuario_id, `${excedentes} matches adicionais`, moeda, (f.amount_paid || 0) / 100, excedentes).run();
  return { excedentes };
}

async function faturaFalhou(env, f) {
  const assinatura = assinaturaDaFatura(f);
  const p = await professorDoEvento(env, { usuarioId: metaDaFatura(f).usuario_id, assinatura, cliente: f.customer });
  if (!p) return { erro: "professor não encontrado" };
  const moeda = String(f.currency || "brl").toUpperCase();
  await env.DB.prepare(
    `INSERT INTO pagamentos (id, professor_id, tipo, descricao, moeda, valor, status) VALUES (?1, ?2, 'premium', 'Renovação não aprovada', ?3, ?4, 'falhou')
     ON CONFLICT(id) DO UPDATE SET status = 'falhou' WHERE pagamentos.status <> 'pago'`
  ).bind(f.id, p.usuario_id, moeda, (f.amount_due || 0) / 100).run();
  const fim = p.premium_ate ? dataBR(p.premium_ate) : "o fim do ciclo";
  await avisar(env, p.usuario_id, `falhou-${f.id}`, "Não conseguimos renovar o Premium",
    `O pagamento não foi aprovado. Seu Premium vale até ${fim}. Atualize o cartão no painel para não perder o selo e o destaque.`);
  return { falhou: true };
}

async function assinaturaMudou(env, s) {
  if (["canceled", "unpaid", "incomplete_expired"].includes(s.status)) return assinaturaEncerrada(env, s);
  const r = await env.DB.prepare(`UPDATE professores SET premium_cancelado = ?2 WHERE premium_assinatura = ?1`)
    .bind(s.id, s.cancel_at_period_end ? 1 : 0).run();
  return { cancelado: !!s.cancel_at_period_end, alterados: r.meta?.changes || 0 };
}

async function assinaturaEncerrada(env, s) {
  // Termina o Premium no momento em que a Stripe encerrou a assinatura (no fim do ciclo ou na hora, se houve desistência).
  const fim = s.ended_at ? iso(s.ended_at) : agora();
  const p = await env.DB.prepare(`SELECT * FROM professores WHERE premium_assinatura = ?1`).bind(s.id).first();
  if (!p) return { ignorado: "assinatura desconhecida" };
  await env.DB.prepare(
    `UPDATE professores SET premium_cancelado = 1, premium_ate = CASE WHEN premium_ate IS NULL OR premium_ate > ?2 THEN ?2 ELSE premium_ate END WHERE premium_assinatura = ?1`
  ).bind(s.id, fim).run();
  await avisar(env, p.usuario_id, `encerrada-${s.id}`, "Seu Premium foi encerrado",
    "O selo dourado e o destaque na vitrine saíram do seu cartão. Você pode assinar de novo quando quiser.");
  return { encerrado: fim };
}

async function cobrancaDevolvida(env, c) {
  if (!c.invoice) return { ignorado: true };
  await env.DB.prepare(`UPDATE pagamentos SET status = 'reembolsado' WHERE id = ?1`).bind(c.invoice).run();
  return { reembolsado: c.invoice };
}

/* ---------- Premium: ações do professor ---------- */
async function abrirAssinatura(env, u, p) {
  const est = estadoPremium(p);
  if (est.ativo && !est.cancelado) return { status: 409, erro: "Seu Premium já está ativo." };
  if (est.ativo && est.cancelado) return { status: 409, erro: "Seu Premium está cancelado, mas ainda vale. Use reativar." };
  const m = p.moeda || "BRL";
  const sessao = await stripe(env, "POST", "checkout/sessions", {
    mode: "subscription",
    client_reference_id: u.id,
    customer: p.stripe_cliente || undefined,
    customer_email: p.stripe_cliente ? undefined : u.email,
    "payment_method_types[0]": "card",
    line_items: { 0: { price: env[`STRIPE_PRECO_PREMIUM_${m}`], quantity: 1 }, 1: { price: env[`STRIPE_PRECO_EXCEDENTE_${m}`] } },
    subscription_data: { metadata: { usuario_id: u.id } },
    metadata: { usuario_id: u.id },
    success_url: `${env.SITE || ORIGENS[0]}/candeia/professor/?premium=ok`,
    cancel_url: `${env.SITE || ORIGENS[0]}/candeia/professor/?premium=cancelado`,
  }, `premium-${u.id}-${new Date().toISOString().slice(0, 13)}`); // mesmo pedido na mesma hora = mesma sessão
  return { status: 200, url: sessao.url };
}
async function mudarCancelamento(env, p, cancelar) {
  if (!p.premium_assinatura || !estadoPremium(p).ativo) return { status: 409, erro: "Não há Premium ativo." };
  await stripe(env, "POST", `subscriptions/${p.premium_assinatura}`, { cancel_at_period_end: cancelar ? "true" : "false" });
  await env.DB.prepare(`UPDATE professores SET premium_cancelado = ?2 WHERE usuario_id = ?1`).bind(p.usuario_id, cancelar ? 1 : 0).run();
  return { status: 200, cancelado: cancelar, beneficios_ate: p.premium_ate };
}

/* ---------- Painel do professor ---------- */
async function painel(env, p, de, ate) {
  const q = (sql, ...b) => env.DB.prepare(sql).bind(...b);
  const [alunos, nac, porMes, pags, lanc, notif, apoios, aceite] = await Promise.all([
    q(`SELECT COUNT(DISTINCT aluno_id) AS n FROM interesses WHERE professor_id = ?1 AND status = 'aceito' AND respondido_em BETWEEN ?2 AND ?3`, p.usuario_id, de, ate).first(),
    q(`SELECT COALESCE(u.pais, '') AS pais, COUNT(DISTINCT i.aluno_id) AS n FROM interesses i JOIN usuarios u ON u.id = i.aluno_id
        WHERE i.professor_id = ?1 AND i.status = 'aceito' AND i.respondido_em BETWEEN ?2 AND ?3 GROUP BY u.pais ORDER BY n DESC`, p.usuario_id, de, ate).all(),
    q(`SELECT substr(respondido_em, 1, 7) AS mes, cobranca, COUNT(*) AS n FROM interesses
        WHERE professor_id = ?1 AND status = 'aceito' AND respondido_em BETWEEN ?2 AND ?3 GROUP BY mes, cobranca ORDER BY mes`, p.usuario_id, de, ate).all(),
    q(`SELECT id, tipo, descricao, moeda, valor, excedentes, status, periodo_inicio, periodo_fim, criado_em FROM pagamentos
        WHERE professor_id = ?1 ORDER BY criado_em DESC LIMIT 200`, p.usuario_id).all(),
    q(`SELECT * FROM lancamentos WHERE professor_id = ?1 AND data BETWEEN substr(?2, 1, 10) AND substr(?3, 1, 10) ORDER BY data DESC`, p.usuario_id, de, ate).all(),
    q(`SELECT id, titulo, texto, lida, criado_em FROM notificacoes WHERE usuario_id = ?1 ORDER BY criado_em DESC LIMIT 30`, p.usuario_id).all(),
    q(`SELECT a.id, a.moeda, a.bruto_centavos, a.comissao_centavos, a.liquido_centavos, a.mensagem, a.status, a.repasse, a.pais_aluno,
              a.confirmado_em, a.disponivel_em, a.repassado_em, u.nome AS aluno
         FROM apoios a JOIN usuarios u ON u.id = a.aluno_id
        WHERE a.professor_id = ?1 AND a.status IN ('confirmado','reembolsado') ORDER BY a.confirmado_em DESC LIMIT 500`, p.usuario_id).all(),
    q(`SELECT 1 AS ok FROM aceites WHERE usuario_id = ?1 AND documento = 'comissao-apoios' AND versao = ?2`, p.usuario_id, VERSAO_COMISSAO).first(),
  ]);
  return {
    premium: estadoPremium(p),
    alunos: alunos?.n || 0,
    nacionalidades: nac.results,
    matches_por_mes: porMes.results,
    pagamentos: pags.results,
    lancamentos: lanc.results,
    notificacoes: notif.results,
    apoios: {
      ativo: !!(p.stripe_conta && p.stripe_conta_ativa && aceite),
      aceite_comissao: !!aceite, versao_comissao: VERSAO_COMISSAO, conta_conectada: !!p.stripe_conta,
      totais: totaisApoios(apoios.results),
      // Só o primeiro nome do aluno: o e-mail nunca sai do servidor.
      historico: apoios.results.map((a) => ({ ...a, aluno: String(a.aluno || "").split(" ")[0] })),
    },
  };
}

const TIPOS = ["receita", "despesa"], STATUS = ["recebido", "pendente", "pago", "a_pagar"], MOEDAS = ["BRL", "USD", "EUR"];
function validaLancamento(d) {
  const e = [];
  if (!TIPOS.includes(d.tipo)) e.push("tipo");
  if (!(Number(d.valor) >= 0) || Number(d.valor) > 1e7) e.push("valor");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.data || "")) e.push("data");
  if (d.moeda && !MOEDAS.includes(d.moeda)) e.push("moeda");
  if (d.status && !STATUS.includes(d.status)) e.push("status");
  if (d.aulas && !(Number.isInteger(Number(d.aulas)) && Number(d.aulas) >= 0 && Number(d.aulas) < 10000)) e.push("aulas");
  return e;
}

/* ---------- Apoios (gorjetas) ---------- */
export const COMISSAO_PCT = 15;                 // % da Candeia
export const VERSAO_COMISSAO = "2026-12-10";    // versão do texto da comissão nos Termos
export const APOIO_MIN = { BRL: 500, USD: 100, EUR: 100 };      // centavos: R$ 5, US$ 1, € 1
export const APOIO_MAX = { BRL: 100000, USD: 20000, EUR: 20000 }; // R$ 1.000, US$ 200, € 200
const DIAS_LIBERACAO = 7;                      // estimativa até o valor ficar disponível na Stripe do professor

// Divide em centavos: a comissão é arredondada e o professor fica com o resto, então a soma bate sempre.
export function dividirApoio(brutoCentavos) {
  const comissao = Math.round((brutoCentavos * COMISSAO_PCT) / 100);
  return { bruto: brutoCentavos, comissao, liquido: brutoCentavos - comissao };
}
// Mesma regra do chat antes do match: mensagem de agradecimento sem contatos nem links.
export function mensagemValida(texto) {
  const t = String(texto || "").trim().slice(0, 300);
  if (!t) return { ok: true, texto: "" };
  const contato = /(https?:\/\/|www\.|\.(com|br|net|org|io)\b|@[a-z0-9_.]{2,}|[\w.+-]+@[\w-]+\.\w+|(\d[\s().-]*){8,})/i;
  if (contato.test(t)) return { ok: false, erro: "A mensagem não pode ter telefone, e-mail, @ ou links." };
  return { ok: true, texto: t };
}

async function podeReceberApoio(env, profId) {
  const p = await env.DB.prepare(
    `SELECT p.*, u.nome, u.bloqueado FROM professores p JOIN usuarios u ON u.id = p.usuario_id WHERE p.usuario_id = ?1`
  ).bind(profId).first();
  if (!p || p.bloqueado || !p.publicado || p.identidade !== "aprovado") return { ok: false, erro: "professor indisponível" };
  if (!p.stripe_conta || !p.stripe_conta_ativa) return { ok: false, erro: "Este professor ainda não recebe apoios." };
  const ac = await env.DB.prepare(`SELECT 1 FROM aceites WHERE usuario_id = ?1 AND documento = 'comissao-apoios' AND versao = ?2`).bind(profId, VERSAO_COMISSAO).first();
  if (!ac) return { ok: false, erro: "Este professor ainda não recebe apoios." };
  return { ok: true, p };
}

export async function criarApoio(env, aluno, dados) {
  if (!dados || typeof dados !== "object") return { status: 400, erro: "dados inválidos" };
  if (dados.professor_id === aluno.id) return { status: 400, erro: "não é possível apoiar a si mesmo" };
  const ver = await podeReceberApoio(env, String(dados.professor_id || ""));
  if (!ver.ok) return { status: 409, erro: ver.erro };
  const p = ver.p, moeda = p.moeda || "BRL";
  const centavos = Math.round(Number(dados.valor) * 100);
  if (!Number.isFinite(centavos) || centavos < APOIO_MIN[moeda] || centavos > APOIO_MAX[moeda])
    return { status: 400, erro: `Escolha um valor entre ${dinheiro(APOIO_MIN[moeda] / 100, moeda)} e ${dinheiro(APOIO_MAX[moeda] / 100, moeda)}.` };
  const msg = mensagemValida(dados.mensagem);
  if (!msg.ok) return { status: 400, erro: msg.erro };
  // Trava contra abuso: no máximo 5 apoios em aberto por aluno na última hora.
  const umaHora = new Date(Date.now() - 36e5).toISOString();
  const abertos = await env.DB.prepare(`SELECT COUNT(*) AS n FROM apoios WHERE aluno_id = ?1 AND status = 'aguardando' AND criado_em > ?2`).bind(aluno.id, umaHora).first();
  if ((abertos?.n || 0) >= 5) return { status: 429, erro: "Muitos apoios em aberto. Tente de novo mais tarde." };

  const { bruto, comissao, liquido } = dividirApoio(centavos), id = uid();
  await env.DB.prepare(
    `INSERT INTO apoios (id, aluno_id, professor_id, moeda, bruto_centavos, comissao_centavos, liquido_centavos, mensagem, pais_aluno, stripe_conta)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`
  ).bind(id, aluno.id, p.usuario_id, moeda, bruto, comissao, liquido, msg.texto || null, aluno.pais || null, p.stripe_conta).run();

  const site = env.SITE || ORIGENS[0];
  const sessao = await stripe(env, "POST", "checkout/sessions", {
    mode: "payment",
    "payment_method_types[0]": "card",
    "payment_method_types[1]": moeda === "BRL" ? "pix" : undefined,
    line_items: { 0: { quantity: 1, price_data: { currency: moeda.toLowerCase(), unit_amount: bruto, product_data: { name: `Apoio voluntário a ${String(p.nome || "").split(" ")[0]}` } } } },
    payment_intent_data: { application_fee_amount: comissao, transfer_data: { destination: p.stripe_conta }, metadata: { tipo: "apoio", apoio_id: id } },
    metadata: { tipo: "apoio", apoio_id: id },
    client_reference_id: aluno.id,
    customer_email: aluno.email,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    success_url: `${site}/candeia/?apoio=ok&id=${id}`,
    cancel_url: `${site}/candeia/?apoio=cancelado`,
  }, `apoio-${id}`);
  await env.DB.prepare(`UPDATE apoios SET stripe_sessao = ?2 WHERE id = ?1`).bind(id, sessao.id).run();
  return { status: 200, id, url: sessao.url, bruto: bruto / 100, comissao: comissao / 100, liquido: liquido / 100, moeda };
}

async function confirmarApoio(env, sessao) {
  const id = sessao.metadata?.apoio_id;
  const a = id && (await env.DB.prepare(`SELECT * FROM apoios WHERE id = ?1`).bind(id).first());
  if (!a) return { erro: "apoio não encontrado" };
  // Confere valor e moeda com o que foi gravado: nada de confirmar um valor diferente.
  if (sessao.amount_total !== a.bruto_centavos || String(sessao.currency).toUpperCase() !== a.moeda) {
    await env.DB.prepare(`UPDATE apoios SET status = 'falhou' WHERE id = ?1 AND status = 'aguardando'`).bind(id).run();
    return { erro: "valor não confere" };
  }
  const t = agora(), libera = new Date(Date.now() + DIAS_LIBERACAO * 864e5).toISOString();
  const r = await env.DB.prepare(
    `UPDATE apoios SET status = 'confirmado', stripe_pagamento = ?2, confirmado_em = ?3, disponivel_em = ?4 WHERE id = ?1 AND status = 'aguardando'`
  ).bind(id, sessao.payment_intent || null, t, libera).run();
  if (r.meta?.changes) {
    const aluno = await env.DB.prepare(`SELECT nome FROM usuarios WHERE id = ?1`).bind(a.aluno_id).first();
    const primeiro = String(aluno?.nome || "Um aluno").split(" ")[0];
    await avisar(env, a.professor_id, `apoio-${id}`, `${primeiro} apoiou você`,
      `Você recebeu um apoio de ${dinheiro(a.bruto_centavos / 100, a.moeda)}. Depois da comissão da Candeia, ${dinheiro(a.liquido_centavos / 100, a.moeda)} vão para a sua conta.${a.mensagem ? ` Mensagem: "${a.mensagem}"` : ""}`);
    await avisar(env, a.aluno_id, `apoio-ok-${id}`, "Apoio confirmado", `Obrigado! Seu apoio de ${dinheiro(a.bruto_centavos / 100, a.moeda)} foi confirmado.`);
  }
  return { apoio: id, confirmado: !!r.meta?.changes };
}

async function eventoApoio(env, evento) {
  const o = evento.data?.object || {};
  if (evento.type === "checkout.session.completed" && o.metadata?.tipo === "apoio")
    return o.payment_status === "paid" ? confirmarApoio(env, o) : { aguardando_pix: true };
  if (evento.type === "checkout.session.async_payment_succeeded" && o.metadata?.tipo === "apoio") return confirmarApoio(env, o);
  if ((evento.type === "checkout.session.async_payment_failed" || evento.type === "checkout.session.expired") && o.metadata?.tipo === "apoio") {
    await env.DB.prepare(`UPDATE apoios SET status = ?2 WHERE id = ?1 AND status = 'aguardando'`)
      .bind(o.metadata.apoio_id, evento.type.endsWith("expired") ? "expirado" : "falhou").run();
    return { apoio: o.metadata.apoio_id, encerrado: true };
  }
  if (evento.type === "account.updated") {
    const ativa = o.payouts_enabled && (o.capabilities?.transfers === "active") ? 1 : 0;
    const r = await env.DB.prepare(`UPDATE professores SET stripe_conta_ativa = ?2 WHERE stripe_conta = ?1`).bind(o.id, ativa).run();
    return { conta: o.id, ativa: !!ativa, alterados: r.meta?.changes || 0 };
  }
  if (evento.type === "payout.paid" && evento.account) {
    // Repasse da Stripe para o banco do professor: marca como repassados os apoios já liberados até a data de chegada.
    const chegada = o.arrival_date ? iso(o.arrival_date) : agora();
    const r = await env.DB.prepare(
      `UPDATE apoios SET repasse = 'repassado', repassado_em = ?2 WHERE stripe_conta = ?1 AND status = 'confirmado' AND repasse IN ('pendente','disponivel') AND disponivel_em <= ?2`
    ).bind(evento.account, chegada).run();
    return { repassados: r.meta?.changes || 0 };
  }
  if (evento.type === "charge.refunded" && o.payment_intent) {
    const r = await env.DB.prepare(`UPDATE apoios SET status = 'reembolsado', repasse = 'estornado' WHERE stripe_pagamento = ?1`).bind(o.payment_intent).run();
    if (r.meta?.changes) return { apoio_reembolsado: o.payment_intent };
  }
  return null;
}

async function abrirContaApoios(env, u, p) {
  const ac = await env.DB.prepare(`SELECT 1 FROM aceites WHERE usuario_id = ?1 AND documento = 'comissao-apoios' AND versao = ?2`).bind(u.id, VERSAO_COMISSAO).first();
  if (!ac) return { status: 409, erro: "Aceite a comissão de 15% dos apoios antes de ativar." };
  let conta = p.stripe_conta;
  if (!conta) {
    const c = await stripe(env, "POST", "accounts", {
      type: "express", country: (u.pais || "BR").toUpperCase(), email: u.email,
      capabilities: { transfers: { requested: "true" } },
      business_profile: { product_description: "Aulas de idiomas oferecidas na Candeia by Nuriteca" },
      metadata: { usuario_id: u.id },
    }, `conta-${u.id}`);
    conta = c.id;
    await env.DB.prepare(`UPDATE professores SET stripe_conta = ?2, stripe_conta_ativa = 0 WHERE usuario_id = ?1 AND stripe_conta IS NULL`).bind(u.id, conta).run();
  }
  const site = env.SITE || ORIGENS[0];
  const link = await stripe(env, "POST", "account_links", {
    account: conta, type: "account_onboarding",
    refresh_url: `${site}/candeia/professor/#apoios`, return_url: `${site}/candeia/professor/?conta=ok#apoios`,
  });
  return { status: 200, url: link.url };
}

function totaisApoios(lista) {
  const por = {};
  for (const a of lista) {
    if (a.status !== "confirmado") continue;
    const m = (por[a.moeda] ||= { moeda: a.moeda, apoios: 0, bruto: 0, comissao: 0, liquido: 0, disponivel: 0, pendente: 0, repassado: 0 });
    m.apoios++; m.bruto += a.bruto_centavos; m.comissao += a.comissao_centavos; m.liquido += a.liquido_centavos;
    m[a.repasse === "repassado" ? "repassado" : a.repasse === "disponivel" ? "disponivel" : "pendente"] += a.liquido_centavos;
  }
  return Object.values(por).map((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === "number" && k !== "apoios" ? v / 100 : v])));
}

/* ---------- rotina diária ---------- */
export async function rotinaDiaria(env) {
  const t = agora();
  // 1) Excedentes que a Stripe ainda não registrou (falha de rede na hora do match): tenta de novo.
  const pend = await env.DB.prepare(
    `SELECT i.id, p.stripe_cliente FROM interesses i JOIN professores p ON p.usuario_id = i.professor_id
      WHERE i.cobranca = 'excedente' AND i.excedente_reportado = 0 LIMIT 200`
  ).all();
  for (const x of pend.results) await reportarExcedente(env, x);
  // 2) Renovação em até 3 dias.
  const em3 = new Date(Date.now() + 3 * 864e5).toISOString();
  const renovam = await env.DB.prepare(
    `SELECT usuario_id, premium_ate, moeda, premium_matches_usados FROM professores WHERE premium_cancelado = 0 AND premium_ate > ?1 AND premium_ate <= ?2`
  ).bind(t, em3).all();
  for (const p of renovam.results) {
    const e = estadoPremium(p, t);
    await avisar(env, p.usuario_id, `renova-${p.premium_ate}`, "Seu Premium renova em breve",
      `A renovação é em ${dataBR(p.premium_ate)}, no valor de ${dinheiro(e.proxima_cobranca, e.moeda)}${e.excedentes ? ` (inclui ${e.excedentes} matches adicionais)` : ""}.`);
  }
  // 3) Ciclos que terminaram sem renovação: o selo e o destaque já saíram (a vitrine confere a data); avisa o professor.
  const ontem = new Date(Date.now() - 864e5).toISOString();
  const acabaram = await env.DB.prepare(`SELECT usuario_id, premium_ate FROM professores WHERE premium_ate > ?1 AND premium_ate <= ?2`).bind(ontem, t).all();
  for (const p of acabaram.results)
    await avisar(env, p.usuario_id, `fim-${p.premium_ate}`, "Seu Premium terminou",
      "O ciclo acabou sem renovação, então o selo dourado e o destaque saíram do seu cartão. Você pode assinar de novo pelo painel.");
  // 4) Apoios cujo prazo de liberação passou: ficam como disponíveis na conta do professor.
  const lib = await env.DB.prepare(`UPDATE apoios SET repasse = 'disponivel' WHERE status = 'confirmado' AND repasse = 'pendente' AND disponivel_em <= ?1`).bind(t).run();
  return { reenviados: pend.results.length, avisos_renovacao: renovam.results.length, encerrados: acabaram.results.length, apoios_liberados: lib.meta?.changes || 0 };
}

/* ---------- rotas ---------- */
export default {
  async scheduled(evento, env, ctx) {
    ctx.waitUntil(rotinaDiaria(env));
  },

  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });

    try {
      if (url.pathname === "/api/saude") {
        const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM professores WHERE publicado = 1").first();
        return json(req, { ok: true, professores_publicados: r.n });
      }

      if (url.pathname === "/api/professores" && req.method === "GET") {
        const idioma = (url.searchParams.get("idioma") || "").slice(0, 60);
        const { results } = await env.DB.prepare(
          `SELECT u.id, u.nome, u.nascimento, u.pais, p.idiomas, p.descricao, p.formacao, p.experiencia,
                  p.modalidade, p.moeda, p.valor_aula, p.foto_url,
                  (p.premium_ate IS NOT NULL AND p.premium_ate > ?2) AS premium
             FROM professores p JOIN usuarios u ON u.id = p.usuario_id
            WHERE p.publicado = 1 AND p.identidade = 'aprovado' AND u.bloqueado = 0
              AND (?1 = '' OR EXISTS (SELECT 1 FROM json_each(p.idiomas) WHERE value = ?1))
            ORDER BY premium DESC,
                     CASE WHEN premium THEN random() END,
                     p.valor_aula ASC
            LIMIT 200`
        ).bind(idioma, agora()).all();
        // A idade é calculada aqui; a data de nascimento nunca sai do servidor.
        const hoje = new Date();
        const lista = results.map(({ nascimento, idiomas, ...r }) => {
          let idade = null;
          if (nascimento) {
            const n = new Date(nascimento);
            idade = hoje.getFullYear() - n.getFullYear() - (hoje < new Date(hoje.getFullYear(), n.getMonth(), n.getDate()) ? 1 : 0);
          }
          return { ...r, premium: !!r.premium, idade, idiomas: JSON.parse(idiomas || "[]") };
        });
        return json(req, { professores: lista });
      }

      // Aviso da Stripe: único caminho que liga, renova ou desliga o Premium.
      if (url.pathname === "/api/stripe/aviso" && req.method === "POST") {
        const corpo = await req.text();
        const assin = req.headers.get("Stripe-Signature");
        // Dois destinos de aviso na Stripe: o da conta da Candeia e o das contas conectadas (Connect), cada um com seu segredo.
        if (!(await avisoStripeValido(corpo, assin, env.STRIPE_WEBHOOK_SECRET)) && !(await avisoStripeValido(corpo, assin, env.STRIPE_WEBHOOK_SECRET_CONNECT)))
          return new Response("assinatura inválida", { status: 400 });
        const r = await processarEventoStripe(env, JSON.parse(corpo));
        return new Response(JSON.stringify(r), { status: 200, headers: { "Content-Type": "application/json" } });
      }

      // Apoio: só aluno com sessão.
      if (url.pathname === "/api/apoios" && req.method === "POST") {
        const u = await usuarioDaSessao(req, env);
        if (!u) return json(req, { erro: "entre na sua conta para apoiar" }, 401);
        if (u.papel !== "aluno") return json(req, { erro: "só alunos podem enviar apoios" }, 403);
        const { status = 200, ...r } = await criarApoio(env, u, await req.json().catch(() => null));
        return json(req, r, status);
      }
      const ap = url.pathname.match(/^\/api\/apoios\/([\w-]{1,64})$/);
      if (ap && req.method === "GET") {
        const u = await usuarioDaSessao(req, env);
        if (!u) return json(req, { erro: "entre na sua conta" }, 401);
        const a = await env.DB.prepare(`SELECT id, moeda, bruto_centavos, status, mensagem, confirmado_em FROM apoios WHERE id = ?1 AND aluno_id = ?2`).bind(ap[1], u.id).first();
        return a ? json(req, { ...a, bruto: a.bruto_centavos / 100 }) : json(req, { erro: "não encontrado" }, 404);
      }

      // Administração: só papel admin.
      if (url.pathname === "/api/admin/apoios" && req.method === "GET") {
        const u = await usuarioDaSessao(req, env);
        if (!u || u.papel !== "admin") return json(req, { erro: "acesso restrito" }, 403);
        const f = url.searchParams, de = f.get("de") || "2000-01-01", ate = (f.get("ate") || "2999-12-31") + "T23:59:59.999Z";
        const { results } = await env.DB.prepare(
          `SELECT a.id, a.moeda, a.bruto_centavos, a.comissao_centavos, a.liquido_centavos, a.status, a.repasse, a.pais_aluno,
                  a.confirmado_em, a.repassado_em, a.stripe_pagamento, a.professor_id, pu.nome AS professor, pu.pais AS pais_professor
             FROM apoios a JOIN usuarios pu ON pu.id = a.professor_id
            WHERE a.status IN ('confirmado','reembolsado') AND a.confirmado_em BETWEEN ?1 AND ?2
              AND (?3 = '' OR a.professor_id = ?3) AND (?4 = '' OR a.pais_aluno = ?4 OR pu.pais = ?4) AND (?5 = '' OR a.moeda = ?5)
            ORDER BY a.confirmado_em DESC LIMIT 2000`
        ).bind(de, ate, f.get("professor") || "", f.get("pais") || "", f.get("moeda") || "").all();
        return json(req, { totais: totaisApoios(results), transacoes: results });
      }

      // Daqui para baixo, só professor com sessão.
      if (url.pathname.startsWith("/api/professor") || url.pathname.startsWith("/api/premium") || url.pathname.startsWith("/api/interesses")) {
        const u = await usuarioDaSessao(req, env);
        if (!u) return json(req, { erro: "entre na sua conta" }, 401);
        if (u.papel !== "professor") return json(req, { erro: "só para professores" }, 403);
        const p = await env.DB.prepare(`SELECT * FROM professores WHERE usuario_id = ?1`).bind(u.id).first();
        if (!p) return json(req, { erro: "perfil de professor não encontrado" }, 404);
        const responde = ({ status = 200, ...r }) => json(req, r, status);

        if (url.pathname === "/api/premium/assinar" && req.method === "POST") return responde(await abrirAssinatura(env, u, p));
        if (url.pathname === "/api/professor/apoios/aceite" && req.method === "POST") {
          const d = await req.json().catch(() => ({}));
          if (d.versao !== VERSAO_COMISSAO || d.aceito !== true) return json(req, { erro: "aceite inválido", versao_atual: VERSAO_COMISSAO }, 400);
          const ip = await sha256hex(req.headers.get("CF-Connecting-IP") || "");
          await env.DB.prepare(`INSERT OR IGNORE INTO aceites (id, usuario_id, documento, versao, ip_hash) VALUES (?1, ?2, 'comissao-apoios', ?3, ?4)`).bind(uid(), u.id, VERSAO_COMISSAO, ip).run();
          return json(req, { ok: true, versao: VERSAO_COMISSAO });
        }
        if (url.pathname === "/api/professor/apoios/conta" && req.method === "POST") return responde(await abrirContaApoios(env, u, p));
        if (url.pathname === "/api/premium/cancelar" && req.method === "POST") return responde(await mudarCancelamento(env, p, true));
        if (url.pathname === "/api/premium/reativar" && req.method === "POST") return responde(await mudarCancelamento(env, p, false));

        const ac = url.pathname.match(/^\/api\/interesses\/([\w-]{1,64})\/aceitar$/);
        if (ac && req.method === "POST") return responde(await aceitarInteresse(env, u.id, ac[1]));

        if (url.pathname === "/api/professor/painel" && req.method === "GET") {
          const de = url.searchParams.get("de") || "2000-01-01";
          const ate = (url.searchParams.get("ate") || "2999-12-31") + "T23:59:59.999Z";
          return json(req, await painel(env, p, de, ate));
        }
        if (url.pathname === "/api/professor/notificacoes/lidas" && req.method === "POST") {
          await env.DB.prepare(`UPDATE notificacoes SET lida = 1 WHERE usuario_id = ?1`).bind(u.id).run();
          return json(req, { ok: true });
        }
        if (url.pathname === "/api/professor/lancamentos" && req.method === "POST") {
          const d = await req.json().catch(() => ({}));
          const e = validaLancamento(d);
          if (e.length) return json(req, { erro: "dados inválidos", campos: e }, 400);
          const id = uid();
          await env.DB.prepare(
            `INSERT INTO lancamentos (id, professor_id, tipo, categoria, descricao, aluno, aulas, moeda, valor, data, status)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`
          ).bind(id, u.id, d.tipo, String(d.categoria || "").slice(0, 60), String(d.descricao || "").slice(0, 200), String(d.aluno || "").slice(0, 80),
            Number(d.aulas || 0), d.moeda || p.moeda || "BRL", Number(d.valor), d.data, d.status || (d.tipo === "receita" ? "recebido" : "pago")).run();
          return json(req, { id }, 201);
        }
        const lc = url.pathname.match(/^\/api\/professor\/lancamentos\/([\w-]{1,64})$/);
        if (lc && req.method === "DELETE") {
          const r = await env.DB.prepare(`DELETE FROM lancamentos WHERE id = ?1 AND professor_id = ?2`).bind(lc[1], u.id).run();
          return json(req, { apagado: !!r.meta?.changes }, r.meta?.changes ? 200 : 404);
        }
      }

      return json(req, { erro: "não encontrado" }, 404);
    } catch (e) {
      return json(req, { erro: "erro interno" }, 500);
    }
  },
};
