"""e2e.py と yotei.py で共通：偽物のGitHub（仮データ）と、画面を出す小さなサーバー。"""
import json,base64,re,os,sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=os.path.join(D,'out');SH=os.path.join(D,'tests','shots');os.makedirs(SH,exist_ok=True)
store={'content.json':open(os.path.join(D,'fixtures','content.json'),encoding='utf-8').read(),'data.json':open(os.path.join(D,'fixtures','data.json'),encoding='utf-8').read()}
shas={k:'sha0' for k in store};puts=[];TOKEN='TESTTOKEN'
H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
def handle(route):
    q=route.request;u=q.url
    if q.method=='OPTIONS':return route.fulfill(status=204,headers=H,body='')
    if q.headers.get('authorization')!='Bearer '+TOKEN:return route.fulfill(status=401,headers=H,body='{}')
    if '/commits?' in u:return route.fulfill(status=200,content_type='application/json',headers=H,body=json.dumps([{'sha':'sha0','commit':{'message':'記録 テスト','committer':{'date':'2026-12-19T04:00:00Z'}}}]))
    m=re.search(r'/contents/([^?]+)',u);p=m.group(1)
    if q.method=='GET':
        if p not in store:return route.fulfill(status=404,headers=H,body='{}')
        return route.fulfill(status=200,content_type='application/json',headers=H,body=json.dumps({'sha':shas[p],'encoding':'base64','content':base64.b64encode(store[p].encode()).decode()}))
    b=json.loads(q.post_data);store[p]=base64.b64decode(b['content']).decode();shas[p]='sha%d'%(len(puts)+1);puts.append(p)
    return route.fulfill(status=200,content_type='application/json',headers=H,body=json.dumps({'content':{'sha':shas[p]}}))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=OUT))
threading.Thread(target=srv.serve_forever,daemon=True).start();URL='http://127.0.0.1:%d/'%srv.server_port
NG=[]
def check(c,msg):
    print(('OK  ' if c else 'NG  ')+msg,flush=True)
    if not c:NG.append(msg)
def finish():
    print('結果:','すべてOK' if not NG else '失敗あり %d件'%len(NG));sys.exit(1 if NG else 0)
