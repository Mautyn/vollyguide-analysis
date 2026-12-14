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
export function tracker(video, corners, teams, zones = []) {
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
  return (previous, override = null) => {
    ctx.drawImage(video, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data,
      mask = new Uint8Array(w * h),
      found = [[], []],
      candidates = [];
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
    for (const [l, t, r, b] of zones) {
      for (let y = Math.floor(t * h); y < Math.ceil(b * h); y++)
        mask.fill(0, y * w + Math.floor(l * w), y * w + Math.ceil(r * w));
    }
    for (let i = 0; i < mask.length; i++) {
      const id = mask[i];
      if (!id) continue;
      let queue = [i],
        sum = 0,
        left = w,
        right = 0,
        min = h,
        max = 0;
      mask[i] = 0;
      for (let j of queue) {
        const y = Math.floor(j / w);
        left = Math.min(left, j % w);
        right = Math.max(right, j % w);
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
      const width = right - left + 1,
        height = max - min + 1;
      // Thin court markings and wide continuous patches are not shirts.
      if (
        width < 3 ||
        width > height * 2 ||
        height > width * 3 ||
        size < width * height * 0.25
      )
        continue;
      const row = split ? Number(min >= h / 2) : undefined;
      const point = courtFoot(
        project,
        sum / size / w,
        (max + (height - 1) * 1.25) / h,
        row,
        split,
      );
      if (!point) continue;
      candidates.push({
        row,
        pos: point,
        costs: id === 1 ? [0, 1] : [1, 0],
        confidence: size / (size + 60),
        size,
        id,
      });
    }
    const selected = selectPlayers(candidates);
    const leftTeam = split ? resolveSide(selected, override, previous) : null;
    for (const box of selected) {
      const team = leftTeam === null ? box.id - 1 : (leftTeam + box.row) % 2;
      found[team].push({ point: box.pos, size: box.size });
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

// Limit the footprint, not the whole torso. A player's head can be outside
// the court polygon. Keep some room behind the baseline for the server.
export function courtFoot(project, x, y, row, split) {
  if (
    x < 0 ||
    x > 1 ||
    y < 0 ||
    y > 1 ||
    (split && (2 * y < row || 2 * y > row + 1))
  )
    return null;
  const pos = project(x, y, row);
  if (
    !pos ||
    !pos.every(Number.isFinite) ||
    Math.abs(pos[1]) > 4.5 ||
    Math.abs(pos[0]) > 11
  )
    return null;
  return pos;
}

export function selectPlayers(boxes) {
  const selected = [],
    counts = [0, 0],
    outside = [false, false];
  const rank = (b) =>
    b.confidence +
    (b.pose?.length ? 0.2 : 0) -
    (Math.abs(b.pos[0]) > 9 ? 0.08 : 0);
  for (const box of [...boxes].sort((a, b) => rank(b) - rank(a))) {
    const [x, y] = box.pos,
      side = box.row ?? Number(x > 0),
      server = Math.abs(x) > 9;
    if (counts[side] >= 6 || (server && outside[side])) continue;
    const duplicate = selected.some((other) => {
      const dist = Math.hypot(x - other.pos[0], y - other.pos[1]);
      const sameColor =
        (box.costs[0] - box.costs[1]) * (other.costs[0] - other.costs[1]) > 0;
      // Close blockers on opposite sides are distinct even if feet overlap.
      if (side !== (other.row ?? Number(other.pos[0] > 0)))
        return sameColor && dist < 0.65;
      return dist < 0.48;
    });
    if (duplicate) continue;
    counts[side]++;
    if (server) outside[side] = true;
    selected.push(box);
  }
  return selected;
}

// Compare both halves instead of hard-coding a team to a camera row.
// A libero or a dark shadow may disagree with the other shirts.
export function inferSides(boxes) {
  const votes = [[], []];
  for (const b of boxes) {
    if (b.row == null) return null;
    votes[b.row].push(Math.max(-0.3, Math.min(0.3, b.costs[1] - b.costs[0])));
  }
  if (votes.some((side) => side.length < 2)) return null;
  const [a, b] = votes.map(
    (side) => side.reduce((s, n) => s + n, 0) / side.length,
  );
  return Math.abs(a - b) < 0.1 ? null : Number(a < b);
}

// Use one team per panoramic half even if every shirt is closer to one
// reference. Relative colour differences survive an overall colour cast.
export function resolveSide(boxes, override = null, previous = null) {
  if (!boxes.length || boxes.some((b) => b.row == null)) return null;
  if (override === 0 || override === 1) return override;
  const confident = inferSides(boxes);
  if (confident !== null) return confident;
  const last = previous?.findIndex((p) => p && Math.abs(p[0]) > 0.05) ?? -1;
  if (last >= 0) return (Number(previous[last][0] > 0) + Number(last >= 6)) % 2;
  const mean = (row) => {
    const group = boxes.filter((b) => b.row === row);
    return (
      group.reduce((a, b) => a + b.costs[1] - b.costs[0], 0) /
      Math.max(1, group.length)
    );
  };
  return Number(mean(0) < mean(1));
}

export function displayColors(teams) {
  // Keep the original dark RGB samples for inference, not for rendering.
  const rgb = teams.map((t) =>
    t.color
      .slice(1)
      .match(/../g)
      .map((v) => parseInt(v, 16)),
  );
  const bright = rgb.map((c) =>
    c.map((v) => Math.round((v * 215) / Math.max(1, ...c))),
  );
  if (Math.hypot(...bright[0].map((v, i) => v - bright[1][i])) < 100)
    return ["#39cb91", "#547aff"];
  return bright.map((c, i) =>
    Math.max(...rgb[i]) > 145
      ? teams[i].color
      : "#" +
        c.map((v) => Math.max(30, v).toString(16).padStart(2, "0")).join(""),
  );
}
