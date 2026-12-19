"""dev/src から dev/out に完成品を組み立てる。公開はしない（公開は deploy.py）。"""
import os,shutil
D=os.path.dirname(os.path.abspath(__file__));os.chdir(D)
r=lambda p:open(p,encoding='utf-8').read()
S='src/'
css=r(S+'css.html');nav=r(S+'nav.html');appm=r(S+'app.html')
shell=r(S+'shell.js');main=r(S+'riron.js');k=r(S+'kmain.js')
FONT='<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Klee+One:wght@600&family=Zen+Kaku+Gothic+New:wght@400;700&display=swap" rel="stylesheet">'
V=r('VERSION').strip()
html=('<!DOCTYPE html>\n<html lang="ja"><head><meta charset="utf-8">'
 '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
 '<title>法人税 周回表</title>'
 '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">'
 '<meta name="apple-mobile-web-app-title" content="周回表"><meta name="apple-mobile-web-app-status-bar-style" content="default">'
 '<meta name="robots" content="noindex">'
 '<link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png"><link rel="manifest" href="manifest.webmanifest">'
 +FONT+css+'<style id="pwa">'+r(S+'pwa.css')+'</style></head><body class="booting">\n'+nav+'\n'+appm+'<div id="kapp" hidden></div>\n'+r(S+'boot.html')+
 '\n<script src="boot.js?v='+V+'"></script>\n</body></html>\n')
# 公開リポジトリに問題名が入っていないかの簡易チェック（fixtures の仮データ名は対象外）
for bad in ['税務調整','総則・定義','交際費等の課税','納税義務者']:
    assert bad not in html+k+main+shell, '問題名らしき文字列が含まれています: '+bad
os.makedirs('out',exist_ok=True)
for n,c in [('index.html',html),('shell.js',shell),('riron.js',main),('kmain.js',k),('boot.js',r(S+'boot.js').replace('__V__',V)),('sw.js',r(S+'sw.js').replace('__V__',V))]:
    open('out/'+n,'w',encoding='utf-8').write(c)
for f in os.listdir('static'):
    if f!='icon_src.png':shutil.copy('static/'+f,'out/'+f)
open('out/.nojekyll','w').write('')
print('built',V)
