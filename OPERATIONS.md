# Who does what next?

[Desk](Reply-Desk.html) · [File contract](INPUTS.md) · [Back to the guide](README.md)

## At the start of a shift

The export owner confirms the roster and timestamps. The source steward confirms the allowed reader, purpose, edition and expiry independently. The desk operator reviews each open duty. Keep the same owner and deadline while an exception moves between teams. If the upstream controls cannot establish completeness, stop and obtain a reliable export.

| Event | Internal handoff | Closure evidence |
|---|---|---|
| Any opt-out | Marketing operations, keyed by contact and channel | Current suppression receipt from every affected system. The desk has no write path. |
| Request for a person | Sales or support owner | A named person acknowledges the handoff and deadline. |
| Billing or technical need | Service owner, separately from sales | Service case linked to the correct account. |
| New or corrected qualification | Deal owner | Re-read the current property revision, buyer source and intended unit. Preserve a rep’s intervening change. |
| Missing relationship, competing correction or hidden statement | Data steward | An independent association, accessible replacement or explicit clarification closes the gap. |

A campaign hold and a service request can travel together. Avoid forwarding a raw thread or identifying a referred person in an export. A request for sales help does not settle contact permissions.

## Map a CRM export

Choose one workspace and a current review time. Use pseudonymous IDs. Keep the mapping to the source system in the authorized environment. Record IDs are often long integers. Treat them as text.

| Source concept | Local mapping | Frequent mistake |
|---|---|---|
| Deal and associated records | One case, one confirmed deal, one account and one contact | Choosing whichever company shares a domain |
| Property history | Current seats and single sign-on with **separate** revision keys | Using a deal-wide modification date as proof of a field’s version |
| Call, note or email | One coded statement per row with source edition and two times | Feeding an entire message or treating email headers as proof |
| Owner and next action | Existing owner key and original due time | Restarting the deadline at import |
| Campaign restrictions | Current cross-thread block plus dated stop evidence | Treating a marketing opt-out as a closed billing case |
| Independent source list | One register entry per expected statement | Deriving the expected list from the events file itself |

If an export lacks a property revision, request an independently versioned snapshot. Do not invent a version key. Preserve the original raw export in its approved environment. The supplied CSVs are an intermediate schema, not native provider exports.

## Fit the review into an existing workflow

For a supervised automation workflow, place a bounded export before this review and keep side effects downstream of human approval. The provided commands run locally without an automation service.

1. Materialize a dated snapshot and independent roster. Assign one batch owner and one policy version.
2. Run the review. A nonzero command exit closes the whole intake for correction. A row-level hold keeps other complete cases visible.
3. Partition internal work by `tasks`. Key the suppression check by contact across affected threads. Keep each owner’s original due time and retain the source evidence needed for a manual correction.
4. Compare the field and current authority again immediately before any separately authorized change. On lost acknowledgement, inspect the authoritative receipt. An uncertain action remains owned. Never infer success from the absence of a reply.
5. Match attended meetings to independent appointment records before attributing results. In the fictional second campaign, B3 has an appointment and no linked thread. Preserve the event and investigate the gap.

No tokens, destination URLs, external agent, live trigger or write node are included.

## Label without showing predictions

An evaluation coordinator retains the original case IDs and assigns whole accounts to build or holdout before development. Freeze the five input files and who may review them. Use a fresh folder containing only those files. Use a new destination with an existing private parent. This command writes UTF-8 directly on Windows, macOS and Linux. It refuses an existing destination.

```sh
node prepare.mjs example new-review
```

The `reviewer` folder contains `facts.json` and blank `labels.csv`. The `comparison` folder has a separate `baseline.csv` template. Keep these roles separate. Nothing leaves the computer. Check folder access with your administrator before sharing.

To inspect any of the three pieces on standard output, use these commands separately.

```sh
node run.mjs blind example
node run.mjs labels example
node run.mjs baseline example
```

Give a reviewer only the facts from `blind` and the empty label sheet. Give the existing-process operator the baseline template separately. Withhold the desk, outputs, split labels, worked labels and comparison report. A reviewer who has already seen the demo cannot supply a blind judgment of that demo.

Ask for a disposition and an independent restriction choice. Collect a brief coded reason. Keep ambiguity, missing evidence and abstentions explicit. Save the completed sheets as `labels.csv` and `baseline.csv` alongside the five matching inputs. Then run `node run.mjs score FOLDER`. The batch digest binds the five input files. It does not prove who assigned a label or whether the holdout is fresh.

Reconcile missed restrictions first. Review unnecessary proposals and false holds separately. A reason repeated across at least two accounts appears in `repeated`. Use a fresh population after any policy or coding change. The CLI preserves the caller’s files and keeps no cross-run history. The coordinator must record prior use, labor, ownership and authorization independently.

For an adoption decision compare staff minutes, rework, harm and abandonment over at least one repeat cycle. Keep the current process if the replacement cannot justify its additional work.
