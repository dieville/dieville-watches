/* The Watchlist: voltar do aparelho e aviso de versão nova (31/12/2026) */

/* ---------- voltar do Android: fecha a folha aberta, em vez de sair do app ---------- */
(function(){
  if(history.state?.twFolha) history.replaceState(null, "");
  let t = null, saindo = false;
  const abertas = ()=> document.querySelectorAll('.overlay.open').length + (document.body.classList.contains('filtros-open') ? 1 : 0);
  function conferir(){
    const n = abertas(), marcado = !!history.state?.twFolha;
    if(n && !marcado) history.pushState({ twFolha:true }, "");
    else if(!n && marcado){ saindo = true; history.back(); }
  }
  const agendar = ()=>{ clearTimeout(t); t = setTimeout(conferir, 90); };   // espera uma folha dar lugar a outra
  const ob = new MutationObserver(agendar);
  document.querySelectorAll('.overlay').forEach(o=> ob.observe(o, { attributes:true, attributeFilter:['class'] }));
  ob.observe(document.body, { attributes:true, attributeFilter:['class'] });
  window.addEventListener('popstate', ()=>{
    if(saindo){ saindo = false; agendar(); return; }
    if(!abertas()) return;
    const topo = [...document.querySelectorAll('.overlay.open')].pop();
    if(!topo) abrirFiltros(false);
    else if(topo.id === 'dlgOverlay') fecharDialogo();
    else if(topo.id === 'overlay') closeModal();
    else topo.classList.remove('open');
    agendar();
  });
})();

/* ---------- versão nova: confere ao voltar para o app, no máximo a cada 10 minutos ---------- */
const versaoDe = html=> (html.match(/js\/app\.js\?v=([0-9a-z]+)/) || [])[1] || "";
let versaoVista = Date.now();
async function conferirVersao(){
  if(Date.now() - versaoVista < 10 * 60e3 || document.getElementById('versaoNova')) return;
  versaoVista = Date.now();
  try{
    const r = await fetch(`${location.pathname}?conferir=${Date.now()}`, { cache:"no-store" }); if(!r.ok) return;
    const nova = versaoDe(await r.text()), minha = versaoDe(document.querySelector('script[src*="js/app.js"]')?.getAttribute('src') || "");
    if(nova && minha && nova !== minha) mostrarVersaoNova();
  }catch(e){}
}
function mostrarVersaoNova(){
  if(document.getElementById('versaoNova')) return;
  const b = document.createElement('div'); b.id = 'versaoNova'; b.className = 'cx-ds vn app-only'; b.setAttribute('role', 'status');
  b.innerHTML = `<div><b>Tem versão nova</b><small>Leva um segundo e você continua daqui.</small></div><button type="button" class="btn btn-primary bt-curto" data-atualizar>Atualizar</button>`;
  document.querySelector('.topbar').after(b);
}
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) conferirVersao(); });
document.addEventListener('click', e=>{ if(e.target.closest('[data-atualizar]')) location.reload(); });
