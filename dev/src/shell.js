{
const E='<'+'/';
const APP=document.getElementById('app').innerHTML;
const FONT='<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Klee+One:wght@600&family=Zen+Kaku+Gothic+New:wght@400;700&display=swap" rel="stylesheet">';
const NAV='<nav id="tabs" aria-label="理論と計算の切り替え"><button data-tab="r">理論</button><button data-tab="k">計算</button><button data-tab="v">復習</button><button data-tab="c">カレンダー</button><button id="totop" aria-label="ページの一番上へ" hidden>↑</button></nav>';
let tab='r';try{tab=sessionStorage.getItem('hojin-tab')||'r'}catch(e){}
const H2T={'#keisan':'k','#riron':'r','#rironmondai':'q','#fukushu':'v','#calendar':'c'};if(H2T[location.hash])tab=H2T[location.hash];
const Y={};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const HJ=window.HJ={tab,r:null,k:null,kReady:false,
build(){const js=o=>JSON.stringify(o).replace(/</g,'\\u003c');const tx=id=>{const e=document.getElementById(id);return e?e.textContent:''};
const m=document.querySelector('meta[name="claude:search"]');
const r=HJ.r?js(HJ.r()):tx('data');const k=(HJ.k&&HJ.kReady)?js(HJ.k()):tx('kdata');
return '<!DOCTYPE html>\n<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(document.title)+E+'title>'+(m?m.outerHTML:'')+FONT+'<style id="css">'+tx('css')+E+'style></head><body>\n'+NAV+'\n<div id="app">'+APP+E+'div>\n<div id="kapp" hidden>'+E+'div>\n<script id="shell">'+tx('shell')+E+'script>\n<script id="data" type="application/json">'+r+E+'script>\n'+(k?'<script id="kdata" type="application/json">'+k+E+'script>\n':'')+'<script id="main">'+tx('main')+E+'script>\n<script src="kmain.js?v=19">'+E+'script>\n</body></html>'},
show(t,first){if(!first)Y[HJ.tab]=scrollY;HJ.tab=t;document.getElementById('app').hidden=t!=='r';document.getElementById('kapp').hidden=t==='r';if(HJ.kApi)HJ.kApi.mode(t==='v'||t==='c'||t==='q'?t:'n');document.querySelectorAll('#tabs [data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===(t==='q'?'r':t))));try{sessionStorage.setItem('hojin-tab',t)}catch(e){}const h='#'+({k:'keisan',r:'riron',q:'rironmondai',v:'fukushu',c:'calendar'}[t]);if(location.hash!==h){try{history.replaceState(null,'',h)}catch(e){}}if(!first){let y=Y[t];if(y==null){try{y=+sessionStorage.getItem('hojin-y-'+t)||0}catch(e){y=0}}scrollTo(0,y)}}};
HJ.show(tab,true);
{let y=0;try{y=+sessionStorage.getItem('hojin-y-'+tab)||0}catch(e){}if(y)[60,300,900].forEach(ms=>setTimeout(()=>{if(Math.abs(scrollY-y)>40)scrollTo(0,y)},ms))}
let sy=null;addEventListener('scroll',()=>{clearTimeout(sy);sy=setTimeout(()=>{try{sessionStorage.setItem('hojin-y-'+HJ.tab,String(Math.round(scrollY)))}catch(e){}},150)},{passive:true});
{const tp=document.getElementById('totop');if(tp){const ut=()=>{tp.hidden=scrollY<400};tp.addEventListener('click',()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));addEventListener('scroll',ut,{passive:true});ut()}}
HJ.flush=hard=>{(HJ.kSave&&HJ.kSave(hard))||(HJ.rSave&&HJ.rSave(hard))};
addEventListener('pagehide',()=>HJ.flush(true));addEventListener('beforeunload',()=>HJ.flush(true));addEventListener('blur',()=>HJ.flush(false));document.documentElement.addEventListener('mouseleave',()=>HJ.flush(false));
/* かぶせ画面が出ている間に上の帯を押したら、画面を閉じるだけにする（帯の下の幕を押したのと同じ） */
document.getElementById('tabs').addEventListener('click',e=>{const k=document.getElementById('kapp').shadowRoot,o=[document.getElementById('ov'),k&&k.getElementById('ov')].find(x=>x&&x.classList.contains('show'));if(o){e.stopPropagation();e.preventDefault();o.click()}},true);
document.getElementById('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b&&b.dataset.tab!==HJ.tab)HJ.show(b.dataset.tab)});
addEventListener('hashchange',()=>{const t=H2T[location.hash]||null;if(t&&t!==HJ.tab)HJ.show(t)});
}
document.addEventListener('click',e=>{if(e.target.closest('#qgo')){HJ.show('q');scrollTo(0,0)}});
