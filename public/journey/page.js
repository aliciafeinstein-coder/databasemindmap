// Page nodes own plans. Only validated snapshots cross the planner boundary.
function journeySummary(plan) {
  if (!Journey.valid(plan)) return "";
  const fixed = plan.legs.filter((l) => l.fixed != null).length;
  const issues = Journey.schedule(plan).filter(
    (r) => r.margin < 0 || r.late,
  ).length;
  const path = plan.visits
    .slice(0, 5)
    .map((v) => plan.places[v.place].name)
    .join(" → ");
  return `<button type="button" class="journey-open" style="display:block;text-align:left;width:100%;padding:14px;border:0;border-radius:12px;color:#5035c2;background:#f2efff;cursor:pointer;white-space:normal;overflow-wrap:anywhere;font:14px/1.5 system-ui">
    <strong>Open planner ↗</strong> · ${plan.visits.length} stops · ${fixed} fixed departures
    ${issues ? '<b style="color:#ab452b"> · ' + issues + " conflicts</b>" : ""}
    <br>${escapeHTML(path)}${plan.visits.length > 5 ? " …" : ""}</button>`;
}
function openJourneyPage(existing = null, ref = null, line = null) {
  if (document.getElementById("journey-dialog")) return;
  const mapId = library.activeId;
  const dialog = document.createElement("dialog");
  dialog.id = "journey-dialog";
  dialog.style.cssText =
    "width:100vw;height:100dvh;max-width:100%;max-height:100%;padding:0;border:none;margin:0;overflow:hidden";
  const frame = document.createElement("iframe");
  frame.title = "Journey planner";
  frame.style.cssText = "display:block;width:100%;height:100%;border:0";
  frame.src = "journey/index.html";
  const close = () => {
    window.removeEventListener("message", receive);
    dialog.close();
    dialog.remove();
  };
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (confirm("Close the planner and discard unsaved edits?")) close();
  };
  function receive(e) {
    if (e.source !== frame.contentWindow || e.origin !== location.origin)
      return;
    const post = (type, data) =>
      frame.contentWindow.postMessage(
        { type, data },
        location.origin === "null" ? "*" : location.origin,
      );
    const { type, data } = e.data || {};
    if (type === "journey-ready")
      return post("journey-init", existing?.journey);
    if (type === "journey-close") return close();
    if (
      type !== "journey-save" ||
      !Journey.valid(data) ||
      library.activeId !== mapId
    )
      return;
    const card = normalizeNode({
      id: uid(),
      parent: PAGE_ROOT_ID,
      gridSpan: "full",
      title: data.name,
      journey: data,
    });
    if (existing || ref) {
      const current = node((existing || ref).id);
      if (!current || !isPageMode()) return post("journey-error");
      pushHistory();
      if (existing) {
        if (current.title === current.journey.name) {
          current.title = data.name;
          delete current.titleHtml;
        }
        current.journey = data;
      } else {
        if (line) {
          current.title = line.remainingText || "";
          delete current.titleHtml;
          if (line.remainingHtml) current.titleHtml = line.remainingHtml;
        }
        card.parent = current.parent;
        nodes.splice(nodes.indexOf(current) + 1, 0, card);
        existing = card;
      }
      editingNodeId = null;
      measuredHeights = {};
      layout();
      persist();
      render();
      ensureVisible(existing.id);
    } else {
      const page = makeBlankPageMap(data.name);
      page.nodes[1].title = data.name;
      card.title = "Journey";
      page.nodes.splice(2, 0, card);
      page.nodes[3].title = "Tickets & notes";
      page.nodes[3].style.fontWeight = 600;
      createWorkspaceAndOpen(page);
      existing = node(card.id);
    }
    try {
      localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(library));
    } catch {
      return post("journey-error");
    }
    close();
  }
  window.addEventListener("message", receive);
  dialog.append(frame);
  document.body.append(dialog);
  dialog.showModal();
}
for (const id of ["btn-home-journey", "btn-pop-journey"]) {
  document
    .getElementById(id)
    ?.addEventListener("click", () => openJourneyPage());
}
for (const type of ["pointerdown", "mousedown", "click"]) {
  window.addEventListener(
    type,
    (e) => {
      const opener = e.target.closest?.("#nodes .journey-open");
      if (!opener) return;
      e.stopImmediatePropagation();
      if (type === "click")
        openJourneyPage(node(opener.closest(".node").dataset.id));
    },
    true,
  );
}
