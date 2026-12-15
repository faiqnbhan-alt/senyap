// Every sentence a player can see. Values are strings or functions of the
// engine's derived data. Technical syntax (Snort, addresses, ports) is data
// and is passed in, never typed here by hand.

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const pct = (x) => (x == null ? '–' : `${Math.round(x * 100)}%`);

export default {
  meta: {
    lang: 'en',
    title: 'SENYAP',
    tagline: 'Malay for “silent”.',
    pitch: 'You watch one small building’s network, one night at a time. At dawn you find out what you missed.',
  },

  ui: {
    mute: 'Mute sound',
    unmute: 'Turn sound on',
    codex: 'Codex',
    record: 'Your record',
    recordShort: 'Record',
    language: 'Bahasa Melayu',
    languageShort: 'BM',
    close: 'Close',
    back: 'Back',
    menu: 'Menu',
    skip: 'Skip',
    next: 'Next',
    continue: 'Continue',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Copy failed. Select the text and copy it yourself.',
    nightLabel: (n) => `Night ${n}`,
    endlessLabel: (n) => `Night ${n}`,
    dailyLabel: (d) => d,
    saved: 'Progress saved.',
    reducedMotion: 'Reduced motion is on.',
    loading: 'Loading',
  },

  title: {
    start: 'Start night 1',
    continue: (n) => `Continue: night ${n}`,
    checkFirst: 'Take the 4-question check first',
    checkFirstNote: 'One minute. Your answers stay on this device.',
    restart: 'Start the campaign again',
    restartConfirm: 'This clears campaign progress (your codex and record stay). Start again?',
    endless: 'Endless nights',
    daily: 'Tonight’s shift',
    dailyDone: (line) => `Done today: ${line}`,
    afterCheck: 'Take the after-check',
    campaignDone: 'Campaign complete.',
  },

  nights: {
    n1: { name: 'First bell', brief: 'Kelip breaks into small offices through a backdoor that takes commands starting with the bytes KLP1. Tonight’s rule alerts on any TCP traffic from outside that contains the bytes KLP1.' },
    n2: { name: 'Senyap', brief: 'Kelip is still active. The previous shift tuned the rule to match its backdoor exactly: port 6200, short commands.' },
    n3: { name: 'Flood', brief: 'Kelip now also works from inside: one of our own workstations is sending KLP1 commands to its neighbours. Change control approved: the rule is yours to tune.' },
    n4: { name: 'Payday', brief: 'It is payday, so staff are shopping, paying and downloading: three times the usual traffic. Kelip is working at its usual pace.' },
    n5: { name: 'Yesterday’s ghost', brief: 'New intelligence: Kelip’s newer build sends KLP2 instead of KLP1, and it has been around for weeks. Write a rule for it and run it over the archive before tonight starts.' },
    n6: { name: 'It reads your rules', brief: 'Kelip has a copy of our rules. Expect it to change whatever your rule depends on most, in three waves.' },
    endless: { name: 'Endless', brief: (level, attacks) => `Night ${level}. Kelip keeps changing its habits; expect about ${plural(attacks, 'attack', 'attacks')} among the traffic.` },
    daily: { name: 'Tonight’s shift', brief: 'Everyone who plays today gets this same night. Tune, triage, and compare your dawn.' },
  },

  intel: 'Threat intelligence',
  handover: {
    label: 'Handover note',
    n2: '“Our cleanest rule ever. On last night’s traffic it raises zero false alarms.” Change freeze tonight: run it as it is.',
    n1: 'This is the rule the office already runs. Tonight you watch and triage.',
    unlocked: 'Tap a tile, or drag it onto the rule, to add that clause. Tap a clause in the rule to remove it.',
  },

  tune: {
    yourRule: 'Your rule',
    locked: 'Locked tonight',
    tray: 'Clause tiles',
    every: 'Every clause must match for the rule to fire. Adding a tile can never raise more alerts; removing one can never raise fewer.',
    preview: (n) => `On last night’s traffic this rule would have raised ${plural(n, 'alert', 'alerts')}.`,
    previewNone: 'No earlier night on record.',
    previewWas: (n) => `(Last night’s rule raised ${n}.)`,
    revNote: (from, to) => (from === to ? `rev ${to}` : `rev ${from} → ${to} when the night starts`),
    start: 'Start the night',
    portNeedsProto: 'Ports only exist for tcp and udp, so the port tile came off too.',
    slotEmpty: 'empty: matches anything',
    placed: 'In your rule',
    remove: (syntax) => `Remove ${syntax}`,
    place: (syntax) => `Place ${syntax}`,
    slots: { proto: 'Protocol', src: 'Source', dir: 'Direction', dst: 'Destination', dport: 'Destination port', content: 'Content', dsize: 'Payload size' },
    syntax: {
      proto: (v) => `protocol ${v}`,
      src: (v) => `source ${v}`,
      dir: (v) => `direction ${v}`,
      dst: (v) => `destination ${v}`,
      dport: (v) => `port ${v}`,
      content: (v) => `content:"${v}"`,
      dsize: (v) => `dsize:${v}`,
    },
    archiveRun: 'Run this rule over the archive',
    archiveTool: 'Archive: replay over every past night (once per run)',
    archiveDone: 'Archive used.',
  },

  tiles: {
    'proto:tcp': 'only TCP traffic',
    'proto:udp': 'only UDP traffic',
    'src:ext': 'from outside our network',
    'src:home': 'from inside our network (10.0.0.0/16)',
    'src:notscanner': 'from anywhere except 10.0.5.9, the authorised scanner',
    'dir:to': 'only traffic flowing from source to destination',
    'dst:home': 'to a host inside our network',
    'dst:ext': 'to a host outside our network',
    'dport:6200': 'destination port 6200 only',
    'dport:range': 'destination port 6000 to 6300',
    'dport:4444': 'destination port 4444 only',
    'dport:high': 'destination port 1024 or higher',
    'content:klp1': 'payload contains the bytes KLP1',
    'content:klp2': 'payload contains the bytes KLP2',
    'content:klp': 'payload contains KLP (so KLP1 and KLP2 both match)',
    'dsize:lt64': 'payload smaller than 64 bytes',
    'dsize:lt200': 'payload smaller than 200 bytes',
    'dsize:gt400': 'payload larger than 400 bytes',
    empty: { proto: 'ip: any protocol', src: 'any source', dir: '<>: either direction', dst: 'any destination', dport: 'any port', content: 'any payload', dsize: 'any size' },
  },

  night: {
    heading: 'Night',
    bells: (n) => `Alerts: ${n}`,
    silent: (n) => `Passed with no alert: ${n}`,
    silentNote: 'What they were, nobody can say yet.',
    skip: 'Skip to the queue',
    wave: (w) => `Wave ${w} of 3`,
    waveOver: (w, n) => `Wave ${w} is over: ${plural(n, 'alert', 'alerts')} so far. Kelip is reading your rule.`,
    waveHint: 'Before the next wave, Kelip will change whatever your most specific clause depends on. You can keep the rule or change it.',
    keepRule: 'Keep the rule',
    editRule: 'Change the rule',
    nextWave: (w) => `Start wave ${w}`,
  },

  triage: {
    heading: 'Queue',
    minutes: (left, total) => `${left} of ${total} minutes left`,
    minutesShort: (left) => `${left} min left`,
    empty: 'The queue is empty.',
    nearlyEmpty: 'Very few alerts tonight. Few alerts is not the same as few attacks.',
    endShift: 'End shift: go to dawn',
    endShiftConfirm: (n) => `${plural(n, 'ticket is', 'tickets are')} still open and will stay unhandled. End the shift?`,
    outOfMinutes: 'Out of minutes. Tickets with no evidence stay unhandled.',
    pick: 'Pick a ticket from the queue.',
    priority: (p) => ['', 'Priority 1 · high', 'Priority 2 · medium', 'Priority 3 · low'][p] || `Priority ${p}`,
    count: (n) => `×${n}`,
    tags: { archive: (label) => `Archive · ${label}`, hids: 'Host alert (Wazuh)', unusual: 'Unusual size', linked: (n) => `Linked: ${n}` },
    status: { escalate: 'Escalated', close: 'Closed', tier2: 'Tier 2', unhandled: 'Open' },
    evidence: {
      session: 'Session data',
      transaction: 'Transaction data',
      hostlog: 'Host log',
      pcap: 'Full packet capture',
      cost: (m) => `${m} min`,
      shared: 'shared by correlation',
      noAgent: 'This device has no agent, so it sends no host logs.',
      nothing: 'No lines for this connection.',
      payloadBytes: 'payload bytes (first 48):',
      transcript: 'transcript:',
    },
    evidenceWhat: {
      session: 'who, when, how much; no content',
      transaction: 'the requests and replies',
      hostlog: 'what the host itself logged',
      pcap: 'everything, raw bytes included',
    },
    needEvidence: 'Look at some evidence before you decide.',
    verdictHint: 'Escalate hands it to Tier 2, who contain real attacks. Close marks it harmless.',
    scoreKey: 'Each attack you contain +100 · each attack not contained −80 · each harmless ticket escalated −30 · each minute left +2 (only if you contained one)',
    zeekNote: 'Zeek: session and transaction data cost half.',
    aggregatedNote: (n) => `SIEM aggregation: ${n} alerts with the same rule, source and destination collapsed into this one ticket.`,
    queueCount: (n, open) => `${plural(n, 'ticket', 'tickets')}, ${open} open`,
    nextTicket: 'Next open ticket',
    escalate: 'Escalate',
    close: 'Close',
    tier2: 'Hand to Tier 2 (free, once a night)',
    backToQueue: 'Back to the queue',
    unusualNote: 'Baseline: this packet size is outside the normal range (more than 2 standard deviations from recent traffic). Unusual is not proof.',
    linkedNote: (n) => `${plural(n, 'other ticket shares', 'other tickets share')} this source address.`,
    hidsNote: 'Raised by the host agent. The network rule did not fire on this traffic.',
    archiveNote: (label) => `From the archive (${label}). No alert fired that night.`,
  },

  feedback: {
    // Never uses the four class names: those are named at dawn, after the player has lived them.
    rightEscalate: (why) => `Real attack. ${why} Escalated: Tier 2 will contain it.`,
    rightClose: (why) => `Harmless. ${why}`,
    wrongEscalate: (why) => `That was harmless. ${why} Escalating it sends Tier 2 after nothing.`,
    wrongClose: (why) => `That was a real attack. ${why} Closing it means nobody contains it.`,
    tier2: (v) => (v === 'escalate' ? 'Tier 2 found a real attack and escalated it.' : 'Tier 2 found it harmless and closed it.'),
    priority: 'It arrived marked priority 1. Priority tells you what to look at first, not whether it is real.',
  },

  /** Why an event was what it was, from its story. */
  story: {
    kelip: (s) => `Kelip ${s.big ? 'uploading a file to' : `sending the command “${s.op}” to`} ${s.hostName}${s.inside ? ' from inside the building' : ''}.`,
    invoice: (s) => `A supplier’s invoice for lamp posts: part number ${s.part} contains “KLP1”.`,
    report: (s) => `${s.hostName} was reading a threat-intelligence article about Kelip, which quotes “KLP1”.`,
    mail: (s) => (s.subject.includes('KLP') ? `Supplier mail about part ${s.subject.replace('Re: ', '').replace(' delivery date', '')}: the subject contains “KLP1”.` : `Ordinary supplier mail: “${s.subject}”.`),
    sandbox: () => 'Our partner’s feed replaying a captured Kelip sample into the malware sandbox (10.0.6.20). It looks like an attack; it is a recording.',
    scan: (s) => `The authorised vulnerability scanner (10.0.5.9) checking ${s.hostName} for a hidden Kelip implant.`,
    web: (s) => `A web page from ${s.site} for ${s.hostName}.`,
    tls: (s) => `Encrypted web traffic from ${s.site} for ${s.hostName}.`,
    dns: (s) => `A DNS lookup for ${s.name}.`,
    out: (s) => `${s.hostName} requesting a page from ${s.site}.`,
    smb: (s) => `${s.hostName} reading a shared file.`,
    backup: (s) => `The nightly backup from ${s.hostName}.`,
    ntp: () => 'A clock synchronisation request.',
    ping: () => 'An uplink check (ping).',
    update: (s) => `A signed software update for ${s.hostName}.`,
    x11: () => 'A contractor’s approved remote display session (change ticket CHG-1142).',
  },

  matched: {
    // FP: why it matched; the rule worked as written (a benign trigger).
    trigger: 'It matched every clause, so the rule worked as written; the traffic was still harmless.',
  },

  /** Which clause let an attack through. r = { slot, required, actual } */
  reason: (r) => {
    // r.reversed: the rule's <> read this event the other way round, so its
    // source stands in the rule's destination position and vice versa.
    const way = r.reversed ? ' (read the way your rule watches, with source and destination swapped)' : '';
    switch (r.slot) {
      case 'proto': return `Your rule required protocol ${r.required}. This one used ${r.actual}.`;
      case 'src':
        if (r.required.startsWith('!')) return `Your rule excluded the source ${r.required.slice(1)}. This one came from it${way}.`;
        return `Your rule required a source in ${r.required}. This one’s source was ${r.actual}${r.actual.startsWith('10.') ? ', inside our network' : ''}${way}.`;
      case 'dst': return `Your rule required a destination in ${r.required}. This one’s destination was ${r.actual}${way}.`;
      case 'dir': return `Your rule only watched one direction (->). This one flowed the other way, ${r.actual}.`;
      case 'dport': return `Your rule required destination port ${r.required}. This one’s destination port was ${r.actual}${way}.`;
      case 'content': return `Your rule required the content “${r.required}”. This one carried “${r.actual}”.`;
      case 'dsize':
        if (r.required.startsWith('<')) return `Your rule required a payload smaller than ${r.required.slice(1)} bytes. This one carried ${r.actual} bytes.`;
        if (r.required.startsWith('>')) return `Your rule required a payload larger than ${r.required.slice(1)} bytes. This one carried ${r.actual} bytes.`;
        return `Your rule required a payload of exactly ${r.required} bytes. This one carried ${r.actual} bytes.`;
      default: return '';
    }
  },

  dawn: {
    heading: 'Dawn',
    rowAlert: 'Alert',
    rowNoAlert: 'No alert',
    colAttack: 'Attack',
    colHarmless: 'Harmless',
    TP: 'True positive',
    FP: 'False positive',
    FN: 'False negative',
    TN: 'True negative',
    gloss: {
      TP: 'Alert, and it was an attack.',
      FP: 'Alert, but harmless.',
      TN: 'No alert, and harmless.',
      FN: 'No alert, but it was an attack. Nobody knew.',
    },
    handling: {
      contained: 'contained',
      closedByMistake: 'true positive, closed by mistake',
      neverOpened: 'true positive, never opened',
      escalatedByMistake: 'escalated by mistake',
      closed: 'closed',
      unopened: 'never opened',
      escalatedWithAttack: 'escalated with an attack in the same ticket',
      viaHids: 'raised by the host agent',
    },
    skip: 'Skip ahead',
    fnCard: (c) => `${c.clock} · ${c.src} → ${c.hostName} (${c.dst}) port ${c.dport}`,
    fnStory: (c) => `Kelip got into ${c.hostName} at ${c.clock}. No bell rang. Its window is still dark this morning.`,
    alertedButMissed: (n) => `But ${plural(n, 'attack that raised an alert was', 'attacks that raised an alert were')} not contained, because nobody escalated ${n === 1 ? 'it' : 'them'}. An alert only helps if someone acts on it.`,
    fnNoAgent: 'No host agent there either, so nothing else would have noticed.',
    noneMissed: 'Every attack tonight raised an alert.',
    quiet: (n) => `${plural(n, 'attack', 'attacks')} made no sound tonight. A quiet night proves nothing.`,
    conservative: 'Your course notes (slide 57) say detection rules should be “overly conservative”. That means leaning towards alerting: some alerts on innocent traffic are better than rules that miss malicious traffic.',
    hidsSaved: (c) => `The host agent on ${c.hostName} raised this one after the network rule missed it.`,
    reasonLabel: 'What let it through',
  },

  summary: {
    heading: 'The night in numbers',
    contained: (n, of) => `Attacks contained: ${n} of ${of}`,
    late: (n) => `Archive attacks contained late: ${n}`,
    missed: (n) => `Attacks not contained: ${n}`,
    wrong: (n) => `Harmless tickets escalated: ${n}`,
    minutes: (n) => `Minutes left: ${n}`,
    noBonus: '(no minute bonus without a contained attack)',
    score: (s) => `Score: ${s >= 0 ? '+' : ''}${s}`,
    parts: { contained: '+100 each', missed: '−80 each', wrongEscalations: '−30 each', lateContained: '+25 each', minutes: '+2 a minute' },
    fpMinutes: (m) => `Minutes spent on false positives: ${m} of 60.`,
    fpr: (fp, tn) => `False positive rate = FP ÷ (FP + TN) = ${fp} ÷ ${fp + tn} = ${pct(fp + tn ? fp / (fp + tn) : null)}`,
    real: (tp, fp) => `Share of alerts that were real = TP ÷ (TP + FP) = ${tp} ÷ ${tp + fp} = ${pct(tp + fp ? tp / (tp + fp) : null)}`,
    compareHead: 'The same rule over 30 simulated ordinary nights:',
    compare: (fpr, real) => `false positive rate ${pct(fpr)}, share of alerts real ${pct(real)}.`,
    baseRate: (same, fprNow, fprBefore, realNow, realBefore) =>
      `${same ? `The false positive rate is about the same (${pct(fprNow)} tonight, ${pct(fprBefore)} on ordinary nights)` : `The false positive rate was ${pct(fprNow)} tonight and ${pct(fprBefore)} on ordinary nights`}. Harmless traffic more than tripled while attacks did not, so the share of alerts that were real fell from ${pct(realBefore)} to ${pct(realNow)}. That is the base-rate effect: the rarer attacks are among events, the more of your alerts are false.${same ? '' : ' Part of the change also comes from the different false positive rate.'}`,
    baseRateNoFall: (realNow, realBefore) =>
      `Tonight’s share of alerts that were real (${pct(realNow)}) was not lower than on ordinary nights (${pct(realBefore)}). With only five attacks, one night is a small sample: on average, more harmless traffic at the same false positive rate means a smaller share of real alerts.`,
    baseRateTight: (fprNow) =>
      `Your rule raised alerts on almost no harmless traffic (false positive rate ${pct(fprNow)}), so tripling the traffic changed little.`,
    tightPrice: (missed) => `The price was paid elsewhere: ${plural(missed, 'attack', 'attacks')} raised no alert.`,
    nearMiss: (c) => {
      const what = c.kind === 'remove' ? `without ${c.syntax}` : c.old ? `with ${c.syntax} instead of ${c.old}` : `with ${c.syntax} added`;
      const bits = [];
      if (c.caught) bits.push(`it would have raised alerts on ${c.caught} more ${c.caught === 1 ? 'attack' : 'attacks'}`);
      if (c.fpDelta < 0) bits.push(`${plural(-c.fpDelta, 'false alarm', 'false alarms')} would never have reached your queue`);
      if (c.fpDelta > 0) bits.push(`at the cost of ${plural(c.fpDelta, 'more false alarm', 'more false alarms')}`);
      if (c.lost) bits.push(`though it would have missed ${plural(c.lost, 'attack', 'attacks')} you had an alert for`);
      return `Near miss: ${what}, ${bits.join(', ')}. A careful analyst would have scored ${c.gain} more.`;
    },
    waves: (w, attr) => `Before wave ${w}, Kelip changed its ${attr}.`,
    waveNone: (w) => `Before wave ${w}, Kelip found nothing in your rule it could change.`,
    attrs: { content: 'magic bytes (content)', dport: 'port', dsize: 'payload size', src: 'source (it moved inside or outside)', proto: 'protocol' },
    archiveHead: 'Retrospective analysis',
    archiveFound: (n, nights) => `Your new rule found ${plural(n, 'match', 'matches')} in the archive that raised no alert at the time${nights ? `, from ${nights}` : ''}.`,
    archiveAgain: (n) => `It also raised ${plural(n, 'old alert', 'old alerts')} again that had fired at the time.`,
    archiveSeen: 'You saw some of these at an earlier dawn. The previous shift’s nights were never reviewed: anything found there was unknown until now.',
    prevShift: (i) => `the previous shift’s night ${i}`,
    yourNight: (n) => `your night ${n}`,
    tools: 'Choose a tool',
    replay: 'Replay this night',
    stop: 'Stop here (progress saved)',
    nextNight: (n) => `Night ${n}`,
    finish: 'Finish the campaign',
    newCodex: (terms) => `New in your codex: ${terms}.`,
  },

  tools: {
    heading: 'Choose one tool for the rest of the campaign',
    choose: 'Take this one',
    zeek: { name: 'Zeek', desc: 'Session and transaction data cost half the minutes.' },
    wazuh: { name: 'Wazuh agent (HIDS)', desc: 'Once a night, the first attack your network rule misses on a host with an agent raises a host alert instead.' },
    aggregation: { name: 'SIEM aggregation', desc: 'Alerts with the same rule, source and destination collapse into one ticket with a count.' },
    correlation: { name: 'SIEM correlation', desc: 'Tickets from the same source address are linked: pulling one type of evidence on a ticket pulls the same type for its linked tickets at no extra cost.' },
    pulledpork: { name: 'PulledPork', desc: 'Each night’s rule update from PulledPork brings a newly published rule; you may borrow one of its clauses (one extra tile in your tray).' },
    baseline: { name: 'Baseline (statistical data)', desc: 'Marks alerts whose packet size is outside the normal range (more than 2 standard deviations). Unusual is not proof, and it is sometimes wrong.' },
    archive: { name: 'Archive', desc: 'Once per run, replay your current rule over every past night to see what it would have alerted on.' },
    tier2: { name: 'Tier 2 on call', desc: 'Once a night, hand one ticket to a senior analyst at no minute cost.' },
    owned: 'Your tools',
    granted: (syntax) => `Tonight’s PulledPork rule update included a clause you can borrow: ${syntax}`,
  },

  archive: {
    heading: 'Archive replay',
    perNight: (label, found, attacks) => `${label}: ${plural(found, 'new match', 'new matches')}${attacks != null ? `, ${attacks} of them attacks` : ''}`,
    queued: (n) => `${plural(n, 'archive match is', 'archive matches are')} waiting at the bottom of tonight’s queue.`,
    none: 'No new matches in the archive.',
    toolResult: (caught, extra) => `Over every past night, this rule would have raised alerts on ${plural(caught, 'attack', 'attacks')} that raised none at the time, and ${plural(extra, 'more false alarm', 'more false alarms')}.`,
  },

  end: {
    heading: 'Six nights done',
    total: (s) => `Campaign score: ${s >= 0 ? '+' : ''}${s}`,
    unlock: 'Endless nights and Tonight’s shift are open.',
    checkPrompt: 'Four last questions, the same kind as before, with new situations.',
  },

  endless: {
    integrity: (n) => `Network integrity: ${n}`,
    over: (nights, score) => `Integrity reached zero after ${plural(nights, 'night', 'nights')}. Score ${score}.`,
    best: (s) => `Best endless score: ${s}`,
    again: 'Start again',
    lost: (n) => `−${n} integrity`,
  },

  daily: {
    heading: 'Tonight’s shift',
    share: 'Copy your result',
    already: 'You already played today’s shift. This replay will not change your recorded result.',
    legend: '■ true positive  □ false positive  ● false negative  ○ true negative, then your score.',
  },

  record: {
    heading: 'Your record',
    matrix: 'Every night you have played',
    habitFN: 'You miss attacks more often than you raise false alarms: your rules have produced more false negatives than false positives (all nights, including the two with a locked rule).',
    habitFP: 'You raise false alarms more often than you miss attacks: your rules have produced more false positives than false negatives (all nights, including the two with a locked rule).',
    habitEven: 'You miss attacks about as often as you raise false alarms (all nights, including the two with a locked rule).',
    habitNone: 'Play a night to see your habit.',
    closedByMistake: (n) => `True positives you closed by mistake: ${n}`,
    escalatedByMistake: (n) => `Harmless tickets you escalated: ${n}`,
    nights: (n) => `Nights played: ${n}`,
    bestCampaign: (s) => `Best campaign score: ${s}`,
    bestEndless: (s) => `Best endless score: ${s}`,
    none: '–',
  },

  check: {
    heading: (phase) => (phase === 'pre' ? 'Before you start' : 'After six nights'),
    intro: 'Four short situations. Pick the answer you believe; there is no penalty.',
    progress: (i, n) => `${i} of ${n}`,
    result: (s, n) => `Correct: ${s} of ${n}`,
    noAnswersYet: 'The answers are not shown now, so the check after night 6 stays fair.',
    both: (pre, post, n) => `Before: ${pre} of ${n}. After: ${post} of ${n}.`,
    onlyPost: (post, n) => `After: ${post} of ${n}. (No before-check on record.)`,
    copyLine: 'Copy my result (one anonymous line)',
    done: 'Done',
    skip: 'Skip',
    pre: [
      {
        q: 'Your intrusion detection system raised no alerts all weekend. What does that tell you?',
        a: ['No attacks happened.', 'Either nothing happened, or something was missed by the rules or by a sensor that stopped working; the silence alone cannot tell you which.', 'The rules are well tuned.', 'The sensor must be broken.'],
        correct: 1,
      },
      {
        q: 'A detector flags 99% of attacks and wrongly flags 1% of harmless connections. 1 in 10,000 connections is an attack. When it raises an alert, roughly how likely is a real attack?',
        a: ['About 99%', 'About 50%', 'About 1%', 'At least 90%'],
        correct: 2,
      },
      {
        q: 'You add one more condition to a rule whose conditions must all match. What is guaranteed?',
        a: ['It will catch more attacks.', 'It will have fewer false negatives.', 'It cannot raise more alerts than before, and it may now miss attacks it used to catch.', 'It will be more accurate.'],
        correct: 2,
      },
      {
        q: 'Course notes say detection rules should be “overly conservative”. For alerting, what does that mean?',
        a: ['Alert only when absolutely certain.', 'Lean towards alerting: some alerts on innocent traffic are better than missing malicious traffic.', 'Use as few rules as possible.', 'Never change a rule once it works.'],
        correct: 1,
      },
    ],
    post: [
      {
        q: 'A new rule cut alerts from 30 a night to 2. Your manager says the network is now much safer. Best response?',
        a: ['Agree: fewer alerts means fewer attacks.', 'Fewer alerts may mean more false negatives; check what the new rule misses, for example by replaying it over archived traffic.', 'Agree: two alerts are easier to handle.', 'Disagree: more alerts always means more safety.'],
        correct: 1,
      },
      {
        q: 'A malware filter catches 95% of infected files and flags 2% of clean files by mistake. 1 in 1,000 files is infected. Of the files it flags, roughly what share are infected?',
        a: ['About 95%', 'About 50%', 'About 5%', 'About 2%'],
        correct: 2,
      },
      {
        q: 'Rule A is alert tcp any any -> any any (content:"X"; …). Rule B is the same with destination port 6200. Tonight’s attack contains X and uses destination port 4444. Compared with A, rule B tonight…',
        a: ['raises more alerts and catches the attack.', 'catches the attack with fewer false positives.', 'may raise fewer false positives but misses the attack.', 'behaves exactly the same.'],
        correct: 2,
      },
      {
        q: 'Rule X gives 12 false alarms a night and misses almost nothing. Rule Y gives none and misses 1 attack in 4. Which follows the “conservative” guidance, if analysts have time for the 12?',
        a: ['Y: false alarms waste time.', 'X: some alerts on innocent traffic are better than missing attacks.', 'Y: zero false alarms proves it is accurate.', 'Neither: the guidance is about storage.'],
        correct: 1,
      },
    ],
  },

  codex: {
    heading: 'Codex',
    empty: 'Entries appear here as you meet them in play.',
    slide: (s) => `Week 9 slides: ${s}`,
    source: (s) => `Source: ${s}`,
    yourExample: 'Your example',
    locked: '???',
    entries: {
      alert: { term: 'Alert', def: 'A message raised when traffic or host activity matches a rule, signature, anomaly or behaviour condition. An alert is a claim that something happened, not proof.', slide: 'S4, S44, S47' },
      snortRule: { term: 'Snort rule', def: 'A header (action, protocol, addresses, ports, direction) and options in parentheses (msg, content, classtype, sid, rev). Every clause must match for the rule to fire.', slide: 'S49–S55', note: 'Slide 5 prints ATTACK\\_RESPONSE and fast\\_pattern: those backslashes are typesetting errors, not Snort syntax.' },
      sidRev: { term: 'sid and rev', def: 'sid is the rule’s number: Snort reserves 0 to 999,999, and local rules start at 1,000,000. rev is the rule’s revision, raised (by convention, by one) each time the rule changes.', slide: 'S55', source: 'docs.snort.org (sid, rev)', note: 'The slide 5 rule, sid 2100498, is above 1,000,000 but is not local: it comes from a published ruleset.' },
      homeNet: { term: '$HOME_NET and $EXTERNAL_NET', def: 'Variables set in snort.conf. Here $HOME_NET is 10.0.0.0/16 and $EXTERNAL_NET is everything outside it (!$HOME_NET).', slide: 'S51' },
      session: { term: 'Session data', def: 'A record of a conversation between two endpoints: the five-tuple (source and destination address and port, protocol), timing and byte counts. It holds no content.', slide: 'S6–S7', note: 'Slide 7 glosses id.resp_p as the responding host’s protocol; it is the responding host’s port.' },
      transaction: { term: 'Transaction data', def: 'The messages exchanged inside a session: the requests and replies, such as an HTTP request and the server’s answer.', slide: 'S8' },
      hostlog: { term: 'Host log', def: 'What the host itself recorded, sent here as syslog by an agent. In SENYAP a host without an agent sends nothing; in real networks many devices can forward syslog without one.', slide: 'S13, S15' },
      syslogSeverity: { term: 'Syslog severity', def: 'PRI = facility × 8 + severity. Severity 5, Notice, means a normal but significant condition.', slide: 'S15–S16', source: 'RFC 5424', note: 'Slide 16 prints a stray quiz question in the Notice row.' },
      pcap: { term: 'Full packet capture', def: 'Everything that crossed the wire, content included. The most detailed evidence, and the most expensive to store and search.', slide: 'S9' },
      statistical: { term: 'Statistical data', def: 'Data derived from the other types, such as the normal range of packet sizes. Traffic far outside it deserves a look, but unusual is not proof.', slide: 'S10–S11' },
      TP: { term: 'True positive', def: 'An alert, and there was an incident. The rule did its job; someone still has to act on it.', slide: 'S59–S60', note: 'Slide 59 says an issued alert receives one of four classifications. An issued alert can only be a true or a false positive; true and false negatives describe the absence of an alert.' },
      FP: { term: 'False positive', def: 'An alert, but no incident. False positives cost analyst time that real alerts needed.', slide: 'S59–S60', note: 'An issued alert is either a true or a false positive, never a negative (slide 59 says “one of four”).' },
      benignTrigger: { term: 'Benign trigger', def: 'Harmless activity that matched the rule exactly. The rule worked as written, and the alert is still a false positive.', slide: 'S59' },
      TN: { term: 'True negative', def: 'No alert, and no incident: harmless traffic correctly left alone.', slide: 'S59–S60' },
      FN: { term: 'False negative', def: 'No alert, but there was an incident. Nobody knows, so the damage can go on for a long time.', slide: 'S59–S60' },
      closedByMistake: { term: 'True positive, closed by mistake', def: 'The alert fired on a real attack and the analyst closed it. It stays a true positive: mishandled by the analyst, not missed by the rule.', slide: 'S59', note: 'Slide 59 does not discuss mishandled alerts; this follows from its rule that the class depends only on whether an alert fired and whether there was an incident.' },
      escalation: { term: 'Escalation', def: 'Handing a suspected true positive to a higher tier, who confirm the incident and contain it. Detecting is not stopping.', slide: 'S61' },
      priority: { term: 'Priority', def: 'Snort sets an alert’s priority from the rule’s classtype. Priority says which alert to look at first. It does not say the alert is real.', slide: 'S46, S55' },
      conservative: { term: '“Overly conservative” rules', def: 'Means leaning towards alerting: some alerts on innocent traffic are better than rules that miss malicious traffic. It does not mean alerting less.', slide: 'S57, S68', note: 'Slides 57 and 68 stop at “should be overly conservative”; Cisco’s full course text gives the reason above.' },
      fpr: { term: 'False positive rate', def: 'FP ÷ (FP + TN): the share of harmless events that raised an alert.', slide: '–', source: 'Axelsson (2000), ACM TISSEC 3(3)' },
      shareReal: { term: 'Share of alerts that were real', def: 'TP ÷ (TP + FP), also called precision. It falls when harmless traffic grows relative to attacks, even if the false positive rate stays the same.', slide: '–', source: 'Axelsson (2000), ACM TISSEC 3(3)' },
      baseRate: { term: 'Base-rate effect', def: 'When attacks are rare among all events, even a low false positive rate can mean most alerts are false. At the same false positive rate and detection rate, the rarer attacks are, the larger the share of false alerts.', slide: '–', source: 'Axelsson (2000), ACM TISSEC 3(3)' },
      rsa: { term: 'Retrospective security analysis', def: 'Running new rules or intelligence over archived data, to find false negatives that happened long ago.', slide: 'S62' },
      evasion: { term: 'Evasion', def: 'Attackers vary the features of their attacks to slip past rules. A rule that depends on one narrow feature is easy to dodge.', slide: 'S68' },
      zeek: { term: 'Zeek', def: 'A network security monitor that logs sessions and transactions, mainly through scripts (policies) rather than signatures.', slide: 'S41, S43' },
      hids: { term: 'HIDS (Wazuh)', def: 'Host-based intrusion detection: an agent on the host watches files, logs and processes. Wazuh, a fork of OSSEC, replaced OSSEC in Security Onion 2.0–2.3.', slide: 'S13, S41–S42', source: 'Security Onion blog, 28 Mar 2023', note: 'Security Onion 2.4 (2023) replaced Wazuh with Elastic Agent.' },
      siem: { term: 'SIEM', def: 'Security information and event management: collects, normalises, correlates and aggregates events and reports on them.', slide: 'S18', note: 'The figure on slide 18 is labelled “SIEM Inputs and Outputs” but shows symmetric and asymmetric encryption.' },
      pulledpork: { term: 'PulledPork', def: 'A rule-management tool that downloads and updates Snort rules automatically.', slide: 'S40, S54' },
      tiers: { term: 'Tier 1 and Tier 2', def: 'Tier 1 analysts work the alert queue; suspected incidents go to Tier 2 and above to investigate and contain.', slide: 'S57, S61' },
      securityOnion: { term: 'Security Onion', def: 'A Linux suite of monitoring tools. Security Onion 2 (2020) removed Sguil, Squert and CapME and uses Suricata, not Snort. SENYAP uses Snort syntax because your course examines it.', slide: 'S38–S43', source: 'Security Onion blog, 16 Oct 2020' },
    },
    examples: {
      alert: (x) => `Night ${x.night}, ${x.clock}: sid ${x.sid} on ${x.src} → ${x.dst}:${x.dport}.`,
      event: (x) => `Night ${x.night}, ${x.clock}: ${x.src} → ${x.dst}${x.dport != null ? `:${x.dport}` : ''}. ${x.story}`,
      rule: (x) => x.rule,
      rates: (x) => x.text,
      plain: (x) => x.text,
    },
  },

  a11y: {
    bell: (msg, clock) => `Alert at ${clock}: ${msg}`,
    scene: 'A street at night. The office building’s lit windows are the hosts on the network.',
    sceneDawn: 'Dawn over the street. Some windows stayed dark.',
    fn: (text) => `False negative: ${text}`,
  },
};
