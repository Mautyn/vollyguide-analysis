// Invert the homography from a unit square to the four image corners.
export function mapping([[a, b], [c, d], [e, f], [g, h]]) {
  const x = c - e,
    y = g - e,
    u = d - f,
    v = h - f,
    s = a - c + e - g,
    t = b - d + f - h;
  const p = (s * v - y * t) / (x * v - y * u),
    q = (x * t - s * u) / (x * v - y * u);
  return (i, j) => {
    const A = c - a + p * (c - i),
      B = g - a + q * (g - i),
      C = d - b + p * (d - j),
      D = h - b + q * (h - j);
    const det = A * D - B * C;
    return [
      (18 * ((i - a) * D - (j - b) * B)) / det - 9,
      (9 * (A * (j - b) - C * (i - a))) / det - 4.5,
    ];
  };
}
export function tracker(video, corners, teams) {
  const canvas = document.createElement("canvas"),
    w = (canvas.width = 640),
    h = (canvas.height = Math.round(
      (w * video.videoHeight) / video.videoWidth,
    ));
  const ctx = canvas.getContext("2d", { willReadFrequently: true }),
    split = !!corners.halves,
    project = split ? panoramaMapping(corners.halves) : mapping(corners);
  const colors = teams.map(({ color }) =>
    color
      .slice(1)
      .match(/../g)
      .map((v) => parseInt(v, 16)),
  );
  return (previous) => {
    ctx.drawImage(video, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data,
      mask = new Uint8Array(w * h),
      found = [[], []];
    for (let j = 0; j < w * h; j++) {
      let best = (split ? 32 : 68) ** 2;
      for (let k = 0; k < 2; k++) {
        const [r, g, b] = colors[k],
          diff =
            (data[j * 4] - r) ** 2 +
            (data[j * 4 + 1] - g) ** 2 +
            (data[j * 4 + 2] - b) ** 2;
        if (diff < best) {
          mask[j] = k + 1;
          best = diff;
        }
      }
    }
    for (let i = 0; i < mask.length; i++) {
      const id = mask[i];
      if (!id) continue;
      let queue = [i],
        sum = 0,
        min = h,
        max = 0;
      mask[i] = 0;
      for (let j of queue) {
        const y = Math.floor(j / w);
        sum += j % w;
        min = Math.min(y, min);
        max = Math.max(y, max);
        for (let n of [j - w, j + w, j - 1, j + 1])
          if (
            mask[n] === id &&
            Math.abs((j % w) - (n % w)) <= 1 &&
            (!split || y < h / 2 === Math.floor(n / w) < h / 2)
          ) {
            mask[n] = 0;
            queue.push(n);
          }
      }
      const size = queue.length;
      if (size < 16 || size > 3500 || max - min < 4) continue;
      const point = project(
        sum / size / w,
        (max + (max - min) * 1.25) / h,
        min < h / 2 ? 0 : 1,
      );
      if (!point) continue;
      if (Math.abs(point[0]) < 10 && Math.abs(point[1]) < 5.5)
        found[id - 1].push({ point, size });
    }
    const result = Array(12).fill(null);
    found.forEach((items, k) => {
      const available = items.sort((a, b) => b.size - a.size).slice(0, 6);
      const slots = Array.from({ length: 6 }, (_, i) => k * 6 + i);
      const pairs = available.flatMap((item) =>
        slots.map((i) => ({
          item,
          i,
          d: previous?.[i]
            ? Math.hypot(
                previous[i][0] - item.point[0],
                previous[i][1] - item.point[1],
              )
            : Infinity,
        })),
      );
      for (let { item, i } of pairs.sort((a, b) => a.d - b.d)) {
        if (!result[i] && !item.used) {
          result[i] = item.point;
          item.used = true;
        }
      }
    });
    return result;
  };
}

// Each pair runs from the far sideline to the near one, starting at
// the baseline. The attack line splits a half into 6 m and 3 m strips.
export function validHalf(points, side) {
  if (points.length !== 6) return false;
  return [0, 2].every((i) => {
    const quad = [points[i], points[i + 2], points[i + 3], points[i + 1]];
    return quad.every(([x, y], j) => {
      const [u, v] = quad[(j + 1) % 4],
        [a, b] = quad[(j + 2) % 4];
      return (side ? -1 : 1) * ((u - x) * (b - y) - (a - x) * (v - y)) > 0.0005;
    });
  });
}

export function panoramaMapping(halves) {
  const maps = halves.map((points, side) => {
    const strips = [0, 2].map((i) =>
      mapping([points[i], points[i + 2], points[i + 3], points[i + 1]]),
    );
    return (x, y) => {
      const [along, across] = strips[0](x, y);
      const [front, depth] = strips[1](x, y);
      const backX = (along + 9) / 3 - 9,
        frontX = (front - 9) / 6;
      // Blend across the attack line to avoid a discontinuity in depth.
      const weight = Math.max(0, Math.min(1, (backX + 3.4) / 0.8));
      const metres = backX * (1 - weight) + frontX * weight;
      if (metres > 0.02) return null;
      return [
        (side ? -1 : 1) * Math.min(0, metres),
        across * (1 - weight) + depth * weight,
      ];
    };
  });
  return (x, y, side) => maps[side](x, y * 2 - side);
}
