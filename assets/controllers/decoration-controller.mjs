// 処理: DOMイベントを検証し、DecorationModelへ命令して結果やエラーを画面へ返す。
import * as THREE from '../three/three.module.js';

export default class DecorationController {
    constructor(model, sceneView, appView) {
        // DOM入力をModelの操作へ変換し、結果をViewへ表示する。
        this.model = model;
        this.sceneView = sceneView;
        this.view = appView;
        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this.selectedType = 'ball';
    }

    start() {
        // 起動時の保存状態復元と、飾り操作に必要なイベントを登録する。
        this.restoreSavedState();
        this.view.decorationMenu.addEventListener('click', event => this.selectDecoration(event));
        this.view.canvas.addEventListener('click', event => this.placeDecoration(event));
        this.view.savedStateForm.addEventListener('submit', event => this.loadByCode(event));
        this.view.savedStateCodeInput.addEventListener('input', () => {
            this.view.savedStateCodeInput.value = this.view.savedStateCodeInput.value
                .replace(/[^0-9]/g, '')
                .slice(0, 6);
        });
        this.view.resetSavedStateButton.addEventListener('click', () => this.reset());
        window.addEventListener('keydown', event => this.handleKeyDown(event));
    }

    restoreSavedState() {
        // 前回状態を復元し、未保存または不正時には新しい空状態を作る。
        try {
            const code = this.model.loadActive();
            if (code) {
                this.view.showSaveCode(code);
                return;
            }
        } catch (error) {
            console.error('保存状態の復元に失敗しました。', error);
        }
        this.save();
    }

    selectDecoration(event) {
        // メニューから選ばれた種類を保持し、選択状態を画面へ反映する。
        const button = event.target.closest('button[data-decoration]');
        if (!button?.dataset.decoration) {
            return;
        }
        this.selectedType = button.dataset.decoration;
        this.view.setSelectedDecoration(button);
        this.view.setStatus(`${button.textContent}を選択中`);
    }

    placeDecoration(event) {
        // 画面上のクリックを葉との交差判定へ変換し、Modelへ配置を依頼する。
        const bounds = this.view.canvas.getBoundingClientRect();
        this.pointer.set(
            ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
            -((event.clientY - bounds.top) / bounds.height) * 2 + 1
        );
        this.raycaster.setFromCamera(this.pointer, this.sceneView.camera);
        const intersections = this.raycaster.intersectObjects(this.sceneView.leaves);
        if (intersections.length === 0) {
            return;
        }

        const hit = intersections[0];
        this.sceneView.tree.updateMatrixWorld(true);
        hit.object.updateWorldMatrix(true, false);
        const localPoint = hit.object.worldToLocal(hit.point.clone());
        try {
            const code = this.model.add(this.selectedType, hit.object, localPoint);
            this.view.showSaveCode(code);
            this.view.setStatus('');
        } catch (error) {
            console.error('飾りの配置に失敗しました。', error);
            this.view.setStatus(error.message);
        }
    }

    loadByCode(event) {
        // 入力された保存番号のデータをModelで復元する。
        event.preventDefault();
        if (!this.view.savedStateForm.reportValidity()) {
            return;
        }
        const code = this.view.savedStateCodeInput.value;
        try {
            this.model.load(code);
            this.view.showSaveCode(code);
            this.view.setStatus(`番号 ${code} を読み込みました。`);
            this.view.setSavedStateMenuOpen(false);
        } catch (error) {
            console.error('保存状態の読み込みに失敗しました。', error);
            this.view.setStatus(error.message);
        }
    }

    reset() {
        // 新しい保存番号を発行して飾りを消し、保存番号入力欄も閉じる。
        try {
            const code = this.model.removeAll(true);
            this.view.showSaveCode(code);
            this.view.setSavedStateMenuOpen(false);
            this.view.savedStateCodeInput.value = '';
            this.view.setStatus('飾りを空にしました。');
        } catch (error) {
            console.error('飾りの初期化に失敗しました。', error);
            this.view.setStatus(error.message);
        }
    }

    removeAll() {
        // 現在の保存番号を保ったまま全飾りを削除する。
        try {
            const code = this.model.removeAll();
            this.view.showSaveCode(code);
            this.view.setStatus('飾りをすべて削除しました。');
        } catch (error) {
            console.error('飾りの削除に失敗しました。', error);
            this.view.setStatus(error.message);
        }
    }

    save() {
        // Modelの現在状態を保存し、確定した番号を表示する。
        try {
            this.view.showSaveCode(this.model.save());
        } catch (error) {
            console.error('飾りの保存に失敗しました。', error);
        }
    }

    handleKeyDown(event) {
        // Mで保存番号欄、Deleteで全削除を操作する。
        if (
            event.key.toLowerCase() !== 'm'
            || event.target instanceof HTMLInputElement
            || event.target instanceof HTMLTextAreaElement
        ) {
            if (event.key === 'Delete') {
                event.preventDefault();
                this.removeAll();
            }
            return;
        }
        if (event.repeat) {
            return;
        }
        event.preventDefault();
        const isOpen = this.view.savedStateForm.hidden;
        this.view.setSavedStateMenuOpen(isOpen);
        if (isOpen) {
            this.view.savedStateCodeInput.focus();
        }
    }
}
