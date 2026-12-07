# HSIA telemetry (HSIA > Telemetry)

Feeds `HSIA_TELE` in `site/App.jsx` (HSIA Telemetry page) and the MCP `telemetry` page for HSIA.

## Source

CPR Data connector, "Internet product instance" datasource (LUID `05e6579a-28b6-46e2-a782-d83483db0f98`, BigQuery
`product_instance.product_instance_internet_daily`). One snapshot per day since Dec 2024 (about 2.35M instances each),
every line carrying rolling 7, 15, 30 and 60 day measures. The newest snapshot is incomplete (30 day measures null), so
the last complete day is used (4 Dec 2026 for the Dec 2026 pull). Field captions are those of `get_datasource_fields`
(`cc_qoe_*` fields did not resolve and are not used). A categorical filter with several `Snapshot Date` values fails
(DATE against TIMESTAMP); use a `range` filter with `min` and `max`.

## Queries

All use `query_datasource`, a range filter on `Snapshot Date` (2026-01-01 to the day after the snapshot) and group by
`Snapshot Date` unless stated. Save each result as a TSV (the connector writes big results to a file; pad a query with
extra AVG measures if the output would otherwise print inline).

1. `wifi.tsv`: COUNT of `Product Instance Id`; AVG of `Avg Rssi Db 30D`, `Avg Throughput Mbps 30D`, `Avg Latency Ms 30D`,
   `Poor Cov Hours Pct 30D`, `Poor Cntvy Hours Pct 30D`, `Stn Qty 30D`, `Extender Qty 30D`, `Total Outage Count 30D`,
   `Sum Outage Duration Minute 30D`, `Total Reboot Count 30D`.
2. `optics.tsv` (filter `Access Technology` = `Fibre - FIFA`): COUNT; AVG of `Gpone Pe Ont Ds Rx Power`,
   `Gpone Pe Ont Us Rx Power`, `Gpone Pon Op Rx Power Ds`, `Gpone Pon Op Rx Power Us`, `Gpone Pe Ont Ds Attenuation`,
   `Gpone Pe Ont Us Attenuation`, `Gpone Pon Op Tx Power Ds`, `Gpone Pon Op Tx Power Us`, `Gpone Pon Op Temperature Ont`,
   `Gpone Pon Op Temperature Olt`, `Gpone Pe Ont Range Meters`, `Gpone Pe Ont Average Retrain`.
3. `linkstab.tsv` (fibre): AVG of `Gpone Link Normal Pct 30D`, `... Normal Days 30D`, `... Degraded Days 30D`,
   `... Severely Degraded Days 30D`, `... Interrupted Days 30D`, `... Unknown Days 30D`, `Gpone Bit Error Ds 30D Rate`,
   `Gpone Bit Error Us 30D Rate`, then the quantity and bandwidth fields (the bandwidth and change-from-baseline columns are empty recently).
4. `copper.tsv`: group by `Snapshot Date` and `Access Technology` (`Copper`, `Bonded Copper`): COUNT; AVG of
   `Copper Stability Pct 30D`, `Dsm Stable Days 30D`, `Dsm Very Stable Days 30D`, `Dsm Unstable Days 30D`,
   `Dsm Very Unstable Days 30D`, `Dsm Reinit Qty 30D`, `Dsm Cv Nend Qty 30D`, `Dsm Cv Fend Qty 30D`, `Est Loop Len Avg 30D`.
5. `misc.tsv`: SUM of `Net Activation Count`, `Net Deactivation Count`, `Net Addition Count`, `Ticket Created`,
   `Dispatch Initiated`, `Dispatch Completed`; AVG of `Stn Qty`, `Extender Qty`, `Avg Rssi 5Ghz Db 30D`, `Avg Rssi 24Ghz Db 30D`,
   `Avg Throughput Mbps 5Ghz 30D`, `Avg Throughput Mbps 24Ghz 30D`, `Avg Latency 5Ghz Ms 30D`, `Avg Latency 24Ghz Ms 30D`,
   `Poor Cov 5Ghz Day 30D`, `Poor Cov 24Ghz Day 30D`, `Usage Dl Qty 30D`, `Usage Ul Qty 30D`, `Days Of Tenure`, `Max Outage Duration Minute 30D`.
6. `thr_ont.tsv`, `thr_olt.tsv` (fibre): COUNT plus padding measures with a numeric range filter `Gpone Pe Ont Ds Rx Power`
   -100 to -25 and `Gpone Pon Op Rx Power Us` -100 to -24. `outage1.tsv`, `reboot5.tsv` (all lines): the same with `Total Outage Count 30D` 1 to 100000 and
   `Total Reboot Count 30D` 5 to 100000.
7. Distributions (fibre), split into date ranges of at most 1,000 rows: `lq1.tsv`, `lq2.tsv`, `lq3.tsv`: fields `[Snapshot Date, Gpone Pe Ont Link Quality Description]`,
   COUNT plus AVG padding (the last file must start by 10 Oct and carry `Total Outage Count 30D`, `Total Reboot Count 30D`, `Avg Rssi Db 30D`, `Avg Throughput Mbps 30D`,
   `Avg Latency Ms 30D`, `Sum Outage Duration Minute 30D`, `Gpone Pe Ont Ds Rx Power` in that order: it feeds the latest class profile). `fault1.tsv`, `fault2.tsv`: fields
   `[Snapshot Date, Gpone Pe Ont Fault Description]`, categorical filter on the six fault values (no `NO_FAULT_FOUND`, `UNKNOWN`), COUNT plus the same padding.
8. `latest.json`: one-day breakdowns (categorical `Snapshot Date` = the snapshot) by `Ont Model`, `Main Device Modelname`, `Province State Code` and `Access Technology`
   with COUNT and AVG of the 30 day measures, written as `ontModels`, `gateways`, `provinces`, `accessTech` lists (see the generator for the keys).

```
python3 analysis/hsia/telemetry/gen_hsia_telemetry_block.py <dir> > hsia_tele_block.js
```

Replace the `const HSIA_TELE = ` line in `site/App.jsx` and review `T['notes']` in the generator: it lists the level shifts seen in the source (29 Apr to 30 May Wi-Fi and outage basis,
1 Sep link quality coverage, 31 Oct definition change) and must be extended if a new one appears.
