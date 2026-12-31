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
function renderQueroMuito(){
  let box = document.getElementById('queroMuito');
  if(!box){ box = document.createElement('section'); box.id = 'queroMuito'; box.className = 'qm app-only tab-cat'; document.getElementById('resultsBar').before(box); }
  if(!document.body.classList.contains('hoje-on')){ box.innerHTML = ""; return; }
  const muito = shows.filter(s=> s.queroMuito && s.status === "Quero assistir");
  box.innerHTML = !muito.length ? "" : `<h2 class="qm-h">Quero muito</h2>
    <div class="qm-grade">${muito.map(s=> `<div class="card tile" data-abrir="${s.id}" tabindex="0" role="button" aria-label="${esc(s.titulo)}: ver ficha">${tileHTML(s)}</div>`).join("")}</div>`;
}
/* Filtro Quero muito: usado pelo atalho da Minha lista e pelo número no topo do Hoje */
function filtrarQueroMuito(on){
  setStatusFilter(on ? "Quero assistir" : "all"); filters.muito = on; render();
}
async function marcarQueroMuito(s, novo){
  const { error } = await sb.from('titles').update({ quero_muito: novo }).eq('id', s.id);
  if(error){ console.error(error); showToast("Não consegui salvar"); return false; }
  const x = shows.find(y=> y.id === s.id); if(x) x.queroMuito = novo;
  render(); return true;
}
const _aoRenderLista = aoRenderCatalogo;
aoRenderCatalogo = function(list){ _aoRenderLista(list); renderQueroMuito(); };
document.addEventListener('click', async e=>{
  const b = e.target.closest('.tl-cor[data-muito]');
  if(b){
    e.stopPropagation(); e.preventDefault();
    const s = shows.find(x=> x.id === b.dataset.muito); if(!s) return;
    const novo = !s.queroMuito;
    b.disabled = true;
    const ok = await marcarQueroMuito(s, novo); b.disabled = false; if(!ok) return;
    medir(novo ? "quero_muito_ligado" : "quero_muito_desligado");
    showToast(novo ? "Vai aparecer primeiro nas sugestões do dia" : `${s.titulo} saiu de Quero muito`, { acao:"Desfazer", onAcao: async ()=>{ if(await marcarQueroMuito(s, !novo)) showToast("Desfeito"); } });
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
  if(!naLista || viewingListId || filters.search || shows.length < MIN_HOME_ENERGIA){ box.innerHTML = ""; return; }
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
