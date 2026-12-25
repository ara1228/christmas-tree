import * as THREE from '../../../three/three.module.js';
import settings from '../../../config/scene-settings.json' with { type: 'json' };

// 寸法・メッシュ構成は本アプリ用に再設計し、設定値から生成する。
// 処理: 葉の円錐と幹を組み立て、配置判定に使う葉メッシュ一覧とツリーを返す。
export default function createChristmasTree() {
    const tree = new THREE.Group();
    tree.name = 'christmas-tree';

    // 幹と各段の葉を作り、飾り配置で使う円錐寸法を保持する。
    const trunkSettings = settings.tree.trunk;
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(
            trunkSettings.radiusTop,
            trunkSettings.radiusBottom,
            trunkSettings.height,
            32
        ),
        new THREE.MeshLambertMaterial({ color: trunkSettings.color })
    );
    trunk.name = 'tree-trunk';
    tree.add(trunk);

    const leaves = settings.tree.leaves.map(({ radius, height, y }, index) => {
        const leaf = new THREE.Mesh(
            new THREE.ConeGeometry(radius, height, settings.tree.leafSegments),
            new THREE.MeshLambertMaterial({ color: settings.tree.leafColor })
        );
        leaf.name = `tree-leaf-${index + 1}`;
        leaf.position.y = y;
        leaf.userData.coneRadius = radius;
        leaf.userData.coneHeight = height;
        tree.add(leaf);
        return leaf;
    });

    // 10頂点の星形輪郭を前後の頂点で閉じ、立体のツリートップを作る。
    const starSettings = settings.tree.topStar;
    const positions = [];
    for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0
            ? starSettings.outerRadius
            : starSettings.innerRadius;
        const angle = Math.PI / 2 + i * Math.PI / 5;
        positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
    }
    const frontTipIndex = 10;
    const backTipIndex = 11;
    positions.push(
        0, 0, starSettings.depth,
        0, 0, -starSettings.depth
    );

    const indices = [];
    for (let i = 0; i < 10; i++) {
        const next = (i + 1) % 10;
        indices.push(frontTipIndex, i, next, backTipIndex, next, i);
    }

    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3)
    );
    starGeometry.setIndex(indices);
    starGeometry.computeVertexNormals();

    const star = new THREE.Mesh(
        starGeometry,
        new THREE.MeshStandardMaterial({
            color: starSettings.color,
            metalness: starSettings.metalness,
            roughness: starSettings.roughness,
            flatShading: true
        })
    );
    star.name = 'tree-top-star';
    star.position.y = starSettings.y;
    tree.add(star);

    return { tree, leaves };
}
