/* The Watchlist: Minha lista em capas e Quero muito (onda a, passo 3, 23/12/2026) */
const CORACAO = on=> `<svg viewBox="0 0 24 24" width="18" height="18" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`;
const capaTile = s=> s.imagem ? `background-image:url('${esc(s.imagem)}')` : `background:${posterGradient(s.titulo)}`;
function tileHTML(s){
  const prog = s.tipo !== "Filme" && s.episodio ? `T${s.temporada || 1} · E${s.episodio}` : statusLabel(s.status);
  const fila = s.status === "Quero assistir";
  return `<div class="tl-po" style="${capaTile(s)}">${s.imagem ? "" : `<span class="tl-nm">${esc(s.titulo)}</span>`}
      ${fila ? `<button type="button" class="tl-cor ${s.queroMuito ? "on" : ""}" data-muito="${s.id}" aria-pressed="${!!s.queroMuito}" aria-label="${s.queroMuito ? "Tirar de Quero muito" : "Marcar como Quero muito"}">${CORACAO(s.queroMuito)}</button>` : ""}</div>
    <div class="tl-tt">${esc(s.titulo)}</div><div class="tl-mt">${esc(prog)}</div>`;
}
function colunasLista(){ const w = window.innerWidth; return w < 700 ? 3 : w < 1000 ? 5 : w < 1400 ? 6 : 8; }
function renderQueroMuito(){
  let box = document.getElementById('queroMuito');
  if(!box){ box = document.createElement('section'); box.id = 'queroMuito'; box.className = 'qm app-only tab-cat'; document.getElementById('resultsBar').before(box); }
  if(!document.body.classList.contains('hoje-on')){ box.innerHTML = ""; return; }
  const cols = colunasLista();
  const muito = shows.filter(s=> s.queroMuito && s.status === "Quero assistir");
  const falta = muito.length % cols ? cols - muito.length % cols : (muito.length ? 0 : cols);
  const antigos = shows.filter(s=> s.status === "Quero assistir" && !s.queroMuito).sort((a, b)=> (a.createdAt || "").localeCompare(b.createdAt || "")).slice(0, falta);
  if(!muito.length && !antigos.length){ box.innerHTML = ""; return; }
  box.innerHTML = `<h2 class="qm-h">Quero muito</h2>
    ${muito.length ? "" : `<p class="qm-dica">Marque com o coração o que você mais quer ver. Esses vêm primeiro nas sugestões de hoje.</p>`}
    <div class="qm-grade">${muito.map(s=> `<div class="card tile" data-abrir="${s.id}" tabindex="0" role="button" aria-label="${esc(s.titulo)}: ver ficha">${tileHTML(s)}</div>`).join("")}
    ${antigos.map(s=> `<div class="card tile apagado" data-abrir="${s.id}" tabindex="0" role="button" aria-label="${esc(s.titulo)}, guardado há mais tempo: ver ficha"><div class="tl-po" style="${capaTile(s)}"></div><div class="tl-tt">${esc(s.titulo)}</div><button type="button" class="tl-add" data-muito="${s.id}">${CORACAO(false)} Quero muito</button></div>`).join("")}</div>
    ${antigos.length ? `<p class="qm-dica">${muito.length ? "Para completar a linha:" : "Sugestão:"} os guardados há mais tempo.</p>` : ""}`;
}
const _aoRenderLista = aoRenderCatalogo;
aoRenderCatalogo = function(list){ _aoRenderLista(list); renderQueroMuito(); };
let _colsAntes = colunasLista();
window.addEventListener('resize', ()=>{ const c = colunasLista(); if(c !== _colsAntes){ _colsAntes = c; renderQueroMuito(); } });
document.addEventListener('click', async e=>{
  const b = e.target.closest('[data-muito]');
  if(b){
    e.stopPropagation(); e.preventDefault();
    const s = shows.find(x=> x.id === b.dataset.muito); if(!s) return;
    const novo = !s.queroMuito;
    b.disabled = true;
    const { error } = await sb.from('titles').update({ quero_muito: novo }).eq('id', s.id);
    b.disabled = false;
    if(error){ console.error(error); showToast("Não consegui salvar"); return; }
    s.queroMuito = novo; render();
    showToast(novo ? `${s.titulo} em Quero muito` : `${s.titulo} saiu de Quero muito`);
    return;
  }
  const a = e.target.closest('#queroMuito [data-abrir]');
  if(a){ const s = shows.find(x=> x.id === a.dataset.abrir); if(s) abrirFicha(s, a); }
}, true);
document.addEventListener('keydown', e=>{
  const a = e.target.closest?.('#queroMuito [data-abrir]');
  if(a && e.target === a && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); const s = shows.find(x=> x.id === a.dataset.abrir); if(s) abrirFicha(s, a); }
});

/* Suas listas na Minha lista (23/12, aprovado): cartões com 4 capas, Nova lista e Ver todas; sem listas, um cartão que explica para que servem */
function renderSuasListas(){
  let box = document.getElementById('suasListas');
  if(!box){ box = document.createElement('section'); box.id = 'suasListas'; box.className = 'sl-box app-only tab-cat'; const ref = document.getElementById('queroMuito') || document.getElementById('resultsBar'); ref.before(box); }
  const naLista = !document.body.dataset.tab || document.body.dataset.tab === "catalogo";
  if(!naLista || viewingListId || shows.length < MIN_HOME_ENERGIA){ box.innerHTML = ""; return; }
  const capa4 = l=> { const ts = l.showIds.map(id=> shows.find(s=> s.id === id)).filter(Boolean).slice(0, 4);
    return Array.from({ length: 4 }, (_, i)=> ts[i] ? `<i style="${ts[i].imagem ? `background-image:url('${esc(ts[i].imagem)}')` : `background:${posterGradient(ts[i].titulo)}`}"></i>` : `<i></i>`).join(""); };
  box.innerHTML = `<div class="sl-hd"><h2 class="qm-h">Suas listas</h2>${lists.length ? `<button type="button" class="dc-link" data-nav-ir="listas">Ver todas</button>` : ""}</div>
    ${lists.length ? `<div class="sl-row">${lists.map(l=> `<button type="button" class="sl-c" data-sl-ver="${l.id}" aria-label="Lista ${esc(l.nome)}, ${plural(l.showIds.length, "título", "títulos")}"><span class="sl-cap">${capa4(l)}</span><b>${esc(l.nome)}</b><small>${plural(l.showIds.length, "título", "títulos")}${l.publica ? " · pública" : ""}</small></button>`).join("")}
      <button type="button" class="sl-c sl-nova" data-nav-ir="listas"><span class="sl-cap"><span>+ Nova lista</span></span></button></div>`
    : `<button type="button" class="sl-vz" data-nav-ir="listas"><span class="sl-mais" aria-hidden="true">+</span><span><b>Monte uma lista para indicar</b><small>Junte títulos e mande o link ou uma imagem para alguém.</small></span></button>`}`;
}
const _aoRenderListas = aoRenderCatalogo;
aoRenderCatalogo = function(list){ _aoRenderListas(list); renderSuasListas(); };
document.addEventListener('click', e=>{
  const v = e.target.closest('[data-sl-ver]'); if(!v) return;
  viewingListId = v.dataset.slVer; resetFilters(); setTab('catalogo'); render();
  document.querySelector('.filter-box')?.scrollIntoView({ behavior:"smooth", block:"start" });
});
