#!/usr/bin/env python3
"""Roll the Looker ticket categories (LOOKER, LOOKER_EXTRA, OVERVIEW_ISSUES in site/App.jsx) to a new month.

Inputs (JSON, from the Churn Measurement 2026 workbook via get_values / get_spreadsheet):
  TV.json, SHS.json    'TV|SHS Looker Ticket Categories'!A3:AB1000 as {'values': [...]} or the bare list
  HSIA_grid.json       'HSIA Looker Ticket Categories'!A3:AB400 as a get_spreadsheet grid (rowData formattedValue)
  recat.json           {"all": {name: [23 values]}, "pfe": {name: [23 values]}} from the 'HSIA Recategorization Looker' tab
                       (Look 2158 'HSIA All' + Look 2188 'HSIA PFE'): HSIA volume is All plus PFE.
Usage: roll_looker.py <dir with the inputs> <App.jsx> <latest YYYY-MM>   (rewrites the three constants in place)

Rules (checked against the October 2026 figures that were on the dashboard):
 - TV and SHS: sum every Cat 3 row; TV leaves out the Pik TV product rows (minor line, excluded from the Looker categories).
 - topIssues: the 8 largest Category 1 > Category 2 issues in the latest month, with the same month a year earlier (a25) and the month before (prev).
 - rising / falling: the 3 largest month-over-month increases / decreases across all issues.
 - risers[<month>]: the largest percentage increase among issues with 100+ tickets the month before.
 - cats: the five largest Category 1 groups in the latest month (largest first) and 'Other categories'; HSIA stacks the four pain points.
 - OVERVIEW_ISSUES: [latest month, same month a year earlier] per issue group.
"""
import json, re, sys, subprocess, collections, os

d, app_path, latest = sys.argv[1], sys.argv[2], sys.argv[3]
MON = ['%d-%02d' % (y, m) for y in (2025, 2026) for m in range(1, 13)]
LBL = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
N = MON.index(latest) + 1                      # months in the series (Jan 2025 to latest)
cur, prv, ly = MON.index(latest), MON.index(latest) - 1, MON.index(latest) - 12
lab = lambda m: f"{LBL[int(m[5:7]) - 1]} {m[:4]}"


def num(x):
    try:
        return int(str(x).replace(',', '') or 0)
    except ValueError:
        return 0


def rows_of(v):
    v = v['values'] if isinstance(v, dict) else v
    hdr = v[0]
    ix = [hdr.index(m) for m in MON[:N]]
    out = []
    for r in v[1:]:
        r = r + [''] * (len(hdr) - len(r))
        if r[0] == 'Grand Total':
            continue
        out.append((r[0], r[1], r[2], [num(r[i]) for i in ix]))
    return out


def hsia_rows(path):
    g = json.load(open(path))['content']['sheets'][0]['data'][0]['rowData']
    cells = [[(c.get('formattedValue') or '') for c in (rw.get('values') or [])] for rw in g]
    hdr = cells[0]
    ix = [hdr.index(m) for m in MON[:N]]
    out = []
    for r in cells[1:]:
        r = r + [''] * (len(hdr) - len(r))
        if r[0] in ('Grand Total', ''):
            continue
        out.append((r[0], r[1], r[2], [num(r[i]) for i in ix]))
    return out


def issues_of(rows):
    iss = collections.defaultdict(lambda: [0] * N)
    for _, c1, c2, v in rows:
        k = f'{c1} › {c2}' if c2 else c1
        for i in range(N):
            iss[k][i] += v[i]
    return iss


def mover_rows(iss, grp):
    top = sorted(iss.items(), key=lambda kv: -kv[1][cur])[:8]
    ti = [{'issue': k, 'grp': grp(k), 'a26': v[cur], 'a25': v[ly], 'prev': v[prv]} for k, v in top]
    allr = [(k, v) for k, v in iss.items()]
    up = sorted(allr, key=lambda kv: -(kv[1][cur] - kv[1][prv]))[:3]
    dn = sorted(allr, key=lambda kv: (kv[1][cur] - kv[1][prv]))[:3]
    mk = lambda kv: {'issue': kv[0], 'grp': grp(kv[0]), 'a26': kv[1][cur], 'a25': kv[1][ly], 'prev': kv[1][prv], 'delta': kv[1][cur] - kv[1][prv]}
    r = [(k, round((v[cur] / v[prv] - 1) * 100, 1), v[prv], v[cur]) for k, v in allr if v[prv] >= 100 and v[cur] > v[prv]]
    r.sort(key=lambda t: -t[1])
    riser = {'issue': r[0][0], 'pct': r[0][1], 'from': r[0][2], 'to': r[0][3]} if r else None
    return ti, [mk(x) for x in up], [mk(x) for x in dn], riser


# ---- load what is on the dashboard
app = open(app_path).read()
a = app.index('const LOOKER = {'); b = app.index('\n};', a) + 3
open(os.path.join(d, '_lk.js'), 'w').write(app[a:b].replace('const LOOKER =', 'module.exports ='))
L = json.loads(subprocess.check_output(['node', '-e', "console.log(JSON.stringify(require(process.argv[1])))", os.path.join(d, '_lk.js')]).decode())
xa = app.index('const LOOKER_EXTRA = '); xb = app.index('\n', xa)
X = json.loads(app[xa + len('const LOOKER_EXTRA = '):xb].rstrip(';'))

OV = {}   # group -> {product: [latest, a year earlier]}
rec = json.load(open(os.path.join(d, 'recat.json')))
NAMES = ['Connection Instability & Disconnects', 'Slow Speeds', 'WiFi Coverage Gaps', 'Other']
GRP_H = {'Connection Instability & Disconnects': 'Connectivity', 'Slow Speeds': 'Speed', 'WiFi Coverage Gaps': 'WiFi', 'Other': 'Support'}

# ---------------- HSIA
hs = {n: [x + y for x, y in zip(rec['all'][n][:N], rec['pfe'][n][:N])] for n in NAMES}
hs_total = [sum(hs[n][i] for n in NAMES) for i in range(N)]
hrows = hsia_rows(os.path.join(d, 'HSIA_grid.json'))
hgrp = lambda k: 'Speed' if 'Slow Speeds' in k else ('WiFi' if k.startswith(('Wireless', 'Wi-Fi connection')) else 'Connectivity')
ti, up, dn, riser = mover_rows(issues_of(hrows), hgrp)
H = {'monthlyTotal': hs_total, 'topCat': {'name': NAMES[0], 'series': hs[NAMES[0]]}, 'catSource': 'recategorization', 'topIssues': ti, 'rising': up, 'falling': dn}
XH = {'cats': [{'name': n, 'series': hs[n]} for n in NAMES], 'risers': dict(X['HSIA']['risers'])}
if riser: XH['risers'][lab(latest)] = riser
for n in NAMES:
    OV.setdefault(GRP_H[n], {})['HSIA'] = [hs[n][cur], hs[n][ly]]

# ---------------- TV, SHS
def product(key, skip, support_names, grp_name):
    rows = [r for r in rows_of(json.load(open(os.path.join(d, key + '.json')))) if r[0] not in skip]
    iss = issues_of(rows)
    ti, up, dn, riser = mover_rows(iss, lambda k: grp_name(k))
    c1 = collections.defaultdict(lambda: [0] * N)
    for _, a1, _, v in rows:
        for i in range(N):
            c1[a1][i] += v[i]
    tot = [sum(c1[k][i] for k in c1) for i in range(N)]
    top5 = sorted(c1, key=lambda k: -c1[k][cur])[:5]
    cats = [{'name': k, 'series': c1[k]} for k in top5]
    cats.append({'name': 'Other categories', 'series': [tot[i] - sum(c1[k][i] for k in top5) for i in range(N)]})
    base = {'monthlyTotal': tot, 'topCat': {'name': top5[0], 'series': c1[top5[0]]}, 'topIssues': ti, 'rising': up, 'falling': dn}
    sup = [sum(c1[k][i] for k in support_names if k in c1) for i in (cur, ly)]
    return base, {'cats': cats, 'risers': None, 'riser': riser}, sup, tot, c1

stored_grp = {p: {t['issue']: t['grp'] for t in L[p]['topIssues'] + L[p]['rising'] + L[p]['falling']} for p in ('TV', 'SHS')}
SHS_SUP = ['Mobile App Self-Serve', 'CMS inquiry', 'Abandon', 'Webpage Portal Self-Serve', 'Repair appointment']
TV_SUP = ['Apps', 'Abandon', 'Mobile App']
tvb, tvx, tvsup, tvtot, _ = product('TV', {'Pik TV'}, TV_SUP, lambda k: 'Support' if k.split(' › ')[0] in TV_SUP else 'TV')
shb, shx, shsup, shtot, _ = product('SHS', set(), SHS_SUP, lambda k: 'Support' if k.split(' › ')[0] in SHS_SUP else 'SHS Hardware')
XT = {'cats': tvx['cats'], 'risers': dict(X['TV']['risers'])}; XS = {'cats': shx['cats'], 'risers': dict(X['SHS']['risers'])}
if tvx['riser']: XT['risers'][lab(latest)] = tvx['riser']
if shx['riser']: XS['risers'][lab(latest)] = shx['riser']
OV.setdefault('TV', {})['TV'] = [tvtot[cur] - tvsup[0], tvtot[ly] - tvsup[1]]
OV.setdefault('Support', {})['TV'] = tvsup
OV.setdefault('Support', {})['SHS'] = shsup
OV.setdefault('Support', {})['HSIA'] = [hs['Other'][cur], hs['Other'][ly]]
OV.setdefault('SHS Hardware', {})['SHS'] = [shtot[cur] - shsup[0], shtot[ly] - shsup[1]]

# ---------------- SH+ (Assure exports, not refreshed here): pad the series with null so they align with LOOKER_MONTHS
P = L['SH+']
pad = lambda s: s + [None] * (N - len(s))
P['monthlyTotal'] = pad(P['monthlyTotal']); P['topCat']['series'] = pad(P['topCat']['series'])
for c in P['cats']:
    c['series'] = pad(c['series'])

NEW = {'HSIA': H, 'TV': tvb, 'SHS': shb}
for k, v in NEW.items():
    L[k] = v
extra = {'HSIA': XH, 'TV': XT, 'SHS': XS}

# ---------------- write back
ORDER = ["Connectivity", "TV", "Speed", "WiFi", "Support", "SHS Hardware"]
j = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
def prod_text(k, v, comment):
    out = [f'  {json.dumps(k) if k == "SH+" else k}: {{', *[f'    // {c}' for c in comment]]
    for key in ('monthlyTotal', 'topCat', 'catSource'):
        if key in v:
            out.append(f'    {key}: {j(v[key])},')
    for key in ('topIssues', 'rising', 'falling'):
        out.append(f'    {key}: [' + ',\n      '.join(j(x) for x in v[key]).join(['\n      ', '\n    ']) + ']' + (',' if key != 'falling' or 'cats' in v else ''))
    if 'cats' in v:
        out.append(f'    cats: {j(v["cats"])},')
        out.append(f'    risers: {j(v["risers"])}')
    out.append('  }')
    return '\n'.join(out)
mon = lab(latest); prvl = lab(MON[prv]); lyl = lab(MON[ly])
C = {
 'HSIA': [f'Volume by customer pain point: HSIA Recategorization Looker tab, HSIA All (Look 2158) plus HSIA PFE (Look 2188), Jan 2025 - {mon}. The Looker tab',
          f'below is kept for issue-level context only. Issue rows: a26 = {mon}, a25 = {lyl}, prev = {prvl} (HSIA Looker Ticket Categories tab).',
          f'rising/falling: biggest month-over-month volume movers ({mon} vs {prvl}).'],
 'TV': [f'TV Looker Ticket Categories tab, Pik TV rows left out. a26 = {mon}, a25 = {lyl}, prev = {prvl}.'],
 'SHS': [f'SHS Looker Ticket Categories tab. a26 = {mon}, a25 = {lyl}, prev = {prvl}.'],
 'SH+': ['SH+ Assure tickets (Agent + Technician, de-duplicated on Trouble Ticket ID) from the SH+ Assure Ticket_Month CSVs,',
         f'Sep 2025 - Oct 2026 (earlier months are not reported; {mon} is not in yet and is null). Totals differ from the KPI scorecard\'s Call Tickets.',
         f'Issues are Trouble Code 2 › Trouble Code 3; categories are Trouble Code 2. a26 = Oct 2026, a25 = Oct 2025, prev = Sep 2026.'],
}
ordered = ['HSIA', 'TV', 'SHS', 'SH+']
new_looker = 'const LOOKER = {\n' + ',\n'.join(prod_text(k, L[k], C[k]) for k in ordered) + '\n};'
app = app[:a] + new_looker + app[b:]
# LOOKER_EXTRA
xa = app.index('const LOOKER_EXTRA = '); xb = app.index('\n', xa)
app = app[:xa] + 'const LOOKER_EXTRA = ' + j(extra) + ';' + app[xb:]
# OVERVIEW_ISSUES
oa = app.index('const OVERVIEW_ISSUES = ['); ob = app.index('\n];', oa) + 3
lines = []
for g in ORDER:
    cells = ', '.join(f'{p}: {j(OV.get(g, {}).get(p)) if OV.get(g, {}).get(p) is not None else "null"}' for p in ('HSIA', 'TV', 'SHS'))
    lines.append(f'  {{ grp: "{g}", {cells} }}')
app = app[:oa] + 'const OVERVIEW_ISSUES = [\n' + ',\n'.join(lines) + '\n];' + app[ob:]
open(app_path, 'w').write(app)
print('latest', mon, 'HSIA', H['monthlyTotal'][-2:], 'TV', tvb['monthlyTotal'][-2:], 'SHS', shb['monthlyTotal'][-2:])
print('OVERVIEW', json.dumps(OV))
print('HSIA top', [(t['issue'], t['a26']) for t in ti][:8]); print('TV top', [(t['issue'], t['a26'], t['a25'], t['prev']) for t in tvb['topIssues']][:4]); print('TV topCat', tvb['topCat']['name'], 'SHS topCat', shb['topCat']['name'])
print('risers', riser, tvx['riser'], shx['riser'])
