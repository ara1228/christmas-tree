import * as THREE from '../../../../three/three.module.js';
import settings from '../../../../config/scene-settings.json' with { type: 'json' };

// 出典: 生徒制作の靴下型飾り。アプリ用にサイズ調整へ対応。
// 処理: 輪郭を押し出した本体に開口した履き口を重ね、共通色と向き制御情報を設定する。
export default function createStocking(size, color) {
    const config = settings.decorations.stocking;
    const colorIndex = settings.decorations.colors.indexOf(color);
    const cuffColor = config.cuffColors[colorIndex] || config.cuffColor;
    const cuffFoldColor = config.cuffFoldColors[colorIndex] || config.cuffFoldColor;
    const cuffSeamColor = config.cuffSeamColors[colorIndex] || config.cuffSeamColor;
    const decoration = new THREE.Group();
    decoration.name = 'decoration-stocking';

    const shape = new THREE.Shape();
    shape.moveTo(0, 0.1);
    shape.lineTo(0.05, 0.1);
    shape.lineTo(0.05, 0.1);
    shape.lineTo(0.05, -0.1);
    shape.lineTo(0.22, -0.28);
    shape.quadraticCurveTo(0.27, -0.37, 0.15, -0.34);
    shape.lineTo(0.01, -0.2);
    shape.lineTo(-0.05, -0.15);
    shape.lineTo(-0.07, -0.1);
    shape.lineTo(-0.07, 0.1);

    const scale = size / config.referenceSize;
    const thickness = config.silhouetteWidth * config.thicknessWidthRatio;
    const bevelThickness = thickness * config.bodyBevelThicknessRatio;
    const bodyDepth = thickness - bevelThickness * 2;
    const body = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, {
            depth: bodyDepth,
            bevelEnabled: true,
            bevelThickness,
            bevelSize: config.bodyBevelSize,
            bevelSegments: config.bevelSegments
        }),
        new THREE.MeshStandardMaterial({
            color,
            roughness: 1,
            metalness: 0
        })
    );
    body.name = 'decoration-stocking-body';
    body.position.z = -bodyDepth / 2;
    decoration.add(body);

    const cuff = new THREE.Group();
    cuff.name = 'decoration-stocking-cuff';
    const cuffMaterial = new THREE.MeshStandardMaterial({
        color: cuffColor,
        roughness: 1
    });
    const cuffWall = config.cuffWallThickness;
    const cuffDepth = thickness - cuffWall * 2;
    const cuffPanels = [
        {
            size: [config.cuffSize[0], config.cuffSize[1], cuffWall],
            position: [config.cuffX, config.cuffY, config.cuffZ + (thickness - cuffWall) / 2]
        },
        {
            size: [config.cuffSize[0], config.cuffSize[1], cuffWall],
            position: [config.cuffX, config.cuffY, config.cuffZ - (thickness - cuffWall) / 2]
        },
        {
            size: [cuffWall, config.cuffSize[1], cuffDepth],
            position: [config.cuffX + (config.cuffSize[0] - cuffWall) / 2, config.cuffY, config.cuffZ]
        },
        {
            size: [cuffWall, config.cuffSize[1], cuffDepth],
            position: [config.cuffX - (config.cuffSize[0] - cuffWall) / 2, config.cuffY, config.cuffZ]
        }
    ];
    cuffPanels.forEach(({ size: panelSize, position }, index) => {
        const panel = new THREE.Mesh(
            new THREE.BoxGeometry(...panelSize),
            cuffMaterial
        );
        panel.name = `decoration-stocking-cuff-wall-${index + 1}`;
        panel.position.set(...position);
        cuff.add(panel);
    });
    decoration.add(cuff);

    const foldDepth = config.cuffFoldDepth;
    const fold = new THREE.Mesh(
        new THREE.BoxGeometry(
            config.cuffSize[0] * config.cuffFoldWidthRatio,
            config.cuffFoldHeight,
            foldDepth
        ),
        new THREE.MeshStandardMaterial({
            color: cuffFoldColor,
            roughness: 1
        })
    );
    fold.name = 'decoration-stocking-cuff-fold';
    fold.position.set(
        config.cuffX,
        config.cuffY + config.cuffSize[1] / 2 - config.cuffFoldHeight / 2,
        config.cuffZ + thickness / 2 + foldDepth / 2 - config.cuffFoldInset
    );
    decoration.add(fold);

    const seam = new THREE.Mesh(
        new THREE.BoxGeometry(
            config.cuffSize[0] * config.cuffFoldWidthRatio,
            config.cuffSeamHeight,
            foldDepth
        ),
        new THREE.MeshStandardMaterial({
            color: cuffSeamColor,
            roughness: 1
        })
    );
    seam.name = 'decoration-stocking-cuff-fold-seam';
    seam.position.set(
        config.cuffX,
        fold.position.y - config.cuffFoldHeight / 2 + config.cuffSeamHeight / 2,
        fold.position.z + config.cuffSeamOffset
    );
    decoration.add(seam);

    decoration.scale.setScalar(scale);
    decoration.userData.clearanceRadius = size * config.clearanceRadiusRatio;
    decoration.userData.alignCuffToConeApex = true;
    decoration.userData.surfaceNormalAxis = new THREE.Vector3(0, 0, 1);
    decoration.userData.surfaceUpAxis = new THREE.Vector3(0, 1, 0);
    return decoration;
}
