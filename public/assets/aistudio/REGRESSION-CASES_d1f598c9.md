# Selection regression catalogue

These are acceptance cases from the conversation, not verified fixes. Previous claimed passes used reconstructed glyph/text-layer fixtures, often not live PDF.js in Safari; user reported failures despite those tests. Use the real local textbook with actual pointer gestures and compare visual selection + extracted text. Do not commit the book, its screenshots, or extracted textbook text. The user can create local annotations; keep private corpus manifest in local/private. Physical PDF page numbers below are 1-based when previously identified; verify against actual edition and not printed labels.

| ID | Case and expected behaviour |
|---|---|
| R01 | Becker p27 chapter opening, oversized T: start on the cap, first word, adjacent first/second line, or margin at the same vertical position. Selection starts at intended character, includes cap only when appropriate, does not select chapter number above. |
| R02 | Becker p27 margin drag horizontally into first line: giant chapter number 1 must not become selected. Use several start points left of text, forward/reverse, zoom changes. |
| R03 | Becker p26 oversized W (acknowledgements): select letter alone; only W highlighted, not text underneath. Full passage selects all final glyphs, no overshoot. |
| R04 | Same p26 passage: copy wrapped prose as one paragraph, join discretionary line-break hyphen in 'numerous'; preserve real compound-word hyphens and actual paragraph break. Verify forward/reverse. |
| R05 | Becker p31 two columns: internal right column precedes left. Drag bottom-left to top-right, and reverse; select left remainder then right beginning in correct order. No deselection of left; avoid skipped glyphs. |
| R06 | Becker p31 figure labels: select one label or word (e.g. mitochondria) without pulling other labels, body or caption. Intentional caption selection remains available. |
| R07 | Front-matter heading 'Building on the Strengths of Previous Editions': drag intro to first bullet midway through line; do not select second numbered section or later material. Reverse drag too. Indentation is not a column. |
| R08 | Same list: green square bullet stored in separate font, recognize marker and associate with item; preserve indentation/order and true list semantics. |
| R09 | Cross-page body selection across six consecutive pages: skip printed page numbers, running headers/footers, figure captions, timeline text and labels. Include body prose and legitimate paragraph boundaries. Independent label/caption selections still work. |
| R10 | Fragmented text and style changes: select full line and individual characters across split runs, bold/italic, ligatures; no omitted letters or visual gaps. For truly missing glyphs use explicitly marked OCR/manual fallback. |
| R11 | Cross-page drag/autoscroll: pages can virtualize; stable start anchor, extend in either direction, no disappearing selected pages. Resize split pane and zoom during/reopen selection. |
| R12 | Saved selection boundaries: adjust start/end including across pages, resize image capture, save updates linked canvas content without moving placement; cancellation restores previous selection. |
| R13 | Highlight visuals: exact end/start geometry, symmetrical padding; fixed text positions, inter-line gap merges without internal stroke, disjoint columns never bridged. Outline hover preserves style and colour. |
| R14 | Overlap/nesting: independent saved IDs, hover raises, wheel cycles overlapping excerpts, chosen ID controls edit/delete, deselection restores normal scrolling. |
| R15 | Folder picker opens actual folders without redundant root; link to multiple folders, selective removal, unsorted drag, reopen exact highlight; inspector changes persist across reload and reanalysis. |
| R16 | Large document import: complete 923-page PDF, progress, chunked range reads, bounded memory, restart persistence, cancellation/resume; truthful error on storage failure. Export/import backup preserves data. |
| R17 | Synthetic missing text/scans, rotated text, cropped pages, tables, nonstandard layouts: compare geometry and reading order; OCR/override path when native text absent, no fabricated text. |

## Test protocol

1. Record file hash/edition, page index, zoom, browser version, analysis version, exact drag coordinates or anchors, expected text and excluded text, region order and screenshot of visible highlight locally. Use synthetic fixtures for committed automation, private real corpus for actual reproductions. Start with cases R01–R10.
2. Run actual pointer-down/move/up through live viewer in Safari (Mac), and Chromium as supplemental. Test both full reader and split pane. Test multiple zooms, forward/reverse, selection endpoints at boundaries, keyboard/trackpad and wheel autoscroll. Do not mark pass on pure function tests only.
3. Validate normalized text and geometry separately (a visually wrong highlight can copy correct text). Inspect no unrelated selected glyphs; compare expected region/flow, text and bounding quads, manual visual check. Record failures with screenshots locally; no proprietary material in committed fixtures.
4. For each parser use same corpus and score; record processing latency, memory and storage. Re-run previous cases after every change. Use inspector correction, reload and retest.
5. Only integrate by feature flag after reproducible real browser success; keep backup/export and old reader fallback. No claims that the whole app is tested merely because the probe passes.
