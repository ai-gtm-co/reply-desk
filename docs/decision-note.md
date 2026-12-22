# What should the team do with a correction and a contact stop?

**Keep the stop active.** The 18-thread exercise contains nine held threads. Four known stop cases refer to three known contacts. The exact contact count remains unknown because the evidence is incomplete.

## Run the first decision

From the repository root, run these commands one at a time with the [documented runtime](../README.md). They create a new folder of fictional data next to the checkout. Use an empty destination. Leave the first folder unchanged for comparison.

```sh
node handoff.mjs --init ../reply-desk-input
node handoff.mjs --folder ../reply-desk-input
```

Expect **`HOLD` (exit 3)**. Check the [first decision](example-decision.json) before interpreting a nonzero exit. The program cannot authorize an operational change.

## Change one thing

Create a second copy of the practice data.

```sh
node handoff.mjs --init ../reply-desk-second
```

Leave out the final event in `events.csv`. Preserve the original plans, identity register and case list.

```sh
node handoff.mjs --folder ../reply-desk-second
```

Expect **`HOLD` (exit 3)**. The count of uncertain cases increases. Keep previously established stops in force while the channel owner checks the missing evidence. A quote request does not authorize a marketing message. Compare the [second decision](changed-decision.json) with the first. An invalid or unverified input supplies no decision amounts.

## Take it to the owner

**Revenue operations and channel owner** · Record the corrected quantity, timing, prior CRM revision and the exact channel restriction. The selected time controls both exports. A filter changes the screen while Queue and Fields may export hidden rows. Keep both files private.

Keep this note in the approved internal system. Use a reference to restricted evidence instead of copying rows into the note.

| Record | What the next person needs |
| --- | --- |
| Decision | The request, scope and action still blocked |
| Evidence | Source revision, cutoff with timezone and private reference |
| Accountability | Responsible owner, original deadline and next review time |
| Resolution | Decision, approving person, time and a way to check the result |

## Check the next cycle

Count opt-out cases and distinct confirmed contacts separately. Reconcile the unresolved identities before reporting a coverage rate. Sample proposed field changes against the most recent buyer correction.

[Map your data](bring-your-data.md) · [Operating limits](operator-guide.md) · [Return to Reply Desk](../README.md)
