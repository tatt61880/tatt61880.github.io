# tatt61880.github.io

tatt61880 が公開しているパズル、ツール、数学・可視化、競技プログラミング、記事のリンク集です。

[リンク集を開く](https://tatt61880.github.io/)

## リンク集の更新

[index.html](index.html) で、該当するジャンルの表に、1ページにつき1行（`<tr>`）を追加します。
左のセルにリンク先、アイコン、ページ名を、右のセルに説明を記入します。
表のレイアウトは [css/main.css](css/main.css) で調整します。

各ページとアイコンは、それぞれのリポジトリで管理しています。

## Live Server での確認

各リポジトリを同じ親フォルダーに置き、このリポジトリで VS Code の Live Server を起動すると、ポート `5500` でリンク集を開けます。
[Live Server の設定](.vscode/settings.json) の `mount` に登録したページは、同じポートで確認できます。
例えば、対称パズルはリンク集から開くと `http://127.0.0.1:5500/symmetry-puzzle/`、単独で起動すると `http://127.0.0.1:5510/` です。

各リポジトリで個別に起動する場合のポート番号は、それぞれの `.vscode/settings.json` の `liveServer.settings.port` で指定します。

| ジャンル | ポート番号 |
| --- | --- |
| パズル | 5510、5520、5530 |
| ツール | 5610、5620、5630、5640、5650、5660、5670、5680、5690 |
| 数学・可視化 | 5710、5720、5730、5740 |
| 競技プログラミング | 5810、5820 |
| 記事 | 5910 |

新しいページを追加するときは、リンク集の `mount` と `ignoreFiles` にも追加します。
ポート番号はジャンルごとに掲載順で10ずつ空けているので、途中に追加するときは前後の番号の間から未使用の番号を選べます。

## 作者欄のロゴ

[X](https://about.x.com/ja/who-we-are/brand-toolkit)、[Bluesky](https://bsky.social/about/support/icons)、[GitHub](https://brand.github.com/foundations/logo) のロゴの権利は各社に帰属します。

## 動作確認と公開

トップページでは、スクロール中もヘッダーが画面上部に残ります。
下にスクロールしてからタイトルを押すと、ページの先頭に戻ります。先頭ではタイトルのリンクは無効です。
この操作ではクエリパラメータを保持し、URLからフラグメントだけを削除します。閲覧履歴の項目は増えません。

トップページで左のTを押すと、スクロール位置を保ったままロゴのアニメーションを再生します。

ロゴの動作確認では、トップページの URL に `?logo=3` を付けると、通常の3回目（馬跳び）から自動で1回再生します。
`1`〜`12` で開始位置を指定でき、再生後にロゴを押すと続きから再生します。

`make` は必要に応じて `npm ci` を実行し、`npm test` と `npm run lint` を順に実行します。
`npm run lint` ではHTMLを検証し、JavaScriptとCSSを自動修正・整形します。
`src/*.js` と `.github/scripts/*.mjs` はESLintとPrettierの対象です。
`npm run lint:check` はファイルを書き換えずに検査します。GitHub Pages には、整形チェックを含む検査に合格したコミットだけを公開します。

`main` へのプッシュ時には [GitHub Actions](.github/workflows/pages-hash.yml) が公開用のコピーを作り、[ビルドスクリプト](.github/scripts/hashfilenames.mjs) がCSSとJavaScriptのファイル名にハッシュを付け、HTMLの参照先を更新します。
