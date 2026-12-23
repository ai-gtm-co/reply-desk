# Deal field suggestions handoff

**For the deal owner and CRM steward**

Use $gtm-deal-suggestions to review the proposed changes against the buyer corrections and current field revisions. Tell me what to keep, hold or propose.

## Minimum evidence

| Evidence | Fields to request |
| --- | --- |
| Association | Case, person, account, thread and deal IDs |
| Source | Event ID and version, speaker role, observation, receipt, current access and any superseded claim |
| Property | Field name, current value, current revision and revision used when the proposal was prepared |
| Review | Decision time, reader, permitted purpose, owner and original deadline |

## What to return

For each property, give the current value and revision, supported value, source version, both timestamps, disposition and reason. Identify which unrelated commitments still stand. Name the next read and its owner.

## Worked handoff

This is a fictional decision.

At the 10:00 UTC cutoff, E7 and E8 are both readable buyer evidence for D4. E7 supports 41 seats and single sign-on. E8 changes only the seats to nine.

| Property | Current | Supported | Source · observed / received UTC | Disposition |
| --- | --- | --- | --- | --- |
| Seats | 12 at r8 | 9 | E8 v1 · 09:19 / 09:36 | Hold. The proposal used r7 and a seller has edited the field since then. |
| Single sign-on | Required at r4 | Required | E7 v1 · 09:12 / 09:15 | Keep. E8 leaves the requirement intact. |

Seller S4 should reconcile the seat count against r8 before the existing 14:00 UTC deadline. At 09:30 the correction was unavailable. Preserve that earlier record.

## When to stop

Hold ambiguous deal links, unavailable evidence, unsupported values and stale revisions. A newer message alone cannot authorize a write. Keep this review internal. No send, enrollment, CRM edit or purchase is authorized.
