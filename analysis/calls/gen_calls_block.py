#!/usr/bin/env python3
"""Builds the `const CALLA = ...` line for site/App.jsx (HSIA and TV Call Analysis pages).

Input: calls_raw.json, the aggregates read from the CPR Data connector
("Call transcript summary" datasource, bq_customer_call_summary). See README.md for the
queries. Only counts are kept: no call summaries, customer ids or agent ids.

    python3 analysis/calls/gen_calls_block.py            # prints the line
    python3 analysis/calls/gen_calls_block.py --write    # replaces it in site/App.jsx
"""
import calendar
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = json.load(open(os.path.join(HERE, "calls_raw.json")))

# Call reason (the Issue column) -> display name and group.
REASONS = {
    "Billing": ("Billing", "Billing and account"),
    "Cancellation": ("Cancellation", "Billing and account"),
    "Connectivity": ("Connectivity", "Technical"),
    "WiFi": ("Wi-Fi", "Technical"),
    "Device": ("Device", "Technical"),
    "App": ("App", "Technical"),
    "Installation": ("Installation", "Orders and setup"),
    "Activation": ("Activation", "Orders and setup"),
    "Other": ("Other", "Other"),
}

# Issues named in the call (the free-text Sub Theme column), counted with one keyword each.
# (display name, keyword as stored in calls_raw.json, group). "^" = starts with.
ISSUES = {
    "HSIA": [
        ("Intermittent connection", "intermittent", "Connection and Wi-Fi"),
        ("Slow speeds", "slow", "Connection and Wi-Fi"),
        ("No internet", "no internet", "Connection and Wi-Fi"),
        ("Outages", "outage", "Connection and Wi-Fi"),
        ("Disconnections", "disconnect", "Connection and Wi-Fi"),
        ("ONT lights and faults", "ONT^", "Connection and Wi-Fi"),
        ("Wi-Fi coverage", "coverage", "Connection and Wi-Fi"),
        ("Wi-Fi password", "password", "Connection and Wi-Fi"),
        ("DSL / copper", "DSL", "Connection and Wi-Fi"),
        ("Price increases", "increase", "Billing and account"),
        ("Expired promotions and contracts", "expired", "Billing and account"),
        ("Suspensions (non-payment, seasonal)", "suspen", "Billing and account"),
        ("Cancellation requests", "cancel", "Billing and account"),
        ("Switching to a competitor", "switching", "Billing and account"),
        ("Moves", "move", "Orders and setup"),
        ("Upgrades", "upgrade", "Orders and setup"),
    ],
    "TV": [
        ("PVR", "PVR", "Equipment and picture"),
        ("Recording", "record", "Equipment and picture"),
        ("Remote control", "remote", "Equipment and picture"),
        ("Stuck on initializing", "initializ", "Equipment and picture"),
        ("Freezing", "freez", "Equipment and picture"),
        ("Pixelation", "pixel", "Equipment and picture"),
        ("Signal", "signal", "Equipment and picture"),
        ("Wireless boxes", "wireless", "Equipment and picture"),
        ("Outages", "outage", "Equipment and picture"),
        ("Channels", "channel", "Content and apps"),
        ("Netflix", "Netflix", "Content and apps"),
        ("NHL", "NHL", "Content and apps"),
        ("Price increases", "increase", "Billing and account"),
        ("Expired promotions and contracts", "expired", "Billing and account"),
        ("Suspensions (non-payment, seasonal)", "suspen", "Billing and account"),
        ("Cancellation requests", "cancel", "Billing and account"),
        ("Moves", "move", "Orders and setup"),
        ("Upgrades", "upgrade", "Orders and setup"),
    ],
}
SOURCE_PRODUCT = {"HSIA": "Internet", "TV": "TV"}


def product_block(key):
    src = SOURCE_PRODUCT[key]
    months = RAW["months"]
    total = [RAW["pool"][m][src] for m in months]
    reasons = []
    for issue, v in RAW["reasons"][src].items():
        name, group = REASONS[issue]
        reasons.append({"name": name, "g": group, "v": v, "unres": RAW["unresolved"][src][issue]})
    reasons.sort(key=lambda r: -r["v"][-1])
    st = RAW["status"][src]
    issues = []
    for name, kw, group in ISSUES[key]:
        issues.append({"name": name, "kw": kw.rstrip("^"), "starts": kw.endswith("^"), "g": group, "v": RAW["keywords"][kw][src]})
    return {
        "product": src, "total": total, "reasons": reasons,
        "status": {"resolved": st["Resolved"], "partial": st["Partially Resolved"], "unresolved": st["Unresolved"]},
        "issues": issues,
    }


def build():
    months = RAW["months"]
    last = RAW["lastDate"]
    y, mo, d = (int(x) for x in last.split("-"))
    days = []
    for m in months:
        name, year = m.split()
        mi = list(calendar.month_abbr).index(name)
        days.append(calendar.monthrange(int(year), mi)[1])
    partial = d < days[-1]
    if partial:
        days[-1] = d
    pool_rows = [sum(RAW["pool"][m].values()) for m in months]
    pool_cls = [sum(v for k, v in RAW["pool"][m].items() if k != "null") for m in months]
    return {
        "source": RAW["source"], "pulled": RAW["pulled"], "lastDate": last, "months": months, "days": days,
        "partialLast": partial, "pool": {"rows": pool_rows, "classified": pool_cls},
        "HSIA": product_block("HSIA"), "TV": product_block("TV"),
    }


def main():
    line = "const CALLA = " + json.dumps(build(), separators=(",", ":"), ensure_ascii=False) + ";"
    if "--write" not in sys.argv:
        print(line)
        return
    path = os.path.join(HERE, "..", "..", "site", "App.jsx")
    src = open(path, encoding="utf-8").read().split("\n")
    hits = [i for i, l in enumerate(src) if l.startswith("const CALLA = ")]
    if len(hits) != 1:
        sys.exit(f"expected one 'const CALLA = ' line in site/App.jsx, found {len(hits)}")
    src[hits[0]] = line
    open(path, "w", encoding="utf-8").write("\n".join(src))
    print("site/App.jsx updated")


if __name__ == "__main__":
    main()
