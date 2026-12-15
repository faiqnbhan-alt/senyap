# SENYAP: video script (2 minutes 30 seconds)

Record at 1280×720 in Chrome with `?demo=1` (fixed seed, steady pacing) and sound on. The demo seed gives the same nights every time:
night 1 raises 6 alerts (4 Kelip attacks, a lamp-post invoice, a threat-intelligence article); night 2 raises 1 alert and hides 3 false negatives (payload of 677 bytes at 22:37, port 6201 at 00:30, port 4444 at 05:04).

Before recording: play night 1 and night 2 up to the start of dawn once, so you know where to click. To record the opening, start a fresh browser profile, open `?demo=1`, play night 1 quickly, and start capturing when night 2's dawn begins. Then record the rest in order, and cut.

Voice-over lines are suggestions; keep your own words if they come more naturally. Captions in brackets.

| Time | Shot (what is on screen) | Sound | Voice-over / caption |
|---|---|---|---|
| 0:00–0:06 | **Cold open.** Night 2 dawn, matrix already showing: one true positive, twenty true negatives. Birds stop. Hold on the silence. | Birds, then nothing. | *(no voice; let the silence play)* |
| 0:06–0:20 | The first face-down card turns over: “Your rule required a payload smaller than 64 bytes. This one carried 677.” The files-01 window is outlined; it stayed dark at dawn. The second and third cards turn (ports 6201 and 4444). | Silence. | (caption) “Three attacks. No bell rang.” |
| 0:20–0:28 | “3 attacks made no sound tonight. A quiet night proves nothing.” and the slide 57 note. | One low bell. | “This is SENYAP: Malay for silent. The most dangerous result in security monitoring makes no sound.” |
| 0:28–0:40 | Title card, then night 1's brief and the locked rule. Point at the Snort line. | Room tone. | “You run a Snort rule over one night of traffic. Every clause must match for it to fire.” |
| 0:40–0:55 | Night 1 animation: points of light travel the street cable; the desk bell rings; paper slips drop into the queue; the counter “Passed with no alert” climbs. | Bells over room tone. | “Matching traffic rings the bell. Everything else passes in complete silence. You see how many; you never see what.” |
| 0:55–1:12 | Triage: open the invoice ticket, buy transaction data (4 minutes), see “40 x lamp post KLP1-220”, close it; the feedback names the benign trigger and the priority note. Then escalate a Kelip ticket (its transaction data shows a Kelip command such as `KLP1 RUN id` and the reply). | Small tick; bell pitch rising with the streak. | “Evidence costs minutes. Session data has no content; full packet capture has everything and costs the most.” |
| 1:12–1:22 | Night 1 dawn in fast cut: true negatives stream in, then false positives, then true positives. | Birds. | “At dawn the truth arrives. Each event flies to its cell.” |
| 1:22–1:32 | Night 2 tune screen: the handover note “zero false alarms” and the preview “would have raised 4 alerts (last night's rule raised 6)”. | Room tone. | “The previous shift tightened the rule. On last night's traffic it really did raise zero false alarms.” |
| 1:32–1:42 | Night 3: tap tiles out of the rule (`$EXTERNAL_NET`, `6200`, `dsize:<64`); the rev number goes up; the preview number rises. Start the night; the authorised scanner floods the queue. | Many bells. | “So you loosen it. Now the authorised vulnerability scan buries a real attack at the bottom of the queue. False positives cost time.” |
| 1:42–1:58 | Night 4 dawn summary: false positive rate about the same as ordinary nights; share of alerts that were real falls. Zoom on the two formulas. | Birds. | “Payday: three times the traffic, same attackers. The false positive rate holds, but most alerts are now false. That is the base-rate effect.” |
| 1:58–2:08 | Night 5: run the new KLP2 rule over the archive; archive tickets appear; dawn lists attacks found on the previous shift's nights. | Bell. | “New intelligence, run over old traffic, finds attacks nobody ever saw: retrospective analysis.” |
| 2:08–2:16 | Night 6: “Wave 1 is over. Kelip is reading your rule.” Dawn: “Before wave 2, Kelip changed its magic bytes.” | Silence, then a card. | “Then the attacker reads your rule and changes whatever it depends on most.” |
| 2:16–2:24 | Codex (your own examples, slide numbers), Your record (“You miss attacks more often than you raise false alarms”), and the before/after check result line. | Room tone. | “A codex fills in as you live each term. A short check before and after measures the three beliefs the game is built to break.” |
| 2:24–2:30 | Back to the night 2 dawn: the dark windows in the morning light. Title. Link on screen. | Silence. | “SENYAP. Listen for the alert that never came.” |

Checklist before export: sound on; mouse cursor visible but not covering cards; no notifications; final frame holds 2 seconds with the GitHub Pages URL.
