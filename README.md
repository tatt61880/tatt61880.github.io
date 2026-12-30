# tatt61880.github.io

tatt61880 が公開しているパズル、ツール、数学・可視化、競技プログラミング、記事のリンク集と、QRコード作成ツールを管理しています。

[リンク集を開く](https://tatt61880.github.io/) · [QRコード作成ツールを開く](https://tatt61880.github.io/qr/)

## リンク集の更新

[index.html](index.html) で、該当するジャンルの表に、1ページにつき1行（`<tr>`）を追加します。
左のセルにリンク先、アイコン、ページ名を、右のセルに説明を記入します。
表のレイアウトは [css/main.css](css/main.css) で調整します。

`./qr/` はこのリポジトリ内のページです。それ以外のリンク先とそのアイコンは各プロジェクトで管理しているため、このリポジトリだけを手元で開くと表示できません。

## QRコード作成ツール

[qr/index.html](qr/index.html) の入力欄に文字列を入れると、ブラウザ内でQRコードの画像が更新されます。日本語や絵文字にも対応しています。生成したQRコードは「拡大表示」で画面いっぱいに表示したり、「PNG保存」で画像として保存したりできます。

- [qr/src/main.js](qr/src/main.js) で入力、画像の描画、エラー表示を処理します。
- [qr/lib/qrcode.js](qr/lib/qrcode.js) は Kazuhiko Arase 氏の QRCode for JavaScript（MITライセンス）です。数字・英数字・UTF-8のバイト列を入力に応じて符号化します。混在する文字列でも、18桁以上連続する半角数字は数字モードで符号化します。

変換処理を変更したら、`こんにちは🌸` などを入力して読み取り結果を確認します。長すぎる入力でエラーが表示された後、短い文字列に戻すと画像が再表示されることも確認します。

## 作者欄のロゴ

[X](https://about.x.com/ja/who-we-are/brand-toolkit)、[Bluesky](https://bsky.social/about/support/icons)、[GitHub](https://brand.github.com/foundations/logo) のロゴの権利は各社に帰属します。

## 動作確認と公開

トップページとQRコード作成ツールでは、スクロール中もヘッダーが画面上部に残ります。
下にスクロールしてからタイトルを押すと、ページの先頭に戻ります。先頭ではタイトルのリンクは無効です。
この操作ではクエリパラメータを保持し、URLからフラグメントだけを削除します。閲覧履歴の項目は増えません。

トップページで左のTを押すと、スクロール位置を保ったままロゴのアニメーションを再生します。

ロゴの動作確認では、トップページの URL に `?logo=3` を付けると、通常の3回目（馬跳び）から自動で1回再生します。
`1`〜`12` で開始位置を指定でき、再生後にロゴを押すと続きから再生します。

ルートと `qr/` にはそれぞれ `package.json` と `Makefile` があります。リポジトリのルートから両方を確認できます。

```sh
make
make -C qr
```

どちらも必要に応じて `npm ci` を実行し、HTMLの検証とJavaScript・CSSの自動修正・整形を行います。
ルートの `npm run lint` では、`src/*.js` と `.github/scripts/*.mjs` をESLintで検査し、Prettierで整形します。
ルートの `make` は `npm test` も実行します。

`main` へのプッシュ時には [GitHub Actions](.github/workflows/pages-hash.yml) が公開用のコピーを作り、[ビルドスクリプト](.github/scripts/hashfilenames.mjs) がCSSとJavaScriptのファイル名にハッシュを付け、HTMLの参照先を更新します。
