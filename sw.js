/* The Watchlist: service worker (23/12/2026)
   Página: rede primeiro (sempre a versão nova; sem rede, a última guardada).
   CSS e JS com ?v=: guardados, porque cada publicação muda o ?v=.
   Capas do TMDB: guardadas, no máximo 600 (as mais antigas saem). Dados do Supabase: nunca guardados aqui. */
const APP = 'tw-app-v2', CAPAS = 'tw-capas-v1';
self.addEventListener('install', ()=> self.skipWaiting());
self.addEventListener('activate', e=> e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(![APP, CAPAS].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));
async function limitar(nome, max){ const c = await caches.open(nome); const ks = await c.keys(); for(let i = 0; i < ks.length - max; i++) await c.delete(ks[i]); }
self.addEventListener('fetch', e=>{
  const r = e.request; if(r.method !== 'GET') return;
  const u = new URL(r.url);
  if(u.hostname === 'image.tmdb.org'){
    e.respondWith((async()=>{
      const c = await caches.open(CAPAS), hit = await c.match(r);
      if(hit) return hit;
      const res = await fetch(r);
      if(res.ok || res.type === 'opaque'){ c.put(r, res.clone()); limitar(CAPAS, 600); }
      return res;
    })());
    return;
  }
  if(u.origin !== location.origin) return;
  if(r.mode === 'navigate'){
    e.respondWith(fetch(r).then(res=>{ const cp = res.clone(); caches.open(APP).then(c=> c.put('/', cp)); return res; }).catch(()=> caches.match('/')));
    return;
  }
  if(u.search.includes('v=') || /\.(png|svg|webmanifest)$/.test(u.pathname)){
    e.respondWith(caches.open(APP).then(async c=>{ const hit = await c.match(r); if(hit) return hit; const res = await fetch(r); if(res.ok){ c.put(r, res.clone()); limitar(APP, 120); } return res; }));
  }
});
