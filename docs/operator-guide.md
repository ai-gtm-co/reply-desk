# Review a reply without losing the opt-out

[Overview](../README.md) · [Open the desk locally](../Reply-Desk.html) · [Input contract](../INPUTS.md) · [Operator procedure](../OPERATIONS.md)

**Decision owner** — Marketing operations verifies the stop across affected systems. The account owner reviews the price request. The data steward reviews a property change against the latest CRM revision. One person can own more than one task. Completion of one task never closes the others automatically.

## Trace Q-101 in the supplied files

| Evidence | What the desk knew | What a person should do |
| --- | --- | --- |
| [E101-2](../example/events.csv) | 41 seats at 09:02 UTC, based on seat revision S1. | Keep the cited value for the early view. |
| E101-3 | Single sign-on is required, based on revision A1. | Preserve this independent requirement. |
| E101-5 | The buyer changed the count at 09:19. The desk received it at 09:36. | At 10:00 replace the quantity alone. The earlier view still shows 41. |
| [Current control](../example/cases.csv) | The marketing restriction follows this contact across threads. | Preserve the restriction when reviewing the separate Q-109 billing request. |

A current access check applies even when looking at an earlier business decision. Otherwise an old snapshot could reveal evidence that a reviewer is no longer allowed to read.

## Check the plan, then the unit

The [example price list](../example/plans.csv) has Starter at $49, Team at $159 and Scale at $420 per month. Starter supports ten seats but lacks single sign-on. Team supports twenty with sign-on. Only Scale supports 41. At nine seats Team becomes the least expensive qualifying option. This is a list-price comparison before tax, contract commitments or discounts.

Find Q-113 in the viewer. Choose **What if 32 means attendees?** A quantity referring to people at a meeting does not establish purchased seats. Route the ambiguity to an owner instead of writing a number to a deal.

## Work from a coded export

Keep raw mail out of the folder. Recreate the [five core tables](../INPUTS.md#five-core-files) with stable, opaque contact and thread keys. Keep the independent permission register separate from the evidence author. Preserve revisions, replacements and receipt times. Validate the example first.

```sh
node run.mjs review example 2026-12-15T09:15:00Z
node run.mjs review example 2026-12-15T10:00:00Z
node run.mjs fields example
node run.mjs campaign example
```

Replace `example` with the approved local directory. Put generated output somewhere protected outside version control. A successful process can still contain held cases. Inspect the case decision and stop separately.

| Exception | Response |
| --- | --- |
| A rep edited the property after the buyer's quoted revision | Read the current value. Never overwrite a concurrent edit. |
| A source expires or is revoked | Withhold affected citations and linked work until a new authorized review. |
| Two corrections disagree | Preserve both source references. Ask which statement supersedes the other. |
| A campaign has incomplete observation time | Keep partial outcomes separate until coverage matures. |

## Record the next decision

> Q-101 needs a human quote review for nine seats with single sign-on. Retain the campaign stop across Q-101 and Q-109. Check the seat revision and obtain a current suppression receipt. No external action has been taken.

For an evaluation, have a separate reviewer label cases without seeing suggestions. Freeze the account split and current process first. Record the disputed and unscorable cases alongside any score. [Follow the blind procedure](../OPERATIONS.md#label-without-showing-predictions).
