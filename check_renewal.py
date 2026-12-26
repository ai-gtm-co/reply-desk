"""Regression checks for fictional amendment evidence."""
from copy import deepcopy
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from renewal_evidence import extract, read

source = read(ROOT / "example/renewal.json")
result = extract(source)
assert result["state"] == "HOLD" and result["human_gate"] and result["external_actions"] == 0
first, revised = result["cases"]["R-17"]["history"]
assert first["notice_by"] == revised["notice_by"] == "2027-03-02"
assert first["terms"]["quote"]["value"]["unit_minor"] == 12000
assert revised["terms"]["quote"]["value"]["unit_minor"] == 11000
assert revised["terms"]["obligation"] == first["terms"]["obligation"]
assert revised["terms"]["obligation"]["value"] == "portal"
assert "exception" not in revised["terms"] and first["requests"] == revised["requests"]
assert len(revised["requests"]) == 1 and revised["requests"][0]["citation"]["quoted"]
for case in source["cases"]:
    for doc, cut in zip(case["documents"], result["cases"][case["id"]]["history"], strict=True):
        for ref in cut["clauses"]:
            assert ref["document"] == doc["id"]
            assert ref["text"] == doc["text"].encode()[ref["start"]:ref["end"]].decode()


def changed(index, **changes):
    alternate = deepcopy(source)
    alternate["cases"][0]["documents"][index].update(changes)
    return extract(alternate)["cases"]["R-17"]["history"][-1]


base, correction = source["cases"][0]["documents"]
for cut in (changed(0, signed=False), changed(1, signed=False),
            changed(1, text=correction["text"] + "\nEffective 2027-02-20."),
            changed(1, text=correction["text"].replace("02-21", "02-01")),
            changed(1, text=correction["text"].replace("02-21", "02-24")),
            changed(0, text=base["text"].replace("Give 60 days notice.\n", "")),
            changed(0, text=base["text"].replace("Renew on", "> Renew on")),
            changed(1, text="Effective 2027-02-21."),
            changed(1, text="Quote 11000 USD cents per seat.")):
    assert cut["state"] == "UNVERIFIED" and cut["issues"] and not cut["terms"] and cut["notice_by"] is None
for mutation in (dict(signed=1), dict(replaces=None), dict(id=base["id"]),
                 dict(observed=base["observed"]), dict(observed="2027-02-25")):
    try:
        changed(1, **mutation)
    except ValueError:
        continue
    raise AssertionError(mutation)
odd = changed(1, text="Unknown \u00e9.\r\n" + correction["text"])
assert odd["state"] == "UNVERIFIED" and odd["clauses"][1]["start"] == len("Unknown \u00e9.\r\n".encode())
confirmed = changed(1, text=correction["text"] + "\nException allowing notice by email.")
assert confirmed["state"] == "REVIEW" and not confirmed["requests"]
assert confirmed["terms"]["exception"]["document"] == "revision-17"
print("PASS cited clauses, signed chain, quote correction, conflicts, confirmation and UTF-8 offsets")
