# Dimensionelle · Mindspace

A standalone, design-first mind-map editor. Open `dist/index.html` directly in a modern browser, or serve `dist` with a static server. There is no installation or build step.

## Visual direction

A quiet dotted canvas, editorial serif headings, restrained sage/clay/lavender/blue branches, compact nodes and contextual editing controls. Wide windows use a bilateral mind map. Narrow windows use a compact rightward tree; the sample starts with three branches folded for readability. No permanent sidebar.

## Editor

- Enter starts body text or splits a paragraph. Press Enter again on the untouched new line to create a child. Tab adds a sibling. Cmd/Ctrl+Right indents and Cmd/Ctrl+Left outdents. Shift+Enter inserts a soft break.
- Drag the outer padding to move a card. A title moves its own block when the card has other content. On a title-only card it moves the card.
- Pause over nested content to move through the outer group, each subgroup and then the individual block. Drag a container header or its padding to move that group directly. The highlight follows the current target. The target lifts slightly.
- Move up and down an open bullet list to browse neighbouring rows. Cross a gap quickly to stay at the same level. Pause in a gap to return to the list. Drag the dot for a single row or a gap between rows for the list.
- Press to pin the highlighted target. Pull up or down to move it. For a sideways move, settle briefly before pressing or hold until the cursor closes. Dragging between cards is one undoable step. Starting near a margin and pulling vertically keeps the normal order. Steer out towards a side to make a column.
- Click text to place the caret. Once editing, use ordinary text selection. Option/Alt + drag moves the block while editing. You can also select directly by moving onto the letters and immediately tracing along the line. Arrival direction and speed affect how much evidence is needed. Once selection starts it can continue across wrapped lines. Once a block is moving it stays grabbed until release or cancellation.
- While dragging a block or a drawer item, pause over nested containers to move the preview deeper. The top and bottom edges let you place it outside a group. Within a horizontal group, move left or right to choose the position.
- Drag an element from the drawer inside an existing column to stack it. The top and bottom edges of the row still allow full-width placement.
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

Run `npm run lint` and `npm run build` in the source directory. These copy the editor to `dist` and run the model and interaction suites. Pointer traces, layout rectangles and timers are simulated. These checks cover target identity, editing, movement through nested groups, projection and commit, cross-card moves, cancellation, zoom, reduced motion and undo. They cannot establish subjective timing preferences.

For a manual check, open the Visual codes card and try these gestures at normal and enlarged zoom.

1. Let one bullet highlight. Move quickly up and down across two gaps. The highlighted row should change without a flash of the whole list. Stop in a gap to pick up the list.
2. Press on a word and pull vertically. Repeat by arriving and immediately sweeping along its letters. Change direction mid-gesture in both cases. Only the second gesture should show selected characters.
3. Drag from near the first letter of a paragraph vertically past a neighbour. Then steer towards the side of the neighbour. Check the change from vertical insertion to columns.
4. Drag back to the starting place and release. Repeat a move between cards, undo it, and check that both cards recover their original contents.

## Multiple maps, formatting and lists

Use **All maps** for the library, and **+ New map** to create a blank map or another Dimensionelle sample. Maps can be renamed and duplicated; imports create a new map. Existing v1 browser data is migrated into the library without overwriting it. Maps remain local to each browser/origin.

**Style** offers curved, straight or elbow branches; solid, dashed or dotted lines; 1–6px thickness; four font families; and 14–20px node text. Changes can target the map, selected node, or entire branch. Font and line choices are undoable and saved separately for each map.

**Lists & notes** adds paragraphs, bullets or checklists inside nodes. Checklists can be ticked directly on the map. Double-click node notes to reopen them. The layout sizes nodes and their branch spacing automatically.

Drag reordering previews the actual layout while the pointer is held: surrounding branches animate into their proposed positions and a translucent placeholder marks the dragged branch's slot. Hover previews do not save or add undo steps. Dropping commits one change; Escape, pointer cancellation or loss of focus restores the pre-drag order. Drop targets use stable initial positions so animation cannot make siblings oscillate under the pointer. Reduced-motion preferences disable movement animation while retaining live placement.

## Direct icon toolbars and layout choices

The fixed two-row toolbar replaces the floating node menus and style/mapping dropdowns. Icon buttons choose layouts (two-sided mind map, rightward tree, organisation chart, vertical outline), line shapes/patterns/thickness, fonts/sizes/weight, editing scope and storage representation. Database destinations use direct chips; page containment uses direct icons. Tooltips name each icon.

Bullet lists, checklists and paragraphs edit directly inside the node, using inline save/cancel icons. New map creates a blank map immediately with its title ready to type. The conversion preview is a dedicated full-page view. Layout choices persist separately for each map and do not change conceptual parents or storage choices.

## Research

Open research/Mindspace-Motion.html separately for the self-contained drag study. The main editor uses version M with full-width rows and the shared hover lift.
