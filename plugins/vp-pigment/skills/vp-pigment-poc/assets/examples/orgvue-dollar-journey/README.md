# Orgvue: a dollar's journey (signature view, 2D)

One dollar of the year's revenue as 100 cents: where it comes from, where it goes, and what is left as EBITDA. Chosen by Mike from four sketches (`../signature-sketches/`). Deployed live in the Orgvue POC, 30 Nov 2026. Read only.

- **Where it comes from:** a strip of revenue streams, each labelled in cents.
- **Where it goes:** 100 coins dealt to the P&L lines by largest remainder; EBITDA coins carry a cent sign.
- **The receipt:** cents per line for the shown version, with the change against a second version (Show / Against toggles: December, November, Budget). Coins re-deal with a short animation when the version changes.
- **Drill:** hover a line or a coin to light its cents; click to pin it and see the departments behind it, each with its change against the comparison version. A "Not held by a department" row appears only when a line doesn't reconcile.
- Revenue, cost and EBITDA lines are told apart by sign and the P&L line list's Is Subtotal property, with no line names in the code. Departments are mapped to a P&L line month by month, so a department move from a given month splits the department correctly.

## Files
| File | What it is |
|---|---|
| `dollar_journey.src.js` | Frame source. `BRAND` (look) and `CFG` (version names, fiscal year) at the top: another customer is those two blocks plus the bindings. Build and lint it with `../frame-build-kit/build_frame.py`. |
| `dollar_journey_config.json` | Bindings and data sources as deployed. |
| `mock_sdk.js` | Mock SDK with the illustrative P&L; `window.__mockMove = true` simulates a department move. |

## Data sources (5 subscriptions, no sinks)
| Source | Labels | Selectors | Values |
|---|---|---|---|
| dsPL | P&L line, Version | Version, Month (the year) | SaaS P&L |
| dsStream | Revenue stream, Version | Version, Month | Stream revenue |
| dsLineType | P&L line (list source) | none | P&L line.Is Subtotal |
| dsDeptCost | Department, Month, Version | Version, Month | Cost |
| dsDeptLine | Department, Month | Month | Department's P&L line (dimension) |

No feed metrics were needed: every value already carried its labels and selectors.
