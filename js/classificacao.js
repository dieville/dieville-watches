/* The Watchlist: classificação única na ficha, sugestão de outra classificação e fila do dono (23/12) */
const CLIMAS = ["Engraçado","Aconchegante","Romântico","Aventura e ação","Tenso","Emocionante","Reflexivo"];
const CLS_PERGUNTAS = [
  ["atencao", "Dá para ver mexendo no celular?", ["Sim","Perco detalhes","Não"]],
  ["memoria", "Precisa lembrar o que veio antes?", ["Não","Um pouco","Muito"]],
  ["peso", "Quanto o tema pesa?", ["Leve","Médio","Pesado"]]
];
function tempoDe(s){
  const mt = String(s.duracao || "").match(/(\d+)\s*min/); const m = mt ? parseInt(mt[1], 10) : 0;
  if(!m) return "";
  return m <= 30 ? "Até 30 min" : m <= 60 ? "Até 1 hora" : "Mais de 1 hora";
}
function clsHTML(s, publico){
  if(!s.cls) return "";
  const tempo = tempoDe(s);
  const chips = (s.cls.climas || []).map(c=> `<span class="fx-tag">${esc(c)}</span>`).join("");
  return `<div class="cls-box">
    <div class="fx-tags">${tempo ? `<span class="fx-tag">${tempo}</span>` : ""}${chips}</div>
    ${s.cls.origem === "revisada" ? "" : `<div class="cls-sel">Classificação automática, ainda sem revisão</div>`}
    ${publico ? "" : `<button type="button" class="cls-link" data-cls-sugerir>Discorda? Sugerir outra classificação</button>`}
  </div>`;
}
function abrirSugestao(s){
  const atual = { atencao: s.cls.atencao, memoria: s.cls.memoria, peso: s.cls.peso, climas: [...(s.cls.climas || [])] };
  const esc_ = esc;
  const corpo = CLS_PERGUNTAS.map(([k, q, ops])=> `<div class="cls-q" id="clsq-${k}">${q}</div>
    <div class="cls-op" role="radiogroup" aria-labelledby="clsq-${k}">${ops.map((o, i)=> `<button type="button" role="radio" aria-checked="${atual[k] === i}" class="${atual[k] === i ? "on" : ""}" data-k="${k}" data-i="${i}">${o}</button>`).join("")}</div>`).join("")
    + `<div class="cls-q" id="clsq-clima">Clima (até dois)</div><div class="chip-group" aria-labelledby="clsq-clima">${CLIMAS.map(c=> `<button type="button" class="chip ${atual.climas.includes(c) ? "on" : ""}" aria-pressed="${atual.climas.includes(c)}" data-clima="${esc_(c)}">${esc_(c)}</button>`).join("")}</div>
    <p class="cls-sel" style="text-align:center">Vem preenchida com a classificação atual. Quem decide é o dono do app.</p>`;
  const nova = JSON.parse(JSON.stringify(atual));
  const mudou = ()=> JSON.stringify({ ...nova, climas: [...nova.climas].sort() }) !== JSON.stringify({ ...atual, climas: [...atual.climas].sort() });
  abrirDialogo({ titulo: `Como você vê ${s.titulo}?`, corpo, classe: "cls-dlg",
    botoes: [{ texto: "Enviar sugestão", classe: "btn-primary", id: "clsEnviar", acao: async ()=>{
      if(!mudou()) return false;
      const { error } = await sb.from('sugestao_classificacao').insert({ tmdb_media: s.tmdbMedia, tmdb_id: s.tmdbId, ...nova });
      if(error){ console.error(error); showToast("Não consegui enviar a sugestão"); return false; }
      showToast("Sugestão enviada. Obrigado.");
    }}],
    aoAbrir: corpoEl=>{
      const btn = document.getElementById('clsEnviar'); btn.disabled = true;
      corpoEl.addEventListener('click', e=>{
        const op = e.target.closest('[data-k]'), cl = e.target.closest('[data-clima]');
        if(op){
          nova[op.dataset.k] = Number(op.dataset.i);
          op.parentElement.querySelectorAll('button').forEach(b=>{ const on = b === op; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
        }else if(cl){
          const c = cl.dataset.clima, i = nova.climas.indexOf(c);
          if(i >= 0) nova.climas.splice(i, 1);
          else{ if(nova.climas.length >= 2){ showToast("Escolha até dois climas"); return; } nova.climas.push(c); }
          cl.classList.toggle('on', i < 0); cl.setAttribute('aria-pressed', i < 0);
        }else return;
        btn.disabled = !mudou();
      });
    }
  });
}
document.addEventListener('click', e=>{
  const b = e.target.closest('[data-cls-sugerir]'); if(!b) return;
  const s = fichaAtual;
  if(s && s.cls) abrirSugestao(s);
});

/* Fila do dono */
const CLS_TXT = c=> `${cargaEmoji(CARGA_POR_SOMA(c.a + c.m + c.p)).replace(/<svg[\s\S]*?<\/svg>\s*/, "")}${c.cl && c.cl.length ? ", " + c.cl.join(", ") : ""}`;
async function carregarSugestoesCls(){
  const box = document.getElementById('clsList'), h = document.getElementById('clsH');
  if(!box || profile?.papel !== "dono") return;
  const { data, error } = await sb.rpc('sugestoes_classificacao_dono');
  if(error){ console.error(error); return; }
  h.hidden = !data.length;
  box.innerHTML = data.map(r=> `<div class="rp-card novo"><b>${esc(r.titulo || "Título")}</b>
    <small>Hoje: ${CLS_TXT({ a:r.atual_a ?? 0, m:r.atual_m ?? 0, p:r.atual_p ?? 0, cl:r.atual_climas })}. Sugerido: ${CLS_TXT({ a:r.atencao, m:r.memoria, p:r.peso, cl:r.climas })} (${r.pessoas} ${r.pessoas > 1 ? "pessoas" : "pessoa"})</small>
    <div class="cm-btr" style="justify-content:flex-start"><button type="button" class="b2" data-cls-ok="${r.ids.join(",")}">Aceitar</button><button type="button" class="b3" data-cls-no="${r.ids.join(",")}">Recusar</button></div></div>`).join("");
}
document.addEventListener('click', async e=>{
  const ok = e.target.closest('[data-cls-ok]'), no = e.target.closest('[data-cls-no]');
  if(!ok && !no) return;
  const ids = (ok || no).dataset[ok ? "clsOk" : "clsNo"].split(",");
  const { error } = await sb.rpc('decidir_sugestao_classificacao', { p_ids: ids, p_aceitar: !!ok });
  if(error){ showToast("Não consegui salvar a decisão"); return; }
  showToast(ok ? "Classificação atualizada para todos" : "Sugestão recusada");
  carregarSugestoesCls(); if(ok){ await aplicarClassificacao(shows); render(); }
});
document.querySelector('.tab-people .subtabs')?.addEventListener('click', e=>{ if(e.target.closest('[data-sub="reportes"]')) carregarSugestoesCls(); });
