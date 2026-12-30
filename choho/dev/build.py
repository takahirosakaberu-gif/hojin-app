"""dev/src から dev/out に完成品を組み立てる。公開はしない（公開は deploy.py）。"""
import os,shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
r=lambda p:open(p,encoding='utf-8').read()
V=r('VERSION').strip()
FONT='<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@600;800&family=BIZ+UDPMincho:wght@400;700&family=BIZ+UDPGothic:wght@400;700&display=swap">'
html=('<!DOCTYPE html>\n<html lang="ja"><head><meta charset="utf-8">'
 '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>朝報綴</title>'
 '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">'
 '<meta name="apple-mobile-web-app-title" content="朝報綴"><meta name="apple-mobile-web-app-status-bar-style" content="default">'
 '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#fbfaf7"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="#161514">'
 '<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">'
 '<link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png"><link rel="manifest" href="manifest.webmanifest">'
 +FONT+'<link rel="stylesheet" href="style.css?v='+V+'"></head><body class="booting">\n'+r('src/body.html')+r('src/boot.html')
 +'<script src="boot.js?v='+V+'"></script>\n</body></html>\n')
shutil.rmtree('out',ignore_errors=True);os.makedirs('out')
def w(n,c):open('out/'+n,'w',encoding='utf-8').write(c)
w('index.html',html);w('style.css','html{color-scheme:light dark}body{margin:0}img{max-width:100%}[hidden]{display:none!important}\n'+r('src/style.css')+r('src/pwa.css'))
w('app.js',r('src/app.js'));w('boot.js',r('src/boot.js').replace('__V__',V));w('sw.js',r('src/sw.js').replace('__V__',V));w('.nojekyll','')
for f in os.listdir('static'):shutil.copy('static/'+f,'out/'+f)
print('built',V)
