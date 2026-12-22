# Bring your own data

[Overview](../README.md) · [Operator guide](operator-guide.md) · [Workflow contract](../workflow.json) · [Decision schema](decision.schema.json)

**Revenue operations and channel owner** · Count distinct stops, held cases, proposals and internal routing before follow-up.

[Map the files](#input-map) · [Read the decision](#what-to-take-to-the-meeting) · [Run the supplied case](#reproduce-the-supplied-decision)

## Set up a separate folder

Use Node.js 22.18 from the root of a complete copy. The commands use the standard library. No service or package installation is required.

Run both lines once unchanged to practice. The first creates a new sibling folder containing fictional inputs. The second reads that folder and returns the same decision in supplied mode. A copied example is still fictional.

~~~sh
node handoff.mjs --init ../reply-desk-input
node handoff.mjs --folder ../reply-desk-input
~~~

Work in an approved private location. Keep originals read-only. Collect one complete, authorized cut and replace the examples together. Use opaque IDs wherever the contract permits. Keep credentials and unrelated records out.

## Input map

| File relative to the new folder | Example in this project |
| --- | --- |
| `cases.csv` | [example/cases.csv](../example/cases.csv) |
| `events.csv` | [example/events.csv](../example/events.csv) |
| `control.csv` | [example/control.csv](../example/control.csv) |
| `plans.csv` | [example/plans.csv](../example/plans.csv) |
| `register.csv` | [example/register.csv](../example/register.csv) |

Use one workspace with opaque IDs. A single person can have several cases. Route each case while reconciling campaign stops by contact. Keep the message text and personal contact details out of the folder. Optional campaign and calibration tables have separate tools.

**Change one thing in a practice copy.** Remove the last event from a practice export and leave its control intact. Held threads rise from nine to ten. The exact contact count stays unknown.

[See the changed decision](changed-decision.json) · Expected state `HOLD`.

## What to take to the meeting

**Revenue operations and channel owner** — Compare `known_stop_cases` with `known_stop_contacts`. Several threads can belong to one person. Check `stop_coverage` before treating any contact as clear.

Confirm each stop with the channel owner and separate internal routing from follow-up permission.

| What the command checks | What the owner still needs to establish |
| --- | --- |
| Five coded CSVs at the control cut | Message body interpretation |
| Review population | Whether the provider honored a stop |
| Stop cases and distinct contacts | Authorization to contact a buyer |

Read the two columns independently. They list the scope of the review and the questions outside it.

## Save the decision privately

Append `--save` and a new path outside the project to an example or folder run. For a separate receipt from the practice folder, run the line below.

~~~sh
node handoff.mjs --folder ../reply-desk-input --save ../reply-desk-decision.json
~~~

The result contains a state, an owner, the scope of the check and the next action. Completed checks also include facts and a fingerprint of the input bytes, controls, workflow and edition. A match supports repeatability. It cannot authenticate the person or system that supplied the files.

| Exit | Meaning | Owner action |
| --- | --- |
| 0 | REVIEW or successful setup | Read the evidence before approving any change. |
| 3 | HOLD | Keep the restriction in force. Follow the next action. |
| 4 | UNVERIFIED | Reacquire missing, changed or out-of-scope evidence. |
| 2 | INVALID or command error | Check the parameters, formats and output path. Ignore any incomplete output. |

Check the five CSV headers, event IDs, scope, permissions and independently supplied control totals.

A completed replay and a decision answer different questions. The replay can pass while the decision is HOLD. Missing evidence can also cause a parser to reject a file. Treat every nonzero status as a stop.

## Reproduce the supplied decision

~~~sh
node handoff.mjs --describe
node handoff.mjs --example
~~~

**HOLD** · Four known stop cases concern three contacts. One thread has incomplete coverage.

There are 18 threads. Nine holds, four proposals and five internal routes partition that set. One person may have multiple cases. The exact stop count stays null until every thread has coverage. Enforce the known stops immediately.

[Inspect the fictional decision](example-decision.json). Enforce known stops. Keep uncertain threads on hold and reconcile the missing contact evidence.

## Local operating limits

- Only the named files are read from the input folder. Extra files are ignored. Use regular local files, up to 8 MiB each and 32 MiB combined. Individual engines can impose tighter limits.
- Review runs use a temporary local copy and reread the named inputs before returning facts. Use an approved temporary directory. An interrupted run can leave temporary files.
- Keep amounts in the reported currency and unit. Never add overlapping exposure across reports. A missing value is unknown.
- Keep the receipt private. It can expose commercial values even without raw rows. Recheck source freshness, permissions and earlier decisions before taking action. No command here sends, writes back to a provider or grants approval.

[Privacy and reporting](../SECURITY.md) · [Type and illustration notices](design/README.md)
