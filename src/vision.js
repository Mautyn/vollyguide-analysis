import * as tf from "@tensorflow/tfjs";
import { setWasmPaths } from "@tensorflow/tfjs-backend-wasm";
import wasm from "@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm.wasm?url";
import simd from "@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-simd.wasm?url";
import threaded from "@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-threaded-simd.wasm?url";
import graph from "../node_modules/@vladmandic/human/models/centernet.json?url";
import weights from "../node_modules/@vladmandic/human/models/centernet.bin?url";

let loading;
async function init() {
  setWasmPaths({
    "tfjs-backend-wasm.wasm": wasm,
    "tfjs-backend-wasm-simd.wasm": simd,
    "tfjs-backend-wasm-threaded-simd.wasm": threaded,
  });
  if (!(await tf.setBackend("wasm"))) throw Error("WebAssembly niedostępne");
  return tf.loadGraphModel(graph, { weightUrlConverter: async () => weights });
}
export async function people(canvas) {
  const net = await (loading ??= init());
  const result = tf.tidy(() =>
    net.execute(
      tf.browser.fromPixels(canvas).toFloat().expandDims(),
      "tower_0/detections",
    ),
  );
  try {
    return (await result.array())[0].filter(
      (row) => row[5] === 0 && row[4] > 0.18,
    );
  } finally {
    result.dispose();
  }
}
import { courtFoot, selectPlayers, mapping, panoramaMapping } from "./track";

function tiles(points, aspect, detail = false) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const left = Math.max(0, Math.min(...xs) - 0.09),
    right = Math.min(1, Math.max(...xs) + 0.09);
  const bottom = Math.min(1, Math.max(...ys) + 0.07);
  const height = Math.min(
    bottom,
    Math.max(0.55, bottom - Math.min(...ys) + 0.26),
  );
  const cropHeight = detail ? height * 0.72 : height;
  const top = detail
    ? Math.max(0, Math.min(1 - cropHeight, Math.min(...ys) - 0.21))
    : bottom - height;
  const width = Math.min(1, cropHeight / aspect);
  const count = Math.max(1, Math.ceil(((right - left) / width - 1) / 0.72) + 1);
  return Array.from({ length: count }, (_, i) => [
    count === 1
      ? Math.max(0, Math.min(1 - width, (left + right - width) / 2))
      : left + ((right - left - width) * i) / (count - 1),
    top,
    width,
    cropHeight,
  ]);
}
function chroma(rgb) {
  const sum = rgb.reduce((a, b) => a + b, 0) + 18;
  return rgb.map((v) => (v + 6) / sum);
}
function shirt(ctx, x, y, w, h) {
  const data = ctx.getImageData(
    Math.round(x - w * 0.18),
    Math.round(y + h * 0.22),
    Math.max(1, Math.round(w * 0.36)),
    Math.max(1, Math.round(h * 0.23)),
  ).data;
  const rgb = [[], [], []];
  for (let i = 0; i < data.length; i += 4)
    for (let k = 0; k < 3; k++) rgb[k].push(data[i + k]);
  return chroma(
    rgb.map((a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)]),
  );
}
export function detector(video, corners, teams, zones = []) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const rows = corners.halves || [corners],
    W = video.videoWidth,
    H = video.videoHeight / rows.length;
  const project = corners.halves ? panoramaMapping(rows) : mapping(corners);
  const colors = teams.map((t) =>
    chroma(
      t.color
        .slice(1)
        .match(/../g)
        .map((x) => parseInt(x, 16)),
    ),
  );
  const pose = poseReader(video, H);
  const patch = document.createElement("canvas");
  patch.width = patch.height = 12;
  const patchCtx = patch.getContext("2d", { willReadFrequently: true });
  function torsoColor(video, [cx, cy, size], p) {
    const x = (p[2] + p[4]) * 0.35 + (p[14] + p[16]) * 0.15;
    const y = (p[3] + p[5]) * 0.35 + (p[15] + p[17]) * 0.15;
    const side = Math.max(2, size * 0.08);
    patchCtx.clearRect(0, 0, 12, 12);
    patchCtx.drawImage(
      video,
      cx + size * (x / 255 - 0.5) - side / 2,
      cy + size * (y / 255 - 0.5) - side / 2,
      side,
      side,
      0,
      0,
      12,
      12,
    );
    return shirt(patchCtx, 6, 0, 26, 18);
  }
  const regions = rows.map((points) => tiles(points, W / H));
  const details = rows.map((points) => tiles(points, W / H, true));
  return async () => {
    const refined = [];
    async function scan(regions, detail) {
      const boxes = [];
      for (const [side, areas] of regions.entries()) {
        for (const [x, y, w, h] of areas) {
          ctx.filter = detail
            ? "brightness(195%) contrast(110%)"
            : "brightness(165%)";
          ctx.drawImage(
            video,
            x * W,
            (y + side) * H,
            w * W,
            h * H,
            0,
            0,
            512,
            512,
          );
          for (const [l, u, r, b, confidence] of await people(canvas)) {
            const mid = (l + r) / 2;
            if (
              b - u < 24 ||
              r - l < 6 ||
              b - u < 0.85 * (r - l) ||
              mid < 0 ||
              mid > 512
            )
              continue;
            const row = corners.halves ? side : undefined;
            const centerX = x + (w * mid) / 512,
              centerY = (side + y + (h * (u + b)) / 1024) / rows.length;
            if (
              zones.some(
                ([left, top, right, bottom]) =>
                  centerX >= left &&
                  centerX <= right &&
                  centerY >= top &&
                  centerY <= bottom,
              )
            )
              continue;
            const pos = courtFoot(
              project,
              x + (w * mid) / 512,
              (side + y + (h * b) / 512) / rows.length,
              row,
              !!corners.halves,
            );
            if (!pos) continue;
            const color = shirt(ctx, mid, u, r - l, b - u);
            const costs = colors.map((ref) =>
              Math.hypot(...ref.map((v, i) => v - color[i])),
            );
            boxes.push({
              pos,
              rect: [
                W * (x + (w * l) / 512),
                H * (side + y + (h * u) / 512),
                (W * w * (r - l)) / 512,
                (H * h * (b - u)) / 512,
              ],
              row,
              confidence,
              costs,
              crop: [
                W * (x + (w * mid) / 512),
                H * (side + y + (h * (u + b)) / 1024),
                (1.4 * Math.max((r - l) * W * w, (b - u) * H * h)) / 512,
                side,
              ],
            });
          }
        }
      }

      // Reject overlapping tiles before running the more expensive pose model.
      for (const box of boxes.sort((a, b) => b.confidence - a.confidence)) {
        if (
          refined.some(
            (b) =>
              b.row === box.row &&
              Math.hypot(b.pos[0] - box.pos[0], b.pos[1] - box.pos[1]) < 0.32,
          )
        )
          continue;
        const joints = await pose(box.crop);
        if (joints) {
          const [cx, cy, size] = box.crop;
          // When both ankles are visible they locate the player better than
          // the bottom of a detector box, especially in the overlapping rows.
          if (joints[22] && joints[24]) {
            const x = (cx + size * ((joints[22] + joints[24]) / 510 - 0.5)) / W;
            const y =
              (cy + size * ((joints[23] + joints[25]) / 510 - 0.47)) /
              video.videoHeight;
            const point = courtFoot(project, x, y, box.row, !!corners.halves);
            if (!point) continue;
            if (Math.hypot(point[0] - box.pos[0], point[1] - box.pos[1]) < 1.5)
              box.pos = point;
          }
          box.pose = joints;
          // Re-sample only inside the shoulder/hip quadrilateral.
          const torso = torsoColor(video, box.crop, joints);
          if (torso)
            box.costs = colors.map((ref) =>
              Math.hypot(...ref.map((v, i) => v - torso[i])),
            );
          box.torso = [
            cx +
              size *
                ((joints[2] + joints[4] + joints[14] + joints[16]) / 1020 -
                  0.5),
            cy +
              size *
                ((joints[3] + joints[5] + joints[15] + joints[17]) / 1020 -
                  0.5),
            size,
          ];
          if (
            refined.some(
              (b) =>
                b.row === box.row &&
                b.torso &&
                Math.hypot(
                  b.torso[0] - box.torso[0],
                  b.torso[1] - box.torso[1],
                ) <
                  0.115 * Math.min(size, b.torso[2]),
            )
          )
            continue;
        }
        if (detail && !joints) continue;
        refined.push(box);
        if (refined.length === 24) break;
      }
    }
    await scan(regions, false);
    const first = selectPlayers(refined);
    const retry = details.map((areas, side) =>
      first.filter((b) => rows.length === 1 || b.row === side).length <
      (rows.length === 1 ? 12 : 6)
        ? areas
        : [],
    );
    if (retry.some((a) => a.length)) await scan(retry, true);
    return selectPlayers(refined);
  };
}

import poseGraph from "../node_modules/@vladmandic/human/models/movenet-lightning.json?url";
import poseWeights from "../node_modules/@vladmandic/human/models/movenet-lightning.bin?url";
let poseModel;
// Square crop in source pixels; never include people from the other panorama row.
function poseReader(video, rowHeight) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 192;
  const c = tile.getContext("2d", { willReadFrequently: true });
  return async ([x, y, size, row]) => {
    const net = await (poseModel ??= tf.loadGraphModel(poseGraph, {
      weightUrlConverter: async () => poseWeights,
    }));
    c.fillStyle = "#111";
    c.fillRect(0, 0, 192, 192);
    c.filter = "brightness(165%)";
    const top = Math.max(row * rowHeight, y - size / 2),
      bottom = Math.min((row + 1) * rowHeight, y + size / 2);
    if (bottom <= top) return null;
    c.drawImage(
      video,
      x - size / 2,
      top,
      size,
      bottom - top,
      0,
      192 * ((top - y) / size + 0.5),
      192,
      (192 * (bottom - top)) / size,
    );
    const output = tf.tidy(() =>
      net.execute(tf.browser.fromPixels(tile).expandDims(), "Identity"),
    );
    try {
      const raw = (await output.array())[0][0];
      // Keep the nose and twelve major joints in crop coordinates. Zero means missing.
      const joints = [raw[0], ...raw.slice(5)].flatMap(([v, u, score]) =>
        score >= 0.24 && u > 0 && u <= 1 && v > 0 && v <= 1
          ? [Math.ceil(u * 255), Math.ceil(v * 255)]
          : [0, 0],
      );
      return joints[2] && joints[4] && joints[14] && joints[16] ? joints : null;
    } finally {
      output.dispose();
    }
  };
}
