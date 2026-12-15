# DreamForge design system

DreamForge is a workspace for an additive manufacturing studio. The dashboard pairs a large revenue statement with a tighter production column, borrowing the asymmetry, deep ink surfaces and brass details of the supplied architectural references. The queue uses stage lanes, the printer uses machine telemetry, and the website catalog uses product imagery. Tables and forms retain the compact alignment needed for daily work.

## Foundations

| Role | Specification |
| --- | --- |
| Canvas and sidebar | Ink `#10151c` and deep navy `#111a26` |
| Work surfaces | Slate navy `#18232f` with stronger edges at input boundaries |
| Action and selection | Brass `#dfb97e`, with dark ink text on solid brass |
| Text | Ivory `#f2eee6` and secondary stone `#acb5bf` |
| Status | Brass for attention, sky for information, green for progress or success, coral for errors |
| Type | Self-hosted Bricolage Grotesque Variable, optical sizing enabled, system sans fallback |
| Type scale | Metrics 44–56 px, page titles 30–36 px, section titles 20–24 px, component titles 16–18 px, body 14 px, table data 13–14 px, metadata 11–12 px |
| Spacing and sizing | 4 px spacing grid, 36–40 px controls, 44 px navigation targets, 6 px control corners and 10 px panel corners |
| Motion | Short feedback on intentional state changes, with reduced-motion support |

`src/styles.css` defines the tokens and maps them to Tailwind and the existing dark theme. Use tabular numerals for dates, measurements and money. Reserve bright brass for the principal action, the selected state or the headline figure.

## Layout and components

- The root provider mounts `AppShell` after sign-in, so navigation, the notification panel and sidebar preferences persist across routes. Keep the module directory in `nav.ts`. Search from the header or use Ctrl/Cmd + K to find order-board records, slicer orders, website products and pages.
- Use `PageHeader` for route-level titles and contextual actions. Follow it with the route’s primary task or decision.
- Build dense forms with `pd-input`, `pd-label` and the shared button variants. Use `Panel` and `PanelTitle` for operational modules.
- Use the finance dashboard grid for a broad revenue and trend column beside deadlines and operational status. Place the delivered-order ledger below the overview.
- Keep data tables scrollable with sticky headers where appropriate. Right-align comparable values, label sort direction and keep search and density controls outside the scrolling table. The delivered-order ledger persists density and column preferences in the browser. Its CSV action exports the current period and search results across all pages.
- Use `RecordSheet` for modal inspection, with a descriptive title, Escape dismissal and focus restoration. Keep the list mounted to preserve its scroll and controls. Record links may carry an order or product ID so search can open the existing detail surface.
- Use the native date and time inputs where already supported. Associate visible labels and error descriptions with their controls, and use the shared skeleton, spinner and empty panel patterns during loading and filtering.
- Use the floating workspace dock on phones, touch devices, and in standalone mode. It pins Overview, Queue, New order, and Printer. The Apps button opens a bottom sheet with the full module grid, search, notifications, and installation. The dock and content leave space for device safe areas. Stack dashboard regions and preserve horizontal scrolling for dense data tables.
- Provide text labels for status and progress. Charts expose exact values through their interactive controls. Shared focus and reduced-motion rules apply throughout.

## Implementation scope

The application exposes revenue, order entry, queue, printer, slicer, Batsy, pricing, website catalog, social captions and settings. Dashboard attention items use real order deadlines and available Batsy telemetry. The shell links to existing capabilities and uses the current signed-in identity. Authentication, authorization, backend integrations and existing financial calculation sources continue to belong to their existing modules.

The dashboard shows deadlines for the next seven days and overdue work. Administrators also see outstanding current-month balances and active spools with 150 g or less remaining when the workstation supplies that data. The revenue statement uses the selected period. The 12-month comparison follows the existing estimate based on the current pricing rates, while the delivered-order ledger continues to show recorded production cost.

## Dashboard image

`public/forge-impeller.webp` is a decorative image generated with the built-in image generation tool. It is independent of the revenue data and can be omitted by assistive technology.

Generation prompt

> Product-mockup editorial photograph for DreamForge, a 3D-print manufacturing ERP. A single sculptural 3D printed turbine impeller with a set of architectural curved fins, matte brushed warm bronze filament with fine visible additive layer striations, three-quarter close-up, mounted upright on a low graphite plinth. Deep ink navy studio, narrow warm brass rim lighting, shadowy quiet tonal range, fine industrial realism, luxury architecture magazine still life. Frame in a wide 3:2 landscape, sculpture centered near the right two-thirds with the left third almost black and clean for blending. No text, no logos, no diagrams, no people, no sparks. Make the bronze highlights controlled and the object crisp.
