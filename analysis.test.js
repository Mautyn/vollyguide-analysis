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
