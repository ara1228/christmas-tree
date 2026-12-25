import * as THREE from '../../../../three/three.module.js';
import settings from '../../../../config/scene-settings.json' with { type: 'json' };

// 処理: 箱、交差する帯、蝶結びを組み立て、指定色とサイズの飾りを返す。
export default function createGift(size, color) {
    const config = settings.decorations;
    const decoration = new THREE.Group();
    decoration.name = 'decoration-gift';
    const material = new THREE.MeshStandardMaterial({
        color,
        metalness: config.metalness,
        roughness: config.roughness
    });
    const gift = new THREE.Mesh(
        new THREE.BoxGeometry(...config.gift.giftSizeRatio.map(ratio => size * ratio)),
        material
    );
    gift.name = 'decoration-gift-box';
    decoration.add(gift);

    // 2本の帯を交差させ、上面に蝶結びを配置する。
    const ribbonMaterial = new THREE.MeshStandardMaterial({
        color: config.gift.ribbonColor,
        metalness: config.gift.ribbonMetalness,
        roughness: config.gift.ribbonRoughness
    });
    const ribbonWidth = size * config.gift.ribbonWidthRatio;
    const ribbonDepth = size * config.gift.ribbonDepthRatio;
    const verticalRibbon = new THREE.Mesh(
        new THREE.BoxGeometry(
            ribbonWidth,
            size * config.gift.verticalRibbonHeightRatio,
            ribbonDepth
        ),
        ribbonMaterial
    );
    verticalRibbon.name = 'decoration-gift-ribbon-vertical';
    decoration.add(verticalRibbon);

    const horizontalRibbon = new THREE.Mesh(
        new THREE.BoxGeometry(
            size * config.gift.ribbonHorizontalWidthRatio,
            ribbonWidth,
            ribbonDepth
        ),
        ribbonMaterial
    );
    horizontalRibbon.name = 'decoration-gift-ribbon-horizontal';
    decoration.add(horizontalRibbon);

    const bowMaterial = new THREE.MeshStandardMaterial({
        color: config.gift.bowColor,
        metalness: config.gift.ribbonMetalness,
        roughness: config.gift.ribbonRoughness
    });
    const [, giftHeight, giftDepth] = config.gift.giftSizeRatio.map(
        ratio => size * ratio
    );
    const loops = new THREE.InstancedMesh(
        new THREE.TorusGeometry(
            size * config.gift.bowLoopRadiusRatio,
            size * config.gift.bowTubeRadiusRatio,
            8,
            20
        ),
        bowMaterial,
        2
    );
    loops.name = 'decoration-gift-bow-loops';
    const loopTransform = new THREE.Object3D();
    for (const [index, side] of [-1, 1].entries()) {
        loopTransform.position.set(
            side * size * 0.18,
            giftHeight / 2 + size * 0.08,
            giftDepth * 0.55
        );
        loopTransform.rotation.z = side * 0.3;
        loopTransform.scale.set(1.3, 0.7, 0.8);
        loopTransform.updateMatrix();
        loops.setMatrixAt(index, loopTransform.matrix);
    }
    loops.instanceMatrix.needsUpdate = true;
    decoration.add(loops);

    const bowKnot = new THREE.Mesh(
        new THREE.SphereGeometry(size * config.gift.bowKnotRadiusRatio, 12, 8),
        bowMaterial
    );
    bowKnot.name = 'decoration-gift-bow-knot';
    bowKnot.position.set(0, giftHeight / 2 + size * 0.08, giftDepth * 0.62);
    decoration.add(bowKnot);
    decoration.userData.clearanceRadius = size * config.gift.clearanceRatio;
    return decoration;
}
