/* ===== dados de exemplo ===== */
const hoje = new Date(); const dia = n => { const d=new Date(hoje); d.setDate(d.getDate()-n); return d; };
const fmtD = d => d.toLocaleDateString("pt-BR"), fmtDH = d => d.toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"});
const SIMB={BRL:"R$",USD:"US$",EUR:"€"}, PRECO={BRL:2.99,USD:.99,EUR:.99}, COT={BRL:1,USD:5.69,EUR:6.19};
const money=(v,m="BRL")=>SIMB[m]+" "+v.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
// Planilha: texto que começa com = + - @ vira fórmula no Excel. O apóstrofo faz virar texto.
const celula=c=>{ let v=String(c??""); if(/^[=+\-@\t\r]/.test(v)&&!/^-?\d+([.,]\d+)?$/.test(v)) v="'"+v; return `"${v.replace(/"/g,'""')}"`; };
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const U = [
 {id:"p1",tipo:"professor",nome:"Ananya Sharma",email:"ananya@exemplo.com",pais:"Índia",idioma:"Inglês",situacao:"ativo",desde:dia(40),valor:"US$ 9",estrelas:4.8},
 {id:"p2",tipo:"professor",nome:"Martín Gómez",email:"martin@exemplo.com",pais:"Argentina",idioma:"Espanhol",situacao:"ativo",desde:dia(33),valor:"US$ 12",estrelas:4.6},
 {id:"p3",tipo:"professor",nome:"Camille Laurent",email:"camille@exemplo.com",pais:"França",idioma:"Francês",situacao:"pausado",desde:dia(25),valor:"€ 18",estrelas:4.9},
 {id:"p4",tipo:"professor",nome:"Rahul Verma",email:"rahul@exemplo.com",pais:"Índia",idioma:"Inglês",situacao:"suspenso",desde:dia(20),valor:"US$ 7",estrelas:3.1},
 {id:"p5",tipo:"professor",nome:"Lucas Andrade",email:"lucas@exemplo.com",pais:"Brasil",idioma:"Inglês",situacao:"aguardando",desde:dia(1),valor:"R$ 45",estrelas:null},
 {id:"p6",tipo:"professor",nome:"Sofía Restrepo",email:"sofia@exemplo.com",pais:"Colômbia",idioma:"Espanhol",situacao:"aguardando",desde:dia(0),valor:"US$ 8",estrelas:null},
 {id:"p7",tipo:"professor",nome:"Giulia Rossi",email:"giulia@exemplo.com",pais:"Itália",idioma:"Italiano",situacao:"aguardando",desde:dia(2),valor:"€ 16",estrelas:null},
 {id:"a1",tipo:"aluno",nome:"Beatriz Souza",email:"bia@exemplo.com",pais:"Brasil",idioma:"Inglês",situacao:"ativo",desde:dia(30),estrelas:4.9},
 {id:"a2",tipo:"aluno",nome:"Carlos Lima",email:"carlos@exemplo.com",pais:"Brasil",idioma:"Espanhol",situacao:"ativo",desde:dia(22),estrelas:4.5},
 {id:"a3",tipo:"aluno",nome:"Diego Fontes",email:"dfontes@exemplo.com",pais:"Brasil",idioma:"Inglês",situacao:"banido",desde:dia(18),estrelas:1.8},
 {id:"a4",tipo:"aluno",nome:"Elisa Martins",email:"elisa@exemplo.com",pais:"Portugal",idioma:"Francês",situacao:"ativo",desde:dia(9),estrelas:5},
 {id:"a5",tipo:"aluno",nome:"Fernanda Alves",email:"fe@exemplo.com",pais:"Brasil",idioma:"Italiano",situacao:"ativo",desde:dia(4),estrelas:null}
];
const APROV = [
 {id:"p5",pedido:dia(1),nasc:"1992-04-11",nacionalidade:"Brasil",residencia:"Brasil",formacao:"Letras Português/Inglês, UFSC",idiomas:["Inglês"],valor:"R$ 45,00",certificacoes:"CELTA",experiencia:"6 a 10 anos",status:"pendente"},
 {id:"p6",pedido:dia(0),nasc:"1996-09-02",nacionalidade:"Colômbia",residencia:"Colômbia",formacao:"Licenciatura en Lenguas Modernas",idiomas:["Espanhol"],valor:"US$ 8,00",certificacoes:"DELE C2",experiencia:"3 a 5 anos",status:"pendente"},
 {id:"p7",pedido:dia(2),nasc:"1993-01-20",nacionalidade:"Itália",residencia:"Itália",formacao:"Laurea in Lingue, Università di Bologna",idiomas:["Italiano","Inglês"],valor:"€ 16,00",certificacoes:"",experiencia:"6 a 10 anos",status:"pendente"}
];
const DEN = [
 {id:"d1",denunciado:"a3",autor:"p1",motivo:"Assédio",gravidade:"grave",data:dia(3),desc:"Depois da primeira aula, o aluno passou a mandar mensagens de madrugada com comentários sobre a minha aparência.",evid:["captura-whatsapp.png"],status:"resolvida",decisao:"Banimento permanente"},
 {id:"d2",denunciado:"p4",autor:"a2",motivo:"Cobrança diferente da anunciada",gravidade:"media",data:dia(2),desc:"O perfil dizia US$ 7 e na aula ele cobrou US$ 15, dizendo que o preço do site estava desatualizado.",evid:[],status:"pendente"},
 {id:"d3",denunciado:"a2",autor:"p2",motivo:"Spam",gravidade:"leve",data:dia(1),desc:"Mandou a mesma mensagem de propaganda de curso três vezes.",evid:[],status:"pendente"},
 {id:"d4",denunciado:"p4",autor:"a1",motivo:"Discriminação",gravidade:"grave",data:dia(0),desc:"Fez piada sobre o sotaque nordestino e disse que \"brasileiro não aprende inglês\".",evid:["audio-aula.m4a"],status:"pendente"}
];
const CHATS = {
 "a3|p1":[["a","Hi! Can we start on Monday?",dia(6)],["b","Sure! Monday at 7 pm works.",dia(6)],["a","[mensagem retida pelo filtro: telefone antes do match]",dia(7),true]],
 "p4|a2":[["a","A aula custa US$ 7 mesmo?",dia(4)],["b","Sim, combinamos por aqui.",dia(4)]],
 "a2|p2":[["a","Conheça meu curso de marketing! Link na bio.",dia(2)],["a","Conheça meu curso de marketing! Link na bio.",dia(2)],["a","Conheça meu curso de marketing! Link na bio.",dia(1)]],
 "p4|a1":[["b","Oi! Que horas fica bom amanhã?",dia(1)],["a","19h pode ser.",dia(1)]]
};
const PEN = [{usuario:"a3",tipo:"Banimento permanente",motivo:"Assédio (denúncia d1)",data:dia(3)},{usuario:"p4",tipo:"Suspensão temporária (15 dias)",motivo:"Reincidência em cobrança irregular",data:dia(5)}];
const CONT = [{id:"c1",usuario:"p4",penalidade:"Suspensão temporária (15 dias)",data:dia(1),texto:"Não cobrei a mais. O aluno pediu duas aulas no mesmo dia e o valor foi das duas. Posso mandar o print da conversa.",status:"pendente"}];
// pagamentos de match (60 dias)
const PAG = []; (function(){ let k=1; for(let i=59;i>=0;i--){ const n=Math.max(0,Math.round(1+i*0.0+ (59-i)/12 + ((i*7)%3))); for(let j=0;j<n;j++){ const m=["BRL","BRL","USD","EUR","BRL","USD"][(i+j)%6]; const st=(i+j)%23===0?"recusado":((i+j)%31===0?"pendente":"pago"); const pais={BRL:"Brasil",USD:["Índia","Argentina","Colômbia"][(i+j)%3],EUR:["França","Itália"][(i+j)%2]}[m]; const idi={BRL:"Inglês",USD:["Inglês","Espanhol","Espanhol"][(i+j)%3],EUR:["Francês","Italiano"][(i+j)%2]}[m]; PAG.push({id:"pg"+(k++),data:dia(i),moeda:m,valor:PRECO[m],status:st,pais,idioma:idi,metodo:m==="BRL"?"Pix":"Cartão"}); } } })();
const REEMB = [{id:"r1",pagamento:"pg12",motivo:"Aluno banido em até 7 dias",data:dia(3),status:"realizado",moeda:"BRL",valor:2.99},{id:"r2",pagamento:"pg40",motivo:"Direito de arrependimento",data:dia(1),status:"solicitado",moeda:"USD",valor:.99}];
const AUD = [{quando:dia(3),acao:"Banimento permanente",alvo:"Diego Fontes",detalhe:"Denúncia d1, assédio"},{quando:dia(3),acao:"Consulta à conversa",alvo:"Diego Fontes × Ananya Sharma",detalhe:"Apuração da denúncia d1"},{quando:dia(5),acao:"Suspensão temporária",alvo:"Rahul Verma",detalhe:"15 dias, reincidência"}];
const BANDEIRA={"Brasil":"br","Índia":"in","Argentina":"ar","França":"fr","Colômbia":"co","Itália":"it","Portugal":"pt","Estados Unidos":"us","Reino Unido":"gb","Espanha":"es","Alemanha":"de","México":"mx","Chile":"cl","Canadá":"ca","Japão":"jp","China":"cn","Angola":"ao","Moçambique":"mz","Irlanda":"ie","Austrália":"au","África do Sul":"za","Nigéria":"ng","Peru":"pe","Uruguai":"uy","Venezuela":"ve","Coreia do Sul":"kr","Rússia":"ru","Holanda":"nl","Bélgica":"be","Suíça":"ch"};
const nomeDe=id=>U.find(u=>u.id===id)?.nome||id;
const taxa=p=>p.metodo==="Pix"?p.valor*0.0119:p.valor*0.0399+(p.moeda==="BRL"?0.39:0.30/COT.USD*COT[p.moeda]); // estimativa
function audita(acao,alvo,detalhe){ AUD.unshift({quando:new Date(),acao,alvo,detalhe}); }
function toast(t){ const e=document.getElementById("toast"); e.textContent=t; e.style.display="block"; clearTimeout(e._t); e._t=setTimeout(()=>e.style.display="none",3000); }

/* ===== navegação ===== */
const SECOES=[["inicio","Início"],["aprovacoes","Aprovação de professores"],["denuncias","Denúncias"],["contestacoes","Contestações"],["usuarios","Usuários"],["financeiro","Financeiro"],["apoios","Apoios (gorjetas)"],["conversa","Segurança nas conversas"],["auditoria","Auditoria"]];
let atual="inicio";
function badges(){ return {aprovacoes:APROV.filter(a=>a.status==="pendente").length, denuncias:DEN.filter(d=>d.status==="pendente").length, contestacoes:CONT.filter(c=>c.status==="pendente").length}; }
function nav(){ const b=badges(); document.getElementById("nav").innerHTML=SECOES.map(([k,n])=>`<button type="button" data-s="${k}" ${k===atual?'aria-current="page"':""}>${n}${b[k]?`<span class="badge ${k==="denuncias"&&DEN.some(d=>d.status==="pendente"&&d.gravidade==="grave")?"red":""}">${b[k]}</span>`:""}</button>`).join(""); }
function vai(s){ atual=s; nav(); document.getElementById("titulo").textContent=SECOES.find(x=>x[0]===s)[1]; document.getElementById("conteudo").innerHTML=TELAS[s](); document.getElementById("menu").classList.remove("aberto"); window.scrollTo(0,0); if(TELAS[s+"_depois"]) TELAS[s+"_depois"](); }

/* ===== telas ===== */
let F={periodo:30,pais:"",idioma:""};
function pagsFiltrados(){ const ini=dia(F.periodo); return PAG.filter(p=>p.data>=ini&&(!F.pais||p.pais===F.pais)&&(!F.idioma||p.idioma===F.idioma)); }
const kpi=(n,t,c)=>`<div class="kpi" style="--c:var(--${c})"><b>${n}</b><span>${t}</span></div>`;
const TELAS={
inicio(){
  const prof=U.filter(u=>u.tipo==="professor"), alu=U.filter(u=>u.tipo==="aluno");
  const pagos=PAG.filter(p=>p.status==="pago"), emR=p=>p.valor*COT[p.moeda];
  const desde=n=>pagos.filter(p=>p.data>=dia(n));
  const soma=a=>a.reduce((s,p)=>s+emR(p),0);
  const hojeM=pagos.filter(p=>p.data.toDateString()===hoje.toDateString());
  return `<div class="cards">
   ${kpi(prof.length,"Professores cadastrados","azul")}${kpi(prof.filter(p=>p.situacao==="ativo").length,"Professores ativos","verde")}
   ${kpi(APROV.filter(a=>a.status==="pendente").length,"Aguardando aprovação","amarelo")}${kpi(alu.length,"Alunos cadastrados","azul")}
   ${kpi(pagos.length,"Matches no total","azul")}${kpi(hojeM.length,"Matches hoje","azul")}${kpi(desde(7).length,"Matches na semana","azul")}${kpi(desde(30).length,"Matches no mês","azul")}
   ${kpi(money(soma(pagos)),"Receita total (em R$)","verde")}${kpi(money(soma(hojeM)),"Receita hoje","verde")}${kpi(money(soma(desde(7))),"Receita na semana","verde")}${kpi(money(soma(desde(30))),"Receita no mês","verde")}
   ${kpi(REEMB.length,"Reembolsos","amarelo")}${kpi(DEN.filter(d=>d.status==="pendente").length,"Denúncias pendentes",DEN.some(d=>d.status==="pendente"&&d.gravidade==="grave")?"vermelho":"amarelo")}
   ${kpi(U.filter(u=>u.situacao==="suspenso").length,"Usuários suspensos","vermelho")}${kpi(U.filter(u=>u.situacao==="banido").length,"Usuários banidos","vermelho")}
   ${kpi(CONT.filter(c=>c.status==="pendente").length,"Contestações pendentes","amarelo")}
  </div>
  <div class="box"><h2>Professores por nacionalidade</h2>
   <p style="margin:-4px 0 12px;color:var(--muted);font-size:14px">Cada país ganha uma janela quando o primeiro professor dele se cadastra. Contam os cadastrados, aprovados ou não.</p>
   <div class="nac">${(()=>{ const g={}; prof.forEach(p=>{ (g[p.pais]=g[p.pais]||[]).push(p); }); return Object.entries(g).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])).map(([pais,l],i)=>{ const c=BANDEIRA[pais]; const ativos=l.filter(p=>p.situacao==="ativo").length; const novo=l.every(p=>p.desde>=dia(7));
     return `<div class="janela" style="animation-delay:${i*60}ms">${c?`<img src="/candeia/bandeiras/${c}.svg" alt="">`:`<div style="font-size:28px">🌐</div>`}<b>${l.length}</b><span>${esc(pais)}<br>${ativos} ativo${ativos===1?"":"s"}</span>${novo?`<br><span class="nova">NOVO PAÍS</span>`:""}</div>`; }).join(""); })()}</div>
  </div>
  <div class="box grafico"><div class="filtros" style="justify-content:space-between"><h2 style="margin:0">Crescimento</h2>
   <div class="filtros">
    <select id="fPer" aria-label="Período">${[[7,"7 dias"],[30,"30 dias"],[60,"60 dias"]].map(([v,t])=>`<option value="${v}" ${F.periodo==v?"selected":""}>${t}</option>`).join("")}</select>
    <select id="fPais" aria-label="País"><option value="">Todos os países</option>${[...new Set(PAG.map(p=>p.pais))].sort().map(p=>`<option ${F.pais===p?"selected":""}>${esc(p)}</option>`).join("")}</select>
    <select id="fIdi" aria-label="Idioma"><option value="">Todos os idiomas</option>${[...new Set(PAG.map(p=>p.idioma))].sort().map(p=>`<option ${F.idioma===p?"selected":""}>${esc(p)}</option>`).join("")}</select>
   </div></div>
   <div id="graf"></div>
   <div class="legenda"><span style="--c:var(--barro)">Matches por dia</span><span style="--c:var(--ocre)">Receita por dia (R$)</span></div>
  </div>`;
},
inicio_depois(){
  const desenha=()=>{ const ps=pagsFiltrados().filter(p=>p.status==="pago"); const n=F.periodo; const dias=[...Array(n)].map((_,i)=>dia(n-1-i).toDateString());
    const cont=dias.map(d=>ps.filter(p=>p.data.toDateString()===d).length), rec=dias.map(d=>ps.filter(p=>p.data.toDateString()===d).reduce((s,p)=>s+p.valor*COT[p.moeda],0));
    const W=800,H=220,P=28, mx=Math.max(1,...cont), mr=Math.max(1,...rec), x=i=>P+i*(W-2*P)/Math.max(1,n-1);
    const linha=(arr,m,cor)=>`<polyline fill="none" stroke="${cor}" stroke-width="2.5" points="${arr.map((v,i)=>x(i)+","+(H-P-(v/m)*(H-2*P))).join(" ")}"/>`;
    const barras=cont.map((v,i)=>`<rect x="${x(i)-3}" y="${H-P-(v/mx)*(H-2*P)}" width="6" height="${(v/mx)*(H-2*P)}" rx="2" fill="var(--barro)" opacity=".55"><title>${new Date(dias[i]).toLocaleDateString("pt-BR")}: ${v} matches, ${money(rec[i])}</title></rect>`).join("");
    document.getElementById("graf").innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de matches e receita por dia"><line x1="${P}" y1="${H-P}" x2="${W-P}" y2="${H-P}" stroke="var(--line)"/>${barras}${linha(rec,mr,"var(--ocre)")}<text x="${P}" y="${H-8}" font-size="11" fill="var(--muted)">${new Date(dias[0]).toLocaleDateString("pt-BR")}</text><text x="${W-P}" y="${H-8}" font-size="11" fill="var(--muted)" text-anchor="end">hoje</text></svg>
      <p style="margin:6px 0 0;font-size:14px">No período: <b>${cont.reduce((a,b)=>a+b,0)}</b> matches e <b>${money(rec.reduce((a,b)=>a+b,0))}</b> de receita.</p>`; };
  desenha();
  ["fPer","fPais","fIdi"].forEach(id=>document.getElementById(id).onchange=e=>{ F={periodo:+document.getElementById("fPer").value,pais:document.getElementById("fPais").value,idioma:document.getElementById("fIdi").value}; desenha(); });
},
aprovacoes(){
  const pend=APROV.filter(a=>a.status==="pendente"), feitos=APROV.filter(a=>a.status!=="pendente");
  return (pend.length?pend.map(a=>{ const u=U.find(x=>x.id===a.id); const idade=Math.floor((hoje-new Date(a.nasc))/31557600000);
  return `<div class="box" id="ap-${a.id}"><div class="filtros" style="justify-content:space-between"><h2 style="margin:0">${esc(u.nome)}</h2><span class="tag t-amarelo">Aguardando · pedido em ${fmtDH(a.pedido)}</span></div>
   <div class="docs" style="margin-top:12px"><div class="img">Documento de identificação<br>(visível só aqui, apagado após a decisão)</div><div class="img retrato">Selfie com o documento</div><div class="img retrato">Foto do perfil</div></div>
   <div class="dois" style="margin-top:14px"><dl class="dados">
    <dt>Nascimento</dt><dd>${new Date(a.nasc+"T12:00").toLocaleDateString("pt-BR")} (${idade} anos) <span class="tag ${idade>=18?"t-verde":"t-vermelho"}">${idade>=18?"maior de idade":"MENOR"}</span></dd>
    <dt>E-mail</dt><dd>${esc(u.email)}</dd><dt>Nacionalidade</dt><dd>${esc(a.nacionalidade)}</dd><dt>Residência</dt><dd>${esc(a.residencia)}</dd></dl>
    <dl class="dados"><dt>Ensina</dt><dd>${a.idiomas.map(esc).join(", ")}</dd><dt>Formação</dt><dd>${esc(a.formacao)}</dd><dt>Certificações</dt><dd>${esc(a.certificacoes||"nenhuma")}</dd><dt>Experiência</dt><dd>${esc(a.experiencia)}</dd><dt>Hora-aula</dt><dd>${esc(a.valor)}</dd></dl></div>
   <p style="margin:12px 0 4px;font-weight:600;font-size:14px">Confira: o rosto da selfie é o mesmo do documento? A data de nascimento bate? O nome é o mesmo do cadastro?</p>
   <label style="display:block;font-size:14px;font-weight:600;margin-top:8px">Motivo (obrigatório para recusar ou pedir correção; vai para o professor)
   <textarea id="mot-${a.id}" placeholder="Ex.: a selfie está desfocada e não dá para ver o documento."></textarea></label>
   <div class="acoes"><button class="btn verde" data-ap="aprovar" data-id="${a.id}">✓ Aprovar</button><button class="btn amarelo" data-ap="corrigir" data-id="${a.id}">Solicitar correção ou novo documento</button><button class="btn vermelho" data-ap="recusar" data-id="${a.id}">Recusar</button></div>
  </div>`; }).join(""):`<div class="box vazio">Nenhum professor aguardando aprovação. 🎉</div>`)
  + (feitos.length?`<div class="box"><h2>Decididos recentemente</h2><div class="tw"><table><tr><th>Professor</th><th>Resultado</th><th>Quando</th><th>Documentos</th></tr>${feitos.map(a=>`<tr><td>${esc(nomeDe(a.id))}</td><td><span class="tag ${a.status==="aprovado"?"t-verde":a.status==="recusado"?"t-vermelho":"t-amarelo"}">${a.status}</span> ${esc(a.motivo||"")}</td><td>${fmtDH(a.decidido)}</td><td>${a.status==="correcao"?"aguardando novo envio":"apagados"}</td></tr>`).join("")}</table></div></div>`:"");
},
denuncias(){
  const ord={grave:0,media:1,leve:2}; const lista=DEN.slice().sort((a,b)=>(a.status==="pendente"?0:1)-(b.status==="pendente"?0:1)||ord[a.gravidade]-ord[b.gravidade]);
  const cor={grave:"t-vermelho",media:"t-amarelo",leve:"t-azul"}, nomeG={grave:"Grave",media:"Média",leve:"Leve"};
  return `<div class="box"><div class="tw"><table><tr><th>Gravidade</th><th>Denunciado</th><th>Quem denunciou</th><th>Motivo</th><th>Quando</th><th>Situação</th></tr>
  ${lista.map(d=>`<tr class="click" data-den="${d.id}"><td><span class="tag ${cor[d.gravidade]}">${nomeG[d.gravidade]}</span></td><td>${esc(nomeDe(d.denunciado))}</td><td>${esc(nomeDe(d.autor))}</td><td>${esc(d.motivo)}</td><td>${fmtDH(d.data)}</td><td><span class="tag ${d.status==="pendente"?"t-amarelo":"t-verde"}">${d.status==="pendente"?"Pendente":"Resolvida: "+esc(d.decisao)}</span></td></tr>`).join("")}
  </table></div></div><div id="detDen"></div>`;
},
contestacoes(){
  return CONT.length?CONT.map(c=>`<div class="box"><div class="filtros" style="justify-content:space-between"><h2 style="margin:0">${esc(nomeDe(c.usuario))}</h2><span class="tag ${c.status==="pendente"?"t-amarelo":"t-verde"}">${c.status==="pendente"?"Aguardando análise":esc(c.status)}</span></div>
   <dl class="dados" style="margin-top:10px"><dt>Penalidade</dt><dd>${esc(c.penalidade)}</dd><dt>Enviada em</dt><dd>${fmtDH(c.data)}</dd><dt>Prazo de resposta</dt><dd>${fmtD(new Date(c.data.getTime()+15*864e5))} (15 dias)</dd></dl>
   <p style="background:var(--bg);border-radius:12px;padding:10px 12px;margin:10px 0">"${esc(c.texto)}"</p>
   ${c.status==="pendente"?`<label style="display:block;font-size:14px;font-weight:600">Justificativa da decisão (obrigatória)<textarea id="jus-${c.id}"></textarea></label>
   <div class="acoes"><button class="btn" data-ct="Penalidade mantida" data-id="${c.id}">Manter penalidade</button><button class="btn amarelo" data-ct="Penalidade alterada" data-id="${c.id}">Alterar penalidade</button><button class="btn verde" data-ct="Penalidade revogada" data-id="${c.id}">Revogar penalidade</button></div>`:`<p><b>Decisão:</b> ${esc(c.decisao)}</p>`}
  </div>`).join(""):`<div class="box vazio">Nenhuma contestação.</div>`;
},
usuarios(){
  return `<div class="box"><div class="filtros">
   <input id="busca" placeholder="Buscar por nome ou e-mail" style="flex:1;min-width:200px">
   <select id="uTipo"><option value="">Professores e alunos</option><option value="professor">Professores</option><option value="aluno">Alunos</option></select>
   <select id="uPais"><option value="">Todos os países</option>${[...new Set(U.map(u=>u.pais))].sort().map(p=>`<option>${esc(p)}</option>`).join("")}</select>
   <select id="uIdi"><option value="">Todos os idiomas</option>${[...new Set(U.map(u=>u.idioma))].sort().map(p=>`<option>${esc(p)}</option>`).join("")}</select>
   <select id="uSit"><option value="">Todas as situações</option>${["ativo","aguardando","pausado","suspenso","banido","recusado"].map(s=>`<option>${s}</option>`).join("")}</select>
  </div><div class="tw" id="uLista" style="margin-top:10px"></div></div><div id="uDet"></div>`;
},
usuarios_depois(){
  const cor={ativo:"t-verde",aguardando:"t-amarelo",pausado:"t-azul",suspenso:"t-vermelho",banido:"t-vermelho",recusado:"t-vermelho"};
  const desenha=()=>{ const q=document.getElementById("busca").value.toLowerCase(), t=document.getElementById("uTipo").value, p=document.getElementById("uPais").value, i=document.getElementById("uIdi").value, s=document.getElementById("uSit").value;
    const l=U.filter(u=>(!q||u.nome.toLowerCase().includes(q)||u.email.includes(q))&&(!t||u.tipo===t)&&(!p||u.pais===p)&&(!i||u.idioma===i)&&(!s||u.situacao===s));
    document.getElementById("uLista").innerHTML=l.length?`<table><tr><th>Nome</th><th>Tipo</th><th>País</th><th>Idioma</th><th>Estrelas</th><th>Situação</th></tr>${l.map(u=>`<tr class="click" data-u="${u.id}"><td>${esc(u.nome)}<br><small style="color:var(--muted)">${esc(u.email)}</small></td><td>${u.tipo}</td><td>${esc(u.pais)}</td><td>${esc(u.idioma)}</td><td>${u.estrelas?"★ "+u.estrelas.toFixed(1):"–"}</td><td><span class="tag ${cor[u.situacao]}">${u.situacao}</span></td></tr>`).join("")}</table>`:`<p class="vazio">Ninguém encontrado com esses filtros.</p>`; };
  ["busca","uTipo","uPais","uIdi","uSit"].forEach(id=>document.getElementById(id).oninput=desenha); desenha();
},
financeiro(){
  return `<div class="box"><div class="filtros">
   <select id="fiPer">${[[7,"Últimos 7 dias"],[30,"Últimos 30 dias"],[60,"Últimos 60 dias"]].map(([v,t])=>`<option value="${v}" ${v===30?"selected":""}>${t}</option>`).join("")}</select>
   <select id="fiMoeda"><option value="">Todas as moedas</option><option>BRL</option><option>USD</option><option>EUR</option></select>
   <select id="fiSt"><option value="">Todas as situações</option><option value="pago">Pagos</option><option value="pendente">Pendentes</option><option value="recusado">Recusados</option></select>
   <button class="btn ghost" id="exporta" type="button">⬇ Exportar relatório (CSV)</button>
  </div><div id="fiRes"></div></div>
  <div class="box"><h2>Reembolsos</h2><div class="tw"><table><tr><th>Pagamento</th><th>Motivo</th><th>Valor</th><th>Data</th><th>Situação</th><th></th></tr>
  ${REEMB.map(r=>`<tr><td>${r.pagamento}</td><td>${esc(r.motivo)}</td><td>${money(r.valor,r.moeda)}</td><td>${fmtD(r.data)}</td><td><span class="tag ${r.status==="realizado"?"t-verde":"t-amarelo"}">${r.status}</span></td><td>${r.status==="solicitado"?`<button class="btn small" data-reemb="${r.id}">Conferir e devolver</button>`:""}</td></tr>`).join("")}
  </table></div><p class="vazio" style="font-size:13px">Devoluções por aluno banido em até 7 dias e por erro técnico são automáticas. Pedidos de arrependimento passam por aqui para você conferir se não houve aula depois.</p></div>`;
},
financeiro_depois(){
  const res=()=>{ const per=+document.getElementById("fiPer").value, m=document.getElementById("fiMoeda").value, st=document.getElementById("fiSt").value;
    const l=PAG.filter(p=>p.data>=dia(per)&&(!m||p.moeda===m)&&(!st||p.status===st)); const pagos=l.filter(p=>p.status==="pago");
    const porMoeda=["BRL","USD","EUR"].map(mo=>{ const x=pagos.filter(p=>p.moeda===mo); return [mo,x.length,x.reduce((s,p)=>s+p.valor,0),x.reduce((s,p)=>s+taxa(p),0)]; });
    const bruto=pagos.reduce((s,p)=>s+p.valor*COT[p.moeda],0), tx=pagos.reduce((s,p)=>s+taxa(p)*COT[p.moeda],0), reemb=REEMB.filter(r=>r.status==="realizado").reduce((s,r)=>s+r.valor*COT[r.moeda],0);
    document.getElementById("fiRes").innerHTML=`<div class="cards" style="margin-top:12px">${kpi(pagos.length,"Matches pagos","verde")}${kpi(l.filter(p=>p.status==="pendente").length,"Pagamentos pendentes","amarelo")}${kpi(l.filter(p=>p.status==="recusado").length,"Pagamentos recusados","vermelho")}${kpi(REEMB.filter(r=>r.status==="solicitado").length,"Reembolsos solicitados","amarelo")}${kpi(REEMB.filter(r=>r.status==="realizado").length,"Reembolsos realizados","azul")}${kpi(money(bruto),"Receita bruta (em R$)","verde")}${kpi(money(tx),"Taxas (estimativa)","azul")}${kpi(money(bruto-tx-reemb),"Receita líquida","verde")}</div>
     <h3 style="margin:16px 0 6px;font-size:17px">Receita por moeda</h3><div class="tw"><table><tr><th>Moeda</th><th>Matches</th><th>Bruto</th><th>Taxas (estimativa)</th><th>Líquido</th></tr>${porMoeda.map(([mo,n,b,t])=>`<tr><td>${mo}</td><td>${n}</td><td>${money(b,mo)}</td><td>${money(t,mo)}</td><td>${money(b-t,mo)}</td></tr>`).join("")}</table></div>
     <h3 style="margin:16px 0 6px;font-size:17px">Histórico de transações</h3><div class="tw" style="max-height:300px;overflow:auto"><table><tr><th>ID</th><th>Data</th><th>Valor</th><th>Meio</th><th>País</th><th>Situação</th></tr>${l.slice().reverse().slice(0,80).map(p=>`<tr><td>${p.id}</td><td>${fmtD(p.data)}</td><td>${money(p.valor,p.moeda)}</td><td>${p.metodo}</td><td>${esc(p.pais)}</td><td><span class="tag ${p.status==="pago"?"t-verde":p.status==="pendente"?"t-amarelo":"t-vermelho"}">${p.status}</span></td></tr>`).join("")}</table></div>
     <p class="vazio" style="font-size:12.5px">As taxas reais vêm do extrato da Stripe; aqui é uma estimativa (Pix 1,19%; cartão 3,99% + valor fixo).</p>`;
    document.getElementById("exporta").onclick=()=>{ const linhas=[["id","data","moeda","valor","meio","pais","idioma","situacao"],...l.map(p=>[p.id,p.data.toISOString().slice(0,10),p.moeda,p.valor.toFixed(2),p.metodo,p.pais,p.idioma,p.status])]; const csv=linhas.map(r=>r.map(celula).join(";")).join("\n"); const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob(["﻿"+csv],{type:"text/csv"})); a.download="relatorio financeiro candeia.csv"; a.click(); audita("Exportação de relatório financeiro","Financeiro",`${l.length} transações`); toast("Relatório exportado."); };
  };
  ["fiPer","fiMoeda","fiSt"].forEach(id=>document.getElementById(id).onchange=res); res();
},
conversa(){
  return `<div class="box"><h2>Como professor e aluno veem a conversa logo depois do match</h2>
  <p style="color:var(--muted);margin-top:0">A mensagem da Candeia aparece antes da primeira mensagem, com destaque, e fica fixa no topo durante toda a conversa. Denunciar e bloquear ficam sempre visíveis, para os dois lados.</p>
  <div style="max-width:520px;border:1px solid var(--line);border-radius:18px;overflow:hidden">
   <div style="background:var(--barro-topo);color:#fff;padding:10px 14px;display:flex;align-items:center;gap:10px"><b style="flex:1">Ananya · Inglês</b>
    <button class="btn ghost" style="color:#fff;border-color:rgba(255,255,255,.4);padding:5px 11px" data-toast="Abriria o formulário de denúncia, com motivo e anexos.">⚑ Denunciar</button>
    <button class="btn ghost" style="color:#fff;border-color:rgba(255,255,255,.4);padding:5px 11px" data-toast="Abriria a confirmação de bloqueio.">⦸ Bloquear</button></div>
   <div style="padding:12px;display:grid;gap:10px;background:var(--bg)">
    <div class="aviso-seg" role="note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
     <div><strong>Ambiente protegido pela Candeia</strong>
     O respeito é obrigatório em todas as interações. A Candeia adota uma política de tolerância zero contra assédio, discriminação, preconceito, ameaças e comportamentos inadequados.<br><br>
     As mensagens desta conversa poderão ser analisadas pela equipe de moderação para fins de segurança e apuração de denúncias. Violações do Código de Conduta poderão resultar na suspensão ou no banimento permanente da plataforma.<br><br>
     Em caso de comportamento inadequado, utilize o botão de denúncia.</div></div>
    <div class="msg b">Hi! Thanks for accepting. When can we start?<small>Beatriz · agora</small></div>
   </div></div></div>`;
},
auditoria(){
  return `<div class="box"><p style="margin-top:0;color:var(--muted)">Registro de todas as ações administrativas: aprovações, recusas, advertências, suspensões, banimentos, consultas a conversas, contestações, reembolsos e exportações. Ninguém consegue apagar esse registro pelo painel.</p>
  <div class="tw"><table><tr><th>Quando</th><th>Ação</th><th>Sobre</th><th>Detalhe</th><th>Quem</th></tr>${AUD.map(a=>`<tr><td>${fmtDH(a.quando)}</td><td>${esc(a.acao)}</td><td>${esc(a.alvo)}</td><td>${esc(a.detalhe)}</td><td>Administração</td></tr>`).join("")}</table></div></div>`;
}
};

/* ===== detalhes e ações ===== */
function detalheDenuncia(id){
  const d=DEN.find(x=>x.id===id); const chave=Object.keys(CHATS).find(k=>k.includes(d.denunciado)&&k.includes(d.autor));
  const ant=PEN.filter(p=>p.usuario===d.denunciado);
  audita("Consulta à conversa",`${nomeDe(d.denunciado)} × ${nomeDe(d.autor)}`,`Apuração da denúncia ${d.id}`);
  document.getElementById("detDen").innerHTML=`<div class="box"><div class="filtros" style="justify-content:space-between"><h2 style="margin:0">${esc(d.motivo)}: ${esc(nomeDe(d.denunciado))}</h2><span class="tag ${d.status==="pendente"?"t-amarelo":"t-verde"}">${d.status}</span></div>
   <div class="dois" style="margin-top:12px"><div>
    <dl class="dados"><dt>Denunciado</dt><dd>${esc(nomeDe(d.denunciado))}</dd><dt>Quem denunciou</dt><dd>${esc(nomeDe(d.autor))}</dd><dt>Data e hora</dt><dd>${fmtDH(d.data)}</dd><dt>Evidências</dt><dd>${d.evid.length?d.evid.map(e=>`<span class="tag t-azul">📎 ${esc(e)}</span>`).join(" "):"nenhuma"}</dd></dl>
    <p style="background:var(--bg);border-radius:12px;padding:10px 12px">${esc(d.desc)}</p>
    <h3 style="font-size:16px;margin:10px 0 6px">Infrações anteriores</h3>${ant.length?`<ul style="margin:0;padding-left:18px">${ant.map(p=>`<li>${fmtD(p.data)}: ${esc(p.tipo)} (${esc(p.motivo)})</li>`).join("")}</ul>`:`<p class="vazio">Nenhuma.</p>`}
   </div><div><h3 style="font-size:16px;margin:0 0 6px">Conversa relacionada</h3><div class="chat">${(CHATS[chave]||[]).map(([q,t,dt,ret])=>`<div class="msg ${q} ${ret?"retida":""}">${esc(t)}<small>${fmtDH(dt)}</small></div>`).join("")||'<p class="vazio">Sem conversa registrada.</p>'}</div>
   <p class="vazio" style="font-size:12.5px">Esta consulta foi registrada na auditoria.</p></div></div>
   ${d.status==="pendente"?`<label style="display:block;font-size:14px;font-weight:600;margin-top:10px">Motivo da decisão (obrigatório; vai para o usuário no aviso)<textarea id="motDen"></textarea></label>
   <div class="acoes"><button class="btn ghost" data-dec="Arquivada" data-id="${d.id}">Arquivar</button><button class="btn amarelo" data-dec="Advertência" data-id="${d.id}">Emitir advertência</button><button class="btn vermelho" data-dec="Suspensão temporária" data-id="${d.id}">Suspender temporariamente</button><button class="btn vermelho" data-dec="Banimento permanente" data-id="${d.id}">Banir permanentemente</button></div>`:`<p><b>Decisão:</b> ${esc(d.decisao)}</p>`}</div>`;
  document.getElementById("detDen").scrollIntoView({behavior:"smooth"});
}
function detalheUsuario(id){
  const u=U.find(x=>x.id===id); const mt=PAG.filter((p,i)=>i%U.length===U.indexOf(u)&&p.status==="pago").length; const dn=DEN.filter(d=>d.denunciado===id||d.autor===id); const pn=PEN.filter(p=>p.usuario===id);
  document.getElementById("uDet").innerHTML=`<div class="box"><h2>${esc(u.nome)}</h2>
   <div class="dois"><dl class="dados"><dt>Tipo</dt><dd>${u.tipo}</dd><dt>E-mail</dt><dd>${esc(u.email)}</dd><dt>País</dt><dd>${esc(u.pais)}</dd><dt>Cadastro</dt><dd>${fmtD(u.desde)}</dd><dt>Situação</dt><dd>${u.situacao}</dd><dt>Estrelas</dt><dd>${u.estrelas?"★ "+u.estrelas.toFixed(1):"sem avaliações"}</dd></dl>
   <dl class="dados"><dt>Matches</dt><dd>${mt}</dd><dt>Denúncias</dt><dd>${dn.map(d=>`${d.denunciado===id?"recebida":"feita"}: ${esc(d.motivo)}`).join("<br>")||"nenhuma"}</dd><dt>Penalidades</dt><dd>${pn.map(p=>`${fmtD(p.data)}: ${esc(p.tipo)}`).join("<br>")||"nenhuma"}</dd></dl></div>
   <label style="display:block;font-size:14px;font-weight:600;margin-top:10px">Motivo (obrigatório para suspender ou banir)<input class="full" id="motU"></label>
   <div class="acoes">${u.situacao==="ativo"?`<button class="btn ghost" data-uac="pausado" data-id="${id}">Pausar</button>`:""}${["pausado","suspenso"].includes(u.situacao)?`<button class="btn verde" data-uac="ativo" data-id="${id}">Reativar</button>`:""}${u.situacao!=="banido"?`<button class="btn vermelho" data-uac="suspenso" data-id="${id}">Suspender</button><button class="btn vermelho" data-uac="banido" data-id="${id}">Banir</button>`:""}</div></div>`;
  document.getElementById("uDet").scrollIntoView({behavior:"smooth"});
}

document.addEventListener("click",ev=>{
  const t=ev.target.closest("button,tr"); if(!t) return;
  if(t.dataset.toast) return toast(t.dataset.toast);
  if(t.dataset.s) return vai(t.dataset.s);
  if(t.id==="abreMenu") return document.getElementById("menu").classList.toggle("aberto");
  if(t.dataset.ap){ const a=APROV.find(x=>x.id===t.dataset.id), mot=document.getElementById("mot-"+a.id).value.trim(), u=U.find(x=>x.id===a.id);
    if(t.dataset.ap!=="aprovar"&&!mot){ document.getElementById("mot-"+a.id).focus(); return toast("Escreva o motivo para o professor."); }
    a.status={aprovar:"aprovado",recusar:"recusado",corrigir:"correcao"}[t.dataset.ap]; a.motivo=mot; a.decidido=new Date();
    u.situacao={aprovado:"ativo",recusado:"recusado",correcao:"aguardando"}[a.status];
    audita({aprovado:"Aprovação de professor",recusado:"Recusa de professor",correcao:"Pedido de correção"}[a.status],u.nome,(mot||"Identidade confirmada")+(a.status==="correcao"?"":" · documentos apagados"));
    toast({aprovado:"Aprovado. Documentos apagados e professor avisado por e-mail.",recusado:"Recusado. Documentos apagados e motivo enviado.",correcao:"Pedido de correção enviado ao professor."}[a.status]); return vai("aprovacoes"); }
  if(t.dataset.den) return detalheDenuncia(t.dataset.den);
  if(t.dataset.dec){ const d=DEN.find(x=>x.id===t.dataset.id), mot=document.getElementById("motDen").value.trim();
    if(!mot){ document.getElementById("motDen").focus(); return toast("Escreva o motivo da decisão."); }
    d.status="resolvida"; d.decisao=t.dataset.dec; const u=U.find(x=>x.id===d.denunciado);
    if(t.dataset.dec==="Suspensão temporária") u.situacao="suspenso"; if(t.dataset.dec==="Banimento permanente") u.situacao="banido";
    if(t.dataset.dec!=="Arquivada") PEN.push({usuario:u.id,tipo:t.dataset.dec,motivo:mot,data:new Date()});
    audita(t.dataset.dec,u.nome,`Denúncia ${d.id}: ${mot}`); toast(`${t.dataset.dec} registrada. ${t.dataset.dec!=="Arquivada"?"Usuário avisado por e-mail, com prazo de 15 dias para contestar.":""}`); return vai("denuncias"); }
  if(t.dataset.ct){ const c=CONT.find(x=>x.id===t.dataset.id), j=document.getElementById("jus-"+c.id).value.trim();
    if(!j){ document.getElementById("jus-"+c.id).focus(); return toast("Escreva a justificativa."); }
    c.status=t.dataset.ct; c.decisao=t.dataset.ct+": "+j; if(t.dataset.ct==="Penalidade revogada"){ const u=U.find(x=>x.id===c.usuario); u.situacao="ativo"; }
    audita("Decisão de contestação",nomeDe(c.usuario),c.decisao); toast("Decisão registrada e enviada ao usuário."); return vai("contestacoes"); }
  if(t.dataset.u) return detalheUsuario(t.dataset.u);
  if(t.dataset.uac){ const u=U.find(x=>x.id===t.dataset.id), mot=document.getElementById("motU").value.trim();
    if(["suspenso","banido"].includes(t.dataset.uac)&&!mot){ document.getElementById("motU").focus(); return toast("Escreva o motivo."); }
    u.situacao=t.dataset.uac; if(["suspenso","banido"].includes(u.situacao)) PEN.push({usuario:u.id,tipo:u.situacao==="banido"?"Banimento permanente":"Suspensão",motivo:mot,data:new Date()});
    audita({pausado:"Conta pausada",ativo:"Conta reativada",suspenso:"Suspensão",banido:"Banimento permanente"}[u.situacao],u.nome,mot||"—"); toast("Situação atualizada."); vai("usuarios"); return; }
  if(t.dataset.reemb){ const r=REEMB.find(x=>x.id===t.dataset.reemb); r.status="realizado"; audita("Reembolso realizado",r.pagamento,r.motivo); toast("Devolução feita pela Stripe."); return vai("financeiro"); }
});
/* ===== apoios voluntários (gorjetas) ===== */
// Na versão real: GET /api/admin/apoios?de=&ate=&professor=&pais=&moeda=
const COMISSAO_APOIO=15;
const APOIOS=[]; (function(){ let s=11; const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const profs=U.filter(u=>u.tipo==="professor"&&["ativo","pausado","suspenso"].includes(u.situacao));
  const alunos=[...U.filter(u=>u.tipo==="aluno"&&u.situacao!=="banido"),{id:"x1",nome:"Hiro Tanaka",pais:"Japão"},{id:"x2",nome:"Laura Gómez",pais:"Argentina"},{id:"x3",nome:"Tom Becker",pais:"Alemanha"},{id:"x4",nome:"Marta Silva",pais:"Portugal"}];
  const moedaDe=p=>p.valor.startsWith("R$")?"BRL":p.valor.startsWith("€")?"EUR":"USD";
  for(let i=0;i<140;i++){ const p=profs[Math.floor(r()*profs.length)], a=alunos[Math.floor(r()*alunos.length)], m=moedaDe(p);
    const bruto=m==="BRL"?[5,10,10,20,20,30,50][Math.floor(r()*7)]:[1,2,3,5,5,10,15][Math.floor(r()*7)];
    const c=Math.round(bruto*100), com=Math.round(c*COMISSAO_APOIO/100), d=dia(Math.floor(Math.pow(r(),1.4)*180)), idade=(hoje-d)/864e5;
    APOIOS.push({id:"ap"+i,pi:"pi_3Q"+(100000+i*37).toString(36).toUpperCase(),data:d,professor:p.id,aluno:a.nome,pais:a.pais,moeda:m,bruto:c/100,comissao:com/100,liquido:(c-com)/100,
      status:i%41===7?"reembolsado":"confirmado",repasse:i%41===7?"estornado":idade>30?"repassado":idade>7?"disponivel":"pendente"}); }
  APOIOS.sort((a,b)=>b.data-a.data); })();
let FA={periodo:"90",professor:"",pais:"",moeda:""};
function apoiosFiltrados(){ const ini=FA.periodo==="tudo"?new Date(2000,0,1):dia(+FA.periodo);
  return APOIOS.filter(a=>a.data>=ini&&(!FA.professor||a.professor===FA.professor)&&(!FA.pais||a.pais===FA.pais)&&(!FA.moeda||a.moeda===FA.moeda)); }
TELAS.apoios=function(){
  const profs=[...new Set(APOIOS.map(a=>a.professor))], paises=[...new Set(APOIOS.map(a=>a.pais))].sort();
  return `<div class="box" style="margin-top:0"><div class="filtros">
    <select id="faPer" aria-label="Período">${[["7","7 dias"],["30","30 dias"],["90","90 dias"],["180","6 meses"],["tudo","Tudo"]].map(([k,n])=>`<option value="${k}" ${FA.periodo===k?"selected":""}>${n}</option>`).join("")}</select>
    <select id="faProf" aria-label="Professor"><option value="">Todos os professores</option>${profs.map(id=>`<option value="${id}" ${FA.professor===id?"selected":""}>${esc(nomeDe(id))}</option>`).join("")}</select>
    <select id="faPais" aria-label="País do aluno"><option value="">Todos os países</option>${paises.map(p=>`<option ${FA.pais===p?"selected":""}>${esc(p)}</option>`).join("")}</select>
    <select id="faMoeda" aria-label="Moeda"><option value="">Todas as moedas</option>${["BRL","USD","EUR"].map(m=>`<option ${FA.moeda===m?"selected":""}>${m}</option>`).join("")}</select>
    <button class="btn ghost" type="button" id="faCsv">Baixar CSV</button></div></div>
  <div id="faRes"></div>`;
};
TELAS.apoios_depois=function(){
  const l=apoiosFiltrados(), ok=l.filter(a=>a.status==="confirmado"), emR=(a,k)=>a[k]*COT[a.moeda];
  const tot=k=>ok.reduce((s,a)=>s+emR(a,k),0);
  const porMoeda=["BRL","USD","EUR"].map(m=>{ const x=ok.filter(a=>a.moeda===m); return [m,x.length,x.reduce((s,a)=>s+a.bruto,0),x.reduce((s,a)=>s+a.comissao,0),x.reduce((s,a)=>s+a.liquido,0)]; }).filter(r=>r[1]);
  const meses=[]; { const ini=FA.periodo==="tudo"?new Date(Math.min(...APOIOS.map(a=>+a.data))):dia(+FA.periodo); const d=new Date(ini.getFullYear(),ini.getMonth(),1); while(d<=hoje){ meses.push(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")); d.setMonth(d.getMonth()+1); } }
  const k=a=>a.data.getFullYear()+"-"+String(a.data.getMonth()+1).padStart(2,"0");
  const vol=meses.map(m=>ok.filter(a=>k(a)===m).reduce((s,a)=>s+emR(a,"bruto"),0)), com=meses.map(m=>ok.filter(a=>k(a)===m).reduce((s,a)=>s+emR(a,"comissao"),0));
  const W=640,H=220,P=34,mx=Math.max(1,...vol),x=i=>P+(meses.length===1?(W-2*P)/2:i*(W-2*P)/(meses.length-1)),y=v=>H-P-v/mx*(H-2*P);
  const rot=m=>new Date(+m.slice(0,4),+m.slice(5)-1,1).toLocaleDateString("pt-BR",{month:"short",year:"2-digit"});
  const graf=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Volume de apoios e comissão por mês"><line x1="${P}" y1="${H-P}" x2="${W-P}" y2="${H-P}" stroke="var(--line)"/>
    ${vol.map((v,i)=>`<rect x="${x(i)-9}" y="${y(v)}" width="12" height="${H-P-y(v)}" rx="3" fill="var(--ocre)" opacity=".85"><title>${rot(meses[i])}: ${money(v)} movimentados</title></rect><rect x="${x(i)+4}" y="${y(com[i])}" width="12" height="${H-P-y(com[i])}" rx="3" fill="var(--barro)"><title>${rot(meses[i])}: ${money(com[i])} de comissão</title></rect><text x="${x(i)+3}" y="${H-10}" font-size="12" text-anchor="middle" fill="var(--muted)">${rot(meses[i])}</text>`).join("")}</svg>`;
  const rep={pendente:'<span class="tag t-amarelo">em liberação</span>',disponivel:'<span class="tag t-azul">disponível</span>',repassado:'<span class="tag t-verde">repassado</span>',estornado:'<span class="tag t-vermelho">devolvido</span>'};
  document.getElementById("faRes").innerHTML=`<div class="cards" style="margin-top:16px">
      ${kpi(ok.length,"Apoios realizados","azul")}${kpi(money(tot("bruto")),"Volume movimentado (em R$)","azul")}
      ${kpi(money(tot("comissao")),`Receita da Candeia (${COMISSAO_APOIO}%)`,"verde")}${kpi(money(tot("liquido")),"Destinado aos professores","ocre")}
      ${kpi(l.filter(a=>a.status==="reembolsado").length,"Devolvidos","vermelho")}</div>
    <div class="dois"><div class="box"><h2>Por mês</h2><div class="grafico">${graf}</div><div class="legenda"><span style="--c:var(--ocre)">Volume movimentado</span><span style="--c:var(--barro)">Comissão da Candeia</span></div></div>
      <div class="box"><h2>Por moeda</h2><div class="tw"><table><tr><th>Moeda</th><th>Apoios</th><th>Volume</th><th>Candeia (15%)</th><th>Professores (85%)</th></tr>
      ${porMoeda.map(([m,n,b,c,li])=>`<tr><td>${m}</td><td>${n}</td><td>${money(b,m)}</td><td>${money(c,m)}</td><td>${money(li,m)}</td></tr>`).join("")||`<tr><td colspan="5" class="vazio">Nada no filtro.</td></tr>`}</table></div>
      <p class="vazio" style="font-size:13px">Valores em R$ convertidos pela cotação de exemplo. As taxas da Stripe saem da parte da Candeia.</p></div></div>
    <div class="box"><h2>Histórico de transações</h2><div class="tw"><table><tr><th>Data</th><th>Aluno</th><th>País</th><th>Professor</th><th>Bruto</th><th>Candeia</th><th>Professor</th><th>Repasse</th><th>Código Stripe</th></tr>
    ${l.slice(0,300).map(a=>`<tr><td>${fmtDH(a.data)}</td><td>${esc(a.aluno)}</td><td>${esc(a.pais)}</td><td>${esc(nomeDe(a.professor))}</td><td>${money(a.bruto,a.moeda)}</td><td>${money(a.comissao,a.moeda)}</td><td>${a.status==="confirmado"?money(a.liquido,a.moeda):`<s>${money(a.liquido,a.moeda)}</s>`}</td><td>${rep[a.repasse]}</td><td><code style="font-size:12px">${a.pi}</code></td></tr>`).join("")||`<tr><td colspan="9" class="vazio">Nenhum apoio no filtro.</td></tr>`}</table></div></div>`;
};
document.addEventListener("change",ev=>{ const m={faPer:"periodo",faProf:"professor",faPais:"pais",faMoeda:"moeda"}[ev.target.id]; if(m){ FA[m]=ev.target.value; TELAS.apoios_depois(); } });
document.addEventListener("click",ev=>{ if(ev.target.id!=="faCsv") return;
  const linhas=[["data","aluno","pais_aluno","professor","moeda","bruto","comissao_candeia","liquido_professor","situacao","repasse","codigo_stripe"],...apoiosFiltrados().map(a=>[a.data.toISOString(),a.aluno,a.pais,nomeDe(a.professor),a.moeda,a.bruto.toFixed(2).replace(".",","),a.comissao.toFixed(2).replace(".",","),a.liquido.toFixed(2).replace(".",","),a.status,a.repasse,a.pi])];
  const csv="\uFEFF"+linhas.map(r=>r.map(celula).join(";")).join("\n");
  const el=document.createElement("a"); el.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})); el.download="apoios candeia.csv"; el.click(); });

vai(SECOES.some(x=>x[0]===location.hash.slice(1))?location.hash.slice(1):"inicio");
