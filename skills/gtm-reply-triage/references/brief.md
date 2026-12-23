# Mixed reply triage handoff

**For inbound operations and the contact preference owner**

Use $gtm-reply-triage to separate a quote request, support issue and opt-out across the supplied threads. Give each duty an owner without contacting anyone.

## Minimum evidence

| Evidence | Fields to request |
| --- | --- |
| Identity | Case, person, account and thread keys, confidence in the association |
| Event | Source ID, motion, event time, receipt time and coded intent |
| Restriction | Subject, scope, effective time, current status and independent confirmation |
| Existing task | Accountable owner, original deadline and closure evidence |

## What to return

One line per duty with the case, motion, source, next internal check, accountable owner, due time and closure evidence. Mark missing deadlines as unknown. End with a separate line giving the strongest restriction across related threads.

## Worked handoff

This is a fictional decision.

At 10:00 UTC, P8 has a quote request in thread T1, a later marketing stop in T1 and an open billing issue in T2. The two threads share a verified person key.

| Case and motion | Evidence | Review owner and due time | What would close the duty |
| --- | --- | --- | --- |
| Q-101 · sales | E1 · person requested | Seller S2, 13:00 UTC | Human reviews the quote request and permitted response scope |
| Q-101 · marketing | E2 · campaign stop | Preferences, due time unknown | Readback confirms every affected enrollment is suppressed |
| Q-109 · service | E3 · invoice query | Billing B1, 11:00 UTC | Billing owner accepts the handoff under the original deadline |

**Active restriction** · Marketing contact is blocked across both threads. Suppression is still unconfirmed. No reply was sent.

## When to stop

If identity or stop scope is uncertain, hold outreach, retain the restriction task and ask the preference owner to resolve the ambiguity. Keep this review internal. No send, enrollment, CRM edit or purchase is authorized.
