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
  const bloco = (ico, num, rot, quick)=> !num ? "" : `<button type="button" class="hj-bl" data-hj-quick="${quick}"><span class="hj-n">${ico}${num}</span><span class="hj-r">${rot}</span></button>`;
  const blocos = [bloco(ICO.play, n("Assistindo"), "assistindo", "Assistindo"), bloco(ICO.marca, n("Quero assistir"), "quero ver", "Quero assistir"), bloco(ICO.cor, muito, "quero muito", "muito")].filter(Boolean);
  return `<div class="hj-faixa ${blocos.length ? "" : "sem"}">
    <div class="hj-mural" aria-hidden="true">${capas.map(s=> `<i style="${capaDe(s)}"></i>`).join("")}</div>
    <div class="hj-sobre">${avisoAmigos()}<button type="button" class="hj-fb" data-hj-fb aria-label="Enviar feedback" title="Enviar feedback"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 11h6M9 14h4"/></svg></button></div>
    ${blocos.length ? `<div class="hj-blocos" style="grid-template-columns:repeat(${blocos.length},1fr)">${blocos.join("")}</div>` : ""}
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
  if(perguntaFechada()) return `<div class="hj-card">${cabecaPergunta(true, "Toque para abrir")}</div>`;
  return `<div class="hj-card">${cabecaPergunta(false)}
    <div class="hj-lab" id="hjE">Como você está</div><div class="hj-ops" role="radiogroup" aria-labelledby="hjE">${op(ENERGIAS, "energia")}</div>
    <div class="hj-lab" id="hjT">Quanto tempo você tem</div><div class="hj-ops" role="radiogroup" aria-labelledby="hjT">${op(TEMPOS, "tempo")}</div>
    <div class="hj-dica">Conta um episódio ou o filme inteiro. ${(SUG.amigos || []).length ? "Procuro na sua lista e na dos seus amigos." : ""}</div>
    <button type="button" class="btn btn-primary hj-ver" data-hj-ver ${e.energia && e.tempo ? "" : "disabled"}>${e.energia && e.tempo ? "Ver sugestões" : !e.energia && !e.tempo ? "Escolha como você está e o tempo" : !e.energia ? "Escolha como você está" : "Escolha quanto tempo você tem"}</button></div>`;
}
/* A resposta nunca é "nada": primeiro o que é da pessoa, depois amigos, parecidos e em alta, sempre com a origem escrita (31/12) */
const FONTE_TXT = { amigo:"", parecido:"Parecidos com o que você colocou", alta:"Em alta esta semana" };
function respostaCompacta(e){
  const lista = candidatos(e), fechado = perguntaFechada();
  const rot = `${ENERGIAS.find(x=> x[0] === e.energia)[1]} · ${TEMPOS.find(x=> x[0] === e.tempo)[1].toLowerCase()}`;
  const ini = lista.length ? hojeIdx % lista.length : 0;
  const escolha = [...lista.slice(ini), ...lista.slice(0, ini)].slice(0, MAX_SUG);
  const falta = MAX_SUG - escolha.length, todas = falta ? sugestoesPara(e, 60) : [];
  const giro = todas.length > falta ? hojeIdx % todas.length : 0;
  const sug = [...todas.slice(giro), ...todas.slice(0, giro)].slice(0, falta);
  const capa = (s, rot2)=> `<button type="button" class="hj-c" data-dc-abrir="${s.id}" aria-label="${esc(s.titulo)}"><i style="${capaDe(s)}">${s.queroMuito ? `<span class="tl-selo">Quero muito</span>` : ""}</i><b>${esc(s.titulo)}</b><small>${rot2}</small></button>`;
  const meta = s=> [s.tipo || "Série", minutos(s) ? `${minutos(s)} min` : ""].filter(Boolean).join(" · ");
  const grupos = [];
  sug.forEach(t=>{ const nome = t.fonte === "amigo" ? `Da lista de ${juntar(t.quem) || "um amigo"}` : FONTE_TXT[t.fonte]; let g = grupos.find(x=> x.nome === nome); if(!g){ g = { nome, l:[] }; grupos.push(g); } g.l.push(t); });
  const n = escolha.length + sug.length, buscando = SUG.carregando || faltaBuscar(e);
  if(sug.some(t=> t.fonte === "amigo")) medir("sugestao_amigo_vista");
  let corpo = "";
  if(escolha.length) corpo += `${grupos.length ? `<h3 class="hj-gr">Da sua lista</h3>` : ""}<div class="hj-fila">${escolha.map(s=> capa(s, meta(s))).join("")}</div>`;
  corpo += grupos.map(g=> `<h3 class="hj-gr">${esc(g.nome)}</h3>${g.l.map(linhaSug).join("")}`).join("");
  if(SUG.deAntes && grupos.length) corpo += `<p class="cm-p">Sem internet: estas são de antes.</p>`;
  if(!n && buscando) corpo += `<p class="cm-p" role="status">Buscando sugestões</p>`;
  else if(!n){   // nada cabe nem fora da lista: mostra o mais perto, dizendo que é o mais perto
    const perto = [...shows.filter(s=> s.status === "Quero assistir")].sort((a, b)=> (cargaKey(a.carga) === "baixa" ? 0 : 1) - (cargaKey(b.carga) === "baixa" ? 0 : 1) || (minutos(a) || 999) - (minutos(b) || 999)).slice(0, 3);
    const fora = sugestoesPara(null, 60).sort((a, b)=> (minutos(a) || 999) - (minutos(b) || 999)).slice(0, 3);
    corpo += perto.length ? `<h3 class="hj-gr">Nada cabe exatamente. O mais perto da sua lista</h3><div class="hj-fila">${perto.map(s=> capa(s, meta(s))).join("")}</div>`
      : fora.length ? `<h3 class="hj-gr">Nada cabe exatamente. O mais perto disso</h3>${fora.map(linhaSug).join("")}` : `<p class="cm-p">Não consegui trazer sugestões agora. Confira a internet e tente de novo.</p><button type="button" class="btn btn-ghost" data-cm-denovo>Tentar de novo</button>`;
  }
  return `<section class="hj-cx" aria-labelledby="hjQ">${cabecaPergunta(fechado, `${rot}${n ? ` · ${plural(n, "sugestão", "sugestões")}` : ""}`)}
    ${fechado ? "" : `<div id="hjCorpo"><div class="hj-bar"><span class="hj-bar-t">${rot}</span><button type="button" class="dc-link" data-hj-mudar>Mudar</button></div>${corpo}${lista.length > escolha.length || todas.length > sug.length ? `<button type="button" class="dc-link o" data-hj-outra>Outras para hoje</button>` : ""}</div>`}</section>`;
}
/* Recolher (31/12): o bloco nunca some, só fecha, e o aparelho lembra como a pessoa deixou */
const perguntaFechada = ()=> !!lerLS2('tw-pergunta-fechada', false);
const cabecaPergunta = (fechado, resumo)=> `<h2 class="hj-q hj-rec"><button type="button" id="hjQ" data-hj-rec aria-expanded="${!fechado}"><span>O que combina com hoje?${fechado && resumo ? `<small>${resumo}</small>` : ""}</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${fechado ? "M6 9l6 6 6-6" : "M6 15l6-6 6 6"}"/></svg></button></h2>`;
function continuarHTML(max){
  const cont = typeof titulosContinuar === "function" ? titulosContinuar() : [];
  if(!cont.length) return "";
  return `<div class="hj-sec"><h2 class="hj-h">Continuar ${cont.length > (max || 3) ? `<button type="button" class="dc-link" data-hj-quick="Assistindo">Ver todos (${cont.length})</button>` : ""}</h2><div class="hj-cont">${cont.slice(0, max || 8).map(s=>
    `<div class="hj-cw"><button type="button" class="hj-c" data-dc-abrir="${s.id}" aria-label="Continuar ${esc(s.titulo)}"><i style="${capaDe(s)}">${typeof seloCapa === "function" ? seloCapa(s) : ""}</i><b>${esc(s.titulo)}</b><small>${s.tipo === "Filme" ? "Filme" : s.episodio ? `T${s.temporada || 1} · E${s.episodio}` : "Onde parou?"}</small></button></div>`).join("")}</div></div>`;
}
function renderHoje(){
  let box = document.getElementById('hoje');
  if(!box){
    box = document.createElement('section'); box.id = 'hoje'; box.className = 'hoje app-only tab-cat'; box.setAttribute('aria-labelledby', 'hjQ');
    document.getElementById('dirCards').before(box);
  }
  const outros = filters.muito || filters.status !== "all" || filters.tipo !== "all" || filters.genero !== "all" || filters.onde !== "all" || filters.carga !== "all" || filters.search || viewingListId;
  const naHome = !document.body.dataset.tab || document.body.dataset.tab === "catalogo";
  const noApp = document.body.dataset.mode === "app" && !document.body.classList.contains('loading');
  if(noApp && window._erroCarga && !shows.length){
    document.body.classList.remove('hoje-on'); document.body.classList.add('hoje-vazio');
    box.innerHTML = `<section class="cx-ds"><h2 class="hj-q" id="hjQ">Não consegui carregar sua lista</h2><p class="cm-p">Ela continua guardada. Confira a internet e tente de novo.</p><button type="button" class="btn btn-primary cm-bt" data-hj-recarregar>Tentar de novo</button></section>`; return;
  }
  if(!outros && naHome && noApp && comecoAberto()){
    document.body.classList.remove('hoje-on'); document.body.classList.add('hoje-vazio');
    prepararSugestoes(null);
    box.innerHTML = comecoHTML(); return;
  }
  document.body.classList.remove('hoje-vazio');
  const ativo = !outros && shows.length >= MIN_HOME_ENERGIA && naHome;
  document.body.classList.toggle('hoje-on', ativo);
  if(!ativo){ box.innerHTML = ""; return; }
  const e = hojeEstado();
  const assistindo = shows.some(x=> x.status === "Assistindo");
  const inicio = !e.pronto && shows.filter(x=> x.status === "Quero assistir").length < MAX_SUG;
  if(noApp && (inicio || e.pronto)) prepararSugestoes(e.pronto ? e : null);
  if(inicio){
    const ini = inicioHTML();
    box.innerHTML = faixaHTML() + `<div class="hj-comeco ${ini ? "" : "um"}">${ini ? `<div class="a">${ini}</div>` : ""}${assistindo ? `<div class="c">${continuarHTML(innerWidth < 700 ? 3 : 6)}</div>` : ""}<div class="b">${perguntaHTML(e)}</div></div>`; return;
  }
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
  if(t.closest('[data-hj-rec]')){ gravarLS2('tw-pergunta-fechada', !perguntaFechada()); medir(perguntaFechada() ? "pergunta_recolhida" : "pergunta_aberta"); renderHoje(); document.getElementById('hjQ')?.focus({ preventScroll:true }); return; }
  if(t.closest('[data-hj-recarregar]')){ await Promise.all([loadShows(), loadLists()]); render(); return; }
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
    if(q.dataset.hjQuick === "muito") filtrarQueroMuito(true);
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
