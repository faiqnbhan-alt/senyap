# Semakan pensyarah: every factual claim in SENYAP

For the lecturer. Each row is one factual claim the game makes to players, where it appears, and its source. “S” numbers are slides in the Week 9 deck (Cybersecurity Essentials 3.0, modules 20–22). Tick the box to approve, or write a correction in the last column.

The exact wording of every sentence is in `content/en.js` (English) and `content/ms.js` (Bahasa Melayu).

## A. Classification (the core concept)

| # | Claim in the game | Where it appears | Source | OK? | Comment |
|---|---|---|---|---|---|
| A1 | An event's class depends only on whether an alert fired and whether there was an incident. | Dawn matrix (rows Alert / No alert, columns Attack / Harmless); engine `classify()` | S59 | [ ] | |
| A2 | True positive: an alert, and there was an incident. | Dawn cell, codex “True positive” | S59–S60 | [ ] | |
| A3 | False positive: an alert, but no incident; it costs analyst time that real alerts needed. | Dawn cell, codex, night 3 summary “Minutes spent on false positives” | S59–S60 | [ ] | |
| A4 | True negative: no alert and no incident. | Dawn cell, codex | S59–S60 | [ ] | |
| A5 | False negative: no alert, but there was an incident; nobody knows, so damage can continue for a long time. | Dawn cards, codex | S59–S60 | [ ] | |
| A6 | An issued alert can only be TP or FP; TN and FN describe the absence of an alert. (Corrects S59, which says an issued alert gets one of four classifications.) | Matrix layout; codex notes under “True positive” and “False positive” | S59 (corrected) | [ ] | |
| A6a | When an attack raised an alert but nobody escalated it, it was not contained: “an alert only helps if someone acts on it”. Score line reads “Attacks not contained”. | Dawn; summary | S61 | [ ] | |
| A7 | A true positive the analyst closes stays a true positive, “closed by mistake”; it is not a false negative. An unopened one is “true positive, never opened”. | Dawn TP cell detail; codex “True positive, closed by mistake” | Follows from S59 (class depends on alert + incident) | [ ] | |
| A8 | A benign trigger is harmless activity that matched the rule; the rule worked as written and the alert is still a false positive. | Triage feedback; codex “Benign trigger” | S59 | [ ] | |
| A9 | Detecting is not stopping: an attack is contained only when the analyst escalates it. | Scoring; feedback “Escalated: Tier 2 will contain it”; codex “Escalation” | S61 | [ ] | |
| A10 | Priority (colour) comes from the rule's classtype and says what to look at first, not whether the alert is real. | Queue colour stripe; triage feedback; codex “Priority” | S46, S55; Snort classtype docs | [ ] | |
| A11 | False positive rate = FP ÷ (FP + TN). | Night 4+ summary; codex | Axelsson (2000) | [ ] | |
| A12 | Share of alerts that were real = TP ÷ (TP + FP), also called precision. | Night 4+ summary; codex | Axelsson (2000) | [ ] | |
| A13 | When harmless traffic grows and attacks do not, the false positive rate can stay the same while the share of real alerts falls (base-rate effect). | Night 4 summary; codex “Base-rate effect” | Axelsson (2000) | [ ] | |
| A14 | With clauses joined by AND, adding a clause can never increase the number of matches. | Tune screen hint; check question 3 | Snort rule semantics (all options must match); tested in `test/rule.test.mjs` | [ ] | |
| A15 | “Overly conservative” rules means leaning towards alerting: some alerts on innocent traffic are better than rules that miss malicious traffic. (S57 states it without the reason.) | Night 2 dawn; codex; check question 4 | S57 (clarified) | [ ] | |
| A16 | A quiet night proves nothing: few alerts may mean the rule missed attacks. | Night 2 dawn | S60, S62 | [ ] | |
| A17 | False negatives may be found long after the event by running new rules or intelligence over archived data (retrospective security analysis). | Night 5; codex “Retrospective security analysis” | S62 | [ ] | |
| A18 | Attackers vary features of their exploits to evade detection; a rule that depends on one narrow feature is easy to dodge. | Night 6; codex “Evasion” | S68 | [ ] | |
| A19 | Tier 1 analysts work the alert queue; suspected incidents go to Tier 2 and above to investigate and contain. | Tier 2 tool; codex | S57, S61 | [ ] | |

## B. Security data types

| # | Claim | Where | Source | OK? | Comment |
|---|---|---|---|---|---|
| B1 | Session data is a record of a conversation: five-tuple (source/destination address and port, protocol), timing, bytes. No content. Shown in Zeek conn.log field names (ts as epoch seconds, uid, id.orig_h, id.orig_p, id.resp_h, id.resp_p, proto, service, duration, orig_bytes, resp_bytes); `service` comes from protocol analysis, not the port; for ICMP the port fields hold type and code. | Triage evidence; codex | S6–S7 | [ ] | |
| B1a | Slide 7 glosses `id.resp_p` as the responding host's protocol; it is the responding host's port. | Codex note under “Session data” | S7 (corrected) | [ ] | |
| B2 | Transaction data is the requests and replies exchanged within a session. | Triage evidence; codex | S8 | [ ] | |
| B3 | Full packet capture holds everything, including content; most detailed and most expensive to store and search. Costs 8 minutes in the game (the most). | Triage evidence; codex | S9 | [ ] | |
| B4 | Statistical data is derived from other data, e.g. normal ranges; far-from-normal traffic deserves a look but unusual is not proof. | Baseline tool; codex | S10–S11 | [ ] | |
| B5 | Host logs are kept by the host; with an agent they are sent to a central server; a device without an agent sends nothing. | Triage “Host log”; codex | S13 | [ ] | |
| B6 | Syslog PRI = facility × 8 + severity; severity 5 (Notice) means “normal but significant condition”. (Corrects S16, which prints a stray quiz question in that row.) Host log lines use PRI 22, 30, 38, 84, 85, 133, 134. | Host log evidence; codex “Syslog severity” | S15–S16 (corrected); RFC 5424 §6.2.1 | [ ] | |
| B7 | Alerts include the five-tuple, a timestamp and the rule that fired. Alert line printed in Snort's fast-alert format `MM/DD-hh:mm:ss.uuuuuu  [**] [1:sid:rev] msg [**] [Classification: …] [Priority: n] {PROTO} src:port -> dst:port`. | Triage alert line | S45, S47 | [ ] | |
| B8 | Session data, full packet capture, the alert line and host logs for one event all show the same moment (host log lines a second or two later); events after midnight carry the next day's date. | Triage evidence | Design; tested in `test/review.test.mjs` | [ ] | |

## C. Snort rules

| # | Claim | Where | Source | OK? | Comment |
|---|---|---|---|---|---|
| C1 | A Snort rule has a header (action, protocol, source address and port, direction, destination address and port) and options in parentheses (msg, content, classtype, sid, rev). | Tune screen rule line; codex | S49–S55 | [ ] | |
| C2 | `$HOME_NET` and `$EXTERNAL_NET` are variables set in snort.conf; here `$HOME_NET` = 10.0.0.0/16 and `$EXTERNAL_NET` = `!$HOME_NET`. | Tile glosses; codex | S51 | [ ] | |
| C3 | Port ranges use a colon (`6000:6300`, `1024:`). | Tiles | S51; docs.snort.org (ports) | [ ] | |
| C4 | `->` means source on the left, destination on the right; `<>` matches either direction. An empty direction slot prints as `<>`. | Tiles; rule line | docs.snort.org (directions) | [ ] | |
| C5 | `ip` as the protocol matches any IP traffic; ports only apply to tcp and udp (the game never prints ports in an `ip` rule). | Empty protocol slot | S52; docs.snort.org (protocols) | [ ] | |
| C6 | `content:"…"` matches bytes anywhere in the payload; `|28|` is hex (so `uid=0|28|root|29|` = `uid=0(root)`). Content matching is case-sensitive. | Tiles; codex | S5, S55 | [ ] | |
| C7 | `dsize` tests the payload size (`dsize:<64`, `dsize:>400`). | Tiles | docs.snort.org (dsize) | [ ] | |
| C8 | Snort reserves sid 0–999,999; local rules start at 1,000,000 (the game uses 1000001). rev is the rule's revision, raised by one (by convention) each time the rule changes. Slide 5's sid 2100498 is above 1,000,000 but comes from a published ruleset, not a local rule. | Rule line; codex “sid and rev” | S55; docs.snort.org (sid, rev) | [ ] | |
| C9 | classtype `trojan-activity` = “A Network Trojan was detected”, priority 1 (high). | Alert line; queue colour | S55; docs.snort.org (classtype) | [ ] | |
| C10 | S5's `ATTACK\_RESPONSE` and `fast\_pattern` backslashes are typesetting errors, not Snort syntax. | Codex note under “Snort rule” | S5 (corrected) | [ ] | |
| C11 | PulledPork downloads and updates Snort rules automatically. | Tool; codex | S40, S54 | [ ] | |

## D. Tools and platforms

| # | Claim | Where | Source | OK? | Comment |
|---|---|---|---|---|---|
| D1 | Zeek is a network security monitor that logs sessions and transactions with scripts (policies) rather than signatures. In the game it halves the cost of session and transaction data. | Tool; codex | S41, S43 | [ ] | |
| D2 | Wazuh is a host-based IDS that uses agents; a fork of OSSEC, it replaced OSSEC in Security Onion 2.0–2.3, and Security Onion 2.4 (2023) replaced it with Elastic Agent. In the game, once a night it raises a host alert for the first attack the network rule missed on a host with an agent. | Tool; codex | S13, S41–S42; Security Onion blog, 28 Mar 2023 | [ ] | |
| D3 | SIEM collects, normalises, correlates and aggregates events and reports on them. Aggregation collapses duplicate alerts into one with a count; correlation links events from related sources. | Tools; codex | S18 | [ ] | |
| D4 | S18's figure labelled “SIEM Inputs and Outputs” actually shows symmetric and asymmetric encryption. | Codex note under “SIEM” | S18 (corrected) | [ ] | |
| D5 | Security Onion 2 (2020) removed Sguil, Squert and CapME and uses Suricata instead of Snort; the game uses Snort syntax because the course examines it. | Codex “Security Onion” | S38–S43 (corrected); Security Onion blog, 16 Oct 2020 | [ ] | |

## E. Scenario facts (fiction, checked for safety)

| # | Claim | Where | Source | OK? | Comment |
|---|---|---|---|---|---|
| E1 | “Kelip” is a fictional attacker. Its backdoor takes commands starting with `KLP1` (later `KLP2`), usually on port 6200 (the port the historical vsftpd 2.3.4 backdoor used) and sometimes 4444. Commands are harmless strings (`RUN id`, `LIST /srv`); there is no exploit code. | Briefs, evidence | Game fiction | [ ] | |
| E2 | All addresses are private (10.0.0.0/16) or documentation ranges (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24); all domains end in `.example`. | Everywhere | RFC 1918, RFC 5737, RFC 2606 | [ ] | |
| E3 | Night 2's handover rule really raises zero false alarms on night 1's traffic, and the night 1 rule would have caught all four of night 2's attacks. | Night 2 | Computed; tested in `test/campaign.test.mjs` | [ ] | |
| E4 | Night 4 has three times the traffic and the same five attacks as an ordinary night. | Night 4 brief and summary | Computed; `npm run balance` | [ ] | |

## F. Before-and-after check (answer key)

| # | Question (short) | Correct answer | Why | OK? | Comment |
|---|---|---|---|---|---|
| F1 | No alerts all weekend: what does it tell you? | The silence alone cannot tell whether nothing happened or the rules missed it. | A6, A16 | [ ] | |
| F2 | 99% detection, 1% false alarms, 1 in 10,000 is an attack: chance an alert is real? | About 1% (99 real ÷ about 10,098 alerts per million). | A12, A13 | [ ] | |
| F3 | Add one AND condition: what is guaranteed? | It cannot raise more alerts, and may now miss attacks. | A14 | [ ] | |
| F4 | “Overly conservative” means? | Lean towards alerting. | A15 | [ ] | |
| F5 | Alerts cut from 30 to 2: safer? | Not necessarily; check what the new rule misses (e.g. replay over archive). | A16, A17 | [ ] | |
| F6 | 95% detection, 2% false flags, 1 in 1,000 infected: share of flagged files infected? | About 5% (95 ÷ 2,093). | A13 | [ ] | |
| F7 | Rule B adds port 6200; attacker uses 4444. | B may have fewer false positives but misses the attack. | A14 | [ ] | |
| F8 | Rule X (12 false alarms, misses almost nothing) vs Y (none, misses 1 in 4): which follows the guidance? | X, if analysts have time for the 12. | A15, A3 | [ ] | |

Approved by: ______________________ Date: ______________
