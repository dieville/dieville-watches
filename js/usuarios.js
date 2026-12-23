/* The Watchlist: aba Usuários (só o dono). Usuários, Convites e Feedback. */

let usuarios = [], convites = [], filtroUsr = "todos", menuAberto = null;
let gruposResumo = [], origemConvite = {};   // links de grupo (contadores) e de qual convite veio cada pessoa
const DIAS_PEDIDO = 15;
const nomeDe = id => usuarios.find(p=> p.id === id)?.nome || "alguém";

function atividadeDe(u){
  if(!u.visto_em) return { cls:"d-old", txt:"Ainda não usou o app" };
  const min = (Date.now() - new Date(u.visto_em).getTime()) / 60000;
  if(min <= 5) return { cls:"d-now", txt:"Usando agora" };
  if(min <= 30 * 24 * 60) return { cls:"d-ok", txt:`Último uso ${tempoAtras(u.visto_em)}` };
  return { cls:"d-old", txt:`Sem uso há ${Math.floor(min / 1440)} dias` };
}

/* pedido que veio de link de grupo e ficou sem resposta por mais de 15 dias */
function pedidoExpirado(u){
  return !!(origemConvite[u.id] && u.status === "pendente" && u.pedido_em && Date.now() - new Date(u.pedido_em).getTime() > DIAS_PEDIDO * 864e5);
}
function grupoDe(u){
  if(u.papel === "dono") return "plataforma";
  if(u.status === "pendente") return (u.ignorado || pedidoExpirado(u)) ? "outros" : "espera";
  if(u.status === "aprovado") return "plataforma";
  return "outros"; // bloqueados, recusados, ignorados e pedidos expirados
}

async function loadPeople(){
  const [{ data: us, error }, { data: cs }, rs, ps] = await Promise.all([
    sb.rpc('owner_users'),
    sb.from('invites').select('*').order('criado_em', { ascending:false }),
    sb.rpc('convites_grupo_resumo'),
    sb.rpc('pedidos_por_convite')
  ]);
  if(error){ console.error(error); showToast("Não consegui carregar os usuários"); return; }
  usuarios = us || []; convites = cs || [];
  gruposResumo = rs.error ? [] : (rs.data || []);
  origemConvite = {}; (ps.error ? [] : (ps.data || [])).forEach(x=>{ if(x.grupo) origemConvite[x.user_id] = { id:x.convite_id, nome:x.convite_nome }; });
  renderUsuarios(); renderConvites(); atualizarBadgesUsuarios();
  if(typeof loadFeedbackDono === "function") loadFeedbackDono();
}

function atualizarBadgesUsuarios(){
  const espera = usuarios.filter(u=> grupoDe(u) === "espera").length;
  const fb = typeof feedbackNovos === "function" ? feedbackNovos() : 0;
  const b = document.getElementById('pendBadge');
  b.textContent = espera + fb; b.style.display = (espera + fb) ? "" : "none";
  const f = document.getElementById('fbBadge');
  f.textContent = fb; f.style.display = fb ? "" : "none";
}

function linhaUsuario(u){
  const ativ = atividadeDe(u);
  const origem = u.origem_lista
    ? `<div class="from">Chegou pela lista <b>${esc(u.origem_lista_nome || "removida")}</b>${u.origem_por && u.origem_por !== currentUser.id ? ` · ${u.convidado_por === u.origem_por ? "convidado" : "repassada"} por <b>${esc(u.origem_por_nome || "alguém")}</b>` : ""}</div>`
    : (u.convidado_por && u.convidado_por !== currentUser.id && u.status === "pendente" ? `<div class="from">Convidado por <b>${esc(u.convidado_por_nome || "alguém")}</b></div>` : "");
  const como = u.papel === "dono" ? "" : u.convidado_por ? (u.convidado_por === currentUser.id ? "convidado por você" : `convidado por ${esc(u.convidado_por_nome || "alguém")}`) : (u.origem_lista && u.status === "aprovado" ? `pela lista ${esc(u.origem_lista_nome || "removida")}` : "");
  const viaGrupo = origemConvite[u.id];
  const origemGrupo = viaGrupo && u.status === "pendente" ? `<div class="from">Veio pelo link <b>${esc(viaGrupo.nome)}</b></div>` : "";
  let selo = "", meta = "", acoes = "";
  if(u.papel === "dono"){
    selo = `<span class="st st-own">DONO</span>`;
    meta = `<span class="seen"><span class="dot ${ativ.cls}"></span>${ativ.txt}</span> · ${plural(u.titulos, "título", "títulos")} · desde ${dataCurta(u.created_at)}`;
  }else if(u.status === "pendente"){
    selo = pedidoExpirado(u) ? `<span class="st st-off">PEDIDO EXPIRADO</span>` : u.pedido_em ? `<span class="st st-wait">PEDIU ACESSO</span>` : `<span class="st st-ghost">ENTROU, NÃO PEDIU</span>`;
    meta = `${esc(u.email)} · ${u.pedido_em ? `pediu ${tempoAtras(u.pedido_em)}` : `entrou ${tempoAtras(u.created_at)} e não enviou o pedido`}${u.ignorado ? " · ignorado" : ""}`;
    acoes = `<button class="btn ${pedidoExpirado(u) ? "btn-ghost" : "btn-ok"}" data-dec="aprovar" data-u="${u.id}">${pedidoExpirado(u) ? "Aprovar mesmo assim" : "Aprovar"}</button>` + (u.pedido_em
      ? `<button class="btn btn-no" data-dec="recusar" data-u="${u.id}">Recusar</button>`
      : (u.ignorado ? "" : `<button class="btn btn-ghost" data-dec="ignorar" data-u="${u.id}">Ignorar</button>`));
  }else if(u.status === "aprovado"){
    selo = u.teste ? `<span class="st st-test">TESTE</span>` : `<span class="st st-ok">ATIVO</span>`;
    meta = `<span class="seen"><span class="dot ${ativ.cls}"></span>${ativ.txt}</span> · ${plural(u.titulos, "título", "títulos")} · desde ${dataCurta(u.aprovado_em || u.created_at)}${como ? " · " + como : ""}`;
    acoes = `<button class="more-btn" data-menu="${u.id}" aria-haspopup="menu" aria-expanded="false" aria-label="Ações para ${esc(u.nome || u.email)}">⋯</button>`;
  }else if(u.status === "bloqueado"){
    selo = `<span class="st st-off">BLOQUEADO</span>`;
    meta = `${esc(u.email)} · dados guardados`;
    acoes = `<button class="btn btn-ghost" data-dec="desbloquear" data-u="${u.id}">Desbloquear</button><button class="btn btn-ghost btn-perigo" data-excluir="${u.id}">Excluir</button>`;
  }else{
    selo = `<span class="st st-no">RECUSADO</span>`;
    meta = `${esc(u.email)} · pediu em ${dataCurta(u.pedido_em || u.created_at)}`;
    acoes = `<button class="btn btn-ghost" data-dec="aprovar" data-u="${u.id}">Aprovar mesmo assim</button><button class="btn btn-ghost btn-perigo" data-excluir="${u.id}">Excluir</button>`;
  }
  return `<div class="urow" data-row="${u.id}" ${u.status === "bloqueado" ? 'style="opacity:.8"' : ""}>
    ${fotoHTML(u)}
    <div><span class="uname">${esc(u.nome || u.email)}</span>${selo}
      <div class="umeta">${meta}</div>${u.status === "pendente" ? origemGrupo + origem + (u.mensagem ? `<div class="umsg">"${esc(u.mensagem)}"</div>` : "") : ""}</div>
    <div class="acts">${acoes}</div>
  </div>`;
}

function renderUsuarios(){
  const cont = {
    todos: usuarios.length,
    pedidos: usuarios.filter(u=> u.status === "pendente").length,
    ativos: usuarios.filter(u=> u.status === "aprovado").length,
    bloqueados: usuarios.filter(u=> u.status === "bloqueado").length,
    recusados: usuarios.filter(u=> u.status === "recusado").length
  };
  const nomes = { todos:"Todos", pedidos:"Pedidos", ativos:"Ativos", bloqueados:"Bloqueados", recusados:"Recusados" };
  document.getElementById('usrFilters').innerHTML = Object.keys(nomes).map(k=>
    `<button type="button" class="${filtroUsr === k ? "on" : ""}" data-f="${k}" aria-pressed="${filtroUsr === k}">${nomes[k]}<small>${cont[k]}</small></button>`).join("");

  const naPlataforma = usuarios.filter(u=> u.status === "aprovado").length;
  const usaram = usuarios.filter(u=> u.status === "aprovado" && u.visto_em && Date.now() - new Date(u.visto_em) < 30 * 864e5).length;
  document.getElementById('usrResumo').textContent = `Você decide quem entra. ${plural(naPlataforma, "pessoa", "pessoas")} na plataforma, ${usaram} ${usaram === 1 ? "usou" : "usaram"} nos últimos 30 dias.`;

  const porAtividade = (a,b)=> (a.papel === "dono" ? -1 : 0) - (b.papel === "dono" ? -1 : 0) || (new Date(b.visto_em || 0) - new Date(a.visto_em || 0));
  const filtrados = usuarios.filter(u=> filtroUsr === "todos" ? true
    : filtroUsr === "pedidos" ? u.status === "pendente"
    : filtroUsr === "ativos" ? u.status === "aprovado"
    : filtroUsr === "bloqueados" ? u.status === "bloqueado" : u.status === "recusado");
  const secoes = filtroUsr === "todos"
    ? [["Esperando você", filtrados.filter(u=> grupoDe(u) === "espera").sort((a,b)=> new Date(b.pedido_em || b.created_at) - new Date(a.pedido_em || a.created_at))],
       ["Com acesso", filtrados.filter(u=> grupoDe(u) === "plataforma").sort(porAtividade)],
       ["Bloqueados e recusados", filtrados.filter(u=> grupoDe(u) === "outros")]]
    : [[null, filtrados.sort(porAtividade)]];
  const html = secoes.filter(([t, l])=> l.length || t === "Esperando você").map(([t, l])=> t === "Bloqueados e recusados"
    ? `<details class="usr-det"><summary class="usr-sec"><h3>${t}</h3><span>${l.length} ›</span></summary><div>${l.map(linhaUsuario).join("")}</div></details>` :
    (t ? `<div class="usr-sec"><h3>${t}</h3><span>${l.length}</span></div>` : "") +
    (t === "Esperando você" ? barrasGrupo() : "") +
    (l.length ? `<div>${l.map(linhaUsuario).join("")}</div>` : `<div class="empty-sm">${t === "Esperando você" ? "Ninguém esperando por você agora." : "Ninguém aqui."}</div>`)
  ).join("");
  document.getElementById('usrList').innerHTML = html || `<div class="empty-sm">Ninguém aqui.</div>`;
}

/* "Aprovar os N do grupo": um por link de grupo com pedidos ativos */
function pendentesDoGrupo(id){
  return usuarios.filter(u=> u.status === "pendente" && !u.ignorado && u.pedido_em && !pedidoExpirado(u) && origemConvite[u.id]?.id === id);
}
function barrasGrupo(){
  return gruposResumo.map(g=>{
    const n = pendentesDoGrupo(g.id).length;
    return n ? `<div class="grp-bar"><span><b>${esc(g.nome)}</b> · ${plural(n, "pedido esperando", "pedidos esperando")}</span><button class="btn btn-ghost" data-aprovar-grupo="${g.id}">Aprovar os ${n}</button></div>` : "";
  }).join("");
}
async function aprovarGrupo(id){
  const g = gruposResumo.find(x=> x.id === id), lista = pendentesDoGrupo(id);
  if(!g || !lista.length) return;
  const nomes = lista.slice(0, 8).map(u=> esc(u.nome || u.email)).join(", ") + (lista.length > 8 ? ` e mais ${lista.length - 8}` : "");
  if(!(await confirmar({ titulo:`Aprovar ${plural(lista.length, "pessoa", "pessoas")} do ${g.nome}?`, texto:`${nomes}. Elas passam a usar o app e viram suas amigas.`, botao:`Aprovar ${lista.length}` }))) return;
  const { data, error } = await sb.rpc('aprovar_grupo', { p_convite: id });
  if(error || !data?.ok){ showToast("Não consegui aprovar o grupo: " + (error?.message || "tente de novo")); return; }
  showToast(`${plural(data.aprovados, "pessoa aprovada", "pessoas aprovadas")}`);
  loadPeople();
}
function fecharMenuUsuario(){
  if(!menuAberto) return;
  menuAberto.remove(); menuAberto = null;
  document.querySelectorAll('.more-btn[aria-expanded="true"]').forEach(b=> b.setAttribute('aria-expanded', 'false'));
}
document.addEventListener('click', e=>{ if(menuAberto && !e.target.closest('.umenu') && !e.target.closest('.more-btn')) fecharMenuUsuario(); });
document.addEventListener('keydown', e=>{ if(e.key === 'Escape') fecharMenuUsuario(); });

document.getElementById('usrFilters').addEventListener('click', e=>{
  const b = e.target.closest('button[data-f]'); if(!b) return;
  filtroUsr = b.dataset.f; renderUsuarios();
});

document.getElementById('usrList').addEventListener('click', async e=>{
  const ag = e.target.closest('[data-aprovar-grupo]');
  if(ag) return aprovarGrupo(ag.dataset.aprovarGrupo);
  const mb = e.target.closest('.more-btn');
  if(mb){
    const aberto = mb.getAttribute('aria-expanded') === "true";
    fecharMenuUsuario();
    if(aberto) return;
    const u = usuarios.find(x=> x.id === mb.dataset.menu); if(!u) return;
    mb.setAttribute('aria-expanded', 'true');
    const m = document.createElement('div');
    m.className = "umenu"; m.setAttribute('role', 'menu');
    m.innerHTML = (u.listas_publicas ? `<button role="menuitem" data-listas="${u.id}">Ver listas públicas (${u.listas_publicas})</button>` : "")
      + `<button role="menuitem" data-teste="${u.id}">${u.teste ? "Desmarcar conta de teste" : "Marcar como conta de teste"}</button>`
      + `<button role="menuitem" data-dec="bloquear" data-u="${u.id}">Bloquear acesso</button>`
      + `<button role="menuitem" class="danger" data-excluir="${u.id}"><svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>Excluir conta e dados</button>`;
    mb.closest('.urow').appendChild(m);
    menuAberto = m;
    m.querySelector('button').focus();
    return;
  }
  const vl = e.target.closest('[data-listas]');
  if(vl){
    fecharMenuUsuario();
    const row = document.querySelector(`.urow[data-row="${vl.dataset.listas}"]`);
    row.querySelector('.ulistas')?.remove();
    const { data } = await sbPublico.from('lists').select('id,nome,show_ids').eq('user_id', vl.dataset.listas).eq('publica', true).order('created_at');
    const box = document.createElement('div');
    box.className = "ulistas";
    box.innerHTML = (data || []).map(l=> `<a href="${location.pathname}?lista=${l.id}" target="_blank" rel="noopener">${esc(l.nome)}</a><span class="umeta" style="margin:0">${plural((l.show_ids||[]).length, "título", "títulos")}</span>`).join("") || `<span class="umeta">Nenhuma lista pública.</span>`;
    row.appendChild(box);
    return;
  }
  const tb = e.target.closest('[data-teste]');
  if(tb){ fecharMenuUsuario(); const u = usuarios.find(x=> x.id === tb.dataset.teste); const { error } = await sb.rpc('marcar_teste', { p_user: tb.dataset.teste, p_on: !u?.teste });
    if(error){ showToast("Não consegui marcar"); return; } showToast(u?.teste ? "Desmarcada como conta de teste" : "Marcada como conta de teste"); loadPeople(); return; }
  const ex = e.target.closest('[data-excluir]');
  if(ex){ fecharMenuUsuario(); const u = usuarios.find(x=> x.id === ex.dataset.excluir); if(u) excluirConta(u); return; }
  const dec = e.target.closest('[data-dec]');
  if(!dec) return;
  fecharMenuUsuario();
  const acao = dec.dataset.dec;
  const u = usuarios.find(x=> x.id === dec.dataset.u);
  const quem = u?.nome || u?.email || "esta pessoa";
  if(acao === "recusar" && !(await confirmar({ titulo:`Recusar o pedido de ${quem}?`, texto:"Dá para aprovar depois, no filtro Recusados.", botao:"Recusar", perigo:true }))) return;
  if(acao === "bloquear" && !(await confirmar({ titulo:`Bloquear o acesso de ${quem}?`, texto:`Os dados ficam guardados e dá para desbloquear depois.`, botao:"Bloquear", perigo:true }))) return;
  dec.disabled = true;
  const { data, error } = await sb.rpc('decide_member', { p_user: dec.dataset.u, p_acao: acao });
  if(error || !data?.ok){ showToast("Não consegui concluir: " + (error?.message || "tente de novo")); dec.disabled = false; return; }
  showToast({ aprovar: data.importados ? `Aprovado, com ${plural(data.importados, "título", "títulos")} da lista` : "Aprovado",
              recusar:"Pedido recusado", bloquear:"Acesso bloqueado", desbloquear:"Acesso liberado", ignorar:"Ignorado. Continua em Todos." }[acao]);
  loadPeople();
});

/* ---------- Convites (dono) ---------- */
function linkConvite(c){ return `${location.origin}${location.pathname}?${c.lista_id ? `lista=${c.lista_id}&` : ""}convite=${c.codigo}`; }
async function copiarOuCompartilhar(url, titulo){
  if(navigator.share){ try{ await navigator.share({ title: titulo, url }); return; }catch(e){ if(e.name === 'AbortError') return; } }
  try{ await navigator.clipboard.writeText(url); showToast("Link do convite copiado"); }catch(e){ prompt("Copie o link do convite:", url); }
}
/* mensagens de convite (revisadas com UX copy em 08/11/2026): sem gênero, dizem como entrar e citam a lista quando o link leva uma */
const ITENS_CONVITE = "\n• guarda séries, filmes e animes num lugar só\n• diz como está a energia do dia e vê só o que combina\n• toca em Escolhe pra mim e recebe 3 sugestões\n• vê o que os amigos estão assistindo e comenta sem spoiler";
const FECHO_CONVITE = "\n\nÉ uma versão inicial. Achou um erro ou teve uma ideia? Toque no botão de feedback, no topo da tela Hoje.";
const temListaNoLink = url => /[?&]lista=/.test(url);
function textoConvite(url){
  const dono = !perfisAtivos || profile?.papel === "dono";
  const lista = temListaNoLink(url) ? "\nJá deixei uma lista separada para você começar." : "";
  if(dono) return "Oi! Criei um app chamado The Watchlist e queria que você estivesse entre as primeiras pessoas a usar.\n\nNos fins de semana eu perdia mais tempo escolhendo o que ver do que vendo. Com ele você:" + ITENS_CONVITE
    + "\n\nSeu convite: " + url + "\nÉ só entrar com o Google, o acesso já fica liberado. O link é só seu e vale por 7 dias." + lista + FECHO_CONVITE;
  return "Oi! Estou usando o The Watchlist para guardar o que quero assistir e queria te mostrar.\n\nCom ele você:" + ITENS_CONVITE
    + "\n\nSeu convite: " + url + "\nEntre com o Google e peça acesso. O Dieville, que criou o app, libera por lá. O link é só seu e vale por 7 dias." + lista;
}
function textoConviteGrupo(url, liberar){
  return "Oi, pessoal! Criei um app chamado The Watchlist e queria que vocês estivessem entre os primeiros a usar.\n\nA ideia é perder menos tempo escolhendo o que assistir. Com ele vocês:\n• guardam séries, filmes e animes num lugar só\n• dizem como está a energia do dia e veem só o que combina\n• veem o que os amigos estão assistindo e comentam sem spoiler\n\nPara entrar: " + url + "\n"
    + (liberar ? "É só entrar com o Google, o acesso já fica liberado." : "Entre com o Google e peça acesso. Eu libero por lá e vocês já podem usar.")
    + (temListaNoLink(url) ? "\nJá deixei uma lista separada para vocês começarem." : "") + FECHO_CONVITE;
}
async function copiarMensagem(texto){
  try{ await navigator.clipboard.writeText(texto); showToast("Mensagem copiada"); }catch(e){ prompt("Copie a mensagem:", texto); }
  if(typeof medir === 'function') medir('convite_enviado');
}
function abrirWhatsApp(texto){
  window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank", "noopener");
  if(typeof medir === 'function') medir('convite_enviado');
}
/* bloco com mensagem editável + Copiar + WhatsApp (dentro de um container) */
function mostrarMensagemConvite(box, url, textoFn){
  box.innerHTML = `<label class="lab" for="invMsg">Mensagem (você pode editar antes de enviar)</label><textarea id="invMsg" rows="9" class="inv-msg"></textarea><div class="inv-acts"><button type="button" class="btn btn-primary" id="invMsgCopy">📋 Copiar mensagem</button><button type="button" class="btn btn-ghost" id="invMsgWa">Enviar no WhatsApp</button></div>`;
  const ta = box.querySelector('#invMsg'); ta.value = (textoFn || textoConvite)(url);
  box.querySelector('#invMsgCopy').onclick = ()=> copiarMensagem(ta.value);
  box.querySelector('#invMsgWa').onclick = ()=> abrirWhatsApp(ta.value);
}
function gruposHTML(){
  const gs = convites.filter(c=> c.grupo);
  if(!gs.length) return "";
  return `<div class="usr-sec"><h3>Links de grupo</h3><span>${gs.length}</span></div>` + gs.map(c=>{
    const r = gruposResumo.find(x=> x.id === c.id) || { pediram:0, aprovados:0, esperando:0, usos:c.usos || 0 };
    const dias = Math.ceil((new Date(c.expira_em) - Date.now()) / 864e5);
    const cheio = c.limite && (c.usos || 0) >= c.limite;
    const ativo = !c.cancelado && dias > 0 && !cheio;
    const lib = !!c.liberar_na_hora;
    const st = c.cancelado ? `<span class="pill-s ps-off">DESATIVADO</span>` : dias <= 0 ? `<span class="pill-s ps-off">EXPIRADO</span>` : cheio ? `<span class="pill-s ps-off">LIMITE ATINGIDO</span>` : lib ? `<span class="pill-s ps-ok">LIBERA NA HORA</span>` : `<span class="pill-s ps-wait">APROVA UMA A UMA</span>`;
    const cont = lib ? `${c.usos || 0} de ${c.limite} entraram${r.esperando ? ` · ${r.esperando} esperando` : ""}` : `${r.pediram} pediram · ${r.aprovados} aprovados · ${r.esperando} esperando${c.limite ? ` · limite ${c.limite}` : ""}`;
    const quando = c.cancelado ? "" : dias > 0 ? ` · expira em ${plural(dias, "dia", "dias")}` : "";
    return `<div class="pcard"><b>${esc(c.nome)}</b>${st}<div class="meta2">${cont}${quando}</div>${ativo ? `<div class="acts"><button class="btn btn-ghost" data-gcopy="${c.id}">📋 Copiar mensagem</button><button class="btn btn-ghost" data-gwa="${c.id}">WhatsApp</button>${lib ? `<button class="btn btn-ghost" data-gmanual="${c.id}">Voltar a aprovar uma a uma</button>` : ""}<button class="btn btn-no" data-cancel="${c.id}">Desativar link</button></div>` : ""}${r.esperando ? `<div class="acts"><button class="btn btn-ghost" data-aprovar-grupo="${c.id}">Aprovar os ${r.esperando}</button></div>` : ""}</div>`;
  }).join("");
}
function renderConvites(){
  const nomesListas = {};
  lists.forEach(l=> nomesListas[l.id] = l.nome);
  const sel = document.getElementById('invList');
  sel.innerHTML = `<option value="">Sem lista, só o acesso</option>` + lists.filter(l=> l.publica).map(l=> `<option value="${l.id}">${esc(l.nome)}</option>`).join("");
  document.getElementById('invGrupos').innerHTML = gruposHTML();
  const individuais = convites.filter(c=> !c.grupo);
  document.getElementById('invList2').innerHTML = individuais.length ? individuais.map(c=>{
    const ativo = !c.usado_por && !c.cancelado && new Date(c.expira_em) > new Date();
    const st = c.usado_por ? `<span class="pill-s ps-ok">USADO</span>` : c.cancelado ? `<span class="pill-s ps-off">CANCELADO</span>` : !ativo ? `<span class="pill-s ps-off">EXPIRADO</span>` : `<span class="pill-s ps-wait">AGUARDANDO</span>`;
    const por = c.criado_por !== currentUser.id ? ` · feito por ${esc(nomeDe(c.criado_por))}` : "";
    return `<div class="pcard"><b>${esc(c.nome)}</b>${st}<div class="meta2">${c.lista_id ? `Lista: ${esc(nomesListas[c.lista_id] || "de outra pessoa")} · ` : ""}criado em ${dataCurta(c.criado_em)}${por}${c.usado_por ? ` · aceito em ${dataCurta(c.usado_em)}` : ativo ? ` · expira em ${dataCurta(c.expira_em)}` : ""}</div>${ativo ? `<div class="acts"><button class="btn btn-ghost" data-copy="${c.id}">📋 Copiar mensagem</button><button class="btn btn-ghost" data-wa="${c.id}">WhatsApp</button><button class="btn btn-no" data-cancel="${c.id}">Cancelar convite</button></div>` : ""}</div>`;
  }).join("") : (convites.some(c=> c.grupo) ? "" : `<div class="empty-sm">Nenhum convite ainda.</div>`);
}
document.getElementById('invGrupos').addEventListener('click', e=>{
  const ap = e.target.closest('[data-aprovar-grupo]'); if(ap) return aprovarGrupo(ap.dataset.aprovarGrupo);
  const gc = e.target.closest('[data-gcopy]'); if(gc){ const c = convites.find(x=> x.id === gc.dataset.gcopy); return copiarMensagem(textoConviteGrupo(linkConvite(c), c.liberar_na_hora)); }
  const gw = e.target.closest('[data-gwa]'); if(gw){ const c = convites.find(x=> x.id === gw.dataset.gwa); return abrirWhatsApp(textoConviteGrupo(linkConvite(c), c.liberar_na_hora)); }
  const gm = e.target.closest('[data-gmanual]'); if(gm) return voltarAprovarUmaAUma(gm.dataset.gmanual);
  const cc = e.target.closest('[data-cancel]');
  if(cc) cancelarConvite(cc.dataset.cancel, true);
});
/* freio de emergência: o link deixa de liberar na hora; quem abrir depois vira pedido */
async function voltarAprovarUmaAUma(id){
  if(!(await confirmar({ titulo:"Voltar a aprovar uma a uma?", texto:"Quem já entrou continua com acesso. Quem abrir este link daqui para frente vira pedido e espera você.", botao:"Voltar a aprovar" }))) return;
  const { error } = await sb.from('invites').update({ liberar_na_hora:false }).eq('id', id);
  if(error){ showToast("Não consegui mudar o link"); return; }
  showToast("Agora você aprova uma a uma"); loadPeople();
}
async function cancelarConvite(id, grupo){
  if(!(await confirmar({ titulo: grupo ? "Desativar este link de grupo?" : "Cancelar este convite?", texto: grupo ? "O link para de funcionar. Quem já pediu continua esperando por você." : "O link para de funcionar.", botao: grupo ? "Desativar" : "Cancelar convite", perigo:true }))) return;
  const { error } = await sb.from('invites').update({ cancelado:true }).eq('id', id);
  if(error){ showToast("Não consegui cancelar o convite"); return; }
  showToast(grupo ? "Link desativado" : "Convite cancelado"); loadPeople();
}
document.getElementById('invList2').addEventListener('click', async e=>{
  const cp = e.target.closest('[data-copy]');
  if(cp){ const c = convites.find(x=> x.id === cp.dataset.copy); return copiarMensagem(textoConvite(linkConvite(c), c.nome)); }
  const wa = e.target.closest('[data-wa]');
  if(wa){ const c = convites.find(x=> x.id === wa.dataset.wa); return abrirWhatsApp(textoConvite(linkConvite(c), c.nome)); }
  const cc = e.target.closest('[data-cancel]');
  if(cc){
    if(!(await confirmar({ titulo:"Cancelar este convite?", texto:"O link para de funcionar.", botao:"Cancelar convite", perigo:true }))) return;
    const { error } = await sb.from('invites').update({ cancelado:true }).eq('id', cc.dataset.cancel);
    if(error){ showToast("Não consegui cancelar o convite"); return; }
    showToast("Convite cancelado"); loadPeople();
  }
});
let modoConvite = "pessoa";
document.querySelector('.inv-modo').addEventListener('click', e=>{
  const b = e.target.closest('button[data-modo]'); if(!b) return;
  modoConvite = b.dataset.modo;
  document.querySelectorAll('.inv-modo button').forEach(x=>{ x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
  const g = modoConvite === "grupo";
  document.getElementById('invGrupoCampos').style.display = g ? "" : "none";
  document.getElementById('invNameLab').textContent = g ? "Nome do grupo" : "Para quem?";
  document.getElementById('invName').placeholder = g ? "Ex.: Grupo do futebol" : "Nome da pessoa";
  document.getElementById('btnCreateInvite').textContent = g ? "Gerar link do grupo" : "Gerar convite";
  document.getElementById('invResult').innerHTML = "";
});
/* "Liberar na hora": exige limite (até 100) e validade de no máximo 30 dias */
function ajustarLiberar(){
  const on = document.getElementById('invLiberar').checked;
  const lim = document.getElementById('invLimite'), dias = document.getElementById('invDias');
  lim.querySelector('option[value=""]').disabled = on;
  dias.querySelector('option[value="90"]').disabled = on;
  if(on){ if(!lim.value) lim.value = "25"; if(+dias.value > 30) dias.value = "30"; }
  document.querySelector('label[for="invLimite"]').textContent = on ? "Limite de pessoas" : "Limite de pedidos (opcional)";
  document.getElementById('invNota').textContent = on
    ? "Quem entrar por este link já fica com acesso e vira seu amigo. Vale no máximo 30 dias e até 100 pessoas. Você pode voltar a aprovar uma a uma quando quiser."
    : "Quem entrar por este link pede acesso e só entra quando você aprovar. Pedidos sem resposta expiram em 15 dias.";
}
document.getElementById('invLiberar').addEventListener('change', ajustarLiberar);
document.getElementById('btnCreateInvite').onclick = async ()=>{
  const grupo = modoConvite === "grupo";
  const nome = document.getElementById('invName').value.trim();
  if(!nome){ showToast(grupo ? "Dê um nome ao grupo" : "Diga para quem é o convite"); document.getElementById('invName').focus(); return; }
  const lista = document.getElementById('invList').value || null;
  const linha = { nome, lista_id: lista };
  if(grupo){
    linha.grupo = true;
    linha.expira_em = new Date(Date.now() + (+document.getElementById('invDias').value || 30) * 864e5).toISOString();
    linha.limite = +document.getElementById('invLimite').value || null;
    if(document.getElementById('invLiberar').checked){
      if(!linha.limite){ showToast("Escolha um limite de pessoas"); return; }
      linha.liberar_na_hora = true;
    }
  }
  const { data, error } = await sb.from('invites').insert(linha).select().single();
  if(error){ showToast("Não consegui criar o convite: " + error.message); return; }
  const url = linkConvite(data);
  mostrarMensagemConvite(document.getElementById("invResult"), url, grupo ? (u=> textoConviteGrupo(u, !!linha.liberar_na_hora, linha.expira_em)) : (u=> textoConvite(u, nome)));
  document.getElementById('invName').value = "";
  document.getElementById('invLiberar').checked = false; ajustarLiberar();   // cada link novo nasce desligado
  loadPeople();
};

/* subabas */
document.querySelector('.tab-people .subtabs').addEventListener('click', e=>{
  const b = e.target.closest('button[data-sub]'); if(!b) return;
  document.querySelectorAll('.tab-people .subtabs button').forEach(x=>{ x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
  document.querySelectorAll('.tab-people .sub-pane').forEach(x=> x.style.display = x.dataset.pane === b.dataset.sub ? "" : "none");
  if(b.dataset.sub === "feedback" && typeof abriuFeedbackDono === "function") abriuFeedbackDono();
});


/* Excluir conta e dados (23/12, aprovado): só o dono, nunca a própria conta; pede o e-mail para confirmar */
function excluirConta(u){
  const quem = u.nome || u.email;
  abrirDialogo({ titulo:`Excluir a conta de ${quem}?`, classe:"exc-dlg", foco:"#excEmail",
    corpo:`<p class="muted" style="margin:0 0 8px">Isto apaga de vez, sem volta:</p>
      <ul class="exc-lista"><li>${plural(u.titulos || 0, "título", "títulos")}, as listas e as notas</li><li>Comentários, curtidas e reações</li><li>Amizades e avisos</li><li>O acesso: o e-mail pode ser convidado de novo e passar pelo primeiro acesso</li></ul>
      <p class="muted">Bloquear guarda tudo e dá para desfazer. Excluir é para testes e para quem pediu para sair.</p>
      <label class="lab" for="excEmail">Digite o e-mail para confirmar</label><input type="text" id="excEmail" autocomplete="off" autocapitalize="off" placeholder="${esc(u.email || "")}">`,
    botoes:[{ texto:"Cancelar" }, { texto:"Excluir de vez", classe:"btn-danger", id:"excOk", acao: async ()=>{
      if((document.getElementById('excEmail').value || "").trim().toLowerCase() !== (u.email || "").toLowerCase()){ showToast("O e-mail não confere"); return false; }
      const { error } = await sb.rpc('excluir_usuario', { p_user: u.id });
      if(error){ showToast("Não consegui excluir: " + error.message); return false; }
      showToast(`Conta de ${quem} excluída`); loadPeople(); } }],
    aoAbrir: ()=>{ const ok = document.getElementById('excOk'), inp = document.getElementById('excEmail'); ok.disabled = true;
      inp.addEventListener('input', ()=>{ ok.disabled = inp.value.trim().toLowerCase() !== (u.email || "").toLowerCase(); }); } });
}
