/* The Watchlist: tela Hoje (onda a, 23/12/2026)
   Faixa com mural de capas e blocos de vidro, a pergunta "O que combina com hoje?" (cansaço e tempo),
   a resposta no próprio cartão e o Continuar. Substitui o herói, a energia e os cartões antigos quando não há filtro. */
const CHAVE_HOJE = 'tw-hoje';
const ENERGIAS = [["baixa","Cansado"],["media","Normal"],["alta","Com foco"]];
const TEMPOS = [["30","Até 30 min"],["60","Até 1 hora"],["mais","Mais de 1 hora"]];
let hojeIdx = 0;
const hojeEstado = ()=>{ const e = lerLS2(CHAVE_HOJE, {}); return e.dia === new Date().toDateString() ? e : {}; };
const salvarHoje = e=> gravarLS2(CHAVE_HOJE, { ...e, dia: new Date().toDateString() });
const minutos = s=>{ const m = String(s.duracao || "").match(/(\d+)\s*min/); return m ? parseInt(m[1], 10) : null; };
const ICO = {
  play:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z" fill="currentColor"/></svg>',
  marca:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  cor:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>'
};
function combina(s, e){
  const k = cargaKey(s.carga), m = minutos(s);
  if(e.energia === "baixa" && k !== "baixa") return false;
  if(e.energia === "media" && k === "alta") return false;
  if(e.tempo === "30" && m && m > 30) return false;
  if(e.tempo === "60" && m && m > 60) return false;
  return true;
}
function candidatos(e){
  const fila = shows.filter(s=> s.status === "Quero assistir" && combina(s, e));
  const peso = s=> (s.queroMuito ? 0 : 1) * 10 + (e.energia === "alta" && cargaKey(s.carga) === "alta" ? 0 : 1);
  const dia = new Date().getDate();
  return fila.sort((a, b)=> peso(a) - peso(b) || ((a.titulo.length * 7 + dia) % 11) - ((b.titulo.length * 7 + dia) % 11));
}
const capaDe = s=> s.imagem ? `background-image:url('${esc(s.imagem)}')` : `background:${posterGradient(s.titulo)}`;
function faixaHTML(){
  const n = st=> shows.filter(s=> s.status === st).length;
  const muito = shows.filter(s=> s.queroMuito && s.status === "Quero assistir").length;
  const capas = shows.filter(s=> s.imagem).slice(0, 18);
  const bloco = (ico, num, rot, quick)=> `<button type="button" class="hj-bl" data-hj-quick="${quick}"><span class="hj-n">${ico}${num}</span><span class="hj-r">${rot}</span></button>`;
  return `<div class="hj-faixa">
    <div class="hj-mural" aria-hidden="true">${capas.map(s=> `<i style="${capaDe(s)}"></i>`).join("")}</div>
    <div class="hj-sobre">${avisoAmigos()}<button type="button" class="hj-fb" data-hj-fb aria-label="Enviar feedback" title="Enviar feedback"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 11h6M9 14h4"/></svg></button></div>
    <div class="hj-blocos">${bloco(ICO.play, n("Assistindo"), "assistindo", "Assistindo")}${bloco(ICO.marca, n("Quero assistir"), "quero ver", "Quero assistir")}${bloco(ICO.cor, muito, "quero muito", "muito")}</div>
  </div>`;
}
function avisoAmigos(){
  const b = document.getElementById('novBadge'), amg = b && b.style.display !== "none" ? Number(b.textContent) || 0 : 0;
  const meus = typeof novNaoVistas === "function" ? novNaoVistas().length : 0;
  const n = amg + meus; if(!n) return "";
  const pal = k=> k === 1 ? "novidade" : "novidades";
  const [num, txt] = meus && amg ? [meus, `${pal(meus)} nos seus títulos e ${amg} de amigos`] : meus ? [meus, `${pal(meus)} nos seus títulos`] : [amg, `${pal(amg)} de amigos`];
  const curto = meus && amg ? `${pal(meus)} · ${amg} de amigos` : meus ? pal(meus) : `${pal(amg)} de amigos`;
  return `<button type="button" class="hj-ind" data-hj-nov="${meus ? "novidades" : "amigos"}" aria-label="${num} ${txt}"><span class="hj-dt">${num}</span><span class="hj-lg">${txt}</span><span class="hj-ct">${curto}</span> ›</button>`;
}
function perguntaHTML(e){
  const op = (lista, chave)=> lista.map(([v, t])=> `<button type="button" role="radio" aria-checked="${e[chave] === v}" class="${e[chave] === v ? "on" : ""}" data-hj-${chave}="${v}">${t}</button>`).join("");
  return `<div class="hj-card"><h2 class="hj-q" id="hjQ">O que combina com hoje?</h2>
    <div class="hj-lab" id="hjE">Como você está</div><div class="hj-ops" role="radiogroup" aria-labelledby="hjE">${op(ENERGIAS, "energia")}</div>
    <div class="hj-lab" id="hjT">Quanto tempo você tem</div><div class="hj-ops" role="radiogroup" aria-labelledby="hjT">${op(TEMPOS, "tempo")}</div>
    <div class="hj-dica">Conta um episódio ou o filme inteiro.</div>
    <button type="button" class="btn btn-primary hj-ver" data-hj-ver ${e.energia && e.tempo ? "" : "disabled"}>${e.energia && e.tempo ? "Ver sugestões" : !e.energia && !e.tempo ? "Escolha como você está e o tempo" : !e.energia ? "Escolha como você está" : "Escolha quanto tempo você tem"}</button></div>`;
}
function respostaHTML(e){
  const lista = candidatos(e);
  const rot = `${ENERGIAS.find(x=> x[0] === e.energia)[1]} · ${TEMPOS.find(x=> x[0] === e.tempo)[1]}`;
  const mudar = `<button type="button" class="dc-link" data-hj-mudar>Mudar</button>`;
  if(!lista.length) return `<div class="hj-card"><div class="hj-top"><span class="hj-ey">Para hoje · ${rot}</span>${mudar}</div>
    <p class="hj-vazio">Nada em Quero ver combina com isso. Tente outro tempo ou energia, ou reveja um favorito.</p>${favoritoHTML(e)}</div>`;
  const p = lista[hojeIdx % lista.length], outras = lista.filter(s=> s !== p).slice(0, 3);
  const meta = [p.tipo || "Série", minutos(p) ? `${minutos(p)} min` : "", cargaEmoji(p.carga).replace(/<svg[\s\S]*?<\/svg>\s*/, "")].filter(Boolean).join(" · ");
  return `<div class="hj-card"><div class="hj-top"><span class="hj-ey">Para hoje · ${rot}</span>${mudar}</div>
    <div class="hj-pick" data-dc-abrir="${p.id}" tabindex="0" role="button" aria-label="${esc(p.titulo)}: ver ficha">
      <div class="hj-po" style="${capaDe(p)}"></div>
      <div><div class="hj-tt">${esc(p.titulo)}</div><div class="hj-mt">${esc(meta)}</div>${p.queroMuito ? `<div class="hj-mt hj-muito">Você quer muito</div>` : ""}</div></div>
    ${outras.length ? `<div class="hj-lab">Outras ${outras.length}</div><div class="hj-outras">${outras.map(s=> `<button type="button" class="hj-o" data-dc-abrir="${s.id}" aria-label="${esc(s.titulo)}"><i style="${capaDe(s)}"></i><span>${esc(s.titulo)}</span></button>`).join("")}</div>` : ""}
    ${lista.length > 1 ? `<button type="button" class="dc-link o" data-hj-outra>↻ Outra para hoje</button>` : ""}
    ${favoritoHTML(e)}</div>`;
}
function respostaCompacta(e){
  const lista = candidatos(e);
  const rot = `${ENERGIAS.find(x=> x[0] === e.energia)[1]} · ${TEMPOS.find(x=> x[0] === e.tempo)[1].toLowerCase()}`;
  const fav = shows.filter(s=> s.status === "Concluída" && (s.minhaNota || 0) >= 4 && combina(s, e));
  const f = fav.length ? fav[new Date().getDate() % fav.length] : null;
  const ini = lista.length ? hojeIdx % lista.length : 0;
  const escolha = [...lista.slice(ini), ...lista.slice(0, ini)].slice(0, 6);
  const capa = (s, rot2)=> `<button type="button" class="hj-c" data-dc-abrir="${s.id}" aria-label="${esc(s.titulo)}"><i style="${capaDe(s)}">${s.queroMuito ? `<span class="tl-selo">Quero muito</span>` : ""}</i><b>${esc(s.titulo)}</b><small>${rot2}</small></button>`;
  const meta = s=> [s.tipo || "Série", minutos(s) ? `${minutos(s)} min` : ""].filter(Boolean).join(" · ");
  return `<section class="hj-cx" aria-label="Para hoje: ${rot}"><div class="hj-bar"><span class="hj-ey">Para hoje</span><span class="hj-bar-t">${rot}</span><button type="button" class="dc-link" data-hj-mudar>Mudar</button></div>
    ${escolha.length ? `<div class="hj-fila">${escolha.map(s=> capa(s, meta(s))).join("")}</div>${lista.length > escolha.length ? `<button type="button" class="dc-link o" data-hj-outra>Outras para hoje</button>` : ""}`
      : `<p class="hj-vazio">Nada em Quero ver combina com isso. Toque em Mudar e tente outro tempo ou energia.</p>`}</section>`;
}
function favoritoHTML(e){
  const fav = shows.filter(s=> s.status === "Concluída" && (s.minhaNota || 0) >= 4 && combina(s, e));
  if(!fav.length) return "";
  const f = fav[new Date().getDate() % fav.length];
  return `<button type="button" class="hj-fav" data-dc-abrir="${f.id}"><i style="${capaDe(f)}"></i><span><small>Rever um favorito</small><b>${esc(f.titulo)}</b></span></button>`;
}
function continuarHTML(max){
  const cont = typeof titulosContinuar === "function" ? titulosContinuar() : [];
  if(!cont.length) return "";
  return `<div class="hj-sec"><h2 class="hj-h">Continuar ${cont.length > (max || 3) ? `<button type="button" class="dc-link" data-hj-quick="Assistindo">Ver todos (${cont.length})</button>` : ""}</h2><div class="hj-cont">${cont.slice(0, max || 8).map(s=>
    `<div class="hj-cw">${s.tipo !== "Filme" ? `<button type="button" class="hj-mais1" data-hj-mais1="${s.id}" aria-label="Vi o próximo episódio de ${esc(s.titulo)}: E${(s.episodio || 0) + 1}">+1</button>` : ""}<button type="button" class="hj-c" data-dc-abrir="${s.id}" aria-label="Continuar ${esc(s.titulo)}"><i style="${capaDe(s)}">${typeof seloCapa === "function" ? seloCapa(s) : ""}</i><b>${esc(s.titulo)}</b><small>${s.tipo === "Filme" ? "Filme" : s.episodio ? `T${s.temporada || 1} · E${s.episodio}` : "Onde parou?"}</small></button></div>`).join("")}</div></div>`;
}
function vazioHTML(){
  const n = shows.length, falta = MIN_HOME_ENERGIA - n;
  return `<div class="hj-vz"><h2 class="hj-vz-h">Me conte ${MIN_HOME_ENERGIA} títulos e eu começo a sugerir</h2>
    <p>Toda noite eu pergunto como você está e quanto tempo tem, e trago o que combina da sua lista.</p>
    <div class="hj-vz-bar" role="img" aria-label="${n} de ${MIN_HOME_ENERGIA} títulos">${Array.from({ length: MIN_HOME_ENERGIA }, (_, i)=> `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>
    <small>${n} de ${MIN_HOME_ENERGIA}${falta > 0 ? ` · faltam ${falta}` : ""}</small>
    <button type="button" class="btn btn-primary" data-hj-buscar-add><svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>Buscar um título</button>
    <button type="button" class="btn btn-ghost" data-nav-ir="descobrir">Ver o que está em alta</button></div>
    <h3 class="hj-h">Como funciona a classificação</h3>
    <div class="hj-vz-cls"><b class="am">Leve</b> dá para ver cansado. <b>Médio</b> pede alguma atenção. <b>Pede foco</b> é para quando você está inteiro. É a mesma para todos, e você pode sugerir outra na ficha do título.</div>`;
}
function renderHoje(){
  let box = document.getElementById('hoje');
  if(!box){
    box = document.createElement('section'); box.id = 'hoje'; box.className = 'hoje app-only tab-cat'; box.setAttribute('aria-labelledby', 'hjQ');
    document.getElementById('dirCards').before(box);
  }
  const outros = filters.status !== "all" || filters.tipo !== "all" || filters.genero !== "all" || filters.onde !== "all" || filters.carga !== "all" || filters.search || viewingListId;
  const naHome = !document.body.dataset.tab || document.body.dataset.tab === "catalogo";
  if(!outros && naHome && shows.length < MIN_HOME_ENERGIA && document.body.dataset.mode === "app"){
    document.body.classList.remove('hoje-on'); document.body.classList.add('hoje-vazio');
    box.innerHTML = vazioHTML(); return;
  }
  document.body.classList.remove('hoje-vazio');
  const ativo = !outros && shows.length >= MIN_HOME_ENERGIA && naHome;
  document.body.classList.toggle('hoje-on', ativo);
  if(!ativo){ box.innerHTML = ""; return; }
  const e = hojeEstado();
  const assistindo = shows.some(x=> x.status === "Assistindo");
  box.innerHTML = faixaHTML() + (e.pronto ? respostaCompacta(e) + continuarHTML()
    : assistindo ? continuarHTML(innerWidth < 700 ? 3 : 6) + `<div class="hj-grade hj-g1">${perguntaHTML(e)}</div>` : `<div class="hj-grade">${perguntaHTML(e)}${continuarHTML()}</div>`);
}
const _aoRenderHoje = aoRenderCatalogo;
aoRenderCatalogo = function(list){ _aoRenderHoje(list); renderHoje(); };
document.addEventListener('click', async e=>{
  const box = document.getElementById('hoje'); if(!box || !box.contains(e.target)) return;
  const st = hojeEstado(), t = e.target;
  const en = t.closest('[data-hj-energia]'), tp = t.closest('[data-hj-tempo]');
  if(en || tp){ if(en) st.energia = en.dataset.hjEnergia; if(tp) st.tempo = tp.dataset.hjTempo; salvarHoje(st); renderHoje(); box.querySelector(en ? `[data-hj-energia="${st.energia}"]` : `[data-hj-tempo="${st.tempo}"]`)?.focus(); return; }
  if(t.closest('[data-hj-ver]')){ st.pronto = true; hojeIdx = 0; salvarHoje(st); renderHoje(); return; }
  if(t.closest('[data-hj-mudar]')){ st.pronto = false; salvarHoje(st); renderHoje(); return; }
  if(t.closest('[data-hj-outra]')){ hojeIdx += 5; renderHoje(); return; }
  if(t.closest('[data-hj-buscar-add]')){ document.getElementById('btnAdd')?.click(); return; }
  const m1 = t.closest('[data-hj-mais1]');
  if(m1){ const s = shows.find(x=> x.id === m1.dataset.hjMais1); if(!s) return; m1.disabled = true;
    const antes = { episodio: s.episodio ?? null, temporada: s.temporada ?? null };
    const novo = await salvarCampos(s.id, { episodio: (s.episodio || 0) + 1, temporada: s.temporada || 1 }); m1.disabled = false; if(!novo) return;
    showToast(`${novo.titulo}: T${novo.temporada} · E${novo.episodio} visto`, { acao:"Desfazer", ms:6000, onAcao: async ()=>{ if(await salvarCampos(s.id, antes)) showToast("Episódio desfeito"); } }); return; }
  if(t.closest('[data-hj-fb]')){ if(typeof abrirFeedback === "function") abrirFeedback(); return; }
  const hn = t.closest('[data-hj-nov]'); if(hn){ setTab(hn.dataset.hjNov); return; }
  const ab = t.closest('[data-dc-abrir]');
  if(ab){ const s = shows.find(x=> x.id === ab.dataset.dcAbrir); if(s) abrirFicha(s, ab); return; }
  const q = t.closest('[data-hj-quick]');
  if(q){
    if(q.dataset.hjQuick === "muito"){ setStatusFilter("Quero assistir"); filters.search = ""; }
    else setStatusFilter(q.dataset.hjQuick);
    document.getElementById('resultsBar')?.scrollIntoView({ behavior:"smooth", block:"start" });
  }
});
document.addEventListener('keydown', e=>{
  const ab = e.target.closest?.('#hoje [data-dc-abrir][role=button]');
  if(ab && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); const s = shows.find(x=> x.id === ab.dataset.dcAbrir); if(s) abrirFicha(s, ab); }
});
// Ao voltar para o catálogo vindo de outra aba (Perfil, Novidades), o Hoje é montado de novo: antes ficava vazio quando o render rodou com outra aba aberta (23/12)
new MutationObserver(()=>{ if((document.body.dataset.tab || "catalogo") === "catalogo" && !document.getElementById('hoje')?.innerHTML.trim()) renderHoje(); }).observe(document.body, { attributes:true, attributeFilter:["data-tab"] });
