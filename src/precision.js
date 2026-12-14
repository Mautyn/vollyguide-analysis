// Display zoom changes only the presentation. Coordinates stay in source pixels.
export function precision(el, getPoints, dimensions, refresh) {
  const viewport = el.parentElement;
  const $ = (id) => document.getElementById(id);
  let zoom = 1,
    selected = -1,
    drag = null;
  function zoomTo(
    factor,
    x = viewport.clientWidth / 2,
    y = viewport.clientHeight / 2,
  ) {
    const old = zoom;
    zoom = Math.max(1, Math.min(32, factor));
    const left = ((viewport.scrollLeft + x) * zoom) / old - x,
      top = ((viewport.scrollTop + y) * zoom) / old - y;
    el.style.width = zoom * 100 + "%";

    viewport.scrollTo(left, top);
    $("fit").textContent = zoom + "× · Dopasuj";
    $("plus").disabled = zoom === 32;
    $("minus").disabled = zoom === 1;
    refresh();
  }
  $("plus").onclick = () => zoomTo(zoom * 2);
  $("minus").onclick = () => zoomTo(zoom / 2);
  $("fit").onclick = () => zoomTo(1);
  el.onwheel = (e) => {
    if (!e.deltaY) return;
    e.preventDefault();
    const rect = viewport.getBoundingClientRect();
    zoomTo(
      zoom * (e.deltaY < 0 ? 2 : 0.5),
      e.clientX - rect.left,
      e.clientY - rect.top,
    );
  };
  el.onpointerdown = (e) => {
    if (e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    drag = {
      x: e.clientX,
      y: e.clientY,
      left: viewport.scrollLeft,
      top: viewport.scrollTop,
      moved: false,
    };
  };
  el.onpointermove = (e) => {
    if (!drag || !el.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;
    if (drag.moved) viewport.scrollTo(drag.left - dx, drag.top - dy);
  };
  el.onpointercancel = () => (drag = null);
  el.onpointerup = (e) => {
    const clicked = drag && !drag.moved;
    drag = null;
    if (!clicked) return;
    const rect = el.getBoundingClientRect();
    const [w, h, count] = dimensions(),
      points = getPoints();
    const px = e.clientX - rect.left,
      py = e.clientY - rect.top;
    const found = points.findIndex(
      ([x, y]) =>
        Math.hypot(
          x * rect.width - px,
          (y * h * rect.height) / el.height - py,
        ) < 9,
    );
    if (found >= 0) selected = found;
    else if (points.length < count) {
      selected = points.length;
      points.push([
        Math.floor((px * w) / rect.width) / w,
        Math.floor((py * el.height) / rect.height) / h,
      ]);
    } else return;
    el.focus({ preventScroll: true });
    refresh();
  };
  const arrows = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  };
  function move([a, b]) {
    const [w, h] = dimensions(),
      p = getPoints()[selected];
    if (!p) return;
    p[0] = Math.max(0, Math.min(w - 1, Math.round(p[0] * w) + a)) / w;
    p[1] = Math.max(0, Math.min(el.height - 1, Math.round(p[1] * h) + b)) / h;
    refresh();
  }
  el.onkeydown = (e) => {
    if (arrows[e.key]) {
      e.preventDefault();
      move(arrows[e.key]);
    }
  };
  document
    .querySelectorAll("[data-move]")
    .forEach((btn) => (btn.onclick = () => move(arrows[btn.dataset.move])));
  return {
    reset() {
      selected = -1;
      zoomTo(1);
    },
    update() {
      viewport.style.aspectRatio = el.width + "/" + el.height;
      viewport.style.width = "min(100%, " + (52 * el.width) / el.height + "vh)";

      const [w, h] = dimensions(),
        points = getPoints();
      if (selected >= points.length) selected = points.length - 1;
      const p = points[selected];
      $("pixel").textContent = p
        ? "Punkt " +
          (selected + 1) +
          " · " +
          Math.round(p[0] * w) +
          ", " +
          Math.round(p[1] * h) +
          " px"
        : "Wybierz punkt";
      document
        .querySelectorAll("[data-move]")
        .forEach((btn) => (btn.disabled = !p));
      return selected;
    },
  };
}

export function diagram(split, right, n) {
  const columns = split ? [36, 188, 264] : [36, 264];
  const labels = split ? ["Koniec", "Atak", "Siatka"] : ["Koniec", "Koniec"];
  const mirror = (x) => (right ? 300 - x : x);
  const dots = split
    ? [
        [36, 30],
        [36, 82],
        [188, 30],
        [188, 82],
        [264, 30],
        [264, 82],
      ]
    : [
        [36, 30],
        [264, 30],
        [264, 82],
        [36, 82],
      ];
  return `<svg role="img" aria-label="Kolejność punktów na boisku" viewBox="0 0 300 108">
 <rect x="36" y="30" width="228" height="52" fill="#185c62" stroke="#fff"/>
 ${split ? '<path d="M' + mirror(188) + ' 30v52" stroke="white"/>' : '<path d="M150 30v52" stroke="white"/>'}
 ${columns.map((x, i) => '<text x="' + mirror(x) + '" y="14">' + labels[i] + "</text>").join("")}
 <text x="150" y="45">Dalsza</text><text x="150" y="75">Bliższa</text>
 <text x="150" y="103">Kamera</text>
 ${dots.map(([x, y], i) => '<circle cx="' + mirror(x) + '" cy="' + y + '" r="' + (i === n ? 11 : 8) + '" fill="' + (i === n ? "#bcfa65" : i < n ? "#75cbe8" : "#455570") + '"/><text x="' + mirror(x) + '" y="' + (y + 4) + '" style="fill:' + (i <= n ? "#071420" : "white") + '">' + (i + 1) + "</text>").join("")}
 </svg>`;
}
