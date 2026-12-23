/* The Watchlist: listas revisadas (23/12/2026, aprovado)
   Cartões com 4 capas, Nova lista em folha (já leva a escolher títulos), menu com ícones de traço e Renomear,
   lista aberta com cabeçalho próprio (voltar, capas, privacidade, Compartilhar, Editar títulos, menu). */
const LS_ICO = {
  pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/>', txt:'<path d="M4 6h16M4 12h16M4 18h10"/>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  globo:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  lixo:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', share:'<path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/>',
  mais:'<path d="M12 5v14M5 12h14"/>', voltar:'<path d="M15 6l-6 6 6 6"/>'
};
const lsIc = k=> `<svg class="svc-ic" viewBox="0 0 24 24" aria-hidden="true">${LS_ICO[k]}</svg>`;
function capas4(l){
  const ts = l.showIds.map(id=> shows.find(s=> s.id === id)).filter(Boolean).slice(0, 4);
  return `<span class="ls-cap">${Array.from({ length: 4 }, (_, i)=> ts[i] ? `<i style="${ts[i].imagem ? `background-image:url('${esc(ts[i].imagem)}')` : `background:${posterGradient(ts[i].titulo)}`}"></i>` : "<i></i>").join("")}</span>`;
}
const privHTML = l=> l.publica ? `${lsIc("globo")} pública` : `${lsIc("lock")} privada`;
renderLists = function(){
  const c = document.getElementById('listsContainer'); if(!c) return;
  c.className = "ls-grid";
  c.innerHTML = lists.map(l=> `<div class="ls-c"><button type="button" class="ls-abre" data-ls-ver="${l.id}" aria-label="Abrir a lista ${esc(l.nome)}">${capas4(l)}<b>${esc(l.nome)}</b><small>${privHTML(l)} · ${plural(l.showIds.length, "título", "títulos")}</small></button>
    <button type="button" class="ls-dots" data-ls-menu="${l.id}" aria-haspopup="menu" aria-label="Mais ações da lista ${esc(l.nome)}">⋯</button></div>`).join("")
    + `<button type="button" class="ls-nova" data-ls-nova>${lsIc("mais")}<span>Nova lista</span></button>`;
};
abrirMenuLista = function(list, btn){
  document.querySelector('.lc-menu')?.remove();
  const m = document.createElement('div'); m.className = "lc-menu umenu"; m.setAttribute('role', 'menu');
  m.innerHTML = `<button role="menuitem" data-m="edit">${lsIc("pen")}Editar títulos</button><button role="menuitem" data-m="renomear">${lsIc("txt")}Renomear</button>`
    + (list.publica ? `<button role="menuitem" data-m="unshare">${lsIc("lock")}Tornar privada</button>` : `<button role="menuitem" data-m="publicar">${lsIc("globo")}Tornar pública</button>`)
    + `<button role="menuitem" class="danger" data-m="delete">${lsIc("lixo")}Excluir lista</button>`;
  (btn.closest('.ls-cab-acts, .ls-c, .lcard') || btn.parentElement).appendChild(m);
  const r = m.getBoundingClientRect(); if(r.left < 8){ m.style.left = '0'; m.style.right = 'auto'; }
  m.querySelector('button').focus();
  m.onclick = async e=>{ const b = e.target.closest('[data-m]'); if(!b) return; m.remove(); await acaoLista(b.dataset.m, list.id); };
  setTimeout(()=> document.addEventListener('click', function fechar(ev){ if(!m.contains(ev.target)){ m.remove(); document.removeEventListener('click', fechar); } }), 0);
  m.addEventListener('keydown', e=>{ if(e.key === 'Escape'){ m.remove(); btn.focus(); } });
};
const _acaoListaV2 = acaoLista;
acaoLista = async function(action, id, btn){
  const list = lists.find(l=> l.id === id); if(!list) return;
  if(action === "renomear"){
    abrirDialogo({ titulo:"Renomear lista", corpo:`<label class="lab" for="lsNome">Nome da lista</label><input type="text" id="lsNome" maxlength="60" value="${esc(list.nome)}">`, foco:"#lsNome",
      botoes:[{ texto:"Cancelar" }, { texto:"Salvar", classe:"btn-primary", acao: async ()=>{
        const nome = document.getElementById('lsNome').value.trim(); if(!nome){ showToast("Dá um nome pra lista"); return false; }
        const { error } = await sb.from('lists').update({ nome }).eq('id', id); if(error){ showToast("Não consegui renomear"); return false; }
        list.nome = nome; renderLists(); render(); showToast("Lista renomeada"); } }] });
    return;
  }
  if(action === "publicar"){
    const { error } = await sb.from('lists').update({ publica: true }).eq('id', id); if(error){ showToast("Não consegui tornar pública"); return; }
    list.publica = true; renderLists(); render(); showToast("Lista pública: quem tiver o link vê"); return;
  }
  const r = await _acaoListaV2(action, id, btn);
  if(["unshare","share","delete"].includes(action)) render();
  return r;
};
function abrirNovaLista(){
  abrirDialogo({ titulo:"Nova lista", foco:"#lsNovaNome",
    corpo:`<label class="lab" for="lsNovaNome">Nome da lista</label><input type="text" id="lsNovaNome" maxlength="60" placeholder="Ex.: Terror bom, Para o Lucas, Animes curtos">
      <label class="ls-pub" for="lsNovaPub"><span><b>Pública</b><small>Quem tiver o link vê a lista, mesmo sem conta.</small></span><input type="checkbox" id="lsNovaPub" role="switch"></label>`,
    botoes:[{ texto:"Cancelar" }, { texto:"Criar e escolher títulos", classe:"btn-primary", acao: async ()=>{
      const nome = document.getElementById('lsNovaNome').value.trim(); if(!nome){ showToast("Dá um nome pra lista"); return false; }
      const { data, error } = await sb.from('lists').insert({ nome, show_ids: [], publica: document.getElementById('lsNovaPub').checked }).select().single();
      if(error){ console.error(error); showToast("Não consegui criar a lista"); return false; }
      const l = listFromRow(data); lists.push(l); renderLists(); render();
      setTimeout(()=> openPicker(l), 60); } }] });
}
/* lista aberta: cabeçalho próprio no lugar do aviso pequeno */
function renderCabLista(){
  let cab = document.getElementById('lsCab');
  const banner = document.getElementById('listBanner');
  if(!cab){ cab = document.createElement('section'); cab.id = 'lsCab'; cab.className = 'ls-cab app-only tab-cat'; (document.querySelector('.filter-box') || banner).before(cab); }
  const l = viewingListId && lists.find(x=> x.id === viewingListId);
  banner.style.display = "none";
  if(!l){ cab.innerHTML = ""; return; }
  cab.innerHTML = `<button type="button" class="pf-voltar" data-ls-sair>${lsIc("voltar")}Minha lista</button>
    <div class="ls-cab-top">${capas4(l)}<div><h2>${esc(l.nome)}</h2><small>${privHTML(l)} · ${plural(l.showIds.length, "título", "títulos")}</small></div></div>
    <div class="ls-cab-acts"><button type="button" class="btn btn-primary" data-ls-share="${l.id}">${lsIc("share")}Compartilhar</button><button type="button" class="btn btn-ghost" data-ls-edit="${l.id}">${lsIc("pen")}Editar</button><button type="button" class="btn btn-ghost ls-dots2" data-ls-menu="${l.id}" aria-haspopup="menu" aria-label="Mais ações da lista">⋯</button></div>`;
}
const _aoRenderCab = aoRenderCatalogo;
aoRenderCatalogo = function(list){ _aoRenderCab(list); renderCabLista(); };
document.getElementById('btnNovaLista')?.addEventListener('click', abrirNovaLista);
document.addEventListener('click', e=>{
  const t = e.target;
  if(t.closest('[data-ls-nova]')){ abrirNovaLista(); return; }
  const v = t.closest('[data-ls-ver]'); if(v){ acaoLista('view', v.dataset.lsVer); setTimeout(()=> window.scrollTo({ top:0 }), 50); return; }
  const mn = t.closest('[data-ls-menu]'); if(mn){ e.stopPropagation(); const l = lists.find(x=> x.id === mn.dataset.lsMenu); if(l) abrirMenuLista(l, mn); return; }
  const sh = t.closest('[data-ls-share]'); if(sh){ acaoLista('sharemenu', sh.dataset.lsShare); return; }
  const ed = t.closest('[data-ls-edit]'); if(ed){ acaoLista('edit', ed.dataset.lsEdit); return; }
  if(t.closest('[data-ls-sair]')){ viewingListId = null; render(); window.scrollTo({ top:0 }); return; }
});
// "Nova lista" da faixa e do Hoje abrem a folha, não a tela
document.addEventListener('click', e=>{ const b = e.target.closest('.sl-nova, .sl-vz'); if(!b) return; e.stopImmediatePropagation(); abrirNovaLista(); }, true);
