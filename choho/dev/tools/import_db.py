"""claude.ai の「朝報綴」のデータベースを書き出したファイル（1行に1件のJSON）を、choho-data の形に直して保存する。
使い方: python3 -I import_db.py <choho-data の場所> days <書き出し> [specials <書き出し> …]
中身が同じファイルは書き換えない。元の書き出しに無い号も消さない。"""
import json,os,re,sys
root,a=sys.argv[1],sys.argv[2:];n=c=0
for col,src in zip(a[::2],a[1::2]):
    assert col in('days','specials'),col
    os.makedirs(os.path.join(root,col),exist_ok=True)
    for l in open(src,encoding='utf-8'):
        if not l.strip():continue
        o=json.loads(l);i,d=o['id'],o['data']
        assert re.fullmatch(r'[\w-]+',i) and isinstance(d.get('date'),str),i
        if col=='days':assert d['date']==i,(i,d['date'])
        p=os.path.join(root,col,i+'.json');t=json.dumps(d,ensure_ascii=False,indent=1,sort_keys=True)+'\n'
        n+=1
        if not os.path.exists(p) or open(p,encoding='utf-8').read()!=t:open(p,'w',encoding='utf-8').write(t);c+=1
print(f'{n}件を確認、{c}件を書き込み')
