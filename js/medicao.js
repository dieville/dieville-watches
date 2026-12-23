/* The Watchlist: medição do teste com o Clarity (01/11/2026)
   Eventos e tags SEM texto de pessoas, sem nome e sem e-mail. Só enviam depois do "Aceitar" (privacidade-teste.js).
   medir(nome) é seguro de chamar de qualquer lugar: sem Clarity ou sem aceite, não faz nada. */
const medirAtivo = ()=> !!(CLARITY_ID && clarityCarregado && privLer() === "sim" && typeof window.clarity === "function");
function medir(nome){ try{ if(medirAtivo()) window.clarity("event", nome); }catch(e){} }
function medirTag(k, v){ try{ if(medirAtivo()) window.clarity("set", k, String(v)); }catch(e){} }
const faixa = n => n === 0 ? "0" : n < 10 ? "1 a 9" : n < 30 ? "10 a 29" : "30 ou mais";

async function medirIniciar(){
  if(!medirAtivo()) return;
  const build = (document.querySelector('script[src*="privacidade-teste.js"]')?.src.match(/v=([0-9a-z]+)/) || [])[1] || "?";
  medirTag("build", build);
  medirTag("papel", profile?.papel === "dono" ? "dono" : "membro");
  medirTag("aparelho", matchMedia("(max-width:640px)").matches ? "celular" : "computador");
  medirTag("faixa_titulos", faixa(shows.length));
  medirTag("faixa_amigos", faixa((typeof amigos !== "undefined" ? amigos : []).filter(a=> a.status === "aceita").length));
  // código anônimo (derivado do usuário, sem nome nem e-mail) para juntar as visitas da mesma pessoa
  try{
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("dw|" + currentUser.id));
    const cod = [...new Uint8Array(bytes)].slice(0, 5).map(b=> b.toString(16).padStart(2, "0")).join("");
    window.clarity("identify", cod);
  }catch(e){}
}
// roda quando o Clarity é carregado (aceite) ou na abertura do app com aceite já salvo
const _carregarClarityM = carregarClarity;
carregarClarity = function(){ _carregarClarityM(); setTimeout(medirIniciar, 400); };
const _escolherPrivM = escolherPriv;

/* ---------- cliques (delegados, sem ler texto de ninguém) ---------- */
document.addEventListener('click', e=>{
  if(!medirAtivo()) return;
  const q = s=> e.target.closest(s);
  if(q('.stat[data-quick]')) medir("numero_topo_tocado");
  else if(q('#chipsStatus [data-tipo]')) medir("chip_tipo_tocado");
  else if(q('#btnFiltros, #btnFiltros2')) medir("mais_filtros_aberto");
  else if(q('#btnNovToggle')) medir("letreiro_aberto");
  else if(q('[data-st]')) medir("status_alterado");
  else if(q('#fxMaisEp')) medir("episodio_mais1");
  else if(q('[data-cm-retry], [data-rep-retry]')) medir("tentar_de_novo");
  else if(q('[data-cm-vincular]')) medir("vincular_aberto");
  // telas novas (23/12): Hoje, ficha, episódios, Novidades, listas e navegação
  else if(q('[data-hj-energia]')) medir("hoje_energia");
  else if(q('[data-hj-tempo]')) medir("hoje_tempo");
  else if(q('[data-hj-ver]')) medir("hoje_ver_sugestoes");
  else if(q('[data-hj-outra]')) medir("hoje_outras");
  else if(q('[data-hj-mudar]')) medir("hoje_mudar");
  else if(q('.hj-cx [data-dc-abrir]')) medir("hoje_sugestao_aberta");
  else if(q('.hj-cont [data-dc-abrir]')) medir("continuar_aberto");
  else if(q('[data-hj-nov]')) medir("hoje_aviso_novidades");
  else if(q('[data-hj-fb]')) medir("hoje_feedback");
  else if(q('[data-hj-buscar-add]')) medir("primeiro_acesso_buscar");
  else if(q('[data-hj-quick]')) medir("hoje_bloco_tocado");
  else if(q('#btnLupaTop')) medir("lupa_topo");
  else if(q('.tw-nav [data-nav]')) medir("menu_" + q('.tw-nav [data-nav]').dataset.nav);
  else if(q('[data-ep-ck]')) medir("episodio_marcado");
  else if(q('[data-ep-todos]')) medir("temporada_marcada");
  else if(q('[data-ep]')) medir("episodio_aberto");
  else if(q('[data-ep-temp]')) medir("temporada_trocada");
  else if(q('#fxIrEps')) medir("ficha_ir_episodios");
  else if(q('[data-aviso]')) medir("aviso_alterado");
  else if(q('[data-cls-sugerir]')) medir("classificacao_sugerir");
  else if(q('#fxCorrigir')) medir("corrigir_dados");
  else if(q('#fxLerMais')) medir("ler_mais");
  else if(q('[data-nv-curtir]')) medir("amigos_curtida");
  else if(q('[data-nv-com]')) medir("amigos_comentar");
  else if(q('[data-nv-vou]')) medir("amigos_vou_ver");
  else if(q('[data-dga]')) medir("descobrir_atalho");
  else if(q('[data-dgt]')) medir("descobrir_tipo");
  else if(q('#dgFiltros')) medir("descobrir_filtros");
  else if(q('[data-sl-ver], [data-ls-ver]')) medir("lista_aberta");
  else if(q('[data-ls-nova], #btnNovaLista, .sl-nova, .sl-vz')) medir("lista_nova");
  else if(q('[data-ls-share]')) medir("lista_compartilhar");
}, true);
document.addEventListener('change', e=>{ if(!medirAtivo()) return; if(e.target.id === 'fxStSel') medir("status_topo"); if(e.target.id === 'fxLista2') medir("lista_adicionado_ficha"); }, true);

/* ---------- funções do app ---------- */
const _abrirFichaM = abrirFicha;
abrirFicha = function(...a){ medir("ficha_aberta"); return _abrirFichaM.apply(this, a); };
const _setTabM = setTab;
setTab = function(t, ...r){ if(t === "novidades") medir("novidades_aberta"); return _setTabM.call(this, t, ...r); };
const _abrirFeedbackM = abrirFeedback;
abrirFeedback = function(...a){ medir("feedback_aberto"); return _abrirFeedbackM.apply(this, a); };
const _showToastM = showToast;
showToast = function(msg, ...r){
  if(typeof msg === "string"){ if(msg === "Adicionado") medir("titulo_adicionado"); else if(/^(Não consegui|Erro)/.test(msg)) medir("erro_exibido"); }
  return _showToastM.call(this, msg, ...r);
};
// busca: conta que buscou, nunca o que foi digitado
let _tBusca;
document.getElementById('search')?.addEventListener('input', ()=>{ clearTimeout(_tBusca); _tBusca = setTimeout(()=>{ if(document.getElementById('search').value.trim()) medir("busca_feita"); }, 1200); });
