// 処理: Three.jsの飾りを生成・配置し、状態の直列化、復元、破棄を担う。
import * as THREE from '../three/three.module.js';

const defaultOrientationAxis = new THREE.Vector3(0, 0, 1);
const defaultSurfaceNormal = new THREE.Vector3(0, 1, 0);

export default class DecorationModel {
    constructor(settings, sceneView, decorationFactories, store) {
        // 飾りの状態を保持し、SceneView/Storeと連携して配置・保存を行う。
        this.settings = settings;
        this.tree = sceneView.tree;
        this.factories = decorationFactories;
        this.store = store;
        this.decorations = [];
        this.nextDecoration = 0;
        this.currentCode = null;
    }

    serialize(code = this.currentCode) {
        // Three.jsオブジェクトをlocalStorage向けの数値配列へ変換する。
        return {
            saveCode: code,
            nextDecoration: this.nextDecoration,
            decorations: this.decorations.map((decoration) => ({
                type: decoration.userData.decorationType,
                size: decoration.userData.decorationSize,
                color: decoration.userData.decorationColor,
                position: decoration.position.toArray(),
                quaternion: decoration.quaternion.toArray(),
                scale: decoration.scale.toArray()
            }))
        };
    }

    save(code = this.currentCode) {
        // 現在の配置を直列化して保存し、使用番号を更新する。
        this.currentCode = this.store.save(this.serialize(code), code || undefined);
        return this.currentCode;
    }

    loadActive() {
        // Storeに保存された最後の状態があれば、シーンへ反映する。
        const saved = this.store.loadActive();
        if (!saved) {
            return null;
        }
        this.restore(saved.state);
        this.currentCode = saved.code;
        return saved.code;
    }

    load(code) {
        // 指定番号の保存状態を読み込み、現在の飾りを置き換える。
        const state = this.store.load(code);
        this.restore(state);
        this.currentCode = code;
        return code;
    }

    restore(state) {
        // 保存データから飾りを作り直し、ツリー上の状態を復元する。
        this.clearObjects();
        for (const saved of state.decorations) {
            const decoration = this.factories[saved.type](saved.size, saved.color);
            decoration.name = `decoration-${saved.type}-${this.decorations.length + 1}`;
            decoration.position.fromArray(saved.position);
            decoration.quaternion.fromArray(saved.quaternion).normalize();
            decoration.scale.fromArray(saved.scale);
            decoration.userData.decorationType = saved.type;
            decoration.userData.decorationSize = saved.size;
            decoration.userData.decorationColor = saved.color;
            this.tree.add(decoration);
            this.decorations.push(decoration);
        }
        this.nextDecoration = state.nextDecoration;
    }

    add(type, leaf, hitLocal) {
        // 個数制限と種類別設定を確認してから、葉の表面上の配置候補を探す。
        const typeCount = this.decorations.reduce(
            (count, decoration) => count + (decoration.userData.decorationType === type),
            0
        );
        const limits = this.settings.decorations.limits;
        if (this.decorations.length >= limits.totalObjects) {
            throw new Error(`飾りは最大${limits.totalObjects}個です。`);
        }
        if (typeCount >= limits.perType) {
            throw new Error(`同じ飾りは最大${limits.perType}個です。`);
        }
        const size = this.settings.decorations.sizes[
            this.nextDecoration % this.settings.decorations.sizes.length
        ];
        const colors = type === 'snowflake'
            ? this.settings.decorations.snowflake.colors
            : this.settings.decorations.colors;
        const color = colors[
            (type === 'snowflake' ? typeCount : this.nextDecoration) % colors.length
        ];
        const createDecoration = this.factories[type];
        if (!createDecoration) {
            throw new Error(`使えない飾りです: ${type}`);
        }

        const decoration = createDecoration(size, color);
        const position = this.findPosition(decoration, leaf, hitLocal);
        if (!position) {
            disposeDecoration(decoration);
            throw new Error('ここには置けません。別の場所を選んでください。');
        }

        decoration.position.copy(position.position);
        decoration.quaternion.copy(position.quaternion);
        decoration.name = `decoration-${type}-${this.decorations.length + 1}`;
        decoration.userData.decorationType = type;
        decoration.userData.decorationSize = size;
        decoration.userData.decorationColor = color;
        this.tree.add(decoration);
        this.decorations.push(decoration);
        this.nextDecoration++;
        return this.save();
    }

    removeAll(newCode = false) {
        // 飾りを空にして番号を維持または再発行し、その状態を保存する。
        const code = newCode ? this.store.createCode() : this.currentCode;
        this.clearObjects();
        this.nextDecoration = 0;
        return this.save(code);
    }

    clearObjects() {
        // シーンから飾りを外し、飾り専用のジオメトリと材質を解放する。
        for (const decoration of this.decorations) {
            this.tree.remove(decoration);
            disposeDecoration(decoration);
        }
        this.decorations.length = 0;
    }

    findPosition(decoration, leaf, hitLocal) {
        // クリック位置の近傍を走査し、形状の投影範囲が葉に接する姿勢を求める。
        const radius = leaf.userData.coneRadius;
        const height = leaf.userData.coneHeight;
        const clearanceRadius = decoration.userData.clearanceRadius;
        const surfaceBounds = getSurfaceBounds(decoration);
        const inverseRotation = new THREE.Quaternion();
        const localNormal = new THREE.Vector3();
        const surfacePoint = new THREE.Vector3();
        const candidatePosition = new THREE.Vector3();
        const candidateNormal = new THREE.Vector3();
        const coneAxis = new THREE.Vector3();
        const normalMatrix = new THREE.Matrix3();
        const startAngle = Math.atan2(hitLocal.z, hitLocal.x);
        const levelCount = Math.ceil(height / this.settings.controls.decorationLevelStep);

        // 葉のワールド変換と法線変換を一度準備し、配置候補を同じ座標系で調べる。
        leaf.updateMatrix();
        coneAxis.set(0, 1, 0).transformDirection(leaf.matrix);
        normalMatrix.getNormalMatrix(leaf.matrix);
        for (let levelIndex = 0; levelIndex <= levelCount; levelIndex++) {
            // クリック位置から上下へ交互に候補を広げ、葉の端に出ない高さに制限する。
            const levelOffset = levelIndex === 0
                ? 0
                : Math.ceil(levelIndex / 2)
                    * this.settings.controls.decorationLevelStep
                    * (levelIndex % 2 === 1 ? 1 : -1);
            const y = THREE.MathUtils.clamp(
                hitLocal.y + levelOffset,
                -height / 2 + clearanceRadius,
                height / 2 - clearanceRadius
            );
            const surfaceRadius = radius * (height / 2 - y) / height;
            if (surfaceRadius < clearanceRadius) {
                continue;
            }

            const angleStep = Math.max(
                0.08,
                Math.min(0.5, clearanceRadius * 1.8 / surfaceRadius)
            );
            const angleCount = Math.min(64, Math.max(8, Math.ceil(Math.PI * 2 / angleStep)));
            for (let angleIndex = 0; angleIndex <= Math.floor(angleCount / 2); angleIndex++) {
                // クリックした角度の近傍から左右交互に周方向を探索する。
                const angleOffset = angleIndex * Math.PI * 2 / angleCount;
                const directionCount = angleIndex === 0 ? 1 : 2;
                for (let directionIndex = 0; directionIndex < directionCount; directionIndex++) {
                    const angle = startAngle
                        + (directionIndex === 0 ? angleOffset : -angleOffset);
                    if (levelIndex === 0 && angleIndex === 0) {
                        surfacePoint.copy(hitLocal);
                    } else {
                        surfacePoint.set(
                            Math.cos(angle) * surfaceRadius,
                            y,
                            Math.sin(angle) * surfaceRadius
                        );
                    }
                    candidatePosition.copy(surfacePoint).applyMatrix4(leaf.matrix);
                    candidateNormal.set(
                        Math.cos(angle),
                        radius / height,
                        Math.sin(angle)
                    ).applyMatrix3(normalMatrix).normalize();

                    const quaternion = getDecorationOrientation(
                        decoration,
                        candidateNormal,
                        coneAxis
                    );
                    // 飾りの境界箱を法線方向へ投影し、葉から浮かない最小距離を求める。
                    inverseRotation.copy(quaternion).invert();
                    localNormal.copy(candidateNormal).applyQuaternion(inverseRotation);
                    let minimumProjection = 0;
                    for (const bound of surfaceBounds) {
                        minimumProjection = Math.min(
                            minimumProjection,
                            bound.center.dot(localNormal)
                                - Math.abs(bound.axisX.dot(localNormal))
                                - Math.abs(bound.axisY.dot(localNormal))
                                - Math.abs(bound.axisZ.dot(localNormal))
                        );
                    }
                    candidatePosition.addScaledVector(
                        candidateNormal,
                        Math.max(0, -minimumProjection + 0.01)
                    );

                    if (!this.overlaps(candidatePosition, clearanceRadius)) {
                        return {
                            position: candidatePosition.clone(),
                            quaternion
                        };
                    }
                }
            }
        }
        return null;
    }

    overlaps(position, clearanceRadius) {
        // 既存の飾りとの中心距離を調べ、見た目の重なりを避ける。
        return this.decorations.some((existing) => {
            const minimumDistance = clearanceRadius
                + existing.userData.clearanceRadius
                + this.settings.controls.decorationCollisionGap;
            return position.distanceToSquared(existing.position) < minimumDistance ** 2;
        });
    }
}

function getDecorationOrientation(decoration, normal, coneAxis) {
    // 靴下は法線に面を合わせたあと履き口を円錐頂点側へ回し、他の飾りは通常の法線合わせを行う。
    if (decoration.userData.alignCuffToConeApex) {
        const forward = normal.clone().normalize();
        const normalAxis = decoration.userData.surfaceNormalAxis
            || defaultOrientationAxis;
        const upAxis = decoration.userData.surfaceUpAxis
            || new THREE.Vector3(0, 1, 0);
        const orientation = new THREE.Quaternion().setFromUnitVectors(
            normalAxis,
            forward
        );
        const currentUp = upAxis.clone().applyQuaternion(orientation);
        const targetUp = coneAxis.clone();
        targetUp.addScaledVector(forward, -targetUp.dot(forward));
        if (targetUp.lengthSq() < 1e-6) {
            targetUp.copy(currentUp);
        } else {
            targetUp.normalize();
            const angle = Math.atan2(
                forward.dot(currentUp.clone().cross(targetUp)),
                currentUp.dot(targetUp)
            );
            orientation.premultiply(
                new THREE.Quaternion().setFromAxisAngle(forward, angle)
            );
        }
        return orientation;
    }

    const orientation = new THREE.Quaternion().setFromUnitVectors(
        decoration.userData.orientationAxis || defaultOrientationAxis,
        decoration.userData.keepOutsideSurface ? defaultSurfaceNormal : normal
    );
    if (decoration.userData.orientationOffset) {
        orientation.multiply(decoration.userData.orientationOffset);
    }
    return orientation;
}

function getSurfaceBounds(decoration) {
    // 子Meshごとの境界箱をワールド座標へ変換し、配置時の押し出し量計算に使う。
    const bounds = [];
    decoration.updateMatrixWorld(true);
    decoration.traverse((object) => {
        if (!object.isMesh) {
            return;
        }
        if (object.geometry.boundingBox === null) {
            object.geometry.computeBoundingBox();
        }
        const box = object.geometry.boundingBox;
        const center = box.getCenter(new THREE.Vector3());
        const halfSize = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
        const instanceMatrix = new THREE.Matrix4();
        for (let index = 0; index < (object.isInstancedMesh ? object.count : 1); index++) {
            if (object.isInstancedMesh) {
                object.getMatrixAt(index, instanceMatrix);
                instanceMatrix.premultiply(object.matrixWorld);
            } else {
                instanceMatrix.copy(object.matrixWorld);
            }
            const elements = instanceMatrix.elements;
            bounds.push({
                center: center.clone().applyMatrix4(instanceMatrix),
                axisX: new THREE.Vector3(elements[0], elements[1], elements[2])
                    .multiplyScalar(halfSize.x),
                axisY: new THREE.Vector3(elements[4], elements[5], elements[6])
                    .multiplyScalar(halfSize.y),
                axisZ: new THREE.Vector3(elements[8], elements[9], elements[10])
                    .multiplyScalar(halfSize.z)
            });
        }
    });
    return bounds;
}

function disposeDecoration(decoration) {
    // 飾り専用のジオメトリと材質を重複なく集め、WebGLリソースを解放する。
    const geometries = new Set();
    const materials = new Set();
    decoration.traverse((object) => {
        if (!object.isMesh) {
            return;
        }
        geometries.add(object.geometry);
        const materialsForMesh = Array.isArray(object.material)
            ? object.material
            : [object.material];
        materialsForMesh.forEach((material) => materials.add(material));
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
}
