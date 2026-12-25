// 処理: 設定から3Dシーンを構成し、アニメーション、カメラ、昼夜、印刷表示を管理する。
import * as THREE from '../three/three.module.js';
import createChristmasTree from './scene/objects/christmas-tree.mjs';
import createFloorText from './scene/objects/floor-text.mjs';
import createSantaObject from './scene/objects/santa.mjs';
import createBrickFloor from './scene/objects/brick-floor.mjs';
import createSnowfall from './scene/objects/snowfall.mjs';
import createHouse from './scene/objects/house.mjs';
import createFloorGiftBoxes from './scene/objects/floor-gift-boxes.mjs';
import createClockTower from './scene/objects/clock-tower.mjs';

export default class SceneView {
    constructor(settings, canvas) {
        // Three.jsのシーンと常設オブジェクトを組み立て、描画環境を保持する。
        this.settings = settings;
        this.scene = new THREE.Scene();
        this.scene.name = 'christmas-scene';
        document.body.style.setProperty('--scene-background', settings.background.day);

        this.camera = new THREE.PerspectiveCamera(
            settings.camera.fov,
            window.innerWidth / window.innerHeight,
            settings.camera.near,
            settings.camera.far
        );
        this.cameraTarget = new THREE.Vector3(...settings.camera.homeTarget);
        this.camera.position.set(...settings.camera.homePosition);
        this.camera.lookAt(this.cameraTarget);

        this.renderer = new THREE.WebGLRenderer({
            canvas,
            preserveDrawingBuffer: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);

        const { tree, leaves } = createChristmasTree();
        this.tree = tree;
        this.leaves = leaves;
        this.scene.add(tree);

        const floorTopY = settings.floor.topY;
        this.floorRadius = settings.floor.radius;
        const landscape = new THREE.Group();
        landscape.name = 'landscape';
        landscape.add(createBrickFloor(this.floorRadius, floorTopY));

        const house = createHouse(floorTopY);
        this.scene.add(house);
        settings.floorText.items.forEach(({ text, radius, color }) => {
            landscape.add(createFloorText(text, radius, color));
        });

        const santa = createSantaObject();
        santa.scale.set(...settings.santa.scale);
        santa.position.set(
            settings.santa.position[0],
            floorTopY + settings.santa.position[1],
            settings.santa.position[2]
        );
        landscape.add(santa);

        this.clockTower = createClockTower(floorTopY);
        landscape.add(this.clockTower.group);
        this.scene.add(landscape);
        this.scene.add(createFloorGiftBoxes(floorTopY, house));
        this.updateSnowfall = createSnowfall(
            this.scene,
            this.floorRadius,
            floorTopY
        );

        const ambientLight = new THREE.AmbientLight(
            settings.lighting.ambientColor,
            settings.lighting.ambientIntensity
        );
        ambientLight.name = 'ambient-light';
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(
            settings.lighting.directionalColor,
            settings.lighting.directionalIntensity
        );
        directionalLight.name = 'directional-light';
        directionalLight.position.set(...settings.lighting.directionalPosition);
        this.scene.add(directionalLight);
    }

    render() {
        // 現在のカメラとシーンの状態をキャンバスへ描画する。
        this.renderer.render(this.scene, this.camera);
    }

    startAnimation() {
        // 雪と時計を更新してから各フレームを描画する。
        const animate = () => {
            requestAnimationFrame(animate);
            this.updateSnowfall();
            this.clockTower.updateTime();
            this.render();
        };
        animate();
    }

    resize() {
        // 表示領域に合わせて描画サイズとカメラの縦横比を更新する。
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.render();
    }

    moveCamera(key) {
        // WASD操作に応じてカメラを水平移動または回転させる。
        const camera = this.camera;
        const moveStep = this.settings.controls.moveStep;
        const minimumRadius = Math.max(
            ...this.leaves.map(leaf => leaf.userData.coneRadius)
        ) + this.settings.camera.minimumTreeClearance;

        if (key === 'a' || key === 'd') {
            const angle = THREE.MathUtils.degToRad(this.settings.controls.rotateStepDegrees)
                * (key === 'a' ? -1 : 1);
            const cosine = Math.cos(angle);
            const sine = Math.sin(angle);
            const x = camera.position.x;
            const z = camera.position.z;
            camera.position.x = x * cosine - z * sine;
            camera.position.z = x * sine + z * cosine;
        } else {
            const radial = camera.position.clone();
            radial.y = 0;
            const currentRadius = radial.length();
            radial.normalize();
            const radiusChange = key === 'w' ? -moveStep : moveStep;
            const nextRadius = THREE.MathUtils.clamp(
                currentRadius + radiusChange,
                minimumRadius,
                this.floorRadius * this.settings.camera.maximumFloorRadiusMultiplier
            );
            camera.position.x = radial.x * nextRadius;
            camera.position.z = radial.z * nextRadius;
        }
        camera.lookAt(this.cameraTarget);
        this.render();
    }

    setNight(isNight) {
        // 背景色とCSS状態を切り替える。
        document.body.classList.toggle('is-night', isNight);
        document.body.style.setProperty(
            '--scene-background',
            isNight ? this.settings.background.night : this.settings.background.day
        );
    }

    preparePrint(image, dateElement) {
        // 画面状態を保存し、A4縦向きの構図で画像を書き出す。
        if (this.printLayoutActive) {
            return;
        }
        const today = new Date();
        dateElement.dateTime = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, '0'),
            String(today.getDate()).padStart(2, '0')
        ].join('-');
        dateElement.textContent = new Intl.DateTimeFormat('ja-JP', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }).format(today);

        this.printLayoutActive = true;
        this.screenCameraPosition = this.camera.position.clone();
        this.screenCameraTarget = this.cameraTarget.clone();
        this.screenCameraFov = this.camera.fov;
        this.camera.position.fromArray(this.settings.camera.printPosition);
        this.cameraTarget.fromArray(this.settings.camera.printTarget);
        this.camera.fov = this.settings.camera.printFov;
        this.camera.aspect = 210 / 297;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(1588, 2246, false);
        this.camera.lookAt(this.cameraTarget);
        this.render();
        image.src = this.renderer.domElement.toDataURL('image/png');
    }

    restoreScreen() {
        // 印刷用カメラ設定を解除し、保存していた画面表示へ戻す。
        if (!this.printLayoutActive) {
            return;
        }
        this.camera.position.copy(this.screenCameraPosition);
        this.cameraTarget.copy(this.screenCameraTarget);
        this.camera.fov = this.screenCameraFov;
        this.printLayoutActive = false;
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(this.cameraTarget);
        this.render();
    }
}
