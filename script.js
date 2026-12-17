/* ============================================================================
   I LOVE YOU x 117 LANGUAGES  -  A ROSE MADE ENTIRELY OF TEXT
   ----------------------------------------------------------------------------
   Vanilla JavaScript + Three.js (loaded from a CDN). No build step, no backend.
   Every petal, leaf and stem particle is a real piece of text ("I love you" in
   one of 117 languages) drawn from a canvas-generated texture atlas and
   rendered with GPU instancing (one draw call for all particles).

   Sections
     1. Configuration & quality presets
     2. Multilingual dataset (117 languages)
     3. Small math helpers
     4. Procedural rose geometry  (petals, stem, leaves, sepals, floaters)
     5. Text atlas (canvas) & shaders
     6. Renderer, bloom, camera, timeline
     7. Interface, touch controls, main loop
   ============================================================================ */

// ---------------------------------------------------------------------------
// 1. CONFIGURATION
// ---------------------------------------------------------------------------
const THREE_VERSION = '0.160.0';
// Optional override (e.g. to self-host Three.js): set window.ROSE_THREE_URLS before loading this file.
const THREE_SOURCES = (window.ROSE_THREE_URLS && window.ROSE_THREE_URLS.length)
  ? window.ROSE_THREE_URLS
  : [
      `https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/build/three.module.js`,
      `https://unpkg.com/three@${THREE_VERSION}/build/three.module.js`,
      'https://cdnjs.cloudflare.com/ajax/libs/three.js/r160/three.module.min.js'
    ];

const END_TIME = 29;           // seconds - length of the cinematic sequence
const REF_ASPECT = 9 / 16;     // camera framing is authored for a 9:16 portrait screen

// Quality presets. "high" keeps the full ~22,000 text particles.
const QUALITY = {
  low:    { label: 'Low',    count: 8000,  maxDpr: 1.0, maxPixels: 0.95e6, msaa: 0, bloom: 0, cell: [256, 32], aniso: 2, scatter: 0.9 },
  medium: { label: 'Medium', count: 14000, maxDpr: 1.5, maxPixels: 2.0e6,  msaa: 2, bloom: 1, cell: [512, 64], aniso: 4, scatter: 1.0 },
  high:   { label: 'High',   count: 22000, maxDpr: 2.0, maxPixels: 3.6e6,  msaa: 4, bloom: 2, cell: [512, 64], aniso: 8, scatter: 1.0 }
};

// ---------------------------------------------------------------------------
// 2. MULTILINGUAL DATASET  -  "I love you" in 117 languages
//    [language name, native text, script key]
// ---------------------------------------------------------------------------
const LANGS = [
  ['English', 'I love you', 'latin'],
  ['Spanish', 'Te amo', 'latin'],
  ['French', "Je t'aime", 'latin'],
  ['German', 'Ich liebe dich', 'latin'],
  ['Italian', 'Ti amo', 'latin'],
  ['Portuguese', 'Eu te amo', 'latin'],
  ['Dutch', 'Ik hou van jou', 'latin'],
  ['Swedish', 'Jag älskar dig', 'latin'],
  ['Norwegian', 'Jeg elsker deg', 'latin'],
  ['Danish', 'Jeg elsker dig', 'latin'],
  ['Finnish', 'Minä rakastan sinua', 'latin'],
  ['Icelandic', 'Ég elska þig', 'latin'],
  ['Faroese', 'Eg elski teg', 'latin'],
  ['Polish', 'Kocham cię', 'latin'],
  ['Czech', 'Miluji tě', 'latin'],
  ['Slovak', 'Ľúbim ťa', 'latin'],
  ['Slovenian', 'Ljubim te', 'latin'],
  ['Croatian', 'Volim te', 'latin'],
  ['Serbian', 'Волим те', 'cyrillic'],
  ['Hungarian', 'Szeretlek', 'latin'],
  ['Romanian', 'Te iubesc', 'latin'],
  ['Albanian', 'Të dua', 'latin'],
  ['Estonian', 'Ma armastan sind', 'latin'],
  ['Latvian', 'Es tevi mīlu', 'latin'],
  ['Lithuanian', 'Aš tave myliu', 'latin'],
  ['Maltese', 'Inħobbok', 'latin'],
  ['Catalan', "T'estimo", 'latin'],
  ['Galician', 'Quérote', 'latin'],
  ['Basque', 'Maite zaitut', 'latin'],
  ['Occitan', "T'aimi", 'latin'],
  ['Corsican', 'Ti tengu caru', 'latin'],
  ['Luxembourgish', 'Ech hunn dech gär', 'latin'],
  ['Frisian', 'Ik hâld fan dy', 'latin'],
  ['Afrikaans', 'Ek is lief vir jou', 'latin'],
  ['Irish', 'Tá grá agam duit', 'latin'],
  ['Scottish Gaelic', 'Tha gaol agam ort', 'latin'],
  ['Welsh', "Rwy'n dy garu di", 'latin'],
  ['Breton', 'Da garout a ran', 'latin'],
  ['Cornish', "My a'th kar", 'latin'],
  ['Manx', 'Ta graih aym ort', 'latin'],
  ['Esperanto', 'Mi amas vin', 'latin'],
  ['Russian', 'Я тебя люблю', 'cyrillic'],
  ['Ukrainian', 'Я тебе кохаю', 'cyrillic'],
  ['Belarusian', 'Я цябе кахаю', 'cyrillic'],
  ['Bulgarian', 'Обичам те', 'cyrillic'],
  ['Macedonian', 'Те сакам', 'cyrillic'],
  ['Greek', "Σ' αγαπώ", 'greek'],
  ['Armenian', 'Ես քեզ սիրում եմ', 'armenian'],
  ['Georgian', 'მიყვარხარ', 'georgian'],
  ['Turkish', 'Seni seviyorum', 'latin'],
  ['Azerbaijani', 'Mən səni sevirəm', 'latin'],
  ['Kazakh', 'Мен сені жақсы көремін', 'cyrillic'],
  ['Kyrgyz', 'Мен сени сүйөм', 'cyrillic'],
  ['Mongolian', 'Би чамд хайртай', 'cyrillic'],
  ['Tajik', 'Ман туро дӯст медорам', 'cyrillic'],
  ['Uzbek', 'Men seni sevaman', 'latin'],
  ['Turkmen', 'Men seni söýýärin', 'latin'],
  ['Arabic', 'أحبك', 'arabic'],
  ['Persian', 'دوستت دارم', 'arabic'],
  ['Urdu', 'میں تم سے محبت کرتا ہوں', 'arabic'],
  ['Uyghur', 'مەن سېنى ياخشى كۆرىمەن', 'arabic'],
  ['Kurdish', 'Ez te hez dikim', 'latin'],
  ['Hebrew', 'אני אוהב אותך', 'hebrew'],
  ['Yiddish', 'איך האב דיך ליב', 'hebrew'],
  ['Hindi', 'मैं तुमसे प्यार करता हूँ', 'devanagari'],
  ['Marathi', 'मी तुझ्यावर प्रेम करतो', 'devanagari'],
  ['Nepali', 'म तिमीलाई माया गर्छु', 'devanagari'],
  ['Bengali', 'আমি তোমাকে ভালোবাসি', 'bengali'],
  ['Assamese', 'মই তোমাক ভাল পাওঁ', 'bengali'],
  ['Gujarati', 'હું તને પ્રેમ કરું છું', 'gujarati'],
  ['Punjabi', 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ', 'gurmukhi'],
  ['Odia', 'ମୁଁ ତୁମକୁ ଭଲ ପାଏ', 'oriya'],
  ['Tamil', 'நான் உன்னை காதலிக்கிறேன்', 'tamil'],
  ['Telugu', 'నేను నిన్ను ప్రేమిస్తున్నాను', 'telugu'],
  ['Kannada', 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ', 'kannada'],
  ['Malayalam', 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു', 'malayalam'],
  ['Sinhala', 'මම ඔබට ආදරෙයි', 'sinhala'],
  ['Thai', 'ฉันรักคุณ', 'thai'],
  ['Lao', 'ຂ້ອຍຮັກເຈົ້າ', 'lao'],
  ['Khmer', 'ខ្ញុំស្រលាញ់អ្នក', 'khmer'],
  ['Burmese', 'ငါ မင်းကို ချစ်တယ်', 'myanmar'],
  ['Vietnamese', 'Anh yêu em', 'latin'],
  ['Indonesian', 'Aku cinta kamu', 'latin'],
  ['Malay', 'Saya cintakan awak', 'latin'],
  ['Filipino', 'Mahal kita', 'latin'],
  ['Cebuano', 'Gihigugma tika', 'latin'],
  ['Ilocano', 'Ay-ayaten ka', 'latin'],
  ['Javanese', 'Aku tresna kowe', 'latin'],
  ['Sundanese', 'Abdi bogoh ka anjeun', 'latin'],
  ['Chinese (Mandarin)', '我爱你', 'hans'],
  ['Cantonese', '我愛你', 'hant'],
  ['Japanese', '愛してる', 'jp'],
  ['Korean', '사랑해', 'kr'],
  ['Swahili', 'Nakupenda', 'latin'],
  ['Zulu', 'Ngiyakuthanda', 'latin'],
  ['Xhosa', 'Ndiyakuthanda', 'latin'],
  ['Shona', 'Ndinokuda', 'latin'],
  ['Yoruba', 'Mo nifẹ rẹ', 'latin'],
  ['Igbo', "Ahụrụ m gị n'anya", 'latin'],
  ['Hausa', 'Ina son ka', 'latin'],
  ['Twi', 'Me dɔ wo', 'latin'],
  ['Wolof', 'Dama la bëgg', 'latin'],
  ['Lingala', 'Nalingi yo', 'latin'],
  ['Amharic', 'እወድሃለሁ', 'ethiopic'],
  ['Somali', 'Waan ku jeclahay', 'latin'],
  ['Malagasy', 'Tiako ianao', 'latin'],
  ['Sesotho', 'Kea u rata', 'latin'],
  ['Setswana', 'Ke a go rata', 'latin'],
  ['Chichewa', 'Ndimakukonda', 'latin'],
  ['Kinyarwanda', 'Ndagukunda', 'latin'],
  ['Luganda', 'Nkwagala', 'latin'],
  ['Haitian Creole', 'Mwen renmen ou', 'latin'],
  ['Quechua', 'Munayki', 'latin'],
  ['Guarani', 'Rohayhu', 'latin'],
  ['Māori', 'Aroha ahau ki a koe', 'latin'],
  ['Hawaiian', 'Aloha au iā ʻoe', 'latin'],
  ['Samoan', 'Ou te alofa ia te oe', 'latin']
];
if (LANGS.length !== 117) console.warn('Expected 117 languages, found', LANGS.length);
const LANG_COUNT = LANGS.length;

// Font stacks per script. "web" = Google Fonts family that is loaded on demand;
// scripts without "web" rely on the fonts built into the device (CJK etc.).
const SERIF = "'Cormorant Garamond', 'Noto Serif', Georgia, 'Times New Roman', serif";
const SANS = "'Noto Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const SCRIPT_FONT = {
  latin:      { fam: SERIF, w: 600, web: 'Cormorant Garamond' },
  cyrillic:   { fam: SERIF, w: 600, web: 'Cormorant Garamond' },
  greek:      { fam: SANS,  w: 500, web: 'Noto Sans' },
  arabic:     { fam: "'Noto Naskh Arabic', 'Noto Sans Arabic', 'Segoe UI', Tahoma, sans-serif", w: 600, web: 'Noto Naskh Arabic', rtl: true },
  hebrew:     { fam: "'Noto Sans Hebrew', 'Arial Hebrew', Arial, sans-serif", w: 500, web: 'Noto Sans Hebrew', rtl: true },
  devanagari: { fam: "'Noto Sans Devanagari', 'Nirmala UI', 'Kohinoor Devanagari', sans-serif", w: 500, web: 'Noto Sans Devanagari' },
  bengali:    { fam: "'Noto Sans Bengali', 'Nirmala UI', 'Kohinoor Bangla', sans-serif", w: 500, web: 'Noto Sans Bengali' },
  gujarati:   { fam: "'Noto Sans Gujarati', 'Nirmala UI', 'Kohinoor Gujarati', sans-serif", w: 500, web: 'Noto Sans Gujarati' },
  gurmukhi:   { fam: "'Noto Sans Gurmukhi', 'Nirmala UI', 'Gurmukhi MN', sans-serif", w: 500, web: 'Noto Sans Gurmukhi' },
  oriya:      { fam: "'Noto Sans Oriya', 'Nirmala UI', 'Oriya Sangam MN', sans-serif", w: 500, web: 'Noto Sans Oriya' },
  tamil:      { fam: "'Noto Sans Tamil', 'Nirmala UI', 'Tamil Sangam MN', sans-serif", w: 500, web: 'Noto Sans Tamil' },
  telugu:     { fam: "'Noto Sans Telugu', 'Nirmala UI', 'Telugu Sangam MN', sans-serif", w: 500, web: 'Noto Sans Telugu' },
  kannada:    { fam: "'Noto Sans Kannada', 'Nirmala UI', 'Kannada Sangam MN', sans-serif", w: 500, web: 'Noto Sans Kannada' },
  malayalam:  { fam: "'Noto Sans Malayalam', 'Nirmala UI', 'Malayalam Sangam MN', sans-serif", w: 500, web: 'Noto Sans Malayalam' },
  sinhala:    { fam: "'Noto Sans Sinhala', 'Nirmala UI', 'Sinhala Sangam MN', sans-serif", w: 500, web: 'Noto Sans Sinhala' },
  thai:       { fam: "'Noto Sans Thai', 'Leelawadee UI', 'Thonburi', sans-serif", w: 500, web: 'Noto Sans Thai' },
  lao:        { fam: "'Noto Sans Lao', 'Leelawadee UI', 'Lao Sangam MN', sans-serif", w: 500, web: 'Noto Sans Lao' },
  khmer:      { fam: "'Noto Sans Khmer', 'Leelawadee UI', 'Khmer Sangam MN', sans-serif", w: 500, web: 'Noto Sans Khmer' },
  myanmar:    { fam: "'Noto Sans Myanmar', 'Myanmar Text', 'Myanmar Sangam MN', sans-serif", w: 500, web: 'Noto Sans Myanmar' },
  ethiopic:   { fam: "'Noto Sans Ethiopic', 'Nyala', 'Kefa', sans-serif", w: 500, web: 'Noto Sans Ethiopic' },
  georgian:   { fam: "'Noto Sans Georgian', 'Sylfaen', sans-serif", w: 500, web: 'Noto Sans Georgian' },
  armenian:   { fam: "'Noto Sans Armenian', 'Sylfaen', sans-serif", w: 500, web: 'Noto Sans Armenian' },
  hans:       { fam: "'Noto Sans CJK SC', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', sans-serif", w: 500 },
  hant:       { fam: "'Noto Sans CJK TC', 'PingFang TC', 'Microsoft JhengHei', 'Noto Sans TC', sans-serif", w: 500 },
  jp:         { fam: "'Noto Sans CJK JP', 'Hiragino Sans', 'Yu Gothic', 'Meiryo', 'Noto Sans JP', sans-serif", w: 500 },
  kr:         { fam: "'Noto Sans CJK KR', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif", w: 500 }
};

// ---------------------------------------------------------------------------
// 3. MATH HELPERS
// ---------------------------------------------------------------------------
const TAU = Math.PI * 2;
const GOLDEN = 2.399963229728653;               // golden angle (radians) - petal phyllotaxis
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smoother = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const v3add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const v3sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const v3mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const v3dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const v3cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const v3len = (a) => Math.hypot(a[0], a[1], a[2]);
const v3norm = (a) => { const l = v3len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// Quaternion [x,y,z,w] from an orthonormal basis (text direction T, glyph-up B, facing N).
function quatFromBasis(T, B, N) {
  const m11 = T[0], m21 = T[1], m31 = T[2];
  const m12 = B[0], m22 = B[1], m32 = B[2];
  const m13 = N[0], m23 = N[1], m33 = N[2];
  const tr = m11 + m22 + m33;
  let x, y, z, w;
  if (tr > 0) {
    const s = 0.5 / Math.sqrt(tr + 1);
    w = 0.25 / s; x = (m32 - m23) * s; y = (m13 - m31) * s; z = (m21 - m12) * s;
  } else if (m11 > m22 && m11 > m33) {
    const s = 2 * Math.sqrt(1 + m11 - m22 - m33);
    w = (m32 - m23) / s; x = 0.25 * s; y = (m12 + m21) / s; z = (m13 + m31) / s;
  } else if (m22 > m33) {
    const s = 2 * Math.sqrt(1 + m22 - m11 - m33);
    w = (m13 - m31) / s; x = (m12 + m21) / s; y = 0.25 * s; z = (m23 + m32) / s;
  } else {
    const s = 2 * Math.sqrt(1 + m33 - m11 - m22);
    w = (m21 - m12) / s; x = (m13 + m31) / s; y = (m23 + m32) / s; z = 0.25 * s;
  }
  const l = Math.hypot(x, y, z, w) || 1;
  return [x / l, y / l, z / l, w / l];
}

// Palette (display-space sRGB, 0..1)
const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const PAL = {
  deep: hex(0xD93680), rose: hex(0xFF69A8), light: hex(0xFF9CC5), magenta: hex(0xE84A9B),
  pale: hex(0xFFC0D9), leaf: hex(0x258A55), dark: hex(0x105A37), mint: hex(0x8CF0BC)
};

// ---------------------------------------------------------------------------
// 4. PROCEDURAL ROSE GEOMETRY
//    Every surface is a function P(u, s, state) -> [x, y, z] evaluated twice:
//    state 0 = closed bud, state 1 = fully open rose. The GPU interpolates
//    between the two, which is what makes the flower bloom.
// ---------------------------------------------------------------------------

// Linear lookup table along a curve parameter v in [0,1].
function makeTable(steps, rows) {
  return {
    steps, rows,
    at(v) {
      const f = clamp(v, 0, 1) * steps;
      const i = Math.min(steps - 1, Math.floor(f));
      const t = f - i;
      const a = rows[i], b = rows[i + 1], out = new Array(a.length);
      for (let k = 0; k < a.length; k++) out[k] = a[k] + (b[k] - a[k]) * t;
      return out;
    }
  };
}

// ---- Petals ---------------------------------------------------------------
const PETAL_COUNT = 38;

function petalTheta(p, v, o) {
  const k = p.k;
  // closed bud: tips curl inward over the centre
  const thB = 0.10 + 0.42 * k + p.jitter * 0.5 + (-(1.35 - 0.55 * k)) * Math.pow(v, 1.7);
  // open rose: outer petals splay almost flat and droop; inner petals stay cupped
  const th0 = 0.14 + 1.05 * Math.pow(k, 0.95) + p.jitter;          // outer petals flare to ~70 degrees: a bowl, not a plate
  const tip = lerp(-0.75, 0.65, smooth(0.05, 0.9, k));
  const thO = th0 + tip * Math.pow(v, 1.9);
  return o ? thO : thB;
}

function makePetals(rng) {
  const petals = [];
  for (let i = 0; i < PETAL_COUNT; i++) {
    const k = i / (PETAL_COUNT - 1);                      // 0 = innermost, 1 = outermost
    const p = {
      i, k,
      phi: i * GOLDEN + (rng() - 0.5) * 0.18,             // spiral phyllotaxis
      len: lerp(0.55, 1.55, Math.pow(k, 0.85)) * (0.93 + rng() * 0.14),
      wid: lerp(0.50, 1.55, Math.pow(k, 0.80)) * (0.92 + rng() * 0.16),
      r0: lerp(0.04, 0.34, k),
      y0: lerp(0.10, -0.26, Math.pow(k, 1.1)),
      ph1: rng() * TAU, ph2: rng() * TAU, ph3: rng() * TAU,
      ruffle: (0.008 + 0.030 * k) * (0.7 + rng() * 0.6),     // gentle: steep ripples would turn the text edge-on
      rfreq: 2.0 + rng() * 2.0,
      jitter: (rng() - 0.5) * 0.14,
      lift: 0.30 + rng() * 0.20,
      fold: 0.6 + rng() * 0.6,
      notch: rng()
    };
    p.tab = [0, 1].map((o) => {
      const steps = 40, rows = [];
      let r = p.r0, y = p.y0;
      rows.push([r, y, petalTheta(p, 0, o)]);
      for (let s = 1; s <= steps; s++) {
        const thm = petalTheta(p, (s - 0.5) / steps, o);
        r += (p.len / steps) * Math.sin(thm);
        y += (p.len / steps) * Math.cos(thm);
        rows.push([Math.max(r, 0.005), y, petalTheta(p, s / steps, o)]);
      }
      return makeTable(steps, rows);
    });
    petals.push(p);
  }
  return petals;
}

function petalVMax(p, u) {                                  // irregular, rounded petal edge
  const a = Math.abs(u);
  let v = 1 - 0.42 * Math.pow(a, 2.3);
  v += 0.030 * Math.sin(5.1 * u + p.ph1) + 0.022 * Math.sin(11.3 * u + p.ph2) + 0.015 * Math.sin(23 * u + p.ph3);
  v -= 0.05 * p.notch * Math.exp(-u * u * 40);
  return clamp(v, 0.35, 1.04);
}
function petalHW(p, v) {                                     // narrow claw, broad rounded blade
  const sv = Math.sin(0.5 * Math.PI * Math.pow(clamp(v, 0, 1), 0.72));
  return 0.5 * p.wid * (0.07 + 0.93 * Math.pow(sv, 0.8));
}

function petalEval(p, u, s, o) {
  const vmax = petalVMax(p, u);
  const v = s * vmax;
  const hw = petalHW(p, v);
  const x = u * hw;
  const m = p.tab[o].at(v);
  const th = m[2];
  const a = clamp(x / Math.max(m[0], 0.30), -1.7, 1.7);     // wrap around the flower axis
  let off = p.lift * (o ? 0.55 : 0.30) * u * u * hw * (0.4 + 0.6 * smooth(0, 0.6, s));   // cupped edges
  off -= p.fold * Math.pow(1 - Math.min(1, Math.abs(u) * 1.7), 2) * p.len * 0.035;        // central fold
  const amp = p.ruffle * (o ? 1 : 0.25) * smooth(0.25, 0.95, s);                          // ruffled rim
  off += amp * (Math.sin(p.rfreq * Math.PI * u + p.ph1 + 2.7 * s) + 0.25 * Math.sin(2.3 * p.rfreq * Math.PI * u + p.ph2));
  const rr = Math.max(0.005, m[0] - Math.cos(th) * off);
  const yy = m[1] + Math.sin(th) * off;
  const phi = p.phi + a;
  return [rr * Math.cos(phi), yy, rr * Math.sin(phi)];
}

// same surface, parametrised by true petal length v (0..1) instead of the rim-relative s
function petalEvalV(p, u, v, o) {
  return petalEval(p, u, clamp(v / petalVMax(p, u), 0, 1.15), o);
}

// ---- Surface helpers -------------------------------------------------------
function surfaceArea(fn, nu, ns, u0, u1, s0, s1) {
  let A = 0;
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < ns; j++) {
      const ua = lerp(u0, u1, i / nu), ub = lerp(u0, u1, (i + 1) / nu);
      const sa = lerp(s0, s1, j / ns), sb = lerp(s0, s1, (j + 1) / ns);
      const p00 = fn(ua, sa), p10 = fn(ub, sa), p01 = fn(ua, sb);
      A += v3len(v3cross(v3sub(p10, p00), v3sub(p01, p00)));
    }
  }
  return A;
}

// Local text frame at a surface point. dir = direction in (u,s) space the text should run along.
function frameAt(fn, u, s, dir, upHint) {
  const e = 0.012;
  const P = fn(u, s);
  const Tu = v3norm(v3sub(fn(u + e, s), fn(u - e, s)));
  const Ts = v3norm(v3sub(fn(u, s + e), fn(u, s - e)));
  let N = v3norm(v3cross(Tu, Ts));
  if (upHint && v3dot(N, upHint) < 0) N = v3mul(N, -1);
  let T = v3add(v3mul(Tu, dir[0]), v3mul(Ts, dir[1]));
  T = v3norm(v3sub(T, v3mul(N, v3dot(T, N))));
  const B = v3cross(N, T);
  return { P, T, B, N };
}

// ---- Leaves & sepals -------------------------------------------------------
function makeLeaf(S, az, len, wid, par) {
  const od = [Math.cos(az), 0, Math.sin(az)];
  const lt = v3norm(v3cross([0, 1, 0], od));
  const leaf = { S, od, lt, len, wid, par, tab: [] };
  for (let o = 0; o < 2; o++) {
    const pr = par[o], steps = 36, rows = [];
    let p = S.slice();
    const dirAt = (v) => { const b = pr.pitch - pr.bend * v * v; return [Math.cos(b) * od[0], Math.sin(b), Math.cos(b) * od[2], b]; };
    rows.push([p[0], p[1], p[2], dirAt(0)[3]]);
    for (let i = 1; i <= steps; i++) {
      const d = dirAt((i - 0.5) / steps);
      p = [p[0] + d[0] * len / steps, p[1] + d[1] * len / steps, p[2] + d[2] * len / steps];
      rows.push([p[0], p[1], p[2], dirAt(i / steps)[3]]);
    }
    leaf.tab.push(makeTable(steps, rows));
  }
  return leaf;
}
function leafProfile(v) {
  return Math.pow(Math.sin(Math.PI * Math.pow(clamp(v, 0, 1), 0.8)), 0.8) * (1 - 0.3 * v) * (1 + 0.04 * Math.sin(v * 70));
}
function leafEval(L, u, s, o) {
  const pr = L.par[o];
  const hw = L.wid * leafProfile(s) * pr.wscale;
  const x = u * hw;
  const m = L.tab[o].at(s), b = m[3];
  const D = [Math.cos(b) * L.od[0], Math.sin(b), Math.cos(b) * L.od[2]];
  const Nl = v3cross(D, L.lt);
  const lift = pr.fold * Math.abs(x) + 0.35 * x * x / Math.max(L.wid, 0.05);
  return [m[0] + L.lt[0] * x + Nl[0] * lift, m[1] + L.lt[1] * x + Nl[1] * lift, m[2] + L.lt[2] * x + Nl[2] * lift];
}

// ---- Stem ------------------------------------------------------------------
const STEM_CTRL = [[0, -0.42, 0], [0.02, -1.4, 0.05], [0.30, -3.1, -0.05], [0.12, -4.9, 0.10], [0.42, -7.0, 0]];
function stemCurve(tau) {
  const pts = [STEM_CTRL[0], ...STEM_CTRL, STEM_CTRL[STEM_CTRL.length - 1]];
  const segs = STEM_CTRL.length - 1;
  const f = clamp(tau, 0, 1) * segs;
  const i = Math.min(segs - 1, Math.floor(f)), t = f - i;
  const p0 = pts[i], p1 = pts[i + 1], p2 = pts[i + 2], p3 = pts[i + 3];
  const t2 = t * t, t3 = t2 * t, out = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    out[k] = 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
  }
  return out;
}
const STEM_LUT = (() => {
  const n = 400, cum = [0];
  let prev = stemCurve(0);
  for (let i = 1; i <= n; i++) { const c = stemCurve(i / n); cum.push(cum[i - 1] + v3len(v3sub(c, prev))); prev = c; }
  return { n, cum, total: cum[n] };
})();
function stemTauAt(f) {                                      // arc-length fraction -> curve parameter
  const target = clamp(f, 0, 1) * STEM_LUT.total;
  let lo = 0, hi = STEM_LUT.n;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (STEM_LUT.cum[mid] < target) lo = mid; else hi = mid; }
  const span = STEM_LUT.cum[hi] - STEM_LUT.cum[lo] || 1;
  return (lo + (target - STEM_LUT.cum[lo]) / span) / STEM_LUT.n;
}
const stemRadius = (f) => 0.050 + 0.028 * f + 0.085 * Math.exp(-Math.pow(f / 0.03, 2));
function stemFrameAt(f, a) {
  const tau = stemTauAt(f), e = 0.002;
  const C = stemCurve(tau);
  const Td = v3norm(v3sub(stemCurve(Math.min(1, tau + e)), stemCurve(Math.max(0, tau - e))));   // pointing down the stem
  const n1 = v3norm(v3cross(Td, [0, 0, 1]));
  const n2 = v3cross(Td, n1);
  const N = v3add(v3mul(n1, Math.cos(a)), v3mul(n2, Math.sin(a)));
  return { C, Td, N, P: v3add(C, v3mul(N, stemRadius(f))) };
}

// ---------------------------------------------------------------------------
//    BUILD ALL PARTICLES
// ---------------------------------------------------------------------------
class ParticleBuffers {
  constructor(n) {
    this.n = n; this.i = 0;
    ['start', 'bud', 'open', 'qB', 'qO', 'uv', 'col', 'meta'].forEach((k) => { this[k] = new Float32Array(n * 4); });
  }
  push(o) {
    const i = this.i++, j = i * 4;
    if (i >= this.n) return;
    this.start.set([o.start[0], o.start[1], o.start[2], o.delay], j);
    this.bud.set([o.pB[0], o.pB[1], o.pB[2], o.h], j);
    this.open.set([o.pO[0], o.pO[1], o.pO[2], o.aspect], j);
    this.qB.set(o.qB, j); this.qO.set(o.qO, j);
    this.uv.set(o.uv, j);
    this.col.set([o.col[0], o.col[1], o.col[2], o.ao], j);
    this.meta.set([o.kind, o.seed, o.bill, o.k], j);
  }
}

// kind ids used by the shader: 0 petal, 1 stem, 2 leaf, 3 sepal, 4 floating phrase, 5 close-up word
function buildParticles(N, atlas, seed) {
  const rng = mulberry32(seed || 1);
  const buf = new ParticleBuffers(N);
  const counts = { petal: 0, stem: 0, leaf: 0, sepal: 0, floater: 0, hero: 0 };

  // shuffled "deck" so every language appears (almost) equally often
  let deck = [], deckPos = 0;
  const nextLang = () => {
    if (deckPos >= deck.length) {
      deck = Array.from({ length: LANG_COUNT }, (_, i) => i);
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      deckPos = 0;
    }
    return deck[deckPos++];
  };
  // aspect ratio of the phrase that emit() will pick next (used to size quads before the phrase is assigned)
  const peekAspect = () => {
    if (deckPos >= deck.length) return 5;
    return atlas.aspect[deck[deckPos]] || 5;
  };
  const scatterStart = () => [(rng() * 2 - 1) * 7.5, -6.8 + rng() * 11.5, (rng() * 2 - 1) * 4.5 + (rng() < 0.2 ? 3 : 0)];

  const nHero = Math.max(24, Math.round(N * 0.0027));
  const nFloatTarget = Math.round(N * 0.04);
  const nStem = Math.round(N * 0.066);
  const nSepal = Math.round(N * 0.018);
  const nLeaf = Math.round(N * 0.05);
  const nPetal = N - nHero - nFloatTarget - nStem - nSepal - 3 * nLeaf;

  function emit(o) {                                        // o: geometry + look; fills language data
    const lang = nextLang();
    o.uv = atlas.uv[lang];
    o.aspect = atlas.aspect[lang];
    o.seed = rng();
    buf.push(o);
  }
  const sizeFor = (areaPer, aspect, cov) => Math.sqrt(areaPer * cov / aspect) * (0.85 + rng() * 0.3);
  const roll = (f, e) => {                                  // tiny random roll around the facing axis
    const c = Math.cos(e), s = Math.sin(e);
    return { T: v3add(v3mul(f.T, c), v3mul(f.B, s)), B: v3sub(v3mul(f.B, c), v3mul(f.T, s)), N: f.N };
  };

  // generic surface emitter (petals, leaves, sepals)
  function emitSurface(spec) {
    const areaPer = spec.area / spec.count;
    for (let n = 0; n < spec.count; n++) {
      const [u, s, dir, extra] = spec.sample();
      const fB = frameAt(spec.fnB, u, s, dir, spec.upHint);
      const fO = frameAt(spec.fnO, u, s, dir, spec.upHint);
      const e = (rng() - 0.5) * 0.18;
      const rB = roll(fB, e), rO = roll(fO, e);
      const look = spec.look(u, s, extra);
      const h = Math.min(spec.maxH || 0.09, sizeFor(areaPer, peekAspect(), spec.cov)) * (look.size || 1);
      emit({
        start: scatterStart(), delay: spec.delay(u, s),
        pB: fB.P, pO: fO.P, h,
        qB: quatFromBasis(rB.T, rB.B, rB.N), qO: quatFromBasis(rO.T, rO.B, rO.N),
        col: look.col, ao: look.ao, kind: spec.kind, bill: 0, k: spec.k
      });
    }
  }

  // ---- petals: typeset as rows of text that follow each petal's surface ----------------
  const petals = makePetals(rng);
  const meanAsp = atlas.aspect.reduce((a, b) => a + b, 0) / atlas.aspect.length;
  const rowExtent = (p, v) => {                              // lateral extent (world units) of the petal at length v
    const hw = petalHW(p, v);
    let uR = 0, uL = 0;
    while (uR < 0.96 && petalVMax(p, uR + 0.02) >= v) uR += 0.02;
    while (uL > -0.96 && petalVMax(p, uL - 0.02) >= v) uL -= 0.02;
    return { hw, xL: uL * hw, xR: uR * hw };
  };
  const countAt = (h) => {                                   // how many phrases fit on all petals at text height h
    let n = 0;
    for (const p of petals) {
      const hv = h * 0.88 / p.len;
      for (let v = hv * 0.6; v < 1.0; v += hv) {
        const W = rowExtent(p, v); const wd = W.xR - W.xL;
        if (wd > 0.06) n += Math.max(0, Math.floor(wd / (h * meanAsp * 1.02)));
      }
    }
    return n;
  };
  let lo = 0.006, hi = 0.09;
  for (let it = 0; it < 22; it++) { const mid = (lo + hi) / 2; if (countAt(mid) > nPetal * 0.96) lo = mid; else hi = mid; }
  const hPet = hi;                                           // text height that fills the petals with ~nPetal phrases
  petals.forEach((p) => {
    const fnB = (u, v) => petalEvalV(p, u, v, 0), fnO = (u, v) => petalEvalV(p, u, v, 1);
    const hv = hPet * 0.88 / p.len;
    for (let v = hv * (0.45 + rng() * 0.3); v < 1.0; v += hv) {
      const r = rowExtent(p, v);
      if (r.xR - r.xL < 0.06) continue;
      let x = r.xL + rng() * 0.25 * hPet * meanAsp;
      for (;;) {
        const asp = peekAspect(), hq = hPet * (0.96 + rng() * 0.08), w = hq * asp;
        if (x + w * 0.65 > r.xR) break;
        const u = clamp((x + w / 2) / r.hw, -0.97, 0.97);
        x += w * 1.02;
        const sRel = clamp(v / petalVMax(p, u), 0, 1), kk = p.k;
        const fB = frameAt(fnB, u, v, [1, 0]), fO = frameAt(fnO, u, v, [1, 0]);
        let c = mix3(PAL.deep, PAL.rose, smooth(0, 0.5, sRel));
        c = mix3(c, PAL.magenta, 0.30 * rng());
        c = mix3(c, PAL.light, smooth(0.45, 1.0, sRel) * (0.25 + 0.65 * kk));
        c = mix3(c, PAL.pale, smooth(0.86, 1.0, sRel) * (0.15 + 0.5 * kk) * rng());
        c = mix3(c, PAL.deep, (1 - kk) * 0.30);
        const ao = lerp(0.62, 1.0, smooth(0, 0.75, sRel)) * lerp(0.78, 1.0, Math.pow(kk, 0.7));
        emit({
          start: scatterStart(), delay: clamp((1 - kk) * 0.5 + rng() * 0.4, 0, 0.9),
          pB: fB.P, pO: fO.P, h: hq,
          qB: quatFromBasis(fB.T, fB.B, fB.N), qO: quatFromBasis(fO.T, fO.B, fO.N),
          col: c, ao, kind: 0, bill: 0, k: kk
        });
      }
    }
  });
  counts.petal = buf.i;

  // ---- sepals (green calyx under the flower) ------------------------------
  const sepalCount = 5;
  for (let i = 0; i < sepalCount; i++) {
    const az = i * TAU / sepalCount + 0.25 + (rng() - 0.5) * 0.2;
    const S = [Math.cos(az) * 0.33, -0.36, Math.sin(az) * 0.33];   // start outside the petals so they hug the bud
    const L = makeLeaf(S, az, 0.80 + rng() * 0.15, 0.10, [
      { pitch: 1.30, bend: 0.10, fold: 0.25, wscale: 0.8 },
      { pitch: -0.35, bend: 0.80, fold: 0.30, wscale: 1.0 }
    ]);
    const fnB = (u, s) => leafEval(L, u, s, 0), fnO = (u, s) => leafEval(L, u, s, 1);
    const cnt = i === sepalCount - 1 ? nSepal - Math.floor(nSepal / sepalCount) * (sepalCount - 1) : Math.floor(nSepal / sepalCount);
    emitSurface({
      kind: 3, k: 0.9, count: cnt, area: surfaceArea(fnO, 8, 12, -1, 1, 0.03, 0.97), cov: 2.0, maxH: 0.035, fnB, fnO, upHint: [0, 1, 0],
      sample: () => { for (;;) { const u = rng() * 2 - 1, s = 0.04 + rng() * 0.92; if (rng() < leafProfile(s)) return [u, s, [0, 1]]; } },
      delay: () => 0.45 + rng() * 0.3,
      look: () => ({ col: mix3(PAL.dark, PAL.leaf, rng()), ao: 0.8 })
    });
  }
  counts.sepal = nSepal;

  // ---- leaves ---------------------------------------------------------------
  const leafSpecs = [
    { f: 0.20, az: 0.55, len: 1.25, wid: 0.36 },
    { f: 0.38, az: 0.55 + Math.PI * 1.05, len: 1.45, wid: 0.42 },
    { f: 0.57, az: 0.55 + 0.35, len: 1.30, wid: 0.38 }
  ];
  leafSpecs.forEach((ls) => {
    const fr = stemFrameAt(ls.f, 0);
    const od = [Math.cos(ls.az), 0, Math.sin(ls.az)];
    const S = v3add(fr.C, v3mul(od, stemRadius(ls.f) * 0.9));
    const L = makeLeaf(S, ls.az, ls.len, ls.wid, [
      { pitch: 1.30, bend: 0.15, fold: 0.95, wscale: 0.55 },
      { pitch: 0.62, bend: 1.10, fold: 0.38, wscale: 1.0 }
    ]);
    const fnB = (u, s) => leafEval(L, u, s, 0), fnO = (u, s) => leafEval(L, u, s, 1);
    emitSurface({
      kind: 2, k: 0.5, count: nLeaf, area: surfaceArea(fnO, 10, 14, -1, 1, 0.03, 0.97), cov: 2.0, maxH: 0.045, fnB, fnO, upHint: [0, 1, 0],
      sample: () => {
        const r = rng();
        if (r < 0.10) return [(rng() - 0.5) * 0.05, 0.03 + rng() * 0.93, [0, 1]];                       // midrib
        if (r < 0.26) {                                                                                  // lateral veins
          const side = rng() < 0.5 ? -1 : 1, j = Math.floor(rng() * 5), q = rng() * 0.85;
          return [side * q, clamp(0.16 + 0.14 * j + 0.38 * q, 0.05, 0.95), [side, 0.38]];
        }
        for (;;) { const u = rng() * 2 - 1, s = 0.03 + rng() * 0.94; if (rng() < leafProfile(s)) return [u, s, [1, 0]]; }
      },
      delay: () => 0.50 + rng() * 0.35,
      look: (u, s) => {
        const vein = Math.abs(u) < 0.04 || false;
        let c = mix3(PAL.dark, PAL.leaf, 0.35 + 0.65 * rng());
        c = mix3(c, PAL.mint, vein ? 0.55 : 0.10 * rng() + smooth(0.6, 1, Math.abs(u)) * 0.12);
        return { col: c, ao: vein ? 1.0 : lerp(0.6, 1.0, rng()) };
      }
    });
  });
  counts.leaf = 3 * nLeaf;

  // ---- stem ------------------------------------------------------------------
  {
    const areaPer = (STEM_LUT.total * TAU * 0.075) / nStem;
    for (let n = 0; n < nStem; n++) {
      const f = Math.pow(rng(), 0.92), a = rng() * TAU;
      const fr = stemFrameAt(f, a);
      const Tt = v3mul(fr.Td, -1);                          // text runs up the stem
      const Bb = v3cross(fr.N, Tt);
      const q = quatFromBasis(Tt, Bb, fr.N);
      const h = Math.min(0.04, sizeFor(areaPer, peekAspect(), 2.0));
      emit({
        start: scatterStart(), delay: 0.25 + rng() * 0.35, pB: fr.P, pO: fr.P, h, qB: q, qO: q,
        col: mix3(mix3(PAL.dark, PAL.leaf, rng()), PAL.mint, 0.18 + 0.22 * rng()), ao: lerp(0.65, 1.0, rng()),
        kind: 1, bill: 0, k: 0
      });
    }
    counts.stem = nStem;
  }

  // ---- floating phrases around the flower ------------------------------------
  const floatCols = [PAL.light, PAL.light, PAL.pale, PAL.rose, [0.95, 0.88, 0.93]];
  const nFloat = Math.max(0, N - buf.i - nHero);               // whatever is left of the budget
  for (let n = 0; n < nFloat; n++) {
    const r = 3.0 + Math.pow(rng(), 0.7) * 7.0, th = rng() * TAU, ph = Math.acos(2 * rng() - 1);
    const pos = [r * Math.sin(ph) * Math.cos(th), -2.6 + r * Math.cos(ph) * 1.2, r * Math.sin(ph) * Math.sin(th)];
    emit({
      start: pos, delay: 0, pB: pos, pO: pos, h: 0.035 + Math.pow(rng(), 2) * 0.085,
      qB: [0, 0, 0, 1], qO: [0, 0, 0, 1], col: floatCols[Math.floor(rng() * floatCols.length)], ao: 1,
      kind: 4, bill: 1, k: 0.50 + rng() * 0.45            // k = opacity for floaters
    });
  }
  counts.floater = nFloat;

  // ---- big close-up words (only visible during the cinematic close-up) -------
  for (let n = 0; n < nHero; n++) {
    const r = 0.25 + Math.pow(rng(), 0.8) * 1.35, th = rng() * TAU;
    const pos = [r * Math.cos(th), 0.15 + rng() * 1.0, r * Math.sin(th)];
    emit({
      start: pos, delay: 0, pB: pos, pO: pos, h: 0.045 + rng() * 0.06,
      qB: [0, 0, 0, 1], qO: [0, 0, 0, 1], col: rng() < 0.7 ? mix3(PAL.mint, [1, 1, 1], 0.45) : mix3(PAL.pale, [1, 1, 1], 0.3), ao: 1,
      kind: 5, bill: 1, k: 0.55 + rng() * 0.4
    });
  }
  counts.hero = nHero;

  return { buf, counts, total: Math.min(buf.i, N) };
}

// ---------------------------------------------------------------------------
// 5. TEXT ATLAS  (canvas 2D -> one texture holding all 117 phrases)
// ---------------------------------------------------------------------------
async function loadWebFonts(timeoutMs) {
  if (!document.fonts || !document.fonts.load) return;
  const groups = new Map();                                   // font family -> { weight, sample text }
  for (const [, text, key] of LANGS) {
    const sf = SCRIPT_FONT[key];
    if (!sf.web) continue;
    const g = groups.get(sf.web) || { w: sf.w, text: '' };
    g.text += text + ' ';
    groups.set(sf.web, g);
  }
  const jobs = [];
  groups.forEach((g, fam) => { jobs.push(document.fonts.load(`${g.w} 48px "${fam}"`, g.text).catch(() => null)); });
  await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, timeoutMs))]);
}

function buildAtlas(cellW, cellH) {
  const cols = 4, rows = 32;                                  // 128 cells >= 117 languages
  const W = cols * cellW, H = rows * cellH;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const uv = [], aspect = [];
  for (let i = 0; i < LANG_COUNT; i++) {
    const text = LANGS[i][1], sf = SCRIPT_FONT[LANGS[i][2]];
    const cx = (i % cols) * cellW + cellW / 2, cy = Math.floor(i / cols) * cellH + cellH / 2;
    let px = cellH * 0.60, tw = 0, fa = 0, fd = 0;
    for (let it = 0; it < 4; it++) {
      ctx.font = `${sf.w} ${px}px ${sf.fam}`;
      ctx.direction = sf.rtl ? 'rtl' : 'ltr';
      const m = ctx.measureText(text);
      tw = m.width;
      fa = m.fontBoundingBoxAscent !== undefined ? m.fontBoundingBoxAscent : px * 0.95;
      fd = m.fontBoundingBoxDescent !== undefined ? m.fontBoundingBoxDescent : px * 0.30;
      const sc = Math.min(1, (cellH * 0.80) / (fa + fd), (cellW - 24) / (tw + 0.36 * px));
      if (sc >= 0.999) break;
      px *= sc * 0.99;
    }
    const baseline = cy + (fa - fd) / 2;                      // centre the font box in the cell
    ctx.lineWidth = Math.max(0.6, px * 0.03);
    ctx.fillText(text, cx, baseline);
    ctx.strokeText(text, cx, baseline);                       // slight emboldening keeps tiny text legible
    const halfW = Math.min(cellW / 2 - 2, tw / 2 + 0.18 * px), halfH = 0.40 * cellH;
    uv.push([(cx - halfW) / W, 1 - (cy + halfH) / H, (cx + halfW) / W, 1 - (cy - halfH) / H]);
    aspect.push(halfW / halfH);
  }
  return { canvas, uv, aspect, W, H };
}

// ---------------------------------------------------------------------------
// 5b. SHADERS
// ---------------------------------------------------------------------------
const TEXT_VERT = /* glsl */`
attribute vec4 aStart;   // xyz scattered start position, w = convergence delay (0..1)
attribute vec4 aBud;     // xyz target in the closed bud, w = quad height
attribute vec4 aOpen;    // xyz target in the open rose,  w = quad aspect (width / height)
attribute vec4 aQB;      // orientation quaternion in the bud
attribute vec4 aQO;      // orientation quaternion in the open rose
attribute vec4 aUV;      // atlas rectangle (u0, v0, u1, v1)
attribute vec4 aCol;     // rgb colour, a = ambient occlusion
attribute vec4 aMeta;    // x kind, y seed, z billboard, w layer (or opacity for floaters)

uniform float uTime;     // free running clock (drift)
uniform float uT;        // timeline seconds
uniform float uForm;     // 0..1 particles converge into the bud
uniform float uBloom;    // 0..1 the rose opens
uniform float uBreath;   // 0..1 gentle petal motion
uniform float uHero;     // 0..1 close-up words visible
uniform float uScatter;  // size multiplier of the scattered text
uniform vec4  uCamQ;     // camera orientation (for camera-facing text)

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
float ease5(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }

void main() {
  float kind = aMeta.x, seed = aMeta.y, kl = aMeta.w;
  bool floater = kind > 3.5;
  bool hero = kind > 4.5;
  float s1 = fract(seed * 7.31), s2 = fract(seed * 13.7), s3 = fract(seed * 3.73), s4 = fract(seed * 5.71);

  float tIn = floater ? 1.0 + seed * 6.0 : 0.15 + seed * 5.0;       // when this phrase first appears
  float vis = hero ? uHero : smoothstep(tIn, tIn + 0.8, uT);

  vec3 pos; vec4 q; vec3 nrm;
  float e = 0.0, sizeK = 1.0, stretch = 1.0, op = 1.0;

  if (floater) {
    vec3 p = aStart.xyz;
    float sp = 0.10 + 0.22 * s1;
    p += vec3(sin(uTime * sp + seed * 40.0), cos(uTime * sp * 0.8 + seed * 23.0), sin(uTime * sp * 0.6 + seed * 11.0)) * (0.2 + 0.5 * s3);
    float ang = uTime * 0.02 * (0.5 + s2);
    float ca = cos(ang), sa = sin(ang);
    p.xz = vec2(ca * p.x - sa * p.z, sa * p.x + ca * p.z);
    pos = p; q = uCamQ; nrm = qrot(uCamQ, vec3(0.0, 0.0, 1.0));
    op = kl * smoothstep(1.5, 4.5, length((viewMatrix * vec4(pos, 1.0)).xyz));   // never let a word blot out the lens
    if (hero) op = kl * smoothstep(0.25, 0.8, length((viewMatrix * vec4(pos, 1.0)).xyz));
  } else {
    // 1) scattered, streaming text
    float w = 0.25 + 0.9 * s1, ph = 6.2831 * s2, amp = 1.2 + 2.6 * s3;
    vec3 s = aStart.xyz;
    s.xz *= mix(1.0, 0.8, smoothstep(2.5, 6.0, uT));              // drift toward the centre
    s.x += sin(uTime * w + ph) * amp;
    s.y += sin(uTime * w * 0.6 + ph * 1.7) * 0.35;
    s.z += cos(uTime * w * 0.5 + ph) * 0.6;
    float vx = cos(uTime * w + ph) * amp * w;

    // 2) convergence into the bud (outer petals first), 3) bloom (outer petals open first)
    float f = clamp((uForm - aStart.w * 0.7) / 0.3, 0.0, 1.0);
    e = ease5(f);
    float b = ease5((uBloom - (1.0 - kl) * 0.35) / 0.65);
    vec3 tgt = mix(aBud.xyz, aOpen.xyz, b);
    vec4 qB = aQB, qO = aQO;
    if (dot(qB, qO) < 0.0) qO = -qO;
    vec4 qs = normalize(mix(qB, qO, b));
    nrm = qrot(qs, vec3(0.0, 0.0, 1.0));

    // gentle breathing of the petals
    float br = sin(uTime * 0.9 + seed * 40.0 + tgt.x * 1.3 + tgt.z * 1.1);
    tgt += nrm * br * 0.014 * uBreath * (1.0 - step(0.5, kind));

    vec3 dv = tgt - s;
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), dv) + vec3(1e-5));
    pos = mix(s, tgt, e) + side * length(dv) * 0.18 * sin(3.14159265 * e);   // curved flight path

    // text faces the camera while scattered, then settles onto the surface
    vec4 qc = uCamQ;
    if (dot(qc, qs) < 0.0) qs = -qs;
    q = normalize(mix(qc, qs, smoothstep(0.0, 0.6, e)));
    // text seen at a grazing angle turns into a hairline: lean it slightly toward the camera (continuous, no popping)
    float fc = abs(dot(nrm, normalize(cameraPosition - pos)));
    float graze = (1.0 - smoothstep(0.04, 0.40, fc)) * 0.55 * smoothstep(0.5, 1.0, e);
    if (dot(qc, q) < 0.0) qc = -qc;
    q = normalize(mix(q, qc, graze));
    stretch = 1.0 + min(abs(vx) * 0.28, 1.4) * (1.0 - e);
    sizeK = mix(uScatter * (0.9 + 1.5 * s4), 1.0, e);
  }

  float h = aBud.w * sizeK;
  vec2 lp = position.xy * vec2(h * aOpen.w * stretch, h);
  vec3 world = pos + qrot(q, vec3(1.0, 0.0, 0.0)) * lp.x + qrot(q, vec3(0.0, 1.0, 0.0)) * lp.y;
  vec4 mv = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mv;
  vUv = mix(aUV.xy, aUV.zw, position.xy + 0.5);

  // lighting: inner face of a petal is pale, the back is deeper; soft key light + rim; depth fog
  vec3 V = normalize(cameraPosition - pos);
  float facing = dot(nrm, V);
  vec3 base = aCol.rgb;
  vec3 c = mix(base * vec3(0.88, 0.66, 0.76), base, smoothstep(-0.12, 0.28, facing));
  float diff = abs(dot(nrm, normalize(vec3(0.35, 0.85, 0.55))));
  c *= (0.55 + 0.55 * diff) * (0.62 + 0.38 * aCol.w);
  float rim = pow(1.0 - abs(facing), 3.0);
  c += (kind < 0.5 ? vec3(1.0, 0.45, 0.72) : vec3(0.35, 1.0, 0.70)) * rim * 0.06 * aCol.w;
  c *= 1.0 - 0.75 * smoothstep(14.0, 38.0, length(mv.xyz));
  if (!floater) c = mix(base * 1.05, c, smoothstep(0.15, 0.85, e));   // scattered text is bright and flat, like the reference
  if (floater) c = base * (0.85 + 0.3 * s3);
  vColor = c;
  vAlpha = vis * op * (floater ? 1.0 : mix(0.85, 1.0, e));
}`;

const TEXT_FRAG = /* glsl */`
uniform sampler2D uMap;
uniform float uBias;
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float a = clamp(texture2D(uMap, vUv, uBias).a * 1.3, 0.0, 1.0) * vAlpha;
  #if A2C
    if (a < 0.02) discard;
    gl_FragColor = vec4(vColor, a);
  #else
    if (a < 0.42) discard;
    gl_FragColor = vec4(vColor, 1.0);
  #endif
}`;

const STAR_VERT = /* glsl */`
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uPx;
varying float vA;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uPx;
  vA = 0.30 + 0.30 * sin(uTime * 0.6 + aPhase);
}`;
const STAR_FRAG = /* glsl */`
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vec3(0.95, 0.88, 0.96), smoothstep(0.5, 0.1, d) * vA);
}`;

// full-screen passes used by the bloom
const FS_VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BRIGHT_FRAG = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  float m = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c * smoothstep(uThreshold, uThreshold + 0.3, m), 1.0);
}`;
const BLUR_FRAG = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uDir;
varying vec2 vUv;
void main() {
  vec3 s = texture2D(tSrc, vUv).rgb * 0.2270270270;
  s += (texture2D(tSrc, vUv + uDir * 1.3846153846).rgb + texture2D(tSrc, vUv - uDir * 1.3846153846).rgb) * 0.3162162162;
  s += (texture2D(tSrc, vUv + uDir * 3.2307692308).rgb + texture2D(tSrc, vUv - uDir * 3.2307692308).rgb) * 0.0702702703;
  gl_FragColor = vec4(s, 1.0);
}`;
const COMPOSE_FRAG = /* glsl */`
uniform sampler2D tScene; uniform sampler2D tB1; uniform sampler2D tB2;
uniform float uS1; uniform float uS2;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tScene, vUv).rgb + texture2D(tB1, vUv).rgb * uS1 + texture2D(tB2, vUv).rgb * uS2;
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;   // de-banding dither
  gl_FragColor = vec4(c, 1.0);
}`;

// ---------------------------------------------------------------------------
// 6. RENDERER, BLOOM, CAMERA, TIMELINE
// ---------------------------------------------------------------------------
let THREE = null;
const $ = (sel) => document.querySelector(sel);
const fmt = (n) => Math.round(n).toLocaleString('en-US');

async function loadThree() {
  let lastErr = null;
  for (const url of THREE_SOURCES) {
    try { return await import(url); } catch (err) { lastErr = err; console.warn('Three.js failed to load from', url, err); }
  }
  throw lastErr || new Error('Three.js could not be loaded');
}

const S = {                                   // application state
  quality: 'high', T: 0, clock: 0, playing: true, ended: false, autoCam: true,
  off: { az: 0, el: 0, zoom: 1 }, lastTouch: 0, idleUI: false,
  world: null, post: null, stars: null, atlasCache: null,
  fpsAcc: 0, fpsN: 0, fpsTimer: 0, fpsLow: 0, askedQuality: {},
  w: 1, h: 1, dpr: 1, aspect: 1, busy: false
};
let renderer, scene, camera, canvas;

// ---- text atlas texture (cached so it is never rebuilt needlessly) ----------
function getAtlas(q) {
  const key = q.cell.join('x');
  if (S.atlasCache && S.atlasCache.key === key) return S.atlasCache;
  if (S.atlasCache) { S.atlasCache.tex.dispose(); S.atlasCache = null; }
  const atlas = buildAtlas(q.cell[0], q.cell[1]);
  const tex = new THREE.CanvasTexture(atlas.canvas);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(q.aniso, renderer.capabilities.getMaxAnisotropy());
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  S.atlasCache = { key, atlas, tex };
  return S.atlasCache;
}

// ---- the instanced text mesh -------------------------------------------------
function buildWorld(qKey) {
  const q = QUALITY[qKey];
  const { atlas, tex } = getAtlas(q);
  const built = buildParticles(q.count, atlas, 20240214);
  const b = built.buf;

  const base = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.attributes.position);
  const add = (name, arr) => geo.setAttribute(name, new THREE.InstancedBufferAttribute(arr, 4));
  add('aStart', b.start); add('aBud', b.bud); add('aOpen', b.open); add('aQB', b.qB); add('aQO', b.qO);
  add('aUV', b.uv); add('aCol', b.col); add('aMeta', b.meta);
  geo.instanceCount = built.total;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -3, 0), 100);

  const mat = new THREE.ShaderMaterial({
    vertexShader: TEXT_VERT, fragmentShader: TEXT_FRAG,
    uniforms: {
      uMap: { value: tex }, uBias: { value: -0.4 },
      uTime: { value: 0 }, uT: { value: 0 }, uForm: { value: 0 }, uBloom: { value: 0 }, uBreath: { value: 0 }, uHero: { value: 0 },
      uScatter: { value: q.scatter }, uCamQ: { value: new THREE.Vector4(0, 0, 0, 1) }
    },
    defines: { A2C: q.msaa > 0 ? 1 : 0 },
    side: THREE.DoubleSide, transparent: false, depthWrite: true, depthTest: true,
    alphaToCoverage: q.msaa > 0
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  base.dispose();
  return { mesh, geo, mat, count: built.total, counts: built.counts, q };
}
function disposeWorld() {
  if (!S.world) return;
  scene.remove(S.world.mesh);
  S.world.geo.dispose(); S.world.mat.dispose();
  S.world = null;
}

function buildStars() {
  const n = 320, pos = new Float32Array(n * 3), size = new Float32Array(n), ph = new Float32Array(n);
  const rng = mulberry32(99);
  for (let i = 0; i < n; i++) {
    const r = 16 + rng() * 20, th = rng() * TAU, p = Math.acos(2 * rng() - 1);
    pos[i * 3] = r * Math.sin(p) * Math.cos(th); pos[i * 3 + 1] = r * Math.cos(p) - 3; pos[i * 3 + 2] = r * Math.sin(p) * Math.sin(th);
    size[i] = 1.0 + rng() * 1.8; ph[i] = rng() * TAU;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: STAR_VERT, fragmentShader: STAR_FRAG,
    uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  return { pts, geo, mat };
}

// ---- bloom (own minimal implementation: no addons required) ---------------------
function createPost(q) {
  const fsGeo = new THREE.BufferGeometry();
  fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const fsMesh = new THREE.Mesh(fsGeo, null);
  fsMesh.frustumCulled = false;
  const fsScene = new THREE.Scene(); fsScene.add(fsMesh);
  const fsCam = new THREE.Camera();
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  const T = (v) => ({ value: v });
  const mBright = pass(BRIGHT_FRAG, { tSrc: T(null), uTexel: T(new THREE.Vector2()), uThreshold: T(0.55) });
  const mBlur = pass(BLUR_FRAG, { tSrc: T(null), uDir: T(new THREE.Vector2()) });
  const mCompose = pass(COMPOSE_FRAG, { tScene: T(null), tB1: T(null), tB2: T(null), uS1: T(q.bloom === 2 ? 0.42 : 0.55), uS2: T(q.bloom === 2 ? 0.38 : 0) });
  const rtOpts = { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  const rtScene = new THREE.WebGLRenderTarget(4, 4, { ...rtOpts, depthBuffer: true, samples: q.msaa });
  const small = () => new THREE.WebGLRenderTarget(4, 4, { ...rtOpts, depthBuffer: false });
  const a1 = small(), b1 = small(), a2 = small(), b2 = small();
  const dim = { w: 4, h: 4 };

  const draw = (mat, target) => { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };
  const blur = (src, tmp, w, h) => {
    mBlur.uniforms.tSrc.value = src.texture; mBlur.uniforms.uDir.value.set(1 / w, 0); draw(mBlur, tmp);
    mBlur.uniforms.tSrc.value = tmp.texture; mBlur.uniforms.uDir.value.set(0, 1 / h); draw(mBlur, src);
  };
  return {
    setSize(w, h) {
      dim.w = w; dim.h = h;
      rtScene.setSize(w, h);
      const w1 = Math.max(2, Math.ceil(w / 4)), h1 = Math.max(2, Math.ceil(h / 4));
      const w2 = Math.max(2, Math.ceil(w / 8)), h2 = Math.max(2, Math.ceil(h / 8));
      a1.setSize(w1, h1); b1.setSize(w1, h1); a2.setSize(w2, h2); b2.setSize(w2, h2);
    },
    render(sc, cam) {
      const w1 = a1.width, h1 = a1.height, w2 = a2.width, h2 = a2.height;
      renderer.setRenderTarget(rtScene);
      renderer.render(sc, cam);
      mBright.uniforms.tSrc.value = rtScene.texture; mBright.uniforms.uTexel.value.set(1 / dim.w, 1 / dim.h);
      draw(mBright, a1);
      blur(a1, b1, w1, h1);
      if (q.bloom === 2) {
        mBlur.uniforms.tSrc.value = a1.texture; mBlur.uniforms.uDir.value.set(0, 0); draw(mBlur, a2);   // bilinear down-sample
        blur(a2, b2, w2, h2);
      }
      mCompose.uniforms.tScene.value = rtScene.texture;
      mCompose.uniforms.tB1.value = a1.texture;
      mCompose.uniforms.tB2.value = q.bloom === 2 ? a2.texture : a1.texture;
      draw(mCompose, null);
    },
    dispose() {
      [rtScene, a1, b1, a2, b2].forEach((r) => r.dispose());
      [mBright, mBlur, mCompose].forEach((m) => m.dispose());
      fsGeo.dispose();
    }
  };
}

// ---- sizing ----------------------------------------------------------------------
function applySize() {
  const q = QUALITY[S.quality];
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  let dpr = Math.min(window.devicePixelRatio || 1, q.maxDpr);
  dpr = Math.min(dpr, Math.sqrt(q.maxPixels / (w * h)));          // hard pixel budget for tablets / phones
  dpr = Math.max(0.5, dpr);
  S.w = w; S.h = h; S.dpr = dpr; S.aspect = w / h;
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = S.aspect;
  camera.updateProjectionMatrix();
  if (S.post) { const v = renderer.getDrawingBufferSize(new THREE.Vector2()); S.post.setSize(v.x, v.y); }
  if (S.stars) S.stars.mat.uniforms.uPx.value = dpr;
}

// ---- camera script (az, el, distance, target-y) authored for a 9:16 portrait screen ----------
const CAM_KEYS = [
  [0.0, 0.00, 0.10, 10.5, -1.6],
  [4.0, 0.25, 0.12, 9.6, -1.5],
  [9.5, 0.80, 0.28, 7.6, -0.8],
  [13.0, 1.40, 0.50, 8.8, -0.4],
  [16.0, 2.00, 0.60, 7.2, -0.1],
  [18.5, 2.55, 0.38, 2.1, 0.30],
  [20.0, 3.15, 0.95, 1.3, 0.35],
  [22.0, 3.75, 0.50, 2.9, 0.10],
  [25.0, 4.95, 0.22, 8.5, -1.9],
  [29.0, 6.58, 0.06, 12.8, -3.0]
];
const CAM_TAN = CAM_KEYS.map((k, i) => {
  const p = CAM_KEYS[Math.max(0, i - 1)], n = CAM_KEYS[Math.min(CAM_KEYS.length - 1, i + 1)], dt = (n[0] - p[0]) || 1;
  return [1, 2, 3, 4].map((c) => (n[c] - p[c]) / dt);
});
function sampleCam(t, out) {
  t = clamp(t, 0, END_TIME);
  let i = 0;
  while (i < CAM_KEYS.length - 2 && t > CAM_KEYS[i + 1][0]) i++;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1], dt = b[0] - a[0], u = clamp((t - a[0]) / dt, 0, 1);
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  for (let c = 0; c < 4; c++) out[c] = h00 * a[c + 1] + h10 * dt * CAM_TAN[i][c] + h01 * b[c + 1] + h11 * dt * CAM_TAN[i + 1][c];
  out[2] = Math.max(0.8, out[2]);
}
const camScripted = [0, 0, 10, 0], camFrozen = [0, 0, 10, 0], camPose = { az: 0, el: 0.1, dist: 10, ty: -1.6, init: false };

function updateCamera(dt) {
  sampleCam(S.T, camScripted);
  const src = S.autoCam ? camScripted : camFrozen;
  const distScale = Math.max(1, REF_ASPECT / S.aspect);          // keep the subject inside narrower screens
  const sway = S.autoCam && S.ended ? Math.sin(S.clock * 0.15) * 0.18 : 0;
  const desAz = src[0] + S.off.az + sway + Math.sin(S.clock * 0.31) * 0.012;
  const desEl = clamp(src[1] + S.off.el + Math.cos(S.clock * 0.23) * 0.008, -0.35, 1.5);
  const desDist = Math.max(0.35, src[2] * distScale * S.off.zoom);
  const desTy = src[3];
  const k = camPose.init ? 1 - Math.exp(-dt * 7) : 1;
  camPose.init = true;
  camPose.az += (desAz - camPose.az) * k; camPose.el += (desEl - camPose.el) * k;
  camPose.dist += (desDist - camPose.dist) * k; camPose.ty += (desTy - camPose.ty) * k;
  const ce = Math.cos(camPose.el);
  camera.position.set(ce * Math.sin(camPose.az) * camPose.dist, camPose.ty + Math.sin(camPose.el) * camPose.dist, ce * Math.cos(camPose.az) * camPose.dist);
  camera.lookAt(0, camPose.ty, 0);
  camera.updateMatrixWorld();
}

// ---- timeline -> shader uniforms ---------------------------------------------------------------
function updateUniforms() {
  const u = S.world.mat.uniforms, T = S.T;
  u.uTime.value = S.clock; u.uT.value = T;
  u.uForm.value = smoother((T - 3.0) / 7.0);
  u.uBloom.value = smoother((T - 9.6) / 6.2);
  u.uBreath.value = smooth(11, 14, T);
  u.uHero.value = smooth(16, 17.5, T) * (1 - smooth(21, 23, T));
  const q = camera.quaternion;
  u.uCamQ.value.set(q.x, q.y, q.z, q.w);
  if (S.stars) S.stars.mat.uniforms.uTime.value = S.clock;
}

function renderFrame() {
  if (S.post) S.post.render(scene, camera);
  else { renderer.setRenderTarget(null); renderer.render(scene, camera); }
}

// ---------------------------------------------------------------------------
// 7. INTERFACE
// ---------------------------------------------------------------------------
const ui = {};
function cacheUI() {
  ['cnt', 'cntMax', 'lang', 'langMax', 'caption', 'quote', 'status', 'statusText', 'toast', 'toastText', 'toastYes', 'toastNo', 'controls',
    'btnReplay', 'btnPlay', 'btnCam', 'btnFs', 'btnSet', 'panel', 'zoom', 'qNote', 'hint'].forEach((id) => { ui[id] = document.getElementById(id); });
}
let hudLast = { cnt: -1, lang: -1, cap: -1, quote: -1 };
function updateHUD() {
  const total = S.world.count;
  const frac = clamp((S.T - 0.15) / 5.0, 0, 1);
  const cnt = Math.round(total * frac);
  if (cnt !== hudLast.cnt) { hudLast.cnt = cnt; ui.cnt.textContent = fmt(cnt); }
  const lg = Math.min(LANG_COUNT, Math.ceil(LANG_COUNT * clamp((S.T - 0.15) / 3.5, 0, 1)));
  if (lg !== hudLast.lang) { hudLast.lang = lg; ui.lang.textContent = String(lg); }
  const cap = Math.round(smooth(0.5, 2.0, S.T) * (1 - smooth(24.6, 25.6, S.T)) * 100) / 100;
  if (cap !== hudLast.cap) { hudLast.cap = cap; ui.caption.style.opacity = cap; }
  const qu = Math.round(smooth(25.0, 26.6, S.T) * 100) / 100;
  if (qu !== hudLast.quote) { hudLast.quote = qu; ui.quote.style.opacity = qu; }
}
function setStaticText() {
  const total = S.world.count;
  ui.cntMax.textContent = '/ ' + fmt(total);
  ui.langMax.textContent = '/ ' + LANG_COUNT;
  ui.caption.textContent = `POV: I wrote \u201CI love you\u201D ${fmt(total)} times\u2026 in ${LANG_COUNT} languages.`;
  const q = QUALITY[S.quality];
  ui.qNote.textContent = S.quality === 'high'
    ? `High draws all ${fmt(q.count)} text particles. If playback stutters, choose Medium or Low.`
    : `${q.label} draws ${fmt(q.count)} text particles instead of ${fmt(QUALITY.high.count)}. Choose High for the full composition.`;
  document.querySelectorAll('[data-q]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.q === S.quality)));
  hudLast = { cnt: -1, lang: -1, cap: -1, quote: -1 };
}
function setStatus(msg, hide) {
  ui.statusText.textContent = msg || '';
  ui.status.classList.toggle('hidden', !!hide);
}
function wakeUI() {
  S.lastTouch = performance.now();
  if (S.idleUI) { S.idleUI = false; document.body.classList.remove('ui-idle'); }
}

// ---- playback controls ------------------------------------------------------------------------------------
function setPlaying(on) {
  S.playing = on;
  ui.btnPlay.setAttribute('aria-pressed', String(!on));
  ui.btnPlay.classList.toggle('is-paused', !on);
  ui.btnPlay.setAttribute('aria-label', on ? 'Pause' : 'Resume');
  ui.btnPlay.title = on ? 'Pause' : 'Resume';
}
function replay() {
  S.T = 0; S.ended = false; document.body.classList.remove('ended');
  S.off.az = 0; S.off.el = 0; S.off.zoom = 1;
  camPose.init = false;
  setPlaying(true);
  if (!S.autoCam) toggleCam();
  wakeUI();
}
function toggleCam() {
  S.autoCam = !S.autoCam;
  if (!S.autoCam) { for (let i = 0; i < 4; i++) camFrozen[i] = camScripted[i]; }
  ui.btnCam.setAttribute('aria-pressed', String(S.autoCam));
  ui.btnCam.title = S.autoCam ? 'Cinematic camera: on' : 'Cinematic camera: off (free camera)';
}
function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement; }
function toggleFullscreen() {
  const el = document.documentElement;
  if (fsElement()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
  else { (el.requestFullscreen || el.webkitRequestFullscreen).call(el); }
}
async function setQuality(key) {
  if (S.busy || !QUALITY[key]) return;
  S.busy = true;
  try { localStorage.setItem('rose.quality', key); } catch (e) { /* storage may be blocked */ }
  setStatus(`Writing ${fmt(QUALITY[key].count)} expressions of love\u2026`);
  await new Promise((r) => setTimeout(r, 30));
  disposeWorld();
  if (S.post) { S.post.dispose(); S.post = null; }
  S.quality = key;
  S.world = buildWorld(key);
  const q = QUALITY[key];
  if (q.bloom) S.post = createPost(q);
  applySize();
  setStaticText();
  S.fpsLow = 0; S.fpsTimer = 0; S.fpsAcc = 0; S.fpsN = 0;
  hideToast();
  setStatus('', true);
  S.busy = false;
}
function hideToast() { ui.toast.hidden = true; }
function maybeSuggestLower(fps) {
  const order = ['high', 'medium', 'low'];
  const next = order[order.indexOf(S.quality) + 1];
  if (!next || S.askedQuality[S.quality]) return;
  S.askedQuality[S.quality] = true;
  ui.toastText.textContent = `Running at about ${Math.round(fps)} fps with ${fmt(S.world.count)} particles. ${QUALITY[next].label} (${fmt(QUALITY[next].count)} particles) should feel smoother.`;
  ui.toastYes.textContent = `Switch to ${QUALITY[next].label}`;
  ui.toastYes.onclick = () => { hideToast(); setQuality(next); };
  ui.toastNo.onclick = hideToast;
  ui.toast.hidden = false;
}

function zoomToSlider() { return clamp((Math.log(S.off.zoom) - Math.log(0.25)) / (Math.log(2.4) - Math.log(0.25)), 0, 1) * 100; }
function sliderToZoom(v) { return Math.exp(lerp(Math.log(0.25), Math.log(2.4), v / 100)); }

function bindUI() {
  ui.btnReplay.onclick = replay;
  ui.btnPlay.onclick = () => setPlaying(!S.playing);
  ui.btnCam.onclick = toggleCam;
  ui.btnSet.onclick = () => {
    const open = ui.panel.hidden;
    ui.panel.hidden = !open;
    ui.btnSet.setAttribute('aria-expanded', String(open));
    if (open) ui.zoom.value = zoomToSlider();
  };
  if (document.fullscreenEnabled || document.webkitFullscreenEnabled) ui.btnFs.onclick = toggleFullscreen;
  else ui.btnFs.hidden = true;
  document.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => { if (b.dataset.q !== S.quality) setQuality(b.dataset.q); }; });
  ui.zoom.oninput = () => { S.off.zoom = sliderToZoom(parseFloat(ui.zoom.value)); wakeUI(); };
  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|BUTTON/.test(e.target.tagName) && e.key === ' ') return;
    if (e.key === ' ') { e.preventDefault(); setPlaying(!S.playing); }
    else if (e.key === 'r' || e.key === 'R') replay();
    else if (e.key === 'f' || e.key === 'F') { if (!ui.btnFs.hidden) toggleFullscreen(); }
    wakeUI();
  });
  document.addEventListener('visibilitychange', () => { lastFrame = performance.now(); });
}

// ---- touch / mouse camera control: drag = orbit, pinch / wheel = zoom, double tap = reset ------
function bindPointer() {
  const ptrs = new Map();
  let pinch = 0, lastTap = 0, tapX = 0, tapY = 0, moved = 0;
  const dist = () => { const a = [...ptrs.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) pinch = dist();
    if (ptrs.size === 1) moved = 0;
    wakeUI();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      S.off.az -= dx * 0.0065; S.off.el = clamp(S.off.el + dy * 0.005, -1.2, 1.2);
    } else if (ptrs.size === 2) {
      const d = dist();
      S.off.zoom = clamp(S.off.zoom * (pinch / d), 0.25, 2.4);
      pinch = d;
    }
    wakeUI();
  });
  const end = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const wasSingle = ptrs.size === 1;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 1) { /* continue as a drag with the remaining finger */ }
    if (wasSingle && moved < 8 && e.type === 'pointerup') {            // tap
      const now = performance.now();
      if (now - lastTap < 320 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 30) { S.off.az = 0; S.off.el = 0; S.off.zoom = 1; lastTap = 0; }
      else { lastTap = now; tapX = e.clientX; tapY = e.clientY; }
    }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); S.off.zoom = clamp(S.off.zoom * Math.exp(e.deltaY * 0.0012), 0.25, 2.4); wakeUI(); }, { passive: false });
}

// ---- main loop ------------------------------------------------------------------------------------------------
let lastFrame = 0;
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (!S.world || S.busy) return;
  if (S.playing) {
    S.clock += dt;
    S.T = Math.min(END_TIME, S.T + dt);
    if (S.T >= END_TIME && !S.ended) { S.ended = true; document.body.classList.add('ended'); }
  }
  // user camera offsets relax back to the cinematic path (only while the film is playing)
  if (S.autoCam && S.playing && now - S.lastTouch > 3500) {
    const r = Math.exp(-dt * 0.7);
    S.off.az *= r; S.off.el *= r; S.off.zoom = Math.exp(Math.log(S.off.zoom) * r);
  }
  if (!ui.panel.hidden && document.activeElement !== ui.zoom) ui.zoom.value = zoomToSlider();
  if (!S.idleUI && now - S.lastTouch > 4500) { S.idleUI = true; document.body.classList.add('ui-idle'); }

  updateCamera(dt);
  updateUniforms();
  updateHUD();
  renderFrame();

  // adaptive-quality watchdog: only ever *suggests* a lower setting, never changes it silently
  if (S.playing && dt > 0) {
    S.fpsAcc += dt; S.fpsN++;
    if (S.fpsAcc >= 2) {
      const fps = S.fpsN / S.fpsAcc;
      S.fpsAcc = 0; S.fpsN = 0;
      if (S.T > 5 && document.visibilityState === 'visible') {
        S.fpsLow = fps < 22 ? S.fpsLow + 1 : 0;
        if (S.fpsLow >= 2) { S.fpsLow = 0; maybeSuggestLower(fps); }
      }
    }
  }
}

// ---- boot ------------------------------------------------------------------------------------------------------------
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
function fatal(msg, detail) {
  console.error(msg, detail || '');
  if (!ui.status) return;
  ui.statusText.textContent = msg;
  ui.status.classList.remove('hidden');
  ui.status.classList.add('error');
}

async function main() {
  cacheUI();
  if (!hasWebGL()) { fatal('This browser or device does not support WebGL, which this experience needs. Try the latest Chrome, Edge, Firefox or Safari.'); return; }
  setStatus('Loading 3D engine\u2026');
  try { THREE = await loadThree(); }
  catch (err) { fatal('The 3D library could not be downloaded. Check your internet connection and reload the page.', err); return; }
  THREE.ColorManagement.enabled = false;                           // all colours below are authored in display space

  canvas = $('#stage');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x030303, 1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setStatus('Graphics context lost \u2013 waiting for the browser to restore it\u2026'); });
  canvas.addEventListener('webglcontextrestored', () => setStatus('', true));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.03, 140);
  S.stars = buildStars();

  let startQ = 'high';
  try {
    const url = new URLSearchParams(location.search).get('q');
    const saved = localStorage.getItem('rose.quality');
    if (QUALITY[url]) startQ = url; else if (QUALITY[saved]) startQ = saved;
  } catch (e) { /* ignore */ }

  setStatus('Loading fonts for 117 writing systems\u2026');
  await loadWebFonts(3500);
  S.quality = startQ;
  setStatus(`Writing ${fmt(QUALITY[startQ].count)} expressions of love\u2026`);
  await new Promise((r) => setTimeout(r, 30));
  S.world = buildWorld(startQ);
  if (QUALITY[startQ].bloom) S.post = createPost(QUALITY[startQ]);
  applySize();
  setStaticText();
  bindUI(); bindPointer();
  toggleCam(); toggleCam();                                        // sync button state
  setPlaying(true);

  let rz = 0;
  const onResize = () => { clearTimeout(rz); rz = setTimeout(applySize, 60); };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);

  setStatus('', true);
  wakeUI();
  window.__roseReady = true;
  lastFrame = performance.now();
  requestAnimationFrame(tick);

  // small public API (handy for debugging / automated tests)
  window.RoseArt = {
    seek(t) { S.T = clamp(t, 0, END_TIME); S.ended = S.T >= END_TIME; S.clock = Math.max(S.clock, t); camPose.init = false; },
    view(az, el, zoom) { S.off.az = az; S.off.el = el; S.off.zoom = zoom; camPose.init = false; },
    pause() { setPlaying(false); }, play() { setPlaying(true); }, replay, setQuality,
    renderNow() { const dt = 0.016; updateCamera(dt); updateUniforms(); updateHUD(); renderFrame(); },
    info() { return { quality: S.quality, particles: S.world.count, counts: S.world.counts, languages: LANG_COUNT, T: S.T, dpr: S.dpr }; }
  };
}

main().catch((err) => fatal('Something went wrong while starting the animation.', err));
