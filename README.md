<h1><picture>
  <source media="(max-width: 600px)" srcset="docs/cover-small.svg">
  <img src="docs/cover.svg" width="1200" alt="Reply Desk · Turn a buyer reply into a CRM review that respects opt-outs.">
</picture></h1>

**A buyer asks for pricing, corrects the order and opts out of campaigns in one reply.** Separate the proposed CRM edit, the internal handoff and the contact restriction. A single inbox label loses two of those decisions.

```sh
node handoff.mjs --example --brief
```

**HOLD (3).** Four cases carry a stop and nine need resolution. Review each contact's restrictions before acting on a pricing request. Run locally with Node.js 22.18.

[Agent starter](docs/starter.md) · [CSV templates](docs/export-fields.md) · [Map exports and run an agent review](docs/agent-run.md) · [Compare runs](docs/agent-run.md#compare-two-reviews)

[**Use your data**](#use-your-own-data) &nbsp; · &nbsp; [Agent handoffs](#pick-a-procedure) &nbsp; · &nbsp; [Output JSON](docs/example-decision.json) &nbsp; · &nbsp; [Inbox to CRM](docs/inbox-to-crm.md) &nbsp; · &nbsp; [Reply rules](engine.mjs)

| Three decisions from one inbox | What to expect |
| --- | --- |
| **Bring** | Five linked CSVs of coded reply events, cases, plans, review controls and the source register. Raw emails require interpretation first. |
| **Read** | Counts of held threads, proposed field changes, internal routes and known contacts with a stop. |
| **Revenue operations and channel owner** | Enforce confirmed stops in the sending system. Keep uncertain matches on hold and verify the destination record before applying a proposal. |

Run `node handoff.mjs --example --brief` for a short decision with the example files. Add `--brief` to your `--folder` command for the same view of a private export. The saved JSON keeps the exact values for reconciliation.

## Which plan still fits

In the fictional thread, the buyer corrects 41 seats to nine. The recommended plan changes. The marketing stop remains.

<picture>
  <source media="(max-width: 640px)" srcset="docs/decision-small.svg">
  <img src="docs/decision.svg" width="940" alt="Scale at 41 seats lists for $420 per month. At nine seats Team fits at $159. Both include SSO. Fictional example.">
</picture>

[Open Review.html locally to compare three decisions](Review.html) · [Inspect the numbers](docs/result.json)

## Work the first two minutes

Open [Reply-Desk.html](Reply-Desk.html) from the extracted folder. It runs offline. Search for **Q-101** and switch the time between **09:15** and **10:00 UTC**.

- At 09:15, 41 seats and single sign-on require Scale.
- A correction received at 09:36 changes the count to nine. Single sign-on still matters. Team now fits at $159 per month. The $261 difference is illustrative list pricing.
- Expand **Source history**. Compare event time with receipt time. The campaign stop still applies when revisiting the early view. Find the same person's billing request in **Q-109**.

The final queue contains 18 fictional threads. Nine need resolution, four have field proposals and five need internal routing. No message is sent, no enrollment changes and no CRM property is written.

## Which proposed changes survive a missing reply?

Fictional replay with one change to the input.

| Event export | All events | Last event omitted |
| --- | --- | --- |
| Held threads | 9 of 18 | 10 of 18 |
| Proposed changes | 4 proposals | 3 proposals |
| Review | [HOLD](docs/example-decision.json) | [HOLD](docs/changed-decision.json) |

Recover the missing event before releasing the extra thread. Four known stop cases still refer to three known contacts. Treat the full suppression count as unknown.

[Reproduce the change](docs/bring-your-data.md) · [Copy an agent prompt](docs/starter.md) · [See the outbound route](https://github.com/ai-gtm-co/revenue-skills/blob/main/docs/routes.md#outbound)

## Review proposed follow-ups against opt-outs

**Bring these records.** Exports of cases, plans, reply events, the register and control totals at the same cutoff. [Field map](docs/bring-your-data.md#input-map) · [Next review](https://github.com/samuelgtm/sales-claim-checker)

From this checkout, use Python 3.12 and Node.js 22.18 or newer. Create `../packets` once in a private folder outside Git. The first command creates a fictional packet. [Preflight](docs/agent-run.md#check-the-packet-before-review) checks the inputs. The last command checks that the same files reached the decision.

~~~sh
python -I -B -S agent.py init ../packets/reply-desk
python -I -B -S agent.py preflight ../packets/reply-desk --save ../reply-desk-ready.json
python -I -B -S agent.py run ../packets/reply-desk --expect ../reply-desk-ready.json --save ../reply-desk-decision.json
~~~

**Expected result · `HOLD`.** Nine threads need a hold and three distinct contacts have known stops. Reconcile the missing replies before clearing the queue. A business hold exits with code 3.

For a real review, build a separate packet from one authorized export set. Replace every sample file together and use fresh output names. The required paths inside `reply-desk/` are `cases.csv`, `control.csv`, `events.csv`, `plans.csv`, `register.csv`.

<details>
<summary>Open this review in Revenue desk</summary>

Use the matching [Revenue Skills installation](https://github.com/ai-gtm-co/revenue-skills/blob/main/docs/team.md) alongside this checkout. Start here, then switch into the sibling directory.

~~~sh
cd ../revenue-skills
python -I -B -S gtm.py workspace ../packets --out ../reply-desk-cut
python -I -B -S gtm.py run-all ../reply-desk-cut --exports ../packets --only reply-desk --out ../reply-desk-checks
python -I -B -S gtm.py dashboard ../reply-desk-cut --run ../reply-desk-checks --out ../reply-desk-desk.html
~~~

Open the local HTML file and select **Reviews** for the finding, next step and reviewer. Keep `reply-desk-checks/run.json` with the source cut. The [complete outbound review](https://github.com/ai-gtm-co/revenue-skills/blob/main/docs/team.md#outbound) requires the other packets too.

</details>

## Use your own data

Use Node.js 22.18 in the project root. Start in a private workspace with a new sibling folder. The first command creates sample files. The second reads that folder locally.

~~~sh
node handoff.mjs --init ../reply-desk-input
node handoff.mjs --folder ../reply-desk-input
~~~

Keep the original export read-only. Follow the [input map](docs/bring-your-data.md#input-map) to replace the sample files together for one authorized review. Run only the `--folder` command again. Keep the inputs and results outside Git.

**Read the result.** Compare `known_stop_cases` with `known_stop_contacts`. Several threads can belong to one person. Check `stop_coverage` before treating any contact as clear.

[Operator guide](docs/operator-guide.md) · [Decision schema](docs/decision.schema.json) · [Save the decision privately](docs/bring-your-data.md#save-the-decision-privately)

## Review a folder

The folder command uses fictional inputs for this run. Four known stop cases concern three contacts. One thread has incomplete coverage.

~~~sh
node handoff.mjs --example
~~~

Expect `HOLD` and exit 3. Enforce known stops. Keep uncertain threads on hold and reconcile the missing contact evidence.

[Set up your own folder](docs/bring-your-data.md) · [Expected summary](docs/example-decision.json) · [Change one condition](docs/changed-decision.json) · [Command reference](workflow.json)

## Reproduce the review

From the project root, use Node.js 22.18 to run the fictional case locally.

~~~sh
node try-case.mjs
~~~

The [exercise](try-case.mjs) checks the expected decision, a failure and its repair. Exit 0 means the checks passed. Add `--json` for the underlying figures.

The command revokes a source in memory. Both affected threads must be held and the field export must withhold that source. It then reloads the original fictional inputs.

```sh
node run.mjs review example 2026-12-15T09:15:00Z
node run.mjs queue example
node run.mjs fields example
node run.mjs score example
```

## Pick a procedure

Give an agent the entire folder for a single procedure. It can prepare the evidence and a proposed handoff without access to the inbox. Each folder includes `SKILL.md` and a worked `references/brief.md`. A human owns the decision.

> Use $gtm-reply-triage to review the coded events in this thread. Separate the quote request from the billing issue and the marketing stop. Give each duty an owner, original deadline and closure evidence. Do not send a reply.

[Read the worked handoff](skills/gtm-reply-triage/references/brief.md) · [Install these skills from Revenue Skills](https://github.com/ai-gtm-co/revenue-skills/blob/main/docs/agents.md)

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

## In the next review

Count opt-out cases and distinct confirmed contacts separately. Reconcile the unresolved identities before reporting a coverage rate. Sample proposed field changes against the most recent buyer correction.

[Compare both results and prepare the owner’s decision note](docs/decision-note.md)

Use [the five reply procedures](https://github.com/ai-gtm-co/revenue-skills/blob/main/docs/reply-guides.md) for the human interpretation step. Keep the evidence for restrictions separate from the request for service.

## Scope and feedback

Version 0.4.0 includes the standalone handoff guides. All worked records are fictional. [MIT license](LICENSE) · [Scope and exclusions](NOTICE.md). Open [Handbook.html](Handbook.html) locally to search the guides. On GitHub, HTML links display source code. Keep operational records outside the checkout. [Safe use and reporting](SECURITY.md) · [Reproduce a discrepancy](CONTRIBUTING.md)

[Files also available in Revenue Skills](docs/shared-materials.md) · [Type and illustration notices](docs/design/README.md)

## Start with the actual reply

```sh
node reply-evidence.mjs example/reply --brief
node reply-evidence.mjs example/reply --confirm example/confirmation.csv --save ../confirmed.json --brief
```

The buyer corrects 41 seats to 14, needs SSO and asks to stop marketing. A quoted 95-seat request stays out. The first command returns HOLD (3) pending a reviewer. The second uses a fictional confirmation, passes the reviewed fields to the desk and keeps marketing blocked. [Prepare a private reply](INPUTS.md#one-authorized-message) · [Check the resulting draft claims](https://github.com/samuelgtm/sales-claim-checker#check-a-draft-against-a-buyer-reply)
