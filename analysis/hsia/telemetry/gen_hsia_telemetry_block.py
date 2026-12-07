#!/usr/bin/env python3
"""HSIA telemetry: build the HSIA_TELE constant for site/App.jsx from saved CPR Data query outputs.

Source: CPR Data connector, "Internet product instance" datasource (LUID 05e6579a-28b6-46e2-a782-d83483db0f98,
BigQuery product_instance.product_instance_internet_daily). One snapshot per day since Dec 2024, about 2.35M
instances per snapshot, with rolling 7/15/30/60 day measures per instance. The queries are listed in README.md; each
is saved as a tab-separated file (query_datasource output) in one directory:

  wifi.tsv optics.tsv linkstab.tsv copper.tsv misc.tsv thr_ont.tsv thr_olt.tsv outage1.tsv reboot5.tsv
  lq1.tsv lq2.tsv lq3.tsv fault1.tsv fault2.tsv   (daily distributions, split by date range)
  latest.json  (latest-snapshot breakdowns by ONT model, gateway model, province and access technology)

Usage: gen_hsia_telemetry_block.py <dir> > hsia_tele_block.js   (then replace the `const HSIA_TELE = ` line)

Series are sampled weekly (every 7th day back from the last complete snapshot). 30-day measures on the snapshot of
a date describe the 30 days to that date, so a weekly sample loses nothing visible. Monthly values are the last
snapshot of the month. Operational counts (tickets created, dispatches, net adds and deacts) are summed per month
from the daily rows.
"""
import json, os, sys, datetime as dt

D = sys.argv[1]
LAST = dt.date(2026, 12, 4)   # the 5 Dec rows are incomplete (null 30-day measures)
FIRST = dt.date(2026, 1, 1)


def rd(f):
    L = open(os.path.join(D, f)).read().split('\n')
    i = [k for k, l in enumerate(L) if l.startswith('Snapshot Date')][0]
    H = L[i].split('\t')
    return H, [l.split('\t') for l in L[i + 1:] if l.strip()]


def num(x):
    try:
        return None if x in ('null', '', None) else float(x)
    except ValueError:
        return None


def daily(f, col, key=None):
    """{date: value} for one column; key = (column index, value) filter for long-form files."""
    H, R = rd(f)
    out = {}
    for r in R:
        if key and r[key[0]] != key[1]:
            continue
        out[r[0]] = num(r[col])
    return out


def long_form(files, cat_col, val_col):
    """{date: {category: value}} for a [Snapshot Date, category, measures...] file set, later files override earlier."""
    out = {}
    for f in files:
        H, R = rd(f)
        for r in R:
            out.setdefault(r[0], {})[r[cat_col]] = num(r[val_col])
    return out


weeks = []
d = LAST
while d >= FIRST + dt.timedelta(days=0):
    weeks.append(d)
    d -= dt.timedelta(days=7)
weeks = [x.isoformat() for x in sorted(weeks)]
month_ends = []
for m in range(1, 13):
    nxt = dt.date(2026, m + 1, 1) if m < 12 else dt.date(2027, 1, 1)
    e = min(nxt - dt.timedelta(days=1), LAST)
    month_ends.append(e.isoformat())


def rnd(v, n=2):
    return None if v is None else round(v, n)


def wk(series, n=2):
    return [rnd(series.get(w), n) for w in weeks]


def mo(series, n=2):
    return [rnd(series.get(m), n) for m in month_ends]


def pack(series, n=2):
    return {'w': wk(series, n), 'm': mo(series, n)}


def ratio(num_s, den_s, scale=100.0):
    return {k: (num_s[k] / den_s[k] * scale if num_s.get(k) is not None and den_s.get(k) else None) for k in num_s}


T = {'weeks': weeks, 'monthEnds': month_ends}
all_n = daily('wifi.tsv', 1)
fibre_n = daily('optics.tsv', 1)
T['counts'] = {'all': pack(all_n, 0), 'fibre': pack(fibre_n, 0)}

# ---- fibre optics
o = {'ontRxDs': 2, 'ontRxUs': 3, 'oltRxDs': 4, 'oltRxUs': 5, 'ontAttDs': 6, 'ontAttUs': 7, 'oltTxDs': 8, 'oltTxUs': 9, 'ontTemp': 10, 'oltTemp': 11, 'range': 12, 'retrain': 13}
T['optics'] = {k: pack(daily('optics.tsv', c), 3 if k == 'retrain' else 2) for k, c in o.items()}
T['optics']['lowOntRxPct'] = pack(ratio(daily('thr_ont.tsv', 1), fibre_n), 2)
T['optics']['lowOltRxPct'] = pack(ratio(daily('thr_olt.tsv', 1), fibre_n), 2)
T['optics']['lowOntRxOutages'] = pack(daily('thr_ont.tsv', 2), 2)   # avg outages in 30 days among ONTs below -25 dBm

# ---- link stability (fibre)
l = {'normalPct': 1, 'normalDays': 2, 'degradedDays': 3, 'severeDays': 4, 'interruptedDays': 5, 'unknownDays': 6, 'bitErrDs': 7, 'bitErrUs': 8}
T['stability'] = {k: pack(daily('linkstab.tsv', c), 3 if k.startswith('bitErr') else 2) for k, c in l.items()}

# ---- link quality classes (share of fibre instances) and faults
LQ = ['NORMAL', 'DEGRADED', 'SEVERELY_DEGRADED', 'SERVICE_INTERRUPTED', 'UNKNOWN', 'null']
lq = {}
for f in ['lq1.tsv', 'lq2.tsv', 'lq3.tsv']:
    H, R = rd(f)
    for r in R:
        lq.setdefault(r[0], {})[r[1]] = num(r[2])
lq_share = {}
for k in LQ:
    s = {}
    for dte, row in lq.items():
        tot = sum(v for v in row.values() if v)
        s[dte] = (row.get(k) / tot * 100) if row.get(k) is not None and tot else None
    lq_share[k] = s
T['linkQuality'] = {k: pack(lq_share[k], 2) for k in LQ}
FT = ['MILD_CONNECTOR_ISSUE', 'SEVERE_CONNECTOR_ISSUE', 'FIBER_CUT', 'FAULTY_ONT', 'FAULTY_ONT_IN_PON']
fa = {}
for f in ['fault1.tsv', 'fault2.tsv']:
    H, R = rd(f)
    for r in R:
        fa.setdefault(r[0], {})[r[1]] = num(r[2])
T['faults'] = {k: pack({dte: (row.get(k) / fibre_n[dte] * 100 if row.get(k) is not None and fibre_n.get(dte) else None) for dte, row in fa.items()}, 3) for k in FT}
T['faultCounts'] = {k: pack({dte: row.get(k) for dte, row in fa.items()}, 0) for k in FT}

# ---- profile of each link quality class on the latest snapshot (outages, reboots, speed and latency)
H, R = rd('lq3.tsv')
prof = {}
for r in R:
    if r[0] == LAST.isoformat():
        prof[r[1]] = {'n': int(float(r[2])), 'outages': rnd(num(r[3]), 2), 'reboots': rnd(num(r[4]), 2), 'rssi': rnd(num(r[5]), 1), 'tput': rnd(num(r[6]), 0), 'lat': rnd(num(r[7]), 1), 'outMin': rnd(num(r[8]), 1), 'dsRx': rnd(num(r[9]), 1), 'normPct': rnd(num(r[11]), 1)}
T['lqProfile'] = prof
H, R = rd('fault2.tsv')
fprof = {}
for r in R:
    if r[0] == LAST.isoformat():
        fprof[r[1]] = {'n': int(float(r[2])), 'outages': rnd(num(r[3]), 2), 'reboots': rnd(num(r[4]), 2), 'tput': rnd(num(r[6]), 0), 'lat': rnd(num(r[7]), 1), 'dsRx': rnd(num(r[8]), 1)}
T['faultProfile'] = fprof

# ---- copper
cu = {}
for tech, key in (('Copper', 'copper'), ('Bonded Copper', 'bonded')):
    sel = lambda c: daily('copper.tsv', c, key=(1, tech))
    reinit = {a: (v if a >= '2026-01-05' else None) for a, v in sel(8).items()}   # 1 to 4 Jan carry a one-off spike (about 230 per line against 5)
    cu[key] = {'n': pack(sel(2), 0), 'stabilityPct': pack(sel(3)), 'unstableDays': pack(sel(6), 3), 'veryUnstableDays': pack(sel(7), 3), 'reinit': pack(reinit, 1), 'cvNend': pack(sel(9), 0), 'cvFend': pack(sel(10), 0), 'loop': pack(sel(11), 0)}
T['copper'] = cu

# ---- Wi-Fi and home network
w = {'rssi': 2, 'tput': 3, 'lat': 4, 'poorCov': 5, 'poorCntvy': 6}
T['wifi'] = {k: pack(daily('wifi.tsv', c)) for k, c in w.items()}
b = {'rssi5': 9, 'rssi24': 10, 'tput5': 11, 'tput24': 12, 'lat5': 13, 'lat24': 14, 'poorCov5': 15, 'poorCov24': 16}
for k, c in b.items():
    T['wifi'][k] = pack(daily('misc.tsv', c))
def gap_mask(series):
    """Blank the days where the daily device count collapsed (collection gaps, such as 29 Apr to 1 May and the last row)."""
    vals = sorted(v for v in series.values() if v)
    med = vals[len(vals) // 2]
    return {a: (v if v and v > 0.6 * med else None) for a, v in series.items()}


stn = gap_mask(daily('misc.tsv', 7))
ext = gap_mask(daily('misc.tsv', 8))
T['wifi']['stn'] = pack(stn)
T['wifi']['ext'] = pack(ext, 3)

# ---- outages and reboots
T['outages'] = {'avg': pack(daily('wifi.tsv', 9), 3), 'avgMin': pack(daily('wifi.tsv', 10)), 'maxMin': pack(daily('misc.tsv', 20)), 'reboots': pack(daily('wifi.tsv', 11), 3),
                'withOutagePct': pack(ratio(daily('outage1.tsv', 1), all_n)), 'reboot5Pct': pack(ratio(daily('reboot5.tsv', 1), all_n), 3)}

# ---- operations and base movement (monthly sums from the daily rows)
H, R = rd('misc.tsv')
mon = {}
for r in R:
    dte = r[0]
    if dte > LAST.isoformat():
        continue
    m = int(dte[5:7]) - 1
    a = mon.setdefault(m, [0, 0, 0, 0, 0, 0, 0])
    for i in range(6):
        a[i] += num(r[1 + i]) or 0
    a[6] += 1
T['ops'] = {'days': [mon[m][6] for m in range(12)], 'netActivation': [int(mon[m][0]) for m in range(12)], 'netDeact': [int(mon[m][1]) for m in range(12)], 'netAdd': [int(mon[m][2]) for m in range(12)],
            'tickets': [int(mon[m][3]) for m in range(12)], 'dispatchInit': [int(mon[m][4]) for m in range(12)], 'dispatchDone': [int(mon[m][5]) for m in range(12)]}
T['tenure'] = pack(daily('misc.tsv', 19), 0)

T['notes'] = [
    {'d': '2026-04-29', 'to': '2026-05-30', 't': 'Wi-Fi signal, latency and outage-minute averages shift between late April and the end of May. The 30-day windows roll over a collection gap on 29 Apr to 1 May (the daily device count halves) and a change in the daily measures, so read it as a change of basis, not a change in customer experience.', 'k': ['wifi', 'outages']},
    {'d': '2026-09-01', 't': 'Fibre link quality coverage widens: instances with no link quality reading fall from about 8% to 3% and the classified shares rise to match.', 'k': ['linkQuality']},
    {'d': '2026-10-31', 't': 'On 31 Oct the average ONT retrain rate falls from about 0.59 to 0.04 and severely degraded and service interrupted instances roughly halve in a single day, which points to a definition change in the source rather than a network change.', 'k': ['optics', 'linkQuality', 'faults']},
    {'d': '2026-01-01', 'to': '2026-01-04', 't': 'Copper DSL reinit counts for 1 to 4 Jan carry a one-off spike and are left out.', 'k': ['copper']}]
T['latest'] = json.load(open(os.path.join(D, 'latest.json')))
T['source'] = 'CPR Data connector, Internet product instance datasource (product_instance_internet_daily)'
T['pulled'] = '2026-12-07'
T['snapshot'] = LAST.isoformat()
print('const HSIA_TELE = ' + json.dumps(T, ensure_ascii=False, separators=(',', ':')) + ';')
