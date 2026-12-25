import assert from "node:assert/strict";
import test from "node:test";
import { getLandingHeight, moveWithCollisions, type WorldCollider } from "../src/physics.ts";

const wall: WorldCollider = { type: "rect", minX: 2, maxX: 4, minZ: -2, maxZ: 2, height: 5 };

test("blocks movement through walls while allowing the player to slide along them", () => {
  const moved = moveWithCollisions({ x: 0, z: 0 }, { x: 4, z: 3 }, [wall], 0.4, 0);
  assert.ok(moved.x < 2);
  assert.equal(moved.z, 3);
});

test("blocks the player at round obstacles", () => {
  const fountain: WorldCollider = { type: "circle", x: 0, z: 0, radius: 2, height: 4 };
  const moved = moveWithCollisions({ x: 0, z: 4 }, { x: 0, z: -2 }, [fountain], 0.5, 0);
  assert.ok(moved.z >= 2.5);
});

test("keeps character collision circles from overlapping", () => {
  const resident: WorldCollider = { type: "circle", x: 1, z: 0, radius: 0.42, height: 1.8 };
  const moved = moveWithCollisions({ x: 0, z: 0 }, { x: 1, z: 0 }, [resident], 0.42, 0);

  assert.ok(Math.hypot(moved.x - resident.x, moved.z - resident.z) >= 0.84);
});

test("lets a character escape an existing overlap instead of trapping it", () => {
  const resident: WorldCollider = { type: "circle", x: 0.65, z: 0, radius: 0.42, height: 1.8 };
  const moved = moveWithCollisions({ x: 0, z: 0 }, { x: -0.2, z: 0 }, [resident], 0.42, 0);

  assert.equal(moved.x, -0.2);
});

test("allows jumping over low obstacles but not through tall buildings", () => {
  const bench: WorldCollider = { type: "rect", minX: 2, maxX: 3, minZ: -1, maxZ: 1, height: 1 };
  assert.equal(
    moveWithCollisions({ x: 0, z: 0 }, { x: 3, z: 0 }, [bench], 0.4, 1.2).x,
    3,
  );
  assert.ok(moveWithCollisions({ x: 0, z: 0 }, { x: 3, z: 0 }, [wall], 0.4, 1.2).x < 2);
});

test("lands on an obstacle top when descending through it", () => {
  const bench: WorldCollider = { type: "rect", minX: 2, maxX: 3, minZ: -1, maxZ: 1, height: 1 };
  assert.equal(getLandingHeight({ x: 2.5, z: 0 }, [bench], 0.4, 1.4, 0.9), 1);
  assert.equal(getLandingHeight({ x: 0, z: 0 }, [bench], 0.4, 1.4, 0.9), undefined);
  assert.equal(getLandingHeight({ x: 2.5, z: 0 }, [bench], 0.4, 0.9, 0.2), undefined);
});
