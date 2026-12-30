/* オフライン用。周回表（hojin-）・Eques（eques-）と同じ住所なので、choho- 以外の保存には触らない */
const C='choho-__V__',KEEP=[C,'choho-fonts','choho-rel'];
const CORE=['./','index.html','style.css?v=__V__','boot.js?v=__V__','app.js?v=__V__','world.json','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('choho-')&&!KEEP.includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const net=(r,store,fresh)=>fetch(fresh?new Request(r.url,{cache:'no-cache',credentials:'same-origin'}):r).then(res=>{if(res.ok){const cp=res.clone();caches.open(store).then(c=>c.put(r,cp))}return res});
const hit=(store,r,o)=>caches.open(store).then(c=>c.match(r,o));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
if(u.origin===location.origin){const rel=u.pathname.includes('/r/'),store=rel?'choho-rel':C;
if(r.mode==='navigate'||u.pathname.endsWith('/versions.json')){e.respondWith(net(r,store,true).catch(()=>hit(store,r,{ignoreSearch:true}).then(m=>m||(rel?Response.error():hit(C,'index.html')))));return}
e.respondWith(hit(store,r).then(m=>m||net(r,store)));return}
if(u.host==='fonts.googleapis.com'||u.host==='fonts.gstatic.com')e.respondWith(hit('choho-fonts',r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open('choho-fonts').then(c=>c.put(r,cp))}return res})))});
