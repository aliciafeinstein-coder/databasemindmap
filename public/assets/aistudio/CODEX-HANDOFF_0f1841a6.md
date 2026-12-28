# Current Codex task — implement the approved PDF intelligence architecture

The user explicitly approved the original illustrated proposal: document layout analysis at import, document-wide inference, separate physical and logical representations, automatic semantic selection, and a real editable structure inspector. BUILD these capabilities in Learning Studio. This is not a request for another plan, benchmarking project or collection of selection-time patches. Continue from useful work already in progress. The user conducts detailed interaction testing; developer testing should be limited to essential build/smoke checks and core algorithm invariants. This instruction supersedes earlier exhaustive regression and pre-integration gates.

## Architecture to implement

```mermaid
flowchart TD
 A[Original PDF uploaded] --> B[Extract native characters, fonts, coordinates, images, graphics, tags]
 B --> C[Learn document-wide typographic and layout patterns]
 C --> D[Analyse visual regions and classify content]
 D --> E[Reconstruct relationships, hierarchy, reading order and text flows]
 E --> F[Persist versioned physical and logical document index]
 F --> G[Intelligent selection and glyph-accurate highlighting]
 F --> H[Interactive structure inspector]
 H --> I[Persistent user corrections]
 I --> F
```

The original PDF remains untouched. Selection consumes this index; do not infer the entire document structure anew on mouse-down or mouse-move. Implement a general solution for arbitrary textbooks and PDFs, not a Becker-specific classifier.

### 1. Native extraction and visual analysis

Use PDF tags where present, native text/character geometry, font styles, baselines, page dimensions and rotation/crop transforms, images and graphics. Reconcile broken/split runs, ligatures, superscripts and drop caps. Use selective OCR when text is truly missing or corrupt, with provenance. Preserve exact source mapping. Evaluate and incorporate existing layout analysis technology pragmatically: investigate Docling and OpenDataLoader first, with PP-DocLayout/PaddleOCR as a further candidate, PyMuPDF for precise native geometry, PDF.js for display. A local hybrid of native geometry and visual-model classification is preferable to guessing semantic roles from coordinates alone. Choose a viable implementation promptly, checking resource use and licensing. If a mature model is not viable on the local Mac, document the concrete blocker and implement a multi-pass deterministic baseline with a genuine adapter interface; do not claim a model is integrated when it is not. Do not spend the task on exhaustive comparisons.

### 2. Document-wide inference, not independent page guesses

Sample representative pages and aggregate recurring patterns before detailed classification. Learn body fonts/line heights, paragraph indentation, heading hierarchy, gutters and columns, recurring running heads and footers (including varying page numerals), list markers, caption styles, diagram-label conventions, decorative chapter numbers and drop caps. Account for different layout families (front matter, chapter openers, ordinary pages, full-width figures). Use evidence across the document, competing hypotheses and confidence, then refine as more pages are analysed. No hardcoded textbook strings, page numbers or exact font sizes as the main solution. Distinguish actual gutters from list indentation using vertical overlap, spatial evidence and repeated layout patterns.

### 3. Two linked representations

Physical index: characters/glyphs, page-space quads, words, lines, region bounds and source references. Logical index: semantic region roles, paragraph/list hierarchy, ordered flows and associations between figures, labels, captions and tables. Every normalized character/span maps to physical glyphs and back, with explicit transformations for ligatures, line-wrap whitespace and discretionary hyphens. Keep physical positions independent of reading order.

```mermaid
flowchart LR
 P[Physical regions and glyph quads] --> M[Reversible span mapping]
 M --> L[Logical document model]
 L --> B[Main prose flow across columns and pages]
 L --> C[Independent figure, label and caption flows]
 L --> T[Table and sidebar flows]
 B --> S[Selection range]
 C --> S
 T --> S
 S --> M
 M --> V[Highlight original glyph positions]
```

Classify main prose, headings, list items and markers, figures/diagrams, individual labels, captions, tables/cells, marginal notes, running headers/footers, page numbers, decorative elements and unknowns. Build explicit ordered flows, not a global x/y sort. Infer true paragraph breaks versus line wrapping, cross-page continuations, list hierarchy, spanning headings, column transitions and caption/figure associations. Join discretionary word breaks (nu-merous -> numerous) while preserving true hyphens. Preserve bullets and numbered lists; attach oversized initial letters to their correct words without selecting nearby lines. Store evidence, confidence and provenance. Retain independent regions even if excluded from prose.

### 4. Upload-time processing and persistence

On import initiate analysis; offer analysis of existing PDFs. Profile document, then index pages incrementally; prioritise viewed pages, save progress, support pause/resume/cancel, processed pages usable immediately. Avoid rendering or loading all 923 pages/393 MB at once on an 8 GB Mac. Use a local worker/process and per-page storage where feasible. Stable document hash, schema/analyser version, glyph/region/flow IDs, source anchors and corrections. Retain original and user overrides separately. Keep original PDF immutable and data private; no cloud upload without permission.

### 5. Selection behavior and real viewer integration

Default Intelligent: starting in body prose selects its logical stream across columns/pages, excluding printed page numbers, running headers/footers, figures, labels, captions, and other independent regions. Starting intentionally in a label/caption/table selects its own region/flow. Region mode: constrain selection to chosen region. Raw text fallback: unrestricted selection for misclassified content. Automatically infer appropriate mode from the start region, with manual override. Hit test physical glyphs/carets with bounded tolerance; margin starts prioritize the adjacent line at the mouse's vertical position, not oversized decorative glyphs above. Preserve start anchor through virtualization, autoscroll and reverse drags. Render selection from original glyph quads, copy text from logical mapped ranges. Keep actual paragraph/list breaks, not printed line breaks. Keep existing excerpt save/edit, folder/canvas links, highlight styles, original positions and legacy fallback. Integrate usable functionality behind a reversible switch without waiting for exhaustive acceptance tests.

### 6. Document structure inspector — functional, not a mock

Optional viewer tool; normal PDF remains clean. Show/hide colored semantic regions over actual PDF. Display selected region's role, bounds, raw and normalized text, confidence, evidence and flow; show reading-order numbers/arrows and distinct main/independent flows. Allow reclassification, split/join, boundary changes, reorder/connect, mark excluded/decorative, associate caption/label to figure, correct drop cap/bullet, preview changed selection, undo/reset. Persist corrections and reindex affected relationships, preserving them on reopen/reanalysis. Inspector and selection must use the SAME actual index. Do not build a decorative overlay that doesn't affect selection.

## Development priorities

Implement the algorithm and usable vertical slices now. Allocate the overwhelming majority of effort to real inference, structure reconstruction, index persistence and viewer/inspector integration. Do not stop at a parser benchmark, research summary, static prototype, test harness or JSON dump. Run only essential smoke/build checks and targeted invariant checks necessary to develop safely. User will test detailed mouse interaction and report problems. REGRESSION-CASES remains the behavior requirements catalogue, not a required test schedule. No repeated screenshot suites, browser matrices or exhaustive per-zoom regression runs. Be honest about unverified behavior and remaining limitations. Preserve existing UI and workspace features, baseline and source files. Do not commit textbooks or extracted private data. See PDF-ENGINE and PRODUCT-SPEC for supporting details; this handoff governs execution priorities.
