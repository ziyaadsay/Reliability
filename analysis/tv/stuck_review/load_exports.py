"""Loads the weekly TV note exports (Jul to Nov 2026) into rows_dd.pkl. Raw exports hold customer details: never commit them or the pickle."""
import glob, json, csv, re, pickle, sys, datetime, collections
import openpyxl
csv.field_size_limit(10**9)
TR=sys.argv[1].rstrip('/')+'/'  # folder holding the downloaded exports (csv, xlsx, and get_values JSON for the November sheet)
rows=[]
def norm_date(d):
    if isinstance(d,(datetime.datetime,datetime.date)): return d.strftime('%Y-%m-%d')
    d=str(d).strip()
    m=re.match(r'(\d{4})-(\d{2})-(\d{2})',d)
    if m: return m.group(0)
    m=re.match(r'(\d{1,2})/(\d{1,2})/(\d{2,4})',d)
    if m:
        y=m.group(3); y='20'+y if len(y)==2 else y
        return f"{y}-{int(m.group(1)):02d}-{int(m.group(2)):02d}"
    return d
def add(hdr, vals, src):
    hdr=[str(h or '').strip() for h in hdr]
    for v in vals:
        v=list(v)+['']*(len(hdr)-len(v))
        d={h:('' if x is None else x) for h,x in zip(hdr,v)}
        if not d.get('Ticket Created Date'): continue
        rows.append({'date':norm_date(d['Ticket Created Date']),'c1':str(d.get('Category 1','')).replace('&amp;','&').strip(),'c2':str(d.get('Category 2','')).strip(),'c3':str(d.get('Category 3','')).strip(),
          'r1':str(d.get('Resolution 1','')).strip(),'r2':str(d.get('Resolution 2','')).strip(),'r3':str(d.get('Resolution 3','')).strip(),
          'notes':str(d.get('Agent Notes','')),'res':str(d.get('Resolution Text','')),'tid':str(d.get('Trouble Ticket ID','')),'ncid':str(d.get('NCID','')),'disp':str(d.get('Flag Dispatch','')),'src':src})
for f in sorted(glob.glob(TR+'*.csv')):
    r=list(csv.reader(open(f,encoding='utf-8'))); add(r[0],r[1:],f[-10:]); print(f[-28:],len(r)-1)
for f in sorted(glob.glob(TR+'*.xlsx')):
    wb=openpyxl.load_workbook(f,read_only=True,data_only=True); ws=wb.worksheets[0]
    it=ws.iter_rows(values_only=True); hdr=next(it); vals=list(it); add(hdr,vals,f[-11:]); print(f[-28:],ws.title,len(vals),[h for h in hdr][:13])
NH=["","Ticket Created Date","Trouble Ticket ID","NCID","Category 1","Category 2","Category 3","Resolution 1","Resolution 2","Resolution 3","Agent Notes","Resolution Text","Flag Dispatch"]
tot=0
for f in sorted(glob.glob(TR+'*.txt')):
    j=json.load(open(f))
    if 'sheet1' not in j['range']: continue
    add(NH,j['values'],'nov'); tot+=len(j['values']); print(j['range'],len(j['values']))
print('nov rows',tot, 'all',len(rows))
# the 30 Nov top-up overlaps the November sheet: keep the first copy of each ticket id
seen=set(); dd=[]
for r in rows:
    if r['tid']:
        if r['tid'] in seen: continue
        seen.add(r['tid'])
    dd.append(r)
rows=dd
pickle.dump(rows,open('rows_dd.pkl','wb'))
c=collections.Counter((r['src'],r['date'][:7]) for r in rows)
for k in sorted(c): print(k,c[k])
