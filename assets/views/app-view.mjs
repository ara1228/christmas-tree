// 処理: DOM要素を一元参照し、選択状態、保存番号、通知パネルの表示を更新する。
export default class AppView {
    constructor() {
        // HTML要素への参照をまとめ、ControllerがDOM検索を繰り返さないようにする。
        this.canvas = document.getElementById('mainCanvas');
        this.decorationMenu = document.getElementById('decorationMenu');
        this.savedStatePanel = document.getElementById('savedStatePanel');
        this.decorationStatus = document.getElementById('decorationStatus');
        this.savedStateCodeDisplay = document.getElementById('savedStateCode');
        this.savedStateForm = document.getElementById('savedStateForm');
        this.savedStateCodeInput = document.getElementById('savedStateCodeInput');
        this.currentSaveCode = '';
        this.resetSavedStateButton = document.getElementById('resetSavedStateButton');
        this.savedStateKeyInstruction = document.getElementById('savedStateKeyInstruction');
        this.nightButton = document.getElementById('nightButton');
        this.nightKeyInstruction = document.getElementById('nightKeyInstruction');
        this.printButton = document.getElementById('printButton');
        this.printKeyInstruction = document.getElementById('printKeyInstruction');
        this.printImage = document.getElementById('printImage');
        this.printDate = document.getElementById('printDate');
    }

    setStatus(message) {
        // 操作結果やエラーを画面のステータス欄へ表示する。
        this.decorationStatus.textContent = message;
        this.decorationStatus.hidden = !message;
        this.updateSavedStatePanel();
    }

    setSelectedDecoration(button) {
        // 選択中の飾りだけをアクセシビリティ状態でも示す。
        this.decorationMenu.querySelectorAll('button[data-decoration]').forEach((option) => {
            option.setAttribute('aria-pressed', String(option === button));
        });
    }

    showSaveCode(code) {
        // 現在使っている保存番号を更新する。表示はMメニューの開閉に従う。
        this.currentSaveCode = code;
        this.savedStateCodeDisplay.textContent = `保存番号: ${code}`;
    }

    setSavedStateMenuOpen(isOpen) {
        this.savedStateForm.hidden = !isOpen;
        this.savedStateCodeDisplay.hidden = !isOpen;
        this.savedStateKeyInstruction.hidden = !isOpen;
        if (isOpen) {
            this.savedStateCodeInput.value = this.currentSaveCode;
        }
        this.updateSavedStatePanel();
    }

    updateSavedStatePanel() {
        this.savedStatePanel.hidden = (
            this.decorationStatus.hidden
            && this.savedStateCodeDisplay.hidden
            && this.savedStateForm.hidden
        );
    }
}
