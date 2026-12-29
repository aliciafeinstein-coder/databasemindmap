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
const colors = {
  Walk: "#55685b",
  Tram: "#196e69",
  Coach: "#6253ae",
  Bus: "#ad582b",
  Taxi: "#8a477b",
  Train: "#286492",
  Cycle: "#467029",
  Car: "#425272",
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
const map = L.map("map", { zoomControl: false, worldCopyJump: true }).setView(
  [53.18, -1.34],
  9,
);
L.control.zoom({ position: "topright" }).addTo(map);
let loaded = false;
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
})
  .on("tileload", () => {
    loaded = true;
    $("legend").textContent =
      "Straight connections · approximate pins · manual timings";
  })
  .on("tileerror", () => {
    if (!loaded)
      $("legend").textContent =
        "Basemap unavailable · straight connections only";
  })
  .addTo(map);
const layer = L.layerGroup().addTo(map);
const place = (i) => j.places[j.visits[i].place],
  point = (p) => (p.lat == null ? null : [p.lat, p.lng]);
const say = (s) => ($("status").textContent = s);
const focus = (pts) => {
  if (pts.length)
    map.fitBounds(pts, { padding: [36, 36], maxZoom: 16, animate: false });
};
const fit = () =>
  focus(j.visits.map((_, i) => point(place(i))).filter(Boolean));
$("fitList").onclick = $("fit").onclick = fit;
new ResizeObserver(() => {
  map.invalidateSize();
  if (!me) fit();
}).observe($("map"));
function draw() {
  layer.clearLayers();
  const groups = new Map();
  j.visits.forEach((v, i) => {
    const a = point(place(i));
    if (!a) return;
    const ids = groups.get(v.place) || [];
    ids.push(i);
    groups.set(v.place, ids);
  });
  // One hit area per geographical pair, with a chooser for there-and-back legs.
  const pairs = new Map();
  j.legs.forEach((l, i) => {
    const a = point(place(i)),
      b = point(place(i + 1));
    if (!a || !b) return;
    const k = [a.join(), b.join()].sort().join("|");
    const ids = pairs.get(k) || [];
    ids.push(i);
    pairs.set(k, ids);
  });
  for (const ids of pairs.values()) {
    const i = ids.find((k) => selection === "l" + k) ?? ids[0],
      l = j.legs[i];
    const pts = [point(place(i)), point(place(i + 1))];
    L.polyline(pts, {
      weight: selection === "l" + i ? 10 : 5,
      color: colors[l.mode] || "#326556",
      dashArray: l.mode === "Walk" ? "4 9" : null,
    }).addTo(layer);
    L.polyline(pts, { weight: 20, opacity: 0, bubblingMouseEvents: false })
      .addTo(layer)
      .on("click", () => choose(ids, "l"));
  }
  for (const ids of groups.values()) {
    const p = place(ids[0]),
      active = ids.some((i) => selection === "v" + i);
    L.marker(point(p), {
      title: p.name,
      icon: L.divIcon({
        className: "",
        iconSize: [28, 28],
        html:
          '<div class="pin ' +
          (active ? "selectedPin" : "") +
          '">' +
          ids.map((i) => i + 1).join("·") +
          "</div>",
      }),
    })
      .addTo(layer)
      .on("click", () => choose(ids, "v"));
  }
}
function render() {
  $("title").value = j.name;
  $("undo").disabled = !past.length;
  const rows = Journey.schedule(j),
    issues = rows.filter((r) => r.margin < 0 || r.late).length;
  $("overview").innerHTML =
    '<div class="meta"><button class="mini" id="start">Start ' +
    clock(j.start) +
    "</button><span>" +
    j.visits.length +
    " stops" +
    (issues
      ? " · " + issues + " conflicts"
      : rows.length
        ? " · Ends " + clock(rows.at(-1).ready)
        : "") +
    "</span></div>";
  const latest = Journey.latestStart(j);
  $("start").onclick = () =>
    edit(
      "Start time",
      field("start", "Leave at", j.start, "time", true) +
        '<p class="hint">' +
        (latest == null
          ? "No feasible same-day suggestion. Check fixed times and durations."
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
          !point(p) ? "Set pin" : "",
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
          (i + 1) +
          "</b><span>" +
          esc(p.name) +
          '<span class="sub">' +
          esc(sub) +
          "</span></span><time>" +
          clock(r.arrival) +
          "</time></button>";
        if (!l) return s;
        const detail = [
          l.minutes + " min",
          l.delay ? "+" + l.delay + " delay" : "",
          l.fixed != null ? "Fixed" : "",
          l.fixed != null
            ? r.gap < 0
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
          '"><span>' +
          esc(l.mode) +
          (l.service ? " · " + esc(l.service) : "") +
          '<span class="sub">' +
          detail +
          "</span></span><time>" +
          clock(r.depart) +
          " → " +
          clock(r.end) +
          "</time></button>"
        );
      })
      .join("") ||
    '<p class="hint">Tap the map to place your first stop, or choose Add stop to enter coordinates.</p>';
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
    if (!Journey.valid(j)) throw Error("Check the values and coordinates.");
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
    "<h2>" + esc(title) + "</h2>" + html + '<div class="options"></div>';
  for (const [name, fn] of Object.entries(actions)) {
    const b = document.createElement("button");
    b.textContent = name;
    b.type = "button";
    b.className = "mini";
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
}
$("cancel").onclick = () => $("editor").close();
function choose(ids, k) {
  if (ids.length === 1) return openItem(k + ids[0]);
  const opts = {};
  for (const i of ids)
    opts[
      i +
        1 +
        " · " +
        place(i).name +
        (k === "l" ? " → " + place(i + 1).name : "")
    ] = () => openItem(k + i);
  edit(k === "l" ? "Choose direction" : "Choose visit", "", null, opts);
}
function openItem(id) {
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
        field("service", "Operator, line or service", l.service) +
        pair(
          field("minutes", "Duration (min)", l.minutes, "number"),
          field("delay", "Extra delay (min)", l.delay, "number"),
        ) +
        pair(
          field("fixed", "Fixed departure", l.fixed, "time"),
          field("buffer", "Min. transfer (min)", l.buffer, "number"),
        ) +
        '<p class="hint">Leave departure blank for flexible timing. Delay adds to travel time. All times are manually supplied.</p>' +
        field("ticket", "Booking note (stored locally)", l.ticket),
      (o) => change(() => Object.assign(l, o)),
      { "Insert stop": () => add(i + 1) },
    );
  } else {
    const v = j.visits[i],
      p = place(i);
    if (point(p))
      map.setView(point(p), Math.max(14, map.getZoom()), { animate: false });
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
    edit(
      "Stop " + (i + 1),
      field("name", "Place name · shared by all visits", p.name, "text", true) +
        field("activity", "Activity for this visit", v.activity) +
        pair(
          field("at", "Fixed start", v.at, "time"),
          field("stay", "Stay (min)", v.stay, "number"),
        ) +
        coords(p) +
        '<p class="hint">Changing the pin updates every visit here. Times use the same local day.</p>',
      (o) =>
        change(() => {
          Object.assign(p, position(o));
          Object.assign(v, { activity: o.activity, at: o.at, stay: o.stay });
        }),
      actions,
    );
  }
}
function coords(p) {
  return pair(
    field("lat", "Latitude", p.lat),
    field("lng", "Longitude", p.lng),
  );
}
function position(o) {
  if (!o.name || !o.lat !== !o.lng)
    throw Error("Enter a name and either both coordinates or neither.");
  return {
    name: o.name,
    lat: o.lat ? Number(o.lat) : null,
    lng: o.lng ? Number(o.lng) : null,
  };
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
      "Rebuild changed connections as 10-minute walks? Review the new legs afterwards.",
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
  const p = {
    lat: +e.latlng.lat.toFixed(6),
    lng: +e.latlng.wrap().lng.toFixed(6),
  };
  if (placing !== null) {
    const t = place(placing);
    change(() => Object.assign(t, p));
  } else add(j.visits.length, p);
});
function add(index, p = { lat: null, lng: null }) {
  const options = {};
  j.places.forEach(
    (x, k) => (options["Reuse " + (k + 1) + " · " + x.name] = () => insert(k)),
  );
  function insert(k, newPlace) {
    const vs = j.visits.slice();
    vs.splice(index, 0, Journey.visit(k));
    return reorder(vs, newPlace);
  }
  edit(
    "Add stop",
    field("name", "New place name", "", "text", true) +
      coords(p) +
      '<p class="hint">Tap the map to prefill coordinates or reuse a place below. New connections start as 10-minute walks.</p>',
    (o) => {
      try {
        const ok = insert(j.places.length, position(o));
        if (ok) fit();
        return ok;
      } catch (e) {
        alert(e.message);
        return false;
      }
    },
    options,
  );
}
$("add").onclick = () => add(j.visits.length);
function stopGPS() {
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  watch = null;
  me?.remove();
  me = null;
  $("gps").textContent = "Locate me";
  say("");
}
$("gps").onclick = () => {
  if (watch !== null) return stopGPS();
  if (!navigator.geolocation)
    return say("Location unavailable. Use HTTPS and allow location access.");
  $("gps").textContent = "Stop location";
  say("Waiting for location…");
  watch = navigator.geolocation.watchPosition(
    ({ coords: c }) => {
      const xy = [c.latitude, c.longitude];
      if (!me) {
        me = L.circleMarker(xy, {
          radius: 8,
          color: "white",
          weight: 3,
          fillColor: "#286ce0",
          fillOpacity: 1,
        }).addTo(map);
        map.panTo(xy);
      } else me.setLatLng(xy);
      say(
        "Position accuracy ±" + Math.round(c.accuracy) + " m · location only",
      );
    },
    () => {
      stopGPS();
      say("Could not locate you. Check permission and HTTPS.");
    },
    { enableHighAccuracy: true, timeout: 20000 },
  );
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
  $("save").textContent = "Save locally";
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
