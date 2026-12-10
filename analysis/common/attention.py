"""Splits a theme mention in what the agent wrote into "needs attention" and "routine".

An agent note often just records that a check was done ("checked the ONT, all lights green", "rebooted the modem"). Counting those as an
ONT or light level issue inflates the theme. For each theme mention this reads the clause the keyword sits in:

  needs attention  the clause reports a problem: a fault cue (red or blinking light, alarm, LOS, down, offline, not ranged, faulty,
                   damaged, no internet, cannot connect, intermittent, dispatch ...) that is not negated ("no red light", "not down")
                   and is not just the agent saying a check came back clean.
  routine          the keyword appears with no problem cue, or with a clean result or an action only ("checked", "verified",
                   "ONT is up", "all green", "rebooted", "no issues").

A ticket needs attention for a theme when any clause that mentions the theme needs attention; otherwise it is routine only.
Rule based and meant to be reviewed: tune ATTN, CLEAN and NEG against the notes, then re-run. Used on text the agent wrote, never the InSight payload.
"""
import re

CLAUSE_SPLIT = re.compile(r'(?<=[.;!?])\s+|\s+[-–•]\s+|\s*\*\*+\s*|\s*[\n\r]+\s*|\s+\d\)\s+')
ATTN = re.compile(r"""\b(?:
    red|alarm\w*|los|blink\w*|flash\w*|orange|amber|offline|off ?line|not\ ranged|unranged|no\ (?:light|power|signal|sync|dsl\ light|dataflow|data\ flow|internet|service|connection|ip)|
    down|dead|faulty|defective|damaged|broken|cut|degrad\w*|low\ (?:light|signal|rx|power)|weak|poor|bad|fail\w*|error\w*|abnormal|critical|severe|
    outage|unable|cannot|not\ in\ range|out\ of\ range|reflect\w*|air\ gap|loss|lost|no\ ont|unavailable|can'?t|won'?t|couldn'?t|isn'?t|not\ (?:working|connect\w*|show\w*|detect\w*|respond\w*|power\w*|sync\w*|regist\w*|stable|ranging)|
    losing\ sync|intermittent\w*|drop(?:s|ping|ped)?|disconnect\w*|stuck|dispatch\w*|escalat\w*|replace\w*|swap\w*|needs?\ (?:a\ )?(?:tech|replacement|repair)|
    tech(?:nician)?\ (?:required|needed|visit|booked|appointment)|repair\w*|fix(?:ed)?\ required|problem|issue|complain\w*|reports?|report(?:ed|s)?\ that
)\b""", re.I | re.X)
CLEAN = re.compile(r"""\b(?:
    checked|verified|confirm(?:ed|s)?|tested|reviewed|looked|inspected|saw|seen|observed|shows?|showing|status|state|online|up|green|solid|normal|ok|okay|good|healthy|fine|clear|stable|
    pass(?:ed|es)?|within\ (?:range|limits?|spec)|nothing|rebooted|restarted|power\ cycled|reset|reseated|plugged|ran|run|performed|completed
)\b""", re.I | re.X)
# A problem cue is cancelled when a negation sits just before it ("no red light", "not down", "without alarms", "nothing wrong").
NEG = re.compile(r"\b(?:no|not|n't|without|nothing|none|zero|never|neither|nor|free of|clear of|ruled out|rule out|isn't|wasn't|aren't|doesn't|didn't)\b[^.;]{0,24}$", re.I)
# Agent text that only restates the customer's symptom still needs attention, so these cues are never cancelled by "reports".
SYMPTOM = re.compile(r"\b(?:no internet|no connection|internet (?:is )?(?:down|out)|not working|cannot connect|can'?t connect|unable to connect|intermittent|keeps? (?:dropping|disconnecting))\b", re.I)

def clauses(text):
    return [c.strip() for c in CLAUSE_SPLIT.split(text or '') if c and c.strip()]

def has_attention_cue(clause):
    """True when the clause carries a problem cue that is not negated. 'reports' and 'issue' alone count only with a symptom or fault word."""
    for m in ATTN.finditer(clause):
        w = m.group(0).lower()
        if NEG.search(clause[max(0, m.start() - 32):m.start()]): continue
        if w in ('issue', 'problem', 'report', 'reports', 'reported', 'complain', 'complaint', 'complaints', 'complains', 'reported that') and not SYMPTOM.search(clause):
            continue
        if w == 'red' and re.search(r'\bred\s+(?:flag|tape)\b', clause, re.I): continue
        return True
    return False

def classify_clause(clause):
    return 'attention' if has_attention_cue(clause) else 'routine'

SEG_SPLIT = re.compile(r',|\bbut\b|\bhowever\b|\bwhile\b|\balthough\b|\bthen\b|\bso\b')
AFTER_NEG = re.compile(r"^\W*(?:was |is |were |are )?(?:not|n't|no longer) (?:needed|required|necessary|an issue|present|applicable)|^\W*(?:ruled out|cleared|resolved|fixed|ok\b|fine\b)", re.I)

# Keywords that are a problem in themselves, per theme (the strings are the THEMES patterns of analysis/hsia/analyze_hsia_notes.py). A mention
# of one of these needs attention unless it is negated ("no outage", "dispatch not required"). Every other keyword is neutral: the
# mention needs attention only when the clause carries a separate problem cue, so "checked the ONT, lights green" stays routine.
STRONG = {
    'No internet / all devices down': ['no internet', 'no connection', 'internet (is )?(down|not working|out)', 'no service', 'nothing (is )?working'],
    'Intermittent drops / disconnects': ['intermittent', 'drop(s|ping|ped)?\\b', 'disconnect', 'cuts? out', 'keeps? (going|cutting)', 'randomly', 'on and off', 'unstable'],
    'Slow speed / buffering': ['slow', 'buffer', 'lag'],
    'Wi-Fi: cannot connect / single device': ["can'?t connect", 'cannot connect', 'unable to connect', "won'?t connect", 'not connecting', '(wifi|wi-fi|network) (is )?not (showing|visible|broadcast)'],
    'Red / alarm light / LOS on ONT or modem': None,   # None = every keyword of the theme
    'No power / dead equipment': None,
    'Outage / active network event': None,
    'Modem / gateway swap shipped': ['\\bswap', 'replac\\w* (the )?(modem|gateway|router|nah|hub)', 'ship(ped|ping)? (a )?(new|replacement)', 'send(ing)? (a )?(new|replacement)'],
    'Dispatch / technician booked': ['dispatch', 'tech(nician)? (visit|appointment|booked|required)', 'work order', 'truck', 'appointment'],
    'Repeat / recurring issue': None,
    'Customer wants tech / refuses troubleshooting': None,
}

def classify_theme(text, name, patterns):
    """-> None (theme not mentioned), 'attention' or 'routine' for one ticket's agent text and one theme (see STRONG)."""
    return classify_theme_detail(text, name, patterns)[0]

def classify_theme_detail(text, name, patterns):
    """-> (class, segment that decided it)."""
    strong = STRONG.get(name, [])
    strong = patterns if strong is None else strong
    low = (text or '').lower(); seen = False; last = None
    for c in clauses(low):
        for seg in SEG_SPLIT.split(c):
            hit = None
            for p in patterns:
                for m in re.finditer(p, seg):
                    seen = True
                    if p in strong:
                        if not NEG.search(seg[max(0, m.start() - 32):m.start()]) and not AFTER_NEG.search(seg[m.end():m.end() + 30]): return 'attention', seg
                        last = last or seg
                    else: hit = hit or True; last = last or seg
            if hit:
                rest = seg
                for p in patterns: rest = re.sub(p, ' ', rest)
                if has_attention_cue(rest): return 'attention', seg
                last = last or seg
    return ('routine', last) if seen else (None, None)
