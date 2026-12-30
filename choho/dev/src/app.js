(()=>{
const G=[
 {k:"iran",n:"イラン",full:"イラン問題",note:"意味"},{k:"world",n:"国際",full:"世界情勢",note:"なぜ重要か"},{k:"tax",n:"税",full:"税金",note:"実務上の影響"},
 {k:"rekishi",n:"歴史・哲学",full:"歴史・哲学",note:"なぜ面白いか"},{k:"good",n:"明るい話題",full:"明るい話題",note:"なぜ明るいか"},{k:"yorimichi",n:"寄り道",full:"今日の寄り道",note:"なぜ面白いか"},
 {k:"soto",n:"窓の外",full:"窓の外",note:"なぜ拾ったか"},{k:"chess",n:"チェス",full:"チェス",note:"見どころ",legacy:true}];
const KC={iran:"#9e3a24",world:"#285a8f",tax:"#356b3c",rekishi:"#6a4733",good:"#22715f",yorimichi:"#7d5c18",soto:"#6f3d7d",chess:"#4e5560"};
const GM=Object.fromEntries(G.map(g=>[g.k,g]));
const SPECIAL=["争点メーター","数字の確認"];
const WD=["日","月","火","水","木","金","土"];
const app=document.getElementById("app");
const db=window.CHDB;
let unsub=null,srcKey="",cur={days:[],loaded:false},route={},qv="";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const okUrl=u=>typeof u==="string"&&/^https:\/\//i.test(u);
function fmt(s){const [y,m,d]=String(s).split("-").map(Number);if(!d)return {md:esc(s),wd:"",full:esc(s)};const w=WD[new Date(y,m-1,d).getDay()];return {md:`${m}月${d}日`,wd:w,full:`${y}年（令和${y-2018}年）${m}月${d}日 ${w}曜日`}}
function first(t){t=String(t||"");const i=t.indexOf("。");return i>0?t.slice(0,i+1):t}
const shortOf=it=>it.short||first(it.body);
function items(d){return (Array.isArray(d.items)?d.items:[]).map((it,i)=>it?{...it,_i:i}:null).filter(Boolean)}
function regular(d){const o=G.map(g=>g.k);return items(d).filter(it=>!(it.genre==="iran"&&SPECIAL.includes(it.title))).sort((a,b)=>o.indexOf(a.genre)-o.indexOf(b.genre)||a._i-b._i)}
const specials=d=>items(d).filter(it=>it.genre==="iran"&&SPECIAL.includes(it.title));
const kv=k=>`--k:${KC[k]||KC.chess}`;
const href=(d,i)=>`#d-${esc(d.date)}${i==null?"":"-"+i}`;
const figs=sp=>sp.length?`<div class="box"><h3>数字と争点</h3><ul class="figs">${sp.map(it=>`<li><b>${esc(it.title)}</b>${String(it.body||"").split("／").map(esc).join("<br>")}</li>`).join("")}</ul></div>`:"";
const imgOk=im=>!!(im&&typeof im.src==="string"&&/^images\/[\w.\-]+$/.test(im.src));
function photo(im){
  if(!imgOk(im))return "";
  const cr=[im.credit,im.license].filter(Boolean).map(esc).join("／");
  const src=okUrl(im.source_url)?` <a href="${esc(im.source_url)}" target="_blank" rel="noopener">出典 ↗</a>`:"";
  return `<figure class="photo"><img data-img="${esc(im.src)}" alt="${esc(im.alt||im.caption||"")}"><figcaption>${esc(im.caption||"")}${cr?`　写真：${cr}`:""}${src}</figcaption></figure>`;
}
const thumb=(it,cls)=>imgOk(it.image)?`<img class="${cls||"thumb"}" data-img="${esc(it.image.src)}" alt="${esc(it.image.alt||it.image.caption||"")}">`:"";
let MAPS=[];
function mapOk(m){return m&&Array.isArray(m.bbox)&&m.bbox.length===4&&m.bbox.every(v=>isFinite(Number(v)))&&Number(m.bbox[2])>Number(m.bbox[0])&&Number(m.bbox[3])>Number(m.bbox[1])}
function mapBox(m){
  if(!mapOk(m))return "";
  const i=MAPS.push(m)-1;
  return `<div class="mapbox"><h3>${esc(m.title||"地図")}</h3><div class="mapfig" data-map="${i}"><span class="wait">地図を描いています…</span></div>${m.note?`<p class="mapnote">${esc(m.note)}</p>`:""}</div>`;
}
let WORLD=null;
function world(){
  if(!WORLD)WORLD=Promise.resolve().then(()=>window.CHBOOT.world()).then(t=>{
    const tr=t.transform||{scale:[1,1],translate:[0,0]},[kx,ky]=tr.scale,[dx,dy]=tr.translate;
    const arcs=t.arcs.map(a=>{let x=0,y=0;return a.map(p=>{x+=p[0];y+=p[1];return [x*kx+dx,y*ky+dy]})});
    const ring=r=>{const o=[];r.forEach(i=>{const a=i<0?arcs[~i].slice().reverse():arcs[i];a.forEach((p,j)=>{if(j||!o.length)o.push(p)})});return o};
    return t.objects.countries.geometries.map(g=>{const polys=g.type==="Polygon"?[g.arcs.map(ring)]:g.type==="MultiPolygon"?g.arcs.map(p=>p.map(ring)):[];if(!polys.length)return null;
      return polys.map(p=>{let w=180,s=90,e=-180,n=-90;p[0].forEach(([x,y])=>{if(x<w)w=x;if(x>e)e=x;if(y<s)s=y;if(y>n)n=y});return {rings:p,bb:[w,s,e,n]}})}).filter(Boolean).flat();
  }).catch(e=>{WORLD=null;throw e});
  return WORLD;
}
function drawMaps(){
  const els=[...document.querySelectorAll(".mapfig")]; if(!els.length)return;
  world().then(polys=>els.forEach(el=>{
    const m=MAPS[Number(el.dataset.map)]; if(!m||!document.body.contains(el))return;
    const [w,s,e,n]=m.bbox.map(Number),W=el.clientWidth,H=el.clientHeight; if(!W||!H)return;
    const k=Math.cos((s+n)/2*Math.PI/180),sx=W/((e-w)*k),sy=H/(n-s),sc=Math.min(sx,sy),ox=(W-(e-w)*k*sc)/2,oy=(H-(n-s)*sc)/2;
    const P=(x,y)=>[ox+(x-w)*k*sc,oy+(n-y)*sc];
    const d=polys.filter(p=>p.bb[2]>=w-2&&p.bb[0]<=e+2&&p.bb[3]>=s-2&&p.bb[1]<=n+2).map(p=>p.rings.map(r=>r.map(([x,y],j)=>{const q=P(x,y);return (j?"L":"M")+q[0].toFixed(1)+","+q[1].toFixed(1)}).join("")+"Z").join("")).join("");
    const pts=(Array.isArray(m.points)?m.points:[]).filter(p=>p&&isFinite(Number(p.lon))&&isFinite(Number(p.lat)));
    const lab=(Array.isArray(m.labels)?m.labels:[]).filter(p=>p&&isFinite(Number(p.lon))&&isFinite(Number(p.lat)));
    el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(m.title||"地図")}"><path d="${d}" fill="var(--bg)" stroke="var(--sub)" stroke-width=".7" stroke-linejoin="round"/>`+
      lab.map(p=>{const q=P(Number(p.lon),Number(p.lat));return `<text x="${q[0]}" y="${q[1]}" font-size="13" fill="var(--sub)" text-anchor="middle" letter-spacing=".1em">${esc(p.name)}</text>`}).join("")+
      pts.map(p=>{const q=P(Number(p.lon),Number(p.lat)),ev=p.kind==="event",right=q[0]<W*0.62;return `<circle cx="${q[0]}" cy="${q[1]}" r="${ev?6:4}" fill="${ev?"var(--red)":"var(--ink)"}" stroke="var(--bg)" stroke-width="2"/><text x="${q[0]+(right?10:-10)}" y="${q[1]+4}" font-size="13" font-weight="${ev?700:400}" fill="var(--ink)" text-anchor="${right?"start":"end"}">${esc(p.name)}</text>`}).join("")+`</svg>`;
  })).catch(()=>els.forEach(el=>{const w=el.querySelector(".wait");if(w)w.textContent="地図を読み込めませんでした。"}));
}
function lineSvg(el,v,label){
  const W=el.clientWidth,H=150,ml=8,mr=8,mt=22,mb=24; if(!W||!v.length)return "";
  let lo=Math.min(...v.map(p=>p.y)),hi=Math.max(...v.map(p=>p.y)); if(hi===lo){hi+=1;lo-=1} const pad=(hi-lo)*.12; lo-=pad; hi+=pad;
  const x=i=>v.length===1?W/2:ml+i*(W-ml-mr)/(v.length-1), y=val=>mt+(hi-val)*(H-mt-mb)/(hi-lo);
  const path=v.map((p,i)=>`${i?"L":"M"}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join("");
  const last=v[v.length-1],first=v[0];
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}の推移"><line x1="${ml}" x2="${W-mr}" y1="${H-mb}" y2="${H-mb}" stroke="var(--hair)"/><path d="${path}" fill="none" stroke="var(--red)" stroke-width="2.5" stroke-linejoin="round"/>${v.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.y)}" r="${i===v.length-1?4:2.5}" fill="${i===v.length-1?"var(--red)":"var(--bg)"}" stroke="var(--red)" stroke-width="1.5"/>`).join("")}<text x="${ml}" y="${H-6}" font-size="12" fill="var(--sub)">${esc(md(first.d))}</text><text x="${W-mr}" y="${H-6}" font-size="12" fill="var(--sub)" text-anchor="end">${esc(md(last.d))}</text><text x="${Math.min(Math.max(x(v.length-1),40),W-mr)}" y="${y(last.y)-9}" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="end">${esc(last.y)}</text></svg>`;
}
let TREND={date:null,series:[]};
async function loadTrend(date){
  const boxes=[...document.querySelectorAll(".trend")]; if(!boxes.length)return;
  try{
    if(TREND.date!==date){
      const q=await db.collection("days").where("date","<=",date).orderBy("date","desc").limit(60).get();
      const by={};
      q.docs.map(x=>x.data()).filter(Boolean).forEach(dd=>(Array.isArray(dd.metrics)?dd.metrics:[]).forEach(mt=>{
        if(!mt||!mt.key||!isFinite(Number(mt.value)))return;
        const s=by[mt.key]||(by[mt.key]={key:mt.key,label:mt.label||mt.key,unit:mt.unit||"",pts:{}});
        const at=mt.asof||dd.date; if(!(at in s.pts))s.pts[at]={d:at,y:Number(mt.value)};
      }));
      TREND={date,series:Object.values(by).map(s=>({...s,v:Object.values(s.pts).sort((a,b)=>a.d<b.d?-1:1)})).filter(s=>s.v.length)};
    }
    boxes.forEach(b=>{
      if(!document.body.contains(b))return;
      if(!TREND.series.length){b.hidden=true;return}
      b.hidden=false;
      b.innerHTML=TREND.series.map((s,i)=>`<h3>${esc(s.label)}の推移${s.unit?` <small>（${esc(s.unit)}）</small>`:""}</h3><div class="fig" data-t="${i}"></div>`).join("");
      b.querySelectorAll(".fig").forEach(el=>{const s=TREND.series[Number(el.dataset.t)];const f=s.v[0],l=s.v[s.v.length-1],ch=f.y?((l.y-f.y)/f.y*100):0;
        el.innerHTML=lineSvg(el,s.v,s.label)+`<p class="fchg">${esc(md(f.d))}比 <b>${ch>=0?"+":""}${ch.toFixed(1)}%</b>（${esc(f.y)} → ${esc(l.y)}）</p>`});
    });
  }catch(e){boxes.forEach(b=>b.hidden=true)}
}

function parse(){
  const h=decodeURIComponent((location.hash||"").slice(1));
  if(h==="archive")return {v:"arc"};
  if(h==="specials")return {v:"splist"};
  const sm=h.match(/^sp-((?:week|month)-[0-9-]+)$/);
  if(sm)return {v:"sp",id:sm[1]};
  const m=h.match(/^d-(\d{4}-\d{2}-\d{2})(?:-(sum|\d+))?$/);
  if(m)return {v:m[2]==="sum"?"sum":m[2]?"item":"home",date:m[1],i:m[2]&&m[2]!=="sum"?Number(m[2]):null};
  return {v:"home",date:null};
}
function navState(){
  const d=route.date||(route.v!=="sp"&&route.v!=="splist"&&cur.days[0]&&cur.days[0].date)||"";
  const home=document.getElementById("n-home"),sum=document.getElementById("n-sum"),arc=document.getElementById("n-arc"),spn=document.getElementById("n-sp");
  home.href=route.date?`#d-${route.date}`:"#"; sum.href=d?`#d-${d}-sum`:"#";
  [home,sum,arc,spn].forEach(a=>a.removeAttribute("aria-current"));
  ({home,item:home,sum,arc,splist:spn,sp:spn})[route.v]?.setAttribute("aria-current","page");
}
function subscribe(){
  const key=route.v==="arc"?"arc":route.v==="splist"?"splist":route.v==="sp"?"sp:"+route.id:route.date?"doc:"+route.date:"latest";
  if(key===srcKey){scheduleRender();return}
  srcKey=key; if(unsub){unsub();unsub=null}
  cur={days:[],loaded:false}; scheduleRender();
  clearTimeout(waitTimer); const myKey=key;
  waitTimer=setTimeout(()=>{if(srcKey===myKey&&!cur.loaded){cur={days:[],loaded:true,slow:true};scheduleRender()}},10000);
  const done=docs=>{if(srcKey!==myKey)return;clearTimeout(waitTimer);cur={days:docs.filter(Boolean),loaded:true};scheduleRender()};
  const fail=()=>{app.innerHTML=`<div class="msg">記事を読み込めませんでした。少し時間をおいて開き直してください。</div>`};
  try{
  if(key==="arc")unsub=db.collection("days").orderBy("date","desc").limit(5000).onSnapshot(s=>done(s.docs.map(x=>x.data())),fail);
  else if(key==="splist")unsub=db.collection("specials").orderBy("date","desc").limit(1000).onSnapshot(s=>done(s.docs.map(x=>x.data())),fail);
  else if(key.startsWith("sp:"))unsub=db.doc("specials/"+route.id).onSnapshot(s=>done(s.exists?[s.data()]:[]),fail);
  else if(key==="latest")unsub=db.collection("days").orderBy("date","desc").limit(1).onSnapshot(s=>done(s.docs.map(x=>x.data())),fail);
  else unsub=db.doc("days/"+route.date).onSnapshot(s=>done(s.exists?[s.data()]:[]),fail);
  }catch(e){fail()}
}
async function neighbours(date){
  const box=document.getElementById("days"); if(!box)return;
  try{
    const [p,n]=await Promise.all([
      db.collection("days").where("date","<",date).orderBy("date","desc").limit(1).get(),
      db.collection("days").where("date",">",date).orderBy("date","asc").limit(1).get()]);
    const pd=p.empty?null:p.docs[0].data().date,nd=n.empty?null:n.docs[0].data().date;
    if(document.getElementById("days")!==box)return;
    box.innerHTML=(pd?`<a href="#d-${esc(pd)}">‹ 前の号　${fmt(pd).md}</a>`:"<span></span>")+(nd?`<a href="#d-${esc(nd)}">次の号　${fmt(nd).md} ›</a>`:"");
  }catch(e){}
}

function viewHome(d){
  const f=fmt(d.date),reg=regular(d),sp=specials(d);
  const top=reg.find(it=>it.genre==="iran")||reg[0];
  const lead=d.leads&&d.leads.iran;
  const rel=top?reg.filter(it=>it.genre===top.genre&&it!==top):[];
  const sideG=top&&top.genre!=="world"&&reg.some(it=>it.genre==="world")?"world":null;
  const sideIts=sideG?reg.filter(it=>it.genre===sideG):[];
  const art=(it,cls)=>`<a class="art${cls||""}" href="${href(d,it._i)}">${it.field?`<small>${esc(it.field)}</small>`:""}${cls===" sm"?"":thumb(it)}<h3>${esc(it.title)}</h3><p>${esc(shortOf(it))}</p></a>`;
  const front=top?`<section class="front"><div class="top" style="${kv(top.genre)}">
    <span class="kicker">${esc((GM[top.genre]||{}).full||"")}</span>
    <h2><a href="${href(d,top._i)}">${esc(top.title)}</a></h2>
    ${top.short?`<p class="deck">${esc(top.short)}</p>`:""}${photo(top.image)}<p class="body">${esc(top.body)}</p>
    <a class="more" href="${href(d,top._i)}">続きを読む ›</a>
    ${mapBox(top.map)}
    ${lead&&top.genre==="iran"?`<div class="box"><h3>今日の変化</h3><p>${esc(lead)}</p></div>`:""}
    ${rel.length?`<div class="rel"><h3>関連記事</h3>${rel.map(it=>art(it)).join("")}</div>`:""}
    ${top.genre==="iran"?figs(sp)+`<div class="box trend" hidden></div>`:""}</div>
    <div class="side" style="${kv(sideG||"world")}">${sideG?`<span class="kicker">${GM[sideG].full}</span>${sideIts.map(it=>art(it," sm")).join("")}`:""}</div></section>`:"";
  const cols=G.filter(g=>!g.legacy||reg.some(it=>it.genre===g.k)).map(g=>{
    if(top&&g.k===top.genre)return "";
    if(g.k===sideG)return "";
    const its=reg.filter(it=>it.genre===g.k);
    return `<section class="col" style="${kv(g.k)}"><span class="kicker">${g.full}</span>`+(its.length?its.map((it,j)=>art(it,j===0?" lead":"")).join(""):`<p class="none">特筆すべき新着なし</p>`)+`</section>`;
  }).join("");
  return `<div class="mast"><div class="eyebrow"><span>毎朝のブリーフィング</span><span>イラン・世界・税・歴史哲学・明るい話題・寄り道・窓の外</span></div>
  <h1>朝報<span>綴</span></h1>
  <div class="edition"><b>${f.full}</b><span>全${reg.length}本</span><a class="more" style="margin:0;padding:0" href="#d-${esc(d.date)}-sum">要約版で読む ›</a></div>
  ${d.summary?`<p class="today"><b>けさの要点</b>${esc(d.summary)}</p>`:""}</div>
  <div id="spb"></div>${front}<div class="cols">${cols}</div><nav class="days" id="days"></nav>`;
}
function viewSum(d){
  const f=fmt(d.date),reg=regular(d),sp=specials(d),lead=d.leads&&d.leads.iran;
  const groups=G.map(g=>{
    const its=reg.filter(it=>it.genre===g.k);
    if(g.legacy&&!its.length)return "";
    let h=`<section class="dg" style="${kv(g.k)}"><span class="kicker">${g.full}</span>`;
    if(g.k==="iran"&&lead)h+=`<div class="di"><p><b>今日の変化</b>　${esc(lead)}</p></div>`;
    h+=its.length?its.map(it=>`<div class="di">${thumb(it,"thumb")}${it.field?`<small style="font-family:var(--fg);font-size:13px;font-weight:700;color:var(--k)">${esc(it.field)}</small>`:""}<h3>${esc(it.title)}</h3><p>${esc(it.body)}</p><a href="${href(d,it._i)}">記事を読む ›</a></div>`).join(""):`<p class="none">特筆すべき新着なし</p>`;
    if(g.k==="iran"&&sp.length)h+=figs(sp);
    if(g.k==="iran")h+=`<div class="box trend" hidden></div>`;
    return h+`</section>`;
  }).join("");
  return `<div class="ph"><a class="crumb" href="#d-${esc(d.date)}">‹ ${f.md}の一面へ</a><h1>要約版　${f.md}（${f.wd}）</h1><p>全${reg.length}本の要点。気になる記事は「記事を読む」から。</p></div><div class="digest">${groups}</div><nav class="days" id="days"></nav>`;
}
function viewItem(d,i){
  const f=fmt(d.date),reg=regular(d),k=reg.findIndex(it=>it._i===i);
  if(k<0)return `<div class="msg">この記事は見つかりませんでした。<a href="#d-${esc(d.date)}">${f.md}の一面へ</a></div>`;
  const it=reg[k],g=GM[it.genre]||{full:it.genre||"その他",note:"補足"};
  const srcs=(it.sources||[]).filter(s=>s&&okUrl(s.url));
  const others=[reg[k+1],reg[k+2],reg[k+3]].filter(Boolean);
  const paras=t=>String(t||"").split(/\n+/).filter(Boolean).map(p=>`<p>${esc(p)}</p>`).join("");
  return `<div class="ph"><a class="crumb" href="#d-${esc(d.date)}">‹ ${f.md}の一面へ</a></div>
  <div class="story" style="${kv(it.genre)}"><article class="main">
    <span class="kicker">${esc(g.full)}${it.field?"　"+esc(it.field):""}</span>
    <h1>${esc(it.title)}</h1>
    ${it.short?`<p class="deck">${esc(it.short)}</p>`:""}
    <div class="byline">朝報綴　${f.md}（${f.wd}）朝刊　${k+1}／${reg.length}本目</div>
    ${photo(it.image)}
    ${paras(it.body)}
    ${mapBox(it.map)}
    ${it.background?`<h2>背景</h2>${paras(it.background)}`:""}
    ${it.note?`<h2>${esc(g.note)}</h2>${paras(it.note)}`:""}
  </article>
  <aside>
    ${srcs.length?`<div class="box"><h3>出典</h3><ul class="srcs">${srcs.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name||s.url)} ↗</a></li>`).join("")}</ul></div>`:""}
    ${others.length?`<div class="box"><h3>次の記事</h3><ul class="nextlist">${others.map(o=>`<li><a href="${href(d,o._i)}"><span>${esc((GM[o.genre]||{}).full||"")}</span>${esc(o.title)}</a></li>`).join("")}</ul></div>`:`<div class="box"><h3>今朝の記事はここまで</h3><p><a class="more" style="margin:0" href="#d-${esc(d.date)}">一面に戻る ›</a></p></div>`}
  </aside></div>`;
}
function viewArc(){
  const q=qv.trim().toLowerCase();
  const list=cur.days.filter(d=>!q||[d.summary,...items(d).flatMap(it=>[it.title,it.body,it.note,it.field,it.short,it.background])].some(t=>String(t||"").toLowerCase().includes(q)));
  return `<div class="ph"><h1>過去の号</h1><p>全${cur.days.length}号。キーワードで絞り込めます。</p></div>
  <input class="q" id="q" type="search" placeholder="例：ホルムズ、路線価、相続税" value="${esc(qv)}" aria-label="キーワードで絞り込む">
  <ul class="arc">${list.map(d=>{const f=fmt(d.date);return `<li><a href="#d-${esc(d.date)}"><b>${f.md}（${f.wd}）</b><span>${esc(d.summary||"")}</span></a></li>`}).join("")||`<li class="none">該当する号はありません。</li>`}</ul>`;
}

const KIND={week:"週刊特別版",month:"月刊特別版"};
async function spBanner(date){
  const box=document.getElementById("spb"); if(!box)return;
  try{
    const q=await db.collection("specials").where("date","==",date).get();
    if(document.getElementById("spb")!==box||q.empty)return;
    box.innerHTML=q.docs.map(x=>x.data()).filter(Boolean).map(sp=>`<a class="spban" href="#sp-${esc(sp.id)}"><span class="kicker" style="--k:var(--red)">${esc(KIND[sp.kind]||"特別版")}</span><b>${esc(sp.title||"")}</b><span>${esc(sp.summary||"")}</span><i>特別版を読む ›</i></a>`).join("");
  }catch(e){}
}
function viewSpList(){
  const list=cur.days;
  return `<div class="ph"><h1>特別版</h1><p>毎週土曜の週刊特別版と、月末の月刊特別版。</p></div><ul class="arc">${list.map(sp=>`<li><a href="#sp-${esc(sp.id)}"><span class="kicker" style="--k:${sp.kind==="month"?"var(--ink)":"var(--red)"};justify-self:start">${esc(KIND[sp.kind]||"特別版")}</span><b>${esc(sp.title||"")}</b><span>${esc(sp.summary||"")}</span></a></li>`).join("")||`<li class="none">まだ特別版はありません。最初の週刊特別版は土曜の朝に届きます。</li>`}</ul>`;
}
function md(s){const f=fmt(s);return f.md}
let FIGS=[];
function viewSp(sp){
  const per=sp.period||{};
  FIGS=Array.isArray(sp.figures)?sp.figures.filter(f=>f&&Array.isArray(f.values)&&f.values.length):[];
  const paras=t=>String(t||"").split(/\n+/).filter(Boolean).map(p=>`<p>${esc(p)}</p>`).join("");
  const TR={"前進":["▲","up"],"後退":["▼","down"],"横ばい":["―","flat"]};
  const tl=(sp.timeline||[]).filter(Boolean);
  const secs=(sp.sections||[]).filter(Boolean).map(x=>{const g=GM[x.genre];const srcs=(x.sources||[]).filter(s=>s&&okUrl(s.url));
    return `<section class="sps" style="${kv(x.genre)}"><span class="kicker">${esc(g?g.full:(x.label||"総括"))}</span><h2>${esc(x.heading||"")}</h2>${paras(x.body)}${(x.points||[]).length?`<ul class="pts">${x.points.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:""}${srcs.length?`<p class="spsrc">出典：${srcs.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name||"リンク")}</a>`).join("　")}</p>`:""}</section>`}).join("");
  return `<div class="spm"><span class="kicker" style="--k:var(--red)">${esc(KIND[sp.kind]||"特別版")}</span><h1>${esc(sp.title||"")}</h1><p class="per">対象期間　${per.from?md(per.from):""}〜${per.to?md(per.to):""}　／　${sp.date?md(sp.date)+"発行":""}</p></div>
  ${sp.summary?`<p class="today"><b>${sp.kind==="month"?"この一か月":"この一週間"}</b>${esc(sp.summary)}</p>`:""}
  <div class="spgrid"><div class="spmain">
    ${tl.length?`<section class="sps"><span class="kicker">日録</span><h2>${sp.kind==="month"?"今月":"今週"}の主な出来事</h2><ol class="tl">${tl.map(t=>`<li style="${kv(t.genre)}"><a href="#d-${esc(t.date)}">${esc(md(t.date))}</a><span><small>${esc((GM[t.genre]||{}).full||"")}</small>${esc(t.text)}</span></li>`).join("")}</ol></section>`:""}
    ${secs}
  </div><aside class="spside">
    ${FIGS.map((f,i)=>`<div class="box"><h3>${esc(f.label)}の推移${f.unit?`（${esc(f.unit)}）`:""}</h3><div class="fig" data-i="${i}"></div>${f.note?`<p class="fnote">${esc(f.note)}</p>`:""}</div>`).join("")}
    ${(sp.meter||[]).length?`<div class="box"><h3>争点メーター（期間の通算）</h3><ul class="mt">${sp.meter.filter(Boolean).map(m=>{const t=TR[m.trend]||["・","flat"];return `<li><b class="${t[1]}">${t[0]}</b><span><strong>${esc(m.issue)}</strong>${esc(m.text||"")}</span></li>`}).join("")}</ul></div>`:""}
    ${(sp.ahead||[]).length?`<div class="box"><h3>${sp.kind==="month"?"来月":"来週"}の注目</h3><ul class="mt">${sp.ahead.filter(Boolean).map(a=>`<li><b class="flat">${esc(a.date?md(a.date):"")}</b><span>${esc(a.text)}</span></li>`).join("")}</ul></div>`:""}
  </aside></div>`;
}
function drawFigs(){
  document.querySelectorAll(".fig").forEach(el=>{
    const f=FIGS[Number(el.dataset.i)]; if(!f)return;
    const v=f.values.filter(p=>p&&isFinite(Number(p.value))).map(p=>({d:p.date,y:Number(p.value)}));
    const W=el.clientWidth,H=150,ml=8,mr=8,mt=22,mb=24; if(!W||!v.length)return;
    let lo=Math.min(...v.map(p=>p.y)),hi=Math.max(...v.map(p=>p.y)); if(hi===lo){hi+=1;lo-=1} const pad=(hi-lo)*.12; lo-=pad; hi+=pad;
    const x=i=>v.length===1?W/2:ml+i*(W-ml-mr)/(v.length-1), y=val=>mt+(hi-val)*(H-mt-mb)/(hi-lo);
    const path=v.map((p,i)=>`${i?"L":"M"}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join("");
    const last=v[v.length-1],first=v[0];
    const ch=first.y?((last.y-first.y)/first.y*100):0;
    el.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(f.label)}の推移"><line x1="${ml}" x2="${W-mr}" y1="${H-mb}" y2="${H-mb}" stroke="var(--hair)"/><path d="${path}" fill="none" stroke="var(--red)" stroke-width="2.5" stroke-linejoin="round"/>${v.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.y)}" r="${i===v.length-1?4:2.5}" fill="${i===v.length-1?"var(--red)":"var(--bg)"}" stroke="var(--red)" stroke-width="1.5"/>`).join("")}<text x="${ml}" y="${H-6}" font-size="12" fill="var(--sub)">${esc(md(first.d))}</text><text x="${W-mr}" y="${H-6}" font-size="12" fill="var(--sub)" text-anchor="end">${esc(md(last.d))}</text><text x="${Math.min(Math.max(x(v.length-1),40),W-mr)}" y="${y(last.y)-9}" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="end">${esc(last.y)}</text></svg><p class="fchg">期間の変化 <b>${ch>=0?"+":""}${ch.toFixed(1)}%</b>（${esc(first.y)} → ${esc(last.y)}）</p>`;
  });
}
let rsz=0;window.addEventListener("resize",()=>{clearTimeout(rsz);rsz=setTimeout(()=>{if(route.v==="sp")drawFigs();else{drawMaps();if(TREND.date)loadTrend(TREND.date)}},150)});
let rafId=0,waitTimer=0;
function scheduleRender(){if(rafId)return;rafId=requestAnimationFrame(()=>{rafId=0;try{draw()}catch(e){app.innerHTML=`<div class="msg">表示中に問題が起きました。開き直してください。</div>`}})}
function draw(){draw0();window.CHBOOT.fillImages(app)}
function draw0(){
  navState();
  if(!cur.loaded){app.innerHTML=`<p>読み込んでいます…</p>`;return}
  if(cur.slow){app.innerHTML=`<div class="msg">読み込みに時間がかかっています。通信状態を確かめてから、<a href="javascript:location.reload()">読み込み直す</a>か、少し待ってください。</div>`;return}
  if(route.v==="arc"){app.innerHTML=viewArc();document.getElementById("q").addEventListener("input",e=>{qv=e.target.value;const pos=e.target.selectionStart;draw();const n=document.getElementById("q");n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}});return}
  if(route.v==="splist"){app.innerHTML=viewSpList();return}
  if(route.v==="sp"){app.innerHTML=cur.days[0]?viewSp(cur.days[0]):`<div class="msg">この特別版は見つかりませんでした。<a href="#specials">特別版の一覧へ</a></div>`;drawFigs();return}
  const d=cur.days[0];
  if(!d){app.innerHTML=route.date?`<div class="msg">${fmt(route.date).md}の号はありません。<br><a href="#">最新の号へ</a><a href="#archive">過去の号を見る</a></div>`:`<div class="msg">まだ綴じ込まれた号はありません。</div>`;return}
  MAPS=[];
  app.innerHTML=route.v==="sum"?viewSum(d):route.v==="item"?viewItem(d,route.i):viewHome(d);
  navState();
  drawMaps(); loadTrend(d.date);
  if(route.v!=="item")neighbours(d.date);
  if(route.v==="home")spBanner(d.date);
}
const trail=[];let backing=false;
function upOf(r){if(r.v==="item"||r.v==="sum")return `#d-${r.date}`;if(r.v==="sp")return "#specials";if(r.v==="arc"||r.v==="splist"||(r.v==="home"&&r.date))return "#";return null}
function syncBack(){const b=document.getElementById("back");if(b)b.hidden=!(trail.length>1||upOf(route))}
function go(){const prev=JSON.stringify(route);route=parse();
  const h=location.hash||"#";
  if(backing)backing=false;else if(trail[trail.length-1]!==h)trail.push(h);
  if(trail.length>50)trail.splice(0,trail.length-50);
  syncBack();
  if(JSON.stringify(route)!==prev)window.scrollTo(0,0);subscribe()}
document.getElementById("back").addEventListener("click",()=>{
  let t=null;
  if(trail.length>1){trail.pop();t=trail[trail.length-1]}else{t=upOf(route);trail.length=0;if(t)trail.push(t)}
  if(t==null)return;
  backing=trail.length>0;
  if((location.hash||"#")===t){backing=false;go()}else location.hash=t;
});
window.addEventListener("hashchange",go);
route=parse(); navState(); trail.push(location.hash||"#"); syncBack();
try{const t=matchMedia("(any-pointer: coarse)").matches||matchMedia("(hover: none)").matches||(navigator.maxTouchPoints||0)>1;if(t)document.body.classList.add("touch")}catch(e){}
subscribe();
})();
