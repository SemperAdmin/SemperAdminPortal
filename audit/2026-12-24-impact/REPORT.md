# Impact check, 2026-12-24

`npm run audit:impact` ran on the PC against the D: archive after a fresh `npm run audit:cache` (23,669 files extracted, 0 failed). It reported 6 messages since 2026-11-14, 176 page hits, 175 pages verified before the message touching them, and newest indexed 2026-12-21. The full page list sits in `pages.md`.

The message texts came from the PC text cache by way of a scratch branch, `audit-handoff`. marines.mil refuses cloud addresses at its Akamai front end, so no message was read from the web.

## Disposition by message

| Message | Scanner label | Real effect | Pages flagged | Pages edited |
|---|---|---|---|---|
| MARADMIN 554/26, 2026-11-16 | amends NAVMC 3500.18E | not reviewed, 0 pages flagged | 0 | 0 |
| MARADMIN 574/26, 2026-11-25 | amends MARADMIN 582/25, MCO P1070.12K | none. CY27 MCRC enlisted to officer board announcement. Cites both only for the official photograph rule in paragraph 8 | 148 | 2, a correction found during the check |
| MARADMIN 585/26, 2026-12-02 | implements MCO 1040.31 | FY28 Enlisted Retention Campaign, opens 2027-01-01 | 20 | 13 |
| MARADMIN 600/26, 2026-12-10 | implements NAVMC 1200.1M | none. FY28 C2ICO warrant officer recruiting. Cites NAVMC 1200.1M dated 2026-03-02 as a reference | 2 | 0 |
| MARADMIN Cancellation 018/26, 2026-12-21 | cancels MARADMIN 112/26 | real. 112/26 superseded by 617/26 | 1 | 1 |
| MARADMIN 617/26, 2026-12-21 | implements MCO 1700.37 | updated Personal Readiness Seminar requirements | 4 | 1, plus 2 pages outside the flagged set |

## MARADMIN 617/26 and Cancellation 018/26

Changes from 112/26. The online option moves from Joint Knowledge Online (J3O P-US1395, sunset) to an MCeLE course. MCeLE transmits completion code PR to MCTFS. In-person completion records in MCTIMS. PRS becomes a mandatory prerequisite for first-time Tuition Assistance users.

- `content/marines/personal-financial-management-program.mdx` moved from 112/26 to 617/26, delivery options added.
- `content/citations/maradmin-617-26.mdx` created.
- `content/citations/mco-1700-37.mdx` gained a Later messages note. 617/26 dates the order 2014-12-11, matching the entry.
- `content/marines/education-services-and-resilience.mdx` and `content/leader/career-education-planning.mdx` gained the TA prerequisite. Neither was flagged. A site-wide search for PRS and TA prerequisites found them.
- `content/leader/wellness-financial-distress.mdx`, `content/leader/wellness-routing-resources.mdx`. No PRS claims. No change.
- `content/inspections/igmc/1700.37-personal-financial-management-program.json`. The checklist question is IGMC source text and matches 617/26 paragraph 3.a in substance. No change.

The cancellation series numbers on its own. MARADMIN Cancellation 018/26 is distinct from MARADMIN 018/26, the January 2026 Enterprise GenAI message the registry already holds under `maradmin-018-26`. No registry entry was added for the cancellation, to keep the alias unique.

## MARADMIN 585/26

Every FY27 window under MARADMIN 590/25 has closed. Pages carrying FY27 windows as current moved to FY28.

- `content/citations/maradmin-585-26.mdx` created as a paragraph-cited fact sheet.
- `content/citations/mco-1040-31.mdx` gained a Later messages note.
- Marine pages moved to FY28: first-term-reenlistments-ftap, lateral-moves-program, boatspaces-and-allocations, duty-station-incentive, selective-retention-bonus-and-targeted-mos, career-reenlistments-stap, reenlistments-and-extensions-overview, direct-affiliation-program, obligated-service-for-promotion, extensions, reenlistment-eligibility-and-process.
- `content/leader/career-reenlistment-conversation.mdx` window table moved to FY28.
- No campaign claims, no change: leader/career-overview, leader/career-lateral-move-advising, commander/oversight-matrix-overview, admin/iandi-selres-career-counseling, admin/s1g1-outbound-management-outbound-interview-and-counseling, inspections/mcaat/admin-milpay.json, inspections/igmc/1040-career-planning-program.json. The IGMC items point to the current campaign MARADMIN generically.

Facts with no FY28 counterpart stay labeled FY27 under 590/25. These are the 20 percent CRP cap, the five-MCC EDSI limit, the CRP screening procedure, the STAP time-in-grade guidance, and every MARADMIN 023/26 SRB amount. FY28 SRB rates wait on the FY28 SRB MARADMIN.

The DAP window changed. The FY27 campaign opened enlisted DAP 365 days before EAS. 585/26 paragraph 12.c opens it 180 days before EAS and closes it 30 days before. Officers run 180 to 60 days and need reserve commission approval before EAS.

Open items the page owner decides.
- The STAP geolocation categories (East Coast, West Coast, Overseas, SLIP) appear in neither 585/26 nor the 590/25 entry. Source unknown.
- The SRB page carries per-MOS lateral move requirement lists of unclear source. PMOS 4821 sits on the FY28 targeted list with no detail section.
- The boatspaces page labels the January cycle "Early FY", nine months before the fiscal year opens.

## MARADMIN 574/26, the photograph correction

574/26 paragraph 8 restates the MARADMIN 582/25 photograph rule for non-promotion boards. Checking the board pages against 582/25 found a standing error. `content/marines/selection-board-preparation.mdx` said officer promotion boards still require photographs for some boards and listed a photograph as officer correspondence. 582/25 paragraph 8 says photographs remain statutorily prohibited in every officer and enlisted promotion board. The preparation page and `content/marines/snco-selection-boards.mdx` now say so. The non-promotion rules from 582/25 paragraphs 5 and 6 now sit on the preparation page.

The other 146 pages cite IRAM or 582/25 and carry no claim 574/26 changes. No change.

## lastVerified rule for this run

A page edited against its message carries lastVerified 2026-12-24. A page checked and left unchanged keeps its date, since a refresh with no source check of the whole page breaks the verification policy in CLAUDE.md section 4.3. Those pages clear through `npm run audit:impact -- --record --force` after this merges, and the dispositions above are the record of the check.

## Scanner false positives

The amendment scanner labels a message "amends" or "implements" when the message cites a document in its reference block, even when the body changes nothing. 574/26 and 600/26 account for 150 of the 175 hits. A fix belongs in `scripts/audit/amendments.py`, gated on body language such as "is amended", "cancels", or "implements" bound to the reference letter.

## Follow-up run and record

A second run after the merge listed a seventh message, MARADMIN 582/26, 2026-12-01, Change 1 to MARADMIN 574/26. It replaces the submission deadline in 574/26 paragraph 2, 15 January 2027, with 9 February 2027, and leaves every other provision in force. No page states the CY27 enlisted to officer deadline. The preparation page cites 574/26 paragraph 8 only, untouched by the change. No change.

The same run read Cancellation 018/26 as cancelling MARADMIN 617/26, because the cancellation names 617/26 as the superseding message. Another scanner false positive. No change.

With every message through 2026-12-21 checked, `audit/last-run.json` moves to 2026-12-21, the newest indexed message. This edit stands in for `--record --force`. PowerShell 5.1 strips the `--` separator from `npm run audit:impact -- --record --force`, so the flags never reached the script on the PC. Run `python -I scripts/audit/new_message_impact.py --record` directly on Windows.
