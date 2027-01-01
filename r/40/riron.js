{
const CH=window.HJBOOT.CH;
/* 理論ランク表（content.json の RK：題の番号→A・B・C。載っていない題はランク外。RKN は※の注記） */
const RK=window.HJBOOT.RK||{},RKN=window.HJBOOT.RKN||{},HASRK=Object.keys(RK).length>0,rk=id=>RK[id]||'外';
const T=[];CH.forEach((c,i)=>c[1].forEach((n,j)=>T.push({id:(i+1)+'-'+(j+1),ch:i,n})));
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date(Date.now()-4*36e5));
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const md=s=>{const d=pd(s);return (d.getMonth()+1)+'/'+d.getDate()};
const ago=s=>Math.round((pd(today())-pd(s))/864e5);
const FONT='<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Klee+One:wght@600&family=Zen+Kaku+Gothic+New:wght@400;700&display=swap" rel="stylesheet">';
const SRC={css:$('#css').textContent,app:$('#app').innerHTML,main:''};
let S=window.HJBOOT.r||{};
if(!S||!S.t)S={v:1,t:{},saved:0};
if(!S.m1){Object.keys(S.t).forEach(k=>{delete S.t[k].p;if(!Object.keys(S.t[k]).length)delete S.t[k]});(S.h||[]).forEach(h=>{if(h.p)delete h.p.p});S.m1=1}
if(!S.m2){const WT={'軽':'1-2,1-3,1-4,1-5,2-1,3-1,4-2,5-3,5-4,5-5,5-6,5-8,5-10,5-11,5-12,6-2,6-3,7-4,7-5,8-1,8-2,8-4,8-5,8-6,9-2,12-1,12-4,12-5,12-6,12-7,13-4,13-5','中':'1-1,2-2,4-1,4-3,5-2,5-7,5-14,5-15,5-16,6-1,7-2,7-3,8-3,8-7,10-2,10-5,11-2,11-3,12-3,13-2,13-6,13-7,13-8,14-1,14-3,14-4,15-3,15-4,15-9,16-6,16-7,17-2','重':'1-6,5-1,5-9,5-13,7-1,9-1,10-1,10-3,10-4,11-1,11-4,12-2,13-1,13-3,14-2,14-5,15-1,15-2,15-5,15-6,15-7,15-8,16-1,16-2,16-3,16-4,16-5,17-1,17-3,18-1'};Object.keys(WT).forEach(w=>WT[w].split(',').forEach(id=>{S.t[id]=S.t[id]||{};S.t[id].w=w}));S.m2=1}
const LS='hojin-riron-v1',UI='hojin-riron-ui';
let nsh=false;/* メモ欄を離れたときの保存では画面を作り直さない（作り直すと、次に押したボタンが1回効かなくなる） */
let art=null,ready=false,timer=null,dirty=false,pickId=null,calY=0,calM=0,rmin=1,rmax=3,wsel=[],ksel=[],fA='all',fR='all',xO=false,rqe=false,logOpen=false,tt=null,f='all',hideLow=false,openId=null;
{let u=S.ui||null;try{u=JSON.parse(sessionStorage.getItem(UI)||'null')||u}catch(e){}if(u){f=u.f||'all';if(u.fA){fA=u.fA;fR=u.fR||'all'}else{if(f==='todo'||f==='done')fA=f;if(f==='stale'||f==='dead')fR=f}xO=!!u.xO;hideLow=false;if(u.rmin!=null){rmin=u.rmin;rmax=u.rmax}if(Array.isArray(u.wsel))wsel=u.wsel.filter(x=>x!=='未');if(Array.isArray(u.ksel))ksel=u.ksel;const y=u.y||0;if(!window.HJ)[60,300,900].forEach(ms=>setTimeout(()=>{if(Math.abs(scrollY-y)>40)scrollTo(0,y)},ms))}}
const get=id=>{const o=S.t[id]||{};return{c:o.c||0,d:(o.d||[]).slice().sort(),p:o.p||0,s:o.s||'',m:o.m||'',w:o.w||'',rd:o.rd?1:0}};
const put=(id,o,msg)=>{const pv=S.t[id]?JSON.parse(JSON.stringify(S.t[id])):null;S.h=S.h||[];S.h.push({id,p:pv,m:msg||(id+' を変更')});if(S.h.length>30)S.h.shift();const k={};if(o.c)k.c=o.c;if(o.d.length)k.d=o.d;if(o.p)k.p=1;if(o.s)k.s=o.s;if(o.m)k.m=o.m;if(o.w)k.w=o.w;if(o.rd)k.rd=1;if(Object.keys(k).length)S.t[id]=k;else delete S.t[id];changed()};
const tot=id=>{const o=get(id);return o.c+o.d.length};
const lastD=id=>{const d=get(id).d;return d.length?d[d.length-1]:null};
const stale=id=>{if(!tot(id))return false;const l=lastD(id);return !l||ago(l)>=14};
const dead=id=>{if(!tot(id))return false;const l=lastD(id);return !l||ago(l)>=28};
/* 赤枠＝取り組める（未着手のときに枠が出る）。各題の o.rd に持つ */
const setSt=s=>{$('#st').textContent=s};
function vis(t){const o=get(t.id);if(hideLow&&(o.p||o.s==='軽読'))return false;{const n=tot(t.id);if(n<rmin||n>rmax)return false}if(wsel.length&&!wsel.includes(o.w||'未'))return false;if(HASRK&&ksel.length&&!ksel.includes(rk(t.id)))return false;if(HASRK&&xO&&!RK[t.id])return false;
if(fA==='todo'&&!(tot(t.id)===0&&o.s!=='保留'))return false;if(fA==='done'&&!tot(t.id))return false;if(fR==='stale'&&!stale(t.id))return false;if(fR==='dead'&&!dead(t.id))return false;return true}
function render(){
const td=today();let started=0,rounds=0,week=0,day=0;
T.forEach(t=>{const o=get(t.id);const n=o.c+o.d.length;if(n)started++;rounds+=n;o.d.forEach(d=>{const a=ago(d);if(a<7)week++;if(d===td)day++})});
$('#stats').innerHTML=[[started+'<small style="font-size:.5em;color:var(--mute)"> / '+T.length+'</small>','着手済み'],[rounds,'延べ周回'],[week,'この7日間'],[day,'今日']].map(s=>'<div class="stat"><b>'+s[0]+'</b><span>'+s[1]+'</span></div>').join('');
const gcol=(a,b)=>'<div class="gc">'+CH.slice(a,b).map((c,k)=>{const i=a+k;return '<div class="g"><span class="gl">'+(i+1)+'</span><div class="cs">'+T.filter(t=>t.ch===i).map(t=>{const n=tot(t.id),o=get(t.id);return '<button class="cell'+(n?(n>=4?' ok':' r'+n):' z')+(o.p?' lp':'')+(o.rd?' rdy':'')+'" data-jump="'+t.id+'" title="'+t.id+'" aria-label="'+t.id+' '+n+'回">'+n+'</button>'}).join('')+'</div></div>'}).join('')+'</div>';
$('#grid').innerHTML=gcol(0,9)+gcol(9,18);

$('#faS').value=fA;$('#frS').value=fR;$('#faSL').classList.toggle('on',fA!=='all');$('#frSL').classList.toggle('on',fR!=='all');{const x=$('#xoB');x.hidden=!HASRK;x.setAttribute('aria-pressed',String(xO))}
$('#rlg').innerHTML='<span><span class="lgk rdy"></span>赤枠＝取り組める（未着手）</span><button class="qeb'+(rqe?' on':'')+'" data-rqe="">'+(rqe?'赤枠の編集を終える':'赤枠を編集')+'</button>';$('#grid').classList.toggle('qedit',rqe);

{const wl=wsel.length?wsel.map(x=>x==='未'?'未設定':x).join('・'):'すべて';$('#wbtn').textContent='重さ：'+wl+' ▾';$('#wbtn').setAttribute('aria-pressed',wsel.length>0);{const kb=$('#kbtn');kb.hidden=!HASRK;kb.textContent='ランク：'+(ksel.length?ksel.map(x=>x==='外'?'ランク外':x).join('・'):'すべて')+' ▾';kb.setAttribute('aria-pressed',ksel.length>0);document.querySelectorAll('#kpop [data-kf]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kf===''?!ksel.length:ksel.includes(b.dataset.kf)))}document.querySelectorAll('#wpop [data-wf]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.wf===''?!wsel.length:wsel.includes(b.dataset.wf)))}
{const a=$('#rminS'),b=$('#rmaxS'),N=[...Array(21).keys()];/* 周回数 is chosen from a list (0〜20, 上限なし) */if(!a.options.length){a.innerHTML=N.map(n=>'<option value="'+n+'">'+n+'</option>').join('');b.innerHTML=N.map(n=>'<option value="'+n+'">'+n+'</option>').join('')+'<option value="99">上限なし</option>'}a.value=String(Math.min(rmin,20));b.value=rmax>=99?'99':String(Math.min(rmax,20))}{const FL={todo:'未着手',stale:'回転待ち',done:'着手済',dead:'期限切れ'},a=[];if(FL[fA])a.push(FL[fA]);if(FL[fR])a.push(FL[fR]);if(HASRK&&xO)a.push('ランク外を除く');if(wsel.length)a.push('重さ：'+wsel.map(x=>x==='未'?'未設定':x).join('・'));if(HASRK&&ksel.length)a.push('ランク：'+ksel.map(x=>x==='外'?'ランク外':x).join('・'));if(rmin>0||rmax<99)a.push(rmin+'〜'+(rmax>=99?'':rmax)+'回');$('#fsum').textContent=a.length?a.join('／'):'条件なし';$('#fbtn').setAttribute('aria-pressed',String(a.length>0))}
$('#chips').innerHTML=CH.map((c,i)=>'<button data-ch="'+i+'">'+(i+1)+' '+c[0]+'</button>').join('');
let html='';
CH.forEach((c,i)=>{const all=T.filter(t=>t.ch===i);const rows=all.filter(vis);if(!rows.length)return;
const done=all.filter(t=>tot(t.id)>0).length;
html+='<section class="ch" id="ch'+i+'"><div class="chh"><h2><em>'+(i+1)+'</em>'+c[0]+'</h2><span class="pg">着手 '+done+' / '+all.length+'</span></div><ul class="rows">'+rows.map(row).join('')+'</ul></section>'});
$('#list').innerHTML=html||'<p class="empty">この条件に当てはまる理論はありません。</p>';
$('#vcnt').textContent='表示中 '+T.filter(vis).length+'題';
if(nsh)return;if(openId)sheet(openId);else if(pickId)pickView(pickId);else if(logOpen)logView()}
function row(t){const o=get(t.id),td=today(),n=o.c+o.d.length,on=o.d.includes(td);
let m='';for(let k=0;k<Math.min(o.c,6);k++)m+='<span class="dot" title="ノート引継ぎ"></span>';if(o.c>6)m+='<span>+'+(o.c-6)+'</span>';
const sh=o.d.slice(-4);if(o.d.length>4)m+='<span>…</span>';
m+=sh.map(d=>'<span class="stamp'+(d===td?' now':'')+'">'+md(d)+'</span>').join('');
m+='<span class="cnt'+(n?(n>=4?' ok':' r'+n):'')+'">'+n+'回</span>';
const l=o.d.length?o.d[o.d.length-1]:null;if(l&&l!==td)m+='<span>最終 '+ago(l)+'日前</span>';
if(HASRK)m+='<span class="tag rk'+(RK[t.id]?'':' rkx')+'">'+(RK[t.id]?esc(RK[t.id])+(RKN[t.id]?'※':''):'ランク外')+'</span>';if(o.w)m+='<span class="tag '+({'軽':'w1','中':'w2','重':'w3'}[o.w])+'">'+o.w+'</span>';if(o.s)m+='<span class="tag">'+o.s+'</span>';if(o.p)m+='<span class="tag">低優先</span>';if(stale(t.id))m+='<span class="tag red">回転待ち</span>';if(o.m)m+='<span>✎</span>';if(window.HJ&&HJ.kApi&&HJ.kApi.plTag)m+=HJ.kApi.plTag('r',t.id);const rvS=(window.HJ&&HJ.kApi&&HJ.kApi.rvState)?HJ.kApi.rvState('r',t.id):0,rvOn=rvS>0;
return '<li class="row'+(o.p?' low':'')+(o.s==='保留'?' hold':'')+'" id="r'+t.id+'"><button class="num'+(rvOn?' rvon':'')+(rvS===2?' rvdone':'')+(o.rd?' rdy':'')+'" data-rv="'+t.id+'" aria-label="'+t.id+(rvOn?' 復習リストから外す':' 復習リストに入れる')+'">'+t.id+(rvOn?'<small class="rvl">復習</small>':'')+'</button><div class="mid" data-open="'+t.id+'"><div class="nm">'+esc(t.n)+'</div><div class="meta">'+m+'</div></div><button class="plus'+(on?' on':'')+'" data-add="'+t.id+'">'+(on?'今日 ✓':'＋ 記録')+'</button></li>'}
function sheet(id){openId=id;const t=T.find(x=>x.id===id),o=get(id);
$('#sheet').innerHTML='<button class="close" data-act="close">閉じる</button><h3>'+id+'　'+esc(t.n)+'</h3><div class="sub">'+(t.ch+1)+' '+CH[t.ch][0]+'　・　計 '+(o.c+o.d.length)+'回'+(HASRK?'　・　ランク '+(RK[id]?esc(RK[id]):'外')+(RKN[id]?'（'+esc(RKN[id])+'）':''):'')+'</div>'
+'<h4>周回記録（間違えた日付はタップで削除）</h4><div class="sline">'+(o.d.length?o.d.map((d,i)=>'<span class="rec"><button class="stamp" data-act="del" data-d="'+d+'" aria-label="'+md(d)+'を削除">'+md(d)+' ×</button><small>'+(o.c+i+1)+'回目</small></span>').join(''):'<span class="sub">日付つきの記録はまだありません</span>')+'</div>'
+'<div class="sline" style="margin-top:10px"><button class="btn" data-act="opick">＋ 日付を選んで追加</button></div>'
+'<h4>赤枠（取り組めるか）</h4><div class="sline"><button class="btn" data-act="rd1" aria-pressed="'+!!o.rd+'">取り組める</button><button class="btn" data-act="rd0" aria-pressed="'+!o.rd+'">まだ</button></div>'
+(window.HJ&&HJ.kApi&&HJ.kApi.plBox?HJ.kApi.plBox('r',id,'sline'):'')
+'<h4>ノート引継ぎ回数（日付なし）</h4><div class="sline step"><button class="btn" data-act="cm" aria-label="減らす">−</button><b>'+o.c+'</b><button class="btn" data-act="cp" aria-label="増やす">＋</button></div>'
+'<h4>重さ</h4><div class="sline">'+[['','未設定'],['軽','軽'],['中','中'],['重','重']].map(s=>'<button class="btn" data-act="wt" data-v="'+s[0]+'" aria-pressed="'+(o.w===s[0])+'">'+s[1]+'</button>').join('')+'</div>'
+'<h4>優先度</h4><div class="sline"><button class="btn" data-act="pr" data-v="0" aria-pressed="'+(!o.p)+'">通常</button><button class="btn" data-act="pr" data-v="1" aria-pressed="'+(!!o.p)+'">低優先</button></div>'
+'<h4>状態</h4><div class="sline">'+[['','通常'],['保留','保留']].map(s=>'<button class="btn" data-act="st" data-v="'+s[0]+'" aria-pressed="'+(o.s===s[0])+'">'+s[1]+'</button>').join('')+'</div>'
+'<h4>メモ（覚えにくい所など）</h4><textarea id="memo" placeholder="例：要件の3つ目が抜けやすい">'+esc(o.m)+'</textarea>';
$('#ov').classList.add('show')}
const WD='日月火水木金土';
function pickViewOld(id){pickId=id;const t=T.find(x=>x.id===id),o=get(id),now=new Date();let ch='';
for(let k=0;k<7;k++){const x=new Date(now.getFullYear(),now.getMonth(),now.getDate()-k),d=ymd(x),on=o.d.includes(d);ch+='<button data-act="pk" data-d="'+d+'" class="'+(on?'on':'')+'"><b>'+md(d)+'</b><span>'+(k===0?'今日':k===1?'昨日':k===2?'一昨日':k+'日前')+'（'+WD[x.getDay()]+'）'+(on?'・記録済':'')+'</span></button>'}
$('#sheet').innerHTML='<button class="close" data-act="close">閉じる</button><h3>'+id+'　'+esc(t.n)+'</h3><div class="sub">いつ回したかを選ぶと記録されます（次で'+(o.c+o.d.length+1)+'回目）。記録済の日付を押すと外せます。</div><h4>日付を選ぶ</h4><div class="pk">'+ch+'</div><h4>それより前の日付</h4><div class="sline"><input type="date" id="pIn" value="'+today()+'" max="'+today()+'"><button class="btn" data-act="pkin">この日付で記録</button></div><div style="margin-top:14px"><button class="lnk" data-act="pkdetail">この題の詳細（回数・メモ）を開く</button></div>';
$('#ov').classList.add('show')}
function pickView(id){pickId=id;const t=T.find(x=>x.id===id),o=get(id),now=new Date(Date.now()-4*36e5),td=today();if(!calY){calY=now.getFullYear();calM=now.getMonth()}
let q='';for(let k=0;k<3;k++){const x=new Date(now.getFullYear(),now.getMonth(),now.getDate()-k),d=ymd(x),on=o.d.includes(d);q+='<button data-act="pk" data-d="'+d+'" class="'+(on?'on':'')+'"><b>'+md(d)+'</b><span>'+['今日','昨日','一昨日'][k]+'（'+WD[x.getDay()]+'）'+(on?'・記録済':'')+'</span></button>'}
const first=new Date(calY,calM,1),dim=new Date(calY,calM+1,0).getDate(),isCur=calY===now.getFullYear()&&calM===now.getMonth(),pm=new Date(calY,calM-1,1),nm=new Date(calY,calM+1,1);
let c='';for(let k=0;k<first.getDay();k++)c+='<span></span>';
for(let dd=1;dd<=dim;dd++){const d=calY+'-'+pad(calM+1)+'-'+pad(dd),w=new Date(calY,calM,dd).getDay();c+='<button data-act="pk" data-d="'+d+'"'+(d>td?' disabled':'')+' class="'+(o.d.includes(d)?'on ':'')+(d===td?'td ':'')+(w===0?'su':w===6?'sa':'')+'" aria-label="'+(calM+1)+'月'+dd+'日">'+dd+'</button>'}
$('#sheet').innerHTML='<button class="close" data-act="close">閉じる</button><h3>'+id+'　'+esc(t.n)+'</h3><div class="sub">日付を押すと記録されます（次で'+(o.c+o.d.length+1)+'回目）。赤丸の記録済の日付を押すと外せます。</div>'
+'<h4>すぐ選ぶ</h4><div class="pk">'+q+'</div>'
+'<h4>カレンダーから選ぶ</h4><div class="cal"><div class="calh"><button data-act="cal" data-v="-1">‹ '+(pm.getMonth()+1)+'月</button><b>'+calY+'年'+(calM+1)+'月</b><button data-act="cal" data-v="1"'+(isCur?' disabled':'')+'>'+(nm.getMonth()+1)+'月 ›</button></div><div class="calg">'+WD.split('').map((w,i)=>'<span class="wdh'+(i===0?' su':i===6?' sa':'')+'">'+w+'</span>').join('')+c+'</div></div>'
+'<h4>赤枠（取り組めるか）</h4><div class="sline"><button class="btn" data-act="prd" data-v="1" aria-pressed="'+!!o.rd+'">取り組める</button><button class="btn" data-act="prd" data-v="" aria-pressed="'+!o.rd+'">まだ</button></div>'
+'<h4>これまでの記録（日付つき）</h4>'+(o.d.length?'<div class="pkl">'+o.d.slice().sort().map((d,i)=>[d,i]).reverse().map(([d,i])=>'<div class="pkr"><b>'+md(d)+'（'+WD[pd(d).getDay()]+'）</b><span>'+(o.c+i+1)+'回目</span><button class="btn" data-act="pkdel" data-d="'+d+'">消去</button></div>').join('')+'</div>':'<p class="sub">まだありません</p>')
+'<div style="margin-top:12px"><button class="lnk" data-act="pkdetail">この題の詳細（回数・メモ）を開く</button></div>';
$('#ov').classList.add('show')}
function pickDate(id,d){const o=get(id),i=o.d.indexOf(d);pickId=null;$('#ov').classList.remove('show');
if(i>=0){o.d.splice(i,1);put(id,o,id+' の '+md(d)+' を外す');toast(id+' の '+md(d)+' の記録を外しました')}else{o.d.push(d);put(id,o,id+' に '+md(d)+' を記録');toast(id+' に '+md(d)+' を記録（'+(o.c+o.d.sort().indexOf(d)+1)+'回目）')}}
function logView(){logOpen=true;const by={};T.forEach(t=>{const o=get(t.id);o.d.forEach((d,i)=>{(by[d]=by[d]||[]).push({t,k:o.c+i+1})})});
const ds=Object.keys(by).sort().reverse();let h='<button class="close" data-act="close">閉じる</button><h3>日付の記録</h3><div class="sub">日付つきで記録した周回の一覧（新しい順）。題を押すとその題の詳細を開きます。ノート引継ぎ分は日付がないため含みません。</div>';
if(!ds.length)h+='<p class="empty">まだ日付つきの記録はありません。一覧の「＋ 記録」で記録できます。</p>';let mo='';
ds.forEach(d=>{const x=pd(d),m=x.getFullYear()+'年'+(x.getMonth()+1)+'月';if(m!==mo){mo=m;const n=ds.filter(e=>{const y=pd(e);return y.getFullYear()+'年'+(y.getMonth()+1)+'月'===m}).reduce((a,e)=>a+by[e].length,0);h+='<div class="lg-m">'+m+'　計'+n+'回</div>'}
h+='<div class="lg-d"><div><span class="stamp'+(d===today()?' now':'')+'">'+md(d)+'</span><span class="wd">（'+WD[x.getDay()]+'）'+by[d].length+'題</span></div><div>'+by[d].sort((a,b)=>a.t.ch-b.t.ch||T.indexOf(a.t)-T.indexOf(b.t)).map(e=>'<button class="lg-i" data-open="'+e.t.id+'"><b>'+e.t.id+'</b><span>'+esc(e.t.n)+'</span><span class="k">'+e.k+'回目</span></button>').join('')+'</div></div>'});
$('#sheet').innerHTML=h;$('#ov').classList.add('show')}
function setRd(id,on){const o=get(id);if(!!o.rd===on)return;if(on)o.rd=1;else delete o.rd;put(id,o,id+' の赤枠を'+(on?'つける':'外す'))}
function closeSheet(){logOpen=false;pickId=null;memoSave();openId=null;$('#ov').classList.remove('show');if(dirty){setSt('未保存');sched()}}
function memoSave(){if(!openId)return;const ta=$('#memo');if(!ta)return;const o=get(openId);if(ta.value!==o.m){o.m=ta.value;put(openId,o,openId+' のメモを編集')}}
function undoLast(){const h=(S.h||[]).pop();if(!h)return;if(h.p)S.t[h.id]=h.p;else delete S.t[h.id];changed();toast('取り消しました：'+h.m,false)}
function toast(msg,fn){$('#tmsg').textContent=msg;$('#tundo').style.display=fn===false?'none':'';$('#toast').classList.add('show');clearTimeout(tt);tt=setTimeout(()=>$('#toast').classList.remove('show'),3500)}
function changed(){render();dirty=true;setSt(openId||logOpen||pickId?'未保存（閉じると保存）':'未保存');sched()}
function sched(){clearTimeout(timer);timer=null;if(!dirty||openId||logOpen||pickId||(window.HJ&&HJ.kBusy&&HJ.kBusy()))return;timer=setTimeout(()=>save(false),400)}
function build(){return window.HJ?HJ.build():buildOld()}if(window.HJ){HJ.r=()=>S;HJ.rSave=hard=>{if(dirty&&(hard||!(openId||logOpen||pickId))){save(true);return true}return false}}function buildOld(){const E='<'+'/',j=JSON.stringify(S).replace(/</g,'\\u003c');
return '<!DOCTYPE html>\n<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>法人税法 理論周回表'+E+'title>'+FONT+'<style id="css">'+SRC.css+E+'style></head><body>\n<div id="app">'+SRC.app+E+'div>\n<script id="data" type="application/json">'+j+E+'script>\n<script id="main">'+SRC.main+E+'script>\n</body></html>'}
async function save(force){if(!force&&(openId||logOpen||pickId))return;memoSave();if(!dirty)return;dirty=false;timer=null;S.saved=Date.now();S.ui={f:fA!=='all'?fA:fR,fA,fR,xO,low:hideLow,y:Math.round(scrollY),rmin,rmax,wsel,ksel};
try{sessionStorage.setItem(UI,JSON.stringify(S.ui))}catch(e){}
if(art){setSt('保存中…');$('#busy').classList.add('show');try{await art.publish(build());setSt('保存済み')}catch(e){$('#busy').classList.remove('show');const r=String((e&&(e.code||e.message))||e);setSt(/not_granted|not_writer/.test(r)?'閲覧のみ（保存不可）':/conflict/.test(r)?'他の画面の内容に更新':'保存に失敗しました')}}
else{try{localStorage.setItem(LS,JSON.stringify(S));setSt('この端末に保存済み')}catch(e){setSt('保存できません')}}}
function jump(id){if(!T.filter(vis).some(t=>t.id===id)){fA='all';fR='all';xO=false;hideLow=false;rmin=0;rmax=99;ksel=[];wsel=[];render()}const el=document.getElementById('r'+id);if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.animate&&el.animate([{background:'var(--c1)'},{background:'transparent'}],{duration:1200})}}
$('#app').addEventListener('click',e=>{const b=e.target.closest('button,[data-open]');if(!b)return;const d=b.dataset;
if(d.rv){if(window.HJ&&HJ.kApi)HJ.kApi.toggleRv('r',d.rv);return}
if(d.pls){memoSave();HJ.kApi.plSet(d.pls,d.pld);return}
if(d.add){calY=0;pickView(d.add);return}
if(pickId&&d.act==='cal'){const x=new Date(calY,calM+(+d.v),1);calY=x.getFullYear();calM=x.getMonth();pickView(pickId);return}
if(pickId&&d.act==='pkdel'){const id=pickId,o=get(id),i=o.d.indexOf(d.d);if(i>=0){o.d.splice(i,1);put(id,o,id+' の '+md(d.d)+' を削除');toast(id+' の '+md(d.d)+' の記録を消しました')}pickView(id);return}
if(pickId&&d.act==='prd'){setRd(pickId,!!d.v);return}
if(pickId&&d.act==='pk'){pickDate(pickId,d.d);return}
if(pickId&&d.act==='pkin'){const v=$('#pIn').value;if(/^\d{4}-\d\d-\d\d$/.test(v)&&v<=today())pickDate(pickId,v);return}
if(pickId&&d.act==='pkdetail'){const id=pickId;pickId=null;sheet(id);return}
if(d.open){logOpen=false;pickId=null;sheet(d.open);return}
if('log' in d){logView();return}
if(d.act==='close'){closeSheet();return}
if(d.jump){if(rqe){const o=get(d.jump);if(o.rd)delete o.rd;else o.rd=1;put(d.jump,o,d.jump+' の赤枠を'+(o.rd?'つける':'外す'));return}jump(d.jump);return}
if('fbtn' in d){const x=$('#fbox');x.hidden=!x.hidden;b.setAttribute('aria-expanded',String(!x.hidden));b.textContent='フィルター '+(x.hidden?'▾':'▴');return}
if('fclr' in d){fA='all';fR='all';xO=false;wsel=[];ksel=[];rmin=0;rmax=99;render();return}
if('wbtn' in d){$('#wpop').hidden=!$('#wpop').hidden;$('#kpop').hidden=true;return}
if('wclose' in d){$('#wpop').hidden=true;$('#kpop').hidden=true;return}
if('kbtn' in d){$('#kpop').hidden=!$('#kpop').hidden;$('#wpop').hidden=true;return}
if('kf' in d){if(d.kf==='')ksel=[];else{const i=ksel.indexOf(d.kf);if(i>=0)ksel.splice(i,1);else ksel.push(d.kf);if(ksel.length===4)ksel=[]}render();return}
if('wf' in d){if(d.wf==='')wsel=[];else{const i=wsel.indexOf(d.wf);if(i>=0)wsel.splice(i,1);else wsel.push(d.wf);if(wsel.length===3)wsel=[]}render();return}
if('xo' in d){xO=!xO;render();return}
if('rqe' in d){rqe=!rqe;render();return}
if('low' in d){hideLow=!hideLow;render();return}
if(d.ch){const el=$('#ch'+d.ch);if(el)el.scrollIntoView({behavior:'smooth'});else{fA='all';fR='all';xO=false;hideLow=false;rmin=0;rmax=99;render();$('#ch'+d.ch).scrollIntoView({behavior:'smooth'})}return}
if(b.id==='tundo'||'undo' in d){undoLast();return}
if(d.act&&openId){const id=openId,o=get(id);
if(d.act==='opick'){openId=null;calY=0;pickView(id);return}
if(d.act==='close'){closeSheet();return}
if(d.act==='del'){o.d.splice(o.d.indexOf(d.d),1);put(id,o,id+' の '+md(d.d)+' を削除');toast(id+' の '+md(d.d)+' を削除しました')}
if(d.act==='cm'&&o.c>0){o.c--;put(id,o,id+' の引継ぎ回数を減らす')}
if(d.act==='cp'){o.c++;put(id,o,id+' の引継ぎ回数を増やす')}
if(d.act==='pr'){o.p=+d.v;put(id,o,id+' の優先度を変更')}
if(d.act==='st'){o.s=d.v;put(id,o,id+' の状態を変更')}
if(d.act==='wt'){o.w=d.v;put(id,o,id+' の重さを変更')}
if(d.act==='rd1'||d.act==='rd0'){if(d.act==='rd1')o.rd=1;else delete o.rd;put(id,o,id+' の赤枠を変更')}}});
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')closeSheet()});
document.addEventListener('click',e=>{const p=$('#wpop');if(p&&!p.hidden&&!e.target.closest('#wpop,#wbtn'))p.hidden=true;const q=$('#kpop');if(q&&!q.hidden&&!e.target.closest('#kpop,#kbtn'))q.hidden=true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&dirty)save(true)});
$('#app').addEventListener('change',e=>{if(e.target.dataset.pli!=null){memoSave();HJ.kApi.plSet(e.target.dataset.pli,e.target.value);return}if(e.target.id==='memo'){nsh=true;try{memoSave()}finally{nsh=false}}if(e.target.id==='faS'){fA=e.target.value;if(fA==='todo'){rmin=0;rmax=99}render()}if(e.target.id==='frS'){fR=e.target.value;render()}if(e.target.id==='rminS'){rmin=+e.target.value;if(rmax<rmin)rmax=rmin;render()}if(e.target.id==='rmaxS'){rmax=+e.target.value;if(rmin>rmax)rmin=rmax;render()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(openId||pickId||logOpen))closeSheet()});
if(window.HJ)HJ.rApi={T,CH,get,stale,dead,tot,RK,rerender:()=>render(),setRd,rec(id,d){const o=get(id),i=o.d.indexOf(d);if(i>=0){o.d.splice(i,1);put(id,o,id+' の '+md(d)+' を外す');return false}o.d.push(d);put(id,o,id+' に '+md(d)+' を記録');return true}};
render();setSt('読み込み中…');
(async()=>{try{art=(window.claude&&window.claude.use)?await window.claude.use('artifact'):null}catch(e){art=null}
if(!art){try{const l=JSON.parse(localStorage.getItem(LS)||'null');if(l&&l.t&&(l.saved||0)>(S.saved||0)){S=l;render()}}catch(e){}setSt('この端末に保存')}
else setSt('同期済み');ready=true;
try{const dk=(window.claude&&window.claude.use)?await window.claude.use('desktop'):null;if(dk&&dk.app&&dk.app.dock){const IK='hojin-riron-icon-v1';let u=null;try{u=localStorage.getItem(IK)}catch(e){}
if(!u){const r=await fetch('mac-icon.png');if(r.ok){const b=await r.blob();u=await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=()=>res(null);fr.readAsDataURL(b)});if(u&&u.indexOf('data:image/png')===0){try{localStorage.setItem(IK,u)}catch(e){}}else u=null}}
if(u)dk.app.dock.setIcon(u).catch(()=>{})}}catch(e){}})();
}