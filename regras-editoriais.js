// Regras editoriais permanentes da Nuriteca (Gabi, 29/12/2026).
// Este arquivo é usado pelo verificar-dados.js, e o gerar-paginas.js só publica se tudo aqui passar.
// Não afrouxe estas regras sem pedido da Gabi. Para incluir um concorrente novo, acrescente o nome na lista.

// Concorrentes, agregadores, cursinhos e sites de notícia: nunca entram como link, nem como fonte.
const CONCORRENTES = `pciconcursos acheconcursos concursosnobrasil jcconcursos estrategiaconcursos estrategia grancursosonline gran qconcursos
direcaoconcursos folhadirigida novaconcursos aprovaconcursos focanavaga eticaconcursos estudegratis agrobase tecconcursos pebsp gabarite
apostilasopcao alfaconcursos focusconcursos concurseirosocial proximosconcursos concursos-publicos concursospublicosonline editalconcursosbrasil ache-concursos
estagiotrainee partiuintercambio estudarfora napratica querobolsa quero educamaisbrasil blogdovestibular guiadacarreira brasilescola infoescola
todamateria mundoeducacao vestibulares cursosgratuitos cursosgratuitosbrasil horabrasil fdr grupomedcof minhaoperadora noticiasconcursos
opportunitydesk opportunitiescorners opportunitiesforafricans afterschoolafrica scholars4dev scholarshippositions scholarship-positions scholarshipscorner scholarshiproar
youthop oyaop mastersportal phdportals bachelorsportal studyportals findaphd findamaster becas-sin-fronteras becasyconvocatorias
planoespanha mundialvistos mundodosvistos universidadedointercambio damianianddamiani espero globaltax derechoenzapatillas nexo wagner melhoresdestinos
g1 uol terra r7 ig cnnbrasil estadao metropoles exame infomoney atarde maisgoias soubrasilia imirante correiodopovopenedo diariodorio prefeituras prefeituradesp
acritica midiamax mercadoeeventos correiobraziliense gazetadopovo otempo em odia extra oglobo`.split(/\s+/);
// nomes comuns demais para bloquear em qualquer terminação: só estes endereços exatos
const EXATOS = { gran: ["gran.com.br"], estrategia: ["estrategia.com"], quero: ["quero.com"], espero: ["espero.ge"], nexo: ["nexo.legal"], wagner: ["wagner.adv.br"], em: ["em.com.br"], ig: ["ig.com.br"], extra: ["extra.globo.com"],
  exame: ["exame.com", "exame.abril.com.br"], terra: ["terra.com.br"], g1: ["g1.globo.com"], oglobo: ["oglobo.globo.com"], odia: ["odia.ig.com.br"], uol: ["uol.com.br"], r7: ["r7.com"], vestibulares: ["vestibulares.com.br"], prefeituras: ["prefeituras.com", "prefeituras.net", "prefeituras.org"], fdr: ["fdr.com.br"], acritica: ["acritica.net", "acritica.com"], otempo: ["otempo.com.br"] };
const NOMES = new Set(CONCORRENTES.filter(n => !EXATOS[n])), LISTA_EXATA = Object.values(EXATOS).flat();
const host = u => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch (e) { return ""; } };
const concorrente = u => { const h = host(u); if (!h) return false;
  if (LISTA_EXATA.some(d => h === d || h.endsWith("." + d))) return true;
  if (/(^|\.)(gov|edu|leg|jus|mp|mil)(\.[a-z]{2})?$/.test(h)) return false;
  return h.split(".").slice(0, -1).some(p => NOMES.has(p)); };

// Endereços que são oficiais pela própria terminação (governo, universidade, Justiça, Forças Armadas)
const TERMINACAO_OFICIAL = /(^|\.)(gov|gob|gouv|gub|go|gc|govt|edu|ac|leg|jus|mp|mil|def|tc|int)(\.[a-z]{2})?$|(^|\.)(europa\.eu|un\.org|unesco\.org)$/;
// os demais precisam ter sido conferidos por alguém e estar em dominios-oficiais.json
const oficialPorTerminacao = u => TERMINACAO_OFICIAL.test(host(u));

// Sinais de texto copiado de portal, de outro site ou de anúncio
const CARA_DE_COPIA = [/\bclique aqui\b/i, /\bsaiba mais (em|no|na|sobre)\b/i, /\bleia (também|mais)\b/i, /\bcontinue lendo\b/i, /\bveja (abaixo|a seguir) (todos|todas|como)\b/i, /\bfique (ligado|atento)\b/i, /\bnão perca (tempo|a chance|essa)/i,
  /\b(segundo|conforme|de acordo com) (o|a) (blog|matéria|reportagem|notícia)\b/i, /\b(foto|reprodução|divulgação|publicidade)\s*:/i, /\bcontinua (após|depois d)a? publicidade/i, /\bnosso (blog|portal|canal|curso preparatório|material de estudo)\b/i, /\b(baixe|compre|adquira|garanta) (a|sua|nossa|uma) apostila/i, /\bconcurseir/i, /\bsonhada (vaga|aprovação|carreira)/i,
  /Confira cargos, requisitos e etapas no edital/i];

// Semelhança entre dois textos: que parte das sequências de 5 palavras do menor aparece no outro (0 a 1)
const limpar = s => String(s || "").replace(/<[^>]+>/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const blocos = (s, n = 5) => { const w = limpar(s).split(" "), r = new Set(); for (let i = 0; i + n <= w.length; i++) r.add(w.slice(i, i + n).join(" ")); return r; };
const semelhanca = (a, b) => { if (a.size < 6 || b.size < 6) return 0; const [p, g] = a.size < b.size ? [a, b] : [b, a]; let c = 0; for (const x of p) if (g.has(x)) c++; return c / p.size; };

module.exports = { concorrente, oficialPorTerminacao, host, CARA_DE_COPIA, blocos, semelhanca, limpar };
