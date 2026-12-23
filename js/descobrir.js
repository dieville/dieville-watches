/* The Watchlist: aba Descobrir em Novidades (Em breve e Explorar juntos) (23/12/2026)
   Dados do TMDB, região Brasil, sem custo. Busca e filtros iguais aos da Minha lista; fileiras em "Tudo" e grade com filtro. */
const DG = { atalho:"tudo", q:"", tipo:"todos", ano:"", genero:"", onde:"", cache:{}, gen:null, pag:1 };
const ATALHOS = [["tudo","Tudo"],["breve","Em breve"],["novos","Novos"],["alta","Em alta"],["notas","Bem avaliados"]];
const ONDE_BR = [["8","Netflix"],["119","Prime Video"],["337","Disney+"],["1899","Max"],["350","Apple TV+"],["307","Globoplay"],["531","Paramount+"],["283","Crunchyroll"]];
const POSTER = p=> p ? `https://image.tmdb.org/t/p/w342${p}` : "";
const hojeD = ()=> new Date().toISOString().slice(0, 10);
const anoAtual = ()=> new Date().getFullYear();
const dataCurtaBR = d=> d ? new Date(d + "T12:00:00").toLocaleDateString('pt-BR', { day:'2-digit', month:'short' }).replace('.', '') : "";
async function tm(path, params){ const k = path + JSON.stringify(params || {}); if(!DG.cache[k]) DG.cache[k] = tmdbGet(path, { region:"BR", watch_region:"BR", ...params }); return DG.cache[k]; }
async function generos(){ if(DG.gen) return DG.gen; const [m, t] = await Promise.all([tm('genre/movie/list'), tm('genre/tv/list')]); DG.gen = { movie: m.genres || [], tv: t.genres || [] }; return DG.gen; }
function item(r, media){ media = r.media_type || media; return { id:r.id, media, titulo:r.title || r.name, poster:r.poster_path, backdrop:r.backdrop_path, data:r.release_date || r.first_air_date || "", generos:r.genre_ids || [] }; }
const jaTenho = it=> shows.some(s=> s.tmdbId === it.id && s.tmdbMedia === it.media);
const avisoOn = it=> (avisos || []).some(a=> a.tmdb_id === it.id && a.tmdb_media === it.media && a.ativo);
const futuro = it=> it.data && it.data > hojeD();
function acaoHTML(it){
  if(jaTenho(it)) return `<span class="dc-ja">Na sua lista</span>`;
  if(futuro(it)) return `<button type="button" class="dc-av ${avisoOn(it) ? "on" : ""}" data-dc-av="${it.media}:${it.id}" aria-pressed="${avisoOn(it)}">${SINO} ${avisoOn(it) ? "Aviso ligado ✓" : "Avisar"}</button>`;
  return `<button type="button" class="dc-add" data-dc-add="${it.media}:${it.id}">+ Quero ver</button>`;
}
function capaHTML(it){ return `<div class="dc-it"><div class="dc-cp" style="${it.poster ? `background-image:url('${POSTER(it.poster)}')` : `background:${posterGradient(it.titulo)}`}" data-dc-ficha="${it.media}:${it.id}" role="button" tabindex="0" aria-label="${esc(it.titulo)}"></div><b>${esc(it.titulo)}</b><small>${it.data ? (futuro(it) ? "Estreia " : "") + dataCurtaBR(it.data) + (it.data.slice(0, 4) !== String(anoAtual()) ? " " + it.data.slice(0, 4) : "") : ""}</small>${acaoHTML(it)}</div>`; }
async function fileiraEmBreve(){
  const [m, t] = await Promise.all([tm('movie/upcoming'), tm('discover/tv', { "first_air_date.gte": hojeD(), sort_by:"popularity.desc" })]);
  return [...(m.results || []).map(r=> item(r, "movie")), ...(t.results || []).map(r=> item(r, "tv"))].filter(futuro).sort((a, b)=> a.data.localeCompare(b.data)).slice(0, 18);
}
async function fileiraNovos(media){
  const ano = anoAtual(), key = media === "movie" ? "primary_release_date" : "first_air_date";
  const r = await tm(`discover/${media}`, { [`${key}.gte`]: `${ano}-01-01`, [`${key}.lte`]: hojeD(), sort_by: `${key}.desc`, "vote_count.gte": 30 });
  return (r.results || []).map(x=> item(x, media));
}
async function generoFavorito(){
  const g = await generos(); const cont = {};
  shows.forEach(s=> (s.genero || "").split("/").map(x=> x.trim().toLowerCase()).filter(Boolean).forEach(x=> cont[x] = (cont[x] || 0) + ((s.minhaNota || 3) >= 4 ? 2 : 1)));
  const top = Object.entries(cont).sort((a, b)=> b[1] - a[1]).map(x=> x[0]);
  for(const n of top){ const m = g.movie.find(x=> x.name.toLowerCase().startsWith(n.slice(0, 6))); if(m) return m; }
  return null;
}
async function renderTudo(box){
  box.innerHTML = `<div class="ep-car">Carregando…</div>`;
  try{
    const [breve, novosF, novosS, fav] = await Promise.all([fileiraEmBreve(), fileiraNovos("movie"), fileiraNovos("tv"), generoFavorito()]);
    const dest = breve.find(x=> x.backdrop) || breve[0];
    let html = "";
    if(dest) html += `<div class="dc-dest" style="${dest.backdrop ? `background-image:linear-gradient(180deg,#0a090600 30%,#0a0906e6),url('https://image.tmdb.org/t/p/w780${dest.backdrop}')` : ""}"><span class="dc-dt">${dataCurtaBR(dest.data).toUpperCase()}</span><b>${esc(dest.titulo)}</b><div data-dc-ficha="${dest.media}:${dest.id}" role="button" tabindex="0" class="dc-dest-a" aria-label="Ver ${esc(dest.titulo)}"></div>${acaoHTML(dest)}</div>`;
    const fil = (t, lista, at)=> lista.length ? `<div class="dc-fh"><h3 class="am-h">${t}</h3>${at ? `<button type="button" class="dc-link" data-dc-at="${at}">Ver todos</button>` : ""}</div><div class="dc-fil">${lista.slice(0, 12).map(capaHTML).join("")}</div>` : "";
    html += fil("Em breve", breve.filter(x=> x !== dest), "breve") + fil(`Filmes novos de ${anoAtual()}`, novosF, "novos") + fil(`Séries novas de ${anoAtual()}`, novosS, "novos-tv");
    if(fav){ const r = await tm('discover/movie', { with_genres: fav.id, sort_by:"popularity.desc", "primary_release_date.gte": `${anoAtual() - 1}-01-01` }); html += fil(`Porque você gosta de ${fav.name.toLowerCase()}`, (r.results || []).map(x=> item(x, "movie")).filter(x=> !jaTenho(x)), ""); }
    box.innerHTML = html || `<div class="empty-sm">Não encontrei novidades agora.</div>`;
  }catch(e){ console.error(e); box.innerHTML = `<div class="empty-sm">Não consegui falar com o TMDB agora. Tente de novo em instantes.</div>`; }
}
async function buscaMedia(media){
  const key = media === "movie" ? "primary_release_date" : "first_air_date", p = { sort_by:"popularity.desc", page: DG.pag };
  if(DG.atalho === "alta" && !DG.ano && !DG.genero && !DG.onde){ const r = await tm(`trending/${media}/week`); return { lista:(r.results || []).map(x=> item(x, media)), total:(r.results || []).length }; }
  if(DG.atalho === "breve"){ p[`${key}.gte`] = hojeD(); p.sort_by = `${key}.asc`; }
  if(DG.atalho === "novos"){ p[`${key}.lte`] = hojeD(); p.sort_by = `${key}.desc`; p["vote_count.gte"] = 10; }
  if(DG.atalho === "notas"){ p.sort_by = "vote_average.desc"; p["vote_count.gte"] = 300; }
  if(DG.ano){ p[`${key}.gte`] = p[`${key}.gte`] && p[`${key}.gte`] > `${DG.ano}-01-01` ? p[`${key}.gte`] : `${DG.ano}-01-01`; p[`${key}.lte`] = p[`${key}.lte`] && p[`${key}.lte`] < `${DG.ano}-12-31` ? p[`${key}.lte`] : `${DG.ano}-12-31`; }
  const gen = [DG.genero, DG.tipo === "anime" ? "16" : ""].filter(Boolean).join(","); if(gen) p.with_genres = gen;
  if(DG.tipo === "anime") p.with_original_language = "ja";
  if(DG.onde){ p.with_watch_providers = DG.onde; p.with_watch_monetization_types = "flatrate"; }
  const r = await tm(`discover/${media}`, p); return { lista:(r.results || []).map(x=> item(x, media)), total:r.total_results || 0 };
}
async function renderGrade(box){
  box.innerHTML = `<div class="ep-car">Carregando…</div>`;
  try{
    let lista = [], total = 0;
    if(DG.q){ const r = await tm('search/multi', { query: DG.q }); lista = (r.results || []).filter(x=> x.media_type === "movie" || x.media_type === "tv").map(x=> item(x)); total = r.total_results || lista.length;
      if(DG.tipo === "movie" || DG.tipo === "tv") lista = lista.filter(x=> x.media === DG.tipo); }
    else{
      const medias = DG.tipo === "todos" ? ["movie","tv"] : [DG.tipo === "movie" ? "movie" : "tv"];
      const rs = await Promise.all(medias.map(buscaMedia));
      total = rs.reduce((n, r)=> n + r.total, 0);
      lista = rs.flatMap(r=> r.lista);
      if(medias.length > 1){
        if(DG.atalho === "breve") lista.sort((a, b)=> (a.data || "9").localeCompare(b.data || "9"));
        else if(DG.atalho === "novos") lista.sort((a, b)=> (b.data || "").localeCompare(a.data || ""));
        else { const a1 = rs[0].lista, b1 = rs[1].lista; lista = []; for(let i = 0; i < Math.max(a1.length, b1.length); i++){ if(a1[i]) lista.push(a1[i]); if(b1[i]) lista.push(b1[i]); } }
      }
    }
    const rot = { todos:"filmes e séries", movie:"filmes", tv:"séries", anime:"animes" }[DG.tipo];
    box.innerHTML = lista.length ? `<div class="dc-res">${plural(total, "título", "títulos")} · ${rot}</div><div class="dc-grade">${lista.map(capaHTML).join("")}</div>` : `<div class="empty-sm">Nada com esses filtros. Tente tirar um deles.</div>`;
  }catch(e){ console.error(e); box.innerHTML = `<div class="empty-sm">Não consegui falar com o TMDB agora.</div>`; }
}
const nFiltrosDG = ()=> [DG.ano, DG.genero, DG.onde].filter(Boolean).length;
function ativosDG(){
  const g = DG.gen ? [...DG.gen.movie, ...DG.gen.tv].find(x=> String(x.id) === String(DG.genero)) : null;
  const ch = [];
  if(DG.ano) ch.push(["ano", DG.ano]); if(DG.genero && g) ch.push(["genero", g.name]); if(DG.onde) ch.push(["onde", (ONDE_BR.find(x=> x[0] === DG.onde) || [])[1]]);
  return ch.length ? ch.map(([k, t])=> `<button type="button" class="pill active fa-x" data-dgx="${k}" aria-label="Tirar filtro ${esc(t)}">${esc(t)} <span aria-hidden="true">✕</span></button>`).join("") + `<button type="button" class="pill" data-dgx="tudo">Limpar</button>` : "";
}
async function renderDescobrir(){
  let sec = document.querySelector('.tab-descobrir');
  if(!sec){ sec = document.createElement('section'); sec.className = 'people-page app-only tab-descobrir'; document.querySelector('.tab-novidades').after(sec);
    sec.innerHTML = `<div class="nv-seg-slot"></div><div class="filter-box dg-box"><div class="search-wrap"><span class="s-ic" aria-hidden="true"><svg class="ic" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span><input class="search" id="dgBusca" type="search" placeholder="Buscar título" aria-label="Buscar título" autocomplete="off"><button type="button" class="fbtn-m fbtn-ic" id="dgFiltros" aria-label="Filtros"><svg class="ic" viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg><span class="fbadge" id="dgN"></span></button></div>
      <div class="chips-status dg-at" role="group" aria-label="Atalhos">${ATALHOS.map(([k, t])=> `<button class="pill" data-dga="${k}">${t}</button>`).join("")}</div><div class="dg-tipo" role="radiogroup" aria-label="Tipo"></div><div class="f-ativos" id="dgAtivos"></div></div><div id="dgCorpo"></div>`;
  }
  sec.querySelector('.nv-seg-slot').innerHTML = `<h2 class="nv-tit">Novidades</h2>` + abasNovidades("descobrir");
  sec.querySelectorAll('[data-dga]').forEach(b=> b.classList.toggle('active', b.dataset.dga === DG.atalho && !DG.q));
  sec.querySelector('.dg-tipo').innerHTML = [["todos","Filmes e séries"],["movie","Filmes"],["tv","Séries"],["anime","Animes"]].map(([k, t])=> `<button type="button" role="radio" aria-checked="${DG.tipo === k}" class="${DG.tipo === k ? "on" : ""}" data-dgt="${k}">${t}</button>`).join("");
  const at = sec.querySelector('#dgAtivos'); at.innerHTML = ativosDG(); at.hidden = !at.innerHTML;
  const n = nFiltrosDG(), bd = sec.querySelector('#dgN'); bd.textContent = n || ""; bd.hidden = !n;
  if(avisos === null) await carregarAvisos();
  const corpo = sec.querySelector('#dgCorpo');
  if(DG.atalho === "tudo" && !DG.q && !DG.ano && !DG.genero && !DG.onde) renderTudo(corpo); else renderGrade(corpo);
}
async function folhaDG(){
  const g = await generos(); const lista = DG.tipo === "movie" ? g.movie : DG.tipo === "todos" ? [...new Map([...g.movie, ...g.tv].map(x=> [x.name, x])).values()] : g.tv;
  const grp = (t, k, ops)=> `<div class="flabel">${t}</div><div class="fl-ops">${ops.map(([v, r])=> `<button type="button" class="pill ${String(DG[k]) === String(v) ? "active" : ""}" data-dgf="${k}" data-v="${v}">${esc(r)}</button>`).join("")}</div>`;
  const anos = [anoAtual() + 1, anoAtual(), anoAtual() - 1, anoAtual() - 2].map(a=> [String(a), String(a)]);
  abrirDialogo({ titulo:"Filtros", classe:"dg-folha", corpo: grp("Ano", "ano", [["","Todos"], ...anos]) + grp("Gênero", "genero", [["","Todos"], ...lista.map(x=> [String(x.id), x.name])]) + grp("Onde assistir", "onde", [["","Todos"], ...ONDE_BR]),
    botoes:[{ texto:"Limpar", classe:"btn-ghost", acao: ()=>{ Object.assign(DG, { ano:"", genero:"", onde:"" }); renderDescobrir(); } }, { texto:"Ver resultados", classe:"btn-primary", acao: ()=>{ if(DG.atalho === "tudo") DG.atalho = "novos"; renderDescobrir(); } }],
    aoAbrir: c=> c.addEventListener('click', e=>{ const b = e.target.closest('[data-dgf]'); if(!b) return; DG[b.dataset.dgf] = b.dataset.v; if(b.dataset.dgf === "tipo") DG.genero = ""; b.parentElement.querySelectorAll('button').forEach(x=> x.classList.toggle('active', x === b)); }) });
}
async function adicionarDoTmdb(media, id, btn){
  btn.disabled = true;
  try{
    const d = await tmdbDetails({ id:Number(id), media });
    const r = classificarAuto(d.genero, d.resumo, d.tipo, d.temporadas);
    const row = toRow({ titulo:d.titulo, genero:d.genero, resumo:d.resumo, status:"Quero assistir", tipo:d.tipo, carga: CARGA_POR_SOMA(r.atencao + r.memoria + r.peso), streaming:d.streaming, duracao:d.duracao, imagem:d.poster, ano:d.ano, tmdbId:Number(id), tmdbMedia:media, nota:d.nota });
    const { data, error } = await sb.from('titles').insert(row).select().single(); if(error) throw error;
    const novo = fromRow(data); await aplicarClassificacao([novo]); shows.push(novo); render();
    showToast(`${d.titulo} entrou em Quero ver`); renderDescobrir();
  }catch(e){ console.error(e); showToast(e.code === "23505" ? "Esse título já está na sua lista" : "Não consegui adicionar agora"); btn.disabled = false; }
}
async function avisarDoTmdb(media, id, btn){
  const corpo = btn.closest('.dc-it, .dc-dest'); const titulo = corpo?.querySelector('b')?.textContent || "";
  const on = (avisos || []).some(a=> a.tmdb_id === Number(id) && a.tmdb_media === media && a.ativo);
  let dt = null; try{ const d = await tm(`${media}/${id}`); dt = d.release_date || d.first_air_date || null; }catch(e){}
  const row = { user_id: currentUser.id, tmdb_media: media, tmdb_id: Number(id), titulo, imagem_url: null, data_lancamento: dt, ativo: !on };
  try{ const d = await tm(`${media}/${id}`); row.imagem_url = d.poster_path ? POSTER(d.poster_path) : null; }catch(e){}
  const { error } = await sb.from('avisos').upsert(row); if(error){ showToast("Não consegui salvar o aviso"); return; }
  avisos = (avisos || []).filter(a=> !(a.tmdb_id === row.tmdb_id && a.tmdb_media === media)).concat(row);
  showToast(row.ativo ? `Aviso ligado para ${titulo}` : "Aviso desligado"); renderDescobrir();
}
async function fichaTmdb(media, id){
  try{
    const d = await tm(`${media}/${id}`, { append_to_response: media === "tv" ? "videos,credits,content_ratings" : "videos,credits,release_dates" });
    const it = item(d, media), tr = (d.videos?.results || []).find(v=> v.site === "YouTube" && v.type === "Trailer");
    const lin = (id_, rot, val)=> `<div id="${id_}"${val ? "" : " hidden"}><dt>${rot}</dt><dd>${val || ""}</dd></div>`;
    const ano = (it.data || "").slice(0, 4);
    const est = it.data ? `${futuro(it) ? "Estreia em " : ""}${new Date(it.data + "T12:00:00").toLocaleDateString('pt-BR', { day:"numeric", month:"long", year:"numeric" })}` : "";
    const corpo = `<div class="fx fx2"><div class="fx-top"><div class="fx-capa" style="${it.poster ? `background-image:url('${POSTER(it.poster)}')` : ""}" role="img" aria-label="Capa de ${esc(it.titulo)}"></div><div class="fx-info">
      <dl class="fx-ft">${lin("fxTipo", "Tipo", esc([media === "movie" ? "Filme" : "Série", ano].filter(Boolean).join(" · ")))}${lin("fxGen", "Gênero", esc((d.genres || []).map(x=> x.name).join(", ")))}${lin("fxDur", "Duração", "")}${lin("fxSit", "Situação", "")}</dl>
      <div class="fx-dg-acao">${acaoHTML(it)}</div></div></div>
      <div class="fx-notas"><div><small>Nota no TMDB</small><b>${d.vote_average ? `★ ${d.vote_average.toFixed(1).replace(".", ",")}` : "Sem nota"}</b></div>${tr ? `<a class="fx-trailer" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${esc(tr.key)}"><small>Trailer</small><b>Ver no YouTube</b></a>` : ""}</div>
      <h3 class="fx-sec">Sobre</h3><p class="fx-resumo" id="fxResumo">${esc(d.overview || "Sem resumo no TMDB.")}</p><button type="button" class="fx-mais" id="fxLerMais" hidden>Ler mais</button>
      <dl class="fx-ft fx-sobre">${lin("fxCri", media === "movie" ? "Direção" : "Criação", "")}${lin("fxElenco", "Elenco", "")}${lin("fxEstreia", "Estreia", est)}${lin("fxClassif", "Classificação", "")}${lin("fxIdioma", "Idioma", "")}</dl></div>`;
    abrirDialogo({ titulo: it.titulo, classe:"ficha", corpo, botoes:[], foco:"fechar", aoAbrir: c=>{ ajustarLerMais(c); preencherDetalhes({ resumo: d.overview }, d, media); if(est){ const e = document.querySelector('#fxEstreia dd'); if(e) e.textContent = est; } } });
  }catch(e){ showToast("Não consegui abrir agora"); }
}
let dgT = null;
document.addEventListener('input', e=>{ if(e.target.id !== 'dgBusca') return; clearTimeout(dgT); dgT = setTimeout(()=>{ DG.q = e.target.value.trim(); renderDescobrir(); }, 400); });
document.addEventListener('click', e=>{
  const t = e.target;
  const tp = t.closest('[data-dgt]'); if(tp){ DG.tipo = tp.dataset.dgt; DG.genero = ""; renderDescobrir(); return; }
  const a = t.closest('[data-dga]'); if(a){ DG.atalho = a.dataset.dga; DG.q = ""; const b = document.getElementById('dgBusca'); if(b) b.value = ""; renderDescobrir(); return; }
  if(t.closest('#dgFiltros')){ folhaDG(); return; }
  const x = t.closest('[data-dgx]'); if(x){ const k = x.dataset.dgx; if(k === "tudo") Object.assign(DG, { ano:"", genero:"", onde:"", atalho:"tudo", q:"" }); else DG[k] = ""; renderDescobrir(); return; }
  const vt = t.closest('[data-dc-at]'); if(vt){ const k = vt.dataset.dcAt; DG.atalho = k === "novos-tv" ? "novos" : k; DG.tipo = k === "novos-tv" ? "tv" : k === "novos" ? "movie" : DG.tipo; renderDescobrir(); window.scrollTo({ top:0, behavior:"smooth" }); return; }
  const ad = t.closest('[data-dc-add]'); if(ad){ const [m, i] = ad.dataset.dcAdd.split(":"); adicionarDoTmdb(m, i, ad); return; }
  const av = t.closest('[data-dc-av]'); if(av){ const [m, i] = av.dataset.dcAv.split(":"); avisarDoTmdb(m, i, av); return; }
  const fi = t.closest('[data-dc-ficha]'); if(fi){ const [m, i] = fi.dataset.dcFicha.split(":"); const s = shows.find(x=> x.tmdbId === Number(i) && x.tmdbMedia === m); if(s) abrirFicha(s, fi); else fichaTmdb(m, i); }
});
document.addEventListener('keydown', e=>{ const f = e.target.closest?.('[data-dc-ficha]'); if(f && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); f.click(); } });
/* liga a aba nas Novidades */
const _abasDG = abasNovidades;
abasNovidades = function(atual){ return _abasDG(atual).replace(/style="grid-template-columns:repeat\((\d),1fr\)"/, (m0, n)=> `style="grid-template-columns:repeat(${Number(n) + 1},1fr)"`).replace('data-nav-ir="novidades">Para você</button>', `data-nav-ir="novidades">Para você</button><button type="button" role="tab" aria-selected="${atual === "descobrir"}" class="${atual === "descobrir" ? "on" : ""}" data-nav-ir="descobrir">Descobrir</button>`); };
new MutationObserver(()=>{ if(document.body.dataset.tab === "descobrir") renderDescobrir(); }).observe(document.body, { attributes:true, attributeFilter:["data-tab"] });
