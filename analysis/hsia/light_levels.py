"""ONT light levels from the InSight payload against the Light Levels pass thresholds.

Usage: python3 light_levels.py manifest.json [--write]
manifest.json: {"2026-09": {"layout": "sep", "files": ["block1.json", ...]}, ...}. Each file is the `values` of a Google Sheets
get_values read of the weekly HSIA notes export, one row per ticket. Layouts: "nov" (columns E:M, Category 1 first), "oct" (B:M, Category 1
at index 3) and "sep" (B:N, ECID in index 3, Category 1 at index 4). Only whole rows are read, so the month is a sample of the export
(the script reports how many rows were read); the shares are of readings, not volumes.

Only InSight payload entries are read (WORKLOG_SUMMARY: [InSight Case Data]), never the agent's own text. Per ticket the first payload carrying
the readings is used: ONT Rx @ 1490nm (Down), OLT Rx @ 1310nm (Up) and Est Distance To OLT (metres).

Pass thresholds (Light Levels table supplied by the team; a reading passes when it is above the limit):
  DS received power (ONT Rx 1490nm):  distance <= 17.5 km pass > -25 dBm, distance > 17.5 km pass > -28 dBm
  US received power (OLT Rx 1310nm):  distance <= 17.5 km pass > -26 dBm, distance > 17.5 km pass > -30 dBm
Readings outside 0 to -60 dBm are an error value (for example -9597) and are counted but not scored.
--write replaces the `const HSIA_LIGHT = ` line in site/App.jsx.
"""
import json, re, sys, os, statistics, collections
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'common'))
import notes_parse as np_

RX = re.compile(r'ONT Rx @ 1490nm \(Down\):\s*(-?\d+(?:\.\d+)?)')
OLT = re.compile(r'OLT Rx @ 1310nm \(Up\):\s*(-?\d+(?:\.\d+)?)')
DIST = re.compile(r'Est Distance To OLT:\s*(\d+(?:\.\d+)?)')
LONG_M = 17500
FIBRE = ('ONT Not Ranged', 'Historical Data', 'Losing Sync', 'No Sync')
LABEL = {'01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr', '05': 'May', '06': 'Jun', '07': 'Jul', '08': 'Aug', '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec'}
valid = lambda v: v is not None and -60 <= v <= 0

def cols(layout, r):
    if layout == 'nov': r = r + [''] * 9; return r[:9]
    if layout == 'oct': r = r + [''] * 12; return r[3:12]
    r = r + [''] * 13; return r[4:13]          # sep

def fails(x):
    """-> (ds_fail, us_fail or None) or None when the ticket cannot be scored (no distance or an error value)."""
    if x['dist'] is None or not valid(x['rx']): return None
    long = x['dist'] > LONG_M
    ds = x['rx'] <= (-28 if long else -25)
    us = (x['olt'] <= (-30 if long else -26)) if valid(x['olt']) else None
    return ds, us

def month_block(layout, files):
    rows = tickets_payload = 0; recs = []; sentinel = 0
    for f in files:
        for r in json.load(open(f))['values']:
            rows += 1
            c1, c2, c3, r1, r2, r3, notes, rt, dp = cols(layout, r)
            rx = olt = dist = None; has = False
            for e in np_.entries(notes):
                if np_.is_insight(e):
                    has = True; d = e['details'].replace('&amp;', '&')
                    a, b, c = RX.search(d), OLT.search(d), DIST.search(d)
                    if a and rx is None: rx = float(a.group(1))
                    if b and olt is None: olt = float(b.group(1))
                    if c and dist is None: dist = float(c.group(1))
            tickets_payload += has
            if rx is not None:
                if not valid(rx) or (olt is not None and not valid(olt)): sentinel += 1
                recs.append({'c2': c2, 'c3': c3, 'rx': rx, 'olt': olt, 'dist': dist, 'disp': dp})
    sc = [(x, fails(x)) for x in recs]; sc = [(x, f) for x, f in sc if f]
    n = len(sc)
    pct = lambda a, b: round(100 * a / b, 2) if b else None
    ds_n = n; us = [(x, f) for x, f in sc if f[1] is not None]
    either = [(x, f) for x, f in sc if f[0] or f[1]]
    sev = sum(1 for x, f in sc if x['rx'] <= (-28 if x['dist'] > LONG_M else -25) - 3 or (valid(x['olt']) and x['olt'] <= (-30 if x['dist'] > LONG_M else -26) - 3))
    def dist_cls(sel):
        s = [(x, f) for x, f in sc if sel(x)]; u = [(x, f) for x, f in s if f[1] is not None]
        return {'n': len(s), 'ds': pct(sum(f[0] for x, f in s), len(s)), 'us': pct(sum(bool(f[1]) for x, f in u), len(u))}
    where = collections.Counter(x['c2'] for x, f in either)
    hist = [(x, f) for x, f in sc if x['c2'] == 'Historical Data']
    fib = [(x, f) for x, f in sc if x['c2'] in FIBRE]; oth = [(x, f) for x, f in sc if x['c2'] not in FIBRE]
    anyf = lambda s: sum(1 for x, f in s if f[0] or f[1])
    return {
        'rows': rows, 'payload': tickets_payload, 'readings': len(recs), 'scored': n, 'errors': sentinel,
        'ds': pct(sum(f[0] for x, f in sc), ds_n), 'us': pct(sum(bool(f[1]) for x, f in us), len(us)),
        'either': pct(len(either), n), 'both': pct(sum(1 for x, f in sc if f[0] and f[1]), n), 'severe': pct(sev, n),
        'rxMedian': round(statistics.median([x['rx'] for x, f in sc]), 1), 'oltMedian': round(statistics.median([x['olt'] for x, f in us]), 1),
        'short': dist_cls(lambda x: x['dist'] <= LONG_M), 'long': dist_cls(lambda x: x['dist'] > LONG_M),
        'failing': len(either), 'where': [[k, v] for k, v in where.most_common(5)],
        'histN': len(hist), 'histFail': pct(anyf(hist), len(hist)),
        'fibreN': len(fib), 'fibreFail': pct(anyf(fib), len(fib)), 'otherN': len(oth), 'otherFail': pct(anyf(oth), len(oth)),
        'dispatchFail': pct(sum(1 for x, f in either if x['disp'] == '1'), len(either)),
        'dispatchPass': pct(sum(1 for x, f in sc if not (f[0] or f[1]) and x['disp'] == '1'), n - len(either)),
    }

def main():
    man = json.load(open(sys.argv[1]))
    months = sorted(man)
    blocks = [month_block(man[m]['layout'], man[m]['files']) for m in months]
    out = {'months': months, 'labels': [LABEL[m[5:]] + ' ' + m[:4] for m in months], 'm': blocks}
    line = 'const HSIA_LIGHT = ' + json.dumps(out, separators=(',', ':')) + ';'
    if '--write' in sys.argv:
        p = os.path.join(os.path.dirname(__file__), '..', '..', 'site', 'App.jsx'); s = open(p).read()
        new, k = re.subn(r'^const HSIA_LIGHT = .*;$', lambda m: line, s, flags=re.M)
        if k != 1:   # first run: insert before HSIA_OSP_FLAGS comment
            new, k = re.subn(r'^// Hand-written read of HSIA_OSP', lambda m: line + '\n' + m.group(0), s, count=1, flags=re.M)
        assert k == 1; open(p, 'w').write(new); print('wrote HSIA_LIGHT to site/App.jsx')
    else:
        print(json.dumps(out, indent=1))

if __name__ == '__main__': main()
