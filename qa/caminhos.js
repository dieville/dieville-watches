/* QA do The Watchlist (31/12/2026): percorre os caminhos com Supabase e TMDB simulados, sem tocar em dado real.
   Rodar: node qa/caminhos.js [pasta das imagens]. Precisa de Playwright com Chromium. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), fotos = process.argv[2];
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png' };
const srv = http.createServer((q, r)=>{ let p = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if(p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b)=>{ r.writeHead(e ? 404 : 200, { 'content-type':mime[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });

/* ---------- Supabase em memória ---------- */
const STUB = `window.__db={titles:[]};window.__falha=false;window.__rpc=[];
(()=>{let seq=0;
 const q=(t)=>{let op='sel',val,filt=[],um=false;const o={
  select(){return o},insert(v){op='ins';val=v;return o},update(v){op='upd';val=v;return o},upsert(v){op='ups';val=v;return o},delete(){op='del';return o},
  eq(k,v){filt.push(x=>x[k]===v);return o},in(k,v){filt.push(x=>v.includes(x[k]));return o},single(){um=true;return o},maybeSingle(){um=true;return o},
  then(f,g){let data=[],error=null;const l=window.__db[t]||(window.__db[t]=[]);const bate=x=>filt.every(z=>z(x));
   if(window.__falha)error={message:'sem rede'};
   else if(op==='ins'){data=(Array.isArray(val)?val:[val]).map(v=>({id:'n'+(++seq),user_id:'u1',created_at:new Date().toISOString(),...v}));l.push(...data)}
   else if(op==='upd'){data=l.filter(bate);data.forEach(x=>Object.assign(x,val))}
   else if(op==='ups'){data=[{id:'n'+(++seq),...val}];l.push(...data)}
   else if(op==='del'){window.__db[t]=l.filter(x=>!bate(x))}
   else data=l.filter(bate);
   data=JSON.parse(JSON.stringify(data));return Promise.resolve({data:error?null:um?(data[0]||null):data,error,count:data.length}).then(f,g)}};
  return new Proxy(o,{get:(a,k)=>k in a?a[k]:()=>px});var px;};
 const mk=t=>{const base=q(t);const p=new Proxy({}, {get:(_,k)=>k==='then'?base.then:(...a)=>{const f=base[k];if(typeof f==='function'&&['select','insert','update','upsert','delete','eq','in','single','maybeSingle'].includes(k))f(...a);return p}});return p};
 const AMIGO=[['Severance','Série','Suspense, Ficção científica','Alta','50 min',5,95396,'tv'],['The Bear','Série','Drama, Comédia','Média','30 min',4,136315,'tv'],['Clube da Luta','Filme','Drama, Suspense','Alta','139 min',5,550,'movie'],['Silo','Série','Drama, Ficção científica','Média','50 min',null,125988,'tv'],['Brooklyn Nine-Nine','Série','Comédia, Crime','Baixa','22 min',4,48891,'tv'],['Coco','Filme','Animação, Família','Baixa','105 min',3,354912,'movie'],['Chernobyl','Série','Drama, História','Alta','60 min',5,87108,'tv'],['Fleabag','Série','Comédia, Drama','Baixa','27 min',null,67070,'tv']]
  .map(([titulo,tipo,genero,carga,duracao,nota_amigo,tmdb_id,tmdb_media])=>({titulo,tipo,ano:2022,imagem_url:'https://image.tmdb.org/t/p/w500/'+tmdb_id+'.jpg',genero,vibe:'',resumo:'Resumo de '+titulo+'.',carga:carga+' carga',duracao,streaming:['Netflix'],tmdb_id,tmdb_media,quem:'Diéville',qtd:1,nota_amigo,nota_de:nota_amigo?'Diéville':null,visto:true}));
 window.supabase={createClient:()=>({from:mk,rpc:(n,a)=>{window.__rpc.push(n);if(window.__falha)return Promise.resolve({data:null,error:{message:'sem rede'}});
   if(n==='sugestoes_da_lista'&&window.__semSql)return Promise.resolve({data:null,error:{code:'PGRST202'}});
   if(n==='sugestoes_da_lista'||n==='sugestoes_comeco')return Promise.resolve({data:window.__semAmigo?[]:AMIGO,error:null});return Promise.resolve({data:null,error:null})},
  auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),getUser:async()=>({data:{user:null}})},channel:()=>mk('_'),removeChannel(){},storage:{from:()=>mk('_')}})}})();`;

/* ---------- TMDB simulado ---------- */
const lingua = ['en','ko','ja','pt','ko','en','ko','ja','ko','es'];
const lote = (media, base, pag, extra = {})=> Array.from({ length:20 }, (_, i)=>{ const id = base + (pag - 1) * 20 + i; return { id, media_type:media, [media === 'movie' ? 'title' : 'name']:`${media === 'movie' ? 'Filme' : 'Série'} ${id}`, poster_path:`/${id}.jpg`, vote_average:7.5, vote_count:500, genre_ids:[18], original_language:lingua[i % 10], [media === 'movie' ? 'release_date' : 'first_air_date']:'2026-05-10', ...extra }; });
function tmdb(u){
  const p = u.pathname.replace('/3/', ''), g = k=> u.searchParams.get(k), pag = Number(g('page') || 1), m = p.includes('tv') ? 'tv' : 'movie';
  if(p.startsWith('genre/')) return { genres:[{ id:18, name:'Drama' }, { id:35, name:'Comédia' }, { id:16, name:'Animação' }] };
  if(p === 'search/multi' || p === 'search/movie' || p === 'search/tv') return { results:[{ id:1396, media_type:'tv', name:'Breaking Bad', original_name:'Breaking Bad', poster_path:'/1396.jpg', first_air_date:'2008-01-20', genre_ids:[18], popularity:90, vote_count:9000 }, { id:559969, media_type:'movie', title:'El Camino: Um filme de Breaking Bad com nome bem comprido', poster_path:'/559969.jpg', release_date:'2019-10-11', genre_ids:[18], popularity:40, vote_count:900 }], total_pages:1, total_results:2 };
  if(p.startsWith('trending/')) return { results: p.includes('all') ? [...lote('movie', 7000, 1), ...lote('tv', 7500, 1)] : lote(m, 7000, pag), total_pages:3, total_results:60 };
  if(p.includes('/recommendations')) return { results: lote(m, 8000, 1) };
  if(p.startsWith('discover/')){ const o = g('with_origin_country'); const fut = g('release_date.gte') && !g('release_date.lte') || g('first_air_date.gte') && !g('first_air_date.lte');
    return { results: lote(m, o === 'BR' ? 3000 : fut ? 4000 : 2000, pag, { ...(o === 'BR' ? { original_language:'pt' } : {}), ...(fut ? { release_date:'2027-03-10', first_air_date:'2027-03-10' } : {}) }), total_pages:3, total_results:60 }; }
  const id = Number(p.split('/')[1]) || 1, fut = id >= 4000 && id < 5000, sem = id === 2001;
  return { id, title:`Filme ${id}`, name: id === 1396 ? 'Breaking Bad' : `Série ${id}`, overview:'Um resumo curto para testar.', genres:[{ id:18, name:'Drama' }], runtime:100, episode_run_time:[45], number_of_seasons: m === 'tv' ? 2 : undefined, seasons: m === 'tv' ? [{ season_number:1, episode_count:8 }, { season_number:2, episode_count:8 }] : undefined, poster_path:`/${id}.jpg`, vote_average:7.8, vote_count:900, status:'Released', original_language:'en',
    release_date: fut ? '2027-03-10' : sem ? '2026-12-01' : '2019-05-10', first_air_date: fut ? '2027-03-10' : '2019-05-10', release_dates:{ results: sem ? [] : [{ iso_3166_1:'BR', release_dates:[{ type:3, release_date:(fut ? '2027-03-10' : '2019-05-10') + 'T00:00:00Z' }] }] }, credits:{ cast:[], crew:[] }, videos:{ results:[{ site:'YouTube', type:'Trailer', key:'abc' }] }, 'watch/providers':{ results:{} }, external_ids:{}, content_ratings:{ results:[] } };
}
const svg = n=> `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><defs><linearGradient id="g" y2="1"><stop stop-color="hsl(${n * 47 % 360} 45% 38%)"/><stop offset="1" stop-color="hsl(${n * 83 % 360} 50% 14%)"/></linearGradient></defs><rect width="200" height="300" fill="url(#g)"/></svg>`;

const BASE = [['Succession','Série','Drama','Concluída','60 min',5],['Dark','Série','Suspense, Ficção científica','Concluída','55 min',5],['Up','Filme','Animação, Família','Concluída','96 min',4],['Oppenheimer','Filme','Drama, História','Concluída','180 min',4],['The Office','Série','Comédia','Assistindo','22 min',5]];
const MUITOS = Array.from({ length:40 }, (_, i)=> [`Título de teste ${i}`, i % 3 ? 'Série' : 'Filme', ['Drama','Comédia','Suspense'][i % 3], ['Quero assistir','Assistindo','Concluída','Quero assistir'][i % 4], ['25 min','50 min','120 min'][i % 3], null]);
let ok = 0, falhou = 0;
const conf = (nome, v, extra = '')=>{ v ? ok++ : falhou++; if(!v || process.env.TUDO) console.log(v ? 'ok    ' : 'FALHOU', nome, v ? '' : extra); };

(async ()=>{
  await new Promise(r=> srv.listen(8123, r));
  const b = await chromium.launch();
  async function abrir(titulos, { w = 390, h = 844, semSql, semAmigo, falha, toque = true } = {}){
    const c = await b.newContext({ viewport:{ width:w, height:h }, deviceScaleFactor:fotos ? 2 : 1, hasTouch:toque, serviceWorkers:'block', timezoneId:'America/Sao_Paulo', locale:'pt-BR' }), p = await c.newPage(); p.setDefaultTimeout(4000);
    p.erros = []; p.on('pageerror', e=> p.erros.push(e.message)); p.tm = [];
    await p.route('**/*', r=>{ const u = new URL(r.request().url());
      if(u.hostname === 'localhost') return r.continue();
      if(u.href.includes('supabase-js')) return r.fulfill({ contentType:'text/javascript', body:STUB });
      if(u.hostname === 'api.themoviedb.org'){ p.tm.push(u.pathname + u.search); return p.semTmdb ? r.abort() : r.fulfill({ contentType:'application/json', headers:{ 'access-control-allow-origin':'*' }, body:JSON.stringify(tmdb(u)) }); }
      if(u.hostname === 'image.tmdb.org') return r.fulfill({ contentType:'image/svg+xml', body:svg(parseInt((u.pathname.match(/(\d+)\.jpg/) || [0, 1])[1])) });
      return r.abort(); });
    await p.goto('http://localhost:8123/'); await p.waitForTimeout(500);
    await p.evaluate(({ titulos, semSql, semAmigo, falha })=>{
      window.__semSql = semSql; window.__semAmigo = semAmigo;
      __db.titles = titulos.map((t, i)=> ({ id:'s' + i, user_id:'u1', titulo:t[0], tipo:t[1], genero:t[2], status:t[3], duracao:t[4], minha_nota:t[5], carga:'Baixa carga', streaming:['Netflix'], imagem_url:`https://image.tmdb.org/t/p/w500/${i + 1}.jpg`, tmdb_id:900 + i, tmdb_media:t[1] === 'Filme' ? 'movie' : 'tv', created_at:'2026-12-0' + (i % 9 + 1) }));
      window.__falha = falha;
      const s = document.createElement('script'); s.textContent = `currentUser={id:'u1',email:'teste@exemplo.com'};profile={id:'u1',nome:'Marina Teste',papel:'membro',status:'aprovado',convidado_por:'d1'};perfisAtivos=true;amigos=[{user_id:'d1',nome:'Diéville',status:'aceita'}];document.body.dataset.mode='app';document.body.dataset.tab='catalogo';loadShows().then(()=>{document.body.classList.remove('loading');render()})`;
      document.head.append(s);
    }, { titulos, semSql, semAmigo, falha });
    await p.waitForTimeout(700); return p;
  }
  const foto = async (p, n)=>{ if(fotos) await p.screenshot({ path:path.join(fotos, n + '.png') }); };
  const txt = (p, s)=> p.locator(s).first().innerText().catch(()=> '');
  const geral = async (p, nome)=>{
    conf(`${nome}: sem erro de script`, !p.erros.length, p.erros.join(' | '));
    const r = await p.evaluate(()=>{ const vis = e=>{ const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0'; };
      const raiz = document.querySelector('.overlay.open') || document.body;
      const peq = [...raiz.querySelectorAll('button')].filter(e=> vis(e) && !e.closest('.topbar')).filter(e=>{ const b = e.getBoundingClientRect(); return b.height < 43.5; }).map(e=> `${e.className || e.id}:${Math.round(e.getBoundingClientRect().height)}`);
      return { larg:document.documentElement.scrollWidth - innerWidth, peq:[...new Set(peq)] }; });
    conf(`${nome}: sem rolagem lateral`, r.larg <= 0, r.larg); conf(`${nome}: botões com 44 px`, !r.peq.length, r.peq.join(', '));
  };
  const fim = p=> p.context().close();

  const partes = [
  async ()=>{ let p;
  /* 1. começo */
  p = await abrir([]);
  conf('começo: chama pelo nome e diz quem convidou', /Marina.*Diéville te convidou/s.test(await txt(p, '#hoje')), await txt(p, '#hoje'));
  conf('começo: 6 capas do amigo', await p.locator('[data-cm-capa]').count() === 6);
  conf('começo: sem grade repetida', !(await p.locator('#grid').isVisible()) && !(await p.locator('#resultsBar').isVisible()));
  conf('gênero: Animação não vira Ação', await p.evaluate(()=> [...generoTokens('Animação, Família')].join()) === 'animacao,familia');
  await geral(p, 'começo'); await foto(p, '01-comeco');
  await p.locator('[data-cm-capa]').first().click(); await p.waitForTimeout(250); await foto(p, '02-capa'); await geral(p, 'folha da capa');
  await p.locator('[data-cm-st="Concluída"]').click(); await p.waitForTimeout(400);
  conf('capa: Já vi abre a nota', await p.locator('.overlay.open [data-nota]').count() === 5);
  await p.locator('[data-nota="5"]').click(); await p.waitForTimeout(400);
  conf('capa: grava status e nota', await p.evaluate(()=> __db.titles.length === 1 && __db.titles[0].status === 'Concluída' && __db.titles[0].minha_nota === 5));
  conf('começo: conta 1 de 5', /1 de 5/.test(await txt(p, '#cmTit')), await txt(p, '#cmTit'));
  await p.locator('[data-cm-capa]').nth(1).click(); await p.locator('[data-cm-st="Quero assistir"]').click(); await p.waitForTimeout(500);
  const av = await p.evaluate(()=>{ const t = document.getElementById('toast'), s = getComputedStyle(t), r = t.getBoundingClientRect(), n = document.querySelector('.tw-nav').getBoundingClientRect(), b = t.querySelector('button').getBoundingClientRect(); return { cor:s.backgroundColor, raio:s.borderRadius, txt:t.innerText, folga:n.top - r.bottom, alto:r.height, bt:b.height, esq:r.left, dir:innerWidth - r.right }; });
  conf('aviso: fundo escuro do The DS, raio 16', av.cor === 'rgb(20, 18, 12)' && av.raio === '16px', JSON.stringify(av));
  conf('aviso: acima do menu, sem encostar', av.folga >= 6 && av.folga < 30 && Math.abs(av.esq - av.dir) < 2, JSON.stringify(av)); conf('aviso: Desfazer com 44 px', av.bt >= 44, JSON.stringify(av));
  await foto(p, '03-aviso');
  await p.locator('.toast-act').click(); await p.waitForTimeout(400);
  conf('aviso: Desfazer tira da lista', await p.evaluate(()=> __db.titles.length) === 1);
  /* 2. busca */
  await p.locator('[data-hj-buscar-add]').click(); await p.waitForTimeout(300); await p.fill('#lookupQ', 'breaking'); await p.waitForTimeout(1400);
  conf('busca: resultados com três respostas', await p.locator('.res2 [data-bs-st]').count() >= 6, await p.locator('.res2').count());
  await geral(p, 'busca'); await foto(p, '04-busca');
  await p.locator('.res2 [data-bs-st="Concluída"]').first().click(); await p.waitForTimeout(600);
  conf('busca: grava sem fechar', await p.evaluate(()=> __db.titles.length === 2 && document.getElementById('overlay').classList.contains('open')));
  await foto(p, '05-busca-salvo');
  await p.locator('.toast-act').click(); await p.waitForTimeout(400); conf('busca: Desfazer devolve as respostas', await p.evaluate(()=> __db.titles.length === 1) && await p.locator('.res2').first().locator('[data-bs-st]').count() === 3);
  await p.evaluate(()=> history.back()); await p.waitForTimeout(400); conf('voltar do aparelho fecha a folha', !(await p.evaluate(()=> document.getElementById('overlay').classList.contains('open')))); 
  conf('voltar continua no app', p.url().startsWith('http://localhost:8123'));
  for(let i = 1; i < 5; i++){ await p.locator('[data-cm-capa]').nth(i).click(); await p.locator('[data-cm-st="Quero assistir"]').click(); await p.waitForTimeout(350); }
  conf('começo: 5 de 5 oferece as sugestões', await p.locator('[data-cm-pronto]').count() === 1, await txt(p, '#cmTit')); await foto(p, '06-pronto');
  await p.locator('[data-cm-pronto]').click(); await p.waitForTimeout(500);
  conf('Hoje abre com sugestões', await p.locator('.hj-comeco .a .ls2').count() >= 3, await txt(p, '#hoje')); await geral(p, 'Hoje após 5'); await foto(p, '07-hoje-inicio');
  await fim(p);
  },
  async ()=>{ let p;
  /* 3. cinco vistos: pergunta nunca responde nada */
  for(const [nome, o] of [['com SQL', {}], ['sem o SQL novo', { semSql:true }], ['sem amigo com lista', { semAmigo:true }]]){
    p = await abrir(BASE, o);
    conf(`5 vistos ${nome}: sugestões na abertura`, await p.locator('.hj-comeco .a .ls2').count() === 3, await txt(p, '#hoje'));
    const n0 = await p.evaluate(()=> __db.titles.length); await p.locator('.hj-comeco .a [data-sug-add]').first().click(); await p.waitForTimeout(500);
    conf(`5 vistos ${nome}: + coloca em Quero ver`, await p.evaluate(()=> __db.titles.at(-1).status === 'Quero assistir' && __db.titles.length) === n0 + 1);
    for(const [e, t] of [['baixa','30'],['alta','mais'],['media','60']]){
      if(await p.locator('[data-hj-mudar]').count()) await p.locator('[data-hj-mudar]').click();
      await p.locator(`[data-hj-energia="${e}"]`).click(); await p.locator(`[data-hj-tempo="${t}"]`).click(); await p.locator('[data-hj-ver]').click(); await p.waitForTimeout(900);
      const n = await p.locator('#hjCorpo .hj-c, #hjCorpo .ls2').count(), x = await txt(p, '#hjCorpo'); conf(`5 vistos ${nome}: ${e}/${t} traz algo`, n > 0 && !/^\s*Nada\s*$/.test(x), x);
      if(nome === 'com SQL' && e === 'alta') await foto(p, '08-resposta');
    }
    await p.locator('[data-hj-rec]').click(); await p.waitForTimeout(200); conf(`${nome}: recolhe e mostra resumo`, await p.locator('#hjCorpo').count() === 0 && /Normal/.test(await txt(p, '#hjQ')));
    await geral(p, `5 vistos ${nome}`);
    if(nome === 'com SQL'){ await p.reload(); }
    await fim(p);
  }
  },
  async ()=>{ let p;
  /* 4. não é para mim, ficha de quem não tem e de quem tem */
  p = await abrir(BASE); await p.locator('.hj-comeco .a [data-sug-ficha]').first().click(); await p.waitForTimeout(700);
  const nomeSug = await txt(p, '.overlay.open h2');
  conf('ficha de sugestão: três respostas e recusa', await p.locator('.fx-ac [data-fx-add]').count() === 3 && await p.locator('[data-fx-nao]').count() === 1, await txt(p, '.overlay.open')); await geral(p, 'ficha de sugestão'); await foto(p, '09-ficha-sugestao');
  await p.locator('[data-fx-nao]').click(); await p.waitForTimeout(400); conf('Não é para mim tira da tela', nomeSug && !(await txt(p, '.hj-comeco .a')).includes(nomeSug));
  await p.locator('.toast-act').click(); await p.waitForTimeout(300); conf('Não é para mim tem volta', (await txt(p, '.hj-comeco .a')).includes(nomeSug));
  await p.locator('.hj-comeco .a [data-sug-ficha]').first().click(); await p.waitForTimeout(500); await p.locator('[data-fx-add="Assistindo"]').click(); await p.waitForTimeout(700);
  conf('ficha: adicionar troca para a completa', await p.locator('#fxStSel').inputValue().catch(()=> '') === 'Assistindo'); await foto(p, '10-ficha-minha'); await geral(p, 'ficha completa');
  conf('ficha: encosta embaixo', await p.evaluate(()=> Math.abs(document.querySelector('.dlg.ficha').getBoundingClientRect().bottom - innerHeight)) < 1);
  conf('ficha: um só status', await p.locator('#fxStatus').count() === 0);
  await p.selectOption('#fxStSel', 'Em Pausa'); await p.waitForTimeout(500); conf('ficha: status salva direto', await p.evaluate(()=> __db.titles.at(-1).status) === 'Em Pausa');
  await p.locator('.toast-act').click(); await p.waitForTimeout(500); conf('ficha: status desfaz', await p.evaluate(()=> __db.titles.at(-1).status) === 'Assistindo'); await geral(p, 'ficha desfeita');
  await fim(p);
  },
  async ()=>{ let p;
  /* 5. Descobrir */
  p = await abrir(BASE); await p.evaluate(()=> setTab('descobrir')); await p.waitForTimeout(1200);
  const fil = await p.evaluate(()=> [...document.querySelectorAll('#dgCorpo .dc-fh h3')].map(x=> x.textContent)); conf('Descobrir: fileiras com motivo', ['Em Netflix','O que seus amigos viram','Brasileiros','Curtos para hoje','Em alta','Em breve'].every(x=> fil.includes(x)), fil.join(', '));
  await geral(p, 'Descobrir'); await foto(p, '11-descobrir');
  await p.locator('#dgCorpo [data-dc-add]').first().click(); await p.waitForTimeout(500); conf('Descobrir: + Quero ver troca só o cartão', await p.locator('#dgCorpo .dc-ja .selo').count() >= 1); 
  await p.locator('.toast-act').click(); await p.waitForTimeout(400); conf('Descobrir: Desfazer devolve o botão', await p.locator('#dgCorpo .dc-ja').count() === 0 && await p.evaluate(()=> __db.titles.length) === 5);
  await p.locator('#dgCorpo [data-dc-av]').first().scrollIntoViewIfNeeded(); await p.locator('#dgCorpo [data-dc-av]').first().click(); await p.waitForTimeout(400); conf('Descobrir: avisar liga', await p.locator('.dc-av.on').count() >= 1 && /Aviso ligado para (Filme|Série)/.test(await txt(p, '#toast')), await txt(p, '#toast'));
  const idF = await p.evaluate(()=> document.querySelector('#dgCorpo [data-dc-av]').dataset.dcAv); await p.locator(`#dgCorpo [data-dc-ficha="${idF}"]`).first().click(); await p.waitForTimeout(700);
  conf('ficha de lançamento: Quero ver e Avisar', await p.locator('.fx-ac [data-fx-add]').count() === 1 && await p.locator('[data-fx-avisar]').count() === 1 && /No Brasil em|Estreia em/.test(await txt(p, '.overlay.open')), await txt(p, '.overlay.open')); await foto(p, '12-ficha-lancamento'); await geral(p, 'ficha de lançamento');
  await p.evaluate(()=> fecharDialogo()); await p.waitForTimeout(300);
  for(const o of ['br','us','asia','anime']){ await p.locator(`[data-dgo="${o}"]`).click(); await p.waitForTimeout(500); conf(`Descobrir: origem ${o}`, await p.locator('#dgCorpo .dc-it').count() >= 9); }
  conf('Descobrir: Ásia sem animação, anime em japonês', p.tm.some(x=> /KR%7CCN|KR\|CN/.test(x) && /without_genres=16/.test(x)) && p.tm.some(x=> /with_original_language=ja/.test(x) && /with_genres=16/.test(x)));
  await foto(p, '13-origem'); const n1 = await p.locator('#dgCorpo .dc-it').count(); await p.locator('[data-dg-mais]').click(); await p.waitForTimeout(500);
  const ids = await p.evaluate(()=> [...document.querySelectorAll('.dc-grade [data-dc-ficha]')].map(x=> x.dataset.dcFicha)); conf('Descobrir: Carregar mais sem repetir', ids.length > n1 && new Set(ids).size === ids.length, `${n1} ${ids.length}`);
  await p.locator('#dgFiltros').click(); await p.waitForTimeout(300); await foto(p, '14-filtros-descobrir'); await geral(p, 'filtros do Descobrir'); await p.locator('.overlay.open [data-v="movie"]').click(); await p.evaluate(()=> fecharDialogo()); await p.waitForTimeout(500);
  p.semTmdb = true; await p.evaluate(()=>{ DG.cache = {}; DG.origem = ''; DG.tipo = 'todos'; renderDescobrir(); }); await p.waitForTimeout(700); conf('Descobrir sem internet: explica e deixa tentar', await p.locator('[data-dg-denovo]').count() === 1, await txt(p, '#dgCorpo')); 
  p.semTmdb = false; await p.locator('[data-dg-denovo]').click(); await p.waitForTimeout(900); conf('Descobrir: tentar de novo volta', await p.locator('#dgCorpo .dc-it').count() > 20); await geral(p, 'Descobrir depois do erro');
  await fim(p);
  },
  async ()=>{ let p;
  /* 6. lista cheia: Quero muito, filtros, ordem */
  p = await abrir(MUITOS); await geral(p, 'lista cheia'); await foto(p, '15-hoje-cheio');
  conf('Quero muito escondido sem marcados', !(await p.locator('.qm').isVisible().catch(()=> false)));
  await p.locator('.tl-cor[data-muito]').first().click(); await p.waitForTimeout(500); conf('Quero muito: avisa o efeito', /primeiro/.test(await txt(p, '#toast')), await txt(p, '#toast'));
  await p.locator('.tw-nav [data-nav="lista"]').click(); await p.waitForTimeout(700); await foto(p, '16-lista'); await geral(p, 'Minha lista');
  await p.fill('#search', 'teste 1'); await p.waitForTimeout(500); const d = await p.evaluate(()=> document.querySelector('#grid').getBoundingClientRect().top - document.querySelector('#search').getBoundingClientRect().bottom); conf('busca na lista: resultado logo abaixo', d < 260, d); await foto(p, '17-lista-busca'); await geral(p, 'busca na lista');
  await fim(p);
  },
  async ()=>{ let p;
  /* 7. erro de rede na abertura */
  p = await abrir(BASE, { falha:true }); conf('sem rede: não finge lista vazia', /Não consegui carregar sua lista/.test(await txt(p, '#hoje')), await txt(p, '#hoje')); await geral(p, 'sem rede'); await foto(p, '18-sem-rede');
  await p.evaluate(()=> window.__falha = false); await p.locator('[data-hj-recarregar]').click(); await p.waitForTimeout(500); conf('sem rede: tentar de novo recupera', await p.evaluate(()=> shows.length) === 5); 
  await p.evaluate(()=> window.__falha = true); await p.locator('.hj-comeco .a [data-sug-add]').first().click(); await p.waitForTimeout(400); conf('erro ao salvar: diz e não some nada', /Não consegui adicionar/.test(await txt(p, '#toast')) && await p.evaluate(()=> shows.length) === 5); await geral(p, 'erro ao salvar'); await fim(p);
  },
  async ()=>{ let p;
  /* 8. amigos: várias novidades no mesmo dia, uma já na lista */
  p = await abrir(BASE); await p.evaluate(()=>{ const h = new Date().toISOString(); window.__at = [['a1','Dark'],['a2','Silo'],['a3','Severance'],['a4','Fleabag'],['a5','Chernobyl']].map(([id, titulo], i)=> ({ id, titulo, tipo:'concluiu', title_id:'t' + i, user_id:'d1', nome:'Diéville', created_at:h, imagem_url:`https://image.tmdb.org/t/p/w500/${i + 60}.jpg` })); const s = document.createElement('script'); s.textContent = `novFeed=window.__at;carregarNovidadesAmigos=async()=>{novFeed=window.__at};setTab('amigos')`; document.head.append(s); }); await p.waitForTimeout(900);
  conf('amigos: um cartão com 3 capas', await p.locator('#amTopo .am-gr .am-gi').count() === 3, await txt(p, '#amTopo')); conf('amigos: quem já tem vê a situação', await p.locator('#amTopo .am-gi .selo').count() === 1); conf('amigos: resumo conta', /terminou 5 títulos/.test(await txt(p, '#amTopo')), await txt(p, '#amTopo'));
  await geral(p, 'amigos'); await foto(p, '19-amigos'); await p.locator('[data-am-tudo]').click(); await p.waitForTimeout(200); conf('amigos: Ver os 5', await p.locator('#amTopo .am-gi').count() === 5); await fim(p);
  },
  async ()=>{ let p;
  /* 9. tamanhos */
  for(const [w, h] of [[320, 640],[360, 740],[820, 1180],[1180, 820],[1440, 900]]) for(const [nome, t] of [['começo', []],['início', BASE],['cheio', MUITOS]]){
    p = await abrir(t, { w, h }); await geral(p, `${nome} ${w}`); await foto(p, `t-${w}-${nome}`);
    if(nome === 'início'){ await p.evaluate(()=> showToast('Um título com o nome bem comprido para testar entrou em Quero ver', { acao:'Desfazer' })); await p.waitForTimeout(350); const r = await p.evaluate(()=>{ const t = document.getElementById('toast').getBoundingClientRect(), n = document.querySelector('.tw-nav').getBoundingClientRect(); return { l:t.left, r:innerWidth - t.right, cobre: !(t.right <= n.left || t.left >= n.right || t.bottom <= n.top || t.top >= n.bottom), w:t.width }; }); conf(`aviso ${w}: dentro da tela e sem cobrir o menu`, r.l >= 16 && r.r >= 16 && !r.cobre && r.w <= 480, JSON.stringify(r)); await foto(p, `t-${w}-aviso`);
      const menu = await p.evaluate(()=> [...document.querySelectorAll('.tw-nav .nv-i span')].every(s=> s.scrollWidth <= s.parentElement.clientWidth && s.getClientRects().length && s.getBoundingClientRect().height < 24)); conf(`menu ${w}: nomes em uma linha`, menu); await p.evaluate(()=> setTab('descobrir')); await p.waitForTimeout(700); await geral(p, `Descobrir ${w}`); }
    await fim(p); }
  },
  async ()=>{ let p;
  /* 10. versão nova */
  p = await abrir(BASE); await p.evaluate(()=> mostrarVersaoNova()); await p.waitForTimeout(200); conf('versão nova: aparece uma vez com Atualizar', await p.locator('#versaoNova [data-atualizar]').isVisible()); await foto(p, '20-versao'); await geral(p, 'versão nova'); await fim(p);
  },
  ];
  /* As partes não dependem uma da outra: rodam juntas, quatro por vez. Uma parte que quebra não esconde as outras. */
  const fila = partes.map((f, i)=> [i + 1, f]).filter(([i])=> !process.env.PARTE || process.env.PARTE.split(',').includes(String(i)));
  await Promise.all([1, 2, 3, 4].map(async ()=>{ for(let x; (x = fila.shift());) try{ await x[1](); }catch(e){ conf(`parte ${x[0]} parou`, false, e.message.split('\n').slice(0, 4).join(' ')); } }));
  console.log(`${ok} passaram, ${falhou} falharam`); await b.close(); srv.close(); process.exit(falhou ? 1 : 0);
})().catch(e=>{ console.error(e); process.exit(2); });
