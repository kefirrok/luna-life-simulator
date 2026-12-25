import assert from "node:assert/strict";
import test from "node:test";
import { recolorCharacterAtlasPixels } from "../src/appearance.ts";

test("recolors Quaternius cloth and skin independently", () => {
  const atlas = new Uint8ClampedArray([
    180, 180, 180, 255,
    190, 140, 115, 255,
    90, 90, 90, 0,
  ]);

  const recolored = recolorCharacterAtlasPixels(atlas, "#6f85a3", "#644238", "quaternius", "woman");

  assert.ok(recolored[0] < recolored[1]);
  assert.ok(recolored[1] < recolored[2]);
  assert.ok(recolored[4] < recolored[0]);
  assert.ok(recolored[5] < recolored[4]);
  assert.deepEqual([...recolored.slice(8)], [...atlas.slice(8)]);
});

test("recolors Mint clothing without recoloring skin or unrelated hair colors", () => {
  const atlas = new Uint8ClampedArray([
    30, 170, 150, 255,
    240, 185, 170, 255,
    85, 40, 130, 255,
  ]);

  const recolored = recolorCharacterAtlasPixels(atlas, "#c99383", "#9d654d", "mint", "woman");

  assert.notDeepEqual([...recolored.slice(0, 3)], [...atlas.slice(0, 3)]);
  assert.notDeepEqual([...recolored.slice(4, 7)], [...atlas.slice(4, 7)]);
  assert.deepEqual([...recolored.slice(8, 11)], [...atlas.slice(8, 11)]);
});

test("recolors the Mint soldier's uniform without recoloring skin", () => {
  const atlas = new Uint8ClampedArray([40, 75, 30, 255, 240, 190, 160, 255]);

  const recolored = recolorCharacterAtlasPixels(atlas, "#6f85a3", "#644238", "mint", "man");

  assert.notDeepEqual([...recolored.slice(0, 3)], [...atlas.slice(0, 3)]);
  assert.notDeepEqual([...recolored.slice(4, 7)], [...atlas.slice(4, 7)]);
});
