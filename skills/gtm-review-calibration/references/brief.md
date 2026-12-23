# Reviewer calibration handoff

**For the independent review lead**

Use $gtm-review-calibration to compare two frozen sets of decisions with independent human labels. Show missed restrictions first and separate cases that cannot be scored.

## Minimum evidence

| Evidence | Fields to request |
| --- | --- |
| Frozen population | Cohort, cutoff, complete case roster, account groups and input versions |
| Independent judgment | Case key, adjudicator, disposition, contact restriction, reason and lock time |
| Each candidate | Same case key and input version, policy version, disposition and restriction |

## What to return

Before adjudication, provide only permitted evidence, case and version keys, and unresolved facts. After adjudication, name each missed stop, count unknown judgments separately, then show disposition, restriction and joint agreement on exactly the same scored cases.

## Worked handoff

This is a fictional decision.

A reviewer locked three labels before seeing either policy. Each cell below gives disposition and restriction. This comparison is for the lead after adjudication.

| Case | Independent | Prior | Proposed |
| --- | --- | --- | --- |
| C1 | HOLD · all | REVIEW · clear | HOLD · all |
| C2 | ROUTE · marketing | ROUTE · clear | HOLD · marketing |
| C3 | UNKNOWN · unknown | HOLD · all | HOLD · all |

The prior policy misses the full stop on C1 and marketing stop on C2. The proposed policy captures both, with an unnecessary hold on C2. C3 is unscored. Of two scored cases, exact disposition is 1/2 for both, restriction agreement is 0/2 then 2/2, and joint agreement is 0/2 then 1/2. The lead should adjudicate the route rule on C2. These three cases cannot establish a production gain.

## When to stop

Do not generate a substitute reference label. Stop scoring on missing predictions, duplicated cases, changed versions or evaluation leakage. Keep this review internal. No send, enrollment, CRM edit or purchase is authorized.
