# Como atualizar a Nuriteca

O site tem duas camadas que saem dos mesmos dados:

- **O app** (`index.html`): busca, filtros, calendário e testes. Lê o `data.js` direto no navegador.
- **As páginas para o Google** (`/concursos/...`, `/cursos/...`, `/guias/...`, `sitemap.xml`): HTML pronto, gerado pelo `gerar-paginas.js`. O Google lê essas páginas sem precisar rodar JavaScript.

Se você editar o `data.js` e não rodar o gerador, o app muda e as páginas do Google ficam desatualizadas.

## O roteiro de sempre

```
node verificar-dados.js     # confere os dados; se mostrar ERROS, corrija antes de seguir
node gerar-paginas.js       # recria páginas, sitemap.xml, robots.txt e 404.html
git add -A && git commit -m "Atualiza oportunidades" && git push
```

O GitHub Pages publica sozinho em 1 ou 2 minutos depois do push.

## Adicionar uma oportunidade

Copie um item parecido no `data.js` e troque os campos. O que importa:

| Campo | Para que serve |
|---|---|
| `id` | Vira o endereço da página: `nuriteca.com.br/<categoria>/<id>/`. Só minúsculas, números e hífen. **Depois de publicado, não mude.** |
| `categoria` | concursos, cursos, graduacao, pos, stricto, bolsas, descontos, intercambio ou carreira |
| `titulo` | Nome claro da oportunidade, como aparece no app |
| `seo.titulo` | Título para o Google, até ~60 caracteres, com o que a pessoa digitaria. Ex.: "Concurso TRF3 2026: vagas, salários e inscrições" |
| `descricao` | 2 ou 3 frases: o que é, para quem, principal benefício. Nada copiado de outro site. |
| `abertura` / `encerramento` | `AAAA-MM-DD` (ou `AAAA-MM-DDTHH:MM` se tiver horário). Sem data confirmada, deixe vazio. |
| `fluxoContinuo` | `true` quando a inscrição fica aberta sempre |
| `linkInscricao`, `linkEdital`, `siteOficial` | Links oficiais. Prefira sempre o da instituição. |
| `fonte`, `fonteTipo` | De onde veio a informação; `oficial` ou `secundaria` |
| `paises` | Só em intercambio: códigos de 2 letras dos países onde a pessoa vai estudar, ex.: `["GB","IE"]`. É o que acende o país no mapa. Confira na fonte oficial; se for on-line ou não der para saber, use `[]`. |
| `verificadoEm` | Data em que você conferiu na fonte. Aparece como "Última atualização" e vai para o sitemap. |

Campo sem informação confirmada: escreva `"Informação não confirmada."` ou deixe vazio. O gerador esconde esses campos em vez de inventar texto.

### Textos opcionais (`seo`)

O gerador escreve sozinho a introdução e o "Sobre" de cada página a partir dos dados. Quando quiser um texto feito à mão, preencha:

```
"seo": {
  "titulo": "…",       // título no Google
  "descricao": "…",    // resumo no Google, até ~155 caracteres
  "h1": "…",           // título grande da página, se quiser diferente do titulo
  "intro": "…",        // primeiro parágrafo, o gancho
  "sobre": "…"         // seção "Sobre"
}
```

Vale a pena nas oportunidades mais procuradas (Enem, ProUni, grandes concursos, cursos de inglês).

## Atualizar uma oportunidade

Mude só o que mudou e atualize o `verificadoEm`. O endereço continua o mesmo, e o Google entende que a página foi atualizada.

Prorrogação: troque o `encerramento` e, se quiser, mencione na `descricao`.

## Apareceu duplicada?

O `verificar-dados.js` avisa quando dois itens parecem a mesma coisa. Para juntar:

1. Fique com o item mais completo (de preferência o mais antigo, que o Google já conhece).
2. Apague o outro.
3. No item que ficou, coloque o endereço antigo em `redirects`:
   ```
   "redirects": ["/pos-graduacao/id-antigo/"]
   ```
   O gerador cria uma página no endereço antigo que manda o visitante para o certo.

## Oportunidade encerrada

Não precisa apagar. Ela vira "Encerrada" sozinha e a página continua no ar (muita gente procura edital antigo). Depois de 90 dias encerrada, a página sai do sitemap e pede ao Google para não indexar. Se reabrir no ano seguinte, crie um item novo com o ano no `id`.

## Guias (artigos)

Ficam no `guias.js`. Cada guia tem `slug` (endereço), `titulo`, `seoTitulo`, `descricao`, `publicado`, `atualizado`, `categorias` (liga o guia às páginas de categoria e às oportunidades) e `secoes`. O campo `abertos` puxa automaticamente a lista de oportunidades abertas do tema, então o artigo se atualiza sozinho quando o `data.js` muda.

## O que o verificador confere

- Erros que impedem publicar: id inválido ou repetido, categoria inexistente, campos obrigatórios vazios, data em formato errado, abertura depois do encerramento, link quebrado no formato.
- Lista do que encerra nos próximos 3 dias (pauta pronta para post de última chamada).
- Oportunidades abertas que ninguém confere há mais de 14 dias.
- Avisos: título do Google longo ou ausente, descrição curta, possível duplicata, item só com fonte secundária.

## Endereços das páginas (desde 10/11/2026)
Cada tela do app tem endereço próprio (/buscar/, /sobre/, /contato/, /termos/ etc.) e cada oportunidade abre no endereço da sua página (/concursos/<id>/), para o Cloudflare contar as visitas por página. As pastas dessas telas são cópias do index.html geradas pelo gerar-paginas.js: **sempre que mudar o index.html, rode `node gerar-paginas.js` de novo** para atualizar as cópias. Links antigos com # (ex.: /#op-xyz, /#contato) continuam funcionando e são convertidos para o endereço novo.

## Números do site

Os contadores (total de oportunidades, abertas e número por categoria) são calculados sozinhos a partir do `data.js`. O `gerar-paginas.js` coloca uma versão nova no endereço do `data.js` (`/data.js?v=...`) a cada execução, para que o navegador de quem visita baixe os dados novos na hora, em vez de mostrar números antigos guardados.

## Editais de concurso: conferir em toda atualização

Regra da Gabi (21/12/2026), vale todo dia:

1. Revisar os concursos cadastrados sem edital (previstos, autorizados, com banca definida). Se o edital já saiu, atualizar a ficha inteira e preencher `linkEdital` com o PDF ou a página oficial do edital.
2. Nos concursos já publicados com `linkEdital` vazio, achar o edital oficial e preencher. Começar pelos mais procurados e pelos que fecham antes.
3. `linkInscricao` deve levar à página do concurso, não à página inicial da banca.
4. Incluir os editais já publicados que ainda não estão no site.
5. Só link oficial. Se não houver, deixar vazio e avisar no relatório.

## Visual do site

Cores, letras e formas ficam em um lugar só: `tema-noite.css`. Ele vale para o app e para as páginas do Google. Depois de mudar esse arquivo, rode `node gerar-paginas.js`, que atualiza a versão dele em todas as páginas.

## Independência editorial: regra permanente (Gabi, 29/12/2026)

Vale para tudo o que entra ou muda na Nuriteca, todos os dias, sem exceção: fichas, guias, páginas, botões, oportunidades para estrangeiros no Brasil e para brasileiros no exterior.

1. **Nunca usar link de plataforma concorrente**, nem como destino, nem como fonte. Isso inclui agregadores, cursinhos, blogs, escritórios que vendem visto e sites de notícia.
2. **Nunca copiar** texto, título, descrição, artigo ou estrutura de concorrente, nem em parte. Também não vale trocar palavras de um texto alheio. Leia o edital ou a página oficial e escreva do zero.
3. **Fonte é a primária:** universidade, instituto, órgão público, empresa, fundação ou a banca contratada por eles. O que aparecer num agregador serve no máximo de pista. A informação publicada tem que vir da página oficial.
4. **Texto próprio, útil e pensado para o Google:** 2 ou 3 frases completas dizendo o que é, para quem e o que a pessoa ganha. Nada de "Vários cargos. 9 vagas. Inscrições até", nem frase repetida de outra ficha.
5. **Abrir todos os links antes de publicar** e conferir se são da MESMA oportunidade, com o mesmo edital e o prazo valendo.
6. **Não achou a página oficial?** Ficha nova não entra: vai para o relatório como pendência. Ficha antiga fica sem link.
7. Seleção encerrada não mostra botão de inscrição. O gerador cuida disso sozinho.

### Como a trava funciona
- `regras-editoriais.js` tem a lista de concorrentes, as frases prontas de portal e a medida de texto repetido. Achou concorrente novo? Acrescente à lista. Nunca retire nem afrouxe sem pedido da Gabi.
- `dominios-oficiais.json` tem os sites já conferidos. Endereço novo que não termine em .gov, .edu e parecidos dá ERRO até alguém confirmar, na página da própria instituição, que ele é dela ou da banca. Só depois rode `node verificar-dados.js oficial endereco.com.br`. Aprovar sem conferir é quebrar a regra.
- `gerar-paginas.js` roda o verificador antes de tudo e não gera nada se houver erro.
- `links-a-reconferir.json` lista fichas cujos links falharam no teste automático de 29/12/2026. A fila de conferência põe essas na frente, e elas saem da lista quando confirmadas.
- O que a trava não enxerga: cópia de um texto que está em outro site, e link que abre mas mudou de assunto. Isso depende de quem escreve e de quem confere.

## Regras que o verificador passou a cobrar (22/12/2026)
- Nenhum campo de link, nem `fonte`, pode levar a concorrente ou site de notícia. Sem fonte oficial, deixe vazio.
- `estado`: sigla, "Nacional" ou várias siglas ("SP, PR e PE"). No exterior, use "Nacional" e preencha `paises`.
- Antes de publicar, abra o link de inscrição e confira se é o MESMO edital (número e datas).
- Os filtros de gratuidade, modalidade, área e escolaridade leem o texto da ficha. Escreva "Gratuito", "Taxa de inscrição", "EaD", "Presencial" ou "Híbrido" de forma clara.

## Diretriz permanente de conferência (Gabi, 23/12/2026): vale todos os dias

Objetivo: quem usa a Nuriteca encontra oportunidade real, com link que funciona, sem precisar de site concorrente.

1. **Conferir sempre.** `node fila-conferencia.js 60` diz o que conferir hoje: primeiro o que fecha em até 7 dias, depois o que está sem link direto, depois as fichas há mais tempo sem conferência.
2. **O que é conferir:** abrir a página oficial e ver se (a) o link funciona, (b) é a MESMA oportunidade e o MESMO edital, (c) o prazo continua valendo, (d) vagas, custo e requisitos batem. Só então rode `node fila-conferencia.js ok <id>`, que grava a data da última verificação. Página inicial que abre não é confirmação.
3. **Não deu para confirmar?** Rode `node fila-conferencia.js falha <id> "motivo"`. Nunca mude a data de verificação sem ter confirmado.
4. **Link genérico** (página inicial da banca ou da universidade) deve virar o link direto da oportunidade.
5. **Encerrou?** Corrija o `encerramento`. O site tira sozinho das abertas e marca como encerrada. Não apague a ficha.
6. **Só link oficial.** Ver "Independência editorial": concorrente nunca é link, fonte nem modelo de texto.
7. **Gratuidade:** nunca chame de gratuito o que tem pagamento obrigatório. Se só o certificado é pago, escreva em `gratuidade` "Curso gratuito, com certificado pago opcional" e o preço em `certificacao`. Se o acesso gratuito é parcial ou tem prazo, diga isso na descrição.
8. **Cursos internacionais:** pesquisar também cursos livres e gratuitos de instituições de outros países que aceitem brasileiros (Harvard, Stanford, universidades francesas e muitas menores). Informar idioma, modalidade, custo, certificado e nacionalidades aceitas.
9. **Voluntariado e programas de pesquisa** entram em toda pesquisa, assim como oportunidades para estrangeiros no Brasil (`estrangeiros: true`).
10. **Não ficar só nas grandes:** procurar instituições menores, governos, embaixadas, fundações e organizações educacionais.
11. Sem duplicatas, sem ficha incompleta, sem nada inventado.

### Quem faz o quê
- **Madrugada:** a tarefa de conferência confere a fila, corrige e publica sozinha só correções de fichas que já existem.
- **Manhã:** a tarefa de atualização pesquisa novidades em todas as categorias e publica sozinha as fichas novas e as correções (autorizado pela Gabi em 29/12/2026), desde que o verificador e o gerador passem sem erro. Guias, visual, scripts e regras editoriais continuam dependendo do ok dela.
- As duas partem sempre da `main` mais recente. Se a `main` andou, refaça a mudança sobre ela e rode o gerador de novo; nunca resolva conflito nas páginas geradas à mão.

## Estágio e trainee: pesquisa obrigatória todos os dias (Gabi, 23/12/2026)
- São dois tipos próprios no site, com filtro separado: **Programas de trainee** e **Estágio e jovem aprendiz**. Pesquisar e conferir os dois todos os dias, no Brasil inteiro: empresas, órgãos públicos, tribunais, ministérios públicos, prefeituras, bancos, indústrias e empresas regionais.
- No `data.js` os dois usam `categoria: "carreira"`. O que separa é o `subtipo`: escreva "Programa de trainee" ou "Programa de estágio" (ou "Jovem aprendiz"). O site lê a palavra "trainee" no subtipo ou no título.
- Preencha `estado` com a UF quando a vaga é presencial em um estado só; assim ela aparece na página daquele estado. Várias UFs: "SP, PR e PE". Só use "Nacional" quando vale de verdade para qualquer estado.
- Link sempre da página oficial da empresa ou do sistema de inscrição que ela usa (Gupy, 99jobs, CIEE quando ele conduz a seleção). Nunca de site que só divulga vagas.
- No relatório diário, informe quantas novas de estágio e quantas de trainee entraram.

## Páginas de estado (23/12/2026)
A Nuriteca é uma plataforma de oportunidades, não um portal de concursos. `/estados/<estado>/` mostra todas as categorias com filtro por tipo, escolaridade e prazo. `/estados/brasil/` reúne as nacionais. O gerador faz tudo a partir do campo `estado`, então confira esse campo em cada ficha.

## Estrangeiros no Brasil, SEO e relatório orgânico (Gabi, 28/12/2026): vale todos os dias

### Oportunidades para estrangeiros no Brasil
- Busca própria todos os dias: bolsas, graduação, pós, mestrado e doutorado, português gratuito para estrangeiros, cursos técnicos e profissionalizantes, intercâmbio, programas para imigrantes e refugiados, inclusão educacional e profissional, estágio e trainee que aceitem estrangeiros, acordos internacionais de cooperação (PEC-G, PEC-PG, OEA-GCUB e afins).
- Pesquisar também em inglês, espanhol e francês.
- Confirmar nacionalidade, documentos, residência e elegibilidade. Marcar `estrangeiros: true`. Só link oficial.

### SEO
- Objetivo: as oportunidades serem achadas no Google por quem procura, não só cadastradas.
- Pode fazer direto nas fichas: `seo.titulo` como a pessoa pesquisa, descrição própria e útil, `seo.intro` nas mais procuradas, `estado` certo (SEO regional das 26 UFs e DF).
- Buscas a observar: cursos gratuitos com certificado; bolsas com inscrições abertas; concursos abertos; pós-graduação gratuita; mestrado gratuito no Brasil; bolsas para estrangeiros no Brasil; universidades brasileiras que aceitam estrangeiros; cursos gratuitos para imigrantes; intercâmbio gratuito para brasileiros; scholarships for international students in Brazil; becas para extranjeros en Brasil; estudiar gratis en Brasil.
- Conferir todo dia o sitemap e os avisos do verificador sobre canonical, noindex e duplicatas.
- Mudanças técnicas (gerar-paginas.js, index.html, dados estruturados, velocidade, links internos automáticos, páginas em inglês ou espanhol com hreflang): só propor no relatório, com o motivo, e fazer depois que a Gabi aprovar.
- Proibido: excesso de palavra-chave, backlink comprado, página em massa sem conteúdo.

### Relatório orgânico
- Quando houver acesso ao Google Search Console: impressões, cliques, CTR, posição média, palavras que subiram e caíram, páginas com potencial, indexadas e não indexadas, tendências, buscas internacionais, comparação 7, 28 e 90 dias.
- Sem acesso ao Search Console na execução, dizer isso numa linha. Nunca inventar número.
