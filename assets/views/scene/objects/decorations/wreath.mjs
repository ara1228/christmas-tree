import * as THREE from '../../../../three/three.module.js';
import settings from '../../../../config/scene-settings.json' with { type: 'json' };

// 出典: 生徒制作。輪と葉・実の構成を参考に本アプリ用に再構成。
// 処理: 円環の土台へ葉と実を周方向に並べ、指定色・サイズの飾りとして返す。
export default function createWreath(size, color) {
    const config = settings.decorations.wreath;
    const wreath = new THREE.Group();
    wreath.name = 'decoration-wreath';
    const wreathScale = size * config.ringScaleRatio;

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(
            wreathScale,
            wreathScale * config.ringTubeRadiusRatio,
            config.ringRadialSegments,
            config.ringTubularSegments
        ),
        new THREE.MeshLambertMaterial({ color: config.ringColor })
    );
    ring.name = 'decoration-wreath-ring';
    wreath.add(ring);

    // 同じ葉形状を円周上へインスタンス配置し、メッシュ数を抑える。
    const foliageMaterial = new THREE.MeshLambertMaterial({ color: config.foliageColor });
    const foliage = new THREE.InstancedMesh(
        new THREE.ConeGeometry(
            wreathScale * config.foliageRadiusRatio,
            wreathScale * config.foliageLengthRatio,
            6
        ),
        foliageMaterial,
        config.foliageCount
    );
    foliage.name = 'decoration-wreath-foliage';
    const transform = new THREE.Object3D();
    for (let i = 0; i < config.foliageCount; i++) {
        const angle = i * Math.PI * 2 / config.foliageCount;
        transform.position.set(
            Math.cos(angle) * wreathScale,
            Math.sin(angle) * wreathScale,
            wreathScale * 0.08
        );
        transform.rotation.z = angle + Math.PI / 2;
        transform.updateMatrix();
        foliage.setMatrixAt(i, transform.matrix);
    }
    foliage.instanceMatrix.needsUpdate = true;
    wreath.add(foliage);

    const berryMaterial = new THREE.MeshPhongMaterial({ color: config.berryColor });
    const berries = new THREE.InstancedMesh(
        new THREE.SphereGeometry(
            wreathScale * config.berryRadiusRatio,
            ...config.berrySegments
        ),
        berryMaterial,
        config.berries.length
    );
    berries.name = 'decoration-wreath-berries';
    config.berries.forEach(([x, y, z], index) => {
        transform.position.set(x * wreathScale, y * wreathScale, z * wreathScale);
        transform.rotation.set(0, 0, 0);
        transform.scale.set(1, 1, 1);
        transform.updateMatrix();
        berries.setMatrixAt(index, transform.matrix);
    });
    berries.instanceMatrix.needsUpdate = true;
    wreath.add(berries);

    const bowMaterial = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.1,
        roughness: 0.4
    });
    const [bowX, bowY, bowZ] = config.bowPosition.map((value) => value * wreathScale);
    const bowLoops = new THREE.InstancedMesh(
        new THREE.TorusGeometry(wreathScale * 0.2, wreathScale * 0.055, 8, 20),
        bowMaterial,
        2
    );
    bowLoops.name = 'decoration-wreath-bow-loops';
    for (const [index, side] of [-1, 1].entries()) {
        transform.position.set(bowX + side * wreathScale * 0.2, bowY, bowZ);
        transform.rotation.z = side * 0.35;
        transform.scale.set(1.35, 0.7, 0.7);
        transform.updateMatrix();
        bowLoops.setMatrixAt(index, transform.matrix);
    }
    bowLoops.instanceMatrix.needsUpdate = true;
    wreath.add(bowLoops);
    const knot = new THREE.Mesh(
        new THREE.SphereGeometry(wreathScale * 0.1, 12, 8),
        bowMaterial
    );
    knot.name = 'decoration-wreath-bow-knot';
    knot.position.set(bowX, bowY, bowZ + wreathScale * 0.05);
    wreath.add(knot);

    wreath.userData.clearanceRadius = size * config.clearanceRadiusRatio;
    return wreath;
}
