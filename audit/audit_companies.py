"""Audit a FileSure company CSV and write the findings as Markdown.

    python audit/audit_companies.py [companies.csv] [audit/findings.md]

Reads the CSV, never changes it. Standard library only (Python 3.8+).
"""
import csv
import datetime as dt
import re
import sys
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from itertools import combinations
from pathlib import Path

HERE = Path(__file__).resolve().parent
COLUMNS = ["company_number", "name", "old_name", "state", "incorporated", "status", "paid_up_capital_inr"]
CIN = re.compile(r"[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}")
STATE_CODES = {
    "AN": "Andaman and Nicobar Islands", "AP": "Andhra Pradesh", "AR": "Arunachal Pradesh", "AS": "Assam",
    "BR": "Bihar", "CH": "Chandigarh", "CT": "Chhattisgarh", "CG": "Chhattisgarh",
    "DN": "Dadra and Nagar Haveli and Daman and Diu", "DD": "Dadra and Nagar Haveli and Daman and Diu",
    "DL": "Delhi", "GA": "Goa", "GJ": "Gujarat", "HR": "Haryana", "HP": "Himachal Pradesh",
    "JK": "Jammu and Kashmir", "JH": "Jharkhand", "KA": "Karnataka", "KL": "Kerala", "LA": "Ladakh",
    "LD": "Lakshadweep", "MP": "Madhya Pradesh", "MH": "Maharashtra", "MN": "Manipur", "ML": "Meghalaya",
    "MZ": "Mizoram", "NL": "Nagaland", "OR": "Odisha", "OD": "Odisha", "PY": "Puducherry", "PB": "Punjab",
    "RJ": "Rajasthan", "SK": "Sikkim", "TN": "Tamil Nadu", "TG": "Telangana", "TS": "Telangana",
    "TR": "Tripura", "UP": "Uttar Pradesh", "UR": "Uttarakhand", "UT": "Uttarakhand", "UK": "Uttarakhand",
    "WB": "West Bengal",
}
PLACEHOLDERS = {"na", "n/a", "nil", "none", "null", "-", "--", "?", "unknown", "tbd"}

# Hand-picked searches for the matching test: real companies misspelled, and companies not in the file.
MISSPELLED = ["Kaveri Trading", "Nilgiri Foods", "Westbrook Steel", "Manthan Logistic", "Sahyadri Textile",
              "Vasundara Chemicals", "Yashdeep Agro", "Orchidel Infra", "Indrayni Health Care", "Jaldhra Steel"]
ABSENT = ["Reliance Textiles", "Tata Steels", "Sharma Trading", "Mehta Foods", "Wipro Infra", "Infosys Software"]


# ---------- helpers ----------
def squash(text):
    """Letters and digits only, upper case."""
    return re.sub(r"[^A-Z0-9]", "", text.upper())


def words(name):
    swap = {"pvt": "private", "ltd": "limited"}
    return [swap.get(w, w) for w in re.sub(r"[^a-z0-9 ]", " ", name.lower()).split()]


def legal(name):
    """Same name whether written Pvt Ltd / Private Limited, India / (India)."""
    return " ".join(words(name))


def core(name):
    """The words that identify the company: no Private, Limited or India."""
    return " ".join(w for w in words(name) if w not in ("private", "limited", "india"))


def alike(a, b):
    return SequenceMatcher(None, a.lower(), b.lower(), False).ratio()


def best(query, options):
    return max(((alike(query, o), o) for o in options), default=(0, ""))


def parse_date(text):
    try:
        return dt.date.fromisoformat(text)
    except ValueError:
        return None


def group(rows, key):
    out = defaultdict(list)
    for r in rows:
        out[key(r)].append(r)
    return out


def table(head, body):
    if not body:
        return ["None.", ""]
    clean = lambda v: str(v).replace("|", "\\|")
    return ["| " + " | ".join(head) + " |", "|" + "---|" * len(head)] + \
           ["| " + " | ".join(clean(v) for v in row) + " |" for row in body] + [""]


def raw(r):
    return ",".join(r[c] for c in COLUMNS)


# ---------- load ----------
def load(path):
    data = path.read_bytes()
    broken = []
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = data.decode("cp1252", "replace")
        broken.append((1, "file is not UTF-8", path.name))
    reader = csv.reader(text.splitlines(keepends=True))
    header = next(reader)
    if header != COLUMNS:
        sys.exit("Unexpected columns: %s\nExpected: %s" % (header, COLUMNS))
    rows = []
    for fields in reader:
        if len(fields) != len(COLUMNS):
            broken.append((reader.line_num, "%d fields, expected %d" % (len(fields), len(COLUMNS)), ",".join(fields)))
            continue
        row = dict(zip(COLUMNS, fields))
        row["line"] = reader.line_num
        rows.append(row)
    return rows, broken


# ---------- checks ----------
def check_numbers(rows):
    bad, mismatch = [], []
    for r in rows:
        n = r["company_number"]
        if not CIN.fullmatch(n):
            hint = " (valid once spaces, dashes and case are fixed)" if CIN.fullmatch(squash(n)) else ""
            bad.append((r["line"], "wrong format" + hint, raw(r)))
        n = squash(n)
        if not CIN.fullmatch(n):
            continue
        if STATE_CODES.get(n[6:8]) != r["state"].strip():
            mismatch.append((r["line"], "number says %s, state says %s" % (n[6:8], r["state"]), raw(r)))
        if n[8:12] != r["incorporated"][:4]:
            mismatch.append((r["line"], "number says %s, date says %s" % (n[8:12], r["incorporated"]), raw(r)))
        private = legal(r["name"]).endswith("private limited")
        if (n[12:15] == "PTC" and not private) or (n[12:15] == "PLC" and private):
            mismatch.append((r["line"], "number says %s, name disagrees" % n[12:15], raw(r)))
    repeated = [(r["line"], n, raw(r)) for n, g in group(rows, lambda r: squash(r["company_number"])).items()
                if n and len(g) > 1 for r in g]
    return bad, mismatch, repeated


def check_variants(rows, column, official=None):
    """Values that look like another spelling of a more common value."""
    counts = Counter(r[column] for r in rows)
    ordered = [v for v, _ in counts.most_common()]
    out = []
    for i, v in enumerate(ordered):
        if official and v in official:
            continue
        pool = list(official or []) + ordered[:i]
        score, near = max(((alike(squash(v), squash(o)), o) for o in pool), default=(0, ""))
        if score >= 0.75:
            out.append((repr(v), counts[v], "looks like " + near))
        elif official:
            out.append((repr(v), counts[v], "not an Indian state or union territory"))
    return counts, out


def check_dirty(rows):
    out = []
    today = dt.date.today()
    for r in rows:
        why = []
        for c in COLUMNS:
            v = r[c]
            if not v.strip() and c != "old_name":
                why.append(c + " is blank")
            if v != v.strip() or "  " in v:
                why.append(c + " has stray spaces")
            if v.strip().lower() in PLACEHOLDERS:
                why.append("%s is a placeholder (%s)" % (c, v))
            if any(not ch.isprintable() or ord(ch) > 126 for ch in v):
                why.append(c + " has non-ASCII or hidden characters")
        for c in ("name", "old_name"):
            v = r[c].strip()
            if v and v.lower() not in PLACEHOLDERS:
                if v in (v.upper(), v.lower()):
                    why.append(c + " is all one case")
                if v[0] in "=+-@" or "<" in v:
                    why.append(c + " starts like a formula or contains markup")
        if r["name"].strip() and not legal(r["name"]).endswith("limited"):
            why.append("name does not end in Limited or Ltd")
        date = parse_date(r["incorporated"])
        if r["incorporated"].strip() and not date:
            why.append("date is not a real YYYY-MM-DD date")
        elif date and date > today:
            why.append("date is in the future")
        cap = r["paid_up_capital_inr"]
        if cap.strip() and not re.fullmatch(r"\d+", cap):
            why.append("capital is not a whole number")
        elif cap.strip() and int(cap) == 0:
            why.append("capital is zero")
        if why:
            out.append((r["line"], "; ".join(why), raw(r)))
    return out


def differences(a, b):
    """Columns that separate two companies, in the order a reader would use them."""
    out = []
    for c, label in (("state", "state"), ("status", "status"), ("incorporated", "incorporated"),
                     ("paid_up_capital_inr", "capital"), ("old_name", "old name")):
        if a[c] != b[c]:
            out.append("%s: %s / %s" % (label, a[c] or "none", b[c] or "none"))
    return out


def hardest_pairs(rows, limit=20):
    """Identical names first; among those, the pairs that the other columns separate least."""
    pairs = []
    for same in group(rows, lambda r: r["name"]).values():
        for a, b in combinations(same, 2):
            shared = (a["state"] == b["state"]) * 4 + (a["status"] == b["status"]) * 2 \
                + (a["incorporated"][:4] == b["incorporated"][:4])
            da, db = parse_date(a["incorporated"]), parse_date(b["incorporated"])
            gap = abs((da - db).days) if da and db else 0
            pairs.append((-shared, gap, a, b))
    pairs.sort(key=lambda p: p[:2])
    return [(a, b) for _, _, a, b in pairs[:limit]]


def near_identical(rows, limit=20):
    """Different spellings of the name that score highest against each other."""
    names, out = sorted({r["name"] for r in rows}), []
    for a, b in combinations(names, 2):
        s = SequenceMatcher(None, a.lower(), b.lower(), False)
        if s.real_quick_ratio() > 0.9 and s.quick_ratio() > 0.9 and s.ratio() > 0.9:
            out.append((s.ratio(), a, b))
    return sorted(out, reverse=True)[:limit]


# ---------- report ----------
def report(path):
    rows, broken = load(path)
    total = len(rows)
    pct = lambda n: "%d of %d (%d%%)" % (n, total, round(100 * n / total))
    bad, mismatch, repeated = check_numbers(rows)
    states, state_variants = check_variants(rows, "state", sorted(set(STATE_CODES.values())))
    statuses, status_variants = check_variants(rows, "status")
    dirty = check_dirty(rows)
    exact = group(rows, lambda r: r["name"])
    by_legal = group(rows, lambda r: legal(r["name"]))
    by_core = group(rows, lambda r: core(r["name"]))
    shared = [r for g in exact.values() if len(g) > 1 for r in g]
    pairs = [p for g in exact.values() for p in combinations(g, 2)]
    same = lambda *cols: sum(all(a[c][:4] == b[c][:4] if c == "incorporated" else a[c] == b[c] for c in cols)
                             for a, b in pairs)
    old = [r for r in rows if r["old_name"].strip()]
    out = ["# Audit of %s" % path.name, "",
           "%d companies, %d columns. Written by `audit_companies.py`; line numbers count the header as line 1."
           % (total, len(COLUMNS)), ""]
    add = lambda *lines: out.extend(lines)

    add("## 1. Summary of checks", "")
    out.extend(table(["Check", "Found"], [
        ("Rows that do not parse", len(broken)),
        ("Company numbers in the wrong format", len(bad)),
        ("Company numbers used more than once (ignoring case, spaces, dashes)", len(repeated)),
        ("Company numbers that disagree with state, year or company type", len(mismatch)),
        ("State spellings that need merging", len(state_variants)),
        ("Status spellings that need merging", len(status_variants)),
        ("Dirty rows", len(dirty)),
        ("Companies whose exact name another company also has", pct(len(shared))),
        ("Companies with an old name", pct(len(old)))]))

    add("## 2. Company numbers", "", "Wrong format:", "")
    out.extend(table(["Line", "Problem", "Row"], bad))
    add("Repeated:", "")
    out.extend(table(["Line", "Number", "Row"], repeated))
    add("Disagree with the rest of the row:", "")
    out.extend(table(["Line", "Problem", "Row"], mismatch))
    tails = [int(squash(r["company_number"])[15:]) for r in rows if CIN.fullmatch(squash(r["company_number"]))]
    steps = Counter(b - a for a, b in zip(tails, tails[1:]))
    if steps:
        step, n = steps.most_common(1)[0]
        add("Gap between the last six digits of one row and the next: %d in %d of %d cases." % (step, n, len(tails) - 1), "")
    textile = [r for r in rows if "textiles" in words(r["name"])]
    fits = sum(squash(r["company_number"])[1:3] in ("13", "14", "17", "18") for r in textile)
    add("Industry digits: %d of %d companies named \"Textiles\" have a textile or clothing code (13, 14, 17, 18)."
        % (fits, len(textile)), "")

    add("## 3. State and status", "")
    out.extend(table(["State", "Companies"], states.most_common()))
    out.extend(table(["Status", "Companies"], statuses.most_common()))
    add("Other spellings:", "")
    out.extend(table(["Value", "Rows", "Problem"], state_variants + status_variants))
    combos = Counter((r["state"], r["status"]) for r in rows)
    add("State and status together: %d of %d combinations have companies; the smallest has %d."
        % (len(combos), len(states) * len(statuses), min(combos.values())))
    here = len({(core(r["name"]), r["state"]) for r in rows})
    add("Name and state together: %d of %d combinations have companies, so a name search plus a state filter is usually empty."
        % (here, len(by_core) * len(states)), "")

    add("## 4. Dirty rows", "", "Checked for blanks, stray spaces, placeholders, hidden or non-ASCII characters, "
        "one-case names, formulas or markup, bad or future dates, bad or zero capital, and names without Limited.", "")
    out.extend(table(["Line", "Problem", "Row"], broken + dirty))

    add("## 5. Names shared by several companies", "",
        "- Exact same name as another company: %s, across %d names." % (pct(len(shared)), sum(len(g) > 1 for g in exact.values())),
        "- Same first words once Private, Limited and India are ignored: %s." % pct(sum(len(g) for g in by_core.values() if len(g) > 1)),
        "- Longest name: %d characters." % max(len(r["name"]) for r in rows), "",
        "There are %d pairs of companies with identical names. What fails to separate them:" % len(pairs), "")
    out.extend(table(["If you only show", "Pairs that still look identical"], [
        ("name", len(pairs)), ("name + status", same("status")), ("name + state", same("state")),
        ("name + year", same("incorporated")), ("name + state + status", same("state", "status")),
        ("name + state + year", same("state", "incorporated")),
        ("name + state + status + year", same("state", "status", "incorporated"))]))

    add("## 6. The 20 most alike names", "",
        "All 20 have identical names, so they are ranked by how little else separates them: same state first, "
        "then same status, then closest incorporation dates. The company number always differs.", "")
    out.extend(table(["#", "Name", "Company numbers", "What tells them apart"], [
        (i, a["name"], a["company_number"] + "<br>" + b["company_number"], "<br>".join(differences(a, b)))
        for i, (a, b) in enumerate(hardest_pairs(rows), 1)]))
    add("Names that are not identical but score above 90% alike:", "")
    out.extend(table(["Alike", "Name", "Name", "Companies"], [
        ("%.1f%%" % (s * 100), a, b, "%d and %d" % (len(exact[a]), len(exact[b]))) for s, a, b in near_identical(rows)]))

    add("## 7. Old names", "")
    current_forms = Counter(" ".join(re.findall(r"Private|Pvt|Limited|Ltd", r["name"])) for r in rows)
    old_forms = Counter(" ".join(re.findall(r"Private|Pvt|Limited|Ltd", r["old_name"])) for r in old)
    several = [r for r in old if re.search(r"[,;|/]|\bformerly\b|\bf/?k/?a\b", r["old_name"], re.I)]
    taken = [r for r in old if legal(r["old_name"]) in by_legal]
    active = [r for r in taken if any(o["status"] == "Active" for o in by_legal[legal(r["old_name"])])]
    repeat_old = {k: g for k, g in group(old, lambda r: legal(r["old_name"])).items() if len(g) > 1}
    add("- %s have one. Cells holding more than one old name: %d. There is no column for the date of the change."
        % (pct(len(old)), len(several)),
        "- Endings used in old names: %s." % ", ".join("%s %d" % kv for kv in old_forms.most_common()),
        "- Endings used in current names: %s." % ", ".join("%s %d" % kv for kv in current_forms.most_common()),
        "- %d of %d old names are also the current name of a different company; for %d, that other company is Active."
        % (len(taken), len(old), len(active)),
        "- %d old names belong to more than one company." % len(repeat_old), "",
        "Old names that are now someone else's name:", "")
    out.extend(table(["Old name", "Company that used to have it", "Company that has it now"], [
        (r["old_name"], "%s (%s)" % (r["name"], r["company_number"]),
         "<br>".join("%s (%s, %s)" % (o["name"], o["company_number"], o["status"]) for o in by_legal[legal(r["old_name"])]))
        for r in taken]))
    add("Old names used by more than one company:", "")
    out.extend(table(["Old name", "Companies"], [
        (g[0]["old_name"], "<br>".join("%s (%s)" % (r["name"], r["company_number"]) for r in g)) for g in repeat_old.values()]))

    add("## 8. Matching test", "",
        "Hand-picked searches, each scored against the closest name in the file. The same search is tried "
        "against the whole name, and with only its first word against the first words in the file.", "")
    full = sorted(exact)
    first = sorted({core(n).split()[0] for n in full if core(n)})
    lines, scores = [], defaultdict(list)
    for kind, queries in (("in the file, misspelled", MISSPELLED), ("not in the file", ABSENT)):
        for q in queries:
            short, long_, one = best(q, full), best(q + " Private Limited", full), best(q.split()[0], first)
            lines.append((q, kind, "%.2f" % short[0], "%.2f" % long_[0], long_[1], "%.2f %s" % one))
            for name, s in (("short", short), ("long", long_), ("first", one)):
                scores[kind, name].append(s[0])
    out.extend(table(["Search", "Really", "Whole name", "Whole name, with Private Limited typed", "Closest", "First word only"], lines))
    out.extend(table(["Method", "Lowest score for a misspelled real company", "Highest score for a company not in the file"], [
        (label, "%.2f" % min(scores["in the file, misspelled", k]), "%.2f" % max(scores["not in the file", k]))
        for k, label in (("short", "Whole name, as typed"), ("long", "Whole name, with Private Limited typed"),
                         ("first", "First word only"))]))
    firsts, seconds = Counter(), Counter()
    for r in rows:
        w = core(r["name"]).split()
        firsts.update(w[:1])
        seconds.update(w[1:2])
    add("Names are built from %d first words and %d second words." % (len(firsts), len(seconds)),
        "One-word searches return many companies: first words %d to %d each, second words %d to %d each."
        % (min(firsts.values()), max(firsts.values()), min(seconds.values()), max(seconds.values())), "")

    add("## 9. Dates and capital", "")
    dates = sorted(d for d in (parse_date(r["incorporated"]) for r in rows) if d)
    caps = sorted(int(r["paid_up_capital_inr"]) for r in rows if r["paid_up_capital_inr"].isdigit())
    if dates and caps:
        add("- Incorporated between %s and %s. No day of the month is later than %d."
            % (dates[0], dates[-1], max(d.day for d in dates)),
            "- Paid-up capital from Rs %d to Rs %d; %d of %d values are whole lakhs."
            % (caps[0], caps[-1], sum(c % 100000 == 0 for c in caps), len(caps)))
    add("- The file does not say when it was exported.", "")
    return "\n".join(out)


if __name__ == "__main__":
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent / "companies.csv"
    target = Path(sys.argv[2]) if len(sys.argv) > 2 else HERE / "findings.md"
    target.write_text(report(source), encoding="utf-8")
    print("Wrote", target)
