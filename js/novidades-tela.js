/* The Watchlist: Novidades no menu, aba Para você e Avisar quando sair (23/12/2026)
   Novidades tem as abas Para você, Descobrir (próxima etapa) e Amigos. Para você mostra o que chegou e o que vem aí
   nos seus títulos (novTemporadas, calculado pelo TMDB uma vez por dia) e os avisos ligados. */
const SINO = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';
let avisos = null;
async function carregarAvisos(){
  const { data, error } = await sb.from('avisos').select('*').eq('user_id', currentUser.id);
  avisos = error ? [] : (data || []);
}
const avisoDe = s=> (avisos || []).find(a=> a.tmdb_media === s.tmdbMedia && a.tmdb_id === s.tmdbId);
function avisoLigado(s){
  const a = avisoDe(s);
  if(a) return a.ativo;
  return s.status === "Aguardando Nova Temporada";
}
async function definirAviso(s, ativo){
  const row = { user_id: currentUser.id, tmdb_media: s.tmdbMedia, tmdb_id: s.tmdbId, titulo: s.titulo, imagem_url: s.imagem || null, ativo };
  const { error } = await sb.from('avisos').upsert(row);
  if(error){ showToast("Não consegui salvar o aviso"); return false; }
  avisos = (avisos || []).filter(a=> !(a.tmdb_media === s.tmdbMedia && a.tmdb_id === s.tmdbId)).concat(row);
  return true;
}
function abasNovidades(atual){
  const amg = document.getElementById('tabAmigos')?.style.display !== "none";
  const bt = (k, t)=> `<button type="button" role="tab" aria-selected="${atual === k}" class="${atual === k ? "on" : ""}" data-nav-ir="${k}">${t}</button>`;
  return `<div class="nv-seg nv-seg3" role="tablist" aria-label="Novidades" style="grid-template-columns:repeat(${amg ? 2 : 1},1fr)">${bt("novidades", "Para você")}${amg ? bt("amigos", "Amigos") : ""}</div>`;
}
function cartaoPV(t){
  const s = shows.find(x=> x.id === t.id); if(!s) return "";
  const capa = s.imagem ? `background-image:url('${esc(s.imagem)}')` : `background:${posterGradient(s.titulo)}`;
  const chegou = t.urg <= 1;
  return `<div class="pv-c" data-pv="${s.id}" role="button" tabindex="0" aria-label="${esc(s.titulo)}: ${esc(t.etiqueta)}"><i style="${capa}"></i>
    <div><span class="pv-tag ${chegou ? "v" : ""}">${esc(t.etiqueta)}</span><b>${esc(s.titulo)}</b><small>${esc(t.texto)}</small><small>${esc(t.sub)}</small></div></div>`;
}
function renderParaVoce(){
  const sec = document.querySelector('.tab-novidades'); if(!sec) return;
  let box = document.getElementById('novPV');
  if(!box){ box = document.createElement('div'); box.id = 'novPV'; sec.appendChild(box); }
  const itens = (typeof novTemporadas !== "undefined" ? novTemporadas : []).slice().sort((a, b)=> a.urg - b.urg);
  const chegou = itens.filter(t=> t.urg <= 1), vem = itens.filter(t=> t.urg > 1);
  const comNov = new Set(itens.map(t=> t.id));
  const espera = shows.filter(s=> s.tmdbMedia === "tv" && avisoLigado(s) && !comNov.has(s.id));
  let html = "";
  if(chegou.length) html += `<h3 class="am-h">Chegou</h3>` + chegou.map(cartaoPV).join("");
  if(vem.length) html += `<h3 class="am-h">Vem aí no que você acompanha</h3>` + vem.map(cartaoPV).join("");
  if(espera.length) html += `<h3 class="am-h">Com aviso ligado</h3>` + espera.slice(0, 12).map(s=> `<div class="pv-c" data-pv="${s.id}" role="button" tabindex="0"><i style="${s.imagem ? `background-image:url('${esc(s.imagem)}')` : `background:${posterGradient(s.titulo)}`}"></i>
      <div><span class="pv-tag">${SINO} AVISAR</span><b>${esc(s.titulo)}</b><small>Ainda sem data. Avisamos quando a próxima temporada for anunciada e quando sair.</small></div></div>`).join("");
  const fora = (avisos || []).filter(a=> a.ativo && !shows.some(s=> s.tmdbId === a.tmdb_id && s.tmdbMedia === a.tmdb_media));
  if(fora.length) html += `<h3 class="am-h">Lançamentos que você pediu para avisar</h3>` + fora.map(a=>{ const d = a.data_lancamento, dias = d ? Math.round((new Date(d + "T12:00:00") - new Date()) / 864e5) : null;
    const quando = d ? (dias <= 0 ? "Já saiu" : `Estreia em ${plural(dias, "dia", "dias")} (${new Date(d + "T12:00:00").toLocaleDateString('pt-BR')})`) : "Ainda sem data";
    return `<div class="pv-c" data-dc-ficha="${a.tmdb_media}:${a.tmdb_id}" role="button" tabindex="0"><i style="${a.imagem_url ? `background-image:url('${esc(a.imagem_url)}')` : `background:${posterGradient(a.titulo || "")}`}"></i><div><span class="pv-tag ${dias !== null && dias <= 0 ? "v" : ""}">${SINO} ${dias !== null && dias <= 0 ? "SAIU" : "AVISAR"}</span><b>${esc(a.titulo || "")}</b><small>${quando}</small></div></div>`; }).join("");
  if(!html) html = `<div class="empty-sm">Nada novo nos seus títulos por enquanto. Quando sair episódio ou temporada nova do que você acompanha, aparece aqui.</div>`;
  box.innerHTML = html;
}
function pintarAbasNovidades(){
  [["novidades", ".tab-novidades"], ["amigos", ".tab-amigos"]].forEach(([k, sel])=>{
    const sec = document.querySelector(sel); if(!sec) return;
    let slot = sec.querySelector('.nv-seg-slot');
    if(!slot){ slot = document.createElement('div'); slot.className = 'nv-seg-slot'; sec.prepend(slot); }
    slot.innerHTML = `<h2 class="nv-tit">Novidades</h2>` + abasNovidades(k);
  });
}
pintarSeletores = pintarAbasNovidades;
const _abrirNovTela = abrirNovidades;
abrirNovidades = async function(){
  if(avisos === null) await carregarAvisos();
  pintarAbasNovidades(); renderParaVoce();
  try{ await _abrirNovTela(); }catch(e){}
  renderParaVoce();
};
document.addEventListener('click', e=>{
  const c = e.target.closest('[data-pv]'); if(!c) return;
  const s = shows.find(x=> x.id === c.dataset.pv); if(s) abrirFicha(s, c);
});
document.addEventListener('keydown', e=>{ const c = e.target.closest?.('[data-pv]'); if(c && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); c.click(); } });

/* Avisar quando sair na ficha das séries */
async function montarAvisoFicha(s){
  if(!s || s.tipo === "Filme" || s.tmdbMedia !== "tv" || !s.tmdbId) return;
  if(avisos === null) await carregarAvisos();
  const fx = document.querySelector('.modal .fx'); if(!fx) return;
  let box = document.getElementById('fxAviso');
  if(!box){ box = document.createElement('div'); box.id = 'fxAviso'; fx.querySelector('.fx-dados')?.before(box); }
  const on = avisoLigado(s), auto = !avisoDe(s) && s.status === "Aguardando Nova Temporada";
  box.innerHTML = `<button type="button" class="pv-av ${on ? "on" : ""}" role="switch" aria-checked="${on}" data-aviso>${SINO}<span><b>Avisar quando sair</b><small>${on ? (auto ? "Ligado sozinho porque você está aguardando a próxima temporada. Aparece em Novidades quando tiver data e no dia." : "Ligado. Aparece em Novidades quando tiver data e no dia.") : "Desligado. Ligue para saber da próxima temporada."}</small></span><i class="sw ${on ? "on" : ""}" aria-hidden="true"></i></button>`;
}
document.addEventListener('click', async e=>{
  const b = e.target.closest('[data-aviso]'); if(!b || !fichaAtual) return;
  const s = fichaAtual, novo = !avisoLigado(s);
  b.disabled = true; const ok = await definirAviso(s, novo); b.disabled = false;
  if(ok){ showToast(novo ? "Aviso ligado" : "Aviso desligado"); montarAvisoFicha(s); }
});
const _abrirFichaAviso = abrirFicha;
abrirFicha = function(s, origem, opts = {}){ _abrirFichaAviso(s, origem, opts); if(!opts.publico) montarAvisoFicha(fichaAtual); };

/* selo de episódio novo nas capas da Minha lista e do Continuar */
function seloCapa(s){
  const t = (typeof novTemporadas !== "undefined" ? novTemporadas : []).filter(x=> x.id === s.id).sort((a, b)=> a.urg - b.urg)[0];
  return t ? `<span class="tl-selo">${esc(t.selo.replace(/^[^A-Za-zÀ-ú0-9]+/, ""))}</span>` : "";
}
const _tileSelo = tileHTML;
tileHTML = function(s){ return _tileSelo(s).replace('<div class="tl-po"', `<div class="tl-po"`).replace(/(<div class="tl-po"[^>]*>)/, `$1${seloCapa(s)}`); };
