export const base = [
  [-7, -2.8],
  [-6.3, 0.3],
  [-7, 3],
  [-2.2, -2.5],
  [-1, 0],
  [-2.7, 2.7],
  [1.3, -2.5],
  [1.5, 0.4],
  [2.5, 2.9],
  [6.3, -2.9],
  [7, 0],
  [6.4, 2.8],
];
export function demo(t) {
  return base.map(([x, z], i) => [
    x + 0.62 * Math.sin(t * 1.6 + i),
    z + 0.53 * Math.cos(t * 1.2 + i * 3),
  ]);
}
export function draw(canvas, positions, teams, rotation, top, t) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w) return;
  const d = Math.min(2, window.devicePixelRatio);
  canvas.width = w * d;
  canvas.height = h * d;
  const c = canvas.getContext("2d");
  c.scale(d, d);
  const scale = Math.min(w / 25, (h - 70) / (top ? 12 : 9.6));
  function project(x, z, y = 0) {
    let a = x * Math.cos(rotation) - z * Math.sin(rotation),
      b = z * Math.cos(rotation) + x * Math.sin(rotation);
    const k = scale / (1 - b * (top ? 0 : 0.026));
    return [w / 2 + k * a, h * 0.52 + k * (top ? b : b * 0.64 - y * 0.77), k];
  }
  function line(a, b, color, width = 1) {
    c.beginPath();
    c.moveTo(...project(...a));
    c.lineTo(...project(...b));
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  function polygon(points, color) {
    c.beginPath();
    points.forEach((p, i) => c[i ? "lineTo" : "moveTo"](...project(...p)));
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function floor(x, z, color, y = 0) {
    polygon(
      [
        [-x, -z, y],
        [x, -z, y],
        [x, z, y],
        [-x, z, y],
      ],
      color,
    );
  }
  c.shadowColor = "#0009";
  c.shadowBlur = 25;
  c.shadowOffsetY = 14;
  floor(10.3, 5.75, "#0e555f", -0.28);
  c.shadowBlur = c.shadowOffsetY = 0;
  const gradient = c.createLinearGradient(0, h * 0.25, 0, h * 0.85);
  gradient.addColorStop(0, "#1da5ac");
  gradient.addColorStop(1, "#117c89");
  floor(10.3, 5.75, gradient);
  floor(9, 4.5, "#ea9458");
  floor(3, 4.5, "#f9a668");
  for (let z = -4.5; z < 4.49; z += 0.18) line([-9, z], [9, z], "#fff1", 0.7);
  const white = "#fff9ed",
    lw = Math.max(1.3, scale * 0.065);
  for (let x of [-9, -3, 0, 3, 9]) line([x, -4.5], [x, 4.5], white, lw);
  for (let z of [-4.5, 4.5]) line([-9, z], [9, z], white, lw);
  function net() {
    for (let z of [-5, 5]) {
      line([0, z], [0, z, 2.6], "#142b46", scale * 0.21);
      line([0, z, 2.4], [0, z, 2.65], white, scale * 0.2);
    }
    for (let z = -4.9; z < 5; z += 0.17)
      line([0, z, 1.43], [0, z, 2.43], "#10243cb3", 0.8);
    for (let y = 1.43; y < 2.43; y += 0.14)
      line([0, -5, y], [0, 5, y], "#10243caa", 0.9);
    line([0, -5, 2.43], [0, 5, 2.43], white, lw * 1.5);
    line([0, -5, 1.43], [0, 5, 1.43], white, 1);
    for (let z of [-4.5, 4.5])
      for (let i = 0; i < 8; i++)
        line(
          [0, z, 2.43 + i * 0.1],
          [0, z, 2.53 + i * 0.1],
          i % 2 ? "white" : "#ee3144",
          2,
        );
  }
  net();
  positions.forEach((pos, i) => {
    if (!pos) return;
    const [x, y, k] = project(...pos),
      r = k * 0.48,
      team = teams[Math.floor(i / 6)];
    c.fillStyle = "#19213266";
    c.beginPath();
    c.ellipse(x, y, r * 1.22, r * 0.54, 0, 0, 7);
    c.fill();
    const cy = y - r * (top ? 0 : 1.04);
    c.beginPath();
    c.arc(x, cy, r, 0, 7);
    c.fillStyle = team.color;
    c.fill();
    c.strokeStyle = "white";
    c.lineWidth = Math.max(1, r * 0.1);
    c.stroke();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold " + Math.max(9, r * 0.92) + "px Arial";
    c.shadowColor = "#000";
    c.shadowBlur = 3;
    c.fillStyle = "#fff";
    c.fillText(team.nums[i % 6], x, cy + 1);
    c.shadowBlur = 0;
  });
  if (t != null) {
    const ball = (u) =>
      project(6 * Math.sin(u), 2 * Math.cos(u), 1 + 3 * Math.cos(u) ** 2);
    for (let j = 1; j <= 16; j++) {
      let [x, y] = ball(t - j * 0.046);
      c.beginPath();
      c.arc(x, y, scale * 0.055, 0, 7);
      c.fillStyle = "rgba(255,255,255," + (1 - j / 17) + ")";
      c.fill();
    }
    let [x, y] = ball(t);
    c.beginPath();
    c.arc(x, y, scale * 0.24, 0, 7);
    c.fillStyle = "#ffe335";
    c.fill();
    c.strokeStyle = "white";
    c.lineWidth = 1.5;
    c.stroke();
  }
}
