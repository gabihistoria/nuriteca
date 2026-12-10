// Testes da automação do Premium, com banco SQLite local e uma Stripe de mentira.
// Rodar: node --no-warnings candeia-api/testes-premium.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker, { aceitarInteresse, processarEventoStripe, estadoPremium, avisoStripeValido, rotinaDiaria, INCLUSOS } from "./worker.js";

const dir = new URL(".", import.meta.url);
function novoBanco() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("schema.sql", dir), "utf8"));
  db.exec(readFileSync(new URL("migracao-2026-12-10-premium.sql", dir), "utf8"));
  // Imita o D1: prepare().bind().first()/all()/run()
  return {
    raw: db,
    prepare(sql) {
      const st = db.prepare(sql.replace(/\?(\d+)/g, "?"));
      // D1 aceita ?1 repetido; aqui traduzimos para posicionais respeitando a ordem de uso.
      const ordem = [...sql.matchAll(/\?(\d+)/g)].map((m) => Number(m[1]) - 1);
      let args = [];
      const api = {
        bind(...a) { args = ordem.map((i) => (a[i] === undefined ? null : a[i])); return api; },
        async first() { const r = st.get(...args); return r ? { ...r } : null; },
        async all() { return { results: st.all(...args).map((r) => ({ ...r })) }; },
        async run() { const r = st.run(...args); return { meta: { changes: Number(r.changes) } }; },
      };
      return api;
    },
  };
}

const chamadasStripe = [];
globalThis.fetch = async (url, op) => {
  chamadasStripe.push({ url, op, body: op?.body ? Object.fromEntries(new URLSearchParams(op.body)) : {} });
  if (String(url).includes("checkout/sessions")) return new Response(JSON.stringify({ url: "https://checkout.stripe.com/x" }), { status: 200 });
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
};

const ENV = (DB) => ({
  DB, STRIPE_SECRET_KEY: "sk_test", STRIPE_WEBHOOK_SECRET: "whsec_teste", STRIPE_MEDIDOR: "candeia_match_excedente",
  STRIPE_PRECO_PREMIUM_BRL: "price_prem_brl", STRIPE_PRECO_PREMIUM_USD: "price_prem_usd", STRIPE_PRECO_PREMIUM_EUR: "price_prem_eur",
  STRIPE_PRECO_EXCEDENTE_BRL: "price_exc_brl", STRIPE_PRECO_EXCEDENTE_USD: "price_exc_usd", STRIPE_PRECO_EXCEDENTE_EUR: "price_exc_eur",
});
const seg = (d) => Math.floor(d.getTime() / 1000);
const dias = (n) => new Date(Date.now() + n * 864e5);

function fatura(id, { inicio, fim, motivo = "subscription_create", excedentes = 0, valor = 4990, sub = "sub_1", moeda = "brl", premium = true }) {
  const linhas = [];
  if (premium) linhas.push({ pricing: { price_details: { price: `price_prem_${moeda}` } }, quantity: 1, period: { start: seg(inicio), end: seg(fim) } });
  if (excedentes) linhas.push({ pricing: { price_details: { price: `price_exc_${moeda}` } }, quantity: excedentes });
  return { id: `evt_${id}`, type: "invoice.paid", data: { object: { id, customer: "cus_1", currency: moeda, amount_paid: valor, billing_reason: motivo, payment_intent: `pi_${id}`,
    parent: { subscription_details: { subscription: sub, metadata: { usuario_id: "prof" } } }, lines: { data: linhas } } } };
}

let ok = 0;
async function teste(nome, f) { await f(); ok++; console.log("ok  ", nome); }

const DB = novoBanco(), env = ENV(DB);
DB.raw.exec(`INSERT INTO usuarios (id,email,papel,nome,pais) VALUES ('prof','p@x','professor','Ana','IN');
  INSERT INTO professores (usuario_id,idiomas,moeda,valor_aula,publicado,identidade) VALUES ('prof','["Inglês"]','BRL',50,1,'aprovado');`);
for (let i = 1; i <= 30; i++) {
  const pais = ["BR", "BR", "PT", "AO", "US"][i % 5];
  DB.raw.exec(`INSERT INTO usuarios (id,email,papel,nome,pais) VALUES ('al${i}','a${i}@x','aluno','Aluno ${i}','${pais}');
    INSERT INTO interesses (id,aluno_id,professor_id) VALUES ('int${i}','al${i}','prof');`);
}
const prof = () => DB.prepare("SELECT * FROM professores WHERE usuario_id='prof'").bind().first();
const notifs = () => DB.prepare("SELECT chave FROM notificacoes WHERE usuario_id='prof' ORDER BY criado_em").bind().all().then((r) => r.results.map((x) => x.chave));

await teste("sem Premium, aceitar pede pagamento avulso e não conta match", async () => {
  const r = await aceitarInteresse(env, "prof", "int1");
  assert.equal(r.status, 402); assert.equal(r.valor, 2.99);
  assert.equal((await DB.prepare("SELECT status FROM interesses WHERE id='int1'").bind().first()).status, "pendente");
});

const c1i = dias(-1), c1f = dias(29);
await teste("pagamento confirmado liga o Premium, ciclo de 30 dias e 20 matches", async () => {
  await processarEventoStripe(env, fatura("in_1", { inicio: c1i, fim: c1f }));
  const e = estadoPremium(await prof());
  assert.equal(e.ativo, true); assert.equal(e.inclusos_disponiveis, 20); assert.equal(e.ciclo_fim, c1f.toISOString().replace(/\.\d{3}Z$/, ".000Z"));
  assert.equal((await prof()).premium_assinatura, "sub_1");
  assert.ok((await notifs()).some((k) => k.startsWith("ciclo-")));
});

await teste("o mesmo aviso da Stripe repetido não é aplicado de novo", async () => {
  const r = await processarEventoStripe(env, fatura("in_1", { inicio: c1i, fim: c1f }));
  assert.equal(r.duplicado, true);
  assert.equal((await DB.prepare("SELECT COUNT(*) n FROM pagamentos").bind().first()).n, 1);
});

await teste("vitrine: Premium aparece com premium=true", async () => {
  DB.raw.exec(`INSERT INTO usuarios (id,email,papel,nome) VALUES ('p2','p2@x','professor','Bia');
    INSERT INTO professores (usuario_id,idiomas,moeda,valor_aula,publicado,identidade) VALUES ('p2','["Inglês"]','BRL',10,1,'aprovado');`);
  const r = await worker.fetch(new Request("https://api/api/professores?idioma=Ingl%C3%AAs"), env);
  const j = await r.json();
  assert.equal(j.professores[0].nome, "Ana"); assert.equal(j.professores[0].premium, true); assert.equal(j.professores[1].premium, false);
});

await teste("matches 1 a 20 são inclusos; aviso quando faltam 4 e quando esgota", async () => {
  for (let i = 1; i <= 20; i++) { const r = await aceitarInteresse(env, "prof", `int${i}`); assert.equal(r.cobranca, "incluso"); }
  const e = estadoPremium(await prof());
  assert.equal(e.inclusos_usados, 20); assert.equal(e.inclusos_disponiveis, 0); assert.equal(e.excedentes, 0);
  const k = await notifs();
  assert.ok(k.some((x) => x.startsWith("faltam-"))); assert.ok(k.some((x) => x.startsWith("esgotou-")));
  assert.equal(chamadasStripe.filter((c) => String(c.url).includes("meter_events")).length, 0);
});

await teste("aceitar o mesmo interesse de novo não conta outro match", async () => {
  const r = await aceitarInteresse(env, "prof", "int5");
  assert.equal(r.ja_aceito, true); assert.equal((await prof()).premium_matches_usados, 20);
});

await teste("do 21º em diante é excedente: vai para o medidor da Stripe e avisa uma vez", async () => {
  for (let i = 21; i <= 23; i++) { const r = await aceitarInteresse(env, "prof", `int${i}`); assert.equal(r.cobranca, "excedente"); }
  const me = chamadasStripe.filter((c) => String(c.url).includes("meter_events"));
  assert.equal(me.length, 3);
  assert.equal(me[0].body["payload[stripe_customer_id]"], "cus_1"); assert.equal(me[0].body.identifier, "excedente-int21");
  assert.equal(me[0].op.headers["Idempotency-Key"], "excedente-int21");
  const e = estadoPremium(await prof());
  assert.equal(e.excedentes, 3); assert.equal(e.valor_excedentes, 8.97); assert.equal(e.proxima_cobranca, 58.87);
  assert.equal((await notifs()).filter((x) => x.startsWith("excedente-")).length, 1);
});

await teste("cancelar mantém o Premium até o fim do ciclo", async () => {
  await processarEventoStripe(env, { id: "evt_up1", type: "customer.subscription.updated", data: { object: { id: "sub_1", status: "active", cancel_at_period_end: true } } });
  const e = estadoPremium(await prof());
  assert.equal(e.ativo, true); assert.equal(e.cancelado, true); assert.equal(e.renovacao, null); assert.equal(e.proxima_cobranca, 8.97);
  await processarEventoStripe(env, { id: "evt_up2", type: "customer.subscription.updated", data: { object: { id: "sub_1", status: "active", cancel_at_period_end: false } } });
  assert.equal(estadoPremium(await prof()).cancelado, false);
});

await teste("segunda assinatura por engano é cancelada e devolvida", async () => {
  const antes = chamadasStripe.length;
  const r = await processarEventoStripe(env, fatura("in_dup", { inicio: c1i, fim: c1f, sub: "sub_2" }));
  assert.equal(r.duplicada, true);
  const novas = chamadasStripe.slice(antes).map((c) => `${c.op.method} ${String(c.url).split("/v1/")[1]}`);
  assert.deepEqual(novas, ["DELETE subscriptions/sub_2", "POST refunds"]);
  assert.equal((await prof()).premium_assinatura, "sub_1");
  assert.equal((await prof()).premium_matches_usados, 23);
});

const c2i = c1f, c2f = dias(59);
await teste("renovação confirmada zera para 20 (sem acumular) e registra os excedentes cobrados", async () => {
  await processarEventoStripe(env, fatura("in_2", { inicio: c2i, fim: c2f, motivo: "subscription_cycle", excedentes: 3, valor: 4990 + 897 }));
  const e = estadoPremium(await prof());
  assert.equal(e.inclusos_disponiveis, 20); assert.equal(e.excedentes, 0);
  const pg = await DB.prepare("SELECT * FROM pagamentos WHERE id='in_2'").bind().first();
  assert.equal(pg.excedentes, 3); assert.equal(pg.valor, 58.87);
});

await teste("aviso de renovação atrasado ou fora de ordem não zera o contador", async () => {
  await aceitarInteresse(env, "prof", "int24");
  await processarEventoStripe(env, fatura("in_1b", { inicio: c1i, fim: c1f, motivo: "subscription_cycle" }));
  assert.equal((await prof()).premium_matches_usados, 1);
  assert.equal(estadoPremium(await prof()).ciclo_fim.slice(0, 10), c2f.toISOString().slice(0, 10));
});

await teste("renovação recusada avisa e o Premium continua só até o fim do ciclo pago", async () => {
  await processarEventoStripe(env, { id: "evt_f", type: "invoice.payment_failed", data: { object: { id: "in_3", customer: "cus_1", currency: "brl", amount_due: 4990,
    parent: { subscription_details: { subscription: "sub_1", metadata: { usuario_id: "prof" } } } } } });
  assert.equal((await DB.prepare("SELECT status FROM pagamentos WHERE id='in_3'").bind().first()).status, "falhou");
  assert.ok((await notifs()).includes("falhou-in_3"));
  assert.equal(estadoPremium(await prof()).ativo, true);
  assert.equal(estadoPremium(await prof(), dias(60).toISOString()).ativo, false); // passou o fim do ciclo: sai sozinho
});

await teste("rotina diária reenvia excedente que falhou e avisa renovação próxima", async () => {
  DB.raw.exec(`UPDATE interesses SET cobranca='excedente', excedente_reportado=0 WHERE id='int22'`);
  DB.raw.exec(`UPDATE professores SET premium_ate='${dias(2).toISOString()}' WHERE usuario_id='prof'`);
  const r = await rotinaDiaria(env);
  assert.equal(r.reenviados, 1); assert.equal(r.avisos_renovacao, 1);
  assert.equal((await DB.prepare("SELECT excedente_reportado r FROM interesses WHERE id='int22'").bind().first()).r, 1);
});

await teste("assinatura encerrada tira selo e destaque na hora", async () => {
  const fim = new Date(Date.now() - 1000);
  await processarEventoStripe(env, { id: "evt_del", type: "customer.subscription.deleted", data: { object: { id: "sub_1", status: "canceled", ended_at: seg(fim) } } });
  assert.equal(estadoPremium(await prof()).ativo, false);
  const j = await (await worker.fetch(new Request("https://api/api/professores"), env)).json();
  assert.equal(j.professores.every((p) => !p.premium), true);
  const r = await aceitarInteresse(env, "prof", "int25");
  assert.equal(r.status, 402);
});

await teste("aviso da Stripe com assinatura errada é recusado", async () => {
  const corpo = JSON.stringify({ id: "evt_x", type: "invoice.paid", data: { object: {} } });
  assert.equal(await avisoStripeValido(corpo, `t=${seg(new Date())},v1=abc`, "whsec_teste"), false);
  const r = await worker.fetch(new Request("https://api/api/stripe/aviso", { method: "POST", body: corpo, headers: { "Stripe-Signature": "t=1,v1=00" } }), env);
  assert.equal(r.status, 400);
  // assinatura certa
  const t = seg(new Date());
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode("whsec_teste"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${t}.${corpo}`)))].map((x) => x.toString(16).padStart(2, "0")).join("");
  assert.equal(await avisoStripeValido(corpo, `t=${t},v1=${s}`, "whsec_teste"), true);
});

await teste("rotas do professor exigem sessão e só mostram os dados dele", async () => {
  assert.equal((await worker.fetch(new Request("https://api/api/professor/painel"), env)).status, 401);
  const token = "token-de-teste-com-mais-de-20-caracteres";
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)))].map((x) => x.toString(16).padStart(2, "0")).join("");
  DB.raw.exec(`INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES ('${h}','prof','2999-01-01')`);
  const auth = { Authorization: `Bearer ${token}` };
  const novo = await worker.fetch(new Request("https://api/api/professor/lancamentos", { method: "POST", headers: auth, body: JSON.stringify({ tipo: "receita", valor: 120, data: "2026-12-05", aluno: "Pedro", aulas: 2 }) }), env);
  assert.equal(novo.status, 201);
  const ruim = await worker.fetch(new Request("https://api/api/professor/lancamentos", { method: "POST", headers: auth, body: JSON.stringify({ tipo: "x", valor: -1, data: "ontem" }) }), env);
  assert.equal(ruim.status, 400);
  const j = await (await worker.fetch(new Request("https://api/api/professor/painel", { headers: auth }), env)).json();
  assert.equal(j.alunos, 24); assert.equal(j.lancamentos.length, 1); assert.ok(j.nacionalidades.length >= 3); assert.ok(j.pagamentos.length >= 3);
  // outro professor não apaga lançamento alheio
  const t2 = "token-do-outro-professor-bem-comprido";
  const h2 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t2)))].map((x) => x.toString(16).padStart(2, "0")).join("");
  DB.raw.exec(`INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES ('${h2}','p2','2999-01-01')`);
  const id = j.lancamentos[0].id;
  const del = await worker.fetch(new Request(`https://api/api/professor/lancamentos/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${t2}` } }), env);
  assert.equal(del.status, 404);
  const j2 = await (await worker.fetch(new Request("https://api/api/professor/painel", { headers: { Authorization: `Bearer ${t2}` } }), env)).json();
  assert.equal(j2.lancamentos.length, 0); assert.equal(j2.alunos, 0); assert.equal(j2.pagamentos.length, 0);
});

console.log(`\n${ok} testes passaram.`);
