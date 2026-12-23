/* The Watchlist: abertura em sala de cinema no catálogo vazio (23/12/2026). Contagem 3, 2, 1 e o nome; repete com pausa de cerca de 10 s.
   Para quando a aba some e fica parada com movimento reduzido. Fonte Limelight só aqui, carregada sob demanda. */
(function(){
  let t = null, fonte = false;
  const reduz = ()=> window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rodar(){
    const n = document.getElementById('cineN'), nome = document.getElementById('cineT'), box = document.getElementById('firstRunState');
    if(!n || !box || box.style.display === "none" || document.hidden) return agendar(1500);
    if(!fonte){ fonte = true; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Limelight&display=swap'; document.head.appendChild(l); }
    if(reduz()){ n.hidden = true; nome.classList.add('on'); return; }
    nome.classList.remove('on'); n.hidden = false;
    let k = 3; n.textContent = k; n.classList.remove('pulse'); void n.offsetWidth; n.classList.add('pulse');
    const passo = setInterval(()=>{
      k--; if(k > 0){ n.textContent = k; n.classList.remove('pulse'); void n.offsetWidth; n.classList.add('pulse'); return; }
      clearInterval(passo); n.hidden = true; nome.classList.add('on'); agendar(10000);
    }, 900);
  }
  function agendar(ms){ clearTimeout(t); t = setTimeout(rodar, ms); }
  document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) agendar(300); });
  agendar(600);
})();
