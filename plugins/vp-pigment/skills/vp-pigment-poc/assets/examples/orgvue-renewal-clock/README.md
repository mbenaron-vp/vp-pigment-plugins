# Orgvue renewal clock (signature view, 2D)

The next 12 months of renewals on a clock face, chosen by Mike from four sketches (`../signature-sketches/`). Deployed live in the Orgvue POC, 30 Nov 2026.

- 12 sectors starting at the selected version's first plan month (read from an Is Plan flag, so no month is hard-coded); the months left in the current financial year are shaded.
- One ring per region, outside in, in the order of the region list.
- One dot per renewal-list contract, sized by ARR and coloured by the renewal % used: the leadership override where set, otherwise the account manager's view (green 100%, amber 80-99%, coral below 80%). A pale slice shows the share expected to leave.
- A coral arc outside each month: ARR expected to leave that month. The centre shows ARR renewing, ARR at risk, and how much of it falls in this financial year.
- Side panel: the "where the risk is" list, then a contract's detail when clicked. A slider previews a new % locally; **Save** writes it to the AM view, or to the override where one is set. Undo preview / Clear previews.
- The default version is the one whose plan starts latest; no version name is in the code.

## Files
| File | What it is |
|---|---|
| `renewal_clock.src.js` | Frame source. Colours and the logo are at the top. Build and lint it with `../frame-build-kit/build_frame.py`. |
| `renewal_clock_config.json` | Bindings, data sources and sinks as deployed. |
| `mock_sdk.js` | Mock SDK with the illustrative renewal list, for the harness. |

## Data sources (3 live subscriptions plus 2 list subscriptions)
| Source | Labels | Values |
|---|---|---|
| dsRenew | Contract.Region (property), Contract.Renewal Month (property), Contract, Version | Frame Contract ARR (`'Contract ARR'[ADD: Version]`), AM Renewal View, Leadership Override, Final Renewal Pct |
| dsPlan | Month.Year (property), Month, Version | Is Plan (boolean) |
| dsAM | Contract (list source) | Contract.Account Manager (text) |

Plus `subscribeToItems` on the region list (ring order) and the version list (buttons).

## Sinks
| Sink | Writes | When |
|---|---|---|
| amViewSink | AM Renewal View | Save, when the contract has no leadership override |
| overrideSink | Leadership Override | Save, when an override is set |

Coordinates `{ contractList, versionList }`, value as a decimal (0.8).

## Reuse
Any model with a renewal list (contract, renewal month, ARR, renewal %) and a region on the contract. Swap the colours and logo, rebind the lists and metrics. The feed metric is the usual fix for a version-less ARR beside versioned percentages (`references/frames.md`, Pigment limits).
