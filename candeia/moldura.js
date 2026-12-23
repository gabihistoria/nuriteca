// A Candeia não abre dentro de outro site: alguém poderia pôr botões falsos por cima dos nossos.
if (window.top !== window.self) {
  document.documentElement.style.display = "none";
  try { window.top.location = window.self.location.href; } catch (e) {}
}
