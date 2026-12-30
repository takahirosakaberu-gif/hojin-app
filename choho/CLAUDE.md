# 朝報綴（iPad用Webアプリ）— 開発メモ

毎朝の記事を紙面の形で読むアプリ。利用者はiPad mini（縦 744×1133）で、ホーム画面に追加して使う（PWA）。
利用者はGitHubの初心者。説明は平易な日本語で、手順は具体的に書くこと。

## 置き場所

- **このリポジトリ（公開）** `choho-app`：GitHub Pagesで公開。直下のファイルと `r/`、`versions.json` は組み立て済みの完成品なので直接編集しない。元のファイルは `dev/`
- **データ（非公開）** `choho-data`
  - `days/YYYY-MM-DD.json`：その日の号。`specials/week-YYYY-MM-DD.json`：週刊特別版。`images/`：記事の写真（あれば。記事の `image.src` に `images/ファイル名` と書く）
  - 形は claude.ai のページ「朝報綴」のデータベース（`days` / `specials`）と同じ。書き出しからの変換は `dev/tools/import_db.py`

## 絶対に守ること

1. **公開リポジトリに記事・トークンを入れない。** `dev/fixtures/` は仮データのみ
2. **アプリは読むだけ。** GitHubへの書き込みを足さない（トークンは Contents の Read-only で動く）
3. **端末の中の保存名はすべて `choho` で始める。** 周回表（`hojin-` / `hj-`）と Eques（`eques-`）が同じ住所（github.io）に載っており、localStorage・キャッシュ・IndexedDB を共有しているため
4. **公開前に必ず試す。** 画面写真を自分の目で見る
5. 記事の形は「項目を足すだけ」。以前の版でも読めるようにする

## 変更の手順

```bash
# 1. dev/src/ を編集し、dev/VERSION を1つ上げる
python3 dev/build.py
node dev/tests/e2e.js                    # 仮データ。写真は dev/tests/shots/kari/
node dev/tests/e2e.js ../choho-data      # 実データ（あれば）。写真は dev/tests/shots/real/
python3 dev/deploy.py "この版の短い説明"   # 直下へ配置し、r/<版>/ に保存（直近5版）
git add -A && git commit -m "第◯版：…" && git push
```

## dev/src の構成

- `boot.js`：初回設定、受け取り（一覧 git/trees を見て、変わったファイルだけ取得し IndexedDB に保存）、☁︎の画面、版の切り替え。画面側には `CHDB`（claude.ai のデータベースと同じ書き方の読み出し口）を渡す
- `app.js`：紙面（一面・要約版・記事・特別版・過去の号）。claude.ai のページから引き継いだもの
- `style.css` / `pwa.css`：紙面の見た目／iPad用に足した見た目
- `sw.js`：オフライン用

## 上端のぼかし（iPadOS 26）

`header.bar` は「画面の一番上から・横幅いっぱい・不透明・起動中も表示」を崩さない。backdrop-filter を使わない。status-bar-style は default のまま。
