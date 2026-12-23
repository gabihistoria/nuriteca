// Câmbio de exemplo. Na versão real, a cotação é atualizada todo dia.
const CAMBIO = { BRL:1, USD:5.40, EUR:6.00 };
const SIMBOLO = { BRL:"R$", USD:"US$", EUR:"€" };
const IDIOMAS = ["Inglês","Espanhol","Francês","Italiano","Alemão","Português para estrangeiros"];
const CORES = [["#F3BE6B","#A8472F"],["#F3C98B","#D9A441"],["#F2A898","#E8735F"],["#B7CBB4","#7E9B7A"],["#D8C4E6","#9C7FB4"],["#E9B3A3","#B9583C"]];

// Perfis fictícios só para o protótipo.
const PROFS = [
  {id:1,premium:true,apresentacao:"Cresci em Jaipur ouvindo rádio em inglês com o meu avô e virei professora meio sem perceber. Adoro cozinhar, fotografar mercados de rua e conversar sobre séries. Acho que ninguém aprende idioma com medo de errar, então minhas aulas são leves.",nome:"Ananya",idade:29,pais:"Índia",bandeira:"in",idiomas:["Inglês"],moeda:"USD",valor:9,desc:"Professora de inglês há 6 anos, com foco em conversação para o trabalho e entrevistas.",formacao:"Licenciatura em Letras (Inglês)",experiencia:"6 anos",modalidade:"Online, pelo Google Meet"},
  {id:2,premium:true,apresentacao:"Sou de Rosário, toco violão em roda de amigos e torço pelo Newell’s sem vergonha nenhuma. Antes de dar aula, fui garçom em Barcelona e aprendi que conversa boa se faz com paciência e mate.",nome:"Martín",idade:34,pais:"Argentina",bandeira:"ar",idiomas:["Espanhol"],moeda:"USD",valor:12,desc:"Espanhol rioplatense do zero à fluência. Aulas leves, com música, notícias e muito papo.",formacao:"Professorado de Língua e Literatura",experiencia:"9 anos",modalidade:"Online"},
  {id:3,apresentacao:"Fui engenheiro por dez anos antes de virar professor. Moro em Pune com minha família, jogo críquete aos domingos e leio romances policiais. Gosto de aluno que pergunta o porquê das coisas.",nome:"Rahul",idade:41,pais:"Índia",bandeira:"in",idiomas:["Inglês"],moeda:"USD",valor:7,desc:"Inglês para iniciantes e preparação para o IELTS, com material próprio e correção de redação.",formacao:"Mestrado em Literatura Inglesa",experiencia:"15 anos",modalidade:"Online"},
  {id:4,premium:true,apresentacao:"Sou de Lyon, já morei no Canadá e na Espanha e acredito que um idioma é uma porta para outro jeito de ver o mundo. Fora da aula, estou num museu, num café ou planejando a próxima viagem.",nome:"Camille",idade:27,pais:"França",bandeira:"fr",idiomas:["Francês","Inglês"],moeda:"EUR",valor:18,desc:"Francês para viagem, estudo e intercâmbio. Também preparo para o DELF.",formacao:"Licence en Lettres Modernes",experiencia:"4 anos",modalidade:"Online"},
  {id:5,apresentacao:"Filha de italianos, cresci em Buenos Aires falando dois idiomas em casa. Morei em Bolonha, sou apaixonada por cinema antigo e acho que toda língua tem um sotaque que conta a história de uma família.",nome:"Valentina",idade:31,pais:"Argentina",bandeira:"ar",idiomas:["Espanhol","Italiano"],moeda:"USD",valor:10,desc:"Espanhol e italiano com foco em conversação. Morei em Bolonha e adoro ensinar pelos dois lados.",formacao:"Tradutorado Público",experiencia:"7 anos",modalidade:"Online"},
  {id:6,apresentacao:"Sou de Hamburgo, pai de duas meninas e ciclista nas horas vagas. Já ensinei alemão para refugiados e para executivos, e o que aprendi é que gramática fica fácil quando faz sentido na vida da pessoa.",nome:"Lukas",idade:38,pais:"Alemanha",bandeira:"de",idiomas:["Alemão","Inglês"],moeda:"EUR",valor:22,desc:"Alemão para quem quer morar, estudar ou trabalhar na Alemanha. Gramática sem drama.",formacao:"Staatsexamen em Germanística",experiencia:"11 anos",modalidade:"Online"},
  {id:7,premium:true,apresentacao:"Sou de Austin, Texas, e me mudei para o Brasil por causa do forró. Danço, faço podcast sobre música e aprendo português todo dia com os meus alunos, então a gente erra junto sem drama.",nome:"Emily",idade:25,pais:"Estados Unidos",bandeira:"us",idiomas:["Inglês"],moeda:"USD",valor:15,desc:"Inglês americano para conversação e pronúncia, com aulas cheias de cultura pop.",formacao:"BA em Educação",experiencia:"3 anos",modalidade:"Online"},
  {id:8,apresentacao:"Nasci em Nápoles e cozinho como minha nonna me ensinou. Trabalhei com turismo antes de ensinar e adoro ajudar descendentes a reencontrar a história da própria família no idioma.",nome:"Giulia",idade:33,pais:"Itália",bandeira:"it",idiomas:["Italiano"],moeda:"EUR",valor:16,desc:"Italiano para descendentes, cidadania e viagem. Aulas com gastronomia e história.",formacao:"Laurea in Lingue",experiencia:"8 anos",modalidade:"Online"},
  {id:9,apresentacao:"Sou de Medellín, fiz mochilão pela América do Sul inteira e já morei seis meses no Brasil. Gosto de salsa, de livros de viagem e de alunos que querem falar desde a primeira aula.",nome:"Sofía",idade:30,pais:"Colômbia",bandeira:"co",idiomas:["Espanhol"],moeda:"USD",valor:8,desc:"Espanhol para iniciantes com sotaque neutro, ótimo para quem vai viajar pela América Latina.",formacao:"Licenciatura em Línguas Modernas",experiencia:"5 anos",modalidade:"Online"},
  {id:10,apresentacao:"Sou japonês, mas meu coração é paulistano: morei dez anos no Bom Retiro e me apaixonei por pastel de feira. Sei bem como é chegar num país novo sem falar a língua, e é isso que me move a ensinar.",nome:"Kenji",idade:36,pais:"Japão",bandeira:"jp",idiomas:["Português para estrangeiros"],moeda:"BRL",valor:60,desc:"Morei 10 anos em São Paulo e ensino português para estrangeiros que chegam ao Brasil.",formacao:"Letras (Português)",experiencia:"6 anos",modalidade:"Online"}
];

const fmt = (v, m) => SIMBOLO[m] + " " + v.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
const emReais = p => p.valor * CAMBIO[p.moeda];
const em = (p, m) => emReais(p) / CAMBIO[m];
const tres = p => ["BRL","USD","EUR"].map(m => fmt(em(p,m), m));
const cor = p => CORES[p.id % CORES.length];
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// Rodízio: a cada visita, os professores Premium sorteiam uma posição entre si.
const SORTEIO = {}; PROFS.forEach(p => SORTEIO[p.id] = Math.random());
const ordena = ps => ps.slice().sort((a,b) => (b.premium?1:0) - (a.premium?1:0) || (a.premium ? SORTEIO[a.id] - SORTEIO[b.id] : emReais(a) - emReais(b)));
const SELO = `<span class="selo-premium"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 6 4 10 5 6 6 5 10 4 6 0 5 4 4Z" fill="#3A2A08"/></svg>PREMIUM</span>`;
let idioma = "Inglês", fila = [];
function foto(p){
  const [c1,c2] = cor(p);
  const sparks = [18,34,62,78,48].map((x,i)=>`<i class="spark" style="left:${x}%;bottom:${30+i*6}px;animation-delay:${-i*1.2}s"></i>`).join("");
  return `<div class="photo" role="img" aria-label="Foto de ${esc(p.nome)}">
    <span class="halo"></span><span class="floor"></span>${sparks}
    <span class="portrait" style="background:radial-gradient(90% 70% at 50% 30%,${c1},${c2})">${esc(p.nome[0])}</span></div>`;
}

function desenhaIdiomas(){
  document.getElementById("langs").innerHTML = IDIOMAS.map(l =>
    `<button class="lang" type="button" aria-pressed="${l===idioma}" data-l="${esc(l)}">${esc(l)}</button>`).join("");
}
function doIdioma(){ return ordena(PROFS.filter(p => p.idiomas.includes(idioma))); }

let atual = 0;
function cartao(p, i){
  const [brl,usd,eur] = tres(p);
  return `<article class="card${p.premium?" premium":""}" data-i="${i}" role="group" aria-roledescription="slide" aria-label="${esc(p.nome)}, ${esc(p.pais)}${p.premium?", Premium":""}">
    ${foto(p)}
    <div class="body">
      <div class="nome-linha"><h2>${esc(p.nome)}</h2>${p.premium?SELO:""}</div>
      <div class="nac"><img src="/candeia/bandeiras/${p.bandeira}.svg" alt="" width="22" height="15">${esc(p.pais)}</div>
      <div class="tags"><span class="tag">Ensina ${esc(p.idiomas.map(i=>i.toLowerCase()).join(" e "))}</span></div>
      <p class="apres">“${esc(p.apresentacao)}”</p>
      <div class="price"><b>${brl}</b><span>${usd} · ${eur} por hora-aula</span></div>
      <div class="acoes-card"><button class="btn ghost small ver" type="button" data-id="${p.id}">Ver perfil</button><button class="btn small quero" type="button" data-id="${p.id}">Tenho interesse</button></div>
    </div>
  </article>`;
}
function posiciona(){
  const larg = window.innerWidth < 820 ? 0.92 : 0.82;
  document.querySelectorAll("#trilho .card").forEach(el => {
    const d = +el.dataset.i - atual, a = Math.abs(d);
    el.style.transform = `translateX(calc(-50% + ${d*larg*100}%)) scale(${a ? .84 : 1})`;
    el.style.opacity = a === 0 ? 1 : a === 1 ? (window.innerWidth < 820 ? .0 : .5) : 0;
    el.style.zIndex = 3 - a;
    el.classList.toggle("lado", a === 1); el.classList.toggle("longe", a > 1);
    el.setAttribute("aria-hidden", a ? "true" : "false");
    el.querySelectorAll("button").forEach(b => b.tabIndex = a ? -1 : 0);
  });
  const n = fila.length;
  document.getElementById("ant").disabled = atual <= 0;
  document.getElementById("prox").disabled = atual >= n - 1;
  document.getElementById("pontos").innerHTML = fila.map((p,i)=>`<button type="button" data-ir="${i}" aria-label="${esc(p.nome)}" aria-current="${i===atual}"></button>`).join("");
  document.getElementById("contador").textContent = n ? `${atual+1} de ${n}` : "";
}
function desenhaDeck(){
  const t = document.getElementById("trilho");
  if(!fila.length){ t.innerHTML = `<div class="empty"><div><p><strong>Ainda não há professores de ${esc(idioma.toLowerCase())}.</strong></p><p>Escolha outro idioma.</p></div></div>`; atual = 0; posiciona(); return; }
  atual = Math.min(atual, fila.length - 1);
  t.innerHTML = fila.map((p,i) => cartao(p,i)).join("");
  posiciona();
}
function vaiPara(i){ atual = Math.max(0, Math.min(fila.length - 1, i)); posiciona(); }
(function(){ // arrastar para o lado troca de professor
  const t = document.getElementById("trilho"); let x0 = null;
  t.addEventListener("pointerdown", e => { if(e.target.closest("button")) return; x0 = e.clientX; });
  t.addEventListener("pointerup", e => { if(x0 === null) return; const dx = e.clientX - x0; x0 = null; if(Math.abs(dx) > 50) vaiPara(atual + (dx < 0 ? 1 : -1)); });
  t.addEventListener("pointercancel", () => x0 = null);
})();
window.addEventListener("resize", posiciona);

function desenhaLista(){
  const ps = doIdioma();
  document.getElementById("listTitle").textContent = `Todos os professores de ${idioma.toLowerCase()}`;
  document.getElementById("list").innerHTML = ps.length ? ps.map(p => { const [c1,c2] = cor(p), [brl,usd,eur] = tres(p);
    return `<li class="row${p.premium?" premium":""}"><span class="mini" style="background:radial-gradient(90% 70% at 50% 25%,${c1},${c2})" aria-hidden="true">${esc(p.nome[0])}</span>
      <div><strong>${esc(p.nome)} <img src="/candeia/bandeiras/${p.bandeira}.svg" alt="" width="18" height="12" style="vertical-align:middle;border-radius:2px">${p.premium?`<span class="mini-premium">PREMIUM</span>`:""}</strong><span class="meta">${esc(p.pais)} · ${p.idiomas.map(esc).join(", ")}</span></div>
      <div class="val"><b>${brl}</b><span>${usd} · ${eur}</span></div>
      <button class="btn ghost small ver" type="button" data-id="${p.id}">Ver perfil</button></li>`; }).join("")
    : `<li class="note">Ainda não há professores de ${esc(idioma.toLowerCase())}.</li>`;
}

function perfil(id){
  const p = PROFS.find(x => x.id === +id), [c1,c2] = cor(p), [brl,usd,eur] = tres(p), d = document.getElementById("perfil");
  d.innerHTML = `<button class="close" type="button" aria-label="Fechar" data-fechar>×</button>
    ${foto(p)}
    <div class="in">
      <div class="nome-linha"><h2 id="pNome">${esc(p.nome)}</h2>${p.premium?SELO:""}</div>
      <div class="tags">${p.idiomas.map(i=>`<span class="tag">${esc(i)}</span>`).join("")}</div>
      <p class="apres" style="-webkit-line-clamp:unset">“${esc(p.apresentacao)}”</p>
      <p style="margin:0">${esc(p.desc)}</p>
      <dl>
        <dt>Nacionalidade</dt><dd>${esc(p.pais)}</dd>
        <dt>Formação</dt><dd>${esc(p.formacao)}</dd>
        <dt>Experiência</dt><dd>${esc(p.experiencia)}</dd>
        <dt>Aulas</dt><dd>${esc(p.modalidade)}</dd>
        <dt>Valor por aula</dt><dd><strong>${brl}</strong> · ${usd} · ${eur}</dd>
      </dl>
      <p class="note">Valores aproximados em real, dólar e euro. A aula é combinada na moeda do professor (${p.moeda}).</p>
      <button class="btn" type="button" data-interesse="${esc(p.id)}">Tenho interesse</button>
      <div class="apoio-box">
        <p><strong>Gostou do seu professor?</strong> Reconheça seu trabalho e contribua para o seu crescimento profissional!</p>
        <button class="btn apoiar" type="button" data-apoiar="${p.id}">Apoiar professor</button>
      </div>
    </div>`;
  d.showModal();
}

/* ---------- apoio voluntário ---------- */
// Mesmas regras do servidor: 85% para o professor, 15% para a Candeia; valores em centavos.
const APOIO = { pct:15, min:{BRL:5,USD:1,EUR:1}, max:{BRL:1000,USD:200,EUR:200}, sugest:{BRL:[10,20,50],USD:[3,5,10],EUR:[3,5,10]} };
const CONTATO = /(https?:\/\/|www\.|\.(com|br|net|org|io)\b|@[a-z0-9_.]{2,}|[\w.+-]+@[\w-]+\.\w+|(\d[\s().-]*){8,})/i;
const dividir = v => { const c = Math.round(v*100), com = Math.round(c*APOIO.pct/100); return { bruto:c/100, comissao:com/100, liquido:(c-com)/100 }; };
let apoioProf = null, apoioValor = 0;
function abrirApoio(id){
  apoioProf = PROFS.find(x => x.id === +id); const m = apoioProf.moeda; apoioValor = APOIO.sugest[m][1];
  const d = document.getElementById("apoio");
  d.innerHTML = `<button class="close" type="button" aria-label="Fechar" data-fechar>×</button>
    <div class="in" style="padding-top:26px">
      <h2 id="aTitulo">Apoiar ${esc(apoioProf.nome)}</h2>
      <p style="margin:0;color:var(--muted)">Gostou do seu professor? Reconheça seu trabalho e contribua para o seu crescimento profissional!</p>
      <div><p style="margin:0 0 6px;font-weight:600">Quanto você quer oferecer?</p>
        <div class="valores" role="group" aria-label="Valores sugeridos">${APOIO.sugest[m].map(v => `<button type="button" data-v="${v}" aria-pressed="${v===apoioValor}">${fmt(v,m)}</button>`).join("")}</div></div>
      <label>Ou escolha outro valor (${SIMBOLO[m]})<input id="aValor" type="number" inputmode="decimal" min="${APOIO.min[m]}" max="${APOIO.max[m]}" step="0.01" value="${apoioValor}"></label>
      <label>Mensagem de agradecimento <span style="font-weight:400;color:var(--muted)">(opcional)</span><textarea id="aMsg" maxlength="300" placeholder="Ex.: Obrigada pela paciência nas aulas!"></textarea></label>
      <div class="divisao" id="aDiv"></div>
      <p class="note" style="margin:0">O apoio é voluntário. Não é pagamento de aula e não muda nada na contratação. 85% vão para o professor e 15% ficam com a Candeia para manter a plataforma. A mensagem não pode ter telefone, e-mail, @ ou links.</p>
      <p class="erro-apoio" id="aErro" role="alert"></p>
      <button class="btn" type="button" id="aPagar">Continuar para o pagamento</button>
      <p class="note" style="margin:0;text-align:center">Pagamento seguro pela Stripe${m==="BRL"?", com cartão ou Pix":", com cartão"}.</p>
    </div>`;
  atualizaDivisao(); d.showModal();
}
function atualizaDivisao(){
  const m = apoioProf.moeda, v = Number(document.getElementById("aValor").value) || 0, x = dividir(v);
  document.getElementById("aDiv").innerHTML = `<span>Você apoia com</span><b>${fmt(x.bruto,m)}</b><span>Vai para ${esc(apoioProf.nome)} (85%)</span><b>${fmt(x.liquido,m)}</b><span>Fica com a Candeia (15%)</span><b>${fmt(x.comissao,m)}</b>`;
  document.querySelectorAll("#apoio .valores button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.v === v));
}
function pagarApoio(){
  const m = apoioProf.moeda, v = Number(document.getElementById("aValor").value), msg = document.getElementById("aMsg").value.trim(), er = document.getElementById("aErro");
  if (!(v >= APOIO.min[m] && v <= APOIO.max[m])) { er.textContent = `Escolha um valor entre ${fmt(APOIO.min[m],m)} e ${fmt(APOIO.max[m],m)}.`; return; }
  if (msg && CONTATO.test(msg)) { er.textContent = "A mensagem não pode ter telefone, e-mail, @ ou links."; return; }
  // Versão real: POST /api/apoios devolve o endereço do pagamento da Stripe e o aluno é levado para lá.
  // No protótipo, o pagamento é simulado e a confirmação aparece direto.
  const x = dividir(v);
  document.querySelector("#apoio .in").innerHTML = `<div class="ok-apoio">
      <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#D9A441"/><path d="M19 33l9 9 17-19" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h2 id="aTitulo">Apoio confirmado!</h2>
      <p style="margin:0">Você apoiou ${esc(apoioProf.nome)} com <strong>${fmt(x.bruto,m)}</strong>. ${fmt(x.liquido,m)} vão para o professor.</p>
      ${msg ? `<p class="apres" style="-webkit-line-clamp:unset;text-align:left">“${esc(msg)}”</p>` : ""}
      <p class="note" style="margin:0">O comprovante chega no seu e-mail. Protótipo: nenhum pagamento foi feito.</p>
      <button class="btn" type="button" data-fechar>Fechar</button></div>`;
}
document.addEventListener("input", e => { if (e.target.id === "aValor" || e.target.id === "aMsg") { document.getElementById("aErro").textContent = ""; if (e.target.id === "aValor") atualizaDivisao(); } });

function aviso(t){
  let a = document.getElementById("aviso");
  if(!a){ a = document.createElement("div"); a.id = "aviso"; a.setAttribute("role","status");
    a.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:var(--barro-topo);color:#fff;padding:11px 18px;border-radius:999px;font-weight:600;z-index:30;max-width:calc(100% - 32px);text-align:center;box-shadow:var(--shadow)";
    document.body.appendChild(a); }
  a.textContent = t; a.style.display = "block"; clearTimeout(a._t); a._t = setTimeout(() => a.style.display = "none", 3200);
}

function trocaIdioma(l){
  idioma = l; fila = doIdioma(); atual = 0;
  document.getElementById("sideTitle").textContent = `Professores de ${l.toLowerCase()}`;
  desenhaIdiomas(); desenhaDeck(); desenhaLista();
}

document.addEventListener("click", e => {
  const fx = e.target.closest("[data-fechar]"); if(fx) return fx.closest("dialog").close();
  const it = e.target.closest("[data-interesse]"); if(it){ document.getElementById("perfil").close(); const p = PROFS.find(x => String(x.id) === it.dataset.interesse); return aviso(`Interesse enviado para ${p.nome}. Quando aceitar, a conversa abre.`); }
  const l = e.target.closest(".lang"); if(l) return trocaIdioma(l.dataset.l);
  const v = e.target.closest(".ver"); if(v) return perfil(v.dataset.id);
  const ap = e.target.closest("[data-apoiar]"); if(ap){ document.getElementById("perfil").close(); return abrirApoio(ap.dataset.apoiar); }
  const vv = e.target.closest("#apoio .valores button"); if(vv){ document.getElementById("aValor").value = vv.dataset.v; return atualizaDivisao(); }
  if(e.target.id === "aPagar") return pagarApoio();
  const q = e.target.closest(".quero"); if(q){ const p = PROFS.find(x => x.id === +q.dataset.id); return aviso(`Interesse enviado para ${p.nome}. Quando aceitar, a conversa abre.`); }
  const pt = e.target.closest("[data-ir]"); if(pt) return vaiPara(+pt.dataset.ir);
  const c = e.target.closest(".card.lado"); if(c) return vaiPara(+c.dataset.i);
});
document.getElementById("ant").onclick = () => vaiPara(atual - 1);
document.getElementById("prox").onclick = () => vaiPara(atual + 1);
document.addEventListener("keydown", e => {
  if(document.getElementById("perfil").open || e.target.closest("input,textarea,select")) return;
  if(e.key === "ArrowLeft") vaiPara(atual - 1);
  if(e.key === "ArrowRight") vaiPara(atual + 1);
});
trocaIdioma(idioma);
// Volta do pagamento na Stripe (versão real).
(function(){ const q = new URLSearchParams(location.search).get("apoio");
  if (q === "ok") aviso("Apoio confirmado! Obrigado por reconhecer o trabalho do seu professor.");
  if (q === "cancelado") aviso("O apoio não foi concluído. Nada foi cobrado."); })();
