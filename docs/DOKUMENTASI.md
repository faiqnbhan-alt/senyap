# SENYAP: Dokumentasi

**Kursus:** Cybersecurity Essentials (Minggu 9: *Network Security Data* dan *Evaluating Alerts*)
**Bentuk:** Permainan pelayar satu pemain, dimainkan terus di GitHub Pages
**Pautan permainan:** https://faiqnbhan-alt.github.io/senyap/
**Repositori:** https://github.com/faiqnbhan-alt/senyap

## 1. Konsep

> Setiap *detection rule* menukar *false positive* (FP) dengan *false negative* (FN), dan hanya satu daripada dua kesilapan itu kelihatan semasa ia berlaku.

FP muncul di hadapan analis sebagai *alert* yang perlu disiasat. FN tidak meninggalkan apa-apa tanda: tiada *alert*, tiada bunyi. “Senyap” bermaksud *silent*: hasil paling berbahaya dalam pemantauan keselamatan ialah hasil yang tidak berbunyi langsung.

## 2. Mengapa konsep ini sukar

Pelajar boleh menghafal TP, FP, TN dan FN, tetapi masih memegang tiga kepercayaan yang salah:

1. **Malam yang sunyi ialah malam yang baik.** Sebenarnya, sedikit *alert* mungkin bermaksud *rule* terlalu ketat dan banyak serangan terlepas (FN).
2. **Pengesan yang 99% tepat memberi *alert* yang kebanyakannya benar.** Apabila serangan jarang berlaku berbanding trafik biasa, kadar FP yang rendah pun boleh menyebabkan kebanyakan *alert* adalah palsu (*base-rate effect*, Axelsson 2000).
3. ***Rule* yang lebih ketat sentiasa lebih baik.** Setiap *clause* tambahan (digabung dengan AND) hanya boleh mengurangkan padanan: ia membuang FP, tetapi juga boleh membuang serangan sebenar.

Satu lagi punca kekeliruan ialah slaid sendiri: slaid 57 menyebut *rule* patut “*overly conservative*” tanpa penjelasan, dan pelajar sering membacanya terbalik (sedangkan maksudnya ialah lebih cenderung untuk memberi *alert*). Slaid 59 pula menyatakan *alert* boleh menerima empat klasifikasi, sedangkan *alert* hanya boleh menjadi TP atau FP.

## 3. Bagaimana mekanik permainan mengajar konsep ini

Perbezaan utama SENYAP berbanding simulator SOC lain: **pemain membina pengesan sendiri, hidup dengannya selama satu malam, dan pada waktu subuh baru tahu apa yang terlepas.**

Satu malam (90–120 saat):

1. ***Brief*:** satu kad *threat intelligence* (dua ayat).
2. ***Tune*:** pemain menyusun *Snort rule* daripada jubin *clause* (protokol, alamat, arah `->`, port, `content`, `dsize`). Setiap jubin memaparkan sintaks Snort sebenar dan penerangan ringkas. Pratonton mengira berapa *alert* yang akan dinaikkan pada trafik malam semalam.
3. **Malam:** titik cahaya bergerak di sepanjang kabel ke bangunan. Peristiwa yang sepadan membunyikan loceng meja dan menjatuhkan slip kertas ke dalam *queue*. Yang tidak sepadan lalu dalam senyap: hanya bilangannya dipaparkan, bukan jenisnya.
4. ***Triage*:** 60 minit analis. *Session data* (2 minit), *transaction data* (4), *host log* (4), *full packet capture* (8). Keputusan *Escalate* atau *Close* memerlukan sekurang-kurangnya satu bukti.
5. **Subuh:** setiap peristiwa terbang ke sel matriks 2×2 (TN, kemudian FP, kemudian TP). Bunyi berhenti, dan setiap FN diterbalikkan satu demi satu dengan *clause* yang membenarkannya lolos, contohnya: “*Your rule required port 6200. This one used 4444.*” Tingkap bangunan yang diserang kekal gelap dalam cahaya pagi.
6. **Pilih satu alat** (Zeek, Wazuh, SIEM *aggregation/correlation*, PulledPork, *Baseline*, *Archive*, *Tier 2*).

Enam malam, setiap satu satu idea baharu: (1) *alert* perlukan bukti, TP lawan FP; (2) “Senyap”: *rule* yang “paling bersih” menghasilkan malam yang tenang, kemudian tiga serangan diterbalikkan pada waktu subuh (FN pertama); (3) *rule* dilonggarkan dan imbasan kerentanan yang dibenarkan membanjiri *queue* (FP memakan masa); (4) hari gaji, trafik tiga kali ganda, kadar FP sama tetapi peratusan *alert* yang benar jatuh (*base rate*); (5) *rule* baharu dijalankan ke atas arkib menemui serangan lama (*retrospective security analysis*, slaid 62); (6) penyerang membaca *rule* dan menukar atribut *clause* yang paling spesifik.

**Prinsip reka bentuk:** semua hasil dikira, tiada yang ditulis tangan. Setiap peristiwa ialah objek sebenar, *rule* ialah predikat sebenar, dan kelas TP/FP/TN/FN diterbitkan daripada `(alert fired, incident)`. Istilah hanya dinamakan selepas pemain mengalaminya (“*false negative*” pertama kali muncul pada subuh malam 2). Setiap maklum balas menerangkan sebab menggunakan peristiwa sebenar, selaras dengan dapatan bahawa maklum balas berbentuk penjelasan lebih berkesan daripada betul/salah sahaja (Van der Kleij et al., 2015). Konsep tertanam dalam mekanik teras, bukan ditampal sebagai kuiz (Habgood & Ainsworth, 2011).

## 4. Alat AI yang digunakan

- **Claude Code (Anthropic, model Claude Opus 5.5):** membina enjin, permainan, ujian, skrip dan draf dokumen ini berdasarkan spesifikasi pelajar. Dua ejen bebas Claude digunakan untuk semakan: seorang “pensyarah keselamatan siber yang tegas” menyemak setiap ayat permainan terhadap peraturan konsep, dan seorang penguji yang hanya melihat tangkapan skrin.
- **Scopus AI dan NotebookLM:** digunakan oleh pelajar untuk kajian latar (sila nyatakan sejauh mana).
- Semua penjelasan ditulis semula dengan perkataan sendiri; tiada rajah atau logo Cisco disalin.

## 5. Pengujian

- `npm test`: 58 ujian unit (jadual kebenaran, peraturan 3, ujian sifat untuk peraturan 9 ke atas peraturan dan peristiwa rawak, kedua-dua formula peraturan 8, kesahihan sintaks Snort untuk setiap kombinasi jubin yang boleh dicapai, keputusan sama untuk *seed* yang sama).
- `npm run balance`: 500 *seed* bagi setiap strategi melalui enjin sebenar. Kedua-dua hujung (tiada *rule*, *alert* untuk semua) mendapat skor negatif; *rule* pertengahan menang pada malam biasa; pada malam 4 peratusan *alert* yang benar jatuh manakala kadar FP kekal.
- `npm run shots`: Playwright memainkan keseluruhan kempen pada 1280×720 dan 390×844, menyimpan tangkapan skrin dan menyemak ralat *console*, permintaan gagal, teks melimpah dan kawalan di luar skrin.
- `npm run perf`: kadar bingkai dengan 120 peristiwa di skrin.
- **Semakan sebelum dan selepas:** empat soalan senario sebelum malam 1 dan empat soalan selari selepas malam 6. Butang “*Copy my result*” memberi satu baris tanpa nama; `tools/summarise.mjs` mengira bilangan pemain, purata sebelum, purata selepas dan purata peningkatan. **Tiada dakwaan bahawa permainan meningkatkan pembelajaran dibuat sehingga keputusan rakan sekelas dikumpul.**

Bukti penuh: `docs/EVIDENCE.md`.

## 6. Rujukan (sila sahkan sebelum dihantar)

- [ ] Axelsson, S. (2000). The base-rate fallacy and the difficulty of intrusion detection. *ACM Transactions on Information and System Security*, 3(3).
- [ ] Cutting, J., & Iacovides, I. (2022). Learning by doing: players learned more when the task itself required the content (n = 210), but did not enjoy it more.
- [ ] Habgood, M. P. J., & Ainsworth, S. E. (2011). Motivating children to learn effectively: Exploring the value of intrinsic integration in educational games. *Journal of the Learning Sciences*, 20(2).
- [ ] Kao, D. et al. (2024). CHI: in 1,699 players, curiosity was the strongest predictor of enjoyment and the only predictor of play time.
- [ ] Van der Kleij, F. M., Feskens, R. C. W., & Eggen, T. J. H. M. (2015). Effects of feedback in a computer-based learning environment on students' learning outcomes: A meta-analysis. *Review of Educational Research*, 85(4).
- [ ] Yang et al. (2024). “True Attacks, Attack Attempts, or Benign Triggers?”: in a real operations centre, about 0.01% of alerts were tied to true attacks.
- [ ] Cisco Networking Academy. *Cybersecurity Essentials 3.0*, Modul 20–21 (slaid Minggu 9).
- [ ] Snort. *Snort 3 Rule Writing Guide*, https://docs.snort.org/ (halaman `sid`, `rev`, `classtype`, `dsize`, *directions*, *protocols*, *ports*; dibuka 16 Dis 2026).
- [ ] Gerhards, R. (2009). RFC 5424: *The Syslog Protocol*, bahagian 6.2.1 (maksud *severity* 5, *Notice*; formula PRI), https://www.rfc-editor.org/rfc/rfc5424.
- [ ] Security Onion Solutions (28 Mac 2023). Pengumuman beta Security Onion 2.4, https://blog.securityonion.net/2023/03/security-onion-24-beta-release-now.html (Elastic Agent menggantikan Wazuh).
- [ ] Security Onion Solutions (16 Okt 2020). “Security Onion 2 has reached General Availability”, https://blog.securityonion.net/2020/10/security-onion-2-has-reached-general.html (Suricata menggantikan Snort; Sguil, Squert dan CapME dibuang).
