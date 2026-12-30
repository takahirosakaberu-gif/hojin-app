/* 起動・初回設定・記事の受け取り（GitHub → 端末の中）・版の切り替え。
   このアプリは読むだけ。GitHub への書き込みは一切しない。
   同じ住所（github.io）に周回表・Eques も載っているので、保存の名前はすべて choho で始める。 */
(()=>{
const V='__V__',LS={gh:'choho-gh',last:'choho-last',pin:'choho-pin'};
const $=s=>document.querySelector(s);
const IN_REL=/\/r\/\d+\/(index\.html)?$/.test(location.pathname),ROOT=new URL(IN_REL?'../../':'./',location.href).href;
const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const stamp=t=>{const d=new Date(t);return (d.getMonth()+1)+'/'+d.getDate()+' '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')};
const timeout=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);

// --- 端末の中の保存場所（IndexedDB）。使えないときはメモリだけで動く
let idb=null;const mem=new Map();   // path -> {path,sha,data|blob}
const openDb=()=>new Promise((ok,ng)=>{const q=indexedDB.open('choho',1);q.onupgradeneeded=()=>q.result.createObjectStore('files',{keyPath:'path'});q.onsuccess=()=>ok(q.result);q.onerror=()=>ng(q.error)});
const tx=(mode,fn)=>new Promise((ok,ng)=>{if(!idb)return ok();const t=idb.transaction('files',mode),r=fn(t.objectStore('files'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>ng(t.error)});
async function loadLocal(){try{idb=await timeout(openDb(),5000);(await tx('readonly',s=>s.getAll())||[]).forEach(f=>mem.set(f.path,f))}catch(e){idb=null}}
async function save(f){mem.set(f.path,f);try{await tx('readwrite',s=>s.put(f))}catch(e){}}
async function drop(path){mem.delete(path);try{await tx('readwrite',s=>s.delete(path))}catch(e){}}
async function wipe(){mem.clear();try{await tx('readwrite',s=>s.clear())}catch(e){}}

// --- 画面側（app.js）から見た読み出し口。変わったときだけ知らせる
const subs=new Set();
const listen=(read,cb)=>{let sig=null;const run=()=>{const r=read(),s=r.map(f=>f.path+f.sha).join();if(s!==sig){sig=s;cb(r)}};subs.add(run);queueMicrotask(()=>{if(subs.has(run))run()});return()=>subs.delete(run)};
const notify=()=>[...subs].forEach(f=>f());
const snap=f=>({exists:!!f,data:()=>f&&f.data});
const OPS={'==':(a,b)=>a===b,'<':(a,b)=>a<b,'<=':(a,b)=>a<=b,'>':(a,b)=>a>b};
function query(col,w,o,n){
  const read=()=>{let r=[...mem.values()].filter(f=>f.path.startsWith(col+'/')&&w.every(([k,op,v])=>OPS[op](f.data[k],v)));
    if(o)r.sort((a,b)=>(a.data[o[0]]<b.data[o[0]]?-1:a.data[o[0]]>b.data[o[0]]?1:0)*(o[1]==='desc'?-1:1));return n?r.slice(0,n):r};
  const res=r=>({docs:r.map(snap),empty:!r.length});
  return{where:(...c)=>query(col,[...w,c],o,n),orderBy:(k,d)=>query(col,w,[k,d],n),limit:x=>query(col,w,o,x),get:async()=>res(read()),onSnapshot:cb=>listen(read,r=>cb(res(r)))};
}
window.CHDB={collection:c=>query(c,[],null,0),doc:p=>({onSnapshot:cb=>listen(()=>{const f=mem.get(p+'.json');return f?[f]:[]},r=>cb(snap(r[0])))})};
const urls=new Map();
window.CHBOOT={
  world:()=>fetch(ROOT+'world.json').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}),
  fillImages:el=>el.querySelectorAll('img[data-img]').forEach(im=>{const p=im.dataset.img,f=mem.get(p);if(!f||!f.blob){(im.closest('figure')||im).hidden=true;return}
    const k=p+f.sha;if(!urls.has(k))urls.set(k,URL.createObjectURL(f.blob));im.src=urls.get(k)})};

// --- GitHub から受け取る
const api=async(path,accept,cfg)=>{const r=await fetch('https://api.github.com/repos/'+encodeURIComponent(cfg.owner)+'/'+encodeURIComponent(cfg.repo)+path,{cache:'no-store',headers:{'Authorization':'Bearer '+cfg.token,'Accept':accept,'X-GitHub-Api-Version':'2022-11-28'}});
  if(!r.ok)throw Object.assign(new Error('HTTP '+r.status),{status:r.status});return r};
const MIME={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
async function pull(cfg,onProgress,onTree){
  const tree=(await (await timeout(api('/git/trees/HEAD?recursive=1','application/vnd.github+json',cfg),20000)).json()).tree
    .filter(x=>x.type==='blob'&&/^((days|specials)\/[\w-]+\.json|images\/[\w.\-]+\.(jpe?g|png|webp))$/.test(x.path));
  if(onTree)await onTree();
  const have=new Set(tree.map(x=>x.path));for(const p of [...mem.keys()])if(!have.has(p))await drop(p);
  const key=x=>x.path.replace(/^\D*/,'');
  const todo=tree.filter(x=>(mem.get(x.path)||{}).sha!==x.sha).sort((a,b)=>key(a)<key(b)?1:-1);   // 新しい号から
  let done=0,bad=0,first=null;const one=async()=>{for(let x;(x=todo.shift());){try{
      const r=await timeout(api('/git/blobs/'+x.sha,'application/vnd.github.raw+json',cfg),30000),ext=x.path.split('.').pop().toLowerCase();
      if(ext==='json'){const data=JSON.parse(await r.text());if(!data||typeof data.date!=='string')throw new Error('記事の形が違います：'+x.path);await save({path:x.path,sha:x.sha,data})}
      else await save({path:x.path,sha:x.sha,blob:new Blob([await r.arrayBuffer()],{type:MIME[ext]})});
    }catch(e){bad++;first=first||e}
    done++;if(onProgress)onProgress(done,total)}};
  const total=todo.length;await Promise.all([1,2,3,4,5,6].map(one));
  if(bad)throw Object.assign(new Error(bad+'件を受け取れませんでした（'+first.message+'）'),{status:first.status});
  return total;
}
const why=e=>e.status===401?'トークンが正しくないか、期限が切れています。「接続設定をやり直す」から入れ直してください。':e.status===404||e.status===403?'リポジトリが見つかりません。ユーザー名・リポジトリ名と、トークンの対象リポジトリ・権限（Contents）を確認してください。':e.status===409?'リポジトリがまだ空です。':'受け取れませんでした（'+(e.message||e)+'）。電波の状態を確認してください。';

// --- 状態の表示（右上の ☁︎）
let state='ok',err='',running=null;
function status(s,e){state=s;err=e||'';const b=$('#sync'),l=get(LS.last);b.className=s;b.innerHTML='☁︎'+(s==='err'?'！':'')+'<span> '+(s==='busy'?'確認中':s==='off'?'オフライン':s==='err'?'受け取れません':l?stamp(l):'—')+'</span>';b.setAttribute('aria-label','記事の受け取り：'+(s==='err'?'失敗':s==='off'?'オフライン':s==='busy'?'確認中':'最新'));if($('#syncDlg').open)fillDlg()}
function sync(){if(running)return running;const cfg=get(LS.gh);if(!cfg)return Promise.resolve();if(!navigator.onLine){status('off');return Promise.resolve()}
  status('busy');return running=pull(cfg,n=>{if(n===1||n%10===0)notify()}).then(()=>{put(LS.last,Date.now());notify();status('ok')},e=>{notify();status(navigator.onLine?'err':'off',why(e))}).finally(()=>{running=null})}
addEventListener('online',sync);addEventListener('offline',()=>status('off'));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&launched&&Date.now()-(get(LS.last)||0)>60000)sync()});

// --- 起動
let launched=false;
function launch(){return new Promise(ok=>{const s=document.createElement('script');s.src='app.js?v='+V;s.onload=()=>{launched=true;document.body.classList.remove('booting');$('#splash').hidden=$('#setup').hidden=true;window.dispatchEvent(new Event('resize'));ok(true)};
  s.onerror=()=>{$('#setup').hidden=true;$('#splash').hidden=false;$('#splash').innerHTML='<p>アプリを読み込めませんでした。電波のある場所で開き直してください。</p>';ok(false)};document.body.appendChild(s)})}
function showSetup(){document.body.classList.add('booting');$('#splash').hidden=true;$('#setup').hidden=false;const g=get(LS.gh);if(g){$('#ghOwner').value=g.owner;$('#ghRepo').value=g.repo}$('#suCancel').hidden=!launched;$('#setupMsg').textContent='';scrollTo(0,0)}
$('#suCancel').addEventListener('click',()=>{$('#setup').hidden=true;document.body.classList.remove('booting')});
$('#setup').addEventListener('submit',async e=>{e.preventDefault();const old=get(LS.gh),cfg={owner:$('#ghOwner').value.trim(),repo:$('#ghRepo').value.trim(),token:$('#ghToken').value.trim()},m=$('#setupMsg'),go=$('#setup .go');
  go.disabled=true;m.textContent='接続しています…';let connected=false;
  try{if(running)await running;
    await pull(cfg,(n,t)=>{m.textContent='記事を受け取っています… '+n+'／'+t},async()=>{connected=true;if(old&&(old.owner!==cfg.owner||old.repo!==cfg.repo))await wipe();put(LS.gh,cfg)});put(LS.last,Date.now())}
  catch(x){if(!connected||!mem.size){m.textContent=why(x).replace('「接続設定をやり直す」から入れ直してください。','');go.disabled=false;return}}
  $('#ghToken').value='';if(launched){location.reload();return}
  if(await launch())sync()});

// --- ☁︎ の画面
function fillDlg(){const g=get(LS.gh),l=get(LS.last),d=[...mem.values()].filter(f=>f.path.startsWith('days/')).map(f=>f.data.date).sort();
  $('#sdRepo').textContent=g?g.owner+'/'+g.repo:'—';$('#sdLast').textContent=l?stamp(l):'まだありません';$('#sdNew').textContent=d.length?d[d.length-1].replace(/^\d+-0?(\d+)-0?(\d+)$/,'$1月$2日')+'（全'+d.length+'号）':'—';
  $('#sdState').textContent=state==='ok'?'すべて受け取り済み':state==='busy'?'確認しています…':state==='off'?'オフライン（受け取り済みの号は読めます）':err;$('#sdVer').textContent='第'+V+'版'+(IN_REL?'（以前の版を使用中）':'')}
$('#sync').addEventListener('click',()=>{fillDlg();verList();$('#syncDlg').showModal()});
$('#sdClose').addEventListener('click',()=>$('#syncDlg').close());
$('#syncDlg').addEventListener('click',e=>{if(e.target===$('#syncDlg'))$('#syncDlg').close()});
$('#sdPull').addEventListener('click',sync);
$('#sdSetup').addEventListener('click',()=>{$('#syncDlg').close();showSetup()});

// --- 版の切り替え
async function versions(){const r=await fetch(ROOT+'versions.json',{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function verList(){const el=$('#vList');try{const vs=await versions(),lat=vs.length?String(vs[0].v):V;el.innerHTML=vs.map(x=>{const v=String(x.v),c=v===V;return '<button type="button" data-ver="'+esc(v)+'"'+(c?' aria-current="true"':'')+'>第'+esc(v)+'版'+(v===lat?'（最新）':'')+'　'+esc(x.date)+'　'+esc(x.note)+(c?'　← いま使用中':'')+'</button>'}).join('')||'<p>切り替えられる版はまだありません</p>'}catch(e){el.innerHTML='<p>版の一覧を読み込めませんでした（電波を確認してください）</p>'}}
$('#vList').addEventListener('click',async e=>{const b=e.target.closest('[data-ver]');if(!b||b.dataset.ver===V)return;const v=b.dataset.ver;let lat=null;try{lat=String((await versions())[0].v)}catch(x){}
  if(v===lat){localStorage.removeItem(LS.pin);location.href=ROOT}else{put(LS.pin,Number(v));location.href=ROOT+'r/'+v+'/'}});
const pin=get(LS.pin);
if(IN_REL){if(String(pin)!==V){location.replace(ROOT+location.hash);return}
  const p=document.createElement('div');p.className='pinbar';p.innerHTML='<span>第'+V+'版（以前の版）</span><button type="button">最新に戻す</button>';p.querySelector('button').onclick=()=>{localStorage.removeItem(LS.pin);location.href=ROOT};document.body.appendChild(p)}
else if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
try{navigator.storage.persist()}catch(e){}

(async()=>{
  if(!IN_REL&&pin&&String(pin)!==V){let ok=true;try{ok=(await timeout(versions(),3000)).some(x=>x.v===pin)}catch(e){}
    if(ok){location.replace(ROOT+'r/'+pin+'/'+location.hash);return}localStorage.removeItem(LS.pin)}
  await loadLocal();
  if(!get(LS.gh)){showSetup();return}
  status('ok');if(!mem.size)await sync();
  if(await launch())sync();
})();
})();
