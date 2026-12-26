# Prepare a coded export

[Example control sheet](example/control.csv) · [Operator procedure](OPERATIONS.md) · [Back to the guide](README.md)

Start with copies of the five core CSVs in a new private directory. In the desk choose **Open CSVs** and select all five together. For command-line work substitute the directory for `example`. The two optional pairs below are read only by their named commands.

Use one workspace per batch. Supply stable opaque IDs, structured statements and independently reviewed permissions. Exclude personal names, addresses, original text, unrestricted documents, secrets and raw CRM records. A local copy remains sensitive. The program has no authentication or retention service.

## File rules

Use UTF-8, commas and the exact headers, in any order. Each row is one line. Quoted codes are accepted. Cells cannot contain extra whitespace, embedded punctuation outside the specified identifiers, lists or formulas. IDs start with an ASCII letter or digit and may include dots, dashes and underscores, up to 64 characters. Duplicate IDs and case-only collisions within a key set stop import. Empty cells mean missing, never zero. Timestamps are UTC seconds such as `2026-12-15T09:36:00Z`. Use integer amounts and canonical digits without separators. Maximum 5 MB per file and 30,000 rows per table.

## Five core files

**[control.csv](example/control.csv)** has one row. `workspace` and `reader` identify the review. `first_cut` precedes `as_of`. The latter is also the current access and CRM check time. `case_count`, `event_count` and `plan_count` are the steward’s expected counts for cases, registered statements and plans. Limits are 3,000 cases, 30,000 registered statements and 100 plans. `currency` uses three uppercase letters and the price scale is always hundredths. Use a comparable two-decimal list-price basis.

**[cases.csv](example/cases.csv)** is the complete case roster at the current review time.

| Columns | Meaning |
|---|---|
| `case_id, account, contact, thread` | One unique case per thread. Use the same contact key on related threads. |
| `deal, association` | Use `matched` with one unique deal. Leave the deal blank for `missing` or `ambiguous`. Consolidate duplicate deal rows before intake. |
| `origin, owner, due_at` | Origin is `inbound` or `campaign`. Keep the existing owner key and due time. |
| `block` | Current status from the independent contact owner. Use `clear`, `marketing`, `all` or `unknown` consistently across a person’s threads. Clear means no recorded stop in this batch. It provides no permission. |
| `seats, seats_rev, sso, sso_rev` | Current seat count and single sign-on value. A value may be blank. Supply both revision keys, including when a property is currently empty. |
| `current_plan` | Optional exact plan key in the catalog. |
| `cohort` | `build` or `holdout`. Keep all rows for an account or contact in one cohort. |

**[register.csv](example/register.csv)** lists every expected statement, including unavailable ones. One `event_id` binds a `case_id` to a `source` and `edition`. Multiple statements may share a document version. Bind its author and restrictions consistently. `author` is `buyer`, `system` or `proxy`. `access` is `allowed`, `redacted` or `revoked`. Access requires the control `reader`, the `qualification` purpose and a current time strictly before `expires_at`. Supply a distinct independently assembled register. The software cannot prove its origin. Do not include restricted payloads in the events file.

**[events.csv](example/events.csv)** carries one permitted statement per registered `event_id`. Match `case_id, account, contact, thread, source, edition` exactly. `occurred_at` is the source time. `received_at` is the earliest time the statement was available. The latter governs replay and must lie between occurrence and the current cut, inclusive.

| Field | Value and comparison rule |
|---|---|
| `intent` | One of `quote`, `demo`, `human`, `billing`, `support`, `stop_campaign`, `stop_all`, `defer`, `decline`, `away`, `referral` or `ambiguous`. Separate simultaneous intentions into rows. Leave `replaces` and `base_rev` empty. |
| `seats` | Positive purchase quantity through 1,000,000. Use the seat property revision in `base_rev`. |
| `sso` | `yes` or `no`. Use the single sign-on property revision in `base_rev`. |
| `attendees` | Demo audience size. A positive count through 1,000,000 with blank `replaces` and `base_rev`. This supplies no purchase evidence. |

A correction points `replaces` to one earlier event in the same field and case. A missing predecessor, a fork or several independent current assertions stops interpretation. A newer time alone cannot supersede a conflicting assertion. An equal CRM value requires no proposal. A changed value requires the exact field revision before it can be proposed.

Current restrictions follow the contact even in an earlier view. A missing, restricted or mislinked statement withholds the affected thread’s contents. Related threads for that person also lose proposal eligibility until reconciled. An unexpected event outside the register stops the batch. The historical switch replays received statements against **today’s roster, access, blocks and CRM snapshot**. It cannot reproduce an older CRM database.

**[plans.csv](example/plans.csv)** contains `plan, seat_limit, sso, monthly_minor`. Use a distinct plan, positive capacity through 1,000,000, `yes` or `no` for single sign-on and a nonnegative fixed monthly price up to 9,999,999,999 hundredths. The comparison considers no promotions, annual terms, support or metered usage. The cheapest adequate tiers share first place in a tie.

## Optional campaign comparison

**[campaigns.csv](example/campaigns.csv)** defines each `campaign`, its expected `count` of distinct contacts, an elapsed `hours` window from submission and an inclusive `covered_through` cutoff. Confirm this cutoff independently for delivery, responses and appointments. Avoid comparing different windows.

**[enrollments.csv](example/enrollments.csv)** has one `member` and one `contact` per row. For this strict comparison a contact cannot appear twice across any campaigns. Use `campaign`, `sent_at`, `delivery` and `reported_at`. Delivery must be `delivered`, `bounce` or `unknown`. Only unknown has a blank report time. Use an exact `case_id` for an observed campaign response. Include every campaign-origin case once. Supply a unique `meeting` with `booked_at` and an optional `held_at`. Leave all three empty when there is no appointment. Bounces cannot carry appointments or responses in this comparison.

Count a contact only after the entire response window closes. Require a delivery report inside that window. Missing delivery evidence or unavailable reply evidence suppresses the rates. The numerator counts contacts, never messages. Any reply includes automated responses. Reviewable sales means a direct buyer request within the window with no current deal hold. Appointment counts are independent. A meeting without a linked response remains visible. Counts cannot identify causal lift.

## Optional evaluation

Create the two templates with [the blind-review procedure](OPERATIONS.md#label-without-showing-predictions). `batch` is the SHA-256 digest over the five core input names and normalized file contents. It changes if the order or coded content changes. Both sheets need exactly one row per case. Keep the original sheets as a record of the earlier run.

- [labels.csv](example/labels.csv) adds an authorized `reviewer`, `decision`, `stop` and coded `reason`. Valid decisions are `REVIEW`, `HOLD` or `ROUTE`, paired with `clear`, `marketing` or `all`. Use `UNKNOWN` paired with `unknown` for an unjudgeable case.
- [baseline.csv](example/baseline.csv) supplies the existing process’s disposition and stop for each case before the candidate is revealed. Use the same three substantive decisions and restriction levels.

The scorer reports build and holdout separately. Unknown reference rows remain in the population but leave the scored denominator. Exact agreement requires both disposition and restriction. Error counts can overlap. An explanation recurring on distinct accounts is a lead for investigation. The comparison is descriptive only.

## One authorized message

Use this narrow English-language reader for a single recent message, before the full batch workflow. It cannot determine intent in arbitrary prose. If the buyer's meaning is unclear, withhold the review and inspect the original thread with an authorized colleague. It sends no data or messages and makes no changes to a suppression list. Record restrictions in your authorized process even if the extraction fails.

1. Place [the five files](example/reply) in a private folder. Set one case, the actual plan catalog and a separate source grant. Use the original UTF-8 `message.txt` including line endings, up to 256 KiB. Match the SHA-256 supplied by your authorized export and verify the account, thread, buyer, purpose, reader, visibility and edition independently. Never upload a customer message or receipt to an issue.
2. Name count fields and literal English units in `fields.csv`. The extra `locations` count illustrates a review-only field. Only supported seats, SSO, attendee and intent fields reach the existing engine. Select purchase seats separately from demo headcount. Keep access dates and review cut in UTC seconds.
3. Run `node reply-evidence.mjs ../private-reply`. Expect HOLD. Inspect the original bytes for each proposed finding using zero-based `span.start` through `span.end` exclusive. No raw message is printed. The digest identifies that exact span. A clear correction marks the earlier value superseded. A quoted line beginning with `>` or a detected forwarded header is ignored. Check signatures, inline history, other languages, ranges and negations manually. Lexical rules can miss requests or flag harmless text.
4. Create your own [confirmation sheet](example/confirmation.csv) with one row per active candidate, exact basis and ID, one reviewer, time and `confirm` or `withhold`. Every active finding needs review. Withholding any finding prevents all proposed changes. Never reuse the fictional review. A scope conflict or uncertain stop remains a hold. The basis binds the inputs and proposal. It does not authenticate the reviewer.
5. Run `node reply-evidence.mjs ../private-reply --confirm ../decisions.csv --save ../confirmed.json`. Use a fresh private path. Preserve the result and its SHA-256 separately from the draft. Generated event counts cover this one message only. The normal batch workflow is still required for independent population coverage, related threads, previous corrections and the full suppression register.

Exit 0 permits internal review only. Exit 3 means a hold. Exit 4 means the evidence could not be checked. A marketing restriction remains in effect even when a requested quote reaches review. `stop=clear` means no stop was established in this packet. It never establishes consent.
