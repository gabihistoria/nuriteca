// Fila da conferência diária: diz quais fichas abertas conferir hoje, na ordem de urgência.
// Uso: node fila-conferencia.js 60                      (mostra as 60 primeiras da fila)
//      node fila-conferencia.js resumo                  (situação geral)
//      node fila-conferencia.js ok <id> [<id> ...]      (confirmadas na fonte oficial: grava verificadoEm de hoje)
//      node fila-conferencia.js falha <id> "motivo"     (não deu para confirmar: anota e volta para a fila em 3 dias)
const fs = require("fs"), path = require("path");
const ARQ = path.join(__dirname, "data.js"), REG = path.join(__dirname, "conferencias.json");
const src = fs.readFileSync(ARQ, "utf8"); global.window = {}; require(ARQ); const A = window.SNAPSHOT;
const reg = fs.existsSync(REG) ? JSON.parse(fs.readFileSync(REG, "utf8")) : {};
const HOJE = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const dias = (a, b) => Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 864e5);
const aberta = o => o.fluxoContinuo || !o.encerramento || o.encerramento.slice(0, 10) >= HOJE;
const generico = u => { try { const x = new URL(u); return x.pathname.length < 2 && !x.search && !x.hash; } catch { return true; } };
const semLinkBom = o => generico(o.linkInscricao) && generico(o.linkEdital);
const falta = o => o.fluxoContinuo || !o.encerramento ? 999 : dias(HOJE, o.encerramento.slice(0, 10));
const idade = o => o.verificadoEm ? dias(o.verificadoEm.slice(0, 10), HOJE) : 999;
// 0: fecha em até 7 dias e não foi vista nos últimos 2 dias; 1: sem link direto e não vista há 5 dias; 2: as mais antigas
// links que falharam no teste automático de 29/12/2026: conferir antes dos demais (saem da lista quando a ficha é confirmada)
const SUSP = path.join(__dirname, "links-a-reconferir.json"), susp = fs.existsSync(SUSP) ? JSON.parse(fs.readFileSync(SUSP, "utf8")) : {};
const grupo = o => susp[o.id] && idade(o) >= 1 ? 0 : falta(o) <= 7 && idade(o) >= 2 ? 0 : semLinkBom(o) && idade(o) >= 5 ? 1 : 2;
const [cmd, ...r] = process.argv.slice(2);
const acha = id => { const o = A.find(o => o.id === id); if (!o) { console.error("id não existe: " + id); process.exit(1); } return o; };
const grava = () => fs.writeFileSync(REG, JSON.stringify(reg, Object.keys(reg).sort().concat("data", "motivo", "vezes"), 1) + "\n");
if (cmd === "ok") {
  if (!r.length) { console.error("faltou o id"); process.exit(1); }
  for (const id of r) { acha(id).verificadoEm = HOJE; delete reg[id]; delete susp[id]; }
  if (fs.existsSync(SUSP)) fs.writeFileSync(SUSP, JSON.stringify(susp, null, 1) + "\n");
  fs.writeFileSync(ARQ, src.slice(0, src.indexOf("window.SNAPSHOT")) + "window.SNAPSHOT = " + JSON.stringify(A, null, 2) + ";\n"); grava();
  console.log(`${r.length} ficha(s) com conferência de ${HOJE}.`);
} else if (cmd === "falha") {
  if (r.length < 2) { console.error('use: falha <id> "motivo"'); process.exit(1); }
  acha(r[0]); reg[r[0]] = { data: HOJE, motivo: r.slice(1).join(" "), vezes: ((reg[r[0]] || {}).vezes || 0) + 1 }; grava(); console.log("anotado: " + r[0]);
} else {
  const ab = A.filter(aberta);
  if (cmd === "resumo") {
    const n = f => ab.filter(f).length;
    console.log(`${ab.length} abertas | conferidas hoje: ${n(o => idade(o) === 0)} | até 7 dias: ${n(o => idade(o) <= 7)} | mais de 14 dias: ${n(o => idade(o) > 14)}`);
    console.log(`sem link direto (só página inicial ou nada): ${n(semLinkBom)} | sem fonte: ${n(o => !o.fonte)} | fonte não oficial: ${n(o => o.fonteTipo === "secundaria")}`);
    const f = Object.entries(reg); console.log(`não confirmadas, para tentar de novo: ${f.length}`); for (const [i, x] of f.filter(x => x[1].vezes >= 3)) console.log(`  - ${i}: ${x.vezes} tentativas. ${x.motivo}`);
  } else {
    const fila = ab.filter(o => idade(o) > 0 && !(reg[o.id] && dias(reg[o.id].data, HOJE) < 3 && !(falta(o) <= 2 && reg[o.id].data !== HOJE)))
      .sort((a, b) => grupo(a) - grupo(b) || (grupo(a) === 0 ? falta(a) - falta(b) : idade(b) - idade(a)) || falta(a) - falta(b));
    for (const o of fila.slice(0, +cmd || 60)) console.log(JSON.stringify({ id: o.id, titulo: o.titulo, abre: o.abertura, fecha: o.encerramento || (o.fluxoContinuo ? "contínuo" : ""), conferida: o.verificadoEm, inscricao: o.linkInscricao, edital: o.linkEdital, site: o.siteOficial, fonte: o.fonte, falhou: (reg[o.id] || {}).motivo }));
  }
}
