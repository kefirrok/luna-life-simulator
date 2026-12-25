export type WorldCollider =
  | { type: "circle"; x: number; z: number; radius: number; height: number }
  | { type: "rect"; minX: number; maxX: number; minZ: number; maxZ: number; height: number };

export type HorizontalPosition = { x: number; z: number };

function overlaps(
  x: number,
  z: number,
  collider: WorldCollider,
  radius: number,
  feetY: number,
) {
  if (feetY >= collider.height) return false;

  if (collider.type === "circle") {
    const dx = x - collider.x;
    const dz = z - collider.z;
    const combinedRadius = radius + collider.radius;
    return dx * dx + dz * dz < combinedRadius * combinedRadius;
  }

  const nearestX = Math.max(collider.minX, Math.min(x, collider.maxX));
  const nearestZ = Math.max(collider.minZ, Math.min(z, collider.maxZ));
  const dx = x - nearestX;
  const dz = z - nearestZ;
  return dx * dx + dz * dz < radius * radius;
}

function penetration(
  x: number,
  z: number,
  collider: WorldCollider,
  radius: number,
): number {
  if (collider.type === "circle") {
    return Math.max(0, radius + collider.radius - Math.hypot(x - collider.x, z - collider.z));
  }

  const nearestX = Math.max(collider.minX, Math.min(x, collider.maxX));
  const nearestZ = Math.max(collider.minZ, Math.min(z, collider.maxZ));
  return Math.max(0, radius - Math.hypot(x - nearestX, z - nearestZ));
}

function blocksMovement(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  collider: WorldCollider,
  radius: number,
  feetY: number,
): boolean {
  if (!overlaps(toX, toZ, collider, radius, feetY)) return false;
  if (!overlaps(fromX, fromZ, collider, radius, feetY)) return true;
  return penetration(toX, toZ, collider, radius) >= penetration(fromX, fromZ, collider, radius);
}

export function getLandingHeight(
  position: HorizontalPosition,
  colliders: WorldCollider[],
  radius: number,
  previousY: number,
  nextY: number,
): number | undefined {
  if (nextY >= previousY) return undefined;
  return colliders
    .filter(collider =>
      collider.height <= previousY &&
      collider.height >= nextY &&
      overlaps(position.x, position.z, collider, radius, 0),
    )
    .reduce<number | undefined>((highest, collider) =>
      highest === undefined || collider.height > highest ? collider.height : highest, undefined);
}

export function moveWithCollisions(
  position: HorizontalPosition,
  delta: HorizontalPosition,
  colliders: WorldCollider[],
  radius: number,
  feetY: number,
): HorizontalPosition {
  let x = position.x;
  let z = position.z;

  const nextX = x + delta.x;
  if (!colliders.some(collider => blocksMovement(x, z, nextX, z, collider, radius, feetY))) x = nextX;

  const nextZ = z + delta.z;
  if (!colliders.some(collider => blocksMovement(x, z, x, nextZ, collider, radius, feetY))) z = nextZ;

  return { x, z };
}
