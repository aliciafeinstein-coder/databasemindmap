# Drag, Drop Preview & Page Text Line Invariants

> **MANDATORY READING FOR FUTURE AI SESSIONS:**
> Before editing any drag-and-drop, hit-testing, drop-slot preview, height measurement, Page text block, or card text-line interaction code in `public/js/interactions.js`, `public/js/model.js`, `public/js/render.js`, or `public/css/main.css`, verify that every invariant below remains intact.

---

## 1. Preview === Dropped Output (<= 2px Parity Across All Workspaces)

A dragged item's live drop-slot preview MUST match its exact dropped position, width, height, wrapping, and visual appearance across **Page**, **Freeform Canvas**, **Sections**, **Columns**, and **Mind Map** — with **zero snap, jolt, or morph on drop**.

### Non-Negotiable Rules
1. **Never scope box-model / layout CSS under `#nodes`.**
   - `#ff-measure-probe`, `.drag-ghost`, and `#freeform-drop-slot` are mounted outside `#nodes` (directly under `document.body` or `#stage`).
   - All node sizing, padding, typography, `min-height`, and `is-page-block` layout rules MUST target `.node...` directly (never `#nodes .node...`) so `#nodes`, `#ff-measure-probe`, `.drag-ghost`, and `#freeform-drop-slot` compute identical heights and text wrapping.
2. **Never use stale `measuredHeights[id]` as a `minHeight` floor in `syncPreviewMeasuredHeights()`.**
   - Both `syncPreviewMeasuredHeights()` (`interactions.js`) and `syncMeasuredDOMLayout()` (`render.js`) MUST use the exact same floor: `target.style?.customHeight ? target.style.customHeight : 0` (`'0px'` when no custom height is set).
   - Using `nodeSize(target).height` as `minHeight` traps wrapped items at their narrow-column height when dragged back to full width, causing a height jump on drop.
   - Always clear stale `measuredHeights[id]` whenever a dragged node's projected width changes.
3. **Single source of truth for Page/Grid band spacing (`pageBandStepGap`).**
   - `measureFreeformItem()` (`model.js`) and `getGridBaseBands()` (`interactions.js`) MUST BOTH call `pageBandStepGap(itemA, itemB, baseGap)` for band and column vertical spacing and track `lastGap` for bottom coordinates.
   - Never hardcode `y += h + gap` in `getGridBaseBands()` when `measureFreeformItem()` uses tighter text-line gaps (`4px` / `10px` / `16px`). Any mismatch causes progressive vertical drift down the page.
4. **Live in-slot preview inside `#freeform-drop-slot` (never an empty dashed box alone).**
   - `syncFreeformDropSlot()` MUST populate `.ff-slot-preview-inner` with the real `cardMarkup(...)` of the dragged node sized to the projected slot dimensions (`sp.width × sp.height`), stripped of `data-id` and interactive handles.
   - For direct Page text lines (`isPageTextBlock(dragNode)`), add `.is-page-block-slot` on `#freeform-drop-slot`: frameless (no dashed border/card box), showing the actual seated text line at `opacity: 0.54` — matching `.card-projection .preview-slot` inside cards.
   - For Cards, Media, and Containers, render `.ff-slot-preview-inner` inside the subtle dashed footprint at `opacity: 0.56` so the exact dropped size and text wrap are visible before release.

---

## 2. Exact Card-Text-Line Pickup Parity for Direct Page Text (`is-page-block`)

Direct Page text lines (`pageBlock: true`, `.node.is-page-block`) MUST feel **100% identical** to typed text lines inside cards (`.card-inner-block` / `.pickup-surface`) — **minus only the outer card drill-through layer**.

### Non-Negotiable Rules
1. **Hover & Sifting Lift:**
   - Resting/hover cursor is `grab` (switches to `text` ONLY on `:focus` or `body.sweeping-text`, and `grabbing` on `body.block-held`).
   - Lift on `[data-pickup-depth]`: `translate: 0 -1px !important`, `transition: translate 180ms var(--ease) !important`, `transition-delay: 65ms !important`.
   - Soft veil `::after`: `inset: -2px -4px; border-radius: 6px; background: rgba(64, 75, 98, .035); box-shadow: 0 3px 8px rgba(23, 30, 54, .07); transition: opacity 155ms ease-out;` with `transition-delay: 65ms` on pickup depth.
2. **Press & 170ms Hold:**
   - `[data-card-pressed]`: `translate: 0 0;`, subtle pressed shadow (`rgba(60, 73, 101, .045)` / `0 1px 3px rgba(22, 32, 54, .13)`).
   - `[data-card-held]`: held halo (`rgba(105, 120, 152, .125)` / `0 5px 13px rgba(22, 32, 54, .15)`) + `body.block-held` (`cursor: grabbing`).
3. **Lateral Text Sweep vs. Vertical/Hold Drag:**
   - `armNestedPickup()` MUST pass `textHost` (`.node-title`) into `armWholeCard()` for `is-page-block` nodes so horizontal drag across typed characters invokes `textSweepStart` / `beginSweep` / `extendSweep` (native text selection), while vertical drag, flick, or 170ms hold lifts the line.
4. **In-Place Click-to-Type (No DOM Rebuild):**
   - Clicking a direct Page text line without dragging MUST call `activateCardText(host)` + `placeCaretAtPoint(host, startX, startY)` in place (NO full `render()` tear-down).
5. **Floating Drag Ghost:**
   - Selector MUST be `.drag-ghost .node.is-page-block` (descendant, NOT `.drag-ghost.is-page-block`).
   - `cloneCardForGhost()` MUST NOT add `.selected` onto `.is-page-block` clones.
   - `updateGhostTransform()` uses crisp `scale(1.012)` with `0deg` tilt for single `is-page-block` drags (matching `pickupTransform` for card text lines).

---

## 3. Mandatory Verification Before Finishing Drag / Layout Changes

1. Run `npm test` — Suite 26 enforces `pageBandStepGap` parity, unscoped `.node.is-page-block` CSS, descendant `.drag-ghost .node.is-page-block`, and wrapped-to-full-width height stability.
2. In Playwright (`1440×900`), verify mid-drag vs. dropped coordinates:
   - `|previewY - droppedY| <= 2`
   - `|previewH - droppedH| <= 2`
   - `|previewW - droppedW| <= 2`
   for both Page-line reordering AND moving a wrapped line from a narrow Section Column back to full Page width.
