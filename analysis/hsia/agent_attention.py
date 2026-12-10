"""For each agent-comment theme, how many mentions need attention and how many are routine (the agent only stating a check).

Usage: python3 agent_attention.py manifest.json [--write] [--show THEME]
manifest.json is the same as for light_levels.py: {"2026-09": {"layout": "sep", "files": [...]}, ...}. Only the agent's own text is read
(analysis/common/notes_parse.py drops the InSight payload), the theme keywords are the THEMES of analyze_hsia_notes.py, and the
classification is analysis/common/attention.py. Counts are tickets in the sample of rows read, so the useful figure is the share of
mentions that need attention. --write replaces the `const HSIA_ATTN = ` line in site/App.jsx. --show prints scrubbed example clauses.
"""
import json, re, sys, os, ast, collections, random
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(here, '..', 'common')); sys.path.insert(0, here)
import notes_parse as np_, attention as A
from light_levels import cols, LABEL

def load_themes():
    src = open(os.path.join(here, 'analyze_hsia_notes.py')).read()
    body = re.search(r'^THEMES = (\{.*?^\})', src, re.S | re.M).group(1)
    return ast.literal_eval(body)

def scrub(t):
    t = re.sub(r'\d{3}[- .]?\d{3}[- .]?\d{4}|\d{6,}', '#', t)
    return re.sub(r'\b(?:cx|customer)\s+[A-Z][a-z]+\b', 'cx', t)[:140]

def main():
    man = json.load(open(sys.argv[1])); months = sorted(man); themes = load_themes()
    show = sys.argv[sys.argv.index('--show') + 1] if '--show' in sys.argv else None
    res = {t: {'attn': [], 'routine': []} for t in themes}; rows_n = []; agent_n = []; ex = collections.defaultdict(list)
    for m in months:
        a = {t: 0 for t in themes}; r = {t: 0 for t in themes}; n = ag = 0
        for f in man[m]['files']:
            for row in json.load(open(f))['values']:
                n += 1
                c1, c2, c3, r1, r2, r3, notes, rt, dp = cols(man[m]['layout'], row)
                txt = np_.parse_note(notes)['agent']
                if not txt: continue
                ag += 1
                for t, pats in ((show, themes[show]),) if show else themes.items():
                    k, seg = A.classify_theme_detail(txt, t, pats)
                    if k == 'attention': a[t] += 1
                    elif k == 'routine': r[t] += 1
                    if show == t and k and len(ex[(m, k)]) < 300: ex[(m, k)].append(scrub(seg.strip()))
        for t in themes: res[t]['attn'].append(a[t]); res[t]['routine'].append(r[t])
        rows_n.append(n); agent_n.append(ag)
    if show:
        random.seed(1)
        for k in ('attention', 'routine'):
            pool = [x for m in months for x in ex[(m, k)]]
            print('\n==', show, k, len(pool))
            for x in random.sample(pool, min(25, len(pool))): print('  -', x)
        return
    out = {'months': months, 'labels': [LABEL[m[5:]] + ' ' + m[:4] for m in months], 'rows': rows_n, 'agentText': agent_n,
           'themes': [{'name': t, 'attn': v['attn'], 'routine': v['routine']} for t, v in res.items()]}
    line = 'const HSIA_ATTN = ' + json.dumps(out, separators=(',', ':')) + ';'
    if '--write' in sys.argv:
        p = os.path.join(here, '..', '..', 'site', 'App.jsx'); s = open(p).read()
        new, k = re.subn(r'^const HSIA_ATTN = .*;$', lambda m: line, s, flags=re.M)
        if k != 1: new, k = re.subn(r'^const HSIA_LIGHT = ', lambda m: line + '\n' + m.group(0), s, count=1, flags=re.M)
        assert k == 1; open(p, 'w').write(new); print('wrote HSIA_ATTN to site/App.jsx')
    else:
        for t in out['themes']:
            tot = [a + b for a, b in zip(t['attn'], t['routine'])]
            print(f"{t['name'][:48]:48s}", ' '.join(f"{a:5d}/{n:5d} ({100*a/max(1,n):4.0f}%)" for a, n in zip(t['attn'], tot)))

if __name__ == '__main__': main()
