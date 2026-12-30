# tatt61880.github.io

tatt61880 が公開しているパズル、ツール、数学・可視化、競技プログラミング、記事のリンク集です。

[リンク集を開く](https://tatt61880.github.io/)

## リンク集の更新

[index.html](index.html) で、該当するジャンルの表に、1ページにつき1行（`<tr>`）を追加します。
左のセルにリンク先、アイコン、ページ名を、右のセルに説明を記入します。
表のレイアウトは [css/main.css](css/main.css) で調整します。

各ページとアイコンは、それぞれのリポジトリで管理しています。
VS Code の Live Server で手元のページも確認するには、各リポジトリをこのリポジトリと同じ親フォルダーに置いてください。
新しいページを追加したら、[Live Server の設定](.vscode/settings.json) の `mount` と `ignoreFiles` にも追加します。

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
