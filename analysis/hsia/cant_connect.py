"""Wireless > Can't Connect tickets: what agents recorded, what they did, how the ticket closed and what technicians fixed.

Usage: python3 cant_connect.py manifest.json [--write]
manifest.json is the same as for light_levels.py: {"2026-09": {"layout": "sep", "files": [...]}, ...} (whole-row reads of the weekly HSIA notes
exports, a sample of each month). Symptoms and actions are keyword rules over the agent's own text (analysis/common/notes_parse.py drops
the InSight payload); closure comes from Resolution 1 and 2 and the dispatch flag; technician fixes come from the "Symptoms / Possible causes /
Fixes" repair notes in Resolution Text. A ticket can carry several symptoms or actions, so shares do not add to 100%. The shares are of the
tickets in the sample, not volumes (the dashboard takes the monthly volume from the full export). --write replaces the
`const HSIA_CC = ` line in site/App.jsx.
"""
import json, re, sys, os, collections
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(here, '..', 'common')); sys.path.insert(0, here)
import notes_parse as np_
from light_levels import cols, LABEL

SYM = {
    'Password not accepted, forgotten or changed': r'\bpassword|passphrase|wifi key|security key|wrong key|incorrect (pass|key)',
    '2.4 vs 5 GHz band issue': r'2\.4|\b5 ?ghz|\b5g\b|dual.?band|band steer',
    'Laptop, phone or tablet cannot connect': r'laptop|iphone|android|\bphone|ipad|tablet|computer|\bpc\b',
    'Drops, intermittent or slow': r'intermittent|drop(s|ping|ped)?\b|disconnect|unstable|\bslow\b|lag\b',
    'Connected to Wi-Fi but no internet': r'no internet|without internet|(connected|connects?).{0,30}but.{0,20}internet|limited connectivity|no data ?flow',
    'Smart-home, IoT or streaming devices': r'alexa|\becho\b|\bring\b|doorbell|camera|printer|thermostat|smart plug|smart tv|roku|fire ?stick|chromecast|google (home|nest)|\bnest\b|iot|automation|smart device',
    'TV+ or Optik boxes cannot join Wi-Fi': r'tv\+|\bopus\b|\bstb|set.?top|tv box|wireless box|wstb|optik',
    'Boost, extender or mesh offline or faulty': r'\b(boost|booster|extender|mesh|pod)\b.{0,60}(offline|red|not (working|connect|show|detect|respond|power)|no (data|light|power)|dark|down|disconnect|won.t|fail|faulty|defective)',
    'Network name (SSID) not visible': r'ssid.{0,40}(not|n.t|missing|doesn|disappear|visible|show|find|see)|(not|n.t|can.t|cannot|unable to) (see|find|detect)|not (showing|visible|broadcasting)|network (is )?(not|missing)|disappear',
    'Weak signal or dead zone': r'dead zone|weak signal|poor signal|signal strength|basement|upstairs|far (from|away)|out of range|coverage',
    'Follows a change (new equipment, firmware, outage, move)': r'new (modem|router|gateway|equipment|boost)|after (an? )?(install|upgrade|outage|update|move|tech)|firmware|power (outage|out|failure|surge)|just (moved|installed)|post technician|recently (moved|installed|upgraded)',
    'Modem lights abnormal (red, orange, blinking)': r'(red|orange|amber|blinking|flashing)\s+(light|led)|(light|led)s?.{0,20}(red|orange|amber|blinking|flashing)|no lights?',
    'Only some devices fail': r'other devices (are |is )?(working|fine|connect|ok)|only (one|this|the|his|her|a few|some)\b.{0,25}(device|laptop|phone|tv|printer)|some devices|one device|single device|specific device',
    'Guest or smart-device network': r'guest (network|wi-?fi)|smart device network',
}
ACT = {
    'Rebooted or power-cycled (incl. sequential reboot)': r'reboot|restart|power.?cycl|sequential|unplug',
    'Factory reset (gateway or Boost)': r'factory reset|reset to (factory|default)|hard reset|\bFR\b|reset (the )?(modem|gateway|boost|b6|t3200|nah)',
    'Forgot network and reconnected, or re-entered or reset password or SSID': r'forget|re-?enter|re-?connect|reset (the |their )?(wi-?fi )?password|change(d)? (the )?(wi-?fi )?password|default password|new password|rename|re-?join',
    'Changed band or channel, Smart Wi-Fi or auto channel': r'auto channel|change(d)? (the )?channel|smart wi-?fi|band steer|enable(d)? 2\.4|separate (the )?(2\.4|band)|2\.4 ?ghz',
    'Rebooted, re-paired or reset a Boost or extender': r'\b(boost|booster|extender|mesh)\b.{0,60}(reboot|reset|re-?pair|re-?add|re-?sync|re-?connect|power|replug|plug)',
    'Wired Ethernet test to isolate Wi-Fi from the line': r'ethernet|hard-?wire|wired',
    'Dispatch or equipment replacement arranged': r'dispatch|tech(nician)? (visit|appointment)|replac(e|ement|ing) (the )?(modem|gateway|boost|nah|t3200)|swap|ship(ped)? (a )?(new|boost|modem)',
    'Resolved on the call': r'resolved|working (now|fine|good|well)|fixed|(able|was able) to connect|connected (now|successfully)|problem (fixed|solved)',
    'Persists, unresolved or escalated': r'persist|still (not|no|an issue|unable|can.?t)|unresolved|escalat|not resolved|no change|did not (help|work|resolve)',
    'Follow-up, callback or monitor': r'call.?back|follow.?up|monitor|observe',
}
FIX = {
    'Replaced or upgraded the modem or gateway': r'(replac|swap|install|new|upgrad|chang|remplac)\w*.{0,40}(modem|t3200|nah|twh|gateway|wifi ?[67]|modme)|(modem|t3200|nah|twh).{0,30}(faulty|d.fectueux|defective|fried)',
    'Fibre, ONT, SFP or connector fault': r'\bont\b|sfp|fib(er|re)|connector|tail|fdh|light level|kit (pass|test)',
    'Replaced a Boost, booster or extender': r'\b(boost|booster|bv2|blite|b6|boost ?lite|extender|mini ?6e)\b.{0,50}(replac|swap|install|new|chang)|(replac|swap|install|new|chang).{0,50}\b(boost|booster|bv2|blite|boost ?lite|extender)\b',
    'Wiring, jack, coax or Ethernet fault': r'jack|coax|cat ?[56]|ethernet|splitter|cable|moca',
    'Reconfiguration, reset or customer education': r'educat|explain|reset|default|reconfig|reconnect|re-?connect|enabled|settings',
    'Provisioning or back office': r'provision|back office|ip (refresh|renew)|address',
}
TECH = re.compile(r'(?:Symptoms?|Sympt.mes)\s*:\s*(.*?)\s*(?:Possible causes?|Causes? possibles?)\s*:\s*(.*?)\s*(?:Fixes?|Correctifs?)\s*:\s*(.*?)\s*(?:Technician Determination|D.termination du technicien)', re.S | re.I)

def closure(r1, r2, disp):
    if disp == '1': return 'Dispatched for a technician visit'
    if not r1: return 'No closure code'
    if r1 == 'Education' or r2.startswith('Customer Training'): return 'Education, no fault found'
    if r2 == 'Modem/Gateway': return 'Gateway fix (power cycle, settings, misconfigured)'
    if 'Extender' in r2 or 'Boost' in r2: return 'Extender or Boost fix'
    return 'Other'
CLOSE_ORDER = ['Education, no fault found', 'Gateway fix (power cycle, settings, misconfigured)', 'Dispatched for a technician visit', 'Extender or Boost fix', 'Other', 'No closure code']
SCOPE = [('All Devices Affected', 'All devices'), ('Single Device Affected', 'Single device'), ('Some Devices Affected', 'Some devices')]

def main():
    man = json.load(open(sys.argv[1])); months = sorted(man)
    pct = lambda a, b: round(100 * a / b, 1) if b else None
    res = []
    for m in months:
        T = []
        for f in man[m]['files']:
            for r in json.load(open(f))['values']:
                c1, c2, c3, r1, r2, r3, notes, rt, dp = cols(man[m]['layout'], r)
                if c1 == 'Wireless' and c2 == "Can't Connect": T.append((c3, r1, r2, dp, np_.parse_note(notes)['agent'], rt))
        A = [t for t in T if len(t[4]) > 40]
        tech = [' '.join(x.groups()) for x in (TECH.search(t[5]) for t in T) if x]
        sh = lambda pats, items, get: [[k, pct(sum(1 for x in items if re.search(p, get(x), re.I)), len(items))] for k, p in pats.items()]
        cl = collections.Counter(closure(t[1], t[2], t[3]) for t in T)
        res.append({'tickets': len(T), 'agent': len(A), 'tech': len(tech),
                    'scope': [[lbl, pct(sum(1 for t in T if t[0] == k), len(T))] for k, lbl in SCOPE],
                    'sym': sh(SYM, A, lambda x: x[4]), 'act': sh(ACT, A, lambda x: x[4]),
                    'close': [[k, pct(cl[k], len(T))] for k in CLOSE_ORDER],
                    'fix': sh(FIX, tech, lambda x: x)})
    out = {'months': months, 'labels': [LABEL[m[5:]] + ' ' + m[:4] for m in months], 'm': res}
    line = 'const HSIA_CC = ' + json.dumps(out, separators=(',', ':')) + ';'
    if '--write' in sys.argv:
        p = os.path.join(here, '..', '..', 'site', 'App.jsx'); s = open(p).read()
        new, k = re.subn(r'^const HSIA_CC = .*;$', lambda m: line, s, flags=re.M)
        if k != 1: new, k = re.subn(r'^const HSIA_LIGHT = ', lambda m: line + '\n' + m.group(0), s, count=1, flags=re.M)
        assert k == 1; open(p, 'w').write(new); print('wrote HSIA_CC to site/App.jsx')
    else:
        print(json.dumps(out, indent=1)[:3000])

if __name__ == '__main__': main()
