# SENYAP: the alert that never came

*Senyap* is Malay for “silent”. You tune a Snort detection rule from clause tiles, watch one night of traffic hit a small office building, and triage the alerts it raises with a fixed budget of analyst minutes.
At dawn the truth arrives: every event flies to its cell in the true/false positive/negative matrix, then the sound stops and the attacks your rule never alerted on turn over one at a time, each naming the clause that let it through.
Over six nights you learn that a quiet night proves nothing, that a low false positive rate still means mostly false alerts when attacks are rare, and that a tighter rule is not always a better one.
Everything is computed: events are real objects, the rule is a real predicate, and every explanation is derived from the event and the rule.
Built for Cybersecurity Essentials (Week 9: network security data and evaluating alerts). Plain HTML, CSS and JavaScript; no build step, no runtime dependencies, no network requests while playing.

## Play locally

Any static file server works. With Node.js 20 or newer:

```
npm run serve
```

Then open http://localhost:8080. (Opening `index.html` straight from disk does not work, because browsers block ES modules on `file://`.)

Useful URLs:

- `?demo=1`: fixed seed and steady pacing for recording the video.
- `?night=3`: jump to a campaign night (1 to 6).
- `?lang=ms`: Bahasa Melayu.

## Checks

```
npm install          # development only: Playwright for screenshots
npx playwright install chromium
npm test             # engine tests (truth table, rule 9 property test, Snort validity, determinism...)
npm run balance      # 500 seeds per strategy through the real engine
npm run shots        # plays the whole game at 1280x720 and 390x844, saves screenshots to shots/
npm run perf         # frame times with 120 events on screen
npm run size         # total download (limit 2 MB)
npm run offline      # reload with the network cut: the game must still start
node tools/summarise.mjs results.txt   # summarise classmates' before/after check lines
```

## Publish on GitHub Pages

1. Create a repository on GitHub and push this folder to it (the slide PDF is in `.gitignore` and must never be committed).
2. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**.
3. After a minute the game is live at `https://<your-user>.github.io/<repository>/`. The `.nojekyll` file makes Pages serve every file as it is, and all paths are relative, so the project URL works without changes.

## Layout

- `index.html`, `css/`, `fonts/` (self-hosted, SIL Open Font License), `icon.svg`, `sw.js` (offline cache)
- `js/engine/`: events, rules, matching, Snort output and validation, evidence, triage, scoring, seeded random numbers. No DOM access; Node tests it directly.
- `js/ui/`: canvas scene, Web Audio sound, screens.
- `content/en.js`, `content/ms.js`: every sentence the player sees.
- `test/`, `tools/`: tests, balance, screenshots, performance, results summary.
- `docs/`: lecturer checklist, Malay documentation, video script, evidence.

Fonts: Fraunces (display), Atkinson Hyperlegible (text) and JetBrains Mono (packet data and Snort syntax), each under the SIL Open Font License 1.1 (see `fonts/`). Code: MIT.
