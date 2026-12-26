# Which notice terms survived the amendment?

The fictional case R-17 has a May 1 renewal, a 60-day notice requirement and a signed portal instruction. Someone quoted an email exception. A later signed correction changes the proposed unit price from 12,000 to 11,000 USD cents. The reviewer still needs a signed disposition of the email exception. Marketing stays blocked.

Run the local preview from Reply Desk with Python 3.12 and the standard library.

~~~sh
python -I -B -S renewal_evidence.py example/renewal.json
python -I -B -S check_renewal.py
~~~

Expect `HOLD` (exit 3), then a passing check (0). Inspect `cases.R-17.history` in order. The new quote cites line 2 of revision-17. The obligation still cites line 4 of notice-17. The outstanding request cites line 6 of notice-17. The proposed notice deadline is March 2. A human must check the source, delivery method and date before any decision. Nothing here sends a message or establishes permission.

## Check a clause

The [fictional input](../example/renewal.json) is the complete example of `renewal-source/1`. Each document in a case explicitly names its predecessor in `replaces`. IDs are unique across documents. The first has a null predecessor. Observations strictly increase by calendar date through `as_of`. Each signed document has its own effective date, no later than observation and later than the preceding effective date. The first supplies all required terms. Subsequent signed changes replace only the fields they state. Dates use YYYY-MM-DD. Days mean calendar days.

The [extractor](../renewal_evidence.py) recognizes one complete line per clause. Use the literal wording and punctuation in the fixture. Required fields describe the effective date, renewal date, notice days, delivery method and quote in USD or EUR cents per seat. Supported methods are portal, post and email. The optional exception has the form `Exception allowing notice by email.` A leading `>` marks quoted material. Quoted exceptions stay outside operative terms and require separate signed evidence for that channel. Repeated requests for the same channel share one outstanding question. A matching signed exception resolves it for review. An opt-out or unknown marketing status never authorizes outreach.

In `renewal-evidence/1`, each proposed value points to its document, one-based line and half-open UTF-8 byte range in the decoded document text. Slice the original bytes from `start` up to `end`, excluding the line ending. Compare the slice with the cited text and verify the signature separately. The signature flag is an input assertion. This restricted grammar cannot interpret general contracts or verify signatures.

Conflicting dates, unsigned documents, missing required terms, quoted operative terms or unrecognized lines withhold the affected terms and deadline through the rest of that chain. Inspect `issues` and the original clauses. Repair the input and rerun. Broken links, duplicate keys and malformed inputs also fail closed. `UNVERIFIED` exits 4. `REVIEW` exits 0 and still needs a human. The limit is 64 cases, 32 documents per case and 16,384 characters per text.

## Continue the same case

Use the same source with the matching Deal Desk and Approval Graph previews. They read trusted local code and recompute the evidence. The Deal Desk policy binds `source_sha256`, computed over sorted compact JSON with ASCII escapes and UTF-8 encoding. Keep the policy independently reviewed. Changing both records together defeats a digest comparison. The preview uses no release pins, network, model or system clock.
