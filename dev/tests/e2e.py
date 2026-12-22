"""偽物のGitHub（仮データ）で、iPad mini の画面の大きさで一通り動かす確認。
使い方: python3 dev/build.py && python3 dev/tests/e2e.py
必要: pip install playwright && python3 -m playwright install chromium
画面写真は dev/tests/shots/ に保存される（git には入らない）。"""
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
ok=True
def check(c,msg):
    global ok
    print(('OK  ' if c else 'NG  ')+msg);ok=ok and c
with sync_playwright() as pw:
    b=pw.chromium.launch();ctx=b.new_context(viewport={'width':744,'height':1133});ctx.route('https://api.github.com/**',handle)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL);pg.wait_for_timeout(600)
    pg.fill('#ghOwner','x');pg.fill('#ghToken','BAD');pg.click('.go');pg.wait_for_timeout(1200);check('トークン' in pg.inner_text('#setupMsg'),'間違ったトークンでエラー表示')
    pg.fill('#ghToken',TOKEN);pg.click('.go');pg.wait_for_timeout(2500);pg.screenshot(path=SH+'/1_riron.png')
    check(pg.locator('#tabs [data-tab]').count()==4,'タブが4つ')
    pg.click('#fbtn');pg.wait_for_timeout(200);pg.select_option('#rminS','0');pg.select_option('#rmaxS','99');pg.click('#kbtn');pg.locator('#kpop [data-kf="A"]').click();pg.wait_for_timeout(200)
    ids=lambda:pg.evaluate("[...document.querySelectorAll('#app #list .row')].map(r=>r.id.slice(1))")
    check(ids()==['1-2','2-1'] and 'ランク：A' in pg.inner_text('#fsum'),'理論ページのランクの絞り込み（A） '+str(ids()))
    pg.locator('#kpop [data-kf="外"]').click();pg.wait_for_timeout(200);check(len(ids())>2 and '1-1' not in ids() and '1-5' not in ids(),'Aとランク外 '+str(len(ids())))
    pg.screenshot(path=SH+'/1b_riron_rank.png');pg.locator('#app [data-fclr]').first.click();pg.wait_for_timeout(200);pg.click('#fbtn')
    pg.click('[data-rqe]');pg.click('#grid [data-jump="1-3"]');pg.wait_for_timeout(200);pg.click('[data-rqe]');pg.wait_for_timeout(200)
    check('rdy' in pg.evaluate("document.querySelector('#grid [data-jump=\"1-3\"]').className") and pg.locator('#app .note').count()==0,'理論ページで赤枠を編集できる（初期値の説明文は無し）')
    pg.click('#qgo');pg.wait_for_timeout(400);check(pg.evaluate('HJ.tab')=='q','理論問題集へ移動');pg.screenshot(path=SH+'/2_q.png')
    pg.locator('#kapp [data-act="qback"]').click();pg.wait_for_timeout(300)
    pg.click('#tabs [data-tab="k"]');pg.wait_for_timeout(400);pg.screenshot(path=SH+'/3_keisan.png')
    pg.locator('#kapp [data-act="qedit"]').click();pg.locator('#kapp #map [data-jump="0-3"]').click();pg.locator('#kapp [data-act="qedit"]').click();pg.wait_for_timeout(200)
    check(pg.evaluate("HJ.k().qr['0-3']")==1 and 'rdy' in (pg.locator('#kapp #map [data-jump="0-3"]').get_attribute('class') or ''),'計算ページで赤枠を編集できる')
    pg.locator('#kapp [data-rvk="k"][data-rvid="0-2"]').click();pg.wait_for_timeout(300)
    pg.click('#tabs [data-tab="v"]');pg.wait_for_timeout(400)
    check(pg.locator('#kapp [data-rvkind]').count()==2 and pg.locator('#kapp .rvtm').count()==0 and 'の問題はまだ入っていません' in pg.inner_text('#kapp #list'),'復習リストの中が理論・計算に分かれ、最初は理論（計算の問題は出ない）');pg.screenshot(path=SH+'/3a_fukushu_riron.png')
    pg.locator('#kapp [data-rvkind="k"]').click();pg.wait_for_timeout(300);tm=pg.locator('#kapp .rvtm:not(.sv)').inner_text()
    check('合計所要時間 残り' in tm and '表示中の所要時間' in pg.inner_text('#kapp .rvtm.sv') and '4分' in tm and '2問' in tm and '合計 4分' in tm,'復習リストに計算の所要時間（まだ済なし） '+tm.replace('\n',' '));pg.screenshot(path=SH+'/3b_fukushu.png')
    def rvnums(): return pg.locator('#kapp .rows .num').all_inner_texts()
    nums=lambda:[t.split('\n')[0] for t in rvnums()]
    def rvc(k,v): pg.locator('#kapp [data-rvcp="%s"]'%k).click();pg.wait_for_timeout(200);pg.locator('#kapp [data-rvc%s="%s"]'%(k,v)).click();pg.wait_for_timeout(300)
    def rvclr(): pg.locator('#kapp [data-act="rvcclr"]').click();pg.wait_for_timeout(300)
    check(pg.locator('#kapp .rvcf [data-rvcp]').count()==5 and pg.locator('#kapp [data-rvf]').count()==0 and pg.locator('#kapp [data-rvcsrt]').count()==1,'復習の計算側に計算ページと同じボタン（問題集・ランク・回転・ミスの型）と最後に復習（未・済）、番号順/優先順')
    pg.locator('#kapp [data-rvcp="b"]').click();pg.wait_for_timeout(200);check(pg.locator('#kapp [data-rvcb]').count()==2,'問題集の選択肢は入っている問題集だけ（すべて＋1-1）');pg.locator('#kapp [data-rvcp="b"]').click();pg.wait_for_timeout(200)
    rvc('s','t');check(nums()==['2'],'回転：△で絞り込み '+str(nums()))
    check('act' in (pg.locator('#kapp [data-rvcp="s"]').get_attribute('class') or ''),'選んだボタンが選ばれた表示')
    rvc('s','xt');check(nums()==['1','2'],'回転：穴（×・△） '+str(nums()))
    rvc('d','todo');check(nums()==['1','2'],'復習：未（まだ済なし） '+str(nums()))
    rvc('d','done');check(nums()==[],'復習：済（該当なし） '+str(nums()))
    rvclr();check(nums()==['1','2'] and pg.locator('#kapp [data-act="rvcclr"]').count()==0,'条件をクリアで解除 '+str(nums()))
    pg.evaluate("HJ.kApi.toggleRv('k','5-1')");rvc('s','t');pg.locator('#kapp [data-rvkind="r"]').click();pg.wait_for_timeout(300)
    check(pg.locator('#kapp [data-rvcp]').count()==0 and pg.locator('#kapp select[data-rvt="fA"]').count()==1 and pg.locator('#kapp select[data-rvt="fR"]').count()==1 and pg.locator('#kapp [data-rvpop="w"]').count()==1 and pg.locator('#kapp select[data-rvt="mx"]').count()==1 and pg.locator('#kapp select[data-rvt="dn"]').count()==1,'理論の側は理論ページと同じ絞り込み＋復習（未・済）で、計算の絞り込みが引き継がれない')
    pg.locator('#kapp select[data-rvt="fA"]').select_option('todo');pg.wait_for_timeout(250);check(nums()==[],'理論の側：未着手のみ（5-1は記録ありなので出ない） '+str(nums()))
    pg.locator('#kapp select[data-rvt="fA"]').select_option('done');pg.wait_for_timeout(250);check(nums()==['1'],'理論の側：着手済のみ '+str(nums()));pg.locator('#kapp [data-act="rvtclr"]').click();pg.wait_for_timeout(250)
    pg.locator('#kapp select[data-rvt="dn"]').select_option('done');pg.wait_for_timeout(250);check(nums()==[],'理論の側：復習済のみ（該当なし） '+str(nums()))
    pg.locator('#kapp select[data-rvt="dn"]').select_option('todo');pg.wait_for_timeout(250);check(nums()==['1'],'理論の側：復習未のみ '+str(nums()));pg.screenshot(path=SH+'/3e_fukushu_riron_filter.png');pg.locator('#kapp [data-act="rvtclr"]').click();pg.wait_for_timeout(250)
    pg.locator('#kapp [data-rvkind="k"]').click();pg.wait_for_timeout(300);check(nums()==['2'],'計算に戻ると計算の絞り込み（△）が残っている '+str(nums()));rvclr();pg.evaluate("HJ.kApi.toggleRv('k','5-1')");pg.wait_for_timeout(200)
    rvc('s','o');check(nums()==[],'回転：○で絞り込み（該当なし） '+str(nums()))
    rvc('s','xt');pg.locator('#kapp [data-rvcp="s"]').click();pg.wait_for_timeout(200);pg.screenshot(path=SH+'/3c_fukushu_filter.png');pg.locator('#kapp [data-rvcp="s"]').click();pg.wait_for_timeout(200);rvclr()
    pg.locator('#kapp [data-rvcsrt="pri"]').click();pg.wait_for_timeout(250);check(pg.locator('#kapp [data-rvcsrt="no"]').count()==1 and nums()==['1','2'],'優先順に切り替え（×が先） '+str(nums()));pg.locator('#kapp [data-rvcsrt="no"]').click();pg.wait_for_timeout(250)
    pg.locator('#kapp .rows [data-rec="0-2"][data-m="○"]').click();pg.wait_for_timeout(500);tm=pg.locator('#kapp .rvtm:not(.sv)').inner_text()
    check('残り' in tm and '1分' in tm and '1問' in tm and '合計 4分' in tm and '済 1問・3分' in tm,'済になった問題の時間を引く '+tm.replace('\n',' '));pg.screenshot(path=SH+'/3d_fukushu_done.png')
    pg.locator('#kapp [data-rvsub="imp"]').click();pg.wait_for_timeout(300);pg.screenshot(path=SH+'/4_kaizen.png')
    pg.click('#tabs [data-tab="c"]');pg.wait_for_timeout(400)
    pg.locator('#kapp button[data-cday]').first.click();pg.wait_for_timeout(300)
    pg.locator('#kapp [data-act="sta"][data-k="k"][data-v="30"]').click();pg.locator('#kapp [data-act="close"]').first.click();pg.wait_for_timeout(4500)
    check('data.json' in puts,'記録がGitHub（偽物）へ送られる');pg.screenshot(path=SH+'/5_calendar.png')
    pg.locator('#kapp button[data-cday="2026-12-18"]').click();pg.wait_for_timeout(300);sh=pg.inner_text('#kapp #sheet')
    check('制限時間の合計' in sh and '2分' in sh.split('制限時間の合計')[1][:8],'カレンダーの日の画面に計算個別の制限時間の合計 '+sh.split('制限時間の合計')[1][:8].replace('\n',' ') if '制限時間の合計' in sh else 'カレンダーの日の画面に計算個別の制限時間の合計（無し）');pg.screenshot(path=SH+'/5c_calendar_day.png');pg.locator('#kapp [data-act="close"]').first.click();pg.wait_for_timeout(300)
    ev=json.loads(store['data.json'])['k'].get('ev',{});lec=sorted((d,x) for d,a in ev.items() for x in a if d>='2027')
    check(len(lec)==23 and ev.get('2027-01-13')==['第31講'] and ev.get('2027-01-16')==['第32講'] and ev.get('2027-03-31')==['第53講'] and '2027-01-14' not in ev and '第30講' in ev.get('2026-12-19',[]),'講義（第31〜53講、1/13から3/31の水・土）がカレンダーに入り、保存される '+str(lec[:2])+'…'+str(lec[-1:]))
    pg.locator('#kapp [data-cm="1"]').click();pg.wait_for_timeout(400);check(pg.locator('#kapp .cev',has_text='第31講').count()==1,'1月のカレンダーに第31講');pg.screenshot(path=SH+'/5b_calendar_jan.png')
    ctx.set_offline(True);pg.reload();pg.wait_for_timeout(2500);check('booting' not in pg.evaluate('document.body.className'),'オフラインでも起動')
    check(pg.evaluate("JSON.stringify(Object.values(HJ.k().ev).flat().filter(x=>/^第(3[1-9]|4\\d|5[0-3])講$/.test(x)).length)")=='23','開き直しても講義が二重に入らない')
    ctx.set_offline(False)
    check(not errs,'ページのエラーなし '+str(errs[:3]))
    b.close()
srv.shutdown();print('結果:', 'すべてOK' if ok else '失敗あり');sys.exit(0 if ok else 1)
