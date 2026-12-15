# Evidence

Every command below was run on 16 December 2026 in this repository on the development laptop (AMD Ryzen 7 250 with Radeon 780M graphics, NVIDIA GeForce RTX 5060 Laptop GPU, Windows 11, Node.js 26.15.0, Playwright Chromium 160). Output is copied as printed, trimmed only where marked.

## 1. `npm test`: 58 tests, 0 failures

```
✔ identical seeds give identical nights and identical results
✔ night sizes follow the brief
✔ night 1: the standing rule raises alerts on every attack and at least one benign trigger
✔ night 2: the handover rule is honestly "zero false alarms" on night 1, then misses three of four attacks
✔ night 3: loosening the source lets the authorised scanner flood the queue
✔ night 5: a rule for KLP2 run over the archive finds attacks nobody saw
✔ night 6: the attacker changes the attribute of the most specific clause
✔ night 6: earlier waves keep their events when later waves are planned
✔ tool offers are three tools the player does not own
✔ the tray grows with the campaign and never loses tiles
✔ near miss on night 2 names a single change that catches missed attacks
✔ near misses only ever change one clause
✔ daily share line uses only class symbols, counts and score
✔ addresses come only from private or documentation ranges
✔ truth table: class depends only on (alert fired, incident)
✔ TP and FP only ever describe an alert; TN and FN only its absence
✔ rule 8: FPR = FP/(FP+TN) and share real = TP/(TP+FP), never swapped
✔ rule 8: tripling benign traffic keeps FPR and lowers the share of real alerts
✔ rule 3: a true positive closed by mistake is still a true positive
✔ rule 3: unopened true positives stay TP, never FN
✔ rule 4: a benign trigger that matched the rule is a false positive
✔ rule 5: an attack is contained only when the analyst escalates it
✔ matrixOf counts each event once
✔ "what let it through" quotes the fields the rule actually checked (<> read the other way)
✔ every FN reason names a value different from what the rule required
✔ syslog dates are real calendar dates in every mode, and roll over after midnight
✔ session, capture and alert share one clock; Zeek ts is epoch seconds
✔ the ticket clock and every evidence time agree to the minute; the daily shift logs its real date
✔ Zeek service comes from the protocol, not the port; SSH usernames are never in transaction data
✔ an unopened false positive is never labelled a true positive
✔ the Malay content has every key the English content has
✔ playing still works after the review fixes
✔ rule 9 (property): adding a clause never increases the number of matches
✔ rule 9 (property): the same holds on generated nights
✔ an empty rule matches every event
✔ direction: -> matches one way, <> both ways
✔ failedClauses names the clause that let an attack through
✔ content is case-sensitive and decodes |hex|
✔ ICMP has no ports, so port tiles are unreachable without tcp or udp
✔ every reachable tile combination prints one valid line of Snort that parses back to the same rule
✔ the campaign rules are valid Snort with local SIDs from 1000001
✔ the brief's example rule validates
✔ the validator rejects broken rules
✔ the slide 5 typesetting backslashes would be invalid Snort
✔ summarise counts players and averages before, after and gain
✔ the line the game copies is the line the script reads
✔ evidence costs: session 2, transaction 4, host log 4, full packet capture 8
✔ Zeek halves session and transaction evidence only
✔ a verdict needs evidence, and minutes cannot go below zero
✔ session data never contains payload content
✔ full packet capture contains the payload bytes; hosts without an agent have no log
✔ syslog PRI = facility * 8 + severity on every host log line
✔ SIEM aggregation collapses same sid/source/destination; correlation links same source
✔ correlation shares evidence with linked tickets for free
✔ Tier 2 takes one ticket per night at no cost and decides it correctly
✔ Wazuh turns the first missed attack on a host with an agent into a host alert
✔ score: +100 contained, -80 missed, -30 wrong escalation, +2 per minute left if anything was contained
✔ no minute bonus when nothing was contained
ℹ tests 58
ℹ pass 58
ℹ fail 0
```

What the required items map to:

- **Full truth table:** “truth table…”, “TP and FP only ever describe an alert…”.
- **Rule 3:** “rule 3: a true positive closed by mistake…”, “rule 3: unopened true positives…”, “an unopened false positive is never labelled a true positive”.
- **Rule 9 property test:** 1,500 random reachable rules × every tile that can be added × 400 random events (more than 3,000 additions), plus 40 generated nights.
- **Both formulas in rule 8:** “rule 8: …” (two tests).
- **Valid Snort for every reachable tile combination:** every combination of at most one tile per slot that is reachable (over 1,000) prints one line, passes the validator, parses back to the same clauses, and matches the same events.
- **Identical seeds give identical results:** “identical seeds give identical nights and identical results”.

## 2. `npm run balance`: 500 seeds per strategy per night type, real engine

```
SENYAP balance: 500 seeds per strategy per night type, analyst policy "careful"
Strategy                         | Normal night        | Night 4 (3x traffic)
                                 | score   real  FPR   | score   real  FPR
No rule                          |  -400    -     0.0% |  -400    -     0.0%
Alert on everything              |  -181  12.5% 100.0% |  -320   4.2% 100.0%
Protocol + direction + content   |   476  62.9%   8.0% |   240  35.1%   7.6%
The same, plus port              |   315  92.4%   0.8% |   313  79.9%   0.8%
All five clauses                 |   126  89.4%   0.8% |   144  74.3%   0.8%
real = TP / (TP + FP), the share of alerts that were real. FPR = FP / (FP + TN).
Share of attacks that raised an alert (middle rule): normal  94.8%, night 4  94.8%
Minutes per night spent on false positives (middle rule): normal 16.5, night 4 38.0
PASS  No rule scores below zero on a normal night (-400)
PASS  Alert on everything scores below zero on a normal night (-181)
PASS  Both extremes also score below zero on night 4
PASS  Middle rule (476) beats both extremes and all five clauses on a normal night
PASS  Middle rule: share of alerts that were real falls on night 4 ( 62.9% ->  35.1%)
PASS  Middle rule: false positive rate unchanged within sampling error (  8.0% vs   7.6%, 2 SE = 0.47 points)
All balance checks passed.
```

The shape matches the brief's simulated table (−400 / −205 / **+418** / +261 / +107 normal; middle +231 vs port +238 on night 4). On night 4 the port rule overtakes the middle rule (+313 vs +240) but alerts on about 80% of attacks instead of 95%: the dilemma the brief asked for. The analyst model is “careful”: session data, then transaction data, then a correct verdict (6 minutes a ticket).

## 3. `npm run shots`: whole game at both sizes, in English and in Malay

```
> node tools/shots.mjs
Saved 122 screenshots under shots/.
No console errors, no failed requests, no text overflow, no controls outside the screen.

> LANG_PARAM=ms node tools/shots.mjs
Saved 122 screenshots under shots/.
No console errors, no failed requests, no text overflow, no controls outside the screen.
```

Each run plays, through real clicks at 1280×720 and at 390×844 (touch, mobile emulation):

- the before-check;
- all six nights, with tile edits on nights 3 to 6 and an archive replay on night 5;
- night 6's waves and retune;
- every triage verdict;
- every dawn and tool choice;
- the campaign end, the after-check and its copy line (format checked);
- the codex and the record;
- one endless night and today's shift (share line format checked);
- the language switch, a reload, and keyboard focus.

The checker reports any console error, page error, failed or external request, HTTP error, text wider than its box, and any control outside the real screen width (or below the screen and not in a scroll area).

The screenshots were opened and reviewed, by me and by an independent screenshot-only reviewer. Fixes that came from looking at them:

- a stuck panel transition;
- the mobile header overflowing;
- night 4's comparison being noisy;
- the near-miss naming a two-clause change;
- a literal “null” on the daily screen;
- an unopened false positive labelled as a true positive;
- “Every attack raised an alert” shown beside attacks not contained.

Samples are in `docs/img/`.

## 4. Performance: `npm run perf`

```
SENYAP scene performance, night 4 (120 events), 1280x720, 8 s sample after the night starts
Browser: Chromium 160.0.8195.19 (Playwright, headless) on this machine
CPU x1: 60.0 fps average, 16.67 ms/frame, p95 16.70 ms, frames over 20 ms: 0.0%, events 120, at most 24 lights in flight
CPU x4: 59.9 fps average, 16.70 ms/frame, p95 16.70 ms, frames over 20 ms: 0.2%, events 120, at most 24 lights in flight
PASS: holds 60 fps at normal speed.
```

How it was measured: Playwright opens `?night=4` (120 events), starts the night, waits 0.8 s, then records the time between `requestAnimationFrame` callbacks for 8 seconds while the night animates. The second run throttles the CPU 4× with the Chrome DevTools Protocol (`Emulation.setCPUThrottlingRate`) to stand in for a slower laptop. The scene keeps the static street and building in two pre-rendered layers (night and dawn) and draws only windows, lights and the bell each frame.

## 5. Download size and offline play

```
> npm run size
42 files, 374.8 KB in total (limit 2048 KB).

> node tools/offline.mjs
PASS: offline reload works, night 1 starts, Malay loads from the cache.
```

## 6. Review by independent agents

1. **Concept review.** A fresh subagent acting as a strict cybersecurity lecturer read every player-facing sentence (`content/en.js`), the generated evidence, the Snort and syslog details and the slide text. It found 6 errors, 13 misleading items and 16 nits.
   - All errors and misleading items were fixed. Every nit was fixed except some optional slide notes; the S7 note was added.
   - A second pass by the same reviewer confirmed the fixes and found one new problem, a one-minute mismatch between the ticket clock and the evidence times. It was fixed and is covered by a test.
   - Regression tests are in `test/review.test.mjs`.
2. **Screenshot review.** A fresh subagent saw only the screenshots, not the brief. It could say what to do on every screen. It stated night 2's lesson as “a quiet queue is not a safe network… too narrow means false negatives you cannot see until later”.
   - Its concrete bugs were fixed, along with the places it could not understand: unlabelled verdict buttons, unexplained evidence, the ×2 badge, Zeek prices, the hidden archive button, and the wave choice.
   - Two suggestions were declined because they contradict the brief: a tutorial screen, and naming “false negative” before night 2.

## 7. Sources opened for in-game claims

- Week 9 slides (text extracted locally; never committed).
- docs.snort.org pages for `sid`, `rev`, `classtype`, `dsize`, directions, protocols and ports.
- RFC 5424 §6.2.1.
- Security Onion blog, 16 Oct 2020 (SO2 general availability: Suricata replaced Snort; Sguil, Squert and CapME removed).
- Security Onion blog, 28 Mar 2023 (SO 2.4: Elastic Agent replaces Wazuh).
