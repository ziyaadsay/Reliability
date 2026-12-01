# Stuck on Initializing review (TV > Stuck on Initializing Review, `tvsoireview`)

Feeds `SOI_REVIEW` in `site/App.jsx` (the hand-written reading is `SOI_CONTEXT`, next to it) and the MCP page `soireview`.
Window: 1 Jul to 30 Nov 2026. All three Category 3 rows under STB No Boot > Stuck on Initializing are counted.

Raw exports and the pickle contain customer details and are not committed. Only aggregates leave these scripts.

1. `load_exports.py <folder>`: reads the weekly TV note exports (Drive folder "Claude - Analysis Files" > TV notes, one
   sub-folder a month; Google Sheets exported as xlsx, the November sheet read in 2,000-row `get_values` chunks saved as
   JSON) and writes `rows_dd.pkl`. Sep to Nov carry `NCID`; Oct and Nov carry `Flag Dispatch`.
2. `tickets_dispatch_repeat.py`: monthly and daily counts, dispatches (the flag, or "WFM" in the ticket log for Jul to
   Sep, which matches the flag on 99% of Oct and Nov tickets), closure codes, repeat tickets by customer -> `a1.json`.
3. `notes_themes.py`: how tickets ended, themes in the agent text (InSight payload separated with
   `analysis/common/notes_parse.py`), technician determination and fix -> `a2.json`.
4. `calls.py <folder>`: CPR Data connector, Call transcript summary, TV product. Inputs are the saved results of
   `query_datasource` (all TV calls with Uuid, Cust Id, Event Date, Issue, Sub Theme, Status in date ranges under 1,000
   rows, plus the detail rows where Sub Theme contains "initiali" or Summary contains "initializ") -> `c1.json`.
5. `gen_soi_block.py`: writes `soi_block.js`, the `const SOI_REVIEW = ` line. The Looker series (Look 2154) and the
   all-TV call status totals are typed in at the top of this script: update them by hand.
