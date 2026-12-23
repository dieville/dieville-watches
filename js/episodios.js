/* The Watchlist: episódios na ficha (onda b, 23/12/2026)
   Lista por temporada vinda do TMDB, episódio com resumo, "Vi este episódio", comentários do episódio
   (só aparecem depois de visto), curtir, aviso de spoiler e GIF pelo KLIPY. */
const ep = { s:null, temp:1, lista:null, aberto:null, coms:null, gifs:null, rascunho:{ texto:"", spoiler:false, gif:null } };
const IMG_TMDB = "https://image.tmdb.org/t/p/";
const vistoEp = (s, t, e)=> s.status === "Concluída" || (s.temporada && (s.temporada > t || (s.temporada === t && (s.episodio || 0) >= e)));
async function montarEpisodios(s){
  if(s.tipo === "Filme" || s.tmdbMedia !== "tv" || !s.tmdbId || !TMDB_KEY) return;
  const fx = document.querySelector('.modal .fx'); if(!fx) return;
  let box = document.getElementById('fxEps');
  if(!box){ box = document.createElement('section'); box.id = 'fxEps'; box.className = 'ep-box'; box.setAttribute('aria-label', 'Episódios'); fx.querySelector('.fx-dados')?.after(box); }
  ep.s = s; ep.temp = s.temporada || 1; ep.aberto = null; ep.verVistos = false;
  box.innerHTML = `<div class="ep-car">Carregando episódios…</div>`;
  try{
    const d = await tmdbGet(`tv/${s.tmdbId}`);
    ep.temporadas = (d.seasons || []).filter(x=> x.season_number > 0).map(x=> x.season_number);
    await carregarTemporada();
  }catch(e){ box.innerHTML = ""; }
}
async function carregarTemporada(){
  ep.coms_n = {};
  sb.rpc('contagem_comentarios_temporada', { p_tmdb_id: ep.s.tmdbId, p_media: ep.s.tmdbMedia, p_t: ep.temp }).then(({ data })=>{
    ep.coms_n = Object.fromEntries((data || []).map(r=> [r.episodio, Number(r.total)])); if(!ep.aberto) renderEpisodios();
  }, ()=>{});
  const d = await tmdbGet(`tv/${ep.s.tmdbId}/season/${ep.temp}`);
  ep.lista = (d.episodes || []).map(x=> ({ n:x.episode_number, nome:x.name, resumo:x.overview, min:x.runtime, img:x.still_path, data:x.air_date }));
  renderEpisodios();
}
function renderEpisodios(){
  const box = document.getElementById('fxEps'); if(!box || !ep.lista) return;
  const s = shows.find(x=> x.id === ep.s.id) || ep.s;
  if(ep.aberto) return renderEpisodio();
  const abas = (ep.temporadas || [ep.temp]).map(n=> `<button type="button" role="tab" aria-selected="${n === ep.temp}" class="${n === ep.temp ? "on" : ""}" data-ep-temp="${n}">Temporada ${n}</button>`).join("");
  const vistos = ep.lista.filter(e=> vistoEp(s, ep.temp, e.n)).length, total = ep.lista.length;
  const prox = ep.lista.find(e=> !vistoEp(s, ep.temp, e.n));
  const esconder = !ep.verVistos && prox ? Math.max(0, ep.lista.indexOf(prox) - 2) : 0;
  const dataBR = d=> d ? new Date(d + "T12:00").toLocaleDateString("pt-BR", { day:"2-digit", month:"2-digit" }) : "";
  const CHV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const BAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
  const linha = e=>{ const v = vistoEp(s, ep.temp, e.n), px = prox && e.n === prox.n, nc = (ep.coms_n || {})[e.n] || 0;
    const img = e.img ? `background-image:url('${IMG_TMDB}w185${esc(e.img)}')` : `background:${posterGradient(e.nome || String(e.n))}`;
    return `<li class="ep-r4 ${px ? "prx" : ""} ${v ? "visto" : ""}">
      <button type="button" class="ep-abre" data-ep="${e.n}" aria-label="Abrir E${e.n}: ${esc(e.nome || "")}${nc ? `, ${plural(nc, "comentário", "comentários")}` : ""}">
        <span class="ep-th" style="${img}"></span>
        <span class="ep-t4"><b>E${e.n} · ${esc(e.nome || `Episódio ${e.n}`)}</b><small>${[px ? "Próximo" : dataBR(e.data), e.min ? `${e.min} min` : ""].filter(Boolean).join(" · ")}${nc ? ` · <span class="ep-nc">${BAL}${nc}</span>` : ""}</small></span>
        <span class="ep-chv">${CHV}</span></button>
      <span class="ep-sep" aria-hidden="true"></span>
      <button type="button" class="ep-ck ${v ? "on" : ""}" data-ep-ck="${e.n}" aria-pressed="${v}" aria-label="${v ? "Desmarcar" : "Marcar"} E${e.n} como visto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></li>`; };
  box.innerHTML = `<h3 class="fx-sec">Episódios</h3>
    ${abas.length > 1 || (ep.temporadas || []).length > 1 ? `<div class="ep-abas" role="tablist" aria-label="Temporadas">${abas}</div>` : `<div class="ep-abas"><button type="button" class="on" aria-selected="true">Temporada ${ep.temp}</button></div>`}
    <div class="ep-prog"><div class="ep-prog-l"><small>${vistos} de ${total} vistos</small>${vistos < total ? `<button type="button" class="fx-mais" data-ep-todos>Marcar a temporada inteira</button>` : ""}</div><div class="ep-bar"><i style="width:${total ? Math.round(vistos / total * 100) : 0}%"></i></div></div>
    ${esconder ? `<button type="button" class="fx-mais" data-ep-vervistos>Ver ${plural(esconder, "episódio visto", "episódios vistos")} do começo</button>` : ""}
    <ol class="ep-lista4">${ep.lista.slice(esconder).map(linha).join("")}</ol>`;
}
async function abrirEpisodio(n){
  ep.aberto = n; ep.coms = null; ep.gifs = null; ep.rascunho = { texto:"", spoiler:false, gif:null };
  renderEpisodio(); carregarComsEp();
}
async function carregarComsEp(){
  const s = ep.s;
  const { data, error } = await sb.rpc('comentarios_episodio', { p_tmdb_id: s.tmdbId, p_media: s.tmdbMedia, p_t: ep.temp, p_e: ep.aberto });
  ep.coms = error ? { erro:true } : (data || { visto:false, comentarios:[] });
  renderEpisodio();
}
function comEpHTML(c){
  const corpo = (c.spoiler && !c.minha && !c._rev) ? `<button type="button" class="b3" data-ep-rev="${c.id}">Tem spoiler. Mostrar</button>`
    : `${c.texto ? `<div>${esc(c.texto)}</div>` : ""}${c.gif_url ? `<img class="ep-gif" src="${esc(c.gif_url)}" alt="GIF" loading="lazy">` : ""}`;
  return `<div class="cm-c"><span class="cm-avw">${fotoHTML(c, "cm-av")}</span><div class="cm-b"><div class="cm-meta"><b>${esc((c.nome || "Alguém").split(" ")[0])}${c.minha ? " (você)" : ""}</b><span>${tempoAtras(c.created_at)}</span></div>
    <div class="cm-t">${corpo}</div>
    <button type="button" class="ep-curt ${c.curti ? "on" : ""}" data-ep-curtir="${c.id}" aria-pressed="${c.curti}" aria-label="${c.curti ? "Descurtir" : "Curtir"}">${c.curti ? "♥" : "♡"} ${c.curtidas || ""}</button></div></div>`;
}
function renderEpisodio(){
  const box = document.getElementById('fxEps'); if(!box) return;
  const s = shows.find(x=> x.id === ep.s.id) || ep.s, e = ep.lista.find(x=> x.n === ep.aberto); if(!e) return;
  const v = vistoEp(s, ep.temp, e.n), c = ep.coms, r = ep.rascunho;
  let coms = `<div class="ep-car">Carregando comentários…</div>`;
  if(c?.erro) coms = `<div class="empty-sm">Não consegui carregar os comentários.</div>`;
  else if(c && !c.visto) coms = `<div class="ep-trava">${c.total ? `${plural(c.total, "comentário", "comentários")} de amigos neste episódio. ` : ""}Marque como visto para ver e comentar sem levar spoiler.</div>`;
  else if(c) coms = (c.comentarios.length ? c.comentarios.map(comEpHTML).join("") : `<div class="empty-sm">Ninguém comentou este episódio ainda. Seja a primeira pessoa.</div>`)
    + `<div class="ep-comp"><label class="sr-only" for="epTxt">Seu comentário</label><textarea id="epTxt" maxlength="280" rows="2" placeholder="O que achou do episódio?">${esc(r.texto)}</textarea>
      ${r.gif ? `<div class="ep-gifsel"><img src="${esc(r.gif)}" alt="GIF escolhido"><button type="button" class="b3" data-ep-gifx>Tirar GIF</button></div>` : ""}
      <div class="ep-acts"><label class="cm-chk"><input type="checkbox" id="epSp" ${r.spoiler ? "checked" : ""}><span>Tem spoiler</span></label>
      ${KLIPY_KEY ? `<button type="button" class="b3" data-ep-gifbusca>GIF</button>` : ""}<button type="button" class="b2" data-ep-enviar>Enviar</button></div>
      ${ep.gifs ? `<div class="ep-gifbox"><input type="search" id="epGifQ" placeholder="Buscar GIF" aria-label="Buscar GIF"><div class="ep-gifgrid">${ep.gifs.map(g=> `<button type="button" data-ep-gif="${esc(g)}"><img src="${esc(g)}" alt="" loading="lazy"></button>`).join("")}</div><small class="cm-sel">GIFs do KLIPY</small></div>` : ""}</div>`;
  box.innerHTML = `<button type="button" class="b3 ep-voltar" data-ep-voltar>‹ Episódios</button>
    ${e.img ? `<img class="ep-img" src="${IMG_TMDB}w500${esc(e.img)}" alt="">` : ""}
    <div class="ep-hd"><span class="ep-ey">T${ep.temp} · E${e.n}${e.min ? ` · ${e.min} min` : ""}</span><h3 class="ep-h">${esc(e.nome || `Episódio ${e.n}`)}</h3></div>
    ${v ? `<p class="fx-resumo">${esc(e.resumo || "Sem resumo no TMDB.")}</p>` : `<p class="fx-resumo">${esc(e.resumo || "Sem resumo no TMDB.")}</p>`}
    ${v ? `<div class="ep-ok">✓ Você viu este episódio</div>` : `<button type="button" class="btn btn-primary ep-vi" data-ep-vi>Vi este episódio</button>`}
    <h4 class="ep-h4">Comentários do episódio</h4>${coms}`;
}
async function buscarGifs(q){
  try{
    const u = `https://api.klipy.com/api/v1/${KLIPY_KEY}/gifs/${q ? "search" : "trending"}?per_page=18&locale=pt${q ? `&q=${encodeURIComponent(q)}` : ""}&customer_id=${encodeURIComponent(currentUser?.id || "tw")}`;
    const d = await (await fetch(u)).json();
    const itens = d?.data?.data || [];
    const url = it=>{ const f = it.file || it.files || {}; for(const k of ["sm","xs","md","tinygif","gif"]){ const g = f[k]; const x = g?.gif?.url || g?.webp?.url || g?.url; if(x) return x; } return null; };
    ep.gifs = itens.map(url).filter(Boolean);
  }catch(e){ ep.gifs = []; showToast("Não consegui buscar GIFs agora"); }
  renderEpisodio(); document.getElementById('epGifQ')?.focus();
}
function lerRascEp(){ const t = document.getElementById('epTxt'), sp = document.getElementById('epSp'); if(t) ep.rascunho.texto = t.value; if(sp) ep.rascunho.spoiler = sp.checked; }
document.addEventListener('click', async ev=>{
  const box = document.getElementById('fxEps'); if(!box || !box.contains(ev.target)) return;
  const t = ev.target, s = shows.find(x=> x.id === ep.s.id) || ep.s;
  const tb = t.closest('[data-ep-temp]'); if(tb){ ep.temp = Number(tb.dataset.epTemp); ep.verVistos = false; carregarTemporada(); return; }
  if(t.closest('[data-ep-vervistos]')){ ep.verVistos = true; renderEpisodios(); return; }
  if(t.closest('[data-ep-todos]')){ const ult = Math.max(...ep.lista.map(e=> e.n));
    const novo = await salvarCampos(s.id, { temporada: ep.temp, episodio: ult, ...(s.status === "Quero assistir" ? { status:"Assistindo" } : {}) }); if(!novo) return;
    ep.s = novo; showToast(`Temporada ${ep.temp} marcada como vista`); if(window._fxReabrir) window._fxReabrir(novo); else renderEpisodios(); return; }
  const ck = t.closest('[data-ep-ck]');
  if(ck){ const n = Number(ck.dataset.epCk), v = vistoEp(s, ep.temp, n);
    const campos = v ? { temporada: ep.temp, episodio: n - 1, ...(s.status === "Concluída" ? { status:"Assistindo" } : {}) } : { temporada: ep.temp, episodio: n, ...(s.status === "Quero assistir" ? { status:"Assistindo" } : {}) };
    const novo = await salvarCampos(s.id, campos); if(!novo) return;
    ep.s = novo; showToast(v ? `E${n} desmarcado` : `T${ep.temp} · E${n} marcado como visto`);
    if(window._fxReabrir) window._fxReabrir(novo); else renderEpisodios(); return; }
  const it = t.closest('[data-ep]'); if(it){ abrirEpisodio(Number(it.dataset.ep)); box.scrollIntoView({ block:"start" }); return; }
  if(t.closest('[data-ep-voltar]')){ ep.aberto = null; renderEpisodios(); return; }
  if(t.closest('[data-ep-vi]')){
    const r = await salvarCampos(s.id, { temporada: ep.temp, episodio: ep.aberto, ...(s.status === "Quero assistir" ? { status:"Assistindo" } : {}) });
    if(r === false) return; showToast(`T${ep.temp} · E${ep.aberto} marcado como visto`); ep.s = shows.find(x=> x.id === s.id) || s; carregarComsEp(); return;
  }
  const rv = t.closest('[data-ep-rev]'); if(rv){ const c = ep.coms.comentarios.find(x=> x.id === rv.dataset.epRev); if(c) c._rev = true; lerRascEp(); renderEpisodio(); return; }
  const cu = t.closest('[data-ep-curtir]');
  if(cu){ const c = ep.coms.comentarios.find(x=> x.id === cu.dataset.epCurtir); if(!c) return;
    const q = c.curti ? sb.from('comentario_curtidas').delete().eq('comentario_id', c.id).eq('user_id', currentUser.id) : sb.from('comentario_curtidas').insert({ comentario_id: c.id });
    const { error } = await q; if(error){ showToast("Não consegui curtir"); return; }
    c.curti = !c.curti; c.curtidas = (c.curtidas || 0) + (c.curti ? 1 : -1); lerRascEp(); renderEpisodio(); return; }
  if(t.closest('[data-ep-gifbusca]')){ lerRascEp(); if(ep.gifs){ ep.gifs = null; renderEpisodio(); } else buscarGifs(""); return; }
  const g = t.closest('[data-ep-gif]'); if(g){ lerRascEp(); ep.rascunho.gif = g.dataset.epGif; ep.gifs = null; renderEpisodio(); return; }
  if(t.closest('[data-ep-gifx]')){ lerRascEp(); ep.rascunho.gif = null; renderEpisodio(); return; }
  const env = t.closest('[data-ep-enviar]');
  if(env){ lerRascEp(); const r = ep.rascunho;
    if(!r.texto.trim() && !r.gif){ showToast("Escreva algo ou escolha um GIF"); return; }
    env.disabled = true;
    const { error } = await sb.rpc('comentar_episodio', { p_tmdb_id: s.tmdbId, p_media: s.tmdbMedia, p_t: ep.temp, p_e: ep.aberto, p_texto: r.texto.trim(), p_spoiler: r.spoiler, p_gif: r.gif });
    env.disabled = false;
    if(error){ showToast(typeof textoErro === "function" ? textoErro(error) : "Não consegui enviar"); return; }
    ep.rascunho = { texto:"", spoiler:false, gif:null }; showToast("Comentário enviado"); carregarComsEp(); }
});
document.addEventListener('change', ev=>{ if(ev.target.id === 'epTemp'){ ep.temp = Number(ev.target.value); carregarTemporada(); } });
document.addEventListener('keydown', ev=>{ if(ev.target.id === 'epGifQ' && ev.key === 'Enter'){ ev.preventDefault(); buscarGifs(ev.target.value.trim()); } });
const _abrirFichaEp = abrirFicha;
abrirFicha = function(s, origem, opts = {}){ _abrirFichaEp(s, origem, opts); if(!opts.publico) montarEpisodios(fichaAtual); };
