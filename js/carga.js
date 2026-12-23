/* The Watchlist: carregamento de capas (23/12/2026)
   1. Capa só é baixada quando chega perto da tela (antes, todas as ~200 da lista eram baixadas ao abrir).
   2. Capa do TMDB no tamanho que a tela pede (antes, sempre 500 px de largura). */
(function(){
  const TAM = [92, 154, 185, 342, 500, 780];
  const RE = /url\((['"]?)(https:\/\/image\.tmdb\.org\/t\/p\/)(w\d+|original)(\/[^'")]+)\1\)/;
  const RE_QQ = /url\((['"]?)(https?:[^'")]+)\1\)/;
  function urlCerta(el, url){
    const m = url.match(/^(https:\/\/image\.tmdb\.org\/t\/p\/)(w\d+|original)(\/.+)$/); if(!m) return url;
    const precisa = Math.max(el.clientWidth || el.getBoundingClientRect().width || 120, 40) * Math.min(window.devicePixelRatio || 1, 3);
    const w = TAM.find(t=> t >= precisa) || 780;
    return m[1] + "w" + w + m[3];
  }
  const io = "IntersectionObserver" in window ? new IntersectionObserver(ents=>{
    ents.forEach(en=>{ if(!en.isIntersecting) return; const el = en.target; io.unobserve(el); mostrar(el); });
  }, { rootMargin: "600px 200px" }) : null;
  function mostrar(el){
    const u = el.dataset.bg; if(!u) return; delete el.dataset.bg; el.dataset.bgOk = "1";
    el.style.backgroundImage = `url('${urlCerta(el, u)}')`;
  }
  function preparar(el){
    if(el.dataset.bgOk) return;
    const st = el.getAttribute('style'); if(!st || st.indexOf('url(') < 0) return;
    const m = st.match(RE_QQ); if(!m || !/^https?:/.test(m[2])) return;
    el.dataset.bg = m[2];
    el.style.backgroundImage = "none"; if(!el.style.backgroundColor) el.style.backgroundColor = "#1b1913";
    if(io) io.observe(el); else mostrar(el);
  }
  function varrer(raiz){
    if(raiz.nodeType !== 1) return;
    if(raiz.hasAttribute('style')) preparar(raiz);
    raiz.querySelectorAll('[style*="url("]').forEach(preparar);
  }
  new MutationObserver(ms=>{
    for(const m of ms){
      if(m.type === "childList") m.addedNodes.forEach(varrer);
      else if(m.type === "attributes" && m.target.nodeType === 1 && !m.target.dataset.bg) preparar(m.target);
    }
  }).observe(document.documentElement, { childList:true, subtree:true, attributes:true, attributeFilter:["style"] });
  window.carregarCapaJa = el=>{ if(el.dataset.bg){ io?.unobserve(el); mostrar(el); } };
})();
