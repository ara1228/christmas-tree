import * as THREE from '../../../three/three.module.js';
import settings from '../../../config/scene-settings.json' with { type: 'json' };

// 形状・配色を参考にし、衝突判定とランダム配置は本アプリ用に実装する。
// 処理: 家・ツリー・既設ギフトとの境界を避けて箱を配置し、床の前後へグループ化する。
function randomBetween(minimum, maximum) {
    return minimum + Math.random() * (maximum - minimum);
}

function isWithinFloor(bounds, floorRadius) {
    for (const x of [bounds.min.x, bounds.max.x]) {
        for (const z of [bounds.min.z, bounds.max.z]) {
            if (Math.hypot(x, z) > floorRadius) {
                return false;
            }
        }
    }
    return true;
}

function isOutsideCanopy(bounds, canopyRadius) {
    const closestX = Math.max(bounds.min.x, Math.min(0, bounds.max.x));
    const closestZ = Math.max(bounds.min.z, Math.min(0, bounds.max.z));
    return Math.hypot(closestX, closestZ) >= canopyRadius;
}

function isAvailable(bounds, houseBounds, placedBounds, floorRadius, canopyRadius) {
    // 床外・葉の真下・家・既配置の箱のいずれかに重なる候補を除外する。
    if (
        !isWithinFloor(bounds, floorRadius)
        || !isOutsideCanopy(bounds, canopyRadius)
        || bounds.intersectsBox(houseBounds)
    ) {
        return false;
    }
    return placedBounds.every(placed => !bounds.intersectsBox(placed));
}

function createGiftBox(size, color, ribbonColor, floorTopY) {
    // 箱、交差するリボン、蝶結びを1つのグループにまとめる。
    const gift = new THREE.Group();
    gift.name = 'floor-gift-box';

    const box = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({
            color,
            roughness: 1,
            metalness: 0.1
        })
    );
    box.name = 'floor-gift-box-body';
    gift.add(box);

    const ribbonMaterial = new THREE.MeshLambertMaterial({ color: ribbonColor });
    const ribbons = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        ribbonMaterial,
        2
    );
    ribbons.name = 'floor-gift-box-ribbons';
    const transform = new THREE.Object3D();
    transform.scale.set(1.02, 1.02, 0.15);
    transform.updateMatrix();
    ribbons.setMatrixAt(0, transform.matrix);
    transform.scale.set(0.15, 1.02, 1.02);
    transform.updateMatrix();
    ribbons.setMatrixAt(1, transform.matrix);
    ribbons.instanceMatrix.needsUpdate = true;
    gift.add(ribbons);

    const bow = new THREE.Group();
    bow.name = 'floor-gift-box-bow';
    const loops = new THREE.InstancedMesh(
        new THREE.TorusGeometry(0.28, 0.08, 12, 32),
        ribbonMaterial,
        2
    );
    loops.name = 'floor-gift-box-bow-loops';
    for (const [index, side] of [-1, 1].entries()) {
        transform.position.set(side * 0.25, 0.65, 0.1);
        transform.scale.set(1, 0.7, 0.5);
        transform.updateMatrix();
        loops.setMatrixAt(index, transform.matrix);
    }
    loops.instanceMatrix.needsUpdate = true;
    bow.add(loops);
    const knot = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 16, 16),
        ribbonMaterial
    );
    knot.position.set(0, 0.65, 0.15);
    bow.add(knot);
    const tails = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        ribbonMaterial,
        2
    );
    tails.name = 'floor-gift-box-bow-tails';
    for (const [index, side] of [-1, 1].entries()) {
        transform.position.set(side * 0.15, 0.3, 0.1);
        transform.rotation.z = side * 0.2;
        transform.scale.set(0.18, 0.5, 0.06);
        transform.updateMatrix();
        tails.setMatrixAt(index, transform.matrix);
    }
    tails.instanceMatrix.needsUpdate = true;
    bow.add(tails);
    gift.add(bow);

    gift.scale.setScalar(size);
    gift.position.y = floorTopY + size / 2;
    gift.rotation.y = Math.PI / 6;
    return gift;
}

function addGiftBoxes(parent, countRange, positions, floorTopY, houseBounds, floorRadius, canopyRadius, placedBounds) {
    // 家の前にあらかじめ用意した位置を順番を変えて試す。
    const [minimumCount, maximumCount] = countRange;
    const shuffledPositions = [...positions];
    for (let index = shuffledPositions.length - 1; index > 0; index--) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [shuffledPositions[index], shuffledPositions[swapIndex]] = [
            shuffledPositions[swapIndex],
            shuffledPositions[index]
        ];
    }
    const config = settings.floorGiftBoxes;
    const [minimumSize, maximumSize] = config.sizeRange;
    const requestedCount = Math.floor(randomBetween(minimumCount, maximumCount + 1));

    for (const [x, z] of shuffledPositions) {
        if (parent.children.length >= requestedCount) break;
        const variant = config.variants[
            Math.floor(Math.random() * config.variants.length)
        ];
        const size = randomBetween(minimumSize, maximumSize);
        const gift = createGiftBox(
            size,
            variant.boxColor,
            variant.ribbonColor,
            floorTopY
        );
        gift.position.x = x;
        gift.position.z = z;
        gift.updateMatrixWorld(true);
        const giftBounds = new THREE.Box3().setFromObject(gift);
        if (!isAvailable(giftBounds, houseBounds, placedBounds, floorRadius, canopyRadius)) {
            continue;
        }
        gift.name = `floor-gift-box-${parent.name}-${parent.children.length + 1}`;
        parent.add(gift);
        placedBounds.push(giftBounds);
    }
}

function addRandomBehindTreeGiftBoxes(parent, countRange, floorTopY, houseBounds, floorRadius, canopyRadius, placedBounds) {
    // ツリー後方を中心とする円から候補を取り、条件を満たす位置だけ採用する。
    const config = settings.floorGiftBoxes;
    const [minimumSize, maximumSize] = config.sizeRange;
    const [minimumCount, maximumCount] = countRange;
    const requestedCount = Math.floor(randomBetween(minimumCount, maximumCount + 1));
    const centerZ = -floorRadius / 2;
    const radius = floorRadius / 2;

    for (let index = 0; index < requestedCount; index++) {
        const variant = config.variants[
            Math.floor(Math.random() * config.variants.length)
        ];
        const size = randomBetween(minimumSize, maximumSize);
        const gift = createGiftBox(
            size,
            variant.boxColor,
            variant.ribbonColor,
            floorTopY
        );
        let giftPlaced = false;

        for (let attempt = 0; attempt < 1000; attempt++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = radius * Math.sqrt(Math.random());
            gift.position.x = Math.sin(angle) * distance;
            gift.position.z = centerZ - Math.cos(angle) * distance;
            gift.updateMatrixWorld(true);
            const giftBounds = new THREE.Box3().setFromObject(gift);

            if (!isAvailable(giftBounds, houseBounds, placedBounds, floorRadius, canopyRadius)) {
                continue;
            }

            gift.name = `floor-gift-box-${parent.name}-${parent.children.length + 1}`;
            parent.add(gift);
            placedBounds.push(giftBounds);
            giftPlaced = true;
            break;
        }

        if (!giftPlaced) {
            throw new Error('床の円内に床のギフトボックスを配置できませんでした。');
        }
    }
}

export default function createFloorGiftBoxes(floorTopY, house) {
    // 家の境界と葉の投影範囲を先に計算し、配置領域の判定に共有する。
    const config = settings.floorGiftBoxes;
    const floorRadius = settings.floor.radius;
    const canopyRadius = Math.max(...settings.tree.leaves.map(leaf => leaf.radius))
        + config.leafClearance;
    const houseBounds = new THREE.Box3()
        .setFromObject(house)
        .expandByScalar(config.houseClearance);
    const placedBounds = [];
    const group = new THREE.Group();
    group.name = 'floor-gift-boxes';

    const behindTree = new THREE.Group();
    behindTree.name = 'floor-gift-boxes-behind-tree';
    addRandomBehindTreeGiftBoxes(
        behindTree,
        config.behindTreeCountRange,
        floorTopY,
        houseBounds,
        floorRadius,
        canopyRadius,
        placedBounds
    );
    group.add(behindTree);

    const houseFront = new THREE.Group();
    houseFront.name = 'floor-gift-boxes-house-front';
    addGiftBoxes(
        houseFront,
        config.houseFrontCountRange,
        config.houseFrontPositions,
        floorTopY,
        houseBounds,
        floorRadius,
        canopyRadius,
        placedBounds
    );
    group.add(houseFront);

    return group;
}
