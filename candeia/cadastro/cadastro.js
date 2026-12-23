const VERSAO_DOCS = "2026-12-10";
const ETAPAS = ["Pessoais","Profissionais","Valores","Identidade","Termos","Prévia","Status"];
const IDIOMAS = ["Inglês","Espanhol","Francês","Italiano","Alemão","Português","Mandarim","Japonês","Coreano","Árabe","Russo","Hindi","Holandês","Libras"];
const NIVEIS = ["Iniciante (A1-A2)","Intermediário (B1-B2)","Avançado (C1-C2)","Conversação","Preparatório para exames"];
const FERRAMENTAS = ["Google Meet","Zoom","Microsoft Teams","Skype","WhatsApp (vídeo)","Discord"];
const DIAS = ["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"];
const TURNOS = [["manha","Manhã"],["tarde","Tarde"],["noite","Noite"]];
const PAISES = "AR AU AT BE BO BR CA CL CN CO CR CU DK EC EG ES US FR DE GH GR GT HT HN IN ID IE IL IT JP MX MZ NL NG NZ NO PA PY PE PL PT GB DO RU SN ZA KR SE CH TR UA UY VE VN AO CV GW ST TL".split(" ");
const nomePais = new Intl.DisplayNames(["pt-BR"],{type:"region"});
const LISTA_PAISES = PAISES.map(c=>[c,nomePais.of(c)]).sort((a,b)=>a[1].localeCompare(b[1],"pt-BR"));
const FUSOS = ["America/Sao_Paulo","America/Manaus","America/Rio_Branco","America/Noronha","America/Argentina/Buenos_Aires","America/Santiago","America/Bogota","America/Lima","America/Mexico_City","America/New_York","America/Chicago","America/Los_Angeles","Europe/Lisbon","Europe/London","Europe/Madrid","Europe/Paris","Europe/Berlin","Europe/Rome","Africa/Luanda","Africa/Maputo","Asia/Kolkata","Asia/Tokyo","Australia/Sydney"];
const SIMB = {BRL:"R$",USD:"US$",EUR:"€"};
// Candeia Premium: mensalidade por moeda do cadastro, matches incluídos e taxa avulsa.
const PREMIUM = {BRL:49.90, USD:12.99, EUR:12.99}, MATCH = {BRL:2.99, USD:0.99, EUR:0.99}, INCLUIDOS = 20;
// Cotação de exemplo; troca pela do dia quando a busca funciona.
let COT = {USD:5.40, EUR:6.00, fonte:"exemplo", data:""};

const vazio = () => ({etapa:0,maxEtapa:0,nome:"",nascimento:"",nacionalidade:"",residencia:"",email:"",foto:"",
  nativo:"",ensina:[],fala:[],formacao:"",certificacoes:"",experiencia:"",descricao:"",apresentacao:"",metodologia:"",niveis:[],ferramentas:[],
  valor:"",moeda:"BRL",disp:{},fuso:Intl.DateTimeFormat().resolvedOptions().timeZone||"America/Sao_Paulo",experimental:false,
  identidade:"pendente",docEnviado:false,selfieEnviada:false,consBio:false,aceites:{idade:false,termos:false,privacidade:false,conduta:false,comissao:false,publicidade:false},aceiteEm:"",versaoDocs:"",
  status:"incompleto",premium:false,premiumAte:"",premiumCancelado:false,matchesMes:0});
const DEMO = new URLSearchParams(location.search).has("demo");
// Tirar o aviso de protótipo só quando o envio real estiver funcionando.
document.getElementById(DEMO?"demoAviso":"protoAviso").hidden=false;
document.getElementById("demoRecomeca").addEventListener("click",()=>{ try{ localStorage.removeItem("candeia-cadastro-demo2"); }catch(e){} });
const CHAVE = DEMO ? "candeia-cadastro-demo2" : "candeia-cadastro";
const exemplo = () => Object.assign(vazio(), {maxEtapa:6,nome:"Ananya Sharma",nascimento:"1994-05-12",nacionalidade:"IN",residencia:"IN",email:"ananya@exemplo.com",
  nativo:"Hindi",ensina:["Inglês"],fala:["Hindi"],formacao:"Mestrado em Literatura Inglesa, Universidade de Delhi",certificacoes:"CELTA",experiencia:"6 a 10 anos",
  apresentacao:"Cresci em Jaipur ouvindo rádio em inglês com o meu avô e virei professora meio sem perceber. Adoro cozinhar, fotografar mercados de rua e conversar sobre séries. Acho que ninguém aprende idioma com medo de errar.",
  descricao:"Professora de inglês há 8 anos, com foco em conversação para adultos que travam na hora de falar.",metodologia:"Aulas de conversação com temas do dia a dia, correção na hora e material próprio enviado depois de cada aula.",
  niveis:["Intermediário (B1-B2)","Conversação"],ferramentas:["Google Meet","Zoom"],valor:"9",moeda:"USD",disp:{"0-noite":true,"2-noite":true,"4-tarde":true},experimental:true});
let D;
try{ D = Object.assign(DEMO ? exemplo() : vazio(), JSON.parse(localStorage.getItem(CHAVE)||"{}")); }catch(e){ D = DEMO ? exemplo() : vazio(); }
if(DEMO) D.maxEtapa = 6;
// O rascunho vem do navegador: só aceita foto que seja mesmo imagem em base64.
if(!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(D.foto||"")) D.foto = "";
const $ = s => document.querySelector(s);
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = (v,m) => SIMB[m]+" "+Number(v).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
const emReais = (v,m) => m==="BRL" ? v : v*COT[m];
function idade(n){ if(!n) return null; const d=new Date(n+"T00:00"), h=new Date(); let i=h.getFullYear()-d.getFullYear(); if(h<new Date(h.getFullYear(),d.getMonth(),d.getDate())) i--; return i; }

function salvar(){
  try{ localStorage.setItem(CHAVE, JSON.stringify(D)); $("#salvo").textContent = "Rascunho salvo às "+new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); }
  catch(e){ $("#salvo").textContent = "Não foi possível salvar o rascunho (a foto pode ser grande demais)."; }
}

async function buscaCotacao(){
  try{
    // Frankfurter: cotações oficiais do Banco Central Europeu, base em euro.
    const r = await fetch("https://api.frankfurter.dev/v1/latest?symbols=BRL,USD"); const j = await r.json();
    if(j.rates?.BRL && j.rates?.USD){ COT = {EUR:j.rates.BRL, USD:j.rates.BRL/j.rates.USD, fonte:"Banco Central Europeu", data:new Date(j.date+"T12:00").toLocaleDateString("pt-BR")}; if(D.etapa===2) regua(); }
  }catch(e){}
}

/* ---------- etapas ---------- */
const chipsHTML = (campo, opcoes) => `<div class="chips" data-campo="${campo}">${opcoes.map(o=>`<button type="button" class="chip" aria-pressed="${D[campo].includes(o)}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`;
const opts = (lista, sel, vazioTxt="Selecione") => `<option value="">${vazioTxt}</option>`+lista.map(([v,t])=>`<option value="${esc(v)}" ${v===sel?"selected":""}>${esc(t)}</option>`).join("");

const TELAS = [
() => `<h2>Informações pessoais</h2><p class="sub">Comece pelo básico. Só aparecem para os alunos o seu nome, a sua idade, a nacionalidade e a foto.</p>
<div class="grid">
  <label class="f full">Nome completo<input type="text" name="nome" value="${esc(D.nome)}" autocomplete="name" required></label>
  <label class="f">Data de nascimento<input type="date" name="nascimento" value="${esc(D.nascimento)}" required><span class="dica">É preciso ter 18 anos ou mais.</span></label>
  <label class="f">E-mail<input type="email" name="email" value="${esc(D.email)}" autocomplete="email" required></label>
  <label class="f">Nacionalidade<select name="nacionalidade" required>${opts(LISTA_PAISES,D.nacionalidade)}</select></label>
  <label class="f">País de residência<select name="residencia" required>${opts(LISTA_PAISES,D.residencia)}</select></label>
  <div class="f full"><span style="font-weight:600;font-size:14.5px">Foto de perfil</span>
    <div class="fotobox">
      <div class="fotoprev" id="fotoprev">${D.foto?`<img src="${D.foto}" alt="Sua foto">`:"Sem foto"}</div>
      <div style="flex:1;min-width:220px">
        <input type="file" id="foto" accept="image/jpeg,image/png,image/webp">
        <p class="dica">A foto precisa mostrar claramente o seu rosto, de frente e com boa luz. Não são aceitos logotipos, personagens, desenhos ou fotos de outras pessoas.</p>
      </div>
    </div>
  </div>
</div>`,

() => `<h2>Informações profissionais</h2><p class="sub">Conte o que você ensina e como. É isso que faz o aluno escolher você.</p><p class="aviso-redes" role="note"><b>Atenção:</b> é proibido colocar redes sociais, @, links, telefone ou e-mail no perfil. O contato só é liberado depois do match. Perfis que desrespeitarem a regra podem ser banidos.</p>
<div class="grid">
  <label class="f">Idioma nativo<select name="nativo" required>${opts(IDIOMAS.map(i=>[i,i]),D.nativo)}</select></label>
  <label class="f">Tempo de experiência<select name="experiencia" required>${opts([["menos de 1 ano","Menos de 1 ano"],["1 a 2 anos","1 a 2 anos"],["3 a 5 anos","3 a 5 anos"],["6 a 10 anos","6 a 10 anos"],["mais de 10 anos","Mais de 10 anos"]],D.experiencia)}</select></label>
  <fieldset class="full"><legend>Idiomas que ensina <span class="dica">(escolha um ou mais)</span></legend>${chipsHTML("ensina",IDIOMAS)}</fieldset>
  <fieldset class="full"><legend>Outros idiomas que fala</legend>${chipsHTML("fala",IDIOMAS)}</fieldset>
  <label class="f full">Formação acadêmica<input type="text" name="formacao" value="${esc(D.formacao)}" placeholder="Ex.: Licenciatura em Letras (Inglês), Universidade X" required></label>
  <label class="f full">Certificações <span class="dica">(opcional)</span><input type="text" name="certificacoes" value="${esc(D.certificacoes)}" placeholder="Ex.: CELTA, TOEFL, DELE, DELF"></label>
  <label class="f full">Apresentação pessoal<textarea name="apresentacao" maxlength="400" required placeholder="Ex.: Sou professora de inglês, viajante apaixonada por diferentes culturas e já morei em três países. Acredito que aprender um idioma é também descobrir novas formas de enxergar o mundo.">${esc(D.apresentacao)}</textarea><span class="dica">É o destaque do seu cartão na vitrine. Vá além da formação: conte quem você é, o que você faz, do que gosta, histórias que viveu e a sua relação com o idioma. Escreva em primeira pessoa. Até 400 caracteres.</span></label>
  <label class="f full">Breve descrição profissional<textarea name="descricao" maxlength="300" required placeholder="Em poucas linhas: quem é você como professor?">${esc(D.descricao)}</textarea><span class="dica">Aparece no seu cartão. Até 300 caracteres.</span></label>
  <label class="f full">Metodologia de ensino<textarea name="metodologia" maxlength="800" required placeholder="Como são as suas aulas? Conversação, material próprio, foco em gramática...">${esc(D.metodologia)}</textarea></label>
  <fieldset class="full"><legend>Níveis que atende</legend>${chipsHTML("niveis",NIVEIS)}</fieldset>
  <fieldset class="full"><legend>Ferramentas que usa nas aulas</legend>${chipsHTML("ferramentas",FERRAMENTAS)}</fieldset>
</div>`,

() => `<h2>Valores e disponibilidade</h2><p class="sub">Você define o seu preço. A régua é só uma referência.</p>
<div class="grid">
  <label class="f">Valor da hora-aula<input type="number" name="valor" min="1" step="0.01" inputmode="decimal" value="${esc(D.valor)}" required></label>
  <label class="f">Moeda de cobrança<select name="moeda">${opts([["BRL","Real (R$)"],["USD","Dólar (US$)"],["EUR","Euro (€)"]],D.moeda,"")}</select></label>
  <div class="full" id="regua"></div>
  <fieldset class="full"><legend>Dias e horários disponíveis</legend>
    <div class="tabwrap"><table class="disp"><thead><tr><th></th>${DIAS.map(d=>`<th>${d}</th>`).join("")}</tr></thead><tbody>
    ${TURNOS.map(([k,t])=>`<tr><th scope="row">${t}</th>${DIAS.map((d,i)=>{const id=i+"-"+k;return `<td><button type="button" class="slot" data-id="${id}" aria-pressed="${!!D.disp[id]}" aria-label="${d}, ${t}">${D.disp[id]?"✓":""}</button></td>`;}).join("")}</tr>`).join("")}
    </tbody></table></div>
    <p class="dica">Manhã: 6h às 12h · Tarde: 12h às 18h · Noite: 18h às 23h, no seu fuso horário.</p>
  </fieldset>
  <label class="f">Fuso horário<select name="fuso">${opts(FUSOS.map(f=>[f,f.replace(/_/g," ")]),D.fuso,"")}</select></label>
  <label class="check" style="border:0;align-self:end"><input type="checkbox" name="experimental" ${D.experimental?"checked":""}> Ofereço uma aula experimental gratuita</label>
</div>`,

() => `<h2>Confirmação de identidade</h2><p class="sub">Obrigatória para todos os professores. Nenhum perfil é publicado sem ela.</p>
<ol class="passosv">
  <li><span><strong>Documento oficial com foto.</strong> RG, CNH, passaporte ou documento de identidade do seu país, com a data de nascimento visível.</span></li>
  <li><span><strong>Selfie segurando o documento.</strong> Seu rosto e o documento precisam aparecer juntos e nítidos.</span></li>
</ol>
<div class="grid" style="margin-top:16px">
  <div class="f"><span style="font-weight:600;font-size:14.5px">Foto do documento</span>
    <div class="fotobox"><div class="fotoprev" id="docprev" style="width:150px;height:100px;border-radius:12px">${D.docEnviado?"✓ Enviado":"Sem arquivo"}</div></div>
    <input type="file" id="doc" accept="image/jpeg,image/png,image/webp" ${D.identidade!=="pendente"?"disabled":""}></div>
  <div class="f"><span style="font-weight:600;font-size:14.5px">Selfie com o documento</span>
    <div class="fotobox"><div class="fotoprev" id="selfieprev" style="width:100px;height:115px">${D.selfieEnviada?"✓ Enviada":"Sem arquivo"}</div></div>
    <input type="file" id="selfie" accept="image/jpeg,image/png,image/webp" capture="user" ${D.identidade!=="pendente"?"disabled":""}></div>
</div>
${D.identidade==="enviado"?`<div class="nota" style="margin-top:16px;border-color:var(--barro)"><strong>Documentos recebidos.</strong> A equipe da Candeia confirma sua identidade em até 2 dias úteis. Você recebe um aviso por e-mail assim que a análise terminar.</div>`:`<div class="nota" style="margin-top:16px">Depois do envio, a equipe da Candeia confirma sua identidade <strong>em até 2 dias úteis</strong>. Seus documentos ficam guardados em área protegida, só são vistos para a conferência e são <strong>apagados assim que a análise termina</strong>. Eles nunca aparecem no perfil.</div>`}
<p style="margin:16px 0 6px">Depois da aprovação, seu perfil ganha o selo <span class="selo">✓ Identidade verificada</span></p>
<p class="dica">O selo confirma que você é quem diz ser. Ele não é uma certificação das suas qualificações acadêmicas.</p>
<label class="check" style="border:0"><input type="checkbox" name="consBio" ${D.consBio?"checked":""} ${D.identidade!=="pendente"?"disabled":""}> Autorizo a Candeia a usar a foto do meu documento e a minha selfie exclusivamente para confirmar a minha identidade. Sei que esses arquivos são apagados assim que a análise termina.</label>
<button class="btn" type="button" id="enviarDocs" style="margin-top:12px" ${D.identidade!=="pendente"?"disabled":""}>${D.identidade==="pendente"?"Enviar documentos":"Documentos enviados"}</button>`,

() => `<h2>Termos e autorizações</h2><p class="sub">Leia os documentos antes de marcar. <a href="/candeia/termos/" target="_blank" rel="noopener">Abrir Termos, Código de Conduta e Política de Privacidade</a></p>
<label class="check"><input type="checkbox" name="a-idade" ${D.aceites.idade?"checked":""}> Declaro ter 18 anos ou mais.</label>
<label class="check"><input type="checkbox" name="a-termos" ${D.aceites.termos?"checked":""}> Li e concordo com os <a href="/candeia/termos/#termos" target="_blank" rel="noopener">Termos de Uso</a> da Candeia.</label>
<label class="check"><input type="checkbox" name="a-privacidade" ${D.aceites.privacidade?"checked":""}> Declaro estar ciente da <a href="/candeia/termos/#privacidade" target="_blank" rel="noopener">Política de Privacidade</a> da Candeia.</label>
<label class="check"><input type="checkbox" name="a-conduta" ${D.aceites.conduta?"checked":""}> Li e concordo com o <a href="/candeia/termos/#conduta" target="_blank" rel="noopener">Código de Conduta</a> da Candeia e estou ciente de que infrações graves poderão resultar na exclusão definitiva da minha conta.</label>
<label class="check"><input type="checkbox" name="a-comissao" ${D.aceites.comissao?"checked":""}> Li e concordo com as regras dos <a href="/candeia/termos/#apoios" target="_blank" rel="noopener">apoios voluntários (gorjetas)</a>: dos apoios que eu receber dos alunos, <strong>15% ficam com a Candeia</strong> como comissão e 85% vão para a minha conta.</label>
<p style="margin:22px 0 4px;font-weight:600">Opcional</p>
<label class="check" style="border:1px dashed var(--line);border-radius:12px;padding:12px"><input type="checkbox" name="a-publicidade" ${D.aceites.publicidade?"checked":""}> Autorizo a utilização da minha imagem e das informações públicas do meu perfil em materiais publicitários, campanhas e redes sociais da Candeia e da Nuriteca. Estou ciente de que posso revogar essa autorização a qualquer momento.</label>
<p class="dica">Não autorizar a publicidade não impede o seu cadastro.</p>
${D.aceiteEm?`<p class="dica">Aceite registrado em ${new Date(D.aceiteEm).toLocaleString("pt-BR")} · versão dos documentos: ${D.versaoDocs}</p>`:""}`,

() => { const id=idade(D.nascimento), v=Number(D.valor)||0, br=emReais(v,D.moeda);
  const tres = ["BRL","USD","EUR"].map(m=>fmt(m==="BRL"?br:br/COT[m],m));
  const linha=(rot,val,et)=>`<dt>${rot}</dt><dd>${val||"<em>não preenchido</em>"} <button class="ed" type="button" data-ir="${et}">editar</button></dd>`;
  return `<h2>Prévia do seu perfil</h2><p class="sub">É assim que os alunos vão ver o seu cartão. Revise tudo antes de enviar.</p>
<div class="previa">
  <article class="card${D.premium?" premium":""}">
    <div class="photo">${D.premium?`<span class="tagp">PREMIUM</span>`:""}<span class="beam b1"></span><span class="beam"></span><span class="beam b3"></span><span class="floor"></span>
      <span class="portrait">${D.foto?`<img src="${D.foto}" alt="Foto de ${esc(D.nome)}">`:esc((D.nome||"?")[0])}</span></div>
    <div class="body">
      <h3>${esc((D.nome||"Seu nome").split(" ")[0])}</h3>
      <div class="meta">${/^[A-Z]{2}$/.test(D.nacionalidade)?`<img src="/candeia/bandeiras/${D.nacionalidade.toLowerCase()}.svg" alt="" width="20" height="14" style="vertical-align:-2px;border-radius:2px;margin-right:5px">`:""}${esc(D.nacionalidade?nomePais.of(D.nacionalidade):"Nacionalidade")} · <span class="selo" style="font-size:12px;padding:2px 8px">${D.identidade==="aprovado"?"✓ Identidade verificada":"Verificação pendente"}</span></div>
      <div class="tags">${(D.ensina.length?D.ensina:["Idiomas"]).map(i=>`<span class="tag">${esc(i)}</span>`).join("")}</div>
      <p style="margin:0;font-size:15.5px;font-family:var(--display,Georgia,serif);font-style:italic;padding-left:12px;border-left:3px solid #D9A441">“${esc(D.apresentacao||"Sua apresentação pessoal aparece aqui.")}”</p>
      ${D.experimental?`<span class="tag" style="justify-self:start">Primeira aula grátis</span>`:""}
      <div class="price"><b>${tres[0]}</b><span>${tres[1]} · ${tres[2]} por hora</span></div>
    </div>
  </article>
  <div class="resumo"><dl>
    ${linha("Nome",esc(D.nome),0)}${linha("Idade",id?id+" anos":"",0)}${linha("Residência",D.residencia?esc(nomePais.of(D.residencia)):"",0)}
    ${linha("Idioma nativo",esc(D.nativo),1)}${linha("Também fala",esc(D.fala.join(", ")),1)}${linha("Formação",esc(D.formacao),1)}
    ${linha("Apresentação",esc(D.apresentacao),1)}${linha("Certificações",esc(D.certificacoes),1)}${linha("Experiência",esc(D.experiencia),1)}${linha("Níveis",esc(D.niveis.join(", ")),1)}
    ${linha("Ferramentas",esc(D.ferramentas.join(", ")),1)}${linha("Valor",v?fmt(v,D.moeda)+" por hora":"",2)}
    ${linha("Disponibilidade",Object.keys(D.disp).filter(k=>D.disp[k]).length+" turnos por semana",2)}${linha("Fuso",esc(D.fuso),2)}
  </dl>
  <p class="dica" style="margin-top:12px">Valores em outras moedas são aproximados, pela cotação ${COT.fonte==="exemplo"?"de exemplo":"do "+COT.fonte+" de "+COT.data}.</p></div>
</div>`; },

() => { const ordem=["incompleto","identidade","analise","aprovado","ativo"], extra=["pausado","suspenso"];
  const nomes={incompleto:"Cadastro incompleto",identidade:"Aguardando verificação de identidade",analise:"Em análise",aprovado:"Perfil aprovado",ativo:"Perfil ativo",pausado:"Perfil pausado",suspenso:"Perfil suspenso"};
  const desc={incompleto:"Faltam informações para enviar.",identidade:"Documentos recebidos. A confirmação sai em até 2 dias úteis.",analise:"A equipe da Candeia está revisando seu perfil.",aprovado:"Tudo certo. Seu perfil já pode ir para a vitrine.",ativo:"Seu perfil está aparecendo para os alunos.",pausado:"Seu perfil está escondido da vitrine. Você pode reativar quando quiser.",suspenso:"Seu perfil foi suspenso. Veja o e-mail com o motivo e como contestar."};
  const pos=ordem.indexOf(D.status);
  return `<h2>Situação do seu cadastro</h2><p class="sub">Acompanhe aqui cada etapa até o seu perfil aparecer na vitrine.</p>
<ul class="status">${ordem.map((s,i)=>`<li class="${s===D.status?"atual":(pos>i?"feito":"")}"><i></i><span>${nomes[s]}${s===D.status?`<br><span class="dica" style="font-weight:400">${desc[s]}</span>`:""}</span></li>`).join("")}
${extra.map(s=>`<li class="${s===D.status?"atual":""}"><i></i><span>${nomes[s]}${s===D.status?`<br><span class="dica" style="font-weight:400">${desc[s]}</span>`:""}</span></li>`).join("")}</ul>
<div class="btns" style="justify-content:flex-start">
  <button class="btn ghost" type="button" data-ir="1">Editar informações profissionais</button>
  <button class="btn ghost" type="button" data-ir="2">Alterar valores</button>
  <button class="btn ghost" type="button" id="pausar" ${["ativo","aprovado","pausado"].includes(D.status)?"":"disabled"}>${D.status==="pausado"?"Reativar perfil":"Pausar perfil"}</button>
</div>
${caixaPremium()}
<p class="dica" style="margin-top:14px">No protótipo, o cadastro fica parado em "Aguardando verificação de identidade", porque a aprovação é feita pelo painel de administração, que ainda vai ser construído.</p>`; }
];

/* ---------- Premium ---------- */
function caixaPremium(){
  const m=D.moeda||"BRL", mens=fmt(PREMIUM[m],m), avulso=fmt(MATCH[m],m), ativo=D.premium&&D.premiumAte&&new Date(D.premiumAte)>new Date();
  const ate=D.premiumAte?new Date(D.premiumAte).toLocaleDateString("pt-BR"):"";
  if(ativo){ const usados=Math.min(D.matchesMes,INCLUIDOS), resta=INCLUIDOS-usados;
    return `<div class="prem"><div class="in">
      <h3>Candeia Premium <span class="tagp">ATIVO</span></h3>
      <p style="margin:0">Seu cartão aparece antes dos outros professores, com contorno dourado e a etiqueta Premium.</p>
      <p style="margin:0"><b>${usados} de ${INCLUIDOS}</b> matches incluídos usados neste ciclo. ${resta?`Ainda restam ${resta}.`:`A partir de agora, cada adicional custa ${avulso} e entra na cobrança do fim do ciclo.`}</p>
      <div class="barra" aria-hidden="true"><i style="width:${usados/INCLUIDOS*100}%"></i></div>
      <p class="dica" style="margin:0">${D.premiumCancelado?`Assinatura cancelada. Os benefícios seguem até ${ate} e não haverá nova cobrança.`:`Próxima cobrança de ${mens} em ${ate}. Os matches que sobrarem não passam para o próximo ciclo.`}</p>
      <div class="btns" style="justify-content:flex-start;margin:0">
        <a class="btn" href="/candeia/professor/">Abrir meu painel</a>
        ${DEMO?`<button class="btn ghost small" type="button" id="simMatch">Simular um match (demonstração)</button>`:""}
        ${D.premiumCancelado?`<button class="btn ouro" type="button" id="reativarPremium">Reativar a assinatura</button>`:`<button class="btn ghost" type="button" id="cancelarPremium">Cancelar assinatura</button>`}
      </div></div></div>`; }
  return `<div class="prem"><div class="in">
    <h3>Seja <span class="tagp">PREMIUM</span></h3>
    <p style="margin:0">Apareça na frente dos outros professores do seu idioma e ganhe matches todo mês.</p>
    <ul>
      <li><b>Prioridade na vitrine:</b> seu cartão vem antes dos professores sem assinatura, em rodízio com os outros Premium.</li>
      <li><b>Contorno dourado</b> e a etiqueta Premium no seu cartão.</li>
      <li><b>${INCLUIDOS} matches incluídos a cada ciclo de 30 dias</b>, sem pagar a taxa de ${avulso} por match. Do 21º em diante, cada adicional custa ${avulso}, somado e cobrado só no fim do ciclo.</li>
      <li><b>Painel do professor</b> com contador de matches, histórico de pagamentos e uma ferramenta para organizar suas finanças.</li>
    </ul>
    <div><span class="preco">${mens}</span> <span class="dica">a cada 30 dias · no cartão · cancele quando quiser</span></div>
    <p class="dica" style="margin:0">O Premium liga assim que o pagamento é confirmado. Os matches incluídos valem só no ciclo: o que não for usado não acumula. Renovação automática. Veja as regras nos <a href="/candeia/termos/#termos" target="_blank" rel="noopener">Termos de Uso</a>.</p>
    <label class="check" style="margin:0"><input type="checkbox" id="aceitePremium"> Li e concordo com as regras do Candeia Premium, incluindo a renovação automática a cada 30 dias e a cobrança dos matches adicionais no fim do ciclo.</label>
    <div class="btns" style="justify-content:flex-start;margin:0"><button class="btn ouro" type="button" id="assinarPremium">Assinar o Premium</button></div>
  </div></div>`;
}

/* ---------- validação ---------- */
function erros(e){
  const x = [];
  if(DEMO) return x;
  if(e===0){
    if(!D.nome.trim().includes(" ")) x.push(["nome","Escreva nome e sobrenome."]);
    const i=idade(D.nascimento); if(i===null) x.push(["nascimento","Informe a data de nascimento."]); else if(i<18) x.push(["nascimento","É preciso ter 18 anos ou mais para dar aulas na Candeia."]); else if(i>100) x.push(["nascimento","Confira a data de nascimento."]);
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(D.email)) x.push(["email","Informe um e-mail válido."]);
    if(!D.nacionalidade) x.push(["nacionalidade","Escolha a nacionalidade."]);
    if(!D.residencia) x.push(["residencia","Escolha o país onde mora."]);
    if(!D.foto) x.push(["foto","A foto de perfil é obrigatória."]);
  }
  if(e===1){
    for(const c of CAMPOS_PERFIL) if(/[@＠]/.test(D[c]||"")) x.push([c,"Tire o @: redes sociais e contatos não são permitidos no perfil."]);
    if(!D.nativo) x.push(["nativo","Escolha o idioma nativo."]);
    if(!D.ensina.length) x.push(["ensina","Escolha ao menos um idioma que você ensina."]);
    if(!D.formacao.trim()) x.push(["formacao","Conte sua formação."]);
    if(!D.experiencia) x.push(["experiencia","Escolha o tempo de experiência."]);
    if((D.apresentacao||"").trim().length<60) x.push(["apresentacao","Conte um pouco mais sobre você: ao menos 60 caracteres."]);
    if(D.descricao.trim().length<40) x.push(["descricao","Escreva ao menos 40 caracteres."]);
    if(D.metodologia.trim().length<40) x.push(["metodologia","Escreva ao menos 40 caracteres."]);
    if(!D.niveis.length) x.push(["niveis","Escolha ao menos um nível."]);
    if(!D.ferramentas.length) x.push(["ferramentas","Escolha ao menos uma ferramenta."]);
  }
  if(e===2){
    if(!(Number(D.valor)>0)) x.push(["valor","Informe o valor da hora-aula."]);
    if(!Object.values(D.disp).some(Boolean)) x.push(["disp","Marque ao menos um horário disponível."]);
  }
  if(e===3){
    if(D.identidade==="pendente") x.push(["enviarDocs","Envie a foto do documento e a selfie para continuar."]);
  }
  if(e===4){
    for(const k of ["idade","termos","privacidade","conduta","comissao"]) if(!D.aceites[k]) { x.push(["a-"+k,"Este aceite é obrigatório."]); }
  }
  return x;
}
function mostraErros(x){
  document.querySelectorAll(".err").forEach(n=>n.remove());
  document.querySelectorAll(".invalido").forEach(n=>n.classList.remove("invalido"));
  for(const [campo,msg] of x){
    let el = document.getElementById(campo) || document.querySelector(`[name="${campo}"]`) || document.querySelector(`[data-campo="${campo}"]`) || (campo==="foto"&&$("#foto")) || (campo==="disp"&&$(".disp"));
    if(!el) continue;
    if(el.matches("input,select,textarea")) el.classList.add("invalido");
    const p = document.createElement("p"); p.className="err"; p.textContent=msg;
    (el.closest("label,fieldset,.f")||el.parentElement).appendChild(p);
  }
  const prim = document.querySelector(".invalido, .err"); if(prim) prim.scrollIntoView({block:"center",behavior:"smooth"});
}

/* ---------- régua ---------- */
function regua(){
  const box = $("#regua"); if(!box) return;
  const v = Number(D.valor)||0, m = D.moeda, br = emReais(v,m);
  const MAX = 90; // escala da régua em reais
  const pct = Math.max(0, Math.min(100, br/MAX*100));
  const conv = x => m==="BRL" ? fmt(x,"BRL") : fmt(x/COT[m],m)+" ("+fmt(x,"BRL")+")";
  let cor, txt;
  if(!v){ cor="var(--muted)"; txt="Digite um valor para ver onde ele fica na régua."; }
  else if(br<30){ cor="var(--azul)"; txt="Valor econômico."; }
  else if(br<=60){ cor="var(--verde)"; txt="Dentro da faixa recomendada pela Candeia."; }
  else { cor="var(--vermelho)"; txt="Acima da faixa recomendada."; }
  box.innerHTML = `<div class="regua" aria-hidden="true">
    <div class="marca">${v?`<span class="pino" style="left:${pct}%"><b>${fmt(v,m)}</b><i></i></span>`:""}</div>
    <div class="faixa"><span class="az" style="width:${30/MAX*100}%"></span><span class="vd" style="width:${30/MAX*100}%"></span><span class="vm" style="flex:1"></span></div>
    <div class="escala"><span style="left:0;transform:none">${m==="BRL"?"R$ 0":SIMB[m]+" 0"}</span><span style="left:${30/MAX*100}%">${fmt(m==="BRL"?30:30/COT[m],m)}</span><span style="left:${60/MAX*100}%">${fmt(m==="BRL"?60:60/COT[m],m)}</span><span style="right:0;left:auto;transform:none">${m==="BRL"?"R$ 90+":fmt(90/COT[m],m)+"+"}</span></div>
  </div>
  <div class="leg"><span style="--c:var(--azul)">Abaixo de ${conv(30)}: econômico</span><span style="--c:var(--verde)">${conv(30)} a ${conv(60)}: recomendado</span><span style="--c:var(--vermelho)">Acima de ${conv(60)}</span></div>
  <p class="selo-faixa" style="color:${cor}" aria-live="polite">${esc(txt)}${v&&m!=="BRL"?` Equivale a cerca de ${fmt(br,"BRL")}.`:""}</p>
  <p class="nota" style="margin:8px 0 0">A Candeia recomenda valores entre R$ 30,00 e R$ 60,00 por hora-aula, incentivando um ensino acessível. Entretanto, você tem total autonomia para definir o valor dos seus serviços.</p>
  ${m!=="BRL"?`<p class="dica">Cotação ${COT.fonte==="exemplo"?"de exemplo (a cotação do dia não pôde ser carregada)":"do "+COT.fonte+" de "+COT.data}: US$ 1 = ${fmt(COT.USD,"BRL")} · € 1 = ${fmt(COT.EUR,"BRL")}.</p>`:""}`;
}

/* ---------- desenho e eventos ---------- */
function desenha(){
  const e = D.etapa;
  $("#barra i").style.width = ((e+1)/ETAPAS.length*100)+"%";
  $("#barra").setAttribute("aria-valuenow", e+1);
  $("#passos").innerHTML = ETAPAS.map((n,i)=>`<li class="${i===e?"atual":(i<=D.maxEtapa&&i!==e?"feito":"")}" data-ir="${i<=D.maxEtapa?i:""}"><b>${i+1}</b><span>${n}</span></li>`).join("");
  const ultimo = e===ETAPAS.length-1;
  $("#form").innerHTML = TELAS[e]() + `<div class="btns">
    <div>${e>0&&!ultimo?`<button class="btn ghost" type="button" id="voltar">Voltar</button>`:""}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      ${!ultimo?`<button class="btn ghost" type="button" id="rascunho">Salvar rascunho</button>`:""}
      ${e===5?`<button class="btn" type="button" id="enviar">Enviar para aprovação</button>`:(!ultimo?`<button class="btn" type="button" id="avancar">Continuar</button>`:"")}
    </div></div>`;
  if(e===2) regua();
  window.scrollTo({top:0,behavior:"smooth"});
}
function ir(n){ D.etapa=n; salvar(); desenha(); }

const CAMPOS_PERFIL = ["formacao","certificacoes","apresentacao","descricao","metodologia"];
function popRedes(){
  if(document.querySelector(".pop-fundo")) return;
  const f=document.createElement("div"); f.className="pop-fundo";
  f.innerHTML=`<div class="pop" role="alertdialog" aria-modal="true" aria-labelledby="popT"><div class="icone" aria-hidden="true">⚠️</div><h3 id="popT">Não é permitido usar @</h3><p>É proibido colocar redes sociais, perfis com @, links ou qualquer contato no perfil da Candeia. O contato entre professor e aluno só é liberado depois do match.<br><br><b>Perfis que desrespeitarem esta regra podem ser banidos da plataforma.</b></p><button class="btn" type="button" id="popOk">Entendi</button></div>`;
  document.body.appendChild(f); const ok=f.querySelector("#popOk"); ok.focus();
  const fecha=()=>{ f.remove(); };
  ok.onclick=fecha; f.addEventListener("keydown",e=>{ if(e.key==="Escape") fecha(); });
}
document.addEventListener("beforeinput", ev => {
  const t=ev.target; if(!CAMPOS_PERFIL.includes(t.name)) return;
  if(typeof ev.data==="string" && /[@＠]/.test(ev.data)){ ev.preventDefault(); popRedes(); }
});
document.addEventListener("input", ev => {
  const t = ev.target; if(!t.name) return;
  if(CAMPOS_PERFIL.includes(t.name) && /[@＠]/.test(t.value)){ const pos=t.selectionStart; const antes=t.value.length; t.value=t.value.replace(/[@＠]/g,""); try{ t.setSelectionRange(pos-(antes-t.value.length),pos-(antes-t.value.length)); }catch(e){} popRedes(); }
  if(t.name.startsWith("a-")){ D.aceites[t.name.slice(2)] = t.checked; if(["idade","termos","privacidade","conduta","comissao"].every(k=>D.aceites[k])){ D.aceiteEm=new Date().toISOString(); D.versaoDocs=VERSAO_DOCS; } }
  else if(t.type==="checkbox") D[t.name] = t.checked;
  else D[t.name] = t.value;
  t.classList.remove("invalido"); const er=t.closest("label")?.querySelector(".err"); if(er) er.remove();
  if(t.name==="valor"||t.name==="moeda") regua();
  salvar();
});
document.addEventListener("change", ev => { if(ev.target.name==="moeda"){ D.moeda=ev.target.value; regua(); salvar(); } });

document.addEventListener("click", ev => {
  const c = ev.target.closest(".chip"); if(c){ const campo=c.parentElement.dataset.campo, v=c.dataset.v, a=D[campo]; const i=a.indexOf(v); i>=0?a.splice(i,1):a.push(v); c.setAttribute("aria-pressed", i<0); salvar(); return; }
  const s = ev.target.closest(".slot"); if(s){ const id=s.dataset.id; D.disp[id]=!D.disp[id]; s.setAttribute("aria-pressed",!!D.disp[id]); s.textContent=D.disp[id]?"✓":""; salvar(); return; }
  const irp = ev.target.closest("[data-ir]"); if(irp && irp.dataset.ir!==""){ ir(Number(irp.dataset.ir)); return; }
  if(ev.target.id==="voltar") return ir(D.etapa-1);
  if(ev.target.id==="rascunho"){ salvar(); return; }
  if(ev.target.id==="avancar"){ const x=erros(D.etapa); if(x.length) return mostraErros(x); D.maxEtapa=Math.max(D.maxEtapa,D.etapa+1); return ir(D.etapa+1); }
  if(ev.target.id==="enviar"){
    for(const e of [0,1,2,3,4]){ const x=erros(e); if(x.length){ ir(e); setTimeout(()=>mostraErros(x),50); return; } }
    D.status = D.identidade==="aprovado" ? "analise" : "identidade"; D.maxEtapa=6; return ir(6);
  }
  if(ev.target.id==="enviarDocs"){
    if(!D.docEnviado||!D.selfieEnviada) return mostraErros([["enviarDocs","Escolha a foto do documento e a selfie antes de enviar."]]);
    if(!D.consBio) return mostraErros([["consBio","Para enviar, é preciso autorizar o uso dos documentos na verificação."]]);
    D.identidade="enviado"; D.status="identidade"; salvar(); return desenha();
  }
  if(ev.target.id==="assinarPremium"){
    if(!document.getElementById("aceitePremium").checked) return mostraErros([["aceitePremium","Marque a caixa de aceite das regras do Premium para assinar."]]);
    // Protótipo: na versão real, aqui abre o pagamento da Stripe e o Premium só liga quando a cobrança é confirmada.
    const ate=new Date(Date.now()+30*864e5);
    Object.assign(D,{premium:true,premiumAte:ate.toISOString(),premiumCancelado:false,matchesMes:0}); salvar(); return desenha();
  }
  if(ev.target.id==="cancelarPremium"){ D.premiumCancelado=true; salvar(); return desenha(); }
  if(ev.target.id==="reativarPremium"){ D.premiumCancelado=false; salvar(); return desenha(); }
  if(ev.target.id==="simMatch"){ D.matchesMes++; salvar(); return desenha(); }
  if(ev.target.id==="pausar"){ D.status = D.status==="pausado" ? "ativo" : "pausado"; salvar(); desenha(); }
});

document.addEventListener("change", ev => {
  // Protótipo: os arquivos não saem do navegador. Na versão real, vão para a área protegida e são apagados depois da análise.
  if(ev.target.id==="doc"||ev.target.id==="selfie"){
    const f=ev.target.files[0]; if(!f) return;
    if(!/^image\/(jpeg|png|webp)$/.test(f.type)) return mostraErros([[ev.target.id,"Envie uma imagem JPG, PNG ou WEBP."]]);
    if(ev.target.id==="doc"){ D.docEnviado=true; $("#docprev").textContent="✓ Pronto"; } else { D.selfieEnviada=true; $("#selfieprev").textContent="✓ Pronta"; }
    salvar(); return;
  }
  if(ev.target.id!=="foto") return;
  const f = ev.target.files[0]; if(!f) return;
  if(!/^image\/(jpeg|png|webp)$/.test(f.type)){ mostraErros([["foto","Envie uma imagem JPG, PNG ou WEBP."]]); return; }
  const img = new Image(), r = new FileReader();
  r.onload = () => { img.onload = () => {
      // reduz a foto para caber no rascunho
      const lado = 480, cv = document.createElement("canvas"), k = Math.min(1, lado/Math.max(img.width,img.height));
      cv.width = Math.round(img.width*k); cv.height = Math.round(img.height*k);
      cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
      D.foto = cv.toDataURL("image/jpeg",.82); salvar();
      $("#fotoprev").innerHTML = `<img src="${D.foto}" alt="Sua foto">`;
      document.querySelectorAll(".err").forEach(n=>{ if(n.textContent.includes("foto")) n.remove(); });
    }; img.src = r.result; };
  r.readAsDataURL(f);
});

desenha(); buscaCotacao();
