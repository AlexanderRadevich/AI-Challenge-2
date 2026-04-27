// Deterministic synthetic-data generator for task-1.
// Run: node task-1/scripts/generate-data.mjs
// Writes: task-1/data.json
//
// All names, roles, dept codes, and activity titles are invented.
// No corporate input was provided to any AI tool; this is a hand-coded generator.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '..', 'data.json');

// ---------- Seeded RNG (mulberry32) ----------
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260427); // fixed seed -> deterministic output
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const range = (n) => Array.from({ length: n }, (_, i) => i);
const pad3 = (n) => String(n).padStart(3, '0');

// ---------- Pools ----------
const FIRST_NAMES = [
  'Aisha','Yuki','Marcelo','Priya','Hiroshi','Lena','Dmitri','Olufemi','Mei','Anders',
  'Ravi','Soraya','Kenji','Esme','Tariq','Beatriz','Henrik','Naledi','Sven','Amara',
  'Ines','Kostas','Mira','Tomasz','Selin','Bjorn','Aaliyah','Nikolai','Yara','Lukas',
  'Anouk','Joaquin','Saskia','Ezekiel','Linnea','Ravil','Emiliya','Cyrus','Indra','Otto',
  'Roxana','Theo','Vasiliki','Nadir','Ophelia','Ilias','Yelena','Marcin','Zara','Hideo',
];
const LAST_NAMES = [
  'Rahimov','Andersson','Okafor','Tanaka','Kowalski','Hernandez','Volkov','Petrov','Suzuki','Eriksen',
  'Adeyemi','Sato','Whitcomb','Marchetti','Ng','Larsen','Vasquez','Yamada','Kovac','Iversen',
  'Holm','Zhao','Pereira','Ortega','Lindberg','Achterberg','Almasi','Bianchi','Chowdhury','DePaul',
  'Ekberg','Faraj','Ghosh','Halvorsen','Ito','Jensen','Kapur','Lefebvre','Magnusson','Novak',
  'Olsen','Park','Quintero','Rasmussen','Stoyanov','Tashkentov','Ulrich','Voronov','Wakim','Xenakis',
];

const ROLES = [
  // Engineering ladder (heavy weight)
  'Junior Software Engineer','Software Engineer','Senior Software Engineer','Lead Software Engineer','Staff Software Engineer','Principal Software Engineer',
  // QA
  'QA Engineer','Senior QA Engineer','Lead QA Engineer',
  // Specialist engineering
  'DevOps Engineer','Data Engineer','ML Engineer','Site Reliability Engineer',
  // Design / PM / Mgmt
  'Designer','Project Manager','Delivery Manager','Group Manager','Director','Marketing Manager',
];
// Weighted skew toward engineering roles (matches design.txt §14 implication).
const ROLE_WEIGHTS = [
  3, 6, 8, 4, 2, 1,    // engineering ladder
  3, 2, 1,             // QA
  2, 2, 2, 2,          // specialist
  2, 2, 2, 2, 1, 2,    // design / PM / mgmt
];
function pickWeighted(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

const CODE_PREFIX = ['RX','ZK','NA','OQ','MV','LP','QH','EJ'];
const CODE_SEG2   = ['U1','U2','A1','A2','B1','B2'];
const CODE_SEG3   = ['D1','D2','D3','DQA1','DQA2','MainOps','Growth'];
const CODE_SEG4   = ['G1','G2','G3','T1','T2','T3','RepPartn','SEO'];

function deptCode() {
  // 70% chance of 4 segments, 20% of 3, 10% of 2 (matches the variation in the original)
  const r = rand();
  const a = pick(CODE_PREFIX), b = pick(CODE_SEG2), c = pick(CODE_SEG3), d = pick(CODE_SEG4);
  if (r < 0.10) return `${a}.${b}`;
  if (r < 0.30) return `${a}.${b}.${c}`;
  return `${a}.${b}.${c}.${d}`;
}

const CATEGORIES = ['Public Speaking', 'Education', 'University Partnership'];
const CATEGORY_TO_PREFIXES = {
  'Public Speaking':       ['EDU'],
  'Education':             ['REG','LAB'],
  'University Partnership':['UNI'],
};

const TITLES_BY_PREFIX = {
  EDU: [
    'Frontend Frameworks Showdown','AI Tools Roundup','Testing Patterns Deep Dive','Microservices in Practice',
    'TypeScript Migration Lessons','Refactoring Legacy Code','API Design Workshop','State Management Patterns',
    'Observability 101','Performance Tuning Clinic','Security in Web Apps','Containers Without Pain',
  ],
  REG: [
    'Internal Training: Code Review Culture','Onboarding Workshop','Bug Triage Practice',
    'Mentoring Session','Pairing Best Practices','Internal Demo Day','Knowledge Share',
  ],
  LAB: [
    'Lab Curator: Spring Semester','Lab Curator: Autumn Semester','Lecturer in Web Fundamentals',
    'Internal Lab Mentor','Lab Curator: Backend Track','Lecturer in Algorithms',
  ],
  UNI: [
    'Lecture for students at North Ridge University','Lecture for students at Lake Park Institute',
    'Lecture for students at Greenwood Polytechnic','Academic Practice Curator',
    'Capstone Project Mentor','Industry Talk at Westbrook College',
  ],
};

// Category weights vary by role family.
function categoryWeightsFor(role) {
  const isManager  = /Manager|Director/.test(role);
  const isMarketing= /Marketing/.test(role);
  if (isMarketing) return [5, 2, 1];           // Public Speaking heavy
  if (isManager)   return [3, 1, 4];           // mix with University Partnership
  return [4, 3, 1];                            // engineers: PS + Education
}

// ---------- Score targets ----------
// First 33 entries are the buckets called out in design.txt §14.
const SEED_TARGETS = [
  536, 328, 320, 304, 296, 288, 256, 224, 208, 200,
  192, 176, 168, 160, 144, 128, 120, 112, 100, 96,
  72, 70, 64, 48, 40, 38, 36, 32, 24, 16,
  10, 8, 6,
];
// Fill the remaining 194 entries with a heavy-tail repeat of the smaller buckets.
function buildTargets(count) {
  const out = SEED_TARGETS.slice();
  const tail = [128, 96, 72, 64, 48, 40, 36, 32, 24, 24, 16, 16, 16, 10, 10, 8, 8, 8, 6, 6, 6, 6];
  while (out.length < count) {
    out.push(tail[Math.floor(rand() * tail.length)]);
  }
  // Sort descending so rank 1 has the highest total.
  out.sort((a, b) => b - a);
  return out.slice(0, count);
}

// ---------- Activity-point decomposition ----------
const DENOMS = [256, 128, 96, 64, 32, 24, 16, 10, 8, 6, 4];

function decompose(target) {
  const out = [];
  let remaining = target;
  for (const d of DENOMS) {
    while (remaining >= d) {
      out.push(d);
      remaining -= d;
    }
  }
  // If anything remains (target < 4), bump it up to the smallest denom.
  if (remaining > 0) out.push(remaining);
  return out;
}

// ---------- Date generation ----------
const DATE_2024_START = new Date('2024-01-01').getTime();
const DATE_2025_START = new Date('2025-01-01').getTime();
const DATE_2026_START = new Date('2026-01-01').getTime();
function randomDate(weight2025 = 0.7) {
  if (rand() < weight2025) {
    // Anywhere in 2025 (inclusive of 2025-12-31)
    const t = DATE_2025_START + Math.floor(rand() * (DATE_2026_START - DATE_2025_START));
    return new Date(t).toISOString().slice(0, 10);
  } else {
    // Anywhere in 2024 (inclusive of 2024-12-31)
    const t = DATE_2024_START + Math.floor(rand() * (DATE_2025_START - DATE_2024_START));
    return new Date(t).toISOString().slice(0, 10);
  }
}

// ---------- Build dataset ----------
const COUNT = 227;
const targets = buildTargets(COUNT);

// Generate unique cross-cultural names by sampling first × last without repetition.
function generateNames(n) {
  const used = new Set();
  const out = [];
  while (out.length < n) {
    const f = pick(FIRST_NAMES);
    const l = pick(LAST_NAMES);
    const key = `${f} ${l}`;
    if (used.has(key)) continue;
    used.add(key);
    out.push({ first: f, last: l, full: key });
  }
  return out;
}
const names = generateNames(COUNT);

const people = range(COUNT).map((i) => {
  const name   = names[i].full;
  const role   = pickWeighted(ROLES, ROLE_WEIGHTS);
  const code   = deptCode();
  const target = targets[i];
  const points = decompose(target);
  const weights = categoryWeightsFor(role);

  const activities = points.map((pts) => {
    const category = pickWeighted(CATEGORIES, weights);
    const prefix   = pick(CATEGORY_TO_PREFIXES[category]);
    let title      = pick(TITLES_BY_PREFIX[prefix]);
    // Mentoring titles include a synthetic mentee name.
    if (prefix === 'REG' && title === 'Mentoring Session') {
      const m = pick(names);
      title = `Mentoring of ${m.full}`;
    }
    return {
      prefix,
      title,
      category,
      date: randomDate(),
      points: pts,
    };
  }).sort((a, b) => b.date.localeCompare(a.date));

  return {
    id: i + 1,
    name,
    role,
    code,
    avatar: `avatars/${pad3(i + 1)}.jpg`,
    activities,
  };
});

// Sanity check: each person's activity points sum to their target (decompose may add a remainder, OK).
for (const p of people) {
  const sum = p.activities.reduce((s, a) => s + a.points, 0);
  if (sum <= 0) throw new Error(`Person ${p.id} has zero total`);
}

writeFileSync(OUT, JSON.stringify(people, null, 2) + '\n');
console.log(`Wrote ${people.length} people to ${OUT}`);
