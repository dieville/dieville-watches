/* The Watchlist: começo de quem acabou de entrar e busca com um toque (31/12/2026)
   As capas dos amigos já aparecem na entrada. Tocou na capa: já vi, estou vendo ou quero ver. Com 5 títulos, o Hoje abre com sugestões. */
const COMECO = { ativo:false, pag:0, grade:null };
function quemConvidou(){
  const l = (typeof amigos !== "undefined" ? amigos : []).filter(a=> a.status === "aceita");
  const c = profile?.convidado_por && l.find(a=> a.user_id === profile.convidado_por);
  return c ? nomeCurto(c.nome) : "";
}
const primeiroNome = ()=> nomeCurto(profile?.nome || "");
/* A grade fica parada durante a escolha: quem já foi escolhido continua no lugar, com a situação em cima da capa */
function gradeComeco(){
  if(COMECO.grade?.length) return COMECO.grade;
  const am = (SUG.amigos || []).filter(t=> t.imagem && !recusadas().has(chaveT(t))).sort((a, b)=> (b.notaAmigo || 0) - (a.notaAmigo || 0));
  const base = am.length >= 3 ? am : [...am, ...SUG.alta];
  if(base.length) COMECO.grade = base.slice(0, 30);
  return COMECO.grade || [];
}
const PASSOS = [["Concluída","Já vi"],["Assistindo","Estou vendo"],["Quero assistir","Quero ver"]];
function capaComeco(t){
  const meu = meuTitulo(t), k = chaveT(t); mapaSug.set(k, t);
  return `<button type="button" class="cm-cp" data-cm-capa="${esc(k)}" aria-label="${esc(t.titulo)}${meu ? `, ${esc(statusCurto(meu.status))}. Tocar para mudar` : ""}"><i style="${capaDe(t)}">${meu ? seloStatus(meu) : ""}</i><b>${esc(t.titulo)}</b></button>`;
}
function comecoHTML(){
  const n = Math.min(shows.length, MIN_TITULOS), f = MIN_TITULOS - n, g = gradeComeco(), quem = quemConvidou(), eu = primeiroNome();
  const buscando = !g.length && (SUG.carregando || !SUG.tentou.amigos);
  const pags = Math.max(1, Math.ceil(g.length / 6)), p = COMECO.pag % pags, vis = g.slice(p * 6, p * 6 + 6);
  const nomes = [...new Set(g.flatMap(t=> t.quem || []))], tit = nomes.length ? (nomes.length < 3 ? `Da lista de ${juntar(nomes)}` : "Da lista dos seus amigos") : "Em alta agora";
  const outros = shows.filter(s=> !vis.some(t=> meuTitulo(t)?.id === s.id));
  return `<section class="cx-ds" aria-labelledby="cmTit"><h2 class="hj-q" id="cmTit">${n ? (f ? `${n} de ${MIN_TITULOS}. ${f === 1 ? "Falta 1" : `Faltam ${f}`}` : "Pronto") : `Oi${eu ? `, ${esc(eu)}` : ""}${quem ? `. ${esc(quem)} te convidou` : ""}`}</h2>
      <p class="cm-p">${n ? (f ? "Cada título já muda o que eu vou sugerir." : "Já dá para sugerir. Quanto mais títulos, melhor fica.") : `Me conte ${MIN_TITULOS} títulos que você já viu ou quer ver. Eu sugiro o resto.`}</p>
      <div class="hj-vz-bar" role="img" aria-label="${n} de ${MIN_TITULOS} títulos">${Array.from({ length:MIN_TITULOS }, (_, i)=> `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>
      ${f ? `<button type="button" class="btn btn-primary cm-bt" data-hj-buscar-add><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>Buscar um título</button>` : `<button type="button" class="btn btn-primary cm-bt" data-cm-pronto>Ver minhas sugestões</button>`}</section>
    ${g.length ? `<section class="cm-sec" aria-labelledby="cmLis"><div class="cm-hd"><h2 class="hj-h" id="cmLis">${esc(tit)}</h2>${pags > 1 ? `<button type="button" class="dc-link" data-cm-outros>Outros</button>` : ""}</div><p class="cm-p">Já viu algum? Toque na capa.${SUG.deAntes ? " Sem internet: estas são de antes." : ""}</p><div class="cm-g">${vis.map(capaComeco).join("")}</div></section>`
      : buscando ? `<section class="cm-sec" aria-busy="true"><p class="cm-p" role="status">Buscando sugestões</p><div class="cm-g">${'<span class="cm-cp osso"><i></i><b>&nbsp;</b></span>'.repeat(6)}</div></section>`
      : `<section class="cm-sec"><p class="cm-p">Não consegui trazer sugestões agora. A busca acima continua funcionando.</p><button type="button" class="btn btn-ghost" data-cm-denovo>Tentar de novo</button></section>`}
    ${outros.length ? `<section class="cm-sec" id="cmSeus"><h2 class="hj-h">Você já colocou</h2><div class="cm-g">${outros.map(s=> `<button type="button" class="cm-cp" data-dc-abrir="${s.id}" aria-label="${esc(s.titulo)}, ${esc(statusCurto(s.status))}"><i style="${capaDe(s)}">${seloStatus(s)}</i><b>${esc(s.titulo)}</b></button>`).join("")}</div></section>` : ""}`;
}
function comecoAberto(){
  if(document.body.classList.contains('loading') || window._erroCarga === undefined) return false;   // antes de a lista chegar, zero títulos não quer dizer conta nova
  if(shows.length < MIN_HOME_ENERGIA) COMECO.ativo = true;
  return COMECO.ativo;
}
/* Folha da capa: três respostas, a nota (opcional) depois de Já vi, e Tirar para quem mudou de ideia */
function folhaCapa(k){
  const t = mapaSug.get(k); if(!t) return;
  const corpo = ()=>{ const m = meuTitulo(t);
    return `<div class="cm-fo"><div class="ls2 so"><span class="ls2-a"><i style="${capaDe(t)}"></i><span><b>${esc(t.titulo)}</b><small>${esc(metaSug(t))}</small>${t.quem?.length ? `<small class="ls2-m">${esc(notaTxt(t) || `Da lista de ${juntar(t.quem)}`)}</small>` : ""}</span></span></div>
      <div class="hj-ops" role="group" aria-label="Situação">${PASSOS.map(([v, r])=> `<button type="button" aria-pressed="${m?.status === v}" class="${m?.status === v ? "on" : ""}" data-cm-st="${v}">${r}</button>`).join("")}</div>
      ${m?.status === "Concluída" ? notaHTML(m) : ""}
      ${m ? `<div class="cm-pe"><button type="button" class="dc-link" data-cm-tirar>Tirar da lista</button><button type="button" class="btn btn-ghost" data-cm-ok>Pronto</button></div>` : ""}</div>`; };
  abrirDialogo({ titulo:"Você já viu?", corpo:corpo(), foco:"fechar", aoAbrir: c=>{ c.onclick = async e=>{
    const pinta = ()=>{ c.innerHTML = corpo(); };
    const st = e.target.closest('[data-cm-st]');
    if(st){
      const m = meuTitulo(t), v = st.dataset.cmSt; if(m?.status === v) return;
      c.querySelectorAll('[data-cm-st]').forEach(b=> b.disabled = true);
      const ok = m ? await gravarStatus(m, v) : await adicionarTitulo(t, v, { de:t.fonte === "amigo" ? "sugestao_amigo" : "sugestao_catalogo", semAviso:v === "Concluída" });
      if(ok && v !== "Concluída"){ fecharDialogo(); return; }
      pinta(); c.querySelector('[data-nota]')?.focus(); return;
    }
    const nt = e.target.closest('[data-nota]');
    if(nt){ const m = meuTitulo(t); if(m && await darNota(m, +nt.dataset.nota)) fecharDialogo(); return; }
    if(e.target.closest('[data-cm-tirar]')){ const m = meuTitulo(t); if(m && await tirarTitulo(m.id)){ fecharDialogo(); showToast(`${t.titulo} saiu da sua lista`, { acao:"Desfazer", onAcao: ()=> adicionarTitulo({ ...m, _completo:true }, m.status, { semAviso:true }) }); } return; }
    if(e.target.closest('[data-cm-ok]')) fecharDialogo();
  }; } });
}
const notaHTML = m=> `<div class="cm-nota"><span id="cmNota">Que nota você dá? (opcional)</span><span class="stars-in" role="group" aria-labelledby="cmNota">${[1,2,3,4,5].map(n=> `<button type="button" data-nota="${n}" aria-pressed="${m.minhaNota === n}" class="${m.minhaNota >= n ? "on" : ""}" aria-label="${n} de 5: ${NOTA_TXT[n]}">★</button>`).join("")}</span></div>`;
async function gravarCru(m, campos){   // sem as perguntas que a ficha faz ao mudar o status
  const { data, error } = await sb.from('titles').update(campos).eq('id', m.id).select().single();
  if(error){ console.error(error); showToast("Não consegui salvar agora"); return null; }
  const novo = fromRow(data); await aplicarClassificacao([novo]); shows = shows.map(x=> x.id === m.id ? novo : x); render(); return novo;
}
async function gravarStatus(m, v){ const r = await gravarCru(m, { status:v }); if(r) showToast(`${r.titulo}: ${statusCurto(v)}`, { acao:"Desfazer", onAcao: async ()=>{ if(await gravarCru(m, { status:m.status })) showToast("Desfeito"); } }); return r; }
async function darNota(m, n){ const r = await gravarCru(m, { minha_nota:n }); if(r) showToast(`Nota ${n} salva`); return r; }
document.addEventListener('click', e=>{
  const c = e.target.closest('[data-cm-capa]'); if(c){ folhaCapa(c.dataset.cmCapa); return; }
  if(e.target.closest('[data-cm-outros]')){ COMECO.pag++; renderHoje(); document.querySelector('[data-cm-outros]')?.focus({ preventScroll:true }); return; }
  if(e.target.closest('[data-cm-denovo]')){ SUG.tentou = {}; renderHoje(); return; }
  if(e.target.closest('[data-cm-pronto]')){ COMECO.ativo = false; medir("comeco_concluido"); gravarLS2(chaveUid('tw-comeco'), new Date().toDateString()); render(); window.scrollTo({ top:0 }); document.getElementById('hjIni')?.focus({ preventScroll:true }); }
});

/* ---------- Hoje no começo: sugestões antes da pergunta, até ter 6 em Quero ver ---------- */
let iniTodas = false;
function inicioHTML(){
  const l = tresDoComeco(), eu = primeiroNome(), novo = lerLS2(chaveUid('tw-comeco'), "") === new Date().toDateString();
  if(!l.length) return SUG.carregando || !SUG.tentou.amigos ? `<section class="cx-ds" aria-busy="true"><p class="cm-p" role="status">Buscando sugestões</p>${'<div class="ls2 osso"><span class="ls2-a"><i></i><span><b>&nbsp;</b></span></span></div>'.repeat(3)}</section>` : "";
  const am = l.some(t=> t.fonte === "amigo");
  return `<section class="cx-ds" aria-labelledby="hjIni"><h2 class="hj-q" id="hjIni" tabindex="-1">${novo ? `Pronto${eu ? `, ${esc(eu)}` : ""}. Comece por aqui` : "Sugestões para você"}</h2>
    <p class="cm-p">${SUG.deAntes ? "Sem internet: estas são de antes." : am ? "Pelo que você colocou e pela lista de quem você conhece." : "Pelo que você colocou e pelo que está em alta."}</p>
    ${l.slice(0, iniTodas ? MAX_SUG : 3).map(linhaSug).join("")}
    ${l.length > 3 && !iniTodas ? `<button type="button" class="dc-link o" data-ini-mais>Ver mais sugestões</button>` : `<button type="button" class="dc-link o" data-nav-ir="descobrir">Procurar em Descobrir</button>`}</section>`;
}
document.addEventListener('click', e=>{ if(e.target.closest('[data-ini-mais]')){ iniTodas = true; medir("sugestoes_ver_mais"); renderHoje(); } });

/* ---------- busca: a situação se escolhe no próprio resultado, e a folha continua aberta ---------- */
const deBusca = r=> ({ titulo:r.nome, tmdbId:r.id, tmdbMedia:r.media, imagem:r.poster, tipo:r.anime ? "Anime" : r.media === "movie" ? "Filme" : "Série", ano:Number(r.ano) || null });
function linhaBusca(r){
  const t = deBusca(r), m = meuTitulo(t);
  return `<div class="res2" data-i-k="${esc(chaveT(t))}"><div class="ls2 so"><span class="ls2-a"><i style="${r.thumb ? `background-image:url('${esc(r.thumb)}')` : `background:${posterGradient(r.nome)}`}"></i><span><b>${esc(r.nome)}</b><small>${t.tipo}${r.ano ? ` · ${r.ano}` : ""}${r.original && r.original !== r.nome ? ` · ${esc(r.original)}` : ""}</small></span></span>${m ? `<button type="button" class="btn btn-ghost bt-curto" data-bs-abrir="${m.id}">Abrir</button>` : ""}</div>
    ${m ? `<div class="res2-s">${seloStatus(m)}<span class="cm-p">Na sua lista</span></div>${m.status === "Concluída" && m._agora ? notaHTML(m) : ""}` : `<div class="hj-ops" role="group" aria-label="Adicionar ${esc(r.nome)} como">${[["Quero assistir","Quero ver"],["Assistindo","Vendo"],["Concluída","Já vi"]].map(([v, x])=> `<button type="button" data-bs-st="${v}">${x}</button>`).join("")}</div>`}</div>`;
}
let buscaAtual = [];
function pintarBusca(){ const box = document.getElementById('lookupResults'); box.innerHTML = buscaAtual.map(linhaBusca).join("") + `<p class="cm-p">Capa, resumo, duração e onde assistir entram sozinhos.</p>`; }
document.getElementById('lookupResults').addEventListener('click', async e=>{
  const li = e.target.closest('.res2'); if(!li) return;
  const r = buscaAtual.find(x=> chaveT(deBusca(x)) === li.dataset.iK); if(!r) return;
  const refaz = ()=>{ const novo = document.createElement('div'); novo.innerHTML = linhaBusca(r); const el = document.querySelector(`#lookupResults .res2[data-i-k="${CSS.escape(chaveT(deBusca(r)))}"]`); if(el) el.replaceWith(novo.firstElementChild); };
  const st = e.target.closest('[data-bs-st]');
  if(st){
    li.querySelectorAll('button').forEach(b=> b.disabled = true); st.textContent = "Salvando";
    const n = await adicionarTitulo(deBusca(r), st.dataset.bsSt, { de:"busca", aoDesfazer:refaz }); if(n) n._agora = true;
    refaz(); return;
  }
  const nt = e.target.closest('[data-nota]');
  if(nt){ const m = meuTitulo(deBusca(r)); if(m && await darNota(m, +nt.dataset.nota)) refaz(); return; }
  const ab = e.target.closest('[data-bs-abrir]');
  if(ab){ const m = shows.find(x=> x.id === ab.dataset.bsAbrir); closeModal(); if(m) abrirFicha(m, document.getElementById('btnAdd')); }
});
