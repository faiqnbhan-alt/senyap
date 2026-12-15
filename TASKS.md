# SENYAP: task checklist

Status key: [x] done, [ ] to do, [~] in progress.

## Order of work (from the brief)

- [x] Repository, `.gitignore` (slide PDF excluded), `.nojekyll`, `package.json`
- [x] Engine: seeded RNG, events, rules and tiles, matching, Snort output and validator, evidence, triage, scoring
- [x] Tests: truth table, rule 3, rule 9 property test, rule 8 formulas, Snort validity of every reachable tile combination, determinism
- [x] Balance script through the real engine
- [x] Nights 1 and 2 complete in the browser: scene, triage, finished dawn with art and sound
- [x] Play nights 1 and 2, screenshots, iterate until the night 2 reveal lands (sticky matrix during the reveal, silence, window highlight, "a quiet night proves nothing", slide 57 note, near miss limited to one clause)
- [x] Nights 3 to 6
- [x] Tools (all eight)
- [x] Endless, daily shift, personal record
- [x] Before-and-after check, `tools/summarise.mjs` (+ tests)
- [x] `npm run shots` (Playwright, both sizes, English and Malay), `npm run perf`, `npm run size`, `tools/offline.mjs`
- [x] Concept review subagent (all errors and misleading items fixed; regression tests in `test/review.test.mjs`), screenshot-only review subagent (bugs fixed)
- [x] Docs: SEMAKAN_PENSYARAH, DOKUMENTASI, VIDEO_SCRIPT, EVIDENCE, README
- [x] Malay content (`content/ms.js`) and language switch: **draft, needs your proofreading**

## Design decisions

1. **Events are directed flows.** Each event is one direction of traffic the sensor saw (src:sport -> dst:dport, protocol, first data packet payload and its size). Session evidence shows the Zeek-style conversation, so the originator can differ from the packet's source (for example a web reply). This keeps the Snort header honest.
2. **Tiles and slots.** One tile per slot: protocol, source, direction, destination, destination port, content, dsize. An empty slot prints as Snort's loosest value (`ip`, `any`, `<>`). Removing the direction tile prints `<>`, which matches both orientations, so adding `->` can only remove matches. The source port is always `any`.
3. **Ports need tcp or udp.** A port tile without a tcp/udp tile is unreachable: removing the protocol also returns the port tile to the tray. This keeps every reachable rule valid Snort.
4. **`$EXTERNAL_NET` is `!$HOME_NET`; `$HOME_NET` is 10.0.0.0/16.** Shown in the tile glosses.
5. **Kelip.** The fictional attacker's backdoor takes commands that start with the bytes `KLP1` (later `KLP2`). Its typical port is 6200 (where the historical vsftpd 2.3.4 backdoor listened); 4444 is a common alternative. No exploit code: commands are harmless strings like `RUN id`.
6. **Benign triggers are real objects**: an invoice for lamp posts with part number `KLP1-220`, a threat-intel article that quotes `KLP1`, supplier mail about the part, a partner feed that replays samples into the malware sandbox, and (night 3) the authorised scanner `10.0.5.9` probing for the implant.
7. **A verdict needs at least one piece of evidence.** Without this, "escalate everything" beats the lesson because wrong escalations cost only 30. This matches night 1's lesson (alerts need evidence before a verdict) and makes false positives cost minutes (rule 6).
8. **Nights 1 and 2 are locked** (night 1: the shop's standing rule; night 2: "change freeze" on the handover rule). The player builds rules from night 3, after experiencing a false negative. This guarantees the night 2 reveal and keeps the first four minutes short.
9. **Night 2 scenario.** Four attacks: one standard (alerts), one on port 4444, one large upload (fails `dsize:<64`), one on port 6201. The handover rule really had zero false positives on night 1, so the previous shift was telling the truth about last night. The night-1 rule would have caught all four. Tested in `test/campaign.test.mjs`.
10. **Night 3.** Kelip also works from inside (10.0.4.23). Catching it means loosening the source, which lets the authorised scanner's 12 probes in. The `!10.0.5.9` tile arrives only after night 3, and night 3's near miss names it.
11. **Night 4 = the balance "night 4" spec exactly** (120 events, 5 attacks, same benign mix), so `npm run balance` verifies the night players see.
12. **Night 5 (retrospective analysis).** The archive holds the player's nights 1 to 4 and four earlier nights from the previous shift (never reviewed). New matches that raised no alert at the time go into the queue tagged "archive". Escalating an archived attack scores +25 (contained late; first set at +50, halved because it swamped the night's score). Attacks the player already saw at dawn are shown as such.
13. **Night 6.** Three waves. Before waves 2 and 3, the attacker changes the attribute behind the most specific evadable clause of the rule in force (specificity = share of an ordinary night's traffic that satisfies the clause alone). Direction and destination cannot be evaded (the target is inside); `!10.0.5.9` cannot be evaded. The player may retune between waves.
14. **Dawn is omniscient** (game truth), consistently. Retrospective analysis in night 5 is honest because the archive also holds the previous shift's unreviewed nights.
15. **Priority colour** comes from the rule's classtype through Snort's default classification.config (`trojan-activity` = priority 1). All alerts from the player's rule share it, so benign triggers arrive looking urgent: rule 7.
16. **Scoring** as in the brief, plus +50 for an archived attack escalated in night 5. Wrong escalation is counted per ticket (one analyst action).
17. **Analyst model for balance**: "careful" (session data, then transaction data, then a correct verdict: 6 minutes a ticket). Session data alone has no content and cannot settle a verdict.
18. **Before-and-after check** is offered on the title screen before night 1 as an equal choice beside "Start", so play still starts within ten seconds.
20. **Tiles** can be tapped or dragged onto the rule line (drag with mouse or pen; on touch screens a tap, so the panel still scrolls).
21. **Night 4 comparison** uses 30 simulated ordinary nights, so the reference rate is not noisy; the message is chosen from the numbers (base-rate fall, no fall in a small sample, or a rule tight enough that almost nothing harmless alerts).
22. **Near misses** only suggest a single-clause change, drawn from the tiles the player will have the next night (so night 3 can name `!10.0.5.9`).
23. **Screenshot-review suggestions not taken**, because they conflict with the brief: a tutorial primer before night 1 ("no tutorial screens"), and naming "false negative" from night 1 (it must first appear at night 2's dawn). Short inline hints were added instead (what each evidence type holds, what Escalate and Close do, the score key).
24. **Evidence clock.** Every evidence type for one event uses the same moment; Zeek `ts` is epoch seconds; dates are real (campaign night 1 is the evening of 3 November 2026).
19. **Git identity** is a local placeholder (`SENYAP dev <dev@senyap.invalid>`) so no personal email is published. Change it before pushing if you want commits linked to your GitHub account.

## Research file

`docs/research.md` does not exist in this repository, so there are no conflicts to list yet.

## Balance (first run, 500 seeds each, careful analyst)

| Strategy | Normal night | Night 4 |
|---|---|---|
| No rule | -400 | -400 |
| Alert on everything | -181 | -320 |
| Protocol + direction + content | **+476** | +240 |
| The same, plus port | +315 | **+313** |
| All five clauses | +126 | +144 |

Middle rule: share of alerts that were real 62.9% -> 35.1%; false positive rate 8.0% vs 7.6% (within 2 SE).
