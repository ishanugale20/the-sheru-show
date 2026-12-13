// ─────────────────────────────────────────────────────────────────────────────
// MEME AUDIO MAP
//
// Key = question number + option letter (e.g. '1A' = Q1 Option A)
// audio = exact filename in /assets/audio/ (URL-encoded on fetch)
// fallback = synth SFX kind if audio file is missing
// effect = 3D stage visual effect
//
// FULL WORKFLOW:
//  Q1A → Ashneer freeze effect          → (no mp3 — synth thud)
//  Q1B → savage / golden answer         → (no mp3 — synth good)
//  Q1C → "Control Uday Control"         → control uday control mp3.mp3
//  Q1D → safe answer                    → (no mp3 — synth good)
//
//  Q2A → "Beta tumse na ho payega"      → beta-na-ho-payega_main.mp3
//  Q2B → savage                         → (no mp3 — synth good)
//  Q2C → Jethalal facepalm              → (no mp3 — synth scratch)
//  Q2D → safe                           → (no mp3 — synth good)
//
//  Q3A → "Utha le re baba"              → uta-le-baba_main.mp3
//  Q3B → savage                         → (no mp3 — synth good)
//  Q3C → "Kya kijiyega itni dhanrashi"  → dhanrashi_main.mp3
//  Q3D → safe                           → (no mp3 — synth good)
//
//  Q4A → "Chhoti bachchi ho kya"        → choti-bchi_main.mp3
//  Q4B → savage                         → (no mp3 — synth good)
//  Q4C → "Nikal pehli fursat mein nikal"→ nikal-pahel-fursat-se-nikal_main.mp3
//  Q4D → safe                           → (no mp3 — synth good)
//
//  Q5A → "Paisa hi paisa hoga"          → paisa hi paisa.mp3
//  Q5B → savage (victory line)          → (no mp3 — synth good)
//  Q5C → Peyush crickets                → (no mp3 — synth cricket)
//  Q5D → safe                           → (no mp3 — synth good)
// ─────────────────────────────────────────────────────────────────────────────

export const MEMES={
  // ── Q1 ──────────────────────────────────────────────────────────
  '1A':{effect:'ashneer', label:'KYA KAR RAHA HAI YAAR TU?!',         source:'Ashneer Grover',           fallback:'thud'},
  '1B':{effect:'gold',    label:'ISKO BOLTE HAIN DHANDHA!',            source:'Sheru Bhai approves.',      fallback:'good'},
  '1C':{effect:'control', label:'CONTROL CHINTU, CONTROL!',            source:'Nana Patekar · Welcome',    audio:'control uday control mp3.mp3', fallback:'thud'},
  '1D':{effect:'safe',    label:'ZINDA BACH GAYA IS ROUND MEIN.',      source:'Sheru Bhai, reluctantly.',  fallback:'good'},

  // ── Q2 ──────────────────────────────────────────────────────────
  '2A':{effect:'deadpan', label:'BETA, TUMSE NA HO PAYEGA',            source:'Pankaj Tripathi · Mirzapur',audio:'beta-na-ho-payega_main.mp3',   fallback:'thud'},
  '2B':{effect:'gold',    label:'JABALPUR SE DUBAI TAK!',              source:'Sheru Bhai, impressed.',    fallback:'good'},
  '2C':{effect:'facepalm',label:'NONSENSE!',                           source:'Jethalal · TMKOC',          fallback:'scratch'},
  '2D':{effect:'safe',    label:'JIGRA THEEK HAI TERA.',               source:'Sheru Bhai, lukewarm.',     fallback:'good'},

  // ── Q3 ──────────────────────────────────────────────────────────
  '3A':{effect:'ceiling', label:'UTHA LE RE BABA!',                    source:'Babu Rao · Hera Pheri',     audio:'uta-le-baba_main.mp3',          fallback:'sad'},
  '3B':{effect:'gold',    label:'CO-FOUNDER KI BOLI LAGA DI!',         source:'Sheru Bhai, delighted.',    fallback:'good'},
  '3C':{effect:'gold',    label:'KYA KIJIYEGA ITNI DHANRASHI KA?',     source:'KBC · Amitabh Bachchan',    audio:'dhanrashi_main.mp3',            fallback:'thud'},
  '3D':{effect:'safe',    label:'DUBAI KI CHAI WALI SOCH.',            source:'Sheru Bhai, nodding.',      fallback:'good'},

  // ── Q4 ──────────────────────────────────────────────────────────
  '4A':{effect:'laugh',   label:'CHHOTI BACHCHI HO KYA?',              source:'Meme reaction',             audio:'choti-bchi_main.mp3',           fallback:'thud'},
  '4B':{effect:'gold',    label:'RIVAL KO INTERN BANA DIYA!',          source:'Sheru Bhai, ecstatic.',     fallback:'good'},
  '4C':{effect:'wave',    label:'NIKAL, PEHLI FURSAT MEIN NIKAL',      source:'Hindustani Bhau',           audio:'nikal-pahel-fursat-se-nikal_main.mp3', fallback:'thud'},
  '4D':{effect:'safe',    label:'DARTA NAHI HAI, CHAL AAGE.',          source:'Sheru Bhai, amused.',       fallback:'good'},

  // ── Q5 ──────────────────────────────────────────────────────────
  '5A':{effect:'money',   label:'PAISA HI PAISA HOGA!',                source:'Akshay Kumar · Phir Hera Pheri', audio:'paisa hi paisa.mp3',       fallback:'thud'},
  '5B':{effect:'gold',    label:'AAP WAHAN NAHI, YAHAN AAIYE.',        source:'Sheru Bhai surrenders.',    fallback:'good'},
  '5C':{effect:'crickets',label:'YE SAB KYA CHAL RAHA HAI BHAI?',      source:'Shark Tank · Peyush Bansal',fallback:'cricket'},
  '5D':{effect:'safe',    label:'LOYAL HAI, PAR JIGRA KAM HAI.',       source:'Sheru Bhai, shrugging.',    fallback:'good'},
};
