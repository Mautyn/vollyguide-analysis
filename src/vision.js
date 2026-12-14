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
import { mapping, panoramaMapping } from "./track";

function tiles(points, aspect) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const left = Math.max(0, Math.min(...xs) - 0.09),
    right = Math.min(1, Math.max(...xs) + 0.09);
  const bottom = Math.min(1, Math.max(...ys) + 0.07);
  const height = Math.min(
    bottom,
    Math.max(0.55, bottom - Math.min(...ys) + 0.26),
  );
  const width = Math.min(1, height / aspect);
  const count = Math.max(1, Math.ceil(((right - left) / width - 1) / 0.72) + 1);
  return Array.from({ length: count }, (_, i) => [
    count === 1
      ? Math.max(0, Math.min(1 - width, (left + right - width) / 2))
      : left + ((right - left - width) * i) / (count - 1),
    bottom - height,
    width,
    height,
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
export function detector(video, corners, teams) {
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
  const regions = rows.map((points) => tiles(points, W / H));
  return async () => {
    const boxes = [];
    for (const [side, areas] of regions.entries()) {
      for (const [x, y, w, h] of areas) {
        ctx.filter = "brightness(165%)";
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
          const pos = project(
            x + (w * mid) / 512,
            (side + y + (h * b) / 512) / rows.length,
            side,
          );
          if (!pos || !(Math.abs(pos[0]) < 10 && Math.abs(pos[1]) < 5.4))
            continue;
          const color = shirt(ctx, mid, u, r - l, b - u);
          const costs = colors.map((ref) =>
            Math.hypot(...ref.map((v, i) => v - color[i])),
          );
          boxes.push({
            pos,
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
    const unique = [];
    for (const box of boxes.sort((a, b) => b.confidence - a.confidence)) {
      if (
        !unique.some(
          ({ pos }) =>
            Math.hypot(pos[0] - box.pos[0], pos[1] - box.pos[1]) < 0.52,
        )
      )
        unique.push(box);
    }
    for (const box of unique.slice(0, 16)) box.pose = await pose(box.crop);
    return unique;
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
