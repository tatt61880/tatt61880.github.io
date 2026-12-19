# tatt61880.github.io

tatt61880 が公開しているパズル、ツール、数学・可視化、競技プログラミング、記事のリンク集と、QRコード作成ツールを管理しています。

[リンク集を開く](https://tatt61880.github.io/) · [QRコード作成ツールを開く](https://tatt61880.github.io/qr/)

## リンク集の更新

[index.html](index.html) で、該当するジャンルの表に、1ページにつき1行（`<tr>`）を追加します。
左のセルにリンク先、アイコン、ページ名を、右のセルに説明を記入します。
表のレイアウトは [css/main.css](css/main.css) で調整します。

`./qr/` はこのリポジトリ内のページです。それ以外のリンク先とそのアイコンは各プロジェクトで管理しているため、このリポジトリだけを手元で開くと表示できません。

## QRコード作成ツール

[qr/index.html](qr/index.html) の入力欄に文字列を入れると、ブラウザ内でQRコードの画像が更新されます。日本語や絵文字にも対応しています。

- [qr/src/main.js](qr/src/main.js) で入力、UTF-8への変換、画像の描画、エラー表示を処理します。
- [qr/lib/qrcode.js](qr/lib/qrcode.js) は Kazuhiko Arase 氏の QRCode for JavaScript（MITライセンス）です。文字コードの下位8ビットを使うため、呼び出し側でUTF-8の各バイトを1文字ずつ渡しています。

変換処理を変更したら、`こんにちは🌸` などを入力して読み取り結果を確認します。長すぎる入力でエラーが表示された後、短い文字列に戻すと画像が再表示されることも確認します。

## 動作確認と公開

ロゴの動作確認では、トップページの URL に `?logo=3` を付けると、通常の3回目（馬跳び）から自動で1回再生します。
`1`〜`12` で開始位置を指定でき、再生後にロゴを押すと続きから再生します。

ルートと `qr/` にはそれぞれ `package.json` と `Makefile` があります。リポジトリのルートから両方を確認できます。

```sh
make
make -C qr
```

どちらも必要に応じて `npm ci` を実行し、HTMLの検証とCSSの自動修正・整形を行います。
ルートの `make` は公開用スクリプトのテストも実行し、`make -C qr` はJavaScriptも自動修正・整形します。

`main` へのプッシュ時には [GitHub Actions](.github/workflows/pages-hash.yml) が公開用のコピーを作り、[ビルドスクリプト](.github/scripts/hashfilenames.mjs) がCSSとJavaScriptのファイル名にハッシュを付け、HTMLの参照先を更新します。
