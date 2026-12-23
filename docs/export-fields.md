# Reply Desk export templates

Save the raw CSV files under the paths below in a private packet. In a full checkout they are already in `templates/`. The blank files contain headers only. Keep IDs as text, use UTF-8 and ISO dates, and check units before mapping. Examples are fictional.

[Required control files](bring-your-data.md#input-map) · [Review a column mapping](agent-run.md#reuse-an-export-layout)

Supply these companion files from the same review scope where applicable. Check the reviewer controls in the input guide.

## cases.csv

[Download blank CSV](../templates/cases.csv) · [See populated example](../example/cases.csv)

| Header | Meaning | Example |
| --- | --- | --- |
| `case_id` | Review case linking the thread and its events | `Q-101` |
| `account` | Account reference | `A101` |
| `contact` | Contact reference for stop checks | `P101` |
| `thread` | Conversation reference | `T101` |
| `deal` | Deal reference | `D101` |
| `origin` | Source of this conversation | `campaign` |
| `owner` | Responsible owner reference | `West` |
| `due_at` | Response deadline in UTC | `2026-12-15T09:45:00Z` |
| `association` | Status of the link to the CRM record | `matched` |
| `block` | Existing contact restriction | `clear` |
| `seats` | Current seat count | `25` |
| `seats_rev` | Version of the seat count | `S1` |
| `sso` | Single sign-on requirement or capability | `no` |
| `sso_rev` | Version of the single sign-on field | `A1` |
| `current_plan` | Plan reference at the start of the review | `Scale` |
| `cohort` | Campaign comparison group | `holdout` |

## control.csv

[Download blank CSV](../templates/control.csv) · [See populated example](../example/control.csv)

| Header | Meaning | Example |
| --- | --- | --- |
| `workspace` | Common review scope | `North` |
| `reader` | Reader identity on the access register | `desk` |
| `first_cut` | Opening review timestamp in UTC | `2026-12-15T09:15:00Z` |
| `as_of` | Closing review timestamp in UTC | `2026-12-15T10:00:00Z` |
| `case_count` | Expected case rows from the control source | `18` |
| `event_count` | Expected event rows from the control source | `53` |
| `plan_count` | Expected plan rows from the control source | `3` |
| `currency` | Three-letter currency code | `USD` |

## events.csv

[Download blank CSV](../templates/events.csv) · [See populated example](../example/events.csv)

| Header | Meaning | Example |
| --- | --- | --- |
| `event_id` | Stable event key shared with the access register | `E101-1` |
| `case_id` | Review case linking the thread and its events | `Q-101` |
| `account` | Account reference | `A101` |
| `contact` | Contact reference for stop checks | `P101` |
| `thread` | Conversation reference | `T101` |
| `source` | Evidence reference | `M101-1` |
| `edition` | Source revision | `v1` |
| `occurred_at` | When the event occurred in UTC | `2026-12-15T09:02:00Z` |
| `received_at` | When it became available in UTC | `2026-12-15T09:02:00Z` |
| `field` | Coded attribute affected | `intent` |
| `value` | Coded evidence for that attribute | `quote` |
| `replaces` | ID of a superseded event where applicable | Blank |
| `base_rev` | CRM field revision on which the change depends | Blank |

## plans.csv

[Download blank CSV](../templates/plans.csv) · [See populated example](../example/plans.csv)

| Header | Meaning | Example |
| --- | --- | --- |
| `plan` | Plan identifier | `Starter` |
| `seat_limit` | Maximum seats covered by the plan | `10` |
| `sso` | Single sign-on requirement or capability | `no` |
| `monthly_minor` | Monthly price in integer minor units | `4900` |

## register.csv

[Download blank CSV](../templates/register.csv) · [See populated example](../example/register.csv)

| Header | Meaning | Example |
| --- | --- | --- |
| `event_id` | Stable event key shared with the access register | `E101-1` |
| `case_id` | Review case linking the thread and its events | `Q-101` |
| `source` | Evidence reference | `M101-1` |
| `edition` | Source revision | `v1` |
| `reader` | Reader identity on the access register | `desk` |
| `purpose` | Permitted use of this evidence | `qualification` |
| `access` | Access decision for this reader | `allowed` |
| `expires_at` | End of the permission window in UTC | `2027-01-01T00:00:00Z` |
| `author` | Role that supplied the evidence | `buyer` |
