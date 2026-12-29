// Gera páginas estáticas (uma por oportunidade e uma por categoria), sitemap.xml e robots.txt
// a partir do data.js, para o Google conseguir encontrar e mostrar cada oportunidade.
// Uso: node gerar-paginas.js   (rode sempre depois de mudar o data.js)
const fs = require("fs");
const path = require("path");

const SITE = "https://nuriteca.com.br";
const ROOT = __dirname;

global.window = {};
// Trava editorial: se o verificador achar concorrente, link inseguro ou texto copiado, nenhuma página é gerada.
{ const v = require("child_process").spawnSync(process.execPath, [path.join(__dirname, "verificar-dados.js")], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (v.status !== 0) { console.error((v.stdout || "").split("\nAVISOS")[0].slice(0, 6000) + (v.stderr || "") + "\nNada foi gerado. Corrija os ERROS acima e rode de novo."); process.exit(1); } }
require(path.join(ROOT, "data.js"));
const DATA = window.SNAPSHOT || [];
try { require(path.join(ROOT, "guias.js")); } catch (e) {}
const GUIAS = window.GUIAS || [];

const CATS = {
  concursos:   { slug: "concursos",            nome: "Concursos públicos",               titulo: "Concursos públicos com inscrições abertas",            cor: "#E8735F" },
  cursos:      { slug: "cursos",               nome: "Cursos gratuitos",                 titulo: "Cursos gratuitos com inscrições abertas",              cor: "#567F70" },
  graduacao:   { slug: "graduacao",            nome: "Graduações gratuitas",             titulo: "Graduações gratuitas e vestibulares",                  cor: "#7E9B7A" },
  pos:         { slug: "pos-graduacao",        nome: "Pós-graduações gratuitas",         titulo: "Pós-graduações gratuitas com inscrições abertas",      cor: "#B9583C" },
  stricto:     { slug: "mestrado-e-doutorado", nome: "Mestrados e doutorados",           titulo: "Mestrados e doutorados com inscrições abertas",        cor: "#2F6B73" },
  bolsas:      { slug: "bolsas",               nome: "Bolsas e oportunidades",           titulo: "Bolsas e oportunidades com inscrições abertas",        cor: "#C97B8E" },
  descontos:   { slug: "descontos",            nome: "Descontos e bolsas de estudo",     titulo: "Lista de descontos e bolsas de estudo",                         cor: "#9C7FB4" },
  intercambio: { slug: "intercambios-gratuitos", nome: "Intercâmbios gratuitos",         titulo: "Intercâmbios gratuitos e bolsas para estudar no exterior", cor: "#D9A441",
    intro: `<p class="desc">Intercâmbio gratuito existe, e não é só para quem já tem dinheiro. Aqui estão os programas de intercâmbio gratuito e com bolsa integral abertos para estudantes brasileiros: do ensino médio ao mestrado e doutorado, com curso, moradia ou passagem pagos. Cada um tem o prazo, quem pode participar e o link oficial para a inscrição.</p><p>Está no ensino médio? Leia o guia <a href="/guias/intercambio-gratuito-ensino-medio/">Intercâmbio de graça no ensino médio</a>, com Jovens Embaixadores, Prontos pro Mundo, Ganhando o Mundo e outros.</p>` },
  carreira:    { slug: "estagio-e-trainee",    nome: "Estágio, trainee e jovem aprendiz", titulo: "Programas de estágio, trainee e jovem aprendiz abertos", cor: "#C77A45" },
};
const ESTADOS = {AC:"Acre",AL:"Alagoas",AP:"Amapá",AM:"Amazonas",BA:"Bahia",CE:"Ceará",DF:"Distrito Federal",ES:"Espírito Santo",GO:"Goiás",MA:"Maranhão",MT:"Mato Grosso",MS:"Mato Grosso do Sul",MG:"Minas Gerais",PA:"Pará",PB:"Paraíba",PR:"Paraná",PE:"Pernambuco",PI:"Piauí",RJ:"Rio de Janeiro",RN:"Rio Grande do Norte",RS:"Rio Grande do Sul",RO:"Rondônia",RR:"Roraima",SC:"Santa Catarina",SP:"São Paulo",SE:"Sergipe",TO:"Tocantins",Nacional:"Brasil todo"};
const MESES = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];

const esc = s => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const slugify = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const cut = (s, n) => { s = String(s||"").replace(/\s+/g," ").trim(); return s.length <= n ? s : s.slice(0, n-1).replace(/\s+\S*$/,"") + "…"; };
const ok = v => v && !/^informação não confirmada/i.test(String(v).trim());

function parseDate(s, end){ if(!s) return null; const t = s.length > 10 ? s : s + (end ? "T23:59" : "T00:00"); return new Date(t + ":00-03:00"); }
function fmtDate(s){ if(!s) return ""; const [y,m,d] = s.slice(0,10).split("-"); const h = s.length > 10 ? ` às ${s.slice(11,16).replace(":","h")}` : ""; return `${d}/${m}/${y}${h}`; }
function fmtShort(s){ if(!s) return ""; const [y,m,d] = s.slice(0,10).split("-"); return `${+d} de ${MESES[+m-1]}`; }
const NOW = new Date();
// Suspensa: o título começa com "SUSPENSO". Continua na lista, mas a página não convida ninguém a se inscrever.
const suspensa = o => /^SUSPENS[OA]\b/.test(o.titulo);
function status(o){
  if(suspensa(o)) return {cls:"open", txt:"Suspenso, sem nova data de inscrição"};
  if(o.fluxoContinuo) return {cls:"open", txt:"Inscrições em fluxo contínuo"};
  const a = parseDate(o.abertura,false), e = parseDate(o.encerramento,true);
  if(e && e < NOW) return {cls:"closed", txt:`Inscrições encerradas em ${fmtDate(o.encerramento)}`};
  if(a && a > NOW) return {cls:"soon", txt:`Inscrições abrem em ${fmtDate(o.abertura)}`};
  if(e) return {cls:"open", txt:`Inscrições até ${fmtDate(o.encerramento)}`};
  return {cls:"open", txt:"Confira o prazo no site oficial"};
}
const isOpen = o => { const s = status(o).cls; return s === "open" || s === "soon"; };
const itemUrl = o => `/${CATS[o.categoria].slug}/${slugify(o.id)}/`;

const FONTS = `<link rel="preload" href="/fontes/fraunces-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fontes/dm-sans-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/fontes/fontes.css">`;
const ICON = `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='14' fill='%2310283A'/%3E%3Cg transform='translate(9.5 8.5) scale(.79)'%3E%3Crect x='14' y='16' width='17' height='72' rx='1.5' fill='%23F6EFE0'/%3E%3Cpath fill='%238FB9BC' d='M33.5 16H51L69.5 88H52Z'/%3E%3Crect x='72' y='42' width='17' height='46' rx='1.5' fill='%23F6EFE0'/%3E%3Cpath fill='%23DDB967' d='M89.91 30.33A11.5 11.5 0 1 1 80.39 13.01A9.89 9.89 0 1 0 89.91 30.33Z'/%3E%3C/g%3E%3C/svg%3E">`;
const POPUP_V = new Date().toISOString().slice(0, 16).replace(/[-T:]/g, "");
const BEACON = `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "4630aa3a77ee4dfab0a3afe9851de284"}'></script>`;
const CSS = `:root{--bg:#FBF4EC;--surface:#FFFBF6;--ink:#2E2420;--muted:#7A6A60;--line:#EADBCB;--coral:#E8735F;--terra:#B9583C;--salvia:#7E9B7A;--ocre:#D9A441}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:"DM Sans",system-ui,sans-serif;line-height:1.6}
a{color:var(--terra)}.wrap{max-width:820px;margin:0 auto;padding:0 20px}
header{border-bottom:1px solid var(--line);background:var(--bg)}header .wrap{display:flex;align-items:center;justify-content:space-between;height:64px}
.logo{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink);font-family:Fraunces,serif;font-weight:800;font-size:24px}.logo svg{width:30px;height:30px}
.back{font-weight:600;font-size:15px;text-decoration:none}
.crumbs{font-size:14px;color:var(--muted);margin:22px 0 6px}.crumbs a{color:var(--muted)}
h1{font-family:Fraunces,serif;font-weight:800;line-height:1.1;font-size:clamp(30px,5vw,44px);margin:6px 0 10px}
h2{font-family:Fraunces,serif;font-size:26px;margin:34px 0 12px}
.arch{height:90px;border-radius:999px 999px 14px 14px;max-width:420px;margin:18px 0 6px}
.meta{color:var(--muted);font-size:16px;margin:0 0 16px}
.status{display:inline-block;font-weight:700;padding:8px 16px;border-radius:999px;margin:4px 0 18px}
.status.open{background:#E3EEDF;color:#3E6B3A}.status.soon{background:#F7EAD0;color:#8A6417}.status.closed{background:#EFE3DA;color:#7A6A60}
.desc{font-size:18px}
dl{display:grid;grid-template-columns:200px 1fr;gap:0;margin:22px 0;border-top:1px solid var(--line)}
dt,dd{padding:11px 0;border-bottom:1px solid var(--line);margin:0}dt{font-weight:700;padding-right:16px}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin:24px 0}
.btn{display:inline-flex;align-items:center;border-radius:999px;padding:12px 22px;background:var(--terra);color:#fff;font-weight:700;text-decoration:none}
.btn.ghost{background:transparent;color:var(--ink);border:1.5px solid var(--line)}
.note{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:14px 18px;font-size:15px;color:var(--muted)}
.list{list-style:none;padding:0;margin:0;display:grid;gap:12px}
.list li a{display:block;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:16px 18px;text-decoration:none;color:var(--ink)}
.list li a:hover{border-color:var(--coral)}.list strong{display:block;font-family:Fraunces,serif;font-size:20px;line-height:1.25}
.list span{font-size:14px;color:var(--muted)}
.aviso{background:#FCEBE6;border:1px solid #F2C3B6;border-radius:18px;padding:16px 18px;margin:0 0 18px}.aviso p{margin:0 0 10px;font-weight:600}.aviso .list strong{font-size:17px}
.cats{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}.cats a{font-size:14px;padding:6px 12px;border-radius:999px;border:1px solid var(--line);text-decoration:none;color:var(--ink);background:var(--surface)}
.guia h2{margin-top:38px}.guia ul{padding-left:22px}.guia li{margin:6px 0}.guia p,.guia li{font-size:17.5px}.exemplo{background:#F4EFE9;border-left:4px solid #B9583C;border-radius:8px;padding:12px 16px;font-style:italic}.aviso{background:#FBEDE3;border:1px solid #F1D3C2;border-radius:16px;padding:14px 18px;font-size:16px!important}.fontes{font-size:14px;color:var(--muted)}.guia table{width:100%;border-collapse:collapse;margin:12px 0;font-size:15px}.guia th,.guia td{border:1px solid #E6DED5;padding:8px 10px;text-align:left;vertical-align:top}.guia th{background:#F4EFE9}.fontes li{font-size:14px!important}
.intro{font-size:19px;line-height:1.55}.steps{padding-left:22px}.steps li{margin:8px 0;font-size:17px}.upd{font-size:14px;color:var(--muted);margin-top:18px}h3{font-family:Fraunces,serif;font-size:21px;margin:26px 0 8px}
footer{margin-top:50px;border-top:1px solid var(--line);padding:26px 0 40px;font-size:14px;color:var(--muted)}
@media(max-width:640px){dl{grid-template-columns:1fr}dt{border-bottom:0;padding-bottom:0}}`;

const LOGO = `<a class="logo" href="/" aria-label="Nuriteca, página inicial"><svg class="marca" viewBox="12 6 410 90" aria-hidden="true"><rect x="14" y="16" width="17" height="72" rx="1.5" fill="#F6EFE0"/><path fill="#8FB9BC" d="M33.5 16H51L69.5 88H52Z"/><rect x="72" y="42" width="17" height="46" rx="1.5" fill="#F6EFE0"/><rect x="18" y="25" width="9" height="2.6" fill="#10283A"/><rect x="18" y="77" width="9" height="2.6" fill="#10283A"/><rect x="76" y="77" width="9" height="2.6" fill="#10283A"/><path fill="#DDB967" d="M89.91 30.33A11.5 11.5 0 1 1 80.39 13.01A9.89 9.89 0 1 0 89.91 30.33Z"/><path fill="#F6EFE0" d="M134.9 41.4Q134.9 37.9 134.8 35.0Q134.8 32.1 134.7 30.0Q134.7 27.8 134.6 26.6Q134.5 25.3 134.5 25.1Q133.8 24.6 132.8 24.5Q131.8 24.5 130.9 24.5Q129.6 24.5 127.7 25.1Q125.8 25.7 124.1 26.9Q122.3 28.1 121.1 29.8Q119.9 31.5 119.9 33.6Q119.9 34.8 120.2 35.5Q120.5 36.2 121.0 36.6Q121.4 36.9 121.8 37.0Q122.3 37.1 122.5 37.1Q123.4 37.1 124.0 36.8Q124.6 36.5 125.1 36.1Q125.6 35.8 126.1 35.4Q126.5 35.1 127.1 35.1Q127.5 35.1 128.1 35.3Q128.6 35.5 129.0 36.0Q129.4 36.4 129.7 37.2Q130.1 37.9 130.1 39.0Q130.1 40.5 129.5 41.6Q128.9 42.7 127.9 43.5Q127.0 44.2 125.8 44.6Q124.6 44.9 123.4 44.9Q121.6 44.9 120.1 44.3Q118.7 43.7 117.6 42.6Q116.6 41.5 116.1 40.0Q115.5 38.5 115.5 36.8Q115.5 32.9 117.2 29.9Q118.9 27.0 121.6 25.0Q124.4 23.0 128.0 22.0Q131.6 21.1 135.4 21.1Q138.9 21.1 141.1 21.5Q143.4 22.0 144.8 22.7Q146.2 23.5 147.0 24.5Q147.8 25.6 148.4 26.7Q150.7 31.5 152.9 36.0Q155.1 40.6 157.1 44.9Q159.2 49.3 161.1 53.3Q163.0 57.3 164.8 60.9V55.5V43.7Q164.8 40.5 165.0 37.5Q165.2 34.5 165.7 31.8Q166.3 29.1 167.4 26.9Q168.5 24.6 170.3 23.0Q172.2 21.3 174.9 20.4Q177.7 19.5 181.5 19.5Q183.5 19.5 185.1 19.8Q186.7 20.1 187.9 20.6Q189.1 21.1 189.8 21.9Q190.5 22.7 190.5 23.7Q190.5 24.3 190.3 24.9Q190.2 25.6 189.8 26.1Q189.5 26.7 189.0 27.0Q188.4 27.4 187.8 27.4Q187.2 27.4 186.7 26.6Q186.2 25.8 185.5 24.8Q184.8 23.8 183.7 23.0Q182.5 22.2 180.5 22.2Q177.4 22.2 175.4 23.3Q173.4 24.4 172.1 26.4Q170.8 28.4 170.3 31.2Q169.7 34.0 169.5 37.5Q169.4 39.9 169.4 42.2Q169.3 44.4 169.3 46.8Q169.3 49.1 169.3 51.6Q169.3 54.1 169.3 56.9Q169.3 61.0 169.3 64.2Q169.4 67.4 169.4 69.4Q171.1 72.4 172.8 74.7Q174.5 77.0 176.1 78.7Q177.7 80.3 179.4 81.2Q181.0 82.0 182.7 82.0Q183.2 82.0 183.7 81.9Q184.2 81.7 184.6 81.5Q185.0 81.4 185.4 81.0L186.6 82.5Q186.1 82.9 185.1 83.4Q184.2 84.0 182.8 84.5Q181.4 85.0 179.6 85.3Q177.8 85.7 175.7 85.7Q172.6 85.7 169.8 84.2Q166.9 82.6 164.3 80.0Q161.7 77.4 159.3 73.9Q156.9 70.3 154.6 66.3Q152.4 62.3 150.4 57.9Q148.3 53.5 146.4 49.2Q144.5 44.9 142.7 40.9Q140.9 36.9 139.2 33.6Q139.2 35.8 139.3 38.1Q139.3 40.5 139.3 42.9V54.7Q139.3 57.9 139.2 60.9Q139.0 63.9 138.4 66.6Q137.9 69.2 136.8 71.5Q135.7 73.8 133.8 75.4Q132.0 77.0 129.2 78.0Q126.5 78.9 122.6 78.9Q120.7 78.9 119.0 78.6Q117.4 78.3 116.2 77.8Q115.0 77.2 114.3 76.5Q113.7 75.7 113.7 74.7Q113.7 74.1 113.8 73.4Q114.0 72.8 114.4 72.2Q114.7 71.7 115.2 71.4Q115.7 71.0 116.4 71.0Q116.8 71.0 117.1 71.4Q117.4 71.8 117.8 72.3Q118.1 72.9 118.6 73.6Q119.1 74.2 119.8 74.8Q120.4 75.4 121.4 75.8Q122.3 76.1 123.7 76.1Q126.7 76.1 128.8 75.0Q130.8 74.0 132.1 72.0Q133.3 70.0 133.9 67.1Q134.5 64.3 134.6 60.8Q134.7 58.4 134.8 56.2Q134.8 53.9 134.9 51.6Q134.9 49.3 134.9 46.8Q134.9 44.3 134.9 41.4ZM218.4 71.4Q218.4 71.7 218.4 72.1Q218.5 72.5 218.6 72.9Q218.8 73.2 219.1 73.5Q219.4 73.7 220.0 73.7Q220.7 73.7 221.2 73.2Q221.8 72.7 222.3 72.1L223.2 72.9Q222.7 73.7 221.8 74.7Q220.9 75.7 219.7 76.6Q218.5 77.4 216.9 78.0Q215.4 78.6 213.4 78.6Q211.7 78.6 210.5 78.2Q209.3 77.7 208.4 77.0Q207.5 76.2 207.1 75.2Q206.7 74.2 206.7 73.1V71.4Q204.8 73.4 202.7 75.0Q201.8 75.7 200.8 76.3Q199.7 77.0 198.6 77.5Q197.5 78.0 196.3 78.3Q195.2 78.6 194.0 78.6Q191.7 78.6 190.1 77.8Q188.5 77.0 187.5 75.6Q186.5 74.3 186.0 72.6Q185.6 71.0 185.6 69.3V45.7Q185.6 45.4 185.5 45.0Q185.5 44.6 185.3 44.2Q185.2 43.8 184.9 43.6Q184.6 43.4 184.0 43.4Q183.3 43.4 182.7 43.9Q182.1 44.4 181.7 44.9L180.7 44.1Q181.3 43.3 182.2 42.4Q183.0 41.4 184.2 40.5Q185.4 39.6 187.0 39.1Q188.6 38.5 190.6 38.5Q192.2 38.5 193.5 38.9Q194.7 39.3 195.6 40.1Q196.4 40.8 196.8 41.8Q197.3 42.8 197.3 44.0V69.4Q197.3 70.0 197.4 70.5Q197.6 71.1 197.9 71.5Q198.2 72.0 198.7 72.3Q199.2 72.6 199.9 72.6Q201.0 72.6 202.1 72.0Q203.2 71.4 204.1 70.6Q205.1 69.8 205.7 69.1Q206.4 68.3 206.7 67.9V45.7Q206.7 45.4 206.7 45.0Q206.6 44.6 206.5 44.2Q206.3 43.8 206.0 43.6Q205.7 43.4 205.1 43.4Q204.5 43.4 203.9 43.9Q203.3 44.4 202.8 44.9L201.9 44.1Q202.4 43.3 203.3 42.4Q204.1 41.4 205.4 40.5Q206.6 39.6 208.2 39.1Q209.7 38.5 211.7 38.5Q213.4 38.5 214.6 38.9Q215.9 39.3 216.7 40.1Q217.6 40.8 218.0 41.8Q218.4 42.8 218.4 44.0ZM241.3 46.5Q242.8 44.3 244.4 42.5Q245.1 41.7 245.9 41.0Q246.7 40.3 247.6 39.7Q248.4 39.2 249.3 38.8Q250.3 38.5 251.2 38.5Q253.1 38.5 254.2 39.6Q255.3 40.8 255.3 42.9Q255.3 44.2 255.1 45.4Q254.9 46.6 254.3 48.3H253.2Q253.0 47.1 252.2 46.3Q251.3 45.6 249.7 45.6Q248.5 45.6 247.4 46.0Q246.3 46.4 245.2 47.1Q244.1 47.7 243.1 48.5Q242.1 49.2 241.3 49.9V74.6Q241.3 75.1 241.2 75.8Q241.0 76.5 240.4 77.1Q239.9 77.7 238.7 78.2Q237.5 78.6 235.5 78.6Q233.5 78.6 232.3 78.1Q231.2 77.7 230.6 77.0Q230.0 76.4 229.8 75.7Q229.6 75.0 229.6 74.6V45.2Q229.6 44.1 229.1 43.2Q228.6 42.4 227.4 42.4Q226.8 42.4 226.3 42.7Q225.8 42.9 225.3 43.3L224.5 42.4Q225.4 41.6 226.5 40.9Q227.6 40.2 228.8 39.7Q230.1 39.2 231.5 38.8Q233.0 38.5 234.6 38.5Q236.2 38.5 237.4 38.9Q238.5 39.3 239.3 40.0Q240.0 40.8 240.4 41.6Q240.8 42.5 241.1 43.4Q241.3 44.3 241.3 45.1Q241.3 45.9 241.3 46.5ZM273.1 74.6Q273.1 75.1 272.9 75.8Q272.7 76.5 272.1 77.1Q271.5 77.7 270.3 78.2Q269.1 78.6 267.1 78.6Q265.1 78.6 263.9 78.1Q262.8 77.7 262.2 77.0Q261.7 76.4 261.5 75.7Q261.4 75.0 261.4 74.6V45.2Q261.4 44.1 260.9 43.2Q260.4 42.4 259.1 42.4Q258.5 42.4 258.0 42.7Q257.6 42.9 257.0 43.3L256.2 42.4Q257.1 41.6 258.2 40.9Q259.3 40.2 260.6 39.7Q261.8 39.2 263.3 38.8Q264.7 38.5 266.3 38.5Q268.8 38.5 270.2 39.1Q271.5 39.8 272.2 40.8Q272.8 41.7 272.9 42.8Q273.1 44.0 273.1 44.8ZM260.2 29.8Q260.2 28.7 260.7 27.7Q261.2 26.8 262.0 26.1Q262.9 25.3 264.0 24.9Q265.1 24.5 266.5 24.5Q267.8 24.5 268.9 24.9Q270.0 25.3 270.8 26.1Q271.7 26.8 272.2 27.7Q272.6 28.7 272.6 29.8Q272.6 30.9 272.2 31.8Q271.7 32.8 270.8 33.5Q270.0 34.2 268.9 34.6Q267.8 35.0 266.5 35.0Q265.1 35.0 264.0 34.6Q262.9 34.2 262.0 33.5Q261.2 32.8 260.7 31.8Q260.2 30.9 260.2 29.8ZM295.8 41.7V69.9Q295.8 71.9 296.6 72.7Q297.3 73.5 298.7 73.5Q299.7 73.5 300.5 72.9Q301.3 72.3 301.9 71.6Q302.5 70.8 303.0 69.7L304.2 70.3Q303.6 71.5 302.9 72.9Q302.1 74.4 300.8 75.6Q299.5 76.9 297.5 77.7Q295.6 78.5 292.6 78.5Q290.9 78.5 289.4 78.0Q287.8 77.5 286.6 76.5Q285.4 75.4 284.7 73.8Q284.0 72.2 284.0 70.0V41.7H279.7V39.0Q280.8 39.0 282.7 38.4Q284.6 37.9 286.6 36.6Q288.6 35.3 290.3 33.1Q292.0 31.0 292.8 27.8H295.8V39.0H302.0Q305.1 39.0 305.1 38.0Q305.1 37.6 304.7 37.5Q304.3 37.3 303.8 37.1Q303.3 36.9 303.0 36.5Q302.6 36.1 302.6 35.3Q302.6 34.2 303.2 33.6Q303.9 33.0 305.0 33.0Q305.7 33.0 306.2 33.3Q306.7 33.6 307.0 34.0Q307.4 34.5 307.6 35.1Q307.7 35.7 307.7 36.3Q307.7 38.8 306.3 40.3Q304.9 41.7 301.7 41.7ZM320.3 60.5Q320.3 61.7 320.7 63.2Q321.1 64.6 321.8 66.0Q322.4 67.5 323.5 68.8Q324.5 70.1 325.8 71.1Q327.1 72.2 328.7 72.8Q330.3 73.4 332.2 73.4Q333.5 73.4 334.7 73.1Q335.8 72.8 336.8 72.2Q337.8 71.7 338.7 71.0Q339.6 70.3 340.5 69.5L341.5 70.4Q340.6 71.6 339.2 73.0Q337.9 74.4 335.9 75.7Q334.0 76.9 331.4 77.7Q328.8 78.5 325.5 78.5Q322.2 78.5 319.0 77.3Q315.9 76.1 313.5 73.7Q311.0 71.3 309.5 67.8Q308.1 64.2 308.1 59.4Q308.1 55.9 309.0 53.0Q309.8 50.1 311.3 47.8Q312.8 45.5 314.8 43.7Q316.8 42.0 319.1 40.8Q321.3 39.6 323.6 39.1Q325.9 38.5 328.0 38.5Q330.8 38.5 332.9 39.1Q335.0 39.7 336.4 40.7Q337.8 41.7 338.5 43.1Q339.2 44.4 339.2 45.9Q339.2 47.7 338.1 49.1Q337.1 50.6 335.4 51.6ZM328.0 52.8Q328.5 52.5 328.8 52.2Q329.1 51.9 329.3 51.5Q329.5 51.1 329.6 50.5Q329.7 49.9 329.7 49.1Q329.7 48.1 329.5 46.9Q329.3 45.8 328.8 44.8Q328.3 43.7 327.5 43.0Q326.8 42.4 325.7 42.4Q324.3 42.4 323.4 43.2Q322.4 44.0 321.8 45.3Q321.1 46.6 320.8 48.2Q320.4 49.9 320.2 51.6Q320.0 53.2 320.0 54.8Q320.0 56.3 320.0 57.4ZM371.6 51.6Q370.4 51.6 369.6 51.3Q368.8 50.9 368.3 50.3Q367.8 49.7 367.6 49.0Q367.4 48.2 367.4 47.4Q367.4 46.4 367.5 45.4Q367.6 44.5 367.5 43.7Q367.4 43.0 366.9 42.5Q366.4 42.0 365.2 42.0Q363.9 42.0 362.4 42.8Q360.9 43.6 359.7 45.2Q358.5 46.8 357.7 49.4Q356.9 52.0 356.9 55.6Q356.9 59.6 357.6 62.9Q358.3 66.2 359.8 68.5Q361.3 70.8 363.5 72.1Q365.7 73.4 368.7 73.4Q370.0 73.4 371.2 73.1Q372.4 72.8 373.5 72.2Q374.6 71.7 375.5 71.0Q376.5 70.3 377.4 69.5L378.4 70.4Q377.5 71.6 376.1 73.0Q374.8 74.4 372.8 75.7Q370.9 76.9 368.3 77.7Q365.7 78.5 362.4 78.5Q359.1 78.5 355.9 77.3Q352.8 76.0 350.3 73.5Q347.9 71.1 346.4 67.6Q345.0 64.1 345.0 59.7Q345.0 56.2 345.8 53.3Q346.7 50.4 348.2 48.0Q349.7 45.7 351.7 43.9Q353.7 42.1 355.9 40.9Q358.1 39.7 360.5 39.1Q362.8 38.5 364.9 38.5Q367.7 38.5 369.8 39.1Q371.9 39.8 373.3 40.8Q374.7 41.9 375.4 43.3Q376.0 44.7 376.0 46.2Q376.0 47.3 375.8 48.3Q375.5 49.3 374.9 50.0Q374.4 50.8 373.5 51.2Q372.7 51.6 371.6 51.6ZM401.4 58.3Q401.4 57.3 400.8 56.8Q400.2 56.3 399.3 56.3Q397.9 56.3 396.7 56.9Q395.5 57.5 394.6 58.7Q393.7 59.9 393.2 61.6Q392.6 63.4 392.6 65.7Q392.6 67.9 393.0 69.3Q393.3 70.8 393.8 71.6Q394.4 72.5 395.1 72.8Q395.8 73.2 396.6 73.2Q397.6 73.2 398.5 72.6Q399.4 72.1 400.0 71.3Q400.7 70.5 401.0 69.5Q401.4 68.6 401.4 67.6ZM395.4 41.6Q394.1 41.6 393.0 41.9Q391.9 42.2 391.1 42.7Q390.3 43.1 389.8 43.7Q389.4 44.2 389.4 44.7Q389.4 45.3 389.9 45.5Q390.5 45.8 391.3 46.1Q392.0 46.4 392.6 47.0Q393.2 47.6 393.2 48.8Q393.2 49.6 392.8 50.3Q392.5 51.0 392.0 51.5Q391.4 52.0 390.7 52.3Q389.9 52.6 389.1 52.6Q387.0 52.6 385.7 51.1Q384.4 49.7 384.4 47.3Q384.4 44.9 385.6 43.3Q386.8 41.6 388.8 40.6Q390.7 39.5 393.2 39.0Q395.7 38.5 398.2 38.5Q401.1 38.5 403.8 39.1Q406.5 39.8 408.6 41.2Q410.7 42.6 411.9 44.8Q413.2 46.9 413.2 50.0V71.5Q413.2 71.9 413.2 72.3Q413.2 72.7 413.4 73.0Q413.5 73.4 413.8 73.6Q414.2 73.8 414.7 73.8Q415.4 73.8 416.0 73.3Q416.6 72.8 417.0 72.3L418.0 73.1Q417.4 73.9 416.6 74.8Q415.8 75.8 414.7 76.6Q413.5 77.5 412.0 78.0Q410.5 78.6 408.6 78.6Q406.2 78.6 404.3 77.2Q402.4 75.8 401.8 72.8Q400.6 74.4 399.3 75.5Q398.0 76.6 396.6 77.3Q395.3 78.0 393.9 78.3Q392.5 78.6 391.1 78.6Q389.2 78.6 387.5 78.0Q385.8 77.5 384.5 76.2Q383.1 75.0 382.3 73.0Q381.5 71.0 381.5 68.2Q381.5 64.7 382.8 62.5Q384.2 60.3 386.4 58.8Q388.7 57.3 391.5 56.2Q394.3 55.1 397.3 54.0Q399.5 53.1 400.5 51.4Q401.5 49.6 401.5 47.8Q401.5 45.0 399.9 43.3Q398.2 41.6 395.4 41.6Z"/></svg></a>`;
const catLinks = () => `<div class="cats">${Object.values(CATS).map(c=>`<a href="/${c.slug}/">${esc(c.nome)}</a>`).join("")}</div>`;
const FOOTER = `<footer><div class="wrap"><p><strong>Navegue por categoria</strong></p>${catLinks()}<p style="margin-top:14px"><a href="/estados/">Ver oportunidades por estado →</a> · <a href="/guias/">Guias da Nuriteca →</a></p>
<p style="margin-top:22px">A Nuriteca reúne oportunidades gratuitas e leva você ao site oficial. Aqui não há inscrição nem cobrança. Confira sempre o edital.</p>
<p><a href="/">Página inicial</a> · <a href="https://www.instagram.com/nuriteca/" rel="noopener">@nuriteca no Instagram</a> · <a href="/contato/">Fale conosco</a> · <a href="/sobre/">Sobre</a> · <a href="/termos/">Termos de uso</a> · <a href="/privacidade/">Privacidade</a></p></div></footer>`;

// versão do tema-noite.css: muda só quando o arquivo muda
const TEMA_V = require("crypto").createHash("md5").update(fs.readFileSync(path.join(ROOT, "tema-noite.css"))).digest("hex").slice(0, 8);
// faixa noturna no alto de cada página: caminho, título, resumo e situação
const abertura = b => b.replace(/^(<nav class="crumbs">[\s\S]*?<\/nav>)\s*(?:<div class="arch"[^>]*><\/div>)?\s*(<div class="dq-jan[\s\S]*?<\/div>)?\s*(<h1>[\s\S]*?<\/h1>)(\s*<p class="meta">[\s\S]*?<\/p>)?(\s*<span class="status[\s\S]*?<\/span>)?/,
  (_, nav, jan, h1, meta, st) => `<div class="abre${jan ? " com-jan" : ""}">${nav}${jan || ""}<div class="abre-txt">${h1}${meta || ""}${st || ""}</div></div>`);
// janela com o prazo (enfeite: a data completa está em "Datas e prazos")
function janelaPrazo(o){
  if (!isOpen(o)) return "";
  const ab = parseDate(o.abertura, false), breve = !o.fluxoContinuo && ab && NOW < ab, d = o.fluxoContinuo ? null : (breve ? ab : parseDate(o.encerramento, true));
  if (!o.fluxoContinuo && !d) return "";
  const f = x => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...x }).format(d);
  const [t, a, b] = d ? [breve ? "abre em" : "até", f({ day: "2-digit" }), f({ month: "short" }).replace(".", "")] : ["", "Aberta", "o ano todo"];
  return `<div class="dq-jan${d ? "" : " sem-data"}" aria-hidden="true"><svg viewBox="0 0 100 124" preserveAspectRatio="none"><path d="M1 124V44C1 17.5 25.5 9 50 1C74.5 9 99 17.5 99 44V124" fill="none" stroke="#DDB967" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg><small>${t}</small><b>${a}</b><i>${b}</i></div>`;
}
function page({title, desc, url, body, ogType="website", noindex=false, jsonld=null, modified="", lang="pt-BR", locale="pt_BR"}){
  const ld = jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g,"\\u003c")}</script>` : "";
  return `<!DOCTYPE html>
<html lang="${lang}" data-theme="light"><head><meta charset="utf-8"><meta name="google-adsense-account" content="ca-pub-9947070003952894"><script defer src="/consentimento.js?v=1"></script><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${url}">${noindex ? `<meta name="robots" content="noindex,follow">` : `<meta name="robots" content="index,follow,max-image-preview:large">`}${modified ? `<meta property="article:modified_time" content="${esc(modified)}">` : ""}${ld}
<meta property="og:type" content="${ogType}"><meta property="og:site_name" content="Nuriteca"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:image" content="${SITE}/icon-512.png"><meta property="og:locale" content="${locale}">
<meta name="theme-color" content="#10283A">${ICON}${FONTS}<style>${CSS}</style><link rel="stylesheet" href="/tema-noite.css?v=${TEMA_V}"></head>
<body class="pag"><a class="pular" href="#conteudo">${{en:"Skip to content",es:"Ir al contenido",fr:"Aller au contenu"}[lang.slice(0,2)]||"Pular para o conteúdo"}</a><header class="top"><div class="wrap">${LOGO}<a class="back" href="/">Ver todas →</a></div></header>
<main class="wrap" id="conteudo" tabindex="-1">${abertura(body)}</main>${FOOTER}${BEACON}<script defer src="/popup.js?v=${POPUP_V}"></script></body></html>`;
}

// ---------- SEO de cada oportunidade ----------
// Campos opcionais no data.js para escrever à mão (têm prioridade sobre o texto automático):
//   seo: { titulo: "...", descricao: "...", intro: "...", sobre: "..." }
const hash = s => [...String(s)].reduce((h,c) => (h*31 + c.charCodeAt(0)) >>> 0, 7);
const pick = (o, arr) => arr[hash(o.id) % arr.length];
const lower1 = s => !s || /^.[A-ZÀ-Ý0-9]/.test(s) || /^[A-ZÀ-Ý][a-zà-ý]+ (de|do|da|dos|das) [A-ZÀ-Ý]/.test(s) && !/^(Curso|Cursos|Concurso|Seleção|Especialização|Programa|Bolsa|Mestrado|Doutorado|Processo)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
const noPeriod = s => String(s||"").trim().replace(/[.;:]+$/,"");
const vagasTxt = o => { let v = String(o.vagas||"").trim(); if(!ok(v) || /^ver |sem limite|ilimitad|conforme/i.test(v)) return "";
  let m = v.match(/^(\d[\d.]*)\s*\+\s*(\d[\d.]*\s*)?cadastro/i); if (m) return `${m[1]} vagas${m[2] ? ` e ${m[2].trim()} em cadastro reserva` : " e cadastro reserva"}`;
  m = v.match(/^(\d[\d.]*)\s+em\s+(.+)$/i); if (m) return `${m[1]} vagas em ${m[2]}`;
  if (/^\d[\d.]*$/.test(v)) return `${v} ${v === "1" ? "vaga" : "vagas"}`;
  m = v.match(/^(\d[\d.]*)\s*\((.+)\)$/); if (m) return `${m[1]} vagas ${m[2].toLowerCase()}`;
  return /vaga|bolsa/i.test(v) ? lower1(v) : ""; };
const isPaid = o => ok(o.taxa) && !/gratuit|isent|não há|sem taxa|ver site/i.test(o.taxa);
const ondeTxt = o => (o.municipio && /^(polos|provas|cerca)/i.test(o.municipio) ? lower1(o.municipio) + (o.estado !== "Nacional" && ESTADOS[o.estado] && !o.municipio.includes(ESTADOS[o.estado]) ? ` (${o.estado})` : "") : null) || (o.estado === "Nacional" ? (o.municipio && !/on-?line/i.test(o.municipio) ? o.municipio : (o.modalidade === "EAD" ? "on-line, para todo o Brasil" : "para todo o Brasil")) : (o.municipio && ESTADOS[o.estado] && o.municipio.includes(ESTADOS[o.estado]) ? o.municipio : [o.municipio, ESTADOS[o.estado] || o.estado].filter(Boolean).join(", ")));
const art = n => /^(prefeitura|universidade|fundação|secretaria|defensoria|câmara|polícia|escola|empresa|agência|assembleia|procuradoria|controladoria|faculdade|caixa|petrobras)/i.test(n) ? "A " : /^(instituto|tribunal|ministério|governo|banco|conselho|senado|centro|programa|serviço|departamento|hospital|comando|corpo|exército)/i.test(n) ? "O " : "";
const year = o => ((o.titulo.match(/20\d\d/) || [])[0]) || "";
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./,""); } catch(e) { return ""; } };
const KW = {
  concursos:   ["vagas, requisitos e inscrições", "salário, vagas e como se inscrever"],
  cursos:      ["como se inscrever e certificado", "inscrições, requisitos e certificado"],
  graduacao:   ["vagas e como se inscrever", "como entrar e prazos"],
  pos:         ["vagas, requisitos e inscrição", "como se inscrever e prazos"],
  stricto:     ["seleção, requisitos e inscrições", "como se inscrever e prazos"],
  bolsas:      ["quem pode e como se candidatar", "requisitos e prazo"],
  descontos:   ["como funciona e quem pode", "requisitos e prazo"],
  intercambio: ["quem pode e como se candidatar", "requisitos, bolsa e prazo"],
  carreira:    ["requisitos e inscrições", "quem pode e como se inscrever"],
};
function seoTitle(o){
  if (o.seo && o.seo.titulo) { let t = o.seo.titulo; if (t.length <= 54) return `${t} | Nuriteca`;
    // o Google corta perto de 65 letras: sai primeiro o que está entre parênteses, depois o complemento após os dois-pontos
    if (t.length > 65) t = t.replace(/\s*\([^)]*\)\s*$/, ""); if (t.length > 65 && t.indexOf(":") > 24) t = t.slice(0, t.indexOf(":")); return t; }
  const t = o.titulo.replace(/\s*\((edital|edital nº)[^)]*\)\s*$/i, "").trim();
  for (const kw of [pick(o, KW[o.categoria] || KW.cursos), ...(KW[o.categoria] || [])]) {
    const full = `${t}: ${kw} | Nuriteca`; if (full.length <= 72) return full;
  }
  return `${o.titulo} | Nuriteca`;
}
function seoDesc(o){
  if (o.seo && o.seo.descricao) return status(o).cls === "closed" ? o.seo.descricao.replace(/([Ii])nscrições (?:abertas )?(?:vão )?até (?:o dia )?(\d{2}\/\d{2})/, "$1nscrições encerradas em $2") : o.seo.descricao;
  const st = status(o), v = vagasTxt(o);
  const prazo = o.fluxoContinuo ? "Inscrições abertas o ano todo." : (o.encerramento && st.cls !== "closed" ? `Inscrições até ${fmtShort(o.encerramento)}.` : (st.cls === "closed" ? "Inscrições encerradas." : ""));
  return cut([`${o.titulo}${v ? `: ${v}` : ""}.`, prazo, o.descricao].filter(Boolean).join(" "), 158);
}
function autoIntro(o){
  if (o.seo && o.seo.intro) return o.seo.intro;
  if (suspensa(o)) return `Atenção: esta seleção está suspensa e não recebe inscrições agora. ${art(String(o.instituicao).split(" · ")[0])}${String(o.instituicao).split(" · ")[0]} ainda não divulgou uma nova data. Veja abaixo o motivo e o que já se sabe.`;
  const st = status(o), v = vagasTxt(o), onde = ondeTxt(o), y = year(o);
  const prazo = o.fluxoContinuo ? "com inscrições abertas o ano todo" : (st.cls === "closed" ? `com inscrições encerradas em ${fmtDate(o.encerramento)}` : st.cls === "soon" ? `com inscrições a partir de ${fmtDate(o.abertura)}` : (o.encerramento ? `com inscrições até ${fmtDate(o.encerramento)}` : ""));
  const NO = {AC:"no",AP:"no",AM:"no",BA:"na",CE:"no",DF:"no",ES:"no",MA:"no",PA:"no",PB:"na",PR:"no",PI:"no",RJ:"no",RN:"no",RS:"no",TO:"no"};
  const prep = onde && onde === ESTADOS[o.estado] ? (NO[o.estado] || "em") : "em";
  const fatos = [v, onde && `${prep} ${onde}`.replace(/^em on-line/, "on-line").replace(/^em para todo/, "para todo"), prazo].filter(Boolean).join(", ");
  const nome = o.titulo.replace(/\s*\([^)]*\)\s*$/, "");
  const F = fatos ? `, ${fatos}` : "", Fc = fatos ? (nome.includes(":") ? `. Em resumo: ${fatos}` : `: ${fatos}`) : "", inst = String(o.instituicao).split(" · ")[0], siglas = (inst.match(/\(([^)]+)\)/g) || []).map(x => x.slice(1, -1)), semInst = [inst.split(/[ (,·]/)[0], ...siglas].some(t => t && o.titulo.toLowerCase().includes(t.toLowerCase()));
  const quem = semInst ? "" : ` Quem oferece: ${inst}.`;
  const hooks = {
    concursos: [
      `${art(inst)}${inst} ${st.cls === "soon" ? "vai abrir inscrições" : st.cls === "closed" ? "teve seleção" : "está com seleção aberta"}${Fc}. ${st.cls === "closed" ? "Abaixo ficam registrados os requisitos, a taxa e as datas." : `Nesta página você confere quem pode participar, os requisitos, a taxa${o.linkInscricao ? " e o link oficial de inscrição" : " e como se inscrever"}.`}`,
      `${st.cls === "closed" ? "Quer saber como foi" : "Procurando informações sobre"} ${/^(sele|prova|especializ|bolsa|chamada|resid|olimp|gradua|vaga)/i.test(nome) ? "a" : "o"} ${lower1(nome)}? Em resumo${Fc || ": veja abaixo os detalhes"}. ${st.cls === "closed" ? "Abaixo ficam registrados os requisitos e as datas." : "Abaixo estão requisitos, prazos e como se inscrever."}`,
    ],
    cursos: [
      semInst ? `Quer estudar de graça${/certific/i.test(o.certificacao||"") ? " e ainda ganhar certificado" : ""}? ${nome}${Fc}.` : `Quer estudar de graça${/certific/i.test(o.certificacao||"") ? " e ainda ganhar certificado" : ""}? ${art(inst)}${inst} oferece ${lower1(nome)}${F}.`,
      `${nome}${Fc}.${quem} Veja como funciona e como se inscrever.`,
    ],
    graduacao: [
      `Dá para fazer faculdade pública e gratuita${o.modalidade === "EAD" ? " a distância" : ""}: ${inst} está selecionando alunos${F}.`.replace(": "+inst, ": "+art(inst).toLowerCase()+inst),
      `${nome}${Fc}.${quem} Veja quem pode participar e como se inscrever.`,
    ],
    pos: [
      `Procurando pós-graduação gratuita? ${art(inst)}${inst} abriu seleção${F}.`,
      `${nome}: especialização sem mensalidade${F}.${quem}`,
    ],
    stricto: [ `Seleção aberta para mestrado ou doutorado: ${lower1(nome)}${F}.${quem}` ],
    bolsas: [ `${nome}${Fc}.${quem} Veja quem pode se candidatar e como.` ],
    descontos: [ `${nome}${Fc}.${quem} Veja quem pode participar e como.` ],
    intercambio: [
      `Estudar fora sem pagar tudo do próprio bolso é possível. ${nome}${Fc}.`,
      `${nome}${Fc}. Veja requisitos, o que a bolsa cobre e o prazo.`,
    ],
    carreira: [ `${art(inst)}${inst} abriu inscrições para ${lower1(nome)}${F}. Veja requisitos, benefícios e como se candidatar.` ],
  };
  return pick(o, hooks[o.categoria] || hooks.cursos);
}
function autoSobre(o){
  const p = [];
  if (ok(o.modalidade) || ok(o.area)) p.push(`${ok(o.modalidade) ? `A oportunidade é ${o.modalidade === "EAD" ? "a distância (EaD)" : lower1(o.modalidade)}` : "A oportunidade"}${ok(o.area) && !/divers[ao]s|vári[ao]s/i.test(o.area) ? `, na área de ${lower1(o.area)}` : ""}${o.subtipo ? ` (${lower1(o.subtipo)})` : ""}.`);
  if (isPaid(o)) p.push(`A taxa de inscrição é ${/^de /i.test(o.taxa) ? noPeriod(o.taxa).replace(/^De /, "de ") : "de " + noPeriod(o.taxa)}${/gratuito/i.test(o.gratuidade||"") ? ", mas o curso em si é gratuito" : ""}.`);
  else if (/gratuit/i.test((o.taxa||"") + (o.gratuidade||""))) p.push("A inscrição é gratuita.");
  if (ok(o.certificacao) && !/não se aplica/i.test(o.certificacao)) p.push(/^certificad|^diploma/i.test(o.certificacao) ? `${noPeriod(o.certificacao)}.` : `Certificado: ${lower1(noPeriod(o.certificacao))}.`);
  return p.join(" ");
}
function howTo(o){
  const st = status(o), host = hostOf(o.linkInscricao || o.siteOficial || o.linkEdital);
  const steps = [];
  if (suspensa(o)) return ["Não pague taxa nem faça inscrição agora: a seleção está suspensa.", `Acompanhe os avisos ${host ? `no site oficial (${host})` : "no site oficial"}.`, "Quando reabrir, leia o edital atualizado antes de se inscrever: datas e regras podem mudar."];
  if (st.cls === "closed") return [o.linkEdital ? "O edital (link abaixo) continua valendo para quem se inscreveu: é nele que estão as fases e os recursos." : "Quem se inscreveu deve acompanhar as fases e os resultados na página da instituição.", "Quem perdeu o prazo pode usar os requisitos desta página para se preparar para uma próxima edição.", "Não pague nada a quem prometer inscrição fora do prazo."];
  steps.push(o.linkEdital ? "Leia o edital completo (link abaixo): ele é o documento que vale, com todas as regras." : "Leia o edital ou as regras completas no site oficial antes de se inscrever.");
  if (ok(o.escolaridade) || ok(o.prerequisitos)) steps.push(`Confira se você cumpre os requisitos${ok(o.escolaridade) ? `, como a escolaridade exigida (${lower1(noPeriod(o.escolaridade))})` : ""}.`);
  if (isPaid(o)) steps.push(`Separe o valor da taxa (${noPeriod(o.taxa)}).${ok(o.isencao) && !/não se aplica|conforme o edital/i.test(o.isencao) ? ` Isenção: ${lower1(noPeriod(o.isencao))}.` : " Veja no edital se você tem direito à isenção."}`);
  if (ok(o.documentos) && !/^os listados no edital/i.test(o.documentos)) steps.push(`Tenha em mãos: ${lower1(noPeriod(o.documentos))}.`);
  if (st.cls !== "closed") steps.push(`Faça a inscrição ${host ? `pelo site oficial (${host})` : "pelo site oficial"}${o.fluxoContinuo ? ", que fica aberto o ano todo" : (o.encerramento ? `, até ${fmtDate(o.encerramento)}` : "")}.`);
  steps.push("Guarde o comprovante e acompanhe as próximas etapas e resultados pelo site oficial.");
  return steps;
}
const EDU = { cursos:1, graduacao:1, pos:1, stricto:1 };
function itemJsonLd(o){
  const c = CATS[o.categoria], url = SITE + itemUrl(o);
  const crumbs = { "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Início", item: SITE + "/" },
    { "@type": "ListItem", position: 2, name: c.nome, item: `${SITE}/${c.slug}/` },
    { "@type": "ListItem", position: 3, name: o.titulo, item: url } ] };
  const pageLd = { "@type": "WebPage", "@id": url, url, name: o.titulo, description: seoDesc(o), inLanguage: "pt-BR",
    dateModified: o.verificadoEm || o.criadoEm, datePublished: o.criadoEm || o.verificadoEm, isPartOf: { "@type": "WebSite", name: "Nuriteca", url: SITE + "/" } };
  const graph = [crumbs, pageLd];
  if (EDU[o.categoria]) {
    graph.push({ "@type": "Course", name: o.titulo, description: cut(o.descricao, 300), url, inLanguage: "pt-BR",
      provider: { "@type": "Organization", name: o.instituicao, ...(o.siteOficial || o.linkInscricao ? { sameAs: o.siteOficial || o.linkInscricao } : {}) },
      ...(/gratuit/i.test((o.gratuidade||"")+(o.taxa||"")) ? { isAccessibleForFree: true } : {}) });
  }
  if (o.seo && o.seo.faq && o.seo.faq.length) graph.push({ "@type": "FAQPage", mainEntity: o.seo.faq.map(f => ({ "@type": "Question", name: f.p, acceptedAnswer: { "@type": "Answer", text: f.r } })) });
  const vaga = jobPostingLd(o, url);
  if (vaga) graph.push(vaga);
  return { "@context": "https://schema.org", "@graph": graph };
}
// Vagas do Google (JobPosting): programas de estágio, trainee e jovem aprendiz com prazo definido e ainda abertos,
// e, desde 04/12/2026, concursos e seletivos de cargo único (uma área e um nível de escolaridade), com número de vagas
// e salário informados. Concursos com vários cargos ficam de fora: o Google pede uma vaga por página.
function concursoCargoUnico(o){
  if (o.categoria !== "concursos") return false;
  const vagas = o.vagas || "";
  if (!/^\s*\d/.test(vagas) || /^\s*[\d.]+\s*(vagas\s*)?em cadastro/i.test(vagas)) return false;
  if (!/R\$\s?[\d.]+/.test([o.descricao, o.gratuidade, o.vagas].join(" "))) return false;
  return !/divers|vári|conforme|todos os n|,|\be\b/i.test([o.area, o.escolaridade].join(" | ").replace(/Ensino /gi, ""));
}
function salarioLd(o){
  const num = t => Number(t.replace(/\./g, "").replace(",", "."));
  const m = [o.descricao, o.gratuidade].join(" ").match(/R\$\s?([\d.]+(?:,\d{2})?)(?:\s*(?:a|até)\s*R\$\s?([\d.]+(?:,\d{2})?))?/);
  if (!m) return null;
  const min = num(m[1]), max = m[2] ? num(m[2]) : null;
  if (!(min >= 500)) return null; // valores por hora ou por aula: melhor não informar do que informar errado
  return { "@type": "MonetaryAmount", currency: "BRL", value: { "@type": "QuantitativeValue", ...(max && max > min ? { minValue: min, maxValue: max } : { value: min }), unitText: "MONTH" } };
}
const SIGLAS_UF = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
function jobPostingLd(o, url){
  const concurso = concursoCargoUnico(o);
  if ((o.categoria !== "carreira" && !concurso) || o.fluxoContinuo || !o.encerramento || !isOpen(o)) return null;
  const tipo = concurso ? (/seletiv|tempor|designa/i.test((o.subtipo||"") + " " + o.titulo) ? ["TEMPORARY"] : ["FULL_TIME"])
    : /trainee/i.test(o.subtipo||"") ? ["FULL_TIME"] : /aprendiz/i.test(o.subtipo||"") ? ["PART_TIME"] : ["INTERN"];
  const salario = concurso ? salarioLd(o) : null;
  const fim = o.encerramento.length === 10 ? `${o.encerramento}T23:59:00-03:00` : `${o.encerramento}:00-03:00`;
  const inicio = (o.abertura || o.criadoEm || o.verificadoEm || "").slice(0, 10);
  const uf = SIGLAS_UF.includes(o.estado) ? o.estado : "";
  const cidade = ok(o.municipio) && !/[,;()]|\be\b|estados|todo|on-?line|remoto|nacional|conforme|vaga|divers|vári|a definir|brasil/i.test(o.municipio) ? o.municipio : "";
  const descr = [o.descricao, ok(o.prerequisitos) && `Requisitos: ${o.prerequisitos}`, ok(o.gratuidade) && `Remuneração e benefícios: ${o.gratuidade}`,
    ok(o.modalidade) && `Modalidade: ${o.modalidade}`].filter(Boolean).map(t => `<p>${esc(t)}</p>`).join("");
  return { "@type": "JobPosting", title: o.titulo.replace(/\s*\([^)]*\)\s*$/, ""), description: descr, url,
    ...(inicio ? { datePosted: inicio } : {}), validThrough: fim, employmentType: tipo, directApply: false, ...(salario ? { baseSalary: salario } : {}),
    hiringOrganization: { "@type": "Organization", name: String(o.instituicao).split(" · ")[0].replace(/\s*\([a-zà-ú][^)]*\)\s*$/, ""),
      ...(o.siteOficial && !/ciadeestagios|academiadouniversitario|gupy|99jobs|eureca|vagas\.com|instagram|linkedin|ciee|nube/i.test(o.siteOficial) ? { sameAs: o.siteOficial } : {}) },
    jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", ...(cidade ? { addressLocality: cidade } : {}), ...(uf ? { addressRegion: uf } : {}), addressCountry: "BR" } } };
}
function related(o, n = 6){
  // Abertas da mesma categoria primeiro; se faltar, completa com abertas de outras categorias do mesmo estado ou área.
  const abertas = DATA.filter(x => x.id !== o.id && isOpen(x));
  const fim = x => parseDate(x.encerramento, true) || Infinity;
  const score = x => (x.estado === o.estado ? 2 : 0) + (x.area && x.area === o.area ? 1 : 0) + (x.estado === "Nacional" ? 0.5 : 0);
  const ord = (a,b) => score(b) - score(a) || fim(a) - fim(b);
  const same = abertas.filter(x => x.categoria === o.categoria).sort(ord);
  const outras = abertas.filter(x => x.categoria !== o.categoria && score(x) >= 1).sort(ord);
  return same.concat(outras).slice(0, n);
}
function guidesFor(o){
  const txt = [o.titulo, o.descricao, o.area, o.subtipo].join(" ");
  const fit = g => { const a = g.abertos;
    if (a && a.estrangeiros) return o.estrangeiros ? 2 : 0;
    if (a && a.categoria === o.categoria && (!a.filtro || a.filtro.test(txt)) && (!a.subtipo || a.subtipo.test(o.subtipo||""))) return 2;
    if (a && a.filtro && a.filtro.test(txt)) return 2;
    return (g.categorias || []).includes(o.categoria) && !(a && (a.filtro || a.subtipo)) ? 1 : 0; };
  return GUIAS.map(g => ({ g, n: fit(g) })).filter(r => r.n).sort((x,y) => y.n - x.n).slice(0, 3).map(r => r.g);
}
function closedLong(o){ const e = parseDate(o.encerramento, true); return !o.fluxoContinuo && e && (NOW - e) > 90*864e5; }

function itemPage(o){
  const c = CATS[o.categoria], st = status(o);
  const sec = (title, rows) => { rows = rows.filter(([,v]) => ok(v)); return rows.length ? `<h2>${esc(title)}</h2><dl>${rows.map(([k,v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : ""; };
  const sobreExtra = (o.seo && o.seo.sobre) || autoSobre(o);
  // inscrição encerrada: some o botão de inscrição, para ninguém ser levado a uma seleção que já acabou
  const enc = st.cls === "closed" && !suspensa(o);
  const btns = [
    enc && o.linkInscricao && !o.linkEdital && !o.siteOficial && `<a class="btn ghost" href="${esc(o.linkInscricao)}" rel="noopener" target="_blank">Página oficial da seleção</a>`,
    !enc && o.linkInscricao && `<a class="btn" href="${esc(o.linkInscricao)}" rel="noopener" target="_blank">Ir para a inscrição oficial</a>`,
    o.linkEdital && `<a class="btn ghost" href="${esc(o.linkEdital)}" rel="noopener" target="_blank">Ler o edital</a>`,
    o.siteOficial && `<a class="btn ${o.linkInscricao || enc ? "ghost" : ""}" href="${esc(o.siteOficial)}" rel="noopener" target="_blank">Site oficial</a>`,
  ].filter(Boolean).join("");
  const rel = related(o), guias = guidesFor(o);
  const body = `<nav class="crumbs"><a href="/">Início</a> › <a href="/${c.slug}/">${esc(c.nome)}</a></nav>
${janelaPrazo(o)}
<h1>${esc((o.seo && o.seo.h1) || o.titulo)}</h1>
<p class="meta">${esc([o.instituicao, o.subtipo].filter(Boolean).join(" · "))}</p>
<span class="status ${st.cls}">${esc(st.txt)}</span>
${!isOpen(o) && rel.length ? `<div class="aviso"><p>Esta oportunidade já encerrou. Veja estas, que estão com inscrições abertas:</p><ul class="list">${rel.slice(0,3).map(listItem).join("")}</ul></div>` : ""}
<p class="intro">${esc(autoIntro(o))}</p>
<h2>Sobre ${{concursos:"o concurso",cursos:"o curso",graduacao:"a graduação",pos:"a pós-graduação",stricto:"a seleção",bolsas:"a bolsa",descontos:"a oportunidade",intercambio:"o programa",carreira:"o programa"}[o.categoria] || "a oportunidade"}</h2>
<p class="desc">${esc(o.descricao)}</p>${sobreExtra ? `<p>${esc(sobreExtra)}</p>` : ""}
${(o.seo && o.seo.secoes || []).map(x => `<h2>${esc(x.titulo)}</h2>${[].concat(x.texto).map(t => `<p>${esc(t)}</p>`).join("")}`).join("")}
${sec("Quem pode participar", [["Requisitos", /^confira os requisitos completos no edital/i.test(o.prerequisitos||"") ? "" : o.prerequisitos], ["Escolaridade", o.escolaridade], ["Onde", ondeTxt(o)], ["Modalidade", o.modalidade]])}
${sec("Vagas, benefícios e certificado", [["Vagas", o.vagas], ["Área", /diversas/i.test(o.area||"") ? "" : o.area], ["Custo", o.gratuidade && !/^gratuito$/i.test(o.gratuidade) ? o.gratuidade : (/gratuit/i.test(o.gratuidade||"") ? "Gratuito" : "")], ["Certificado", o.certificacao && !/não se aplica/i.test(o.certificacao) ? o.certificacao : ""]])}
${sec("Datas e prazos", [["Abertura das inscrições", o.abertura ? fmtDate(o.abertura) : ""], ["Fim das inscrições", o.fluxoContinuo ? "Fluxo contínuo" : (o.encerramento ? fmtDate(o.encerramento) : "")], ["Situação", st.txt], ["Taxa de inscrição", o.taxa], ["Isenção da taxa", o.isencao && !/não se aplica/i.test(o.isencao) ? o.isencao : ""]])}
<h2>${enc ? "Para as próximas etapas" : "Como se inscrever"}</h2>
<ol class="steps">${howTo(o).map(x => `<li>${esc(x)}</li>`).join("")}</ol>
<div class="btns">${btns}<a class="btn ghost" href="/#op-${esc(o.id)}">Salvar na Nuriteca</a></div>
<p class="note">${enc ? "Esta seleção já encerrou, por isso a página não tem botão de inscrição." : "A inscrição é feita só no site oficial da instituição."} Datas podem ser prorrogadas ou mudar: confira sempre o edital.${o.fonte ? ` Fonte da informação: <a href="${esc(o.fonte)}" rel="noopener nofollow" target="_blank">${esc(hostOf(o.fonte))}</a>${o.fonteTipo === "oficial" ? " (fonte oficial)" : ""}.` : ""}</p>
${(o.seo && o.seo.faq || []).length ? `<h2>Perguntas frequentes</h2>${o.seo.faq.map(f => `<h3>${esc(f.p)}</h3><p>${esc(f.r)}</p>`).join("")}` : ""}
<p class="upd">Última atualização: ${esc(fmtDate(o.verificadoEm || o.criadoEm || ""))}</p>
${rel.length ? `<h2>${isOpen(o) ? "Aproveite e veja também" : "Outras oportunidades abertas"}</h2><ul class="list">${rel.map(listItem).join("")}</ul>` : ""}
${guias.length ? `<h2>Leia também</h2><ul class="list">${guias.map(g => `<li><a href="/guias/${g.slug}/"><strong>${esc(g.titulo)}</strong><span>Guia da Nuriteca</span></a></li>`).join("")}</ul>` : ""}
<p style="margin-top:22px"><a href="/${c.slug}/">Ver todas em ${esc(c.nome.toLowerCase())} →</a>${o.estado && o.estado !== "Nacional" && ESTADOS[o.estado] ? ` · <a href="/estados/${slugify(ESTADOS[o.estado])}/">Oportunidades em ${esc(ESTADOS[o.estado])} →</a>` : ""}</p>`;
  return page({ title: seoTitle(o), desc: seoDesc(o), url: itemUrl(o), body, ogType: "article", noindex: closedLong(o), jsonld: itemJsonLd(o), modified: o.verificadoEm || "" });
}

function redirectPage(to){
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Página movida | Nuriteca</title><link rel="canonical" href="${SITE}${to}"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0; url=${to}"></head><body><p>Esta página mudou de endereço: <a href="${to}">${SITE}${to}</a></p></body></html>`;
}

function listItem(o){
  const st = status(o);
  const where = o.estado === "Nacional" ? "Brasil todo" : [o.municipio, o.estado].filter(Boolean).join(" · ");
  return `<li><a href="${itemUrl(o)}"><strong>${esc(o.titulo)}</strong><span>${esc([o.instituicao, where].filter(Boolean).join(" · "))} · ${esc(st.txt)}</span></a></li>`;
}

// ---------- concursos: organizados por estado, com filtros ----------
const semAc = s => String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const tipoConc = o => /concurso/.test(semAc(o.subtipo) || semAc(o.titulo)) ? "concurso" : "seletivo";
// níveis de escolaridade; vazio = o edital não detalha (aparece em todos os filtros)
function niveis(o){
  const t = semAc(o.escolaridade), n = new Set();
  if (/todos os niveis/.test(t) || /(fundamental|alfabetizad\w*)[^,]* a superior/.test(t)) return ["f","m","t","s"];
  if (/medio a superior/.test(t)) return ["m","t","s"];
  if (/fundamental|alfabetiz/.test(t)) n.add("f"); if (/medio/.test(t)) n.add("m"); if (/tecnic/.test(t)) n.add("t");
  if (/superior|gradua|licencia|mestrado|doutorado|bacharel/.test(t)) n.add("s");
  return [...n];
}
function areasConc(o){
  const t = semAc([o.area, o.titulo].join(" ")), n = [];
  if (/varias areas|varios cargos|diversas|diversos cargos/.test(t)) return [];
  if (/educa|profess|docen|pedagog|magisterio|ensino/.test(t)) n.push("educacao");
  if (/saude|medic|enferm|farmac|odonto|psicol|endemia|fisioter|nutric/.test(t)) n.push("saude");
  if (/admin|contab|jurid|direito|advoca|controle interno|fiscal|tribut|gestao/.test(t)) n.push("adm");
  if (/seguranca|polic|guarda|militar|bombeir|marinha|exercito|aeronautica/.test(t)) n.push("seguranca");
  return n.length ? n : ["outras"];
}
const NIVEL = { f: "fundamental", m: "médio", t: "técnico", s: "superior" };
function vagasCurto(o){ const v = String(o.vagas||"").trim(), m = v.match(/^(\d[\d.]*)/); if (m) return `${m[1]} ${m[1] === "1" ? "vaga" : "vagas"}${/cadastro|\bcr\b/i.test(v) ? " + reserva" : ""}`; return /cadastro/i.test(v) ? "Cadastro reserva" : ""; }
function linhaConc(o){
  const st = status(o), ab = st.cls === "soon", d = ab ? o.abertura : o.encerramento, nv = niveis(o);
  const data = o.fluxoContinuo || !d ? `<b>—</b><i>${o.fluxoContinuo ? "contínuo" : "sem data"}</i>` : `<small>${ab ? "abre" : "até"}</small><b>${d.slice(8,10)}</b><i>${MESES[+d.slice(5,7)-1]}</i>`;
  const inf = [vagasCurto(o), nv.length ? "Nível " + nv.map(n => NIVEL[n]).join(", ").replace(/, ([^,]*)$/, " e $1") : ""].filter(Boolean);
  return `<li data-uf="${esc(o.estado)}" data-t="${tipoConc(o)}" data-n="${nv.join("")}" data-a="${areasConc(o).join(" ")}" data-d="${esc(o.fluxoContinuo ? "" : d || "")}"${ab ? ' data-ab="1"' : ""}><a href="${itemUrl(o)}"><span class="cq-dt">${data}</span><span class="cq-tx"><strong>${esc(o.titulo)}</strong><span>${esc([o.instituicao, o.estado === "Nacional" ? "Brasil" : o.estado].filter(Boolean).join(" · "))}</span><span class="cq-inf"><em class="${tipoConc(o)}">${tipoConc(o) === "concurso" ? "Concurso" : "Processo seletivo"}</em>${inf.map(x => `<span>${esc(x)}</span>`).join("")}</span></span></a></li>`;
}
function listaConcursos(abertas, fechadas){
  const ufs = [...new Set(abertas.map(o => o.estado))].filter(u => u !== "Nacional" && ESTADOS[u]).sort((a,b) => ESTADOS[a].localeCompare(ESTADOS[b], "pt"));
  const nac = abertas.filter(o => o.estado === "Nacional" || !ESTADOS[o.estado]);
  const grupo = (id, nome, l, aberto) => `<details class="cq-g" id="${id}"${aberto ? " open" : ""}><summary><h2>${esc(nome)}</h2><span class="cq-n">${l.length}</span></summary><ul>${l.map(linhaConc).join("")}</ul></details>`;
  const sel = (id, rot, ops) => `<label>${rot}<select id="${id}">${ops.map(([v,t]) => `<option value="${v}">${esc(t)}</option>`).join("")}</select></label>`;
  return `<p class="cq-teste">Não sabe por onde começar? <a href="/teste-concurso/">Descubra em 10 perguntas qual concurso combina com você</a>.</p><form class="cq-f" id="cq-f">
${sel("cq-uf", "Estado", [["", "Todos"], ...(nac.length ? [["Nacional", "Brasil todo"]] : []), ...ufs.map(u => [u, ESTADOS[u]])])}
${sel("cq-n", "Escolaridade", [["", "Todas"], ["f", "Fundamental"], ["m", "Médio"], ["t", "Técnico"], ["s", "Superior"]])}
${sel("cq-a", "Área", [["", "Todas"], ["educacao", "Educação"], ["saude", "Saúde"], ["adm", "Administrativa e jurídica"], ["seguranca", "Segurança"], ["outras", "Outras"]])}
${sel("cq-t", "Tipo", [["", "Todos"], ["concurso", "Concurso"], ["seletivo", "Processo seletivo"]])}
${sel("cq-o", "Organizar por", [["uf", "Estado"], ["prazo", "Prazo"]])}
</form>
<div class="cq-res"><span id="cq-res" role="status">${abertas.length} concursos e seleções, contando os previstos</span><button type="button" id="cq-x" hidden>Limpar filtros</button></div>
<p class="cq-dica" id="cq-dica" hidden>Quando o edital não detalha a escolaridade ou a área, ele aparece em qualquer filtro.</p>
<div id="cq-l">${nac.length ? grupo("brasil", "Brasil todo", nac, true) : ""}${ufs.map(u => grupo(u.toLowerCase(), ESTADOS[u], abertas.filter(o => o.estado === u))).join("")}</div>
${fechadas.length ? `<details class="cq-g cq-fim"><summary><h2>Encerradas recentemente</h2><span class="cq-n">${fechadas.length}</span></summary><ul class="list">${fechadas.map(listItem).join("")}</ul></details>` : ""}
<script>(function(){
var $=function(i){return document.getElementById(i)},L=$("cq-l"),orig=[].slice.call(L.children),its=[].slice.call(L.querySelectorAll("li")),casa=its.map(function(li){return li.parentNode});
var hoje=function(){return new Date(Date.now()-108e5).toISOString().slice(0,10)};
function dias(d){return Math.round((Date.parse(d.slice(0,10))-Date.parse(hoje()))/864e5)}
function novo(nome,l){var d=document.createElement("details");d.className="cq-g";d.innerHTML='<summary><h2></h2><span class="cq-n"></span></summary><ul></ul>';d.querySelector("h2").textContent=nome;l.forEach(function(x){d.querySelector("ul").appendChild(x)});return d}
function aplica(){
  var f={uf:$("cq-uf").value,n:$("cq-n").value,a:$("cq-a").value,t:$("cq-t").value},algum=f.uf||f.n||f.a||f.t,tot=0;
  its.forEach(function(li){var s=li.dataset,ok=(!f.uf||s.uf===f.uf)&&(!f.n||!s.n||s.n.indexOf(f.n)>-1)&&(!f.a||!s.a||s.a.split(" ").indexOf(f.a)>-1)&&(!f.t||s.t===f.t);
    if(ok&&s.d&&!s.ab&&Date.parse((s.d.length>10?s.d:s.d+"T23:59")+":00-03:00")<Date.now())ok=false;li.hidden=!ok;if(ok)tot++});
  L.textContent="";
  if($("cq-o").value==="prazo"){
    var G=[["Terminam hoje",[]],["Terminam nos próximos 7 dias",[]],["Terminam nos próximos 30 dias",[]],["Terminam depois",[]],["Ainda vão abrir",[]],["Previstos, ainda sem data",[]]];
    its.slice().sort(function(a,b){return (a.dataset.d||"9").localeCompare(b.dataset.d||"9")}).forEach(function(li){var s=li.dataset,k=!s.d?5:s.ab?4:dias(s.d)<=0?0:dias(s.d)<=7?1:dias(s.d)<=30?2:3;G[k][1].push(li)});
    G.forEach(function(x){if(x[1].length)L.appendChild(novo(x[0],x[1]))});
  }else{its.forEach(function(li,i){casa[i].appendChild(li)});orig.forEach(function(d){L.appendChild(d)})}
  var gs=[].slice.call(L.children),vis=gs.filter(function(d){var n=d.querySelectorAll("li:not([hidden])").length;d.querySelector(".cq-n").textContent=n;d.hidden=!n;return n});
  if(algum||$("cq-o").value==="prazo")vis.forEach(function(d,i){d.open=vis.length<4||i===0});
  $("cq-res").textContent=tot?tot+(tot===1?" concurso ou seleção":" concursos e seleções")+(algum?"":", contando os previstos"):"Nenhum aberto com esses filtros agora";
  $("cq-x").hidden=!algum;$("cq-dica").hidden=!(f.n||f.a);
}
function ancora(){var h=location.hash.slice(1).toLowerCase();if(!h)return;var d=orig.filter(function(x){return x.id===h})[0];if(d){$("cq-uf").value=h==="brasil"?"Nacional":h.toUpperCase();aplica();$("cq-f").scrollIntoView()}}
$("cq-f").addEventListener("change",aplica);$("cq-f").addEventListener("submit",function(e){e.preventDefault()});
$("cq-x").addEventListener("click",function(){["cq-uf","cq-n","cq-a","cq-t"].forEach(function(i){$(i).value=""});orig.forEach(function(d,i){d.open=i===0});aplica()});
window.addEventListener("hashchange",ancora);aplica();ancora();
})();</script>`;
}

function catPage(key){
  const c = CATS[key];
  const items = DATA.filter(o => o.categoria === key);
  const byEnd = (a,b) => ((parseDate(a.encerramento,true)||Infinity) - (parseDate(b.encerramento,true)||Infinity));
  const abertas = items.filter(isOpen).sort(byEnd), fechadas = items.filter(o => !isOpen(o));
  const url = `/${c.slug}/`;
  const desc = key === "intercambio" ? cut(`Intercâmbios gratuitos e com bolsa integral para brasileiros, do ensino médio ao doutorado. ${abertas.length} programas abertos, com prazo e link oficial.`, 158) : cut(`${c.titulo} no Brasil todo, com prazo, requisitos e link oficial. ${abertas.length} oportunidades conferidas pela Nuriteca.`, 158);
  const body = `<nav class="crumbs"><a href="/">Início</a> › ${esc(c.nome)}</nav>
<div class="arch" style="background:linear-gradient(180deg,${c.cor}cc,${c.cor})"></div>
<h1>${esc(c.titulo)}</h1>
${c.intro || ""}<p class="meta">Lista conferida pela Nuriteca, com link para o site oficial de cada oportunidade. Atualizada em ${fmtDate(new Date(NOW.getTime()-3*3600e3).toISOString().slice(0,10))}.</p>
${key === "concursos" && abertas.length ? listaConcursos(abertas, fechadas) : abertas.length ? `<ul class="list">${abertas.map(listItem).join("")}</ul>` : `<p class="note">Nenhuma oportunidade aberta nesta categoria agora. Volte em breve ou siga a <a href="https://www.instagram.com/nuriteca/">@nuriteca</a>.</p>`}
${fechadas.length && key !== "concursos" ? `<h2>Encerradas recentemente</h2><ul class="list">${fechadas.map(listItem).join("")}</ul>` : ""}
${(() => { const gs = GUIAS.filter(g => guideCats(g).has(key)); return gs.length ? `<h2>Guias sobre ${esc(c.nome.toLowerCase())}</h2><ul class="list">${gs.map(g => `<li><a href="/guias/${g.slug}/"><strong>${esc(g.titulo)}</strong><span>${esc(cut(g.descricao, 120))}</span></a></li>`).join("")}</ul>` : ""; })()}
<div class="btns"><a class="btn" href="/">Buscar no site da Nuriteca</a></div>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: c.titulo, url: SITE + url, inLanguage: "pt-BR",
    mainEntity: { "@type": "ItemList", itemListElement: abertas.slice(0, 30).map((o, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + itemUrl(o), name: o.titulo })) } };
  return page({ title: `${c.titulo} | Nuriteca`, desc, url, body, jsonld: ld });
}

// fichas que valem em mais de um estado, ex.: "SP, PR e PE"
function noEstado(o, uf){ return o.estado === uf || (!ESTADOS[o.estado] && new RegExp("\\b" + uf + "\\b").test(o.estado || "")); }
// tipos usados nos filtros: estágio e trainee aparecem separados, embora morem na mesma categoria
const TIPOS = {concursos:"Concursos e seleções", cursos:"Cursos", graduacao:"Graduação", pos:"Pós e especialização", stricto:"Mestrado e doutorado", bolsas:"Bolsas e pesquisa", descontos:"Descontos", intercambio:"Intercâmbio", estagio:"Estágio e jovem aprendiz", trainee:"Trainee"};
const tipoDe = o => o.categoria !== "carreira" ? o.categoria : /trainee/i.test((o.subtipo||"") + " " + (o.titulo||"")) ? "trainee" : "estagio";
const porPrazo = (a,b) => ((parseDate(a.encerramento,true)||Infinity) - (parseDate(b.encerramento,true)||Infinity)) || 0;
const deEstado = uf => DATA.filter(o => CATS[o.categoria] && isOpen(o) && (uf === "Nacional" ? o.estado === "Nacional" : noEstado(o, uf))).sort(porPrazo);
function linhaOp(o){
  const st = status(o), ab = st.cls === "soon", d = ab ? o.abertura : o.encerramento, nv = niveis(o);
  const data = o.fluxoContinuo || !d ? `<b>—</b><i>${o.fluxoContinuo ? "contínuo" : "sem data"}</i>` : `<small>${ab ? "abre" : "até"}</small><b>${d.slice(8,10)}</b><i>${MESES[+d.slice(5,7)-1]}</i>`;
  const inf = [vagasCurto(o), nv.length ? "Nível " + nv.map(n => NIVEL[n]).join(", ").replace(/, ([^,]*)$/, " e $1") : ""].filter(Boolean);
  return `<li data-t="${tipoDe(o)}" data-n="${nv.join("")}" data-d="${esc(o.fluxoContinuo ? "" : d || "")}"${o.fluxoContinuo ? ' data-fc="1"' : ""}${ab ? ' data-ab="1"' : ""}><a href="${itemUrl(o)}"><span class="cq-dt">${data}</span><span class="cq-tx"><strong>${esc(o.titulo)}</strong><span>${esc([o.instituicao, o.estado === "Nacional" ? "" : o.municipio].filter(Boolean).join(" · "))}</span><span class="cq-inf"><em>${esc(TIPOS[tipoDe(o)])}</em>${inf.map(x => `<span>${esc(x)}</span>`).join("")}</span></span></a></li>`;
}
function listaTipos(abertas, nac){
  const ks = Object.keys(TIPOS).filter(k => abertas.some(o => tipoDe(o) === k)), n = k => abertas.filter(o => tipoDe(o) === k).length;
  const sel = (id, rot, ops) => `<label>${rot}<select id="${id}">${ops.map(([v,t]) => `<option value="${v}">${esc(t)}</option>`).join("")}</select></label>`;
  return `<form class="cq-f cq-3" id="eo-f">
${sel("eo-t", "Tipo de oportunidade", [["", `Todas (${abertas.length})`], ...Object.keys(TIPOS).filter(k => n(k) || (nac && nac[k])).map(k => [k, `${TIPOS[k]} (${n(k)})`])])}
${sel("eo-n", "Escolaridade", [["", "Todas"], ["f", "Fundamental"], ["m", "Médio"], ["t", "Técnico"], ["s", "Superior"]])}
${sel("eo-o", "Organizar por", [["tipo", "Tipo"], ["prazo", "Prazo"]])}
</form>
<div class="cq-res"><span id="eo-res" role="status">${abertas.length} ${abertas.length === 1 ? "oportunidade" : "oportunidades"}</span><button type="button" id="eo-x" hidden>Limpar filtros</button></div>
<p class="cq-dica" id="eo-dica" hidden>Quando o edital não detalha a escolaridade, a oportunidade aparece em qualquer filtro.</p>
<p class="note" id="eo-v" hidden></p>
<div id="eo-l">${ks.map((k,i) => `<details class="cq-g" id="${k}"${i === 0 || n(k) <= 6 ? " open" : ""}><summary><h2>${esc(TIPOS[k])}</h2><span class="cq-n">${n(k)}</span></summary><ul>${abertas.filter(o => tipoDe(o) === k).map(linhaOp).join("")}</ul></details>`).join("")}</div>
<script>(function(){
var $=function(i){return document.getElementById(i)},L=$("eo-l"),orig=[].slice.call(L.children),ab0=orig.map(function(d){return d.open}),its=[].slice.call(L.querySelectorAll("li")),NAC=${JSON.stringify(nac || {})},casa=its.map(function(li){return li.parentNode});
var hoje=new Date(Date.now()-108e5).toISOString().slice(0,10);
function dias(d){return Math.round((Date.parse(d.slice(0,10))-Date.parse(hoje))/864e5)}
function novo(nome,l){var d=document.createElement("details");d.className="cq-g";d.innerHTML='<summary><h2></h2><span class="cq-n"></span></summary><ul></ul>';d.querySelector("h2").textContent=nome;l.forEach(function(x){d.querySelector("ul").appendChild(x)});return d}
function aplica(){
  var t=$("eo-t").value,n=$("eo-n").value,pz=$("eo-o").value==="prazo",algum=t||n,tot=0;
  its.forEach(function(li){var s=li.dataset,ok=(!t||s.t===t)&&(!n||!s.n||s.n.indexOf(n)>-1);
    if(ok&&s.d&&!s.ab&&Date.parse((s.d.length>10?s.d:s.d+"T23:59")+":00-03:00")<Date.now())ok=false;li.hidden=!ok;if(ok)tot++});
  L.textContent="";
  if(pz){var G=[["Terminam hoje",[]],["Terminam nos próximos 7 dias",[]],["Terminam nos próximos 30 dias",[]],["Terminam depois",[]],["Ainda vão abrir",[]],["Abertas o ano todo",[]],["Sem data confirmada",[]]];
    its.slice().sort(function(a,b){return (a.dataset.d||"9").localeCompare(b.dataset.d||"9")}).forEach(function(li){var s=li.dataset,k=s.fc?5:!s.d?6:s.ab?4:dias(s.d)<=0?0:dias(s.d)<=7?1:dias(s.d)<=30?2:3;G[k][1].push(li)});
    G.forEach(function(x){if(x[1].length)L.appendChild(novo(x[0],x[1]))});
  }else{its.forEach(function(li,i){casa[i].appendChild(li)});orig.forEach(function(d){L.appendChild(d)})}
  var vis=[].slice.call(L.children).filter(function(d){var q=d.querySelectorAll("li:not([hidden])").length;d.querySelector(".cq-n").textContent=q;d.hidden=!q;return q});
  if(t||pz)vis.forEach(function(d,i){d.open=vis.length<4||i===0});else orig.forEach(function(d,i){d.open=ab0[i]});
  $("eo-res").textContent=tot?tot+(tot===1?" oportunidade":" oportunidades"):"Nenhuma aberta com esses filtros agora";
  $("eo-x").hidden=!algum;var v=$("eo-v"),q=t&&NAC[t];v.hidden=!!tot||!q;if(!tot&&q){v.textContent="Ainda não há nada desse tipo só para este estado, mas há oportunidades que valem para o Brasil todo: ";var a=document.createElement("a");a.href="/estados/brasil/#"+t;a.textContent="ver "+q;v.appendChild(a)}$("eo-dica").hidden=!n;
}
function ancora(){var h=location.hash.slice(1);if(h&&[].some.call($("eo-t").options,function(o){return o.value===h})){$("eo-t").value=h;aplica();$("eo-f").scrollIntoView()}}
$("eo-f").addEventListener("change",aplica);$("eo-f").addEventListener("submit",function(e){e.preventDefault()});
$("eo-x").addEventListener("click",function(){$("eo-t").value="";$("eo-n").value="";aplica()});
window.addEventListener("hashchange",ancora);aplica();ancora();
})();</script>`;
}
function statePage(uf){
  const br = uf === "Nacional", nome = br ? "todo o Brasil" : ESTADOS[uf], abertas = deEstado(uf), nacs = br ? [] : deEstado("Nacional"), nac = nacs.length, nacT = nacs.reduce((a,o) => (a[tipoDe(o)] = (a[tipoDe(o)]||0) + 1, a), {});
  const url = br ? "/estados/brasil/" : `/estados/${slugify(nome)}/`, h1 = br ? "Oportunidades por todo o Brasil" : `Oportunidades em ${nome}`;
  const desc = br ? cut(`Concursos, cursos, bolsas, intercâmbios, estágio e trainee abertos para quem mora em qualquer estado. ${abertas.length} oportunidades, com prazo e link oficial.`, 158)
    : cut(`Concursos, cursos, graduação, bolsas, estágio e trainee em ${nome}: ${abertas.length} oportunidades abertas, com prazo e link oficial.`, 158);
  const body = `<nav class="crumbs"><a href="/">Início</a> › <a href="/estados/">Estados</a> › ${esc(br ? "Todo o Brasil" : nome)}</nav>
<div class="arch" style="background:linear-gradient(180deg,#E8735Fcc,#B9583C)"></div>
<h1>${esc(h1)}</h1>
<p class="meta">${br ? "Oportunidades de abrangência nacional e programas no exterior: valem para quem mora em qualquer estado." : `Tudo o que está aberto em ${esc(nome)}, de concurso a trainee. Escolha o tipo que você procura.`}</p>
${abertas.length ? listaTipos(abertas, nacT) : `<p class="note">Nenhuma oportunidade aberta só para ${esc(nome)} agora.</p>`}
${nac ? `<p class="note" style="margin-top:24px">Há também ${nac} oportunidades que valem para quem mora em qualquer estado, inclusive em ${esc(nome)}. <a href="/estados/brasil/">Oportunidades por todo o Brasil</a>.</p>` : ""}`;
  return page({ title: br ? "Oportunidades por todo o Brasil | Nuriteca" : `Oportunidades em ${nome}: concursos, cursos e estágios | Nuriteca`, desc, url, body });
}
function statesIndex(ufs){
  const li = (href, nome, n) => `<li><a href="${href}"><strong>${esc(nome)}</strong><span>${n} ${n===1?"oportunidade aberta":"oportunidades abertas"}</span></a></li>`;
  const body = `<nav class="crumbs"><a href="/">Início</a> › Estados</nav><h1>Oportunidades por estado</h1>
<p class="meta">Escolha o seu estado para ver concursos, cursos, graduação, pós, bolsas, estágio e trainee.</p>
<ul class="list">${li("/estados/brasil/", "Todo o Brasil", deEstado("Nacional").length)}${ufs.map(uf => li(`/estados/${slugify(ESTADOS[uf])}/`, ESTADOS[uf], deEstado(uf).length)).join("")}</ul>`;
  return page({ title: "Oportunidades por estado | Nuriteca", desc: "Concursos, cursos, graduação, pós, bolsas, estágio e trainee organizados por estado, com prazo e link oficial.", url: "/estados/", body });
}

function guiaPage(g){
  const url = `/guias/${g.slug}/`;
  let abertos = "";
  if (g.abertos) {
    const a = g.abertos;
    const byEnd = (x,y) => ((parseDate(x.encerramento,true)||Infinity) - (parseDate(y.encerramento,true)||Infinity));
    const items = DATA.filter(o => (!a.categoria || o.categoria === a.categoria) && isOpen(o) && (!a.estrangeiros || o.estrangeiros) && (!a.subtipo || a.subtipo.test(o.subtipo||"")) && (!a.escolaridade || a.escolaridade.test((o.escolaridade||"")+" "+(o.prerequisitos||""))) && (!a.filtro || a.filtro.test([o.titulo,o.descricao,o.area,o.subtipo].join(" ")))).sort(byEnd);
    abertos = `<h2>${esc(a.titulo)}</h2>${items.length ? `<ul class="list">${items.map(listItem).join("")}</ul>` : (a.vazio ? `<p class="note">${esc(a.vazio)}</p>` : `<p class="note">Nenhum aberto neste momento. Esta lista se atualiza sozinha quando a Nuriteca confere um novo edital.</p>`)}${a.categoria ? `<p><a href="/${CATS[a.categoria].slug}/">Ver todos em ${esc(CATS[a.categoria].nome.toLowerCase())} →</a></p>` : ""}`;
  }
  const fontes = (g.fontes||[]).length ? `<h2>Fontes</h2><ul class="fontes">${g.fontes.map(([t,u]) => `<li><a href="${esc(u)}" rel="noopener nofollow" target="_blank">${esc(t)}</a></li>`).join("")}</ul>` : "";
  const lang = g.lang || "pt-BR", lg = lang.slice(0,2);
  const L = { en: ["Guides","Nuriteca guide · Updated on","Sources"], es: ["Guías","Guía de Nuriteca · Actualizado el","Fuentes"], fr: ["Guides","Guide Nuriteca · Mis à jour le","Sources"] }[lg];
  const en = !!L;
  const fontesEn = L && (g.fontes||[]).length ? fontes.replace("<h2>Fontes</h2>", `<h2>${L[2]}</h2>`) : fontes;
  const body = L ? `<nav class="crumbs"><a href="/">Nuriteca</a> › <a href="/guias/">${L[0]}</a></nav>
<div class="arch" style="background:linear-gradient(180deg,#D9A441cc,#B9583C)"></div>
<h1>${esc(g.titulo)}</h1><p class="meta">${L[1]} ${g.atualizado.split("-").reverse().join("/")}</p>
<article class="guia">${g.html}</article>${abertos}${fontesEn}` : `<nav class="crumbs"><a href="/">Início</a> › <a href="/guias/">Guias</a></nav>
<div class="arch" style="background:linear-gradient(180deg,#D9A441cc,#B9583C)"></div>
<h1>${esc(g.titulo)}</h1><p class="meta">Guia da Nuriteca · Atualizado em ${fmtDate(g.atualizado)}</p>
<article class="guia">${g.html}</article>${abertos}${fontes}${relGuias(g)}`;
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: g.titulo, description: g.descricao, inLanguage: lang, datePublished: g.publicado || g.atualizado, dateModified: g.atualizado, mainEntityOfPage: SITE + url, author: { "@type": "Organization", name: "Nuriteca", url: SITE + "/" }, publisher: { "@type": "Organization", name: "Nuriteca", logo: { "@type": "ImageObject", url: SITE + "/icon-512.png" } } },
    { "@type": "BreadcrumbList", itemListElement: [ { "@type": "ListItem", position: 1, name: en ? "Nuriteca" : "Início", item: SITE + "/" }, { "@type": "ListItem", position: 2, name: en ? L[0] : "Guias", item: SITE + "/guias/" }, { "@type": "ListItem", position: 3, name: g.titulo, item: SITE + url } ] } ] };
  if (g.faq) ld["@graph"].push({ "@type": "FAQPage", inLanguage: lang, mainEntity: g.faq.map(([q,a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  return page({ title: `${g.seoTitulo || g.titulo} | Nuriteca`, desc: cut(g.descricao, 158), url, body, ogType: "article", jsonld: ld, modified: g.atualizado, lang, locale: g.locale || "pt_BR" });
}
function guideCats(g){ return new Set([...(g.categorias||[]), g.abertos && g.abertos.categoria].filter(Boolean)); }
function relGuias(g){
  const mine = guideCats(g);
  const others = GUIAS.filter(x => x.slug !== g.slug && (x.lang||"pt-BR") === (g.lang||"pt-BR")).map(x => ({ x, n: [...guideCats(x)].filter(k => mine.has(k)).length })).sort((a,b) => b.n - a.n).slice(0, 3).map(r => r.x);
  return others.length ? `<h2>Outros guias</h2><ul class="list">${others.map(x => `<li><a href="/guias/${x.slug}/"><strong>${esc(x.titulo)}</strong><span>${esc(cut(x.descricao, 120))}</span></a></li>`).join("")}</ul>` : "";
}
function guiasIndex(){
  const body = `<nav class="crumbs"><a href="/">Início</a> › Guias</nav><h1>Guias da Nuriteca</h1>
<p class="meta">Explicações curtas e conferidas para você se organizar antes de o edital abrir.</p>
<ul class="list">${GUIAS.map(g => `<li><a href="/guias/${g.slug}/"><strong>${esc(g.titulo)}</strong><span>${esc(g.descricao)}</span></a></li>`).join("")}</ul>`;
  return page({ title: "Guias da Nuriteca: concursos, cursos gratuitos, bolsas e carreira", desc: "Guias para se organizar: concursos que mais pagam, cursos gratuitos com certificado, trainee, Jovem Aprendiz, intercâmbio e trabalho remoto.", url: "/guias/", body });
}

// limpa as pastas geradas e recria
fs.rmSync(path.join(ROOT, "guias"), { recursive: true, force: true });
for (const c of Object.values(CATS)) fs.rmSync(path.join(ROOT, c.slug), { recursive: true, force: true });
fs.rmSync(path.join(ROOT, "estados"), { recursive: true, force: true });
const urls = [{ loc: "/", lastmod: NOW.toISOString().slice(0,10), pr: "1.0" }];
const write = (rel, html) => { const p = path.join(ROOT, rel, "index.html"); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); };
let n = 0;
for (const key of Object.keys(CATS)) {
  write(CATS[key].slug, catPage(key));
  urls.push({ loc: `/${CATS[key].slug}/`, lastmod: NOW.toISOString().slice(0,10), pr: "0.8" });
}
for (const o of DATA) {
  if (!CATS[o.categoria]) continue;
  write(itemUrl(o).slice(1, -1), itemPage(o));
  if (!closedLong(o)) urls.push({ loc: itemUrl(o), lastmod: (o.verificadoEm || o.criadoEm || NOW.toISOString()).slice(0,10), pr: isOpen(o) ? "0.7" : "0.3" });
  n++;
}
// endereços antigos de oportunidades fundidas continuam funcionando (redirecionam para a página atual)
for (const o of DATA) for (const old of (o.redirects || [])) { if (old !== itemUrl(o)) write(old.replace(/^\/|\/$/g, ""), redirectPage(itemUrl(o))); }
fs.writeFileSync(path.join(ROOT, "404.html"), page({ title: "Página não encontrada | Nuriteca", desc: "Esta página não existe mais. Veja as oportunidades abertas na Nuriteca.", url: "/404.html", noindex: true,
  body: `<h1 style="margin-top:30px">Esta página não foi encontrada</h1><p class="intro">A oportunidade pode ter mudado de endereço ou saído do ar. Veja o que está aberto agora:</p>${catLinks()}<div class="btns"><a class="btn" href="/">Ir para a página inicial</a></div>` }));
const UFS = Object.keys(ESTADOS).filter(uf => uf !== "Nacional" && DATA.some(o => noEstado(o, uf) && CATS[o.categoria])).sort((a,b) => ESTADOS[a].localeCompare(ESTADOS[b], "pt"));
write("estados", statesIndex(UFS));
urls.push({ loc: "/estados/", lastmod: NOW.toISOString().slice(0,10), pr: "0.8" });
write("estados/brasil", statePage("Nacional")); urls.push({ loc: "/estados/brasil/", lastmod: NOW.toISOString().slice(0,10), pr: "0.8" });
for (const uf of UFS) { write(`estados/${slugify(ESTADOS[uf])}`, statePage(uf)); urls.push({ loc: `/estados/${slugify(ESTADOS[uf])}/`, lastmod: NOW.toISOString().slice(0,10), pr: "0.7" }); }
if (GUIAS.length) {
  write("guias", guiasIndex()); urls.push({ loc: "/guias/", lastmod: NOW.toISOString().slice(0,10), pr: "0.8" });
  for (const g of GUIAS) { write(`guias/${g.slug}`, guiaPage(g)); urls.push({ loc: `/guias/${g.slug}/`, lastmod: g.atualizado || NOW.toISOString().slice(0,10), pr: "0.9" }); }
}
// telas do app com endereço próprio (cópias da página principal; o app lê o endereço e abre a tela certa).
// Sempre que mudar o index.html, rode este script de novo para atualizar as cópias.
const APP_PAGES = {
  "buscar": ["Buscar oportunidades gratuitas | Nuriteca", 1, "Busque concursos, cursos, bolsas, intercâmbios, mestrados e estágios em todo o Brasil. Filtre por estado, área, escolaridade, modalidade e gratuidade."], "calendario": ["Calendário de prazos | Nuriteca", 1, "Veja no calendário quando abrem e quando terminam as inscrições de concursos, cursos, bolsas e intercâmbios. Escolha a visão por mês ou em lista."],
  "descontos-e-bolsas": ["Descontos e bolsas de estudo | Nuriteca", 1, "Bolsas em faculdades particulares e no exterior, programas do governo e descontos em cursos pagos, com prazo e link oficial de cada um."], "intercambios": ["Intercâmbios gratuitos | Nuriteca", 1, "Mapa dos intercâmbios gratuitos e com bolsa. Escolha o país e veja quem pode participar, o que o programa paga e até quando dá para se inscrever."],
  "carreira": ["Estágio, trainee e jovem aprendiz | Nuriteca", 1, "Programas de estágio, trainee e jovem aprendiz com inscrições abertas em grandes empresas. Inscrição gratuita, direto no site oficial."], "contato": ["Fale conosco | Nuriteca", 1, "Fale com a Nuriteca: tire dúvidas, sugira uma oportunidade, avise sobre uma informação errada ou proponha uma parceria."],
  "anuncie": ["Anuncie na Nuriteca", 1, "Anuncie na Nuriteca para quem está decidindo o próximo passo nos estudos. Conheça os formatos e veja como medimos o resultado."], "sobre": ["Sobre a Nuriteca e como verificamos as oportunidades", 1, "Como a Nuriteca confere cada oportunidade: fonte, link oficial, data da última verificação e o que é gratuito de verdade."],
  "termos": ["Termos de uso | Nuriteca", 1, "Termos de uso da Nuriteca: o que o site faz, os limites das informações publicadas e por que o edital oficial é sempre o que vale."], "privacidade": ["Política de privacidade | Nuriteca", 1, "Que dados a Nuriteca trata, por quê, com quais serviços e como você pode pedir acesso, correção ou exclusão, conforme a LGPD."],
  "cookies": ["Política de cookies | Nuriteca", 1, "Como a Nuriteca usa cookies e o armazenamento do navegador, quais são os serviços de publicidade e como bloquear ou apagar."], "reembolso": ["Política de reembolso | Nuriteca", 0, "Prazos e regras de reembolso das apostilas digitais da Nuriteca."],
  "teste-concurso": ["Teste: qual concurso combina com você? | Nuriteca", 1, "Responda a 10 perguntas e descubra qual área de concurso público combina com você. É grátis e não pede cadastro."], "teste-graduacao": ["Teste: qual faculdade combina com você? | Nuriteca", 1, "Responda a 10 perguntas e descubra qual área de faculdade combina com você. É grátis e não pede cadastro."],
  "curriculo": ["Criador de currículo grátis: 3 modelos para baixar em PDF | Nuriteca", 1, "Crie seu currículo profissional grátis e sem cadastro. Escolha entre 3 modelos, inclusive um para primeiro emprego, preencha e baixe em PDF."],
  "minhas": ["Minhas oportunidades | Nuriteca", 0, "As oportunidades que você guardou na Nuriteca, separadas por prazo."], "alertas": ["Alertas | Nuriteca", 0, "Crie alertas por assunto, estado e prazo e veja o que há de novo na Nuriteca."],
};
// Versão do data.js e do banners.js: muda a cada geração, para o navegador do visitante baixar os dados novos (e os números do site atualizarem na hora).
const DATA_V = new Date().toISOString().slice(0, 16).replace(/[-T:]/g, "");
{
  const ip = path.join(ROOT, "index.html");
  const src = fs.readFileSync(ip, "utf8");
  let out = src.replace(/<script src="\/data\.js(\?v=[0-9]+)?">/, `<script src="/data.js?v=${DATA_V}">`)
    .replace(/<script src="\/estados-mapa\.js(\?v=[0-9]+)?">/, `<script src="/estados-mapa.js?v=${DATA_V}">`).replace(/mapa-mundo\.js\?v=[0-9]+/, `mapa-mundo.js?v=${DATA_V}`).replace(/<script src="\/curriculo\.js(\?v=[0-9]+)?">/, `<script src="/curriculo.js?v=${DATA_V}">`).replace(/<script src="\/banners\.js(\?v=[0-9]+)?">/, `<script src="/banners.js?v=${DATA_V}">`).replace(/<script defer src="\/popup\.js(\?v=[0-9]+)?">/, `<script defer src="/popup.js?v=${DATA_V}">`);
  out = out.replace(/tema-noite\.css\?v=[0-9a-z]+/, `tema-noite.css?v=${TEMA_V}`);
  if (out !== src) fs.writeFileSync(ip, out);
}
const APP = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
for (const [slug, [title, idx, desc]] of Object.entries(APP_PAGES)) {
  const url = `${SITE}/${slug}/`;
  let h = APP.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`)
             .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`)
             .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  if (desc) h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`);
  if (!idx) h = h.replace("<head>", `<head><meta name="robots" content="noindex,follow">`);
  write(slug, h);
  if (idx) urls.push({ loc: `/${slug}/`, lastmod: NOW.toISOString().slice(0,10), pr: "0.5" });
}

fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u.loc}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.pr}</priority></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Páginas geradas: ${n} oportunidades + ${Object.keys(CATS).length} categorias + ${UFS.length} estados + ${GUIAS.length} guias. sitemap.xml com ${urls.length} endereços.`);
