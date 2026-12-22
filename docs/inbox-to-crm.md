# Inbox to CRM

**A buyer can change a quote and opt out of campaigns in the same reply.** This exercise separates the proposed CRM edit, the internal handoff and the marketing stop. It runs on coded fictional events. It sends no messages and writes no CRM records.

[Reply Desk](../README.md) · [Input dictionary](../INPUTS.md) · [Run on approved exports](bring-your-data.md)

## Reconstruct one buyer’s timeline

Open [Reply-Desk.html](../Reply-Desk.html) from the extracted folder. Search for **Q-101**. Compare the queue at 09:15 and 10:00 UTC, then expand **Source history**.

| Evidence | Internal decision | What stays protected |
| --- | --- | --- |
| At 09:15 the buyer needs 41 seats and single sign-on | Keep Scale as the proposal at that cut | The early view cannot authorize a campaign |
| A correction received at 09:36 reduces the count to nine | Recheck single sign-on and prepare Team at $159 per month | Preserve the earlier evidence and its receipt time |
| A marketing stop applies to the buyer | Enforce the known stop and check the matching contact on Q-109 | A separate billing request cannot clear the stop |

The $261 monthly difference uses illustrative list pricing. A seller still needs to verify the commercial terms.

## Reconcile the whole queue

Run the following from the repository root with Node.js 22.18.

~~~sh
node handoff.mjs --example
~~~

Expect `HOLD` and exit code 3. In the [saved decision](example-decision.json), nine held cases, four proposals and five internal routes account for all 18 threads. The eight mixed requests overlap those groups. Adding them to the queue total would count work twice.

Four known stop cases belong to three distinct contacts. One thread still has incomplete evidence. Keep `exact_stop_contacts` null, enforce the known stops and assign the uncertain match to an owner.

## Before a CRM handoff

Capture the thread ID, stable contact ID, source event, receipt time, current value, proposed value, stop scope and reviewer. Check the current record again before acting. A newer correction or a missing identity link puts the proposal back in review. Confirm suppression in the sending system separately.

[Change one piece of evidence](decision-note.md) to see how an extra uncertain thread changes the proposed work.
