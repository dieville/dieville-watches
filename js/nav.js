/* The Watchlist: navegação com quatro destinos e o botão + (onda a, passo 4, 23/12/2026)
   Celular e iPad: menu inferior. Computador (1000 px ou mais): menu lateral. As abas antigas seguem no DOM, escondidas. */
const NAV_ICO = {
  hoje:'<path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
  lista:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="9" rx="1.5"/><rect x="3" y="15" width="7" height="6" rx="1.5"/><rect x="14" y="15" width="7" height="6" rx="1.5"/>',
  amigos:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6c2.6.2 4.4 2 5 4.9"/>',
  perfil:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>'
};
const navSvg = k=> `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAV_ICO[k]}</svg>`;
const navItem = (k, t)=> `<button type="button" class="nv-i" data-nav="${k}">${navSvg(k)}<span>${t}</span><b class="nv-badge" id="nvB-${k}" hidden></b></button>`;
(function montarNav(){
  const nav = document.createElement('nav');
  nav.className = 'tw-nav app-only'; nav.setAttribute('aria-label', 'Navegação principal');
  nav.innerHTML = `<div class="nv-marca" aria-hidden="true">The Watchlist</div>${navItem("hoje", "Hoje")}${navItem("lista", "Minha lista")}<button type="button" class="nv-mais" data-nav="mais" aria-label="Adicionar título"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Adicionar</span></button>${navItem("amigos", "Amigos")}${navItem("perfil", "Perfil")}`;
  document.body.appendChild(nav);
  document.body.classList.add('tw-nav-on');
  // Perfil reúne o que estava espalhado no topo: listas e, para o dono, usuários
  const menu = document.getElementById('acctMenu');
  const extra = document.createElement('div');
  extra.innerHTML = `<button type="button" data-nav-ir="listas">📚 Suas listas</button><button type="button" data-nav-ir="pessoas" id="nvUsuarios" hidden>👥 Usuários e reportes <span class="tab-badge" id="nvPend" style="display:none"></span></button><hr>`;
  menu.insertBefore(extra, menu.querySelector('#btnAvatar'));
  const rev = document.getElementById('btnRevisarCarga'); if(rev) rev.style.display = "none"; // a classificação agora é única e se muda por sugestão
})();
function destinoAtual(){
  const t = document.body.dataset.tab || "catalogo";
  if(t === "amigos" || t === "novidades") return "amigos";
  if(t === "listas" || t === "pessoas" || t === "perfil") return "perfil";
  const lista = document.getElementById('queroMuito') || document.getElementById('resultsBar');
  return lista && lista.getBoundingClientRect().top < window.innerHeight * .35 ? "lista" : "hoje";
}
function marcarNav(){
  const d = destinoAtual();
  document.querySelectorAll('.tw-nav [data-nav]').forEach(b=>{ const on = b.dataset.nav === d; b.classList.toggle('on', on); if(on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const n = id=>{ const el = document.getElementById(id); return el && el.style.display !== "none" ? Number(el.textContent) || 0 : 0; };
  const pinta = (k, v)=>{ const b = document.getElementById('nvB-' + k); if(b){ b.hidden = !v; b.textContent = v; } };
  pinta("amigos", n('novBadge') + n('amigosBadge'));
  pinta("perfil", n('pendBadge') + n('fbRespBadge') + n('repBadge'));
  const u = document.getElementById('nvUsuarios'); if(u) u.hidden = document.getElementById('tabPessoas')?.style.display === "none";
}
document.addEventListener('click', e=>{
  const ir = e.target.closest('[data-nav-ir]');
  if(ir){ document.getElementById('acctMenu').classList.remove('open'); setTab(ir.dataset.navIr); marcarNav(); return; }
  const b = e.target.closest('.tw-nav [data-nav]'); if(!b) return;
  const k = b.dataset.nav;
  if(k === "mais"){ document.getElementById('btnAdd').click(); return; }
  if(k === "perfil"){ abrirPerfil(); marcarNav(); return; }
  if(k === "amigos"){ setTab("novidades"); marcarNav(); return; }
  if(document.body.dataset.tab !== "catalogo") setTab("catalogo");
  if(k === "hoje"){
    if(filtrosAtivos() || viewingListId){ resetFilters(); viewingListId = null; render(); }
    window.scrollTo({ top:0, behavior:"smooth" });
  }else{
    const alvo = document.getElementById('queroMuito')?.innerHTML ? document.getElementById('queroMuito') : document.getElementById('resultsBar');
    alvo?.scrollIntoView({ behavior:"smooth", block:"start" });
  }
  setTimeout(marcarNav, 450);
});
window.addEventListener('scroll', ()=>{ clearTimeout(marcarNav._t); marcarNav._t = setTimeout(marcarNav, 120); }, { passive:true });
new MutationObserver(marcarNav).observe(document.body, { attributes:true, attributeFilter:["data-tab"] });
setInterval(marcarNav, 4000);
marcarNav();

/* ---------- onda (c): Amigos com Novidades e Amigos lado a lado; Perfil como página ---------- */
function seletorAmigos(atual){
  if(document.getElementById('tabAmigos')?.style.display === "none") return "";
  return `<div class="nv-seg" role="tablist" aria-label="Amigos"><button type="button" role="tab" aria-selected="${atual === "novidades"}" class="${atual === "novidades" ? "on" : ""}" data-nav-ir="novidades">Novidades</button><button type="button" role="tab" aria-selected="${atual === "amigos"}" class="${atual === "amigos" ? "on" : ""}" data-nav-ir="amigos">Amigos</button></div>`;
}
function pintarSeletores(){
  [["novidades", ".tab-novidades"], ["amigos", ".tab-amigos"]].forEach(([k, sel])=>{
    const sec = document.querySelector(sel); if(!sec) return;
    let slot = sec.querySelector('.nv-seg-slot');
    if(!slot){ slot = document.createElement('div'); slot.className = 'nv-seg-slot'; sec.prepend(slot); }
    slot.innerHTML = seletorAmigos(k);
  });
}
function abrirPerfil(){
  let pg = document.getElementById('perfilPage');
  if(!pg){
    pg = document.createElement('section'); pg.id = 'perfilPage'; pg.className = 'people-page app-only tab-perfil';
    const nome = profile?.nome || currentUser?.user_metadata?.full_name || "";
    pg.innerHTML = `<div class="pf-top"><span class="pf-av">${typeof fotoHTML === "function" && profile ? fotoHTML(profile, "pf-foto") : esc((nome || "?")[0])}</span><div><h2>${esc(nome || "Perfil")}</h2><div class="pc-sub" id="pfEmail"></div></div></div><div class="pf-menu" id="pfMenu"></div>`;
    document.querySelector('.tab-amigos').after(pg);
    const menu = document.getElementById('acctMenu'), alvo = pg.querySelector('#pfMenu');
    pg.querySelector('#pfEmail').textContent = document.getElementById('acctEmail')?.textContent || currentUser?.email || "";
    [...menu.children].forEach(el=>{ if(el.id !== 'acctEmail') alvo.appendChild(el); });
  }
  setTab('perfil');
}
document.addEventListener('click', e=>{ if(e.target.closest('[data-nav-ir]')) setTimeout(pintarSeletores, 0); });
new MutationObserver(()=> setTimeout(pintarSeletores, 0)).observe(document.body, { attributes:true, attributeFilter:["data-tab"] });
