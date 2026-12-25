import * as THREE from '../../../../three/three.module.js';
import settings from '../../../../config/scene-settings.json' with { type: 'json' };

// 処理: 設定色の球に帯、キャップ、吊り輪を追加し、衝突回避半径を記録する。
export default function createBall(size, color) {
    const config = settings.decorations;
    const decoration = new THREE.Group();
    decoration.name = 'decoration-ball';
    const material = new THREE.MeshStandardMaterial({
        color,
        metalness: config.ball.metalness,
        roughness: config.ball.roughness
    });

    const ball = new THREE.Mesh(
        new THREE.SphereGeometry(size, ...config.ball.segments),
        material
    );
    ball.name = 'decoration-ball-sphere';
    decoration.add(ball);

    // 表面の帯、金属キャップ、吊り輪を球体に追加する。
    const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(
            size * config.ball.stripeRadiusRatio,
            size * config.ball.stripeTubeRadiusRatio,
            8,
            24
        ),
        new THREE.MeshStandardMaterial({
            color: config.ball.stripeColor,
            metalness: 0.65,
            roughness: 0.25
        })
    );
    stripe.name = 'decoration-ball-gold-stripe';
    stripe.position.z = size * Math.sqrt(
        1 - config.ball.stripeRadiusRatio ** 2
    );
    decoration.add(stripe);

    const capMaterial = new THREE.MeshStandardMaterial({
        color: config.ball.capColor,
        metalness: 0.75,
        roughness: 0.25
    });
    const cap = new THREE.Mesh(
        new THREE.SphereGeometry(
            size * config.ball.capRadiusRatio,
            12,
            8
        ),
        capMaterial
    );
    cap.name = 'decoration-ball-cap';
    cap.position.z = size * 0.92;
    decoration.add(cap);

    const loop = new THREE.Mesh(
        new THREE.TorusGeometry(
            size * config.ball.loopRadiusRatio,
            size * 0.035,
            8,
            16
        ),
        capMaterial
    );
    loop.name = 'decoration-ball-hanging-loop';
    loop.position.set(0, size * 0.04, size * 1.12);
    decoration.add(loop);
    decoration.userData.clearanceRadius = size * config.ball.clearanceRatio;
    return decoration;
}
