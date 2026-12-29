// Draw the bundled OpenMapTiles extract beneath any available online street tiles.
async function installAtlas(map) {
  const pane = map.createPane("atlas");
  pane.style.cssText = "z-index:150;pointer-events:none";
  const canvas = document.createElement("canvas");
  pane.append(canvas);
  const credit =
    '<a target="_blank" href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://openmaptiles.org/">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>';
  map.attributionControl.setPrefix(false);
  map.attributionControl.addAttribution(credit);
  const blob = new Blob([
    Uint8Array.from(atob(regionData), (x) => x.charCodeAt(0)),
  ]);
  const raw = await new Response(
    blob.stream().pipeThrough(new DecompressionStream("gzip")),
  ).json();
  const tiles = Object.entries(raw)
    .map(([key, t]) => {
      const [level, x, y] = key.split("/").map(Number);
      const paths = {};
      for (const k in t) if (k !== "labels") paths[k] = new Path2D(t[k]);
      return { level, x, y, paths, labels: t.labels || [] };
    })
    .sort((a, b) => a.level - b.level);
  const paints = [
    ["landuse", "#e1e3e8"],
    ["landcover", "#cfe5d2"],
    ["park", "#c9e5cd"],
    ["water", "#acd8ed"],
    ["waterway", "#98cbe2", 1.8],
    ["rail", "#bbc0cc", 1],
    ["minor", "#fff", 1.3],
    ["tertiary", "#fff", 2],
    ["secondary", "#fff", 2.2],
    ["primary", "#fff", 3.6],
    ["trunk", "#fff", 4.4],
    ["motorway", "#fff", 5.8],
    ["primary", "#d5ccbb", 1.4],
    ["trunk", "#eac58b", 2.5],
    ["motorway", "#f2af88", 3],
  ];
  function paint() {
    const size = map.getSize(),
      z = map.getZoom(),
      origin = map.getPixelBounds().min;
    const ratio = Math.min(devicePixelRatio || 1, 2),
      ctx = canvas.getContext("2d");
    L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]));
    canvas.width = size.x * ratio;
    canvas.height = size.y * ratio;
    canvas.style.width = size.x + "px";
    canvas.style.height = size.y + "px";
    ctx.scale(ratio, ratio);
    ctx.lineJoin = ctx.lineCap = "round";
    const labels = [];
    for (const { level, x, y, paths, labels: points } of tiles) {
      if (level === 12 && z < 11) continue;
      const width = 256 * 2 ** (z - level),
        left = x * width - origin.x,
        top = y * width - origin.y;
      if (left > size.x || top > size.y || left + width < 0 || top + width < 0)
        continue;
      const scale = width / 4096;
      ctx.save();
      ctx.translate(left, top);
      ctx.beginPath();
      ctx.rect(0, 0, width + 0.5, width + 0.5);
      ctx.clip();
      ctx.fillStyle = "#f0f0f2";
      ctx.fillRect(0, 0, width + 1, width + 1);
      ctx.scale(scale, scale);
      for (const [key, color, weight] of paints) {
        const path = paths[key];
        if (!path) continue;
        if (weight) {
          ctx.strokeStyle = color;
          ctx.lineWidth =
            (weight / scale) * Math.min(1.7, Math.max(0.55, (z - 6) / 4));
          ctx.stroke(path);
        } else {
          ctx.fillStyle = color;
          ctx.fill(path);
        }
      }
      ctx.restore();
      for (const [a, b, type, name, rank] of points) {
        if (
          (z < 10 && !["city", "town"].includes(type)) ||
          (z < 12 && type === "hamlet")
        )
          continue;
        const X = left + a * scale,
          Y = top + b * scale;
        if (X < 0 || X > size.x || Y < 0 || Y > size.y) continue;
        labels.push({
          X,
          Y,
          name,
          priority: { city: 0, town: 1, suburb: 2, village: 3 }[type] ?? 4,
          rank,
        });
      }
    }
    const used = [];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const { X, Y, name, priority } of labels.sort(
      (a, b) => a.priority - b.priority || a.rank - b.rank,
    )) {
      const font = [16, 12, 12, 11, 10][priority];
      ctx.font =
        (priority < 2 ? "600 " : "400 ") + font + "px Arial,sans-serif";
      const w = ctx.measureText(name).width / 2;
      if (
        used.some(
          (o) =>
            Math.abs(o.y - Y) < font + 12 && Math.abs(o.x - X) < w + o.w + 20,
        )
      )
        continue;
      used.push({ x: X, y: Y, w });
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#ffffffed";
      ctx.strokeText(name, X, Y);
      ctx.fillStyle = priority === 0 ? "#384057" : "#646b7b";
      ctx.fillText(name, X, Y);
    }
  }
  map.on("moveend resize zoomend", paint);
  paint();
}
