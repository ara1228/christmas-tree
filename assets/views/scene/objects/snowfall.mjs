import * as THREE from '../../../three/three.module.js';
import settings from '../../../config/scene-settings.json' with { type: 'json' };

// 処理: 床内の粒子位置を生成し、毎フレーム更新する関数を返して降雪を再現する。
export default function createSnowfall(scene, floorRadius, floorTopY) {
    const config = settings.snowfall;
    const snowTexture = createSnowTexture();
    const snowLayers = config.layers.map((layer, layerIndex) => {
        const snowGeometry = new THREE.BufferGeometry();
        const snowPositions = new Float32Array(layer.count * 3);
        const snowData = [];

        // 粒子は床と同じ円内に初期配置し、個体ごとに落下・風の差を付ける。
        for (let i = 0; i < layer.count; i++) {
            placeInsideFloor(snowPositions, i, floorRadius, floorTopY);
            snowPositions[i * 3 + 1] += Math.random() * config.height;

            const isBlown = Math.random() < config.windProbability;
            snowData.push({
                speedY: randomBetween(config.speedY) * layer.speedMultiplier,
                windX: isBlown ? randomBetween(config.windX) : 0,
                windZ: isBlown ? randomBetween(config.windZ) : 0,
                angle: Math.random() * Math.PI * 2,
                swingSpeed: randomBetween(config.swingSpeed),
                isBlown
            });
        }

        snowGeometry.setAttribute(
            'position',
            new THREE.BufferAttribute(snowPositions, 3)
        );
        const snowMaterial = new THREE.PointsMaterial({
            color: config.color,
            map: snowTexture,
            size: layer.size,
            transparent: true,
            opacity: layer.opacity,
            alphaTest: 0.08,
            depthWrite: false
        });
        const snowSystem = new THREE.Points(snowGeometry, snowMaterial);
        snowSystem.name = `snowfall-particles-${layerIndex + 1}`;
        scene.add(snowSystem);
        return { count: layer.count, geometry: snowGeometry, data: snowData };
    });

    return function updateSnowfall() {
        // 雪を揺らしながら落とし、床の円外へ出た粒子は円内上空へ戻す。
        for (const layer of snowLayers) {
            const positions = layer.geometry.attributes.position.array;
            for (let i = 0; i < layer.count; i++) {
                const data = layer.data[i];
                positions[i * 3 + 1] -= data.speedY;
                data.angle += data.swingSpeed;

                if (data.isBlown) {
                    positions[i * 3] += data.windX
                        + Math.sin(data.angle) * config.swingAmplitude;
                    positions[i * 3 + 2] += data.windZ
                        + Math.cos(data.angle) * config.swingAmplitude;
                } else {
                    positions[i * 3] += Math.sin(data.angle) * config.driftAmplitude;
                    positions[i * 3 + 2] += Math.cos(data.angle) * config.driftAmplitude;
                }

                const x = positions[i * 3];
                const z = positions[i * 3 + 2];
                if (
                    positions[i * 3 + 1] < floorTopY
                    || x * x + z * z > floorRadius * floorRadius
                ) {
                    placeInsideFloor(positions, i, floorRadius, floorTopY);
                    positions[i * 3 + 1] += config.height;
                }
            }
            layer.geometry.attributes.position.needsUpdate = true;
        }
    };
}

function randomBetween([minimum, range]) {
    return minimum + Math.random() * range;
}

function placeInsideFloor(positions, index, radius, floorTopY) {
    const angle = Math.random() * Math.PI * 2;
    const distance = radius * Math.sqrt(Math.random());
    positions[index * 3] = Math.cos(angle) * distance;
    positions[index * 3 + 1] = floorTopY;
    positions[index * 3 + 2] = Math.sin(angle) * distance;
}

function createSnowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    const center = 32;

    const glow = context.createRadialGradient(center, center, 1, center, center, 30);
    glow.addColorStop(0, 'rgba(255,255,255,0.35)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.strokeStyle = '#ffffff';
    context.lineWidth = 2.2;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    for (let arm = 0; arm < 6; arm++) {
        const angle = arm * Math.PI / 3;
        const endX = center + Math.cos(angle) * 28;
        const endY = center + Math.sin(angle) * 28;
        context.beginPath();
        context.moveTo(center, center);
        context.lineTo(endX, endY);

        const branchX = center + Math.cos(angle) * 17;
        const branchY = center + Math.sin(angle) * 17;
        for (const side of [-1, 1]) {
            const branchAngle = angle + side * Math.PI / 3;
            context.moveTo(branchX, branchY);
            context.lineTo(
                branchX + Math.cos(branchAngle) * 9,
                branchY + Math.sin(branchAngle) * 9
            );
        }
        context.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}
