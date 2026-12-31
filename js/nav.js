/* The Watchlist: navegação com quatro destinos e o botão + (onda a, passo 4, 23/12/2026)
   Celular e iPad: menu inferior. Computador (1000 px ou mais): menu lateral. As abas antigas seguem no DOM, escondidas. */
const NAV_ICO = {
  hoje:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  lista:'<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="9" y="4" width="4" height="16" rx="1"/><path d="M14.6 5.2l3.8-1 3 14.6-3.8 1z"/>',
  amigos:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  perfil:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>'
};
const navSvg = k=> `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAV_ICO[k]}</svg>`;
const navItem = (k, t)=> `<button type="button" class="nv-i" data-nav="${k}">${navSvg(k)}<span>${t}</span><b class="nv-badge" id="nvB-${k}" hidden></b></button>`;
(function montarNav(){
  const nav = document.createElement('nav');
  nav.className = 'tw-nav app-only'; nav.setAttribute('aria-label', 'Navegação principal');
  nav.innerHTML = `<div class="nv-marca" aria-hidden="true"><img src="img/icon-192.png" alt="" width="32" height="32">The Watchlist</div>${navItem("hoje", "Hoje")}${navItem("lista", "Minha lista")}<button type="button" class="nv-mais" data-nav="mais" aria-label="Adicionar título"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Adicionar</span></button>${navItem("amigos", "Novidades")}${navItem("perfil", "Perfil")}`;
  document.body.appendChild(nav);
  document.body.classList.add('tw-nav-on');
  // Perfil reúne o que estava espalhado no topo: listas e, para o dono, usuários
  const menu = document.getElementById('acctMenu');
  const extra = document.createElement('div');
  extra.innerHTML = `<span id="nvUsuarios" hidden></span>`;
  menu.insertBefore(extra, menu.querySelector('#btnAvatar'));
  ['btnRevisarCarga','btnEscolheMenu','btnBulkCovers','btnAvatar'].forEach(id=>{ const el = document.getElementById(id); if(el) el.style.display = "none"; }); // a classificação agora é única e se muda por sugestão
})();
function destinoAtual(){
  const t = document.body.dataset.tab || "catalogo";
  if(t === "amigos" || t === "novidades" || t === "descobrir") return "amigos";
  if(t === "listas" || t === "pessoas" || t === "perfil") return "perfil";
  if(typeof viewingListId !== "undefined" && viewingListId) return "lista";
  const lista = document.querySelector('.filter-box');
  return window.scrollY > 60 && lista && lista.getBoundingClientRect().top < window.innerHeight * .35 ? "lista" : "hoje";
}
function marcarNav(){
  const d = destinoAtual();
  document.querySelectorAll('.tw-nav [data-nav]').forEach(b=>{ const on = b.dataset.nav === d; b.classList.toggle('on', on); if(on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const n = id=>{ const el = document.getElementById(id); return el && el.style.display !== "none" ? Number(el.textContent) || 0 : 0; };
  const pinta = (k, v)=>{ const b = document.getElementById('nvB-' + k); if(b){ b.hidden = !v; b.textContent = v; } };
  pinta("amigos", n('novBadge') + n('amigosBadge') + (typeof novNaoVistas === "function" ? novNaoVistas().length : 0));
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
    const alvo = document.body.classList.contains('hoje-vazio') ? document.getElementById('cmSeus') || document.getElementById('cmLis') : document.querySelector('.filter-box') || document.getElementById('resultsBar');   // no começo a lista são os títulos já colocados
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
  const bt = (k, t)=> `<button type="button" role="tab" aria-selected="${atual === k}" class="${atual === k ? "on" : ""}" data-nav-ir="${k}">${t}</button>`;
  return `<div class="nv-seg" role="tablist" aria-label="Amigos">${bt("amigos", "Amigos")}${bt("novidades", "Novidades")}</div>`;
}
function pintarSeletores(){
  [["amigos", ".tab-amigos"], ["novidades", ".tab-novidades"]].forEach(([k, sel])=>{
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
    const foto = profile?.avatar_url ? `<img src="${esc(profile.avatar_url)}" alt="">` : esc((nome || "?")[0].toUpperCase());
    pg.innerHTML = `<div class="pf-top"><button type="button" class="pf-av" id="pfFoto" aria-label="Trocar minha foto">${foto}<span class="pf-cam" aria-hidden="true">✎</span></button>
        <div><h2>${esc(nome || "Perfil")}</h2><div class="pc-sub" id="pfEmail"></div></div></div>
      <div class="pf-grp pf-adm" id="pfAdm" hidden><button type="button" data-nav-ir="pessoas">Administração <b class="pf-bd" id="pfAdmB" hidden></b><span class="pf-ch">›</span></button></div>
      <div class="pf-grp"><button type="button" data-nav-ir="listas">Suas listas<span class="pf-ch">›</span></button></div>
      <div class="pf-sec">App e feedback</div><div class="pf-grp" id="pfApp"><button type="button" id="pfFeedback">Feedback <b class="pf-bd" id="pfFbB" hidden></b><span class="pf-ch">›</span></button></div>
      <div class="pf-sec">Privacidade</div><div class="pf-grp" id="pfPriv"></div>
      <div class="pf-sec">Seus dados</div><div class="pf-grp" id="pfDados"></div>
      <div id="pfSair"></div>`;
    document.querySelector('.tab-amigos').after(pg);
    pg.querySelector('#pfEmail').textContent = document.getElementById('acctEmail')?.textContent || currentUser?.email || "";
    const mover = (ids, alvo)=> ids.forEach(id=>{ const el = document.getElementById(id); if(el){ el.querySelector('.pf-ch') || el.insertAdjacentHTML('beforeend', (el.classList.contains('acct-sw') || id === 'btnSignOut') ? "" : '<span class="pf-ch">›</span>'); pg.querySelector(alvo).appendChild(el); } });
    mover(['btnInstalar'], '#pfApp');
    mover(['btnCompartilhar', 'btnSugestoes', 'btnPrivTeste'], '#pfPriv');
    mover(['btnExport', 'btnImportTrigger'], '#pfDados');
    mover(['btnSignOut'], '#pfSair');
    ['btnExport','btnImportTrigger','btnPrivTeste','btnInstalar'].forEach(id=>{ const el = document.getElementById(id); if(el) el.firstChild.nodeType === 3 && (el.firstChild.textContent = el.firstChild.textContent.replace(/^[^A-Za-zÀ-ú]+/, "")); });
    pg.querySelector('#pfFoto').onclick = ()=> document.getElementById('fAvatarFile').click();
    pg.querySelector('#pfFeedback').onclick = ()=> abrirDialogo({ titulo:"Feedback", corpo:`<div class="pf-grp"><button type="button" data-fbx="btnFeedback">Enviar sugestão ou erro<span class="pf-ch">›</span></button><button type="button" data-fbx="btnMeusFeedbacks">Meus feedbacks ${(Number(document.getElementById('fbRespBadge')?.textContent) || 0) && document.getElementById('fbRespBadge').style.display !== "none" ? `<b class="pf-bd">${document.getElementById('fbRespBadge').textContent}</b>` : ""}<span class="pf-ch">›</span></button><button type="button" data-fbx="btnMelhorias">O que melhorou<span class="pf-ch">›</span></button></div>`,
      aoAbrir: c=> c.addEventListener('click', e=>{ const b = e.target.closest('[data-fbx]'); if(b){ fecharDialogo(); setTimeout(()=> document.getElementById(b.dataset.fbx).click(), 60); } }) });
  }
  const n = id=>{ const el = document.getElementById(id); return el && el.style.display !== "none" ? Number(el.textContent) || 0 : 0; };
  const adm = document.getElementById('tabPessoas')?.style.display !== "none";
  pg.querySelector('#pfAdm').hidden = !adm;
  const pa = n('pendBadge') + n('repBadge'), fb = n('fbRespBadge');
  const b1 = pg.querySelector('#pfAdmB'); b1.hidden = !pa; b1.textContent = pa;
  const b2 = pg.querySelector('#pfFbB'); b2.hidden = !fb; b2.textContent = fb;
  setTab('perfil');
}
/* Completar dados que faltam: sai do menu e roda sozinho, no máximo uma vez por dia, só se houver título sem capa ou resumo */
(function(){
  const _conf = confirmar;
  confirmar = async (o)=> window._twAuto ? true : _conf(o);
  setTimeout(async ()=>{
    try{
      const hoje = new Date().toDateString();
      if(localStorage.getItem('tw-completar') === hoje || !TMDB_KEY || !shows.some(s=> !s.imagem || !s.resumo)) return;
      localStorage.setItem('tw-completar', hoje);
      window._twAuto = true; await document.getElementById('btnBulkCovers').onclick(); 
    }catch(e){} finally{ window._twAuto = false; }
  }, 8000);
})();
document.addEventListener('click', e=>{ if(e.target.closest('[data-nav-ir]')) setTimeout(()=> pintarSeletores(), 0); });
new MutationObserver(()=> setTimeout(()=> pintarSeletores(), 0)).observe(document.body, { attributes:true, attributeFilter:["data-tab"] });
/* Voltar ao Perfil em Suas listas e Administração (23/12) */
function botaoVoltarPerfil(){
  const tab = document.body.dataset.tab;
  const alvo = tab === "listas" ? document.querySelector('.tab-lists') : tab === "pessoas" ? document.querySelector('.tab-people') : null;
  if(!alvo || alvo.querySelector('.pf-voltar')) return;
  alvo.insertAdjacentHTML('afterbegin', `<button type="button" class="pf-voltar" data-pf-voltar><svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Perfil</button>`);
}
new MutationObserver(botaoVoltarPerfil).observe(document.body, { attributes:true, attributeFilter:["data-tab"] });
document.addEventListener('click', e=>{ if(e.target.closest('[data-pf-voltar]')){ abrirPerfil(); marcarNav(); } });
/* Lupa no topo do celular: abre a Minha lista com a busca focada (23/12) */
document.getElementById('btnLupaTop')?.addEventListener('click', ()=>{
  if(document.body.dataset.tab !== "catalogo") setTab("catalogo");
  if(shows.length < MIN_HOME_ENERGIA){ document.getElementById('btnAdd')?.click(); return; }
  const q = document.getElementById('search'); const fb = document.querySelector('.filter-box');
  fb?.scrollIntoView({ behavior:"smooth", block:"start" }); setTimeout(()=> q?.focus({ preventScroll:true }), 350);
});
