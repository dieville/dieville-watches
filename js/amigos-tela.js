/* The Watchlist: tela Amigos aprovada (23/12/2026)
   Pedidos no topo (já existentes), aviso do que fizeram com você, Vendo agora, feed agrupado por pessoa e dia,
   e Adicionar e Gerenciar no fim. Usa os dados e os botões das Novidades (feed_novidades, retorno_para_mim). */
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
function renderTopoAmigos(){
  const topo = document.getElementById('amTopo'); if(!topo) return;
  const ret = typeof retornoNovo === "function" ? retornoNovo() : [];
  const feed = (typeof novFeed !== "undefined" ? novFeed : []).filter(a=> a.tipo !== "lista" || a.list_id);
  const vendo = [], vistos = new Set();
  feed.filter(a=> a.tipo === "assistindo").forEach(a=>{ if(!vistos.has(a.user_id)){ vistos.add(a.user_id); vendo.push(a); } });
  const grupos = [];
  feed.forEach(a=>{ const dia = (a.created_at || "").slice(0, 10), k = a.user_id + dia; let g = grupos.find(x=> x.k === k); if(!g){ g = { k, dia, a, itens:[] }; grupos.push(g); } g.itens.push(a); });
  const rotDia = d=>{ const hoje = new Date().toISOString().slice(0, 10), ont = new Date(Date.now() - 864e5).toISOString().slice(0, 10); return d === hoje ? "Hoje" : d === ont ? "Ontem" : "Mais antigas"; };
  let html = "";
  if(ret.length){ const r = ret[0]; html += `<button type="button" class="am-aviso" data-nv-ir-com-voce>${typeof fraseRetorno === "function" ? fraseRetorno(r) : ""}${ret.length > 1 ? ` <small>e mais ${ret.length - 1}</small>` : ""}</button>`; }
  if(vendo.length) html += `<h3 class="am-h">Vendo agora</h3><div class="am-car"><button type="button" class="am-seta e" data-am-seta="-1" aria-label="Anteriores">‹</button><button type="button" class="am-seta d" data-am-seta="1" aria-label="Próximos">›</button><div class="am-va">${vendo.slice(0, 10).map(a=> `<div role="button" tabindex="0" class="am-vi" data-nv-ficha="${a.id}" aria-label="${esc((a.nome || "").split(" ")[0])} está vendo ${esc(a.titulo)}"><i style="${capa(a.imagem_url, a.titulo)}"></i><span class="am-rosto">${fotoHTML(a, "am-ft")}</span><small>${esc((a.nome || "").split(" ")[0])}</small></div>`).join("")}</div></div>`;
  let diaAnt = "";
  grupos.slice(0, 25).forEach(g=>{
    const rd = rotDia(g.dia); if(rd !== diaAnt){ html += `${diaAnt ? "</div>" : ""}<h3 class="am-h">${rd}</h3><div class="am-feed">`; diaAnt = rd; }
    const a = g.a, n = g.itens.length;
    const acao = n === 1 ? fraseNovidade(a) : `${plural(n, "novidade", "novidades")}: ${g.itens.slice(0, 2).map(x=> fraseNovidade(x)).join(" · ")}`;
    html += `<div class="am-fc"><div class="am-fh"><span class="am-av">${fotoHTML(a, "am-ft")}</span><div><b>${esc((a.nome || "Alguém").split(" ")[0])}</b> <span class="am-tx">${acao}</span><small>${tempoAtras(a.created_at)}</small></div></div>
      <div class="am-fr">${g.itens.filter(x=> x.tipo !== "entrou").slice(0, n > 4 ? 3 : 4).map(x=> `<div role="button" tabindex="0" class="am-po" data-nv-ficha="${x.id}" aria-label="Ver ${esc(x.titulo)}" style="${capa(x.imagem_url, x.titulo)}"></div>`).join("")}${n > 4 ? `<div class="am-po am-mais" aria-hidden="true">+${n - 3}</div>` : ""}</div>
      ${botoesNovidade(a)}<div class="nv-coms am-coms" id="coms-${a.id}" hidden></div></div>`;
  });
  if(diaAnt) html += "</div>";
  if(!html) html = `<div class="empty-sm">Quando seus amigos começarem ou terminarem algo, aparece aqui.</div>`;
  topo.innerHTML = html;
  const va = topo.querySelector('.am-va'), car = topo.querySelector('.am-car');
  if(va && car){ const at = ()=>{ car.classList.toggle('tem-mais', va.scrollWidth > va.clientWidth + 4); car.querySelector('.e').disabled = va.scrollLeft < 4; car.querySelector('.d').disabled = va.scrollLeft + va.clientWidth >= va.scrollWidth - 4; }; va.addEventListener('scroll', at, { passive:true }); setTimeout(at, 50); }
}
document.addEventListener('click', e=>{
  const sa = e.target.closest('[data-am-seta]'); if(sa){ const va = sa.parentElement.querySelector('.am-va'); va.scrollBy({ left: Number(sa.dataset.amSeta) * va.clientWidth * .8, behavior:'smooth' }); return; }
  if(e.target.closest('[data-am-add]')){ const g = document.getElementById('amGerenciar'); g.hidden = false; const d = document.getElementById('amAdd'); if(d){ d.open = true; d.scrollIntoView({ behavior:"smooth", block:"start" }); } return; }
  const gb = e.target.closest('[data-am-ger]'); if(gb){ const g = document.getElementById('amGerenciar'); g.hidden = !g.hidden; gb.setAttribute('aria-expanded', !g.hidden); if(!g.hidden) g.scrollIntoView({ behavior:"smooth", block:"start" }); }
});
const _loadAmigosTela = loadAmigos;
loadAmigos = async function(){
  await _loadAmigosTela();
  if(document.body.dataset.tab === "amigos"){
    if(typeof carregarNovidadesAmigos === "function" && !(novFeed || []).length){ try{ await carregarNovidadesAmigos(); }catch(e){} }
    montarTelaAmigos();
  }
};
