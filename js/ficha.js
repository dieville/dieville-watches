let fichaAtual = null;
/* The Watchlist: ficha de leitura do título e atalhos de feedback */

const STATUS_FICHA = ["Quero assistir", "Assistindo", "Em Pausa", "Aguardando Nova Temporada", "Concluída", "Abandonei"];

function temporadasDe(s){
  const m = (s.duracao || "").match(/(\d+)\s+temporadas?/);
  if(m) return plural(Number(m[1]), "temporada", "temporadas");
  try{ const c = JSON.parse(localStorage.getItem('dw-temps') || "{}"); if(c[s.id]) return plural(c[s.id], "temporada", "temporadas"); }catch(e){}
  return "";
}
const SITUACAO = { "Returning Series":"Em produção", "In Production":"Em produção", "Planned":"Anunciada", "Ended":"Encerrada", "Canceled":"Cancelada", "Post Production":"Em finalização" };
const fxDet = {};
async function buscarTemporadas(s){
  if(!s.tmdbId || !TMDB_KEY) return;
  const media = s.tmdbMedia || (s.tipo === "Filme" ? "movie" : "tv");
  try{
    const d = fxDet[media + s.tmdbId] || (fxDet[media + s.tmdbId] = await tmdbGet(`${media}/${s.tmdbId}`, { append_to_response: media === "tv" ? "credits,content_ratings,videos" : "credits,release_dates,watch/providers,videos" }));
    if(fichaAtual?.id !== s.id) return;
    if(d.number_of_seasons && shows.some(x=> x.id === s.id)){ const c = JSON.parse(localStorage.getItem('dw-temps') || "{}"); c[s.id] = d.number_of_seasons; localStorage.setItem('dw-temps', JSON.stringify(c)); }
    preencherDetalhes(s, d, media);
  }catch(e){}
}
function preencherDetalhes(s, d, media){
  const set = (id, v)=>{ const el = document.getElementById(id); if(el && v){ el.hidden = false; el.querySelector('dd').textContent = v; } };
  fxSituacao = situacaoBR(d, media);
  set('fxSit', media === "tv" && fxSituacao.k === "saiu" ? (SITUACAO[d.status] || fxSituacao.t) : fxSituacao.t);
  pintarAcoesFicha();
  const tr = (d.videos?.results || []).find(v=> v.site === "YouTube" && v.type === "Trailer"), tb = document.querySelector('.fx-notas.pub');
  if(tr && tb && !tb.querySelector('.fx-trailer')) tb.insertAdjacentHTML('beforeend', `<a class="fx-trailer" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${esc(tr.key)}"><small>Trailer</small><b>Ver no YouTube</b></a>`);
  if(media === "tv" && d.number_of_seasons) set('fxDur', [plural(d.number_of_seasons, "temporada", "temporadas"), d.number_of_episodes ? plural(d.number_of_episodes, "episódio", "episódios") : "", (d.episode_run_time || [])[0] ? `${d.episode_run_time[0]} min cada` : ""].filter(Boolean).join(" · "));
  if(media === "movie" && d.runtime) set('fxDur', `${Math.floor(d.runtime / 60) ? Math.floor(d.runtime / 60) + " h " : ""}${d.runtime % 60} min`);
  if(d.overview && !s.resumo){ const r = document.getElementById('fxResumo'); if(r){ r.textContent = d.overview; r.classList.remove('muted'); } }
  const nomes = l=> l.slice(0, 3).map(x=> x.name).join(", ") + (l.length > 3 ? ` e mais ${l.length - 3}` : "");
  const criacao = media === "tv" ? (d.created_by || []) : (d.credits?.crew || []).filter(x=> x.job === "Director");
  const elenco = (d.credits?.cast || []).slice(0, 6);
  let classif = "";
  if(media === "tv") classif = (d.content_ratings?.results || []).find(x=> x.iso_3166_1 === "BR")?.rating || "";
  else classif = ((d.release_dates?.results || []).find(x=> x.iso_3166_1 === "BR")?.release_dates || []).map(x=> x.certification).find(Boolean) || "";
  const est = d.first_air_date || d.release_date;
  const idioma = d.original_language ? (new Intl.DisplayNames(["pt-BR"], { type:"language" }).of(d.original_language) || "") : "";
  set('fxCri', criacao.length ? nomes(criacao) : "");
  const cri = document.getElementById('fxCri'); if(cri && media === "movie") cri.querySelector('dt').textContent = "Direção";
  set('fxElenco', elenco.length ? nomes(elenco) : "");
  set('fxEstreia', est ? new Date(est + "T12:00").toLocaleDateString("pt-BR", { day:"numeric", month:"long", year:"numeric" }) : "");
  set('fxClassif', classif ? (/^\d+$/.test(classif) ? `${classif} anos` : classif === "L" ? "Livre" : classif) : "");
  set('fxIdioma', idioma ? idioma[0].toUpperCase() + idioma.slice(1) : "");
}
/* Situação no Brasil. Filme: datas do TMDB para o Brasil. Série: o TMDB só tem a estreia original, então não prometo data daqui. */
let fxSituacao = null;
const dataLonga = d=> new Date(d + "T12:00").toLocaleDateString("pt-BR", { day:"numeric", month:"long", year:"numeric" });
function situacaoBR(d, media){
  const hoje = diaLocal();
  if(media === "tv"){ const x = d.first_air_date; return !x ? { k:"sem", t:"Sem data de estreia" } : x > hoje ? { k:"futuro", t:`Estreia em ${dataLonga(x)}` } : { k:"saiu", t:"Já estreou" }; }
  const br = ((d.release_dates?.results || []).find(x=> x.iso_3166_1 === "BR")?.release_dates || []).filter(x=> x.type !== 1).map(x=> (x.release_date || "").slice(0, 10)).filter(Boolean).sort()[0];
  if(br) return br > hoje ? { k:"futuro", t:`No Brasil em ${dataLonga(br)}` } : { k:"saiu", t:"Já saiu no Brasil" };
  if(d["watch/providers"]?.results?.BR) return { k:"saiu", t:"Já saiu no Brasil" };
  const x = d.release_date;
  if(x && x < `${Number(hoje.slice(0, 4)) - 1}${hoje.slice(4)}`) return { k:"saiu", t:`Lançado em ${x.slice(0, 4)}` };   // mais de um ano: o TMDB costuma não ter a data brasileira
  return { k:"sem", t:"Sem data no Brasil" };
}
function pintarAcoesFicha(){
  const box = document.querySelector('.fx-ac'), s = fichaAtual; if(!box || !s) return;
  const k = fxSituacao?.k || "", av = s.tmdbId && (avisos || []).some(a=> a.tmdb_id === Number(s.tmdbId) && a.tmdb_media === s.tmdbMedia && a.ativo);
  const add = (st, t, c)=> `<button type="button" class="btn ${c}" data-fx-add="${st}">${t}</button>`;
  box.innerHTML = add("Quero assistir", "Quero ver", "btn-primary") + (k === "futuro" ? `<button type="button" class="btn btn-ghost" data-fx-avisar aria-pressed="${!!av}">${SINO}${av ? "Aviso ligado" : "Avisar na estreia"}</button>`
    : k === "sem" ? `<p class="cm-p">Quando sair a data, ela aparece aqui.</p>` : `<div class="fx-ac2">${add("Assistindo", "Estou vendo", "btn-ghost")}${add("Concluída", "Já vi", "btn-ghost")}</div>`)
    + (s._sug ? `<button type="button" class="dc-link" data-fx-nao>Não é para mim</button>` : "");
}
function paraHojeHTML(s, publico){
  if(!s.cls) return "";
  const carga = { baixa:"Leve", media:"Médio", alta:"Pede foco" }[cargaKey(s.carga)] || "";
  const partes = [tempoDe(s), (s.cls.climas || []).join(", ").toLowerCase()].filter(Boolean).map(esc);
  return `<p class="fx-hoje">Para o Hoje: ${carga ? `<em>${carga}</em>` : ""}${partes.length ? (carga ? " · " : "") + partes.join(" · ") : ""}</p>
    ${publico ? "" : `<button type="button" class="cls-link" data-cls-sugerir>${s.cls.origem === "revisada" ? "Sugerir outra classificação" : "Classificação automática · sugerir outra"}</button>`}`;
}
function continuarHTML_fx(s){
  if((s.tipo || "Série") === "Filme" || ["Concluída","Abandonei"].includes(s.status)) return "";
  const t = s.temporada || 1, e = s.episodio || 0;
  return `<div class="fx-cont"><b>${e ? `Você parou em T${t} · E${e}` : "Você ainda não começou"}</b><small>Próximo: T${t} · E${e + 1}</small>
    <div class="fx-cont-a"><button type="button" class="btn btn-primary" id="fxMaisEp">Vi o E${e + 1}</button>${s.tmdbMedia === "tv" && s.tmdbId ? `<button type="button" class="btn btn-ghost" id="fxIrEps">Episódios</button>` : ""}</div></div>`;
}
function fichaHTML(s, publico){
  const capa = s.imagem ? `background-image:url('${esc(s.imagem)}')` : `background:${posterGradient(s.titulo)}`;
  const tipo = s.tipo || "Série";
  const gen = [...generoTokens(s.genero)].map(t=> GENERO_LABEL[t]).join(", ") || esc(s.genero || "");
  const lin = (id, rot, val)=> `<div id="${id}"${val ? "" : " hidden"}><dt>${rot}</dt><dd>${val || ""}</dd></div>`;
  const dur = tipo === "Filme" ? esc(s.duracao || "") : [temporadasDe(s), esc((s.duracao || "").replace(/\s*·?\s*\d+\s+temporadas?\s*·?\s*/, " ").trim())].filter(Boolean).join(" · ");
  const temNota = s.nota !== null && s.nota !== undefined && s.nota !== "";
  const estrelas = [1,2,3,4,5].map(n=> `<button type="button" role="radio" aria-checked="${s.minhaNota === n}" aria-label="${n} de 5: ${NOTA_TXT[n]}" data-minha="${n}" class="${s.minhaNota >= n ? "on" : ""}">★</button>`).join("");
  return `<div class="fx fx2">
    <div class="fx-top">
      <div class="fx-capa" style="${capa}" role="img" aria-label="Capa de ${esc(s.titulo)}"></div>
      <div class="fx-info">
        <dl class="fx-ft">
          ${lin("fxTipo", "Tipo", esc([tipo, s.ano].filter(Boolean).join(" · ")))}
          ${lin("fxGen", "Gênero", gen)}
          ${lin("fxDur", "Duração", dur)}
          ${lin("fxSit", "Situação", tipo !== "Filme" && typeof estaEncerrada === "function" && s.tmdbId && estaEncerrada(s) ? "Encerrada" : "")}
          ${publico ? "" : lin("fxInd", "Indicação", esc(s.indicadoPor || ""))}
        </dl>
        ${(s.streaming || []).length ? `<div class="fx-streams">${s.streaming.map(x=> linkServico(x, s.titulo)).join("")}</div>` : ""}
      </div>
    </div>
    ${publico ? (document.body.dataset.mode === "app" ? `${s.motivo ? `<p class="fx-mot">${esc(s.motivo)}</p>` : ""}<div class="fx-ac"></div>` : "") : `<div class="fx-stl"><label class="fx-stsel"><span class="sr-only">Status</span><span aria-hidden="true">Status:</span><select id="fxStSel" aria-label="Status">${STATUS_FICHA.filter(x=> !(tipo === "Filme" && x === "Aguardando Nova Temporada")).map(x=> `<option value="${esc(x)}" ${s.status === x ? "selected" : ""}>${esc(statusLabel(x))}</option>`).join("")}</select><svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></label>${lists.length ? `<span class="fx-lsel2 btn btn-ghost"><svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>Lista<select id="fxLista2" aria-label="Adicionar a uma lista"><option value="">Adicionar a uma lista</option>${lists.map(l=> `<option value="${l.id}" ${l.showIds.includes(s.id) ? "disabled" : ""}>${esc(l.nome)}${l.showIds.includes(s.id) ? " (já está)" : ""}</option>`).join("")}</select></span>` : `<button type="button" class="btn btn-ghost fx-lsel2" data-nav-ir="listas" data-fx-fechar><svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Lista</button>`}</div>
    ${(()=>{ const em = lists.filter(l=> l.showIds.includes(s.id)).map(l=> esc(l.nome)); return em.length ? `<p class="fx-em">Está em: ${em.join(", ")}</p>` : ""; })()}`}
    <div class="fx-notas ${publico ? "pub" : ""}">
      <div><small>Nota no TMDB</small><b>${temNota ? `★ ${Number(s.nota).toFixed(1).replace(".", ",")}` : "Sem nota"}</b></div>
      ${publico ? "" : `<div class="fx-nota-minha"><small id="fxMinhaLab">Sua nota</small><span class="stars-in" role="radiogroup" aria-labelledby="fxMinhaLab">${estrelas}</span></div>`}
    </div>
    ${paraHojeHTML(s, publico)}
    ${publico ? "" : continuarHTML_fx(s)}
    <h3 class="fx-sec">Sobre</h3>
    <p class="fx-resumo ${s.resumo ? "" : "muted"}" id="fxResumo">${s.resumo ? esc(s.resumo) : "Sem resumo ainda."}</p>
    <button type="button" class="fx-mais" id="fxLerMais" hidden>Ler mais</button>
    <dl class="fx-ft fx-sobre">${lin("fxCri", "Criação", "")}${lin("fxElenco", "Elenco", "")}${lin("fxEstreia", "Estreia", "")}${lin("fxClassif", "Classificação", "")}${lin("fxIdioma", "Idioma", "")}</dl>
    ${publico ? "" : `<div id="fxComum"></div>`}
    <div class="fx-dados"></div>
    ${publico ? "" : `<div class="fx-rod">
      <button type="button" class="btn btn-ghost" id="fxCorrigir"><svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>Corrigir dados</button>
    </div>`}
  </div>`;
}
function ajustarLerMais(corpo){
  const r = corpo.querySelector('#fxResumo'), b = corpo.querySelector('#fxLerMais'); if(!r || !b) return;
  r.classList.add('corta'); b.hidden = r.scrollHeight <= r.clientHeight + 2;
  b.onclick = ()=>{ const ab = r.classList.toggle('corta'); b.textContent = ab ? "Ler mais" : "Ler menos"; };
}

function abrirFicha(s, origem, { publico = false } = {}){
  const atual = publico ? s : (shows.find(x=> x.id === s.id) || s);
  fichaAtual = atual;
  abrirDialogo({
    titulo: atual.titulo,
    classe: "ficha",
    corpo: fichaHTML(atual, publico),
    botoes: [],
    foco: "fechar",
    aoAbrir: corpo=> { fxSituacao = null; if(publico) pintarAcoesFicha(); ajustarLerMais(corpo); buscarTemporadas(atual); if(!publico) ligarAcoesFicha(corpo, atual, origem); }
  });
}
function abrirCorrigir(s, origem){
  fecharDialogo();
  setTimeout(()=>{
    openModal(shows.find(x=> x.id === s.id) || s, origem);
    const m = document.querySelector('#overlay .modal');
    if(m) m.classList.add('corrigir');
    document.getElementById('modalTitle').textContent = "Corrigir dados";
    
  }, 30);
}

async function salvarCampos(id, campos){
  const { data, error } = await sb.from('titles').update(campos).eq('id', id).select().single();
  if(error){ console.error(error); showToast("Não consegui salvar a mudança"); return null; }
  const novo = fromRow(data);
  shows = shows.map(x=> x.id === id ? novo : x);
  render();
  return novo;
}

function ligarAcoesFicha(corpo, s, origem){
  const reabrir = novo=>{ const y = dlg.ov.querySelector('.modal').scrollTop; const eps = document.getElementById('fxEps'), av = document.getElementById('fxAviso'), cm = document.getElementById('fxComum');
    dlg.corpo.innerHTML = fichaHTML(novo, false); ajustarLerMais(dlg.corpo); fichaAtual = novo;
    const d = fxDet[(novo.tmdbMedia || (novo.tipo === "Filme" ? "movie" : "tv")) + novo.tmdbId]; if(d) preencherDetalhes(novo, d, novo.tmdbMedia || "tv");
    const ancora = dlg.corpo.querySelector('.fx-dados'); if(av) ancora.before(av); if(eps){ ancora.after(eps); if(typeof renderEpisodios === "function"){ ep.s = novo; renderEpisodios(); } }
    if(cm){ dlg.corpo.querySelector('#fxComum')?.replaceWith(cm); }
    ligarAcoesFicha(dlg.corpo, novo, origem); dlg.ov.querySelector('.modal').scrollTop = y; };
  window._fxReabrir = reabrir;
  corpo.querySelector('#fxCorrigir')?.addEventListener('click', ()=> abrirCorrigir(s, origem));
  corpo.querySelector('#fxIrEps')?.addEventListener('click', ()=> document.getElementById('fxEps')?.scrollIntoView({ behavior:"smooth", block:"start" }));
  const stSel = corpo.querySelector('#fxStSel');
  if(stSel) stSel.onchange = async ()=>{
    if(stSel.value === s.status) return;
    const antes = s.status;
    const novo = await salvarCampos(s.id, { status: stSel.value });
    if(novo){
      reabrir(novo); dlg.corpo.querySelector('#fxStSel')?.focus({ preventScroll:true });
      showToast(`Status: ${statusLabel(novo.status)}`, { acao:"Desfazer", ms:6000, onAcao: async ()=>{ const v = await salvarCampos(s.id, { status: antes }); if(v){ if(dlg.ov.classList.contains('open')) reabrir(v); showToast("Status voltou para " + statusLabel(antes)); } } });
    }else stSel.value = s.status;
  };
  const ep = corpo.querySelector('#fxMaisEp');
  if(ep) ep.onclick = async ()=>{
    const antes = { episodio: s.episodio ?? null, temporada: s.temporada ?? null, status: s.status };
    const campos = { episodio: (s.episodio || 0) + 1, temporada: s.temporada || 1 };
    const virouAssistindo = s.status === "Quero assistir";
    if(virouAssistindo) campos.status = "Assistindo";
    const novo = await salvarCampos(s.id, campos);
    if(novo){
      reabrir(novo);
      showToast(`Agora: T${novo.temporada} · E${novo.episodio}${virouAssistindo ? " · marcado como Assistindo" : ""}`, { acao:"Desfazer", ms:6000, onAcao: async ()=>{ const v = await salvarCampos(s.id, antes); if(v){ if(dlg.ov.classList.contains('open')) reabrir(v); showToast("Episódio desfeito"); } } });
      dlg.corpo.querySelector('#fxMaisEp')?.focus();
    }
  };
  const sel = corpo.querySelector('#fxLista2') || corpo.querySelector('#fxLista');
  if(sel) sel.onchange = async ()=>{
    const l = lists.find(x=> x.id === sel.value); if(!l) return;
    l.showIds.push(s.id);
    if(await saveListIds(l)){ showToast(`Adicionado à lista "${l.nome}"`); reabrir(shows.find(x=> x.id === s.id) || s); }
    else l.showIds = l.showIds.filter(x=> x !== s.id);
  };
}

/* ---------- feedback mais visível ---------- */
document.getElementById('btnFeedbackTop').onclick = ()=> abrirFeedback();
document.getElementById('btnFirstFb').onclick = ()=> abrirFeedback({ tipo: "outro" });

// rodapé da lista compartilhada
const _aoRenderListaOrig = aoRenderListaPublica;
aoRenderListaPublica = async function(l, itens){
  const pe = document.getElementById('pubFooter');
  const membro = currentUser && profile?.status === "aprovado" && perfisAtivos;
  pe.innerHTML = `<div class="pub-fb">${membro
    ? `<span>Tem uma ideia para o app ou viu algo errado?</span> <button type="button" class="linkbtn" id="btnPubFb">Conte para o Dieville</button>`
    : `<span>Gostou do app? Quem tem conta pode reagir, comentar e mandar sugestões.</span> <button type="button" class="linkbtn" data-google>Entrar ou pedir acesso</button>`}</div>
    <div style="margin-top:10px">Lista feita no The Watchlist</div>`;
  const b = document.getElementById('btnPubFb');
  if(b) b.onclick = ()=> abrirFeedback();
  return _aoRenderListaOrig(l, itens);
};

// catálogo vazio de quem acabou de chegar e convite depois de algumas semanas
const _aoIniciarOrig = aoIniciarApp;
aoIniciarApp = async function(){
  await _aoIniciarOrig();
  if(profile?.papel === "dono") return;
  document.getElementById('firstRunFb').style.display = "";
  try{
    if(localStorage.getItem('dw-convite-fb')) return;
    const desde = new Date(profile?.aprovado_em || profile?.created_at || Date.now());
    if(Date.now() - desde < 14 * 864e5) return;
    const { count } = await sb.from('feedback').select('id', { count:'exact', head:true }).eq('user_id', currentUser.id);
    if(count) return;
    localStorage.setItem('dw-convite-fb', '1');
    setTimeout(()=> showToast("Como está sendo usar o app?", { acao:"Contar para o Dieville", onAcao: ()=> abrirFeedback(), ms:9000 }), 2500);
  }catch(e){}
};
document.addEventListener('click', e=>{ if(e.target.closest('[data-fx-fechar]')) fecharDialogo(); });
