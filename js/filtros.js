/* The Watchlist: filtros únicos (Minha lista; o Descobrir usa o mesmo desenho) (23/12/2026)
   Busca e botão de filtros numa linha, atalhos de status, filtros ativos como chips com ✕ e Limpar, Ordenar na folha. */
const STATUS_TXT = { "Assistindo":"Assistindo", "Quero assistir":"Quero ver", "Em Pausa":"Em pausa", "Aguardando Nova Temporada":"Aguardando temporada", "Concluída":"Concluídos", "Abandonei":"Abandonei" };
const TIPO_TXT = { "Série":"Séries", "Filme":"Filmes", "Anime":"Animes" };
const CARGA_TXT = { baixa:"Leve", media:"Leve e médio", alta:"Com foco" };
function renderFiltrosAtivos(){
  const box = document.getElementById('fAtivos'); if(!box) return;
  const ch = [];
  const status = filters.muito ? null : filters.status;
  if(status && status !== "all" && !["Assistindo","Quero assistir","Em Pausa","Concluída"].includes(status)) ch.push(["status", STATUS_TXT[status] || status]);
  if(filters.tipo !== "all") ch.push(["tipo", TIPO_TXT[filters.tipo] || filters.tipo]);
  if(filters.genero !== "all") ch.push(["genero", (typeof GENERO_LABEL !== "undefined" && GENERO_LABEL[filters.genero]) || filters.genero]);
  if(filters.onde !== "all") ch.push(["onde", filters.onde]);
  if(filters.carga !== "all") ch.push(["carga", CARGA_TXT[filters.carga] || filters.carga]);
  box.innerHTML = ch.length ? ch.map(([k, t])=> `<button type="button" class="pill active fa-x" data-fx="${k}" aria-label="Tirar filtro ${esc(t)}">${esc(t)} <span aria-hidden="true">✕</span></button>`).join("") + `<button type="button" class="pill" data-fx="tudo">Limpar</button>` : "";
  box.hidden = !ch.length;
  document.querySelectorAll('#chipsStatus [data-muito]').forEach(b=> b.classList.toggle('active', !!filters.muito));
  if(filters.muito) document.querySelectorAll('#chipsStatus [data-status]').forEach(b=> b.classList.remove('active'));
  document.querySelectorAll('.f-ord [data-ord]').forEach(b=> b.classList.toggle('active', b.dataset.ord === sortSel.value));
  const n = ch.length, bd = document.getElementById('filtrosN'); if(bd){ bd.textContent = n || ""; bd.hidden = !n; }
}
document.addEventListener('click', e=>{
  const mu = e.target.closest('#chipsStatus [data-muito]');
  if(mu){ const on = !filters.muito; filters.status = on ? "Quero assistir" : "all"; filters.muito = on;
    document.querySelectorAll('.pill[data-status]').forEach(b=> b.classList.toggle('active', !on && b.dataset.status === "all"));
    render(); return; }
  const fx = e.target.closest('[data-fx]');
  if(fx){ const k = fx.dataset.fx;
    if(k === "tudo"){ resetFilters(); viewingListId = null; render(); return; }
    if(k === "status") setStatusFilter("all");
    else if(k === "tipo") setTipoFilter("all");
    else { filters[k] = "all"; render(); }
    return; }
  const od = e.target.closest('.f-ord [data-ord]');
  if(od){ sortSel.value = od.dataset.ord; sortSel.onchange(); }
});
const _aoRenderFiltros = aoRenderCatalogo;
aoRenderCatalogo = function(list){ _aoRenderFiltros(list); renderFiltrosAtivos(); };
