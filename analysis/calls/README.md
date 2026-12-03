# Call Analysis (HSIA and TV)

Feeds `CALLA` in `site/App.jsx`: the HSIA and TV Call Analysis pages, the "Call reasons" column of the two
Cross Analysis matrices (hand-written, Oct vs Sep) and the MCP `calls` page.

## Source

CPR Data connector, "Call transcript summary" datasource (LUID `003a583e-c51a-46af-a939-720f1084155a`,
BigQuery `reliability.bq_customer_call_summary`). One row per call: `Product`, `Issue` (the call reason),
`Sub Theme` (free text), `Status` (Resolved, Partially Resolved, Unresolved), `Event Date`.

Only a sample of calls is classified, so the counts are not call volume. The pages show shares of the
classified calls of a product in a month. Only aggregate counts are kept in `calls_raw.json`: no call
summaries, customer ids or agent ids.

## Refresh

Run these `query_datasource` calls for each month of the window (filter `Event Date` to the month), then
update `calls_raw.json` and run the generator.

1. `pool`: fields `[Product]`, COUNT of `Uuid`. The `null` product is the unclassified rows.
2. `reasons`: fields `[Product, Issue]`, COUNT of `Uuid`, `Product` in `Internet`, `TV`.
3. `unresolved`: the same with `Status` = `Unresolved`.
4. `status`: fields `[Product, Status]`, COUNT of `Uuid`, `Product` in `Internet`, `TV`.
5. `keywords`: one query per keyword, fields `[Product]`, COUNT of `Uuid`, `Product` in `Internet`, `TV`, and a
   `contains` filter on `Sub Theme` (a key ending in `^`, such as `ONT^`, uses `startsWith`).

```
python3 analysis/calls/gen_calls_block.py --write
```

The generator checks nothing itself: confirm that, per product and month, the reasons add up to the pool
count and to the status total, and that the unresolved reasons add up to the Unresolved status.

HSIA is the `Internet` product (wireless home internet, `wHSIA`, is excluded). The issue keywords and their
groups are in `ISSUES` in the generator; a call can match more than one keyword.

## Unclassified rows are not a bigger sample

Checked 3 Dec 2026. The rows with no `Product` / `Issue` are mostly repeated copies of the same summaries, each copy
with its own `Uuid`: in October, 231,500 unclassified rows held 6,061 distinct `Call Summary` texts (11,956 distinct
across all 238,995 rows), and many of those are mobility calls, transfers or very short calls. Searching the
unclassified text for an issue adds almost nothing: "slow" matched 217 unclassified October rows but only 6 distinct
summaries, most of them copies of classified calls. If the unclassified rows are ever used, count distinct
`Call Summary`, never `Uuid`. A larger sample has to come from the data owner classifying more calls.
