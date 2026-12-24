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
const encerradas = ()=>{ try{ return JSON.parse(localStorage.getItem('tw-encerradas') || "{}"); }catch(e){ return {}; } };
function marcarEncerrada(s, status){ const e = encerradas(); e[s.tmdbId] = status === "Ended" || status === "Canceled"; try{ localStorage.setItem('tw-encerradas', JSON.stringify(e)); }catch(x){} }
const estaEncerrada = s=> !!encerradas()[s.tmdbId];
function avisoLigado(s){
  if(estaEncerrada(s)) return false;
  const a = avisoDe(s);
  if(a) return a.ativo;
  return s.status !== "Abandonei";
}
// Para a lista "Sem data" de Para você: só quem pediu o aviso ou está aguardando, para não listar a lista inteira
const avisoNaAgenda = s=> !estaEncerrada(s) && (avisoDe(s) ? avisoDe(s).ativo : s.status === "Aguardando Nova Temporada");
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
const DIA_MS = 864e5;
const dataLocal = d=> new Date(d + "T12:00:00");
function rotuloDia(d){
  const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  const n = Math.round((dataLocal(d) - hoje) / DIA_MS);
  const curta = dataLocal(d).toLocaleDateString('pt-BR', { day:'numeric', month:'short' }).replace('.', '');
  if(n < 0) return ["Saiu", "nos últimos dias"];
  if(n === 0) return ["Hoje", dataLocal(d).toLocaleDateString('pt-BR', { weekday:'short', day:'numeric', month:'short' }).replace(/\./g, '')];
  if(n === 1) return ["Amanhã", curta];
  if(n <= 6){ const w = dataLocal(d).toLocaleDateString('pt-BR', { weekday:'long' }).replace('-feira', ''); return [w.charAt(0).toUpperCase() + w.slice(1), curta]; }
  return [curta, `em ${plural(n, "dia", "dias")}`];
}
function renderParaVoce(){
  const sec = document.querySelector('.tab-novidades'); if(!sec) return;
  let box = document.getElementById('novPV');
  if(!box){ box = document.createElement('div'); box.id = 'novPV'; sec.appendChild(box); }
  const capa = (img, t)=> img ? `background-image:url('${esc(img)}')` : `background:${posterGradient(t || "")}`;
  const ent = [];
  (typeof novTemporadas !== "undefined" ? novTemporadas : []).forEach(t=>{
    const s = shows.find(x=> x.id === t.id); if(!s) return;
    const oque = t.tipoNov === "ep" ? `episódio novo · T${t.temporada} E${t.ep}` : `temporada ${t.temporada}${t.etiqueta === "VOLTOU" ? " · voltou" : ""}`;
    ent.push({ data: t.data, titulo: s.titulo, oque, sub: t.sub, img: s.imagem, attr: `data-pv="${s.id}"` });
  });
  const comNov = new Set(ent.map(e=> e.titulo));
  shows.filter(s=> s.tmdbMedia === "tv" && avisoNaAgenda(s) && !comNov.has(s.titulo)).forEach(s=> ent.push({ data:null, titulo:s.titulo, oque:"próxima temporada", sub:"Aviso ligado", img:s.imagem, attr:`data-pv="${s.id}"` }));
  (avisos || []).filter(a=> a.ativo && !shows.some(s=> s.tmdbId === a.tmdb_id && s.tmdbMedia === a.tmdb_media)).forEach(a=> ent.push({ data:a.data_lancamento, titulo:a.titulo || "", oque:"estreia", sub:"Você pediu para avisar", img:a.imagem_url, attr:`data-dc-ficha="${a.tmdb_media}:${a.tmdb_id}"` }));
  const comData = ent.filter(e=> e.data).sort((a, b)=> a.data.localeCompare(b.data));
  const semData = ent.filter(e=> !e.data).sort((a, b)=> a.titulo.localeCompare(b.titulo, 'pt-BR'));
  const grupos = [];
  comData.forEach(e=>{ const [r, sub] = rotuloDia(e.data); const k = r === "Saiu" ? "saiu" : e.data; let g = grupos.find(x=> x.k === k); if(!g){ g = { k, r, sub, itens:[] }; grupos.push(g); } g.itens.push(e); });
  const saiu = grupos.findIndex(g=> g.k === "saiu"); if(saiu > 0) grupos.unshift(grupos.splice(saiu, 1)[0]);
  if(semData.length) grupos.push({ k:"sem", r:"Sem data", sub:"anunciadas ou com aviso", itens: semData });
  box.innerHTML = grupos.length ? `<div class="ag-lista">${grupos.map(g=> `<section class="ag-dia ${g.k === "saiu" || g.r === "Hoje" ? "quente" : ""}"><div class="ag-d"><b>${esc(g.r)}</b><small>${esc(g.sub)}</small></div><div class="ag-itens">${g.itens.map(e=>
    `<div class="ag-it" ${e.attr} role="button" tabindex="0"><i style="${capa(e.img, e.titulo)}"></i><div><b>${esc(e.titulo)} <span>· ${esc(e.oque)}</span></b><small>${esc(e.sub)}</small></div></div>`).join("")}</div></section>`).join("")}</div>`
    : `<div class="empty-sm">Nada novo nos seus títulos por enquanto. Quando sair episódio ou temporada nova do que você acompanha, aparece aqui.</div>`;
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
  if(!(s.id in (montarAvisoFicha.vistos ||= {}))){ montarAvisoFicha.vistos[s.id] = 1; try{ const d = await tmdbGet(`tv/${s.tmdbId}`); marcarEncerrada(s, d.status); }catch(e){} }
  if(estaEncerrada(s)){ box.innerHTML = `<div class="pv-av fim">${SINO}<span><b>Série encerrada</b><small>Não há próxima temporada para avisar.</small></span></div>`; return; }
  const on = avisoLigado(s), auto = !avisoDe(s);
  box.innerHTML = `<button type="button" class="pv-av ${on ? "on" : ""}" role="switch" aria-checked="${on}" data-aviso>${SINO}<span><b>Avisar quando sair</b><small>${on ? (auto ? "Ligado sozinho porque o título está na sua lista. Aparece em Novidades quando tiver data e no dia." : "Ligado. Aparece em Novidades quando tiver data e no dia.") : "Desligado. Ligue para saber da próxima temporada."}</small></span><i class="sw ${on ? "on" : ""}" aria-hidden="true"></i></button>`;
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

/* Contador de Novidades (23/12): conta só o que você ainda não viu.
   Soma: (1) curtidas e comentários de amigos no que você postou, desde a última vez que abriu Novidades;
   (2) pedidos de amizade esperando resposta; (3) episódios e temporadas que saíram nos seus títulos e você ainda não viu em Para você.
   Zera: (1) ao abrir Para você ou Amigos; (2) ao aceitar ou recusar o pedido; (3) ao abrir Para você. */
const NOV_VISTAS = 'tw-nov-vistas';
function novVistas(){ try{ return new Set(JSON.parse(localStorage.getItem(NOV_VISTAS) || "[]")); }catch(e){ return new Set(); } }
function novNaoVistas(){ const v = novVistas(); return (typeof novTemporadas !== "undefined" ? novTemporadas : []).filter(t=> t.urg <= 1 && !v.has(t.chave)); }
function marcarNovVistas(){
  const novas = novNaoVistas(); if(!novas.length) return;
  const v = novVistas(); novas.forEach(t=> v.add(t.chave));
  try{ localStorage.setItem(NOV_VISTAS, JSON.stringify([...v].slice(-400))); }catch(e){}
  atualizarNovidadesUI();
}
function marcarRetornoVisto(){
  if(typeof retornoNovo !== "function" || !retornoNovo().length) return;
  sb.rpc('marcar_retorno_visto').then(r=>{ if(r.error) console.error(r.error); }); if(profile) profile.retorno_visto_em = new Date().toISOString();
  atualizarBadgeAmigos();
}
function atualizarNovidadesUI(){
  if(typeof marcarNav === "function") marcarNav();
  const sobre = document.querySelector('.hj-sobre');
  if(sobre && typeof avisoAmigos === "function"){ sobre.querySelector('.hj-ind')?.remove(); const h = avisoAmigos(); if(h) sobre.insertAdjacentHTML('afterbegin', h); }
}
const _renderParaVoceCont = renderParaVoce;
renderParaVoce = function(){ _renderParaVoceCont(); if(document.body.dataset.tab === "novidades"){ marcarNovVistas(); marcarRetornoVisto(); } };
const _montarTelaAmigosCont = montarTelaAmigos;
montarTelaAmigos = function(){ _montarTelaAmigosCont(); marcarRetornoVisto(); if(typeof marcarAmigosVisto === "function") marcarAmigosVisto(); };
const _badgeAmigosCont = atualizarBadgeAmigos;
atualizarBadgeAmigos = function(){ _badgeAmigosCont(); atualizarNovidadesUI(); };
const _reconstruirTempCont = reconstruirTemporadas;
reconstruirTemporadas = function(){ const r = _reconstruirTempCont.apply(this, arguments); atualizarNovidadesUI(); return r; };
