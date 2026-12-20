const C='hojin-__V__',CORE=['./','index.html','boot.js?v=__V__','shell.js?v=__V__','riron.js?v=__V__','kmain.js?v=__V__','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('hojin-')&&k!==C&&k!=='hojin-fonts'&&k!=='hojin-rel').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* fresh: ask the server every time (no-cache), so a just-published 版 is not hidden by the browser's own copy of index.html */
const net=(r,store,fresh)=>fetch(fresh?new Request(r.url,{cache:'no-cache',credentials:'same-origin'}):r).then(res=>{if(res.ok){const cp=res.clone();caches.open(store).then(c=>c.put(r,cp))}return res});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
if(u.origin===location.origin){const rel=u.pathname.includes('/r/'),store=rel?'hojin-rel':C;
if(r.mode==='navigate'||u.pathname.endsWith('/versions.json')){e.respondWith(net(r,store,true).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match(rel?r.url.replace(/[?#].*$/,'')+'index.html':'index.html'))));return}
e.respondWith(caches.match(r).then(m=>m||net(r,store)));return}
if(u.host==='fonts.googleapis.com'||u.host==='fonts.gstatic.com'){e.respondWith(caches.open('hojin-fonts').then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{c.put(r,res.clone());return res}))))}});
