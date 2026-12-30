"""組み立てて、リポジトリ直下（GitHub Pages で公開される場所）に配置し、r/<版>/ に版を保存する。
使い方: python3 dev/deploy.py "この版の短い説明"   （先に dev/VERSION を1つ上げること）
このあと git add -A && git commit && git push で公開される。"""
import os,shutil,json,sys,datetime,subprocess
D=os.path.dirname(os.path.abspath(__file__));A=os.environ.get('APPDIR',os.path.dirname(D))
V=open(os.path.join(D,'VERSION')).read().strip();note=sys.argv[1] if len(sys.argv)>1 else ''
subprocess.run([sys.executable,os.path.join(D,'build.py')],check=True)
O=os.path.join(D,'out')
for f in os.listdir(O):
    p=os.path.join(O,f)
    if os.path.isfile(p):shutil.copy(p,os.path.join(A,f))
rd=os.path.join(A,'r',V);os.makedirs(rd,exist_ok=True)
for f in os.listdir(O):
    if f in('sw.js','.nojekyll','world.json'):continue
    p=os.path.join(O,f)
    if os.path.isfile(p):shutil.copy(p,os.path.join(rd,f))
vp=os.path.join(A,'versions.json');vs=json.load(open(vp,encoding='utf-8')) if os.path.exists(vp) else []
vs=[x for x in vs if str(x['v'])!=V]
vs.insert(0,{'v':int(V),'date':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%-m/%-d'),'note':note})
keep=[str(x['v']) for x in vs[:5]]
for d in os.listdir(os.path.join(A,'r')):
    if d not in keep:shutil.rmtree(os.path.join(A,'r',d))
vs=[x for x in vs if str(x['v']) in keep]
json.dump(vs,open(vp,'w',encoding='utf-8'),ensure_ascii=False)
print('deployed',V,'kept',keep)
