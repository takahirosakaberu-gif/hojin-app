/* 偽物のGitHubで、iPad mini（縦 744×1133）の大きさで一通り動かす確認。
   使い方: python3 dev/build.py && node dev/tests/e2e.js [データの場所]
   データの場所を省くと dev/fixtures（仮データ）を使う。写真は dev/tests/shots/ に入る（git には入らない）。 */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),crypto=require('crypto');
const D=path.dirname(__dirname),REAL=!!process.argv[2],SRC=process.argv[2]||path.join(D,'fixtures'),SH=path.join(__dirname,'shots',REAL?'real':'kari');
fs.mkdirSync(SH,{recursive:true});
const files=new Map(),sha=b=>crypto.createHash('sha1').update(b).digest('hex');
for(const c of ['days','specials','images']){const p=path.join(SRC,c);if(fs.existsSync(p))for(const f of fs.readdirSync(p))files.set(c+'/'+f,fs.readFileSync(path.join(p,f)))}
files.set('README.md',Buffer.from('x'));
// 公開の場所と同じ形（/choho-app/ の下、r/1 と r/2、versions.json）を作る
const WEB=fs.mkdtempSync(path.join(require('os').tmpdir(),'choho-')),A=path.join(WEB,'choho-app'),V=fs.readFileSync(path.join(D,'VERSION'),'utf8').trim();
fs.cpSync(path.join(D,'out'),A,{recursive:true});
fs.mkdirSync(A+'/r/999',{recursive:true});for(const f of ['index.html','boot.js','app.js','style.css'])fs.writeFileSync(A+'/r/999/'+f,fs.readFileSync(A+'/'+f,'utf8').replace("const V='"+V+"'","const V='999'"));
fs.writeFileSync(A+'/versions.json',JSON.stringify([{v:+V,date:'1/3',note:'いまの版'},{v:999,date:'1/2',note:'前の版'}]));
const TY={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=path.join(WEB,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TY[path.extname(p)]||'text/plain'});r.end(fs.readFileSync(p))});
let ng=0;const check=(c,m)=>{console.log((c?'OK  ':'NG  ')+m);if(!c)ng++};
(async()=>{
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const URL0='http://127.0.0.1:'+srv.address().port+'/choho-app/';
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:744,height:1133},hasTouch:true,deviceScaleFactor:1,colorScheme:'light'});
const calls=[],H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};let failBlob=null;
await ctx.route('https://api.github.com/**',rt=>{const q=rt.request(),u=q.url();if(q.method()==='OPTIONS')return rt.fulfill({status:204,headers:H});calls.push(q.method()+' '+u);
  if(q.headers().authorization!=='Bearer GOOD')return rt.fulfill({status:401,headers:H,body:'{}'});if(!u.includes('/repos/x/choho-data/'))return rt.fulfill({status:404,headers:H,body:'{}'});
  if(u.includes('/git/trees/'))return rt.fulfill({headers:H,contentType:'application/json',body:JSON.stringify({tree:[...files].map(([p,c])=>({path:p,type:'blob',sha:sha(c)}))})});
  const s=u.split('/').pop(),f=[...files].find(([p,c])=>sha(c)===s);if(!f||f[0]===failBlob)return rt.fulfill({status:500,headers:H,body:''});rt.fulfill({headers:H,body:f[1],contentType:'application/octet-stream'})});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,rt=>REAL?rt.continue():rt.abort());
const pg=await ctx.newPage(),errs=[];pg.on('pageerror',e=>errs.push(String(e)));
const w=ms=>pg.waitForTimeout(ms),txt=s=>pg.innerText(s),shot=(n,o)=>pg.screenshot({path:SH+'/'+n+'.png',timeout:15000,...o});
const wide=async m=>check(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'横にはみ出さない：'+m);
const days=[...files.keys()].filter(f=>f.startsWith('days/')).sort(),last=days[days.length-1].slice(5,15),md=d=>{const [,m,x]=d.split('-').map(Number);return m+'月'+x+'日'};
await pg.goto(URL0);await pg.evaluate(()=>caches.open('hojin-1'));await w(500);await shot('1_setup');
await pg.fill('#ghOwner','x');await pg.fill('#ghToken','BAD');await pg.click('.go');await w(500);check((await txt('#setupMsg')).includes('トークンが正しくない'),'間違ったトークンでエラー表示');
await pg.fill('#ghToken','GOOD');await pg.fill('#ghRepo','nai');await pg.click('.go');await w(500);check((await txt('#setupMsg')).includes('リポジトリが見つかりません'),'間違ったリポジトリ名でエラー表示');
await pg.fill('#ghRepo','choho-data');await pg.click('.go');await pg.waitForSelector('.mast');await w(1500);await shot('2_ichimen');await shot('2_ichimen_all',{fullPage:true});
check((await txt('.edition')).includes(md(last)),'一面に最新の号');check(await pg.locator('.trend svg').count()>0,'推移グラフ');if(!REAL)check(await pg.locator('.mapfig svg path').count()===1&&await pg.evaluate(()=>document.querySelector('.mapfig svg path').getAttribute('d').length>500),'地図');
check(/\d+:\d+/.test(await txt('#sync')),'☁︎に受け取り時刻');await wide('一面');
if(!REAL){check(await pg.evaluate(()=>[...document.querySelectorAll('img[data-img]')].every(i=>i.src.startsWith('blob:')&&i.naturalWidth>0)),'写真を表示');check(await pg.locator('#spb .spban').count()===1,'特別版の案内');check(!(await pg.innerHTML('#app')).includes('<b>記号</b>'),'記事中の記号は文字として表示')}
const box=await pg.evaluate(()=>{const r=document.querySelector('header.bar').getBoundingClientRect();return[r.top,r.left,r.width,innerWidth]});check(box[0]===0&&box[1]===0&&box[2]===box[3],'上の帯が最上部から横幅いっぱい');
check(await pg.evaluate(()=>[...document.querySelectorAll('header .nb,#sync')].every(e=>e.getBoundingClientRect().height>=44)),'上のボタンは44px以上');
await pg.click('.top h2 a');await w(400);await shot('3_kiji');check(await pg.locator('.story h1').count()===1,'記事ページ');await wide('記事');await pg.click('#back');await w(300);check(await pg.locator('.mast').count()===1,'戻るで一面へ');
await pg.click('#n-sum');await w(400);await shot('4_youyaku');check((await txt('.ph h1')).startsWith('要約版'),'要約版');await wide('要約版');
await pg.click('#n-arc');await w(400);check(await pg.locator('.arc li').count()===days.length,'過去の号が全部並ぶ（'+days.length+'）');await pg.fill('#q',REAL?'路線価':'仮の一行まとめ1');await w(300);await shot('5_kako');const n=await pg.locator('.arc a').count();check(n>0&&n<days.length,'過去の号の検索 '+n+'件');
await pg.click('#n-sp');await w(300);check(await pg.locator('.arc a').count()>0,'特別版の一覧');await pg.locator('.arc a').first().click();await w(500);await shot('6_tokubetsu');check(await pg.locator('.fig svg').count()>0,'特別版のグラフ');await wide('特別版');
await pg.click('#sync');await w(400);await shot('7_kumo');check((await txt('#sdNew')).includes(md(last))&&await pg.locator('#vList button').count()===2,'☁︎の画面');await pg.click('#sdSetup');await w(200);await pg.click('#suCancel');await w(200);check(await pg.isVisible('main'),'設定のやり直しを途中でやめられる');
// 新しい号・直し・削除
await pg.goto(URL0+'#');await pg.waitForSelector('.mast');await w(500);let c0=calls.length;await pg.reload();await pg.waitForSelector('.mast');await w(700);check(calls.length-c0===1,'2回目からは変わった分だけ受け取る');
const nd='2027-12-31',base=JSON.parse(files.get(days[0]));files.set('days/'+nd+'.json',Buffer.from(JSON.stringify({...base,date:nd})));files.set('days/2027-12-30.json',Buffer.from('{こわれた'));const gone=days[0];const keep=files.get(gone);files.delete(gone);
await pg.click('#sync');await pg.click('#sdPull');await w(900);check((await txt('.edition')).includes('12月31日'),'新しい号が開いたまま届く');check((await txt('#sdState')).includes('1件'),'壊れた号があっても他は届き、知らせる');files.delete('days/2027-12-30.json');await pg.click('#sdPull');await w(700);check((await txt('#sdState')).includes('受け取り済み')&&(await txt('#sdNew')).includes('全'+days.length+'号'),'直れば元どおり・消した号は消える');await pg.click('#sdClose');files.set(gone,keep);
// 電波なし
await ctx.setOffline(true);await pg.reload();await pg.waitForSelector('.mast');await w(700);check((await txt('#sync')).includes('オフライン')&&await pg.locator('.trend svg').count()>0,'電波なしでも読める');if(!REAL)check(await pg.locator('.mapfig svg').count()>0,'電波なしでも地図');await ctx.setOffline(false);await w(800);check(!(await txt('#sync')).includes('オフライン'),'電波が戻ると受け取る');
// 版
await pg.click('#sync');await w(300);await pg.click('[data-ver="999"]');await pg.waitForURL('**/r/999/**');await pg.waitForSelector('.mast');check(pg.url().includes('/r/999/')&&await pg.isVisible('.pinbar'),'以前の版へ切り替え');await shot('8_mae');await pg.goto(URL0);await pg.waitForURL('**/r/999/**');await pg.waitForSelector('.pinbar');check(pg.url().includes('/r/999/'),'開き直しても以前の版のまま');await pg.click('.pinbar button');await pg.waitForURL(u=>!u.pathname.includes('/r/'));await pg.waitForSelector('.mast');await w(300);check(!pg.url().includes('/r/'),'最新に戻る');
check(await pg.evaluate(async()=>(await caches.keys()).includes('hojin-1')),'ほかのアプリの保存に触らない');
await pg.setViewportSize({width:1133,height:744});await w(500);await shot('9_yoko');await wide('横向き');await pg.setViewportSize({width:390,height:844});await w(500);await shot('10_iphone');await wide('iPhone');await pg.setViewportSize({width:744,height:1133});await pg.emulateMedia({colorScheme:'dark'});await w(400);await shot('11_yoru');
check(calls.every(c=>c.startsWith('GET ')),'GitHubへは読み取りだけ');check(!errs.length,'エラーなし '+errs.join(' / '));
await b.close();srv.close();fs.rmSync(WEB,{recursive:true});console.log(ng?'失敗 '+ng+'件':'すべて成功');process.exit(ng?1:0)})().catch(e=>{console.error(e);process.exit(1)});
