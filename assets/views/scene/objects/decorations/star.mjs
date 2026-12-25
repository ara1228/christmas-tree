import * as THREE from '../../../../three/three.module.js';
import settings from '../../../../config/scene-settings.json' with { type: 'json' };

// 出典: 生徒制作のツリートップの星形。装飾として作り直したもの。
// 処理: 外周・内周を交互に結んだ押し出し形状に中心飾りと吊り輪を追加する。
export default function createStar(size, color) {
    const config = settings.decorations;
    const decoration = new THREE.Group();
    decoration.name = 'decoration-star';
    const material = new THREE.MeshStandardMaterial({
        color,
        metalness: config.metalness,
        roughness: config.roughness
    });
    // 外側・内側の半径を交互に並べ、設定数の頂点を持つ星形を作る。
    const shape = new THREE.Shape();
    for (let i = 0; i < config.star.pointCount * 2; i++) {
        const radius = i % 2 === 0 ? size : size * config.star.innerRadiusRatio;
        const angle = Math.PI / 2 + i * Math.PI / config.star.pointCount;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) {
            shape.moveTo(x, y);
        } else {
            shape.lineTo(x, y);
        }
    }
    shape.closePath();

    const depth = size * config.star.depthRatio;
    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geometry.translate(0, 0, -depth / 2);
    const star = new THREE.Mesh(geometry, material);
    star.name = 'decoration-star-mesh';
    decoration.add(star);

    const accentMaterial = new THREE.MeshStandardMaterial({
        color: config.star.accentColor,
        metalness: 0.65,
        roughness: 0.25
    });
    const center = new THREE.Mesh(
        new THREE.SphereGeometry(
            size * config.star.centerRadiusRatio,
            12,
            8
        ),
        accentMaterial
    );
    center.name = 'decoration-star-center';
    center.position.z = depth / 2 + size * 0.025;
    decoration.add(center);

    const loop = new THREE.Mesh(
        new THREE.TorusGeometry(
            size * config.star.loopRadiusRatio,
            size * 0.035,
            8,
            16
        ),
        accentMaterial
    );
    loop.name = 'decoration-star-hanging-loop';
    loop.position.set(0, size * 0.98, depth / 2);
    decoration.add(loop);
    decoration.userData.clearanceRadius = size * config.star.clearanceRatio;
    return decoration;
}
