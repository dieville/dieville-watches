/* The Watchlist: aba Descobrir em Novidades (Em breve e Explorar juntos) (23/12/2026)
   Dados do TMDB, região Brasil, sem custo. Fileiras por interesse, origem à vista e o resto dos filtros na folha (31/12). */
const DG = { atalho:"tudo", origem:"", q:"", tipo:"todos", ano:"", genero:"", onde:"", cache:{}, gen:null, pag:1, itens:[], fim:false, vez:0, esconder:true };
try{ DG.esconder = localStorage.getItem('tw-dg-esconder') !== "0"; }catch(e){}
/* Origem (31/12): dorama e anime têm lugar próprio e não tomam as fileiras de "Todas" */
const ORIGENS = [["","Todas"],["br","Brasil"],["us","Estados Unidos"],["asia","Coreia e Ásia"],["anime","Anime"]];
const PAISES = { br:"BR", us:"US", asia:"KR|CN|JP|TW|TH|HK" };
const LINGUA_GRUPO = { pt:"pt", en:"en", ko:"asia", zh:"asia", cn:"asia", th:"asia", ja:"ja" };
const ATALHOS = [["tudo","Tudo"],["breve","Em breve"],["novos","Novos"],["alta","Em alta"],["notas","Bem avaliados"]];
const ONDE_BR = [["8","Netflix"],["119","Prime Video"],["337","Disney+"],["1899","Max"],["350","Apple TV+"],["307","Globoplay"],["531","Paramount+"],["283","Crunchyroll"]];
const POSTER = p=> p ? `https://image.tmdb.org/t/p/w342${p}` : "";
const hojeD = ()=> diaLocal();
const anoAtual = ()=> new Date().getFullYear();
const dataCurtaBR = d=> d ? new Date(d + "T12:00:00").toLocaleDateString('pt-BR', { day:'2-digit', month:'short' }).replace('.', '') : "";
async function tm(path, params){ const k = path + JSON.stringify(params || {}); if(!DG.cache[k]) DG.cache[k] = tmdbGet(path, { region:"BR", watch_region:"BR", ...params }).catch(e=>{ delete DG.cache[k]; throw e; }); return DG.cache[k]; }
async function generos(){ if(DG.gen) return DG.gen; const [m, t] = await Promise.all([tm('genre/movie/list'), tm('genre/tv/list')]); DG.gen = { movie: m.genres || [], tv: t.genres || [] }; return DG.gen; }
function item(r, media){ media = r.media_type || media; return { id:r.id, media, titulo:r.title || r.name, poster:r.poster_path, backdrop:r.backdrop_path, data:r.release_date || r.first_air_date || "", generos:r.genre_ids || [], lingua:r.original_language || "" }; }
const meuDG = it=> meuTitulo({ titulo:it.titulo, tmdbId:it.id, tmdbMedia:it.media });
const jaTenho = it=> !!meuDG(it);
const avisoOn = it=> (avisos || []).some(a=> a.tmdb_id === it.id && a.tmdb_media === it.media && a.ativo);
const futuro = it=> it.data && it.data > hojeD();
function acaoHTML(it){
  const m = meuDG(it); if(m) return `<span class="dc-ja">${seloStatus(m)}</span>`;
  if(futuro(it)) return `<button type="button" aria-label="Avisar quando sair ${esc(it.titulo)}" class="dc-av ${avisoOn(it) ? "on" : ""}" data-dc-av="${it.media}:${it.id}" aria-pressed="${avisoOn(it)}">${SINO} ${avisoOn(it) ? "Aviso ligado" : "Avisar"}</button>`;
  return `<button type="button" class="dc-add" aria-label="Quero ver ${esc(it.titulo)}" data-dc-add="${it.media}:${it.id}">${IC_MAIS}Quero ver</button>`;
}
function capaHTML(it){ return `<div class="dc-it"><div class="dc-cp" style="${it.poster || it.img ? `background-image:url('${it.img ? esc(it.img) : POSTER(it.poster)}')` : `background:${posterGradient(it.titulo)}`}" data-dc-ficha="${it.media}:${it.id}" role="button" tabindex="0" aria-label="${esc(it.titulo)}"></div><b>${esc(it.titulo)}</b><small>${it.soAno ? it.data.slice(0, 4) : it.data ? (futuro(it) ? "Estreia " : "") + dataCurtaBR(it.data) + (it.data.slice(0, 4) !== String(anoAtual()) ? " " + it.data.slice(0, 4) : "") : ""}</small>${acaoHTML(it)}</div>`; }
async function fileiraEmBreve(){
  const [m, t] = await Promise.all([tm('discover/movie', { "release_date.gte": hojeD(), with_release_type:"2|3|4", sort_by:"popularity.desc" }), tm('discover/tv', { "first_air_date.gte": hojeD(), sort_by:"popularity.desc" })]);
  return [...(m.results || []).map(r=> item(r, "movie")), ...(t.results || []).map(r=> item(r, "tv"))].filter(futuro).sort((a, b)=> a.data.localeCompare(b.data)).slice(0, 18);
}
/* No máximo 3 da mesma origem por fileira. Produções em inglês ficam fora do limite, porque somam vários países. */
function variar(lista, max = 12){
  const c = {}, v = new Set();
  return lista.filter(it=>{ const k = it.media + it.id; if(v.has(k)) return false; v.add(k); if(DG.esconder && jaTenho(it)) return false;
    const g = LINGUA_GRUPO[it.lingua] || it.lingua; if(!g || g === "en") return true; c[g] = (c[g] || 0) + 1; return c[g] <= 3; }).slice(0, max);
}
const intercalar = (a, b)=>{ const o = []; for(let i = 0; i < Math.max(a.length, b.length); i++){ if(a[i]) o.push(a[i]); if(b[i]) o.push(b[i]); } return o; };
async function dosDois(pm, pt){
  const l = await Promise.all([[ "movie", pm ], [ "tv", pt || pm ]].map(async ([m, p])=>{ const r = await tm(`discover/${m}`, { sort_by:"popularity.desc", "vote_count.gte":20, ...p }); return (r.results || []).map(x=> item(x, m)); }));
  return intercalar(l[0], l[1]);
}
/* Os streamings da pessoa são os que mais aparecem nos títulos dela */
function meusStreamings(){
  const c = {}; shows.forEach(s=> (s.streaming || []).forEach(x=> c[x] = (c[x] || 0) + 1));
  return ONDE_BR.filter(([, n])=> c[n]).sort((a, b)=> c[b[1]] - c[a[1]]).slice(0, 3);
}
async function deAmigosDG(){
  if(!SUG.tentou.amigos){ SUG.tentou.amigos = true; await buscarDosAmigos(); }
  return (SUG.amigos || []).filter(t=> t.tmdbId && t.vistoPorAmigo).map(t=> ({ id:Number(t.tmdbId), media:t.tmdbMedia, titulo:t.titulo, img:t.imagem, data:t.ano ? `${t.ano}-01-01` : "", soAno:true, generos:[], lingua:"" }));
}
async function generoFavorito(){
  const g = await generos(); const cont = {};
  shows.forEach(s=> (s.genero || "").split("/").map(x=> x.trim().toLowerCase()).filter(Boolean).forEach(x=> cont[x] = (cont[x] || 0) + ((s.minhaNota || 3) >= 4 ? 2 : 1)));
  const top = Object.entries(cont).sort((a, b)=> b[1] - a[1]).map(x=> x[0]);
  for(const n of top){ const m = g.movie.find(x=> x.name.toLowerCase().startsWith(n.slice(0, 6))); if(m) return m; }
  return null;
}
const ossoDG = (n, c)=> `<div class="${c} osso" aria-busy="true"><span class="sr-only" role="status">Carregando</span>${'<div class="dc-it"><div class="dc-cp"></div><b>&nbsp;</b><small>&nbsp;</small></div>'.repeat(n)}</div>`;
async function renderTudo(box, vez){
  box.innerHTML = [1, 2, 3].map(()=> `<div class="dc-fh"><h3 class="am-h">&nbsp;</h3></div>${ossoDG(6, "dc-fil")}`).join("");
  const st = meusStreamings(), nada = ()=> [];
  let falhas = 0; const tenta = p=> p.catch(e=>{ console.error(e); falhas++; return []; });
  const [breve, nos, am, br, curtos, alta, fav] = await Promise.all([
    tenta(fileiraEmBreve()),
    st.length ? tenta(dosDois({ with_watch_providers: st.map(x=> x[0]).join("|"), with_watch_monetization_types:"flatrate" })) : nada(),
    tenta(deAmigosDG()),
    tenta(dosDois({ with_origin_country:"BR", "vote_count.gte":5 })),
    tenta(dosDois({ "with_runtime.gte":60, "with_runtime.lte":95, "vote_count.gte":100 }, { "with_runtime.gte":15, "with_runtime.lte":30, "vote_count.gte":100 })),
    tenta(tm('trending/all/week').then(r=> (r.results || []).filter(x=> x.media_type !== "person").map(x=> item(x)))),
    tenta((async ()=>{ const g = await generoFavorito(); if(!g) return []; const r = await tm('discover/movie', { with_genres:g.id, sort_by:"popularity.desc", "vote_count.gte":50 }); const l = (r.results || []).map(x=> item(x, "movie")); l.nome = g.name; return l; })())]);
  if(vez !== DG.vez) return;
  if(falhas && ![breve, nos, br, curtos, alta].some(l=> l.length)){ box.innerHTML = `<div class="empty-sm">Não consegui falar com o TMDB agora.</div><button type="button" class="btn btn-ghost" data-dg-denovo>Tentar de novo</button>`; if(!am.length) return; }
  const fil = (t, l, at)=> l.length ? `<div class="dc-fh"><h3 class="am-h">${esc(t)}</h3>${at ? `<button type="button" class="dc-link" data-dc-at="${at}" aria-label="Ver todos: ${esc(t)}">Ver todos</button>` : ""}</div><div class="dc-fil">${l.map(capaHTML).join("")}</div>` : "";
  const nomes = st.map(x=> x[1]);
  const html = fil(nomes.length === 1 ? `Em ${nomes[0]}` : "Nos seus streamings", variar(nos)) + fil("O que seus amigos viram", variar(am)) + fil("Brasileiros", (DG.esconder ? br.filter(x=> !jaTenho(x)) : br).slice(0, 12), "o-br")
    + fil("Curtos para hoje", variar(curtos)) + (fav.nome ? fil(`Porque você gosta de ${fav.nome.toLowerCase()}`, variar(fav)) : "") + fil("Em alta", variar(alta), "alta") + fil("Em breve", variar(breve), "breve");
  if(html) box.innerHTML = html + (falhas ? `<p class="cm-p">Parte das sugestões não carregou.</p><button type="button" class="btn btn-ghost" data-dg-denovo>Tentar de novo</button>` : "");
  else if(!falhas) box.innerHTML = `<div class="empty-sm">Você já tem tudo o que eu trouxe agora. Escolha uma origem ou desligue "Esconder o que já tenho".</div>`;
}
async function buscaMedia(media){
  const key = media === "movie" ? "primary_release_date" : "first_air_date", p = { sort_by:"popularity.desc", page: DG.pag };
  if(DG.atalho === "alta" && !DG.ano && !DG.genero && !DG.onde && !DG.origem){ const r = await tm(`trending/${media}/week`, { page: DG.pag }); return { lista:(r.results || []).map(x=> item(x, media)), total:r.total_results || 0, pags:r.total_pages || 1 }; }
  if(DG.atalho === "breve"){ p[`${key}.gte`] = hojeD(); }
  if(DG.atalho === "novos"){ p[`${key}.lte`] = hojeD(); p[`${key}.gte`] = diaLocal(new Date(Date.now() - 365 * 864e5)); p["vote_count.gte"] = 10; }
  if(DG.atalho === "notas"){ p.sort_by = "vote_average.desc"; p["vote_count.gte"] = 300; }
  if(DG.ano){ p[`${key}.gte`] = p[`${key}.gte`] && p[`${key}.gte`] > `${DG.ano}-01-01` ? p[`${key}.gte`] : `${DG.ano}-01-01`; p[`${key}.lte`] = p[`${key}.lte`] && p[`${key}.lte`] < `${DG.ano}-12-31` ? p[`${key}.lte`] : `${DG.ano}-12-31`; }
  const gen = [DG.genero, DG.origem === "anime" ? "16" : ""].filter(Boolean).join(","); if(gen) p.with_genres = gen;
  if(DG.origem === "anime") p.with_original_language = "ja";
  else if(DG.origem){ p.with_origin_country = PAISES[DG.origem]; if(DG.origem === "asia" && !DG.genero) p.without_genres = "16"; }
  if(!p["vote_count.gte"] && DG.atalho !== "breve") p["vote_count.gte"] = DG.origem === "br" ? 3 : 20;   // tira o que quase ninguém conhece
  if(DG.onde){ p.with_watch_providers = DG.onde; p.with_watch_monetization_types = "flatrate"; }
  const r = await tm(`discover/${media}`, p); return { lista:(r.results || []).map(x=> item(x, media)), total:r.total_results || 0, pags:r.total_pages || 1 };
}
async function paginaGrade(){
  if(DG.q){
    const r = await tm('search/multi', { query: DG.q, page: DG.pag });
    let l = (r.results || []).filter(x=> x.media_type === "movie" || x.media_type === "tv").map(x=> item(x));
    if(DG.tipo !== "todos") l = l.filter(x=> x.media === DG.tipo);
    return { lista:l, pags:r.total_pages || 1 };
  }
  const rs = await Promise.all((DG.tipo === "todos" ? ["movie","tv"] : [DG.tipo]).map(buscaMedia));
  return { lista: rs.length > 1 ? intercalar(rs[0].lista, rs[1].lista) : rs[0].lista, pags: Math.max(...rs.map(r=> r.pags)) };
}
async function renderGrade(box, vez, mais){
  if(!mais){ DG.pag = 1; DG.itens = []; DG.fim = false; box.innerHTML = ossoDG(9, "dc-grade"); }
  const antes = DG.itens.length;
  try{
    /* esconder o que já tenho pode esvaziar uma página: busca até 3 seguidas para a tela não ficar curta */
    for(let i = 0; i < 3 && DG.itens.length - antes < 9 && !DG.fim; i++){
      const { lista, pags } = await paginaGrade(); if(vez !== DG.vez) return;
      const tem = new Set(DG.itens.map(x=> x.media + x.id));
      lista.forEach(x=>{ if(!tem.has(x.media + x.id) && !(DG.esconder && !DG.q && jaTenho(x))) { tem.add(x.media + x.id); DG.itens.push(x); } });
      if(DG.pag >= Math.min(pags, 500)) DG.fim = true; else DG.pag++;
    }
  }catch(e){ console.error(e); if(vez !== DG.vez) return;
    if(mais){ showToast("Não consegui carregar mais agora"); const b = box.querySelector('[data-dg-mais]'); if(b){ b.disabled = false; b.textContent = "Carregar mais"; } return; }
    if(!DG.itens.length){ box.innerHTML = `<div class="empty-sm">Não consegui falar com o TMDB agora.</div><button type="button" class="btn btn-ghost" data-dg-denovo>Tentar de novo</button>`; return; }
  }
  const pe = DG.fim ? "" : `<button type="button" class="btn btn-ghost dg-mais" data-dg-mais>Carregar mais</button>`;
  if(mais){
    box.querySelector('.dc-grade').insertAdjacentHTML('beforeend', DG.itens.slice(antes).map(capaHTML).join(""));
    box.querySelector('.dg-pe').innerHTML = pe; box.querySelectorAll('.dc-grade [data-dc-ficha]')[antes]?.focus({ preventScroll:true }); return;
  }
  box.innerHTML = DG.itens.length ? `<div class="dc-grade">${DG.itens.map(capaHTML).join("")}</div><div class="dg-pe">${pe}</div>` : `<div class="empty-sm">Nada com esses filtros. Tente tirar um deles.</div>`;
}
const TIPOS_DG = [["todos","Filmes e séries"],["movie","Filmes"],["tv","Séries"]];
const nFiltrosDG = ()=> [DG.ano, DG.genero, DG.onde, DG.tipo !== "todos", DG.atalho !== "tudo"].filter(Boolean).length;
function ativosDG(){
  const g = DG.gen ? [...DG.gen.movie, ...DG.gen.tv].find(x=> String(x.id) === String(DG.genero)) : null;
  const ch = [];
  if(DG.atalho !== "tudo") ch.push(["atalho", (ATALHOS.find(x=> x[0] === DG.atalho) || [])[1]]);
  if(DG.tipo !== "todos") ch.push(["tipo", (TIPOS_DG.find(x=> x[0] === DG.tipo) || [])[1]]);
  if(DG.ano) ch.push(["ano", DG.ano]); if(DG.genero && g) ch.push(["genero", g.name]); if(DG.onde) ch.push(["onde", (ONDE_BR.find(x=> x[0] === DG.onde) || [])[1]]);
  return ch.length ? ch.map(([k, t])=> `<button type="button" class="pill active fa-x" data-dgx="${k}" aria-label="Tirar filtro ${esc(t)}">${esc(t)} <span aria-hidden="true">✕</span></button>`).join("") + `<button type="button" class="pill" data-dgx="tudo">Limpar</button>` : "";
}
async function renderDescobrir(){
  let sec = document.querySelector('.tab-descobrir');
  if(!sec){ sec = document.createElement('section'); sec.className = 'people-page app-only tab-descobrir'; document.querySelector('.tab-novidades').after(sec);
    sec.innerHTML = `<div class="nv-seg-slot"></div><div class="filter-box dg-box"><div class="search-wrap"><span class="s-ic" aria-hidden="true"><svg class="ic" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span><input class="search" id="dgBusca" type="search" placeholder="Buscar título" aria-label="Buscar título" autocomplete="off"><button type="button" class="fbtn-m fbtn-ic" id="dgFiltros" aria-label="Filtros"><svg class="ic" viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg><span class="fbadge" id="dgN"></span></button></div>
      <div class="chips-status dg-at" role="group" aria-label="Origem">${ORIGENS.map(([k, t])=> `<button type="button" class="pill" data-dgo="${k}">${t}</button>`).join("")}</div><div class="f-ativos" id="dgAtivos"></div></div><div id="dgCorpo"></div><label class="dg-esc"><input type="checkbox" id="dgEsc"><span>Esconder o que já tenho</span></label>`;
  }
  sec.querySelector('.nv-seg-slot').innerHTML = `<h2 class="nv-tit">Novidades</h2>` + abasNovidades("descobrir");
  sec.querySelectorAll('[data-dgo]').forEach(b=>{ const on = b.dataset.dgo === DG.origem; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  sec.querySelector('.dg-at').hidden = !!DG.q; sec.querySelector('#dgEsc').checked = DG.esconder; sec.querySelector('.dg-esc').hidden = !!DG.q;
  const at = sec.querySelector('#dgAtivos'); at.innerHTML = ativosDG(); at.hidden = !at.innerHTML;
  const n = nFiltrosDG(), bd = sec.querySelector('#dgN'); bd.textContent = n || ""; bd.hidden = !n;
  const vez = ++DG.vez;
  if(avisos === null) await carregarAvisos(); if(vez !== DG.vez) return;
  const corpo = sec.querySelector('#dgCorpo');
  if(DG.atalho === "tudo" && DG.tipo === "todos" && !DG.origem && !DG.q && !DG.ano && !DG.genero && !DG.onde) renderTudo(corpo, vez); else renderGrade(corpo, vez);
}
async function folhaDG(){
  const g = await generos(); const lista = DG.tipo === "movie" ? g.movie : DG.tipo === "todos" ? [...new Map([...g.movie, ...g.tv].map(x=> [x.name, x])).values()] : g.tv;
  const grp = (t, k, ops)=> `<div class="flabel">${t}</div><div class="fl-ops">${ops.map(([v, r])=> `<button type="button" class="pill ${String(DG[k]) === String(v) ? "active" : ""}" data-dgf="${k}" data-v="${v}" aria-pressed="${String(DG[k]) === String(v)}">${esc(r)}</button>`).join("")}</div>`;
  const anos = [anoAtual() + 1, anoAtual(), anoAtual() - 1, anoAtual() - 2].map(a=> [String(a), String(a)]);
  abrirDialogo({ titulo:"Filtros", classe:"dg-folha", corpo: grp("Mostrar", "atalho", ATALHOS) + grp("Tipo", "tipo", TIPOS_DG) + grp("Ano", "ano", [["","Todos"], ...anos]) + grp("Gênero", "genero", [["","Todos"], ...lista.map(x=> [String(x.id), x.name])]) + grp("Onde assistir", "onde", [["","Todos"], ...ONDE_BR]),
    botoes:[{ texto:"Limpar", classe:"btn-ghost", acao: ()=>{ Object.assign(DG, { ano:"", genero:"", onde:"", atalho:"tudo", tipo:"todos" }); renderDescobrir(); } }, { texto:"Ver resultados", classe:"btn-primary", acao: ()=>{ renderDescobrir(); } }],
    aoAbrir: c=> c.addEventListener('click', e=>{ const b = e.target.closest('[data-dgf]'); if(!b) return; DG[b.dataset.dgf] = b.dataset.v; if(b.dataset.dgf === "tipo") DG.genero = ""; b.parentElement.querySelectorAll('button').forEach(x=>{ x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); }); }) });
}
async function adicionarDoTmdb(media, id, btn){
  const tx = btn.innerHTML; btn.disabled = true; btn.textContent = "Salvando";
  const novo = await adicionarTitulo({ tmdbId:Number(id), tmdbMedia:media, titulo:btn.closest('.dc-it')?.querySelector('b')?.textContent || "" }, "Quero assistir", { de:"descobrir", aoDesfazer: ()=> document.querySelectorAll(`.dc-ja[data-ja="${media}:${id}"]`).forEach(x=> x.replaceWith(Object.assign(btn, { disabled:false, innerHTML:tx }))) });
  if(!novo){ btn.disabled = false; btn.innerHTML = tx; return; }
  btn.insertAdjacentHTML('afterend', `<span class="dc-ja" data-ja="${media}:${id}">${seloStatus(novo)}</span>`); btn.remove();   // troca só este botão: a tela não pula
}
async function avisarDoTmdb(media, id, titulo){
  if(avisos === null) await carregarAvisos();
  const on = (avisos || []).some(a=> a.tmdb_id === Number(id) && a.tmdb_media === media && a.ativo);
  let dt = null; try{ const d = await tm(`${media}/${id}`); dt = d.release_date || d.first_air_date || null; }catch(e){}
  const row = { user_id: currentUser.id, tmdb_media: media, tmdb_id: Number(id), titulo, imagem_url: null, data_lancamento: dt, ativo: !on };
  try{ const d = await tm(`${media}/${id}`); row.imagem_url = d.poster_path ? POSTER(d.poster_path) : null; }catch(e){}
  const { error } = await sb.from('avisos').upsert(row); if(error){ showToast("Não consegui salvar o aviso"); return false; }
  avisos = (avisos || []).filter(a=> !(a.tmdb_id === row.tmdb_id && a.tmdb_media === media)).concat(row);
  showToast(row.ativo ? `Aviso ligado para ${titulo}` : `Aviso desligado para ${titulo}`, { acao:"Desfazer", onAcao: ()=> avisarDoTmdb(media, id, titulo) });
  document.querySelectorAll(`[data-dc-av="${media}:${id}"]`).forEach(b=>{ b.classList.toggle("on", row.ativo); b.setAttribute("aria-pressed", row.ativo); b.innerHTML = `${SINO} ${row.ativo ? "Aviso ligado" : "Avisar"}`; });
  return true;
}
async function fichaTmdb(media, id, origem){
  try{
    const t = await completarDoTmdb({ tmdbId:Number(id), tmdbMedia:media });
    abrirFicha({ ...t, id:`tmdb:${media}:${id}`, status:"" }, origem, { publico:true });
  }catch(e){ console.error(e); showToast("Não consegui abrir agora"); }
}
let dgT = null;
document.addEventListener('input', e=>{ if(e.target.id !== 'dgBusca') return; clearTimeout(dgT); dgT = setTimeout(()=>{ DG.q = e.target.value.trim(); renderDescobrir(); }, 400); });
document.addEventListener('click', e=>{
  const t = e.target;
  const og = t.closest('[data-dgo]'); if(og){ DG.origem = og.dataset.dgo; medir("descobrir_origem"); renderDescobrir(); return; }
  const ma = t.closest('[data-dg-mais]'); if(ma){ ma.disabled = true; ma.textContent = "Carregando"; medir("descobrir_mais"); renderGrade(document.getElementById('dgCorpo'), DG.vez, true); return; }
  if(t.closest('[data-dg-denovo]')){ renderDescobrir(); return; }
  if(t.closest('#dgFiltros')){ folhaDG(); return; }
  const x = t.closest('[data-dgx]'); if(x){ const k = x.dataset.dgx; if(k === "tudo") Object.assign(DG, { ano:"", genero:"", onde:"", atalho:"tudo", tipo:"todos" }); else DG[k] = k === "atalho" ? "tudo" : k === "tipo" ? "todos" : ""; renderDescobrir(); return; }
  const vt = t.closest('[data-dc-at]'); if(vt){ const k = vt.dataset.dcAt; if(k === "o-br") DG.origem = "br"; else DG.atalho = k; renderDescobrir(); window.scrollTo({ top:0, behavior:"smooth" }); return; }
  const ad = t.closest('[data-dc-add]'); if(ad){ const [m, i] = ad.dataset.dcAdd.split(":"); adicionarDoTmdb(m, i, ad); return; }
  const av = t.closest('[data-dc-av]'); if(av){ const [m, i] = av.dataset.dcAv.split(":"); av.disabled = true; avisarDoTmdb(m, i, av.closest('.dc-it')?.querySelector('b')?.textContent || "").finally(()=> av.disabled = false); return; }
  const fi = t.closest('[data-dc-ficha]'); if(fi){ const [m, i] = fi.dataset.dcFicha.split(":"); const s = shows.find(x=> x.tmdbId === Number(i) && x.tmdbMedia === m); if(s) abrirFicha(s, fi); else fichaTmdb(m, i, fi); }
});
document.addEventListener('change', e=>{ if(e.target.id !== 'dgEsc') return; DG.esconder = e.target.checked; try{ localStorage.setItem('tw-dg-esconder', DG.esconder ? "1" : "0"); }catch(x){} renderDescobrir(); });
document.addEventListener('keydown', e=>{ const f = e.target.closest?.('[data-dc-ficha]'); if(f && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); f.click(); } });
/* liga a aba nas Novidades */
const _abasDG = abasNovidades;
abasNovidades = function(atual){ return _abasDG(atual).replace(/style="grid-template-columns:repeat\((\d),1fr\)"/, (m0, n)=> `style="grid-template-columns:repeat(${Number(n) + 1},1fr)"`).replace('data-nav-ir="novidades">Para você</button>', `data-nav-ir="novidades">Para você</button><button type="button" role="tab" aria-selected="${atual === "descobrir"}" class="${atual === "descobrir" ? "on" : ""}" data-nav-ir="descobrir">Descobrir</button>`); };
new MutationObserver(()=>{ if(document.body.dataset.tab === "descobrir") renderDescobrir(); }).observe(document.body, { attributes:true, attributeFilter:["data-tab"] });
