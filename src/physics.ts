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
  if (!colliders.some(collider => overlaps(nextX, z, collider, radius, feetY))) x = nextX;

  const nextZ = z + delta.z;
  if (!colliders.some(collider => overlaps(x, nextZ, collider, radius, feetY))) z = nextZ;

  return { x, z };
}
