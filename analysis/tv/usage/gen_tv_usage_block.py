#!/usr/bin/env python3
"""Builds the `const TV_USAGE = ...` line for site/App.jsx (TV > By Platform, "Viewing and playback quality").

Input: tv_usage_raw.json, aggregates read from the CPR Data connector (TV product instance
datasource, latest snapshot only). See README.md for the queries. Only aggregates are kept.

    python3 analysis/tv/usage/gen_tv_usage_block.py            # prints the line
    python3 analysis/tv/usage/gen_tv_usage_block.py --write    # replaces it in site/App.jsx
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = json.load(open(os.path.join(HERE, "tv_usage_raw.json")))

USAGE = [("Mediaroom", "Mediaroom only"), ("Opus", "OPUS only"), ("Both", "Both platforms"),
         ("Inactive", "No viewing in 30 days"), (None, "No usage record")]
ACCESS = [("Fibre - FIFA", "Fibre"), ("Bonded Copper", "Bonded copper"), ("Copper", "Copper"),
          ("WIRELESS", "Wireless"), (None, "Not recorded")]


def r(x, n):
    return round(x, n)


def build():
    pc = RAW["_platform_cols"]
    rows = [dict(zip(pc, x)) for x in RAW["platform"]]
    active = sum(x["services"] for x in rows)
    if active != RAW["active"]:
        sys.exit(f"platform rows add up to {active}, expected {RAW['active']}")
    plats = []
    tot = {}
    for key, name in USAGE:
        sel = [x for x in rows if x["usage"] == key]
        s = {k: sum(x[k] for x in sel) for k in pc[2:]}
        tot[key] = s
        plats.append({
            "name": name, "services": s["services"], "share": r(s["services"] / active * 100, 1),
            "hours": round(s["hours"]), "perDay": r(s["hours"] / s["services"] / 30, 1) if s["hours"] else None,
            "vodShare": r(s["vod"] / s["hours"] * 100, 1) if s["hours"] else None,
        })
    all_hours = sum(x["hours"] for x in rows)
    mr_hours = sum(x["mr_hours"] for x in rows)
    opus_hours = sum(x["opus_hours"] for x in rows)

    ac = RAW["_access_cols"]
    arows = [dict(zip(ac, x)) for x in RAW["access"]]
    for key in ("Opus", "Mediaroom"):
        got = sum(x["services"] for x in arows if x["usage"] == key)
        if got != tot[key]["services"]:
            sys.exit(f"access rows for {key} add up to {got}, expected {tot[key]['services']}")
    opus_access, mr_access = [], []
    for key, name in ACCESS:
        o = next(x for x in arows if x["usage"] == "Opus" and x["access"] == key)
        opus_access.append({
            "name": name, "services": o["services"], "buf": r(o["buffering_ms"] / o["playing_ms"] * 100, 3),
            "startup": r(o["startup_errors"] / o["hours"] * 1000, 1), "rebuffer": r(o["long_rebuffers"] / o["hours"] * 1000, 1),
        })
        m = next(x for x in arows if x["usage"] == "Mediaroom" and x["access"] == key)
        if m["services"] >= 1000:
            mr_access.append({"name": name, "services": m["services"], "reboots": r(m["reboots"] / m["services"], 1)})
    o, m = tot["Opus"], tot["Mediaroom"]

    # Rolling windows of the same snapshot: OPUS playback over OPUS watch hours, Mediaroom reboots over the
    # services that watched on Mediaroom (Mediaroom only + both), per service per week.
    mr_services = tot["Mediaroom"]["services"] + tot["Both"]["services"]
    windows = []
    for w in RAW["windows"]:
        w = dict(zip(RAW["_windows_cols"], w))
        windows.append({
            "days": w["days"], "buf": r(w["buffering_ms"] / w["playing_ms"] * 100, 3),
            "startup": r(w["startup_errors"] / w["opus_hours"] * 1000, 1), "rebuffer": r(w["long_rebuffers"] / w["opus_hours"] * 1000, 1),
            "reboots": r(w["reboots"] / mr_services / w["days"] * 7, 2),
            "opusShare": r(w["opus_hours"] / (w["opus_hours"] + w["mr_hours"]) * 100, 1),
        })

    d, dm = RAW["dist"]["Opus"], RAW["dist"]["Mediaroom"]
    pct = lambda a, b: r(a / b * 100, 1)
    return {
        "source": RAW["source"], "pulled": RAW["pulled"], "snapshot": RAW["snapshot"], "active": active,
        "hours": round(all_hours), "mrHours": round(mr_hours), "opusHours": round(opus_hours),
        "opusShare": pct(opus_hours, mr_hours + opus_hours), "platforms": plats,
        "opus": {
            "services": o["services"], "buf": r(o["buffering_ms"] / o["playing_ms"] * 100, 3),
            "startup": r(o["startup_errors"] / o["hours"] * 1000, 1), "rebuffer": r(o["long_rebuffers"] / o["hours"] * 1000, 1),
            "startup1": pct(d["startup1"], o["services"]), "startup5": pct(d["startup5"], o["services"]),
            "startup5Errors": pct(d["startup5_sum"], o["startup_errors"]),
            "rebuffer1": pct(d["rebuffer1"], o["services"]), "rebuffer5": pct(d["rebuffer5"], o["services"]),
            "rebuffer5Events": pct(d["rebuffer5_sum"], o["long_rebuffers"]), "access": opus_access,
        },
        "mediaroom": {
            "services": m["services"], "reboots": r(m["reboots"] / m["services"], 1),
            "reboot1": pct(dm["reboot1"], m["services"]), "reboot10": pct(dm["reboot10"], m["services"]),
            "reboot30": pct(dm["reboot30"], m["services"]), "reboot10Share": pct(dm["reboot10_sum"], m["reboots"]),
            "reboot30Share": pct(dm["reboot30_sum"], m["reboots"]), "access": mr_access,
        },
        "windows": windows,
    }


def main():
    line = "const TV_USAGE = " + json.dumps(build(), separators=(",", ":"), ensure_ascii=False) + ";"
    if "--write" not in sys.argv:
        print(line)
        return
    path = os.path.join(HERE, "..", "..", "..", "site", "App.jsx")
    src = open(path, encoding="utf-8").read().split("\n")
    hits = [i for i, l in enumerate(src) if l.startswith("const TV_USAGE = ")]
    if len(hits) != 1:
        sys.exit(f"expected one 'const TV_USAGE = ' line in site/App.jsx, found {len(hits)}")
    src[hits[0]] = line
    open(path, "w", encoding="utf-8").write("\n".join(src))
    print("site/App.jsx updated")


if __name__ == "__main__":
    main()
