import json
a1=json.load(open('a1.json')); a2=json.load(open('a2.json')); c=json.load(open('c1.json'))
L={"months":["Jan 2025","Feb 2025","Mar 2025","Apr 2025","May 2025","Jun 2025","Jul 2025","Aug 2025","Sep 2025","Oct 2025","Nov 2025","Dec 2025","Jan 2026","Feb 2026","Mar 2026","Apr 2026","May 2026","Jun 2026","Jul 2026","Aug 2026","Sep 2026","Oct 2026","Nov 2026"],
 "one":[3247,3154,3471,3454,3370,3191,3254,2772,2364,2626,2764,2773,2865,2377,2318,2286,2065,2108,2360,2301,2559,2569,2293],
 "all":[1200,1232,1356,1255,1324,1321,1307,1168,1043,1187,1217,1209,1218,1018,1046,1179,1076,1084,1027,1470,2244,2258,1946],
 "multi":[434,364,407,430,412,383,405,343,309,377,372,382,391,287,292,319,321,278,325,378,433,378,409]}
TH=[('seq_reboot','Sequential reboot named'),('gw_reboot','Gateway or modem rebooted'),('reboot','Any reboot or power cycle'),('replace_stb','STB swap or replacement'),('gw_t3200','T3200M gateway named'),('gw_hub','TELUS Wi-Fi Hub / Arcadyan gateway named'),('stb_5662','VIP5662W (Mediaroom PVR) named'),('stb_5602','VIP5602W (Mediaroom wireless STB) named'),('stb_4k_evo','TV+ / Evolution box named'),('wifi','Wi-Fi, wireless, WPS or booster mentioned'),('wired','Wired connection mentioned (Ethernet, coax, HPNA, MoCA)'),('internet_down','Internet also down or gateway unreachable'),('recur','Recurring problem or earlier contact mentioned'),('power_outage','Power outage or power event'),('standby','Box unused, on standby or customer away')]
themes=[{'name':n,'v':a2['themes']['total'].get(k,[0]*5),'all':a2['themes']['all'].get(k,[0]*5),'one':a2['themes']['one'].get(k,[0]*5)} for k,n in TH]
OC=['Reboot or power cycle, no dispatch or swap','  of which gateway rebooted or sequential reboot','STB replaced (swap / self-repair), no dispatch','Other remote fix or education','Technician dispatched']
outcome=[{'name':n.strip(),'sub':n.startswith(' '),'v':a2['outcome']['total'][n],'all':a2['outcome']['all'][n],'one':a2['outcome']['one'][n]} for n in OC]
tf=sorted(a2['tech']['fix'].items(),key=lambda kv:-sum(kv[1]))
rp=a1['repeat']
pm=rp['perMonth']
MM=['2026-09','2026-10','2026-11']
g=lambda k:[pm[m].get(k,0) for m in MM]
rep={'customers':rp['customers'],'tickets':rp['tickets'],'dist':[rp['dist'].get(str(i),0) for i in range(1,6)],'ticketsFromRepeat':rp['ticketsFromRepeatCustomers'],
 'n':g('n'),'prev7':g('prev7'),'prev30':g('prev30'),'prev30all':g('prev30_all'),'prev30one':g('prev30_one'),'nall':g('n_all'),'none':g('n_one'),'prevAnyTV30':g('prevAnyTV30'),
 'afterDispatch':g('prev30_afterDispatch'),'next30':g('next30'),'next30disp':g('next30_disp'),'next30nodisp':g('next30_nodisp'),'baseDisp':g('base_disp'),'baseNoDisp':g('base_nodisp'),'prev30disp':g('prev30_disp'),
 'gaps':[[k,rp['gapBuckets'].get(k,0)] for k in ['same day','1-2 days','3-7 days','8-14 days','15-30 days','31+ days']],
 'trans':rp['transitions'],'other':rp['otherTickets30'][:8]}
calls={'pool':c['pool'],'n':c['soi'],'symptoms':[[k,v] for k,v in c['symptoms'].items()],'actions':[[k,v] for k,v in c['actions'].items()],
 'status':{k:c['status'][k] for k in('Resolved','Partially Resolved','Unresolved')},'issue':{k:c['issue'].get(k,[0]*5) for k in('Device','Connectivity')},
 'tvStatus':{'Resolved':2693,'Partially Resolved':1565,'Unresolved':3479},
 'repeat':{'customers':c['repeat']['customers'],'twoPlus':c['repeat']['custWith2plusSoiCalls'],'otherTv30':c['repeat']['custWithOtherTvCall30'],'recurLanguage':c['repeat']['recurLanguageCalls'],'tvCustomers':c['repeat']['tvCustomers'],'tv2plus':c['repeat']['tvCustomers2plus']}}
ins=a2['insight']['total']
d=a1['daily']
out={'asOf':'30 Nov 2026','period':'Jul to Nov 2026','months':['Jul 2026','Aug 2026','Sep 2026','Oct 2026','Nov 2026'],'days':a1['days'],
 'tickets':a1['tickets'],'dispatched':a1['dispatched'],'stuck':{k:a1['stuck'][k] for k in('one','all','multi','total')},'stuckDisp':{k:a1['stuckDisp'][k] for k in('one','all','multi','total')},
 'noBoot':{'total':a1['stbNoBoot'],'disp':a1['stbNoBootDisp'],'subs':[{'name':k,'v':v['v'],'d':v['d']} for k,v in a1['noBootSubs'].items()]},
 'daily':{'start':'2026-07-01','stuck':d['stuck'],'all':d['all'],'one':d['one'],'multi':d['multi'],'disp':d['disp'],'tickets':d['tickets']},
 'looker':L,'outcome':outcome,'themes':themes,
 'insight':{'n':ins['has'],'stbErrors':ins['stb_errors'],'pendingOrder':ins['pending_order'],'outage':ins['outage'],'ontDown':ins['ont_down'],'fwOutdated':ins['gw_fw_outdated']},
 'resCodes':[[k,v] for k,v in a1['resNoDispatch'][:10]],'resCodesDisp':[[k,v] for k,v in a1['resDispatch'][:10]],
 'tech':{'n':a2['tech']['n'],'telus':a2['tech']['det']['TELUS caused'],'nonTelus':a2['tech']['det']['Non-TELUS caused'],'fix':[[k,v] for k,v in tf]},
 'repeat':rep,'calls':calls}
s='const SOI_REVIEW = '+json.dumps(out,separators=(',',':'),ensure_ascii=False)+';'
open('soi_block.js','w').write(s); print(len(s))
