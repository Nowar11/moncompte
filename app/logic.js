// Cycle Octime : la logique de l'appli Android (Kotlin) portée en JavaScript.
// Les dates sont des numéros de jour (jours depuis le 01/01/1970, en UTC) pour éviter les soucis de fuseau.

// ---------- Dates ----------
export const dn = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 864e5);
export const ymd = n => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
/** Jour de la semaine ISO : 1 = lundi … 7 = dimanche. */
export const dow = n => ((n + 3) % 7 + 7) % 7 + 1;
export const monthLen = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const iso = n => { const { y, m, d } = ymd(n); return `${y}-${pad(m)}-${pad(d)}`; };
export const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return dn(y, m, d); };
export const ymKey = (y, m) => `${y}-${pad(m)}`;
export const ymOf = n => { const { y, m } = ymd(n); return { y, m }; };
export const addMonths = ({ y, m }, k) => { const t = y * 12 + (m - 1) + k; return { y: Math.floor(t / 12), m: t % 12 + 1 }; };
export const todayN = () => { const t = new Date(); return dn(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
const pad = x => String(x).padStart(2, '0');
const mod = (a, b) => ((a % b) + b) % b;
const range = (a, b) => { const out = []; for (let i = a; i <= b; i++) out.push(i); return out; };

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const monthName = m => MONTHS[m - 1];
export const monthYear = ({ y, m }) => `${cap(MONTHS[m - 1])} ${y}`;
export const longDate = n => { const { y, m, d } = ymd(n); return `${DAYS[dow(n) - 1]} ${d} ${MONTHS[m - 1]} ${y}`; };
export const shortDate = n => { const { m, d } = ymd(n); return `${DAYS[dow(n) - 1].slice(0, 3)}. ${d} ${MONTHS[m - 1].slice(0, 4)}.`; };
export const fmt = n => { const { m, d } = ymd(n); return `${pad(d)}/${pad(m)}`; };
export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- Formats ----------
export const h = minutes => { const s = minutes < 0 ? '-' : ''; const m = Math.abs(Math.round(minutes)); return `${s}${Math.floor(m / 60)}h${pad(m % 60)}`; };
export const num = v => Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
export const hm = minutes => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
export function parseHm(s) {
  const m = /^\s*(\d{1,2})\s*[:hH]\s*(\d{0,2})\s*$/.exec(s || '');
  if (!m) return null;
  const hh = +m[1], mm = +(m[2] || 0);
  return hh <= 24 && mm <= 59 ? (hh * 60 + mm) % 1440 : null;
}
export const eur = x => x == null ? '—' : Math.round(x).toLocaleString('fr-FR') + ' €';
export const plain = s => s.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();

// ---------- Postes ----------
export const REPOS = 'R', CP = 'CP', STCP = 'STCP', FORM = 'FORM', FORM_MINUTES = 420;
export const PALETTE = ['#FFD57B', '#A9D4FF', '#FFB4A8', '#B5E3F0', '#F5C2E7', '#D7E3A0'];
/** Même numéro que versionName dans app/build.gradle.kts (vérifié par test.mjs). */
export const VERSION = '53.0';
export const POSE_COLOR = '#D32F2F', COUNTED_COLOR = '#1565C0';
export const CP_COLOR = '#E0CCFF', SUP_COLOR = '#8EE3A8';

export const amplitude = s => { const a = (s.end - s.start + 1440) % 1440; return a === 0 ? 1440 : a; };
export const minutes = s => amplitude(s) - s.pause;
export const overnight = s => s.start + amplitude(s) > 1440;
/** Temps effectif tombé le jour du début (0) ou le lendemain (1), pause répartie au prorata. */
export function workOn(s, offset) {
  const a = amplitude(s), first = Math.min(a, 1440 - s.start);
  return Math.round((offset === 0 ? first : a - first) * minutes(s) / a);
}
/** Modèles de métiers : postes et roulement de départ (35 h par semaine). */
export const JOBS = [
  { name: 'Bureau 35 h', shifts: [{ code: 'B', start: 540, end: 1020, pause: 60, color: '#A9D4FF' }], weeks: ['BBBBBRR'], workDays: 5 },
  { name: 'Cuisine en coupure', shifts: [{ code: 'C', start: 540, end: 1260, pause: 300, color: '#FFD57B' }], weeks: ['CCCCCRR'], workDays: 6 },
  { name: 'Matin / soir alternés', shifts: [{ code: 'M', start: 360, end: 780, pause: 0, color: '#A9D4FF' }, { code: 'S', start: 780, end: 1200, pause: 0, color: '#FFB4A8' }], weeks: ['MMMMMRR', 'SSSSSRR'], workDays: 6 },
  // Aides-soignants et infirmiers de nuit : 12 h, 3 nuits par semaine (36 h).
  { name: 'Nuits 12 h (soignants)', shifts: [{ code: 'N', start: 1155, end: 435, pause: 0, color: '#B5E3F0' }], weeks: ['NNRRRNR', 'RNNRRRN'], workDays: 6 },
  { name: 'Nuits 10 h', shifts: [{ code: 'N', start: 1260, end: 420, pause: 0, color: '#B5E3F0' }], weeks: ['NNNRRRR', 'RRRNNNN'], workDays: 6 },
];
export function applyJob(data, job, today) {
  const start = today - (dow(today) - 1);
  return { ...data, setup: true, shifts: job.shifts, rotation: { start, weeks: job.weeks.length, days: job.weeks.join('').split('').map(c => c === 'R' ? REPOS : c) }, leave: { ...rules(data), workDays: job.workDays } };
}
export const KINDS = [['Matin', 'M'], ['Après-midi', 'S'], ['Jour 12 h', 'J'], ['Nuit', 'N']];
/** Codes dont on connaît les horaires : début, fin, pause (coupures comprises). */
const KNOWN = { J101: [465, 1140, 75], J80: [780, 1230, 30], MH: [420, 870, 30] };
export function guess(code, color) {
  const known = KNOWN[code.trim().toUpperCase().replace(/\*+$/, '')];
  if (known) return { code, start: known[0], end: known[1], pause: known[2], color };
  const c = (code.trim().toUpperCase())[0];
  if (c === 'N') return { code, start: 19 * 60 + 15, end: 7 * 60 + 15, pause: 0, color }; // nuit de 12 h des soignants (19h15–7h15)
  if (c === 'S' || c === 'A' || c === 'T') return { code, start: 13 * 60 + 30, end: 21 * 60, pause: 30, color };
  if (c === 'J') return { code, start: 7 * 60, end: 19 * 60, pause: 60, color };
  return { code, start: 7 * 60, end: 15 * 60, pause: 0, color };
}
const ABSENCES = new Set(['CP', 'CA', 'RTT', 'RCR', 'RHAB', 'RECF', 'STCP', 'MAL', 'AT', 'CSS', 'CF', 'RF', 'RH', 'RC', 'REC', 'RECUP',
  'CET', 'CM', 'MAT', 'PAT', 'ABS', 'FERIE', 'JF', 'FORM', 'FOR', 'EF', 'ENF', 'CSF', 'CPF', 'CT', 'MALAD', 'RFOR', 'COR', 'ATRR', 'AAQ']);
export const looksLikeAbsence = code => ABSENCES.has(code.replace(/\*+$/, '').toUpperCase());

// ---------- Roulement ----------
export const rotLen = r => r.weeks * 7;
export const rotIndex = (r, d) => mod(d - r.start, rotLen(r));
export const rotAt = (r, d) => r.days[rotIndex(r, d)] ?? REPOS;
export const cycleStart = (r, d) => d - rotIndex(r, d);
export const cycleEnd = (r, d) => cycleStart(r, d) + rotLen(r) - 1;
export const cycleNumber = (r, d) => Math.floor((d - r.start) / rotLen(r)) + 1;
export const weekOfCycle = (r, d) => Math.floor(rotIndex(r, d) / 7) + 1;
export const weekStart = (r, d) => d - mod(dow(d) - dow(r.start), 7);
/** Change le premier jour du cycle sans déplacer les postes : chaque date garde le sien. */
export const restarted = (r, start) => ({ ...r, start, days: r.days.map((_, i) => rotAt(r, start + i)) });
export const resized = (r, w) => ({ ...r, weeks: w, days: range(0, w * 7 - 1).map(i => r.days[i] ?? REPOS) });

export const EMPTY_ROTATION = { start: dn(2026, 1, 5), weeks: 1, days: Array(7).fill(REPOS) };

export function newData() {
  return {
    setup: false, welcomed: false, shifts: [], rotation: EMPTY_ROTATION, octime: {}, mine: {}, last: [], lastDays: [],
    rules: { dayMax: 12, ampMax: 13, dailyRest: 11, weeklyRest: 35, maxConsec: 6, weekRef: 35 },
    balance: 0, balanceDate: null, deadline: dn(2027, 5, 31), cpCredit: 'POSTE', pay: {}, corCarry: {}, profile: { firstName: '', lastName: '', job: '', id: '' },
  };
}

export const shiftOf = (data, code) => data.shifts.find(s => s.code === code) || null;
export const ready = data => data.shifts.length > 0 &&
  (data.rotation.days.some(c => shiftOf(data, c)) || Object.values(data.octime).some(c => shiftOf(data, c)));
/** Formation d'un jour : durée, et si elle entre dans les heures sup du cycle. Sans réponse : 7 h, comptées. */
export const formDay = (data, d) => data.forms?.[d] ?? { minutes: FORM_MINUTES, hs: true };
export const formDays = (data, year) => range(dn(year, 1, 1), dn(year, 12, 31)).filter(d => poste(data, d).code === FORM);
export const planned = (data, d) => data.octime[d] ?? rotAt(data.rotation, d);

/** Un jour : code, poste, supplémentaire ou non. */
export function poste(data, d) {
  const base = planned(data, d);
  const m = data.mine[d];
  let p;
  if (m != null) {
    const sh = shiftOf(data, m);
    p = { date: d, code: m, shift: sh, sup: !!sh && !shiftOf(data, base) && base !== FORM, changed: true };
  } else {
    // Un poste d'Octime sur un repos du roulement est une supplémentaire.
    p = { date: d, code: base, shift: shiftOf(data, base), sup: data.octime[d] != null && !!shiftOf(data, base) && !shiftOf(data, rotAt(data.rotation, d)), changed: false };
  }
  p.workMinutes = p.shift ? minutes(p.shift) : p.code === FORM ? formDay(data, d).minutes : 0;
  p.short = p.code === REPOS ? '' : (p.sup ? '+' : '') + p.code.slice(0, 4);
  p.label = p.sup ? '+' + p.code : p.code === REPOS ? 'Repos' : p.code;
  return p;
}

export function setDay(data, d, code) {
  const mine = { ...data.mine };
  if (code == null || code === planned(data, d)) delete mine[d]; else mine[d] = code;
  return { ...data, mine, last: [] };
}

export const canPose = (data, d, today, limit = data.deadline) => !!shiftOf(data, planned(data, d)) && data.mine[d] == null && d > today && d <= limit;

export function applyIdea(data, idea, today) {
  const ok = idea.days.filter(d => canPose(data, d, today, d)); // une pose d'été dépasse la date limite du solde actuel
  if (!ok.length) return data;
  const mine = { ...data.mine };
  ok.forEach(d => { mine[d] = CP; });
  const extra = [];
  if (idea.ending === 'RECUP' && idea.recupDay != null) { mine[idea.recupDay] = 'RCR'; extra.push(idea.recupDay); }
  if (idea.ending === 'MARK') { mine[ok[ok.length - 1]] = STCP; extra.push(ok[ok.length - 1]); }
  return { ...data, mine, last: [...ok, ...extra] };
}

export function undo(data) {
  const mine = { ...data.mine };
  data.last.forEach(d => delete mine[d]);
  return { ...data, mine, lastDays: data.lastDays.filter(d => !data.last.includes(d)), last: [] };
}

export function toggleLastDay(data, d) {
  const marked = data.lastDays.includes(d) || poste(data, d).code === STCP;
  const next = setDay(data, d, marked ? CP : STCP);
  return { ...next, lastDays: next.lastDays.filter(x => x !== d) };
}

// ---------- Jours fériés ----------
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), hh = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - hh - k) % 7;
  const m = Math.floor((a + 11 * hh + 22 * l) / 451);
  return dn(y, Math.floor((hh + l - 7 * m + 114) / 31), (hh + l - 7 * m + 114) % 31 + 1);
}
const holidayCache = {};
export function holidays(y) {
  if (holidayCache[y]) return holidayCache[y];
  const e = easter(y);
  return holidayCache[y] = {
    [dn(y, 1, 1)]: "Jour de l'an", [e + 1]: 'Lundi de Pâques', [dn(y, 5, 1)]: '1er mai', [dn(y, 5, 8)]: '8 mai', [e + 39]: 'Ascension',
    [e + 50]: 'Lundi de Pentecôte', [dn(y, 7, 14)]: '14 juillet', [dn(y, 8, 15)]: 'Assomption', [dn(y, 11, 1)]: 'Toussaint',
    [dn(y, 11, 11)]: '11 novembre', [dn(y, 12, 25)]: 'Noël',
  };
}
export const isHoliday = d => holidays(ymd(d).y)[d] != null;
export const holidayName = d => holidays(ymd(d).y)[d];

// ---------- Heures ----------
/** Ce qu'une absence change aux heures sup : OUI donne droit, SANS = payée sans majoration, ZERO = non payée. */
export const ABSENCE_NAMES = { MAL: 'Maladie', ATRR: 'Accident du travail', ENF: 'Enfant malade', AAQ: 'Absence non justifiée' };
export const ABSENCE_RULES = [['OUI', 'Donne droit'], ['SANS', 'Payée, sans majoration'], ['ZERO', 'Non payée (0 h)']];
const ABSENCE_DEFAULT = { MAL: 'SANS', MALAD: 'SANS', CM: 'SANS', AT: 'SANS', ATRR: 'SANS', EF: 'SANS', ENF: 'SANS', ABS: 'ZERO', AAQ: 'ZERO', ABI: 'ZERO', ANJ: 'ZERO' };
const absenceKey = code => code.replace(/\*+$/, '').toUpperCase();
export const absenceRule = (data, code) => data.absences?.[absenceKey(code)] ?? ABSENCE_DEFAULT[absenceKey(code)] ?? 'OUI';
/** Les codes à montrer dans les réglages : les quatre courants, puis ceux du planning. */
export const absenceCodes = data => [...new Set([...Object.keys(ABSENCE_NAMES),
  ...[...Object.values(data.octime), ...Object.values(data.mine)].filter(c => ![REPOS, CP, STCP, FORM].includes(c) && !shiftOf(data, c)).map(absenceKey).sort()])];

export function cycleHours(data, start) {
  let planned_ = 0, extra = 0, cpDays = 0, credit = 0, creditNoHs = 0;
  const counts = {};
  const len = rotLen(data.rotation);
  for (let i = 0; i < len; i++) {
    const d = start + i, p = poste(data, d);
    const rot = shiftOf(data, rotAt(data.rotation, d));
    // Formation hors heures sup : le jour compte comme prévu au roulement (rien sur un repos).
    const worked = p.code === FORM && !formDay(data, d).hs ? (rot ? minutes(rot) : 0) : p.workMinutes;
    if (p.sup) extra += worked; else planned_ += worked;
    if (p.shift) counts[p.code] = (counts[p.code] || 0) + 1;
    // Une absence (CP, récupération…) à la place d'un poste du roulement est créditée.
    if (!p.shift && p.code !== REPOS && p.code !== FORM && rot) {
      cpDays++;
      const rule = absenceRule(data, p.code);
      const value = rule === 'ZERO' || data.cpCredit === 'ZERO' ? 0 : data.cpCredit === 'SEPT' ? 420 : minutes(rot);
      credit += value;
      if (rule === 'SANS') creditNoHs += value;
    }
  }
  const due = Math.floor(data.rules.weekRef * 60 * len / 7);
  const total = planned_ + extra + credit, diff = total - due;
  const hsFree = Math.max(0, Math.min(diff, planned_ + extra - due));
  // Heures sup majorées ; le reste du dépassement est payé sans majoration (maladie…).
  const hs = Math.max(0, diff - creditNoHs);
  return { start, end: start + len - 1, planned: planned_, extra, cpDays, credit, due, counts, total, diff, hs, plain: Math.max(0, diff) - hs, hsFree, hsTaxed: hs - hsFree };
}

/** Minutes entre 21 h et 6 h. */
export function nightMinutes(s) {
  let t = 0;
  for (let i = 0, m = s.start; i < amplitude(s); i++, m++) { const hh = Math.floor((m % 1440) / 60); if (hh >= 21 || hh < 6) t++; }
  return t;
}

/**
 * Durée d'un poste mal réglée, d'après les dimanches du bulletin : même poste chaque dimanche, écart de 2 h au plus par poste
 * (au-delà, c'est plutôt un dimanche en trop ou en moins). null si rien à corriger.
 */
export function shiftFix(data, { y, m }) {
  const paid = data.pay[ymKey(y, m)]?.sunday;
  if (!paid) return null;
  const suns = range(1, monthLen(y, m)).map(k => dn(y, m, k)).filter(d => dow(d) === 7);
  if (suns.some(d => { const s = poste(data, d - 1).shift; return s && overnight(s); })) return null;
  const worked = suns.map(d => poste(data, d).shift).filter(Boolean), s = worked[0];
  if (!s || overnight(s) || worked.some(w => w.code !== s.code)) return null;
  const now = minutes(s), real = Math.round(paid * 60 / worked.length), pause = s.pause + now - real;
  if (Math.abs(now - real) * worked.length <= 6 || Math.abs(now - real) > 120 || pause < 0 || pause > 600) return null;
  return { code: s.code, now, real, pause };
}

/** Ce que le bulletin d'un mois devrait montrer, d'après le planning (minutes). */
export function expected(data, { y, m }, upToDay) {
  const last = upToDay ?? monthLen(y, m);
  let sunday = 0, holiday = 0, night = 0, worked = 0;
  for (let k = 1; k <= last; k++) {
    const d = dn(y, m, k), p = poste(data, d), prev = poste(data, d - 1);
    worked += p.workMinutes;
    // Les heures d'un jour : son poste, plus la fin d'une nuit commencée la veille.
    const t = (p.shift ? workOn(p.shift, 0) : 0) + (prev.shift ? workOn(prev.shift, 1) : 0);
    if (dow(d) === 7) sunday += t;
    if (isHoliday(d)) holiday += t;
    if (p.shift) night += nightMinutes(p.shift);
  }
  // Les cycles qui se terminent dans le mois : leurs heures au-delà du dû sont payées ce mois-là.
  const cycles = [];
  const r = data.rotation, endM = dn(y, m, monthLen(y, m));
  for (let s = cycleStart(r, dn(y, m, 1)); s <= endM; s += rotLen(r)) {
    const e = s + rotLen(r) - 1;
    if (e >= dn(y, m, 1) && e <= dn(y, m, last)) cycles.push(cycleHours(data, s));
  }
  return { hs: cycles.reduce((a, c) => a + c.hs, 0), sunday, holiday, night, worked, cycles };
}

/** Contingent annuel d'heures sup : au-delà, chaque heure est payée et donne autant de repos obligatoire (COR). */
export function quota(data, year) {
  // Le cumul annuel du dernier bulletin fait foi ; le planning complète les mois suivants.
  let hs = 0, taken = 0, after = 0;
  for (const [k, p] of Object.entries(data.pay).sort((a, b) => b[0].localeCompare(a[0]))) {
    if (+k.slice(0, 4) !== year) continue;
    const l = (p.lines || []).find(x => plain(x).startsWith('annee'));
    const v = l ? nums(l) : [];
    if (v.length === 6) { hs = Math.round(v[5] * 60); after = +k.slice(5); break; }
  }
  for (let m = after + 1; m <= 12; m++) hs += expected(data, { y: year, m }).hs;
  for (let d = dn(year, 1, 1); d < dn(year + 1, 1, 1); d++) if (poste(data, d).code === 'COR') { const s = shiftOf(data, planned(data, d)); taken += s ? minutes(s) : 0; }
  const cfg = rules(data), earned = Math.floor(Math.max(0, hs - cfg.contingent * 60) * cfg.corRate / 100);
  // Le COR non pris est reporté d'année en année, depuis la première année connue de l'appli.
  const years = [...Object.keys(data.pay).map(k => +k.slice(0, 4)), ...Object.keys(data.octime).map(d => ymd(+d).y), ...Object.keys(data.corCarry || {}).map(Number)];
  const first = years.length ? Math.min(...years) : year;
  // Le COR restant tapé pour le 1er janvier remplace le report calculé.
  const carry = data.corCarry?.[year] ?? (year > first ? Math.max(0, quota(data, year - 1).corLeft) : 0);
  return { year, hs, corEarned: earned, corTaken: taken, carry, corLeft: carry + earned - taken };
}

// ---------- Contrôles ----------
export function checks(data, from, to) {
  const r = data.rules, out = [], slots = [];
  for (let d = from; d <= to; d++) {
    const sh = poste(data, d).shift;
    if (sh) { const base = (d - from) * 1440; slots.push({ date: d, start: base + sh.start, end: base + sh.start + amplitude(sh), minutes: minutes(sh), amp: amplitude(sh) }); }
  }
  for (const s of slots) {
    if (s.minutes > r.dayMax * 60) out.push({ date: s.date, level: 'ERREUR', rule: 'Durée quotidienne', message: `${h(s.minutes)} de travail (max ${num(r.dayMax)} h)` });
    if (s.amp > r.ampMax * 60) out.push({ date: s.date, level: 'ATTENTION', rule: 'Amplitude', message: `Amplitude de ${h(s.amp)} (max ${num(r.ampMax)} h)` });
  }
  for (let i = 1; i < slots.length; i++) {
    const gap = slots[i].start - slots[i - 1].end;
    if (gap < 0) out.push({ date: slots[i].date, level: 'ERREUR', rule: 'Chevauchement', message: 'Ce poste commence avant la fin du précédent' });
    else if (gap < r.dailyRest * 60) out.push({ date: slots[i].date, level: 'ERREUR', rule: 'Repos quotidien', message: `${h(gap)} de repos seulement (min ${num(r.dailyRest)} h)` });
  }
  for (let ws = weekStart(data.rotation, from); ws <= to; ws += 7) {
    const we = ws + 7, inWeek = slots.filter(s => s.date >= ws && s.date < we);
    const wStart = (ws - from) * 1440, wEnd = wStart + 7 * 1440;
    const before = slots.filter(s => s.date < ws).pop();
    let prev = before && wStart - before.end < 2880 ? before.end : wStart, best = 0;
    for (const s of inWeek) { best = Math.max(best, s.start - prev); prev = Math.max(prev, s.end); }
    best = Math.max(best, wEnd - prev);
    if (ws >= from && we <= to + 1 && best < r.weeklyRest * 60)
      out.push({ date: ws, level: 'ERREUR', rule: 'Repos hebdomadaire', message: `Semaine du ${fmt(ws)} : plus long repos ${h(best)} (min ${num(r.weeklyRest)} h)` });
  }
  let run = 0, prevDay = null;
  for (const s of slots) {
    run = prevDay != null && s.date === prevDay + 1 ? run + 1 : 1;
    prevDay = s.date;
    if (run === r.maxConsec + 1) out.push({ date: s.date, level: 'ERREUR', rule: 'Jours consécutifs', message: `${run}e jour de travail d'affilée (max ${r.maxConsec})` });
  }
  return out.sort((a, b) => a.date - b.date);
}

// ---------- Congés ----------
/** Règles de congés et d'heures sup réglables (par défaut : celles de la clinique). workDays 6 = ouvrables, 5 = ouvrés. */
export const LEAVE_DEFAULT = { principalDays: 12, summerFrom: [6, 1], summerTo: [10, 31], minOther: 6, maxRecup: 2, maxLastDay: 1, workDays: 6, contingent: 220, corRate: 100 };
export const LEAVE_LEGAL = { principalDays: 12, summerFrom: [5, 1], summerTo: [10, 31], minOther: 1, maxRecup: 99, maxLastDay: 99, workDays: 6, contingent: 220, corRate: 100 };
export const rules = data => ({ ...LEAVE_DEFAULT, ...(data.leave || {}) });
export const RECUP_CODES = ['RCR', 'RHAB'];
const weekday = (d, cfg) => cfg.workDays === 5 ? dow(d) <= 5 : dow(d) !== 7;
export const ouvrable = (d, cfg = LEAVE_DEFAULT) => weekday(d, cfg) && !isHoliday(d);
/** Durée d'un congé pour les minimums de pose : comme le décompte, mais fériés compris. */
const leaveSpan = (a, b, cfg) => { let c = 0; for (let d = a; d <= b; d++) if (weekday(d, cfg)) c++; return c; };
export const leaveYear = d => { const { y, m } = ymd(d); return m >= 6 ? y : y - 1; };
export const inSummer = (d, cfg = LEAVE_DEFAULT) => { const { m, d: dd } = ymd(d); const v = m * 100 + dd; return v >= cfg.summerFrom[0] * 100 + cfg.summerFrom[1] && v <= cfg.summerTo[0] * 100 + cfg.summerTo[1]; };
export const ouvrables = (a, b, cfg = LEAVE_DEFAULT) => { let c = 0; for (let d = a; d <= b; d++) if (ouvrable(d, cfg)) c++; return c; };
const isCp = c => c === CP || c === STCP;
const code = (data, d) => poste(data, d).code;
const marked = (data, d) => data.lastDays.includes(d) || code(data, d) === STCP;
/** STCP mis par le service sur le repos qui suit le dernier CP : il arrête le décompte et ne coûte rien. */
const freeMark = (data, d) => code(data, d) === STCP && data.mine[d] !== STCP && rotAt(data.rotation, d) === REPOS;

function endOf(data, lastCp) {
  if (marked(data, lastCp)) return [lastCp, 'MARK'];
  if (RECUP_CODES.includes(code(data, lastCp + 1))) return [lastCp, 'RECUP'];
  let e = lastCp;
  while (code(data, e + 1) === REPOS) e++;
  return [e, 'NORMAL'];
}

/** Les congés (CP de l'appli ou d'Octime) entre deux dates. */
export function leaveBlocks(data, from, to) {
  const out = [];
  let d = from;
  while (d <= to) {
    if (!isCp(code(data, d))) { d++; continue; }
    const start = d;
    let lastCp = d, mine = isCp(data.mine[d]), x = d + 1;
    while (!marked(data, lastCp) && (isCp(code(data, x)) || code(data, x) === REPOS)) {
      if (isCp(code(data, x))) { lastCp = x; if (isCp(data.mine[x])) mine = true; }
      x++;
    }
    const [end, ending] = endOf(data, lastCp);
    const cfg = rules(data), lastCounted = freeMark(data, end) ? end - 1 : end;
    const counted = ouvrables(start, lastCounted, cfg), span = leaveSpan(start, lastCounted, cfg);
    out.push({ start, lastCp, end, counted, span, mine, ending, principal: span >= cfg.principalDays && inSummer(start, cfg) && inSummer(end, cfg) && leaveYear(start) === leaveYear(end) });
    d = end + 1;
  }
  return out;
}

/** Premier jour dont les CP sont encore à retirer du solde : ceux d'avant la date du solde y sont déjà. */
export const cpFrom = (data, today) => data.balanceDate ? data.balanceDate + 1 : today - 400;
export const cpUsed = (data, today) => leaveBlocks(data, cpFrom(data, today), data.deadline).filter(b => b.mine && b.start <= data.deadline).reduce((a, b) => a + b.counted, 0);
/** Solde lu dans le planning : les CP posés dans l'appli que le planning importé contient déjà y sont retirés, on ne les compte plus. */
export function withPlanningBalance(data, value, day) {
  const known = Object.keys(data.mine).map(Number).filter(d => isCp(data.mine[d]) && isCp(data.octime[d])), mine = { ...data.mine };
  known.forEach(d => delete mine[d]);
  return { ...data, balance: value, balanceDate: day, mine, last: data.last.filter(d => !known.includes(d)), lastDays: [...new Set([...data.lastDays, ...known.filter(d => data.mine[d] === STCP)])] };
}
export const cpLeft = (data, today) => Math.max(0, data.balance - cpUsed(data, today));
export function marksUsed(data, year) { let c = 0; for (let d = dn(year, 6, 1); d < dn(year + 1, 6, 1); d++) if (marked(data, d) && !(freeMark(data, d) && marked(data, d - 1))) c++; return c; }
export const recupsUsed = (data, year) => leaveBlocks(data, dn(year, 6, 1), dn(year + 1, 5, 31)).filter(b => b.ending === 'RECUP').length;

export function leaveWarnings(data, today) {
  const out = [];
  const blocks = leaveBlocks(data, today - 31, data.deadline + 400).filter(b => b.mine && b.end >= today);
  const all = leaveBlocks(data, cpFrom(data, today), data.deadline).filter(b => b.mine);
  // Moins de 6 jours restants avant cette pose : la règle des 6 jours ne s'applique pas.
  const leftBefore = b => data.balance - all.filter(x => x.start < b.start).reduce((a, x) => a + x.counted, 0);
  const cfg = rules(data);
  for (const b of blocks) if (!b.principal && b.span < cfg.minOther && leftBefore(b) >= cfg.minOther)
    out.push(`Pose du ${fmt(b.start)} au ${fmt(b.end)} : ${b.span} jour(s) fériés compris, il en faut au moins ${cfg.minOther} d'affilée.`);
  for (const y of new Set(blocks.map(b => leaveYear(b.start)))) {
    if (marksUsed(data, y) > cfg.maxLastDay) out.push(`Année de congés ${y}-${y + 1} : le dernier jour ne peut être signalé que ${cfg.maxLastDay} fois.`);
    if (recupsUsed(data, y) > cfg.maxRecup) out.push(`Année de congés ${y}-${y + 1} : pas plus de ${cfg.maxRecup} récup ou habillage après un congé.`);
  }
  return out;
}

/** Les meilleures poses pour chaque budget de jours décomptés. */
export function ideas(data, today, p = { from: today + 1, to: data.deadline, endBy: Infinity, least: rules(data).minOther, most: Math.floor(cpLeft(data, today)) }) {
  const { from, to, endBy, most } = p;
  if (most < 1) return [];
  const cfg = rules(data), least = Math.min(p.least, most);
  const memo = {};
  const P = d => memo[d] ?? (memo[d] = poste(data, d));
  const off = d => { const p = P(d); return !p.shift && p.code !== FORM; };
  const can = d => canPose(data, d, today, to);
  const cands = [];
  for (let s = from; s <= to; s++) {
    if (!can(s)) continue;
    for (let e = s; e <= to && e - s < 40; e++) {
      if (!can(e) && P(e).code !== REPOS) break;
      if (!can(e)) continue;
      let trail = e; while (P(trail + 1).code === REPOS) trail++;
      let a = s; while (a - 1 > today && off(a - 1)) a--;
      let b = trail; while (b - trail < 40 && off(b + 1)) b++;
      const days = range(s, e).filter(can);
      const year = leaveYear(s), normal = ouvrables(s, trail, cfg), short = ouvrables(s, e, cfg);
      let idea;
      if (short < normal && trail !== e && recupsUsed(data, year) < cfg.maxRecup) idea = { from: a, to: b, days, counted: short, ending: 'RECUP', recupDay: e + 1 };
      else if (short < normal && marksUsed(data, year) < cfg.maxLastDay) idea = { from: a, to: b, days, counted: short, ending: 'MARK', recupDay: null };
      else idea = { from: a, to: b, days, counted: normal, ending: 'NORMAL', recupDay: null };
      const last = idea.ending === 'NORMAL' ? trail : e;
      idea.rest = range(s, last).filter(d => ouvrable(d, cfg) && !can(d));
      if (last <= endBy && leaveSpan(s, last, cfg) >= least && idea.counted <= most) cands.push(idea);
    }
  }
  const out = [];
  const budgets = [6, 8, 10, 12, 15, 18, 24, 30].filter(k => k <= most);
  for (const k of budgets.length ? budgets : [most]) {
    const pick = cands.filter(i => i.counted <= k)
      .sort((x, y) => (y.to - y.from) - (x.to - x.from) || x.counted - y.counted || x.from - y.from)[0];
    if (pick && !out.some(o => o.days.join() === pick.days.join())) out.push(pick);
  }
  return out;
}
/** Le congé d'été à venir : la période, les jours disponibles et le minimum à poser. */
export function summer(data, today) {
  const cfg = rules(data); let { y } = ymd(today);
  if (today >= dn(y, ...cfg.summerTo)) y++;
  const june = dn(y, 6, 1), to = dn(y, ...cfg.summerTo), full = cfg.workDays === 5 ? 25 : 30;
  const blocks = leaveBlocks(data, june, dn(y + 1, 5, 31)), done = blocks.some(b => b.principal), future = today < june;
  // shortcut: avant le 1er juin, on suppose une année complète de droits ; à saisir si des collègues arrivés en cours d'année l'utilisent.
  const left = future ? Math.max(0, full - blocks.reduce((a, b) => a + b.counted, 0)) : cpLeft(data, today);
  // Pas plus de 4 semaines d'affilée (Code du travail).
  return { from: Math.max(june, dn(y, ...cfg.summerFrom), today + 1), to, endBy: to, least: done ? cfg.minOther : cfg.principalDays, most: Math.min(Math.floor(left), full * 4 / 5), left, done, future, year: y };
}
/** Contrôle fait avant chaque suggestion : tous les jours, d'aujourd'hui à la fin de l'été. ok = rien à corriger. */
export function yearCheck(data, today) {
  const from = today + 1, to = summer(data, today).to, days = range(from, to), out = [];
  const add = (ok, text) => out.push({ ok, text }), list = a => a.slice(0, 5).map(fmt).join(', ') + (a.length > 5 ? '…' : '');
  const missing = days.filter(d => data.octime[d] == null), months = [...new Set(missing.map(d => monthYear(ymOf(d))))];
  add(!missing.length, missing.length ? `Planning incomplet : ${missing.length} jours manquent (${months[0]}${months.length > 1 ? ` à ${months[months.length - 1]}` : ''}). Pour ces jours, l'appli suit ton roulement : importe le planning de l'année.`
    : `Planning importé complet : ${days.length} jours lus.`);
  const work = c => !!shiftOf(data, c);
  const unknown = days.filter(d => { const c = planned(data, d); return c !== REPOS && !work(c) && !looksLikeAbsence(c); });
  if (unknown.length) add(false, `Codes inconnus, comptés comme absences : ${[...new Set(unknown.map(d => planned(data, d)))].join(', ')} (${list(unknown)}).`);
  const moved = days.filter(d => data.octime[d] != null && work(data.octime[d]) !== work(rotAt(data.rotation, d)) && !looksLikeAbsence(data.octime[d]));
  if (moved.length) add(true, `${moved.length} jours changés par rapport à ton roulement (${list(moved)}) : c'est ton planning qui compte.`);
  const clash = days.filter(d => isCp(data.mine[d]) && !work(planned(data, d)) && !isCp(planned(data, d)));
  if (clash.length) add(false, `CP posé dans l'appli sur un jour non travaillé : ${list(clash)}. Vérifie ces congés.`);
  const cp = days.filter(d => isCp(code(data, d)));
  add(true, cp.length ? `${cp.length} jours déjà en CP : ils ne sont pas proposés à nouveau.` : 'Aucun CP déjà posé sur la période.');
  if (!data.balance) add(false, 'Solde de CP non saisi.');
  else if (data.balanceDate == null || today - data.balanceDate > 31) add(false, `Solde de CP ${data.balanceDate == null ? 'sans date' : `saisi le ${longDate(data.balanceDate)}`} : retape le solde de ton planning.`);
  return { from, to, checks: out };
}
export const ideaLength = i => i.to - i.from + 1;

// ---------- Imports PDF ----------
/** Regroupe les morceaux de texte d'une page en lignes, triées de haut en bas puis de gauche à droite. */
export function toLines(items) {
  // items : {str, x, y, w, size}, y croissant vers le bas.
  const rows = [];
  for (const it of items.filter(i => i.str.trim()).sort((a, b) => a.y - b.y || a.x - b.x)) {
    const row = rows.find(r => Math.abs(r.y - it.y) <= 2.5);
    if (row) row.items.push(it); else rows.push({ y: it.y, items: [it] });
  }
  return rows.sort((a, b) => a.y - b.y).map(r => {
    const its = r.items.sort((a, b) => a.x - b.x);
    let line = '', end = null;
    for (const it of its) {
      if (end != null && it.x - end > Math.max(1, 0.25 * it.size)) line += ' ';
      line += it.str;
      end = it.x + it.w;
    }
    return line.replace(/\s+/g, ' ').trim();
  }).filter(Boolean);
}

export function parseOctime(lines) {
  const yl = lines.map(l => /Ann.e\s*:?\s*(\d{4})/.exec(l)).find(Boolean);
  if (!yl) return parseList(lines);
  const year = +yl[1];
  const cellRx = /(?<![\p{L}\d*])([LMJVSD]) (\d{1,2})((?: (?![LMJVSD] \d{1,2}(?: |$))\S+)*)/gu;
  const days = {};
  for (const line of lines) {
    const cells = [...line.matchAll(cellRx)];
    if (cells.length < 7) continue;
    const day = +cells[0][2];
    if (cells.some(c => +c[2] !== day)) continue;
    const months = range(1, 12).filter(m => day <= monthLen(year, m));
    if (cells.length !== months.length) continue;
    cells.forEach((c, i) => {
      const d = dn(year, months[i], day);
      if ('LMMJVSD'[dow(d) - 1] !== c[1]) return;
      const codes = c[3].trim().split(' ').filter(Boolean);
      days[d] = codes[0] || REPOS;
    });
  }
  if (Object.keys(days).length < 28) return parseList(lines);
  return withCodes({ year, days, times: {} });
}
const withCodes = r => ({ ...r, codes: [...new Set(Object.values(r.days).filter(c => c !== REPOS))].sort() });

const MONTHS_SHORT = ['janv', 'fevr', 'mars', 'avr', 'mai', 'juin', 'juil', 'aout', 'sept', 'oct', 'nov', 'dec'];
const DAY_WORDS = new Set(['L', 'M', 'J', 'V', 'S', 'D', 'LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM', 'AM', 'PM']);
/** Autres logiciels : une ligne par jour avec sa date, puis un code ou des horaires (07:00-19:30). */
export function parseList(lines) {
  const days = {}, times = {};
  for (const line of lines) {
    const low = plain(line);
    const nd = [...line.matchAll(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})\b/g)];
    const wd = [...low.matchAll(/\b(\d{1,2})(?:er)?\s+(janv|fevr|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec)[a-z]*\.?\s+(\d{4})\b/g)];
    let date = null, after = '';
    const ok = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= monthLen(y, m) ? dn(y, m, d) : null;
    if (nd.length === 1) { let y = +nd[0][3]; if (y < 100) y += 2000; date = ok(y, +nd[0][2], +nd[0][1]); after = line.slice(nd[0].index + nd[0][0].length); }
    else if (!nd.length && wd.length === 1) { date = ok(+wd[0][3], MONTHS_SHORT.indexOf(wd[0][2]) + 1, +wd[0][1]); after = line.slice(Math.min(line.length, wd[0].index + wd[0][0].length)); }
    if (date == null) continue;
    const h = /(\d{1,2})\s*[:hH]\s*(\d{2})\s*(?:-|–|à|a|>)\s*(\d{1,2})\s*[:hH]\s*(\d{2})/.exec(after);
    let c;
    if (h) {
      const s = +h[1] * 60 + +h[2], e = +h[3] * 60 + +h[4];
      if (s >= 1440 || e > 1440) continue;
      c = `${hm(s).replace(':', 'h')}-${hm(e % 1440).replace(':', 'h')}`;
      times[c] = [s, e % 1440];
    } else if (/\b(repos|rh|rc|libre|off|non travaill)/.test(plain(after))) c = REPOS;
    else c = [...after.matchAll(/(?<![\p{L}\d])([A-Z][A-Z0-9]{0,5}\*?)(?![\p{L}\d])/gu)].map(m => m[1]).find(t => !DAY_WORDS.has(t)) || REPOS;
    days[date] = c;
  }
  const vals = Object.values(days);
  if (vals.length < 7 || vals.every(v => v === REPOS)) return null;
  const years = {};
  Object.keys(days).forEach(d => { const y = ymd(+d).y; years[y] = (years[y] || 0) + 1; });
  return withCodes({ year: +Object.entries(years).sort((a, b) => b[1] - a[1])[0][0], days, times });
}

const decimal = /-?\d+,\d+/g;
export const nums = s => (s.match(decimal) || []).map(v => parseFloat(v.replace(',', '.')));

export function parsePay(lines) {
  const p = lines.map(plain);
  let month = null;
  for (const l of p) { const m = /periode du \d{2}\/(\d{2})\/(\d{2,4})/.exec(l); if (m) { let y = +m[2]; if (y < 100) y += 2000; month = { y, m: +m[1] }; break; } }
  if (!month) month = otherMonth(p);
  const first = pred => { const v = p.filter(pred).map(l => nums(l)[0]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const sunday = first(l => l.includes('dimanche') && !l.includes('cumul'));
  const holiday = first(l => l.includes('ferie') && l.includes('travaill'));
  const night = first(l => l.includes('nuit'));
  // Heures sup : la ligne « Période » du cadre des cumuls (dernière colonne), sinon les lignes d'heures sup.
  const ci = p.findIndex(l => l.startsWith('cumuls') && l.includes('suppl'));
  const cl = ci >= 0 ? p.slice(ci + 1, ci + 4).find(l => l.startsWith('periode')) : null;
  const cumul = cl ? nums(cl).pop() ?? null : null;
  const hsLines = first(l => (/\b(heures?|hres?|h\.?)\s*(supp|compl)/.test(l) || l.includes('majoration hs')) && !l.includes('exoner') && !l.includes('cumul') && !l.startsWith('periode'));
  const hs = cumul ?? hsLines;
  const cpl = p.find(l => l.startsWith('conges ') && nums(l).length >= 3);
  const cp = cpl ? nums(cpl) : null;
  // Sage : les rubriques suivent l'en-tête « Désignation » ; ailleurs, on part de la première ligne de salaire.
  let start = p.findIndex(l => /^(designation|libelle|rubrique)/.test(l));
  if (start < 0) start = Math.max(-1, p.findIndex(l => /^salaire (de base|mensuel)/.test(l) || (l.startsWith('salaire') && /\d+,\d+/.test(l))) - 1);
  const skip = ['matricule', 'sec.soc', 'num compte', 'banque', 'siret', 'periode du', 'paiement le', 'anciennete', 'coef', 'classification', 'emploi', 'departement', 'categorie', 'date entree', 'cumuls', 'pour la definition'];
  // La colonne des absences (une date par ligne, à droite) se mêle aux rubriques : on l'enlève en fin de ligne.
  const rubrics = lines.slice(start + 1).map((raw, k) => {
    const i = start + 1 + k;
    const l = raw.replace(/\s+\d{2}\/\d{2}\/\d{2}(\s+[A-Za-z]+)?\s*$/, '').trim();
    const ok = /-?\d+,\d+/.test(l) && /^[\p{L}*]/u.test(l) && !skip.some(s => p[i].includes(s)) && !/\d{2}\/\d{2}\/\d{2}/.test(l);
    return ok ? l : null;
  }).filter(Boolean);
  return { month, hs, sunday, holiday, night, cpTaken: cp?.[0] ?? null, cpLeft: cp?.[1] ?? null, cpEarned: cp?.[2] ?? null, lines: rubrics,
    found: [month, hs, sunday, holiday, night, cp?.[1]].some(v => v != null) };
}

const MONTH_WORDS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
/** Autres logiciels de paie : « Période : 11/2026 », « Paie de novembre 2026 », « du 01/11/2026 au 30/11/2026 »… */
function otherMonth(p) {
  for (const l of p.filter(l => /periode|mois|paie|bulletin|salaire du/.test(l))) {
    let m = /du \d{1,2}\/(\d{1,2})\/(\d{2,4})/.exec(l);
    if (m) { let y = +m[2]; if (y < 100) y += 2000; return { y, m: +m[1] }; }
    m = /\b(\d{1,2})\/(\d{4})\b/.exec(l);
    if (m && +m[1] >= 1 && +m[1] <= 12) return { y: +m[2], m: +m[1] };
    m = new RegExp(`\\b(${MONTH_WORDS.join('|')})\\s+(\\d{4})\\b`).exec(l);
    if (m) return { y: +m[2], m: MONTH_WORDS.indexOf(m[1]) + 1 };
  }
  return null;
}

export function normalizeCode(data, c) {
  if (c === REPOS || shiftOf(data, c)) return c;
  const s = data.shifts.find(s => s.code.replace(/\*+$/, '').toUpperCase() === c.replace(/\*+$/, '').toUpperCase());
  return s ? s.code : c;
}

export function planningDiff(data, r) {
  return Object.keys(r.days).map(Number).sort((a, b) => a - b).map(d => {
    const c = normalizeCode(data, r.days[d]), rot = rotAt(data.rotation, d);
    return c !== rot ? { date: d, rotation: rot, octime: c } : null;
  }).filter(Boolean);
}

export function importPlanning(data, r) {
  // Les jours lus remplacent ceux déjà importés sur la même période (toute l'année pour un planning annuel).
  const keys = Object.keys(r.days).map(Number), from = Math.min(...keys), to = Math.max(...keys), octime = {};
  for (const [d, c] of Object.entries(data.octime)) if (+d < from || +d > to) octime[d] = c;
  for (const [d, c] of Object.entries(r.days)) octime[d] = normalizeCode(data, c);
  return { ...data, setup: true, octime };
}

export function importPay(data, r) {
  if (!r.month) return data;
  const k = ymKey(r.month.y, r.month.m), old = data.pay[k] || {};
  return { ...data, pay: { ...data.pay, [k]: { hs: r.hs ?? old.hs ?? null, sunday: r.sunday ?? old.sunday ?? null, holiday: r.holiday ?? old.holiday ?? null,
    night: r.night ?? old.night ?? null, lines: r.lines.length ? r.lines : (old.lines || []) } } };
}

/** Retrouve le roulement (1 à 12 semaines) à partir d'un planning importé. */
export function detectRotation(r, data) {
  const start = data.rotation.start;
  const usable = Object.entries(r.days).map(([d, c]) => [+d, normalizeCode(data, c)]).filter(([, c]) => c === REPOS || shiftOf(data, c));
  if (usable.length < 56) return null;
  let best = null;
  for (let w = 1; w <= 12; w++) {
    const len = w * 7, votes = Array.from({ length: len }, () => ({}));
    for (const [d, c] of usable) { const v = votes[mod(d - start, len)]; v[c] = (v[c] || 0) + 1; }
    const pattern = votes.map(v => Object.entries(v).sort((a, b) => b[1] - a[1])[0]?.[0] ?? REPOS);
    const hits = usable.filter(([d, c]) => pattern[mod(d - start, len)] === c).length;
    const score = hits / usable.length;
    const counts = {};
    pattern.filter(c => c !== REPOS).forEach(c => { counts[c] = (counts[c] || 0) + 1; });
    if (!best || score > best.score + 0.02) best = { rotation: { start, weeks: w, days: pattern }, score, counts };
  }
  return best;
}

// ---------- Bulletin ----------
const ENTRIES = [
  [['salaire mensuel'], 'Salaire de base', "Ton salaire mensuel pour l'horaire du contrat (151,67 h par mois pour un temps plein, soit 35 h par semaine), selon ton coefficient dans la grille de la convention collective. Il est le même chaque mois, quel que soit ton planning : c'est le lissage."],
  [['smic'], 'Complément au SMIC', 'Somme ajoutée pour que ta rémunération atteigne au moins le SMIC quand le salaire de la grille est en dessous.'],
  [['segur'], 'Revalorisation Ségur', 'Augmentations décidées lors du « Ségur de la santé » (2020-2021) pour les personnels des établissements de santé. Elles sont versées chaque mois sous forme d\'une somme fixe, en plus du salaire de base.'],
  [['total remuneration base'], 'Total de la rémunération de base', 'Salaire de base plus les compléments fixes (SMIC, Ségur…), avant les éléments variables du mois (dimanches, fériés, absences, heures sup).'],
  [['ferie', 'non recup'], 'Jour férié non récupéré', "Tu as travaillé un jour férié et ce jour ne t'est pas rendu en repos : les heures sont payées en plus. Calcul : nombre d'heures × taux horaire."],
  [['dimanche'], 'Indemnité dimanche', "Majoration pour les heures travaillées un dimanche. Calcul : nombre d'heures × base × taux de majoration."],
  [['ferie'], 'Indemnité jour férié travaillé', "Majoration pour les heures travaillées un jour férié. Calcul : nombre d'heures × base × taux de majoration."],
  [['nuit'], 'Heures de nuit', 'Majoration ou indemnité pour les heures travaillées la nuit (en général entre 21 h et 6 h).'],
  [['abs', 'conges'], 'Absence pour congés payés', "Pendant tes CP, le salaire des jours d'absence est d'abord retiré (cette ligne en retenue), puis remplacé par l'indemnité de congés payés. N-1 et N-2 indiquent la période où ces congés ont été acquis."],
  [['indemnite cp'], 'Indemnité de congés payés', "Ce qui te paie tes jours de CP. L'employeur retient le plus avantageux pour toi : le maintien de ton salaire, ou 1/10e de ce que tu as gagné pendant la période d'acquisition."],
  [['heures sup'], 'Heures supplémentaires', 'Heures au-delà de la durée prévue. Dans un cycle, elles se comptent à la fin du cycle et sont payées le mois où il se termine, avec une majoration ou récupérées en repos.'],
  [['total brut'], 'Total brut', "Tout ce qui t'est dû avant les cotisations : base, compléments, majorations, congés, moins les absences."],
  [['accidents'], 'Accidents du travail', "Cotisation accidents du travail et maladies professionnelles, payée par l'employeur seulement."],
  [['maladie'], 'Sécurité sociale maladie', "Cotisation pour l'assurance maladie, maternité, invalidité et décès, payée par l'employeur seulement."],
  [['complementaire sante'], 'Complémentaire santé', "Ta part et celle de l'employeur pour la complémentaire santé obligatoire."],
  [['reintegration'], 'Réintégration fiscale de la mutuelle', "La part de la mutuelle payée par l'employeur compte comme un revenu pour l'impôt : ajoutée au net imposable, mais pas versée."],
  [['mutuelle'], 'Mutuelle', "Part de la mutuelle payée par l'employeur, ajoutée à ton net imposable."],
  [['deplafonnee'], 'Retraite de base déplafonnée', "Cotisation à la retraite de la Sécurité sociale sur tout ton salaire. Ta part et celle de l'employeur."],
  [['plafonnee'], 'Retraite de base plafonnée', "Cotisation à la retraite de la Sécurité sociale, jusqu'au plafond de la Sécurité sociale."],
  [['tranche 1'], 'Retraite complémentaire', "Cotisation Agirc-Arrco jusqu'au plafond de la Sécurité sociale. Elle te donne des points de retraite."],
  [['famille'], 'Allocations familiales', "Cotisation pour les allocations familiales, payée par l'employeur seulement."],
  [['chomage'], 'Assurance chômage', "Cotisation pour l'assurance chômage, payée par l'employeur seulement."],
  [['autres contributions'], 'Autres contributions', "Autres cotisations payées par l'employeur : formation, logement, transport, dialogue social…"],
  [['csg deductible'], 'CSG déductible', "Contribution sociale généralisée sur presque tout ton brut (98,25 %). Cette partie (6,8 %) n'est pas soumise à l'impôt sur le revenu."],
  [['csg/crds'], 'CSG et CRDS non déductibles', "Contribution sociale et remboursement de la dette sociale (2,9 % en tout), soumises à l'impôt sur le revenu."],
  [['exoneration'], 'Allègements de cotisations', "Réductions de cotisations accordées à l'employeur sur les salaires modestes. Elles ne changent pas ton net."],
  [['total des cotisations'], 'Total des cotisations', "La somme de tes cotisations et de celles de l'employeur."],
  [['net social'], 'Montant net social', 'Ton revenu après cotisations, tel que le voient la CAF et les aides sociales. C\'est ce montant qu\'il faut déclarer pour ces aides.'],
  [['transport'], 'Remboursement transport', "Remboursement de tes frais de transport. Il n'est pas soumis aux cotisations."],
  [['net imposable'], 'Net imposable', "Le montant retenu pour ton impôt sur le revenu, mois par mois et en cumul sur l'année."],
  [['compl/suppl'], 'Heures supplémentaires exonérées', "Les heures sup sont exonérées d'impôt sur le revenu jusqu'à un plafond annuel."],
  [['preleve a la source'], 'Prélèvement à la source', "L'impôt sur le revenu retenu ce mois-ci, selon le taux transmis par les impôts."],
  [['net a payer'], 'Net à payer', 'Ce qui est versé sur ton compte, après cotisations et impôt.'],
  [["total verse par l'employeur"], "Total versé par l'employeur", "Ce que ton salaire coûte à l'employeur : ton brut plus ses cotisations."],
  [['conges '], 'Compteur de congés', 'Pris : jours de CP pris. Restant : jours encore à prendre. Acquis : jours gagnés sur la période en cours.'],
  [['periode'], 'Cumuls du mois', 'Brut, cotisations, heures travaillées et heures sup du mois.'],
  [['annee'], "Cumuls de l'année", 'Brut, cotisations, heures travaillées et heures sup cumulés depuis janvier.'],
];
export function explain(line) {
  const p = plain(line);
  const e = ENTRIES.find(([keys]) => keys.every(k => p.includes(k)));
  return e ? { title: e[1], text: e[2] } : null;
}
const fr2 = x => x.toFixed(2).replace('.', ',');
export function checkLine(line) {
  const v = nums(line);
  if (v.length < 3) return null;
  for (let i = 0; i < v.length - 2; i++) {
    const a = v[i], b = v[i + 1];
    for (let k = i + 2; k < v.length; k++) {
      const c = v[k];
      if (k === i + 2 && Math.abs(a * b - c) < 0.02 && c !== 0) return `${fr2(a)} × ${fr2(b)} = ${fr2(c)} ✓`;
      if (k === i + 2 && Math.abs(a * b / 100 - c) < 0.02 && c !== 0) return `${fr2(a)} × ${fr2(b)} % = ${fr2(c)} ✓`;
      if (k === i + 3) { const t = v[i + 2]; if (Math.abs(a * b * t / 100 - c) < 0.02 && c !== 0) return `${fr2(a)} × ${fr2(b)} × ${fr2(t)} % = ${fr2(c)} ✓`; }
    }
  }
  return null;
}
export const label = line => line.split(/\s-?\d+,\d/)[0].trim().replace(/^\*+|\*+$/g, '').trim();

export function values(lines, index) {
  const low = l => l.toLowerCase();
  const brut = lines.findIndex(l => low(l).includes('total brut'));
  const cot = lines.findIndex(l => low(l).includes('total des cotisations'));
  const part = brut < 0 || index < brut ? 'GAIN' : index === brut ? 'NET' : cot < 0 || index <= cot ? 'COTISATION' : 'NET';
  const v = lines[index].match(decimal) || [];
  const NAMES = {
    GAIN: { 1: ['Montant'], 2: ['Nombre', 'Montant'], 3: ['Nombre', 'Taux', 'Montant'], 4: ['Nombre', 'Taux', 'Majoration %', 'Montant'] },
    COTISATION: { 2: ['Ta part', 'Part employeur'], 3: ['Base', 'Ta part', 'Part employeur'], 4: ['Base', 'Taux (ta part) %', 'Ta part', 'Part employeur'] },
    NET: { 1: ['Montant'], 2: ['Montant', 'Cumul annuel'] },
  };
  const head = low(lines[index]).trimStart();
  let special = null;
  if (head.includes('impot sur le revenu') && v.length === 4) special = ['Base', 'Taux %', 'Montant', 'Cumul annuel'];
  else if (/^(periode|période|annee|année)/.test(head) && v.length === 6) special = ['Salaire brut', 'Charges salariales', 'Charges patronales', 'Avantages en nature', 'Heures travaillées', 'Heures sup'];
  else if (/^cong[ée]s/.test(head)) special = ['Pris (jours)', 'Restant (jours)', 'Acquis (jours)'].slice(0, v.length);
  if (special && special.length === v.length) {
    const named = special.map((n, i) => [n, v[i]]);
    return { part, named, main: head.startsWith('cong') ? null : (named.find(([n]) => n === 'Montant' || n === 'Salaire brut') || [])[1] ?? null };
  }
  const names = NAMES[part][v.length];
  const named = names ? names.map((n, i) => [n, v[i]]) : v.map((x, i) => [`Valeur ${i + 1}`, x]);
  let main;
  if (part === 'COTISATION') { const t = named.find(([n]) => n === 'Ta part'); main = t ? (/^-?[0,]+$/.test(t[1]) ? '0,00' : '−' + t[1]) : null; }
  else main = (named.find(([n]) => n === 'Montant') || [])[1] ?? v[v.length - 1] ?? null;
  return { part, named, main };
}

// ---------- Synthèse salaire ----------
const perHour = l => { const v = nums(l); return v.length >= 2 && v[0] > 0 ? v[v.length - 1] / v[0] : null; };
export function rates(data) {
  const slips = Object.entries(data.pay).sort((a, b) => b[0].localeCompare(a[0])).filter(([, s]) => s.lines?.length);
  const latest = slips.find(([, s]) => s.lines.some(l => plain(l).includes('total brut')) && s.lines.some(l => plain(l).includes('net a payer')));
  if (!latest) return null;
  const find = (...keys) => { const l = latest[1].lines.find(l => keys.every(k => plain(l).includes(k))); return l ? nums(l).pop() ?? null : null; };
  const base = find('remuneration base') ?? find('salaire mensuel');
  const gross = find('total brut'), net = find('net a payer');
  if (base == null || gross == null || net == null) return null;
  const rate = pred => { for (const [, s] of slips) { const v = s.lines.filter(l => pred(plain(l))).map(perHour).filter(x => x != null); if (v.length) return v.reduce((a, b) => a + b, 0); } return 0; };
  const monthly = data.rules.weekRef * 52 / 12;
  if (base <= 0 || gross <= 0 || monthly <= 0) return null;
  const [y, m] = latest[0].split('-').map(Number);
  return { base, hourly: base / monthly, sunday: rate(l => l.includes('dimanche') && !l.includes('cumul')),
    holiday: rate(l => (l.includes('ferie') && l.includes('travaill')) || l.includes('ferie non recup')),
    night: rate(l => l.includes('nuit') && !l.includes('cumul')), netRatio: net / gross, from: { y, m } };
}

/** Temps qui ouvre droit au salaire un jour : travail, plus le poste prévu d'un jour de CP ou d'absence payée. */
function paid(data, d) {
  const p = poste(data, d);
  const rot = shiftOf(data, rotAt(data.rotation, d));
  return p.workMinutes + (!p.shift && p.code !== REPOS && p.code !== FORM && rot ? minutes(rot) : 0);
}

/** Le mois entier, ou ce qui est acquis jusqu'au jour upTo inclus (base selon les heures faites). */
export function monthSummary(data, ym, r, upTo) {
  const days = monthLen(ym.y, ym.m);
  const last = upTo != null && ymOf(upTo).y === ym.y && ymOf(upTo).m === ym.m ? ymd(upTo).d : days;
  const e = expected(data, ym, last);
  let monthPaid = 0, donePaid = 0;
  for (let k = 1; k <= days; k++) { const v = paid(data, dn(ym.y, ym.m, k)); monthPaid += v; if (k <= last) donePaid += v; }
  const share = last === days ? 1 : monthPaid === 0 ? last / days : donePaid / monthPaid;
  const gross = r ? r.base * share + (e.sunday * r.sunday + e.holiday * r.holiday + e.night * r.night + e.hs * r.hourly * 1.25) / 60 : null;
  return { month: ym, minutes: e.worked, hs: e.hs, gross, net: gross == null ? null : gross * r.netRatio };
}
