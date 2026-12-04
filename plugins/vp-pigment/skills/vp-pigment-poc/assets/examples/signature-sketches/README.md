# Signature-view sketches (Orgvue, 30 Nov 2026)

How to offer Mike signature-view options: three or four working, interactive 2D sketches on the model's real numbers, on one private Artifact. He picked two of these four (the renewal clock and a dollar's journey), now frames in `../orgvue-renewal-clock/` and `../orgvue-dollar-journey/`.

`revenue-flow-options.html` is the published page (an Artifact body: no doctype, theme tokens on `:root` with a dark mode). Each sketch has hover tooltips, click-to-drill into a side panel and, where it makes sense, a version toggle:

1. **ARR flow:** opening ARR and each movement (won, CRO call, upsell, uplift, adjustments, partner) flow through the regions into closing ARR, with churn draining out. Switching versions morphs the bands, and the six that moved most are outlined. A second view follows revenue down the P&L to EBITDA, with cost lines drilling to departments. Opening ARR is drawn at 12% so the movements are readable, with a true-scale toggle.
2. **The SaaS bowtie:** the open pipeline by stage narrows into new ARR (the CRO's call against weighted pipeline); the installed base fans out to closing ARR, with churn leaking into a pool below.
3. **A dollar's journey:** revenue as 100 coins, per-line cents against budget.
4. **Renewal clock:** 12 months of renewals on a clock face, with a slider to preview a renewal view.

To reuse it for another SaaS client, replace the data block at the top of the script (bridge by region, P&L lines, departments, contracts, opportunities) with that model's numbers, read through the MCP.
