# Campaign diagnosis handoff

**For the growth and sales operations leads**

Use $gtm-campaign-diagnosis to explain why campaigns with the same reply rate produced different numbers of reviewable buyer requests and attended meetings.

## Minimum evidence

| Evidence | Fields to request |
| --- | --- |
| Cohort | Campaign, contact, enrollment ID, cohort date, horizon and complete-through time |
| Delivery | Receipt ID, event type, time and reconciliation status |
| Reply | Source and thread IDs, coded intent, referral certainty and restriction scope |
| Appointment | Booking ID, linked request, booked time, cancellation and held status |

## What to return

Give one row per campaign and name the common denominator. Separate unlinked events, immature contacts and unknown outcomes. Report the first observed difference, the accountable team and the evidence to collect before changing a campaign.

## Worked handoff

This is a fictional decision.

Both campaigns have six mature, confirmed deliveries and two replies inside the same seven-day window. Counts are distinct contacts within each measure.

| Campaign | Enrolled | Open | Mature | Delivered | Unresolved delivery | Replied | Direct | Reviewable | Linked bookings | Held |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 7 | 1 | 6 | 6 | 0 | 2 | 1 | 1 | 1 | 1 |
| B | 8 | 2 | 6 | 6 | 0 | 2 | 0 | 0 | 0 | 0 |

Both reply rates are 2/6. A includes an automatic reply and one quote request. B includes a service need and an unresolved referral. The first difference is a direct request, 1/6 versus 0/6. Sales operations should reconcile B’s referral and one unlinked booking before anyone credits the copy.

## When to stop

If coverage differs, show comparable counts only. Keep a booking without a source link separate. Descriptive differences cannot establish lift. Keep this review internal. No send, enrollment, CRM edit or purchase is authorized.
