/* Painel do professor da Candeia (protótipo com dados de exemplo).
   Na versão real, os dados vêm de /api/professor/painel e as anotações de /api/professor/lancamentos. */
(function(){
"use strict";

/* ===== utilidades ===== */
const hoje = new Date(); hoje.setHours(12,0,0,0);
const dia = n => { const d = new Date(hoje); d.setDate(d.getDate() - n); return d; };
const SIMB = {BRL:"R$",USD:"US$",EUR:"€"};
const money = (v,m="BRL") => SIMB[m]+" "+Number(v).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtD = d => new Date(d).toLocaleDateString("pt-BR");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Planilha: texto que começa com = + - @ vira fórmula no Excel. O apóstrofo faz virar texto.
const celula = c => { let v = String(c ?? ""); if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+([.,]\d+)?$/.test(v)) v = "'" + v; return `"${v.replace(/"/g,'""')}"`; };
const ym = d => { const x = new Date(d); return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0"); };
const rotMes = k => { const [a,m] = k.split("-"); return new Date(+a, +m-1, 1).toLocaleDateString("pt-BR",{month:"short",year:"2-digit"}).replace(". de ","/").replace(" de ","/").replace(".",""); };
const nomePais = (() => { try { const d = new Intl.DisplayNames(["pt-BR"],{type:"region"}); return c => c ? d.of(c) : "Não informado"; } catch(e){ return c => c || "Não informado"; } })();
const bandeira = c => c ? `<img src="/candeia/bandeiras/${c.toLowerCase()}.svg" alt="" width="22" height="15" loading="lazy">` : "";
function guardar(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
function ler(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } }
let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;

/* ===== regras do Premium (iguais às do servidor) ===== */
const INCLUSOS = 20, PRECO_EXC = {BRL:2.99,USD:.99,EUR:.99}, PRECO_PREM = {BRL:49.90,USD:12.99,EUR:12.99};

/* ===== dados de exemplo ===== */
const PROF = { nome:"Kenji Sato", ensina:"Português para estrangeiros", moeda:"BRL" };
const NOMES = ["Ava","Liam","Sofía","Mateo","Priya","Arjun","Chloé","Lucas","Giulia","Marco","Yuki","Hana","Min-jun","Wei","Lena","Jonas","Camila","Diego","Aiko","Noah","Isabella","Rahul","Emma","Hugo","Valentina","Tomás","Sakura","Leon","Ana","Kofi"];
const PAISES = ["US","US","US","AR","AR","CO","CO","IN","IN","FR","DE","IT","JP","JP","KR","CN","PE","MX","GB","ES","AO","NG"];
// ciclos de 30 dias do Premium: o atual começou há 11 dias
const CICLOS = [4,3,2,1,0].map(k => ({ inicio: dia(11 + 30*k), fim: dia(11 + 30*k - 30) }));
const POR_CICLO = [17, 21, 19, 24, 22];
const MATCHES = [];
let nAluno = 0;
function novoMatch(data, cobranca, ciclo){ const n = nAluno++; MATCHES.push({ id:"m"+n, data, aluno: NOMES[n % NOMES.length] + (n >= NOMES.length ? " " + String.fromCharCode(65 + Math.floor(n / NOMES.length) - 1) + "." : ""), pais: n % 9 === 4 ? "" : PAISES[Math.floor(rnd()*PAISES.length)], cobranca, ciclo }); }
// antes do Premium: matches avulsos, crescendo devagar
for (let d = 365; d > 161; d -= Math.max(3, Math.round(14 - (365 - d) / 22 + rnd()*4))) novoMatch(dia(d), "avulso", null);
CICLOS.forEach((c, k) => {
  const total = POR_CICLO[k], dur = Math.round((c.inicio - (k === 4 ? dia(0) : c.fim)) / -864e5) || 30;
  const span = k === 4 ? 11 : 30;
  for (let i = 0; i < total; i++) { const off = Math.floor((i + rnd()*.9) * span / total); const d = new Date(c.inicio); d.setDate(d.getDate() + off); novoMatch(d, i < INCLUSOS ? "incluso" : "excedente", k); }
});
MATCHES.sort((a,b) => a.data - b.data);

const PAGAMENTOS = [];
MATCHES.filter(m => m.cobranca === "avulso").forEach((m,i) => PAGAMENTOS.push({ id:"pi_av"+i, data:m.data, tipo:"avulso", descricao:"Match com "+m.aluno, valor:2.99, moeda:"BRL", status:"pago", metodo:"Pix" }));
CICLOS.forEach((c, k) => {
  const exc = k ? Math.max(0, POR_CICLO[k-1] - INCLUSOS) : 0;
  PAGAMENTOS.push({ id:"in_"+k, data:c.inicio, tipo:"premium", descricao: exc ? `Premium + ${exc} matches adicionais do ciclo anterior` : (k ? "Premium (renovação)" : "Premium (assinatura)"), valor: PRECO_PREM.BRL + exc*PRECO_EXC.BRL, moeda:"BRL", status:"pago", metodo:"Cartão", excedentes: exc });
});
PAGAMENTOS.sort((a,b) => b.data - a.data);

// estado do Premium (o que o servidor devolve em "premium")
const EST = ler("candeia-prof-demo-premium") || { cancelado:false };
function premium(){
  const c = CICLOS[4], usados = POR_CICLO[4], exc = Math.max(0, usados - INCLUSOS);
  return { ativo:true, cancelado:!!EST.cancelado, ciclo_inicio:c.inicio, ciclo_fim:c.fim, renovacao: EST.cancelado ? null : c.fim,
    inclusos:INCLUSOS, inclusos_usados:Math.min(usados,INCLUSOS), inclusos_disponiveis:Math.max(0,INCLUSOS-usados), excedentes:exc,
    moeda:"BRL", preco_excedente:PRECO_EXC.BRL, valor_excedentes:exc*PRECO_EXC.BRL, mensalidade:PRECO_PREM.BRL,
    proxima_cobranca:(EST.cancelado ? 0 : PRECO_PREM.BRL) + exc*PRECO_EXC.BRL };
}
const NOTIFS = [
  { titulo:"Começaram os matches adicionais", texto:`Este foi seu primeiro match além dos ${INCLUSOS} inclusos. Cada adicional custa R$ 2,99 e entra na cobrança de ${fmtD(CICLOS[4].fim)}.`, data:dia(1), nova:true },
  { titulo:"Você usou os 20 matches inclusos", texto:`Os próximos matches deste ciclo custam R$ 2,99 cada e serão somados na cobrança de ${fmtD(CICLOS[4].fim)}.`, data:dia(2), nova:true },
  { titulo:"Faltam 4 matches inclusos", texto:"Você já usou 16 dos 20 matches deste ciclo.", data:dia(4), nova:false },
  { titulo:"Premium renovado", texto:`Seu saldo voltou para 20 matches inclusos. O ciclo vai até ${fmtD(CICLOS[4].fim)}.`, data:CICLOS[4].inicio, nova:false },
];

// anotações financeiras do professor (só ele registra; ficam neste navegador no protótipo)
const CHAVE_LANC = "candeia-prof-demo-lanc-v1";
function lancamentosIniciais(){
  const L = []; let id = 0; semente = 99;
  for (let m = 11; m >= 0; m--) {
    const base = new Date(hoje.getFullYear(), hoje.getMonth() - m, 1);
    const ativos = Math.round(4 + (11 - m) * 1.1);
    for (let a = 0; a < ativos; a++) {
      const aulas = 2 + Math.floor(rnd()*4), d = new Date(base); d.setDate(3 + Math.floor(rnd()*24));
      if (d > hoje) continue;
      const pend = m === 0 && rnd() < .35;
      L.push({ id:"l"+(id++), tipo:"receita", categoria:"Aulas", descricao:`${aulas} aulas`, aluno:NOMES[(a*7+m) % NOMES.length], aulas, moeda:"BRL", valor:aulas*60, data:d.toISOString().slice(0,10), status: pend ? "pendente" : "recebido" });
    }
    const dm = x => { const d = new Date(base); d.setDate(x); return d > hoje ? null : d.toISOString().slice(0,10); };
    [["Internet",119.9,5],["Zoom Pro",75,10],["Imposto (DAS MEI)",76.9,20]].forEach(([c,v,x]) => { const d = dm(x); if (d) L.push({ id:"l"+(id++), tipo:"despesa", categoria:c, descricao:c, aluno:"", aulas:0, moeda:"BRL", valor:v, data:d, status: m === 0 && x > hoje.getDate() - 2 ? "a_pagar" : "pago" }); });
    if (rnd() < .5) { const d = dm(15); if (d) L.push({ id:"l"+(id++), tipo:"despesa", categoria:"Material didático", descricao:"Livros e impressões", aluno:"", aulas:0, moeda:"BRL", valor:Math.round(40 + rnd()*60), data:d, status:"pago" }); }
  }
  return L;
}
let LANC = ler(CHAVE_LANC) || lancamentosIniciais();

/* apoios voluntários recebidos (o servidor devolve em "apoios") */
const COMISSAO = 15;
const MENSAGENS = ["Obrigada pela paciência com a minha pronúncia!","Graças às suas aulas passei na entrevista em São Paulo.","Você explica gramática como ninguém.","Valeu pelas dicas de música brasileira!","Aulas leves e divertidas, obrigado!","","","","Meu português melhorou muito, obrigado, professor!",""];
const APOIOS = []; semente = 42;
for (let i = 0; i < 46; i++) {
  const d = dia(Math.floor(Math.pow(rnd(), 1.6) * 360)), bruto = [5,10,10,15,20,20,25,30,50][Math.floor(rnd()*9)];
  const com = Math.round(bruto*COMISSAO)/100, liq = Math.round((bruto - com)*100)/100, idade = (hoje - d)/864e5;
  const m = MATCHES[Math.floor(rnd()*MATCHES.length)];
  APOIOS.push({ id:"ap"+i, data:d, aluno:m.aluno.split(" ")[0], pais:m.pais, moeda:"BRL", bruto, comissao:com, liquido:liq,
    mensagem: MENSAGENS[i % MENSAGENS.length], status: i === 17 ? "reembolsado" : "confirmado",
    repasse: i === 17 ? "estornado" : idade > 30 ? "repassado" : idade > 7 ? "disponivel" : "pendente" });
}
APOIOS.sort((a,b) => b.data - a.data);
const ACEITE_APOIOS = { aceito_em: dia(150), versao: "2026-12-10", conta: "ativa" };
function totaisApoios(lista){
  const ok = lista.filter(a => a.status === "confirmado"), s = k => Math.round(ok.reduce((t,a) => t + a[k], 0)*100)/100;
  const por = r => Math.round(ok.filter(a => a.repasse === r).reduce((t,a) => t + a.liquido, 0)*100)/100;
  return { n: ok.length, bruto: s("bruto"), comissao: s("comissao"), liquido: s("liquido"), disponivel: por("disponivel"), pendente: por("pendente"), repassado: por("repassado") };
}

/* ===== período ===== */
const PERIODOS = [["30","30 dias"],["90","90 dias"],["365","12 meses"],["ano","Este ano"],["tudo","Tudo"]];
let PER = "90";
function inicioPer(){ if (PER === "tudo") return new Date(2000,0,1); if (PER === "ano") return new Date(hoje.getFullYear(),0,1); return dia(+PER); }
const noPer = d => new Date(d) >= inicioPer() && new Date(d) <= new Date(+hoje + 864e5);
function mesesDoPer(){
  const ini = PER === "tudo" ? new Date(Math.min(...MATCHES.map(m => +m.data), ...LANC.map(l => +new Date(l.data)))) : inicioPer();
  const out = []; const d = new Date(ini.getFullYear(), ini.getMonth(), 1);
  while (d <= hoje) { out.push(ym(d)); d.setMonth(d.getMonth()+1); }
  return out;
}

/* ===== contas ===== */
const emR = l => l.valor; // protótipo: tudo em real
function somaL(f){ return LANC.filter(f).reduce((s,l) => s + emR(l), 0); }
function financas(){
  const mesAtual = ym(hoje), anoAtual = String(hoje.getFullYear());
  const rec = l => l.tipo === "receita" && l.status === "recebido", desp = l => l.tipo === "despesa" && l.status === "pago";
  const pagCandeia = PAGAMENTOS.filter(p => p.status === "pago" && noPer(p.data)).reduce((s,p) => s + p.valor, 0);
  const receitaPer = somaL(l => rec(l) && noPer(l.data)), despesaPer = somaL(l => desp(l) && noPer(l.data));
  return {
    receitaMes: somaL(l => rec(l) && l.data.startsWith(mesAtual)),
    receitaAno: somaL(l => rec(l) && l.data.startsWith(anoAtual)),
    despesaMes: somaL(l => desp(l) && l.data.startsWith(mesAtual)) + PAGAMENTOS.filter(p => p.status === "pago" && ym(p.data) === mesAtual).reduce((s,p) => s + p.valor, 0),
    receitaPer, despesaPer, pagCandeia,
    lucroPer: receitaPer - despesaPer - pagCandeia,
    aReceber: somaL(l => l.tipo === "receita" && l.status === "pendente"),
    aPagar: somaL(l => l.tipo === "despesa" && l.status === "a_pagar"),
    aulasPer: LANC.filter(l => l.tipo === "receita" && noPer(l.data)).reduce((s,l) => s + (+l.aulas || 0), 0),
  };
}

/* ===== gráficos ===== */
function grafico(labels, series, { altura = 230, dinheiro = false, rotulo = rotMes } = {}){
  const W = 560, H = altura, P = 36, n = labels.length; if (!n) return `<p class="vazio">Sem dados no período.</p>`;
  const comuns = series.filter(s => !s.propria);
  const max = Math.max(1, ...comuns.flatMap(s => s.valores.map(v => Math.abs(v))));
  const min = Math.min(0, ...comuns.flatMap(s => s.valores));
  const escala = (mx, mn) => v => H - P - ((v - mn) / (mx - mn || 1)) * (H - 2*P);
  const y = escala(max, min);
  const x = i => P + (n === 1 ? (W - 2*P)/2 : i * (W - 2*P) / (n - 1));
  const barras = series.filter(s => s.tipo === "barra"), lb = barras.length, bw = Math.max(4, Math.min(22, (W - 2*P) / n / (lb + 1)));
  let svg = `<line x1="${P}" y1="${y(0)}" x2="${W-P}" y2="${y(0)}" stroke="var(--line)"/>`;
  barras.forEach((s, j) => s.valores.forEach((v, i) => { const bx = x(i) - (lb*bw)/2 + j*bw; svg += `<rect x="${bx}" y="${Math.min(y(v), y(0))}" width="${bw - 2}" height="${Math.abs(y(v) - y(0))}" rx="3" fill="${s.cor}" opacity=".8"><title>${esc(rotulo(labels[i]))} · ${esc(s.nome)}: ${dinheiro ? money(v) : v}</title></rect>`; }));
  series.filter(s => s.tipo === "linha").forEach(s => {
    const yy = s.propria ? escala(Math.max(1, ...s.valores), 0) : y;
    svg += `<polyline fill="none" stroke="${s.cor}" stroke-width="2.5" stroke-linejoin="round" points="${s.valores.map((v,i) => x(i)+","+yy(v)).join(" ")}"/>`;
    s.valores.forEach((v,i) => svg += `<circle cx="${x(i)}" cy="${yy(v)}" r="3.5" fill="${s.cor}"><title>${esc(rotulo(labels[i]))} · ${esc(s.nome)}: ${dinheiro ? money(v) : v}</title></circle>`);
  });
  const passo = Math.ceil(n / 8);
  labels.forEach((l,i) => { if (i % passo === 0 || i === n-1) svg += `<text x="${x(i)}" y="${H-10}" font-size="12" fill="var(--muted)" text-anchor="middle">${esc(rotulo(l))}</text>`; });
  svg += `<text x="4" y="${P-14}" font-size="12" fill="var(--muted)">máx. ${dinheiro ? money(max) : max}</text>`;
  return `<div class="grafico"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map(s => s.nome).join(", "))}">${svg}</svg></div>
    <div class="legenda">${series.map(s => `<span style="--c:${s.cor}">${esc(s.nome)}</span>`).join("")}</div>`;
}
function anel(usados, total){
  const r = 60, c = 2*Math.PI*r, f = Math.min(usados, total) / total;
  return `<svg class="anel" viewBox="0 0 150 150" role="img" aria-label="${Math.min(usados,total)} de ${total} matches inclusos usados">
    <circle cx="75" cy="75" r="${r}" fill="none" stroke="var(--line)" stroke-width="14"/>
    <circle cx="75" cy="75" r="${r}" fill="none" stroke="url(#ouro)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${c*f} ${c}" transform="rotate(-90 75 75)"/>
    <defs><linearGradient id="ouro" x1="0" x2="1"><stop offset="0" stop-color="#F6DE9A"/><stop offset=".6" stop-color="#D9A441"/><stop offset="1" stop-color="#A9771F"/></linearGradient></defs>
    <text x="75" y="72" text-anchor="middle" font-size="30" font-weight="800" fill="var(--ink)">${Math.max(0,total - usados)}</text>
    <text x="75" y="94" text-anchor="middle" font-size="12" fill="var(--muted)" font-family="DM Sans,sans-serif">disponíveis</text></svg>`;
}
const kpi = (n,t,c) => { const txt = String(n).replace(/<[^>]+>/g,""); return `<div class="kpi" style="--c:var(--${c})"><b${txt.length > 9 ? ' style="font-size:22px"' : ""}>${n}</b><span>${t}</span></div>`; };
const tagStatus = s => ({pago:'<span class="tag t-verde">pago</span>',pendente:'<span class="tag t-amarelo">pendente</span>',falhou:'<span class="tag t-vermelho">recusado</span>',reembolsado:'<span class="tag t-azul">devolvido</span>',recebido:'<span class="tag t-verde">recebido</span>',a_pagar:'<span class="tag t-amarelo">a pagar</span>'}[s] || esc(s));
const tagCob = c => ({incluso:'<span class="tag t-verde">incluso</span>',excedente:'<span class="tag t-amarelo">adicional</span>',avulso:'<span class="tag t-azul">avulso</span>'}[c]);

/* ===== telas ===== */
const SECOES = [["inicio","Início"],["premium","Premium e matches"],["alunos","Meus alunos"],["apoios","Apoios recebidos"],["pagamentos","Pagamentos à Candeia"],["financas","Minhas finanças"]];
let atual = "inicio";
function nav(){
  const novas = NOTIFS.filter(n => n.nova).length;
  document.getElementById("nav").innerHTML = SECOES.map(([k,n]) => `<button type="button" data-s="${k}" ${k===atual?'aria-current="page"':""}>${n}${k==="inicio"&&novas?`<span class="badge">${novas}</span>`:""}</button>`).join("");
  document.getElementById("quem").innerHTML = `${esc(PROF.nome)}<br>${esc(PROF.ensina)}<br><span class="tagp" style="margin-top:6px">PREMIUM</span>`;
}
function periodo(){
  document.getElementById("periodoBox").innerHTML = atual === "pagamentos" || atual === "premium" ? "" :
    `<div class="seg" role="group" aria-label="Período">${PERIODOS.map(([k,n]) => `<button type="button" data-per="${k}" aria-pressed="${k===PER}">${n}</button>`).join("")}</div>`;
}
function vai(s){ atual = s; nav(); periodo(); document.getElementById("titulo").textContent = SECOES.find(x => x[0] === s)[1]; document.getElementById("conteudo").innerHTML = TELAS[s](); document.getElementById("menu").classList.remove("aberto"); if (location.hash.slice(1) !== s) history.replaceState(null, "", "#"+s); }
function toast(t){ const a = document.getElementById("toast"); a.textContent = t; a.style.display = "block"; clearTimeout(a._t); a._t = setTimeout(() => a.style.display = "none", 3200); }

const TELAS = {
inicio(){
  const pr = premium(), f = financas(), ms = MATCHES.filter(m => noPer(m.data));
  const meses = mesesDoPer();
  const porMes = meses.map(k => MATCHES.filter(m => ym(m.data) === k).length);
  let acum = MATCHES.filter(m => ym(m.data) < meses[0]).length; const acumulado = porMes.map(v => acum += v);
  const recM = meses.map(k => LANC.filter(l => l.tipo === "receita" && l.status === "recebido" && l.data.startsWith(k)).reduce((s,l) => s + l.valor, 0));
  const despM = meses.map(k => LANC.filter(l => l.tipo === "despesa" && l.status === "pago" && l.data.startsWith(k)).reduce((s,l) => s + l.valor, 0) + PAGAMENTOS.filter(p => p.status === "pago" && ym(p.data) === k).reduce((s,p) => s + p.valor, 0));
  const lucM = recM.map((v,i) => Math.round((v - despM[i]) * 100) / 100);
  return `
  <div class="box"><h2>Avisos</h2><div class="notif">${NOTIFS.slice(0,3).map(n => `<div class="${n.nova?"nova":""}"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 6 4 10 5 6 6 5 10 4 6 0 5 4 4Z" fill="${n.nova?"#D9A441":"#A8472F"}"/></svg><span><b>${esc(n.titulo)}</b>${esc(n.texto)}<br><small>${fmtD(n.data)}</small></span></div>`).join("")}</div></div>
  <h2 style="font-size:19px;margin:20px 0 10px">Na Candeia</h2>
  <div class="cards">
    ${kpi(new Set(ms.map(m => m.aluno)).size, "Alunos conquistados no período", "azul")}
    ${kpi(ms.length, "Matches realizados no período", "azul")}
    ${kpi(`${pr.inclusos_usados}/${INCLUSOS}`, "Matches inclusos usados neste ciclo", "ocre")}
    ${kpi(pr.inclusos_disponiveis, "Matches inclusos disponíveis", "ocre")}
    ${kpi(pr.excedentes, "Matches adicionais neste ciclo", "amarelo")}
    ${kpi(money(pr.proxima_cobranca), "Valor acumulado para a próxima cobrança", "amarelo")}
    ${kpi(pr.renovacao ? fmtD(pr.renovacao) : "—", pr.renovacao ? "Próxima renovação" : "Sem renovação (cancelado)", "verde")}
  </div>
  <h2 style="font-size:19px;margin:20px 0 10px">Meu negócio <span class="dica" style="font-family:var(--body);font-weight:400">(pelo que você registra em Minhas finanças)</span></h2>
  <div class="cards">
    ${kpi(money(f.receitaMes), "Receita deste mês", "verde")}
    ${kpi(money(f.receitaAno), "Receita do ano", "verde")}
    ${kpi(money(f.despesaMes), "Despesas deste mês", "vermelho")}
    ${kpi(`<span class="${f.lucroPer>=0?"valor-pos":"valor-neg"}">${money(f.lucroPer)}</span>`, "Lucro líquido estimado no período", "verde")}
    ${kpi(money(f.aReceber), "A receber (pendente)", "amarelo")}
    ${kpi(money(totaisApoios(APOIOS.filter(a => noPer(a.data))).liquido), "Apoios recebidos no período (líquido)", "ocre")}
  </div>
  <div class="dois">
    <div class="box"><h2>Crescimento</h2>${grafico(meses, [{nome:"Matches no mês",cor:"var(--barro)",tipo:"barra",valores:porMes},{nome:"Total de alunos (escala própria)",cor:"var(--ocre)",tipo:"linha",propria:true,valores:acumulado}])}</div>
    <div class="box"><h2>Evolução financeira</h2>${grafico(meses, [{nome:"Receita",cor:"var(--verde)",tipo:"barra",valores:recM},{nome:"Despesas (com a Candeia)",cor:"var(--vermelho)",tipo:"barra",valores:despM},{nome:"Lucro líquido",cor:"var(--ocre)",tipo:"linha",valores:lucM}], {dinheiro:true})}</div>
  </div>
  <p class="dica" style="margin-top:12px">Lucro líquido estimado = receitas recebidas − despesas pagas − o que você pagou à Candeia no período. Os pagamentos das aulas acontecem fora da Candeia, então esses números vêm só do que você anota.</p>`;
},

premium(){
  const pr = premium(), ciclo = MATCHES.filter(m => m.ciclo === 4).sort((a,b) => b.data - a.data);
  const pctI = Math.min(pr.inclusos_usados, INCLUSOS) / (INCLUSOS + Math.max(pr.excedentes, 4)) * 100, pctE = pr.excedentes / (INCLUSOS + Math.max(pr.excedentes, 4)) * 100;
  return `
  <div class="prem"><div class="in">
    <h2>Candeia Premium <span class="tagp">${pr.cancelado ? "CANCELADO" : "ATIVO"}</span></h2>
    <div class="contador">
      ${anel(pr.inclusos_usados + pr.excedentes, INCLUSOS)}
      <div>
        <p style="margin:0 0 8px"><b>${pr.inclusos_usados} de ${INCLUSOS}</b> matches inclusos usados neste ciclo${pr.excedentes ? ` e <b>${pr.excedentes} adicionais</b> (${money(pr.preco_excedente)} cada)` : ""}.</p>
        <div class="barra" aria-hidden="true"><i style="width:${pctI}%;background:linear-gradient(90deg,#E9C46A,#C8902C)"></i><i style="width:${pctE}%;background:var(--amarelo);opacity:.65"></i></div>
        <p class="dica" style="margin:6px 0 0">Ciclo de 30 dias: de ${fmtD(pr.ciclo_inicio)} a ${fmtD(pr.ciclo_fim)}. O que sobrar não passa para o próximo ciclo.</p>
      </div>
    </div>
  </div></div>
  <div class="dois">
    <div class="box"><h2>${pr.cancelado ? "Último valor a pagar" : "Próxima cobrança"}</h2>
      <div class="linha-val"><span>${pr.cancelado ? "Mensalidade" : "Mensalidade do próximo ciclo"}</span><span>${pr.cancelado ? "não renova" : money(pr.mensalidade)}</span></div>
      <div class="linha-val"><span>${pr.excedentes} matches adicionais × ${money(pr.preco_excedente)}</span><span>${money(pr.valor_excedentes)}</span></div>
      <div class="linha-val"><span>Total em ${fmtD(pr.ciclo_fim)}</span><span>${money(pr.proxima_cobranca)}</span></div>
      <p class="dica">Cobrado no cartão cadastrado, no fim do ciclo. Novos matches adicionais até lá entram nessa conta.</p>
      <div class="acoes">${pr.cancelado
        ? `<button class="btn ouro" type="button" data-prem="reativar">Reativar a renovação</button>`
        : `<button class="btn ghost" type="button" data-prem="cancelar">Cancelar a renovação</button>`}</div>
      <p class="dica">${pr.cancelado ? `O selo dourado e o destaque continuam até ${fmtD(pr.ciclo_fim)}. Depois, saem sozinhos.` : "Se cancelar, você mantém o selo, o destaque e os matches inclusos até o fim do ciclo já pago."}</p>
    </div>
    <div class="box"><h2>Quando você é avisado</h2>
      <div class="notif">
        <div><span><b>Faltam 4 matches inclusos</b>Quando você chega ao 16º match do ciclo.</span></div>
        <div><span><b>Inclusos esgotados</b>No 20º match.</span></div>
        <div><span><b>Começaram os adicionais</b>No 21º match, com o valor de cada um.</span></div>
        <div><span><b>Renovação em até 3 dias</b>Com o total que vai ser cobrado.</span></div>
        <div><span><b>Pagamento não aprovado</b>Para você atualizar o cartão antes de perder o destaque.</span></div>
      </div>
    </div>
  </div>
  <div class="box"><h2>Matches deste ciclo</h2><div class="tw"><table><tr><th>#</th><th>Data</th><th>Aluno</th><th>País</th><th>Como foi pago</th></tr>
  ${ciclo.map((m,i) => `<tr><td>${ciclo.length - i}</td><td>${fmtD(m.data)}</td><td>${esc(m.aluno)}</td><td>${bandeira(m.pais)} ${esc(nomePais(m.pais))}</td><td>${tagCob(m.cobranca)}</td></tr>`).join("")}</table></div></div>`;
},

alunos(){
  const ms = MATCHES.filter(m => noPer(m.data)), total = ms.length;
  const cont = {}; ms.forEach(m => cont[m.pais] = (cont[m.pais] || 0) + 1);
  const ord = Object.entries(cont).sort((a,b) => b[1] - a[1]), mx = Math.max(1, ...ord.map(x => x[1]));
  const conhecidos = ord.filter(([p]) => p);
  return `
  <div class="cards">${kpi(total, "Alunos conquistados no período", "azul")}${kpi(conhecidos.length, "Nacionalidades", "ocre")}${kpi(cont[""] || 0, "Sem país informado", "amarelo")}</div>
  <div class="box"><h2>De onde vêm seus alunos</h2>
    ${total ? `<div class="nac">${conhecidos.slice(0,12).map(([p,n]) => `<div class="janela">${bandeira(p)}<b>${n}</b><span>${esc(nomePais(p))}</span></div>`).join("")}</div>` : `<p class="vazio">Nenhum aluno no período.</p>`}
  </div>
  <div class="box"><h2>Distribuição</h2><div class="barras-h">
    ${ord.map(([p,n]) => `<div><span>${bandeira(p)}${esc(nomePais(p))}</span><i style="width:${n/mx*100}%"></i><b>${Math.round(n/total*100)}%</b></div>`).join("")}
  </div><p class="dica" style="margin-top:10px">O país aparece quando o aluno informa no cadastro.</p></div>
  <div class="box"><h2>Alunos do período</h2><div class="tw"><table><tr><th>Aluno</th><th>País</th><th>Match em</th><th>Como foi pago</th></tr>
  ${ms.slice().reverse().map(m => `<tr><td>${esc(m.aluno)}</td><td>${bandeira(m.pais)} ${esc(nomePais(m.pais))}</td><td>${fmtD(m.data)}</td><td>${tagCob(m.cobranca)}</td></tr>`).join("")}</table></div></div>`;
},

apoios(){
  const lista = APOIOS.filter(a => noPer(a.data)), t = totaisApoios(lista), meses = mesesDoPer();
  const ok = a => a.status === "confirmado";
  const brutoM = meses.map(k => Math.round(lista.filter(a => ok(a) && ym(a.data) === k).reduce((s,a) => s + a.bruto, 0)*100)/100);
  const liqM = meses.map(k => Math.round(lista.filter(a => ok(a) && ym(a.data) === k).reduce((s,a) => s + a.liquido, 0)*100)/100);
  const anos = [...new Set(APOIOS.map(a => String(a.data.getFullYear())))].sort();
  const brutoA = anos.map(y => Math.round(APOIOS.filter(a => ok(a) && String(a.data.getFullYear()) === y).reduce((s,a) => s + a.bruto, 0)*100)/100);
  const liqA = anos.map(y => Math.round(APOIOS.filter(a => ok(a) && String(a.data.getFullYear()) === y).reduce((s,a) => s + a.liquido, 0)*100)/100);
  const msgs = lista.filter(a => ok(a) && a.mensagem).slice(0, 6);
  const rep = {pendente:'<span class="tag t-amarelo">em liberação</span>',disponivel:'<span class="tag t-azul">disponível</span>',repassado:'<span class="tag t-verde">repassado</span>',estornado:'<span class="tag t-vermelho">devolvido ao aluno</span>'};
  return `
  <div class="box" style="margin-top:0"><h2>Receber apoios</h2>
    <p style="margin:0 0 6px"><span class="tag t-verde">Conta Stripe ativa</span> <span class="tag t-verde">Comissão aceita</span></p>
    <p class="dica" style="margin:0">Você aceitou a comissão de ${COMISSAO}% da Candeia sobre os apoios em ${fmtD(ACEITE_APOIOS.aceito_em)} (versão ${ACEITE_APOIOS.versao} dos Termos). Os ${100-COMISSAO}% restantes caem direto na sua conta Stripe, que repassa para o seu banco.</p>
  </div>
  <div class="cards" style="margin-top:16px">
    ${kpi(t.n, "Apoios recebidos no período", "ocre")}
    ${kpi(money(t.bruto), "Valor bruto", "azul")}
    ${kpi(money(t.comissao), `Comissão da Candeia (${COMISSAO}%)`, "vermelho")}
    ${kpi(money(t.liquido), "Valor líquido para você", "verde")}
    ${kpi(money(t.disponivel), "Saldo disponível", "verde")}
    ${kpi(money(t.pendente), "Pendente de repasse", "amarelo")}
    ${kpi(money(t.repassado), "Já repassado ao seu banco", "azul")}
  </div>
  <div class="dois">
    <div class="box"><h2>Recebimentos por mês</h2>${grafico(meses, [{nome:"Bruto",cor:"var(--ocre)",tipo:"barra",valores:brutoM},{nome:"Líquido para você",cor:"var(--verde)",tipo:"barra",valores:liqM}], {dinheiro:true})}</div>
    <div class="box"><h2>Recebimentos por ano</h2>${grafico(anos.map(y => y+"-01"), [{nome:"Bruto",cor:"var(--ocre)",tipo:"barra",valores:brutoA},{nome:"Líquido para você",cor:"var(--verde)",tipo:"barra",valores:liqA}], {dinheiro:true, rotulo: k => k.slice(0,4)})}</div>
  </div>
  <div class="box"><h2>Mensagens de agradecimento</h2>
    ${msgs.length ? `<div class="notif">${msgs.map(a => `<div><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 6 4 10 5 6 6 5 10 4 6 0 5 4 4Z" fill="#D9A441"/></svg><span><b>“${esc(a.mensagem)}”</b>${esc(a.aluno)} ${bandeira(a.pais)} · ${fmtD(a.data)} · ${money(a.bruto)}</span></div>`).join("")}</div>` : `<p class="vazio">Nenhuma mensagem no período.</p>`}
  </div>
  <div class="box"><h2>Histórico de apoios</h2><div class="tw"><table><tr><th>Data</th><th>Aluno</th><th>Bruto</th><th>Comissão</th><th>Líquido</th><th>Repasse</th><th>Mensagem</th></tr>
  ${lista.map(a => `<tr><td>${fmtD(a.data)}</td><td>${bandeira(a.pais)} ${esc(a.aluno)}</td><td>${money(a.bruto)}</td><td>${money(a.comissao)}</td><td>${a.status==="confirmado"?`<b>${money(a.liquido)}</b>`:`<s>${money(a.liquido)}</s>`}</td><td>${rep[a.repasse]}</td><td>${esc(a.mensagem) || "—"}</td></tr>`).join("") || `<tr><td colspan="7" class="vazio">Nenhum apoio no período.</td></tr>`}</table></div>
  <p class="dica">Em liberação: a Stripe segura o valor por alguns dias antes de liberar (prazo estimado de 7 dias). Disponível: já está no saldo da sua conta Stripe. Repassado: a Stripe já mandou para o seu banco. Os apoios são voluntários; a Candeia não usa esse valor para nada além da comissão de ${COMISSAO}%.</p></div>`;
},

pagamentos(){
  const pagos = PAGAMENTOS.filter(p => p.status === "pago"), ano = String(hoje.getFullYear());
  return `
  <div class="cards">
    ${kpi(money(pagos.filter(p => ym(p.data) === ym(hoje)).reduce((s,p) => s + p.valor, 0)), "Pago à Candeia neste mês", "azul")}
    ${kpi(money(pagos.filter(p => String(new Date(p.data).getFullYear()) === ano).reduce((s,p) => s + p.valor, 0)), "Pago à Candeia no ano", "azul")}
    ${kpi(pagos.filter(p => p.tipo === "premium").length, "Ciclos Premium pagos", "ocre")}
    ${kpi(money(premium().proxima_cobranca), "Próxima cobrança", "amarelo")}
  </div>
  <div class="box"><h2>Histórico</h2><div class="tw"><table><tr><th>Data</th><th>Descrição</th><th>Forma</th><th>Valor</th><th>Situação</th></tr>
  ${PAGAMENTOS.map(p => `<tr><td>${fmtD(p.data)}</td><td>${esc(p.descricao)}</td><td>${esc(p.metodo)}</td><td>${money(p.valor, p.moeda)}</td><td>${tagStatus(p.status)}</td></tr>`).join("")}</table></div>
  <p class="dica">Recibos e notas ficam disponíveis no link enviado pela Stripe por e-mail a cada pagamento.</p></div>`;
},

financas(){
  const f = financas(), lista = LANC.filter(l => noPer(l.data)).sort((a,b) => b.data.localeCompare(a.data));
  const hojeISO = new Date().toISOString().slice(0,10);
  return `
  <div class="cards">
    ${kpi(money(f.receitaPer), "Receitas recebidas no período", "verde")}
    ${kpi(money(f.despesaPer), "Despesas pagas no período", "vermelho")}
    ${kpi(money(f.pagCandeia), "Pago à Candeia no período", "azul")}
    ${kpi(`<span class="${f.lucroPer>=0?"valor-pos":"valor-neg"}">${money(f.lucroPer)}</span>`, "Lucro líquido estimado", "verde")}
    ${kpi(f.aulasPer, "Aulas registradas no período", "ocre")}
    ${kpi(money(f.aReceber), "A receber", "amarelo")}
    ${kpi(money(f.aPagar), "A pagar", "amarelo")}
  </div>
  <div class="box"><h2>Registrar</h2>
    <form class="lanc" id="fLanc" autocomplete="off">
      <label>Tipo<select name="tipo"><option value="receita">Receita</option><option value="despesa">Despesa</option></select></label>
      <label>Data<input type="date" name="data" value="${hojeISO}" required></label>
      <label>Valor (R$)<input type="number" name="valor" min="0" step="0.01" inputmode="decimal" required></label>
      <label>Situação<select name="status"><option value="recebido">Recebido</option><option value="pendente">Pendente</option></select></label>
      <label>Aluno<input type="text" name="aluno" maxlength="80" placeholder="Opcional"></label>
      <label>Aulas<input type="number" name="aulas" min="0" step="1" value="1"></label>
      <label>Categoria<input type="text" name="categoria" maxlength="60" list="cats" placeholder="Aulas, internet..."></label>
      <label>Descrição<input type="text" name="descricao" maxlength="200" placeholder="Opcional"></label>
      <button class="btn" type="submit">Adicionar</button>
      <datalist id="cats"><option>Aulas</option><option>Pacote de aulas</option><option>Internet</option><option>Zoom Pro</option><option>Imposto (DAS MEI)</option><option>Material didático</option><option>Curso e formação</option><option>Equipamento</option></datalist>
    </form>
    <p class="dica">Só você vê estas anotações. Elas servem para organizar o seu negócio e não são enviadas a alunos nem à Receita.</p>
  </div>
  <div class="box"><h2>Lançamentos do período</h2>
    <div class="filtros" style="margin-bottom:8px">
      <select id="fTipo" aria-label="Tipo"><option value="">Receitas e despesas</option><option value="receita">Só receitas</option><option value="despesa">Só despesas</option></select>
      <select id="fSit" aria-label="Situação"><option value="">Todas as situações</option><option value="pendente">A receber</option><option value="a_pagar">A pagar</option><option value="recebido">Recebidas</option><option value="pago">Pagas</option></select>
      <button class="btn ghost" type="button" id="csv">Baixar planilha (CSV)</button>
    </div>
    <div class="tw" id="tabLanc">${tabelaLanc(lista)}</div>
  </div>`;
}
};
function tabelaLanc(lista){
  const t = document.getElementById("fTipo")?.value || "", s = document.getElementById("fSit")?.value || "";
  const l = lista.filter(x => (!t || x.tipo === t) && (!s || x.status === s));
  if (!l.length) return `<p class="vazio">Nada registrado com esses filtros.</p>`;
  return `<table><tr><th>Data</th><th>Tipo</th><th>Categoria</th><th>Aluno</th><th>Aulas</th><th>Valor</th><th>Situação</th><th></th></tr>
  ${l.map(x => `<tr><td>${fmtD(x.data+"T12:00")}</td><td>${x.tipo === "receita" ? "Receita" : "Despesa"}</td><td>${esc(x.categoria || x.descricao)}</td><td>${esc(x.aluno)}</td><td>${x.aulas || ""}</td>
    <td class="${x.tipo==="receita"?"valor-pos":"valor-neg"}">${x.tipo==="despesa"?"− ":""}${money(x.valor, x.moeda)}</td><td>${tagStatus(x.status)}</td>
    <td>${["pendente","a_pagar"].includes(x.status) ? `<button class="btn ghost" type="button" data-quitar="${x.id}" style="padding:4px 10px;font-size:13px">${x.status==="pendente"?"Recebi":"Paguei"}</button> ` : ""}<button class="btn ghost" type="button" data-apagar="${x.id}" style="padding:4px 10px;font-size:13px" aria-label="Apagar">×</button></td></tr>`).join("")}</table>`;
}

/* ===== ações ===== */
document.addEventListener("click", ev => {
  const t = ev.target.closest("button"); if (!t) return;
  if (t.dataset.s) return vai(t.dataset.s);
  if (t.id === "abreMenu") return document.getElementById("menu").classList.toggle("aberto");
  if (t.dataset.per) { PER = t.dataset.per; return vai(atual); }
  if (t.dataset.prem) {
    // Na versão real: POST /api/premium/cancelar ou /reativar, que mudam a assinatura na Stripe.
    EST.cancelado = t.dataset.prem === "cancelar"; guardar("candeia-prof-demo-premium", EST); vai("premium");
    return toast(EST.cancelado ? "Renovação cancelada. O Premium segue até o fim do ciclo." : "Renovação reativada.");
  }
  if (t.dataset.apagar) { LANC = LANC.filter(x => x.id !== t.dataset.apagar); guardar(CHAVE_LANC, LANC); vai("financas"); return toast("Lançamento apagado."); }
  if (t.dataset.quitar) { const x = LANC.find(y => y.id === t.dataset.quitar); x.status = x.status === "pendente" ? "recebido" : "pago"; guardar(CHAVE_LANC, LANC); vai("financas"); return toast("Situação atualizada."); }
  if (t.id === "csv") {
    const linhas = [["data","tipo","categoria","descricao","aluno","aulas","valor","moeda","situacao"], ...LANC.filter(l => noPer(l.data)).map(l => [l.data,l.tipo,l.categoria,l.descricao,l.aluno,l.aulas,String(l.valor).replace(".",","),l.moeda,l.status])];
    const csv = "﻿" + linhas.map(r => r.map(celula).join(";")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], {type:"text/csv;charset=utf-8"})); a.download = "minhas financas candeia.csv"; a.click();
  }
});
document.addEventListener("change", ev => {
  if (ev.target.id === "fTipo" || ev.target.id === "fSit") document.getElementById("tabLanc").innerHTML = tabelaLanc(LANC.filter(l => noPer(l.data)).sort((a,b) => b.data.localeCompare(a.data)));
  if (ev.target.name === "tipo" && ev.target.form?.id === "fLanc") {
    const st = ev.target.form.status; st.innerHTML = ev.target.value === "receita" ? `<option value="recebido">Recebido</option><option value="pendente">Pendente</option>` : `<option value="pago">Pago</option><option value="a_pagar">A pagar</option>`;
  }
});
document.addEventListener("submit", ev => {
  if (ev.target.id !== "fLanc") return; ev.preventDefault();
  const d = Object.fromEntries(new FormData(ev.target)), v = Number(d.valor);
  if (!(v >= 0) || !d.data) return toast("Confira a data e o valor.");
  LANC.push({ id:"u"+Date.now(), tipo:d.tipo, categoria:d.categoria.trim(), descricao:d.descricao.trim(), aluno:d.aluno.trim(), aulas: d.tipo === "receita" ? Math.max(0, parseInt(d.aulas || 0, 10)) : 0, moeda:"BRL", valor:v, data:d.data, status:d.status });
  guardar(CHAVE_LANC, LANC); vai("financas"); toast("Registrado.");
});

vai(SECOES.some(x => x[0] === location.hash.slice(1)) ? location.hash.slice(1) : "inicio");
})();
