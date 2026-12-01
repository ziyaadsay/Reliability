"""Initializing calls from the CPR call transcript summaries: symptoms, agent actions, status and repeat callers. Aggregates only."""
import glob,re,collections,json,datetime
import sys
TR=sys.argv[1].rstrip('/')+'/'  # folder holding the saved query_datasource results (tab-separated text)
det={}; allc={}
for f in glob.glob(TR+'*.txt'):
    L=open(f,encoding='utf-8').read().split('\n')
    hi=[i for i,l in enumerate(L) if l.startswith('Uuid\t')]
    if not hi: continue
    hdr=L[hi[0]].split('\t')
    for l in L[hi[0]+1:]:
        p=l.split('\t')
        if len(p)<len(hdr) or not re.match(r'[0-9a-f]{8}-',p[0]): continue
        d=dict(zip(hdr,p))
        if 'Call Summary' in d: det[d['Uuid']]=d
        else: allc[d['Uuid']]=d
    if 'TRUNC' in ''.join(L[-4:]).upper(): print('TRUNCATED',f)
print(len(det),len(allc))
for u,d in det.items(): allc.setdefault(u,d)
M=['2026-07','2026-08','2026-09','2026-10','2026-11']
txt=lambda d:(d.get('Sub Theme','')+' '+d.get('Summary','')+' '+d.get('Call Summary',''))
INIT=re.compile(r'initializing|stuck[^.]{0,30}initiali|initiali[sz]ation (?:loop|screen|stuck)|initialisation',re.I)
soi={u:d for u,d in det.items() if d.get('Product')=='TV' and INIT.search(txt(d)) and not re.search(r'client initiali[sz]ation error|quick client',txt(d),re.I)}
print('soi calls',len(soi))
pool=collections.Counter(d['Event Date'][:7] for d in allc.values())
z=lambda:[0]*5
cnt=z()
for d in soi.values(): cnt[M.index(d['Event Date'][:7])]+=1
print('pool',[pool[m] for m in M],'soi',cnt,[round(100*a/pool[m],1) for a,m in zip(cnt,M)])
SY=[('All or several boxes affected',r'\b(?:all|both|two|three|four|multiple|several|every)\b[^.]{0,25}(?:box|tv|stb|receiver|decoder|pvr|set-top)|boxes (?:were|are|stuck|showing|display)|tvs (?:were|are|stuck)'),
 ('Stuck on the Initializing screen / loop',r'stuck[^.]{0,20}initiali|initiali[sz]\w*[^.]{0,12}(?:screen|loop|message|state)|kept initiali|keeps initiali'),
 ('Internet or Wi-Fi also down or unstable',r'internet (?:was |is |also |and )?(?:down|out|not working|offline|unstable|slow|drop)|no internet|wi-?fi (?:was |is )?(?:down|not working|out)|internet (?:and|&) tv|tv and internet|both (?:internet|services)|modem (?:was )?(?:offline|unreachable|red|amber)|connectivity (?:issue|loss|problem)|network (?:issue|outage|problem|link)'),
 ('Recurring: happens repeatedly or called before',r'\bagain\b|recurr|re-?occur|repeated|multiple (?:times|calls|days)|several (?:times|days)|ongoing|intermittent|keeps? (?:happening|going|dropping|losing)|every (?:day|morning|night|few|week)|daily|second time|third time|previous(?:ly)? (?:call|ticket|report)|called (?:before|earlier|yesterday|back)|same issue|for (?:days|weeks|months|a week)|frequent|persistent'),
 ('After a power outage, power event or unplugging',r'power (?:outage|failure|surge|cut|interruption|went)|outage|after (?:a |the )?storm|unplugged|moved|renovat'),
 ('After a gateway, modem or equipment change or install',r'new (?:modem|gateway|router|equipment|box|install)|recent(?:ly)? (?:install|replac|upgrad|chang|mov)|after (?:the )?(?:install|upgrade|replac|technician|update)|modem (?:swap|replac)|just (?:installed|moved|received)'),
 ('Recordings / PVR not available',r'record|pvr (?:not|list)|whole.?home'),
 ('Wireless box / Wi-Fi link to the box',r'wireless|wi-?fi (?:box|signal|connect|link|booster|extender)|booster|extender|wps|pair'),
 ('Lights or error shown (red light, no signal, error code)',r'red (?:light|status|x)|amber|no signal|error (?:code|message|\d)|blinking|flashing')]
AC=[('Reboot or power cycle',r'reboot|power cycl|restart|reset|unplug'),('Sequential reboot (ONT, gateway, then STBs)',r'sequential|ont[^.]{0,30}modem|modem[^.]{0,40}(?:then|followed|and)[^.]{0,20}(?:box|stb|pvr|tv)|fibre box'),
 ('Technician booked',r'technician|tech (?:visit|booked|appointment|dispatch)|dispatch|appointment'),('Box replaced / shipped',r'replac\w+[^.]{0,30}(?:box|stb|pvr|decoder|receiver)|new (?:box|stb|pvr)|ship|swap|self.?install kit'),
 ('Escalated',r'escalat|back office|tier 2|ticket (?:created|opened|raised)'),('Video / visual support session',r'video (?:support|session)|visual support|live video|techsee')]
sy={k:z() for k,_ in SY}; ac={k:z() for k,_ in AC}; stt=collections.defaultdict(z); iss=collections.defaultdict(z)
for d in soi.values():
    i=M.index(d['Event Date'][:7]); t=txt(d)
    for k,p in SY:
        if re.search(p,t,re.I): sy[k][i]+=1
    a=t+' '+d.get('Agent Actions','')
    for k,p in AC:
        if re.search(p,a,re.I): ac[k][i]+=1
    stt[d['Status']][i]+=1; iss[d['Issue']][i]+=1
# repeat callers
dd=lambda a,b:(datetime.date.fromisoformat(b)-datetime.date.fromisoformat(a)).days
byc=collections.defaultdict(list)
for u,d in allc.items(): byc[d['Cust Id']].append(d)
for v in byc.values(): v.sort(key=lambda d:d['Event Date'])
sc=collections.defaultdict(list)
for u,d in soi.items(): sc[d['Cust Id']].append(d)
for v in sc.values(): v.sort(key=lambda d:d['Event Date'])
rep={'customers':len(sc),'calls':len(soi),'dist':dict(collections.Counter(min(len(v),4) for v in sc.values())),
 'custWith2plusSoiCalls':sum(1 for v in sc.values() if len(v)>1)}
anyrep=0; within7=0; within30=0; other=collections.Counter(); gaps=[]; sameday=0; statusFirst=collections.Counter()
tvpool_c=collections.Counter(len(v) for v in byc.values())
for c,v in sc.items():
    tv=[d for d in byc[c] if d['Uuid'] not in soi]
    near=[d for d in tv if any(abs(dd(s['Event Date'],d['Event Date']))<=30 for s in v)]
    if len(v)>1 or near: anyrep+=1
    if len(v)>1:
        g=[dd(a['Event Date'],b['Event Date']) for a,b in zip(v,v[1:])]; gaps+=g
        if min(g)<=7: within7+=1
        if min(g)<=30: within30+=1
        statusFirst[v[0]['Status']]+=1
    for d in near: other[d['Issue']+' | '+d['Sub Theme'][:40]]+=1
rep.update(custWithOtherTvCall30=sum(1 for c,v in sc.items() if any(d['Uuid'] not in soi and any(abs(dd(s['Event Date'],d['Event Date']))<=30 for s in v) for d in byc[c])),
 anyRepeat=anyrep,soiRepeatWithin7=within7,soiRepeatWithin30=within30,gaps=sorted(gaps),firstCallStatusOfRepeaters=dict(statusFirst),
 tvCustomers=len(byc),tvCustomers2plus=sum(1 for v in byc.values() if len(v)>1),
 recurLanguageCalls=sum(sy['Recurring: happens repeatedly or called before']))
out={'months':M,'pool':[pool[m] for m in M],'soi':cnt,'symptoms':sy,'actions':ac,'status':dict(stt),'issue':dict(iss),'repeat':rep,'otherNear':other.most_common(15)}
json.dump(out,open('c1.json','w'))
print(json.dumps(out,indent=0))
# overall TV status mix for comparison
print(collections.Counter(d['Status'] for d in allc.values()))
