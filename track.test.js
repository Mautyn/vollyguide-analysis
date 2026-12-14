import { test } from "node:test";
import assert from "node:assert/strict";
import { mapping } from "./src/track.js";
test("Perspective calibration maps all corners to the 18 × 9 m court", () => {
  const points = [
    [0.2, 0.2],
    [0.8, 0.2],
    [1, 1],
    [0, 1],
  ];
  const map = mapping(points);
  const expected = [
    [-9, -4.5],
    [9, -4.5],
    [9, 4.5],
    [-9, 4.5],
  ];
  points.forEach((point, i) =>
    map(...point).forEach((n, j) =>
      assert.ok(Math.abs(n - expected[i][j]) < 1e-8),
    ),
  );
});
test("Diagonal intersection maps to center", () => {
  const map = mapping([
    [0.2, 0.2],
    [0.8, 0.2],
    [1, 1],
    [0, 1],
  ]);
  assert.ok(Math.hypot(...map(0.5, 0.5)) < 1e-8);
});

import { validHalf, panoramaMapping } from "./src/track.js";
const left = [
  [0.15, 0.55],
  [0.05, 0.75],
  [0.65, 0.58],
  [0.45, 0.84],
  [0.92, 0.62],
  [0.76, 1.02],
];
const right = left.map(([x, y]) => [1 - x, y]);
const project = panoramaMapping([left, right]);

test("Both rows map their baseline, attack line and net to common court coordinates", () => {
  for (const [side, points] of [left, right].entries()) {
    assert.ok(validHalf(points, side));
    assert.ok(!validHalf(points, 1 - side));
    points.forEach(([x, y], i) => {
      const [along, across] = project(x, (y + side) / 2, side);
      assert.ok(
        Math.abs(along - [-9, -3, 0][Math.floor(i / 2)] * (side ? -1 : 1)) <
          1e-7,
      );
      assert.ok(Math.abs(across - (i % 2 ? 4.5 : -4.5)) < 1e-7);
    });
  }
});
test("Overlap beyond the net is ignored on each side", () => {
  assert.equal(project(0.98, 0.35, 0), null);
  assert.equal(project(0.02, 0.85, 1), null);
});
test("Collapsed zone rejected", () => {
  assert.equal(validHalf([...left.slice(0, 4), ...left.slice(2, 4)], 0), false);
});

import { courtFoot, selectPlayers, inferSides } from "./src/track.js";
const candidate = (x, y, row, team, confidence = 0.8) => ({
  pos: [x, y],
  row,
  costs: team ? [0.4, 0.01] : [0.01, 0.4],
  confidence,
});
test("Keep the server, reject seats outside sidelines and projections into the other video row", () => {
  assert.equal(
    courtFoot(() => [3, -4.8], 0.4, 0.65, 1, true),
    null,
  );
  assert.equal(
    courtFoot(() => [-3, 0], 0.4, 0.55, 0, true),
    null,
  );
  assert.deepEqual(
    courtFoot(() => [-10, 1], 0.4, 0.32, 0, true),
    [-10, 1],
  );
});
test("Suppress duplicated shirts across the seam and tiles, keep opposing blockers", () => {
  const a = candidate(-0.2, 0, 0, 0),
    b = candidate(0.1, 0, 1, 1);
  assert.deepEqual(
    selectPlayers([
      a,
      candidate(0.15, 0.1, 1, 0, 0.4),
      b,
      candidate(-0.35, 0, 0, 0, 0.6),
    ]),
    [a, b],
  );
});
test("Limit each half independently and allow only one server behind a baseline", () => {
  const boxes = Array.from({ length: 8 }, (_, i) => candidate(-1, i - 4, 0, 0));
  assert.equal(selectPlayers(boxes).length, 6);
  assert.equal(
    selectPlayers([candidate(10, 0, 1, 1), candidate(10, 2, 1, 1)]).length,
    1,
  );
});
test("Infer sides from groups despite one different shirt, including after side swap", () => {
  const boxes = [
    candidate(-2, 1, 0, 0),
    candidate(-4, 1, 0, 0),
    candidate(-2, 2, 0, 1),
    candidate(1, 2, 1, 1),
    candidate(3, 1, 1, 1),
  ];
  assert.equal(inferSides(boxes), 0);
  assert.equal(inferSides(boxes.map((b) => ({ ...b, row: 1 - b.row }))), 1);
  assert.equal(inferSides(boxes.slice(0, 2)), null);
});
