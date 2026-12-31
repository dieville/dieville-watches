/* The Watchlist: tela Amigos aprovada (23/12/2026)
   Pedidos no topo (já existentes), aviso do que fizeram com você, Vendo agora, feed agrupado por pessoa e dia,
   e Adicionar e Gerenciar no fim. Usa os dados e os botões das Novidades (feed_novidades, retorno_para_mim). */
let amCarregou = false;
function montarTelaAmigos(){
  const sec = document.querySelector('.tab-amigos'); if(!sec) return;
  let topo = document.getElementById('amTopo');
  if(!topo){
    topo = document.createElement('div'); topo.id = 'amTopo';
    document.getElementById('amigosPedidos').after(topo);
    const ger = document.createElement('div'); ger.id = 'amGerenciar'; ger.hidden = true;
    ['amAdd', 'amigosSugBox'].forEach(id=> document.getElementById(id) && ger.appendChild(document.getElementById(id)));
    const lista = document.getElementById('amigosLista'); if(lista) ger.appendChild(lista.closest('.pcard-box') || lista);
    const sil = document.getElementById('amigosSilenciados'); if(sil) ger.appendChild(sil);
    const acoes = document.createElement('div'); acoes.className = 'am-acoes';
    acoes.innerHTML = `<button type="button" class="btn btn-ghost" data-am-add><svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6"/></svg>Adicionar amigo</button><button type="button" class="btn btn-ghost" data-am-ger aria-expanded="false"><svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>Gerenciar</button>`;
    topo.before(acoes); topo.before(ger);
    sec.querySelector('h2 + p')?.remove();
  }
  renderTopoAmigos();
}
/* Um cartão por pessoa e dia. Cada capa tem o seu Quero ver, ou o status de quem já tem o título (31/12) */
const amAbertos = new Set();
function resumoGrupo(l){
  const vb = { assistindo:"começou", concluiu:"terminou", lista:"publicou" }, c = {};
  l.forEach(x=>{ const k = vb[x.tipo] ? x.tipo : "outro"; c[k] = (c[k] || 0) + 1; });
  return juntar(Object.entries(c).map(([k, n])=> k === "outro" ? plural(n, "outra novidade", "outras novidades") : `${vb[k]} ${k === "lista" ? plural(n, "lista", "listas") : plural(n, "título", "títulos")}`));
}
function capasGrupo(g){
  const vistos = new Set(), l = g.itens.filter(x=> x.tipo !== "entrou" && !vistos.has(x.tipo + x.titulo) && vistos.add(x.tipo + x.titulo));
  if(!l.length) return "";
  const tudo = amAbertos.has(g.k), vis = tudo ? l : l.slice(0, 3);
  return `<div class="am-gr">${vis.map(x=>{ const m = x.tipo === "lista" ? null : meuTitulo(tituloAtividade(x));
    return `<div class="am-gi"><div role="button" tabindex="0" class="am-po" data-nv-ficha="${x.id}" aria-label="Ver ${esc(x.titulo)}" style="${capa(x.imagem_url, x.titulo)}"></div><b>${esc(x.titulo)}</b>${m ? seloStatus(m) : x._vou ? `<span class="selo ok">${IC_OK}Quero ver</span>` : x.title_id && x.tipo !== "lista" ? `<button type="button" class="bt-mini" data-nv-vou="${x.id}" aria-label="Quero ver ${esc(x.titulo)}">${IC_MAIS}Quero ver</button>` : ""}</div>`; }).join("")}</div>
    ${l.length > 3 ? `<button type="button" class="dc-link" data-am-tudo="${esc(g.k)}">${tudo ? "Mostrar menos" : `Ver os ${l.length}`}</button>` : ""}`;
}
function renderTopoAmigos(){
  const topo = document.getElementById('amTopo'); if(!topo) return;
  const ret = typeof retornoNovo === "function" ? retornoNovo() : [];
  const feed = (typeof novFeed !== "undefined" ? novFeed : []).filter(a=> a.tipo !== "lista" || a.list_id);
  const vendo = [], vistos = new Set();
  feed.filter(a=> a.tipo === "assistindo").forEach(a=>{ if(!vistos.has(a.user_id)){ vistos.add(a.user_id); vendo.push(a); } });
  const grupos = [];
  feed.forEach(a=>{ const dia = diaLocal(new Date(a.created_at)), k = a.user_id + dia; let g = grupos.find(x=> x.k === k); if(!g){ g = { k, dia, a, itens:[] }; grupos.push(g); } g.itens.push(a); });
  const rotDia = d=>{ const hoje = diaLocal(), ont = diaLocal(new Date(Date.now() - 864e5)); return d === hoje ? "Hoje" : d === ont ? "Ontem" : "Mais antigas"; };
  let html = "";
  if(ret.length){ const r = ret[0]; html += `<button type="button" class="am-aviso" data-nv-ir-com-voce>${typeof fraseRetorno === "function" ? fraseRetorno(r) : ""}${ret.length > 1 ? ` <small>e mais ${ret.length - 1}</small>` : ""}</button>`; }
  if(vendo.length) html += `<h3 class="am-h">Vendo agora</h3><div class="am-car"><button type="button" class="am-seta e" data-am-seta="-1" aria-label="Anteriores">‹</button><button type="button" class="am-seta d" data-am-seta="1" aria-label="Próximos">›</button><div class="am-va">${vendo.slice(0, 10).map(a=> `<div role="button" tabindex="0" class="am-vi" data-nv-ficha="${a.id}" aria-label="${esc((a.nome || "").split(" ")[0])} está vendo ${esc(a.titulo)}"><i style="${capa(a.imagem_url, a.titulo)}"></i><span class="am-rosto">${fotoHTML(a, "am-ft")}</span><small>${esc((a.nome || "").split(" ")[0])}</small></div>`).join("")}</div></div>`;
  let diaAnt = "";
  grupos.slice(0, 25).forEach(g=>{
    const rd = rotDia(g.dia); if(rd !== diaAnt){ html += `${diaAnt ? "</div>" : ""}<h3 class="am-h">${rd}</h3><div class="am-feed">`; diaAnt = rd; }
    const a = g.a, n = g.itens.length;
    const acao = n === 1 ? fraseNovidade(a) : resumoGrupo(g.itens);
    html += `<div class="am-fc"><div class="am-fh"><span class="am-av">${fotoHTML(a, "am-ft")}</span><div><b>${esc((a.nome || "Alguém").split(" ")[0])}</b> <span class="am-tx">${acao}</span><small>${tempoAtras(a.created_at)}</small></div></div>
      ${capasGrupo(g)}
      ${botoesNovidade(a, true)}<div class="nv-coms am-coms" id="coms-${a.id}" hidden></div></div>`;
  });
  if(diaAnt) html += "</div>";
  if(!html && !amCarregou) html = `<div class="am-gr osso" aria-busy="true"><span class="sr-only" role="status">Carregando novidades dos amigos</span>${'<div class="am-gi"><div class="am-po"></div><b>&nbsp;</b></div>'.repeat(3)}</div>`;
  else if(!html) html = `<div class="empty-sm">Quando seus amigos começarem ou terminarem algo, aparece aqui.</div>`;
  topo.innerHTML = html;
  const va = topo.querySelector('.am-va'), car = topo.querySelector('.am-car');
  if(va && car){ const at = ()=>{ car.classList.toggle('tem-mais', va.scrollWidth > va.clientWidth + 4); car.querySelector('.e').disabled = va.scrollLeft < 4; car.querySelector('.d').disabled = va.scrollLeft + va.clientWidth >= va.scrollWidth - 4; }; va.addEventListener('scroll', at, { passive:true }); setTimeout(at, 50); }
}
document.addEventListener('click', e=>{
  const sa = e.target.closest('[data-am-seta]'); if(sa){ const va = sa.parentElement.querySelector('.am-va'); va.scrollBy({ left: Number(sa.dataset.amSeta) * va.clientWidth * .8, behavior:'smooth' }); return; }
  const tu = e.target.closest('[data-am-tudo]'); if(tu){ const k = tu.dataset.amTudo; amAbertos.has(k) ? amAbertos.delete(k) : amAbertos.add(k); renderTopoAmigos(); document.querySelector(`[data-am-tudo="${CSS.escape(k)}"]`)?.focus({ preventScroll:true }); return; }
  if(e.target.closest('[data-am-add]')){ const g = document.getElementById('amGerenciar'); g.hidden = false; const d = document.getElementById('amAdd'); if(d){ d.open = true; d.scrollIntoView({ behavior:"smooth", block:"start" }); } return; }
  const gb = e.target.closest('[data-am-ger]'); if(gb){ const g = document.getElementById('amGerenciar'); g.hidden = !g.hidden; gb.setAttribute('aria-expanded', !g.hidden); if(!g.hidden) g.scrollIntoView({ behavior:"smooth", block:"start" }); }
});
const _loadAmigosTela = loadAmigos;
loadAmigos = async function(){
  if(document.body.dataset.tab === "amigos") montarTelaAmigos();   // monta a tela atual antes da rede: a antiga não pisca mais
  await _loadAmigosTela();
  if(document.body.dataset.tab === "amigos"){
    if(typeof carregarNovidadesAmigos === "function" && !(novFeed || []).length){ try{ await carregarNovidadesAmigos(); }catch(e){} }
    amCarregou = true;
    montarTelaAmigos();
  }
};
