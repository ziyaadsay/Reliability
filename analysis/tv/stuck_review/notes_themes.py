import pickle,collections,re,json,sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','common'))
from notes_parse import parse_note
rows=pickle.load(open('rows_dd.pkl','rb'))
M=['2026-07','2026-08','2026-09','2026-10','2026-11']
C3={'One STB Affected':'one','All STBs Affected':'all','Multiple STBs Affected':'multi'}
S=[r for r in rows if r['c2']=='Stuck on Initializing' and r['c1']=='STB No Boot']
T={
 'gw_t3200':r'T3200', 'gw_hub':r'Wi-?Fi Hub|Arcadyan|\bNH20|TELUS Hub', 'gw_t2200':r'T2200|T1200', 'gw_tech':r'Technicolor|FXA|NAH\b',
 'stb_5662':r'5662', 'stb_5602':r'5602', 'stb_other_mr':r'VIP ?(?:2502|2262|1232|1216|1200|2202)|IPV ?5050|ISB', 'stb_4k_evo':r'UIW ?4|UIW ?8|TV\+|Evo(?:lution)?\b|digital box|\bDGB\b',
 'seq_reboot':r'sequential(?:ly)? (?:re)?boot|seq\.? reboot|séquentiel',
 'reboot':r're-?boot|power ?cycl|powercycl|unplug|restart|red[ée]marr|d[ée]branch',
 'gw_reboot':r'(?:re-?boot|power ?cycl|powercycl|unplug|restart)\w*[^.]{0,40}(?:modem|gateway|router|T3200|hub|NAH)|(?:modem|gateway|router|T3200|hub)[^.]{0,40}(?:re-?boot|power ?cycl|powercycl|unplug|restart)',
 'replace_stb':r'swap|self-?repair|replac\w+[^.]{0,30}(?:box|stb|pvr|d[ée]codeur)|(?:box|stb|pvr)[^.]{0,30}replac|new (?:tv )?(?:box|stb|pvr)|ship',
 'internet_down':r'no internet|internet (?:is |was |also )?(?:down|not working|out|off)|no connection|unreachable|not reachable|offline|amber|red light|no (?:data|wifi|wi-fi)',
 'recur':r'\bagain\b|keeps? (?:happening|getting|doing|going)|recurr|re-?occur|happens (?:often|every|all the time|a lot)|(?:second|third|2nd|3rd|fourth) time|every (?:day|week|morning|night|few days|couple)|intermittent|same issue|ongoing|on and off|multiple times|several times|frequently|constantly|called (?:in )?(?:before|yesterday|last|earlier|previously)|previous (?:ticket|call|interaction)|repeat',
 'power_outage':r'power (?:outage|failure|went out|was out|cut)|outage de courant|panne de courant|after (?:a |the )?storm|hydro',
 'wifi':r'wi-?fi|wireless|wps|booster|extender|web6000|mesh',
 'wired':r'hardwire|hard wire|ethernet|wired|cat ?5|cat ?6|coax|hpna|moca',
 'resolved_word':r'resolved|working (?:fine|now|again|properly)|restored|back (?:up|on|to normal)|fixed|is working|are working|fonctionne',
 'dispatch_word':r'dispatch|technician|tech visit|truck',
 'moved_equipment':r'moved|relocat|renovat|new tv|rearrang|unplugged (?:the|it|by)|cleaning|accidentally',
 'input_hdmi':r'hdmi|input|source',
 'standby':r'stand-?by|not (?:used|watched|been used)|haven.t (?:used|watched)|away|vacation|came back|returned|for a (?:few|couple)? ?(?:weeks|months|while)',
}
z=lambda:[0]*5
def mk(): return collections.defaultdict(z)
th={'total':mk(),'all':mk(),'one':mk()}
ins={'total':mk(),'all':mk(),'one':mk()}
n={'total':z(),'all':z(),'one':z()}
nag=z()
rb={'total':mk(),'all':mk(),'one':mk()}  # outcome class
tech=mk(); techfix=mk(); techn=z()
TF=[('Replaced the STB / PVR',r'replac\w*[^.]{0,40}(?:stb|box|pvr|receiver|4k|5662|5602|uiw)|(?:stb|box|pvr|receiver)[^.]{0,30}(?:replac|swap|chang)|swap\w*[^.]{0,20}(?:stb|box|pvr)|new (?:stb|box|pvr)'),
    ('Replaced the gateway / modem',r'replac\w*[^.]{0,40}(?:modem|gateway|router|t3200|hub|nah)|(?:modem|gateway|router|t3200)[^.]{0,30}(?:replac|swap|chang)|new (?:modem|gateway|router)'),
    ('ONT / fibre / line work',r'\bont\b|fibre|fiber|drop|splice|light level|connector|clean'),
    ('Cabling / Ethernet / coax / HPNA / MoCA',r'cable|cabl|ethernet|cat ?5|cat ?6|coax|hpna|moca|jack|wiring|splitter|hdmi'),
    ('Wi-Fi: booster, WPS re-pair, moved or wired the STB',r'booster|extender|wps|re-?pair|wi-?fi|wireless|hardwire|mesh'),
    ('Power supply',r'power supply|psu|adapter|power cord|power bar'),
    ('Reboot / reset / reprovision only',r're-?boot|reset|power ?cycl|reprovision|re-?provision|refresh|factory'),
    ('No fault found / education',r'no fault|found ok|working (?:fine|on arrival)|nff|educat|no issue'),
    ('Replaced equipment (item not named)',r'replac|swap|chang')]
rc=mk(); rcn=z()
RC=[('Gateway or network connectivity (sync, IP, link, gateway hung)',r'gateway|modem|router|t3200|network|connectivity|\bip\b|dhcp|link|lan|nat\b|uptime|hung|stale|cache|memory|firmware'),
    ('Wi-Fi to a wireless STB (signal, pairing, booster)',r'wi-?fi|wireless|wps|pair|booster|extender|signal|5 ?ghz|interference'),
    ('STB hardware / defective box',r'hardware|defective|faulty|failing|failed|power supply|psu|hard drive|hdd|end of life|old'),
    ('STB software hang / middleware or provisioning sync',r'software|middleware|provision|sync|profile|hang|frozen|glitch|corrupt|boot|initiali[sz]|client'),
    ('Cabling / physical connection / customer set-up',r'cable|coax|hpna|moca|ethernet|loose|unplug|input|hdmi|power bar|moved'),
    ('Power outage or power event',r'power (?:outage|failure|surge|interruption)|outage'),
    ('ONT / fibre / line',r'\bont\b|fibre|fiber|line|vdsl|copper|light')]
def first(t,defs):
    best=None
    for nme,p in defs:
        m=re.search(p,t,re.I)
        if m and (best is None or m.start()<best[1]): best=(nme,m.start())
    return best[0] if best else 'Other / not stated'
for r in S:
    i=M.index(r['date'][:7]); k=C3.get(r['c3'])
    disp=('WFM' in r['notes']) if r['disp']=='' else r['disp'] in('1','1.0')
    p=parse_note(r['notes']); txt=p['agent']+' '+(r['res'] if not disp else '')
    groups=['total']+([k] if k in('all','one') else [])
    hit={t:bool(re.search(rx,txt,re.I)) for t,rx in T.items()}
    for g in groups:
        n[g][i]+=1
        for t,h in hit.items():
            if h: th[g][t][i]+=1
        if p['insight']:
            ins[g]['has'][i]+=1
            for f in('stb_errors','stb_unregistered','outage','gw_fw_outdated','ont_down','pending_order'):
                if p['insight'].get(f): ins[g][f][i]+=1
        # outcome
        o='Technician dispatched' if disp else 'STB replaced (swap / self-repair), no dispatch' if hit['replace_stb'] else 'Reboot or power cycle, no dispatch or swap' if hit['reboot'] else 'Other remote fix or education'
        rb[g][o][i]+=1
        if o.startswith('Reboot') and hit['gw_reboot'] or (o.startswith('Reboot') and hit['seq_reboot']): rb[g]['  of which gateway rebooted or sequential reboot'][i]+=1
    if p['agent']: nag[i]+=1
    m=re.search(r'Root cause(?: analysis)?:?\s*(.{0,300})',r['notes'],re.I|re.S)
    if m:
        rcn[i]+=1; rc[first(re.split(r'¿|Troubleshooting|Resolution:|TS Done',m.group(1))[0],RC)][i]+=1
    if disp and re.search(r'Technician Determination',r['res'],re.I):
        techn[i]+=1
        tech['TELUS caused' if re.search(r'is TELUS caused',r['res'],re.I) else 'Non-TELUS caused'][i]+=1
        fx=re.search(r'Fixes?:\s*(.*?)(?:Technician Determination|$)',r['res'],re.I|re.S)
        techfix[first((fx.group(1) if fx else r['res'])[:300],TF)][i]+=1
out={'n':n,'agentTextN':nag,'themes':{g:dict(v) for g,v in th.items()},'insight':{g:dict(v) for g,v in ins.items()},'outcome':{g:dict(v) for g,v in rb.items()},
 'rootCause':{'n':rcn,'t':dict(rc)},'tech':{'n':techn,'det':dict(tech),'fix':dict(techfix)}}
json.dump(out,open('a2.json','w'))
def show(name,d,base):
    print('==',name,base)
    for k,v in sorted(d.items(),key=lambda kv:-sum(kv[1])): print(f"{k:60s}",v,[round(100*a/b,1) if b else 0 for a,b in zip(v,base)])
show('themes total',out['themes']['total'],n['total']); show('themes all',out['themes']['all'],n['all']); show('themes one',out['themes']['one'],n['one'])
show('insight',out['insight']['total'],out['insight']['total']['has'])
for g in('total','all','one'): show('outcome '+g,out['outcome'][g],n[g])
show('rc',out['rootCause']['t'],rcn); show('techdet',out['tech']['det'],techn); show('techfix',out['tech']['fix'],techn)
