import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Group,
  Vector3,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  CylinderGeometry,
  HemisphereLight,
  DirectionalLight,
} from "three";

const vec = (x, y, z) => new Vector3(x, y, z);
const up = vec(0, 1, 0);
const middle = (a, b) => a.clone().lerp(b, 0.5);
const sphere = new SphereGeometry(1, 14, 10);
const cloth = new CylinderGeometry(1, 0.76, 1, 16);
const limb = new CylinderGeometry(0.78, 1, 1, 12);
const material = (color) =>
  new MeshStandardMaterial({ color, roughness: 0.83 });
const skin = material(0xd29369),
  shoes = material(0xf9fcff),
  shorts = material(0x192539),
  hair = material(0x231d21);
const sides = [-1, 1];

// Local axes for a player looking towards the net. The demonstration uses
// procedural motion only. Unmeasured players in a match use a ready stance.
function stance(x, i, t) {
  const dir = x < 0 ? 1 : -1,
    phase = (t ?? 0) * 5 + i;
  const step = t === null ? 0 : Math.sin(phase);
  const jump =
    t !== null && Math.abs(x) < 2.6
      ? Math.max(0, Math.sin(t * 2.7 + i) - 0.5) * 1.1
      : 0;
  const joint = (a, h, b) => vec(dir * a, h + jump, dir * b);
  const p = [joint(0.22, 1.58 + 0.06 * step, 0)];
  for (const side of sides) {
    const k = side === -1 ? 1 : 2;
    p[k] = joint(0.14, 1.36 + 0.05 * step, side * 0.205);
    p[k + 2] = joint(0.29, 1.08 + 0.05 * step + jump, side * 0.26);
    p[k + 4] = joint(0.57, 1.08 + 0.1 * step + jump, side * 0.12);
    if (jump > 0.06) {
      const angle = Math.min(1, jump * 4) * Math.PI;
      p[k + 2] = p[k]
        .clone()
        .add(
          vec(
            dir * 0.31 * Math.sin(angle),
            -0.31 * Math.cos(angle),
            side * 0.055,
          ),
        );
      p[k + 4] = p[k + 2]
        .clone()
        .add(
          vec(
            dir * 0.29 * Math.sin(angle + 0.25),
            -0.29 * Math.cos(angle + 0.25),
            0,
          ),
        );
    }
    p[k + 6] = joint(0, 0.84 + 0.04 * step, side * 0.125);
    p[k + 8] = joint(0.19 + 0.12 * step * side, 0.45, side * 0.205);
    p[k + 10] = joint(
      step * 0.21 * side,
      0.08 + Math.max(0, step * side) * 0.1,
      side * 0.29,
    );
  }
  return p;
}

// MoveNet measures screen x/y. Estimate missing depth from segment lengths.
// Foot anchoring cannot recover jump height from one view.
export function skeleton(x, i, t, pose) {
  const p = stance(x, i, t);
  if (!pose) return p;
  const u = (j) => pose[j * 2],
    v = (j) => pose[j * 2 + 1];
  const cx = (u(7) + u(8)) / 2,
    cy = (v(7) + v(8)) / 2;
  const factor =
    0.54 /
    Math.max(28, Math.hypot((u(1) + u(2)) / 2 - cx, (v(1) + v(2)) / 2 - cy));
  const facing = x < 0 ? 1 : -1;
  for (const j of [7, 8, 1, 2]) {
    const width = j < 3 ? 0.205 : 0.13;
    const a = Math.max(
      -width,
      Math.min(width, ((u(j) - u(j % 2 ? j + 1 : j - 1)) * factor) / 2),
    );
    p[j] = vec(
      a +
        (j < 3
          ? Math.max(-0.4, Math.min(0.4, ((u(1) + u(2)) / 2 - cx) * factor))
          : 0),
      0.9 + Math.max(-0.12, Math.min(0.61, (cy - v(j)) * factor)),
      facing * (j % 2 ? -1 : 1) * Math.sqrt(Math.max(0, width ** 2 - a * a)),
    );
  }
  const neck = middle(p[1], p[2]);
  p[0] = neck
    .clone()
    .add(
      vec(
        u(0)
          ? Math.max(-0.16, Math.min(0.16, (u(0) - (u(1) + u(2)) / 2) * factor))
          : 0.05 * facing,
        0.23,
        0,
      ),
    );
  for (const [a, b, len, depth] of [
    [1, 3, 0.32, 1],
    [2, 4, 0.32, -1],
    [3, 5, 0.3, -1],
    [4, 6, 0.3, 1],
    [7, 9, 0.44, 1],
    [8, 10, 0.44, -1],
    [9, 11, 0.44, -1],
    [10, 12, 0.44, 1],
  ]) {
    let delta = vec(0, -len, 0);
    if (u(a) && u(b)) {
      const dx = (u(b) - u(a)) * factor,
        dy = (v(a) - v(b)) * factor;
      delta = vec(
        dx,
        dy,
        depth * facing * Math.sqrt(Math.max(0, len * len - dx * dx - dy * dy)),
      ).setLength(len);
    }
    p[b] = p[a].clone().add(delta);
  }
  const offset = 0.08 - Math.min(p[11].y, p[12].y);
  p.forEach((j) => (j.y += offset));
  return p;
}

function athlete() {
  const group = new Group(),
    jersey = material(0xffffff);
  function mesh(shape, m) {
    const part = new Mesh(shape, m);
    group.add(part);
    return part;
  }
  function oval(m, w, h, d) {
    const part = mesh(sphere, m);
    part.scale.set(w, h, d);
    return (point) => part.position.copy(point);
  }
  function bone(m, w, shape = limb, depth = w) {
    const part = mesh(shape, m);
    return (a, b) => {
      const axis = b.clone().sub(a);
      part.position.copy(middle(a, b));
      part.scale.set(depth, axis.length() + 0.045, w);
      part.quaternion.setFromUnitVectors(up, axis.normalize());
    };
  }
  const torso = bone(jersey, 0.235, cloth, 0.145),
    hip = oval(shorts, 0.15, 0.135, 0.205),
    neck = bone(skin, 0.075);
  const head = oval(skin, 0.119, 0.149, 0.112),
    cap = oval(hair, 0.124, 0.09, 0.118);
  const limbs = sides.map(() => ({
    shoulder: oval(jersey, 0.106, 0.102, 0.107),
    sleeve: bone(jersey, 0.103),
    arm: bone(skin, 0.072),
    forearm: bone(skin, 0.061),
    hand: oval(skin, 0.054, 0.084, 0.046),
    thigh: bone(skin, 0.098),
    leg: bone(skin, 0.078),
    pant: bone(shorts, 0.126),
    pad: oval(shorts, 0.095, 0.113, 0.09),
    sock: bone(shoes, 0.071),
    shoe: oval(shoes, 0.145, 0.074, 0.073),
  }));
  return {
    group,
    update([x, z, pose], i, t, color) {
      group.position.set(x, 0, z);
      jersey.color.set(color);
      const p = skeleton(x, i, t, pose);
      const shoulders = middle(p[1], p[2]),
        hips = middle(p[7], p[8]);
      torso(hips, shoulders);
      hip(hips);
      neck(shoulders, p[0]);
      head(p[0]);
      cap(p[0].clone().add(vec(0, 0.09, 0)));
      limbs.forEach((l, k) => {
        const a = p[1 + k],
          b = p[3 + k],
          c = p[5 + k],
          d = p[7 + k],
          e = p[9 + k],
          f = p[11 + k];
        l.shoulder(a);
        l.sleeve(a, middle(a, b));
        l.arm(middle(a, b), b);
        l.forearm(b, c);
        l.hand(c);
        l.thigh(d, e);
        l.pant(d, middle(d, e));
        l.pad(e);
        l.leg(e, f);
        l.sock(e.clone().lerp(f, 0.68), f);
        l.shoe(f.clone().add(vec(x < 0 ? 0.045 : -0.045, 0, 0)));
      });
      return Math.max(...p.map((v) => v.y)) + 0.3;
    },
  };
}

let engine;
export function renderTeam(
  ctx,
  positions,
  teams,
  t,
  rotation,
  top,
  scale,
  w,
  h,
  project,
) {
  if (engine === undefined) {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
    });
    if (!context) engine = null;
    else {
      const renderer = new WebGLRenderer({
        canvas,
        context,
        alpha: true,
        antialias: true,
      });
      const scene = new Scene(),
        camera = new PerspectiveCamera(),
        players = Array.from({ length: 12 }, athlete);
      const sun = new DirectionalLight(0xfff6df, 2.4);
      sun.position.set(-5, 9, 5);
      scene.add(
        sun,
        new HemisphereLight(0xffffff, 0xc3ac99, 1.85),
        ...players.map((p) => p.group),
      );
      engine = { renderer, camera, scene, players };
    }
  }
  const labels = [];
  positions.forEach((pos, i) => {
    if (!pos) return;
    const [x, z] = pos,
      [a, b, k] = project(x, z);
    ctx.beginPath();
    ctx.ellipse(a, b, k * 0.36, k * 0.15, 0, 0, 7);
    ctx.fillStyle = "#19213260";
    ctx.fill();
    if (!engine) {
      const p = skeleton(x, i, t, pos[2]).map((v) =>
        project(x + v.x, z + v.z, v.y),
      );
      ctx.lineCap = "round";
      for (const [from, to, r] of [
        [1, 3, 0.15],
        [2, 4, 0.15],
        [3, 5, 0.12],
        [4, 6, 0.12],
        [7, 9, 0.19],
        [8, 10, 0.19],
        [9, 11, 0.15],
        [10, 12, 0.15],
        [1, 7, 0.31],
        [2, 8, 0.31],
        [0, 0, 0.26],
      ]) {
        ctx.strokeStyle =
          r === 0.31
            ? teams[Math.floor(i / 6)].color
            : r === 0.19
              ? "#20283d"
              : "#d29369";
        ctx.lineWidth = k * r;
        ctx.beginPath();
        ctx.moveTo(...p[from]);
        ctx.lineTo(p[to][0] + 0.01, p[to][1]);
        ctx.stroke();
      }
      ctx.lineCap = "butt";
      labels.push([i, x, z, 2]);
    }
  });
  if (engine) {
    const { renderer, camera, scene, players } = engine;
    const distance = 38;
    camera.aspect = w / h;
    camera.fov = (2 * Math.atan(h / (2 * scale * distance)) * 180) / Math.PI;
    const flat = top ? 0 : Math.sqrt(1 - 0.64 ** 2);
    camera.position.set(
      distance * flat * Math.sin(rotation),
      distance * (top ? 1 : 0.64),
      distance * flat * Math.cos(rotation),
    );
    camera.up.set(
      -Math.sin(rotation) * (top ? 1 : 0.64),
      flat,
      -Math.cos(rotation) * (top ? 1 : 0.64),
    );
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    players.forEach((player, i) => {
      const pos = positions[i];
      player.group.visible = !!pos;
      if (pos)
        labels.push([
          i,
          pos[0],
          pos[1],
          player.update(pos, i, t, teams[Math.floor(i / 6)].color),
        ]);
    });
    const { width, height } = ctx.canvas;
    if (
      renderer.domElement.width !== width ||
      renderer.domElement.height !== height
    )
      renderer.setSize(width, height, false);
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, 0, h * 0.02, w, h);
  }
  for (const [i, x, z, y] of labels) {
    const [a, b, k] = project(x, z, y),
      size = Math.max(10, k * 0.34),
      team = teams[Math.floor(i / 6)];
    ctx.save();
    ctx.translate(a, b - (top ? k * 0.66 : size * 0.9));
    ctx.fillStyle = "#101723ef";
    ctx.strokeStyle = team.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-size, -size * 0.71, size * 2, size * 1.42, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = "bold " + size + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "white";
    ctx.fillText(team.nums[i % 6], 0, 0);
    ctx.restore();
  }
}
