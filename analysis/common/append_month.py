#!/usr/bin/env python3
"""Append one month to the HSA / TVA notes-analysis block without re-parsing the earlier months.

The notes pages (site/App.jsx, `HSA` and `TVA`) carry one value per month for each table row. When a new
month's export arrives and the earlier months' raw exports are not to hand, this script takes the block that is
already in App.jsx (as JSON) and the new month's analysis (analyze_notes.py / analyze_hsia_notes.py run with
MONTHS = [that month]) and adds the month as one more column.

  python3 append_month.py hsia prev_hsa.json hsia_notes_analysis.json 2026-11 29.18 > new_hsa.json
  python3 append_month.py tv   prev_tva.json notes_analysis.json      2026-11 29.17 > new_tva.json
  python3 append_month.py tv   prev_tva.json notes_analysis.json      2026-11 30 final > new_tva.json   (month complete)

prev_*.json is the constant from App.jsx as JSON ({months, tickets, ...}). The last argument is the number of
days the new month covers (a partial month: whole days plus the fraction the last day is of an average day).
It is written to `days` with `partialLast`, and the new column's `pct` is the per-day change against the month
before. Movers (rising / falling) compare the two months they were computed on and are not recomputed.
Rerun with the final export and the full number of days when the month is complete."""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from insight_report import to_block

MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
DAYS_IN = {1: 31, 2: 28, 3: 31, 4: 30, 5: 31, 6: 30, 7: 31, 8: 31, 9: 30, 10: 31, 11: 30, 12: 31}

kind, prev_p, ana_p, month, days = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5])
FINAL = len(sys.argv) > 6 and sys.argv[6] == 'final'   # the month is complete: compare whole months, no month-to-date marker
P = json.load(open(prev_p))
N = json.load(open(ana_p))
assert N['months'] == [month], N['months']
T = P['tickets']
n_prev = len(P['months'])
prev_days = P.get('days') or [DAYS_IN[MON.index(m[:3]) + 1] for m in P['months']]
missing = []


def per_day_pct(prev_v, new_v):
    """Change in the per-day rate, new month against the one before (None when there is no base)."""
    a, b = prev_v, new_v
    if not a or a <= 0 or b is None:
        return None
    if FINAL:
        return round((b / a - 1) * 100, 1)
    return round(((b / days) / (a / prev_days[-1]) - 1) * 100, 1)


def look(tbl, name, where):
    v = tbl.get(name)
    if v is None:
        missing.append(f'{where}: {name}')
        return 0
    return v[0]


def add_rows(rows, tbl, where, skip_pct=False):
    for r in rows:
        nv = look(tbl, r['name'], where)
        r['v'] = list(r['v']) + [nv]
        if not skip_pct and 'pct' in r:
            r['pct'] = per_day_pct(r['v'][-2], nv)


# ---- headline series
P['months'] = P['months'] + [f"{MON[int(month[5:7]) - 1]} {month[:4]}"]
P['days'] = prev_days + [round(days, 2)]
if FINAL:
    P.pop('partialLast', None)
else:
    P['partialLast'] = True
T['total'] = list(T['total']) + [N['total'][month]]

if kind == 'hsia':
    add_rows(T['c1'], N['agent_c1'], 'c1')
    add_rows(T['agentCat'], N['agent_c12_top'], 'agentCat')
else:
    add_rows(T['agentCat'], N['agent_c1'], 'agentCat')
add_rows(T['techR1'], N['tech_r1'], 'techR1', skip_pct=True)
add_rows(T['themes'], N['agent_themes'], 'themes')
add_rows(T['devices'], N['devices'], 'devices')
if kind == 'hsia':
    add_rows(T['access'], N['access_mentions'], 'access')
else:
    add_rows(T['platform'], N['platform_mentions'], 'platform')
add_rows(T['fixes'], N['tech_fix_themes'], 'fixes')
T['fixes'].sort(key=lambda r: -r['v'][-1])

# ---- divergence, closure, determination
D = T['divergence']
dv, fv = N['divergence'][month], N['divergence_fieldvisit'][month]
row = {'alignment': dv['alignment_pct'], 'nofault': dv['nofault_pct'], 'reattribution': dv['reattribution_pct'], 'closed': dv['closed']}
if kind == 'hsia':
    row['nontelus'] = dv['nontelus_pct']
D['all'] = list(D['all']) + [row]
D['field'] = list(D['field']) + [{'alignment': fv['alignment_pct'], 'nofault': fv['nofault_pct'], 'nontelus': fv['nontelus_pct'],
                                  'reattribution': fv['reattribution_pct'], 'visits': fv.get('visits', fv.get('closed'))}]
D['perCat'] = sorted([{'cat': k, 'n': v['n'], 'alignment': v['alignment_pct'], 'nofault': v['nofault_pct'], 'techTop': [t[0] for t in v['tech_top'][:2]]}
                      for k, v in dv['per_cat'].items() if kind == 'hsia' or v['n'] >= 500], key=lambda r: -r['n'])
D['perCatField'] = sorted([{'cat': k, 'n': v['n'], 'alignment': v['alignment_pct'], 'nofault': v['nofault_pct'], 'nontelus': v['nontelus_pct'],
                            'techTop': v['tech_top'][0][0]} for k, v in fv['per_cat'].items()], key=lambda r: -r['n'])
cm = N['closure_mix'][month]
c = {'tickets': cm['tickets'], 'field_visit_pct': cm['field_visit_pct'], 'agent_education_closure_pct': cm['agent_education_closure_pct']}
if kind == 'hsia':
    c['no_closure_code_pct'] = cm['no_closure_code_pct']
T['closure'] = list(T['closure']) + [c]
td = N['tech_determination'][month]
T['determination'] = list(T['determination']) + [[td.get('TELUS caused', 0), td.get('Non-TELUS caused', 0)]]
T['commentCoverage'] = list(T['commentCoverage']) + [N['comment_coverage'][0]]

# ---- HSIA: where closures land (latest month)
if kind == 'hsia':
    AD = [r['agent'] for r in T['domainMix']]
    mix = N['domain_mix'][month]
    T['domainMix'] = [{'agent': a, 'n': sum(mix.get(a, {}).values()), 'v': [mix.get(a, {}).get(t, 0) for t in T['closureDomains']]} for a in AD]

# ---- InSight blocks: add the month's entries to each series
flags_hsia = ['ont_down', 'outage', 'pending_order', 'no_sync', 'losing_sync', 'low_train_rate', 'loop_disqualified', 'rx_out_of_range', 'rx_marginal', 'gw_fw_outdated']
flags_tv = ['outage', 'stb_errors', 'stb_unregistered', 'pending_order', 'gw_fw_outdated', 'ont_down']
nb = to_block(N, [month], flags_hsia if kind == 'hsia' else flags_tv)
I = T['insight']
I['coverage'] = list(I['coverage']) + nb['coverage']
by = {f['name']: f for f in nb['findings']}
for f in I['findings']:
    g = by.get(f['name'])
    f['v'] = list(f['v']) + (g['v'] if g else [None])
    f['n'] = list(f['n']) + (g['n'] if g else [None])
tv_by = {t['theme']: t for t in nb['themeVs']}
for t in I['themeVs']:
    g = tv_by.get(t['theme'])
    t['v'] = list(t['v']) + (g['v'] if g else [None])

json.dump(P, sys.stdout, separators=(',', ':'), ensure_ascii=False)
if missing:
    print('NOT FOUND in the new analysis (set to 0): ' + '; '.join(missing), file=sys.stderr)
