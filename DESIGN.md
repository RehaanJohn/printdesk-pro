# DreamForge — Design System (`DESIGN.md`)

## Visual World: Imperial Basalt & Holographic Telemetry
An architectural sci-fi luxury control system for 3D printing studio operations. Built on warm volcanic basalt surfaces, burnished brass hairlines, monumental extended geometric typography, and crisp optical holo-cyan live hardware telemetry.

## Color & Material Tokens (`src/styles.css`)
- **Canvas & Surfaces:**
  - `--background`: `#0e0c0a` (Volcanic Obsidian)
  - `--sidebar`: `#13100d` (Carved Basalt Plinth)
  - `--card`: `#171411` (Honed Basalt Monolith)
  - `--raised`: `#211c17` (Smoked Bronze-Stone)
  - `--popover`: `#1c1814` (Polished Agate)
- **Structural Lines:**
  - `--border`: `#2e2720` (`1px` Stone Hairline Seam)
  - `--line`: `#4a3e31` (Burnished Brass Rule)
  - `--input`: `#43382c` (Machined Slot Border)
  - `--brass`: `#9a7a52` (Aged Imperial Brass reticles & calibration ticks)
- **Typography Ink:**
  - `--foreground`: `#f3ece2` (Pale Travertine)
  - `--muted-foreground`: `#b3a490` (Sandstone Silt, ≥ 4.5:1 contrast across surfaces)
- **Functional Accents:**
  - `--primary`: `#dfa356` / `--primary-foreground`: `#120e09` (Molten Amber — primary CTAs, active nav, financial highlights)
  - `--holo`: `#4cc9d8` / `--holo-muted`: `rgb(76 201 216 / 0.12)` (Optical Holo-Cyan — live printing/slicing telemetry, CAD dropzones, Batsy AI indicators)
  - `--success`: `#7db38a` (Verdigris Sage — ready, delivered, positive margin)
  - `--warning`: `#e59a3c` (Solar Ochre — heating, due today, low-stock spool alerts)
  - `--destructive`: `#b84a39` (Iron Oxide Terracotta — failed prints, overdue badges, stop/delete actions)

## Typography
- **Monumental Display (`--font-display`):** `Georama` variable width (`wdth 112–122`), uppercase tracked headers (`0.09em–0.2em`) and sculpted tabular KPI numerals (`.pd-display`).
- **Operational UI (`--font-sans`):** `Bricolage Grotesque` (self-hosted `.woff2`), optical sizing enabled for dense descriptions, customer addresses, and prose.
- **Precision Telemetry (`--font-mono`):** `Azeret Mono` (`tabular-nums`) for `₹` INR ledgers, nozzle/bed temperatures, grams, hours, order codes, and keyboard shortcuts.

## Architectural Primitives & Signature Motifs
- **Corner Tolerances:** `--radius: 0.125rem` (`2px` razor-cut stone edges); chamfered 45° miter cuts (`clip-path`) on primary monolith buttons (`.pd-btn-primary`), `BrandMark`, and mobile `Find` crest.
- **Brass Corner Reticles (`.pd-reticle`):** 7px L-shaped `1px` brass corner brackets framing hero monoliths (`RevenueStats`, `PrinterCard`, `Quote calculator`, `CommandPalette`, `BatsyGate`).
- **Holographic Blueprint Bay (`.pd-holo-bay`):** Optical cyan micro-grid surface for active bed print bay and `.stl/.3mf/.obj/.step/.stp` dropzone.
- **Astrolabe Telemetry Dial (`PrinterCard`):** Concentric calibrated SVG ring gauge with 24 Vernier degree ticks, inner molten-amber thermal readiness arc, and outer holo-cyan G-code completion arc.
