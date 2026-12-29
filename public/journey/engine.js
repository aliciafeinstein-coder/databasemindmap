// One day, local clock minutes. Separate shared places from ordered visits.
const Journey = (() => {
  const leg = (
    mode = "Walk",
    minutes = 0,
    service = "",
    fixed = null,
    buffer = 0,
  ) => ({ mode, minutes, service, fixed, buffer, delay: 0, ticket: "" });
  const visit = (place) => ({ place, activity: "", at: null, stay: 0 });
  function sample() {
    const places = [
      ["Home", null, null],
      ["Compton Acres", 52.926, -1.157],
      ["Phoenix Park", 52.991, -1.212],
      ["Meadowhall Interchange", 53.4167, -1.414],
      ["Castle Square", 53.3836, -1.466],
      ["Thornbury Hospital", 53.374, -1.518],
    ].map(([name, lat, lng]) => ({ name, lat, lng }));
    const visits = [0, 1, 2, 3, 4, 5, 3, 2, 1, 0].map(visit);
    Object.assign(visits[5], { activity: "X-ray", at: 900, stay: 30 });
    return {
      name: "Sheffield",
      places,
      visits,
      start: 650,
      legs: [
        leg("Walk", 10),
        leg("Tram", 50, "NET"),
        { ...leg("Coach", 50, "FlixBus", 745, 15), bookedEnd: 795 },
        leg("Tram", 25, "Yellow", null, 10),
        leg("Bus", 30, "120 + walk", null, 5),
        leg("Taxi", 30, "Uber"),
        { ...leg("Coach", 50, "FlixBus", 985, 15), bookedEnd: 1035 },
        leg("Tram", 45, "NET", null, 10),
        leg("Walk", 10),
      ],
    };
  }
  function schedule(j) {
    let arrival = j.start,
      broken = false,
      unknown = false;
    return j.visits.map((v, i) => {
      const l = j.legs[i],
        late = v.at == null ? 0 : Math.max(0, arrival - v.at);
      const ready = Math.max(arrival, v.at ?? 0) + v.stay;
      const depart = l?.fixed ?? ready + (l?.buffer || 0);
      const gap = depart - ready,
        margin = gap - (l?.buffer || 0);
      const end = l ? depart + l.minutes + l.delay : ready;
      const row = {
        arrival,
        ready,
        depart,
        gap,
        margin,
        end,
        late,
        broken,
        unknown,
      };
      unknown = Boolean(
        l && (!l.minutes || (unknown && v.at == null && l.fixed == null)),
      );
      broken ||= late > 0 || gap < 0;
      arrival = end;
      return row;
    });
  }
  // Keep all unchanged directed edges. Never transfer a booking to new endpoints.
  function restructure(j, visits) {
    const used = new Set();
    const legs = visits.slice(1).map((to, i) => {
      const k = j.visits.indexOf(visits[i]);
      if (k < 0 || j.visits[k + 1] !== to) return leg();
      used.add(k);
      return j.legs[k];
    });
    const removed = j.legs.filter((_, i) => !used.has(i));
    if (removed.some((l) => l.fixed != null || l.ticket))
      throw Error(
        "Unlock the departure and remove any ticket reference before changing its endpoints.",
      );
    return { visits, legs, removed };
  }
  // Work backwards, reserving each transfer and stay before the next hard time.
  function latestStart(j) {
    let limit = Infinity;
    for (let i = j.visits.length - 1; i >= 0; i--) {
      const v = j.visits[i],
        l = j.legs[i];
      if (l) {
        limit -= l.minutes + l.delay;
        if (l.fixed != null) {
          if (l.fixed > limit) return null;
          limit = l.fixed;
        }
        limit -= l.buffer;
      }
      limit -= v.stay;
      if (v.at != null) {
        if (v.at > limit) return null;
        limit = v.at;
      }
    }
    return Number.isFinite(limit) && limit >= 0 ? limit : null;
  }
  function valid(j) {
    const n = (a, m = 1440) => Number.isInteger(a) && a >= 0 && a < m;
    const str = (s) => typeof s === "string" && s.length <= 500;
    return (
      j &&
      str(j.name) &&
      n(j.start) &&
      Array.isArray(j.places) &&
      j.places.every(
        (p) =>
          p &&
          str(p.name) &&
          ((p.lat === null && p.lng === null) ||
            (Number.isFinite(p.lat) &&
              Number.isFinite(p.lng) &&
              Math.abs(p.lat) <= 85 &&
              Math.abs(p.lng) <= 180)),
      ) &&
      Array.isArray(j.visits) &&
      j.visits.length <= 300 &&
      j.visits.every(
        (v) =>
          v &&
          n(v.place, j.places.length) &&
          str(v.activity) &&
          n(v.stay) &&
          (v.at === null || n(v.at)),
      ) &&
      Array.isArray(j.legs) &&
      j.legs.length === Math.max(0, j.visits.length - 1) &&
      j.legs.every(
        (l) =>
          l &&
          str(l.mode) &&
          str(l.service) &&
          str(l.ticket) &&
          n(l.minutes, 1000000) &&
          (l.bookedEnd == null || n(l.bookedEnd)) &&
          n(l.buffer) &&
          n(l.delay) &&
          (l.fixed === null || n(l.fixed)),
      )
    );
  }
  return { sample, leg, visit, schedule, restructure, valid, latestStart };
})();
if (typeof module !== "undefined") module.exports = Journey;
