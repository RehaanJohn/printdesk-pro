# DreamForge design system

DreamForge is a working ledger and production console for an additive manufacturing studio. Typography, alignment, and the actual production data carry the identity. The visual reference is a ruled production drawing beside a workshop ledger.

## Foundations

| Role | Specification |
| --- | --- |
| Canvas | Graphite `#20262d` with a quiet drafting grid |
| Navigation and surfaces | Charcoal `#1b222a` and slate `#272f39` |
| Text and actions | Cool white `#eef2f6`, secondary blue grey `#adb9c6`, dark text on solid actions |
| Status | Text and icons identify workflow states. Muted red is reserved for failures, losses and destructive actions. |
| Type | Self-hosted Bricolage Grotesque Variable with optical sizing and tabular numerals for figures |
| Spacing | 4 px increments, 36–40 px controls, 44 px minimum primary navigation targets |
| Motion | Short transitions respond to user actions. Dock paging supports reduced motion. |

`src/styles.css` defines the shared tokens. Use fine rules to align figures and divide sections. The canvas pattern stays behind the work surfaces. Use the strongest contrast for active navigation, the main action, and the most important figure.

## Desktop and phone layouts

The persistent desktop sidebar uses the shared module list in `nav.ts`. The dashboard pairs a revenue statement and trend chart with a production column. The delivered-order ledger sits below. Queue stages are identified by name, icon, and position. The printer reports its state in text and shows progress as a solid bar.

The mobile workspace uses a paged horizontal dock. Swipe the dock, or use the page controls, to expose direct links. The centre **Find** button stays fixed and opens workspace search for modules and records. The page follows the active module when navigating. The dock and content respect the device safe areas, and Settings contains app installation.

```text
Desktop  [module sidebar] [revenue statement and chart] [production]
                           [delivered-order ledger                 ]

Phone    [                        page content                      ]
         [ direct links                  direct links              ]
         [ Overview   Queue     Find     New order   Printer       ]
```

## Components and workflows

- Use `PageHeader` for route titles and contextual actions. Use `pd-input`, `pd-label`, and the shared button variants for forms.
- Use sticky table headers and aligned numbers. The delivered-order ledger supports search, sorting, pagination, display preferences and CSV.
- Use `RecordSheet` for inspection and notifications. Preserve the list and its controls while the detail is open.
- Use text labels for states and progress. Expose chart values through interactive controls, and distinguish both chart series by treatment as well as hue.
- Workspace search uses existing order, slicer, and product records. The dock also links to the existing Batsy chat. Order handling, quoting, OrcaSlicer, printer control, and manual content scheduling use their existing workflows.

The dashboard uses existing order deadlines and available workstation telemetry. Administrators see current-month outstanding balances and active spools with 150 g or less remaining when supplied by the workstation. The revenue statement follows the selected period. The 12-month comparison uses the existing current-rate cost estimate, while the ledger uses recorded production cost.
