import { precision, diagram } from "./precision";
import { interpolate } from "./analysis";
import { hz, assign, readFrames, seekFrame } from "./analysis";
let ai = [],
  frequency = hz;
import { displayColors, validHalf } from "./track.js";
import "@fontsource-variable/manrope";
import "./style.css";
import {
  createIcons,
  Volleyball,
  PanelsTopLeft,
  Users,
  CircleHelp,
  Upload,
  SlidersHorizontal,
  Box,
  Video,
  Orbit,
  RotateCcw,
  Mouse,
  RotateCw,
  Maximize,
  Plus,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ArrowUpRight,
  TriangleAlert,
  Check,
  Flag,
  X,
  Target,
  Zap,
  Shield,
} from "lucide";
import { draw, demo } from "./court";
import { tracker } from "./track";
const icons = () =>
  createIcons({
    icons: {
      Volleyball,
      PanelsTopLeft,
      Users,
      CircleHelp,
      Upload,
      SlidersHorizontal,
      Box,
      Video,
      Orbit,
      RotateCcw,
      Mouse,
      RotateCw,
      Maximize,
      Plus,
      Play,
      Pause,
      Volume2,
      VolumeX,
      ArrowUpRight,
      TriangleAlert,
      Check,
      Flag,
      X,
      Target,
      Zap,
      Shield,
    },
  });
const $ = (id) => document.getElementById(id),
  one = (s) => document.querySelector(s),
  video = one("video"),
  canvas = one("canvas"),
  dialog = one("dialog"),
  form = one("form");
const icon = (name) => '<i data-lucide="' + name + '"></i>';
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const clock = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
const defaults = () => [
  { name: "Warszawa", color: "#326aff", nums: [8, 3, 14, 7, 10, 5] },
  { name: "Kraków", color: "#f24861", nums: [4, 11, 6, 9, 2, 12] },
];
let teams = defaults(),
  t = 742,
  duration = 3120,
  playing = false,
  local = false,
  model = true,
  rotation = 0,
  top = false,
  filter = 0,
  current = null,
  key = "",
  corners,
  detect,
  frames = new Map(),
  sample = -1;
const kinds = ["Wszystkie", "Punkty", "Błędy", "Plusy"],
  colors = ["", "#b9f864", "#ff727c", "#55c7fa"];
let events = [
  "As serwisowy",
  "Błąd przyjęcia",
  "Skuteczny atak",
  "Punktowy blok",
  "Błąd zagrywki",
  "Dobra obrona",
  "Atak po skosie",
  "Błąd ustawienia",
  "Udane przyjęcie",
  "As serwisowy",
  "Punktowy blok",
  "Błąd ataku",
].map((name, i) => ({
  name,
  time: [88, 248, 492, 740, 829, 988, 1210, 1438, 1722, 1950, 2412, 2849][i],
  kind: [1, 2, 3][i % 3],
  player: [0, 8, 2, 4, 10, 5, 7, 1, 6, 11, 3, 9][i],
  point: [0, 0, 0, 0, 0, -1, 1, 1, -1, 1, 0, 0][i],
}));
function who(i) {
  const a = teams[Math.floor(i / 6)];
  return esc(a.name) + " • #" + a.nums[i % 6];
}
function save() {
  if (local)
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ events, teams, corners, exclusions, sides }),
      );
    } catch {
      $("tag").textContent = "Brak miejsca na zapis";
    }
}
function score() {
  let a = local ? [0, 0] : [14, 15],
    set = local ? 1 : 2;
  for (let e of events)
    if (e.time <= t && e.point >= 0) {
      if (
        Math.max(...a) >= (set === 5 ? 15 : 25) &&
        Math.abs(a[0] - a[1]) >= 2
      ) {
        a = [0, 0];
        set++;
      }
      a[e.point]++;
    }
  const label = (i) =>
    '<span><em style="--team:' +
    displayColors(teams)[i] +
    '"></em>' +
    esc(teams[i].name) +
    "</span>";
  $("score").innerHTML =
    label(0) +
    "<b>" +
    a[0] +
    "</b><small>SET " +
    set +
    "</small><b>" +
    a[1] +
    "</b>" +
    label(1);
}
function render() {
  events.sort((a, b) => a.time - b.time);
  $("title").textContent = teams.map((a) => a.name).join(" vs ");
  $("seek").max = duration;
  $("filters").innerHTML = kinds
    .map(
      (k, i) =>
        '<button class="' +
        (filter === i ? "active" : "") +
        '">' +
        k +
        "</button>",
    )
    .join("");
  Array.from($("filters").children).forEach(
    (el, i) =>
      (el.onclick = () => {
        filter = i;
        render();
      }),
  );
  $("list").replaceChildren();
  $("markers").replaceChildren();
  let n = 0;
  events.forEach((e, i) => {
    if (filter && filter !== e.kind) return;
    n++;
    const btn = document.createElement("button"),
      marker = document.createElement("button");
    btn.className = "event";
    btn.id = "e" + i;
    btn.innerHTML =
      '<div class="badge" style="--color:' +
      colors[e.kind] +
      '">' +
      icon(["", "target", "triangle-alert", "check"][e.kind]) +
      "</div><span>" +
      esc(e.name) +
      "<small>" +
      who(e.player) +
      "</small></span><time>" +
      clock(e.time) +
      "</time>";
    marker.style =
      "left:" + (100 * e.time) / duration + "%;--color:" + colors[e.kind];
    marker.title = clock(e.time) + " " + e.name;
    btn.onclick = marker.onclick = () => {
      pause();
      jump(e.time);
      edit(e);
    };
    $("list").append(btn);
    $("markers").append(marker);
  });
  $("count").textContent = n;
  if (!n)
    $("list").innerHTML =
      "<p>Brak zdarzeń. Użyj +, aby oznaczyć akcję w bieżącym momencie.</p>";
  current = null;
  score();
  icons();
  update();
}
let sides = [],
  exclusions = [],
  preview = null;
function sideAt(time) {
  return corners?.halves
    ? (sides.findLast((entry) => entry.time <= time)?.team ?? null)
    : null;
}
function singleFrame() {
  return preview?.time === t && preview.detector === detect
    ? preview.result
    : null;
}
function drawDetections(rectangles) {
  const el = $("marks");
  el.width = video.videoWidth;
  el.height = video.videoHeight;
  const ctx = el.getContext("2d"),
    palette = displayColors(teams);
  const size = Math.max(12, el.width / 60);
  ctx.font = "bold " + size + "px Arial";
  for (const {
    slot,
    rect: [x, y, w, h],
  } of rectangles) {
    const team = Math.floor(slot / 6);
    ctx.strokeStyle = palette[team];
    ctx.lineWidth = size * 0.18;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = palette[team];
    ctx.fillRect(x, y - size * 1.35, size * 1.8, size * 1.35);
    ctx.fillStyle = "#040912";
    ctx.fillText(teams[team].nums[slot % 6], x + size * 0.23, y - size * 0.29);
  }
}
function paint() {
  if (model)
    draw(
      canvas,
      local
        ? singleFrame() ||
            interpolate(ai, t, frequency) ||
            frames.get(Math.floor(t * hz)) ||
            []
        : demo(t),
      local
        ? teams.map((team, i) => ({ ...team, color: displayColors(teams)[i] }))
        : teams,
      rotation,
      top,
      local ? null : t,
    );
}
function update() {
  $("time").innerHTML = clock(t) + " <span> / " + clock(duration) + "</span>";
  $("seek").value = t;
  $("seek").style.setProperty("--progress", (t / duration) * 100 + "%");
  const e = events.findLast((e) => e.time <= t);
  if (current !== e) {
    $("e" + events.indexOf(current))?.classList.remove("current");
    current = e;
    $("e" + events.indexOf(e))?.classList.add("current");
    score();
  }
  const slow = e?.kind === 2 && t - e.time < 3;
  $("note").hidden = !slow;
  if (slow)
    $("note").innerHTML = who(e.player) + " · " + esc(e.name) + " · 0.25×";
  const rate = slow ? 0.25 : parseFloat($("speed").value);
  if (video.playbackRate !== rate) video.playbackRate = rate;
  const index = Math.floor(t * hz),
    estimation = singleFrame() || ai[Math.floor(t * frequency)];
  $("marks").hidden = model || !singleFrame();
  $("checkFrame").hidden = !local || !detect;
  $("checkFrame").disabled = video.seeking || video.readyState < 2;
  if (
    local &&
    !estimation &&
    detect &&
    index !== sample &&
    !video.seeking &&
    video.readyState >= 2
  ) {
    if (!frames.has(index))
      frames.set(index, detect(frames.get(index - 1), sideAt(t)));
    sample = index;
  }
  if (local && model)
    $("hint").textContent = estimation
      ? (singleFrame() ? "Klatka AI" : "AI") +
        " · " +
        estimation.filter(Boolean).length +
        "/12 graczy · " +
        teams
          .map(
            (team, i) =>
              team.name +
              " " +
              estimation.slice(i * 6, i * 6 + 6).filter(Boolean).length +
              "/6",
          )
          .join(" · ") +
        " · odczyty pozy " +
        estimation.filter((p) => p?.[2]).length
      : frames.get(index)?.some(Boolean)
        ? "Pozycje szacunkowe · tylko kolor, bez AI"
        : "Podgląd kolorów · brak wykryć";
  paint();
}
let last = 0;
function loop(now) {
  if (!playing) return;
  t = local
    ? video.currentTime
    : Math.min(duration, t + ((now - last) * video.playbackRate) / 1000);
  last = now;
  update();
  if (t >= duration || video.ended) pause();
  else raf = requestAnimationFrame(loop);
}
let raf;
function pause() {
  playing = false;
  video.pause();
  cancelAnimationFrame(raf);
  $("play").innerHTML = icon("play");
  $("play").ariaLabel = "Odtwórz";
  icons();
}
function play() {
  preview = null;
  if (playing) return pause();
  if (t >= duration) jump(0);
  playing = true;
  last = performance.now();
  if (local) video.play().catch(() => pause());
  $("play").innerHTML = icon("pause");
  $("play").ariaLabel = "Pauza";
  icons();
  raf = requestAnimationFrame(loop);
}
function jump(value) {
  preview = null;
  t = Math.max(0, Math.min(duration, value));
  if (local) video.currentTime = t;
  update();
}
$("play").onclick = play;
$("back").onclick = () => jump(t - 5);
$("next").onclick = () => jump(t + 5);
$("seek").oninput = (e) => jump(+e.target.value);
$("speed").onchange = update;
video.onseeked = update;
video.onloadeddata = () => {
  $("batch").disabled = $("model").disabled = $("settings").disabled = false;
  if (corners) detect = tracker(video, corners, teams, exclusions);
  update();
};
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : $("viewer").requestFullscreen();
$("sound").onclick = () => {
  video.muted = !video.muted;
  $("sound").innerHTML = icon(video.muted ? "volume-x" : "volume-2");
  icons();
};
function view(value) {
  model = value;
  canvas.hidden = !model;
  video.hidden = model;
  $("hint").hidden = !model;
  $("camera").hidden = $("reset").hidden = !model;
  $("model").classList.toggle("selected", model);
  $("film").classList.toggle("selected", !model);
  update();
}
$("camera").onclick = () => {
  top = !top;
  rotation = 0;
  $("angle").textContent = top ? "Z góry" : "Perspektywa";
  paint();
};
$("reset").onclick = () => {
  top = true;
  $("camera").click();
};
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) {
    rotation += e.movementX * 0.008;
    paint();
  }
};
new ResizeObserver(paint).observe($("stage"));
function modal(title, content, submit, button = "Zapisz") {
  pause();
  form.innerHTML =
    '<div class="row"><h2>' +
    title +
    '</h2><button type="button" id="close" aria-label="Zamknij">' +
    icon("x") +
    "</button></div>" +
    content +
    (submit ? '<button class="primary">' + button + "</button>" : "");
  $("close").onclick = () => dialog.close();
  form.onsubmit = (e) => {
    e.preventDefault();
    if (submit && submit() !== false) dialog.close();
  };
  icons();
  dialog.showModal();
}
const options = (items, selected) =>
  items
    .map(
      (name, i) =>
        '<option value="' +
        i +
        '" ' +
        (selected === i ? "selected" : "") +
        ">" +
        name +
        "</option>",
    )
    .join("");
function edit(e) {
  modal(
    (e ? "Akcja" : "Dodaj zdarzenie") + " · " + clock(t),
    '<label>Opis<input class="field" id="desc" required maxlength="100" value="' +
      esc(e?.name || "") +
      '"></label><label>Rodzaj<select class="field" id="kind">' +
      options(kinds.slice(1), (e?.kind || 1) - 1) +
      '</select></label><label>Zawodnik<select class="field" id="person">' +
      options(
        Array.from({ length: 12 }, (_, i) => who(i)),
        e?.player,
      ) +
      '</select></label><label>Punkt dla<select class="field" id="point">' +
      options(
        ["Bez zmiany wyniku", ...teams.map((a) => esc(a.name))],
        (e?.point ?? -1) + 1,
      ) +
      "</select></label>" +
      (e
        ? '<div class="row"><button id="review" type="button">▶ Odtwórz akcję</button><button type="button" id="remove">Usuń</button></div>'
        : ""),
    () => {
      const item = {
        time: t,
        name: $("desc").value,
        kind: +$("kind").value + 1,
        player: +$("person").value,
        point: +$("point").value - 1,
      };
      if (e) Object.assign(e, item);
      else events.push(item);
      save();
      render();
    },
  );
  if (e) {
    $("review").onclick = () => {
      dialog.close();
      jump(e.time - 2);
      play();
    };
    $("remove").onclick = () => {
      events.splice(events.indexOf(e), 1);
      save();
      render();
      dialog.close();
    };
  }
}
$("add").onclick = () => edit();
$("players").onclick = () =>
  modal(
    "Zawodnicy",
    Array.from(
      { length: 12 },
      (_, i) =>
        '<button type="button" class="person">' +
        who(i) +
        " · " +
        events.filter((e) => e.player === i).length +
        " zdarzeń</button>",
    ).join(""),
  );
form.onclick = (e) => {
  if (!e.target.matches(".person")) return;
  const i = Array.from(form.querySelectorAll(".person")).indexOf(e.target);
  const list = events.filter((e) => e.player === i);
  modal(
    who(i),
    "<p>" +
      kinds
        .slice(1)
        .map(
          (name, j) => name + " " + list.filter((e) => e.kind === j + 1).length,
        )
        .join(" · ") +
      "</p>" +
      list
        .map(
          (e) =>
            '<button type="button" class="action">' +
            clock(e.time) +
            " " +
            esc(e.name) +
            "</button>",
        )
        .join(""),
  );
  form.querySelectorAll(".action").forEach(
    (btn, j) =>
      (btn.onclick = () => {
        jump(list[j].time);
        edit(list[j]);
      }),
  );
};
$("home").onclick = () => {
  filter = 0;
  render();
  $("viewer").scrollIntoView({ block: "nearest" });
};
$("help").onclick = () =>
  modal(
    "Jak analizować mecz?",
    "<p>Wczytaj nagranie ze stałym kadrem całego boiska. W ustawieniach dobierz kolory koszulek i wpisz numery. Kliknij Model 3D i wybierz układ nagrania i wskaż przecięcia linii. Odtwarzaj film, aby śledzić pozycje.</p><p>Przyciskiem + oznaczaj punkty, błędy i dobre akcje. Błędy automatycznie spowalniają odtwarzanie na 3 sekundy meczu. Kliknij zdarzenie, by przejść do powtórki.</p><p>Dane meczu zapisują się w tej przeglądarce. Otwórz ponownie ten sam plik, by je przywrócić. Pozycje są obliczane na bieżąco.</p>",
  );
$("settings").onclick = () => settings(false);
function settings(calibrate) {
  const zones = exclusions.slice();
  const changes = sides.slice();
  let start = null;
  modal(
    "Ustawienia meczu",
    teams
      .map(
        (a, i) =>
          "<label>Drużyna " +
          (i + 1) +
          ' i kolor koszulek<div class="row"><input class="field" id="team' +
          i +
          '" required maxlength="14" value="' +
          esc(a.name) +
          '"><input aria-label="Kolor" type="color" id="color' +
          i +
          '" value="' +
          a.color +
          '"></div></label><label>Numery sześciu zawodników<input id="nums' +
          i +
          '" class="field" value="' +
          a.nums.join(", ") +
          '"></label>',
      )
      .join("") +
      (local && corners?.halves
        ? `<fieldset id="sideSettings"><legend>Górny obraz panoramy · lewa połowa</legend>
<small>Wskaż drużynę, jeśli kolory są mylące. Dolny obraz otrzyma drugą drużynę. Zmiany dotyczą podglądu i nowej analizy.</small>
<select id="sideChoice" aria-label="Drużyna u góry" class="field"><option value="">Automatycznie</option>${options(
            teams.map((team) => esc(team.name)),
            sideAt(t),
          )}</select>
<select id="sideTime" class="field" aria-label="Początek ustawienia"><option value="0">Od początku meczu</option><option value="${t}">Od ${clock(t)}</option></select>
<button type="button" id="markSide">Dodaj ustawienie</button><div id="sideList"></div></fieldset>`
        : "") +
      (local
        ? '<p>Możesz pobrać kolory z obrazu. Kliknij kolejno koszulkę pierwszej i drugiej drużyny.</p><canvas id="sample"></canvas><div class="row actions"><button type="button" id="mask">Wyklucz trybuny</button><button type="button" id="unmask">Cofnij strefę</button></div><small id="zoneInfo"></small>'
        : "") +
      '<small id="validation"></small>' +
      (local && !calibrate
        ? '<button type="button" id="recal">Kalibruj boisko ponownie</button>'
        : ""),
    () => {
      const next = teams.map((a, i) => ({
        name: $("team" + i).value.trim(),
        color: $("color" + i).value,
        nums: $("nums" + i)
          .value.trim()
          .split(/[, ]+/)
          .map(Number),
      }));
      if (
        next.some(
          (a) =>
            !a.name ||
            a.nums.length !== 6 ||
            new Set(a.nums).size !== 6 ||
            a.nums.some((n) => !Number.isInteger(n) || n < 0 || n > 99),
        )
      ) {
        $("validation").textContent =
          "Podaj nazwę i 6 różnych numerów od 0 do 99.";
        return false;
      }
      if (local && next[0].color === next[1].color) {
        $("validation").textContent =
          "Obie próbki mają ten sam kolor. Wybierz inną klatkę lub ustaw różne kolory koszulek.";
        return false;
      }
      if (local && start) {
        $("validation").textContent =
          "Wskaż drugi róg strefy albo zakończ zaznaczanie.";
        return false;
      }
      if ($("sideChoice") && $("sideChoice").dataset.pending)
        $("markSide").click();
      if (
        local &&
        (next.some((a, i) => a.color !== teams[i].color) ||
          JSON.stringify(changes) !== JSON.stringify(sides) ||
          JSON.stringify(zones) !== JSON.stringify(exclusions))
      ) {
        if (
          ai.length &&
          !confirm(
            "Zmiana ustawień wykrywania usunie obecną analizę z pamięci. Kontynuować?",
          )
        )
          return false;
        sides = changes;
        exclusions = zones;
        frames.clear();
        sample = -1;
        ai = [];
        preview = null;
        if (corners) detect = tracker(video, corners, next, exclusions);
      }
      teams = next;
      save();
      render();
      if (calibrate) setTimeout(calibration, 0);
    },
    calibrate ? "Dalej · Kalibracja" : "Zapisz",
  );
  if (local) {
    if (!calibrate)
      $("recal").onclick = () => {
        calibrate = true;
        form.requestSubmit();
      };
    if ($("sideChoice")) {
      const choice = $("sideChoice");
      const redrawSides = () => {
        $("sideList").replaceChildren();
        changes.forEach((entry, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent =
            clock(entry.time) +
            " · " +
            (teams[entry.team]?.name ?? "Automatycznie") +
            " ×";
          btn.onclick = () => {
            changes.splice(i, 1);
            redrawSides();
          };
          $("sideList").append(btn);
        });
      };
      choice.onchange = () => (choice.dataset.pending = "1");
      $("markSide").onclick = () => {
        const time = Number($("sideTime").value);
        const index = changes.findIndex((e) => e.time === time);
        if (index >= 0) changes.splice(index, 1);
        changes.push({
          time,
          team: choice.value === "" ? null : Number(choice.value),
        });
        changes.sort((a, b) => a.time - b.time);
        delete choice.dataset.pending;
        redrawSides();
      };
      redrawSides();
    }
    const ctx = snapshot($("sample"));
    let k = 0,
      editing = false;
    const redraw = () => {
      const { width: w, height: h } = ctx.canvas;
      ctx.drawImage(video, 0, 0, w, h);
      ctx.fillStyle = "#ff344844";
      ctx.strokeStyle = "#ff6979";
      ctx.lineWidth = w / 350;
      for (const [x, y, a, b] of zones) {
        ctx.fillRect(x * w, y * h, (a - x) * w, (b - y) * h);
        ctx.strokeRect(x * w, y * h, (a - x) * w, (b - y) * h);
      }
      if (start) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(start[0] * w - 4, start[1] * h - 4, 8, 8);
      }
      $("mask").textContent = editing
        ? "Zakończ zaznaczanie"
        : "Wyklucz trybuny";
      $("unmask").disabled = !zones.length && !start;
      $("zoneInfo").textContent =
        "Strefy: " +
        zones.length +
        " · " +
        (editing
          ? start
            ? "Kliknij przeciwległy róg."
            : "Kliknij pierwszy róg trybun, omijając boisko."
          : "Wykrycia z zaznaczonego tła będą pomijane.");
    };
    $("mask").onclick = () => {
      editing = !editing;
      start = null;
      redraw();
    };
    $("unmask").onclick = () => {
      if (start) start = null;
      else zones.pop();
      redraw();
    };
    redraw();
    $("sample").onclick = (e) => {
      const [x, y] = coords(e);
      if (editing) {
        if (!start) start = [x, y];
        else {
          zones.push([
            Math.min(x, start[0]),
            Math.min(y, start[1]),
            Math.max(x, start[0]),
            Math.max(y, start[1]),
          ]);
          start = null;
        }
        redraw();
        return;
      }
      if (zones.some(([l, t, r, b]) => x >= l && x <= r && y >= t && y <= b))
        return;
      const rgb = ctx.getImageData(
        x * ctx.canvas.width,
        y * ctx.canvas.height,
        1,
        1,
      ).data;
      $("color" + k).value =
        "#" +
        Array.from(rgb.slice(0, 3))
          .map((v) => v.toString(16).padStart(2, "0"))
          .join("");
      k = 1 - k;
    };
  }
}
function coords(e) {
  return [e.offsetX / e.target.clientWidth, e.offsetY / e.target.clientHeight];
}
function snapshot(el) {
  el.width = video.videoWidth;
  el.height = video.videoHeight;
  const ctx = el.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(video, 0, 0);
  return ctx;
}
function calibration() {
  let points = [],
    first = null;
  const names = [
    "Linia końcowa",
    "Linia ataku (3 m)",
    "Linia środkowa pod siatką",
  ];
  const classic = ["Lewy górny", "Prawy górny", "Prawy dolny", "Lewy dolny"];
  modal(
    "Kalibracja boiska",
    `
 <select class="field" id="layout" aria-label="Układ nagrania">
 <option value="split">Veo · panorama w dwóch rzędach</option>
 <option value="single">Pojedynczy prosty kadr</option></select>
 <div id="instructions"><div id="diagram"></div><div><strong id="guide"></strong>
 <small id="step" aria-live="polite"></small>
 <small>Celuj w środek przecięcia linii na podłodze. Dalsza linia jest po przeciwnej stronie boiska niż kamera. Linia ataku biegnie 3 m od siatki. Przy siatce wskaż linię pod nią, nie słupek.</small></div></div>
 <div class="row zoom"><button type="button" id="minus" aria-label="Pomniejsz">−</button><button type="button" id="fit">1× · Dopasuj</button><button type="button" id="plus" aria-label="Powiększ">+</button>
 <small>Kółko zmienia skalę. Przeciągnij, aby przesunąć obraz.</small></div>
 <div id="viewport"><canvas id="corners" tabindex="0" aria-label="Kalibracja. Kliknij punkt, potem użyj strzałek."></canvas></div>
 <div class="row zoom"><small id="pixel"></small><button type="button" data-move="ArrowLeft">←</button><button type="button" data-move="ArrowUp">↑</button><button type="button" data-move="ArrowDown">↓</button><button type="button" data-move="ArrowRight">→</button><small>Kliknij zaznaczony punkt, aby poprawić go strzałkami o 1 px.</small></div>
 <div class="row"><button id="undo" type="button">Cofnij punkt</button><button type="button" id="again">Od początku</button></div>
 <small>Wskaż przecięcia linii na podłodze. Margines pod obrazem pozwala oszacować punkt poza kadrem. Śledzenie kolorów jest eksperymentalne. Sprawdź numery po zasłonięciach i przewijaniu.</small>`,
    () => {
      if (!valid()) return false;
      if (split() && !first) {
        first = points;
        points = [];
        tools.reset();
        return false;
      }
      corners = split() ? { halves: [first, points] } : points;
      save();
      detect = tracker(video, corners, teams, exclusions);
      ai = [];
      frames.clear();
      sample = -1;
      view(true);
    },
    "Pokaż model",
  );
  const el = $("corners"),
    ctx = el.getContext("2d");
  const split = () => $("layout").value === "split";
  const count = () => (split() ? 6 : 4);
  const tools = precision(
    el,
    () => points,
    () => [video.videoWidth, video.videoHeight / (split() ? 2 : 1), count()],
    refresh,
  );
  function valid() {
    if (split()) return validHalf(points, first ? 1 : 0);
    return (
      points.length === 4 &&
      points.every(([x, y], i) => {
        const [u, v] = points[(i + 1) % 4],
          [a, b] = points[(i + 2) % 4];
        return (u - x) * (b - y) - (a - x) * (v - y) > 0.001;
      })
    );
  }
  function refresh() {
    const width = (el.width = video.videoWidth),
      height = video.videoHeight / (split() ? 2 : 1);
    el.height = Math.ceil(height * (split() ? 1.12 : 1));
    ctx.fillStyle = "#283244";
    ctx.fillRect(0, 0, width, el.height);
    ctx.filter = "brightness(145%)";
    ctx.drawImage(
      video,
      0,
      first ? height : 0,
      width,
      height,
      0,
      0,
      width,
      height,
    );
    ctx.filter = "none";
    const n = points.length;
    const active = tools.update();
    $("diagram").innerHTML = diagram(split(), !!first, n);
    const unit = Math.max(0.4, width / el.getBoundingClientRect().width);
    $("guide").textContent = split()
      ? first
        ? "2/2 · Prawa połowa (dolny obraz)"
        : "1/2 · Lewa połowa (górny obraz)"
      : "Całe boisko";
    $("step").textContent =
      n === count()
        ? valid()
          ? "Sprawdź zaznaczone linie."
          : "Błędna kolejność lub położenie punktów. Cofnij i popraw."
        : n +
          1 +
          " / " +
          count() +
          " · " +
          (split()
            ? names[Math.floor(n / 2)] +
              " × " +
              (n % 2 ? "bliższa" : "dalsza") +
              " linia boczna"
            : classic[n]);
    const submit = form.querySelector(".primary");
    submit.textContent =
      split() && !first ? "Dalej · Prawa połowa" : "Pokaż model";
    submit.disabled = !valid();
    $("undo").disabled = !n;
    ctx.strokeStyle = "#bcfa65";
    ctx.lineWidth = 1.5 * unit;
    const edges = split()
      ? [
          [0, 1],
          [2, 3],
          [4, 5],
          [0, 2],
          [2, 4],
          [1, 3],
          [3, 5],
        ]
      : [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 0],
        ];
    for (const [a, b] of edges)
      if (points[a] && points[b]) {
        ctx.beginPath();
        ctx.moveTo(points[a][0] * width, points[a][1] * height);
        ctx.lineTo(points[b][0] * width, points[b][1] * height);
        ctx.stroke();
      }
    points.forEach(([x, y], i) => {
      ctx.save();
      ctx.translate(x * width, y * height);
      ctx.scale(unit, unit);
      ctx.strokeStyle = i === active ? "#bcfa65" : "white";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
      ctx.moveTo(0, -11);
      ctx.lineTo(0, 11);
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fillRect(-8, -28, 16, 15);
      ctx.font = "bold 12px Arial";
      ctx.textAlign = "center";
      ctx.fillStyle = "#061320";
      ctx.fillText(i + 1, 0, -16);
      ctx.restore();
    });
  }
  if (Array.isArray(corners)) $("layout").value = "single";
  $("layout").onchange = $("again").onclick = () => {
    points = [];
    first = null;
    tools.reset();
  };
  $("undo").onclick = () => {
    points.pop();
    refresh();
  };
  refresh();
  tools.reset();
}
$("model").onclick = () => {
  if (local && !detect) settings(true);
  else view(true);
};
$("film").onclick = () => (local ? view(false) : $("file").click());
$("upload").onclick = () => $("file").click();
$("file").onchange = () => {
  const file = $("file").files[0];
  if (!file) return;
  pause();
  $("file").value = "";
  const url = URL.createObjectURL(file);
  const probe = document.createElement("video");
  probe.onerror = () => {
    URL.revokeObjectURL(url);
    modal(
      "Nie można odczytać filmu",
      "<p>Spróbuj pliku MP4 z kodekiem H.264 lub WebM.</p>",
    );
  };
  probe.onloadeddata = () => {
    if (!Number.isFinite(probe.duration) || !probe.duration)
      return probe.onerror();
    if (local) URL.revokeObjectURL(video.src);
    local = true;
    detect = null;
    ai = [];
    frequency = hz;
    frames.clear();
    sample = -1;
    filter = 0;
    key = "vollyguide:" + file.name + ":" + file.size + ":" + file.lastModified;
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(key));
    } catch {}
    corners = saved?.corners;
    exclusions = saved?.exclusions ?? [];
    sides = saved?.sides ?? [];
    teams = saved?.teams || defaults();
    events = saved?.events || [];
    if (!saved) {
      teams[0].name = "Gospodarze";
      teams[1].name = "Goście";
    }
    t = 0;
    duration = probe.duration;
    $("batch").disabled = $("model").disabled = $("settings").disabled = true;
    video.src = url;
    $("batch").hidden = false;
    $("tag").textContent = "NAGRANIE LOKALNE";
    $("sound").hidden = false;
    $("sound").innerHTML = icon(video.muted ? "volume-x" : "volume-2");
    view(false);
    render();
  };
  probe.src = url;
};
pause();
render();

$("batch").onclick = () => {
  if (!corners) {
    modal(
      "Najpierw skalibruj boisko",
      "<p>Wybierz klatkę z widocznymi liniami. Po kalibracji ponownie kliknij Analiza AI.</p>",
      () => setTimeout(() => settings(true), 0),
      "Ustaw drużyny",
    );
    return;
  }
  const resultId = (rate) =>
    JSON.stringify([
      1,
      key,
      corners,
      teams.map((a) => a.color),
      rate,
      ...exclusions,
      ...sides,
    ]);
  let total = Math.ceil(duration * frequency);
  modal(
    "Analiza całego meczu",
    `
 <p>CenterNet wykrywa osoby, a MoveNet szacuje położenie stawów. Głębia jest przybliżona. Przy braku odczytu wyświetlamy neutralną sylwetkę. Numery to szacowane przypisania. Pozostaw kartę otwartą i wyłącz usypianie komputera.</p>
 <label>Próbki na sekundę<select class="field" id="frequency"><option value="4">4 · szybki przegląd</option><option value="12">12 · dokładniejszy ruch</option><option value="25">25 · szybkie akcje, długi czas analizy</option></select></label>
 <progress id="aiProgress"></progress><small id="aiStatus" role="status"></small>
 <button type="button" class="primary" id="runAI"></button>
 <div class="row actions"><button type="button" id="saveAI">Pobierz wynik JSON</button>
 <button type="button" id="loadAI">Wczytaj wynik</button></div>
 <input id="aiFile" type="file" accept=".json" hidden>
 <small>Po pauzie pobierz wynik przed zamknięciem strony lub zmianą kalibracji. Aby wznowić, otwórz ten sam film i wczytaj JSON przy tej samej kalibracji.</small>`,
  );
  let running = false,
    stop = false;
  const status = $("aiStatus"),
    run = $("runAI"),
    bar = $("aiProgress");
  const progress = (message = "") => {
    $("frequency").disabled = running || ai.length > 0;
    $("frequency").value = String(frequency);
    bar.max = total;
    bar.value = ai.length;
    status.textContent =
      ai.length +
      " / " +
      total +
      " klatek · " +
      ((100 * ai.length) / total).toFixed(1) +
      "% " +
      message;
    run.textContent = running
      ? "Wstrzymaj"
      : ai.length === total
        ? "Zakończono"
        : ai.length
          ? "Wznów analizę"
          : "Rozpocznij analizę";
    run.disabled = ai.length === total || stop;
    $("saveAI").disabled = running || !ai.length;
    $("loadAI").disabled = running;
    $("close").disabled = running;
  };
  const cancel = (e) => {
    if (running) e.preventDefault();
  };
  dialog.addEventListener("cancel", cancel);
  dialog.addEventListener(
    "close",
    () => dialog.removeEventListener("cancel", cancel),
    { once: true },
  );
  $("frequency").onchange = () => {
    frequency = Number($("frequency").value);
    total = Math.ceil(duration * frequency);
    progress();
  };
  progress();
  $("saveAI").onclick = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(
        [JSON.stringify({ id: resultId(frequency), frequency, frames: ai })],
        {
          type: "application/json",
        },
      ),
    );
    link.download = "vollyguide-" + ai.length + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  $("loadAI").onclick = () => $("aiFile").click();
  $("aiFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    if (file.size > 192 * 1024 * 1024)
      return progress("Plik przekracza 192 MB.");
    try {
      const parsed = JSON.parse(await file.text()),
        rate = parsed.frequency ?? hz;
      if (![4, 12, 25].includes(rate)) throw Error();
      const data = readFrames(
        parsed,
        resultId(rate),
        Math.ceil(duration * rate),
      );
      if (!status.isConnected || running) return;
      if (ai.length > data.length)
        return progress("Obecny wynik jest dłuższy.");
      frequency = rate;
      total = Math.ceil(duration * rate);
      ai = data;
      view(true);
      progress("Wczytano wynik.");
    } catch {
      progress("Sprawdź plik, kolory oraz kalibrację.");
    }
  };
  run.onclick = async () => {
    if (running) {
      stop = true;
      progress("Wstrzymywanie…");
      return;
    }
    running = true;
    progress("Ładowanie modelu…");
    const source = document.createElement("video");
    source.muted = true;
    source.src = video.src;
    const start = performance.now(),
      offset = ai.length;
    let message = "";
    try {
      await new Promise((resolve, reject) => {
        source.onloadeddata = resolve;
        source.onerror = reject;
      });
      const { detector } = await import("./vision");
      const infer = detector(source, corners, teams, exclusions);
      while (ai.length < total && !stop) {
        await seekFrame(source, ai.length / frequency);
        const detections = await infer();
        ai.push(assign(detections, ai, sideAt(ai.length / frequency)));
        const seconds =
          (((performance.now() - start) / 1000) * (total - ai.length)) /
          (ai.length - offset);
        progress("· Pozostało około " + clock(seconds));
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      message = stop ? "Wstrzymano. Zapisz wynik." : "Gotowe. Pobierz wynik.";
    } catch (err) {
      console.error(err);
      message =
        "Błąd odczytu filmu lub modelu. Zapisz postęp i spróbuj ponownie.";
    } finally {
      source.removeAttribute("src");
      source.load();
      running = stop = false;
      progress(message);
      if (ai.length) view(true);
    }
  };
};

// Freeze the player while inference reads multiple crops from this frame.
$("checkFrame").onclick = async () => {
  if (!detect || video.seeking || video.readyState < 2) return;
  const time = t,
    detectorAtStart = detect;
  modal(
    "Sprawdzanie klatki · " + clock(t),
    '<p id="oneStatus">Wykrywam sylwetki i sprawdzam ich położenie względem linii boiska. To nie uruchamia analizy całego meczu.</p>',
  );
  const status = $("oneStatus");
  const controller = new AbortController();
  dialog.addEventListener("close", () => controller.abort(), { once: true });
  try {
    const { detector } = await import("./vision");
    if (controller.signal.aborted) return;
    const boxes = await detector(video, corners, teams, exclusions)();
    if (controller.signal.aborted || time !== t || detectorAtStart !== detect)
      return;
    const rectangles = [];
    preview = {
      time,
      detector: detect,
      result: assign(boxes, [], sideAt(time), (slot, box) =>
        rectangles.push({ slot, rect: box.rect }),
      ),
    };
    drawDetections(rectangles);
    dialog.close();
    view(true);
  } catch (error) {
    console.error(error);
    status.textContent =
      "Nie udało się sprawdzić klatki. Sprawdź dostęp do plików modelu i spróbuj ponownie.";
  }
};

if (import.meta.env.MODE === "desktop") void import("./desktop.tsx");
