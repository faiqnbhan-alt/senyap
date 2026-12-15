// Bahasa Melayu. Istilah teknikal kekal dalam bahasa Inggeris.
// Struktur sama dengan content/en.js; kunci yang tiada di sini jatuh balik ke bahasa Inggeris.
// DRAF: untuk disemak oleh pelajar (proofread).

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const pct = (x) => (x == null ? '–' : `${Math.round(x * 100)}%`);

export default {
  meta: {
    lang: 'ms',
    title: 'SENYAP',
    tagline: 'Senyap: tanpa bunyi.',
    pitch: 'Anda memantau rangkaian sebuah bangunan kecil, satu malam pada satu masa. Pada waktu subuh, anda tahu apa yang terlepas.',
  },

  ui: {
    mute: 'Matikan bunyi',
    unmute: 'Hidupkan bunyi',
    codex: 'Codex',
    record: 'Rekod anda',
    recordShort: 'Rekod',
    language: 'English',
    languageShort: 'EN',
    close: 'Tutup',
    back: 'Kembali',
    menu: 'Menu',
    skip: 'Langkau',
    next: 'Seterusnya',
    continue: 'Teruskan',
    copy: 'Salin',
    copied: 'Disalin',
    copyFailed: 'Gagal menyalin. Pilih teks dan salin sendiri.',
    nightLabel: (n) => `Malam ${n}`,
    endlessLabel: (n) => `Malam ${n}`,
    dailyLabel: (d) => d,
    saved: 'Kemajuan disimpan.',
    reducedMotion: 'Gerakan dikurangkan.',
    loading: 'Memuatkan',
  },

  title: {
    start: 'Mula malam 1',
    continue: (n) => `Sambung: malam ${n}`,
    checkFirst: 'Jawab semakan 4 soalan dahulu',
    checkFirstNote: 'Satu minit. Jawapan anda kekal dalam peranti ini.',
    restart: 'Mula semula kempen',
    restartConfirm: 'Kemajuan kempen akan dipadam (codex dan rekod kekal). Mula semula?',
    endless: 'Malam tanpa henti',
    daily: 'Syif malam ini',
    dailyDone: (line) => `Selesai hari ini: ${line}`,
    afterCheck: 'Jawab semakan selepas',
    campaignDone: 'Kempen selesai.',
  },

  nights: {
    n1: { name: 'Loceng pertama', brief: 'Kelip menceroboh pejabat kecil melalui backdoor yang menerima arahan bermula dengan bait KLP1. Rule malam ini memberi alert bagi sebarang trafik TCP dari luar yang mengandungi bait KLP1.' },
    n2: { name: 'Senyap', brief: 'Kelip masih aktif. Syif sebelum ini telah menala rule supaya tepat dengan backdoor itu: port 6200, arahan pendek.' },
    n3: { name: 'Banjir', brief: 'Kelip kini juga bergerak dari dalam: salah satu workstation kita menghantar arahan KLP1 kepada jirannya. Change control diluluskan: rule ini milik anda untuk ditala.' },
    n4: { name: 'Hari gaji', brief: 'Hari ini hari gaji, jadi staf membeli-belah, membayar dan memuat turun: trafik tiga kali ganda. Kelip bekerja pada kadar biasa.' },
    n5: { name: 'Hantu semalam', brief: 'Risikan baharu: binaan Kelip yang lebih baharu menghantar KLP2, bukan KLP1, dan sudah wujud berminggu-minggu. Tulis rule untuknya dan jalankan ke atas arkib sebelum malam bermula.' },
    n6: { name: 'Ia membaca rule anda', brief: 'Kelip mempunyai salinan rule kita. Jangkakan ia menukar apa sahaja yang paling diharapkan oleh rule anda, dalam tiga gelombang.' },
    endless: { name: 'Tanpa henti', brief: (level, attacks) => `Malam ${level}. Kelip terus mengubah tabiatnya; jangkakan kira-kira ${attacks} serangan dalam trafik.` },
    daily: { name: 'Syif malam ini', brief: 'Semua yang bermain hari ini mendapat malam yang sama. Tala, triage, dan bandingkan subuh anda.' },
  },

  intel: 'Threat intelligence',
  handover: {
    label: 'Nota serah tugas',
    n2: '“Rule paling bersih kita. Pada trafik malam semalam ia memberi sifar false alarm.” Change freeze malam ini: jalankan seadanya.',
    n1: 'Ini rule yang sudah digunakan pejabat. Malam ini anda memerhati dan membuat triage.',
    unlocked: 'Ketik jubin, atau seret ke atas rule, untuk menambah clause itu. Ketik clause dalam rule untuk membuangnya.',
  },

  tune: {
    yourRule: 'Rule anda',
    locked: 'Dikunci malam ini',
    tray: 'Jubin clause',
    every: 'Setiap clause mesti sepadan untuk rule berbunyi. Menambah jubin tidak akan sekali-kali menaikkan lebih banyak alert; membuang jubin tidak akan sekali-kali menaikkan kurang alert.',
    preview: (n) => `Pada trafik malam semalam, rule ini akan memberi ${n} alert.`,
    previewNone: 'Tiada rekod malam sebelumnya.',
    previewWas: (n) => `(Rule malam semalam memberi ${n}.)`,
    revNote: (from, to) => (from === to ? `rev ${to}` : `rev ${from} → ${to} apabila malam bermula`),
    start: 'Mula malam',
    portNeedsProto: 'Port hanya wujud untuk tcp dan udp, jadi jubin port turut dibuang.',
    slotEmpty: 'kosong: sepadan dengan apa sahaja',
    placed: 'Dalam rule anda',
    remove: (syntax) => `Buang ${syntax}`,
    place: (syntax) => `Letak ${syntax}`,
    slots: { proto: 'Protokol', src: 'Sumber', dir: 'Arah', dst: 'Destinasi', dport: 'Port destinasi', content: 'Content', dsize: 'Saiz payload' },
    syntax: {
      proto: (v) => `protokol ${v}`,
      src: (v) => `sumber ${v}`,
      dir: (v) => `arah ${v}`,
      dst: (v) => `destinasi ${v}`,
      dport: (v) => `port ${v}`,
      content: (v) => `content:"${v}"`,
      dsize: (v) => `dsize:${v}`,
    },
    archiveRun: 'Jalankan rule ini ke atas arkib',
    archiveTool: 'Archive: main semula ke atas setiap malam lepas (sekali setiap larian)',
    archiveDone: 'Archive telah digunakan.',
  },

  tiles: {
    'proto:tcp': 'hanya trafik TCP',
    'proto:udp': 'hanya trafik UDP',
    'src:ext': 'dari luar rangkaian kita',
    'src:home': 'dari dalam rangkaian kita (10.0.0.0/16)',
    'src:notscanner': 'dari mana-mana kecuali 10.0.5.9, pengimbas yang dibenarkan',
    'dir:to': 'hanya trafik dari sumber ke destinasi',
    'dst:home': 'ke hos di dalam rangkaian kita',
    'dst:ext': 'ke hos di luar rangkaian kita',
    'dport:6200': 'port destinasi 6200 sahaja',
    'dport:range': 'port destinasi 6000 hingga 6300',
    'dport:4444': 'port destinasi 4444 sahaja',
    'dport:high': 'port destinasi 1024 dan ke atas',
    'content:klp1': 'payload mengandungi bait KLP1',
    'content:klp2': 'payload mengandungi bait KLP2',
    'content:klp': 'payload mengandungi KLP (jadi KLP1 dan KLP2 sama-sama sepadan)',
    'dsize:lt64': 'payload kurang daripada 64 bait',
    'dsize:lt200': 'payload kurang daripada 200 bait',
    'dsize:gt400': 'payload lebih daripada 400 bait',
    empty: { proto: 'ip: sebarang protokol', src: 'sebarang sumber', dir: '<>: mana-mana arah', dst: 'sebarang destinasi', dport: 'sebarang port', content: 'sebarang payload', dsize: 'sebarang saiz' },
  },

  night: {
    heading: 'Malam',
    bells: (n) => `Alert: ${n}`,
    silent: (n) => `Lalu tanpa alert: ${n}`,
    silentNote: 'Apa sebenarnya ia, belum ada yang tahu.',
    skip: 'Terus ke queue',
    wave: (w) => `Gelombang ${w} daripada 3`,
    waveOver: (w, n) => `Gelombang ${w} tamat: ${n} alert setakat ini. Kelip sedang membaca rule anda.`,
    waveHint: 'Sebelum gelombang seterusnya, Kelip akan menukar apa sahaja yang diharapkan oleh clause anda yang paling spesifik. Anda boleh kekalkan atau ubah rule.',
    keepRule: 'Kekalkan rule',
    editRule: 'Ubah rule',
    nextWave: (w) => `Mula gelombang ${w}`,
  },

  triage: {
    heading: 'Queue',
    minutes: (left, total) => `${left} daripada ${total} minit lagi`,
    minutesShort: (left) => `${left} minit lagi`,
    empty: 'Queue kosong.',
    nearlyEmpty: 'Sangat sedikit alert malam ini. Sedikit alert tidak sama dengan sedikit serangan.',
    endShift: 'Tamat syif: ke subuh',
    endShiftConfirm: (n) => `${n} tiket masih terbuka dan akan kekal tidak diurus. Tamatkan syif?`,
    outOfMinutes: 'Minit sudah habis. Tiket tanpa bukti kekal tidak diurus.',
    pick: 'Pilih tiket dari queue.',
    priority: (p) => ['', 'Priority 1 · tinggi', 'Priority 2 · sederhana', 'Priority 3 · rendah'][p] || `Priority ${p}`,
    count: (n) => `×${n}`,
    tags: { archive: (label) => `Arkib · ${label}`, hids: 'Alert hos (Wazuh)', unusual: 'Saiz luar biasa', linked: (n) => `Berkait: ${n}` },
    status: { escalate: 'Escalated', close: 'Closed', tier2: 'Tier 2', unhandled: 'Terbuka' },
    evidence: {
      session: 'Session data',
      transaction: 'Transaction data',
      hostlog: 'Host log',
      pcap: 'Full packet capture',
      cost: (m) => `${m} minit`,
      shared: 'dikongsi melalui korelasi',
      noAgent: 'Peranti ini tiada agent, jadi ia tidak menghantar host log.',
      nothing: 'Tiada baris untuk sambungan ini.',
      payloadBytes: 'bait payload (48 pertama):',
      transcript: 'transkrip:',
    },
    evidenceWhat: {
      session: 'siapa, bila, berapa banyak; tiada kandungan',
      transaction: 'permintaan dan balasan',
      hostlog: 'apa yang dilog oleh hos itu sendiri',
      pcap: 'semuanya, termasuk bait mentah',
    },
    needEvidence: 'Lihat sekurang-kurangnya satu bukti sebelum membuat keputusan.',
    verdictHint: 'Escalate menyerahkannya kepada Tier 2, yang membendung serangan sebenar. Close menandakannya tidak berbahaya.',
    scoreKey: 'Setiap serangan dibendung +100 · setiap serangan tidak dibendung −80 · setiap tiket tidak berbahaya yang di-escalate −30 · setiap minit berbaki +2 (hanya jika anda membendung sekurang-kurangnya satu)',
    zeekNote: 'Zeek: session dan transaction data separuh harga.',
    aggregatedNote: (n) => `SIEM aggregation: ${n} alert dengan rule, sumber dan destinasi yang sama digabungkan menjadi satu tiket.`,
    queueCount: (n, open) => `${n} tiket, ${open} terbuka`,
    nextTicket: 'Tiket terbuka seterusnya',
    escalate: 'Escalate',
    close: 'Close',
    tier2: 'Serah kepada Tier 2 (percuma, sekali semalam)',
    backToQueue: 'Kembali ke queue',
    unusualNote: 'Baseline: saiz paket ini di luar julat biasa (lebih daripada 2 sisihan piawai daripada trafik terkini). Luar biasa bukan bukti.',
    linkedNote: (n) => `${n} tiket lain berkongsi alamat sumber ini.`,
    hidsNote: 'Dinaikkan oleh agent hos. Network rule tidak berbunyi pada trafik ini.',
    archiveNote: (label) => `Dari arkib (${label}). Tiada alert pada malam itu.`,
  },

  feedback: {
    rightEscalate: (why) => `Serangan sebenar. ${why} Di-escalate: Tier 2 akan membendungnya.`,
    rightClose: (why) => `Tidak berbahaya. ${why}`,
    wrongEscalate: (why) => `Itu tidak berbahaya. ${why} Escalate menghantar Tier 2 mengejar sesuatu yang tiada.`,
    wrongClose: (why) => `Itu serangan sebenar. ${why} Menutupnya bermakna tiada siapa membendungnya.`,
    tier2: (v) => (v === 'escalate' ? 'Tier 2 mendapati serangan sebenar dan meng-escalate-nya.' : 'Tier 2 mendapati ia tidak berbahaya dan menutupnya.'),
    priority: 'Ia tiba dengan tanda priority 1. Priority memberitahu apa yang perlu dilihat dahulu, bukan sama ada ia benar.',
  },

  story: {
    kelip: (s) => `Kelip ${s.big ? 'memuat naik fail ke' : `menghantar arahan “${s.op}” ke`} ${s.hostName}${s.inside ? ' dari dalam bangunan' : ''}.`,
    invoice: (s) => `Invois pembekal untuk tiang lampu: nombor bahagian ${s.part} mengandungi “KLP1”.`,
    report: (s) => `${s.hostName} sedang membaca artikel threat intelligence tentang Kelip, yang memetik “KLP1”.`,
    mail: (s) => (s.subject.includes('KLP') ? `E-mel pembekal tentang bahagian ${s.subject.replace('Re: ', '').replace(' delivery date', '')}: subjeknya mengandungi “KLP1”.` : `E-mel biasa daripada pembekal: “${s.subject}”.`),
    sandbox: () => 'Suapan rakan kongsi kita memainkan semula sampel Kelip yang ditangkap ke dalam malware sandbox (10.0.6.20). Ia nampak seperti serangan; ia hanya rakaman.',
    scan: (s) => `Pengimbas kerentanan yang dibenarkan (10.0.5.9) memeriksa ${s.hostName} untuk implan Kelip yang tersembunyi.`,
    web: (s) => `Halaman web dari ${s.site} untuk ${s.hostName}.`,
    tls: (s) => `Trafik web tersulit dari ${s.site} untuk ${s.hostName}.`,
    dns: (s) => `Carian DNS untuk ${s.name}.`,
    out: (s) => `${s.hostName} meminta halaman dari ${s.site}.`,
    smb: (s) => `${s.hostName} membaca fail kongsi.`,
    backup: (s) => `Backup malam dari ${s.hostName}.`,
    ntp: () => 'Permintaan penyegerakan jam.',
    ping: () => 'Semakan uplink (ping).',
    update: (s) => `Kemas kini perisian bertandatangan untuk ${s.hostName}.`,
    x11: () => 'Sesi paparan jauh kontraktor yang diluluskan (tiket perubahan CHG-1142).',
  },

  matched: {
    trigger: 'Ia sepadan dengan setiap clause, jadi rule berfungsi seperti yang ditulis; trafik itu tetap tidak berbahaya.',
  },

  reason: (r) => {
    const way = r.reversed ? ' (dibaca mengikut arah yang diperhati rule anda, dengan sumber dan destinasi bertukar)' : '';
    switch (r.slot) {
      case 'proto': return `Rule anda memerlukan protokol ${r.required}. Yang ini menggunakan ${r.actual}.`;
      case 'src':
        if (r.required.startsWith('!')) return `Rule anda mengecualikan sumber ${r.required.slice(1)}. Yang ini datang dari situ${way}.`;
        return `Rule anda memerlukan sumber dalam ${r.required}. Sumber yang ini ialah ${r.actual}${r.actual.startsWith('10.') ? ', di dalam rangkaian kita' : ''}${way}.`;
      case 'dst': return `Rule anda memerlukan destinasi dalam ${r.required}. Destinasi yang ini ialah ${r.actual}${way}.`;
      case 'dir': return `Rule anda hanya memerhati satu arah (->). Yang ini mengalir ke arah bertentangan, ${r.actual}.`;
      case 'dport': return `Rule anda memerlukan port destinasi ${r.required}. Port destinasi yang ini ialah ${r.actual}${way}.`;
      case 'content': return `Rule anda memerlukan content “${r.required}”. Yang ini membawa “${r.actual}”.`;
      case 'dsize':
        if (r.required.startsWith('<')) return `Rule anda memerlukan payload kurang daripada ${r.required.slice(1)} bait. Yang ini membawa ${r.actual} bait.`;
        if (r.required.startsWith('>')) return `Rule anda memerlukan payload lebih daripada ${r.required.slice(1)} bait. Yang ini membawa ${r.actual} bait.`;
        return `Rule anda memerlukan payload tepat ${r.required} bait. Yang ini membawa ${r.actual} bait.`;
      default: return '';
    }
  },

  dawn: {
    heading: 'Subuh',
    rowAlert: 'Alert',
    rowNoAlert: 'Tiada alert',
    colAttack: 'Serangan',
    colHarmless: 'Tidak berbahaya',
    TP: 'True positive',
    FP: 'False positive',
    FN: 'False negative',
    TN: 'True negative',
    gloss: {
      TP: 'Ada alert, dan ia serangan.',
      FP: 'Ada alert, tetapi tidak berbahaya.',
      TN: 'Tiada alert, dan tidak berbahaya.',
      FN: 'Tiada alert, tetapi ia serangan. Tiada siapa tahu.',
    },
    handling: {
      contained: 'dibendung',
      closedByMistake: 'true positive, ditutup tersilap',
      neverOpened: 'true positive, tidak pernah dibuka',
      escalatedByMistake: 'di-escalate tersilap',
      closed: 'ditutup',
      unopened: 'tidak pernah dibuka',
      escalatedWithAttack: 'di-escalate bersama serangan dalam tiket yang sama',
      viaHids: 'dinaikkan oleh agent hos',
    },
    skip: 'Langkau ke hadapan',
    fnCard: (c) => `${c.clock} · ${c.src} → ${c.hostName} (${c.dst}) port ${c.dport}`,
    fnStory: (c) => `Kelip masuk ke ${c.hostName} pada ${c.clock}. Tiada loceng berbunyi. Tingkapnya masih gelap pagi ini.`,
    alertedButMissed: (n) => `Tetapi ${n} serangan yang mempunyai alert tidak dibendung kerana tiada siapa meng-escalate-nya. Alert hanya membantu jika ada yang bertindak.`,
    fnNoAgent: 'Tiada agent hos di situ juga, jadi tiada apa-apa lagi yang akan perasan.',
    noneMissed: 'Setiap serangan malam ini menaikkan alert.',
    quiet: (n) => `${n} serangan tidak berbunyi malam ini. Malam yang sunyi tidak membuktikan apa-apa.`,
    conservative: 'Nota kursus anda (slaid 57) menyatakan detection rules patut “overly conservative”. Maksudnya cenderung memberi alert: beberapa alert pada trafik yang tidak bersalah lebih baik daripada rule yang terlepas trafik berniat jahat.',
    hidsSaved: (c) => `Agent hos pada ${c.hostName} menaikkan alert ini selepas network rule terlepas.`,
    reasonLabel: 'Apa yang membenarkannya lolos',
  },

  summary: {
    heading: 'Malam dalam angka',
    contained: (n, of) => `Serangan dibendung: ${n} daripada ${of}`,
    late: (n) => `Serangan arkib dibendung lewat: ${n}`,
    missed: (n) => `Serangan tidak dibendung: ${n}`,
    wrong: (n) => `Tiket tidak berbahaya yang di-escalate: ${n}`,
    minutes: (n) => `Minit berbaki: ${n}`,
    noBonus: '(tiada bonus minit tanpa serangan yang dibendung)',
    score: (s) => `Skor: ${s >= 0 ? '+' : ''}${s}`,
    parts: { contained: '+100 setiap satu', missed: '−80 setiap satu', wrongEscalations: '−30 setiap satu', lateContained: '+25 setiap satu', minutes: '+2 seminit' },
    fpMinutes: (m) => `Minit yang dihabiskan untuk false positive: ${m} daripada 60.`,
    fpr: (fp, tn) => `False positive rate = FP ÷ (FP + TN) = ${fp} ÷ ${fp + tn} = ${pct(fp + tn ? fp / (fp + tn) : null)}`,
    real: (tp, fp) => `Peratus alert yang benar = TP ÷ (TP + FP) = ${tp} ÷ ${tp + fp} = ${pct(tp + fp ? tp / (tp + fp) : null)}`,
    compareHead: 'Rule yang sama ke atas 30 malam biasa yang disimulasi:',
    compare: (fpr, real) => `false positive rate ${pct(fpr)}, peratus alert yang benar ${pct(real)}.`,
    baseRate: (same, fprNow, fprBefore, realNow, realBefore) =>
      `${same ? `False positive rate lebih kurang sama (${pct(fprNow)} malam ini, ${pct(fprBefore)} pada malam biasa)` : `False positive rate ialah ${pct(fprNow)} malam ini dan ${pct(fprBefore)} pada malam biasa`}. Trafik tidak berbahaya bertambah lebih tiga kali ganda tetapi serangan tidak, jadi peratus alert yang benar jatuh daripada ${pct(realBefore)} kepada ${pct(realNow)}. Inilah base-rate effect: semakin jarang serangan dalam semua peristiwa, semakin banyak alert anda yang palsu.${same ? '' : ' Sebahagian perubahan juga datang daripada false positive rate yang berbeza.'}`,
    baseRateNoFall: (realNow, realBefore) =>
      `Peratus alert yang benar malam ini (${pct(realNow)}) tidak lebih rendah daripada malam biasa (${pct(realBefore)}). Dengan hanya lima serangan, satu malam ialah sampel kecil: secara purata, lebih banyak trafik tidak berbahaya pada false positive rate yang sama bermakna peratus alert benar yang lebih kecil.`,
    baseRateTight: (fprNow) =>
      `Rule anda hampir tidak menaikkan alert pada trafik tidak berbahaya (false positive rate ${pct(fprNow)}), jadi trafik tiga kali ganda tidak banyak mengubah.`,
    tightPrice: (missed) => `Harganya dibayar di tempat lain: ${missed} serangan tidak menaikkan alert.`,
    nearMiss: (c) => {
      const what = c.kind === 'remove' ? `tanpa ${c.syntax}` : c.old ? `dengan ${c.syntax} menggantikan ${c.old}` : `dengan ${c.syntax} ditambah`;
      const bits = [];
      if (c.caught) bits.push(`ia akan menaikkan alert pada ${c.caught} lagi serangan`);
      if (c.fpDelta < 0) bits.push(`${-c.fpDelta} false alarm tidak akan sampai ke queue anda`);
      if (c.fpDelta > 0) bits.push(`dengan kos ${c.fpDelta} lagi false alarm`);
      if (c.lost) bits.push(`walaupun ia akan terlepas ${c.lost} serangan yang anda ada alertnya`);
      return `Hampir: ${what}, ${bits.join(', ')}. Analis yang teliti akan mendapat ${c.gain} mata lagi.`;
    },
    waves: (w, attr) => `Sebelum gelombang ${w}, Kelip menukar ${attr}.`,
    waveNone: (w) => `Sebelum gelombang ${w}, Kelip tidak menemui apa-apa dalam rule anda yang boleh ditukar.`,
    attrs: { content: 'magic bytes (content)', dport: 'port', dsize: 'saiz payload', src: 'sumber (ia berpindah ke dalam atau ke luar)', proto: 'protokol' },
    archiveHead: 'Retrospective analysis',
    archiveFound: (n) => `Rule baharu anda menemui ${n} padanan dalam arkib yang tidak menaikkan alert pada masa itu.`,
    archiveAgain: (n) => `Ia juga menaikkan semula ${n} alert lama yang memang berbunyi pada masa itu.`,
    archiveSeen: 'Sebahagian daripadanya anda sudah lihat pada subuh yang lalu. Malam-malam syif sebelum ini tidak pernah disemak: apa yang ditemui di situ tidak diketahui sehingga kini.',
    prevShift: (i) => `malam ${i} syif sebelum ini`,
    yourNight: (n) => `malam ${n} anda`,
    tools: 'Pilih alat',
    replay: 'Main semula malam ini',
    stop: 'Berhenti di sini (kemajuan disimpan)',
    nextNight: (n) => `Malam ${n}`,
    finish: 'Tamatkan kempen',
    newCodex: (terms) => `Baharu dalam codex anda: ${terms}.`,
  },

  tools: {
    heading: 'Pilih satu alat untuk baki kempen',
    choose: 'Ambil yang ini',
    zeek: { name: 'Zeek', desc: 'Session dan transaction data hanya separuh minit.' },
    wazuh: { name: 'Wazuh agent (HIDS)', desc: 'Sekali semalam, serangan pertama yang terlepas oleh network rule pada hos yang ada agent akan menaikkan alert hos.' },
    aggregation: { name: 'SIEM aggregation', desc: 'Alert dengan rule, sumber dan destinasi yang sama digabung menjadi satu tiket dengan kiraan.' },
    correlation: { name: 'SIEM correlation', desc: 'Tiket dari alamat sumber yang sama dikaitkan: mengambil satu jenis bukti pada satu tiket turut mengambil jenis yang sama untuk tiket berkaitan tanpa kos tambahan.' },
    pulledpork: { name: 'PulledPork', desc: 'Kemas kini rule PulledPork setiap malam membawa rule yang baru diterbitkan; anda boleh meminjam satu clause daripadanya (satu jubin tambahan dalam dulang).' },
    baseline: { name: 'Baseline (statistical data)', desc: 'Menandakan alert yang saiz paketnya di luar julat biasa (lebih daripada 2 sisihan piawai). Luar biasa bukan bukti, dan kadangkala salah.' },
    archive: { name: 'Archive', desc: 'Sekali setiap larian, mainkan semula rule semasa anda ke atas setiap malam lepas untuk melihat apa yang akan dinaikkan alert.' },
    tier2: { name: 'Tier 2 sedia dipanggil', desc: 'Sekali semalam, serahkan satu tiket kepada analis kanan tanpa kos minit.' },
    owned: 'Alat anda',
    granted: (syntax) => `Kemas kini rule PulledPork malam ini mengandungi clause yang boleh anda pinjam: ${syntax}`,
  },

  archive: {
    heading: 'Main semula arkib',
    perNight: (label, found, attacks) => `${label}: ${found} padanan baharu${attacks != null ? `, ${attacks} daripadanya serangan` : ''}`,
    queued: (n) => `${n} padanan arkib menunggu di bahagian bawah queue malam ini.`,
    none: 'Tiada padanan baharu dalam arkib.',
    toolResult: (caught, extra) => `Ke atas semua malam lepas, rule ini akan menaikkan alert pada ${caught} serangan yang tiada alert pada masa itu, dan ${extra} lagi false alarm.`,
  },

  end: {
    heading: 'Enam malam selesai',
    total: (s) => `Skor kempen: ${s >= 0 ? '+' : ''}${s}`,
    unlock: 'Malam tanpa henti dan Syif malam ini kini dibuka.',
    checkPrompt: 'Empat soalan terakhir, jenis yang sama seperti sebelum ini, dengan situasi baharu.',
  },

  endless: {
    integrity: (n) => `Integriti rangkaian: ${n}`,
    over: (nights, score) => `Integriti mencecah sifar selepas ${nights} malam. Skor ${score}.`,
    best: (s) => `Skor tanpa henti terbaik: ${s}`,
    again: 'Mula semula',
    lost: (n) => `−${n} integriti`,
  },

  daily: {
    heading: 'Syif malam ini',
    share: 'Salin keputusan anda',
    already: 'Anda sudah bermain syif hari ini. Main semula ini tidak mengubah keputusan yang direkod.',
    legend: '■ true positive  □ false positive  ● false negative  ○ true negative, kemudian skor anda.',
  },

  record: {
    heading: 'Rekod anda',
    matrix: 'Setiap malam yang anda mainkan',
    habitFN: 'Anda lebih kerap terlepas serangan berbanding menaikkan false alarm: rule anda menghasilkan lebih banyak false negative daripada false positive (semua malam, termasuk dua malam dengan rule berkunci).',
    habitFP: 'Anda lebih kerap menaikkan false alarm berbanding terlepas serangan: rule anda menghasilkan lebih banyak false positive daripada false negative (semua malam, termasuk dua malam dengan rule berkunci).',
    habitEven: 'Anda terlepas serangan lebih kurang sekerap anda menaikkan false alarm (semua malam, termasuk dua malam dengan rule berkunci).',
    habitNone: 'Mainkan satu malam untuk melihat tabiat anda.',
    closedByMistake: (n) => `True positive yang anda tutup tersilap: ${n}`,
    escalatedByMistake: (n) => `Tiket tidak berbahaya yang anda escalate: ${n}`,
    nights: (n) => `Malam dimainkan: ${n}`,
    bestCampaign: (s) => `Skor kempen terbaik: ${s}`,
    bestEndless: (s) => `Skor tanpa henti terbaik: ${s}`,
    none: '–',
  },

  check: {
    heading: (phase) => (phase === 'pre' ? 'Sebelum anda mula' : 'Selepas enam malam'),
    intro: 'Empat situasi ringkas. Pilih jawapan yang anda percaya; tiada penalti.',
    progress: (i, n) => `Soalan ${i} daripada ${n}`,
    result: (s, n) => `Betul: ${s} daripada ${n}`,
    noAnswersYet: 'Jawapan tidak ditunjukkan sekarang supaya semakan selepas malam 6 kekal adil.',
    both: (pre, post, n) => `Sebelum: ${pre} daripada ${n}. Selepas: ${post} daripada ${n}.`,
    onlyPost: (post, n) => `Selepas: ${post} daripada ${n}. (Tiada rekod semakan sebelum.)`,
    copyLine: 'Salin keputusan saya (satu baris tanpa nama)',
    done: 'Selesai',
    skip: 'Langkau',
    pre: [
      {
        q: 'Sistem pengesanan pencerobohan anda tidak menaikkan sebarang alert sepanjang hujung minggu. Apa yang ia beritahu anda?',
        a: ['Tiada serangan berlaku.', 'Sama ada tiada apa-apa berlaku, atau sesuatu terlepas oleh rule atau oleh sensor yang berhenti berfungsi; kesunyian sahaja tidak dapat menentukan yang mana.', 'Rule sudah ditala dengan baik.', 'Sensor pasti rosak.'],
        correct: 1,
      },
      {
        q: 'Sebuah pengesan menandakan 99% serangan dan tersilap menandakan 1% sambungan yang tidak berbahaya. 1 daripada 10,000 sambungan ialah serangan. Apabila ia menaikkan alert, lebih kurang berapa kemungkinan ia serangan sebenar?',
        a: ['Kira-kira 99%', 'Kira-kira 50%', 'Kira-kira 1%', 'Sekurang-kurangnya 90%'],
        correct: 2,
      },
      {
        q: 'Anda menambah satu syarat lagi pada rule yang semua syaratnya mesti sepadan. Apa yang dijamin?',
        a: ['Ia akan menangkap lebih banyak serangan.', 'Ia akan mempunyai kurang false negative.', 'Ia tidak boleh menaikkan lebih banyak alert daripada sebelum ini, dan mungkin kini terlepas serangan yang dahulu ditangkap.', 'Ia akan lebih tepat.'],
        correct: 2,
      },
      {
        q: 'Nota kursus menyatakan detection rules patut “overly conservative”. Untuk alert, apakah maksudnya?',
        a: ['Beri alert hanya apabila benar-benar pasti.', 'Cenderung memberi alert: beberapa alert pada trafik tidak bersalah lebih baik daripada terlepas trafik berniat jahat.', 'Gunakan seberapa sedikit rule yang boleh.', 'Jangan ubah rule yang sudah berfungsi.'],
        correct: 1,
      },
    ],
    post: [
      {
        q: 'Rule baharu mengurangkan alert daripada 30 semalam kepada 2. Pengurus anda kata rangkaian kini jauh lebih selamat. Respons terbaik?',
        a: ['Setuju: kurang alert bermakna kurang serangan.', 'Kurang alert mungkin bermakna lebih banyak false negative; semak apa yang rule baharu terlepas, contohnya dengan menjalankannya ke atas trafik dalam arkib.', 'Setuju: dua alert lebih mudah diurus.', 'Tidak setuju: lebih banyak alert sentiasa lebih selamat.'],
        correct: 1,
      },
      {
        q: 'Penapis malware menangkap 95% fail dijangkiti dan tersilap menandakan 2% fail bersih. 1 daripada 1,000 fail dijangkiti. Daripada fail yang ditandakan, lebih kurang berapa peratus yang benar-benar dijangkiti?',
        a: ['Kira-kira 95%', 'Kira-kira 50%', 'Kira-kira 5%', 'Kira-kira 2%'],
        correct: 2,
      },
      {
        q: 'Rule A ialah alert tcp any any -> any any (content:"X"; …). Rule B sama tetapi dengan port destinasi 6200. Serangan malam ini mengandungi X dan menggunakan port destinasi 4444. Berbanding A, rule B malam ini…',
        a: ['menaikkan lebih banyak alert dan menangkap serangan.', 'menangkap serangan dengan kurang false positive.', 'mungkin menaikkan kurang false positive tetapi terlepas serangan.', 'berkelakuan sama sahaja.'],
        correct: 2,
      },
      {
        q: 'Rule X memberi 12 false alarm semalam dan hampir tidak terlepas apa-apa. Rule Y tiada false alarm tetapi terlepas 1 daripada 4 serangan. Yang mana mengikut panduan “conservative”, jika analis ada masa untuk 12 itu?',
        a: ['Y: false alarm membazir masa.', 'X: beberapa alert pada trafik tidak bersalah lebih baik daripada terlepas serangan.', 'Y: sifar false alarm membuktikan ia tepat.', 'Kedua-duanya tidak: panduan itu tentang storan.'],
        correct: 1,
      },
    ],
  },

  codex: {
    heading: 'Codex',
    empty: 'Entri muncul di sini apabila anda menemuinya semasa bermain.',
    slide: (s) => `Slaid Minggu 9: ${s}`,
    source: (s) => `Sumber: ${s}`,
    yourExample: 'Contoh anda',
    locked: '???',
    entries: {
      alert: { term: 'Alert', def: 'Mesej yang dinaikkan apabila trafik atau aktiviti hos sepadan dengan syarat rule, signature, anomali atau tingkah laku. Alert ialah dakwaan bahawa sesuatu berlaku, bukan bukti.', slide: 'S4, S44, S47' },
      snortRule: { term: 'Snort rule', def: 'Header (action, protokol, alamat, port, arah) dan options dalam kurungan (msg, content, classtype, sid, rev). Setiap clause mesti sepadan untuk rule berbunyi.', slide: 'S49–S55', note: 'Slaid 5 mencetak ATTACK\\_RESPONSE dan fast\\_pattern: garis condong itu ralat atur huruf, bukan sintaks Snort.' },
      sidRev: { term: 'sid dan rev', def: 'sid ialah nombor rule: Snort menyimpan 0 hingga 999,999, dan rule tempatan bermula pada 1,000,000. rev ialah semakan rule, dinaikkan (mengikut konvensyen, sebanyak satu) setiap kali rule berubah.', slide: 'S55', source: 'docs.snort.org (sid, rev)', note: 'Rule pada slaid 5, sid 2100498, melebihi 1,000,000 tetapi bukan rule tempatan: ia datang daripada ruleset yang diterbitkan.' },
      homeNet: { term: '$HOME_NET dan $EXTERNAL_NET', def: 'Pemboleh ubah yang ditetapkan dalam snort.conf. Di sini $HOME_NET ialah 10.0.0.0/16 dan $EXTERNAL_NET ialah semua yang di luarnya (!$HOME_NET).', slide: 'S51' },
      session: { term: 'Session data', def: 'Rekod perbualan antara dua titik akhir: five-tuple (alamat dan port sumber dan destinasi, protokol), masa dan bilangan bait. Ia tidak mengandungi kandungan.', slide: 'S6–S7', note: 'Slaid 7 menerangkan id.resp_p sebagai protokol hos yang membalas; sebenarnya ia port hos yang membalas.' },
      transaction: { term: 'Transaction data', def: 'Mesej yang ditukar dalam satu sesi: permintaan dan balasan, seperti permintaan HTTP dan jawapan pelayan.', slide: 'S8' },
      hostlog: { term: 'Host log', def: 'Apa yang direkod oleh hos itu sendiri, dihantar di sini sebagai syslog oleh agent. Dalam SENYAP, hos tanpa agent tidak menghantar apa-apa; dalam rangkaian sebenar banyak peranti boleh menghantar syslog tanpa agent.', slide: 'S13, S15' },
      syslogSeverity: { term: 'Syslog severity', def: 'PRI = facility × 8 + severity. Severity 5, Notice, bermaksud keadaan biasa tetapi penting (normal but significant condition).', slide: 'S15–S16', source: 'RFC 5424', note: 'Slaid 16 mencetak soalan kuiz yang tersasar dalam baris Notice.' },
      pcap: { term: 'Full packet capture', def: 'Semua yang melalui talian, termasuk kandungan. Bukti paling terperinci, dan paling mahal untuk disimpan dan dicari.', slide: 'S9' },
      statistical: { term: 'Statistical data', def: 'Data yang diperoleh daripada jenis lain, seperti julat biasa saiz paket. Trafik yang jauh di luarnya patut dilihat, tetapi luar biasa bukan bukti.', slide: 'S10–S11' },
      TP: { term: 'True positive', def: 'Ada alert, dan memang ada insiden. Rule menjalankan tugasnya; seseorang masih perlu bertindak.', slide: 'S59–S60', note: 'Slaid 59 menyatakan alert yang dikeluarkan menerima satu daripada empat klasifikasi. Alert yang dikeluarkan hanya boleh menjadi true atau false positive; true dan false negative menerangkan ketiadaan alert.' },
      FP: { term: 'False positive', def: 'Ada alert, tetapi tiada insiden. False positive memakan masa analis yang diperlukan oleh alert sebenar.', slide: 'S59–S60', note: 'Alert yang dikeluarkan sama ada true atau false positive, tidak pernah negative (slaid 59 menyebut “satu daripada empat”).' },
      benignTrigger: { term: 'Benign trigger', def: 'Aktiviti tidak berbahaya yang sepadan tepat dengan rule. Rule berfungsi seperti ditulis, dan alert itu tetap false positive.', slide: 'S59' },
      TN: { term: 'True negative', def: 'Tiada alert, dan tiada insiden: trafik tidak berbahaya dibiarkan dengan betul.', slide: 'S59–S60' },
      FN: { term: 'False negative', def: 'Tiada alert, tetapi ada insiden. Tiada siapa tahu, jadi kerosakan boleh berterusan lama.', slide: 'S59–S60' },
      closedByMistake: { term: 'True positive, ditutup tersilap', def: 'Alert berbunyi pada serangan sebenar dan analis menutupnya. Ia kekal true positive: tersalah urus oleh analis, bukan terlepas oleh rule.', slide: 'S59', note: 'Slaid 59 tidak membincangkan alert yang tersalah urus; ini terbit daripada peraturannya bahawa kelas bergantung hanya pada sama ada alert berbunyi dan sama ada ada insiden.' },
      escalation: { term: 'Escalation', def: 'Menyerahkan true positive yang disyaki kepada peringkat lebih tinggi, yang mengesahkan insiden dan membendungnya. Mengesan bukan menghentikan.', slide: 'S61' },
      priority: { term: 'Priority', def: 'Snort menetapkan priority alert daripada classtype rule. Priority memberitahu alert mana dilihat dahulu. Ia tidak memberitahu alert itu benar.', slide: 'S46, S55' },
      conservative: { term: 'Rule “overly conservative”', def: 'Bermaksud cenderung memberi alert: beberapa alert pada trafik tidak bersalah lebih baik daripada rule yang terlepas trafik berniat jahat. Ia tidak bermaksud memberi kurang alert.', slide: 'S57, S68', note: 'Slaid 57 dan 68 berhenti pada “should be overly conservative”; teks kursus Cisco yang penuh memberi sebab di atas.' },
      fpr: { term: 'False positive rate', def: 'FP ÷ (FP + TN): peratus peristiwa tidak berbahaya yang menaikkan alert.', slide: '–', source: 'Axelsson (2000), ACM TISSEC 3(3)' },
      shareReal: { term: 'Peratus alert yang benar', def: 'TP ÷ (TP + FP), juga dipanggil precision. Ia jatuh apabila trafik tidak berbahaya bertambah berbanding serangan, walaupun false positive rate kekal sama.', slide: '–', source: 'Axelsson (2000), ACM TISSEC 3(3)' },
      baseRate: { term: 'Base-rate effect', def: 'Apabila serangan jarang berlaku dalam semua peristiwa, false positive rate yang rendah pun boleh bermakna kebanyakan alert adalah palsu. Pada false positive rate dan detection rate yang sama, semakin jarang serangan, semakin besar peratus alert palsu.', slide: '–', source: 'Axelsson (2000), ACM TISSEC 3(3)' },
      rsa: { term: 'Retrospective security analysis', def: 'Menjalankan rule atau risikan baharu ke atas data dalam arkib, untuk mencari false negative yang berlaku lama dahulu.', slide: 'S62' },
      evasion: { term: 'Evasion', def: 'Penyerang mengubah ciri serangan untuk melepasi rule. Rule yang bergantung pada satu ciri sempit mudah dielak.', slide: 'S68' },
      zeek: { term: 'Zeek', def: 'Pemantau keselamatan rangkaian yang melog sesi dan transaksi, terutamanya melalui skrip (policy) dan bukan signature.', slide: 'S41, S43' },
      hids: { term: 'HIDS (Wazuh)', def: 'Host-based intrusion detection: agent pada hos memerhati fail, log dan proses. Wazuh, cabang daripada OSSEC, menggantikan OSSEC dalam Security Onion 2.0–2.3.', slide: 'S13, S41–S42', source: 'Blog Security Onion, 28 Mac 2023', note: 'Security Onion 2.4 (2023) menggantikan Wazuh dengan Elastic Agent.' },
      siem: { term: 'SIEM', def: 'Security information and event management: mengumpul, menormalkan, mengkorelasi dan mengagregat peristiwa, dan melaporkannya.', slide: 'S18', note: 'Rajah pada slaid 18 berlabel “SIEM Inputs and Outputs” tetapi menunjukkan penyulitan simetri dan asimetri.' },
      pulledpork: { term: 'PulledPork', def: 'Alat pengurusan rule yang memuat turun dan mengemas kini Snort rules secara automatik.', slide: 'S40, S54' },
      tiers: { term: 'Tier 1 dan Tier 2', def: 'Analis Tier 1 mengurus queue alert; insiden yang disyaki dihantar ke Tier 2 dan ke atas untuk disiasat dan dibendung.', slide: 'S57, S61' },
      securityOnion: { term: 'Security Onion', def: 'Suite alat pemantauan Linux. Security Onion 2 (2020) membuang Sguil, Squert dan CapME, dan menggunakan Suricata, bukan Snort. SENYAP menggunakan sintaks Snort kerana kursus anda mengujinya.', slide: 'S38–S43', source: 'Blog Security Onion, 16 Okt 2020' },
    },
    examples: {
      alert: (x) => `Malam ${x.night}, ${x.clock}: sid ${x.sid} pada ${x.src} → ${x.dst}:${x.dport}.`,
      event: (x) => `Malam ${x.night}, ${x.clock}: ${x.src} → ${x.dst}${x.dport != null ? `:${x.dport}` : ''}. ${x.story}`,
      rule: (x) => x.rule,
      rates: (x) => x.text,
      plain: (x) => x.text,
    },
  },

  a11y: {
    bell: (msg, clock) => `Alert pada ${clock}: ${msg}`,
    scene: 'Sebatang jalan pada waktu malam. Tingkap bangunan pejabat yang bercahaya ialah hos dalam rangkaian.',
    sceneDawn: 'Subuh di jalan itu. Sesetengah tingkap kekal gelap.',
    fn: (text) => `False negative: ${text}`,
  },
};
