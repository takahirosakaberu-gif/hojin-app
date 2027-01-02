# 法人税 周回表（iPad用Webアプリ）— 開発メモ

税理士試験・法人税法の学習記録アプリ。利用者はiPad mini（縦 744×1133）で、ホーム画面に追加して使っている（PWA）。
利用者はGitHubの初心者。説明は平易な日本語で、手順は具体的に書くこと。

## 置き場所

- **このリポジトリ（公開）** `takahirosakaberu-gif/hojin-app`
  - GitHub Pagesで公開中：https://takahirosakaberu-gif.github.io/hojin-app/
  - 直下のファイル（index.html, *.js, sw.js, icon など）と `r/`、`versions.json` は**組み立て済みの完成品**。直接編集しない
  - 元のファイルは `dev/`
- **データ（非公開）** `takahirosakaberu-gif/hojin-data`
  - `content.json`：理論の題一覧 `CH`、問題一覧 `P`、理論問題集の大分類 `QC`
  - `data.json`：記録（`r`＝理論暗記、`k`＝計算・理論問題集・復習・改善・カレンダーなど）。iPadのアプリが自動で上書き保存し、保存のたびにコミットが積み重なる

## 絶対に守ること

1. **公開リポジトリに、問題名・理論の題名・記録・トークンを入れない。** それらはhojin-dataだけに置く。`dev/fixtures/` は仮データのみ。`dev/build.py` に簡易チェックあり
2. **記録の形は「項目を足すだけ」。** 既存の項目を消す・意味を変える・作り変えることはしない（以前の版に戻しても記録が壊れないようにするため）
   - 計算の `get(id)` は履歴 `h` の各要素を `{m,d,g,n}` に正規化し、それ以外の項目を落とす。履歴の要素に新しい項目は足さず、`S` の別の場所に持つ（例：克服済みは `S.iok`）
3. **公開前に必ず試す。** 下の手順で偽物のGitHubを使った確認を通し、iPad miniの大きさの画面写真を自分の目で見る
4. **hojin-dataの `data.json` を直接書き換えない。** 利用者のiPadが書き込んでいる。初期値が必要なら、アプリ側で「無ければ入れる」形にする（例：`S.qrs` で一度だけ入れる）

## 変更の手順

```bash
# 1. dev/src/ を編集
# 2. dev/VERSION を1つ上げる（画面の「第◯版」になる）
python3 dev/build.py            # dev/out/ に組み立て
python3 dev/tests/e2e.py        # 偽物のGitHubで確認。写真は dev/tests/shots/
python3 dev/tests/yotei.py      # 「やる日」の確認（e2e.py と同時に動かしてよい。共通部分は common.py）
python3 dev/deploy.py "この版の短い説明"   # 直下へ配置し、r/<版>/ に保存（直近5版）
git add -A && git commit -m "第◯版：…" && git push
```

- `e2e.py` には `pip install playwright` と `python3 -m playwright install chromium` が必要
- 問題一覧を変える・項目を足すときは、hojin-dataの `content.json` を編集する。**アプリを先に公開し、そのあとで content.json を更新する**（古いアプリが新しいデータで壊れないように）
- 利用者への案内の決まり文句：「アプリを完全に閉じて開き直してください。右上の☁︎で『第◯版』と出ていれば反映されています」

## dev/src の構成

- `boot.html` / `boot.js`：起動、初回設定（GitHubのユーザー名・リポジトリ名・トークン）、GitHubとの同期（保存の数秒後に `data.json` をPUT）、☁︎の画面（版の切り替え・記録の巻き戻し）、以前の版を使用中の表示
  - 同期は `Storage.prototype.setItem` を包んで、`hojin-riron-v1` / `hojin-keisan-v1` の保存を検知している
  - 版の切り替え：`localStorage['hj-pin']` に版番号を入れ、`r/<版>/` へ移動する
- `sw.js`：オフライン用（画面の遷移と versions.json はネット優先、その他はキャッシュ優先）
- `nav.html` / `shell.js`：上のタブ（理論・計算・復習・カレンダー）と画面の切り替え（`HJ.show(t)`）。`t` は r, q（理論問題集。タブは「理論」が選択状態）, k, v, c
- `app.html` / `css.html` / `riron.js`：理論暗記（通常のDOMの `#app`）
- `kmain.js`：それ以外のすべて（`#kapp` の shadow DOM 内）
  - 計算と理論問題集は同じ仕組み。本 `BK` の添字 0〜4 と 7 が計算、5〜6 と 8 が理論問題集（`isQ`）
  - 7・8 は「その他」。利用者が「＋ 新規を追加」で入れた項目（テストなど）で、`S.add` に `{id:'x1',q,no,n,tm,del}` で持つ。消しても `del:1` を付けるだけで、idは使い回さない（`addSync()` が `T`・`BY` に反映）
  - **やる日**（日付ごとの予定）は `S.pl={日付:[{k,id,a:決めた日,mv:移した先}]}`。済かどうかは持たず、`plDn()` が記録から求める（やる日以降の記録、または決めた翌日からやる日までの記録があれば済）。1題につき、まだの予定は1つだけ（`plPut`）。過ぎた日の分を移すと元の日に `mv` の跡を残す。勝手に今日へは移さない
    - 表示は、カレンダーの一番上 `plSec`、升 `plCell`、日付の画面 `plDay`、問題・理論の画面 `plBox`、復習リストの割り振り `paPanel`（状態は `pa`）
  - ○のときのメモ（備忘録）は、ミスのメモと同じ履歴の `n` に入れる。型の無い○は改善ノートに出さず、自動で画面も開かない（下の表示の「メモを書く」`memoAsk`）
  - 復習リスト・改善ノート（`renderImp`、テストは `S.tests`）・カレンダー・勉強時間（`S.st`）・印刷（`printCal`）
  - シート（下から出る画面）は状態変数（`openId, az, mz, gz, rz, cz, wz, dz, tz`）で管理。`busy()`、`render()` の末尾、`closeSheet()` の3か所をそろえて直す
  - 入力欄の `change` で画面を作り直すとボタンの押下が消えるため、`noSheet=true` の間に `gChanged()` を呼ぶ形にしている
- **画面上端のぼやけ（iPadOS 26）**：上の帯 `#tabs` がいつも画面の上端にあり、上端に触れる固定の要素がほかに無いときだけ、ぼやけずに色で塗られる（推測を含む）。崩さないこと
  - かぶせ画面・幕（`.ov`、`.busy`、`#syncDlg::backdrop`）は `inset:0` にせず、帯の下（`--tabh`）から出す
  - スクロールを止めるのは `html` だけ。`body` も `overflow:hidden` にすると帯が画面の外へ飛ぶ
  - `e2e.py` の「上端：…」がこれを確認している
- `pwa.css`：iPad用に足した見た目（安全領域、設定画面、☁︎の画面など）

## 記録の決まりごと

- 記号：○＝間違いなし、D＝ごく小さなミス、△＝骨格は分かるが一部不明・または間違えた、×＝全く分からない（急いで対応）
- 1日の区切りは朝4時（`today()`）
- 色：計算＝やや濃い水色 `#1789b0`、理論＝赤 `#dc4b60`、講義＝黄 `#d9a400`
- ボタンは指で押しやすい大きさ（目安 44px 以上）。iPadの縦画面が前提
