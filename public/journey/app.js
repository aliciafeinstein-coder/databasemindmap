"use strict";
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const clock = (m) =>
  m == null
    ? ""
    : String(Math.floor((m % 1440) / 60)).padStart(2, "0") +
      ":" +
      String(m % 60).padStart(2, "0") +
      (m >= 1440 ? " +" + Math.floor(m / 1440) + "d" : "");
let trip = null;
$("menu").onclick = () => {
  $("more").hidden = !$("more").hidden;
};
document.addEventListener("click", (e) => {
  if (!e.target.closest("#menu")) $("more").hidden = true;
});
function icon(name) {
  const paths = {
    home: "M3 10 12 3 21 10v11h-6v-7H9v7H3Z",
    hospital: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z",
    transfer: "M3 7h17l-4-4 M21 17H4l4 4 M20 7l-4 4 M4 17l4-4",
    Coach:
      "M2 16V6q0-2 2-2h13q3 0 4 6l1 6h-3M6 16h8M2 11h19M8 5v6m6-6v6 M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M20 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
    Tube: "M4 10a8.3 8.3 0 0 1 16 0M4 14a8.3 8.3 0 0 0 16 0M1 10h22v4H1z",
    Train:
      "M5 14V6q0-4 7-4t7 4v8q0 3-3 3H8q-3 0-3-3M5 10h14M12 3v7M8 14h.1m7.9 0h.1M9 17l-4 5m10-5 4 5M7 20h10",
    Cycle:
      "M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M23 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l4-8h7l-5 8-3-11H6m13 11-4-12h3",
    Walk: "M14 4a1.5 1.5 0 1 0 0 .01 M6 13l2-4 4-2 3 5 4 1 M12 8l-2 6 4 3 1 5 M10 14l-1 4-4 3",
    Tram: "M6 7q6-2 12 0v10H6z M6 12h12 M9 17l-3 4m9-4 3 4M9 3h6m-3 0v3M9 15h.1m6 0h.1",
    Bus: "M5 17V6q0-3 7-3t7 3v11H5z M5 12h14M7 18v2m10-2v2M8 15h1m6 0h1M5 6h14",
    Taxi: "M3 17v-6l3-6h12l3 6v6z M3 11h18M6 18v2m12-2v2M6 14h1m10 0h1",
    pin: "M12 22s8-8 8-13a8 8 0 1 0-16 0c0 5 8 13 8 13Z M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
    plus: "M5 12h14M12 5v14",
    edit: "M4 20l1-5L17 3l4 4L9 19zM14 6l4 4",
    more: "M5 12h.1M12 12h.1M19 12h.1",
    go: "M3 10 21 3l-7 18-3-8z",
    route: "M4 18h12a4 4 0 0 0 0-8H9a3 3 0 0 1 0-6h11",
  };
  const d =
    paths[name] ||
    paths[{ Train: "Tram", Coach: "Bus", Car: "Taxi" }[name]] ||
    paths.route;
  return (
    '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    d +
    '"/></svg>'
  );
}
$("go").innerHTML = icon("go") + "Start journey";
const colors = {
  Walk: "#55685b",
  Tram: "#087e95",
  Coach: "#7050e9",
  Bus: "#c3622b",
  Taxi: "#8a477b",
  Train: "#286492",
  Cycle: "#467029",
  Car: "#425272",
  Tube: "#c52f57",
};
const embedded = parent !== window,
  key = "dimensionelle.journey.v1";
let j = Journey.sample(),
  past = [],
  selection = "",
  placing = null,
  dirty = false,
  watch = null,
  me = null;
const map = L.map("map", {
  zoomControl: false,
  worldCopyJump: true,
  zoomSnap: 0.25,
}).setView([53.18, -1.34], 9);
L.control.zoom({ position: "bottomright" }).addTo(map);
installAtlas(map).catch(() => {
  $("legend").textContent = "Local map unavailable · online tiles only";
});
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '<a href="https://www.openstreetmap.org/fixthemap">Fix the map</a> · OSRM',
}).addTo(map);
const layer = L.layerGroup().addTo(map);
const place = (i) => j.places[j.visits[i].place],
  point = (p) => (p.lat == null ? null : [p.lat, p.lng]);
const say = (s) => ($("status").textContent = s);
const focus = (pts) => {
  if (pts.length)
    map.fitBounds(pts, {
      paddingTopLeft: [innerWidth > 760 ? 462 : 38, 65],
      paddingBottomRight: [48, 55],
      maxZoom: 16,
      animate: false,
    });
};
const fit = () =>
  focus(j.visits.map((_, i) => point(place(i))).filter(Boolean));
$("fit").onclick = fit;
new ResizeObserver(() => {
  map.invalidateSize();
  const i = Number(selection.slice(1));
  if (selection.startsWith("l") && j.legs[i]) {
    focus([...endpoints(i), me?.getLatLng()].filter(Boolean));
  } else if (selection.startsWith("v") && j.visits[i] && point(place(i))) {
    focus([point(place(i))]);
  } else if (!me) fit();
}).observe($("map"));
const roadModes = { Walk: "foot", Cycle: "bike", Car: "car", Taxi: "car" };
const speeds = {
  Walk: 4.8,
  Cycle: 15,
  Car: 35,
  Taxi: 30,
  Train: 67,
  Bus: 16,
  Tram: 20,
  Coach: 54,
  Tube: 32,
};
const roadCache = new Map(),
  pending = new Set();
let queue = Promise.resolve();
function endpoints(i) {
  return [point(place(i)), point(place(i + 1))];
}
function routeKey(mode, pts) {
  return (
    mode +
    "|" +
    pts.map((p) => (p ? p.map((n) => n.toFixed(6)).join(",") : "?")).join("|")
  );
}
function requestRoad(key, mode, pts) {
  if (pending.has(key) || roadCache.has(key)) return;
  pending.add(key);
  queue = queue.then(async () => {
    if (!j.legs.some((l, i) => routeKey(l.mode, endpoints(i)) === key)) {
      pending.delete(key);
      return;
    }
    const coords = pts
      .map(([a, b]) => b.toFixed(6) + "," + a.toFixed(6))
      .join(";");
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 11000);
    try {
      const url =
        "https://routing.openstreetmap.de/routed-" +
        roadModes[mode] +
        "/route/v1/driving/" +
        coords +
        "?overview=simplified&geometries=geojson";
      const response = await fetch(url, {
        signal: abort.signal,
        credentials: "omit",
      });
      if (!response.ok) throw Error();
      const data = await response.json(),
        r = data.routes?.[0];
      if (
        !r?.geometry?.coordinates?.length ||
        !Number.isFinite(r.duration) ||
        r.duration <= 0 ||
        data.waypoints?.some((w) => w.distance > 400)
      )
        throw Error();
      const line = r.geometry.coordinates.map(([x, y]) => [y, x]);
      roadCache.set(key, {
        minutes: Math.max(1, Math.ceil(r.duration / 60)),
        km: r.distance / 1000,
        line,
      });
    } catch {
      roadCache.set(key, null);
    } finally {
      clearTimeout(timer);
      pending.delete(key);
    }
    if (j.legs.some((l, i) => routeKey(l.mode, endpoints(i)) === key)) {
      render();
      if (trip) guide();
      const input = $("form").elements.mode;
      if (input && $("duration") && selection.startsWith("l")) {
        const k = +selection.slice(1);
        if (j.legs[k]?.mode === input.value)
          $("duration").textContent = description(calculations[k]);
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 1100));
  });
}
function calculate(l, i, refresh = true) {
  const pts = endpoints(i),
    key = routeKey(l.mode, pts);
  if (
    l.service === "FlixBus" &&
    l.mode === "Coach" &&
    l.minutes === 50 &&
    [745, 985].includes(l.fixed) &&
    l.bookedEnd == null
  )
    l.bookedEnd = l.fixed + 50;
  if (l.bookedEnd != null && l.fixed != null && l.bookedEnd > l.fixed)
    return { minutes: l.bookedEnd - l.fixed, source: "Booked" };
  if (pts.some((x) => !x)) return { minutes: 0, source: "Choose location" };
  const direct = map.distance(...pts) / 1000;
  const route = roadCache.get(key);
  if (route) return { ...route, source: "Routed" };
  if (l.routedKey === key && l.minutes > 0 && !roadCache.has(key)) {
    if (refresh && roadModes[l.mode]) requestRoad(key, l.mode, pts);
    return { minutes: l.minutes, source: "Last route" };
  }
  if (refresh && roadModes[l.mode] && direct > 0.02)
    requestRoad(key, l.mode, pts);
  const minutes = Math.max(
    1,
    Math.ceil((direct * 1.25 * 60) / (speeds[l.mode] || 25)),
  );
  return { minutes, source: "Estimate" };
}
function description(calc) {
  if (!calc.minutes) return "Choose location";
  return (
    (calc.source === "Estimate" ? "≈ " : "") +
    calc.minutes +
    " min · " +
    (calc.km ? calc.km.toFixed(1) + " km · Routed" : calc.source)
  );
}
let calculations = [];
function recalculate() {
  calculations = j.legs.map((l, i) => {
    const calc = calculate(l, i);
    l.minutes = calc.minutes;
    if (calc.source === "Routed") l.routedKey = routeKey(l.mode, endpoints(i));
    else if (calc.source !== "Last route") delete l.routedKey;
    return calc;
  });
}
function symbol(i) {
  const p = place(i),
    name = p.name.toLowerCase();
  if (/home|house/.test(name)) return "home";
  if (/hospital|clinic|medical/.test(name)) return "hospital";
  if (/interchange|station|park and ride|phoenix park/.test(name))
    return "transfer";
  if (j.visits[i].activity) return "clock";
  if (/compton acres/.test(name)) return "Tram";
  return "pin";
}
const dashes = {
  Walk: "1 8",
  Tram: "12 4",
  Coach: null,
  Bus: "8 5",
  Train: "15 3 3 3",
  Tube: "14 4",
  Car: null,
  Taxi: "8 4",
  Cycle: "3 6",
};
function draw() {
  layer.clearLayers();
  const groups = new Map(),
    pairs = new Map();
  j.visits.forEach((v, i) => {
    if (!point(place(i))) return;
    if (!groups.has(v.place)) groups.set(v.place, []);
    groups.get(v.place).push(i);
  });
  j.legs.forEach((l, i) => {
    const pts = endpoints(i);
    if (pts.some((x) => !x)) return;
    const k = pts
      .map((x) => x.join())
      .sort()
      .join("|");
    if (!pairs.has(k)) pairs.set(k, []);
    pairs.get(k).push(i);
  });
  const screen = (p) => map.latLngToContainerPoint(p),
    geo = (p) => map.containerPointToLatLng(p);
  const occupied = [],
    size = map.getSize();
  function reserve(p, r, preferred = 0) {
    const onScreen = p.x >= 0 && p.x <= size.x && p.y >= 0 && p.y <= size.y;
    if (!onScreen) return p;
    for (const d of [0, 32, 46, 61, 80, 102, 130]) {
      for (let a = 0; a < 16; a++) {
        const angle = preferred + (a * Math.PI) / 8;
        const q = p.add([Math.cos(angle) * d, Math.sin(angle) * d]);
        if (
          q.x < r + 3 ||
          q.x > size.x - r - 3 ||
          q.y < r + 5 ||
          q.y > size.y - r - (innerWidth <= 760 ? 33 : 15)
        )
          continue;
        if (occupied.every((o) => q.distanceTo(o.p) > r + o.r + 3)) {
          occupied.push({ p: q, r });
          return q;
        }
      }
    }
    return p;
  }
  function badge(p, q, html, title, fn, kind) {
    if (p.distanceTo(q) > 2) {
      L.polyline([geo(p), geo(q)], {
        color: "#514e6a",
        weight: 1.4,
        opacity: 0.67,
        interactive: false,
      }).addTo(layer);
      L.circleMarker(geo(p), {
        radius: 3,
        weight: 1,
        color: "white",
        fillOpacity: 1,
        fillColor: "#393455",
        interactive: false,
      }).addTo(layer);
    }
    L.marker(geo(q), {
      title,
      alt: title,
      icon: L.divIcon({ className: kind, iconSize: [30, 30], html }),
    })
      .addTo(layer)
      .on("click", fn);
  }
  for (const ids of groups.values()) {
    const i = ids[0],
      p = place(i),
      pos = screen(point(p)),
      q = reserve(pos, 16, i % 2 ? Math.PI : 0);
    const active = ids.some((k) => selection === "v" + k);
    badge(
      pos,
      q,
      '<div class="pin ' +
        (active ? "selectedPin" : "") +
        '">' +
        icon(symbol(i)) +
        "</div>",
      p.name,
      () => choose(ids, "v"),
      "place-marker",
    );
  }
  const badges = [];
  for (const ids of pairs.values()) {
    const unique = ids.filter(
      (i, k) =>
        ids.findIndex((n) => j.legs[n].mode === j.legs[i].mode) === k ||
        calculations[i]?.line,
    );
    for (const [index, i] of unique.entries()) {
      const l = j.legs[i],
        color = colors[l.mode] || "#6754ef",
        route = calculations[i]?.line;
      const linked = route ? [i] : ids.filter((k) => j.legs[k].mode === l.mode);
      const active = linked.some((k) => selection === "l" + k);
      let pts = route || endpoints(i);
      const a = screen(pts[0]),
        b = screen(pts.at(-1)),
        dist = a.distanceTo(b);
      if (unique.length > 1 && dist > 1 && !route) {
        const offset =
          (index - (unique.length - 1) / 2) *
          15 *
          (a.y > b.y || (a.y === b.y && a.x > b.x) ? -1 : 1);
        const delta = L.point(
          ((b.y - a.y) / dist) * offset,
          ((a.x - b.x) / dist) * offset,
        );
        pts = [
          geo(a),
          geo(a.multiplyBy(0.75).add(b.multiplyBy(0.25)).add(delta)),
          geo(b.multiplyBy(0.75).add(a.multiplyBy(0.25)).add(delta)),
          geo(b),
        ];
      }
      const width = active ? 6 : 4;
      L.polyline(pts, {
        weight: width + 3,
        color: "white",
        opacity: 0.9,
        interactive: false,
      }).addTo(layer);
      const line = L.polyline(pts, {
        weight: width,
        color,
        opacity: trip && !active ? 0.45 : 1,
        dashArray: dashes[l.mode],
        interactive: false,
      }).addTo(layer);
      L.polyline(pts, { weight: 15, opacity: 0, bubblingMouseEvents: false })
        .addTo(layer)
        .on("click", () => choose(linked, "l"));
      badges.push({ p: screen(line.getCenter()), l, color, linked, i, dist });
    }
  }
  for (const { p, l, color, linked, i, dist } of badges.sort(
    (a, b) => b.dist - a.dist,
  )) {
    if (dist < 58 && selection !== "l" + i) continue;
    const q = reserve(p, 16, i % 2 ? 0 : Math.PI);
    badge(
      p,
      q,
      '<div class="mode-pin" style="--mode:' +
        color +
        '">' +
        icon(l.mode) +
        "</div>",
      l.mode + " · " + place(i).name + " → " + place(i + 1).name,
      () => choose(linked, "l"),
      "mode-marker",
    );
  }
}
map.on("zoomend moveend", draw);
function render() {
  recalculate();
  $("go").disabled = !j.legs.length;
  $("title").value = j.name;
  $("undo").disabled = !past.length;
  const rows = Journey.schedule(j),
    issues = rows.filter((r) => r.margin < 0 || r.late).length;
  $("overview").innerHTML =
    '<div class="meta"><button class="mini" id="start">Leave at ' +
    clock(j.start) +
    "</button><span>" +
    j.visits.length +
    " stops" +
    (issues
      ? " · " + issues + " conflicts"
      : rows.length
        ? rows.at(-1).unknown
          ? " · Location needed"
          : " · Ends " + clock(rows.at(-1).ready)
        : "") +
    "</span></div>";
  const latest = calculations.some((x) => !x.minutes)
    ? null
    : Journey.latestStart(j);
  $("start").onclick = () =>
    edit(
      "Start time",
      field("start", "Leave at", j.start, "time", true) +
        '<p class="hint">' +
        (latest == null
          ? calculations.some((x) => !x.minutes)
            ? "Choose the missing locations to calculate the latest departure."
            : "No feasible same-day suggestion. Check fixed times and transfers."
          : "Latest start with your current durations, fixed times and transfer buffers: " +
            clock(latest)) +
        "</p>",
      (o) => change(() => (j.start = o.start)),
      latest == null
        ? {}
        : { "Use latest start": () => change(() => (j.start = latest)) },
    );
  $("list").innerHTML =
    rows
      .map((r, i) => {
        const v = j.visits[i],
          l = j.legs[i],
          p = place(i);
        const sub = [
          !point(p) && !trip ? "Choose location" : "",
          v.activity,
          clock(v.at),
          v.stay ? v.stay + " min" : "",
          r.late ? r.late + " min late" : "",
        ]
          .filter(Boolean)
          .join(" · ");
        let s =
          '<button class="row ' +
          (r.late ? "warn" : "") +
          '" data-id="v' +
          i +
          '"><b class="number">' +
          icon(symbol(i)) +
          "</b><span>" +
          esc(p.name) +
          '<span class="sub">' +
          esc(sub) +
          "</span></span><time>" +
          (r.unknown ? "—" : clock(r.arrival)) +
          "</time></button>";
        if (!l) return s;
        const detail = [
          description(calculations[i]),
          l.delay ? "+" + l.delay + " delay" : "",
          l.fixed != null && !l.bookedEnd ? "Fixed" : "",
          l.fixed != null
            ? r.unknown
              ? ""
              : r.gap < 0
                ? "Missed by " + -r.gap + " min"
                : r.gap +
                  " min transfer · " +
                  (r.margin < 0 ? -r.margin + " short" : r.margin + " spare")
            : l.buffer
              ? l.buffer + " min buffer"
              : "",
          r.broken ? "Earlier conflict" : "",
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          s +
          '<button class="row leg ' +
          (r.margin < 0 ? "warn" : "") +
          '" style="--c:' +
          (colors[l.mode] || "#326556") +
          '" data-id="l' +
          i +
          '"><i>' +
          icon(l.mode) +
          "</i><span>" +
          esc(l.mode) +
          (l.service ? " · " + esc(l.service) : "") +
          '<span class="sub">' +
          detail +
          "</span></span><time>" +
          (l.fixed != null ? clock(r.depart) : "") +
          "</time></button>"
        );
      })
      .join("") ||
    '<p class="hint">Tap the map to place your first stop, or search for a place with + Stop.</p>';
  document.querySelectorAll("[data-id]").forEach((b) => {
    b.classList.toggle("active", b.dataset.id === selection);
    b.onclick = () => openItem(b.dataset.id);
  });
  draw();
}
function change(fn) {
  const before = structuredClone(j);
  try {
    fn();
    if (!Journey.valid(j)) throw Error("Check the stop and timing details.");
  } catch (e) {
    j = before;
    alert(e.message);
    return false;
  }
  past.push(before);
  if (past.length > 40) past.shift();
  dirty = true;
  placing = null;
  say("");
  render();
  return true;
}
$("title").onchange = (e) =>
  change(() => (j.name = e.target.value.trim() || "Untitled journey"));
$("undo").onclick = () => {
  if (past.length) {
    j = past.pop();
    dirty = true;
    selection = "";
    placing = null;
    say("");
    render();
    fit();
  }
};
function reset(next) {
  if (confirm("Replace this draft? You can undo this before saving.")) {
    selection = "";
    change(() => (j = next));
    fit();
  }
}
$("blank").onclick = () =>
  reset({ name: "New journey", start: 540, places: [], visits: [], legs: [] });
$("example").onclick = () => reset(Journey.sample());
function field(id, label, value, type = "text", required = false) {
  return (
    "<label>" +
    label +
    '<input name="' +
    id +
    '" type="' +
    type +
    '" ' +
    (required ? "required " : "") +
    (type === "number" ? 'min="0" max="1439" required ' : 'maxlength="160" ') +
    'value="' +
    esc(type === "time" ? clock(value) : value) +
    '"></label>'
  );
}
const pair = (a, b) => '<div class="pair">' + a + b + "</div>";
function edit(title, html, handler, actions = {}) {
  $("fields").innerHTML =
    '<h2 id="sheetTitle">' +
    esc(title) +
    "</h2>" +
    html +
    '<div class="options"></div>';
  for (const [name, fn] of Object.entries(actions)) {
    const b = document.createElement("button");
    b.textContent = name;
    b.type = "button";
    b.className = "option";
    b.onclick = () => {
      $("editor").close();
      fn();
    };
    document.querySelector(".options").append(b);
  }
  $("form").querySelector(".primary").hidden = !handler;
  $("form").onsubmit = (e) => {
    e.preventDefault();
    if (!handler) return;
    const o = {};
    for (const el of $("form").elements) {
      if (!el.name) continue;
      const s = el.value.trim();
      o[el.name] =
        el.type === "time"
          ? s
            ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3))
            : null
          : el.type === "number"
            ? Number(s)
            : s;
    }
    if (handler(o) !== false) $("editor").close();
  };
  $("editor").showModal();
  $("editor").scrollTop = 0;
  $("editor").onclick = (e) => {
    if (e.target === $("editor")) $("editor").close();
  };
}
$("cancel").onclick = () => $("editor").close();
function choose(ids, k) {
  if (trip) return;
  if (ids.length === 1) return openItem(k + ids[0]);
  const opts = {};
  for (const i of ids)
    opts[
      k === "l"
        ? clock(Journey.schedule(j)[i].depart) +
          " · " +
          place(i).name +
          " → " +
          place(i + 1).name
        : (Journey.schedule(j)[i].unknown
            ? ""
            : clock(Journey.schedule(j)[i].arrival) + " · ") +
          place(i).name +
          (j.legs[i] ? " → " + place(i + 1).name : " · Finish")
    ] = () => openItem(k + i);
  edit(k === "l" ? "Choose direction" : "Choose visit", "", null, opts);
}
function openItem(id) {
  if (trip) {
    const k = +id.slice(1);
    focus(
      [point(place(k)), id[0] === "l" ? point(place(k + 1)) : null].filter(
        Boolean,
      ),
    );
    return;
  }
  selection = id;
  render();
  const i = +id.slice(1);
  document
    .querySelector('[data-id="' + id + '"]')
    .scrollIntoView({ block: "nearest" });
  if (id[0] === "l") {
    const l = j.legs[i];
    focus([point(place(i)), point(place(i + 1))].filter(Boolean));
    edit(
      place(i).name + " → " + place(i + 1).name,
      '<label>Travel by<select name="mode">' +
        Object.keys(colors)
          .map(
            (m) =>
              "<option " +
              (l.mode === m ? "selected" : "") +
              ">" +
              m +
              "</option>",
          )
          .join("") +
        "</select></label>" +
        '<label id="serviceField">Operator, line or service<input maxlength="160" name="service" value="' +
        esc(l.service) +
        '"></label>' +
        '<div id="duration" class="computed">' +
        description(calculations[i]) +
        "</div>" +
        pair(
          field("fixed", "Fixed departure", l.fixed, "time"),
          field("buffer", "Min. transfer (min)", l.buffer, "number"),
        ) +
        "<details><summary>Timing and booking</summary>" +
        field("delay", "Extra delay (min)", l.delay, "number") +
        field("ticket", "Saved locally", l.ticket) +
        "</details>",
      (o) =>
        change(() => {
          if (
            (o.mode !== l.mode || o.fixed !== l.fixed) &&
            l.bookedEnd != null
          ) {
            if (
              !confirm(
                "Replace the booked connection and recalculate its duration?",
              )
            )
              throw Error("Booking kept.");
            delete l.bookedEnd;
          }
          Object.assign(l, o);
        }),
      { "Insert stop": () => add(i + 1) },
    );
    const mode = $("form").elements.mode;
    $("serviceField").hidden = ["Walk", "Cycle", "Car"].includes(mode.value);
    mode.onchange = () => {
      $("serviceField").hidden = ["Walk", "Cycle", "Car"].includes(mode.value);
      $("form").elements.service.value = mode.value === l.mode ? l.service : "";
      $("duration").textContent = description(
        mode.value === l.mode
          ? calculations[i]
          : calculate({ mode: mode.value }, i, false),
      );
    };
  } else {
    const v = j.visits[i],
      p = place(i);
    if (point(p)) focus([point(p)]);
    const actions = {
      "Move pin": () => pick(i),
      "Insert after": () => add(i + 1),
    };
    for (const d of [-1, 1])
      if (j.visits[i + d])
        actions[d < 0 ? "Earlier" : "Later"] = () => {
          const vs = j.visits.slice();
          vs.splice(i, 1);
          vs.splice(i + d, 0, v);
          reorder(vs);
        };
    actions["Remove visit"] = () => {
      if (confirm("Remove this visit and its activity?"))
        reorder(j.visits.filter((x) => x !== v));
    };
    const r = Journey.schedule(j)[i],
      next = j.legs[i];
    const activity = () =>
      edit(
        p.name,
        field("activity", "Activity", v.activity) +
          pair(
            field("at", "Start time", v.at, "time"),
            field("stay", "Minutes here", v.stay, "number"),
          ),
        (o) => change(() => Object.assign(v, o)),
      );
    const rename = () => findPlace(i, true);
    delete actions["Move pin"];
    edit(
      p.name,
      '<div class="arrival">' +
        icon("clock") +
        (i ? "Arrive " : "Leave ") +
        (r.unknown ? "—" : clock(r.arrival)) +
        (next && (!r.unknown || next.fixed != null)
          ? " <em>·</em> Depart " + clock(r.depart)
          : "") +
        '</div><div id="placeActions"></div>',
      null,
    );
    function action(symbol, label, detail, fn) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "action";
      button.innerHTML =
        "<i>" +
        icon(symbol) +
        "</i><span>" +
        esc(label) +
        (detail ? '<span class="sub">' + esc(detail) + "</span>" : "") +
        "</span><b>›</b>";
      button.onclick = () => {
        $("editor").close();
        fn();
      };
      $("placeActions").append(button);
    }
    if (next)
      action(
        next.mode,
        (next.service || next.mode) + " to " + place(i + 1).name,
        next.mode + " · " + description(calculations[i]),
        () => openItem("l" + i),
      );
    action(
      "clock",
      v.activity || "Add activity",
      [clock(v.at), v.stay ? v.stay + " min" : ""].filter(Boolean).join(" · "),
      activity,
    );
    action("pin", point(p) ? "Change place" : "Choose location", "", rename);
    action("more", "Organise stops", "", () => edit(p.name, "", null, actions));
  }
}
function reorder(vs, p) {
  let plan;
  try {
    plan = Journey.restructure(j, vs);
  } catch (e) {
    alert(e.message);
    return false;
  }
  if (
    plan.removed.length &&
    !confirm(
      "Recalculate changed connections as walks? You can change the transport afterwards.",
    )
  )
    return false;
  selection = "";
  return change(() => {
    if (p) j.places.push(p);
    j.visits = plan.visits;
    j.legs = plan.legs;
  });
}
function pick(i) {
  placing = i;
  say("Tap the map to move " + place(i).name + " · tap here to cancel");
}
$("status").onclick = () => {
  placing = null;
  say("");
};
map.on("click", (e) => {
  if (trip) return;
  const pin = { lat: e.latlng.lat, lng: e.latlng.wrap().lng };
  if (typeof placing === "function") {
    const fn = placing;
    placing = null;
    say("");
    fn(pin);
  } else if (placing !== null) {
    const target = place(placing);
    change(() => Object.assign(target, pin));
  } else add(j.visits.length, pin);
});
const cache = new Map();
async function searchPlaces(q, signal) {
  const code = q.toUpperCase().replace(/\s/g, ""),
    postcode = /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(code);
  const url = postcode
    ? "https://api.postcodes.io/postcodes/" + code
    : "https://photon.komoot.io/api/?" + new URLSearchParams({ q, limit: 6 });
  if (cache.has(url)) return cache.get(url);
  const response = await fetch(url, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (response.status === 404) return [];
  if (!response.ok) throw Error("Search unavailable");
  const { result, features } = await response.json();
  const hits = postcode
    ? [
        {
          name: result.postcode,
          detail: result.admin_district,
          lat: result.latitude,
          lng: result.longitude,
        },
      ]
    : features.map(({ geometry, properties: p }) => {
        const street = [p.housenumber, p.street].filter(Boolean).join(" ");
        const name = p.housenumber
          ? street
          : p.name || street || p.postcode || q;
        const kind = {
          tram_stop: "Tram stop",
          bus_stop: "Bus stop",
          station: "Station",
          hospital: "Hospital",
          platform: "Platform",
        }[p.osm_value];
        const detail = [
          ...new Set(
            [kind, street, p.district, p.city, p.postcode, p.country].filter(
              (x) => x && x !== name,
            ),
          ),
        ].join(", ");
        return {
          name,
          detail,
          lat: geometry.coordinates[1],
          lng: geometry.coordinates[0],
        };
      });
  const distinct = hits.filter(
    (p, i) =>
      hits.findIndex((x) => x.name === p.name && x.detail === p.detail) === i,
  );
  cache.set(url, distinct);
  return distinct;
}
function findPlace(index, replacing = false) {
  const current = replacing ? place(index) : null;
  const submit = (p, known) => {
    if (current) {
      if (
        j.visits.filter((v) => v.place === j.visits[index].place).length > 1 &&
        !confirm("Update all visits to " + current.name + "?")
      )
        return;
      if (!change(() => Object.assign(current, p))) return;
    } else {
      const vs = j.visits.slice();
      vs.splice(index, 0, Journey.visit(known ?? j.places.length));
      if (!reorder(vs, known == null ? p : null)) return;
    }
    $("editor").close();
    selection = "v" + index;
    render();
    focus([point(place(index))].filter(Boolean));
    document
      .querySelector('[data-id="v' + index + '"]')
      ?.scrollIntoView({ block: "nearest" });
  };
  edit(
    current ? "Change place" : "Add stop",
    '<div class="search"><input id="query" type="search" placeholder="Place, address or postcode" aria-label="Place, address or postcode" maxlength="140" enterkeyhint="search"><button type="submit" id="lookup">Search</button></div><div id="matches" aria-live="polite"></div><div class="credit">Search via Photon / OpenStreetMap and Postcodes.io</div>',
    null,
  );
  const panel = $("matches"),
    query = $("query");
  function option(label, detail, fn, symbol = "pin") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "action";
    b.innerHTML =
      "<i>" +
      icon(symbol) +
      "</i><span>" +
      esc(label) +
      '<span class="sub">' +
      esc(detail) +
      "</span></span>";
    b.onclick = fn;
    panel.append(b);
  }
  const pin = () => {
    $("editor").close();
    if (current) pick(index);
    else {
      placing = (xy) => add(index, xy);
      say("Tap the map to drop a pin · tap here to cancel");
    }
  };
  let request;
  function local() {
    request?.abort();
    request = null;
    panel.replaceChildren();
    const q = query.value.trim().toLowerCase();
    if (!q) {
      option("Choose on map", "", pin);
      if (navigator.geolocation)
        option(
          "Use current location",
          "",
          () => {
            panel.textContent = "Finding your position…";
            navigator.geolocation.getCurrentPosition(
              ({ coords }) => {
                if (
                  !panel.isConnected ||
                  !$("editor").open ||
                  query.value.trim()
                )
                  return;
                panel.replaceChildren();
                option(
                  current?.name || "Current location",
                  "Use this position · ±" + Math.round(coords.accuracy) + " m",
                  () =>
                    submit({
                      name: current?.name || "Current location",
                      lat: coords.latitude,
                      lng: coords.longitude,
                    }),
                );
                option("Choose on map", "", pin);
              },
              () => {
                if (!panel.isConnected || query.value.trim()) return;
                local();
                panel.prepend(
                  "Location unavailable. Try search or choose on the map.",
                );
              },
              { enableHighAccuracy: true, timeout: 12000 },
            );
          },
          "go",
        );
      if (current)
        option(
          "Rename place",
          "",
          () => {
            $("editor").close();
            edit(
              "Rename place",
              field("name", "Name", current.name, "text", true),
              (o) =>
                change(() => {
                  if (!o.name) throw Error("Enter a name");
                  current.name = o.name;
                }),
            );
          },
          "edit",
        );
    }
    const seen = new Set();
    if (!current)
      for (const { place: k } of j.visits) {
        const p = j.places[k];
        if (seen.has(k) || !p.name.toLowerCase().includes(q)) continue;
        seen.add(k);
        option(p.name, "Use again", () => submit(p, k), "route");
      }
  }
  local();
  query.oninput = local;
  $("editor").addEventListener("close", () => request?.abort(), { once: true });
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const q = query.value.trim();
    if (!q) return;
    request?.abort();
    const controller = (request = new AbortController());
    panel.textContent = "Searching…";
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const hits = await searchPlaces(q, controller.signal);
      if (controller.signal.aborted) return;
      panel.replaceChildren();
      if (!hits.length)
        panel.textContent = "No places found. Try adding the town.";
      for (const { name, detail, lat, lng } of hits)
        option(name, detail, () => submit({ name, lat, lng }));
    } catch {
      if (request !== controller || query.value.trim() !== q) return;
      panel.textContent = "Search unavailable. Try again or use the map.";
    } finally {
      clearTimeout(timer);
    }
    option("Choose on map", "", pin);
  };
}
function add(index, p) {
  if (!p) return findPlace(index);
  edit(
    "Dropped pin",
    field("name", "Name this stop", "", "text", true),
    (o) => {
      if (!o.name) return false;
      const vs = j.visits.slice();
      vs.splice(index, 0, Journey.visit(j.places.length));
      return reorder(vs, { name: o.name, ...p });
    },
  );
}
$("add").onclick = () => findPlace(j.visits.length);
function guide() {
  const i = trip.index,
    l = j.legs[i],
    r = Journey.schedule(j)[i],
    v = j.visits[i];
  const target = place(i + 1),
    here = place(i),
    arrived = trip.near,
    finished = arrived && !j.legs[i + 1];
  const service = [l.service, l.mode].filter(Boolean).join(" · ");
  const current = arrived ? j.visits[i + 1] : v;
  const next = arrived ? j.legs[i + 1] : l;
  let title = arrived
    ? "Near " + target.name
    : (l.mode === "Walk" ? "Walk to " : "Next stop · ") + target.name;
  let line = arrived
    ? [
        current.activity,
        clock(current.at),
        next
          ? "Next · " + (next.service || next.mode) + " to " + place(i + 2).name
          : "Last stop",
      ]
        .filter(Boolean)
        .join(" · ")
    : service +
      (r.unknown || !l.minutes
        ? ""
        : "  ·  " + clock(r.depart) + " → " + clock(r.end));
  const note = trip.paused
    ? "Location paused"
    : trip.error ||
      (!point(target)
        ? "Missing destination pin. End and set it to track this leg."
        : trip.message || "Waiting for GPS…");
  $("guide").innerHTML =
    "<small>" +
    (trip.paused
      ? "PAUSED"
      : finished
        ? "FINAL STOP"
        : "LEG " + (i + 1) + " OF " + j.legs.length) +
    "</small><h2>" +
    esc(title) +
    "</h2><div>" +
    esc(line) +
    '</div><div class="signal">' +
    esc(note) +
    "</div>";
  const sel = arrived ? "v" + (i + 1) : "l" + i;
  if (selection !== sel) {
    selection = sel;
    render();
    document
      .querySelector('[data-id="' + sel + '"]')
      ?.scrollIntoView({ block: "center" });
    focus([point(here), point(target)].filter(Boolean));
  }
}
function observe(c) {
  if (!trip || trip.paused) return;
  trip.error = "";
  const target = point(place(trip.index + 1));
  if (!target) return guide();
  const dist = map.distance([c.latitude, c.longitude], target);
  const accuracy = Math.ceil(c.accuracy);
  trip.message =
    (dist > 1000 ? (dist / 1000).toFixed(1) + " km" : Math.round(dist) + " m") +
    " to pin · ±" +
    accuracy +
    " m";
  if (accuracy > 55) {
    trip.count = 0;
    trip.message = "Low GPS accuracy · waiting for a clearer position";
  } else {
    const now = Date.now();
    if (now - trip.lastFix > 90000) trip.count = 0;
    trip.lastFix = now;
    const hit = trip.near ? dist > 140 + accuracy : dist < 85;
    trip.count = hit ? trip.count + 1 : 0;
    if (trip.count >= 2) {
      trip.count = 0;
      if (!trip.near) trip.near = true;
      else if (trip.index < j.legs.length - 1) {
        trip.index++;
        trip.near = false;
        trip.message = "Left the previous stop · check your service";
      }
    }
  }
  guide();
}
function stopGPS() {
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  watch = null;
  me?.remove();
  me = null;
  $("gps").textContent = trip ? "Recenter" : "Locate me";
  say("");
}
function problem(message) {
  stopGPS();
  if (trip) {
    trip.error = message;
    guide();
    $("pause").textContent = "Retry GPS";
  } else say(message);
}
function locate() {
  if (!navigator.geolocation)
    return problem("GPS unavailable. Open over HTTPS and allow location.");
  $("gps").textContent = trip ? "Recenter" : "Stop location";
  if (!trip) say("Waiting for location…");
  const handle = navigator.geolocation.watchPosition(
    ({ coords: c }) => {
      if (watch !== handle) return;
      const xy = [c.latitude, c.longitude];
      if (!me) {
        me = L.circleMarker(xy, {
          radius: 8,
          color: "white",
          weight: 3,
          fillColor: "#336df4",
          fillOpacity: 1,
        }).addTo(map);
        if (!trip) focus([xy]);
      } else me.setLatLng(xy);
      if (trip) {
        observe(c);
        if (!map.getBounds().contains(xy))
          focus([xy, point(place(trip.index + 1))].filter(Boolean));
      } else say("Position accuracy ±" + Math.round(c.accuracy) + " m");
    },
    (e) => {
      if (watch !== handle) return;
      if (e.code === 1)
        return problem("Location blocked. Allow GPS to track this journey.");
      if (trip) {
        trip.message = "GPS interrupted · waiting for location…";
        guide();
      } else say("Waiting for GPS…");
    },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
  );
  watch = handle;
}
$("gps").onclick = () => {
  if (trip) {
    if (me) focus([me.getLatLng()]);
    return;
  }
  if (watch !== null) stopGPS();
  else locate();
};
function travelUI(on) {
  document.body.classList.toggle("travel", on);
  for (const id of ["pause", "end"]) $(id).hidden = !on;
  for (const id of ["add", "go"]) $(id).hidden = on;
  $("pause").textContent = "Pause";
  $("gps").hidden = false;
  if (on) $("gps").textContent = "Recenter";
  selection = "";
  placing = null;
  stopGPS();
}
$("go").onclick = () => {
  if (!j.legs.length) return;
  trip = { index: 0, count: 0, near: false };
  travelUI(true);
  guide();
  locate();
};
$("pause").onclick = () => {
  if (!trip) return;
  const resume = trip.paused || trip.error;
  trip.paused = !resume;
  trip.error = "";
  trip.message = "";
  trip.count = 0;
  stopGPS();
  $("pause").textContent = resume ? "Pause" : "Resume";
  guide();
  if (resume) locate();
};
$("end").onclick = () => {
  trip = null;
  travelUI(false);
  $("guide").innerHTML = "";
  render();
  fit();
};
window.addEventListener("pagehide", stopGPS);
if (embedded) {
  $("save").textContent = "Save to Page";
  $("exit").hidden = false;
  const send = (type, data) =>
    parent.postMessage(
      { type, data },
      location.origin === "null" ? "*" : location.origin,
    );
  $("exit").onclick = () => {
    if (!dirty || confirm("Discard draft changes?")) send("journey-close");
  };
  window.addEventListener("message", (e) => {
    if (e.source !== parent || e.origin !== location.origin) return;
    if (e.data?.type === "journey-init") {
      if (Journey.valid(e.data.data)) j = e.data.data;
      render();
      fit();
    }
    if (e.data?.type === "journey-error")
      say("Could not save. Keep this window open and check storage.");
  });
  $("save").onclick = () => send("journey-save", j);
  send("journey-ready");
} else {
  try {
    const old = JSON.parse(localStorage.getItem(key));
    if (Journey.valid(old)) j = old;
  } catch {}
  $("save").textContent = "Save";
  $("save").onclick = () => {
    try {
      localStorage.setItem(key, JSON.stringify(j));
      dirty = false;
      say("Saved in this browser.");
    } catch {
      say("Browser storage unavailable.");
    }
  };
}
render();
fit();
