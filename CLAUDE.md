# Reliability Strategy dashboard

## Deploying changes

Always make updates live unless the user says not to. After committing and pushing a change to the
dashboard (`site/`) or MCP server (`mcp/`):

1. Work on and push to `relstrat`, the repo's default branch (there is no `main`). Pull and merge
   `relstrat` before pushing: other sessions push and deploy from it, and a deploy only contains
   what is on the branch it runs from. Never deploy from a side branch, it overwrites the live site
   with a build that lacks the other sessions' work.
   Then trigger both workflows with `workflow_dispatch` on `relstrat`:
   - "Deploy to Gizmos" (`deploy-gizmos.yml`), with input `publish=publish`. Goes live at
     https://relstrat.telus.gizmos.run/.
   - "Deploy MCP server to Gizmos" (`deploy-mcp.yml`). Updates `relstrat-mcp` in User Auth
     mode (`gizmos push --mcp --auth-mode user_auth`) and verifies
     `/.well-known/oauth-protected-resource`. Never push `relstrat-mcp` without
     `--auth-mode user_auth`: it resets the app to Dev Keys mode and the connector loads no tools.
   The dashboard is served by a worker (`site/worker/build.mjs`) so the Health Read "Ask a question
   about the data" box can call the Gizmos AI binding. `hosting` defaults to `worker`: never deploy
   `relstrat` with `hosting=static`, it drops the Ask box. Use `app=relstrat-dev` for test copies.
2. Wait for both runs to finish and confirm they succeeded before reporting the update as live.

Changes that touch neither `site/` nor `mcp/` (docs, this file) don't need a deploy.

## Conventions

- Ticket, repair and churn rates are reported per 100 subscribers, not as percentages. Changes in
  those rates are absolute differences in that unit (e.g. 0.05), not basis points. Use `fmtRate` and
  `deltaRate` in `site/App.jsx`. Survey and notes-analysis shares stay as percentages with bps moves.
- Calls offered rate per 100 subs is calls offered over the subscriber base (`DATA.callsRate`, derived in `deriveAll` for All, HSIA, TV, SHS and SH+; the HSIA West,
  TQ ILEC and PFE pages compute it from their own calls and base). It leads the Health Read metric list, followed by Calls offered, and is on every product tile row.
- The Looker ticket categories (`LOOKER`, `LOOKER_EXTRA`, `OVERVIEW_ISSUES`) can be refreshed a month
  ahead of the KPI tabs. Their series align with `LOOKER_MONTHS` (currently the same as `MONTHS`) and
  their issue tables use the `LOOKER_*` labels; `MONTHS` / `LATEST` and every KPI series stay at the
  last month the "Reliability/Deact KPIs" tab reports. Move `MONTHS` forward only when that tab has the
  month. Series whose source lags (SH+, self-serve, B2B VoC, the TS calls split, TV platform tickets
  and swaps) are padded with `null` until their month lands.
- HSIA initiatives come from the "Product Technical | Churn & VOC Projects Impact" Google Sheet
  (https://docs.google.com/spreadsheets/d/1hFqUsmWcpEBSlO8GV-zvRfKpj8mp9lTo_5Trm03lUac, current
  "2026 Executive Summary." tab, gid 610989644; it was renamed from the monthly "Sept 2026 Executive
  Summary." tab and is now a single running tab), not the Churn Measurement 2026
  workbook's Initiatives tab. TV and SHS initiatives still use the Churn Measurement workbook.
  Re-pull from it into `INITIATIVES` in `site/App.jsx`: map "Launched monitoring" to "Launched",
  and keep the Health Read and HSIA Review initiative lists in step with any new or renamed projects.
- The **Archive** menu item is always the last menu option, set off by a divider, and hosts completed
  reviews and miscellaneous pages (`ARCHIVE_ITEMS`, `CHILD_PAGES.archive` in `site/App.jsx`). Archived pages
  (HSIA Review, TV Review, HSIA Architecture and its Supporting deck) have no menu links: they are listed only as cards on the
  Archive index, each showing its archived date (`date` in `ARCHIVE_ITEMS`). Archived
  pages are frozen: do not roll them forward with the monthly update. The HSIA Review (`hsiabrief`) is
  archived and pinned to Q3 2026 via `HSIA_REVIEW_LATEST`; it ignores `LATEST`. The TV Review
  (`tvbrief`, Stuck on Initializing) is archived too, pinned via `TV_REVIEW_LATEST`; TV › Oct Review
  (`tvoctreview`, `OCT_REVIEW`) is the current TV review.
- HSIA › PFE (PureFibre East, `hsiapfe`, `HsiaPfePage`, `PFE` in `site/App.jsx`) is a separate series from
  HSIA West + TQ ILEC: calls from the TS Calls Offered by Product workbook ("PFE - HSIA" field), and
  tickets from the Churn Measurement 2026 workbook's "HSIA Recategorization Looker" tab, "HSIA PFE" block
  (Look 2188) Grand Total (equal to the KPI tab PFE column), repairs from the "Looker Repairs (Kam/Jason's new view)" tab (HS PFE row, WOID complete month), and base and
  churn from the PFE column of each month on the "Reliability/Deact KPIs" tab. Refresh it with the monthly KPI update; PFE rates are
  volume over the PFE base per 100. The Nov 2026 PFE base (54,474) is the "PFE - HSIA" Subscribers row (Nov-2026) of the TS Calls Offered by Product workbook's "Actuals - Calls Offered" tab, because the KPI tab's PFE column has no November base yet (Oct matches the KPI tab, 54,593); the Nov ticket and repair rates (2.90, 0.51) are over it. Prefer the KPI tab figure once it lands.
- TV scope: the TV ticket volume and rate (KPI tab) are Optik TV (Legacy) + TV Evolution + Pik TV, and TV calls
  offered/answered are IPTV West + TV+ (OPUS) + PIK + PFE - IPTV + TQ ILEC - IPTV (TS Calls Offered by Product,
  Actuals tabs). Pik TV (`TV_PIK`) is a minor line: it is in the volumes and rates and shown on By Platform for
  tickets only, but it is excluded from the Looker ticket categories, the TV analysis sections and the Oct Review.
  The archived TV Review keeps its own snapshot of the earlier KPI series (`TV_REVIEW_FROZEN`).
  Platform repairs (`TV_PLATFORMS`): 2026 from the 2026 Redwood Scorecard, Repair Tracking Detail tab; 2025 from the 2025 Redwood
  Scorecard + Metrics workbook, Weekly Repair Projections tab, month-end (ME) columns (Mediaroom = IPTV + QC ILEC IPTV, OPUS = OPUS).
  The Redwood Reboot - Repairs tab has Oct to Dec 2025 as forecast, so do not use it for those months.
- Self-serve (Sweepr, `SWEEPR` in `site/App.jsx`, the Self-serve page and `get_self_serve`) is updated from the Self Assure
  metrics MCP (https://self-assure-metrics-mcp.telus.gizmos.run/mcp; plain curl works through the Gizmos network secret:
  `initialize`, then `tools/call` `get_metric`). Map `resolved_sessions_ivr_web` to `resolved`, `resolution_rate_web_only`
  to `webAppRate`, `cx_easy_to_follow` to `cxEasy`, `cx_comment_sentiment` to `cxSent`, `churn_rate_sweepr_involved` to
  `churn` and `deacts_saved` to `deacts`. Re-read every month (the source restates earlier months; the Nov pulls restated churn and deacts; the 13 Nov pull is the 11 Nov refresh with October as an actual (Oct churn 1.82, deacts 380), pending sign-off, reporting-month basis). It no longer comes from
  the HSIA West TCS PLT Charter workbook; the B2B rows still do. The CCAI IVR rate is not in the MCP and is left as is. November 2026 actuals (9 Dec) were taken from the Self Assure site overview (https://selfserve.telus.gizmos.run/, saved as an .mhtml because the site needs TELUS sign-in; the Self Assure MCP still ended at October): resolved sessions 49,066, web rate 65.20%, CX easy to follow 3.51, comment sentiment -0.53, Sweepr-involved churn 1.79 and deacts saved 523 (Nov reporting month, October contacts, 11 Nov refresh pending sign-off). Jan to Oct on the site matched the dashboard. Prefer the MCP once it carries November.
- HSIA › HSIA West (`hsiawest`, `HsiaWestPage`, `HSIA_WEST`) is HSIA West on its own, from the TS Calls
  Offered by Product workbook (calls offered and the HSIA West subscriber base), with tickets from the Churn
  Measurement 2026 workbook's "HSIA Recategorization Looker" tab, "HSIA West" block (Look 2186) Grand Total. Repairs (Jan 2025 on) come from the Churn Measurement 2026
  workbook's "Looker Repairs (Kam/Jason's new view)" tab (Look 2190, repair jobs by WOID complete month): HS WEST COPPER
  plus HS WEST FIBRE. The HSIA West Tickets chart also draws the repair / dispatch rate as a dashed line (`extraLine` on `ComboChart`). The Nov 2026 HSIA West base (1,917,038) is from the "Actuals - Calls Offered" tab Subscribers block of the TS Calls Offered by Product workbook; the Nov ticket and repair rates (2.44, 0.71) are over it. The same tab has HS QC ILEC and HS PFE rows for later use. The KPI tab reports HSIA West and TQ ILEC together, so the churn card shows
  "n/a" until the source splits it.
- HSIA › TQ ILEC (`hsiatq`, `HsiaTqPage`, `TQ_ILEC`) mirrors the HSIA West page for TQ ILEC high speed: calls
  ("TQ ILEC - HSIA") and base from the TS Calls Offered by Product workbook, tickets from the "HSIA Recategorization
  Looker" tab's "HSIA TQ ILEC" block Totals row (Churn Measurement 2026 workbook), repairs
  from the "Looker Repairs (Kam/Jason's new view)" tab, HS QC ILEC row (Jan 2025 on).
  HSIA West + TQ ILEC base equals the scorecard HSIA base. Churn shows "n/a" (not split in the source).
  Refreshed 5 Dec 2026 with November. Tickets are the Recat tab's "HSIA TQ ILEC" block, which is now Look 2223 (High Speed by exchange carrier): its Grand Total
  (ILEC + CLEC, Nov 5,805) from Jul 2025; the look has no Jan to Jun 2025, so those months are `null` (the old Totals row was ILEC only, so mixing it would show a false jump in Jul 2025).
  Base 164,771 (TS Calls Offered by Product, Actuals - Calls Offered tab) and repairs 1,104 (HS QC ILEC); the Looker Repairs tab had restated every earlier month
  (Jan 2025 615 not 546), so the whole repair series and rate were replaced. Nov calls (7,787) were added on 8 Dec 2026 when the user said the call numbers were ready.
  The archived HSIA Oct Review reads its own `TQ_ILEC_OCT_REVIEW` copy (calls, tickets, repairs as published in October), so it does not move with these refreshes.
- HSIA › Oct Review (`hsiaoctreview`, `HsiaOctReviewPage`, `HSIA_OCT_REVIEW`) mirrors the TV Oct Review, with the same Present
  slide mode (7 slides, with the four overall trend charts on "October at a glance" and no separate overall slide, no group-comparison table, PFE, growth-since-October, slow-speeds-by-group or slow-speeds source-needed slides; the first is the In short in the purple cover style, titled "HSIA in October and trends", and is read-only (not editable); the old cover statement is a banner on "October at a glance"), and sits below Cross Analysis: HSIA overall and HSIA West, TQ ILEC and PFE separately for calls, tickets, repairs and the deact rate, plus slow speeds.
  The deact rate is the go/national Churn % (the page does not estimate deact volumes). Slow-speed tickets come from the
  "Slow Speeds" rows of the HSIA All / West / TQ ILEC / PFE blocks of the HSIA Recategorization Looker tab. Slow-speed
  calls and repairs are not in the workbook yet; the page says so. Like the TV Oct Review, it is a current review.
- The In short on the HSIA Oct Review (page and first slide) is read-only: fixed text supplied by the user, written in `shortItems` / `shortSeed`
  (not generated from the data, so update it by hand each month), with no `CommentaryEditor`.
- The trend charts on the HSIA Oct Review page (not the slides) are click to enlarge: `zplot` wraps `plot` and opens a modal
  (state `zoomChart` in the main component, closed by Esc, a click outside or the Close button) that redraws the same series large,
  with every month labelled and every point valued.
- The HSIA Oct Review shows the deact rate (HSIA and PFE go/national Churn %, Reliability/Deact KPIs tab, per 100 subs; changes
  are absolute differences) (there is no estimated deact volume). HSIA West and TQ ILEC have no deact rate (not split in the source).
- The slow-speed tickets chart and the share-of-tickets chart next to it on the HSIA Oct Review have a Nov 2025 stage: "Process change & Ticket Code Introduced for Incompatible
  equipment" (`slowMarks` / `slowNote`; `plot` draws any `marks` as a dashed line with a label). It is on the page, the enlarged view and the slide.
- On the HSIA Oct Review the "HSIA West, TQ ILEC and PFE separately" section is an accordion (`details.hb-sec`), closed until clicked.
- Speed & equipment initiatives follow the "Speed & Equipment compatibility" rows of the HSIA initiatives sheet. "CloudCheck Speed Test
  Server Capacity" is no longer a separate project there: it is merged into "Cloudcheck Server upgrades & Speed Test Improvements".
  "How Speed Works Campaign" is Wi-Fi theme in the sheet but is filed under Speed & equipment on the dashboard, at the user's request.
- The TQ ILEC slide of the HSIA Oct Review deck carries a "Key Observations and Areas to further explore" section under its charts (four points
  supplied by the user, written in `groupSlide`); the other group slide has none.
- The slow-speeds slide of the HSIA Oct Review deck carries user-supplied commentary under its charts (what is known and not known about
  the root cause: 60% without poor telemetry, about 20% of the growth from speed plan and equipment remediation, remedy codes from Nov 2025).
- The "Initiatives aimed at speed" table (page and slide) on the HSIA Oct Review is ordered Launched, In flight, Ideation, and shows DIY Revamp Live ONT
  Check and How Speed Works Campaign in bold (`statusOrder`, `boldInit`).
- Notes Analysis (HSIA and TV) separates what the agent wrote from the InSight payload (`analysis/common/notes_parse.py`, `insight_report.py`).
  The themes, equipment, platform and access tables use the agent's own text only; the "InSight checks vs what agents called out"
  section (`insightSection`, `insight` in `HSA` and `TVA`) shows what InSight showed and compares it with each agent theme. The Aug 2026
  series in those tables are blank (not re-parsed); roll the window forward from the next export with `analyze_*notes.py` then
  `gen_*_block.py`, which fill the whole window.
  The TV and HSIA Notes Analysis tables carry four months (Aug to Nov 2026). November was added without the Sep and Oct raw exports:
  `analysis/common/append_month.py` takes the block already in App.jsx (the three-month version, from git) and a one-month `analyze_*notes.py` run
  (MONTHS = ['2026-11'], on the notes exports read from the November Sheets plus the "Nov 30" files) and adds the column. November is final (30 days, no `partialLast`);
  while a month is still being filled pass the days covered and no `final` argument: the block then carries `days` and `partialLast`, the column header gets a `*`
  and the change column compares per day (`Move`, `MonthHeader`, `AN_DAYS`). The rising and falling sub-category cards, the Cross Analysis pages, the outside plant section
  and the Health Read notes sentence still read Oct against Sep (`AN_MONTHS` is the first three months).
- The Looker ticket categories run one month ahead of the KPI tab: `LOOKER_MONTHS` is `MONTHS` plus Nov 2026, `LOOKER_LATEST` is Nov 2026 and every Looker series has 23 entries
  (SH+ Assure series are padded with null). `analysis/looker/roll_looker.py` rewrites `LOOKER`, `LOOKER_EXTRA` and `OVERVIEW_ISSUES` from the "TV|SHS|HSIA Looker Ticket Categories" tabs
  and the HSIA Recategorization Looker tab (HSIA volume is HSIA All plus HSIA PFE; TV leaves out the Pik TV rows). It restates earlier months from the current tabs. The category stack
  on each product page uses `lkRangeMonths` / `sliceL` so it shows the Looker month; the KPI charts stop at `LATEST`. The archived HSIA Review keeps its Oct figures for ONT Not Ranged
  (`HSIA_REVIEW_ONT`) instead of reading `LOOKER`. SHS Looker volume fell 14.7% in Nov (31,153 from 36,504): worth confirming against the next pull.
- The Health Read has no "Additional Monthly Context" section. That context (headline, main reason, tickets, repairs, calls, top issues) opens in a
  pop-up when a KPI card is clicked (`TileRow` with `sc`, `popup` state kind "kpi", `MonthlyNarrative({ sc, contextOnly: true })`); calls cards show the
  calls context, ticket cards the main reason, tickets and top issues, repair cards the repairs context, and churn, base and B2B cards the headline only. The MCP
  carries it as `context` on each KPI card (`withContext` in `mcp/src/pages.js`). The initiative coverage cell in the ticket issues tables opens a pop-up
  listing the initiatives (`popup` kind "coverage"), not a hover tooltip.
- Customer Sentiment (HSIA `HSS`, TV `TVA.survey`) comes from the combined CF&R Core Products survey files
  ("CF&R_Core Products_Data_YYYYMM.xlsx", Drive folder 1ylO54NRczqWHOI1zP2fNAzuWOUFGm21Y): `ServProduct` 1 = TELUS Internet,
  2 = Optik TV. Run `analysis/hsia/analyze_hsia_survey.py` and `analysis/tv/analyze_survey.py` then `gen_tva_block.py`; the survey
  window is Aug to Oct 2026, the same as the notes window, and the page labels follow `HSS.months` (`SV_*` in `site/App.jsx`). The
  combined files carry the core questionnaire only: the HSIA structured drivers and performance / importance batteries keep their
  Jun to Aug reading in `HSS_REVIEW_FROZEN` (also the survey snapshot of the archived HSIA Review), and TV issues are classified
  from the CONTA and V3 verbatims. The TV page stays verbatims only (scores excluded).
- The Cross Analysis matrices (HSIA and TV) compare the last two months of the notes and survey window (Oct vs Sep 2026) and are
  hand-written from `HSA`, `TVA`, `HSS` and the Looker issue rows; HSIA has the customer survey as a fifth lens (`voice`). The
  notes recommendations (`TV_RECS`, `HSIA_RECS`) still carry Jul to Aug evidence, apart from their survey statements.
- HSIA › Notes Analysis has an "Outside plant and ONT health" section (`ospSection`, `HSIA_OSP`, `HSIA_OSP_FLAGS` in `site/App.jsx`; `get_page` notes
  sections `s07-osp*`): everything up to and including the ONT, read from agent categories, InSight network state and technician closures, Aug to Oct 2026.
  `HSIA_OSP` is generated by `analysis/hsia/osp_health.py` then `gen_osp_block.py` from the weekly notes exports; the flags are hand-written. Compared per
  day, with closures on days 1 to 25 to avoid the close lag. The optical window (ONT Rx below -25 dBm, OLT below -24 dBm) is an assumption. Roll it forward with each notes window.
- **Reliability Program Governance** (`governance`, `GovernancePage`, `GOVERNANCE` in `site/App.jsx`; MCP page `governance`) sits under Friction Free Program in the menu. It is the weekly
  VP Deacts call from the "VP Deacts call Weekly Topics & Takeaways" tab of the Churn Measurement 2026 workbook: a month calendar of the Friday calls, the takeaways
  tabulated by area and action type (keyword rules plus reviewed `OVERRIDES` in `analysis/governance/gen_governance_block.py`), and the topics backlog. Clicking a
  meeting opens a pop-up (`GovMeetingPopup`) with its topic and takeaways. Weekly topics are editable per viewer and saved in the browser only (localStorage, like the
  Health Read commentary): they are not shared and not written back to the sheet. Refresh by re-reading the tab and re-running the generator; the page and MCP show the snapshot.
- The Governance pop-up links the weekly presentation deck (`k` on a meeting in `GOVERNANCE`) when the Drive folder
  (https://drive.google.com/drive/folders/14qpNlO0fwV_YLUQ29tzrvbPEkMQIW2k6) has one titled "<Month D, YYYY> ... VP ...": 2026 meetings only, matched on the date or the
  day either side when that week has no deck of its own (26 Mar and 4 Jun decks sit on the 27 Mar and 5 Jun meetings). Weeks without a deck show no link and no placeholder.
  Re-list the folder and pass `decks.json` to `gen_governance_block.py` to refresh.
- **Reliability by Design** (`rbd`, `RbdPage`, `RBD` in `site/App.jsx`; MCP page `rbd`) sits between Friction Free Program and Reliability Program Governance in the menu. It is the weekly
  RbD forum (Thursdays), 2026 only: past meetings from the "RBD Summary Notes - Master" Google Doc
  (https://docs.google.com/document/d/1Pc7xXq_1hlpXPyizXrPQnXMywECw7KvtqPkVtxUA9tI, 2026 section only), upcoming meetings from the RbD "Weekly Agenda" sheet
  (https://docs.google.com/spreadsheets/d/1L07NApabMDJjknX8Xypv1RVqUkUAIpLaUWpDBxiUxxk). A month calendar lists each day's topics; clicking a day opens a pop-up
  (`RbdMeetingPopup`) with topics, presenter, ask, JIRA and MVP links, sign-off, action items and the full meeting notes. Section 02 is the action item register
  (owners parsed from the wording, presenter shown when none is named; the Done tick is browser-local, key `relstrat:rbd:actions:v1`), section 03 the approvals log.
  Refresh by reading the doc (Drive `read_file_content` saves it to a file) and the sheet, writing the sheet as `agenda.json` (list of `{d, x, note, t:[{n, ask, j, p, ab, bc}]}`), then
  `python3 analysis/rbd/gen_rbd_block.py notes.txt agenda.json` and replacing the `const RBD = ` line. The doc marks 10 Dec as canceled while the sheet lists an agenda; the page shows the sheet's items with a note.
- **Call Analysis** (HSIA `hsiacalls`, TV `tvcalls`, `CallAnalysisPage(key)`, `CALLA` in `site/App.jsx`; MCP page `calls`) sits directly below Notes Analysis in each
  product's menu and is part of the analysis group (notes, calls, customer sentiment, cross analysis). It comes from the CPR Data connector's "Call transcript summary"
  datasource: call reasons (the Issue), the issues named in the calls (one keyword per issue on the free-text Sub Theme) and how the calls ended (Status). Only a sample of
  calls is classified, so it is not call volume: the pages show shares of classified calls with moves in bps, never counts as volume. HSIA is the Internet product (wHSIA
  excluded). The window follows the notes window (Aug to Nov 2026, Nov to 29 Nov). Refresh with the queries in `analysis/calls/README.md`, update `calls_raw.json` and run
  `gen_calls_block.py --write`. The Cross Analysis matrices carry a hand-written "Call reasons" column (`calls` on each `MATRIX` row, Oct vs Sep); it is context and
  does not change the verdicts.
- TV › Stuck on Initializing Review (`tvsoireview`, `TvSoiReviewPage`, `SOI_REVIEW` and `SOI_CONTEXT` in `site/App.jsx`; MCP page `soireview`) sits below
  TV › Oct Review. It covers Jul to Nov 2026 and counts all three Category 3 rows under STB No Boot › Stuck on Initializing (One, All, Multiple STBs Affected):
  monthly tickets from Looker (Look 2154), dispatches, notes, closure codes and repeat tickets from the weekly TV note exports (1 Jul to 30 Nov), calls from the
  CPR call transcript summaries, then root cause and the December holdback test (T3200M CloudCheck Agent Holdback plan, 17 Nov; firmware nights 7 to 9 Dec, may
  start 3 Dec). `SOI_REVIEW` is generated by `analysis/tv/stuck_review/` (see its README); `SOI_CONTEXT` (In short, causes, timeline, actions, December notes)
  is hand-written and quotes figures from `SOI_REVIEW`, so update both together. It has no Present mode. The archived TV Review stays frozen.
- TV › Telemetry (`tvtelemetry`, `TvTelemetryPage`, `TvUsageView`, `TV_USAGE` in `site/App.jsx`, MCP page `telemetry`, sections `s01-*`) is the former By Platform section 07 "Viewing and playback quality", moved out of By Platform (which keeps a link to it). It comes from the CPR Data
  connector's "TV product instance" datasource: where active services watched in the last 30 days, OPUS playback quality (buffering ratio, startup errors, long
  rebuffering) by access technology, Mediaroom set-top box reboots, and the rolling 7 / 15 / 30 / 60 day windows. The source is the latest snapshot only, so the page
  has no date filter, MoM or YoY; playback metrics exist for OPUS only and reboots for Mediaroom only, so the platforms are not compared on one
  scale. Refresh with the queries in `analysis/tv/usage/README.md`, update `tv_usage_raw.json` and run `gen_tv_usage_block.py --write` (save each month's pull if a
  monthly series is wanted).
- HSIA › Telemetry (`hsiatelemetry`, `HsiaTelemetryPage`, `HSIA_TELE`, `TeleChart` in `site/App.jsx`; MCP page `telemetry`) sits below Cross Analysis. It comes from the CPR Data connector's "Internet product instance" datasource
  (daily snapshots since Dec 2024, about 2.35M lines each, rolling 7/15/30/60 day measures), Jan to Dec 2026: fibre optics, link quality and faults, fibre link stability, copper DSL, Wi-Fi, outages and reboots,
  equipment, access and region (latest snapshot), and base movement. Series are weekly samples with month-end tables; the page has no date filter. The notes in `HSIA_TELE.notes` mark where the source changed
  (collection gap and change of basis 29 Apr to 30 May, link quality coverage 1 Sep, definition change 31 Oct); charts draw them and the page lists them, so keep them when refreshing. Refresh with the queries in
  `analysis/hsia/telemetry/README.md` and `gen_hsia_telemetry_block.py`. Long query results are saved to files by the connector when they are big; pad a query with extra measures if its output would otherwise print inline.
- The call summaries have far more rows than classified calls, but the unclassified rows are mostly repeated copies: in October, 231,500 unclassified rows held only
  6,061 distinct `Call Summary` texts (about 38 copies each, each with its own `Uuid`), many of them mobility, transfers or very short calls, and some repeat calls that
  are classified. A text search of the unclassified summaries therefore adds almost no sample (October "slow": 6 distinct summaries beyond the classified calls). Do not
  count unclassified rows as calls; if they are ever used, count distinct `Call Summary`, not `Uuid`. Call Analysis uses the classified rows only.
- The menu has a divider above Friction Free Program (`divider: true` on `ffps` in `navItems`) as well as above Archive.
- Month charts (`LineChart`, `ComboChart`, `StackedBarChart` in `site/App.jsx`) have a "2025 vs 2026" year overlay toggle, off by default: current year solid and previous year dashed
  (lighter bars for combo and stacked charts) on a Jan to Dec axis. It is shown only when both years share at least three months of data; `sliceR` returns the sliced series with `.full` (the whole series) so the
  overlay still works when the date range is the current year only. The Health Read chart already draws its prior-year line (series key `prior`), so it has no toggle. The notes-analysis, Oct Review and other hand-drawn
  SVG charts (daily, three-month and 13-month windows) are not overlaid because they do not hold two comparable years.
- **November 2026 KPI roll**: `MONTHS` / `LATEST` run to Nov 2026 and `LOOKER_MONTHS` equals `MONTHS` again. From the KPI tab, Nov carries base, tickets, repairs and go/national churn for HSIA, TV and SHS; calls (offered, answered, `CALLS_SPLIT`, West, TQ ILEC, PFE), PFE and SH+ base and rates, B2B VoC, the TV platform base, repairs and swaps, the HSIA West and TQ ILEC bases and the Self-serve actuals are `null` until their month lands (Self Assure MCP has actuals only to Oct; Nov targets are in). HSIA West tickets and repairs, PFE tickets and repairs, and the TV platform and Pik tickets come from the Looker tabs. `annualChurn` is unchanged (the consolidated rows are blank for Nov). The Oct Reviews stay pinned to October by index.
- Health Read commentary (`HEALTH_COMMENTARY`) is written for `HEALTH_COMMENTARY_MONTH` (Oct 2026) and is served and seeded only while `LATEST` matches (`healthItems`); November starts blank. Rewrite the commentary for the new month and move the constant forward.
- The TV base for Nov 2026 comes from the TV Customer Base Breakdown workbook (Customer Base - Provisioned tab, same scope as before: Mediaroom and TTV+ without BTV and SPLUS, plus Mixed): Legacy 654,348, TV Evolution 479,949, Mixed 19,651, total 1,153,948. It replaces the KPI tab's Nov TV base (1,109,772), so the Nov TV ticket and repair rates are over 1,153,948 (3.15 and 0.14); churn stays the KPI tab's 1.31.
- The HSIA Oct Review (`hsiaoctreview`) and TV Oct Review (`tvoctreview`) are archived (2 Dec 2026): cards on the Archive index, no menu links, frozen at October (they index `Oct 2026` explicitly; the HSIA year-overlay charts stop at October). The MCP lists the TV one as "Archive › TV Oct Review".
- HSIA ticket volume on the KPI tab is the HSIA Recategorization Looker tab's HSIA All Grand Total (Look 2158; Sep 54,658 and Oct 53,384 match it exactly). The KPI tab's Nov cell (54,385) is the "HSIA Looker Ticket Categories" tab's Grand Total (Look 2157; Oct 55,263), a different basis about 1.8K higher, so it showed a false rise. The dashboard uses the Look 2158 figure for Nov (52,574, rate 2.53, down 810 from Oct); the TV and SHS Nov cells match their Looker Grand Totals. Re-check the KPI tab cell against Look 2158 each month until the workbook is corrected.
- The Reliability by Design **Approvals log** (section 03 of `RbdPage`) is the "RbD Tracking" Google Sheet (https://docs.google.com/spreadsheets/d/1AlX-ciFOMcveyIaTM3dO-ANHdc70LE2MNV52UQKRTbg, tab "RbD Topics & Status": Topic, JIRA, Current Approval Status, Type of Launch, Product Type, Notes), one row per JIRA since 2020, held in `RBD_TRACKER` and joined to the 2026 meetings on the JIRA key (`RBD_TRACK_ROWS`; 2026 meeting topics without a tracker JIRA are added as extra rows). It has a search box (topic, JIRA, status, notes, presenter, ask; every word must match), status chips, product, launch type and last-update year filters, and expandable dated history. Refresh: read the tab with get_values, save the `values` as JSON, run `python3 analysis/rbd/gen_tracker_block.py tracker.json` and replace the `const RBD_TRACKER = ` line. The MCP `rbd` page carries it as section `s04-approvals`.
- **November 2026 calls** (8 Dec 2026), from the TS Calls Offered by Product workbook (Actuals - Calls Offered and Actuals - Calls Answered tabs, Nov-2026): HSIA = HSIA West + TQ ILEC - HSIA (offered 84,098, answered 73,613), TV = IPTV West + TV+ (OPUS) + PIK + PFE - IPTV + TQ ILEC - IPTV (offered 58,764, answered 52,006) with the `parts` and platform subscriber bases, HSIA West 76,311, TQ ILEC 7,787, PFE 2,118, SH+ 1,646 offered and 1,498 answered. SHS Nov calls (9 Dec, at the user's request) are the workbook's SHS 1.0 line as is: 50,930 offered and 46,088 answered, which the team is investigating because they are low (October was 61,915 on that line; STV 616 against 998 and LWC 95 against 395 are low too). That line is a different basis from the KPI tab's SHS contacts (Oct 59,085), so the SHS Nov point is not strictly comparable until the KPI tab has November. FFH calls come from the KPI tab, which has no November yet, so they stay `null`; the All-products calls (HSIA split + TV split + SHS) now compute. Update the SHS figure when the team confirms it.
- Every chart supports click to focus. In the 2025 vs 2026 overlay the prior-year lines are grey (`PRIOR_GREY` in `LineChart`), dotted. `LineChart`, `ComboChart` and `StackedBarChart` show a row of legend chips (`FocusChips`) whenever they hold two or more series; clicking a chip or the series itself (`focus` / `onFocus` on the `*Base` components) fades the others (line charts also hide their value labels), click again or the chart background to clear. `TeleChart` legend entries do the same. The hand-drawn SVG charts (Oct reviews, Stuck on Initializing, side-load and daily charts) are `FocusSvg` elements: mark each series element with `data-series="name"` and it is focusable (thin lines are hit-tested with a wide stroke); new hand-drawn charts should use `FocusSvg` and `data-series`. Self-serve was re-read from the Self Assure MCP on 8 Dec 2026: actuals still run to Oct (no restatements), so Nov actuals were later filled from the Self Assure site (see above); web rate targets are held at the source's two decimals.
- Telemetry charts (`TeleChart`) have an Enlarge button that opens the chart in a modal (Esc, a click outside or Close dismisses it); the data notes for the chart show under the enlarged view.
- Only the `relstrat` branch is used for pushes. Other branches were removed locally; the remote side branches could not be deleted from the session (the GitHub proxy refuses ref deletion), so delete them in GitHub if they still show.
- The **Executive Summary** (`execsummary`, `ExecSummaryPage`, `EXEC_DECK` in `site/App.jsx`) is a six slide deck written by hand for November 2026 (the HSIA and TV update for the Director and VP): November at a glance (KPI tiles and a read for HSIA, TV and SHS), HSIA Overview, TV Overview, Self-serve Overview (Sweepr November tiles and a read, from the Self Assure site overview; churn and deacts pending sign-off), Initiatives: November and December (the four HSIA and seven TV initiatives dated Nov, Dec or Q4 2026, from `INITIATIVES`; hand-written, `dense: true` bullets) and Next Steps (the earlier "read with care" caveats were removed at the user's request). The SHS read flags that the Nov calls (workbook SHS 1.0 line) and the 14.7% ticket drop are unconfirmed. It replaced the earlier data-driven KPI, top-issue, milestone and self-serve slides. Figures are typed into `EXEC_DECK` from the dashboard (not recalculated when the date range changes), so rewrite it each month. The same model feeds the on-screen strip, Present mode, the Google Slides (.pptx) export and the PDF print. The MCP `executive` page is unchanged (it still returns the overview KPIs).
- The TV base for November is the TV Customer Base Breakdown total (1,153,948), as above; the executive summary quotes it.
- B2B VoC October 2026 was added on 10 Dec at the user's request: HSIA 20.6% and SHS 31% (TV has no October reading yet, so it stays at September 21.5; SHS has no September value). The B2B figures are typed in `DATA.b2bVoC`; the executive summary quotes HSIA October.
- The first Executive Summary slide also carries a Self-serve column (resolved sessions and resolution rate, `tileCols: 1` in `EXEC_DECK`).
- Font: the dashboard uses Hanken Grotesk (Google Fonts, `FONT` in `site/App.jsx`). Adding `?font=inter` to the URL previews Inter instead, and `?font=telus` previews the TELUS brand font (Helvetica Neue with Arial fallback, per the brand guidelines; a system font, so it shows as Arial where Helvetica Neue is not installed, e.g. Windows) (nothing saved; the PDF print keeps Hanken). Anthropic Sans is not available here, so it has not been previewed.
- Initiatives refreshed 10 Dec 2026 from the HSIA sheet's "2026 Executive Summary." tab and the Churn Measurement 2026 workbook's Initiatives tab: six TV items added (T3200M CloudCheck agent rollback, 21T/24S Wi-Fi timeout fix, Boost Wi-Fi 7 fix test, WHSIA TV freezing on the 5G core, TV Mini live channel stalling, subscribed channel denials), and the HSIA Restore Orders item moved to Nov 2026. The HSIA tab no longer lists XGSPON Light Requirements Enhancement, NGMR Build Quality Assurance or Improve Provisioning Checks for 3 Gig in InSight; they are kept on the dashboard (Ideation, Ideation, In flight) until the owner confirms they are retired. The sheet's own header counts (30 total, 10 launched, 13 in flight) are stale against its rows (34 projects, 10 launched, 14 in flight).
- The 11 Dec B2B VoC additions (HSIA Nov 25.6%, TV Oct 25.5% and Nov 25.3%, SHS Nov 29.9%) were reverted on 11 Dec at the user's request because the figures were incorrect: HSIA and SHS are back to October (20.6 and 31), TV to September (21.5), and November is `null` for all three. The executive summary's HSIA B2B point quotes October again.
- HSIA › Notes Analysis sections (page order): 01 Top issues, 02 Agent vs technician categorisation, 03 Technician closures and fixes, 04 What agents are writing (agent free text only; the InSight payload, the worklog entries whose summary is `[InSight Case Data]`, is excluded by `analysis/common/notes_parse.py`; it also carries **Which mentions need attention**, `attentionBlock`, `HSIA_ATTN`), 05 InSight checks vs what agents called out (also **ONT light levels in the payload against the pass thresholds**, `lightLevelBlock`, `HSIA_LIGHT`, with the Light Levels pass table inline: DS received power / ONT Rx @ 1490nm pass > -25 dBm up to 17.5 km and > -28 dBm beyond; US received power / OLT Rx @ 1310nm pass > -26 dBm up to 17.5 km and > -30 dBm beyond; distance is Est Distance To OLT in metres; a separate thresholds section was tried and removed at the user's request), 06 **Can't Connect analysis** (`cantConnectSection`, `HSIA_CC`: symptoms, agent actions, closure and technician fixes for Wireless › Can't Connect, Sep to Nov), 07 Outside plant and ONT health, 08 Resolution Analysis, 09 Recommendations. The MCP ids follow (`s04-attention`, `s05-light*`, `s06-cc*`, `s07-osp*`, `s08-resolution`, `s09-recommendations`).
- Mention attention (`analysis/common/attention.py`, `analysis/hsia/agent_attention.py`): each agent-comment theme mention is read in its clause and split into needs attention (a problem is reported and not negated) and routine (the agent only records a check, an action or an all-clear, such as "checked the ONT, all lights green"). Themes whose keywords are a problem in themselves (no internet, drops, red light, no power, outage, swap, dispatch, repeat, cannot connect) need attention unless negated; neutral keywords (ONT or fibre, Boost, DSL, firmware, third-party, streaming) need a separate problem cue in the same segment. The existing theme counts (full exports) are unchanged; the attention split is from a sample of each month, so use its shares. Tune the cue lists in `attention.py` against the notes and re-run with `--write`.
- `HSIA_LIGHT` (Sep to Nov 2026) is generated by `analysis/hsia/light_levels.py` (see its docstring; `cant_connect.py` and `agent_attention.py` use the same manifest of whole-row reads and `--write`) from whole-row reads of the weekly HSIA notes exports, a sample of each month (about 17 to 23% of tickets; Aug not read), so it reports shares of readings, not volumes. Roll it forward by reading new blocks and re-running with `--write`. Results for Nov 2026: 1.47% of scored readings fail either threshold (downstream 0.57%, upstream 1.34%), 61% of failing readings sit in Historical Data and failing readings are dispatched about 72% against 23% for passing ones. The Outside plant section (full Aug to Oct exports) and the HSIA Telemetry optics charts still use the earlier fixed window (ONT Rx below -25 dBm, OLT below -24 dBm); the OLT -24 dBm limit was an assumption, the real limits are distance based.
- **Sentiment across 2026** (`YEAR_SURVEY` in `site/App.jsx`, `YearSurveyChart`; section "Sentiment across 2026" on the HSIA and TV Customer Sentiment pages, plus a "Top 5 reasons behind a fair or poor reliability rating" line chart in HSIA "What drives a poor reliability rating"; MCP sections `s09-year-*` and `s03-year-top5`): Jan to Oct 2026, November excluded, from `analysis/survey_year/analyze_year.py` (see its README). April is missing (file over the Drive 10 MB download limit) and July has no verbatims or reliability rating, so those points are `null`. The detailed tables still compare Aug to Oct. TV stays verbatims only; its chart is the top 5 TV issues described.
- SHS B2B VoC September 2026 is 27% (given by the user on 11 Dec; SHS October stays 31). The B2B score is the share rating reliability fair or poor (CF&R `p1a` bottom two, weighted by `wt`; ServProduct 5 is SmartHome Security). The "VOC Results" Google Sheet (10VNKfE-pMcvS9IzUvQP-JrFAiMib_P6Sj0h8KiCwiFg, 10 Dec) carries different weighted figures for SHS (Sep 30.1, Oct 28.4), so do not take B2B figures from it without the user's say.
- The charts in "Sentiment across 2026" (HSIA and TV Customer Sentiment) and the top 5 chart have an Enlarge button (`YearSurveyChart`): a modal, closed by Esc, a click outside or Close.
- Reliability Program Governance was refreshed on 14 Dec 2026 from the sheet (snapshot 2026-12-14): 4 Dec (First 90 Days Churn, 8 takeaways) and 11 Dec (November Results, 5 takeaways) added with their decks, 27 Nov is now Cancelled, and 18 Dec shows Ziyaad OOO. The refresh was done by running `gen_governance_block.py` on only the changed weeks and merging those meetings into the existing `GOVERNANCE` (areas, types and backlog were unchanged); `OVERRIDES` carries reviewed areas and types for 4 and 11 Dec.
- **2026 Year in Review** (`yearreview`, `YearReviewPage`, `YEAR_REVIEW` in `site/App.jsx`; MCP page `yearreview`, sections `s00-*` to `s07-*`) is a sub-menu item of Overview, below the Executive Summary, written for the Senior VP and VPs: headline and story of the year, a Nov 2026 against Nov 2025 scorecard (HSIA, TV, SHS: ticket, calls, repair and churn rates), ticket and calls rate trends, highs and lows, major accomplishments by product (launched initiatives and self-serve), cards for the Friction Free Program, Reliability by Design and Reliability Program Governance (each opens its page), and what to watch in 2027. Like the Executive Summary it is hand-written: figures are typed into `YEAR_REVIEW` from the dashboard (not recalculated when the date range changes), so refresh it when November or later data is restated. The RbD and governance counts are as of 26 Nov and 14 Dec 2026, FFP figures as of October.
- The 2026 Year in Review page has no Scope / Reviewing sub-header and no From / To date selection (it is fixed text), and an "In this review" index of its sections sits between the headline banner and the first section (links scroll to each section, ids from `yrId`); keep `yrSections` in step with the `sec(...)` titles.
- **James Rooke Update** (`jamesrooke`, `JamesRookePage`, `JR_UPDATE` in `site/App.jsx`) is a sub-menu item of Overview, below the 2026 Year in Review: an executive reliability update for the CPO in three sections.
  At the user's request it has no executive summary header; the page opens on section 01. Each pillar has its own colour (`PCOL`), used in
  every section; in section 03 each pillar is its own coloured panel. Section 02 has an "Internet (HSIA): what is behind the red metrics" box (`JR_UPDATE.hsiaRed`), left blank
  at the user's request until they supply the text.
  01: the four reliability pillars with the top gap in each (roof and four pillars visual, headline stat and evidence per pillar). 02: reliability metrics by product (HSIA, TV, SHS), business outcomes
  (calls offered, calls rate, repair/dispatch rate, top ticket category) and customer voice (B2B reliability fair/poor), January to November 2026 against January to November 2025 (one value column and a YoY change column; volumes are totals, rates are the period volume over summed monthly bases, B2B and self-serve resolution are monthly averages; top tickets are by Looker category because issue-level series exist only for recent months), plus a "Self Serve Smart Workflows"
  table (sessions Jan to Oct 2026 from the "Sweepr UX KPI results comms" Google Doc, October edition, because its November edition repeats October's session figures; resolved sessions Jan to Nov from
  `SWEEPR`). At the user's request it has no telemetry, NPS, churn rate or ticket rate rows. 03: 2027 priorities, three per pillar, written as short executive cards
  (what and why it matters, no stat tiles or numbering): Pillar 1 from the telemetry layer of the HSIA Reliability Layered Architecture artifact (consolidating and harmonizing HSIA CPE telemetry
  across line, CPE and in-home into one view, with a sources-to-target visual), Pillar 2 from the Friction Free Product Systems "Director PLT update - November 2026" deck (what the program is and
  its 2027 aims only), Pillar 3 from the "Proactive_Assurance_-_2026_Year_in_Review_TEAM" doc (real-time, app-first outreach), Pillar 4 the architecture's orchestration and context simplification
  (agentic AI on one customer record, with the today-to-2027 flow visual).
  It is hand-written: figures are typed into `JR_UPDATE`, so refresh it when sources are restated.
- B2B VoC update of 15 Dec 2026, given by the user: November HSIA 25%, TV 26%, SHS 29%, and October TV 23% (HSIA and SHS October stay 20.6 and 31; TV September 21.5). The executive summary now quotes HSIA November (25.0, up from 20.6 in October, 3.1 points worse than November 2025), the James Rooke update compares November with November 2025 for all three products, and the Year in Review low notes the HSIA rise.
- Customer sentiment update of 15 Dec 2026: the November CF&R file (wave 19 Oct to 15 Nov, 2,541 HSIA and 2,222 TV respondents) was added to the 2026 year view (`YEAR_SURVEY` now Jan to Nov; `analysis/survey_year/analyze_year.py` reads `11.xlsx`). The November extract is shorter than the earlier months: it has no `v1`, `v6`, `v5b`, `q16t`, `q5a2`, `nq8b`, `qwfp5` or `P5b_*` columns, so the negative verbatim share, TV themes and the detailed tables (which use all four general comments, the chatbot comments, switching destinations and the one-thing question) are not computed for it. The detailed HSIA and TV sentiment tables, `HSS`, `TVA.survey` and the Cross Analysis lens therefore stay on Aug to Oct; roll them to Sep to Nov only if a full November file arrives. Headline for November: HSIA reliability rated fair or poor 22.9% (19.1% in October), which is consistent with the 25% B2B reading.
- HSIA › Telemetry Internet Downtime (`hsiatelemetryv2`, `HsiaTelemetryV2Page`, `HSIA_TELE_V2` in `site/App.jsx`, 15 Dec 2026) sits below Telemetry: Internet downtime in the spirit of go/internetall, which cannot be driven through the connector (its Dimension parameters are ignored and its datasource is not on the allowed list), so it is rebuilt from the CPR Data "Internet product instance" datasource (LUID 05e6579a-28b6-46e2-a782-d83483db0f98). The band follows the user's go/internetall Internet downtime formula on the 30 day window (18 Dec 2026): `Sum Outage Duration Minute 30D` (total outage minutes) from 15 to under 300 (15 min to 5 h), 300 to under 600 (5 to 10 h) and 600 or more (over 10 h); no data is not shown; section 05 shows the two lowest bands separately and outside the totals: `b0` no downtime (sum = 0) and `b4` under 15 min (above 0 up to 15), added 18 Dec. Lines are Copper West, PureFibre West, TELUS Quebec (`Product Instance Subtype`). Per daily snapshot: COUNT(Product Instance Id) = customers with the signal, SUM(Ticket Created), SUM(Dispatch Initiated) (shown as repair volume) and SUM(Net Deactivation Count); months add the days, customers are the month-end snapshot. The ratio uses HSIA West + TQ ILEC `subBase` (Jan to Nov 2026; Dec n/a). December is not shown (partial month removed at the user's request, 17 Dec; the data runs Jan to Nov). Band populations swing with source changes (collapse late Apr to May, steps from Aug), which the page says. `HSIA_TELE_V2` is typed from a one-off pull (no generator yet); no MCP page.
- HSIA › Telemetry Degraded fibre (`hsiatelemetryv3`, `HsiaTelemetryV3Page`, `HSIA_TELE_V3`, 17 Dec 2026) is the Telemetry Internet Downtime view for severely degraded fibre, using the user's GPON Link Summary calculation on the 30 day window: `Gpone Link Normal Pct 30D` of 100 is NORMAL, above 50 DEGRADED, above 25 up to 50 SEVERELY_DEGRADED (the signal), above 0 up to 25 SERVICE_INTERRUPTED, else UNKNOWN. Queried from the Internet product instance datasource (`Access Technology` = `Fibre - FIFA`, `Gpone Link Normal Pct 30D` range 25.0000001 to 50, per `Snapshot Date`): COUNT of lines, SUM of tickets, dispatches (repair volume) and net deactivations; months add the days, customers are month end, Jan to Nov only (December removed at the user's request, 17 Dec), ratio over HSIA West + TQ ILEC `subBase`. It replaced the earlier daily link-quality version (`Gpone Pe Ont Link Quality Description` = `SEVERELY_DEGRADED`, about 20K lines). The new class holds about 110K to 135K lines, most at exactly 50, drops to about 50K lines 29 Jan to 8 Feb and steps up in Sep and on 30 Oct. One-off pull, no generator, no MCP page.
