import { resolveSide } from "./track.js";
export const hz = 4;
// Match recent tracks before allocating vacant shirt slots. Keep gaps visible.
export function assign(boxes, history, override = null, onMatch) {
  const result = Array(12).fill(null),
    used = new Set();
  const recent = result.map((_, i) =>
    history
      .slice(-5)
      .reverse()
      .findIndex((frame) => frame[i]),
  );
  const candidates = [];
  const leftTeam = resolveSide(boxes, override, history.at(-1));
  for (const box of boxes) {
    for (let i = 0; i < 12; i++) {
      const side = Math.floor(i / 6),
        age = recent[i];
      if (leftTeam !== null && side !== (leftTeam + box.row) % 2) continue;
      const color =
        leftTeam === null ? box.costs[side] - box.costs[1 - side] : 0;
      let cost = 4 + color * 8 - box.confidence;
      if (age >= 0) {
        const last = history[history.length - 1 - age][i];
        const d = Math.hypot(last[0] - box.pos[0], last[1] - box.pos[1]);
        if (d > 2 + age * 0.9 && leftTeam === null) continue;
        cost = d + 0.25 * age + color * 4 - box.confidence;
      } else if (color > 0.001) continue;
      candidates.push({ box, i, cost });
    }
  }
  for (const { box, i } of candidates.sort((a, b) => a.cost - b.cost)) {
    if (result[i] || used.has(box)) continue;
    used.add(box);
    onMatch?.(i, box);
    result[i] = box.pos.map((x) => Math.round(x * 100) / 100);
    if (box.pose) result[i].push(box.pose);
  }
  return result;
}
export function readFrames(data, id, count) {
  const validPoint = (p) =>
    p === null ||
    (Array.isArray(p) &&
      (p.length === 2 ||
        (p.length === 3 &&
          Array.isArray(p[2]) &&
          p[2].length === 26 &&
          p[2].every((n) => Number.isInteger(n) && n >= 0 && n <= 255))) &&
      p.slice(0, 2).every((x) => Number.isFinite(x) && Math.abs(x) <= 11));
  if (
    data?.id !== id ||
    !Array.isArray(data.frames) ||
    data.frames.length > count ||
    !data.frames.every(
      (frame) =>
        Array.isArray(frame) && frame.length === 12 && frame.every(validPoint),
    )
  )
    throw Error("Wybierz wynik dla tego samego pliku, składów i kalibracji.");
  return data.frames;
}
export async function seekFrame(v, seconds) {
  if (v.currentTime === seconds && v.readyState >= 2 && !v.seeking) return;
  await new Promise((resolve, reject) => {
    const done = () => {
      clearTimeout(timer);
      v.onseeked = v.onerror = null;
    };
    const fail = () => {
      done();
      reject(Error("Nie udało się odczytać klatki wideo."));
    };
    const timer = setTimeout(fail, 30000);
    v.onseeked = () => {
      done();
      resolve();
    };
    v.onerror = fail;
    v.currentTime = seconds;
  });
}

export function interpolate(frames, time, rate = hz) {
  const k = Math.floor(time * rate),
    a = frames[k],
    b = frames[k + 1],
    f = time * rate - k;
  if (!a || !b) return a;
  return a.map((p, i) => {
    const q = b[i];
    if (!p || !q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 2) return p;
    const pos = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    if (p[2] && q[2])
      pos.push(p[2].map((n, j) => (n && q[2][j] ? n + (q[2][j] - n) * f : n)));
    else if (p[2]) pos.push(p[2]);
    return pos;
  });
}
