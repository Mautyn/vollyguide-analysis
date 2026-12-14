export const hz = 4;
// Match recent tracks before allocating vacant shirt slots. Keep gaps visible.
export function assign(boxes, history) {
  const result = Array(12).fill(null),
    used = new Set();
  const recent = result.map((_, i) =>
    history
      .slice(-5)
      .reverse()
      .findIndex((frame) => frame[i]),
  );
  const candidates = [];
  for (const box of boxes) {
    for (let i = 0; i < 12; i++) {
      const side = Math.floor(i / 6),
        age = recent[i];
      const color = box.costs[side] - box.costs[1 - side];
      let cost = 4 + color * 8 - box.confidence;
      if (age >= 0) {
        const last = history[history.length - 1 - age][i];
        const d = Math.hypot(last[0] - box.pos[0], last[1] - box.pos[1]);
        if (d > 2 + age * 0.9) continue;
        cost = d + 0.25 * age + color * 4 - box.confidence;
      } else if (color > 0.001) continue;
      candidates.push({ box, i, cost });
    }
  }
  for (const { box, i } of candidates.sort((a, b) => a.cost - b.cost)) {
    if (result[i] || used.has(box)) continue;
    used.add(box);
    result[i] = box.pos.map((x) => Math.round(x * 100) / 100);
  }
  return result;
}
export function readFrames(data, id, count) {
  const validPoint = (p) =>
    p === null ||
    (Array.isArray(p) &&
      p.length === 2 &&
      p.every((x) => Number.isFinite(x) && Math.abs(x) <= 11));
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
