# クリスマスツリー

**公開ページ：https://ara1228.github.io/christmas-tree/**

開くだけで動きます。視点の移動や印刷はキーボードで操作するので、パソコンでの利用がおすすめです。

Three.jsを使った、ブラウザーで動くインタラクティブなクリスマスツリーです。ツリーに飾りを配置したり、カメラを動かしたりできます。

![クリスマスツリーの画面](./docs/images/day.png)

## 主な機能

- 8種類の飾りを選んでツリーに配置
- 飾りの配置をブラウザーに自動保存・復元
- キーボードによるカメラ操作
- 配置数の上限や配置できない場所を画面に通知

## 自分のパソコンで動かす場合

見るだけなら、[公開ページ](https://ara1228.github.io/christmas-tree/)を開いてください。ダウンロードは不要です。

アプリはES ModulesとJSONモジュールを使用するため、`file://` で直接開くのではなく、ローカルHTTPサーバー経由で起動してください。

1. このリポジトリのルートフォルダーでターミナルを開きます。
2. Python 3を使って簡易サーバーを起動します。

   ```powershell
   python -m http.server 8000
   ```

3. 対応ブラウザーで <http://localhost:8000/> を開きます。
4. 終了するときは、サーバーを起動したターミナルで `Ctrl+C` を押します。

## 操作

| 操作 | 動作 |
|---|---|
| 飾りボタンをクリック | 配置する飾りを選択 |
| ツリーの葉をクリック | 選択中の飾りを配置 |
| W / S | ツリーに近づく / 離れる |
| A / D | ツリーの周りを回転 |
| Delete | 配置した飾りをすべて削除 |
| M | 保存番号メニューを開閉。番号の呼び出しや新しい番号での初期化 |
| L | 昼 / 夜を切り替え |
| P（押している間） | 印刷ボタンと案内を表示。ボタンを押すとA4縦で印刷 |

飾りはツリー全体で最大50個、同じ種類は最大20個まで配置できます。保存データはブラウザーの `localStorage` に保存され、別のブラウザーや端末とは共有されません。

## 技術構成

- HTML、CSS、JavaScript ES Modules
- Three.js r186（`/assets/three/` に同梱）
- JSON形式のシーン設定
- ブラウザーのLocal Storageによる状態保存

ビルド手順や外部ライブラリのインストールはありません。WebGLとES ModuleのJSON importに対応したブラウザーが必要です。

## ディレクトリ構成

```text
/
├── index.html
├── docs/images/          # 説明書用の画像
└── assets/
    ├── app.mjs           # 起動処理
    ├── config/           # シーンと操作の設定
    ├── controllers/      # 入力イベントと操作
    ├── css/
    │   └── style.css
    ├── models/           # 飾り状態と保存・復元
    ├── three/            # 同梱Three.js
    └── views/            # UI、3Dシーン、オブジェクト
```

## ドキュメント

- [利用者向け説明書](./利用者向け説明書.md)
- [スタッフ向け詳細仕様書](./スタッフ向け詳細仕様書.md)

## 制作について

アプリの基盤は自分で作りました。画面と操作、飾りの配置と重なりの判定、自動保存と呼び出し、カメラ、昼夜の切り替え、印刷です。降る雪、床の文字、ボールと雪の結晶の飾りも自作です。

星、靴下、リース、プレゼント、キャンディケインをはじめ、ほかの飾りや置物には、他の受講生の作品の形や配色を参考に、このアプリ用に作り直したものがあります。

制作には生成AIも使いました。飾りの形や大きさ、パーツは、デモを作ってもらって試しました。設計書などの構想の整理、エラーの原因探し、テストにも使い、最後は自分でも確認しています。

## ライセンス

このプロジェクトにはThree.js r186が含まれています。

```text
Three.js
Copyright 2010-2026 Three.js Authors
ライセンス: MIT

MIT License

Copyright (c) 2010-2026 Three.js Authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
