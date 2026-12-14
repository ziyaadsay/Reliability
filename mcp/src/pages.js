// Page model: every dashboard page as data, in the order the page shows it.
// Appended after server.js by mcp/build.mjs, so the data constants, the helpers lifted
// from site/App.jsx (INDICATORS, hsiaPainPoint, issueThemes, TV_RECS, ...) and the server's
// `figures`/`change`/`rangeIdx` are all in scope. list_pages and get_page are wired into
// callTool through PAGE_TOOL_NAMES / pageTool below.

const SCHEMA_VERSION = 3;

// Which scorecard boards each product rolls up (see list_products.covers).
const COVERS = {
  All: ["hsiawest", "optikwest", "shs10"],
  HSIA: ["hsiawest"],
  TV: ["optikwest"],
  SHS: ["shs10"],
  "SH+": ["shplus"]
};
const COVERS_NOTE = "HSIA = HSIA West + TQ ILEC (TQ ILEC has no board key); PFE is excluded from the HSIA KPIs. pfe, whsia and koodo are not reported by the dashboard. The KPI series are not split by board in the source, so boards are not product keys.";

// ---- formatters (function declarations: INDICATORS above references fmtNumK/fmtRate at load) ----
function fmtNum(v) { return v == null ? "—" : Math.round(v).toLocaleString("en-CA"); }
function fmtNumK(v) { return v == null ? "—" : v >= 10000 ? (v / 1000).toFixed(1) + "K" : Math.round(v).toLocaleString("en-CA"); }
function fmtRate(v, d = 2) { return v == null ? "—" : Number(v).toFixed(d); }
function fmtPct(v, d = 2) { return v == null ? "—" : Number(v).toFixed(d) + "%"; }
function fmtBig(v) {
  if (v == null) return "—";
  const a = Math.abs(v), sign = v < 0 ? "−" : "";
  if (a >= 1e9) return sign + (a / 1e9).toFixed(a >= 1e11 ? 0 : a >= 1e10 ? 1 : 2) + "B";
  if (a >= 1e6) return sign + (a / 1e6).toFixed(a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2) + "M";
  if (a >= 1e4) return sign + (a / 1e3).toFixed(a >= 1e5 ? 0 : 1) + "K";
  return sign + Math.round(a).toLocaleString("en-CA");
}
const sPct = (x, d = 1) => (x == null ? "n/a" : (x > 0 ? "+" : "") + Number(x).toFixed(d) + "%");
const aPct = (x, d = 1) => (x == null ? "n/a" : Math.abs(x).toFixed(d) + "%");
const sNum = (v) => (v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Math.round(v)).toLocaleString("en-CA"));
const sDec = (x, d = 2) => (x == null ? "n/a" : (x > 0 ? "+" : "") + Number(x).toFixed(d));
const pctChange = (a, b) => (a != null && b ? ((a - b) / b) * 100 : null);
const shortM = (m) => (m ? m.replace(/ \d{2}(\d{2})$/, "'$1") : m);
const LATEST_IDX = MONTHS.length - 1;

// ---- page registry ----
const PAGE_LABEL = { telemetry: "Telemetry", executive: "Executive Summary", yearreview: "2026 Year in Review", overview: "Overview", platforms: "By Platform", notes: "Notes Analysis", calls: "Call Analysis", sentiment: "Customer Sentiment Analysis", cross: "Cross Analysis", review: "Review", octreview: "Oct Review", soireview: "Stuck on Initializing Review", selfserve: "Self-serve", ffps: "Friction Free Program", governance: "Reliability Program Governance", rbd: "Reliability by Design" };
const PAGE_HASH = {
  "All|executive": "execsummary", "All|yearreview": "yearreview", "All|overview": "home", "All|selfserve": "selfserve", "All|ffps": "ffps", "All|governance": "governance", "All|rbd": "rbd",
  "HSIA|overview": "HSIA", "HSIA|notes": "hsiatickets", "HSIA|calls": "hsiacalls", "HSIA|sentiment": "hsiasentiment", "HSIA|cross": "hsiacross", "HSIA|telemetry": "hsiatelemetry", "HSIA|review": "hsiabrief",
  "TV|overview": "TV", "TV|platforms": "tvplatforms", "TV|notes": "tvtickets", "TV|calls": "tvcalls", "TV|sentiment": "tvsentiment", "TV|cross": "tvcross", "TV|telemetry": "tvtelemetry", "TV|review": "tvbrief", "TV|octreview": "tvoctreview", "TV|soireview": "tvsoireview",
  "SHS|overview": "SHS", "SH+|overview": "SH+"
};
const PAGES = [
  { product: "All", id: "overview", nav: "Overview" },
  { product: "All", id: "executive", nav: "Overview › Executive Summary" },
  { product: "All", id: "yearreview", nav: "Overview › 2026 Year in Review" },
  { product: "HSIA", id: "overview", nav: "HSIA" },
  { product: "HSIA", id: "notes", nav: "HSIA › Notes Analysis" },
  { product: "HSIA", id: "calls", nav: "HSIA › Call Analysis" },
  { product: "HSIA", id: "sentiment", nav: "HSIA › Customer Sentiment Analysis" },
  { product: "HSIA", id: "cross", nav: "HSIA › Cross Analysis" },
  { product: "HSIA", id: "telemetry", nav: "HSIA › Telemetry" },
  { product: "TV", id: "overview", nav: "TV" },
  { product: "TV", id: "platforms", nav: "TV › By Platform" },
  { product: "TV", id: "notes", nav: "TV › Notes Analysis" },
  { product: "TV", id: "calls", nav: "TV › Call Analysis" },
  { product: "TV", id: "sentiment", nav: "TV › Customer Sentiment Analysis" },
  { product: "TV", id: "cross", nav: "TV › Cross Analysis" },
  { product: "TV", id: "telemetry", nav: "TV › Telemetry" },
  { product: "TV", id: "soireview", nav: "TV › Stuck on Initializing Review" },
  { product: "SHS", id: "overview", nav: "SHS" },
  { product: "SH+", id: "overview", nav: "SH+" },
  { product: "All", id: "selfserve", nav: "Self-serve" },
  { product: "All", id: "ffps", nav: "Friction Free Program" },
  { product: "All", id: "rbd", nav: "Reliability by Design" },
  { product: "All", id: "governance", nav: "Reliability Program Governance" },
  { product: "HSIA", id: "review", nav: "Archive › HSIA Review" },
  { product: "TV", id: "review", nav: "Archive › TV Review (Stuck on Initializing)" },
  { product: "TV", id: "octreview", nav: "Archive › TV Oct Review" }
];
const pageUrl = (product, id) => `${DASHBOARD_URL}#${encodeURIComponent(PAGE_HASH[`${product}|${id}`])}`;

// ---- section builders ----
const sec = (id, title, kind, data, note) => ({ id, title, kind, ...(note ? { note } : {}), data });
const textSec = (id, title, paragraphs, read, note, extra) => sec(id, title, "text", { ...(read ? { read } : {}), paragraphs: paragraphs.filter(Boolean), ...(extra || {}) }, note);
const tableSec = (id, title, columns, rows, note) => sec(id, title, "table", { columns, rows }, note);
const listSec = (id, title, items, note) => sec(id, title, "list", items, note);
const col = (key, label, unit) => ({ key, label, ...(unit ? { unit } : {}) });

function readOf(diff, goodWhenDown) {
  if (diff == null) return null;
  if (diff === 0) return "flat";
  return (diff < 0) === !!goodWhenDown ? "favourable" : "unfavourable";
}
// A card's MoM / YoY move. delta is the absolute move in the card's unit (per 100 for
// rates, points for percentages, count for volumes); pct is the relative move for volumes.
function cardMove(curr, prev, goodWhenDown, isRate) {
  if (curr == null || prev == null) return null;
  const d = curr - prev;
  const out = { delta: isRate ? round(d, 3) : round(d, 0), direction: d > 0 ? "up" : d < 0 ? "down" : "flat", read: readOf(d, goodWhenDown) };
  if (!isRate) out.pct = prev ? round((d / Math.abs(prev)) * 100, 1) : null;
  return out;
}
function cardFromSeries(label, series, { unit, goodWhenDown = true, isRate = false, upTo = LATEST_IDX } = {}) {
  const li = lastIdx(series || [], upTo);
  if (li < 0) return { label, value: null, unit, month: null, mom: null, yoy: null };
  return { label, value: series[li], unit, month: MONTHS[li], mom: li >= 1 ? cardMove(series[li], series[li - 1], goodWhenDown, isRate) : null, yoy: li >= 12 ? cardMove(series[li], series[li - 12], goodWhenDown, isRate) : null };
}
// Analysis-page cards: three analysis months, MoM is the last against the previous.
// Same card, taken from the last two months of the series (the notes analysis carries four months).
function cardFromN(label, values, { unit, goodWhenDown = true, isRate = false, months, note, perDay } = {}) {
  const v = values, n = v.length, pd = perDay && perDay.length === n ? perDay : null;
  // perDay: the last month is month to date, so the move is taken on the per-day figures
  const mom = pd && v[n - 1] != null && v[n - 2] != null ? cardMove(v[n - 1] / pd[n - 1], v[n - 2] / pd[n - 2], goodWhenDown, isRate) : cardMove(v[n - 1], v[n - 2], goodWhenDown, isRate);
  const nt = pd ? `${note ? note + " · " : ""}change is per day (month to date)` : note;
  return { label, value: v[n - 1], unit, month: months ? months[n - 1] : null, mom, yoy: null, ...(nt ? { note: nt } : {}) };
}
function cardFrom3(label, values, { unit, goodWhenDown = true, isRate = false, months, note } = {}) {
  const v = values;
  return { label, value: v[2], unit, month: months ? months[2] : null, mom: cardMove(v[2], v[1], goodWhenDown, isRate), yoy: null, ...(note ? { note } : {}) };
}
const cardStatic = (label, value, unit, month, note) => ({ label, value, unit, month: month || null, mom: null, yoy: null, ...(note ? { note } : {}) });

function seriesData(a, b, defs) {
  const series = {};
  for (const d of defs) if (d.values) series[d.key] = { label: d.label, unit: d.unit || "count", values: d.values.slice(a, b + 1) };
  return { months: MONTHS.slice(a, b + 1), series };
}
const seriesSec = (id, title, a, b, defs, note) => sec(id, title, "series", seriesData(a, b, defs), note);
// Looker series run one month past the KPI months (LOOKER_MONTHS): when the range ends at the latest KPI month they also carry that month.
const lookerEnd = (b) => (b === MONTHS.length - 1 ? LOOKER_MONTHS.length - 1 : b);
const seriesSecL = (id, title, a, b, defs, note) => {
  const e = lookerEnd(b), series = {};
  for (const d of defs) if (d.values) series[d.key] = { label: d.label, unit: d.unit || "count", values: d.values.slice(a, e + 1) };
  return sec(id, title, "series", { months: LOOKER_MONTHS.slice(a, e + 1), series }, note);
};
// Three-month analysis table rows: name, each month, change and %.
function monthRows(items, months, extra) {
  return items.map((it) => {
    const row = { name: it.name };
    months.forEach((m, i) => { row[m] = it.v[i]; });
    const n = it.v.length, a = it.v[n - 1], b = it.v[n - 2], pd = months.perDay; // perDay: the last month is month to date, so compare per day
    if (pd && n === pd.length) {
      const x = a / pd[n - 1], y = b / pd[n - 2];
      row.change = a != null && b != null ? Math.round(x - y) : null;
      row.changePct = y ? round((x / y - 1) * 100, 1) : null;
    } else {
      row.change = a != null && b != null ? a - b : null;
      row.changePct = b ? round(((a - b) / b) * 100, 1) : null;
    }
    if (extra) Object.assign(row, extra(it));
    return row;
  });
}
const monthCols = (first, months, more = []) => [col("name", first), ...months.map((m) => col(m, m, "count")), col("change", months.perDay ? "Change per day (latest vs prior)" : "Change (latest vs prior)", "count"), col("changePct", months.perDay ? "Change % per day" : "Change %", "%"), ...more];

// Product list guard for pages
function requirePage(product, id) {
  if (!SCOPES.includes(product)) throw new Error(`product must be one of ${SCOPES.join(", ")}`);
  if (!PAGES.some((p) => p.id === id)) throw new Error(`page must be one of ${[...new Set(PAGES.map((p) => p.id))].join(", ")}`);
  if (!PAGES.some((p) => p.product === product && p.id === id)) throw new Error(`page not available for ${product}`);
}

// ---- Health Read (mirrors MonthlyNarrative in site/App.jsx) ----
const NOTES_ANALYSIS = { HSIA: HSA, TV: TVA };
const callsSeries = (sc) => (CALLS_SPLIT[sc] ? CALLS_SPLIT[sc].offered : DATA.callsOffered[sc]);
function narrativeFacts(sc, i) {
  const at = (arr, k) => (arr && k >= 0 && k < arr.length ? arr[k] : null);
  const pick = (arr) => ({ now: at(arr, i), prev: at(arr, i - 1), yoy: at(arr, i - 12) });
  const bps = (o, k) => (o.now != null && o[k] != null ? +(o.now - o[k]).toFixed(2) : null);
  const calls = pick(callsSeries(sc));
  const tv = pick(DATA.ticketVolume[sc]), tr = pick(DATA.ticketRate[sc]), rv = pick(DATA.repairVolume[sc]), rr = pick(DATA.repairRate[sc]), base = pick(DATA.subBase[sc]);
  return {
    sc, i, month: MONTHS[i], prevMonth: MONTHS[i - 1], calls, tv, tr, rv, rr, base, basePct: pctChange(base.now, base.prev),
    trBps: bps(tr, "prev"), rrBps: bps(rr, "prev"), trBpsY: bps(tr, "yoy"), rrBpsY: bps(rr, "yoy"),
    callsPct: pctChange(calls.now, calls.prev), callsPctY: pctChange(calls.now, calls.yoy),
    tvPct: pctChange(tv.now, tv.prev), tvPctY: pctChange(tv.now, tv.yoy), rvPct: pctChange(rv.now, rv.prev), rvPctY: pctChange(rv.now, rv.yoy),
    per100: tv.now && rv.now != null ? (rv.now / tv.now) * 100 : null, per100Prev: tv.prev && rv.prev != null ? (rv.prev / tv.prev) * 100 : null,
    perTicket: calls.now != null && tv.now ? calls.now / tv.now : null, perTicketPrev: calls.prev != null && tv.prev ? calls.prev / tv.prev : null
  };
}
function ticketDriver(product, i, prefer = 0) {
  const L = LOOKER[product];
  if (!L || !L.cats || i < 1) return null;
  let rows = L.cats.filter((c) => !/^Other/.test(c.name)).map((c) => ({ name: c.name, now: c.series[i], prev: c.series[i - 1], d: c.series[i] - c.series[i - 1] })).filter((r) => r.now != null && r.prev != null);
  if (!rows.length) return null;
  if (prefer && rows.some((r) => Math.sign(r.d) === prefer)) rows = rows.filter((r) => Math.sign(r.d) === prefer);
  rows.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
  const total = L.monthlyTotal[i] - L.monthlyTotal[i - 1];
  return { ...rows[0], total, pct: rows[0].prev ? (rows[0].d / rows[0].prev) * 100 : null };
}
function verdictOf(f) {
  const t = f.trBps, r = f.rrBps;
  if (t == null && r == null) return { label: "No read yet", tone: "flat" };
  if (t > 0 && (r == null || r >= 0)) return { label: "Deteriorating", tone: "bad" };
  if (t < 0 && (r == null || r <= 0)) return { label: "Improving", tone: "good" };
  if (t === 0 && (r == null || r === 0)) return { label: "Steady", tone: "flat" };
  return { label: "Mixed", tone: "flat" };
}
const upDown = (x, up = "rose", down = "fell", flat = "held") => (x == null ? flat : x > 0 ? up : x < 0 ? down : flat);
const sBps = (b) => (b == null ? "n/a" : (b > 0 ? "+" : "") + b + " per 100");
function healthMetricDefs(sc, i) {
  return [
    { key: "callsRate", eyebrow: "Calls", name: "Calls offered rate per 100 subs", data: DATA.callsRate[sc], fmt: (x) => fmtRate(x, 2), rate: true, goodDown: true, unit: "per 100 subscribers" },
    { key: "callsOffered", eyebrow: "Calls", name: "Calls offered", data: callsSeries(sc), fmt: fmtBig, goodDown: true, unit: "count" },
    { key: "ticketRate", eyebrow: "Tickets", name: "Ticket rate per 100 subs", data: DATA.ticketRate[sc], fmt: (x) => fmtRate(x, 2), rate: true, goodDown: true, unit: "per 100 subscribers" },
    { key: "ticketVolume", eyebrow: "Tickets", name: "Ticket volume", data: DATA.ticketVolume[sc], fmt: fmtBig, goodDown: true, unit: "count" },
    { key: "repairRate", eyebrow: "Repairs", name: "Repair / dispatch rate per 100 subs", data: DATA.repairRate[sc], fmt: (x) => fmtRate(x, 2), rate: true, goodDown: true, unit: "per 100 subscribers" },
    { key: "repairVolume", eyebrow: "Repairs", name: "Dispatches", data: DATA.repairVolume[sc], fmt: fmtBig, goodDown: true, unit: "count" },
    { key: "subBase", eyebrow: "Base", name: "Subscriber base", data: DATA.subBase[sc], fmt: fmtBig, goodDown: false, unit: "count" },
    { key: "b2bVoC", eyebrow: "B2B VoC", name: "B2B reliability score", data: DATA.b2bVoC[sc], fmt: (x) => (x == null ? "—" : x.toFixed(1)), goodDown: true, pts: true, unit: "% (lower is better)" }
  ].filter((m) => m.data && m.data[i] != null);
}
// Everything the Health Read shows for a product as of month index i: the verdict, the
// per-lens hero statements, the context blocks and the top issues.
function healthRead(sc, i, a) {
  const f = narrativeFacts(sc, i);
  if (f.tv.now == null || f.tr.now == null) return { empty: `${sc} has no reported tickets for ${f.month}, so there is no narrative for this month.`, lenses: [] };
  const v = verdictOf(f);
  const prefer = v.tone === "good" ? -1 : v.tone === "bad" ? 1 : 0;
  const baseEffect = f.trBps != null && f.tvPct != null && f.basePct != null && Math.sign(f.trBps) !== 0 && Math.sign(f.tvPct) !== 0 && Math.sign(f.trBps) !== Math.sign(f.tvPct);
  const label = sc === "All" ? "Across HSIA, TV and SHS" : `For ${sc}`;
  let driverText = null, driverProduct = sc;
  const catText = (d) => `${d.name} ${d.d >= 0 ? "added" : "shed"} ${Math.abs(d.d).toLocaleString("en-CA")} tickets (${sPct(d.pct)}) versus ${f.prevMonth}`;
  if (baseEffect) driverText = `The ticket rate ${upDown(f.trBps)} because the subscriber base ${upDown(f.basePct, "grew", "shrank")} ${aPct(f.basePct)} while ticket volume ${upDown(f.tvPct)} ${aPct(f.tvPct)}; the underlying ticket count is ${f.tvPct > 0 ? "still rising" : "falling"}.`;
  if (sc === "All") {
    const per = PRODUCTS.map((p) => ({ p, f: narrativeFacts(p, i) })).filter((x) => x.f.tv.now != null && x.f.tv.prev != null);
    per.sort((x, y) => Math.abs(y.f.tv.now - y.f.tv.prev) - Math.abs(x.f.tv.now - x.f.tv.prev));
    if (per.length) {
      const lead = per[0]; driverProduct = lead.p;
      const d = ticketDriver(lead.p, i, baseEffect ? 0 : prefer);
      const lt = `${lead.p} was the largest mover: ticket volume ${upDown(lead.f.tv.now - lead.f.tv.prev)} ${Math.abs(lead.f.tv.now - lead.f.tv.prev).toLocaleString("en-CA")} (${sPct(lead.f.tvPct)}) and its ticket rate ${upDown(lead.f.trBps)} ${Math.abs(lead.f.trBps)} per 100` + (d ? `, led by ${d.name} (${d.d > 0 ? "+" : ""}${d.d.toLocaleString("en-CA")}, ${sPct(d.pct)}).` : ".");
      driverText = driverText ? `${driverText} ${lt}` : lt;
    }
  } else {
    const d = ticketDriver(sc, i, baseEffect ? 0 : prefer);
    if (d) {
      const share = d.total && Math.sign(d.d) === Math.sign(d.total) ? `, ${Math.min(100, Math.round((Math.abs(d.d) / Math.abs(d.total)) * 100))}% of the net change` : d.total ? `, against a net ${d.total > 0 ? "rise" : "fall"} of ${Math.abs(d.total).toLocaleString("en-CA")}` : "";
      const ct = `${catText(d)}, the largest ${baseEffect ? "" : prefer < 0 ? "downward " : prefer > 0 ? "upward " : ""}category move${share}.`;
      driverText = driverText ? `${driverText} ${ct}` : ct;
    } else if (sc === "SH+") {
      const st = "SH+ has no ticket category breakdown yet, so the read rests on the rate and volume movements.";
      driverText = driverText ? `${driverText} ${st}` : st;
    }
  }
  let notesText = null, closureText = null;
  const NA = NOTES_ANALYSIS[driverProduct];
  if (NA && f.month === NA.months[NA.months.length - 1]) {
    const r = NA.tickets.rising[0];
    if (r) notesText = `In the ${driverProduct} agent notes the biggest sub-category mover was ${r.name} (${r.v[1].toLocaleString("en-CA")} → ${r.v[2].toLocaleString("en-CA")}, ${sPct(r.pct)}).`;
    const c = NA.tickets.closure;
    if (c && c.length >= 2 && c[c.length - 1].field_visit_pct != null) closureText = `Field visits closed ${c[c.length - 1].field_visit_pct}% of ${driverProduct} tickets against ${c[c.length - 2].field_visit_pct}% the month before (notes analysis).`;
  }
  const tickets = [
    `Ticket rate ${upDown(f.trBps)} ${f.trBps == null ? "" : Math.abs(f.trBps) + " per 100 subs "}to ${fmtRate(f.tr.now, 2)} per 100 subs${f.trBpsY != null ? ` (${sBps(f.trBpsY)} year over year)` : ""}.`,
    f.tv.prev != null ? `Volume ${upDown(f.tvPct)} ${aPct(f.tvPct)} to ${fmtNum(f.tv.now)}${f.tvPctY != null ? ` (${sPct(f.tvPctY)} YoY)` : ""}.` : `Volume was ${fmtNum(f.tv.now)}.`,
    f.basePct != null ? `Subscriber base ${upDown(f.basePct, "grew", "shrank")} ${aPct(f.basePct)}.` : null,
    notesText
  ].filter(Boolean).join(" ");
  const repairs = f.rr.now == null ? "Repairs are not reported for this month." : [
    `Repair rate ${upDown(f.rrBps)} ${f.rrBps == null ? "" : Math.abs(f.rrBps) + " per 100 subs "}to ${fmtRate(f.rr.now, 2)} per 100 subs${f.rrBpsY != null ? ` (${sBps(f.rrBpsY)} YoY)` : ""}.`,
    f.rv.now != null ? `${fmtNum(f.rv.now)} dispatches${f.rvPct != null ? ` (${sPct(f.rvPct)} MoM${f.rvPctY != null ? `, ${sPct(f.rvPctY)} YoY` : ""})` : ""}.` : null,
    f.per100 != null && f.per100Prev != null ? `${f.per100Prev.toFixed(1)} → ${f.per100.toFixed(1)} dispatches per 100 tickets, so ${f.per100 < f.per100Prev - 0.05 ? "a smaller" : f.per100 > f.per100Prev + 0.05 ? "a larger" : "the same"} share of tickets needed a field visit.` : null,
    closureText
  ].filter(Boolean).join(" ");
  const calls = f.calls.now == null ? "Calls are not reported for this month." : [
    `Calls offered ${upDown(f.callsPct)} ${aPct(f.callsPct)} to ${fmtNum(f.calls.now)}${f.callsPctY != null ? ` (${sPct(f.callsPctY)} YoY)` : ""}.`,
    f.perTicket != null && f.perTicketPrev != null ? `${f.perTicketPrev.toFixed(2)} → ${f.perTicket.toFixed(2)} calls per ticket: ${f.callsPct != null && f.tvPct != null && f.callsPct > f.tvPct + 1 ? "contacts are growing faster than tickets, which points to repeat and status calls rather than new faults" : f.callsPct != null && f.tvPct != null && f.callsPct < f.tvPct - 1 ? "contacts grew more slowly than tickets, so more of the demand is converting into tickets than into repeat calls" : "contacts tracked tickets"}.` : null
  ].filter(Boolean).join(" ");
  const baseClause = baseEffect ? ` (volume ${upDown(f.tvPct)} ${aPct(f.tvPct)}; the base ${upDown(f.basePct, "grew", "shrank")} ${aPct(f.basePct)})` : "";
  const headline = v.tone === "bad"
    ? `${label}, reliability deteriorated in ${f.month}: the ticket rate ${upDown(f.trBps)} ${Math.abs(f.trBps || 0)} per 100${baseClause}${f.rrBps != null ? ` and the repair rate ${upDown(f.rrBps)} ${Math.abs(f.rrBps)} per 100` : ""}.`
    : v.tone === "good"
      ? `${label}, reliability improved in ${f.month}: the ticket rate ${upDown(f.trBps)} ${Math.abs(f.trBps || 0)} per 100${baseClause}${f.rrBps != null ? ` and the repair rate ${upDown(f.rrBps)} ${Math.abs(f.rrBps)} per 100` : ""}.`
      : `${label}, the ${f.month} read is mixed: the ticket rate ${upDown(f.trBps)} ${Math.abs(f.trBps || 0)} per 100 while the repair rate ${upDown(f.rrBps)} ${Math.abs(f.rrBps || 0)} per 100.`;
  const yoyT = (a26, a25) => (a25 ? sPct(((a26 - a25) / a25) * 100) : null);
  let topIssues = [];
  if (sc === "All") topIssues = PRODUCTS.filter((p) => LOOKER[p] && LOOKER[p].topIssues.length).map((p) => ({ ...LOOKER[p].topIssues[0], p })).sort((x, y) => y.a26 - x.a26).slice(0, 3).map((t) => ({ title: `${t.p} · ${t.issue}`, body: `${t.a26.toLocaleString("en-CA")} tickets${yoyT(t.a26, t.a25) ? ` (${yoyT(t.a26, t.a25)} YoY)` : ""}`, meta: { product: t.p, tickets: t.a26, priorYear: t.a25 || null } }));
  else if (LOOKER[sc]) topIssues = LOOKER[sc].topIssues.slice(0, 3).map((t) => ({ title: t.issue, body: `${t.a26.toLocaleString("en-CA")} tickets${yoyT(t.a26, t.a25) ? ` (${yoyT(t.a26, t.a25)} YoY)` : ""}`, meta: { tickets: t.a26, priorYear: t.a25 || null, month: LOOKER_LATEST } }));

  // lenses: one per metric, in the dashboard's switcher order
  const defs = healthMetricDefs(sc, i);
  const yearStart = Math.floor(i / 12) * 12;
  const lenses = defs.map((metric, k) => {
    const mNow = metric.data[i], mPrev = metric.data[i - 1], mYoy = metric.data[i - 12];
    const mDelta = mPrev == null ? null : metric.rate ? +(mNow - mPrev).toFixed(2) : metric.pts ? +(mNow - mPrev).toFixed(1) : ((mNow - mPrev) / mPrev) * 100;
    const mDeltaY = mYoy == null ? null : metric.rate ? +(mNow - mYoy).toFixed(2) : metric.pts ? +(mNow - mYoy).toFixed(1) : ((mNow - mYoy) / mYoy) * 100;
    const chg = (d) => { if (d == null) return null; if (d === 0 || (!metric.rate && Math.abs(d) < 0.05)) return "flat"; const amt = metric.rate ? `${Math.abs(d)} per 100` : metric.pts ? `${Math.abs(d).toFixed(1)} pts` : `${Math.abs(d).toFixed(1)}%`; return `${amt} ${d > 0 ? "higher" : "lower"}`; };
    const favourable = mDelta == null || mDelta === 0 ? null : (mDelta < 0) === metric.goodDown;
    const run = metric.data.slice(yearStart, i + 1).map((x, j) => ({ x, m: MONTHS[yearStart + j] })).filter((r) => r.x != null);
    const runMin = run.length ? run.reduce((p, q) => (q.x < p.x ? q : p)) : null, runMax = run.length ? run.reduce((p, q) => (q.x > p.x ? q : p)) : null;
    const hero = `${metric.name} was ${metric.fmt(mNow)} in ${shortM(f.month)}${mDelta != null ? `, ${chg(mDelta)} MoM${favourable == null ? "" : favourable ? ", which is favourable." : ", which is unfavourable."}` : "."}`;
    const supporting = [
      run.length > 1 && runMin && runMax ? `${run.length} months of ${MONTHS[i].slice(-4)} have run between ${metric.fmt(runMin.x)} in ${shortM(runMin.m)} and ${metric.fmt(runMax.x)} in ${shortM(runMax.m)}.` : null,
      mYoy != null ? `${shortM(f.month)} sits ${chg(mDeltaY)} than ${shortM(MONTHS[i - 12])} (${metric.fmt(mYoy)}), which is ${(mDeltaY < 0) === metric.goodDown ? "favourable" : mDeltaY === 0 ? "level" : "unfavourable"} year over year.` : null,
      metric.eyebrow === "Tickets" ? driverText : metric.eyebrow === "Repairs" ? repairs : metric.eyebrow === "Calls" ? calls : null
    ].filter(Boolean).join(" ");
    const prior = a >= 12 ? metric.data.slice(a - 12, i + 1 - 12) : null;
    return { no: String(k + 1).padStart(2, "0"), key: metric.key, name: metric.name, eyebrow: metric.eyebrow, read: favourable == null ? "Level" : favourable ? "Favourable" : "Unfavourable", hero, supporting, unit: metric.unit, data: metric.data, prior: prior && prior.some((x) => x != null) ? prior : null, priorLabel: String(+MONTHS[i].slice(-4) - 1) };
  });
  return { f, verdict: v.label, headline, driverText, tickets, repairs, calls, topIssues, lenses, footnote: `Month-over-month against ${f.prevMonth}; rate movements are per 100 subscribers. Churn is excluded from this read until the churn model refresh lands (last reported ${CHURN_THRU}).` };
}
function healthSections(sc, i, a, b, prefix = "health") {
  const h = healthRead(sc, i, a);
  const out = [];
  if (h.empty) return [textSec(`${prefix}`, `Health Read — ${MONTHS[i]}`, [h.empty])];
  h.lenses.forEach((l) => {
    const defs = [{ key: "actual", label: "Actual", unit: l.unit, values: l.data }];
    if (l.prior) defs.push({ key: "prior", label: l.priorLabel, unit: l.unit, values: l.prior.concat(Array(Math.max(0, (b - a + 1) - l.prior.length)).fill(null)) });
    const series = { months: MONTHS.slice(a, b + 1), series: { actual: { label: "Actual", unit: l.unit, values: l.data.slice(a, b + 1) }, ...(l.prior ? { prior: { label: l.priorLabel, unit: l.unit, values: l.prior } } : {}) } };
    out.push(textSec(`${prefix}-${l.no}-${l.key}`, `${l.no} · ${sc === "All" ? "All products" : sc} · ${l.eyebrow} · ${l.name}`, [l.hero, l.supporting], l.read, `Verdict for the month: ${h.verdict}. Lens sections carry their chart under data.series (series shape).`, { series }));
  });
  if (sc !== "All") {
    const c = toolReply("get_health_commentary", { product: sc }).commentary;
    const items = typeof c === "string" ? [{ title: "Commentary", body: c }] : [
      ...c.bullets.map((bl) => ({ title: "Context", body: bl })),
      ...c.themes.map((t) => ({ title: t.theme, body: [t.share, t.note].filter(Boolean).join(" · "), meta: { share: t.share, rootCauses: t.rootCauses, inProgress: t.inProgress, relatedInitiatives: t.relatedInitiatives, note: t.note } }))
    ];
    out.push(listSec(`${prefix}-commentary`, "Commentary", items, `Published commentary for ${LATEST}; edits made in the dashboard are browser-local and not served here.`));
  }
  return out;
}

// ---- KPI cards (mirrors scopeTiles) ----
// The dashboard opens the month's context in a pop-up when a KPI card is clicked. Here the same context rides on the card:
// the headline plus the part that applies to the metric (calls, tickets with the main reason and top issues, or repairs).
function withContext(cards, sc, upTo) {
  const h = healthRead(sc, upTo, upTo);
  if (h.empty) return cards;
  return cards.map((c) => {
    const parts = [{ title: "Headline", body: h.headline }];
    if (/^Calls offered/.test(c.label)) parts.push({ title: "Calls", body: h.calls });
    else if (/^Ticket/.test(c.label)) { if (h.driverText) parts.push({ title: "Main reason", body: h.driverText }); parts.push({ title: "Tickets", body: h.tickets }); h.topIssues.forEach((t, k) => parts.push({ title: k === 0 ? `Top issues, ${LATEST_SHORT} · ${t.title}` : t.title, body: t.body })); }
    else if (/^Repair/.test(c.label)) parts.push({ title: "Repairs / dispatches", body: h.repairs });
    return { ...c, context: parts.filter((x) => x.body) };
  });
}
function kpiCards(sc, upTo) {
  if (sc === "SH+") return [
    cardFromSeries("Calls offered rate per 100 subs", DATA.callsRate["SH+"], { unit: "per 100 subscribers", isRate: true, upTo }),
    cardFromSeries("Calls offered (SH+)", DATA.callsOffered["SH+"], { unit: "count", upTo }),
    cardFromSeries("Ticket volume", DATA.ticketVolume["SH+"], { unit: "count", upTo }),
    cardFromSeries("Ticket rate per 100 subs", DATA.ticketRate["SH+"], { unit: "per 100 subscribers", isRate: true, upTo }),
    cardFromSeries("Repair volume", DATA.repairVolume["SH+"], { unit: "count", upTo }),
    cardFromSeries("Repair / dispatch rate per 100 subs", DATA.repairRate["SH+"], { unit: "per 100 subscribers", isRate: true, upTo }),
    cardFromSeries("Subscriber base", DATA.subBase["SH+"], { unit: "count", goodWhenDown: false, upTo })
  ];
  return [
    cardFromSeries("Calls offered rate per 100 subs", DATA.callsRate[sc], { unit: "per 100 subscribers", isRate: true, upTo }),
    cardFromSeries(sc === "All" ? "Calls offered (all products)" : `Calls offered (${sc})`, callsSeries(sc), { unit: "count", upTo }),
    cardFromSeries(sc === "All" ? "Ticket volume (all products)" : "Ticket volume", DATA.ticketVolume[sc], { unit: "count", upTo }),
    cardFromSeries("Ticket rate per 100 subs", DATA.ticketRate[sc], { unit: "per 100 subscribers", isRate: true, upTo }),
    cardFromSeries("Repair / dispatch rate per 100 subs", DATA.repairRate[sc], { unit: "per 100 subscribers", isRate: true, upTo }),
    cardFromSeries("Churn rate per 100 subs", DATA.churnRate[sc], { unit: "per 100 subscribers", isRate: true, upTo }),
    cardFromSeries("Subscriber base", DATA.subBase[sc], { unit: "count", goodWhenDown: false, upTo }),
    ...(DATA.b2bVoC[sc] ? [cardFromSeries("Voice of Customer (B2B)", DATA.b2bVoC[sc], { unit: "% (lower is better)", isRate: true, upTo })] : [])
  ];
}
function annualChurnText(p) {
  const y = DATA.annualChurn[p];
  if (!y) return null;
  return `Annual churn (go/national RGU): ${y.yoyPts <= 0 ? "▼" : "▲"} ${Math.abs(y.yoyPts).toFixed(2)} per 100 subs YoY — 2026 YTD ${y.y2026.toFixed(2)} vs 2025 ${y.y2025.toFixed(2)} per 100 subs`;
}

// ---- initiatives (table + timeline, mirrors InitiativeRows / InitiativeTimeline) ----
const MON3 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monAbs = (mon, yr) => yr * 12 + MON3.indexOf(mon);
function parseTimeline(tl) {
  if (!tl) return null;
  let m;
  if ((m = tl.match(/^([A-Z][a-z]{2}) [–-] ([A-Z][a-z]{2}) (\d{4})$/)) && MON3.includes(m[1]) && MON3.includes(m[2])) return { s: monAbs(m[1], +m[3]), e: monAbs(m[2], +m[3]), kind: "range" };
  if ((m = tl.match(/^([A-Z][a-z]{2}) (\d{4})/)) && MON3.includes(m[1])) { const a = monAbs(m[1], +m[2]); return { s: a, e: a, kind: "month" }; }
  if ((m = tl.match(/^Q([1-4]) (\d{4})$/))) { const s = +m[2] * 12 + (+m[1] - 1) * 3; return { s, e: s + 2, kind: "quarter" }; }
  if ((m = tl.match(/^(\d{4})\b/))) { const s = +m[1] * 12; return { s, e: s + 11, kind: "year" }; }
  return null;
}
const absLabel = (a) => `${MON3[a % 12]} ${Math.floor(a / 12)}`;
function timelineHasMonth(tl, month) {
  if (tl.includes(month)) return true;
  const m = tl.match(/^([A-Z][a-z]{2}) [–-] ([A-Z][a-z]{2}) (\d{4})$/), [mon, yr] = month.split(" ");
  if (!m || m[3] !== yr) return false;
  const a = MON3.indexOf(m[1]), b = MON3.indexOf(m[2]), i = MON3.indexOf(mon);
  return a >= 0 && b >= 0 && i >= a && i <= b;
}
const IMPACT_LABEL = { H: "High", M: "Medium", L: "Low" };
const pillarName = (n) => (PILLARS.find((p) => p.n === n) || {}).name || null;
const initRow = (it) => ({ initiative: it.name, product: it.p, theme: it.theme, status: it.status, timeline: it.timeline, prime: it.prime, impact: it.impact ? IMPACT_LABEL[it.impact] : null, pillar: it.pillar, pillarName: pillarName(it.pillar), description: it.desc });
const INIT_COLS = [col("initiative", "Initiative"), col("product", "Product"), col("theme", "Theme"), col("status", "Status"), col("timeline", "Timeline"), col("prime", "Prime"), col("impact", "Impact (HSIA only)"), col("pillar", "Pillar"), col("pillarName", "Pillar name"), col("description", "Description")];
function initiativesTable(id, title, items, note) { return tableSec(id, title, INIT_COLS, items.map(initRow), note); }
function timelineTable(id, title, items, note) {
  const parsed = items.map((it) => ({ it, t: parseTimeline(it.timeline) }));
  const rows = parsed.map(({ it, t }) => ({ initiative: it.name, product: it.p, pillar: it.pillar, pillarName: pillarName(it.pillar), status: it.status, timeline: it.timeline, start: t ? absLabel(t.s) : null, end: t ? absLabel(t.e) : null, kind: t ? t.kind : "undated", prime: it.prime, theme: it.theme }));
  rows.sort((x, y) => (x.pillar - y.pillar) || ((x.start || "zz") > (y.start || "zz") ? 1 : -1));
  return tableSec(id, title, [col("initiative", "Initiative"), col("product", "Product"), col("pillar", "Pillar"), col("pillarName", "Pillar name"), col("status", "Status"), col("timeline", "Timeline (as written)"), col("start", "Start month"), col("end", "End month"), col("kind", "Timeline kind"), col("prime", "Prime"), col("theme", "Theme")], rows, note || `Gantt rows by pillar; undated timelines ("—", "Ongoing", "In planning") carry kind "undated". Latest reported month ${LATEST}.`);
}

// ---- ticket issues & movers (mirrors TicketIssuesSection) ----
function issueRow(product, r) {
  const themes = issueThemes(product, r.issue), cov = initiativesByTheme(product, themes, r.issue);
  return { issue: r.issue, group: r.grp, ...(product === "HSIA" ? { painPoint: hsiaPainPoint(r.issue) } : {}), latest: r.a26, priorMonth: r.prev ?? null, priorYear: r.a25 || null, momDelta: r.prev != null ? r.a26 - r.prev : null, momPct: r.prev ? round(((r.a26 - r.prev) / r.prev) * 100, 1) : null, yoyDelta: r.a25 ? r.a26 - r.a25 : null, yoyPct: r.a25 ? round(((r.a26 - r.a25) / r.a25) * 100, 1) : null, newIn2026: !r.a25, initiativeThemes: themes, initiativeCoverage: cov.length, coveringInitiatives: cov.map((c) => c.name) };
}
const ISSUE_COLS = (product) => [col("issue", "Issue (Category › Sub-category)"), col("group", "Recurring-issue group"), ...(product === "HSIA" ? [col("painPoint", "Customer pain point")] : []), col("latest", LOOKER_SHORT, "count"), col("priorMonth", LOOKER_PREV_SHORT, "count"), col("priorYear", LOOKER_PRIOR_SHORT, "count"), col("momDelta", "MoM", "count"), col("momPct", "MoM %", "%"), col("yoyDelta", "YoY", "count"), col("yoyPct", "YoY %", "%"), col("newIn2026", "New in 2026"), col("initiativeThemes", "Initiative theme"), col("initiativeCoverage", "Initiative coverage (count)"), col("coveringInitiatives", "Covering initiatives")];
function ticketIssueSections(product, prefix, n) {
  const L = LOOKER[product];
  const t = (s) => `${n} · Ticket issues & movers · ${s}`;
  const out = [
    listSec(`${prefix}-rising`, t(`Top rising issues · ${LOOKER_MOM}`), L.rising.map((r) => ({ title: r.issue, body: `${sNum(r.delta)} MoM (${sPct(r.prev ? (r.delta / r.prev) * 100 : null)})${product === "HSIA" ? ` · ${hsiaPainPoint(r.issue)}` : ""}`, meta: issueRow(product, r) }))),
    listSec(`${prefix}-falling`, t(`Top falling issues · ${LOOKER_MOM}`), L.falling.map((r) => ({ title: r.issue, body: `${sNum(r.delta)} MoM (${sPct(r.prev ? (r.delta / r.prev) * 100 : null)})${product === "HSIA" ? ` · ${hsiaPainPoint(r.issue)}` : ""}`, meta: issueRow(product, r) }))),
    tableSec(`${prefix}-top-issues`, t(`Top issues by ticket volume — ${LOOKER_LATEST}`), ISSUE_COLS(product), L.topIssues.map((r) => issueRow(product, r)), `Looker ticket categories from the Churn Measurement 2026 workbook; each issue is mapped to the theme(s) used by the product's initiatives and coverage counts the initiatives carrying those themes${product === "SHS" ? " (SHS themes are the pillar sub-themes from the workbook)" : ""}. MoM compares ${LATEST} against the prior month; YoY compares ${LATEST} against ${LATEST_PRIOR}. Rising and falling issues are the largest month-over-month volume movers among issues with 100+ tickets.`)
  ];
  if (product === "HSIA") out.push(listSec(`${prefix}-pain-points`, t("Customer pain points · how Looker ticket types are grouped (hsia_ticket_recategorization tab)"), HSIA_PAIN_POINTS.map((pp) => ({ title: pp.name, body: pp.types }))));
  return out;
}

// ---- product overview page (mirrors ProductPage) ----
function overviewPage(product, a, b) {
  const upTo = b, latestLabel = MONTHS[b];
  const S = [];
  S.push(sec("cards", "KPI cards", "cards", withContext(kpiCards(product, upTo), product, upTo), "Latest value as of the `to` month with MoM and YoY; rates per 100 subscribers, B2B in points. Each card carries `context`, the monthly context the dashboard shows in a pop-up when the card is clicked."));
  const ac = annualChurnText(product);
  if (ac) S.push(textSec("annual-churn", "Annual churn", [ac], DATA.annualChurn[product].yoyPts <= 0 ? "favourable" : "unfavourable"));
  if (CHILD_PAGES[product]) S.push(listSec("sub-pages", "Sub-pages", CHILD_PAGES[product].map((id) => ({ title: CHILD_LABEL[id], meta: { url: `${DASHBOARD_URL}#${id}` } }))));
  if (product === "SH+") S.push(textSec("about", "About SH+", ["SmartHome+ KPIs come from the SH+ reliability KPIs workbook: subscriber base, calls and ticket volume from Jan 2025, ticket and repair rates from Jul 2025. Churn, ticket categories and improvement initiatives are not yet reported for SH+."]));
  let n = 0; const num = () => String(++n).padStart(2, "0");
  // 01 Health Read
  const hn = num();
  healthSections(product, upTo, a, b, `s${hn}-health`).forEach((s) => S.push({ ...s, title: `${hn} · Health Read — ${latestLabel} · ${s.title}` }));
  // 02 Calls
  const split = CALLS_SPLIT[product];
  const callsNote = product === "SHS" ? "SHS contacts, offered vs. answered." : product === "SH+" ? "SH+ contacts offered vs answered (SH+ reliability KPIs workbook)." : product === "HSIA" ? "HSIA contacts offered vs answered — TS Calls Offered by Product workbook (Actuals tabs), summing every field containing HSIA." : "TV contacts offered vs answered, rolled up across platforms — TS Calls Offered by Product workbook (Actuals tabs): IPTV West + TV+ (OPUS) + PIK + PFE - IPTV + TQ ILEC - IPTV.";
  const cln = num();
  S.push(seriesSec(`s${cln}-calls-rate`, `${cln} · Calls · Calls offered rate per 100 subs`, a, b, [{ key: "callsRate", label: "Calls offered per 100 subs", unit: "per 100 subscribers", values: DATA.callsRate[product] }], "Calls offered over the subscriber base, per 100 subscribers."));
  S.push(seriesSec(`s${cln}-calls`, `${cln} · Calls · Contacts (${product}) — offered (bars) and answered (line)`, a, b, [{ key: "offered", label: "Offered", values: split ? split.offered : DATA.callsOffered[product] }, { key: "answered", label: "Answered", values: split ? split.answered : DATA.callsAnswered[product] }], callsNote));
  // 03 Tickets
  const tn = num();
  S.push(seriesSec(`s${tn}-tickets`, `${tn} · Tickets — volume (bars) and rate (line, per 100 subs)`, a, b, [{ key: "ticketVolume", label: "Ticket volume", values: DATA.ticketVolume[product] }, { key: "ticketRate", label: "Ticket rate", unit: "per 100 subscribers", values: DATA.ticketRate[product] }], product === "SH+" ? "SH+ ticket volume from Jan 2025 and ticket rate from Jul 2025 (SH+ reliability KPIs workbook)." : "Ticket volume on the left axis, ticket rate on the right axis (Reliability Deact KPIs tab)."));
  const L = LOOKER[product];
  if (L) {
    const risers = Object.entries(L.risers || {}).filter(([m]) => { const k = LOOKER_MONTHS.indexOf(m); return k >= a && k <= lookerEnd(b); }).map(([m, r]) => ({ month: m, issue: r.issue, pct: r.pct, from: r.from, to: r.to }));
    S.push(seriesSecL(`s${tn}-categories`, `${tn} · ${L.catSource === "recategorization" ? `Ticket volume by customer pain point — largest ${L.topCat.name}` : `Looker ticket volume by category — top category ${L.topCat.name}`}`, a, b, [{ key: "total", label: "Total", values: L.monthlyTotal }, ...L.cats.map((c, k) => ({ key: `cat${k + 1}`, label: c.name, values: c.series }))], L.catSource === "recategorization" ? `hsia_ticket_recategorization tab, Churn Measurement 2026 workbook. Looker ticket types rolled up to customer pain points; ${L.topCat.name} sits at the base of each bar.` : `Looker ticket categories, Churn Measurement 2026 workbook. The five largest Category 1 groups (by ${LATEST} volume) with the remainder as other categories.`));
    S.push(tableSec(`s${tn}-biggest-riser`, `${tn} · Biggest riser vs prior month (chart tooltip, 2026)`, [col("month", "Month"), col("issue", "Issue"), col("pct", "Rise %", "%"), col("from", "From", "count"), col("to", "To", "count")], risers, "Biggest month-over-month % riser among Looker Category 1 › 2 issues with 100+ tickets in the prior month."));
    ticketIssueSections(product, `s${num()}-issues`, String(n).padStart(2, "0")).forEach((s) => S.push(s));
  }
  // Repairs
  const rn = num();
  S.push(seriesSec(`s${rn}-repairs`, `${rn} · Repairs / Dispatches — volume (bars) and rate (line, per 100 subs)`, a, b, [{ key: "repairVolume", label: "Repair volume", values: DATA.repairVolume[product] }, { key: "repairRate", label: "Repair rate", unit: "per 100 subscribers", values: DATA.repairRate[product] }], product === "SH+" ? "SH+ repairs are reported from Jul 2025 (SH+ reliability KPIs workbook)." : "Repair (dispatch) volume on the left axis, repair rate on the right axis."));
  if (product === "HSIA") S.push(sec(`s${rn}-fibre-spotlight`, `${rn} · HSIA spotlight — severely degraded fibre line`, "series", { months: DATA.hsiaFibreMonths, series: { fibrePct: { label: "Severely degraded fibre line, % of HSIA repairs", unit: "%", values: DATA.hsiaFibrePct } } }, "Share of HSIA repairs coded as severely degraded fibre line (own reporting window in the source; not filtered by from/to). Currently the single largest identified driver of HSIA repairs."));
  if (product !== "SH+") { const cn = num(); S.push(seriesSec(`s${cn}-churn`, `${cn} · Churn · Churn rate per 100 subs (go/national RGU)`, a, b, [{ key: "churnRate", label: product, unit: "per 100 subscribers", values: DATA.churnRate[product] }], `Churn runs behind the other indicators in the source (reported through ${CHURN_THRU}; Jan 2025 was never reported).`)); }
  if (DATA.b2bVoC[product]) { const bn = num(); S.push(seriesSec(`s${bn}-b2b`, `${bn} · Voice of Customer (B2B) · Reliability B2B score`, a, b, [{ key: "b2bVoC", label: product, unit: "% (lower is better)", values: DATA.b2bVoC[product] }], "HSIA West TCS PLT Charter and Toolkit workbook, HSIA West Scorecard tab (Reliability B2B rows). Lower is better.")); }
  const prodInits = INITIATIVES.filter((it) => it.p === product);
  const inn = num();
  if (prodInits.length) {
    S.push(initiativesTable(`s${inn}-initiatives`, `${inn} · Initiatives`, prodInits, `${product} initiatives from ${product === "HSIA" ? "the Product Technical | Churn & VOC Projects Impact sheet" : "the workbook's Initiatives tab"} (${prodInits.length}).`));
    const tln = num();
    S.push(timelineTable(`s${tln}-timeline`, `${tln} · Initiative timeline`, prodInits));
  } else S.push(textSec(`s${inn}-initiatives`, `${inn} · Initiatives`, [`${product} initiatives have not been added to the source workbook yet — this section will populate once they are.`]));
  return S;
}

// ---- All overview (the Overview home page in All scope; mirrors HomePage) ----
function homePage(a, b) {
  const upTo = b, latestLabel = MONTHS[b];
  const S = [];
  const cards = kpiCards("All", upTo);
  const res = sweeprFigure("resolved", upTo), dea = sweeprFigure("deacts", upTo);
  cards.splice(6, 0,
    { label: "Self-serve resolved sessions", value: res.latest, unit: "count", month: res.month, mom: res.mom, yoy: res.yoy, target: res.target, vsTarget: res.vsTarget, note: "Sweepr workflows" },
    { label: "Self-serve deacts saved", value: dea.latest, unit: "count", month: dea.month, mom: dea.mom, yoy: dea.yoy, note: "Sweepr workflows" });
  S.push(sec("cards", "01 · Executive summary · All products at a glance", "cards", cards, "Self-serve cards carry target and vsTarget in addition to the standard fields."));
  S.push(listSec("top-issues", `01 · Top ticket issue per product — ${LOOKER_SHORT}`, PRODUCTS.filter((p) => LOOKER[p]).map((p) => { const t = LOOKER[p].topIssues[0]; return { title: `${p} · ${t.issue}`, body: `${t.a26.toLocaleString("en-CA")} tickets${t.a25 != null ? ` · ${sPct(((t.a26 - t.a25) / t.a25) * 100)} YoY` : ""}`, meta: { product: p, tickets: t.a26, priorYear: t.a25 || null, worse: t.a25 != null && t.a26 > t.a25 } }; })));
  S.push(textSec("how-to-read", "01 · How to read this", [`Comparisons are year-over-year at the end of the selected range. Latest reported month: ${LATEST} for calls, tickets, repairs and base; churn (go/national RGU) is reported through ${CHURN_THRU}. All-product rates are blended: total volume over total subscriber base (churn: base-weighted mean); calls are HSIA + TV + SHS contacts offered. SH+ is reported separately and is not yet included in the All rollup.`, `Annual churn: HSIA ${DATA.annualChurn.HSIA.y2026.toFixed(2)}% 2026 YTD vs ${DATA.annualChurn.HSIA.y2025.toFixed(2)}% 2025 · TV ${DATA.annualChurn.TV.y2026.toFixed(2)}% vs ${DATA.annualChurn.TV.y2025.toFixed(2)}% · SHS ${DATA.annualChurn.SHS.y2026.toFixed(2)}% vs ${DATA.annualChurn.SHS.y2025.toFixed(2)}%.`]));
  healthSections("All", upTo, a, b, "s02-health").forEach((s) => S.push({ ...s, title: `02 · Health Read — ${latestLabel} · ${s.title}` }));
  // 03 scorecard
  const months = MONTHS.slice(a, b + 1);
  const rows = INDICATORS.flatMap((ind) => ind.rows.map((r) => { const row = { category: ind.name, product: r.label, avg2025: agg2025(r.data, ind.agg2025) }; months.forEach((m, k) => { row[m] = r.data[a + k]; }); return row; }));
  S.push(tableSec("s03-scorecard", "03 · Monthly scorecard · Reliability scorecard", [col("category", "Category"), col("product", "Product"), col("avg2025", "2025 (sum for calls, average for rates)"), ...months.map((m) => col(m, m))], rows, `The month at the end of the selected range is the one under review. Calls are contacts offered. HSIA and TV call series come from the TS Calls Offered by Product workbook (Actuals tabs); SHS calls come from the KPI workbook. Churn rate is first reported for Feb 2025.`));
  // 04 recurring issues
  const prods = PRODUCTS.filter((p) => LOOKER[p]);
  S.push(tableSec("s04-recurring-issues", `04 · Ticket analysis · Tickets by recurring issue — ${LATEST}`, [col("issue", "Recurring issue"), ...prods.map((p) => col(p, `${p} · ${LATEST_SHORT}`, "count")), col("total", `Total · ${LATEST_SHORT}`, "count"), col("priorYearTotal", `Total · ${LATEST_PRIOR_SHORT}`, "count"), col("yoyDelta", "YoY", "count"), col("yoyPct", "YoY %", "%")],
    OVERVIEW_ISSUES.filter((r) => prods.some((p) => r[p])).map((r) => { const a26 = prods.reduce((s, p) => s + (r[p] ? r[p][0] : 0), 0), a25 = prods.reduce((s, p) => s + (r[p] ? r[p][1] : 0), 0); const row = { issue: ISSUE_META[r.grp].label }; prods.forEach((p) => { row[p] = r[p] ? r[p][0] : null; }); return { ...row, total: a26, priorYearTotal: a25, yoyDelta: a26 - a25, yoyPct: a25 ? round(((a26 - a25) / a25) * 100, 1) : null }; }),
    "Ticket counts grouped by the five recurring issues from the cross-source reliability synthesis. HSIA counts are the customer pain points from the hsia_ticket_recategorization tab (its Other group sits in the Support row); TV and SHS use the Looker ticket categories. SHS device categories sit outside the 5-issue framework. A falling count is favourable."));
  // 05 pillars
  S.push(tableSec("s05-pillars", "05 · Reliability program · Initiatives by pillar", [col("pillar", "Pillar"), col("pillarName", "Pillar name"), col("sub", "Sub-themes"), col("count", "Initiatives", "count"), col("HSIA", "HSIA", "count"), col("TV", "TV", "count"), col("SHS", "SHS", "count")], PILLARS.map((pl) => { const items = INITIATIVES.filter((it) => it.pillar === pl.n); return { pillar: pl.n, pillarName: pl.name, sub: pl.sub, count: items.length, HSIA: items.filter((i) => i.p === "HSIA").length, TV: items.filter((i) => i.p === "TV").length, SHS: items.filter((i) => i.p === "SHS").length }; }), "Every initiative from the registers grouped under the reliability program's four pillars; the full rows follow."));
  S.push(initiativesTable("s05-initiatives", "05 · Reliability program · All initiatives", INITIATIVES, "HSIA from the Product Technical | Churn & VOC Projects Impact sheet; TV and SHS from the Churn Measurement 2026 workbook's Initiatives tab."));
  S.push(timelineTable("s06-timeline", "06 · Reliability program · Initiative timeline — HSIA, TV and SHS", INITIATIVES));
  return S;
}
function sweeprFigure(key, upTo) {
  const s = SWEEPR[key], li = lastIdx(s.a, upTo);
  if (li < 0) return { latest: null, month: null, target: null, vsTarget: null, mom: null, yoy: null };
  const isRate = key === "churn" || key === "webAppRate" || key === "ivrRate" || key === "cxEasy" || key === "cxSent";
  const goodDown = key === "churn";
  return { latest: s.a[li], month: MONTHS[li], target: s.t[li], vsTarget: s.t[li] != null ? cardMove(s.a[li], s.t[li], goodDown, isRate) : null, mom: li >= 1 ? cardMove(s.a[li], s.a[li - 1], goodDown, isRate) : null, yoy: li >= 12 ? cardMove(s.a[li], s.a[li - 12], goodDown, isRate) : null };
}

// ---- Executive Summary (mirrors buildDeck: four slides) ----
function executivePage(a, b) {
  const upTo = b, month = MONTHS[b];
  const S = [];
  PRODUCTS.forEach((p) => S.push(sec(`slide1-${p}`, `Slide 1 · KPI scorecard · ${month} · ${p}`, "cards", kpiCards(p, upTo), "The slide shows the latest value and the YoY move for each KPI.")));
  const asOf = LOOKER_SHORT, compare = LOOKER_MOM;
  PRODUCTS.filter((p) => LOOKER[p]).forEach((p) => {
    const L = LOOKER[p], t = L.topIssues[0], worse = t.a25 != null && t.a26 > t.a25;
    const mv = (r) => ({ title: r.issue, body: `${sNum(r.delta)} (${sPct(r.prev ? (r.delta / r.prev) * 100 : null)}) · ${compare}`, meta: { delta: r.delta, latest: r.a26, priorMonth: r.prev } });
    S.push(listSec(`slide2-${p}-top-issue`, `Slide 2 · Top ticket issues and movers · ${asOf} · ${p} · top ticket issue`, [{ title: t.issue, body: `${t.a26.toLocaleString("en-CA")} tickets · ${t.a25 != null ? `${sPct(((t.a26 - t.a25) / t.a25) * 100)} YoY` : "new in 2026"}`, meta: { tickets: t.a26, priorYear: t.a25 || null, read: worse ? "unfavourable" : "favourable" } }]));
    S.push(sec(`slide2-${p}-trend`, `Slide 2 · ${p} · ${L.topCat.name} tickets (${L.catSource === "recategorization" ? "recategorized" : "Looker"})`, "series", { months: LOOKER_MONTHS, series: { topCat: { label: L.topCat.name, unit: "count", values: L.topCat.series } } }, `Sparkline ${MONTHS[0]} – ${LATEST}; the slide always shows the full window.`));
    S.push(listSec(`slide2-${p}-rising`, `Slide 2 · ${p} · Rising · ${compare}`, L.rising.slice(0, 3).map(mv)));
    S.push(listSec(`slide2-${p}-falling`, `Slide 2 · ${p} · Falling · ${compare}`, L.falling.slice(0, 3).map(mv)));
  });
  const milestones = INITIATIVES.filter((it) => timelineHasMonth(it.timeline, month));
  S.push(milestones.length
    ? tableSec("slide3-milestones", `Slide 3 · Initiative milestones · ${month}`, [col("product", "Product"), col("initiative", "Initiative"), col("pillarName", "Pillar"), col("theme", "Theme"), col("status", "Status"), col("timeline", "Timeline"), col("prime", "Prime")], milestones.map((it) => ({ product: it.p, initiative: it.name, pillarName: pillarName(it.pillar), theme: it.theme, status: it.status, timeline: it.timeline, prime: it.prime })))
    : textSec("slide3-milestones", `Slide 3 · Initiative milestones · ${month}`, [`No initiative has a milestone dated ${month}.`]));
  S.push(sec("slide4-self-serve", `Slide 4 · Self-serve workflows (Sweepr) · ${month}`, "cards", selfServeCards(upTo), "Self-serve customer workflows are powered by the Sweepr platform. Targets are set in the source for 2026 only; churn impact and deacts saved carry no target."));
  S.push(textSec("source", "Deck source line", [DECK_SOURCE_LINE]));
  return S;
}
const DECK_SOURCE_LINE = "Source: Churn Measurement 2026 workbook (KPIs, Looker ticket categories, HSIA ticket recategorization, initiatives) · Self Assure metrics (Sweepr) · ticket, repair and churn rates are per 100 subscribers";
function selfServeCards(upTo) {
  const res = sweeprFigure("resolved", upTo), web = sweeprFigure("webAppRate", upTo), easy = sweeprFigure("cxEasy", upTo), chn = sweeprFigure("churn", upTo), dea = sweeprFigure("deacts", upTo);
  const c = (label, f, unit) => ({ label, value: f.latest, unit, month: f.month, mom: f.mom, yoy: f.yoy, target: f.target, vsTarget: f.vsTarget });
  return [c("Resolved sessions", res, "count"), c("Web/App resolution rate", web, "%"), c("CX 'Easy to follow'", easy, "score"), c("Sweepr involved churn per 100 subs", chn, "per 100 subscribers"), c("Deacts saved", dea, "count")];
}

// ---- TV by platform (mirrors TvPlatformsPage; the page always shows the 2026 window) ----
function platformsPage(a, b) {
  const S = [];
  const upTo = b;
  TV_PLATFORMS.forEach((p) => {
    const swapTotal = p.swaps2026 ? p.swaps2026.filter((v) => v != null).reduce((x, y) => x + y, 0) : null;
    S.push(sec(`cards-${p.id}`, `${p.name} · ${p.sub}`, "cards", [
      cardFromSeries("Subscriber base", p.base, { unit: "count", goodWhenDown: false, upTo }),
      cardFromSeries("Calls offered rate per 100 subs", p.callsRate, { unit: "per 100 subscribers", isRate: true, upTo }),
      cardFromSeries("Calls offered", p.callsOffered, { unit: "count", upTo }),
      cardFromSeries("Ticket volume", p.tickets, { unit: "count", upTo }),
      cardFromSeries("Ticket rate per 100 subs", p.ticketRate, { unit: "per 100 subscribers", isRate: true, upTo }),
      cardFromSeries("Repair volume", p.repairs, { unit: "count", upTo }),
      cardFromSeries("Repair rate per 100 subs", p.repairRate, { unit: "per 100 subscribers", isRate: true, upTo }),
      { ...cardFromSeries("Repair swaps · 2026 total", p.swaps2026 || [], { unit: "count", upTo }), value: swapTotal, note: "value is the 2026 total; mom is the latest month's move" }
    ]));
  });
  S.push(sec("cards-pik", `${TV_PIK.name} · minor product line · ticket volume only`, "cards", [cardFromSeries("Ticket volume", TV_PIK.tickets, { unit: "count", upTo })]));
  S.push(sec("cards-mixed", `${TV_MIXED.name} · ${TV_MIXED.sub} · subscriber count only`, "cards", [cardFromSeries("Subscriber base", TV_MIXED.base, { unit: "count", goodWhenDown: false, upTo })]));
  S.push(textSec("sources", "Sources", ["Tickets: Looker Ticket Categories split by product (Optik TV (Legacy), TV Evolution and Pik TV). The TV ticket volume and rate include Pik TV, a minor product line shown for volume only; its subscribers are not in the rate base and it is left out of the analysis sections. Subscriber base: TV Customer Base Breakdown workbook, Customer Base - Provisioned tab (month-end provisioned subscribers, all regions except BTV and SPLUS) — Legacy = MediaRoom only, TV Evolution = TTV+ only, Mixed usage = customers on both platforms; the three sum to the TV subscriber base on the TV page. Repairs: 2026 Redwood Scorecard, Repair Tracking Detail — Legacy = IPTV West + TQ ILEC TV; TV Evolution = OPUS + PFE Vulcan - TV; the repair split is 2026 from the 2026 Redwood Scorecard and 2025 from the 2025 Redwood Scorecard, Weekly Repair Projections tab, month-end columns (Mediaroom = IPTV + QC ILEC IPTV, OPUS = OPUS), so platform repair rates can differ from the rolled-up TV repair rate. Swap volumes are repair swap orders from the Tableau Swapped Orders Combined View dashboard, all technologies (Total TV = Legacy; Total OPUS = TV Evolution), Jan – Aug 2026; the September swap pull was not yet available when this update was made."]));
  const plat = (field, unit) => TV_PLATFORMS.map((p) => ({ key: p.id, label: p.name, unit, values: p[field] }));
  S.push(seriesSec("s01-base", "01 · Subscriber base · Subscriber base by platform", a, b, [...plat("base"), { key: "mixed", label: TV_MIXED.name, values: TV_MIXED.base }], "Month-end provisioned subscribers (Customer Base - Provisioned). The migration from Mediaroom to TTV+ is visible in the diverging trends; mixed-usage customers are counted separately from either platform."));
  S.push(seriesSec("s02-calls-rate", "02 · Calls offered · Calls offered rate by platform (per 100 platform subs)", a, b, plat("callsRate", "per 100 subscribers"), "Calls offered over the platform's subscribers in the TS Calls Offered by Product workbook. Legacy = IPTV West, TV Evolution = TV+ (OPUS). TQ ILEC IPTV, PIK and PFE IPTV are in the TV total but in neither platform."));
  S.push(seriesSec("s02-calls", "02 · Calls offered · Calls offered by platform", a, b, plat("callsOffered"), "Contacts offered for the IPTV West and TV+ (OPUS) fields of the TS Calls Offered by Product workbook (Actuals - Calls Offered tab)."));
  S.push(seriesSec("s02-tickets", "03 · Tickets · Ticket volume by platform", a, b, plat("tickets")));
  S.push(seriesSec("s02-ticket-rate", "03 · Tickets · Ticket rate by platform (per 100 platform subs)", a, b, plat("ticketRate", "per 100 subscribers"), "Platform tickets over the platform's provisioned subscriber base (Customer Base - Provisioned)."));
  S.push(seriesSec("s03-repairs", "04 · Repairs / Dispatches · Repair volume by platform", a, b, plat("repairs"), "Platform repair split: 2026 from the 2026 Redwood Scorecard, 2025 from the 2025 Redwood Scorecard, Weekly Repair Projections tab, month-end columns (Mediaroom = IPTV + QC ILEC IPTV, OPUS = OPUS)."));
  S.push(seriesSec("s03-repair-rate", "04 · Repairs / Dispatches · Repair rate by platform (per 100 platform subs)", a, b, plat("repairRate", "per 100 subscribers")));
  S.push(seriesSec("s04-swaps", "05 · Repair swaps · Repair swap volume by platform", a, b, plat("swaps2026"), "Repair swap orders across all technologies, Tableau Swapped Orders Combined View. Reported for 2026. August to October are from the 24 Nov pull (August was restated upward); January to July are from the earlier pull and may be understated."));
  S.push(seriesSec("s05-mixed", "06 · Mixed usage · Mixed-usage subscribers (MR + TTV+)", a, b, [{ key: "mixed", label: TV_MIXED.name, values: TV_MIXED.base }], "Customers provisioned on both Mediaroom and TTV+ at month end (Customer Base - Provisioned). Subscriber count only; tickets and repairs are not yet split for this group."));
  return S;
}

// ---- Self-serve (mirrors SelfServePage) ----
function selfServePage(a, b) {
  const S = [];
  S.push(sec("cards", "Self-serve KPI cards", "cards", selfServeCards(b), "Cards carry target and vsTarget where the source sets a 2026 target."));
  S.push(listSec("banner", "Self Assure program", [{ title: "Self Assure program", body: "The full overview and strategy for the Self Assure program", meta: { url: "https://selfserve.telus.gizmos.run/" } }]));
  S.push(textSec("about", "About", ["Self-serve customer workflows are powered by the Sweepr platform. Targets are set in the source for 2026 only; churn impact and deacts saved carry no target."]));
  const ts = (key, label, unit) => [{ key: "actual", label, unit, values: SWEEPR[key].a }, { key: "target", label: "2026 target", unit, values: SWEEPR[key].t }];
  S.push(seriesSec("s01-resolved", "01 · Resolved sessions vs target · Blended (v2) resolved sessions", a, b, ts("resolved", "Resolved sessions"), "Blended resolved sessions across self-serve workflows. The target series is the 2026 monthly target from the source scorecard."));
  S.push(seriesSec("s02-webapp", "02 · Resolution rates · Web/App resolution rate", a, b, ts("webAppRate", "Web/App rate", "%"), "Share of Web/App self-serve workflow sessions resolved without an agent. 2026 target rises through the year."));
  S.push(seriesSec("s02-ivr", "02 · Resolution rates · CCAI IVR resolution rate", a, b, ts("ivrRate", "CCAI IVR rate", "%"), "Reported Jan – Apr 2026; the source marks May 2026 onward as not available. Target is 14.0% for 2026."));
  S.push(seriesSec("s03-easy", "03 · Customer experience · CX 'Easy to follow' score", a, b, ts("cxEasy", "Easy to follow", "score"), "Customer-rated ease of following the workflow. Reported from Oct 2025; the 2026 target is 4.00."));
  S.push(seriesSec("s03-sentiment", "03 · Customer experience · CX 'Comment sentiment' score", a, b, ts("cxSent", "Comment sentiment", "score"), "Sentiment of free-text workflow comments on a negative scale — less negative is better. Reported from Oct 2025; the 2026 target is -0.50."));
  S.push(seriesSec("s04-churn", "04 · Churn impact · Sweepr involved churn rate (per 100 subs)", a, b, [{ key: "churn", label: "Churn rate", unit: "per 100 subscribers", values: SWEEPR.churn.a }], "Churn rate among customers whose journey involved a Sweepr workflow. Reported for 2026 only; no target is set in the source."));
  S.push(seriesSec("s04-deacts", "04 · Churn impact · Deacts saved", a, b, [{ key: "deacts", label: "Deacts saved", values: SWEEPR.deacts.a }], "Deactivations avoided through self-serve workflow saves. Reported for 2026 only; no target is set in the source."));
  return S;
}

// ---- Friction Free Program (mirrors FfpsPage; no month range) ----
function ffpsPage() {
  const F = FFPS, B = F.benefits, FIN = F.finance, S = [];
  const crsEnd = F.burndown.crs.points[F.burndown.crs.points.length - 1], crsStart = F.burndown.crs.points[0], tkEnd = F.burndown.tickets.points[F.burndown.tickets.points.length - 1];
  const last = F.delivered[F.delivered.length - 1];
  const totalBenefit = B.totals.reduce((x, t) => x + t.v, 0);
  S.push(sec("cards", "Program KPI cards", "cards", [
    cardStatic("Open CRs", crsEnd.v, "count", F.asOf, `${crsEnd.label} · ${crsStart.v} at start of year · ${sNum(crsEnd.net)} vs end of Sep · ${sNum(F.burndown.crs.ytd.net)} YTD`),
    cardStatic("Open tickets", tkEnd.v, "count", F.asOf, `${tkEnd.label} · billing + non-billing · ${sNum(tkEnd.net)} vs end of Sep · ${sNum(F.burndown.tickets.ytd.net)} YTD`),
    cardStatic("Recurring benefit", B.recurring, "$M", F.asOf, `End of Q4 · against $5.6M spend · $${(totalBenefit / 1e6).toFixed(2)}M across CRs, non-billing and billing`),
    cardStatic("CR run-rate benefit", last.rate, "$K per month", last.m, `${F.delivered.reduce((x, m) => x + m.crs.length, 0)} CRs delivered since Feb · $${(last.cum / 1000).toFixed(2)}M cumulative`),
    cardStatic(`${FIN.month} spend`, FIN.monthSpend, "$M", FIN.month, `vs forecast $${FIN.monthForecast.toFixed(2)}M · YTD $${FIN.spendToDate.ytd.toFixed(1)}M · $${FIN.remaining.toFixed(1)}M remaining (${FIN.remainingPct}% of budget)`)
  ]));
  S.push(textSec("about", "About", [`Transcribed from the Friction Free Product Systems program update deck (${F.asOf} edition, ${F.period}). This page does not follow the month range selector.`]));
  const flowCols = [col("label", "Point"), col("open", "Open", "count"), col("net", "Net move", "count"), col("opened", "New", "count"), col("closed", "Closed", "count")];
  S.push(tableSec("s01-crs", `01 · Burndown · ${F.burndown.crs.label}`, flowCols, F.burndown.crs.points.map((p) => ({ label: p.label, open: p.v, net: p.net ?? null, opened: p.opened ?? null, closed: p.closed ?? null })), `${F.burndown.crs.sub}. Year to date (through ${F.burndown.crs.ytd.through}): ${F.burndown.crs.ytd.opened} new CRs, ${F.burndown.crs.ytd.closed} closed, net ${sNum(F.burndown.crs.ytd.net)}.`));
  S.push(tableSec("s01-tickets", `01 · Burndown · ${F.burndown.tickets.label}`, flowCols.slice(0, 3), F.burndown.tickets.points.map((p) => ({ label: p.label, open: p.v, net: p.net ?? null })), `${F.burndown.tickets.sub}. Net change vs start of year ${sNum(F.burndown.tickets.ytd.net)}. Year to date: ${F.burndown.tickets.ytd.opened.toLocaleString("en-CA")} new (${F.burndown.tickets.ytd.openedTickets} tickets · ${F.burndown.tickets.ytd.openedProactive} proactive), ${F.burndown.tickets.ytd.closed} closed, ${F.burndown.tickets.ytd.cancelled} cancelled. ${F.burndown.tickets.note}`));
  S.push(textSec("s02-headline", "02 · Benefits", [B.headline, B.sub]));
  S.push(tableSec("s02-crs", `02 · Benefits · ${B.crs.title}`, [col("quarter", "Quarter"), col("churn", "Churn", "$"), col("calls", "Calls", "$"), col("sbc", "SBC", "$"), col("total", "Total", "$")], B.crs.labels.map((q, i) => ({ quarter: q, churn: B.crs.churn[i], calls: B.crs.calls[i], sbc: B.crs.sbc[i], total: B.crs.churn[i] + B.crs.calls[i] + B.crs.sbc[i] })), B.crs.notes.join(" · ")));
  S.push(tableSec("s02-non-billing", `02 · Benefits · ${B.nonBilling.title}`, [col("quarter", "Quarter"), col("total", "Benefit", "$")], B.nonBilling.labels.map((q, i) => ({ quarter: q, total: B.nonBilling.total[i] })), B.nonBilling.notes.join(" · ")));
  S.push(tableSec("s02-billing", `02 · Benefits · ${B.billing.title}`, [col("month", "Month"), col("ebitda", "Cumulative EBITDA benefit", "$")], B.billing.labels.map((m, i) => ({ month: m, ebitda: B.billing.ebitda[i] }))));
  S.push(tableSec("s02-billing-drivers", "02 · Benefits · Billing defects: remediation drivers", [col("month", "Month"), col("calls", "Calls", "count"), col("contra", "Contra", "$")], B.billing.drivers.map((d) => ({ month: d.m, calls: d.calls, contra: d.contra })), B.billing.note));
  S.push(listSec("s02-totals", "02 · Benefits · Totals", B.totals.map((t) => ({ title: t.label, body: `$${t.v.toLocaleString("en-CA")}`, meta: { value: t.v, unit: "$" } }))));
  S.push(sec("s03-billing-tickets", "03 · Billing tickets · Billing tickets: executive overview", "cards", [cardStatic(`${F.billingTickets.start.m} total billing tickets`, F.billingTickets.start.v, "count", F.billingTickets.start.m), cardStatic(`${F.billingTickets.end.m} total billing tickets`, F.billingTickets.end.v, "count", F.billingTickets.end.m), cardStatic(`Change (${F.billingTickets.start.m.slice(0, 3)} → ${F.billingTickets.end.m.slice(0, 3)})`, F.billingTickets.delta, "count", F.billingTickets.end.m), cardStatic("Closed to date", F.billingTickets.closed, "count", F.billingTickets.end.m), cardStatic("Cancelled to date", F.billingTickets.cancelled, "count", F.billingTickets.end.m)], F.billingTickets.period));
  const crCols = [col("month", "Month"), col("id", "CR"), col("name", "Name"), col("statement", "Customer problem statement"), col("tag", "Benefit tag")];
  S.push(tableSec("s04-pipeline", "04 · CR delivery timeline (Sep – Dec 2026)", [...crCols, col("expectedRate", "Expected monthly benefit", "$K per month")], F.pipeline.flatMap((mo) => mo.crs.map((c) => ({ month: mo.m, id: c.id, name: c.name || null, statement: c.t, tag: c.tag || null, expectedRate: mo.rate }))), F.pipelineNote));
  S.push(sec("s05-finance-cards", "05 · Finance", "cards", [
    cardStatic(`${FIN.month} spend`, FIN.monthSpend, "$M", FIN.month, `vs forecast $${FIN.monthForecast.toFixed(2)}M`),
    cardStatic("Spend to date", FIN.spendToDate.ytd, "$M", FIN.month, `Q1 $${Math.round(FIN.spendToDate.q1 * 1000)}K · Q2 $${FIN.spendToDate.q2.toFixed(2)}M · Q3 $${FIN.spendToDate.q3.toFixed(2)}M · Q4 $${FIN.spendToDate.q4.toFixed(2)}M`),
    cardStatic("H2 forecast Q3", FIN.h2Forecast.q3, "$M", null), cardStatic("H2 forecast Q4", FIN.h2Forecast.q4, "$M", null),
    cardStatic("Remaining budget", FIN.remaining, "$M", FIN.month, `${FIN.remainingPct}% of total`),
    cardStatic("H1 spend", FIN.h1.spend, "$M"), cardStatic("H1 benefits", FIN.h1.benefits, "$M"), cardStatic("H2 spend (forecast)", FIN.h2.spend, "$M"), cardStatic("H2 benefits", FIN.h2.benefits, "$M")
  ]));
  S.push(tableSec("s05-projects", "05 · Finance · Project spend summary", [col("project", "Project"), col("monthSpend", `${FIN.month} spend`, "$K"), col("toDate", "Spend to date", "$K"), col("allocation", "Allocation", "$K"), col("remaining", "Remaining to spend", "$K")], [...FIN.projects, FIN.projectTotal].map((p) => ({ project: p.name, monthSpend: p.m, toDate: p.toDate, allocation: p.alloc, remaining: p.remaining }))));
  S.push(tableSec("s05-quarterly", "05 · Finance · Spend and receipts by quarter", [col("project", "Project"), col("q1Spend", "Q1 spend", "$K"), col("q1Receipts", "Q1 receipts", "$K"), col("q2Spend", "Q2 spend", "$K"), col("q2Receipts", "Q2 receipts", "$K"), col("q3Spend", "Q3 spend", "$K"), col("q3Receipts", "Q3 receipts", "$K"), col("q4Spend", "Q4 forecast spend", "$K"), col("q4Receipts", "Q4 forecast receipts", "$K")], [...FIN.quarterly, FIN.quarterlyTotal].map((p) => ({ project: p.name, q1Spend: p.q1[0], q1Receipts: p.q1[1], q2Spend: p.q2[0], q2Receipts: p.q2[1], q3Spend: p.q3[0], q3Receipts: p.q3[1], q4Spend: p.q4[0], q4Receipts: p.q4[1] })), "Receipts null = TBD, not yet reported in the source."));
  return S;
}

// ---- Notes Analysis (mirrors HsiaTicketAnalysisPage / TvTicketAnalysisPage) ----
const AN_MONTHS = HSA.months.map((m) => m.slice(0, 3)), AN_SURVEY_MONTHS = HSS.months.map((m) => m.slice(0, 3));
const [SV_M0, SV_M1, SV_M2] = AN_SURVEY_MONTHS, SV_LAST = HSS.months[2], SV_MOM = `${SV_M2} vs ${SV_M1}`;
const recItems = (recs, product) => recs.map((r) => ({ title: `${r.pri} · ${r.title}`, body: `Evidence: ${r.evidence} Action: ${r.action}`, meta: { priority: r.pri, tag: r.tag, evidence: r.evidence, action: r.action, initiatives: r.initiatives || [], product } }));
const moverItems = (rows) => rows.map((r) => ({ title: r.name, body: `${sNum(r.delta)}${r.unit || ""}${r.pct != null ? ` (${sPct(r.pct, 0)})` : ""}`, meta: { values: r.v || null, delta: r.delta, pct: r.pct ?? null } }));
function notesPage(product) {
  const A = NOTES_ANALYSIS[product], K = A.tickets, S = [];
  // The notes window carries one more month than the first three (Aug to Oct): the last may be month to date (A.partialLast, A.days).
  const months = Object.assign([...A.months], { perDay: A.partialLast ? A.days : null });
  const NM = months.length, L = NM - 1, PV = NM - 2, months3 = months.slice(0, 3);
  const dAll = K.divergence.all, dF = K.divergence.field;
  const latest = months[L];
  S.push(sec("cards", "Notes analysis KPI cards", "cards", [
    cardFromN(`${product} tickets analysed`, K.total, { unit: "count", perDay: months.perDay, months, note: `${latest} · agent + technician notes` }),
    cardFromN("Field visits", K.closure.map((c) => c.field_visit_pct), { unit: "% of tickets", isRate: true, goodWhenDown: false, months, note: `tickets with a technician determination · ${months[PV - 1].slice(0, 3)} ${K.closure[PV - 1].field_visit_pct}% · ${months[PV].slice(0, 3)} ${K.closure[PV].field_visit_pct}%` }),
    cardFromN("Education / no-fault closures", dAll.map((d) => d.nofault), { unit: "% of closed tickets", isRate: true, months }),
    cardFromN("Categorisation divergence", dAll.map((d) => d.reattribution), { unit: "% (closure domain ≠ agent category, all closures)", isRate: true, months }),
    cardFromN("Field-visit divergence", dF.map((d) => d.reattribution), { unit: "% (technician finding ≠ agent category)", isRate: true, months })
  ]));
  S.push(textSec("about", "About", [product === "HSIA"
    ? `${fmtNum(K.total.reduce((x, y) => x + y, 0))} HSIA tickets, ${months[0].slice(0, 3)} – ${latest}, from the weekly notes exports (${A.partialLast ? `the ${latest.slice(0, 3)} export is month to date, to the end of 30 Nov, a part day, so counts are compared per day` : "every month is complete"}); movements compare ${latest} with ${months[PV]}; the rising and falling sub-category lists still compare ${months[2]} with ${months[1]}. Agent grouping = Category 1–3 and Agent Notes; closure grouping = Resolution 1–3 and Resolution Text (a technician determination is present on ${K.closure[L].field_visit_pct}% of tickets; ${K.closure[L].no_closure_code_pct}% carry no closure code). Text themes are keyword-classified and indicative.`
    : `${fmtNum(K.total.reduce((x, y) => x + y, 0))} TV tickets, ${months[0].slice(0, 3)} – ${latest} (${A.partialLast ? `the ${latest.slice(0, 3)} export is month to date, to the end of 30 Nov, a part day, so counts are compared per day` : "every month is complete"}); movements compare ${latest} with ${months[PV]}; the rising and falling sub-category lists still compare ${months[2]} with ${months[1]}. Agent grouping = Category 1–3 and Agent Notes; closure grouping = Resolution 1–3 and Resolution Text (a technician determination is present on ${K.closure[L].field_visit_pct}% of tickets; the rest are agent closures). Text themes are keyword-classified and indicative.`]));
  // 01 top issues by agent categorisation
  if (K.c1) S.push(sec("s01-category1", "01 · Top issues by agent categorisation · Category 1 (agent)", "cards", K.c1.map((c) => cardFromN(c.name, c.v, { unit: "count", perDay: months.perDay, months, note: `${(c.v[L] / K.total[L] * 100).toFixed(1)}% of ${latest} tickets` }))));
  S.push(tableSec("s01-agent-categories", `01 · Top issues by agent categorisation · ${product === "HSIA" ? "Category 1 › Category 2 (agent)" : "Category 1 (agent)"}`, monthCols("Agent category", months, [col("share", `Share · ${latest}`, "%")]), monthRows(K.agentCat, months, (it) => ({ share: round((it.v[L] / K.total[L]) * 100, 1) }))));
  S.push(listSec("s01-movers-rising", `01 · Sub-category movers · Rising · ${months[2]} vs ${months[1]}`, moverItems(K.rising)));
  S.push(listSec("s01-movers-falling", `01 · Sub-category movers · Falling · ${months[2]} vs ${months[1]}`, moverItems(K.falling)));
  S.push(textSec("s01-notes", "01 · Sources & notes", [product === "HSIA"
    ? "Movers rank sub-categories with at least 150 tickets in Sep or Oct by absolute change (Oct vs Sep). October is a broad easing on the access side: Connectivity › No Dataflow › All Devices Affected fell 1,108 tickets (−9.2%), ONT Not Ranged › Alarm Light 443 (−12.0%) and No Sync › No DSL Light 321 (−14.1%). Wi-Fi is the one area still rising: Wireless › Can't Connect › Some Devices Affected is the top riser (+180, +21.4%) and Wireless › Disconnects edged up. Incompatible Equipment and its Connectivity sub-code fell together (3,466 → 3,170, −8.5%)."
    : "Movers rank sub-categories with at least 150 tickets in Sep or Oct by absolute change (Oct vs Sep). The September risers have stopped rising: STB No Boot › Stuck on Initializing eased 182 tickets (−3.5%, with the export ending on 30 Oct), Digital Box › No Boot fell 218 (−9.1%) and Reboot Loop 148 (−13.8%). The October risers are picture quality: Video Issues › Stop/Stuttering/Freezing +431 (+18.7%) and Pixelization +128 (+43.0%), with Channel Issues › Missing Channels +141 (+7.3%)."]));
  // 02 agent vs technician
  S.push(textSec("s02-about", "02 · Agent vs technician categorisation · About this section", [product === "HSIA"
    ? "Each agent Category 1 › 2 maps to a symptom domain (access line & ONT, gateway / dataflow, speed, Wi-Fi, equipment compatibility); each closure (Resolution 1–2) maps to a cause domain. Alignment means the closure domain is one the symptom would predict; divergence is everything else, with education / no fault broken out because it is the single largest cause. The all-closures panel scores every closed ticket; the field-visits panel scores only tickets with a written technician determination."
    : "Each agent Category 1 maps to a symptom domain, each closure (Resolution 1–2) to a cause domain. Alignment means the closure domain is one the symptom would predict (STB No Boot closing as STB hardware or connectivity, for example); divergence is everything else, with education / no fault broken out because it is the single largest cause. The all-closures panel scores every closed ticket; the field-visits panel scores only tickets with a written technician determination."]));
  const divRows = (D, isField) => {
    const keys = [["Divergence score (re-attributed)", "reattribution"], ["Aligned with agent category", "alignment"], ["Closed as education / no fault", "nofault"]].concat(isField || product === "HSIA" ? [["Determined non-TELUS caused", "nontelus"]] : []);
    const rows = keys.map(([label, key]) => { const r = { indicator: label }; months.forEach((m, i) => { r[m] = D[i][key]; }); r.changeBps = Math.round((D[L][key] - D[PV][key]) * 100); return r; });
    const base = { indicator: isField ? "Field visits" : "Closed tickets" }; months.forEach((m, i) => { base[m] = isField ? D[i].visits : D[i].closed; }); base.changeBps = null;
    return rows.concat([base]);
  };
  const divCols = [col("indicator", "Indicator"), ...months.map((m) => col(m, m, "%")), col("changeBps", `Δ ${months[L].slice(0, 3)} vs ${months[PV].slice(0, 3)}`, "bps")];
  S.push(tableSec("s02-all-closures", "02 · Agent vs technician categorisation · All closures (agent or technician)", divCols, divRows(dAll, false)));
  S.push(tableSec("s02-field-visits", "02 · Agent vs technician categorisation · Field visits only (technician determination)", divCols, divRows(dF, true)));
  if (K.domainMix) S.push(tableSec("s02-domain-mix", `02 · Where closures land — agent symptom domain × closure cause domain, all closures, ${latest}`, [col("agentDomain", "Agent domain"), col("closed", "Closed", "count"), ...K.closureDomains.map((h, i) => col(`d${i + 1}`, h, "% of closed"))], K.domainMix.map((r) => { const row = { agentDomain: r.agent, closed: r.n }; r.v.forEach((x, i) => { row[`d${i + 1}`] = r.n ? round((x / r.n) * 100, 0) : null; }); return row; })));
  S.push(tableSec("s02-by-category", `02 · By agent category — all closures, ${latest}`, [col("category", "Agent category"), col("tickets", "Tickets", "count"), col("aligned", "Aligned", "%"), col("divergence", "Divergence", "%"), col("noFault", "Education / no fault", "%"), col("topClosureDomains", "Most common closure domains")], K.divergence.perCat.map((c) => ({ category: c.cat, tickets: c.n, aligned: c.alignment, divergence: round(100 - c.alignment, 1), noFault: c.nofault, topClosureDomains: c.techTop }))));
  S.push(tableSec("s02-by-category-field", `02 · By agent category — field visits only, ${latest}`, [col("category", "Agent category"), col("visits", "Visits", "count"), col("aligned", "Aligned", "%"), col("noFaultFound", "No fault found", "%"), col("nonTelus", "Non-TELUS caused", "%"), col("topFinding", "Technician's top finding")], K.divergence.perCatField.map((c) => ({ category: c.cat, visits: c.n, aligned: c.alignment, noFaultFound: c.nofault, nonTelus: c.nontelus, topFinding: c.techTop }))));
  S.push(textSec("s02-notes", "02 · Sources & notes", [product === "HSIA"
    ? "Reading the gap: on all closures the Wireless categories diverge most (66% to 67%), driven by education closures; on field visits they are still the weakest match (46% to 51% aligned) because technicians find an access-line or gateway fault on about half of the Wi-Fi tickets they attend. ONT Not Ranged and Historical Data are the best-matched categories (91% to 93% aligned on visits) but ONT Not Ranged carries the highest non-TELUS-caused share (21%)."
    : "Reading the gap: Channel Issues and Recording Issues carry the widest divergence on all closures (87% and 76%), driven by education closures; on field visits, HS & TV Affected (63% aligned) and Recording Issues (65%, technicians most often find STB hardware) are the weakest matches and Digital Box has the highest non-TELUS-caused share (26%)."]));
  // 03 technician closures and fixes
  S.push(tableSec("s03-resolution1", "03 · Technician closures and fixes · Resolution 1 (closure)", monthCols("Resolution 1", months), monthRows(K.techR1, months)));
  const detTot = K.determination[L][0] + K.determination[L][1];
  S.push(tableSec("s03-determination", "03 · Technician determination · field visits", [col("determination", "Determination"), ...months.map((m) => col(m, m, "count")), col("share", `${latest} share`, "%")], [["TELUS caused (no fee)", 0], ["Non-TELUS caused (fee applied)", 1]].map(([label, idx]) => { const r = { determination: label }; months.forEach((m, i) => { r[m] = K.determination[i][idx]; }); r.share = round((K.determination[L][idx] / detTot) * 100, 1); return r; }), product === "HSIA"
    ? "Non-TELUS-caused determinations eased again to 12.8% of visits in October (1,608 of 12,585) from 13.4% in September (1,969 of 14,673) and 13.8% in August, while determined visits fell 14.2% with the export ending on 30 Oct. Found OK › Not Required closures kept falling (705 → 452, −35.9%), although Found OK › Avoidable Dispatch rose 27.1% (214 → 272)."
    : "Non-TELUS-caused visits eased to 16.6% of determinations in October from 17.9% in September, still above August's 14.4%, so about one in six dispatches reaches a home where the fault is customer equipment or setup."));
  S.push(tableSec("s03-fixes", "03 · What technicians fixed (themes in Resolution Text, field visits)", monthCols("Fix theme", months, product === "HSIA" ? [col("shareOfVisits", `Share of visits · ${latest}`, "%")] : []), monthRows(K.fixes, months, product === "HSIA" ? (it) => ({ shareOfVisits: round((it.v[L] / dF[L].visits) * 100, 1) }) : undefined)));
  S.push(listSec("s03-closure-rising", `03 · Closure movers (Resolution 1 › Resolution 2) · Rising · ${months[2]} vs ${months[1]}`, moverItems(K.techRising)));
  S.push(listSec("s03-closure-falling", `03 · Closure movers (Resolution 1 › Resolution 2) · Falling · ${months[2]} vs ${months[1]}`, moverItems(K.techFalling)));
  if (product === "HSIA") S.push(textSec("s03-notes", "03 · Sources & notes", ["Fibre work (ONT, light level, splice) is still the largest field fix at 33% of visits and Wi-Fi / Boost placement the second at 29%; both fell about 11% in volume with the smaller October export, and modem replacements fell 19%. Closures moved the same way: Education › HSIA −6.5%, HSIA › Modem/Gateway −14.7%, GPON › Inside Premise Equipment −8.8%, GPON › Outside Plant −12.8% and Found OK › Not Required −35.9%. The few risers are hardware-specific or back-office: Boost Wi-Fi 6 (+28.5%), Found OK › Avoidable Dispatch (+27.1%), NetCracker › Stuck (+10.0%) and Connectivity › Modem/Gateway (+1.6%)."]));
  // 04 what agents are writing
  S.push(textSec("s04-about", "04 · What agents are writing", [`Themes are keyword-classified from what the agent wrote (the call flow notes and dispatch comments); the InSight payload (the entries whose worklog summary is [InSight Case Data]), links and templates are excluded, and a negated mention such as \"no outage\" is not counted. Agent-written text was found on ${fmtNum(K.commentCoverage[L])} of ${fmtNum(K.total[L])} ${latest} tickets; counts are tickets whose text mentions the theme. ${months[0]} is blank because that month's export has not been re-parsed with this method.`]));
  S.push(tableSec("s04-themes", "04 · Theme in agent comments", monthCols("Theme", months), monthRows(K.themes, months)));
  if (product === "HSIA") {
    const AT = HSIA_ATTN, al = AT.labels, L2 = al.length - 1;
    const rows = AT.themes.map((t) => { const tot = t.attn.map((x, i) => x + t.routine[i]); const r = { name: t.name }; al.forEach((x, i) => { r[x] = tot[i] ? Math.round((t.attn[i] / tot[i]) * 1000) / 10 : null; }); r.mentions = tot[L2]; r.attention = t.attn[L2]; r.routine = t.routine[L2]; r.per100 = AT.agentText[L2] ? Math.round((t.attn[L2] / AT.agentText[L2]) * 1000) / 10 : null; return r; }).sort((x, y) => y.attention - x.attention);
    S.push(tableSec("s04-attention", "04 · Which theme mentions need attention (share of mentions that report a problem)", [col("name", "Theme"), ...al.map((x) => col(x, x, "%")), col("mentions", `Mentions · ${al[L2]} sample`, "count"), col("attention", `Need attention · ${al[L2]}`, "count"), col("routine", `Routine only · ${al[L2]}`, "count"), col("per100", `Need attention per 100 tickets with agent notes · ${al[L2]}`, "count")], rows,
      "A mention needs attention when the clause reports a problem (red or blinking light, alarm, down, offline, not ranged, faulty, intermittent, dispatch and so on) that is not negated. It is routine when the agent only records a check or action (checked the ONT, all lights green, rebooted, no issues). Keywords that are a problem in themselves (no internet, red light, outage, dispatch) need attention unless negated; neutral keywords (ONT, Boost, DSL, firmware) need a separate problem cue. Rules: analysis/common/attention.py; counts are tickets in a sample of each month (analysis/hsia/agent_attention.py)."));
  }
  S.push(tableSec("s04-devices", "04 · Equipment mentioned in notes", monthCols("Device", months), monthRows(K.devices, months)));
  if (K.platform) S.push(tableSec("s04-platform", "04 · Platform mentioned in notes", monthCols("Platform", months), monthRows(K.platform, months), "Mediaroom mentions fell 8% in October (VIP5662W PVR −12%, VIP5602W wireless STB −8%) and OPUS mentions fell 5%, so both platforms eased with the smaller notes base while Legacy still carries two thirds of TV tickets. Platform and equipment mentions are counted in what the agent wrote only. The InSight payload lists the customer's STBs on most TV tickets, which had put 4K STB and TV+ mentions at several times their real rate; OPUS is now counted from text mentions alone (it also used to count the Optik Evolution closure code)."));
  if (K.access) S.push(tableSec("s04-access", "04 · Access technology mentioned in notes", monthCols("Access", months), monthRows(K.access, months), "Fibre-related mentions (ONT, PureFibre, GPON) fell 4.5% and copper / DSL mentions fell 12.5% in October, tracking the drop in No Sync › No DSL Light tickets (−14.1%). Among Wi-Fi hardware, Boost Wi-Fi 7 (BV3) mentions kept rising (+7.1%) while Boost Wi-Fi 6 (−10.1%) and the older Wi-Fi Hub (−9.3%) both fell back; legacy Actiontec modem mentions fell 9.9%. Mentions are counted in what the agent wrote only: the InSight payload names the ONT and PureFibre on most fibre tickets, which had made ONT mentions look like 65% of October tickets (22% in the agent's own text)."));
  // 05 InSight payload vs what the agent called out (mirrors the dashboard section)
  if (K.insight) {
    const I = K.insight, cv = I.coverage[L], pv = I.coverage[PV], sh = (a, b) => (b ? round((a / b) * 100, 1) : null);
    S.push(textSec("s05-insight", "05 · InSight checks vs what agents called out", [`Agent notes mix two kinds of text: what the agent wrote, and the InSight payload (service checks, provisioning and optical levels pasted in by the tool). The payload is read separately so that a check result such as "ONT Is Up" is never counted as the agent describing a fault. InSight was on ${sh(cv.insight, cv.tickets)}% of ${latest} ${product} tickets (${sh(pv.insight, pv.tickets)}% in ${months[PV]}), agent-written text on ${sh(cv.agent, cv.tickets)}% and both on ${sh(cv.both, cv.tickets)}%. On ${sh(cv.quoted, cv.tickets)}% of tickets the agent also quoted InSight check results inside their own text; those phrases are taken out of the themes and counted here instead.`]));
    S.push(tableSec("s05-insight-findings", "05 · What InSight showed (share of tickets whose payload carries the check)", [col("name", "InSight check"), ...months.map((m) => col(m, m, "%")), col("tickets", `Tickets with the check · ${latest}`, "count")],
      I.findings.map((f) => { const r = { name: f.name }; months.forEach((m, i) => { r[m] = f.v[i]; }); r.tickets = f.n[L]; return r; })));
    S.push(tableSec("s05-insight-vs-agent", "05 · What the agent called out against what InSight showed", [col("name", "Agent called out"), col("check", "InSight check"), col("tickets", `Tickets · ${latest}`, "count"), col("showsPrior", `InSight shows it · ${months[PV]}`, "%"), col("shows", `InSight shows it · ${latest}`, "%"), col("clear", `InSight clear · ${latest}`, "%")],
      I.themeVs.map((t) => { const a = t.v[PV], b = t.v[L]; return { name: t.theme, check: t.check, tickets: b ? b[0] : null, showsPrior: a ? sh(a[1], a[0]) : null, shows: b ? sh(b[1], b[0]) : null, clear: b ? sh(b[2], b[0]) : null }; }),
      `Tickets where the agent's own text raises the theme and the payload carries the matching check. "InSight shows it" is the share where the check is raised; "InSight clear" is the share where the check ran and found nothing. A high clear share means the agent called out an issue the tool did not flag: the agent is describing the customer's symptom, or the cause sits outside what InSight checks. The optical Rx window is -27 to -8 dBm with marginal below -25 dBm, a working assumption to confirm with the access team.`));
  }
  // 05 (cont.) ONT light levels in the InSight payload against the pass thresholds, and 06 the thresholds table (HSIA only; mirrors the dashboard)
  if (product === "HSIA") {
    const LL = HSIA_LIGHT, LM = LL.m, lab = LL.labels, lc = (first) => [col("name", first), ...lab.map((m) => col(m, m, "%"))];
    const lrow = (name, f) => { const r = { name }; LM.forEach((x, i) => { r[lab[i]] = f(x); }); return r; };
    S.push(textSec("s05-light", "05 · ONT light levels in the payload against the pass thresholds", [`Reads only the InSight payload (worklog entries whose summary is [InSight Case Data]), never what the agent wrote. Each ticket's ONT Rx @ 1490nm (Down), OLT Rx @ 1310nm (Up) and Est Distance To OLT are scored against the Light Levels pass limits below: a reading passes when it is above the limit for its distance. ${lab[0]} to ${lab[LM.length - 1]}; a sample of each month's notes export was read (${LM.map((x) => x.rows).join(", ")} tickets), so the figures are shares of readings, not volumes.`]));
    S.push(tableSec("s05-light-thresholds", "05 · Light level pass limits (the team's Light Levels table)", [col("measure", "Measure"), col("field", "InSight payload field"), col("near", "Distance <= 17.5 km: pass"), col("far", "Distance > 17.5 km: pass")], [
      { measure: "DS Received Power", field: "ONT Rx @ 1490nm (Down)", near: "> -25 dBm", far: "> -28 dBm" },
      { measure: "US Received Power", field: "OLT Rx @ 1310nm (Up)", near: "> -26 dBm", far: "> -30 dBm" }],
      "A reading passes when it is above the limit. The distance comes from Est Distance To OLT in the payload (metres). The outside plant section still shows its earlier fixed window (ONT Rx below -25 dBm, OLT Rx below -24 dBm); the OLT limit there was an assumption."));
    S.push(tableSec("s05-light-results", "05 · Light level results by month", lc("Measure"), [
      lrow("Tickets read (sample)", (x) => x.rows), lrow("Tickets with an InSight payload", (x) => x.payload), lrow("Tickets with scored light readings", (x) => x.scored),
      lrow("Downstream (ONT Rx) failing, %", (x) => x.ds), lrow("Upstream (OLT Rx) failing, %", (x) => x.us), lrow("Either direction failing, %", (x) => x.either), lrow("Both directions failing, %", (x) => x.both), lrow("Failing by more than 3 dB, %", (x) => x.severe),
      lrow("Median ONT Rx, dBm", (x) => x.rxMedian), lrow("Median OLT Rx, dBm", (x) => x.oltMedian), lrow("Readings beyond 17.5 km", (x) => x.long.n), lrow("Error values not scored", (x) => x.errors)]));
    S.push(tableSec("s05-light-distance", "05 · Light levels by distance to the OLT (% of readings failing)", lc("Distance class and direction"), [
      lrow("Up to 17.5 km, downstream (limit -25 dBm)", (x) => x.short.ds), lrow("Up to 17.5 km, upstream (limit -26 dBm)", (x) => x.short.us), lrow("Beyond 17.5 km, downstream (limit -28 dBm)", (x) => x.long.ds), lrow("Beyond 17.5 km, upstream (limit -30 dBm)", (x) => x.long.us)]));
    const names = [...new Set(LM.flatMap((x) => x.where.slice(0, 3).map((w) => w[0])))];
    S.push(tableSec("s05-light-where", "05 · Where the failing readings sit (agent Category 2 on the same ticket, % of failing readings)", lc("Agent category"), [
      ...names.map((n) => lrow(n, (x) => { const w = x.where.find((k) => k[0] === n); return w && x.failing ? round((w[1] / x.failing) * 100, 1) : 0; })),
      lrow("Failing tickets", (x) => x.failing), lrow("Historical Data readings that fail, %", (x) => x.histFail), lrow("Line categories (ONT Not Ranged, Historical Data, Losing Sync, No Sync) that fail, %", (x) => x.fibreFail), lrow("Every other category that fails, %", (x) => x.otherFail),
      lrow("Failing readings dispatched, %", (x) => x.dispatchFail), lrow("Passing readings dispatched, %", (x) => x.dispatchPass)],
      "Method: analysis/hsia/light_levels.py. Est Distance To OLT is in metres. A reading passes when it is above the limit. Readings outside 0 to -60 dBm are an error value and are counted but not scored. August is not included because its export was not read."));
  }
  // 06 Wireless > Can't Connect (HSIA only; mirrors the dashboard section)
  if (product === "HSIA") {
    const C = HSIA_CC, CM = C.m, cl = C.labels, vol = HSA.tickets.agentCat.find((c) => c.name === "Wireless › Can't Connect");
    const ccols = (first) => [col("name", first), ...cl.map((x) => col(x, x, "%")), col("vsFirst", `${cl[cl.length - 1].slice(0, 3)} vs ${cl[0].slice(0, 3)}`, "pts")];
    const crow = (key) => CM[0][key].map(([name]) => { const r = { name }; CM.forEach((x, i) => { const f = x[key].find((k) => k[0] === name); r[cl[i]] = f ? f[1] : null; }); const a = r[cl[0]], b = r[cl[cl.length - 1]]; r.vsFirst = a != null && b != null ? round(b - a, 1) : null; return r; });
    S.push(textSec("s06-cc", "06 · Can't Connect analysis", [`Wireless › Can't Connect (${vol ? vol.v.slice(-CM.length).map((x, i) => `${cl[i]} ${x.toLocaleString()}`).join(", ") : ""} tickets): what the agent recorded and did, how the ticket closed and what technicians fixed, ${cl[0]} to ${cl[cl.length - 1]}. Shares are of the Can't Connect tickets in a sample of each month's notes export (${CM.map((x) => x.tickets).join(", ")} tickets; ${CM.map((x) => x.agent).join(", ")} with agent notes; ${CM.map((x) => x.tech).join(", ")} technician repair notes); a ticket can carry several symptoms or actions, so shares do not add to 100%. Method: analysis/hsia/cant_connect.py.`]));
    S.push(tableSec("s06-cc-scope", "06 · Devices affected (% of Can't Connect tickets)", [col("name", "Scope"), ...cl.map((x) => col(x, x, "%"))], CM[0].scope.map(([name]) => { const r = { name }; CM.forEach((x, i) => { r[cl[i]] = x.scope.find((k) => k[0] === name)[1]; }); return r; })));
    S.push(tableSec("s06-cc-symptoms", "06 · Symptoms the agent recorded (% of tickets with agent notes)", ccols("Symptom"), crow("sym"), "Keyword-classified from what the agent wrote; the InSight payload is excluded."));
    S.push(tableSec("s06-cc-actions", "06 · What the agent did (% of tickets with agent notes)", ccols("Agent action"), crow("act")));
    S.push(tableSec("s06-cc-closure", "06 · How the tickets closed (% of Can't Connect tickets)", ccols("Closure"), crow("close")));
    S.push(tableSec("s06-cc-fixes", "06 · What technicians fixed (% of dispatched tickets with a repair note)", ccols("Technician fix"), crow("fix"), `Small samples (${CM.map((x) => x.tech).join(", ")} repair notes), so direction only.`));
  }
  // 07 outside plant and ONT health (HSIA only; mirrors the dashboard section)
  if (product === "HSIA") {
    const O = HSIA_OSP, D = O.days, N = O.network, pdv = (v, n = D) => v.map((x, i) => round(x / n[i], 1));
    const sym = (n) => O.symptoms.find((x) => x.name === n);
    const mcols = (first, unit) => [col("name", first), ...months3.map((m) => col(m, m, unit)), col("vsPrior", `${months3[2].slice(0, 3)} vs ${months3[1].slice(0, 3)}`, unit === "%" ? "pts" : "%"), col("vsFirst", `${months3[2].slice(0, 3)} vs ${months3[0].slice(0, 3)}`, unit === "%" ? "pts" : "%")];
    const mrow = (name, v, pts) => { const r = { name }; months3.forEach((m, i) => { r[m] = v[i]; }); r.vsPrior = pts ? round(v[2] - v[1], 2) : v[1] ? round((v[2] / v[1] - 1) * 100, 1) : null; r.vsFirst = pts ? round(v[2] - v[0], 2) : v[0] ? round((v[2] / v[0] - 1) * 100, 1) : null; return r; };
    S.push(textSec("s07-osp", "07 · Outside plant and ONT health", [`Scope is everything up to and including the ONT: feeder and distribution fibre, FDH and splitter, drop, light level and the ONT, with the copper plant and the drop wire alongside. It reads the same ${fmtNum(O.tickets.reduce((a, b) => a + b, 0))} tickets three ways: what the agent reported, what InSight showed (ONT state, network events, optical levels) and what the technician fixed. Months are compared per day because the notes export ends on ${O.lastDate}; closures are compared on tickets created on days 1 to ${O.closeDays}, because the latest tickets have not closed yet.`]));
    S.push(listSec("s07-osp-flags", "07 · Worth flagging", HSIA_OSP_FLAGS.map((f) => ({ title: `${f.sev} · ${f.title}`, body: f.body })), "Hand-written read of the figures below for the latest window."));
    S.push(tableSec("s07-osp-network", "07 · How the network performed (tickets per day unless stated)", mcols("Measure"), [
      mrow("ONT Not Ranged", pdv(sym("ONT Not Ranged").v)), mrow("  Alarm Light", pdv(sym("ONT Not Ranged › Alarm Light").v)), mrow("  No Power", pdv(sym("ONT Not Ranged › No Power").v)), mrow("  Outage", pdv(sym("ONT Not Ranged › Outage").v)),
      mrow("Historical Data › Severe Line Issues", pdv(sym("Historical Data › Severe Line Issues").v)), mrow("No Sync (copper)", pdv(sym("No Sync (copper)").v)), mrow("  No DSL Light", pdv(sym("No Sync › No DSL Light").v)), mrow("Losing Sync", pdv(sym("Losing Sync").v)),
      mrow("InSight: tickets with the ONT down (per day)", O.ontDownPerDay),
      mrow("InSight: ONT down, % of tickets with the ONT check", N.map((n) => round(n.ontDownShare * 100, 1)), true), mrow("InSight: active network event, % of tickets", N.map((n) => round(n.outageShare * 100, 1)), true),
      mrow("InSight: ONT optical Rx below -25 dBm, % of readings", N.map((n) => round(n.rxBelow25 * 100, 2)), true), mrow("InSight: OLT receive below -24 dBm (earlier assumed limit), % of readings", N.map((n) => round(n.oltBelow24 * 100, 1)), true)],
      "Lower is better on every row. Year over year (Looker, full months): ONT Not Ranged 5,892 in October against 7,312 a year earlier (-19%)."));
    S.push(tableSec("s07-osp-closures", `07 · What technicians fixed (tickets per day, created on days 1 to ${O.closeDays})`, mcols("Closure"), O.closures.map((c) => mrow(c.name.trim(), pdv(c.v, [O.closeDays, O.closeDays, O.closeDays])))));
    S.push(tableSec("s07-osp-weekly", "07 · Weekly trend (weeks with five or more days of data)", [col("week", "Week starting"), col("days", "Days", "count"), col("ontNotRangedPerDay", "ONT Not Ranged per day", "count"), col("ontDownShare", "ONT down, % of ONT-checked tickets", "%")], O.weekly.map((w) => ({ week: w.week, days: w.days, ontNotRangedPerDay: w.ontNotRangedPerDay, ontDownShare: w.ontDownShare }))));
    S.push(tableSec("s07-osp-events", `07 · Network events (8 or more ONT-down tickets on one FDH in a day). Events per month: ${months3.map((m, i) => `${m} ${O.eventCount[i]}`).join(", ")}`, [col("date", "Date"), col("fdh", "FDH"), col("tickets", "ONT-down tickets", "count"), col("flagged", "With an event flag", "count")], O.topEvents));
    S.push(tableSec("s07-osp-chronic", `07 · Chronic FDHs (${O.chronic.count} FDHs, ${round(O.chronic.share * 100, 0)}% of ONT-down tickets)`, [col("fdh", "FDH"), ...months3.map((m) => col(m, m, "count")), col("vsFirst", "Last vs first month, per day", "%")], O.chronic.top.map((c) => { const r = { fdh: c.fdh }; months3.forEach((m, i) => { r[m] = c.v[i]; }); r.vsFirst = c.v[0] ? round((c.v[2] / D[2] / (c.v[0] / D[0]) - 1) * 100, 1) : null; return r; }), "Twelve or more ONT-down tickets in every month, event days excluded."));
    S.push(tableSec("s07-osp-models", "07 · ONT model: % of ONT-checked tickets with the ONT down", [col("model", "ONT"), ...months3.map((m) => col(m, m, "%")), col("n", `Tickets · ${months3[2]}`, "count")], O.models.map((m) => { const r = { model: m.model }; months3.forEach((mm, i) => { r[mm] = m.v[i]; }); r.n = m.n; return r; })));
  }
  // 05 resolution analysis: root cause identified -> fix applied
  {
    const RA = product === "TV" ? TV_RESOLUTION : HSIA_RESOLUTION;
    const mo = RA.months[RA.months.length - 1], D = RA[mo];
    S.push(textSec(`s${product === "HSIA" ? "08" : "06"}-resolution`, `${product === "HSIA" ? "08" : "06"} · Resolution Analysis`, [`Root cause identified to fix applied for ${mo}: ${D.covered.toLocaleString()} of ${D.tickets.toLocaleString()} ${product} tickets (${Math.round((D.covered / D.tickets) * 100)}%) name both a root cause and a resolution in the agent notes. Each line is keyword-classified to one theme (the one mentioned first), so shares are indicative.`]));
    S.push(tableSec(`s${product === "HSIA" ? "08" : "06"}-flows`, `${product === "HSIA" ? "08" : "06"} · Largest root cause to fix flows`, [col("cause", "Root cause"), col("fix", "Fix applied"), col("tickets", "Tickets")],
      [...D.links].sort((a, b) => b[2] - a[2]).slice(0, 15).map((k) => ({ cause: D.causes[k[0]][0], fix: D.fixes[k[1]][0], tickets: k[2] })), `The dashboard shows these flows as a Sankey diagram on ${product} › Notes Analysis › Resolution Analysis, with a September and October toggle.`));
  }
  // recommendations
  const recs = product === "HSIA" ? HSIA_RECS.filter((r) => ["P1", "P3"].includes(r.pri)) : TV_RECS.filter((r) => ["P1", "P3"].includes(r.pri) || r.tag === "Emerging");
  S.push(listSec(`s${product === "HSIA" ? "09" : "07"}-recommendations`, `${product === "HSIA" ? "09" : "07"} · Recommendations`, recItems(recs, product)));
  return S;
}

// ---- Call Analysis (mirrors CallAnalysisPage): call reasons, the issues named in the calls and how the calls ended ----
// CALLA is a classified sample of call summaries (CPR Data connector), not call volume, so every figure is a share of
// the classified calls of that product in the month; moves are in basis points.
function tvTelemetryPage() {
  const S = [];
  // Viewing and playback quality: one snapshot of set-top box and player telemetry (CPR Data connector), not a monthly series.
  const U = TV_USAGE, O = U.opus, MR = U.mediaroom;
  S.push(sec("s01-cards", "01 · Viewing and playback quality · KPI cards", "cards", [
    { label: "Watch hours · last 30 days", value: U.hours, unit: "hours", note: `Mediaroom ${fmtNum(U.mrHours)}, OPUS ${fmtNum(U.opusHours)}; OPUS is ${U.opusShare}% of hours` },
    { label: "OPUS buffering ratio · last 30 days", value: O.buf, unit: "% of playing time", note: `last 7 days ${U.windows[0].buf}%` },
    { label: "OPUS services with a startup error · last 30 days", value: O.startup1, unit: "% of OPUS only services", note: `${O.startup5}% had five or more` },
    { label: "Mediaroom reboots per service · last 30 days", value: MR.reboots, unit: "reboots per Mediaroom only service", note: `${MR.reboot10}% had ten or more` },
    { label: "Active services with no viewing in 30 days", value: U.platforms[3].share, unit: "% of active services", note: `${fmtNum(U.platforms[3].services)} services; a further ${U.platforms[4].share}% have no usage record` }
  ]));
  S.push(textSec("s01-about", "01 · Viewing and playback quality · About", [`Set-top box and player telemetry for the ${fmtNum(U.active)} active TV services in the ${U.snapshot} snapshot. One snapshot with rolling 7, 15, 30 and 60 day totals, not a monthly series: it does not follow the page window and has no month over month or year over year move yet. Playback quality (buffering, startup errors, long rebuffering) is reported by the OPUS player only and reboots by Mediaroom set-top boxes only, so the two platforms are not compared on one scale.`]));
  S.push(tableSec("s01-viewing", "01 · Viewing and playback quality · Where services watched in the last 30 days", [col("name", "Viewing platform"), col("services", "Active services", "count"), col("share", "Share", "%"), col("hours", "Watch hours", "hours"), col("perDay", "Hours per service per day"), col("vodShare", "On demand share of hours", "%")], U.platforms.map((p) => ({ name: p.name, services: p.services, share: p.share, hours: p.hours || null, perDay: p.perDay, vodShare: p.vodShare })), "Platform is where the service actually watched, not where it is provisioned, so the split differs from the provisioned subscriber base."));
  S.push(tableSec("s01-opus-access", "01 · Viewing and playback quality · OPUS playback quality by access technology · last 30 days", [col("name", "Access"), col("services", "OPUS only services", "count"), col("buf", "Buffering ratio", "% of playing time"), col("startup", "Startup errors", "per 1,000 watch hours"), col("rebuffer", "Long rebuffering interruptions", "per 1,000 watch hours")], [...O.access, { name: "All OPUS only services", services: O.services, buf: O.buf, startup: O.startup, rebuffer: O.rebuffer }], `${O.startup5}% of OPUS services had five or more startup errors and account for ${O.startup5Errors}% of them; ${O.rebuffer5}% had five or more long rebuffering interruptions and account for ${O.rebuffer5Events}%.`));
  S.push(tableSec("s01-mediaroom-reboots", "01 · Viewing and playback quality · Mediaroom set-top box reboots · last 30 days", [col("name", "Access"), col("services", "Mediaroom only services", "count"), col("reboots", "Reboots per service")], [...MR.access, { name: "All Mediaroom only services", services: MR.services, reboots: MR.reboots }], `${MR.reboot1}% of Mediaroom only services recorded at least one reboot; ${MR.reboot10}% recorded ten or more and account for ${MR.reboot10Share}% of all reboots; ${MR.reboot30}% recorded thirty or more and account for ${MR.reboot30Share}%. The source does not say whether a reboot was started by the customer, an agent or the box itself.`));
  S.push(tableSec("s01-windows", "01 · Viewing and playback quality · Recent direction: rolling windows of the same snapshot", [col("window", "Window"), col("opusShare", "OPUS share of watch hours", "%"), col("buf", "OPUS buffering ratio", "% of playing time"), col("startup", "OPUS startup errors", "per 1,000 OPUS watch hours"), col("rebuffer", "OPUS long rebuffering", "per 1,000 OPUS watch hours"), col("reboots", "Mediaroom reboots", "per service per week")], U.windows.map((w) => ({ window: `Last ${w.days} days`, opusShare: w.opusShare, buf: w.buf, startup: w.startup, rebuffer: w.rebuffer, reboots: w.reboots })), "The windows overlap (the last 7 days sit inside the last 30), so this is a direction, not a trend line."));
  S.push(textSec("s01-notes", "01 · Viewing and playback quality · Source", [`Source: ${U.source}, snapshot of ${U.snapshot}, read on ${U.pulled}. Active services only. Buffering ratio is total buffering time over total playing time; error and rebuffering rates are over the platform's watch hours. Mediaroom reboots per service per week are over the services that watched on Mediaroom (Mediaroom only and both platforms). Only aggregates are kept: no customer or service ids.`]));
  return S;
}

function hsiaTelemetryPage() {
  const S = [], T = HSIA_TELE, W = T.weeks;
  const last = (arr) => { for (let i = arr.length - 1; i >= 0; i--) if (arr[i] != null) return arr[i]; return null; };
  const wl = (p) => last(p.w);
  const ser = (id, title, defs, unit, note) => S.push(sec(id, title, "series", { months: W, series: Object.fromEntries(defs.map(([k, label, pack]) => [k, { label, unit, values: pack.w }])) }, note));
  const MONTHS_T = T.monthEnds;
  const mtab = (id, title, rows, note) => S.push(tableSec(id, title, [col("measure", "Measure"), ...MONTHS_T.map((d) => col(d, d))], rows.map(([label, pack]) => { const r = { measure: label }; MONTHS_T.forEach((d, i) => { r[d] = pack.m[i]; }); return r; }), note));
  S.push(textSec("about", "About", [`HSIA telemetry from the CPR Data connector's Internet product instance datasource: one snapshot a day since December 2024, about ${fmtNum(wl(T.counts.all))} lines each, with rolling 7, 15, 30 and 60 day measures per line. This page runs ${W[0]} to ${T.snapshot}, sampled weekly; the month tables are the snapshot on the last day of each month (December is to ${T.snapshot}). Averages are over the lines that report a value. The page does not follow the from/to month filter.`, ...T.notes.map((n) => `${n.d}${n.to ? " to " + n.to : ""}: ${n.t}`)]));
  S.push(sec("cards", "Telemetry KPI cards", "cards", [
    { label: "HSIA lines with telemetry", value: wl(T.counts.all), unit: "lines", note: `${fmtNum(wl(T.counts.fibre))} on fibre; snapshot ${T.snapshot}` },
    { label: "Fibre links normal (30 days)", value: wl(T.stability.normalPct), unit: "% of days, average per ONT" },
    { label: "Fibre ONTs with weak downstream light", value: wl(T.optics.lowOntRxPct), unit: "% below -25 dBm", note: `${wl(T.optics.lowOltRxPct)}% weak upstream (below -24 dBm)` },
    { label: "Lines with an outage (30 days)", value: wl(T.outages.withOutagePct), unit: "% of lines", note: `${wl(T.outages.avg)} outages and ${wl(T.outages.avgMin)} minutes per line` },
    { label: "Wi-Fi poor coverage hours", value: wl(T.wifi.poorCov), unit: "% of hours", note: `${Math.round(wl(T.wifi.tput))} Mbps and ${Math.round(wl(T.wifi.lat))} ms on average` },
    { label: "Copper stability (30 days)", value: wl(T.copper.copper.stabilityPct), unit: "% of days", note: `bonded copper ${wl(T.copper.bonded.stabilityPct)}%` }
  ]));
  ser("s01-optics-power", "01 · Fibre optical health · Receive power at the ONT (dBm)", [["ontRxDs", "Downstream", T.optics.ontRxDs], ["ontRxUs", "Upstream", T.optics.ontRxUs]], "dBm");
  ser("s01-optics-weak", "01 · Fibre optical health · Fibre ONTs with weak light", [["lowDs", "Downstream below -25 dBm", T.optics.lowOntRxPct], ["lowUs", "Upstream below -24 dBm", T.optics.lowOltRxPct]], "% of fibre ONTs", "The optical window is an assumption carried from the outside plant section of the notes analysis.");
  ser("s01-optics-att", "01 · Fibre optical health · Attenuation", [["attDs", "Downstream", T.optics.ontAttDs], ["attUs", "Upstream", T.optics.ontAttUs]], "dB");
  ser("s01-optics-temp", "01 · Fibre optical health · Optics temperature", [["ont", "ONT", T.optics.ontTemp], ["olt", "OLT", T.optics.oltTemp]], "°C");
  ser("s01-optics-range", "01 · Fibre optical health · ONT range and retrain rate", [["range", "Average range (m)", T.optics.range], ["retrain", "Average retrain rate", T.optics.retrain]], "see label", "The retrain rate falls from about 0.59 to 0.04 on 31 October in one day: a definition change in the source.");
  mtab("s01-optics-months", "01 · Fibre optical health · Month-end values", [["Fibre lines", T.counts.fibre], ["Downstream receive (dBm)", T.optics.ontRxDs], ["Upstream receive (dBm)", T.optics.ontRxUs], ["ONTs below -25 dBm downstream (%)", T.optics.lowOntRxPct], ["ONTs below -24 dBm upstream (%)", T.optics.lowOltRxPct]]);
  ser("s02-link-shares", "02 · Link quality and faults · Fibre ONTs by link quality class", [["normal", "Normal", T.linkQuality.NORMAL], ["degraded", "Degraded", T.linkQuality.DEGRADED], ["severe", "Severely degraded", T.linkQuality.SEVERELY_DEGRADED], ["interrupted", "Service interrupted", T.linkQuality.SERVICE_INTERRUPTED], ["unknown", "Unknown", T.linkQuality.UNKNOWN], ["none", "No reading", T.linkQuality.null]], "% of fibre ONTs", "Coverage widens on 1 September and a definition change on 31 October moves the classes; compare within each segment.");
  ser("s02-faults", "02 · Link quality and faults · Fibre ONTs by fault class", [["mild", "Mild connector issue", T.faults.MILD_CONNECTOR_ISSUE], ["severe", "Severe connector issue", T.faults.SEVERE_CONNECTOR_ISSUE], ["cut", "Fibre cut", T.faults.FIBER_CUT], ["ont", "Faulty ONT", T.faults.FAULTY_ONT], ["pon", "Faulty ONT on the PON", T.faults.FAULTY_ONT_IN_PON]], "% of fibre ONTs");
  const lqLabel = { NORMAL: "Normal", DEGRADED: "Degraded", SEVERELY_DEGRADED: "Severely degraded", SERVICE_INTERRUPTED: "Service interrupted", UNKNOWN: "Unknown", null: "No reading" };
  S.push(tableSec("s02-link-profile", `02 · Link quality and faults · What each link quality class costs, ${T.snapshot}`, [col("cls", "Link quality"), col("n", "ONTs", "count"), col("outages", "Outages per line (30 days)"), col("outMin", "Minutes lost (30 days)"), col("reboots", "Reboots (30 days)"), col("lat", "Latency (ms)"), col("tput", "Speed (Mbps)"), col("dsRx", "ONT receive (dBm)")], Object.entries(T.lqProfile).map(([k, v]) => ({ cls: lqLabel[k] || k, ...v }))));
  S.push(tableSec("s02-fault-profile", `02 · Link quality and faults · What each fault class costs, ${T.snapshot}`, [col("cls", "Fault class"), col("n", "ONTs", "count"), col("outages", "Outages per line (30 days)"), col("reboots", "Reboots (30 days)"), col("lat", "Latency (ms)"), col("tput", "Speed (Mbps)"), col("dsRx", "ONT receive (dBm)")], Object.entries(T.faultProfile).map(([k, v]) => ({ cls: k.replace(/_/g, " ").toLowerCase(), ...v }))));
  ser("s03-stability", "03 · Fibre link stability · Share of days with a normal link (30 days)", [["normal", "Normal", T.stability.normalPct]], "% of days");
  ser("s03-days", "03 · Fibre link stability · Days not normal in the last 30", [["degraded", "Degraded days", T.stability.degradedDays], ["severe", "Severely degraded days", T.stability.severeDays], ["interrupted", "Interrupted days", T.stability.interruptedDays], ["unknown", "Unknown days", T.stability.unknownDays]], "days");
  ser("s03-ber", "03 · Fibre link stability · Bit error rate (30 days)", [["ds", "Downstream", T.stability.bitErrDs], ["us", "Upstream", T.stability.bitErrUs]], "rate");
  ser("s04-copper-stab", "04 · Copper and DSL · Stability (% of the last 30 days)", [["copper", "Copper", T.copper.copper.stabilityPct], ["bonded", "Bonded copper", T.copper.bonded.stabilityPct]], "%");
  ser("s04-copper-unstable", "04 · Copper and DSL · Unstable and very unstable days (30 days)", [["cu", "Copper unstable", T.copper.copper.unstableDays], ["bu", "Bonded unstable", T.copper.bonded.unstableDays], ["cv", "Copper very unstable", T.copper.copper.veryUnstableDays], ["bv", "Bonded very unstable", T.copper.bonded.veryUnstableDays]], "days");
  ser("s04-copper-reinit", "04 · Copper and DSL · DSL reinitialisations per line (30 days)", [["copper", "Copper", T.copper.copper.reinit], ["bonded", "Bonded copper", T.copper.bonded.reinit]], "count", "1 to 4 January carry a one-off spike and are left out.");
  ser("s04-copper-cv", "04 · Copper and DSL · Code violations, copper (30 days)", [["near", "Near end", T.copper.copper.cvNend], ["far", "Far end", T.copper.copper.cvFend]], "count");
  ser("s04-copper-base", "04 · Copper and DSL · Copper lines with telemetry", [["copper", "Copper", T.copper.copper.n], ["bonded", "Bonded copper", T.copper.bonded.n]], "lines");
  ser("s05-wifi-signal", "05 · Wi-Fi and home network · Signal strength", [["all", "All bands", T.wifi.rssi], ["g5", "5 GHz", T.wifi.rssi5], ["g24", "2.4 GHz", T.wifi.rssi24]], "dB", "The step between late April and May is a change of basis in the source, not a customer experience change.");
  ser("s05-wifi-throughput", "05 · Wi-Fi and home network · Throughput", [["all", "All bands", T.wifi.tput], ["g5", "5 GHz", T.wifi.tput5], ["g24", "2.4 GHz", T.wifi.tput24]], "Mbps");
  ser("s05-wifi-latency", "05 · Wi-Fi and home network · Latency", [["all", "All bands", T.wifi.lat], ["g5", "5 GHz", T.wifi.lat5], ["g24", "2.4 GHz", T.wifi.lat24]], "ms");
  ser("s05-wifi-poor", "05 · Wi-Fi and home network · Poor coverage and connectivity", [["cov", "Poor coverage hours", T.wifi.poorCov], ["cntvy", "Poor connectivity hours", T.wifi.poorCntvy], ["cov5", "5 GHz days with poor coverage", T.wifi.poorCov5], ["cov24", "2.4 GHz days with poor coverage", T.wifi.poorCov24]], "% of hours or days");
  ser("s05-wifi-devices", "05 · Wi-Fi and home network · Connected devices and extenders per home", [["stn", "Devices", T.wifi.stn], ["ext", "Extenders", T.wifi.ext]], "per home", "Days with a collection gap (29 Apr to 1 May) are blank.");
  ser("s06-outage-share", "06 · Outages and reboots · Lines with an outage and with 5 or more reboots (30 days)", [["outage", "Lines with an outage", T.outages.withOutagePct], ["reboot5", "Lines with 5 or more reboots", T.outages.reboot5Pct]], "% of lines", "The level before June sits on the earlier basis (see About).");
  ser("s06-outage-avg", "06 · Outages and reboots · Per line (30 days)", [["outages", "Outages", T.outages.avg], ["minutes", "Minutes lost", T.outages.avgMin], ["longest", "Longest outage, average (min)", T.outages.maxMin], ["reboots", "Reboots", T.outages.reboots]], "per line");
  S.push(tableSec("s07-gateways", `07 · Equipment · Gateway model, ${T.snapshot}`, [col("name", "Gateway"), col("n", "Lines", "count"), col("outages", "Outages (30 days)"), col("reboots", "Reboots (30 days)"), col("rssi", "Signal (dB)"), col("tput", "Wi-Fi speed (Mbps)"), col("lat", "Latency (ms)"), col("poorCov", "Poor coverage hours (%)"), col("poorCntvy", "Poor connectivity hours (%)")], T.latest.gateways));
  S.push(tableSec("s07-ont", `07 · Equipment · ONT model, ${T.snapshot}`, [col("name", "ONT"), col("n", "Lines", "count"), col("maxSpeed", "Max speed (Mbps)"), col("dsRx", "Downstream receive (dBm)"), col("usRx", "Upstream receive (dBm)"), col("normPct", "Normal link share (%)"), col("degDays", "Degraded days (30)"), col("outages", "Outages (30 days)"), col("reboots", "Reboots (30 days)")], T.latest.ontModels, "Not reported is the non-fibre base (copper, wireless and off-net lines have no ONT)."));
  S.push(tableSec("s07-access", `07 · Equipment · Access technology, ${T.snapshot}`, [col("name", "Access"), col("n", "Lines", "count"), col("outages", "Outages (30 days)"), col("outMin", "Minutes lost (30 days)"), col("reboots", "Reboots (30 days)"), col("rssi", "Signal (dB)"), col("tput", "Wi-Fi speed (Mbps)"), col("lat", "Latency (ms)"), col("tenure", "Average tenure (days)")], T.latest.accessTech));
  S.push(tableSec("s07-province", `07 · Region · Province, ${T.snapshot}`, [col("name", "Province"), col("n", "Lines", "count"), col("dsRx", "Downstream receive (dBm)"), col("normPct", "Normal link share (%)"), col("outages", "Outages (30 days)"), col("reboots", "Reboots (30 days)"), col("tput", "Wi-Fi speed (Mbps)"), col("lat", "Latency (ms)"), col("poorCov", "Poor coverage hours (%)")], T.latest.provinces));
  const O = T.ops, mo = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec (to 4 Dec)"];
  S.push(tableSec("s08-ops", "08 · Operations and base movement · Monthly sums of the daily snapshot counts", [col("month", "Month"), col("tickets", "Tickets created", "count"), col("dispatchInit", "Dispatches initiated", "count"), col("dispatchDone", "Dispatches completed", "count"), col("netActivation", "Activations", "count"), col("netDeact", "Deactivations", "count"), col("netAdd", "Net additions", "count")], mo.map((m, i) => ({ month: m, tickets: O.tickets[i], dispatchInit: O.dispatchInit[i], dispatchDone: O.dispatchDone[i], netActivation: O.netActivation[i], netDeact: O.netDeact[i], netAdd: O.netAdd[i] })), "Tickets created are in line with the HSIA KPI tab but are not its source."));
  S.push(textSec("source", "Source", [`${T.source}, snapshot of ${T.snapshot}, read on ${T.pulled}. Fibre is the FIFA fibre base; copper and bonded copper are the DSL base.`]));
  return S;
}

function callsPage(product) {
  const P = CALLA[product], S = [], months = CALLA.months, L = months.length - 1, PV = L - 1, noun = product === "HSIA" ? "Internet" : "TV";
  const short = months.map((m) => m.slice(0, 3)), latest = months[L];
  const shareOf = (v) => v.map((x, i) => (P.total[i] ? round((x / P.total[i]) * 100, 1) : null));
  const bps = (s) => (s[L] != null && s[PV] != null ? Math.round((s[L] - s[PV]) * 100) : null);
  const reasons = P.reasons.map((r) => ({ ...r, s: shareOf(r.v) }));
  const issues = P.issues.map((r) => ({ ...r, s: shareOf(r.v) }));
  const groupNames = [...new Set(reasons.map((r) => r.g))];
  const groups = groupNames.map((g) => ({ name: g, s: shareOf(months.map((_, i) => reasons.filter((r) => r.g === g).reduce((a, r) => a + r.v[i], 0))) }));
  const tech = groups.find((g) => g.name === "Technical"), unres = shareOf(P.status.unresolved);
  const topIssue = [...issues].sort((a, b) => b.v[L] - a.v[L])[0];
  const shareUnit = `% of classified ${noun} calls`;
  S.push(sec("cards", "Call analysis KPI cards", "cards", [
    cardFromN(`${noun} calls analysed`, P.total, { unit: "count", months, note: `${latest} · calls with a classified reason; a sample, not call volume` }),
    cardFromN("Top call reason", reasons[0].s, { unit: shareUnit, isRate: true, months, note: reasons[0].name }),
    cardFromN("Technical reasons", tech.s, { unit: shareUnit, isRate: true, months, note: "Connectivity, Wi-Fi, Device and App" }),
    cardFromN("Top issue named", topIssue.s, { unit: shareUnit, isRate: true, months, note: topIssue.name }),
    cardFromN("Calls ending unresolved", unres, { unit: shareUnit, isRate: true, months, note: "as classified in the call summary" })
  ]));
  S.push(textSec("about", "About", [`${fmtNum(P.total.reduce((x, y) => x + y, 0))} ${noun} calls with a classified reason, ${short[0]} – ${latest}${CALLA.partialLast ? ` (${short[L]} is month to date, to ${CALLA.lastDate})` : ""}. This is a classified sample of calls, not call volume: every figure is a share of the classified ${noun} calls in that month and movements are in basis points, ${short[L]} against ${short[PV]}. Call volumes are on the ${product} overview page (calls offered).`]));
  const shareCols = (first, extra) => [col("name", first), ...months.map((m) => col(m, m, "%")), col("change", `${short[L]} vs ${short[PV]}`, "bps"), ...(extra || [])];
  const shareRow = (name, s, more) => { const row = { name }; months.forEach((m, i) => { row[m] = s[i]; }); row.change = bps(s); return Object.assign(row, more || {}); };
  // 01 call reasons
  S.push(tableSec("s01-reasons", "01 · Why customers call: call reasons", shareCols("Call reason", [col("group", "Group"), col("calls", `Calls · ${short[L]}`, "count"), col("unresolved", `Unresolved · ${short[L]}`, "%")]),
    reasons.map((r) => shareRow(r.name, r.s, { group: r.g, calls: r.v[L], unresolved: r.v[L] >= 50 ? round((r.unres[L] / r.v[L]) * 100, 1) : null })), "Share of classified calls by the reason the call summary was classified to, one per call."));
  S.push(tableSec("s01-groups", "01 · Call reasons by group", shareCols("Group"), groups.map((g) => shareRow(g.name, g.s))));
  S.push(textSec("s01-notes", "01 · Sources & notes", ["The call reason is the Issue the call summary was classified to, one per call. Technical = Connectivity, Wi-Fi, Device and App; Billing and account = Billing and Cancellation; Orders and setup = Installation and Activation. The unresolved share is not shown for a reason with fewer than 50 calls in the month."]));
  // 02 issues named in the calls
  S.push(tableSec("s02-issues", "02 · Issues named in the calls", shareCols("Issue", [col("group", "Group"), col("keyword", "Keyword"), col("calls", `Calls · ${short[L]}`, "count")]),
    issues.map((r) => shareRow(r.name, r.s, { group: r.g, keyword: `${r.starts ? "starts with " : ""}${r.kw}`, calls: r.v[L] })), "Share of classified calls whose sub-theme contains the keyword. A call can match more than one keyword and many match none."));
  S.push(textSec("s02-notes", "02 · Sources & notes", ["The issue is read from the Sub Theme of the call summary, a short free-text phrase with many spellings of the same problem, so each issue is counted with one keyword (not case sensitive). A call can match more than one keyword (PVR not recording counts under PVR and Recording) and many calls match none, so the rows do not add to 100%."]));
  // 03 how the calls ended
  S.push(tableSec("s03-outcomes", "03 · How the calls ended", shareCols("Outcome in the call summary", [col("calls", `Calls · ${short[L]}`, "count")]),
    [["Resolved", P.status.resolved], ["Partially resolved", P.status.partial], ["Unresolved", P.status.unresolved]].map(([name, v]) => shareRow(name, shareOf(v), { calls: v[L] }))));
  S.push(tableSec("s03-unresolved", `03 · Unresolved share by call reason · ${latest}`, [col("name", "Call reason"), col("unresolved", `Unresolved · ${short[L]}`, "%"), col("prior", `Unresolved · ${short[PV]}`, "%"), col("calls", `Calls · ${short[L]}`, "count")],
    reasons.filter((r) => r.v[L] >= 50).map((r) => ({ name: r.name, unresolved: round((r.unres[L] / r.v[L]) * 100, 1), prior: r.v[PV] ? round((r.unres[PV] / r.v[PV]) * 100, 1) : null, calls: r.v[L] })).sort((a, b) => b.unresolved - a.unresolved)));
  S.push(textSec("s03-notes", "03 · Sources & notes", ["The outcome is the Status assigned to the call summary (Resolved, Partially Resolved or Unresolved): whether the issue was settled by the end of that call, as read from the transcript. It is not a ticket closure or a first-contact resolution measure. Reasons with fewer than 50 calls in the month are left out."]));
  // 04 how to read it
  S.push(textSec("s04-read", "04 · How to read this with the other analyses", [
    `Calls cover more than faults. Notes Analysis reads trouble tickets, so it is technical by construction. Calls also carry billing, cancellation, moves and orders, which never become a ticket: ${tech.s[L]}% of classified ${noun} calls in ${short[L]} had a technical reason.`,
    "Same drivers, different unit. Notes Analysis counts tickets, Customer Sentiment counts survey respondents, and this page counts shares of classified calls. Compare direction across them, not size.",
    "Cross Analysis carries the call lens: each driver in the signal alignment matrix has a call reasons column.",
    `Source: ${CALLA.source}, read on ${CALLA.pulled} with data to ${CALLA.lastDate}. One row per call with a summary classified to a product, a call reason, a sub-theme and an outcome. ${product === "HSIA" ? "HSIA is the Internet product; wireless home internet calls are excluded." : "TV is the TV product as classified in the call summary."} Only a sample of calls is classified: ${short.map((m, i) => `${fmtNum(CALLA.pool.classified[i])} of ${fmtNum(CALLA.pool.rows[i])} rows in ${m}`).join(", ")}, across all products. Most unclassified rows are repeated copies of a much smaller set of call summaries (checked 3 Dec 2026: the 231,500 unclassified October rows hold 6,061 distinct summaries, against about 7,100 among the classified calls), so the classified calls are most of the distinct calls in the source and searching the unclassified text adds very little. It is not call volume and it is not confirmed to be random, so read the mix and its direction, not the counts. Only aggregate counts are kept: no call summaries, customer or agent details.`
  ]));
  return S;
}

// ---- Reliability Program Governance (mirrors GovernancePage): the weekly VP Deacts call ----
// Topics are the workbook's; the dashboard lets viewers edit a topic in their own browser, and those edits are not served here.
function yearReviewPage() {
  const Y = YEAR_REVIEW, S = [];
  S.push(textSec("s00-headline", "2026 Year in Review · Headline", [Y.headline], null, `Hand-written for the Senior VP and VP audience; figures as of ${Y.asOf}.`));
  S.push(textSec("s01-story", "01 · The story of the year", Y.story));
  const rows = Y.scorecard.flatMap((sc) => sc.rows.map((r) => ({ product: sc.p, metric: r.m, nov2025: r.from, nov2026: r.to, change: +(r.to - r.from).toFixed(r.d), read: r.to < r.from ? "improving" : r.to > r.from ? "deteriorating" : "flat" })));
  S.push(tableSec("s02-scorecard", "02 · Scorecard: November 2026 against November 2025 (per 100 subscribers)", [col("product", "Product"), col("metric", "Metric"), col("nov2025", "Nov 2025"), col("nov2026", "Nov 2026"), col("change", "Change"), col("read", "Read")], rows, Y.scoreNote));
  const trendRows = (series) => Y.months.map((m, i) => ({ month: `${m} 2026`, ...Object.fromEntries(Object.keys(series).map((k) => [k, series[k][i]])) }));
  S.push(tableSec("s03-ticket-rate", "03 · Trends · Ticket rate per 100 subscribers, 2026", [col("month", "Month"), col("HSIA", "HSIA"), col("TV", "TV"), col("SHS", "SHS")], trendRows(Y.ticketRate)));
  S.push(tableSec("s03-calls-rate", "03 · Trends · Calls offered rate per 100 subscribers, 2026", [col("month", "Month"), col("HSIA", "HSIA"), col("TV", "TV"), col("SHS", "SHS")], trendRows(Y.callsRate)));
  S.push(listSec("s04-highs", "04 · Highs", Y.highs.map((x) => ({ title: x.h, body: x.t }))));
  S.push(listSec("s04-lows", "04 · Lows", Y.lows.map((x) => ({ title: x.h, body: x.t }))));
  S.push(listSec("s05-accomplishments", "05 · Major accomplishments", Y.wins.map((w) => ({ title: w.p, body: w.items.join("; ") }))));
  S.push(listSec("s06-programs", "06 · Friction Free Program, Reliability by Design and governance", Object.values(Y.programs).map((P) => ({ title: P.title, body: `${P.text} ${P.stats.map(([v, l]) => `${v} ${l}`).join("; ")}. ${P.note}` }))));
  S.push(listSec("s07-watch", "07 · What to watch going into 2027", Y.watch.map((w) => ({ title: w, body: "" }))));
  return S;
}

function governancePage() {
  const G = GOVERNANCE, S = [], today = new Date().toISOString().slice(0, 10);
  const items = G.meetings.flatMap((m) => m.i.map((it) => ({ ...it, d: m.d })));
  const state = (m) => (m.s === "cancelled" ? "Cancelled" : m.d < today ? (m.s === "none" && !m.topic ? "No call recorded" : m.i.length ? "Held" : "Held, no takeaways recorded") : m.topic ? "Upcoming" : "No topic yet");
  const held = G.meetings.filter((m) => m.d < today && /^Held/.test(state(m))), upcoming = G.meetings.filter((m) => m.d >= today && m.s !== "cancelled");
  const areas = G.areas.filter((a) => items.some((i) => i.a === a)), types = G.types.filter((t) => items.some((i) => i.y === t));
  S.push(textSec("about", "About", [`The weekly VP Deacts call, from the "${G.source.split(",")[0]}" tab of the Churn Measurement 2026 workbook (snapshot of ${G.snapshot}). ${held.length} meetings held and ${items.length} takeaways logged so far; ${upcoming.length} upcoming weeks, ${upcoming.filter((m) => !m.topic).length} without a topic. Each takeaway is classified by area and by the kind of action it asks for from its wording. On the dashboard the weekly topics are editable and saved in the viewer's browser; those edits are not served here.`]));
  S.push(tableSec("s01-calendar", "01 · Weekly calendar (one row per Friday call)", [col("date", "Date"), col("status", "Status"), col("topic", "Weekly topic"), col("takeaways", "Takeaways", "count"), col("out", "Out"), col("deck", "Weekly deck (Google Slides)")],
    G.meetings.map((m) => ({ date: m.d, status: state(m), topic: m.topic.replace(/\n/g, " · "), takeaways: m.i.length, out: m.ooo.join("; "), deck: m.k ? m.k.u : null })), "Every Friday from 6 Feb 2026 to 19 Feb 2027. The deck link is given for the 2026 weeks that have a presentation deck in the Drive folder; weeks without one are null."));
  S.push(tableSec("s02-matrix", "02 · Takeaways by category (area × action type)", [col("area", "Area"), ...types.map((t, k) => col(`t${k}`, t, "count")), col("total", "Total", "count")],
    areas.map((a) => { const r = { area: a, total: items.filter((i) => i.a === a).length }; types.forEach((t, k) => { r[`t${k}`] = items.filter((i) => i.a === a && i.y === t).length; }); return r; })));
  const own = {}; items.forEach((i) => i.o.forEach((o) => { own[o] = (own[o] || 0) + 1; }));
  S.push(tableSec("s02-owners", "02 · Owners named in the takeaways", [col("owner", "Owner"), col("takeaways", "Takeaways", "count")], Object.entries(own).sort((a, b) => b[1] - a[1]).map(([o, n]) => ({ owner: o, takeaways: n }))));
  S.push(tableSec("s03-takeaways", "03 · All takeaways (latest week first)", [col("date", "Week"), col("area", "Area"), col("type", "Action type"), col("owner", "Owner"), col("takeaway", "Takeaway")],
    [...items].sort((a, b) => b.d.localeCompare(a.d)).map((i) => ({ date: i.d, area: i.a, type: i.y, owner: i.o.join(", "), takeaway: (i.t ? `${i.t}: ` : "") + i.x }))));
  S.push(listSec("s04-backlog", "04 · Topics backlog", G.backlog.map((b) => ({ title: b })), "Topics waiting for a slot, from the backlog cell of the tab."));
  return S;
}

function rbdPage() {
  const S = [], today = new Date().toISOString().slice(0, 10);
  const SO = { ok: "Approved", cond: "Conditionally approved", no: "Not approved", na: "No sign-off needed", "": "Sign-off not recorded" };
  const all = [...RBD.meetings, ...RBD.upcoming].sort((a, b) => a.d.localeCompare(b.d));
  const held = RBD.meetings.filter((m) => !m.x), topics = RBD.meetings.flatMap((m) => m.t.map((t, ti) => ({ d: m.d, ti, ...t })));
  const acts = RBD.meetings.flatMap((m) => m.t.flatMap((t) => t.acts.map((a) => ({ d: m.d, topic: t.n, p: t.p, ...a }))));
  const state = (m) => (m.x ? "Cancelled" : m.d < today ? "Held" : "Upcoming");
  S.push(textSec("about", "About", [`The weekly Reliability by Design (RbD) forum, 2026 only. Past meetings come from the "RBD Summary Notes - Master" Google Doc: ${held.length} meetings held, ${topics.length} topics reviewed and ${acts.length} action items recorded. Upcoming meetings come from the RbD "Weekly Agenda" sheet (${RBD.upcoming.length} dates listed). Action owners are read from the wording of the notes; completion is not tracked in the source.`]));
  S.push(tableSec("s01-calendar", "01 · Weekly calendar (one row per meeting)", [col("date", "Date"), col("status", "Status"), col("topics", "Topics"), col("actions", "Actions", "count"), col("note", "Note")],
    all.map((m) => ({ date: m.d, status: state(m), topics: m.t.map((t) => t.n).join(" · "), actions: m.t.reduce((n, t) => n + (t.acts ? t.acts.length : 0), 0), note: m.note || "" })), "Thursdays. Dates after the notes end are from the agenda sheet; the notes doc marks 10 Dec as canceled while the sheet lists an agenda."));
  S.push(tableSec("s01-topics", "01 · Topics, asks and sign-offs (latest first)", [col("date", "Meeting"), col("topic", "Topic"), col("presenter", "Presenter"), col("ask", "Ask"), col("signoff", "Sign-off"), col("jira", "JIRA"), col("mvp", "MVP document")],
    [...topics].sort((a, b) => b.d.localeCompare(a.d)).map((t) => ({ date: t.d, topic: t.n, presenter: t.p, ask: t.ask, signoff: t.st ? `${SO[t.so || ""]}: ${t.st}` : SO[t.so || ""], jira: t.j, mvp: t.m || null }))));
  S.push(tableSec("s02-actions", "02 · Action item register (latest meeting first)", [col("date", "Meeting"), col("topic", "Topic"), col("action", "Action"), col("owner", "Owner"), col("due", "Due")],
    [...acts].sort((a, b) => b.d.localeCompare(a.d)).map((a) => ({ date: a.d, topic: a.topic, action: a.a, owner: a.o || (a.p ? `${a.p} (presenter)` : ""), due: a.due || "" })), "Completion is not tracked in the source notes."));
  S.push(tableSec("s03-notes", "03 · Meeting notes by topic (latest first)", [col("date", "Meeting"), col("topic", "Topic"), col("notes", "Notes")],
    [...topics].sort((a, b) => b.d.localeCompare(a.d)).map((t) => ({ date: t.d, topic: t.n, notes: t.notes.map(([, x]) => x).join(" | ") }))));
  const meetOf = {};
  RBD.meetings.forEach((m) => m.t.forEach((t) => { const k = ((t.j || "").match(/RBD-\d+/) || [])[0]; if (k) (meetOf[k] = meetOf[k] || []).push(m.d); }));
  S.push(tableSec("s04-approvals", "04 · Approvals tracker (RbD Tracking sheet, every JIRA, newest first)", [col("jira", "JIRA"), col("topic", "Topic"), col("product", "Product"), col("type", "Launch type"), col("status", "Current approval status"), col("lastUpdate", "Last dated note"), col("meetings2026", "2026 meetings"), col("history", "History (newest first)")],
    RBD_TRACKER.map((x) => ({ jira: x.j, topic: x.n, product: x.pr, type: x.ty, status: x.s, lastUpdate: x.notes.map((n) => n.d).filter(Boolean).sort().pop() || "", meetings2026: (meetOf[x.j] || []).sort().reverse().join(", "), history: x.notes.map((n) => `${n.d ? n.d + " - " : ""}${n.t}`).join(" | ") })),
    `All ${RBD_TRACKER.length} JIRA items in the RbD Tracking Google Sheet (all years), with the 2026 meetings that reviewed each one. The dashboard's Approvals log has search and filters over the same rows.`));
  return S;
}

// ---- Customer Sentiment (mirrors HsiaSentimentPage / TvSentimentPage) ----
const bpsMove = (arr) => (arr[2] != null && arr[1] != null ? Math.round((arr[2] - arr[1]) * 100) : null);
const pctRows = (items, months, extra) => items.map((t) => { const r = { name: t.name }; months.forEach((m, i) => { r[m] = t.pct[i]; }); r.changeBps = bpsMove(t.pct); if (extra) Object.assign(r, extra(t)); return r; });
const pctCols = (first, months, more = []) => [col("name", first), ...months.map((m) => col(m, `${m} · % of respondents`, "%")), col("changeBps", SV_MOM, "bps"), ...more];
const polarityRows = (P, N, months) => ["positive", "neutral", "negative"].map((p) => { const r = { polarity: p }; months.forEach((m, i) => { r[m] = P[p][i]; r[`${m} n`] = N ? N[p][i] : null; }); r.changeBps = bpsMove(P[p]); return r; });
const polarityCols = (months) => [col("polarity", "Polarity"), ...months.flatMap((m) => [col(m, m, "%"), col(`${m} n`, `${m} count`, "count")]), col("changeBps", SV_MOM, "bps")];
const quoteItems = (quotes) => Object.entries(quotes).map(([theme, qs]) => ({ title: theme, body: qs.map((q) => `“${q}”`).join(" "), meta: { quotes: qs } }));
const themeMovers = (themes, { skipPositive = true, withPct = false } = {}) => themes.filter((t) => !(skipPositive && t.name.startsWith("Positive"))).map((t) => ({ name: t.name, delta: Math.round((t.pct[2] - t.pct[1]) * 100), pct: withPct && t.pct[1] ? +(((t.pct[2] - t.pct[1]) / t.pct[1]) * 100).toFixed(0) : null, unit: " bps" })).filter((t) => t.delta !== 0);

// 2026 monthly series (Jan to Oct, November excluded) from the combined CF&R survey exports: one row per month.
function yearTable(id, title, rows, unit, note) {
  const cols = [col("month", "Month"), ...rows.map((r, i) => col("c" + i, r.label, unit))];
  const data = YEAR_SURVEY.months.map((m, mi) => Object.fromEntries([["month", m], ...rows.map((r, i) => ["c" + i, r.data[mi] ?? null])]));
  return tableSec(id, title, cols, data, `${note} ${Object.entries(YEAR_SURVEY.gaps).map(([k, w]) => `${k}: ${w}`).join(" ")} November is excluded.`);
}

function hsiaSentimentPage() {
  const S = HSS, M = AN_SURVEY_MONTHS, MOD = HSS_REVIEW_FROZEN, A = MOD.attributes, MODM = MOD.months.map((m) => m.slice(0, 3)), out = [];
  const chatTot = S.chatbot.positive.map((_, i) => S.chatbot.positive[i] + S.chatbot.neutral[i] + S.chatbot.negative[i]);
  const chatNegPct = chatTot.map((t, i) => (t ? +((S.chatbot.negative[i] / t) * 100).toFixed(1) : 0));
  const topReason = S.reasons[0];
  const shareRows = (pairs) => pairs.map(([lbl, arr]) => { const r = { measure: lbl }; M.forEach((m, i) => { r[m] = arr[i]; }); r.changeBps = bpsMove(arr); return r; });
  const shareCols = (first) => [col("measure", first), ...M.map((m) => col(m, m, "%")), col("changeBps", SV_MOM, "bps")];
  out.push(sec("cards", "Sentiment KPI cards", "cards", [
    cardFrom3("Survey respondents", S.respondents, { unit: "count", goodWhenDown: false, months: S.months, note: `CF&R survey · TELUS Internet · ${SV_LAST}` }),
    cardFrom3("Reliability rated fair or poor", S.reliability.bottom2, { unit: "% of respondents", isRate: true, months: S.months, note: `${fmtNum(S.reliability.bottom2N[2])} of ${fmtNum(S.respondents[2])} respondents · ${SV_M2}` }),
    cardFrom3("Negative verbatims", S.polarity.negative, { unit: "% of reason-for-rating comments", isRate: true, months: S.months, note: `of ${fmtNum(S.verbatimBase[2])} comments · ${SV_M2}` }),
    cardFrom3(`Top reason: ${topReason.name.toLowerCase()}`, topReason.pct, { unit: "% of those who explained a fair or poor reliability rating", isRate: true, months: S.months, note: `of the ${fmtNum(S.reasonBase[2])} who explained a fair or poor rating · ${SV_M2}` }),
    cardFrom3("Considering switching or cancelling", S.churn.at_risk, { unit: "% of respondents", isRate: true, months: S.months, note: `${fmtNum(S.churn.at_riskN[2])} respondents · ${SV_M2}` })
  ]));
  out.push(textSec("about", "About this page", [`TELUS Internet respondents in the combined CF&R Core Products survey, ${SV_M0} to ${SV_LAST}, ${fmtNum(S.respondents[0])} / ${fmtNum(S.respondents[1])} / ${fmtNum(S.respondents[2])} respondents. Unweighted counts: the export carries a survey weight which is not applied, so figures match the raw base. Comparisons are ${SV_M2} against ${SV_M1}. Rating questions use the five-point Excellent to Poor scale and "fair or poor" is the bottom two boxes. The combined export carries the core questionnaire only: the TELUS Internet product module (the structured reliability drivers and the performance and importance batteries) is not in it, so those two tables keep their last reading (${MOD.months[0]} to ${MOD.months[2]}) and say so. Verbatim themes and sentiment are keyword-classified, so treat them as direction rather than precise measurement.`]));
  out.push(tableSec("s01-reliability", "01 · Perceived reliability · Rating of HSIA reliability", [col("rating", "Rating"), ...M.map((m) => col(m, m, "%")), col("changeBps", SV_MOM, "bps")], [["Excellent or very good", S.reliability.top2], ["Good", S.reliability.good], ["Fair or poor", S.reliability.bottom2]].map(([lbl, arr]) => { const r = { rating: lbl }; M.forEach((m, i) => { r[m] = arr[i]; }); r.changeBps = bpsMove(arr); return r; }), "Reliability perception is flat: about 19% rate HSIA reliability fair or poor in each of the three months (18.8%, 19.2%, 19.0%) and the top-two-box share holds near 57%."));
  out.push(tableSec("s01-by-contact", `01 · Fair-or-poor reliability by contact behaviour, ${SV_LAST}`, [col("group", "Contact behaviour"), ...M.map((m) => col(m, m, "%")), col("changeBps", SV_MOM, "bps"), col("base", `Base (${SV_M2})`, "count")], [["issue_no_contact", "Had an issue, did not contact"], ["contacted", "Contacted TELUS about an issue"], ["no_issue", "No issue in the past month"]].map(([k, lbl]) => { const r = S.reliabilityByContact[k], row = { group: lbl }; M.forEach((m, i) => { row[m] = r.pct[i]; }); row.changeBps = bpsMove(r.pct); row.base = r.base[2]; return row; }), "Customers who hit a problem and never called remain the most negative group: half of them rate reliability fair or poor (50.5% in October, down from 55.3% in August), against 32.1% of those who contacted TELUS, which is back up from 26.2% in September. The ticket queue still understates the reliability problem."));
  out.push(tableSec("s02-reasons", "02 · What drives a poor reliability rating · Reason given (comment theme)", [col("reason", "Reason given (comment theme)"), ...M.flatMap((m) => [col(m, m, "%"), col(`${m} n`, `${m} count`, "count")]), col("changeBps", SV_MOM, "bps")], S.reasons.map((d) => { const r = { reason: d.name }; M.forEach((m, i) => { r[m] = d.pct[i]; r[`${m} n`] = d.v[i]; }); r.changeBps = bpsMove(d.pct); return r; }), `Respondents who rated reliability fair or poor were asked why. This table classifies those comments by keyword (${fmtNum(S.reasonBase[0])} / ${fmtNum(S.reasonBase[1])} / ${fmtNum(S.reasonBase[2])} usable comments in ${M.join(" / ")}); a comment can carry several themes and ${fmtNum(S.reasonNone[2])} in ${SV_M2} matched none, so shares do not sum to 100%. Connection drops and outages lead at ${S.reasons[0].pct[2]}%, ahead of slow or inconsistent speeds, the same order as the structured driver question and as Connection Instability and Disconnects in the ticket data. Wi-Fi coverage has risen in each month (5.8% to 8.0%).`));
  out.push(tableSec("s02-drivers", `02 · Structured driver question, last asked ${MOD.months[0]} to ${MOD.months[2]}`, [col("driver", "Driver selected"), ...MODM.flatMap((m) => [col(m, m, "%"), col(`${m} n`, `${m} count`, "count")])], MOD.drivers.filter((d) => d.name !== "Other").map((d) => { const r = { driver: d.name }; MODM.forEach((m, i) => { r[m] = d.pct[i]; r[`${m} n`] = d.v[i]; }); return r; }), `The multi-select driver question (asked of the ${fmtNum(MOD.driverBase[0])} / ${fmtNum(MOD.driverBase[1])} / ${fmtNum(MOD.driverBase[2])} respondents rating reliability fair or poor in ${MODM.join(" / ")}) sits in the TELUS Internet product module, which is not in the combined export. It is shown as its last reading and will be refreshed when the module export is available. Shares sum above 100%.`));
  out.push(tableSec("s03-attributes", "03 · Performance against importance", [col("attribute", "Service attribute"), col("fairOrPoor", `Fair or poor · ${A.perfMonth}`, "%"), col("base", "Base", "count"), col("important", `Important · ${A.impMonth}`, "%"), col("priority", "Priority")], A.rows.map((r) => ({ attribute: r.name, fairOrPoor: r.pct, base: r.base, important: r.imp ?? null, priority: r.imp != null && r.imp >= 75 && r.pct >= 25 ? "Close the gap" : null })), `Last reading: these batteries sit in the TELUS Internet product module, which is not in the combined ${SV_M0} to ${SV_M2} export, so the table is unchanged from the earlier page. Performance is the share rating each attribute fair or poor in ${A.perfMonth}; importance is the share calling it important in ${A.impMonth}. The two batteries rotate, so they come from different months and are read side by side rather than as a trend. "Close the gap" marks attributes that at least 75% call important and at least 25% rate fair or poor. Online gaming scores badly but only 45.6% call it important, so it ranks lower as a priority.`));
  out.push(tableSec("s04-one-thing", "04 · Experience in the past month, resolution and switching · The one thing that defined the month", shareCols("First thing to look into"), shareRows(S.oneThing.map((d) => [d.name, d.pct])), `Every respondent picks the one thing that defined their last month with TELUS. Just over half report no issues. Network issues (${S.oneThing[2].pct[2]}%) and a price increase (${S.oneThing[4].pct[2]}%) are the two largest complaints, and with service outages about one in eight names the network first. A poor chatbot experience rose from 2.1% to 2.9%.`));
  out.push(tableSec("s04-resolution", "04 · Resolution, for those who contacted TELUS about an issue", shareCols("Measure"), shareRows([["Resolved immediately", S.resolution.immediate], ["Not resolved at the time of the survey", S.resolution.unresolved], ["Contacted more than once", S.contacts.repeat], ["Contacted four times or more", S.contacts.four_plus], ["Agree resolving the issue was easy", S.easy.agree]]), `Base: respondents who contacted TELUS about an HSIA issue in the past month (${fmtNum(S.resolution.base[0])} / ${fmtNum(S.resolution.base[1])} / ${fmtNum(S.resolution.base[2])}; the ease question is asked once the issue is resolved, ${fmtNum(S.easy.base[2])} in ${SV_M2}). Close to a third say the issue is still not resolved and more than half had to contact more than once.`));
  out.push(tableSec("s04-switching", "04 · Loyalty and switching", shareCols("Measure"), shareRows([["Plan to switch or cancel in the next 12 months", S.churn.at_risk], ["Already considering switching", S.consider.already], ["Would not take much to switch", S.consider.easily], ["Rate value for money fair or poor", S.value.bottom2], ["Say TELUS is better than other providers", S.consider.better]]), `Share of all respondents. Of those who would switch and named where to (${fmtNum(S.switchBase[2])} in ${SV_M2}), ${S.switchTo.find((r) => r.name === "Rogers").pct[2]}% name Rogers and ${S.switchTo.find((r) => r.name === "Bell Internet").pct[2]}% Bell.`));
  out.push(tableSec("s05-polarity", "05 · Verbatim sentiment and themes · Polarity", polarityCols(M), polarityRows(S.polarity, S.polarityN, M), "One classification per respondent across the four reason-for-rating verbatims. Negative comments eased to 22.6% in October after two months at about 24%; the move went to neutral, and positive comments are flat at 40%."));
  const mv = themeMovers(S.themes);
  out.push(listSec("s05-themes-rising", `05 · Rising themes · ${SV_MOM}`, moverItems(mv.filter((t) => t.delta > 0).sort((x, y) => y.delta - x.delta).slice(0, 5))));
  out.push(listSec("s05-themes-falling", `05 · Falling themes · ${SV_MOM}`, moverItems(mv.filter((t) => t.delta < 0).sort((x, y) => x.delta - y.delta).slice(0, 5))));
  out.push(tableSec("s05-themes", "05 · Theme mentioned", pctCols("Theme mentioned", M, [col("negativeLatest", `Negative in ${SV_M2}`, "count"), col("negativeSharePct", `Negative share of theme mentions (${SV_M2})`, "%")]), pctRows(S.themes, M, (t) => ({ negativeLatest: t.neg[2], negativeSharePct: t.v[2] ? Math.round((t.neg[2] / t.v[2]) * 100) : 0 })), "Share of respondents whose reason-for-rating comments mention each theme; a comment can carry several themes, so shares sum above 100%. Price and customer service still dominate the open comments, but both eased in October (price −140 bps, customer service −110 bps) and technician and installation comments fell 200 bps. The network themes are steady (speeds 19.2%, connection drops 14.0%) and Wi-Fi coverage is the only problem theme that rose (+70 bps). The last column is how often the theme appears in a comment scored negative overall."));
  out.push(tableSec("s06-issue-themes", "06 · Issue descriptions and digital support · Themes in the issue descriptions", monthCols("Theme", M), monthRows(S.issueThemes, M), "Issue descriptions mentioning each theme, from respondents who had an issue in the past month, those who never contacted TELUS about it and the Wi-Fi Plus impact question. Connection and speed complaints lead; speed descriptions fell for a second month (138, 109, 97) while Wi-Fi coverage rose in October (59 to 68)."));
  out.push(tableSec("s06-chatbot", "06 · Chatbot and digital support comments", [col("polarity", "Polarity"), ...M.map((m) => col(m, m, "count"))], [...["positive", "neutral", "negative"].map((p) => { const r = { polarity: p }; M.forEach((m, i) => { r[m] = S.chatbot[p][i]; }); return r; }), (() => { const r = { polarity: "Negative share (%)" }; M.forEach((m, i) => { r[m] = chatNegPct[i]; }); return r; })()], `The chatbot improvement seen in August has reversed: the negative share of chatbot comments rose from ${chatNegPct[0]}% in August to ${chatNegPct[1]}% in September and ${chatNegPct[2]}% in October, on a steady volume of about 640 comments in the last two months. Needing to reach a person remains the dominant complaint.`));
  out.push(listSec("s07-quotes", "07 · What customers said", quoteItems(S.quotes), `${SV_LAST} verbatims that scored clearly negative and match the theme shown, quoted as written including typing errors. No customer identifiers are held in this dashboard.`));
  out.push(yearTable("s09-year-trend", "09 · Sentiment across 2026 · Monthly measures", [{ label: "Reliability fair or poor (%)", data: YEAR_SURVEY.hsia.bottom2 }, { label: "Negative verbatims (%)", data: YEAR_SURVEY.hsia.negVerbatim }, { label: "Considering switching or cancelling (%)", data: YEAR_SURVEY.hsia.atRisk }, { label: "NPS (points)", data: YEAR_SURVEY.hsia.nps }, { label: "Issue not resolved (%)", data: YEAR_SURVEY.hsia.unresolved }, { label: "Respondents", data: YEAR_SURVEY.hsia.respondents }], undefined, "TELUS Internet respondents, CF&R Core Products survey, unweighted."));
  out.push(yearTable("s03-year-top5", "03 · What drives a poor reliability rating · Top 5 reasons, Jan to Oct 2026 (% of those who explained a fair or poor rating)", YEAR_SURVEY.hsia.top5.map((k) => ({ label: k, data: YEAR_SURVEY.hsia.reasons[k] })), "%", "V3 comment keyword themes among respondents who rated reliability fair or poor; ranked by average share across the year."));
  out.push(listSec("s08-recommendations", "08 · Recommendations", recItems(HSIA_SENTIMENT_RECS, "HSIA")));
  return out;
}

function tvSentimentPage() {
  const S = TVA.survey, M = AN_SURVEY_MONTHS, out = [];
  const supTot = S.support.positive.map((_, i) => S.support.positive[i] + S.support.neutral[i] + S.support.negative[i]);
  const topIssue = S.tvIssues.filter((t) => !t.name.startsWith("Customer service"))[0];
  const months = S.months;
  out.push(sec("cards", "Sentiment KPI cards", "cards", [
    cardFrom3("Survey respondents", S.respondents, { unit: "count", goodWhenDown: false, months, note: `CF&R survey · Optik TV · ${SV_LAST}` }),
    cardFrom3("Negative verbatims", S.polarity.negative, { unit: "% of reason-for-rating verbatims", isRate: true, months }),
    cardFrom3("Positive verbatims", S.polarity.positive, { unit: "% of reason-for-rating verbatims", isRate: true, goodWhenDown: false, months }),
    cardFrom3(`Top TV issue: ${topIssue.name.split(" /")[0]}`, topIssue.pct, { unit: "respondents describing it per 100 respondents", isRate: true, months }),
    cardStatic("Chatbot verbatims negative", round((S.support.negative[2] / supTot[2]) * 100, 1), "% of digital-support comments", SV_LAST, `of ${fmtNum(supTot[2])} comments · positive ${fmtPct((S.support.positive[2] / supTot[2]) * 100, 1)}`)
  ]));
  out.push(textSec("about", "About", [`Verbatims only: the general reason-for-rating comments (v1, v2, v3, v6), the TV issue descriptions, and the digital-support comments of the Optik TV respondents in the combined CF&R Core Products survey, ${SV_M0} – ${SV_LAST} (${fmtNum(S.respondents[0])} / ${fmtNum(S.respondents[1])} / ${fmtNum(S.respondents[2])} respondents); movements compare ${SV_M2} with ${SV_M1}. Score columns (NPS and ratings) are excluded. Sentiment is a positive/negative lexicon applied to each respondent's combined comments; themes are keyword-classified in English and French.`]));
  out.push(tableSec("s01-polarity", "01 · Verbatim sentiment · Polarity", polarityCols(M), polarityRows(S.polarity, S.polarityN, M), "Sentiment turned more negative in October: negative comments rose 140 bps to 26.3%, the highest of the three months, and positive comments gave back September's gain (39.6% to 37.5%). The rise is led by customer service and support access (+310 bps), channels and packages (+260 bps), TV reliability (+230 bps) and set-top box comments (+220 bps)."));
  out.push(tableSec("s02-themes", "02 · Themes in customer verbatims", pctCols("Theme", M, [col("negPrior", `Negative mentions ${SV_M1}`, "count"), col("negLatest", `Negative mentions ${SV_M2}`, "count")]), pctRows(S.themes, M, (t) => ({ negPrior: t.neg[1], negLatest: t.neg[2] }))));
  const mv = themeMovers(S.themes, { withPct: true });
  out.push(listSec("s02-rising", `02 · Rising share · ${SV_MOM} (bps of respondents)`, moverItems(mv.filter((t) => t.delta > 0).sort((x, y) => y.delta - x.delta).slice(0, 5))));
  out.push(listSec("s02-falling", `02 · Falling share · ${SV_MOM} (bps of respondents)`, moverItems(mv.filter((t) => t.delta < 0).sort((x, y) => x.delta - y.delta).slice(0, 5))));
  out.push(textSec("s02-notes", "02 · Sources & notes", ["Customer service and price dominate the reason-for-rating verbatims and carry the most negative mentions. TV reliability sits third and gained 230 bps in October, alongside channels and packages (+260 bps) and set-top box and equipment (+220 bps). Picture and sound is the only theme that fell materially (−70 bps)."]));
  out.push(textSec("s03-about", "03 · TV issues customers describe", [`Respondents who had an issue with their TV service in the past month were asked to describe it, and those who rated TV reliability fair or poor were asked why (${fmtNum(S.tvIssueBase[0])} / ${fmtNum(S.tvIssueBase[1])} / ${fmtNum(S.tvIssueBase[2])} respondents with a description). Each description is keyword-classified into the issue types below and can carry more than one; ${fmtNum(S.tvIssueNone[2])} in ${SV_M2} matched none. The rate is respondents describing the issue per 100 Optik TV respondents, so it is comparable month to month. The Optik TV deep-dive questions used for the Jun to Aug page are not in the combined export, so these counts are on a wider basis than that page and are not comparable with it.`]));
  out.push(tableSec("s03-issues", "03 · TV issue described", [col("name", "TV issue described"), ...M.map((m) => col(m, `${m} · mentions`, "count")), col("latestRate", `${SV_M2} per 100 respondents`, "per 100"), col("changeBps", `Rate ${SV_MOM}`, "bps")], S.tvIssues.map((t) => { const r = { name: t.name }; M.forEach((m, i) => { r[m] = t.v[i]; }); r.latestRate = t.pct[2]; r.changeBps = bpsMove(t.pct); return r; })));
  const im = S.tvIssues.map((t) => ({ name: t.name, delta: Math.round((t.pct[2] - t.pct[1]) * 100), pct: t.pct[1] ? +(((t.pct[2] - t.pct[1]) / t.pct[1]) * 100).toFixed(0) : null, unit: " bps" }));
  out.push(listSec("s03-rising", `03 · Rising issue rate · ${SV_MOM} (bps)`, moverItems(im.filter((t) => t.delta > 0).sort((x, y) => y.delta - x.delta).slice(0, 5))));
  out.push(listSec("s03-falling", `03 · Falling issue rate · ${SV_MOM} (bps)`, moverItems(im.filter((t) => t.delta < 0).sort((x, y) => x.delta - y.delta).slice(0, 5))));
  out.push(listSec("s03-quotes", "03 · In their words", quoteItems(S.quotes)));
  out.push(tableSec("s04-chatbot", "04 · Digital support (chatbot) verbatims", [col("polarity", "Polarity"), ...M.map((m) => col(m, m, "count")), col("latestShare", `${SV_M2} share`, "%")], ["positive", "neutral", "negative"].map((p) => { const r = { polarity: p }; M.forEach((m, i) => { r[m] = S.support[p][i]; }); r.latestShare = round((S.support[p][2] / supTot[2]) * 100, 1); return r; }), "Comments about the chatbot and digital support run about four negative for every positive, and the negative share has risen each month (25.4% in August, 26.0% in September, 28.9% in October). The recurring complaint is being unable to reach a person for anything beyond a simple question."));
  out.push(listSec("s05-recommendations", "05 · Recommendations", recItems(TV_SENTIMENT_RECS, "TV")));
  out.push(yearTable("s09-year-trend", "09 · Sentiment across 2026 · Optik TV negative verbatims", [{ label: "Negative verbatims (%)", data: YEAR_SURVEY.tv.negVerbatim }, { label: "Respondents", data: YEAR_SURVEY.tv.respondents }], undefined, "Verbatims only (scores excluded)."));
  out.push(yearTable("s09-year-top5", "09 · Sentiment across 2026 · Top 5 TV issues described (per 100 respondents)", YEAR_SURVEY.tv.top5.map((k) => ({ label: k, data: YEAR_SURVEY.tv.issues[k] })), undefined, "From the issue description and the reason for a fair or poor reliability rating; ranked by average across the year."));
  return out;
}

// ---- Cross Analysis (mirrors HsiaCrossPage / TvCrossPage) ----
function crossPage(product) {
  const out = [], K = NOTES_ANALYSIS[product].tickets;
  const isTV = product === "TV";
  const MATRIX = isTV ? TV_CROSS_MATRIX : HSIA_CROSS_MATRIX, rising = isTV ? TV_CROSS_RISING : HSIA_CROSS_RISING, falling = isTV ? TV_CROSS_FALLING : HSIA_CROSS_FALLING;
  const fv = K.divergence.field;
  const months = NOTES_ANALYSIS[product].months;
  out.push(sec("cards", "Cross analysis KPI cards", "cards", isTV ? [
    cardStatic("Confirmed rising drivers", 3, "count", null, "tickets, notes and verbatims agree: video freezing, channel availability, home network"),
    cardStatic("Emerging driver", 1, "count", null, "small base, two lenses so far: outages and network events"),
    cardStatic("Falling drivers", 3, "count", null, "tickets and fixes both down: legacy STB boot, Digital Box no boot, remote"),
    cardFrom3("Field-visit divergence", fv.map((d) => d.reattribution), { unit: "% (technician finding ≠ agent category)", isRate: true, months }),
    cardFrom3("Negative verbatims", TVA.survey.polarity.negative, { unit: "% of reason-for-rating comments", isRate: true, months: TVA.survey.months })
  ] : [
    cardStatic("Confirmed rising driver", 1, "count", null, "tickets, notes, technician and survey agree: Wi-Fi connection and coverage"),
    cardStatic("Diagnosis gap", 1, "count", null, "technician lens improving, customer view is not: unresolved and repeat contacts"),
    cardStatic("Falling drivers", 3, "count", null, "tickets, notes and fixes all down: copper no sync, degraded fibre, incompatible equipment"),
    cardFrom3("Field-visit divergence", fv.map((d) => d.reattribution), { unit: "% (technician finding ≠ agent category)", isRate: true, months }),
    cardFrom3("Non-TELUS-caused visits", fv.map((d) => d.nontelus), { unit: "% of technician determinations", isRate: true, months })
  ]));
  out.push(textSec("about", "About", [isTV
    ? `Each driver is read across four lenses, comparing ${months[2]} with ${months[1]}: ticket categories (agent), agent comment themes, technician findings on field visits, and customer survey verbatims (Optik TV respondents in the CF&R survey). A driver is confirmed when the direction agrees across sources; movement on a small base or in two lenses only is flagged as emerging. The call reasons column adds the share of classified TV calls naming the driver (call summaries from the CPR Data connector, ${months[1].slice(0, 3)} in brackets): it is context from a sample of calls and does not change the verdicts.`
    : `Each driver is read across five lenses, comparing ${months[2]} with ${months[1]}: ticket categories from the notes export (agent), Looker ticket volumes year over year (${LATEST} vs ${LATEST_PRIOR}), agent comment themes, technician findings on field visits, and the customer survey (TELUS Internet respondents in the CF&R survey; figures in brackets are ${SV_M1}). A driver is confirmed when the direction agrees across sources. The call reasons column adds the share of classified Internet calls naming the driver (call summaries from the CPR Data connector, ${months[1].slice(0, 3)} in brackets): it is context from a sample of calls and does not change the verdicts.`]));
  const mom = `${months[2].slice(0, 3)} vs ${months[1].slice(0, 3)}`;
  out.push(tableSec("s01-matrix", "01 · Signal alignment matrix", isTV
    ? [col("driver", "Driver"), col("tickets", "Ticket trend"), col("notes", "Agent notes"), col("tech", "Technician findings"), col("voice", "Customer verbatims"), col("calls", "Call reasons"), col("verdict", "Verdict")]
    : [col("driver", "Driver"), col("tickets", `Ticket trend (notes, ${mom})`), col("looker", `Looker volume (${LATEST} vs ${LATEST_PRIOR})`), col("notes", "Agent notes"), col("tech", "Technician findings"), col("voice", "Customer survey"), col("calls", "Call reasons"), col("verdict", "Verdict")], MATRIX.map((r) => ({ ...r }))));
  out.push(listSec("s02-rising", `02 · Consolidated rising drivers · ${mom} ${months[2].slice(-4)}`, rising.map((it, i) => ({ title: `${i + 1}. ${it.name}`, body: it.src }))));
  out.push(listSec("s02-falling", `02 · Consolidated falling drivers · ${mom} ${months[2].slice(-4)}`, falling.map((it, i) => ({ title: `${i + 1}. ${it.name}`, body: it.src }))));
  out.push(listSec("s03-recommendations", "03 · Prioritised recommendations", recItems(isTV ? TV_RECS : HSIA_RECS, product)));
  return out;
}

// ---- HSIA Review (mirrors HsiaBriefPage) ----
function reviewPage() {
  const Y = HSIA_YOY, out = [];
  const i2 = MONTHS.indexOf("Sep 2026"), mi = [i2 - 2, i2 - 1, i2], yi = mi.map((i) => i - 12);
  const mons = mi.map((i) => MONTHS[i]), shortMon = (m) => m.slice(0, 3);
  const range = `${shortMon(mons[0])} – ${shortMon(mons[2])} ${mons[2].slice(-4)}`, prevRange = `${shortMon(mons[0])} – ${shortMon(mons[2])} ${MONTHS[yi[2]].slice(-4)}`;
  const S = { calls: CALLS_SPLIT.HSIA.offered, tv: DATA.ticketVolume.HSIA, tr: DATA.ticketRate.HSIA, rv: DATA.repairVolume.HSIA, rr: DATA.repairRate.HSIA, base: DATA.subBase.HSIA };
  const sum = (arr, idx) => idx.reduce((x, i) => x + (arr[i] || 0), 0), avg = (arr, idx) => sum(arr, idx) / idx.length;
  const num = (v, d = 0) => (v == null ? "—" : d ? v.toFixed(d) : Math.round(v).toLocaleString("en-CA"));
  const big = fmtBig, sbig = (v) => (v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + fmtBig(Math.abs(v)));
  const q = { calls: sum(S.calls, mi), tv: sum(S.tv, mi), rv: sum(S.rv, mi), tr: avg(S.tr, mi), rr: avg(S.rr, mi), base: avg(S.base, mi) };
  const qy = { calls: sum(S.calls, yi), tv: sum(S.tv, yi), rv: sum(S.rv, yi), tr: avg(S.tr, yi), rr: avg(S.rr, yi), base: avg(S.base, yi) };
  const per100 = mi.map((i) => (S.rv[i] / S.tv[i]) * 100);
  const K = HSA.tickets, sv = HSS_REVIEW_FROZEN, svM = sv.months.map((m) => m.slice(0, 3));
  const fibreIdx = DATA.hsiaFibreMonths.indexOf("Sep 2026"), fibre = [2, 1, 0].map((k) => DATA.hsiaFibrePct[fibreIdx - k]);
  const qName = `Q${Math.floor((i2 % 12) / 3) + 1}`, qNow = `${qName} ${MONTHS[i2].slice(-4)}`, qPrev = `${qName} ${MONTHS[yi[2]].slice(-4)}`;
  const churnQ = (idx) => (idx.every((i) => DATA.churnRate.HSIA[i] != null) ? avg(DATA.churnRate.HSIA, idx) : null);
  const cq = { now: churnQ(mi), prev: churnQ(yi) };
  const qCard = (label, now, prev, unit, isRate, goodDown = true) => ({ label: `${label} · ${qNow}`, value: isRate ? round(now, 2) : Math.round(now), unit, month: qNow, mom: null, yoy: cardMove(isRate ? round(now, 2) : Math.round(now), isRate ? round(prev, 2) : Math.round(prev), goodDown, isRate), priorQuarter: qPrev, priorValue: isRate ? round(prev, 2) : Math.round(prev) });
  const cards = [qCard("Calls offered", q.calls, qy.calls, "count"), qCard("Tickets", q.tv, qy.tv, "count"), qCard("Ticket rate per 100 subs", q.tr, qy.tr, "per 100 subscribers", true), qCard("Repairs / dispatches", q.rv, qy.rv, "count"), qCard("Repair rate per 100 subs", q.rr, qy.rr, "per 100 subscribers", true), qCard("Subscriber base (avg)", q.base, qy.base, "count", false, false)];
  if (cq.now != null && cq.prev != null) cards.push(qCard("Churn rate per 100 subs", cq.now, cq.prev, "per 100 subscribers", true));
  out.push(sec("kpis", `${qPrev} to ${qNow} at a glance`, "cards", cards, `${qNow} is ${range}, against ${prevRange}. Calls, tickets and repairs are quarter totals; rates and the subscriber base are quarter averages of the monthly figures, with rates per 100 subscribers. The move is the quarter against the same quarter a year earlier (yoy); priorQuarter and priorValue carry the comparison.`));
  const flag = (v, goodDown = true, thr = 3) => (v == null ? null : Math.abs(v) < thr ? "flat" : v > 0 ? "up" : "down");
  const mrow = (measure, vals, now, prev, change, f) => { const r = { measure }; mons.forEach((m, k) => { r[shortMon(m)] = vals[k]; }); r[range] = now; r[prevRange] = prev; r.change = change; r.flag = f; return r; };
  out.push(tableSec("kpis-table", "Dashboard measures · latest quarter against the same quarter a year earlier", [col("measure", "Dashboard measure"), ...mons.map((m) => col(shortMon(m), shortMon(m))), col(range, range), col(prevRange, prevRange), col("change", "Change"), col("flag", "Flag")], [
    mrow("Tickets (Looker Assure)", mi.map((i) => S.tv[i]), q.tv, qy.tv, sPct(pctChange(q.tv, qy.tv)), flag(pctChange(q.tv, qy.tv))),
    mrow("Ticket rate per 100 subs", mi.map((i) => S.tr[i]), round(q.tr, 2), round(qy.tr, 2), sDec(q.tr - qy.tr), flag(pctChange(q.tr, qy.tr))),
    mrow("Calls offered", mi.map((i) => S.calls[i]), q.calls, qy.calls, sPct(pctChange(q.calls, qy.calls)), flag(pctChange(q.calls, qy.calls))),
    mrow("Repairs / dispatches", mi.map((i) => S.rv[i]), q.rv, qy.rv, sPct(pctChange(q.rv, qy.rv)), flag(pctChange(q.rv, qy.rv))),
    mrow("Dispatches per 100 tickets", per100.map((v) => round(v, 1)), round((q.rv / q.tv) * 100, 1), round((qy.rv / qy.tv) * 100, 1), sDec((q.rv / q.tv - qy.rv / qy.tv) * 100, 1), flag(pctChange(q.rv / q.tv, qy.rv / qy.tv))),
    mrow("Severely degraded fibre, % of repairs", fibre.map((v) => (v == null ? null : round(v, 1))), round(fibre.reduce((x, y) => x + (y || 0), 0) / 3, 1), null, `${sDec(fibre[2] - fibre[0], 1)} pts`, flag(fibre[2] - fibre[0], true, 1))
  ], "The dashboard's quarter and the analysis measure different populations (HSIA West plus TQ ILEC and PFE on Looker Assure tickets, against all TELUS internet excluding Koodo on internet_daily), so the two are shown side by side and not reconciled. They tell the same story: demand up by a sixth, dispatches up far less."));
  out.push(textSec("header", `HSIA · ${Y.period} ${Y.y1} vs ${Y.y0} · why tickets rose, what drives No Dataflow, and whether the fixes are aimed at it`, [
    `HSIA tickets are up ${Y.tickets.pct}% on last year. A quarter of that is a bigger base; the rest is degraded fibre, orders and provisioning, and unstable gateways.`,
    `The year-over-year ticket analysis for all TELUS internet (excluding Koodo), read against the dashboard's own quarter: KPIs for ${range}, agent and technician notes, the customer survey and the initiative register.`,
    `Reliability Strategy · Analysis data to ${Y.dataThrough} · Dashboard data to Sep 2026 · Survey to ${sv.months[sv.months.length - 1]}`]));
  // derived
  const drivers = Y.drivers, growth = drivers[0], adj = drivers[drivers.length - 1];
  const condTotal = drivers.filter((d) => d.group !== "Base growth" && d.group !== "Adjustment").reduce((x, d) => x + d.v, 0);
  const groupTotals = ["Network: GPON", "Provisioning", "In-home telemetry", "Plan change"].map((g) => ({ g, v: drivers.filter((d) => d.group === g).reduce((x, d) => x + d.v, 0) })).sort((x, y) => y.v - x.v);
  const gshare = (g) => ((g.v / Y.tickets.delta) * 100).toFixed(0);
  const gt = (g) => groupTotals.find((x) => x.g === g);
  const O = Y.orders, B = Y.bucket, ND = Y.noDataflow, nd = B.rows[0];
  const wifiAlign = K.divergence.perCat.filter((r) => r.cat.startsWith("Wireless")).map((r) => r.alignment);
  const align = K.divergence.perCat.slice(0, 7).map((r) => ({ label: r.cat.replace("Connectivity › ", "").replace("Wireless › ", "Wi-Fi: "), aligned: r.alignment, noFault: r.nofault, reattributed: round(Math.max(0, 100 - r.alignment - r.nofault), 1) }));
  const svDrivers = sv.drivers.slice(0, 5);
  const perDay = (arr) => sPct(pctChange(arr[1], arr[0]), 1);
  const byName = (names) => names.map((n) => INITIATIVES.find((it) => it.p === "HSIA" && it.name === n)).filter(Boolean);
  const initGroups = [
    { g: "Network: GPON", title: "Network: degraded fibre and outages", share: gshare(gt("Network: GPON")), why: `GPON severely degraded, outage and unknown states add about ${num(gt("Network: GPON").v)} tickets; ONT Not Ranged and Historical Data are the call categories most tied to them.`, items: byName(["GPONe Fibre Degradation Proactive Campaign", "Fibre Check — Severely Degraded from the OLT", "GPONe Geographic Analysis & Infrastructure Optimization", "Service Guarantee: Internet Backup to Cellular", "Fibre Check — Bit Errors & Critical Alarms", "XGSPON Light Requirements Enhancement"]) },
    { g: "Provisioning", title: "Provisioning, orders and plan changes", share: (((gt("Provisioning").v + gt("Plan change").v) / Y.tickets.delta) * 100).toFixed(0), why: `Orders rose ${O.pct}% and a customer who has just had an order calls 3 to 4 times as often for 30 days; deliveries, plan changes, failing speed tests, early tenure and ONT capping add about ${num(gt("Provisioning").v + gt("Plan change").v)} tickets.`, items: byName(["DIY Revamp Live ONT Check", "Gigabit Speed Compatibility ICU Intervention", "3 Gig Upgrade on TELUS.com", "Copper to WHSIA Technology Change in CSR", "Copper to Fibre Repair Intercept", "Cloudcheck Server Upgrades & Speed Test Improvements", "GPON/XGSPON Mis-tagging", "No Internet after Release Activation", "Restore Orders Profile Rebuild (after Suspend and Resume Order Fails)"]) },
    { g: "In-home telemetry", title: "In-home: gateway reboots and poor Wi-Fi", share: gshare(gt("In-home telemetry")), why: `Lines with 3+ gateway reboots a week grew 37% and poor-Wi-Fi lines 27%, adding about ${num(gt("In-home telemetry").v)} tickets; technicians close only ${Math.round(Math.min(...wifiAlign))}% to ${Math.round(Math.max(...wifiAlign))}% of Wi-Fi visits aligned with the agent's diagnosis.`, items: byName(["Wi-Fi Scaling — Proactive Campaigns", "Wi-Fi RouteThis RAVA Pilot Proactive Campaign", "Cloudcheck Fine Tuning", "Technician WiFi Certification Tool", "Fix Auto Channel Disabled — Firmware", "HSIA Legacy Hardware Upgrades"]) }
  ];
  const initCount = initGroups.reduce((x, g) => x + g.items.length, 0), launched = initGroups.reduce((x, g) => x + g.items.filter((it) => /launch/i.test(it.status)).length, 0);
  out.push(listSec("in-short", "In short", [
    { title: `Tickets rose ${num(Y.tickets.delta)} (${sPct(Y.tickets.pct)}) in ${Y.period} ${Y.y1}.`, body: `${num(Y.tickets.y0)} to ${num(Y.tickets.y1)}, and the rise is steady in every month. Our own quarter agrees: ${range} tickets are ${aPct(pctChange(q.tv, qy.tv), 0)} above ${prevRange} and the ticket rate is ${sDec(q.tr - qy.tr)} per 100 subscribers higher.` },
    { title: `${growth.share.toFixed(0)}% is simply a larger base.`, body: `${num(Y.lines.delta)} more lines (+${Y.lines.pct}%) at the ${Y.y0} ticket rate account for ${num(growth.v)} of the extra tickets. Everything else is a higher rate of trouble per line.` },
    { title: "Four root-cause groups explain the rest.", body: `${groupTotals.map((g) => `${g.g.replace("Network: ", "")} ${gshare(g)}%`).join(", ")} of the increase, before removing ${num(Math.abs(adj.v))} of double counting. GPON severely degraded is the single largest condition at ${num(drivers[1].v)}, with the caveat that GPON figures are August scaled to nine months.` },
    { title: "Orders are the biggest lever we control.", body: `Orders rose ${O.pct}% (automated BackEnd orders ${sPct(O.backendPct, 0)}), a customer calls 3 to 4 times as often in the 30 days after one, and tickets within 90 days of an order added about ${num(O.after90.extra)}, roughly ${O.after90.shareOfIncrease}% of the year-over-year increase.` },
    { title: "No Dataflow is the category to shrink.", body: `It is ${B.noDataflowPct}% of the ${num(B.tickets)} reactive tickets and grew ${B.noDataflowGrowthPct}% from January to September. Its callers are up ${ND.pct}%, ${ND.tenuredSharePct}% of that growth is customers with a year or more of tenure, and about ${ND.offnetSharePct}% is the offnet (Bell) East group that is under ${ND.offnetBasePct}% of customers. ${nd.noFault}% of No Dataflow callers showed no line fault in telemetry at ticket time.` },
    { title: "The register covers the network and provisioning drivers; the gaps are orders, offnet East and the NH20A gateway.", body: `${initCount} initiatives map to the three driver groups, ${launched} launched. None targets post-order contact, the offnet East provisioning stack, or the NH20A firmware build running at 1.7× lift.` }
  ]));
  // 1
  out.push(sec("s1-stats", "1. The rise is steady, and a quarter of it is a bigger base", "cards", [
    cardStatic(`Tickets · ${Y.period} ${Y.y0}`, Y.tickets.y0, "count", `${Y.period} ${Y.y0}`), cardStatic(`Tickets · ${Y.period} ${Y.y1}`, Y.tickets.y1, "count", `${Y.period} ${Y.y1}`),
    cardStatic(`Increase (${sPct(Y.tickets.pct)})`, Y.tickets.delta, "count"), cardStatic(`Average active lines (+${Y.lines.pct}%)`, Y.lines.delta, "count", null, `${big(Y.lines.y0)} to ${big(Y.lines.y1)}`),
    cardStatic("Expected from base growth", growth.v, "count", null, `${big(Y.lines.delta)} × ${Y.lines.ratePerLine9mo} tickets per line · ${growth.share}% of the increase`)
  ]));
  // 2
  out.push(textSec("s2-method", `2. What the ${sNum(Y.tickets.delta)} breaks down into`, [
    `Each driver is credited by volume alone: how many more customers entered the state, times what that state cost in tickets in ${Y.y0}. Holding the rate at its ${Y.y0} level stops a group looking worse just because more of the kind of customers who call joined it. A customer can sit in several states at once, so an adjustment removes the double counting and the drivers reconcile to the total.`,
    "Customer growth first, then each condition's volume-only contribution, then the adjustment for overlap. Colours group drivers by root cause."]));
  out.push(tableSec("s2-drivers", `2. Contribution to the ${sNum(Y.tickets.delta)} increase, ${Y.period}, volume only (growth in the population × ${Y.y0} rate)`, [col("driver", "Driver"), col("group", "Group"), col("growth", "Growth in the population"), col("rate2025", `${Y.y0} rate`), col("volumeTickets", "Volume tickets", "count"), col("actualChange", "Actual change", "count"), col("share", "Share", "%"), col("capped", "Capped"), col("caveat", "Aug × 9")], drivers.map((d) => ({ driver: d.name, group: d.group, growth: d.delta || null, rate2025: d.rate || null, volumeTickets: d.v, actualChange: d.actual ?? null, share: d.share, capped: !!d.capped, caveat: !!d.caveat })), `Condition drivers add ${sNum(condTotal)} before adjustment; the overlap removed is ${sNum(adj.v)}. GPON outage and the 3 to 5 reboot band are capped at their actual change because their per-line rates fell. GPON figures are August × 9 because telemetry covered only about half of fibre lines in Jan to Jul ${Y.y0}, so they are directional. This table is the chart's data.`));
  out.push(textSec("s2-campaigns", "2. Proactive campaigns shaped the contact volume", [`Internet proactive campaigns with a callback option reached ${(Y.campaigns.reach[1] / Y.campaigns.reach[0]).toFixed(1)}× more customers than a year ago (${num(Y.campaigns.reach[0])} to ${num(Y.campaigns.reach[1])} touches). Completed callbacks rose ${num(Y.campaigns.callbacks[0])} to ${num(Y.campaigns.callbacks[1])} (${sNum(Y.campaigns.callbacks[1] - Y.campaigns.callbacks[0])}). These are contacts we generated and they sit inside the ${sNum(Y.tickets.delta)}; there is no campaign tag in the ticket data to net them out.`]));
  out.push(textSec("s2-copper", "2. Copper is not a driver", [`Per surviving copper line it got worse (${Y.copper.ratePct[0]}% to ${Y.copper.ratePct[1]}% per month), but the base shrank ${aPct(pctChange(Y.copper.lines[1], Y.copper.lines[0]), 0)} (${num(Y.copper.lines[0])} to ${num(Y.copper.lines[1])} lines), so copper tickets fell ${num(Y.copper.tickets[0])} to ${num(Y.copper.tickets[1])} and removed volume rather than adding it.`]));
  // 3
  out.push(sec("s3-stats", "3. Orders are one of the biggest drivers, and the one we control", "cards", [
    cardStatic(`PureFibre orders, ${Y.period} (YoY %)`, O.pct, "%", null, `${big(O.total[0])} to ${big(O.total[1])}`), cardStatic("BackEnd (automated) orders (YoY %)", O.backendPct, "%", null, `${big(O.backend[0])} to ${big(O.backend[1])}`),
    cardStatic("Ticket rate in the 30 days after an order", O.rate30[1], "%", String(Y.y1), `against a ${O.baseRate[1]}% monthly base rate: 3 to 4×`), cardStatic("Extra tickets within 90 days of an order", O.after90.extra, "count", null, `about ${O.after90.shareOfIncrease}% of the ${sbig(O.after90.hsicIncrease)} HSIC increase`)
  ]));
  out.push(tableSec("s3-channels", "3. Orders by channel", [col("channel", "Channel"), col("orders2025", `Orders ${Y.y0}`, "count"), col("orders2026", `Orders ${Y.y1}`, "count"), col("yoyPct", "YoY", "%"), col("rate30_2025", `30-day ticket rate ${Y.y0}`, "%"), col("rate30_2026", `30-day ticket rate ${Y.y1}`, "%")], O.channels.map((c) => ({ channel: c.name, orders2025: c.o[0], orders2026: c.o[1], yoyPct: c.pct, rate30_2025: c.rate[0], rate30_2026: c.rate[1] }))));
  out.push(textSec("s3-prose", "3. Account activity", [`Account activity rose across every order type. The surge is led by automated BackEnd orders, which carry a low call rate (about 2.5%), so the overall post-order rate eased from ${O.rate30[0]}% to ${O.rate30[1]}%. Had the rate stayed at ${Y.y0} levels, order growth would have added about ${num(O.after90.expectedExtra)} tickets; the actual was ${num(O.after90.extra)}. By about 120 days after an order, customers call at their normal rate again.`]));
  out.push(textSec("s3-aug-sep", "3. August to September: orders still rising", [`Orders per day ${num(O.augSep.ordersPerDay[0])} to ${num(O.augSep.ordersPerDay[1])} (${perDay(O.augSep.ordersPerDay)}) and No Dataflow tickets per day ${O.augSep.noDataflowPerDay[0]} to ${O.augSep.noDataflowPerDay[1]} (${perDay(O.augSep.noDataflowPerDay)}), while all tickets per day were flat (${num(O.augSep.ticketsPerDay[0])} to ${num(O.augSep.ticketsPerDay[1])}, ${perDay(O.augSep.ticketsPerDay)}). September's lower monthly total is the calendar, not fewer calls. CSR orders, the 9.8% call-rate channel, rose 14% in September while low-rate automated orders fell, so order-driven tickets were expected to grow faster than orders.`]));
  out.push(tableSec("s3-gpon", "3. The fibre network was calmer in September", [col("measure", "GPON measure"), col("aug", "August", "count"), col("sep", "September", "count"), col("pct", "Change", "%")], O.gponAugSep.map((r) => ({ measure: r.m, aug: r.v[0], sep: r.v[1], pct: r.pct })), `That matches the fall in ONT Not Ranged (${aPct(K.agentCat.find((c) => c.name === "Connectivity › ONT Not Ranged").pct)} MoM in our notes data), No Sync and No IP, and offset the extra order-driven calls.`));
  // 4
  out.push(textSec("s4-intro", "4. The fixes in flight, mapped to the analysis's driver groups", [`Register initiatives that act on each root-cause group, with live status, timeline, prime and HSIA impact rating. The share is each group's part of the ${sNum(Y.tickets.delta)} increase.`]));
  initGroups.forEach((g, k) => out.push(listSec(`s4-group-${k + 1}`, `4. ${g.title} · ${g.share}% of the rise`, g.items.map((it) => ({ title: it.name, body: `${it.status} · ${it.timeline} · ${it.prime}${it.impact ? ` · ${IMPACT_LABEL[it.impact]} impact` : ""}`, meta: { status: it.status, timeline: it.timeline, prime: it.prime, impact: it.impact ? IMPACT_LABEL[it.impact] : null, theme: it.theme } })), g.why)));
  out.push(listSec("s4-gaps", "4. Gaps the analysis exposes", [
    { title: `Nothing in the register targets post-order contact, although orders explain about ${O.after90.shareOfIncrease}% of the increase. A post-order check-in or a fix for avoidable orders would be the largest single lever.` },
    { title: `Nothing targets the offnet (Bell) East and SalesOne group, about ${ND.offnetSharePct}% of No Dataflow caller growth from under ${ND.offnetBasePct}% of customers.` },
    { title: `Gateway reboots (3+ a week, ${sNum(drivers[2].v)} tickets) have no HSIA initiative; the sequential reboot work exists only for TV set-top boxes.` },
    { title: "The NH20A v1.18.07 firmware (1.7× lift) and Boost Wi-Fi 7 (1.8×) need a device-team review." }]));
  out.push(listSec("s4-working", "4. Working", [
    { title: `Severely degraded fibre fell from ${fibre[0].toFixed(1)}% to ${fibre[2].toFixed(1)}% of repairs and GPON severely degraded lines fell ${aPct(O.gponAugSep[2].pct)} from August to September, in line with the GPON campaigns.` },
    { title: `ONT Not Ranged tickets fell ${aPct(pctChange(HSIA_REVIEW_ONT.a26, HSIA_REVIEW_ONT.a25), 0)} year over year and ${aPct(K.agentCat.find((c) => c.name === "Connectivity › ONT Not Ranged").pct)} month over month.` },
    { title: `The post-order ticket rate eased from ${O.rate30[0]}% to ${O.rate30[1]}%, so the order effect per order is not getting worse even as volume grows.` },
    { title: `A smaller share of tickets reaches a truck: ${((q.rv / q.tv) * 100).toFixed(1)} dispatches per 100 tickets against ${((qy.rv / qy.tv) * 100).toFixed(1)} in ${prevRange}.` }]));
  // 5
  out.push(sec("s5-stats", "5. The reactive bucket is line-side, and No Dataflow is the piece to shrink", "cards", [
    cardStatic(`Reactive tickets with telemetry, ${Y.period} ${Y.y1}`, B.tickets, "count", null, "Remedy High Speed, matched to a monitored line"), cardStatic("Line-side (Connectivity)", B.lineSidePct, "%", null, `about ${B.wifiPct}% is in-home Wi-Fi`),
    cardStatic("No Dataflow, the largest symptom", B.noDataflowPct, "% of reactive tickets", null, `${sPct(B.noDataflowGrowthPct, 0)} January to September`), cardStatic("Callers with no line fault in telemetry", B.noLineFaultPct, "%", null, "none of the six line-health signals at ticket time")
  ]));
  out.push(textSec("s5-intro", "5. Telemetry signals by call category", ["For each call category, the share of callers whose line showed each telemetry signal at ticket time. Darker cells are higher within the column. The last column is the share of callers whose line showed none of the six line-health faults."]));
  out.push(tableSec("s5-bucket", "5. Share of callers whose line showed each telemetry signal at ticket time", [col("category", "Call category"), col("callers", "Callers", "count"), col("gponSev", "GPON sev.", "%"), col("outage", "GPON outage", "%"), col("downtime", "Downtime", "%"), col("speed", "Speed test <50%", "%"), col("ontCap", "ONT capped", "%"), col("reboots", "Reboots 3+", "%"), col("wifi", "Poor Wi-Fi", "%"), col("planChg", "Plan change", "%"), col("tenure", "Early tenure", "%"), col("noFault", "No line fault", "%")], B.rows.map((r) => ({ category: r.cat, callers: r.n, gponSev: r.gponSev, outage: r.outage, downtime: r.downtime, speed: r.speed, ontCap: r.ontCap, reboots: r.reboots, wifi: r.wifi, planChg: r.planChg, tenure: r.tenure, noFault: r.noFault })), `Speed test validates the mapping: it peaks on Slow Speeds. Plan change and ONT capping drive Incompatible Equipment; downtime and GPON drive ONT Not Ranged and Historical Data. No Dataflow callers are ${nd.noFault}% fault-free in telemetry and ${nd.tenure}% are in early tenure, which is why proactive detection and the onboarding and order path matter more than any one network fix.`));
  out.push(tableSec("s5-agent-categories", `5. Our agent categories agree: ${shortMon(mons[2])} tickets by agent category (notes export)`, [col("category", "Agent category"), col("tickets", `${shortMon(mons[2])} tickets`, "count")], K.agentCat.slice(0, 8).map((c) => ({ category: c.name.replace(" › ", ": "), tickets: c.v[2] })), `No Dataflow was ${num(K.agentCat[0].v[0])} in ${shortMon(mons[0])} and ${num(K.agentCat[0].v[2])} in ${shortMon(mons[2])}, ${((K.agentCat[0].v[2] / K.total[2]) * 100).toFixed(0)}% of our HSIA tickets and ${sPct(pctChange(LOOKER.HSIA.topIssues[0].a26, LOOKER.HSIA.topIssues[0].a25), 0)} on ${shortMon(mons[2])} last year in Looker. Slow Speeds (${sPct(K.agentCat[2].pct)}) and Incompatible Equipment (${sPct(K.agentCat[9].pct)}) are the categories still rising month over month. This table is the bar chart's data.`));
  // 6
  out.push(sec("s6-stats", "6. No Dataflow callers: the same kinds of customers, just more of them", "cards", [
    cardStatic("No Dataflow callers, Jul to Sep (YoY %)", ND.pct, "%", null, `${big(ND.callers[0])} to ${big(ND.callers[1])} customer-days`), cardStatic("of the growth is customers with 1+ year tenure", ND.tenuredSharePct, "%", null, `${big(ND.tenure.oneYearPlus[0])} to ${big(ND.tenure.oneYearPlus[1])}; first 30 days ${big(ND.tenure.first30[0])} to ${big(ND.tenure.first30[1])}`),
    cardStatic("of the growth is the offnet (Bell) East group (approx.)", ND.offnetSharePct, "%", null, `under ${ND.offnetBasePct}% of customers; the group tripled in size`)
  ]));
  out.push(textSec("s6-intro", "6. Lift", ["Every No Dataflow caller from 1 July to 27 September in each year, compared with all internet customers. Lift is the share of callers with a trait divided by the share of the base with it: 1× means no more common among callers than among everyone."]));
  out.push(tableSec("s6-lifts", `6. Lift of selected traits among No Dataflow callers, ${Y.y0} and ${Y.y1}`, [col("trait", "Trait"), col("lift2025", `Lift ${Y.y0}`, "×"), col("lift2026", `Lift ${Y.y1}`, "×"), col("callers2025", `Callers ${Y.y0}`, "count"), col("callers2026", `Callers ${Y.y1}`, "count")], ND.lifts.map((l) => ({ trait: l.t, lift2025: l.lift[0], lift2026: l.lift[1], callers2025: l.n[0], callers2026: l.n[1] })), `Line faults and GPON problems run 5 to 10× in both years, 3+ reboots about 4×, the first 30 days of service about 8×, and recent deliveries or plan changes about 3×. No new telemetry signal appeared in ${Y.y1}; the growth is more customers in the same states. Not factors: ${ND.notFactors}. This table is the bar chart's data.`));
  out.push(textSec("s6-devices", "6. Two device findings to review", [`The Arcadyan NH20A gateway runs at 1.4× in both years, and in ${Y.y1} its main firmware build v1.18.07-build02 runs at 1.7× while v1.18.06-build02 runs at 0.7×. The new TELUS Boost Wi-Fi 7 extender runs at 1.8×. Traits overlap with new installs, so a check within one tenure group and region would separate them.`]));
  out.push(textSec("s6-offnet", "6. The offnet East group", [`Offnet (Bell network), PureFibre East, the 1.5GB XT plans and the SalesOne provisioning stack are the same customers. The group tripled and its No Dataflow callers rose ${num(ND.lifts[6].n[0])} to ${num(ND.lifts[6].n[1])}. SalesOne did not exist in ${Y.y0}. No initiative in the register targets this group.`]));
  // 7
  const noSync = K.divergence.perCat.find((r) => r.cat.endsWith("No Sync"));
  out.push(tableSec("s7-alignment", `7. How ${shortMon(mons[2])} field visits closed, by what the agent diagnosed`, [col("category", "Agent diagnosis"), col("aligned", "Aligned with the agent", "%"), col("noFault", "No fault found", "%"), col("reattributed", "Re-attributed elsewhere", "%")], align.map((r) => ({ category: r.label, aligned: r.aligned, noFault: r.noFault, reattributed: r.reattributed })), `Technicians confirm the line-side categories (ONT Not Ranged ${K.divergence.perCat[2].alignment.toFixed(0)}% aligned, No Sync ${noSync ? noSync.alignment.toFixed(0) : "—"}%) and not the Wi-Fi ones (${Math.round(Math.min(...wifiAlign))}% to ${Math.round(Math.max(...wifiAlign))}% aligned, most closing as no fault). That mirrors the telemetry: the in-home drivers are real but are the hardest to diagnose remotely, which is where the Wi-Fi certification and CloudCheck work earns its place. This table is the stacked chart's data.`));
  out.push(tableSec("s7-survey", `7. Why customers rated reliability fair or poor, ${svM[0]} and ${svM[2]} (share of detractors citing each)`, [col("driver", "Driver"), col(svM[0], svM[0], "%"), col(svM[2], svM[2], "%")], svDrivers.map((d) => ({ driver: d.name, [svM[0]]: d.pct[0], [svM[2]]: d.pct[2] })), `Frequent loss of connection is the top reason at ${sv.drivers[0].pct[2].toFixed(0)}% and grew ${sDec(sv.drivers[0].pct[2] - sv.drivers[0].pct[0], 1)} points over the summer, the customer's words for No Dataflow and outage-tagged tickets. Negative verbatims rose ${sDec(sv.polarity.negative[2] - sv.polarity.negative[0], 1)} points to ${sv.polarity.negative[2].toFixed(1)}%. The survey runs to ${sv.months[sv.months.length - 1]}, one month behind the operational data. This table is the bar chart's data.`));
  out.push(textSec("footer", "Sources, caveats and method", [
    `Sources: "TELUS Internet: why support tickets rose year over year" (support ticket analysis, ${Y.period} ${Y.y1} vs ${Y.y0}, all TELUS-branded internet excluding Koodo, data through ${Y.dataThrough}; internet_daily, Remedy, HSIC orders and tickets, CloudCheck and GPON telemetry); Churn Measurement 2026 workbook (KPIs, Looker ticket categories); TS Calls Offered by Product (calls); HSIA agent and technician notes analysis (${HSA.months[0]} to ${HSA.months[2]}); CF&R TELUS Internet survey (${sv.months[0]} to ${sv.months[2]}); Initiatives register.`,
    `Caveats carried from the analysis: ${Y.caveats.join(" ")}`,
    "Method notes: dashboard quarter totals sum the three months and rates are the simple average of the monthly rates per 100 subscribers; technician alignment is the share of field-visit closures whose domain matches the agent's category. Analysis figures are transcribed, not recomputed, and are refreshed when a new edition of the analysis is supplied."]));
  return out;
}

// ---- TV Review (mirrors TvBriefPage): STB No Boot › Stuck on Initializing, Aug – Oct 2026 ----
function tvReviewPage() {
  const R = TV_REVIEW, D = R.daily, L = R.looker, out = [];
  const sum = (arr) => arr.reduce((x, y) => x + (y || 0), 0);
  const num = (v, d = 0) => (v == null ? "—" : d ? v.toFixed(d) : Math.round(v).toLocaleString("en-CA"));
  const KEYS = ["aug", "sep", "oct"];
  const M = KEYS.map((k) => { const d = D[k]; return { key: k, label: d.label, days: d.days, tickets: sum(d.tickets), stuck: sum(d.stuck), all: sum(d.all), multi: sum(d.multi), one: sum(d.one) }; });
  const [A, S, O] = M;
  const perDay = (m, f) => round(m[f] / m.days, 1);
  const iAug = MONTHS.indexOf("Aug 2026"), iSep = MONTHS.indexOf("Sep 2026");
  const K = { tv: DATA.ticketVolume.TV, tr: DATA.ticketRate.TV, calls: CALLS_SPLIT.TV.offered, rv: DATA.repairVolume.TV, rr: DATA.repairRate.TV, ch: DATA.churnRate.TV, base: DATA.subBase.TV };
  const legacy = TV_PLATFORMS.find((p) => p.id === "legacy"), opus = TV_PLATFORMS.find((p) => p.id === "opus");
  const lSep = L.months.indexOf("Sep 2026"), lOct = L.months.indexOf("Oct 2026"), lAug = L.months.indexOf("Aug 2026"), lJul = L.months.indexOf("Jul 2026");
  const yr26 = L.months.map((m, i) => i).filter((i) => L.months[i].endsWith("2026"));
  const octNote = `Oct 1 – ${R.octDays}`;
  const f2 = (v) => v.toFixed(2), num10 = (v) => num(Math.round(v / 10) * 10);
  const nbS = LOOKER.TV.topCat.series, nbBase = sum(nbS.slice(12, 19)) / 7, nbOctExcess = nbS[21] - nbBase, stuckOctExcess = L.total[lOct] - L.baseline.total, nbJulVsJun = pctChange(nbS[18], nbS[17]);
  // weekly blocks (Monday to Sunday)
  const dayList = [];
  KEYS.forEach((k) => { const d = D[k]; const mon = { aug: 7, sep: 8, oct: 9 }[k]; for (let i = 0; i < d.days; i++) dayList.push({ date: new Date(Date.UTC(2026, mon, i + 1)), tickets: d.tickets[i], stuck: d.stuck[i], all: d.all[i], multi: d.multi[i], one: d.one[i] }); });
  const weeks = [];
  dayList.forEach((d) => { const dow = (d.date.getUTCDay() + 6) % 7; const start = new Date(d.date); start.setUTCDate(d.date.getUTCDate() - dow); let w = weeks.find((x) => x.start.getTime() === start.getTime()); if (!w) { w = { start, days: 0, tickets: 0, stuck: 0, all: 0, multi: 0, one: 0 }; weeks.push(w); } w.days += 1; w.tickets += d.tickets; w.stuck += d.stuck; w.all += d.all; w.multi += d.multi; w.one += d.one; });
  const iso = (dt) => dt.toISOString().slice(0, 10);
  const roll = (arr, n = 7) => arr.map((_, i) => (i < n - 1 ? null : round(sum(arr.slice(i - n + 1, i + 1)) / n, 1)));
  const rAll = roll(dayList.map((d) => d.all)), rOne = roll(dayList.map((d) => d.one)), rMulti = roll(dayList.map((d) => d.multi)), rStuck = roll(dayList.map((d) => d.stuck));
  const cujo = dayList.findIndex((d) => d.date.getUTCMonth() === 8 && d.date.getUTCDate() === 25);
  const beforeCujo = round(sum(dayList.slice(cujo - 14, cujo).map((d) => d.stuck)) / 14, 1), afterCujo = round(sum(dayList.slice(cujo, cujo + 14).map((d) => d.stuck)) / 14, 1);
  const allUpVsAug = round(pctChange(O.all / O.days, A.all / A.days), 1), oneUpVsAug = round(pctChange(O.one / O.days, A.one / A.days), 1);
  const stuckSepVsAug = round(pctChange(S.stuck, A.stuck), 1), stuckOctVsSep = round(pctChange(O.stuck / O.days, S.stuck / S.days), 1);
  const allShare = (m) => round((m.all / m.stuck) * 100, 1);
  const allVsBase = round(pctChange(L.all[lSep], L.baseline.all), 0), oneVsBase = round(pctChange(L.one[lSep], L.baseline.one), 0), totVsBase = round(pctChange(L.total[lSep], L.baseline.total), 0);
  const risePts = L.total[lSep] - L.baseline.total, riseAll = L.all[lSep] - L.baseline.all;
  const restOct = (R.stbNoBootTotal[2] - O.stuck) / O.days, restSep = (R.stbNoBootTotal[1] - S.stuck) / S.days;
  const mshare = (m, i) => round((m.v[i] / R.markersBase[i]) * 100, 1);
  const T3 = R.markers[0], SEQ = R.markers[5], DISP = R.markers[6], TECH = R.markers[7];
  const octWeeks = weeks.filter((w) => w.start.getUTCMonth() === 9 && w.days >= 5).map((w) => w.stuck / w.days);
  const card = (label, value, unit, month, note, prior) => ({ ...cardStatic(label, value, unit, month, note), ...(prior ? { prior } : {}) });
  // top
  out.push(sec("kpis", "August to October at a glance", "cards", [
    card(`Stuck on Initializing per day · ${octNote}`, perDay(O, "stuck"), "tickets per day", "Oct 2026", `Aug ${perDay(A, "stuck")} · Sep ${perDay(S, "stuck")} · ${sPct(stuckOctVsSep, 0)} vs Sep`, { aug: perDay(A, "stuck"), sep: perDay(S, "stuck") }),
    card(`All STBs Affected per day · ${octNote}`, perDay(O, "all"), "tickets per day", "Oct 2026", `Aug ${perDay(A, "all")} · Sep ${perDay(S, "all")} · ${sPct(allUpVsAug, 0)} vs Aug`, { aug: perDay(A, "all"), sep: perDay(S, "all") }),
    card(`One STB Affected per day · ${octNote}`, perDay(O, "one"), "tickets per day", "Oct 2026", `Aug ${perDay(A, "one")} · Sep ${perDay(S, "one")} · ${sPct(oneUpVsAug, 0)} vs Aug`, { aug: perDay(A, "one"), sep: perDay(S, "one") }),
    card("All STBs share of Stuck tickets · Oct", allShare(O), "%", "Oct 2026", `Aug ${allShare(A)}% · Sep ${allShare(S)}%`, { aug: allShare(A), sep: allShare(S) }),
    card("Stuck on Initializing share of TV tickets · Oct", round((O.stuck / O.tickets) * 100, 1), "%", "Oct 2026", `Aug ${round((A.stuck / A.tickets) * 100, 1)}% · Sep ${round((S.stuck / S.tickets) * 100, 1)}%`),
    card("TV ticket rate per 100 subs · Sep", K.tr[iSep], "per 100 subscribers", "Sep 2026", `Aug ${K.tr[iAug]} · ${sDec(K.tr[iSep] - K.tr[iAug])} per 100 · October not yet reported`, { aug: K.tr[iAug] })
  ], `Daily figures come from the TV agent ticket exports (Aug 1 to Oct ${R.octDays}); the dashboard's own KPIs run to ${LATEST}. Rates are per 100 subscribers.`));
  const mrow = (measure, aug, sep, oct, change, flagV, goodDown = true) => ({ measure, aug, sep, oct, change, flag: flagV == null ? null : Math.abs(flagV) < 3 ? "flat" : flagV > 0 ? "up" : "down" });
  out.push(tableSec("kpis-table", "Dashboard measures · August to October", [col("measure", "Dashboard measure"), col("aug", "Aug"), col("sep", "Sep"), col("oct", `Oct (to ${R.octDays}th)`), col("change", "Sep vs Aug"), col("flag", "Flag")], [
    mrow("TV tickets (Looker Assure)", K.tv[iAug], K.tv[iSep], null, sPct(pctChange(K.tv[iSep], K.tv[iAug])), pctChange(K.tv[iSep], K.tv[iAug])),
    mrow("TV tickets in the agent exports", A.tickets, S.tickets, O.tickets, sPct(pctChange(S.tickets, A.tickets)), pctChange(S.tickets, A.tickets)),
    mrow("Ticket rate per 100 subs", K.tr[iAug], K.tr[iSep], null, sDec(K.tr[iSep] - K.tr[iAug]), pctChange(K.tr[iSep], K.tr[iAug])),
    mrow("Calls offered", K.calls[iAug], K.calls[iSep], null, sPct(pctChange(K.calls[iSep], K.calls[iAug])), pctChange(K.calls[iSep], K.calls[iAug])),
    mrow("Repairs / dispatches", K.rv[iAug], K.rv[iSep], null, sPct(pctChange(K.rv[iSep], K.rv[iAug])), pctChange(K.rv[iSep], K.rv[iAug])),
    mrow("Repair rate per 100 subs", K.rr[iAug], K.rr[iSep], null, sDec(K.rr[iSep] - K.rr[iAug]), pctChange(K.rr[iSep], K.rr[iAug])),
    mrow("Churn rate per 100 subs", K.ch[iAug], K.ch[iSep], null, sDec(K.ch[iSep] - K.ch[iAug]), pctChange(K.ch[iSep], K.ch[iAug])),
    mrow("Optik TV Legacy tickets (Looker)", legacy.tickets[iAug], legacy.tickets[iSep], null, sPct(pctChange(legacy.tickets[iSep], legacy.tickets[iAug])), pctChange(legacy.tickets[iSep], legacy.tickets[iAug])),
    mrow("Optik TV Legacy ticket rate per 100 subs", legacy.ticketRate[iAug], legacy.ticketRate[iSep], null, sDec(legacy.ticketRate[iSep] - legacy.ticketRate[iAug]), pctChange(legacy.ticketRate[iSep], legacy.ticketRate[iAug])),
    mrow("TV Evolution tickets (Looker)", opus.tickets[iAug], opus.tickets[iSep], null, sPct(pctChange(opus.tickets[iSep], opus.tickets[iAug])), pctChange(opus.tickets[iSep], opus.tickets[iAug])),
    mrow("Stuck on Initializing (Looker, Legacy)", L.total[lAug], L.total[lSep], L.total[lOct], sPct(pctChange(L.total[lSep], L.total[lAug])), pctChange(L.total[lSep], L.total[lAug])),
    mrow("Stuck on Initializing (agent exports)", A.stuck, S.stuck, O.stuck, sPct(stuckSepVsAug), stuckSepVsAug)
  ], `October dashboard KPIs (ticket rate, calls, repairs, churn) arrive with the November scorecard; the Looker Stuck count for October is the full month while the agent export ends on 30 Oct, which is most of the gap between the two October counts.`));
  out.push(textSec("header", `TV · ${R.period} · STB No Boot › Stuck on Initializing: what happened in September, is October the same, and what is being done`, [
    `Stuck on Initializing jumped ${sPct(stuckSepVsAug, 0)} in September and has held there through October. The whole rise is households where every STB is stuck, which points at the gateway, not the box.`,
    `TV performance for August to October 2026 (agent exports to Oct ${R.octDays}), the Stuck on Initializing trend against its 2025 and Jan to Jul 2026 baselines with the All STBs Affected / One STB Affected split, the root-cause hypotheses as the STB No Boot interlocks left them, the first device-level test of the leading one, and the fixes in flight.`,
    `Reliability Strategy · Agent exports to ${R.asOf} · Looker to Oct 2026 (full month) · Dashboard KPIs to ${LATEST} · Interlocks 21, 22, 27 and 28 Oct 2026 · Side-load cohorts 2 Nov 2026`]));
  out.push(listSec("in-short", "In short", [
    { title: "September was a step change, and October is the new level, not a further climb.", body: `Stuck on Initializing went from ${num(A.stuck)} tickets in August to ${num(S.stuck)} in September (${sPct(stuckSepVsAug, 0)}); October is running at ${num(O.stuck / O.days)} a day against ${num(S.stuck / S.days)} in September (${sPct(stuckOctVsSep, 0)}); ${num(O.stuck)} tickets in the 30 days exported against ${num(L.total[lOct])} in Looker for the full month. Every October week sits between ${num(Math.min(...octWeeks))} and ${num(Math.max(...octWeeks))} a day.` },
    { title: "The rise is almost entirely All STBs Affected.", body: `In Looker, All STBs Affected ran at ${num(L.baseline.all)} a month from January to July, ${num(L.all[lAug])} in August and ${num(L.all[lSep])} in September (${sPct(allVsBase, 0)} on the baseline); One STB Affected moved from ${num(L.baseline.one)} to ${num(L.one[lSep])} (${sPct(oneVsBase, 0)}). Of the ${sNum(risePts)} September tickets above baseline, ${sNum(riseAll)} (${Math.round((riseAll / risePts) * 100)}%) are All STBs Affected. The agent exports agree: All STBs Affected is ${sPct(allUpVsAug, 0)} per day on August in October, One STB Affected ${sPct(oneUpVsAug, 0)}.` },
    { title: "Every box in the home failing at once is a gateway symptom.", body: `${mshare(T3, 1)}% of October Stuck tickets name the T3200M gateway and it is ${R.t3200ShareOfGatewayNamed[1]}% of the gateways named; the interlock data puts about 70% of affected customers on the T3200M. There is no correlation to STB model, number of STBs, or fibre versus copper, and repeat callers are not the driver: repeats are up in step but stay about ${Math.round(SLS.repNB[1])}% of affected devices.` },
    { title: "Leading hypothesis: the CloudCheck agent side-load upgrade (v2.5 to 3.418, 6 Jul to 16 Aug) on T3200M gateways, aggravated by long gateway uptime.", body: `Onset lags two to four weeks, ticketed gateways skew to no reboot in more than 30 days, and the fault clears with a gateway-then-STB reboot. Rolling the agent back was rejected on security grounds. Cujo being disabled on 25 September did not move the series (${beforeCujo} a day in the fortnight before, ${afterCujo} after).` },
    { title: "The first device-level test points the same way.", body: `Across ${SLS.n} side-load dates with more than 10,000 devices each (${num(SLS.devices)} devices), the share of devices with a No Boot ticket rose from ${f2(SLS.anyNB[0])}% to ${f2(SLS.anyNB[1])}% after the side-load and with a Valid IP ticket from ${f2(SLS.anyVIP[0])}% to ${f2(SLS.anyVIP[1])}%, in every cohort and over windows of about ${Math.round(SLS.postDays)} to ${Math.round(SLS.preDays)} days either side. It is a before and after cut with no control group and no All STBs / One STB split, so it supports the hypothesis without yet proving the mechanism.` },
    { title: "The fixes have not reached customers yet.", body: "The Sequential Reboot campaign (In flight, Nov 2026) is the only initiative aimed at the mechanism and its pilot cohort was agreed on 22 October; the InSight TV Hardware Check fix (Launched, Oct 2026) improves diagnosis; the agent release delta and gateway-marker analysis are due the week of 2 November. The full October month landed flat on September in Looker (5,205 tickets against 5,236)." },
    { title: "Wider TV performance moved with it.", body: `TV tickets rose ${sPct(pctChange(K.tv[iSep], K.tv[iAug]), 0)} and the ticket rate ${sDec(K.tr[iSep] - K.tr[iAug])} per 100 subscribers from August to September; Optik TV Legacy tickets rose ${sPct(pctChange(legacy.tickets[iSep], legacy.tickets[iAug]), 0)} on a base that shrank ${Math.abs(pctChange(legacy.base[iSep], legacy.base[iAug])).toFixed(1)}%. The rest of STB No Boot is down ${Math.abs(pctChange(restOct, restSep)).toFixed(0)}% per day in October on September, so the elevated plateau is now this one symptom.` }
  ]));
  // 1
  out.push(sec("s1-stats", "1. TV performance, August to October", "cards", [
    card("TV tickets · Sep", K.tv[iSep], "count", "Sep 2026", `${num(K.tv[iAug])} in Aug · ${sPct(pctChange(K.tv[iSep], K.tv[iAug]))}`, { aug: K.tv[iAug] }),
    card("Ticket rate per 100 subs · Sep", K.tr[iSep], "per 100 subscribers", "Sep 2026", `${K.tr[iAug]} in Aug · ${sDec(K.tr[iSep] - K.tr[iAug])}`, { aug: K.tr[iAug] }),
    card("Calls offered · Sep", K.calls[iSep], "count", "Sep 2026", `${num(K.calls[iAug])} in Aug · ${sPct(pctChange(K.calls[iSep], K.calls[iAug]))}`, { aug: K.calls[iAug] }),
    card("Repair rate per 100 subs · Sep", K.rr[iSep], "per 100 subscribers", "Sep 2026", `${K.rr[iAug]} in Aug · ${sDec(K.rr[iSep] - K.rr[iAug])}`, { aug: K.rr[iAug] }),
    card("Churn rate per 100 subs · Sep", K.ch[iSep], "per 100 subscribers", "Sep 2026", `${K.ch[iAug]} in Aug · ${sDec(K.ch[iSep] - K.ch[iAug])}`, { aug: K.ch[iAug] }),
    card("Optik TV Legacy base · Sep", legacy.base[iSep], "count", "Sep 2026", `${num(legacy.base[iAug])} in Aug · ${sPct(pctChange(legacy.base[iSep], legacy.base[iAug]))}`, { aug: legacy.base[iAug] })
  ]));
  out.push(textSec("s1-prose", "1. How the quarter read", [
    `September is the seasonal peak for TV and 2026 followed the pattern, but harder: tickets rose ${sPct(pctChange(K.tv[iSep], K.tv[iAug]), 0)} on August against ${sPct(pctChange(K.tv[iSep - 12], K.tv[iAug - 12]), 0)} over the same two months of 2025, and the ticket rate reached ${K.tr[iSep]} per 100 subscribers. STB No Boot is the largest TV category and added ${sNum(TVA.tickets.agentCat[0].v[2] - TVA.tickets.agentCat[0].v[1])} tickets in September; Stuck on Initializing alone added ${sNum(S.stuck - A.stuck)}, about ${Math.round(((S.stuck - A.stuck) / (S.tickets - A.tickets)) * 100)}% of the whole TV increase in the agent exports. Repairs and churn did not follow: the repair rate stayed at ${K.rr[iSep]} and churn at ${K.ch[iSep]} per 100, because the fault is cleared by a reboot rather than a truck or a swap.`,
    `October in the agent exports is ${num(O.tickets / O.days)} TV tickets a day against ${num(S.tickets / S.days)} in September, so total TV demand eased about ${Math.abs(pctChange(O.tickets / O.days, S.tickets / S.days)).toFixed(0)}% and Stuck on Initializing ${sPct(stuckOctVsSep, 0)}: the category is holding at its September level rather than climbing further. Video freezing and pixelization are the October risers; Digital Box No Boot, Reboot Loop and remote programming are down.`]));
  // 2
  out.push(sec("s2-stats", "2. Stuck on Initializing against its baseline", "cards", [
    card("2025 monthly average", L.baseline2025.total, "tickets per month", null, `All STBs ${num(L.baseline2025.all)} · One STB ${num(L.baseline2025.one)}`),
    card(L.baselineLabel, L.baseline.total, "tickets per month", null, `All STBs ${num(L.baseline.all)} · One STB ${num(L.baseline.one)}`),
    card("September 2026", L.total[lSep], "tickets", "Sep 2026", `${sPct(totVsBase, 0)} on the Jan – Jul average · ${sPct(pctChange(L.total[lSep], L.total[lSep - 12]), 0)} YoY`),
    card("October (Looker, full month)", L.total[lOct], "tickets", "Oct 2026", `${sPct(pctChange(L.total[lOct], L.total[lSep]), 1)} vs Sep · All STBs ${num(L.all[lOct])} · One STB ${num(L.one[lOct])}`)
  ]));
  out.push(sec("s2-history", "2. Optik TV Legacy › STB No Boot › Stuck on Initializing by Category 3, monthly, Jan 2025 to Oct 2026", "series", { months: L.months, series: { one: { label: "One STB Affected", unit: "count", values: L.one }, multi: { label: "Multiple STBs Affected", unit: "count", values: L.multi }, all: { label: "All STBs Affected", unit: "count", values: L.all }, total: { label: "Total", unit: "count", values: L.total } } },
    `Through 2025 and the first seven months of 2026 the category drifted down with the Legacy base (One STB Affected fell from about ${num(L.one[0])} to ${num(L.one[lJul])} a month) while All STBs Affected held near ${num(L.baseline.all)}. From August All STBs Affected broke out: ${num(L.all[lJul])} in July, ${num(L.all[lAug])} in August, ${num(L.all[lSep])} in September and ${num(L.all[lOct])} in October. One STB Affected rose with the season and is back near its baseline in October.`));
  out.push(tableSec("s2-table", "2. Stuck on Initializing by Category 3, 2026 by month", [col("category", "Category 3"), ...yr26.map((i) => col(L.months[i].slice(0, 3), L.months[i].slice(0, 3), "count"))],
    [["All STBs Affected", L.all], ["Multiple STBs Affected", L.multi], ["One STB Affected", L.one], ["Total", L.total]].map(([category, arr]) => { const r = { category }; yr26.forEach((i) => { r[L.months[i].slice(0, 3)] = arr[i]; }); return r; })
      .concat([(() => { const r = { category: "All STBs share (%)" }; yr26.forEach((i) => { r[L.months[i].slice(0, 3)] = round((L.all[i] / L.total[i]) * 100, 0); }); return r; })()]),
    `${L.source}`));
  // 3
  out.push(sec("s3-stats", "3. Day by day: the rise is All STBs Affected, and October has plateaued", "cards", [
    card("All STBs Affected per day · Oct", perDay(O, "all"), "tickets per day", "Oct 2026", `Aug ${perDay(A, "all")} · Sep ${perDay(S, "all")} · ${sPct(allUpVsAug, 0)} October on August`, { aug: perDay(A, "all"), sep: perDay(S, "all") }),
    card("One STB Affected per day · Oct", perDay(O, "one"), "tickets per day", "Oct 2026", `Aug ${perDay(A, "one")} · Sep ${perDay(S, "one")} · ${sPct(oneUpVsAug, 0)} October on August`, { aug: perDay(A, "one"), sep: perDay(S, "one") }),
    card("Multiple STBs Affected per day · Oct", perDay(O, "multi"), "tickets per day", "Oct 2026", `Aug ${perDay(A, "multi")} · Sep ${perDay(S, "multi")} · ${sPct(pctChange(O.multi / O.days, A.multi / A.days), 0)} October on August`, { aug: perDay(A, "multi"), sep: perDay(S, "multi") }),
    card("Stuck per day, 14 days after Cujo was disabled (25 Sep)", afterCujo, "tickets per day", null, `${beforeCujo} a day in the 14 days before · no step change either way`, { before: beforeCujo })
  ]));
  out.push(tableSec("s3-daily", `3. Stuck on Initializing tickets per day by Category 3, Aug 1 to Oct ${R.octDays} 2026`, [col("date", "Date"), col("tickets", "TV tickets", "count"), col("stuck", "Stuck on Initializing", "count"), col("all", "All STBs Affected", "count"), col("multi", "Multiple STBs Affected", "count"), col("one", "One STB Affected", "count"), col("stuck7", "Stuck, 7-day average", "count"), col("all7", "All STBs, 7-day average", "count"), col("multi7", "Multiple STBs, 7-day average", "count"), col("one7", "One STB, 7-day average", "count")],
    dayList.map((d, i) => ({ date: iso(d.date), tickets: d.tickets, stuck: d.stuck, all: d.all, multi: d.multi, one: d.one, stuck7: rStuck[i], all7: rAll[i], multi7: rMulti[i], one7: rOne[i] })),
    `All STBs Affected climbed through August, reached its September level in the second week of September and has stayed there since; One STB Affected moved far less and is seasonal. The August climb starts about three weeks after the CloudCheck agent rollout began on 6 July and runs through the rollout's end on 16 August. The Jan – Jul 2026 baseline for All STBs Affected is about ${Math.round(L.baseline.all / 30.4)} a day.`));
  out.push(tableSec("s3-weekly", "3. Stuck on Initializing by week (Monday to Sunday)", [col("weekStart", "Week starting"), col("days", "Days in the data", "count"), col("stuckPerDay", "Stuck per day", "count"), col("allPerDay", "All STBs per day", "count"), col("onePerDay", "One STB per day", "count"), col("allShare", "All STBs share", "%")],
    weeks.map((w) => ({ weekStart: iso(w.start), days: w.days, stuckPerDay: round(w.stuck / w.days, 1), allPerDay: round(w.all / w.days, 1), onePerDay: round(w.one / w.days, 1), allShare: round((w.all / w.stuck) * 100, 0) })), "Partial weeks at the start of August and the end of October carry their day count."));
  out.push(tableSec("s3-share", "3. Share of Stuck on Initializing tickets by Category 3", [col("month", "Month"), col("all", "All STBs Affected", "%"), col("multi", "Multiple STBs Affected", "%"), col("one", "One STB Affected", "%")],
    M.map((m) => ({ month: m.key === "oct" ? `${m.label} (to ${R.octDays}th)` : m.label, all: allShare(m), multi: round((m.multi / m.stuck) * 100, 1), one: round((m.one / m.stuck) * 100, 1) })),
    `All STBs Affected was ${allShare(A).toFixed(0)}% of Stuck tickets in August and ${allShare(O).toFixed(0)}% in October. A single box failing to initialise is usually that box; every box failing at once is the gateway or the middleware session behind it.`));
  // 4
  out.push(tableSec("s4-subcats", `4. STB No Boot sub-categories, tickets per day · Aug, Sep, Oct (to ${R.octDays}th)`, [col("name", "Sub-category"), col("augPerDay", "Aug per day", "count"), col("sepPerDay", "Sep per day", "count"), col("octPerDay", "Oct per day", "count"), col("aug", "Aug", "count"), col("sep", "Sep", "count"), col("oct", `Oct (to ${R.octDays}th)`, "count")],
    R.stbNoBoot.map((r) => ({ name: r.name, augPerDay: round(r.v[0] / A.days, 1), sepPerDay: round(r.v[1] / S.days, 1), octPerDay: round(r.v[2] / O.days, 1), aug: r.v[0], sep: r.v[1], oct: r.v[2] })),
    `STB No Boot in total: ${num(R.stbNoBootTotal[0] / A.days)}, ${num(R.stbNoBootTotal[1] / S.days)} and ${num(R.stbNoBootTotal[2] / O.days)} tickets a day. Stuck on Initializing and Red X are the only sub-categories more than 10% above their August run rate; the other boot symptoms are back within a few percent of August and below their September peak, so the category's plateau is one symptom. Stuck on Initializing is ${Math.round((O.stuck / R.stbNoBootTotal[2]) * 100)}% of the category in October against ${Math.round((A.stuck / R.stbNoBootTotal[0]) * 100)}% in August.`));
  out.push(tableSec("s4-markers", "4. Markers in the Stuck on Initializing ticket notes, Sep and Oct", [col("name", "Marker"), col("sep", "Sep tickets", "count"), col("sepShare", "Sep share", "%"), col("oct", `Oct tickets (to ${R.octDays}th)`, "count"), col("octShare", "Oct share", "%")],
    R.markers.map((m) => ({ name: m.name, sep: m.v[0], sepShare: mshare(m, 0), oct: m.v[1], octShare: mshare(m, 1) })),
    `The profile of a Stuck ticket did not change between September and October: the T3200M is named in ${mshare(T3, 0)}% then ${mshare(T3, 1)}% of tickets and is ${R.t3200ShareOfGatewayNamed[0]}% then ${R.t3200ShareOfGatewayNamed[1]}% of the gateways named. A sequential reboot is recorded in ${mshare(SEQ, 0)}% then ${mshare(SEQ, 1)}%, a dispatch in ${mshare(DISP, 0)}% then ${mshare(DISP, 1)}%, and a technician determination in ${mshare(TECH, 0)}% then ${mshare(TECH, 1)}%. The fix is still an agent-led reboot in the great majority of cases. Written agent comments cover ${Math.round((R.commentCoverage.oct[0] / R.commentCoverage.oct[1]) * 100)}% of October tickets.`));
  // 5
  const STATUS_LABEL = { leading: "Leading hypothesis", contributing: "Contributing factor", open: "Open question", "ruled out": "Ruled out" };
  out.push(listSec("s5-causes", "5. Possible root causes", R.causes.map((c) => ({ title: `${c.name} · ${STATUS_LABEL[c.status]}`, body: c.evidence + (c.next && c.next !== "None." ? ` Next: ${c.next}` : ""), meta: { status: c.status, statusLabel: STATUS_LABEL[c.status], next: c.next } })),
    "As the STB No Boot interlocks left them on 28 October. The working picture: a change on the T3200M gateway in July and August made gateways with long uptime lose the middleware session for every attached Mediaroom STB, and it clears when the gateway is rebooted before the boxes."));
  // 5b. side-load cohorts
  const sl = SLS;
  out.push(textSec("s5-sideload-intro", "5. First device-level test of the leading hypothesis", [
    `Chris Tanner compared the same devices before and after their own side-load date for the ${sl.n} deployment dates with more than 10,000 devices (${num(sl.devices)} devices: 11 and 12 May, then 15 July to 11 August), measuring the share of devices with a No Boot ticket and with a Valid IP ticket in each window. The windows are close to the same length (about ${Math.round(sl.preDays)} days before and ${Math.round(sl.postDays)} after, with the post window the shorter one in ${sl.postNotLonger} of ${sl.n} cohorts), so the shares are comparable and, if anything, understate the rise.`]));
  out.push(sec("s5-sideload-stats", "5. Side-load cohorts: devices with a ticket, before and after", "cards", [
    card("Devices with a No Boot ticket", round(sl.anyNB[1], 2), "% of devices", "after the side-load", `${f2(sl.anyNB[0])}% before · ${sPct(sl.upAnyNB, 0)} · one ticket ${f2(sl.m.oneNB[0])}% to ${f2(sl.m.oneNB[1])}%`, { before: round(sl.anyNB[0], 2) }),
    card("Devices with a Valid IP ticket", round(sl.anyVIP[1], 2), "% of devices", "after the side-load", `${f2(sl.anyVIP[0])}% before · ${sPct(sl.upAnyVIP, 0)} · one ticket ${f2(sl.m.oneVIP[0])}% to ${f2(sl.m.oneVIP[1])}%`, { before: round(sl.anyVIP[0], 2) }),
    card("Devices with two or more No Boot tickets", round(sl.m.twoNB[1], 2), "% of devices", "after the side-load", `${f2(sl.m.twoNB[0])}% before · ${sPct(sl.upTwoNB, 0)} · ${Math.round(sl.repNB[1])}% of affected devices (${Math.round(sl.repNB[0])}% before)`, { before: round(sl.m.twoNB[0], 2) }),
    card("Cohort and measure pairs worse after", sl.worse, "count", null, `of ${sl.pairs}: all ${sl.n} cohorts on all four measures`),
    card("More devices a month with a No Boot ticket", Math.round(sl.extra.nb / 10) * 10, "devices per month", null, `these ${sl.n} cohorts only · Looker Stuck on Initializing ${sNum(stuckOctExcess)} on its baseline in October`),
    card("More devices a month with a Valid IP ticket", Math.round(sl.extra.vip / 10) * 10, "devices per month", null, "same cohorts · not in the Stuck on Initializing count")
  ]));
  const slCols = (a, b) => [col("date", "Side-load date"), col("devices", "Devices", "count"), col("preDays", "Days before", "count"), col("postDays", "Days after", "count"), col(a + "Before", "One ticket, before", "%"), col(a + "After", "One ticket, after", "%"), col(a + "Change", "One ticket, change", "%"), col(b + "Before", "Two or more, before", "%"), col(b + "After", "Two or more, after", "%")];
  const slRows = (a, b, ka, kb) => sl.rows.map((r) => ({ date: iso(new Date(r.date + "T00:00:00Z")), devices: r.devices, preDays: r.preDays, postDays: r.postDays, [a + "Before"]: r[ka][0], [a + "After"]: r[ka][1], [a + "Change"]: r.up[ka] == null ? null : round(r.up[ka], 0), [b + "Before"]: r[kb][0], [b + "After"]: r[kb][1] }));
  out.push(tableSec("s5-sideload-nb", "5. No Boot by side-load date, % of devices in the window", slCols("one", "two"), slRows("one", "two", "oneNB", "twoNB"),
    `Every cohort is up, by ${sPct(sl.upMin, 0)} to ${sPct(sl.upMax, 0)} on one ticket. One ticket means exactly one ticket in the window and two or more means repeats, read as separate groups. Weighted by devices: one ticket ${f2(sl.m.oneNB[0])}% to ${f2(sl.m.oneNB[1])}%, two or more ${f2(sl.m.twoNB[0])}% to ${f2(sl.m.twoNB[1])}%.`));
  out.push(tableSec("s5-sideload-vip", "5. Valid IP by side-load date, % of devices in the window", slCols("one", "two"), slRows("one", "two", "oneVIP", "twoVIP"),
    `Valid IP tickets rise ${sPct(sl.upOneVIP, 0)} on one ticket per device, a bigger relative move than No Boot, in every cohort. The source rounds to two decimals, so the two-or-more figures (${f2(sl.twoVIPRange[0])}% to ${f2(sl.twoVIPRange[1])}%) are only indicative.`));
  out.push(listSec("s5-sideload-adds", "5. What the side-load cohorts add", [
    { title: "It moves the leading hypothesis from timing to devices.", body: `The case so far rested on the rollout dates and the gateway model. Here the same devices are compared with themselves, and all ${sl.pairs} cohort and measure pairs worsened after the side-load.` },
    { title: "The effect follows each device's own side-load date, not the calendar.", body: `The two May cohorts (${num(sl.may.devices)} devices) closed their post window in early August, when Looker STB No Boot tickets had moved only ${sPct(nbJulVsJun, 0)} from June to July, and still rose ${sPct(sl.may.upOneNB, 0)} on one-ticket No Boot, against ${sPct(sl.julAug.upOneNB, 0)} for the July and August cohorts. A fleet-wide or seasonal change starting in August cannot do that.` },
    { title: "It ties the Valid IP rise to the same event.", body: `One-ticket Valid IP went from ${f2(sl.m.oneVIP[0])}% to ${f2(sl.m.oneVIP[1])}% of devices, about ${num10(sl.extra.vip)} more devices a month across these cohorts alone. That is the first direct evidence that the miscategorised internet tickets belong to the same event, and they are not in the Stuck on Initializing count.` },
    { title: "It is big enough to account for the rise.", body: `About ${num10(sl.extra.nb)} more devices a month with a No Boot ticket from these cohorts alone, against ${sNum(nbOctExcess)} STB No Boot tickets a month in Looker over its January to July average in October (${sNum(stuckOctExcess)} for Stuck on Initializing alone). Smaller deployment dates are not in the file.` },
    { title: "Repeats rose in step but are not the driver.", body: `Devices with two or more No Boot tickets went from ${f2(sl.m.twoNB[0])}% to ${f2(sl.m.twoNB[1])}%, about ${Math.round(sl.repNB[0])}% of affected devices before and ${Math.round(sl.repNB[1])}% after, and ${Math.round(sl.repAddedNB)}% of the devices added.` }]));
  out.push(listSec("s5-sideload-open", "5. What the side-load cohorts do not settle", [
    { title: "No control group.", body: "The after figures include anything that changed for every device between August and October. The staggered dates allow a cleaner test: side-loaded devices against not-yet-side-loaded devices on the same calendar days." },
    { title: "No time profile.", body: `Windows of about ${Math.round(sl.postDays)} to ${Math.round(sl.preDays)} days cannot show whether the rise starts straight after the side-load or builds over two to four weeks, as the uptime hypothesis predicts. A weekly days-since-side-load curve would separate the two.` },
    { title: "No sub-category, All STBs / One STB split or gateway uptime.", body: "The cut cannot show that the extra tickets are Stuck on Initializing and All STBs Affected, or that they sit on long-uptime gateways, which is what would tie it to the mechanism." },
    { title: "May.", body: "The 11 and 12 May cohorts sit outside the 6 July to 16 August rollout window in the interlock notes. What was deployed on those dates, and whether it was the same agent, needs confirming." }]));
  // 6
  out.push(textSec("s6-intro", "6. What is being done", ["Register initiatives with live status, then the commitments from the October interlocks. The Sequential Reboot campaign is the only item aimed at the mechanism itself; the others improve diagnosis or confirm the cause. Only the diagnosis fix has launched and nothing aimed at the mechanism has reached customers yet, so the October full-month figure should be read as the pre-fix baseline."]));
  const inits = INITIATIVES.filter((it) => it.p === "TV" && R.actions.some((a) => a.kind === "initiative" && a.name === it.name));
  out.push(listSec("s6-initiatives", "6. Initiatives in the register", inits.map((it) => { const a = R.actions.find((x) => x.name === it.name); return { title: it.name, body: `${it.status} · ${it.timeline} · ${it.prime}. ${a ? a.detail : it.desc}`, meta: { status: it.status, timeline: it.timeline, prime: it.prime, theme: it.theme, pillar: it.pillar } }; })));
  out.push(tableSec("s6-actions", "6. Interlock commitments", [col("action", "Commitment"), col("owner", "Owner"), col("due", "Due"), col("status", "Status"), col("detail", "Detail")], R.actions.filter((a) => a.kind === "action").map((a) => ({ action: a.name, owner: a.owner, due: a.when, status: a.status, detail: a.detail }))));
  out.push(listSec("s6-gaps", "6. Gaps", [
    { title: "No customer-facing fix is live. The reboot pilot has a cohort but no start date, and the campaign excludes mixed OPUS and SHS homes, so part of the base stays uncovered." },
    { title: `About ${Math.round(((R.markersBase[1] - DISP.v[1]) / R.markersBase[1]) * 100)}% of Stuck tickets close without a dispatch, mostly on an agent-led reboot, so the same gateways will fault again until the uptime driver is addressed proactively.` },
    { title: `Miscategorised internet tickets (HS Valid IP, No Dataflow on Mediaroom homes) are not yet counted in the impact or the campaign measurement; the side-load cohorts alone show about ${num10(sl.extra.vip)} extra devices a month with a Valid IP ticket.` }]));
  out.push(listSec("s6-working", "6. Working", [
    { title: `The rise has stopped: October is ${sPct(stuckOctVsSep, 0)} per day on September, and the All STBs Affected weekly run rate has been flat since mid-September.` },
    { title: `The agent-led gateway-then-STB reboot clears the fault, so repairs and swaps have not followed tickets: the TV repair rate is ${K.rr[iSep]} per 100 and STB replacements are flat.` },
    { title: "The cause has been narrowed to one gateway model and one change window, with the first device-level test supporting it and the gateway-marker analysis due the week of 2 November." }]));
  out.push(textSec("footer", "Sources, caveats and method", [
    `Sources: TV agent ticket exports, Aug 1 to Oct ${R.octDays} 2026 (Category 1 to 3, agent notes and resolution text; counts per day, no customer data retained); Churn Measurement 2026 workbook (Reliability/Deact KPIs; TV Looker Ticket Categories, Look 2154, Optik TV (Legacy) › STB No Boot › Stuck on Initializing by Category 3, Jan 2025 to Oct 2026); TS Calls Offered by Product; TV Customer Base Breakdown (platform base); STB No Boot interlock notes of 21, 22, 27 and 28 Oct 2026; Sideload Pre/Post Dashboard (Chris Tanner, 2 Nov 2026; aggregates by deployment date, no customer data); Initiatives register.`,
    `Method notes: per-day figures divide month totals by days in the month (October by ${R.octDays}); the 7-day averages are trailing; weeks run Monday to Sunday and partial weeks are shown with their day count. Baselines are simple monthly averages of the Looker series (2025, and January to July 2026). Note markers are regular-expression matches over the agent notes and resolution text of Stuck on Initializing tickets with the same patterns in both months; they count tickets that mention a thing, not confirmed causes. Side-load cohorts: the deployment dates with more than 10,000 devices from the Sideload Pre/Post Dashboard, each device compared over the days before and after its own side-load date (84 to 87 days before, 73 to 85 after); one ticket means exactly one ticket in the window and two or more means repeats, read as separate groups as the source adds them; weights are device counts. The cut is by ticket group, with no control group. Interlock content is transcribed from the meeting notes and will be refreshed as the analyses land.`]));
  return out;
}

// ---- TV October Review (mirrors TvOctReviewPage): what drove the rise in TV video tickets in October ----
function tvOctReviewPage() {
  const R = OCT_REVIEW, out = [];
  const sum = (arr) => arr.reduce((x, y) => x + (y || 0), 0);
  const iSep = MONTHS.indexOf("Sep 2026"), iOct = MONTHS.indexOf("Oct 2026");
  const legacy = TV_PLATFORMS.find((p) => p.id === "legacy"), opus = TV_PLATFORMS.find((p) => p.id === "opus");
  const stSep = sum(R.stutter.sep), stOct = sum(R.stutter.oct), O = R.outage;
  const excess = (O.peak - O.normal) + (O.next - O.normal);
  const share = (rows) => rows.map(([name, sep, oct]) => ({ name, sep, oct, change: `${oct - sep >= 0 ? "+" : "−"}${Math.abs(oct - sep)} pts` }));
  const shareCols = (first) => [col("name", first), col("sep", "Sep", "%"), col("oct", "Oct", "%"), col("change", "Change")];
  const moveRows = (rows) => rows.map(([name, sep, oct]) => ({ name, sep, oct, change: oct - sep, changePct: round(pctChange(oct, sep), 1) }));
  const moveCols = (first) => [col(first === "x" ? "name" : "name", first), col("sep", "Sep", "count"), col("oct", "Oct", "count"), col("change", "Change", "count"), col("changePct", "Change %", "%")];
  const callsOff = CALLS_SPLIT.TV.offered, callsAns = CALLS_SPLIT.TV.answered, tk = DATA.ticketVolume.TV, tr = DATA.ticketRate.TV, rv = DATA.repairVolume.TV, rr = DATA.repairRate.TV, ch = DATA.churnRate.TV, bs = DATA.subBase.TV;
  const iY = iOct - 12;
  const platRepSep = legacy.repairs[iSep] + opus.repairs[iSep], platRepOct = legacy.repairs[iOct] + opus.repairs[iOct];
  out.push(textSec("short", "In short", [
    `Demand rose a little, cost to serve rose more. Tickets ${fmtNum(tk[iOct])} (${sPct(pctChange(tk[iOct], tk[iSep]))}, ${sPct(pctChange(tk[iOct], tk[iY]))} on Oct 2025), calls offered ${fmtNum(callsOff[iOct])} (${sPct(pctChange(callsOff[iOct], callsOff[iSep]))}, ${sPct(pctChange(callsOff[iOct], callsOff[iY]))} on Oct 2025), dispatches ${fmtNum(rv[iOct])} (${sPct(pctChange(rv[iOct], rv[iSep]))}, partly a source difference). Churn ${ch[iOct]} per 100 (${sDec(ch[iOct] - ch[iSep])}); base ${sNum(bs[iOct] - bs[iSep])}.`,
    `Mediaroom is the upside: Optik TV Legacy tickets ${sNum(legacy.tickets[iOct] - legacy.tickets[iSep])} (${sPct(pctChange(legacy.tickets[iOct], legacy.tickets[iSep]))}), rate ${legacy.ticketRate[iSep]} to ${legacy.ticketRate[iOct]} per 100, on a base that shrank ${fmtNum(legacy.base[iSep] - legacy.base[iOct])}.`,
    `OPUS is the downside, which is good news: TV Evolution tickets ${sNum(opus.tickets[iOct] - opus.tickets[iSep])} (${sPct(pctChange(opus.tickets[iOct], opus.tickets[iSep]))}), rate ${opus.ticketRate[iSep]} to ${opus.ticketRate[iOct]} per 100, base +${fmtNum(opus.base[iOct] - opus.base[iSep])}. Against Oct 2025 OPUS tickets are ${sPct(pctChange(opus.tickets[iOct], opus.tickets[iY]), 0)} and Legacy ${sPct(pctChange(legacy.tickets[iOct], legacy.tickets[iY]), 0)}.`,
    `Video quality is what moved Mediaroom: Video Issues ${sNum(R.categories[0][2] - R.categories[0][1])}; stuttering ${sNum(R.movers[0][2] - R.movers[0][1])} and pixelization ${sNum(R.movers[2][2] - R.movers[2][1])}, mostly on Mediaroom boxes. One ${O.area} outage on ${O.day} October explains about a fifth (stuttering tickets ${O.peak} that day against about ${O.normal}, roughly ${excess} extra; ${O.citing} and ${O.citingNext} tickets name it); the rest is a higher everyday level (${Math.round(stOct / 30)} a day against ${Math.round(stSep / 30)}).`,
    `STB No Boot eased: ${fmtNum(R.categories[3][1])} to ${fmtNum(R.categories[3][2])} (${sPct(pctChange(R.categories[3][2], R.categories[3][1]))}); Stuck on Initializing held at ${fmtNum(R.movers[5][2])} against ${fmtNum(R.movers[5][1])}.`,
    `Missing Channels ${sNum(R.movers[1][2] - R.movers[1][1])} is a provisioning problem: about ${R.missing.causes[0][2]}% of tickets with a stated cause cite middleware or subscription sync; the fix is a sync or a Tier 2 provisioning escalation.`
  ]));
  const kcol = [col("measure", "Measure"), col("sep", "Sep 2026"), col("oct", "Oct 2026"), col("change", "Change"), col("yoy", "Oct 2025"), col("vsYoy", "vs Oct 2025")];
  const krow = (measure, ser, kind, fmt = (v) => (v == null ? null : Math.round(v * 100) / 100)) => ({ measure, sep: fmt(ser[iSep]), oct: fmt(ser[iOct]), change: kind === "n" ? sPct(pctChange(ser[iOct], ser[iSep])) : sDec(ser[iOct] - ser[iSep]), yoy: fmt(ser[iY]), vsYoy: kind === "n" ? sPct(pctChange(ser[iOct], ser[iY])) : sDec(ser[iOct] - ser[iY]) });
  out.push(tableSec("tv-whole", "TV as a whole: calls, tickets, dispatches, churn", kcol, [
    krow("Calls offered", callsOff, "n", Math.round), krow("Calls answered", callsAns, "n", Math.round),
    krow("Answer rate (%)", callsAns.map((v, i) => (callsOff[i] ? (v / callsOff[i]) * 100 : null)), "r"), krow("Calls offered per 100 subs", callsOff.map((v, i) => (v / bs[i]) * 100), "r"),
    krow("Tickets", tk, "n", Math.round), krow("Ticket rate per 100 subs", tr, "r"), krow("Repairs / dispatches", rv, "n", Math.round), krow("Repair rate per 100 subs", rr, "r"),
    krow("Churn rate per 100 subs", ch, "r"), krow("Subscriber base", bs, "n", Math.round)
  ], `The KPI tab shows dispatches ${fmtNum(rv[iSep])} to ${fmtNum(rv[iOct])}, but the platform source gives ${fmtNum(platRepSep)} to ${fmtNum(platRepOct)} (${sPct(pctChange(platRepOct, platRepSep))}); October matches the platform total, September does not, so part of the apparent rise is a source difference.`));
  const prow = (measure, key, f = (v) => v) => ({ measure, mrSep: f(legacy[key][iSep]), mrOct: f(legacy[key][iOct]), mrChange: sNum(legacy[key][iOct] - legacy[key][iSep]), opusSep: f(opus[key][iSep]), opusOct: f(opus[key][iOct]), opusChange: sNum(opus[key][iOct] - opus[key][iSep]) });
  out.push(tableSec("platforms", "What is driving it: Mediaroom (Optik TV Legacy) or OPUS (TV Evolution)", [col("measure", "Measure"), col("mrSep", "Mediaroom Sep"), col("mrOct", "Mediaroom Oct"), col("mrChange", "Mediaroom change"), col("opusSep", "OPUS Sep"), col("opusOct", "OPUS Oct"), col("opusChange", "OPUS change")], [
    prow("Tickets", "tickets"), { ...prow("Ticket rate per 100 subs", "ticketRate"), mrChange: sDec(legacy.ticketRate[iOct] - legacy.ticketRate[iSep]), opusChange: sDec(opus.ticketRate[iOct] - opus.ticketRate[iSep]) },
    prow("Subscriber base", "base"), prow("Repairs / dispatches", "repairs"), { ...prow("Repair rate per 100 subs", "repairRate"), mrChange: sDec(legacy.repairRate[iOct] - legacy.repairRate[iSep], 3), opusChange: sDec(opus.repairRate[iOct] - opus.repairRate[iSep], 3) },
    { measure: "Tickets vs Oct 2025", mrSep: legacy.tickets[iY], mrOct: legacy.tickets[iOct], mrChange: sPct(pctChange(legacy.tickets[iOct], legacy.tickets[iY])), opusSep: opus.tickets[iY], opusOct: opus.tickets[iOct], opusChange: sPct(pctChange(opus.tickets[iOct], opus.tickets[iY])) }
  ], `Mediaroom is the month's upside (${sNum(legacy.tickets[iOct] - legacy.tickets[iSep])} tickets on a shrinking base); OPUS is the downside (${sNum(opus.tickets[iOct] - opus.tickets[iSep])} on a growing base). September's step-up was shared; in October only Mediaroom kept rising. Year over year OPUS is behind the improvement while Legacy's rate is higher because its base is smaller.`));
  out.push(tableSec("platform-notes", "Which platform each category sits on (from the notes; about 62% of tickets identified)", [col("name", "Category"), col("mrSep", "Mediaroom Sep"), col("mrOct", "Mediaroom Oct"), col("opusSep", "OPUS Sep"), col("opusOct", "OPUS Oct")], R.platformNotes.map(([name, a, b, c, d]) => ({ name, mrSep: a, mrOct: b, opusSep: c, opusOct: d })), "Platform is taken from device models in the notes, and the October export ends on the 30th, so read this as direction. The platform table above is the authority for totals."));
  const nbRows = TV_REVIEW.stbNoBoot.map((x) => ({ name: x.name, sep: x.v[1], oct: x.v[2], change: x.v[2] - x.v[1], changePct: round(pctChange(x.v[2], x.v[1]), 1) }));
  out.push(tableSec("stb-no-boot", "Focus: STB No Boot sub-categories (notes export, October to 30th)", moveCols("Sub-category"), [...nbRows, { name: "STB No Boot total", sep: TV_REVIEW.stbNoBootTotal[1], oct: TV_REVIEW.stbNoBootTotal[2], change: TV_REVIEW.stbNoBootTotal[2] - TV_REVIEW.stbNoBootTotal[1], changePct: round(pctChange(TV_REVIEW.stbNoBootTotal[2], TV_REVIEW.stbNoBootTotal[1]), 1) }], `Looker: STB No Boot ${fmtNum(R.categories[3][1])} to ${fmtNum(R.categories[3][2])}; Stuck on Initializing ${fmtNum(R.movers[5][1])} to ${fmtNum(R.movers[5][2])}; Reboot Loop ${fmtNum(R.movers[7][1])} to ${fmtNum(R.movers[7][2])}. About nine in ten identifiable STB No Boot tickets are on Mediaroom boxes. The root-cause work is in the archived TV Review (page review).`));
  out.push(tableSec("categories", "By ticket category (Looker), Sep to Oct 2026", moveCols("Category"), moveRows(R.categories)));
  out.push(tableSec("movers", "Largest movers (Category 1 › 2), Sep to Oct 2026", moveCols("Ticket type"), moveRows(R.movers), "Looker counts."));
  out.push(sec("daily", "Stop/Stuttering/Freezing tickets per day, September and October 2026", "series", { months: R.stutter.oct.map((_, i) => `Day ${i + 1}`), series: [{ name: "September", data: R.stutter.sep }, { name: "October", data: R.stutter.oct }] }, `Note exports: ${fmtNum(stSep)} in September, ${fmtNum(stOct)} in October. The spike on ${O.day} October (${O.peak}) is the ${O.area} outage.`));
  out.push(tableSec("causes", "Root causes cited, video quality (share of tickets with a root-cause line)", shareCols("Root cause"), share(R.causes), `${fmtNum(R.video.n[1])} October tickets (${fmtNum(R.video.n[0])} in September), ${fmtNum(R.video.rca[1])} with an explicit root-cause line. A ticket can cite more than one cause. Gateway uptime is quoted in only ${R.uptime.cited[1]} tickets (median ${R.uptime.median[1]} days against ${R.uptime.median[0]} in September).`));
  out.push(tableSec("fixes", "Fixes applied, video quality (share of tickets with a resolution line)", shareCols("Fix"), share(R.fixes), `${fmtNum(R.video.fixN[1])} October tickets with resolution text (${fmtNum(R.video.fixN[0])} in September); fixes are often combined.`));
  out.push(tableSec("missing-causes", "Missing Channels: root causes cited", shareCols("Root cause"), share(R.missing.causes), `${fmtNum(R.missing.n[1])} October tickets (${fmtNum(R.missing.n[0])} in September), ${fmtNum(R.missing.rca[1])} with a root-cause line.`));
  out.push(tableSec("missing-fixes", "Missing Channels: fixes in the notes (share of all tickets)", shareCols("Fix"), share(R.missing.fixes)));
  out.push(textSec("footer", "Sources, caveats and method", [
    `Sources: Looker ticket categories (Churn Measurement 2026 workbook), TV platform data, and the September and October TV ticket exports with agent notes and resolution text (${fmtNum(R.files)} October tickets to 30 October against ${fmtNum(R.looker)} in Looker for the month).`,
    "Only aggregates are kept; no customer details are retained. Root causes and fixes come from keyword matching on free text, mostly the structured Copilot summaries, so shares are indicative. About 58% of tickets do not name the platform in the notes."
  ]));
  return out;
}

// TV › Stuck on Initializing Review (Jul to Nov 2026): SOI_REVIEW (figures) and SOI_CONTEXT (hand-written reading).
function tvSoiReviewPage() {
  const R = SOI_REVIEW, X = SOI_CONTEXT, out = [];
  const sum = (arr) => arr.reduce((x, y) => x + (y || 0), 0);
  const ms = R.months.map((m) => m.slice(0, 3).toLowerCase()), N = ms.length;
  const mcols = (first, unit) => [col("name", first), ...R.months.map((m, i) => col(ms[i], m, unit))];
  const row = (name, arr, f = (v) => v) => Object.fromEntries([["name", name], ...ms.map((k, i) => [k, f(arr[i], i)])]);
  const share = (a, b) => a.map((v, i) => round((v / b[i]) * 100, 1));
  const L = R.looker, l0 = L.months.indexOf(R.months[0]), lTot = L.one.map((v, i) => v + L.all[i] + L.multi[i]);
  const lk = (arr) => arr.slice(l0, l0 + N), ly = (arr) => arr.slice(l0 - 12, l0 - 12 + N);
  const S = R.stuck, SD = R.stuckDisp, C = R.calls, P = R.repeat, cN = sum(C.n);
  out.push(textSec("short", "In short", X.short.map((s) => `${s.t} ${s.d}`), X.headline));
  out.push(tableSec("tickets-looker", "Stuck on Initializing tickets by Category 3 (Looker, Optik TV Legacy)", mcols("Category 3", "count"), [
    row("All STBs Affected", lk(L.all)), row("One STB Affected", lk(L.one)), row("Multiple STBs Affected", lk(L.multi)), row("Stuck on Initializing, all three", lk(lTot)), row("Same month of 2025, all three", ly(lTot)), row("All STBs Affected, same month of 2025", ly(L.all))
  ], "All three Category 3 rows are counted. Full months."));
  out.push(sec("tickets-monthly", "Stuck on Initializing tickets a month by Category 3, Jan 2025 to Nov 2026 (Looker)", "series", { months: L.months, series: [{ name: "All STBs Affected", data: L.all }, { name: "One STB Affected", data: L.one }, { name: "Multiple STBs Affected", data: L.multi }] }));
  out.push(sec("tickets-daily", "Tickets a day, 1 Jul to 30 Nov 2026 (ticket exports)", "series", { months: R.daily.stuck.map((_, i) => new Date(Date.parse(R.daily.start + "T00:00:00Z") + i * 864e5).toISOString().slice(0, 10)), series: [{ name: "Stuck on Initializing", data: R.daily.stuck }, { name: "All STBs Affected", data: R.daily.all }, { name: "One STB Affected", data: R.daily.one }, { name: "Dispatched", data: R.daily.disp }] }, "The October export ends on the 30th, so 31 October is not reported."));
  out.push(tableSec("no-boot", "STB No Boot sub-categories (ticket exports)", mcols("Sub-category", "count"), [...R.noBoot.subs.map((x) => row(x.name, x.v)), row("STB No Boot total", R.noBoot.total)], "October runs to the 30th."));
  out.push(tableSec("dispatches", "Tickets and dispatches (ticket exports)", mcols("Measure"), [
    row("All STBs Affected: tickets", S.all), row("All STBs Affected: dispatched", SD.all), row("All STBs Affected: share dispatched %", share(SD.all, S.all)),
    row("One STB Affected: tickets", S.one), row("One STB Affected: dispatched", SD.one), row("One STB Affected: share dispatched %", share(SD.one, S.one)),
    row("Multiple STBs Affected: tickets", S.multi), row("Multiple STBs Affected: dispatched", SD.multi), row("Multiple STBs Affected: share dispatched %", share(SD.multi, S.multi)),
    row("Stuck on Initializing: tickets", S.total), row("Stuck on Initializing: dispatched", SD.total), row("Stuck on Initializing: share dispatched %", share(SD.total, S.total)),
    row("All TV tickets", R.tickets), row("All TV tickets: dispatched", R.dispatched), row("All TV tickets: share dispatched %", share(R.dispatched, R.tickets))
  ], "Dispatched means a work order was created: the dispatch flag in the October and November exports, the work order entry in the ticket log for July to September."));
  out.push(tableSec("technician", "Technician visits on dispatched Stuck tickets", mcols("Measure", "count"), [row("Visits with a determination", R.tech.n), row("TELUS caused", R.tech.telus), row("Non-TELUS caused", R.tech.nonTelus), ...R.tech.fix.map(([n, v]) => row(`Fix: ${n}`, v))], "Fix classified by the first action named in the technician's fix line; indicative."));
  out.push(tableSec("outcome", "How the ticket ended (share of Stuck tickets, %)", mcols("Outcome", "%"), [...R.outcome.map((o) => row(o.name, share(o.v, S.total))), row("All STBs Affected: reboot or power cycle, no dispatch or swap", share(R.outcome[0].all, S.all)), row("One STB Affected: reboot or power cycle, no dispatch or swap", share(R.outcome[0].one, S.one))], "Keyword-matched from the agent's own text and the resolution text; indicative."));
  out.push(tableSec("themes", "Named in the agent or resolution text (share of Stuck tickets, %)", mcols("Theme", "%"), R.themes.map((t) => row(t.name, share(t.v, S.total))), "A ticket can match more than one theme."));
  out.push(tableSec("closure-codes", "Closure codes, tickets not dispatched", mcols("Resolution 1 › 2 › 3", "count"), R.resCodes.map(([n, v]) => row(n.replace("(none) › - › -", "No closure code"), v))));
  out.push(tableSec("repeat", "Repeat tickets by customer, Sep to Nov 2026", [col("name", "Measure"), col("sep", "Sep 2026"), col("oct", "Oct 2026"), col("nov", "Nov 2026")], [
    { name: "Stuck tickets", sep: P.n[0], oct: P.n[1], nov: P.n[2] },
    { name: "Preceded by a Stuck ticket within 30 days", sep: P.prev30[0], oct: P.prev30[1], nov: P.prev30[2] },
    { name: "Preceded by a Stuck ticket within 30 days, %", sep: round((P.prev30[0] / P.n[0]) * 100, 1), oct: round((P.prev30[1] / P.n[1]) * 100, 1), nov: round((P.prev30[2] / P.n[2]) * 100, 1) },
    { name: "Preceded by a Stuck ticket within 7 days", sep: P.prev7[0], oct: P.prev7[1], nov: P.prev7[2] },
    { name: "Preceded by any TV ticket within 30 days", sep: P.prevAnyTV30[0], oct: P.prevAnyTV30[1], nov: P.prevAnyTV30[2] },
    { name: "Dispatched tickets followed by another Stuck ticket within 30 days, %", sep: round((P.next30disp[0] / P.baseDisp[0]) * 100, 1), oct: round((P.next30disp[1] / P.baseDisp[1]) * 100, 1), nov: null },
    { name: "Remote tickets followed by another Stuck ticket within 30 days, %", sep: round((P.next30nodisp[0] / P.baseNoDisp[0]) * 100, 1), oct: round((P.next30nodisp[1] / P.baseNoDisp[1]) * 100, 1), nov: null }
  ], `${fmtNum(P.tickets)} Stuck tickets from ${fmtNum(P.customers)} customers; ${fmtNum(P.customers - P.dist[0])} customers have two or more and hold ${fmtNum(P.ticketsFromRepeat)} of the tickets. September has a short look-back; July and August exports have no customer identifier.`));
  out.push(tableSec("repeat-gaps", "Days between a customer's Stuck tickets, Sep to Nov 2026", [col("name", "Interval"), col("count", "Repeat intervals", "count")], P.gaps.map(([name, count]) => ({ name, count }))));
  out.push(tableSec("calls", "Initializing calls in the classified call sample", mcols("Measure"), [row("Initializing calls", C.n), row("Classified TV calls", C.pool), row("Share of classified TV calls %", share(C.n, C.pool)), row("Resolved", C.status.Resolved), row("Partially resolved", C.status["Partially Resolved"]), row("Unresolved", C.status.Unresolved)], "Only a sample of calls is classified and the sample grows over the period: shares of classified calls, never call volume."));
  out.push(tableSec("call-symptoms", "Symptoms the customer describes (initializing calls, Jul to Nov 2026)", [col("name", "Symptom"), col("calls", "Calls", "count"), col("share", "Share", "%")], C.symptoms.map(([name, v]) => ({ name, calls: sum(v), share: round((sum(v) / cN) * 100, 0) })), `${fmtNum(cN)} calls; a call can describe more than one symptom.`));
  out.push(tableSec("call-actions", "What the agent did (initializing calls, Jul to Nov 2026)", [col("name", "Action"), col("calls", "Calls", "count"), col("share", "Share", "%")], C.actions.map(([name, v]) => ({ name, calls: sum(v), share: round((sum(v) / cN) * 100, 0) }))));
  out.push(textSec("repeat-callers", "Repeat callers", [`${fmtNum(C.repeat.recurLanguage)} of ${fmtNum(cN)} initializing calls (${round((C.repeat.recurLanguage / cN) * 100, 0)}%) say the problem keeps coming back or that the customer called before. By customer identifier, ${C.repeat.twoPlus} of ${fmtNum(C.repeat.customers)} customers has two initializing calls in the sample and ${C.repeat.otherTv30} have another classified TV call within 30 days. The call sample is too thin to count repeat callers by customer; the ticket-based repeat rate is the measure to use.`]));
  out.push(tableSec("causes", `Root cause: where it stands on ${R.asOf}`, [col("name", "Hypothesis"), col("status", "Status"), col("evidence", "Evidence"), col("next", "Next")], X.causes));
  out.push(tableSec("timeline", "Timeline", [col("when", "When"), col("what", "What happened")], X.timeline.map(([when, what]) => ({ when, what }))));
  out.push(tableSec("actions", "What is being done", [col("name", "Action"), col("status", "Status"), col("owner", "Owner"), col("when", "When"), col("detail", "Detail")], X.actions));
  out.push(listSec("december-test", "Reading the December holdback: what this review suggests", X.dec.map((s) => ({ title: s.t, body: s.d }))));
  out.push(textSec("footer", "Sources and method", [
    "Tickets by month: Churn Measurement 2026 workbook, TV Looker Ticket Categories tab (Look 2154), the three Category 3 rows under Optik TV (Legacy) › STB No Boot › Stuck on Initializing. Dispatches, notes, closure codes and repeats: the weekly TV note exports, 1 July to 30 November 2026 (the October export ends on the 30th). Calls: CPR Data connector, Call transcript summary datasource, TV product.",
    "Only aggregates are kept; no customer details are retained. Free text is keyword-matched, so shares are indicative. Context comes from the archived TV Review, the STB No Boot interlocks, and the T3200M CloudCheck Agent Holdback plan of 17 November 2026; the main firmware nights may start on 3 December instead of 7 December."
  ]));
  return out;
}

// ---- list_pages / get_page ----
const PAGE_SCOPE = {
  "All|overview": `Overview home page, All scope: KPI cards, Health Read, scorecard, recurring issues, initiatives by pillar, initiative timeline`,
  "All|executive": `Executive summary · slide view of the overview: KPIs, top ticket issues, initiative milestones, self-serve`,
  "All|yearreview": "2026 Year in Review: story of the year, scorecard, highs and lows, accomplishments, and the Friction Free, Reliability by Design and governance programs (hand-written, as of Nov 2026)",
  "All|selfserve": "Self-serve workflows (Sweepr): resolved sessions, resolution rates, CX, churn impact",
  "All|ffps": `Friction Free Product Systems (FFPS) · ${FFPS.period} · CR and ticket burndown, benefits, billing tickets, CR delivery, finance`,
  "All|rbd": "Weekly Reliability by Design forum (Thursdays) · launch approvals, meeting notes, sign-offs and the action item register · from the RbD summary notes and agenda sheet",
  "All|governance": "Weekly VP Deacts call · calendar of topics, takeaways by category and the topics backlog · from the Churn Measurement 2026 workbook",
  "HSIA|overview": "HSIA: calls, tickets, repairs/dispatches, churn, base, initiatives, ticket issues and movers, B2B VoC",
  "HSIA|notes": `HSIA notes analysis · ${HSA.months[HSA.months.length - 1]} vs ${HSA.months[HSA.months.length - 2]} · agent and technician notes: top issues, movers, categorisation divergence, recommendations`,
  "HSIA|calls": `HSIA call analysis · ${CALLA.months[CALLA.months.length - 1]} vs ${CALLA.months[CALLA.months.length - 2]} · classified call summaries: call reasons, the issues named in the calls and how the calls ended`,
  "TV|calls": `TV call analysis · ${CALLA.months[CALLA.months.length - 1]} vs ${CALLA.months[CALLA.months.length - 2]} · classified call summaries: call reasons, the issues named in the calls and how the calls ended`,
  "HSIA|sentiment": `CF&R survey, TELUS Internet respondents · ${SV_MOM} ${SV_LAST.slice(-4)} · reliability perception, reasons, resolution, verbatim themes and sentiment`,
  "HSIA|cross": `HSIA cross analysis · ${SV_MOM} ${SV_LAST.slice(-4)} · ticket trends × Looker volumes × agent/technician notes × customer survey × call reasons`,
  "HSIA|review": "HSIA review · year-over-year ticket drivers (Jan – Sep 2026 vs 2025) read against the latest quarter, agent and technician notes, customer sentiment, and the initiatives in flight",
  "TV|overview": "TV: calls, tickets, repairs/dispatches, churn, base, initiatives, ticket issues and movers, B2B VoC",
  "TV|platforms": "TV platforms · Optik TV Legacy vs TV Evolution vs Mixed usage: base, tickets, repairs and swaps",
  "TV|telemetry": "TV telemetry · latest snapshot of the TV product instance datasource: viewing and playback quality, buffering, startup errors and set-top box reboots (no history in the source)",
  "HSIA|telemetry": "HSIA telemetry · daily snapshots of the Internet product instance datasource, Jan to Dec 2026 (weekly samples): fibre optics and link quality, copper, Wi-Fi, outages and reboots, equipment, region and base movement",
  "TV|notes": `TV notes analysis · ${TVA.months[TVA.months.length - 1]} vs ${TVA.months[TVA.months.length - 2]} · agent and technician notes: top issues, movers, categorisation divergence, recommendations`,
  "TV|sentiment": `CF&R survey verbatims, Optik TV respondents · ${SV_MOM} ${SV_LAST.slice(-4)} · themes, TV issue mentions, text sentiment (scores excluded)`,
  "TV|cross": `TV cross analysis · ${SV_MOM} ${SV_LAST.slice(-4)} · ticket trends × agent/technician notes × customer verbatims × call reasons`,
  "TV|review": `TV review · Aug – Oct 2026 (agent exports to ${TV_REVIEW.asOf}) · TV performance, STB No Boot › Stuck on Initializing against its baseline with the All STBs / One STB split, root causes and the fixes in flight`,
  "TV|octreview": `TV October review · dashboard KPIs to Oct 2026, agent and technician notes to ${OCT_REVIEW.asOf} · TV as a whole, Mediaroom vs OPUS, focus on video quality and STB No Boot`,
  "TV|soireview": `Stuck on Initializing review · ${SOI_REVIEW.period} · Looker to Nov 2026, ticket exports and calls to ${SOI_REVIEW.asOf} · all three Category 3 rows: tickets, dispatches, notes, repeat tickets, calls, root cause and the December holdback test`,
  "SHS|overview": "SHS: calls, tickets, repairs/dispatches, churn, base, initiatives, ticket issues and movers, B2B VoC",
  "SH+|overview": "SH+: calls, tickets, repairs/dispatches, base"
};
const FIXED_WINDOW = new Set(["yearreview", "telemetry", "notes", "calls", "sentiment", "cross", "review", "octreview", "soireview", "ffps", "governance", "rbd"]);
function buildPage(product, id, a, b) {
  switch (id) {
    case "overview": return product === "All" ? homePage(a, b) : overviewPage(product, a, b);
    case "executive": return executivePage(a, b);
    case "yearreview": return yearReviewPage();
    case "platforms": return platformsPage(a, b);
    case "notes": return notesPage(product);
    case "telemetry": return product === "HSIA" ? hsiaTelemetryPage() : tvTelemetryPage();
    case "calls": return callsPage(product);
    case "sentiment": return product === "HSIA" ? hsiaSentimentPage() : tvSentimentPage();
    case "cross": return crossPage(product);
    case "review": return product === "TV" ? tvReviewPage() : reviewPage();
    case "octreview": return tvOctReviewPage();
    case "soireview": return tvSoiReviewPage();
    case "selfserve": return selfServePage(a, b);
    case "ffps": return ffpsPage();
    case "governance": return governancePage();
    case "rbd": return rbdPage();
    default: throw new Error(`page not available for ${product}`);
  }
}
function buildDecorated(product, id, a, b) {
  return decoratePage(product, id, buildPage(product, id, a, b), MONTHS[b]);
}
function pageEntry(p, a, b) {
  const { sections, groups } = buildDecorated(p.product, p.id, a, b);
  return { id: p.id, label: PAGE_LABEL[p.id], product: p.product, nav: p.nav, url: pageUrl(p.product, p.id), groups, sections: sections.map((s) => ({ id: s.id, title: s.title, kind: s.kind, display: s.display, groupId: s.groupId })) };
}
const PAGE_TOOLS = [
  { name: "list_pages", description: "The dashboard's navigation as data: every page per product (executive, overview, platforms, notes, sentiment, cross, review, octreview, soireview, selfserve, ffps) with its URL and the ordered list of sections get_page returns. Pass product to narrow.", inputSchema: { type: "object", properties: { product: { type: "string", enum: SCOPES } } } },
  { name: "get_page", description: "Everything a dashboard page shows, in page order, as typed sections: cards (KPI cards with MoM/YoY and a favourable/unfavourable read), series (charts: months + series), table (columns + rows), text (narratives, with the page's own read where it has one) and list (bullets, movers, recommendations). from/to follow get_kpi_series month rules; `to` is also the month the cards and Health Read are evaluated at. Pages built from a fixed analysis window (notes, sentiment, cross, review, ffps) ignore from/to.", inputSchema: { type: "object", properties: { product: { type: "string", enum: SCOPES }, page: { type: "string", enum: [...new Set(PAGES.map((p) => p.id))] }, from: { type: "string", description: 'First month, e.g. "Jan 2026" (default Jan 2025)' }, to: { type: "string", description: 'Last month, e.g. "Sep 2026" (default latest)' } }, required: ["product", "page"] } }
];
const PAGE_TOOL_NAMES = PAGE_TOOLS.map((t) => t.name);
function pageTool(name, args) {
  if (name === "list_pages") {
    const list = args.product ? (requireProduct(args.product, SCOPES), PAGES.filter((p) => p.product === args.product)) : PAGES;
    return text({ dashboard: DASHBOARD_URL, latestMonth: LATEST, kinds: ["cards", "series", "table", "text", "list"], pages: list.map((p) => pageEntry(p, 0, LATEST_IDX)), notes: ["Sections, groups and display describe get_page called with default arguments (Jan 2025 to the latest month); a different window cuts the chart series, and the lens charts gain a prior-year line when the window starts in 2026 or later.", "url opens the page in the dashboard."] });
  }
  requirePage(args.product, args.page);
  const [a, b] = rangeIdx(args.from, args.to);
  const fixed = FIXED_WINDOW.has(args.page);
  const { sections, groups } = buildDecorated(args.product, args.page, a, b);
  return text({ product: args.product, page: args.page, label: PAGE_LABEL[args.page], url: pageUrl(args.product, args.page), asOf: fixed ? LATEST : MONTHS[b], window: fixed ? null : { from: MONTHS[a], to: MONTHS[b] }, scope: PAGE_SCOPE[`${args.product}|${args.page}`], groups, sections });
}
