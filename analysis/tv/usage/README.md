# TV viewing and playback quality (By Platform, section 07)

Feeds `TV_USAGE` in `site/App.jsx`: the "Viewing and playback quality" section of TV > By Platform and the
`s06-*` sections of the MCP `platforms` page.

## Source

CPR Data connector, "TV product instance" datasource (LUID `232eb9ac-d181-4600-b8a9-623ec22cb9cf`,
BigQuery `product_instance.product_instance_tv_daily`). It holds the latest snapshot only (one
`Snapshot Date`, 1 to 2 days behind), with rolling 7, 15, 30 and 60 day totals per service. There is no
history, so save a pull each month if a monthly series is wanted.

What the fields turned out to hold (checked 3 Dec 2026):

- `Usage Platform W30D` (Mediaroom, Opus, Both, Inactive, null) is where the service watched in the window.
- Playing time, buffering time, startup errors and long rebuffering are reported by the OPUS player only.
  Times are in milliseconds (playing time matches the watch hours).
- `Reboot Cnt` is populated for Mediaroom set-top boxes only.
- The discontinuity and AV underrun sums and tiers, `Stb Reboot`, `Stb All` and `Stb Fctry Rst` are empty, and
  `Ticket Created` / `Dispatch Completed` are current-day only: not used.
- Field captions use an upper-case window suffix (`W30D`, `30D`), not the lower case shown in the catalog.

## Refresh

All queries filter `Status` = `Active`. Update `tv_usage_raw.json`, then run the generator.

1. `platform`: fields `[Equip Pltfrm Flag, Usage Platform W30D]`; COUNT of `Product Instance Id`; SUM of
   `Total Playing Time W30D`, `Total Buffering Time W30D`, `Startup Errors W30D`,
   `Total Long Rebuffering Interruptions W30D`, `Reboot Cnt 30D`, `Ttv Total / Live / Vod / Mediaroom / Opus
   Watch Hours W30D`.
2. `access`: fields `[Usage Platform W30D, Access Technology]` with the same measures (the Opus and Mediaroom
   rows are kept).
3. `windows`: fields `[Snapshot Date]`; the same sums for the 7D, 15D, 30D and 60D columns.
4. `dist`: fields `[Usage Platform W30D]`, COUNT of `Product Instance Id` and SUM of the measure, with a range
   filter (min and max are both required) on `Startup Errors W30D` (1+, 5+),
   `Total Long Rebuffering Interruptions W30D` (1+, 5+) and `Reboot Cnt 30D` (1+, 10+, 30+).

```
python3 analysis/tv/usage/gen_tv_usage_block.py --write
```

The generator stops if the platform rows do not add up to the active count or the access rows do not add up
to the platform rows.
