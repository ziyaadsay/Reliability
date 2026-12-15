"""Customer sentiment for all of 2026 (Jan to Oct, November excluded), HSIA and TV.

Reads the monthly combined CF&R Core Products exports (raw/cfr_2026-MM.xlsx) and writes
year_survey.json, reusing the classifiers of analysis/hsia/analyze_hsia_survey.py and
analysis/tv/analyze_survey.py (their definitions are exec'd, their file loops are not run).
Months with no file come out as null: April (the file is over the
Drive connector's 10 MB download limit). July's extract has no verbatims or reliability
rating, so those measures are null for July. Unweighted counts. Raw files hold PII, never commit.
Usage: python3 analyze_year.py RAWDIR   (RAWDIR holds 01.xlsx ... 10.xlsx)
"""
import openpyxl, json, sys, os, re, collections
here = os.path.dirname(os.path.abspath(__file__))
raw = sys.argv[1]
H = open(os.path.join(here, '..', 'hsia', 'analyze_hsia_survey.py')).read().split('def z():')[0]
T = open(os.path.join(here, '..', 'tv', 'analyze_survey.py')).read().split("out = {'months'")[0]
hs, tv = {}, {}
exec(H, hs)
exec(T, tv)
MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']
n = len(MON)
nul = lambda: [None] * n
def pc(a, b): return round(a / b * 100, 1) if b else None

H_ = {'months': [f'{m} 2026' for m in MON], 'respondents': nul(), 'nps': nul(), 'bottom2': nul(), 'bottom2N': nul(), 'ratedN': nul(),
      'reasonBase': nul(), 'reasons': {t: nul() for t in hs['THEMES'] if not t.startswith('Positive')},
      'negVerbatim': nul(), 'verbBase': nul(), 'atRisk': nul(), 'unresolved': nul()}
T_ = {'months': H_['months'], 'respondents': nul(), 'verbBase': nul(), 'negVerbatim': nul(), 'issueBase': nul(),
      'issues': {k: nul() for k in tv['TV_ISSUE']}, 'themes': {k: nul() for k in tv['THEMES']}}

for mi in range(n):
    f = os.path.join(raw, f'{mi+1:02d}.xlsx')
    if not os.path.exists(f):
        continue
    ws = openpyxl.load_workbook(f, read_only=True, data_only=True).worksheets[0]
    it = ws.iter_rows(values_only=True)
    hdr = [str(h) if h is not None else '' for h in next(it)]
    ix = {h: i for i, h in enumerate(hdr)}
    g = lambda r, c: r[ix[c]] if c in ix else None
    has_v = 'v3' in ix
    # November's extract is shorter (no v1 / v6 general comments), so the all-comments polarity and theme shares are not comparable for it
    full = has_v and 'v1' in ix and 'v6' in ix
    hc = dict(resp=0, nps=collections.Counter(), p1a=collections.Counter(), rb=0, rs=collections.Counter(), vb=0, neg=0, p5=collections.Counter(), q10=collections.Counter())
    tc = dict(resp=0, vb=0, neg=0, ib=0, iss=collections.Counter(), th=collections.Counter())
    for r in it:
        sp = g(r, 'ServProduct')
        if sp == 1:
            hc['resp'] += 1
            for col, key in (('qnps', 'nps'), ('p1a', 'p1a'), ('p5', 'p5'), ('q10', 'q10')):
                v = g(r, col)
                if v is not None: hc[key][v] += 1
            if has_v:
                v3 = hs['clean'](g(r, 'v3'))
                if g(r, 'p1a') in (4, 5) and v3:
                    hc['rb'] += 1
                    for t in hs['classify_reason'](v3): hc['rs'][t] += 1
                texts = [t for t in (hs['clean'](g(r, c)) for c in hs['GENERAL']) if t] if full else []
                if texts:
                    hc['vb'] += 1
                    if hs['polarity'](' '.join(texts)) == 'negative': hc['neg'] += 1
        elif sp == 2:
            tc['resp'] += 1
            if has_v:
                texts = [t for t in (tv['clean'](g(r, c)) for c in tv['GENERAL']) if t] if full else []
                if texts:
                    j = ' | '.join(dict.fromkeys(texts)); tc['vb'] += 1
                    for th in tv['classify'](j): tc['th'][th] += 1
                    if tv['polarity'](j) == 'negative': tc['neg'] += 1
                desc = [tv['clean'](g(r, 'conta'))]
                if g(r, 'p1a') in (4, 5): desc.append(tv['clean'](g(r, 'v3')))
                desc = [d for d in desc if d]
                if desc:
                    tc['ib'] += 1
                    found = set()
                    for d in desc: found.update(tv['tv_issues'](d))
                    for k in found: tc['iss'][k] += 1
    H_['respondents'][mi] = hc['resp']
    tot = sum(hc['nps'].values())
    if tot:
        H_['nps'][mi] = round((sum(v for k, v in hc['nps'].items() if k in (9, 10)) - sum(v for k, v in hc['nps'].items() if k <= 6)) / tot * 100, 1)
    c5 = hc['p5']; t5 = sum(c5.values())
    H_['atRisk'][mi] = pc(c5[4] + c5[5], t5)
    c10 = hc['q10']; t10 = sum(c10.values())
    H_['unresolved'][mi] = pc(c10[3] + c10[4], t10)
    if has_v:
        rt = sum(hc['p1a'][k] for k in (1, 2, 3, 4, 5))
        H_['ratedN'][mi] = rt
        H_['bottom2N'][mi] = hc['p1a'][4] + hc['p1a'][5]
        H_['bottom2'][mi] = pc(hc['p1a'][4] + hc['p1a'][5], rt)
        H_['reasonBase'][mi] = hc['rb']
        for t in H_['reasons']: H_['reasons'][t][mi] = pc(hc['rs'][t], hc['rb'])
        if full:
            H_['verbBase'][mi] = hc['vb']; H_['negVerbatim'][mi] = pc(hc['neg'], hc['vb'])
            T_['verbBase'][mi] = tc['vb']; T_['negVerbatim'][mi] = pc(tc['neg'], tc['vb'])
        T_['issueBase'][mi] = tc['ib']
        for k in T_['issues']: T_['issues'][k][mi] = pc(tc['iss'][k], tc['resp'])
        if full:
            for k in T_['themes']: T_['themes'][k][mi] = pc(tc['th'][k], tc['resp'])
    T_['respondents'][mi] = tc['resp']
    print(MON[mi], 'HSIA', hc['resp'], 'rb', hc['rb'], '| TV', tc['resp'], flush=True)
json.dump({'hsia': H_, 'tv': T_}, open(os.path.join(here, 'year_survey.json'), 'w'), indent=1)
