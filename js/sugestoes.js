/* The Watchlist: sugestões e adicionar em um toque (31/12/2026)
   Ordem das fontes, até juntar 6: a lista da pessoa, a lista dos amigos, parecidos no catálogo, em alta.
   Nada entra na lista sem a pessoa tocar. Todo adicionar passa por adicionarTitulo, com Desfazer e medição. */
const MAX_SUG = 6;
const SUG = { amigos:null, parecidos:[], alta:[], deAntes:false, tentou:{}, carregando:null };
const mapaSug = new Map();
const chaveUid = k=> `${k}-${currentUser?.id || ""}`;
const chaveT = t=> t.tmdbId ? `${t.tmdbMedia}:${t.tmdbId}` : `t:${semAcento(norm(t.titulo))}`;
const IC_MAIS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const IC_OK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

/* Já tenho? Confere pelo código do título. O nome só vale quando um dos dois lados não tem código. */
function meuTitulo(t){
  if(!t) return null;
  if(t.tmdbId){
    const porCodigo = shows.find(s=> Number(s.tmdbId) === Number(t.tmdbId) && s.tmdbMedia === t.tmdbMedia);
    if(porCodigo) return porCodigo;
    return shows.find(s=> !s.tmdbId && norm(s.titulo) === norm(t.titulo)) || null;
  }
  return shows.find(s=> norm(s.titulo) === norm(t.titulo)) || null;
}
const statusCurto = s=> s === "Concluída" ? "Já vi" : s === "Assistindo" ? "Vendo" : statusLabel(s);
const seloStatus = s=> `<span class="selo ok">${IC_OK}${esc(statusCurto(s.status))}</span>`;

/* ---------- adicionar e tirar ---------- */
const adicionando = new Set();
async function completarDoTmdb(t){
  if(t._completo || !t.tmdbId || !TMDB_KEY) return t;
  const d = await tmdbDetails({ id:Number(t.tmdbId), media:t.tmdbMedia, nome:t.titulo, poster:t.imagem || null });
  const r = classificarAuto(d.genero, d.resumo, d.tipo, d.temporadas);
  return { ...t, titulo:d.titulo, tipo:d.tipo, genero:d.genero, resumo:d.resumo, duracao:d.duracao, streaming:d.streaming, imagem:d.poster || t.imagem, ano:d.ano, nota:d.nota,
    carga: CARGA_POR_SOMA(r.atencao + r.memoria + r.peso), _completo:true };
}
async function adicionarTitulo(t, status = "Quero assistir", { de = "", aoDesfazer = null, semAviso = false } = {}){
  const k = chaveT(t);
  if(adicionando.has(k)) return null;
  const ja = meuTitulo(t);
  if(ja){ showToast(`${ja.titulo} já está na sua lista`); return ja; }
  adicionando.add(k);
  try{
    const c = await completarDoTmdb(t);
    const { data, error } = await sb.from('titles').insert(toRow({ ...c, status, temporada:null, episodio:null, imagemPath:null })).select().single();
    if(error) throw error;
    const novo = fromRow(data); await aplicarClassificacao([novo]);
    shows.push(novo); render();
    medir("titulo_adicionado"); if(de) medir("adicionado_" + de);
    if(!semAviso) showToast(status === "Quero assistir" ? `${novo.titulo} entrou em Quero ver` : status === "Assistindo" ? `${novo.titulo} entrou em Assistindo` : `${novo.titulo} entrou como já visto`,
      { acao:"Desfazer", onAcao: async ()=>{ if(await tirarTitulo(novo.id)){ medir("adicionado_desfeito"); showToast("Desfeito"); if(aoDesfazer) aoDesfazer(); } } });
    return novo;
  }catch(e){
    console.error(e);
    showToast(e.code === "23505" ? "Esse título já está na sua lista" : "Não consegui adicionar agora");
    return null;
  }finally{ adicionando.delete(k); }
}
async function tirarTitulo(id){
  const { error } = await sb.from('titles').delete().eq('id', id).eq('user_id', currentUser.id);
  if(error){ console.error(error); showToast("Não consegui tirar agora"); return false; }
  shows = shows.filter(x=> x.id !== id); render();
  return true;
}

/* ---------- "Não é para mim" ---------- */
const recusadas = ()=> new Set(lerLS2(chaveUid('tw-nao'), []));
function guardarRecusadas(set){ gravarLS2(chaveUid('tw-nao'), [...set].slice(-500)); }
async function recusarSugestao(t){
  const k = chaveT(t), s = recusadas(); s.add(k); guardarRecusadas(s);
  medir("sugestao_recusada");
  sb.from('sugestoes_recusadas').upsert({ chave:k }).then(()=>{}, ()=>{});   // sem a tabela, vale só neste aparelho
  renderHoje();
  showToast(`${t.titulo} não aparece mais nas sugestões`, { acao:"Desfazer", onAcao: ()=>{
    const v = recusadas(); v.delete(k); guardarRecusadas(v);
    sb.from('sugestoes_recusadas').delete().eq('chave', k).then(()=>{}, ()=>{});
    renderHoje(); showToast("Desfeito");
  } });
}

/* ---------- fontes ---------- */
const lista1 = q=> (q || "").split(", ").filter(Boolean);
function deAmigo(r){
  return { titulo:r.titulo, tipo:r.tipo || "Série", ano:r.ano, imagem:r.imagem_url, genero:r.genero || "", vibe:r.vibe || "", resumo:r.resumo || "", carga:r.carga || "", duracao:r.duracao || "", streaming:r.streaming || [],
    tmdbId:r.tmdb_id ?? null, tmdbMedia:r.tmdb_media || null, quem:lista1(r.quem), notaAmigo:r.nota_amigo ?? null, notaDe:r.nota_de || "", vistoPorAmigo:r.visto !== false, fonte:"amigo", _completo:true };
}
async function buscarDosAmigos(){
  if(!perfisAtivos){ SUG.amigos = []; return; }
  try{
    let r = await sb.rpc('sugestoes_da_lista');
    if(r.error) r = await sb.rpc('sugestoes_comeco');   // enquanto sql/sugestoes-da-lista-31-12.sql não for rodado
    if(r.error) throw r.error;
    SUG.amigos = (r.data || []).map(deAmigo); SUG.deAntes = false;
    gravarLS2(chaveUid('tw-sug'), SUG.amigos);
  }catch(e){ console.error(e); SUG.amigos = lerLS2(chaveUid('tw-sug'), []); SUG.deAntes = SUG.amigos.length > 0; }
  sb.from('sugestoes_recusadas').select('chave').then(({ data })=>{ if(data?.length){ const s = recusadas(), n = s.size; data.forEach(x=> s.add(x.chave)); if(s.size > n){ guardarRecusadas(s); renderHoje(); } } }, ()=>{});
}
const basesParecidos = ()=> shows.filter(s=> s.tmdbId && s.tmdbMedia && s.status !== "Abandonei" && !(s.minhaNota && s.minhaNota <= 2))
  .sort((a, b)=> (b.minhaNota || 0) - (a.minhaNota || 0) || (b.createdAt || "").localeCompare(a.createdAt || "")).slice(0, 3);
const chaveBases = ()=> basesParecidos().map(chaveT).join("|");
const deTmdb = (r, media, extra)=> ({ titulo:r.title || r.name, tmdbId:r.id, tmdbMedia:r.media_type === "movie" || r.media_type === "tv" ? r.media_type : media, imagem:r.poster_path ? TMDB_IMG + r.poster_path : null, ...extra });
async function detalhar(lista, max){
  const ok = await Promise.all(lista.slice(0, max).map(t=> completarDoTmdb(t).catch(()=> null)));
  return ok.filter(Boolean);
}
async function buscarParecidos(){
  const listas = await Promise.all(basesParecidos().map(async b=>{
    const r = await tmdbGet(`${b.tmdbMedia}/${b.tmdbId}/recommendations`);
    return (r.results || []).filter(x=> x.poster_path && x.vote_average >= 6.5 && x.vote_count >= 50).map(x=> deTmdb(x, b.tmdbMedia, { fonte:"parecido", base:b.titulo }));
  }));
  const junto = [], vistos = new Set();
  for(let i = 0; i < 10; i++) listas.forEach(l=>{ const t = l[i]; if(t && !vistos.has(chaveT(t)) && usavel(t)){ vistos.add(chaveT(t)); junto.push(t); } });
  SUG.parecidos = await detalhar(junto, 9);
}
async function buscarEmAlta(){
  const r = await tmdbGet('trending/all/week');
  const cont = {};
  const l = (r.results || []).filter(x=> (x.media_type === "movie" || x.media_type === "tv") && x.poster_path && x.vote_average >= 6)
    .filter(x=>{ const o = x.original_language; cont[o] = (cont[o] || 0) + 1; return o === "en" || cont[o] <= 3; }).map(x=> deTmdb(x, x.media_type, { fonte:"alta" })).filter(usavel);
  SUG.alta = await detalhar(l, 9);
}
function usavel(t){ return !meuTitulo(t) && !recusadas().has(chaveT(t)); }

/* ---------- escolha ---------- */
const nomeCurto = n=> (n || "").split(" ")[0];
const juntar = a=> a.length > 1 ? a.slice(0, -1).join(", ") + " e " + a[a.length - 1] : (a[0] || "");
function afinidade(t){
  const alvo = generoTokens(t.genero); let m = null;
  if(!alvo.size) return null;
  for(const s of shows){
    if(s.status === "Abandonei" || (s.minhaNota && s.minhaNota <= 2)) continue;
    const comum = [...generoTokens(s.genero)].filter(x=> alvo.has(x)).length; if(!comum) continue;
    const v = comum + ((s.tipo || "Série") === t.tipo ? .4 : 0) + (s.minhaNota >= 4 ? .5 : 0) + (cargaKey(s.carga) === cargaKey(t.carga) ? .2 : 0);
    if(!m || v > m.v) m = { s, comum, v };
  }
  return m;
}
function motivoDe(t, a = afinidade(t)){
  if(t.base) return `Parecido com ${t.base}`;
  if(t.fonte === "alta") return "Em alta esta semana";
  if(a && a.comum >= 2) return `Parecido com ${a.s.titulo}`;
  return notaTxt(t) || (t.quem?.length ? `Da lista de ${juntar(t.quem)}` : "");
}
const notaTxt = t=> t.notaAmigo >= 4 ? `${nomeCurto(t.notaDe) || t.quem?.[0]} deu nota ${t.notaAmigo}` : "";
function sugestoesPara(e, max = MAX_SUG){
  const cabe = t=> usavel(t) && (!e || combina(t, e));
  const am = (SUG.amigos || []).filter(cabe).map(t=> ({ t, a:afinidade(t) }))
    .sort((x, y)=> (y.a?.v || 0) - (x.a?.v || 0) || (y.t.notaAmigo || 0) - (x.t.notaAmigo || 0)).map(({ t, a })=> ({ ...t, motivo:motivoDe(t, a) }));
  const out = [], vistos = new Set();
  const por = l=> l.forEach(t=>{ const k = chaveT(t); if(out.length < max && !vistos.has(k)){ vistos.add(k); t = { ...t, motivo:t.motivo || motivoDe(t) }; mapaSug.set(k, t); out.push(t); } });
  por(am); por(SUG.parecidos.filter(cabe)); por(SUG.alta.filter(cabe));
  return out;
}
/* As três do começo: uma parecida, uma com nota alta de amigo e uma leve e curta, para não abrir só com coisa pesada */
function tresDoComeco(){
  const l = sugestoesPara(null, 60), out = [];
  const tira = (fn, motivo)=>{ const t = l.find(x=> !out.some(o=> chaveT(o) === chaveT(x)) && fn(x)); if(t) out.push({ ...t, motivo:motivo ? motivo(t) : t.motivo }); };
  tira(t=> /^Parecido/.test(t.motivo)); tira(t=> !!notaTxt(t), notaTxt);
  tira(t=> cargaKey(t.carga) === "baixa" && minutos(t) && minutos(t) <= 60, ()=> "Leve e curto, para começar");
  while(out.length < 3 && out.length < l.length) tira(()=> true);
  const resto = l.filter(t=> !out.some(o=> chaveT(o) === chaveT(t)));
  return [...out, ...resto].slice(0, MAX_SUG);
}

/* Busca só o que falta para completar 6. Falhou, não repete sozinho: tenta de novo quando a internet volta ou ao abrir. */
function faltaBuscar(e){
  if(!SUG.tentou.amigos) return "amigos";
  const n = (e ? candidatos(e).length : 0) + sugestoesPara(e).length;
  if(n >= MAX_SUG || !TMDB_KEY) return "";
  const kb = chaveBases();
  if(kb && SUG.tentou.parecidos !== kb) return "parecidos";
  if(!SUG.tentou.alta) return "alta";
  return "";
}
function prepararSugestoes(e){
  if(SUG.carregando || !faltaBuscar(e)) return SUG.carregando;
  SUG.carregando = (async ()=>{
    for(let i = 0, f; i < 3 && (f = faltaBuscar(e)); i++){
      SUG.tentou[f] = f === "parecidos" ? chaveBases() : true;
      try{ await (f === "amigos" ? buscarDosAmigos() : f === "parecidos" ? buscarParecidos() : buscarEmAlta()); }catch(x){ console.error(x); }
    }
    SUG.carregando = null; renderHoje();
  })();
  return SUG.carregando;
}
window.addEventListener('online', ()=>{ SUG.tentou = {}; renderHoje(); });

/* ---------- linha de sugestão ---------- */
const metaSug = t=> [t.tipo || "Série", minutos(t) ? `${minutos(t)} min` : "", { baixa:"leve", media:"médio", alta:"pede foco" }[cargaKey(t.carga)] || ""].filter(Boolean).join(" · ");
function linhaSug(t){
  const k = chaveT(t);
  return `<div class="ls2"><button type="button" class="ls2-a" data-sug-ficha="${esc(k)}" aria-label="${esc(t.titulo)}: ver ficha"><i style="${capaDe(t)}"></i><span><b>${esc(t.titulo)}</b><small>${esc(metaSug(t))}</small>${t.motivo ? `<small class="ls2-m">${esc(t.motivo)}</small>` : ""}</span></button>
    <button type="button" class="bt-ic" data-sug-add="${esc(k)}" aria-label="Quero ver ${esc(t.titulo)}">${IC_MAIS}</button></div>`;
}
document.addEventListener('click', async e=>{
  const ad = e.target.closest('[data-sug-add]');
  if(ad){ const t = mapaSug.get(ad.dataset.sugAdd); if(!t) return; ad.disabled = true; const n = await adicionarTitulo(t, "Quero assistir", { de:t.fonte === "amigo" ? "sugestao_amigo" : "sugestao_catalogo" }); if(!n) ad.disabled = false; return; }
  const fi = e.target.closest('[data-sug-ficha]');
  if(fi){ const t = mapaSug.get(fi.dataset.sugFicha); if(t){ medir("sugestao_aberta"); abrirFicha({ ...t, id:"sug:" + chaveT(t), _sug:true }, fi, { publico:true }); } }
});

/* ---------- a mesma ficha em qualquer lugar ----------
   Tem na lista: abre a ficha completa. Não tem: ações conforme a situação do lançamento no Brasil. */
const _abrirFichaSug = abrirFicha;
abrirFicha = function(s, origem, opts = {}){
  if(opts.publico && document.body.dataset.mode === "app"){
    const meu = meuTitulo(s);
    if(meu) return _abrirFichaSug(meu, origem, {});
  }
  return _abrirFichaSug(s, origem, opts);
};
document.addEventListener('click', async e=>{
  const b = e.target.closest('[data-fx-add]');
  if(b){
    const s = fichaAtual; if(!s) return;
    const bts = [...b.closest('.fx-ac').querySelectorAll('button')]; bts.forEach(x=> x.disabled = true);
    const novo = await adicionarTitulo({ ...s, _completo: !!(s._completo || s.resumo) }, b.dataset.fxAdd, { de:s._sug ? (s.fonte === "amigo" ? "sugestao_amigo" : "sugestao_catalogo") : "ficha", aoDesfazer: ()=>{ if(dlg.ov.classList.contains('open') && fichaAtual?.id === novo?.id) abrirFicha(s, null, { publico:true }); } });
    if(novo && dlg.ov.classList.contains('open')) abrirFicha(novo, null); else bts.forEach(x=> x.disabled = false);
    return;
  }
  if(e.target.closest('[data-fx-nao]')){ const s = fichaAtual; fecharDialogo(); recusarSugestao(s); return; }
  const av = e.target.closest('[data-fx-avisar]');
  if(av && fichaAtual){ av.disabled = true; await avisarDoTmdb(fichaAtual.tmdbMedia, fichaAtual.tmdbId, fichaAtual.titulo); pintarAcoesFicha(); }
});
