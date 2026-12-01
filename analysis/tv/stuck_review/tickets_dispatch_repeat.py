import pickle,collections,re,json,datetime,sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','common'))
from notes_parse import parse_note
rows=pickle.load(open('rows_dd.pkl','rb'))
M=['2026-07','2026-08','2026-09','2026-10','2026-11']
DAYS=[31,31,30,30,30]  # Oct export ends on the 30th
mi=lambda r:M.index(r['date'][:7])
C3={'One STB Affected':'one','All STBs Affected':'all','Multiple STBs Affected':'multi'}
for r in rows:
    r['stuck']=r['c2']=='Stuck on Initializing' and r['c1']=='STB No Boot'
    r['d']=('WFM' in r['notes']) if r['disp']=='' else r['disp'] in('1','1.0')
    r['k3']=C3.get(r['c3'],'other')
S=[r for r in rows if r['stuck']]
out={'months':M,'days':DAYS}
z=lambda:[0]*5
tot=z();dtot=z();nb=z();nbd=z()
st={k:z() for k in('one','all','multi','other','total')}; sd={k:z() for k in('one','all','multi','other','total')}
for r in rows:
    i=mi(r); tot[i]+=1; dtot[i]+=r['d']
    if r['c1']=='STB No Boot': nb[i]+=1; nbd[i]+=r['d']
    if r['stuck']:
        st[r['k3']][i]+=1; st['total'][i]+=1
        if r['d']: sd[r['k3']][i]+=1; sd['total'][i]+=1
out.update(tickets=tot,dispatched=dtot,stbNoBoot=nb,stbNoBootDisp=nbd,stuck=st,stuckDisp=sd)
# other No Boot sub-categories
sub=collections.defaultdict(z); subd=collections.defaultdict(z)
for r in rows:
    if r['c1']=='STB No Boot': sub[r['c2']][mi(r)]+=1; subd[r['c2']][mi(r)]+=r['d']
out['noBootSubs']={k:{'v':v,'d':subd[k]} for k,v in sorted(sub.items(),key=lambda kv:-sum(kv[1])) if sum(v)>300}
# daily
d0=datetime.date(2026,7,1); nd=(datetime.date(2026,11,30)-d0).days+1
daily={k:[0]*nd for k in('tickets','stuck','all','multi','one','disp','dispAll')}
for r in rows:
    try: j=(datetime.date.fromisoformat(r['date'])-d0).days
    except: continue
    if not 0<=j<nd: continue
    daily['tickets'][j]+=1
    if r['stuck']:
        daily['stuck'][j]+=1
        if r['k3'] in daily: daily[r['k3']][j]+=1
        if r['d']: daily['disp'][j]+=1; daily['dispAll'][j]+= r['k3']=='all'
miss=(datetime.date(2026,10,31)-d0).days
for k in daily: daily[k][miss]=None
out['daily']=daily
# resolution codes for stuck
rc=collections.defaultdict(z); rcd=collections.defaultdict(z)
for r in S:
    k=(r['r1'] or '(none)')+' › '+(r['r2'] or '-')+' › '+(r['r3'] or '-')
    (rcd if r['d'] else rc)[k][mi(r)]+=1
out['resNoDispatch']=sorted(([k,v] for k,v in rc.items()),key=lambda kv:-sum(kv[1]))[:18]
out['resDispatch']=sorted(([k,v] for k,v in rcd.items()),key=lambda kv:-sum(kv[1]))[:18]
# repeats by NCID (Sep-Nov)
byc=collections.defaultdict(list)
for r in rows:
    if r['ncid'] and r['date']>='2026-09-01':
        byc[r['ncid'].split('.')[0]].append(r)
for v in byc.values(): v.sort(key=lambda r:r['date'])
dd=lambda a,b:(datetime.date.fromisoformat(b)-datetime.date.fromisoformat(a)).days
rep={}
custS={c:[r for r in v if r['stuck']] for c,v in byc.items()}
custS={c:v for c,v in custS.items() if v}
dist=collections.Counter(min(len(v),5) for v in custS.values())
rep['customers']=len(custS); rep['tickets']=sum(len(v) for v in custS.values()); rep['dist']=dict(sorted(dist.items()))
rep['ticketsFromRepeatCustomers']=sum(len(v) for v in custS.values() if len(v)>1)
# per-month: stuck tickets with a previous stuck ticket within 7 / 30 days; with any previous TV ticket within 30 days; followed by a later stuck ticket within 30 days
pm={m:collections.Counter() for m in M[2:]}
gaps=[]
for c,v in byc.items():
    for idx,r in enumerate(v):
        if not r['stuck']: continue
        m=r['date'][:7]; pm[m]['n']+=1; pm[m]['n_'+r['k3']]+=1
        prevS=[p for p in v[:idx] if p['stuck']]; prevAny=v[:idx]
        g=dd(prevS[-1]['date'],r['date']) if prevS else None
        if g is not None: gaps.append(g)
        if g is not None and g<=7: pm[m]['prev7']+=1
        if g is not None and g<=30: pm[m]['prev30']+=1; pm[m]['prev30_'+r['k3']]+=1; pm[m]['prev30_disp']+=r['d']
        if g is not None and g<=30 and prevS[-1]['d']: pm[m]['prev30_afterDispatch']+=1
        if prevAny and dd(prevAny[-1]['date'],r['date'])<=30: pm[m]['prevAnyTV30']+=1
        if r['d']: pm[m]['disp']+=1
        nxt=[q for q in v[idx+1:] if q['stuck'] and dd(r['date'],q['date'])<=30]
        if nxt: pm[m]['next30']+=1; pm[m]['next30_'+('disp' if r['d'] else 'nodisp')]+=1
        pm[m]['base_'+('disp' if r['d'] else 'nodisp')]+=1
rep['perMonth']={m:dict(c) for m,c in pm.items()}
gb=collections.Counter('same day' if g==0 else '1-2 days' if g<=2 else '3-7 days' if g<=7 else '8-14 days' if g<=14 else '15-30 days' if g<=30 else '31+ days' for g in gaps)
rep['gapBuckets']=dict(gb)
# transitions between Category 3 on repeat
tr=collections.Counter()
for v in custS.values():
    for a,b in zip(v,v[1:]):
        if dd(a['date'],b['date'])<=30: tr[a['k3']+'>'+b['k3']]+=1
rep['transitions']=dict(tr)
# what else did stuck customers ticket (any TV category) within 30 days around
oth=collections.Counter()
for c,v in custS.items():
    for r in byc[c]:
        if not r['stuck'] and any(abs(dd(s['date'],r['date']))<=30 for s in v): oth[r['c1']+' › '+r['c2']]+=1
rep['otherTickets30']=oth.most_common(12)
out['repeat']=rep
json.dump(out,open('a1.json','w'))
o=dict(out); o.pop('daily')
print(json.dumps(o,indent=0)[:9000])
