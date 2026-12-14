import test from "node:test";
import assert from "node:assert/strict";
import { assign, readFrames } from "./src/analysis.js";
const person = (x, team = 0) => ({
  pos: [x, 0],
  confidence: 0.7,
  costs: team ? [0.4, 0.02] : [0.02, 0.4],
});
test("Keep identities across reordered detections and a short gap", () => {
  const first = assign([person(-5), person(-2), person(1, 1)], []);
  const empty = assign([], [first]);
  assert.ok(empty.every((p) => p === null));
  const next = assign(
    [person(-2.2), person(-5.1), person(1.3, 1)],
    [first, empty],
  );
  assert.deepEqual(next[0], [-5.1, 0]);
  assert.deepEqual(next[1], [-2.2, 0]);
  assert.deepEqual(next[6], [1.3, 0]);
});
test("Reject incompatible or malformed saved tracks", () => {
  const data = { id: "video", frames: [assign([person(2)], [])] };
  assert.deepEqual(readFrames(data, "video", 1), data.frames);
  assert.throws(() => readFrames(data, "other", 1));
  assert.throws(() => readFrames(data, "video", 0));
  data.frames[0][1] = [Infinity, 10];
  assert.throws(() => readFrames(data, "video", 1));
});

import { interpolate } from "./src/analysis.js";
import { skeleton } from "./src/players.js";

test("Pose data follows its assigned player through JSON and interpolation", () => {
  const pose = [
    90, 61, 131, 74, 105, 77, 142, 104, 116, 104, 139, 135, 118, 124, 143, 126,
    121, 127, 163, 163, 111, 157, 180, 197, 117, 202,
  ];
  const a = assign([{ ...person(-3), pose }], []);
  const raised = pose.slice();
  raised[11] = 48;
  const b = assign([{ ...person(-2.8), pose: raised }], [a]);
  const frames = readFrames(
    JSON.parse(JSON.stringify({ id: "m", frames: [a, b] })),
    "m",
    2,
  );
  const mid = interpolate(frames, 1 / 50, 25)[0];
  assert.equal(mid[0], -2.9);
  assert.equal(mid[2][11], 91.5);
  assert.ok(
    skeleton(-3, 0, null, raised)[5].y > skeleton(-3, 0, null, pose)[5].y,
  );
  assert.equal(interpolate([a, assign([], [])], 0.1)[0], a[0]);
  assert.throws(() =>
    readFrames(
      { id: "m", frames: [assign([{ ...person(-3), pose: [1] }], [])] },
      "m",
      1,
    ),
  );
});

import { displayColors } from "./src/track.js";
test("A common colour bias must not discard the other six panoramic players", () => {
  const boxes = Array.from({ length: 12 }, (_, i) => ({
    ...person(i < 6 ? -2 : 2, 0),
    row: i < 6 ? 0 : 1,
    costs: [0.21, i < 6 ? 0.22 : 0.24],
  }));
  const frame = assign(boxes, []);
  assert.equal(frame.filter(Boolean).length, 12);
  assert.ok(frame.slice(0, 6).every((p) => p[0] > 0));
  assert.ok(frame.slice(6).every((p) => p[0] < 0));
  const swapped = assign(boxes, [frame], 0);
  assert.equal(swapped.filter(Boolean).length, 12);
  assert.ok(swapped.slice(0, 6).every((p) => p[0] < 0));
});
test("Keep different sides even with one player detected per row", () => {
  const boxes = [
    { ...person(-3), row: 0 },
    { ...person(4), row: 1 },
  ];
  const matched = [];
  const frame = assign(boxes, [], 1, (slot, box) =>
    matched.push([slot, box.row]),
  );
  assert.equal(frame[6][0], -3);
  assert.equal(frame[0][0], 4);
  assert.deepEqual(matched, [
    [6, 0],
    [0, 1],
  ]);
});
test("Dark shirt references remain unchanged while team kits have visible contrast", () => {
  const teams = [{ color: "#002808" }, { color: "#001931" }];
  const colors = displayColors(teams);
  assert.equal(teams[0].color, "#002808");
  assert.equal(colors[0].slice(3, 5), "d7");
  assert.equal(colors[1].slice(5), "d7");
  assert.notEqual(colors[0], colors[1]);
});
