#!/usr/bin/env python3
"""Reliability by Design approvals tracker: build the RBD_TRACKER constant for site/App.jsx.

Source: the "RbD Tracking" Google Sheet (tab "RbD Topics & Status", one row per JIRA:
Topic, JIRA, Current Approval Status, Type of Launch, Product Type, Notes).
https://docs.google.com/spreadsheets/d/1AlX-ciFOMcveyIaTM3dO-ANHdc70LE2MNV52UQKRTbg

Input: JSON file holding the sheet's `values` (get_values on 'RbD Topics & Status'!A1:L965).
Usage: gen_tracker_block.py tracker.json > tracker_block.js   (then replace the `const RBD_TRACKER = ` line)

Each Notes cell is a dated history, newest first, one entry per line ("Nov 26, 2026 - Approved"). Entries are
split into {d: ISO date or "", t: text}; typos such as "20206" are read as 2026.
"""
import json, re, sys

MON = {m: i + 1 for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}
ENTRY = re.compile(r"^\s*([A-Za-z]{3,9})\.?\s+(\d{1,2})\s*,?\s*(\d{4,5})\s*[-:–—]*\s*(.*)$")


def clean(s):
    return re.sub(r"[ \t]+", " ", (s or "").replace("\r", "")).strip()


def parse_notes(cell):
    out = []
    for ln in (cell or "").split("\n"):
        ln = clean(ln)
        if not ln:
            continue
        m = ENTRY.match(ln)
        mon = MON.get(m.group(1)[:3].lower()) if m else None
        if m and mon:
            yr = int(m.group(3)[:4]) if len(m.group(3)) > 4 else int(m.group(3))
            if len(m.group(3)) == 5:
                yr = int(m.group(3)[:3] + m.group(3)[4])   # "20206" -> 2026
            out.append({"d": "%04d-%02d-%02d" % (yr, mon, int(m.group(2))), "t": m.group(4).strip() or ln})
        elif out and not re.match(r"^[A-Za-z]{3,9}\.? \d", ln):
            out[-1]["t"] += " " + ln          # continuation of the previous entry
        else:
            out.append({"d": "", "t": ln})
    return out


def main():
    v = json.load(open(sys.argv[1]))
    rows = []
    for r in v[1:]:
        r = list(r) + [""] * (6 - len(r))
        if not any(c.strip() for c in r):
            continue
        j = clean(r[1])
        rows.append({"j": j, "n": clean(r[0]), "s": clean(r[2]), "ty": clean(r[3]), "pr": clean(r[4]), "notes": parse_notes(r[5])})
    num = lambda x: int(re.sub(r"\D", "", x["j"]) or 0)
    rows.sort(key=lambda x: -num(x))
    print("const RBD_TRACKER = " + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";")


if __name__ == "__main__":
    main()
