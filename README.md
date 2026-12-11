# Dimensionelle · Mindspace

A standalone, design-first mind-map editor. Open `dist/index.html` directly in a modern browser, or serve `dist` with a static server. There is no installation or build step.

## Visual direction

A quiet dotted canvas, editorial serif headings, restrained sage/clay/lavender/blue branches, compact nodes and contextual editing controls. Wide windows use a bilateral mind map. Narrow windows use a compact rightward tree; the sample starts with three branches folded for readability. No permanent sidebar.

## Editor

- Add children with Tab and siblings with Enter; rename with double-click/double-tap (F2 is also available). The central subtitle edits separately with double-click/double-tap.
- Navigate visible nodes with arrow keys. Cmd/Ctrl + period collapses or expands a branch.
- The layout is automatic. Drop onto the centre of a sibling to swap branches, or at the top/bottom edge to insert before/after. Drop into another parent to reparent. Empty-space drops snap back; arbitrary node coordinates are not retained. Cycles are rejected. The contextual menu also provides a parent chooser.
- Drag empty canvas or Space + drag to pan; trackpad scroll pans; Cmd/Ctrl + wheel zooms. The bottom dock provides zoom and fit controls.
- Undo/redo use Cmd/Ctrl + Z and Cmd/Ctrl + Shift + Z.
- Find nodes with Cmd/Ctrl + K. Open `?` for shortcuts and workspace import/export.

## Independent storage mappings

The conceptual tree uses `parent`. Each node separately owns `mapping.mode`, `mapping.database` and `mapping.location`. Reparenting preserves mapping choices.

- Nested pages belong to their nearest ancestor page/database item, or the workspace root when explicitly selected.
- Database parent/child items live in a selected database. A nearest ancestor entry in the same database proposes a Parent relation.
- Related database entries propose a relation to a database parent, or a page link when the parent is a page.
- Page sections become headings in the nearest content container. Consecutive sections flatten into the containing page. A root section receives a proposed landing-page container.

Node subtitles, bullet points, text notes and checklist completion are also included in the exported conversion plan. The mapping popover applies to one node by default. “Apply to whole branch” explicitly replaces descendant mappings. The preview shows the resulting storage structure plus an independent node-by-node comparison. Export plan downloads JSON; it does not execute the conversion.

## Persistence and boundaries

Edits are saved in browser localStorage, separately for each browser and origin. Workspace JSON export/import provides portability. There is no account, server database, collaboration, Notion authentication, live synchronization or Notion write path. Database names and schema changes are proposed destinations for a future integration.

## Verification

Run `node tests/model.test.cjs` from this directory. The checks cover mixed mappings, database parent relations, section containment, alternate root representations, import validation, cycle prevention, reparenting and undo. The editor was also exercised in-browser for creation, renaming, undo, mapping changes, conversion previews, collapse and drag reparenting.

## Multiple maps, formatting and lists

Use **All maps** for the library, and **+ New map** to create a blank map or another Dimensionelle sample. Maps can be renamed and duplicated; imports create a new map. Existing v1 browser data is migrated into the library without overwriting it. Maps remain local to each browser/origin.

**Style** offers curved, straight or elbow branches; solid, dashed or dotted lines; 1–6px thickness; four font families; and 14–20px node text. Changes can target the map, selected node, or entire branch. Font and line choices are undoable and saved separately for each map.

**Lists & notes** adds paragraphs, bullets or checklists inside nodes. Checklists can be ticked directly on the map. Double-click node notes to reopen them. The layout sizes nodes and their branch spacing automatically.

Drag reordering previews the actual layout while the pointer is held: surrounding branches animate into their proposed positions and a translucent placeholder marks the dragged branch's slot. Hover previews do not save or add undo steps. Dropping commits one change; Escape, pointer cancellation or loss of focus restores the pre-drag order. Drop targets use stable initial positions so animation cannot make siblings oscillate under the pointer. Reduced-motion preferences disable movement animation while retaining live placement.

## Direct icon toolbars and layout choices

The fixed two-row toolbar replaces the floating node menus and style/mapping dropdowns. Icon buttons choose layouts (two-sided mind map, rightward tree, organisation chart, vertical outline), line shapes/patterns/thickness, fonts/sizes/weight, editing scope and storage representation. Database destinations use direct chips; page containment uses direct icons. Tooltips name each icon.

Bullet lists, checklists and paragraphs edit directly inside the node, using inline save/cancel icons or Cmd/Ctrl+Enter / Escape. New map creates a blank map immediately with its title ready to type. The conversion preview is a dedicated full-page view. Layout choices persist separately for each map and do not change conceptual parents or storage choices.
