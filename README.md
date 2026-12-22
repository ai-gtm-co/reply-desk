<h1><picture>
  <source media="(max-width: 600px)" srcset="docs/cover-small.svg">
  <img src="docs/cover.svg" width="1200" alt="Reply Desk · A buyer corrects 41 seats to nine. The proposed plan changes and a marketing stop remains. Fictional example.">
</picture></h1>

[**Start here**](#work-the-first-two-minutes) &nbsp; · &nbsp; [Inbox to CRM](docs/inbox-to-crm.md) &nbsp; · &nbsp; [Compare two decisions](docs/decision-note.md) &nbsp; · &nbsp; [Use your data](docs/bring-your-data.md) &nbsp; · &nbsp; [Operator guide](docs/operator-guide.md) &nbsp; · &nbsp; [Data dictionary](INPUTS.md) &nbsp; · &nbsp; [Offline walkthrough](Review.html)

**A buyer wants a quote, corrects the order and opts out of campaigns.** A single inbox label loses two decisions. Review the proposed CRM changes, the evidence behind them and the marketing stop together.

## Work the first two minutes

Open [Reply-Desk.html](Reply-Desk.html) from the extracted folder. It runs offline. Search for **Q-101** and switch the time between **09:15** and **10:00 UTC**.

- At 09:15, 41 seats and single sign-on require Scale.
- A correction received at 09:36 changes the count to nine. Single sign-on still matters. Team now fits at $159 per month. The $261 difference is illustrative list pricing.
- Expand **Source history**. Compare event time with receipt time. The campaign stop still applies when revisiting the early view. Find the same person's billing request in **Q-109**.

The final queue contains 18 fictional threads. Nine need resolution, four have field proposals and five need internal routing. No message is sent, no enrollment changes and no CRM property is written.

## Reproduce the review

Extract the whole ZIP or clone the repository. From its root, run the example with Node.js 22. No packages, keys or account needed.

~~~sh
node try-case.mjs
~~~

The [exercise](try-case.mjs) checks the expected decision, a failure and its repair. Exit 0 means the checks passed. Add `--json` for the underlying figures.

## Which plan still fits

<picture>
  <source media="(max-width: 640px)" srcset="docs/decision-small.svg">
  <img src="docs/decision.svg" width="940" alt="Scale at 41 seats lists for $420 per month. At nine seats Team fits at $159. Both include SSO. Fictional example.">
</picture>

*Fictional data.* [Open Review.html locally to compare three decisions](Review.html) · [Inspect the numbers](docs/result.json)

The command revokes a source in memory. Both affected threads must be held and the field export must withhold that source. It then reloads the original fictional inputs.

```sh
node run.mjs review example 2026-12-15T09:15:00Z
node run.mjs queue example
node run.mjs fields example
node run.mjs score example
```

## Pick a procedure

| Decision | Guide |
| --- | --- |
| Separate a price request from an opt-out | [Reply triage](skills/gtm-reply-triage/SKILL.md) |
| Identify a property change that the buyer actually supported | [Deal suggestions](skills/gtm-deal-suggestions/SKILL.md) |
| Find the lowest listed price that meets the evidence | [Plan fit](skills/gtm-plan-fit/SKILL.md) |
| Compare campaigns with the same reply rate | [Campaign diagnosis](skills/gtm-campaign-diagnosis/SKILL.md) · [Open the comparison](Campaigns.html) |
| Decide which disagreements call for retraining | [Review calibration](skills/gtm-review-calibration/SKILL.md) |

## Try an ambiguous reply

Find **Q-113**. Does 32 refer to seats or people attending a demo? Change the interpretation in the page. One answer calls for review of a property. The other sends the case to a person without changing seats. The [scoring example](results/score.json) intentionally leaves a disagreement. The labels are fictional and cannot establish accuracy on a team's inbox.

Read [the input contract](INPUTS.md) and [operator procedure](OPERATIONS.md) before using a permitted, coded export. Keep message bodies and direct identifiers out. A local suppression task cannot verify a live opt-out or grant contact permission.

## Review a folder

Four known stop cases concern three contacts. One thread has incomplete coverage. This is the fictional input for the folder command.

~~~sh
node handoff.mjs --example
~~~

Expect `HOLD` and exit 3. Enforce known stops. Keep uncertain threads on hold and reconcile the missing contact evidence.

[Set up your own folder](docs/bring-your-data.md) · [Expected summary](docs/example-decision.json) · [Change one condition](docs/changed-decision.json) · [Command reference](workflow.json)

## In the next review

Count opt-out cases and distinct confirmed contacts separately. Reconcile the unresolved identities before reporting a coverage rate. Sample proposed field changes against the most recent buyer correction.

[Compare both results and prepare the owner’s decision note](docs/decision-note.md)

## Scope and feedback

Version 0.3.0. All worked records are fictional. See the [rights notice](LICENSE). This edition adds no project-wide open-source license. Open [Handbook.html](Handbook.html) locally to search the guides. On GitHub, HTML links display source code. Keep operational records outside the checkout. [Safe use and reporting](SECURITY.md) · [Reproduce a discrepancy](CONTRIBUTING.md)

[Files also available in Revenue Skills](docs/shared-materials.md) · [Type and illustration notices](docs/design/README.md)
