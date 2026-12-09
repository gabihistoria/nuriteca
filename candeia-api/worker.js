// Candeia by Nuriteca: programa que conversa com o banco de dados.
// Fase 1: só leitura da vitrine. Login, interesse, match e chat entram nas próximas fases.
const ORIGENS = ["https://nuriteca.com.br", "https://www.nuriteca.com.br"];

function cors(req) {
  const o = req.headers.get("Origin");
  return {
    "Access-Control-Allow-Origin": ORIGENS.includes(o) ? o : ORIGENS[0],
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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

export default {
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
                  p.modalidade, p.moeda, p.valor_aula, p.foto_url
             FROM professores p JOIN usuarios u ON u.id = p.usuario_id
            WHERE p.publicado = 1 AND p.identidade = 'aprovado' AND u.bloqueado = 0
              AND (?1 = '' OR EXISTS (SELECT 1 FROM json_each(p.idiomas) WHERE value = ?1))
            ORDER BY p.valor_aula ASC LIMIT 200`
        ).bind(idioma).all();
        // A idade é calculada aqui; a data de nascimento nunca sai do servidor.
        const hoje = new Date();
        const lista = results.map(({ nascimento, idiomas, ...r }) => {
          let idade = null;
          if (nascimento) {
            const n = new Date(nascimento);
            idade = hoje.getFullYear() - n.getFullYear() - (hoje < new Date(hoje.getFullYear(), n.getMonth(), n.getDate()) ? 1 : 0);
          }
          return { ...r, idade, idiomas: JSON.parse(idiomas || "[]") };
        });
        return json(req, { professores: lista });
      }

      return json(req, { erro: "não encontrado" }, 404);
    } catch (e) {
      return json(req, { erro: "erro interno" }, 500);
    }
  },
};
