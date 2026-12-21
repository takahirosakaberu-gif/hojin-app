(()=>{
const V='__V__',LSR='hojin-riron-v1',LSK='hojin-keisan-v1';
const K={gh:'hj-gh',content:'hj-content',sha:'hj-sha',last:'hj-last',pend:'hj-pend'};
const $=s=>document.querySelector(s);
const IN_REL=/\/r\/\d+\/(index\.html)?$/.test(location.pathname),ROOT=new URL(IN_REL?'../../':'./',location.href).href,PIN='hj-pin';
const ST=Storage.prototype.setItem;
const raw=(k,v)=>{try{ST.call(localStorage,k,v)}catch(e){}};
const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const put=(k,v)=>raw(k,JSON.stringify(v));
const pad=n=>String(n).padStart(2,'0');
const stamp=t=>{const d=new Date(t);return (d.getMonth()+1)+'/'+d.getDate()+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
const b64e=s=>{const b=new TextEncoder().encode(s);let x='';for(let i=0;i<b.length;i+=0x8000)x+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(x)};
const b64d=s=>{const x=atob(String(s).replace(/\s/g,''));const b=new Uint8Array(x.length);for(let i=0;i<x.length;i++)b[i]=x.charCodeAt(i);return new TextDecoder().decode(b)};
const timeout=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);
function api(path,opt={},cfg){const c=cfg||get(K.gh);return fetch('https://api.github.com/repos/'+encodeURIComponent(c.owner)+'/'+encodeURIComponent(c.repo)+'/contents/'+path,{method:opt.method||'GET',body:opt.body,keepalive:!!opt.keepalive,cache:'no-store',headers:Object.assign({'Authorization':'Bearer '+c.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},opt.headers||{})})}
async function readFile(path,cfg){const r=await api(path,{},cfg);if(r.status===404)return null;if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e}const j=await r.json();let t;if(j.content&&j.encoding==='base64')t=b64d(j.content);else{const r2=await api(path,{headers:{Accept:'application/vnd.github.raw'}},cfg);t=await r2.text()}return{sha:j.sha,data:JSON.parse(t)}}
// --- status
let state='ok',err='';
function status(s,e){state=s;err=e||'';const b=$('#sync');if(!b)return;const l=get(K.last);b.className=s;b.textContent=s==='ok'?'☁︎ '+(l?stamp(l):'—'):s==='pend'?'☁︎ 待機中':s==='busy'?'☁︎ 送信中':s==='off'?'☁︎ オフライン':'☁︎ 未バックアップ'}
// --- push
let pt=null,pushing=false,again=false;
function schedule(ms){raw(K.pend,String(Date.now()));if(state!=='busy')status('pend');clearTimeout(pt);pt=setTimeout(()=>push(false),ms==null?3000:ms)}
async function push(hidden){clearTimeout(pt);if(!get(K.gh))return;if(pushing){again=true;return}if(!navigator.onLine){status('off');return}
pushing=true;status('busy');try{const txt=JSON.stringify({v:1,saved:Date.now(),app:V,r:get(LSR),k:get(LSK)});const content=b64e(txt);
const send=sha=>api('data.json',{method:'PUT',keepalive:hidden&&content.length<60000,body:JSON.stringify({message:'記録 '+stamp(Date.now()),content,sha:sha||undefined})});
let r=await send(localStorage.getItem(K.sha));
if(r.status===409||r.status===422){const cur=await readFile('data.json').catch(()=>null);r=await send(cur&&cur.sha)}
if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e}
const j=await r.json();raw(K.sha,j.content.sha);localStorage.removeItem(K.pend);raw(K.last,String(Date.now()));status('ok')}
catch(e){status(navigator.onLine?'err':'off',e.status===401?'トークンが無効か期限切れです':e.status===403||e.status===404?'リポジトリに書き込めません（トークンの権限を確認してください）':String(e.message||e))}
finally{pushing=false;if(again){again=false;push(false)}}}
Storage.prototype.setItem=function(k,v){if(window.__hjBlock&&this===localStorage&&(k===LSR||k===LSK))return;ST.call(this,k,v);if(this===localStorage&&(k===LSR||k===LSK)&&window.HJBOOT)schedule()};
addEventListener('online',()=>{if(localStorage.getItem(K.pend))push(false)});
addEventListener('offline',()=>status('off'));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&localStorage.getItem(K.pend))push(true);else if(document.visibilityState==='visible'&&localStorage.getItem(K.pend))schedule(500)});
// --- merge remote into local (newer wins per module)
function merge(d){if(!d)return;[[LSR,d.r],[LSK,d.k]].forEach(([key,o])=>{if(!o)return;const l=get(key);if(!l||(o.saved||0)>(l.saved||0))put(key,o)})}
async function pull(cfg){const c=await readFile('content.json',cfg);if(!c)throw Object.assign(new Error('content.json がありません'),{status:404});put(K.content,c.data);const d=await readFile('data.json',cfg);if(d){raw(K.sha,d.sha);merge(d.data);const l=[get(LSR),get(LSK)].map(x=>x&&x.saved||0),rs=[d.data.r,d.data.k].map(x=>x&&x.saved||0);if(l[0]>rs[0]||l[1]>rs[1])raw(K.pend,String(Date.now()))}}
// --- launch app
function load(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src+'?v='+V;s.onload=res;s.onerror=()=>rej(new Error(src));document.body.appendChild(s)})}
async function launch(){const c=get(K.content);window.HJBOOT={CH:c.CH,P:c.P,QM:c.QM,QC:c.QC,RK:c.RK||{},RKN:c.RKN||{},r:get(LSR)||{},k:get(LSK)||{v:1,t:{},saved:0}};
document.body.classList.remove('booting');$('#setup').hidden=true;
try{await load('shell.js');await load('riron.js');await load('kmain.js')}catch(e){document.body.classList.add('booting');$('#splash').innerHTML='<p>アプリを読み込めませんでした。電波のある場所で開き直してください。</p>';return}
status(localStorage.getItem(K.pend)?'pend':'ok');if(localStorage.getItem(K.pend))schedule(1500)}
function showSetup(msg){document.body.classList.add('booting');$('#splash').hidden=true;$('#setup').hidden=false;const g=get(K.gh);if(g){$('#ghOwner').value=g.owner;$('#ghRepo').value=g.repo}if(msg)$('#setupMsg').textContent=msg}
$('#setup').addEventListener('submit',async e=>{e.preventDefault();const cfg={owner:$('#ghOwner').value.trim(),repo:$('#ghRepo').value.trim(),token:$('#ghToken').value.trim()};const m=$('#setupMsg');m.textContent='接続しています…';
try{await timeout(pull(cfg),15000);put(K.gh,cfg);m.textContent='';if(window.HJBOOT){location.reload();return}launch()}
catch(x){m.textContent=x.status===401?'トークンが正しくないか、期限が切れています。':x.status===404||x.status===403?'リポジトリが見つかりません。ユーザー名・リポジトリ名と、トークンの対象リポジトリ・権限（Contents の読み書き）を確認してください。':'接続できませんでした（'+(x.message||x)+'）。電波の状態を確認してください。'}});
// --- sync dialog
document.addEventListener('click',e=>{if(e.target.closest('#sync')){const d=$('#syncDlg'),g=get(K.gh),l=get(K.last);$('#sdRepo').textContent=g?g.owner+'/'+g.repo:'—';$('#sdLast').textContent=l?stamp(l):'まだありません';$('#sdState').textContent=state==='ok'?'最新の記録まで保存済み':state==='pend'||state==='busy'?'送信待ち':state==='off'?'オフライン（電波が戻ると自動で送ります）':'失敗：'+err;$('#sdVer').textContent='第'+V+'版'+(IN_REL?'（以前の版を使用中）':'');$('#rList').innerHTML='';$('#rsMsg').textContent='';rsArm=null;verList();d.showModal()}});
$('#sdClose').addEventListener('click',()=>$('#syncDlg').close());
$('#sdPush').addEventListener('click',async()=>{await push(false);$('#sdState').textContent=state==='ok'?'最新の記録まで保存済み':'失敗：'+(err||state);const l=get(K.last);$('#sdLast').textContent=l?stamp(l):'まだありません'});
$('#sdSetup').addEventListener('click',()=>{$('#syncDlg').close();if(window.HJ&&HJ.flush)HJ.flush(true);showSetup('トークンを入れ直してください。今の記録はこのiPadに残ったままです。')});
// --- versions
async function versions(){const r=await fetch(ROOT+'versions.json',{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function verList(){const el=$('#vList');try{const vs=await versions(),lat=vs.length?String(vs[0].v):V;el.innerHTML=vs.map(x=>{const v=String(x.v),cur=v===V;return '<button type="button" data-ver="'+v+'"'+(cur?' aria-current="true"':'')+'>第'+v+'版'+(v===lat?'（最新）':'')+(x.date?'　'+x.date:'')+(x.note?'　'+x.note:'')+(cur?'　← いま使用中':'')+'</button>'}).join('')||'<p class="sub">切り替えられる版はまだありません</p>'}catch(e){el.innerHTML='<p class="sub">版の一覧を読み込めませんでした（電波を確認してください）</p>'}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ver]');if(!b)return;const v=b.dataset.ver;if(v===V)return;let lat=null;try{lat=String((await versions())[0].v)}catch(x){}if(window.HJ&&HJ.flush)HJ.flush(true);if(v===lat){localStorage.removeItem(PIN);location.href=ROOT}else{raw(PIN,v);location.href=ROOT+'r/'+v+'/'}});
// --- restore records from GitHub history
let rsArm=null;
$('#rsOpen').addEventListener('click',async()=>{const el=$('#rList'),m=$('#rsMsg');m.textContent='読み込んでいます…';try{const c=get(K.gh);const r=await fetch('https://api.github.com/repos/'+encodeURIComponent(c.owner)+'/'+encodeURIComponent(c.repo)+'/commits?path=data.json&per_page=40',{cache:'no-store',headers:{'Authorization':'Bearer '+c.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});if(!r.ok)throw new Error('HTTP '+r.status);const cs=await r.json();el.innerHTML=cs.map((x,i)=>'<button type="button" data-rs="'+x.sha+'">'+stamp(Date.parse(x.commit.committer.date))+'　'+String(x.commit.message).replace(/[<>&]/g,'')+(i===0?'（いまの状態）':'')+'</button>').join('');m.textContent='戻したい時点を押してください（押したあと確認があります）。'}catch(x){m.textContent='履歴を読み込めませんでした（'+(x.message||x)+'）'}});
$('#rList').addEventListener('click',async e=>{const b=e.target.closest('[data-rs]');if(!b)return;const sha=b.dataset.rs,m=$('#rsMsg');if(rsArm!==sha){rsArm=sha;$('#rList').querySelectorAll('[data-rs]').forEach(x=>x.style.outline='');b.style.outline='3px solid var(--red)';m.textContent='「'+b.textContent+'」の状態に戻します。いまの状態も履歴に残るので、あとでまた戻せます。よければもう一度押してください。';return}
m.textContent='戻しています…';try{if(window.HJ&&HJ.flush)HJ.flush(true);await push(false);const r=await api('data.json?ref='+sha);if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();let t;if(j.content&&j.encoding==='base64')t=b64d(j.content);else{const r2=await api('data.json?ref='+sha,{headers:{Accept:'application/vnd.github.raw'}});t=await r2.text()}const d=JSON.parse(t);
window.__hjBlock=true;if(window.HJ)HJ.flush=()=>{};const now=Date.now();if(d.r){d.r.saved=now;raw(LSR,JSON.stringify(d.r))}if(d.k){d.k.saved=now;raw(LSK,JSON.stringify(d.k))}raw(K.pend,String(now));await push(false);location.reload()}catch(x){m.textContent='戻せませんでした（'+(x.message||x)+'）。記録は変わっていません。'}});
// --- pinned old version banner
if(IN_REL){if(localStorage.getItem(PIN)!==V){location.replace(ROOT+location.hash);return}const pb=document.createElement('div');pb.className='pinbar';pb.innerHTML='<span>第'+V+'版（以前の版）を使用中</span><button type="button">最新に戻す</button>';pb.querySelector('button').onclick=()=>{if(window.HJ&&HJ.flush)HJ.flush(true);localStorage.removeItem(PIN);location.href=ROOT};document.body.appendChild(pb)}
// --- start
if(!IN_REL&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
(async()=>{if(!IN_REL){const p=localStorage.getItem(PIN);if(p&&p!==V){try{const vs=await timeout(versions(),3000);if(vs.some(x=>String(x.v)===p)){location.replace(ROOT+'r/'+p+'/'+location.hash);return}localStorage.removeItem(PIN)}catch(e){location.replace(ROOT+'r/'+p+'/'+location.hash);return}}}
if(!get(K.gh)||!get(K.content)){showSetup();return}
if(navigator.onLine){try{await timeout(pull(),6000)}catch(e){if(e.status===401)status('err','トークンが無効か期限切れです')}}
launch().then(()=>{if(err)status('err',err)})})();
})();
