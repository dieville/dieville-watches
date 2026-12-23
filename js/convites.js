/* The Watchlist: convites revisados (23/12/2026, aprovado)
   Novo convite em folha, mensagens novas (descrevem o app de hoje), convites agrupados em Aguardando, Aceitos e Encerrados,
   com Gerar de novo e Apagar nos encerrados. */
const CV_ICO = { cp:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', wa:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>', sh:'<path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/>', lixo:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', mais:'<path d="M12 5v14M5 12h14"/>' };
const cvIc = k=> `<svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true">${CV_ICO[k]}</svg>`;
const APP_EM_UMA = "Toda noite ele pergunta como você está e quanto tempo tem, e sugere o que ver da sua lista. Também avisa quando sai episódio novo e mostra o que os amigos estão assistindo, com comentário por episódio e sem spoiler.";
const FECHO_V2 = "\n\nÉ uma versão inicial. Viu algo errado ou teve uma ideia? Toque no balão no topo da tela Hoje.";
textoConvite = function(url, nome){
  const dono = !perfisAtivos || profile?.papel === "dono";
  const oi = nome ? `Oi, ${nome.split(" ")[0]}!` : "Oi!";
  const lista = temListaNoLink(url) ? "\nJá deixei uma lista separada para você começar." : "";
  if(dono) return `${oi} Criei um app chamado The Watchlist e queria você entre as primeiras pessoas a usar.\n\n${APP_EM_UMA}\n\nSeu convite: ${url}\nEntre com o Google. O link é só seu e vale 7 dias.${lista}${FECHO_V2}`;
  return `${oi} Estou usando o The Watchlist para escolher o que assistir e acompanhar séries. Queria te mostrar.\n\nToda noite ele sugere o que ver da sua lista pelo seu cansaço e pelo tempo que você tem, e avisa quando sai episódio novo.\n\nSeu convite: ${url}\nEntre com o Google e peça acesso. Quem libera é o Dieville, que criou o app. O link vale 7 dias.${lista}`;
};
textoConviteGrupo = function(url, liberar, expira){
  const ate = expira ? `\nVale até ${new Date(expira).toLocaleDateString("pt-BR", { day:"numeric", month:"long" })}.` : "";
  return `Oi, pessoal! Criei um app chamado The Watchlist e queria vocês entre os primeiros a usar.\n\nToda noite ele pergunta como você está e quanto tempo tem, e sugere o que ver da sua lista. Também avisa quando sai episódio novo e mostra o que os amigos estão assistindo.\n\nLink do grupo: ${url}\n`
    + (liberar ? "Entrem com o Google, o acesso já fica liberado." : "Entrem com o Google e peçam acesso. Eu libero por lá.") + ate
    + (temListaNoLink(url) ? "\nJá deixei uma lista separada para vocês começarem." : "") + FECHO_V2.replace("Viu algo errado ou teve uma ideia?", "Viu algo errado?");
};
mostrarMensagemConvite = function(box, url, textoFn){
  box.innerHTML = `<div class="cv-msg-hd"><b>Mensagem</b><small>dá para editar</small></div><label class="sr-only" for="invMsg">Mensagem do convite</label><textarea id="invMsg" rows="10" class="inv-msg"></textarea>
    <div class="inv-acts"><button type="button" class="btn btn-primary" id="invMsgCopy">${cvIc("cp")}Copiar</button><button type="button" class="btn btn-ghost" id="invMsgWa">${cvIc("wa")}WhatsApp</button>${navigator.share ? `<button type="button" class="btn btn-ghost" id="invMsgSh">${cvIc("sh")}Compartilhar</button>` : ""}</div>`;
  const ta = box.querySelector('#invMsg'); ta.value = (textoFn || textoConvite)(url);
  box.querySelector('#invMsgCopy').onclick = ()=> copiarMensagem(ta.value);
  box.querySelector('#invMsgWa').onclick = ()=> abrirWhatsApp(ta.value);
  box.querySelector('#invMsgSh')?.addEventListener('click', ()=> navigator.share({ text: ta.value }).catch(()=>{}));
};
function estadoConvite(c){
  const dias = Math.ceil((new Date(c.expira_em) - Date.now()) / 864e5);
  if(c.grupo){ const cheio = c.limite && (c.usos || 0) >= c.limite; return (!c.cancelado && dias > 0 && !cheio) ? "ativo" : "fim"; }
  if(c.usado_por) return "aceito";
  return (!c.cancelado && dias > 0) ? "ativo" : "fim";
}
renderConvites = function(){
  const nomesListas = {}; lists.forEach(l=> nomesListas[l.id] = l.nome);
  const sel = document.getElementById('invList');
  sel.innerHTML = `<option value="">Sem lista</option>` + lists.filter(l=> l.publica).map(l=> `<option value="${l.id}">${esc(l.nome)}</option>`).join("");
  document.getElementById('invGrupos').innerHTML = "";
  const vence = c=>{ const d = Math.ceil((new Date(c.expira_em) - Date.now()) / 864e5); return d > 0 ? `vence em ${plural(d, "dia", "dias")}` : ""; };
  const card = c=>{
    const est = estadoConvite(c), r = gruposResumo.find(x=> x.id === c.id) || { pediram:0, aprovados:0, esperando:0 };
    const lib = !!c.liberar_na_hora;
    const tag = est === "aceito" ? `<span class="pill-s ps-ok">ACEITO</span>` : est === "fim" ? `<span class="pill-s ps-off">${c.cancelado ? "CANCELADO" : (c.grupo && c.limite && (c.usos || 0) >= c.limite) ? "LIMITE ATINGIDO" : "EXPIRADO"}</span>`
      : c.grupo ? (lib ? `<span class="pill-s ps-ok">LIBERA NA HORA</span>` : `<span class="pill-s ps-wait">APROVO UM A UM</span>`) : `<span class="pill-s ps-wait">AGUARDANDO</span>`;
    const meta = c.grupo ? `link de grupo · ${lib ? `${c.usos || 0} de ${c.limite} entraram` : `${r.pediram} pediram · ${r.aprovados} aprovados`}${est === "ativo" ? ` · ${vence(c)}` : ""}`
      : `para uma pessoa${c.lista_id ? ` · lista ${esc(nomesListas[c.lista_id] || "de outra pessoa")}` : ""}${est === "aceito" ? ` · aceito em ${dataCurta(c.usado_em)}` : est === "ativo" ? ` · ${vence(c)}` : ` · criado em ${dataCurta(c.criado_em)}`}`;
    let acts = "";
    if(est === "ativo") acts = c.grupo
      ? `<button class="btn btn-ghost" data-gcopy="${c.id}">${cvIc("cp")}Copiar</button><button class="btn btn-ghost" data-gwa="${c.id}">${cvIc("wa")}WhatsApp</button>${r.esperando ? `<button class="btn btn-ghost" data-aprovar-grupo="${c.id}">Aprovar ${r.esperando}</button>` : ""}${lib ? `<button class="btn btn-ghost" data-gmanual="${c.id}">Aprovar um a um</button>` : ""}<button class="btn btn-ghost btn-perigo" data-gcancel="${c.id}">Desativar</button>`
      : `<button class="btn btn-ghost" data-copy="${c.id}">${cvIc("cp")}Copiar</button><button class="btn btn-ghost" data-wa="${c.id}">${cvIc("wa")}WhatsApp</button><button class="btn btn-ghost btn-perigo" data-cancel="${c.id}">Cancelar</button>`;
    if(est === "fim") acts = `<button class="btn btn-ghost" data-regerar="${c.id}">Gerar de novo</button><button class="btn btn-ghost btn-perigo" data-apagar="${c.id}">${cvIc("lixo")}Apagar</button>`;
    return `<div class="pcard cv-c ${est === "fim" ? "cv-fim" : ""}"><b>${esc(c.nome)}</b>${tag}<div class="meta2">${meta}</div>${acts ? `<div class="acts">${acts}</div>` : ""}</div>`;
  };
  const ord = (a, b)=> new Date(b.criado_em) - new Date(a.criado_em);
  const at = convites.filter(c=> estadoConvite(c) === "ativo").sort(ord), ac = convites.filter(c=> estadoConvite(c) === "aceito").sort(ord), fim = convites.filter(c=> estadoConvite(c) === "fim").sort(ord);
  document.getElementById('invList2').innerHTML =
    `<div class="usr-sec"><h3>Aguardando</h3><span>${at.length}</span></div>${at.length ? at.map(card).join("") : `<div class="empty-sm">Nenhum convite esperando resposta.</div>`}`
    + (ac.length ? `<details class="usr-det"><summary class="usr-sec"><h3>Aceitos</h3><span>${ac.length} ›</span></summary>${ac.map(card).join("")}</details>` : "")
    + (fim.length ? `<details class="usr-det"><summary class="usr-sec"><h3>Encerrados</h3><span>${fim.length} ›</span></summary>${fim.map(card).join("")}</details>` : "");
};
/* folha do Novo convite: o formulário existente é levado para a caixa e volta ao fechar */
function abrirNovoConvite(preNome){
  const form = document.querySelector('.invite-form'), casa = document.getElementById('cvCasa');
  document.getElementById('invResult').innerHTML = "";
  abrirDialogo({ titulo:"Novo convite", corpo:"", classe:"cv-dlg", foco:"#invName",
    aoAbrir: corpo=>{ form.hidden = false; corpo.appendChild(form); if(preNome) document.getElementById('invName').value = preNome; atualizarNotaPessoa(); },
    aoFechar: ()=>{ form.hidden = true; casa.after(form); } });
}
function atualizarNotaPessoa(){
  let n = document.getElementById('invNotaPessoa');
  if(!n){ n = document.createElement('p'); n.id = 'invNotaPessoa'; n.className = 'muted inv-nota'; document.getElementById('invGrupoCampos').before(n); }
  n.textContent = "O link vale 7 dias e só uma pessoa entra. Quem entrar já tem acesso.";
  n.hidden = modoConvite === "grupo";
}
(function montarConvites(){
  const pane = document.querySelector('[data-pane="convites"]'), form = document.querySelector('.invite-form'); if(!pane || !form) return;
  const casa = document.createElement('div'); casa.id = 'cvCasa'; form.before(casa); form.hidden = true;
  casa.insertAdjacentHTML('beforebegin', `<button type="button" class="btn btn-primary cv-novo" id="btnNovoConvite">${cvIc("mais")}Novo convite</button>`);
  document.getElementById('btnNovoConvite').onclick = ()=> abrirNovoConvite();
  const modo = document.querySelector('.inv-modo [data-modo="grupo"]'); if(modo) modo.textContent = "Link de grupo";
  document.querySelector('.inv-modo').addEventListener('click', ()=> setTimeout(atualizarNotaPessoa, 0));
  document.getElementById('invNameLab').textContent = "Para quem";
  const ll = document.querySelector('label[for="invList"]'); if(ll) ll.textContent = "Levar uma lista junto (opcional)";
})();
document.getElementById('invList2').addEventListener('click', async e=>{
  const t = e.target;
  const ag = t.closest('[data-aprovar-grupo]'); if(ag) return aprovarGrupo(ag.dataset.aprovarGrupo);
  const gc = t.closest('[data-gcopy]'); if(gc){ const c = convites.find(x=> x.id === gc.dataset.gcopy); return copiarMensagem(textoConviteGrupo(linkConvite(c), c.liberar_na_hora, c.expira_em)); }
  const gw = t.closest('[data-gwa]'); if(gw){ const c = convites.find(x=> x.id === gw.dataset.gwa); return abrirWhatsApp(textoConviteGrupo(linkConvite(c), c.liberar_na_hora, c.expira_em)); }
  const gm = t.closest('[data-gmanual]'); if(gm) return voltarAprovarUmaAUma(gm.dataset.gmanual);
  const gx = t.closest('[data-gcancel]'); if(gx) return cancelarConvite(gx.dataset.gcancel, true);
  const rg = t.closest('[data-regerar]'); if(rg){ const c = convites.find(x=> x.id === rg.dataset.regerar); if(!c) return;
    if(c.grupo){ document.querySelector('.inv-modo [data-modo="grupo"]').click(); } else { document.querySelector('.inv-modo [data-modo="pessoa"]').click(); }
    const l = document.getElementById('invList'); if(l) l.value = c.lista_id || ""; return abrirNovoConvite(c.nome); }
  const ap = t.closest('[data-apagar]'); if(ap){
    if(!(await confirmar({ titulo:"Apagar este convite?", texto:"Ele sai da lista. O link já não funcionava.", botao:"Apagar", perigo:true }))) return;
    const { error } = await sb.from('invites').delete().eq('id', ap.dataset.apagar);
    if(error){ showToast("Não consegui apagar o convite"); return; } showToast("Convite apagado"); loadPeople(); }
});
