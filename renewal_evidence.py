"""Propose cited renewal terms from a local register of fictional clauses."""
import argparse
from datetime import date, timedelta
from hashlib import sha256
import json
from pathlib import Path
import re

DATE = r"[0-9]{4}-[0-9]{2}-[0-9]{2}"
CLAUSES = {
    "effective": rf"Effective ({DATE})\.",
    "renewal": rf"Renew on ({DATE})\.",
    "notice_days": r"Give ([1-9][0-9]{0,3}) days notice\.",
    "obligation": r"Deliver written notice by (portal|post|email)\.",
    "quote": r"Quote ([1-9][0-9]{0,8}) (USD|EUR) cents per seat\.",
    "exception": r"Exception allowing notice by (portal|post|email)\.",
}
GATE = dict(authority="none", human_gate=True, external_actions=0, approval="NOT_GRANTED")


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def keys(obj, fields):
    require(type(obj) is dict and set(obj) == set(fields.split()), "FIELDS")


def identifier(value):
    require(type(value) is str and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", value), "ID")
    return value


def day(value):
    require(type(value) is str and re.fullmatch(DATE, value), "DATE")
    return date.fromisoformat(value)


def digest(value):
    return sha256(json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()).hexdigest()


def read(path):
    def unique(pairs):
        result = dict(pairs)
        require(len(result) == len(pairs), "DUPLICATE_KEY")
        return result

    def reject(_):
        raise ValueError("NUMBER")

    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique,
                      parse_float=reject, parse_constant=reject)


def emit(operation):
    try:
        result = operation()
        code = {"REVIEW": 0, "HOLD": 3, "UNVERIFIED": 4}[result["state"]]
    except (ValueError, TypeError, KeyError, OSError, OverflowError, RecursionError):
        result = dict(state="UNVERIFIED", reason="CHECK_RENEWAL_INPUTS", **GATE)
        code = 4
    print(json.dumps(result, sort_keys=True))
    return code


def clauses(doc):
    """One whole source line per clause. Preserve original UTF-8 offsets."""
    text = doc["text"]
    require(type(text) is str and len(text) <= 16384, "TEXT")
    start = 0
    for number, raw in enumerate(text.splitlines(keepends=True), 1):
        line = raw.rstrip("\r\n")
        quoted = line.startswith(">")
        body = line[1:].lstrip() if quoted else line
        ref = dict(document=doc["id"], line=number, start=start, end=start + len(line.encode()),
                   text=line, quoted=quoted, signed=doc["signed"])
        start += len(raw.encode())
        for field, rule in CLAUSES.items():
            match = re.fullmatch(rule, body)
            if match:
                value = match[1]
                if field in ("effective", "renewal"):
                    day(value)
                elif field == "notice_days":
                    value = int(value)
                elif field == "quote":
                    value = dict(unit_minor=int(value), currency=match[2])
                yield dict(field=field, value=value, **ref)
                break
        else:
            yield dict(field="unknown", value=None, **ref)


def history(case, cutoff, seen):
    keys(case, "id owner marketing documents")
    identifier(case["owner"])
    require(case["marketing"] in ("opt-out", "unknown"), "MARKETING")
    documents = case["documents"]
    require(type(documents) is list and 1 <= len(documents) <= 32, "DOCUMENTS")
    previous = observed = effective = None
    active, snapshots, issues = {}, [], set()
    pending = {}
    for doc in documents:
        keys(doc, "id replaces observed signed text")
        name = identifier(doc["id"])
        require(name not in seen and doc["replaces"] == previous, "CHAIN")
        seen.add(name)
        previous = name
        now = day(doc["observed"])
        require((observed is None or observed < now) and now <= cutoff, "OBSERVED")
        observed = now
        require(type(doc["signed"]) is bool, "SIGNATURE")
        if not doc["signed"]:
            issues.add("UNSIGNED")
        rows = list(clauses(doc))
        changes = {}
        for row in rows:
            field = row["field"]
            if field == "unknown":
                issues.add("UNKNOWN_CLAUSE")
            elif row["quoted"]:
                if field == "exception":
                    pending[row["value"]] = row
                else:
                    issues.add("QUOTED_TERM")
            elif field in changes:
                issues.add("CONFLICT_" + field.upper())
            else:
                changes[field] = row
        if "effective" not in changes:
            issues.add("MISSING_EFFECTIVE")
        else:
            current = day(changes["effective"]["value"])
            if current > now or (effective is not None and current <= effective):
                issues.add("CONFLICT_EFFECTIVE")
            effective = current
        if not changes.keys() - {"effective"}:
            issues.add("MISSING_TERMS")
        if not issues:
            active.update(changes)
            if "exception" in changes:
                pending.pop(changes["exception"]["value"], None)
            for field in CLAUSES.keys() - {"exception"} - active.keys():
                issues.add("MISSING_" + field.upper())
        if not issues and day(active["renewal"]["value"]) <= effective:
            issues.add("RENEWAL_BEFORE_TERM")
        deadline = None
        if not issues:
            deadline = (day(active["renewal"]["value"]) -
                        timedelta(days=active["notice_days"]["value"])).isoformat()
        requests = [dict(need="SIGNED_EXCEPTION_DISPOSITION", channel=k, citation=row)
                    for k, row in sorted(pending.items())]
        snapshots.append(dict(document=name, observed=doc["observed"], clauses=rows,
                              state="UNVERIFIED" if issues else "HOLD" if requests else "REVIEW",
                              issues=sorted(issues), terms={} if issues else active.copy(),
                              notice_by=deadline, requests=requests))
    return dict(owner=case["owner"], marketing=case["marketing"], history=snapshots)


def extract(source):
    keys(source, "schema scope as_of cases")
    require(source["schema"] == "renewal-source/1", "SCHEMA")
    scope, cutoff = identifier(source["scope"]), day(source["as_of"])
    require(type(source["cases"]) is list and 1 <= len(source["cases"]) <= 64, "CASES")
    cases, seen = {}, set()
    for case in source["cases"]:
        name = identifier(case["id"])
        require(name not in cases, "DUPLICATE_CASE")
        cases[name] = history(case, cutoff, seen)
    states = {case["history"][-1]["state"] for case in cases.values()}
    state = next(s for s in ("UNVERIFIED", "HOLD", "REVIEW") if s in states)
    return dict(schema="renewal-evidence/1", scope=scope, as_of=source["as_of"], state=state,
                source_sha256=digest(source), cases=cases, **GATE)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    args = parser.parse_args()
    raise SystemExit(emit(lambda: extract(read(args.source))))
