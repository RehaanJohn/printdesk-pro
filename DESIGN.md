# DreamForge ERP Design System

## 1. Design direction

The approved dashboard is the visual reference for every ERP module. The workspace draws on architectural material studies and the ribbed, sculptural form in the DreamForge background photograph. Petrol-blue metal, honed limestone cream and smoked walnut create a professional, tactile environment for a 3D-printing studio.

The interface prioritizes production decisions, active work, deadlines and financial records. The same vocabulary applies to Dashboard, Software enquiries, Queue, New order, Slicer (including individual models), Printer, Pricing, Website catalogue, Instagram, Ask Batsy, Settings and the connection/error states.

- Use the official DreamForge mark in `public/logo/company-logo.jpeg`. Preserve the symbol's proportions and high contrast.
- Keep controls, forms and operational records readable against solid surfaces.
- Create depth with surface changes, recessed areas, restrained dividers and occasional asymmetry.
- Limit the cream surface to financial analysis, ledger data and high-value summaries. Use petrol for operational work and smoked walnut for the main module headings.
- Keep the main canvas wide and use the existing navigation dock/sidebar behavior.
- Avoid neon, background grids, decorative corner brackets, ornamental HUD symbols and unnecessary shadows.

## 2. Color and material

Use semantic tokens from `src/styles.css` so new pages inherit the existing palette. Use explicit colors only for intentional chart series, brand artwork or genuine product/filament swatches.

| Role | Token | Value |
| --- | --- | --- |
| Canvas | `--background` | #102029 |
| Sidebar | `--sidebar` | #0e2029 |
| Operational panel | `--card` | #162e39 |
| Raised controls | `--raised` | #294653 |
| Recessed surface | `--muted` | #203c49 |
| Hover surface | `--accent` | #35515b |
| Limestone cream | `--df-cream` | #d0c9bb |
| Light limestone | `--df-cream-light` | #e6ddcb |
| Shaded limestone | `--df-cream-shade` | #bfb5a4 |
| Smoked walnut | `--df-walnut` | #503d33 |
| Deep walnut | `--df-walnut-deep` | #392d27 |
| Primary text, dark | `--foreground` | #e6ddcb |
| Secondary text, dark | `--muted-foreground` | #d9dedb |
| Borders | `--border` | #526b76 |
| Interactive boundaries | `--line`, `--input` | #74878c |
| Primary control | `--primary` | #d0c9bb |
| Primary control ink | `--primary-foreground` | #102029 |
| Active telemetry | `--holo` | #b9d0d1 |
| Success | `--success` | #b1cbb8 |
| Warning | `--warning` | #d4c2a0 |
| Destructive | `--destructive` | #ad493c |

### Light data surfaces

Apply `.df-paper` to a self-contained financial summary or ledger. It establishes local foreground, control, border and focus tokens. Use #10252e as primary ink, #394f58 as secondary ink, #163c50 as primary action, #a79c89 as dividing line and #235c3c for positive financial values. Use #9e3029 for negative values. Chart revenue is petrol #173e51 and cost is walnut #805d48.

Treat text contrast as a functional requirement. Target WCAG AA contrast (4.5:1 for normal text, 3:1 for large text and meaningful graphical controls). On a light panel, check all interactive children with the local light-surface tokens. Use labels and icons along with color for status.

## 3. Typography

| Role | Typeface | Treatment |
| --- | --- | --- |
| Brand and page title | Space Grotesk | 650 weight, compact tracking |
| Module titles | Space Grotesk | 16–20px, 600–650 weight |
| Interface | Geist | 14px base, 400–600 weight |
| Supporting labels | Geist | 12–13px, sentence case |
| Monetary figures, quantities, time and temperatures | Geist Mono | Tabular numerals, medium or semibold |
| Main financial / production figure | Geist Mono | 34–53px responsive on the dashboard |

Use the font loaders in `src/app/layout.tsx`. Use `font-display`, `font-sans`, and `font-mono` consistently. Titles establish hierarchy with size and weight. Use sentence case for standard headings and controls. Reserve short uppercase labels for compact navigation groups or deliberately small brand labels. Avoid tiny tracked prose. Numeric alignment and consistent units allow operators to compare values at a glance.

## 4. Workspace and navigation

The workspace uses the viewport's width and respects safe areas. Desktop gutters use `clamp(1rem, 1.45vw, 1.75rem)`, and the panel gap is approximately 0.9rem. Keep responsive grids shrinkable with `minmax(0, 1fr)`. Tables can scroll inside their region when narrow.

The shared `AppShell` and `WorkspaceSidebar` provide the collapsible desktop module navigation, recognisable icons, current-route state, search, notifications and context actions. Unpinned navigation can slide into view; pinned navigation reserves its width. The active route has a cream fill and dark ink. Hover uses a raised petrol surface and a small icon displacement. The mobile/PWA dock is scrollable, keeps its central Find action available and respects bottom safe-area insets.

Use `PageHeader` for a page title, concise operational subtitle and relevant actions. The dashboard retains its own overview heading and period selector. On smaller viewports, wrap actions and stack layouts while preserving the DOM order and keyboard access.

## 5. Background and motion

`GlobalBackground` supplies the same landscape photograph throughout the ERP using `public/dashboard/material-study.webp`. The image retains its panoramic 1983:793 aspect ratio and uses contain sizing. It moves with an eight-second alternating pan and a modest 1.038 scale; dark gradients protect legibility. Non-dashboard pages use stronger shading behind dense work areas. No decorative grid or planetary overlays.

Motion should explain navigation, hover, selection, progress or transitions. Use 120–240ms easing for controls and sidebar transitions, and longer transitions only for genuinely changing data. Honor prefers-reduced-motion. Avoid perpetual motion on data cards or status badges.

## 6. Components

| Component | Structure | Interaction |
| --- | --- | --- |
| Module | `.df-module` or `.pd-card`, thin border, about 0.7rem radius | Related sections connected by dividers |
| Module heading | `.df-module-heading`, `.pd-module-heading` or `.pd-section-header` | Walnut-to-deep-walnut fill, cream text, contextual action |
| Padded panel heading | `.pd-panel-inset-heading` with `.pd-module-heading` | Extends to panel edges, body remains padded |
| Data panel | `.df-paper` | Cream surface, dark text, scope-local focus and hover |
| Primary action | `.pd-btn.pd-btn-primary` or shared Button | Cream fill, dark ink, lighter hover; press moves by 1px |
| Secondary action | `.pd-btn-outline` or `.pd-btn-ghost` | Raised petrol, visible border, raised hover |
| Inputs | `.pd-input` and shared form controls | 40px standard height, clear label, visible invalid/focus/disabled states |
| Status | `Pill` and status tokens | Small labelled dot, subdued semantic fill and border |
| Empty state | `Empty` / `.pd-empty` | Human-readable title, optional guidance and meaningful icon |
| Ledger | `.pd-ledger` and `.pd-table-scroll` | Aligned amounts, row dividers, internal scrolling and hover contrast |
| Dialog | Shared Dialog, command palette or record inspection | Solid popover, focus management, restrained elevation |

Use a single primary action per local decision area. Destructive controls use the red semantic palette and existing confirmation behavior. Keep repeated actions near the record they operate on. Disabled controls retain readable labels and a recognizable disabled appearance. Preserve visible keyboard focus.

## 7. Data and production visualization

- Dashboard operations receive prominent space for open orders and upcoming deadlines, alongside live printer state and recent activity.
- Keep a chart's selected period synchronized with its buckets and show the period explicitly. Highlight selection distinctly. Empty charts show an honest empty state and no implied revenue bars.
- Gross profit margin and average profit per order display an em dash when no delivered-order denominator is available.
- Use progress bars and the printer's dual-ring progress graphic for real measured values. Use the same labels, units and state colors for printer and slicing activity.
- Recent activity describes customer-facing events in readable language. Display order references only where they serve identification or navigation.
- Present actual Indian rupee amounts, grams, hours and temperatures. Preserve numerical meaning when changing presentation.

## 8. Module applications

- **Dashboard** — asymmetric operations and finance modules, cream trend and history surfaces, walnut section headings.
- **Software** ? compact enquiry inbox with a cream summary, walnut section heading, search, customer contact, quoted price and structured questionnaire details in a full-page workspace with a customer and quote column.
- **Queue** — petrol columns with walnut headings, status bands, compact and expanded order cards, responsive tabs and readable request details.
- **New order** — connected form sections with contextual price summary, cream profit display, shared labelled controls.
- **Slicer** — recessed upload bay, a clear job list and model detail layout, production and quote panels using the common components.
- **Printer** — functional progress and thermal readings, queue, filament and run history, clearly separated machine actions.
- **Pricing** — grouped rate controls, walnut module headings and a contrasting cream quote result.
- **Website catalogue** — product imagery at native proportions, petrol product cards and a cream ledger when table view is selected.
- **Instagram** — shared typography, planner, content panels and editing controls.
- **Ask Batsy** — operational chat using the same material palette, readable conversation and contextual controls.
- **Settings** — grouped profile, permission and keyboard shortcut sections using the same headings and forms.

## 9. Implementation and review

The authoritative style source is `src/styles.css`. Shared structure lives in `src/components/layout`, `src/components/shop/ui.tsx`, and `src/components/ui`. Use semantic Tailwind classes mapped to the CSS tokens. The dashboard components remain the layout reference. The PWA manifest uses the same canvas color.

When adding a module, check it at desktop and mobile widths, with empty and populated data, long names, keyboard focus, reduced motion, selects, confirmation dialogs, loading and error states. Check that table overflow stays inside its region, text contrasts with each surface, and existing actions and routes behave as before. Changes to the visual system should preserve existing data, calculations, access permissions and workstation integration.
