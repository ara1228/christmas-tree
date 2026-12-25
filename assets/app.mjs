/**
 * 処理: 設定と実装を読み込み、生成器の一覧を作り、Model/View/Controllerを接続して起動する。
 * Three.js r186 is included in ./three/.
 * Copyright 2010-2026 Three.js Authors
 * Licensed under the MIT License. See the project README.md for the license text.
 */
import settings from './config/scene-settings.json' with { type: 'json' };
import createBall from './views/scene/objects/decorations/ball.mjs';
import createStar from './views/scene/objects/decorations/star.mjs';
import createSnowflake from './views/scene/objects/decorations/snowflake.mjs';
import createGift from './views/scene/objects/decorations/gift.mjs';
import createBell from './views/scene/objects/decorations/bell.mjs';
import createCandyCane from './views/scene/objects/decorations/candy-cane.mjs';
import createWreath from './views/scene/objects/decorations/wreath.mjs';
import createStocking from './views/scene/objects/decorations/stocking.mjs';
import DecorationStore from './models/decoration-store.mjs';
import DecorationModel from './models/decoration-model.mjs';
import AppView from './views/app-view.mjs';
import SceneView from './views/scene-view.mjs';
import DecorationController from './controllers/decoration-controller.mjs';
import SceneController from './controllers/scene-controller.mjs';

const decorationFactories = {
    ball: createBall,
    star: createStar,
    snowflake: createSnowflake,
    gift: createGift,
    bell: createBell,
    candyCane: createCandyCane,
    wreath: createWreath,
    stocking: createStocking
};

// 起動時に共有するView、保存Store、飾りModelを依存関係の順に生成する。
const appView = new AppView();
const sceneView = new SceneView(settings, appView.canvas);
const decorationStore = new DecorationStore(
    settings,
    Object.keys(decorationFactories)
);
const decorationModel = new DecorationModel(
    settings,
    sceneView,
    decorationFactories,
    decorationStore
);

// 入力イベントをControllerに登録し、最後に連続描画を開始する。
new DecorationController(decorationModel, sceneView, appView).start();
new SceneController(sceneView, appView).start();
sceneView.startAnimation();
