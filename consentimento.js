/* Aviso de cookies. Nada do Google AdSense nem da Awin carrega antes de a pessoa aceitar.
   A escolha fica neste navegador e pode ser mudada em /cookies/. */
(function(){
  var K = "nuriteca:anuncios", CLIENTE = "ca-pub-9947070003952894";
  function ler(){ try { return localStorage.getItem(K); } catch(e){ return null; } }
  function gravar(v){ try { localStorage.setItem(K, v); } catch(e){} }
  window.nuriAnuncios = function(){ return ler() === "sim"; };
  function ligar(){
    document.querySelectorAll("img[data-anuncio]").forEach(function(i){ i.parentNode.classList.remove("sem-img"); i.src = i.getAttribute("data-anuncio"); i.removeAttribute("data-anuncio"); });
    if (document.getElementById("nuri-ads")) return;
    var s = document.createElement("script"); s.id = "nuri-ads"; s.async = true; s.crossOrigin = "anonymous";
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + CLIENTE; document.head.appendChild(s);
  }
  function fechar(){ var b = document.getElementById("nuri-ck"); if (b) b.remove(); }
  function abrir(){
    if (document.getElementById("nuri-ck")) return;
    var css = document.getElementById("nuri-ck-css");
    if (!css) { css = document.createElement("style"); css.id = "nuri-ck-css"; css.textContent =
      "#nuri-ck{position:fixed;left:0;right:0;bottom:0;z-index:10000;background:#10283A;color:#F6EFE0;border-top:1px solid #DDB967;font:15px/1.45 'DM Sans',system-ui,sans-serif}" +
      "#nuri-ck div{max-width:1080px;margin:0 auto;padding:14px 18px;display:flex;gap:12px 20px;align-items:center;flex-wrap:wrap}" +
      "#nuri-ck p{margin:0;flex:1 1 320px;color:inherit}#nuri-ck a{color:#DDB967}#nuri-ck span{display:flex;gap:10px}" +
      "#nuri-ck button{font:600 15px 'DM Sans',system-ui,sans-serif;min-height:44px;padding:0 18px;border-radius:4px;border:1px solid #DDB967;background:transparent;color:#F6EFE0;cursor:pointer}" +
      "#nuri-ck button:hover{background:rgba(221,185,103,.16)}@media(max-width:560px){#nuri-ck span{width:100%}#nuri-ck button{flex:1}}"; document.head.appendChild(css); }
    var b = document.createElement("section"); b.id = "nuri-ck"; b.setAttribute("aria-label", "Aviso de cookies");
    b.innerHTML = '<div><p>A Nuriteca é gratuita e pode mostrar anúncios de parceiros, que usam cookies. Você escolhe, e o site funciona igual. <a href="/cookies/">Saiba mais</a></p><span><button type="button" data-cookies="nao">Recusar</button><button type="button" data-cookies="sim">Aceitar</button></span></div>';
    document.body.appendChild(b);
  }
  document.addEventListener("click", function(e){
    var t = e.target.closest && e.target.closest("[data-cookies]"); if (!t) return;
    var v = t.getAttribute("data-cookies"); if (v === "abrir") return abrir();
    var antes = ler(); gravar(v); fechar();
    if (v === "sim") ligar(); else if (antes === "sim") location.reload();
  });
  if (ler() === "sim") ligar(); else if (ler() !== "nao") abrir();
})();
