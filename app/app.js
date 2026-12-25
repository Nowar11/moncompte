import * as L from './logic.js';

// ---------- État ----------
const KEY = 'cycle-octime-v1'; // ne pas changer : les données déjà enregistrées seraient perdues
const NOTICE = 'Informations à titre indicatif, sans valeur juridique : seuls ton bulletin de paie et ton planning officiel font foi.';
let data = load();
let tab = 'home';
let calMonth = L.ymOf(L.todayN());
let payMonth = L.addMonths(L.ymOf(L.todayN()), -1);
let pick = null; // proposition de congés affichée dans le calendrier
const today = () => L.todayN();

function load() {
  try { const s = localStorage.getItem(KEY); if (s) return { ...L.newData(), ...JSON.parse(s) }; } catch (e) { /* stockage indisponible */ }
  return L.newData();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { toast("Impossible d'enregistrer sur cet appareil."); } }
function update(next) { data = next; save(); render(); }

// ---------- Petits outils d'affichage ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const card = (inner, cls = '') => `<section class="card ${cls}">${inner}</section>`;
const hint = t => `<p class="hint">${t}</p>`;
const btn = (label, action, cls = '', extra = '') => `<button class="btn ${cls}" data-a="${action}" ${extra}>${label}</button>`;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 3500); }

function colorsOf(p) {
  if (p.sup) return [L.SUP_COLOR, '#1F1A1C'];
  if (p.shift) return [p.shift.color, '#1F1A1C'];
  if (p.code === L.REPOS) return ['var(--rest)', 'var(--muted)'];
  return [L.CP_COLOR, '#1F1A1C'];
}
const chip = p => { const [bg, fg] = colorsOf(p); return `<span class="chip" style="background:${bg};color:${fg}">${esc(p.label)}</span>`; };

// ---------- Fenêtre ----------
function dialog(title, body, buttons) {
  const d = $('#dlg');
  $('#toast').classList.remove('show');
  d.innerHTML = `<form method="dialog"><h2>${title}</h2><div class="dlg-body">${body}</div><div class="dlg-btns">${buttons}</div></form>`;
  if (!d.open) d.showModal();
  return d;
}
const closeDialog = () => { const d = $('#dlg'); if (d.open) d.close(); };

// ---------- Accueil ----------
function home() {
  const t = today(), r = data.rotation, out = [];
  if (!data.welcomed) out.push(welcome());
  if (!L.ready(data) && data.welcomed) out.push(card(`<h3>Pas encore de roulement</h3>${hint('Importe ton planning, ou crée tes postes et ton roulement dans Réglages.')}${btn('Importer mon planning (PDF)', 'pick-planning', 'primary')} ${btn('Ouvrir les réglages', 'tab:settings')}`));
  if (L.ready(data)) {
    const end = L.cycleEnd(r, t), left = end - t, len = L.rotLen(r);
    out.push(card(`<div class="big">${left === 0 ? 'Le cycle finit ce soir' : `${left} jour${left > 1 ? 's' : ''} avant la fin du cycle`}</div>
      <p class="muted">${L.cap(L.longDate(end))} · heures sup payées en ${L.monthName(L.ymd(end).m)}</p>
      <div class="bar"><div style="width:${(L.rotIndex(r, t) + 1) / len * 100}%"></div></div>
      <p class="label">Cycle ${L.cycleNumber(r, t)} · semaine ${L.weekOfCycle(r, t)} sur ${r.weeks}</p>`, 'hero'));
    const ws = L.weekStart(r, t);
    out.push(`<h3 class="section">Cette semaine</h3><div class="week">${[0, 1, 2, 3, 4, 5, 6].map(i => dayCell(ws + i, t)).join('')}</div>`);
    out.push(`<h3 class="section">Les 3 prochaines semaines</h3><div class="list">${Array.from({ length: 21 }, (_, i) => t + i).map(d => {
      const p = L.poste(data, d), hol = L.holidayName(d);
      return `<button class="row" data-a="day:${d}"><span>${L.cap(L.shortDate(d))}${hol ? ` <small class="muted">· ${hol}</small>` : ''}</span>${chip(p)}</button>`;
    }).join('')}</div>${legend()}`);
  }
  out.push(hint(NOTICE));
  if (data.welcomed) out.push(card(`<h3>Mes documents</h3>${btn('Importer un planning (PDF)', 'pick-planning')} ${btn('Importer un bulletin de paie (PDF)', 'pick-pay')}`));
  return out.join('');
}

function welcome() {
  const step = (n, t, done) => `<div class="step"><span class="num ${done ? 'done' : ''}">${done ? '✓' : n}</span>${t}</div>`;
  return card(`<h3>Bien démarrer</h3>
    <p>Importe ton planning : l'appli retrouve ton roulement, quel que soit ton poste.</p>
    ${hint(NOTICE)}
    ${step(1, 'Ton compte (Réglages)', data.profile.firstName && data.profile.lastName)}
    ${step(2, 'Ton planning (PDF)', Object.keys(data.octime).length > 0)}
    ${step(3, 'Ton dernier bulletin de paie (PDF)', Object.keys(data.pay).length > 0)}
    ${step(4, 'Ton solde de CP (onglet Congés)', data.balance > 0)}
    <div class="btns">${btn('Importer mon planning', 'pick-planning', 'primary')} ${btn('Importer un bulletin', 'pick-pay')}</div>
    ${hint('Sur iPhone : dans Mail, appuie sur la pièce jointe → Partager → « Enregistrer dans Fichiers », puis choisis-la ici.')}
    ${btn("C'est bon", 'welcomed', 'text')}`, 'tonal');
}

function dayCell(d, t) {
  const p = L.poste(data, d), [bg, fg] = colorsOf(p), { d: dd } = L.ymd(d);
  return `<button class="cell ${d === t ? 'today' : ''}" style="background:${bg};color:${fg}" data-a="day:${d}">
    <small>${'LMMJVSD'[L.dow(d) - 1]}</small><b>${dd}</b><small>${esc(p.short)}${L.isHoliday(d) ? ' •' : ''}</small></button>`;
}

function legend() {
  const items = data.shifts.map(s => `<span class="chip" style="background:${s.color};color:#1F1A1C">${esc(s.code)} ${L.h(L.minutes(s))}</span>`);
  items.push(`<span class="chip" style="background:${L.SUP_COLOR};color:#1F1A1C">+ supplémentaire</span>`, `<span class="chip" style="background:${L.CP_COLOR};color:#1F1A1C">CP / absence</span>`);
  return `<div class="legend">${items.join('')}</div>`;
}

// ---------- Jour ----------
/** Durée d'une formation, et si elle compte dans les heures sup. */
function formEditor(d) {
  const f = L.formDay(data, d), set = data.forms?.[d];
  return `<p class="label">Durée de la formation${set ? '' : ' : à renseigner'}</p>
    <div class="chips">${[...new Set([L.FORM_MINUTES, ...data.shifts.map(L.minutes)])].map(m => `<button type="button" class="pill ${set?.minutes === m ? 'sel' : ''}" data-a="form:${d}:${m}">${L.h(m)}</button>`).join('')}</div>
    <div class="inline"><label>Autre durée (ex. 11h18)<input id="formtime" value="${L.h(f.minutes)}"></label>${btn('OK', `formtime:${d}`, 'primary')}</div>
    <label class="check"><input type="checkbox" data-a="formhs:${d}" ${f.hs ? 'checked' : ''}> Compte dans les heures sup du cycle</label>`;
}
function setForm(d, change) {
  update({ ...data, forms: { ...data.forms, [d]: { ...L.formDay(data, d), ...change } } });
  openDay(d);
}
/** « 11h18 » ou « 11:18 » (heures et minutes), ou « 11,25 » (heures décimales) ; null si illisible. */
function duration(raw) {
  const hm = /^(\d+)\s*[hH:]\s*(\d{1,2})?$/.exec(raw), v = hm ? +hm[1] * 60 + +(hm[2] || 0) : decimal(raw) != null ? Math.round(decimal(raw) * 60) : null;
  return v == null || v < 0 ? null : v;
}
function openDay(d) {
  const p = L.poste(data, d), base = L.planned(data, d), hol = L.holidayName(d);
  const opts = [[null, `Comme prévu (${base === L.REPOS ? 'Repos' : base})`]];
  data.shifts.forEach(s => opts.push([s.code, L.shiftOf(data, base) ? `Changer en ${s.code}` : `Supplémentaire ${s.code}`]));
  if (L.shiftOf(data, base)) opts.push([L.CP, 'Congé payé (CP)']);
  opts.push([L.FORM, 'Formation (FORM)'], [L.REPOS, 'Repos']);
  opts.push(['RCR', 'Récupération (RCR)'], ['RECF', 'Récupération férié (RECF)'], ['RHAB', 'Habillage (RHAB)'], ...Object.entries(L.ABSENCE_NAMES).map(([c, n]) => [c, `${n} (${c})`]));
  const cur = p.changed ? p.code : null;
  const body = `<p class="muted">${hol ? hol + ' · ' : ''}${p.shift ? `${L.hm(p.shift.start)}–${L.hm(p.shift.end)} · ${L.h(p.workMinutes)}` : ''}</p>
    ${opts.map(([c, t]) => `<button class="opt ${c === cur ? 'sel' : ''}" data-a="setday:${d}:${c ?? ''}">${esc(t)}</button>`).join('')}
    ${p.code === L.FORM ? formEditor(d) : ''}
    <div class="inline"><label>Autre code (COR, CA…)<input id="othercode" maxlength="8" value="${esc(p.changed && !opts.some(o => o[0] === p.code) ? p.code : '')}"></label>${btn('OK', `othercode:${d}`, 'primary')}</div>
    ${p.code === L.CP || p.code === L.STCP ? `<label class="check"><input type="checkbox" data-a="stcp:${d}" ${p.code === L.STCP || data.lastDays.includes(d) ? 'checked' : ''}> Dernier jour de congé, STCP (les repos d'après ne sont pas décomptés, ${L.rules(data).maxLastDay} fois par an)</label>` : ''}`;
  dialog(L.cap(L.longDate(d)), body, `<button class="btn text" value="close">Fermer</button>`);
}

// ---------- Calendrier ----------
/** Les poses sur le solde actuel, puis celles de l'été. */
function allIdeas(t) {
  const now = L.ideas(data, t), s = L.summer(data, t);
  return [...now, ...L.ideas(data, t, s).filter(i => !now.some(o => o.days.join() === i.days.join())).map(i => ({ ...i, summer: true }))];
}
/** Rouge : CP à poser ; bleu : repos décomptés en plus. */
function ideaCell(i, d) {
  if (i.days.includes(d)) return [i.ending === 'MARK' && d === i.days[i.days.length - 1] ? 'STCP' : 'CP', L.POSE_COLOR, '#fff'];
  if (i.rest.includes(d)) return ['déc.', L.COUNTED_COLOR, '#fff'];
  return d === i.recupDay ? ['RCR', L.CP_COLOR, '#1F1A1C'] : null;
}
const IDEA_HINT = "Rouge : CP à poser. Bleu : repos décomptés en plus. Les dimanches et les fériés ne sont pas retirés du solde, même posés en CP.";
function calendar() {
  const t = today(), ideas = allIdeas(t), out = [];
  if (ideas.length) out.push(`<h3 class="section">Propositions de congés</h3><div class="chips">${ideas.map((i, k) =>
    `<button class="pill ${pick === k ? 'sel' : ''}" data-a="pick:${k}">${L.fmt(i.from)} → ${L.fmt(i.to)} · ${i.counted} j</button>`).join('')}</div>`);
  const { y, m } = calMonth, first = L.dn(y, m, 1), off = L.dow(first) - 1, n = L.monthLen(y, m);
  const idea = pick != null ? ideas[pick] : null;
  let grid = '';
  for (let i = 0; i < off; i++) grid += '<span></span>';
  for (let k = 1; k <= n; k++) {
    const d = L.dn(y, m, k), p = L.poste(data, d);
    const proposed = idea && ideaCell(idea, d);
    const [label, bg, fg] = proposed || [p.short, ...colorsOf(p)];
    grid += `<button class="cell ${d === t ? 'today' : ''} ${proposed ? 'proposed' : ''}" style="background:${bg};color:${fg}" data-a="day:${d}"><b>${k}</b><small>${esc(label)}${L.isHoliday(d) ? ' •' : ''}</small></button>`;
  }
  out.push(`<div class="monthnav">${btn('‹', 'cal:-1', 'icon', 'aria-label="Mois précédent"')}<h3>${L.monthYear(calMonth)}</h3>${btn('›', 'cal:1', 'icon', 'aria-label="Mois suivant"')}</div>
    <div class="grid head">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div><div class="grid">${grid}</div>${legend()}${hint('• = jour férié. Touche un jour pour le changer.')}`);
  if (idea) out.push(card(`<h3>${L.ideaLength(idea)} jours de repos du ${L.shortDate(idea.from)} au ${L.shortDate(idea.to)}</h3>
    <p>${idea.days.length} CP à poser, ${idea.counted} jours décomptés sur ton solde.</p>${hint(IDEA_HINT)}${btn('Poser ce congé', `pose:${pick}`, 'primary')}`));
  out.push(card(`${btn('Importer un planning (PDF)', 'pick-planning')}`));
  return out.join('');
}

// ---------- Congés ----------
function leave() {
  const t = today(), ideas = allIdeas(t), used = L.cpUsed(data, t), out = [];
  out.push(card(`<p class="label">CP restants</p><div class="big">${L.num(L.cpLeft(data, t))} jours</div>
    <p class="muted">Solde du planning ${L.num(data.balance)}${data.balanceDate ? ` au ${L.fmt(data.balanceDate)}` : ''}${used ? ` − ${used} posés dans l'appli` : ''} · à poser avant le ${L.longDate(data.deadline)}</p>
    <div class="inline"><label>Mon solde dans mon planning (jours)<input id="bal" inputmode="decimal" value="${data.balance ? L.num(data.balance) : ''}"></label>${btn('OK', 'balance', 'primary')}</div>
    ${hint("Importe d'abord ton planning à jour, puis tape son solde : les congés qu'il contient déjà ne seront pas retirés deux fois.")}
    ${data.last.length ? btn('Annuler la dernière pose', 'undo', 'text') : ''}`, 'tonal'));
  L.leaveWarnings(data, t).forEach(w => out.push(card(`⚠️ ${esc(w)}`, 'error')));
  if (L.ready(data)) {
    const y = L.yearCheck(data, t), bad = y.checks.filter(c => !c.ok).length;
    out.push(card(`<h3>${bad ? `Vérification de l'année : ${bad} point${bad > 1 ? 's' : ''} à voir` : "Année vérifiée"}</h3><p class="muted">Du ${L.longDate(y.from)} au ${L.longDate(y.to)}, refaite à chaque ouverture, avant les suggestions.</p>
      ${y.checks.map(c => `<p>${c.ok ? '✅' : '⚠️'} ${esc(c.text)}</p>`).join('')}${y.checks[0].ok ? '' : btn('Importer un planning (PDF)', 'pick-planning')}`));
  }
  out.push('<h3 class="section">Meilleures poses</h3>');
  if (!ideas.length) out.push(`<p><b>${data.balance === 0 ? "Tape ton solde de CP ci-dessus : l'appli te proposera aussitôt les meilleures poses."
    : L.cpLeft(data, t) < 1 ? 'Il ne te reste plus de jours à poser.' : !L.ready(data) ? "Importe ton planning ou crée ton roulement : l'appli a besoin de tes jours travaillés." : `Aucune pose possible avant le ${L.longDate(data.deadline)}.`}</b></p>`);
  const show = (i, k) => out.push(card(`<h3>${L.ideaLength(i)} jours de repos</h3>
    <p>Du ${L.longDate(i.from)} au ${L.longDate(i.to)}</p>
    <p class="muted">${i.days.length} poste${i.days.length > 1 ? 's' : ''} en CP · ${i.counted} jours décomptés${i.ending === 'RECUP' ? ' · avec une RCR le ' + L.fmt(i.recupDay) : i.ending === 'MARK' ? ' · dernier jour signalé STCP' : ''}</p>
    ${ideaMonths(i)}${btn('Poser ce congé', `pose:${k}`, 'primary')}`));
  ideas.forEach((i, k) => { if (!i.summer) show(i, k); });
  const S = L.summer(data, t);
  out.push(`<h3 class="section">Congés d'été ${S.year}</h3><p>Du ${L.longDate(S.from)} au ${L.longDate(S.to)} : ${L.num(S.left)} jours disponibles${S.future ? ' (droits d\'une année complète au 1er juin, moins les CP déjà posés)' : ''}. ${S.done ? 'Ton congé principal est déjà posé.' : `Au moins ${S.least} jours d'affilée.`}</p>`);
  if (!ideas.some(i => i.summer)) out.push(`<p><b>Aucune pose à proposer pour cet été.</b></p>`);
  ideas.forEach((i, k) => { if (i.summer) show(i, k); });
  const blocks = L.leaveBlocks(data, t - 31, data.deadline + 400).filter(b => b.mine && b.end >= t);
  if (blocks.length) out.push('<h3 class="section">Congés posés dans l\'appli</h3>' + blocks.map(b => card(`<div class="inline"><span>Du ${L.fmt(b.start)} au ${L.fmt(b.end)} · ${b.counted} jours décomptés${b.principal ? ' · congé principal' : ''}</span>${btn('Retirer', `unpose:${b.start}:${b.end}`, 'text')}</div>`)).join(''));
  const R = L.rules(data), md = ([m, d]) => `${d}/${m}`;
  out.push(card(`<h3>Règles de congés</h3>${hint('Tes règles, à vérifier auprès de ton service. Modifiables dans Réglages → Mes règles.')}<ul>
    <li>${R.principalDays} jours consécutifs entre le ${md(R.summerFrom)} et le ${md(R.summerTo)}.</li><li>Ensuite au moins ${R.minOther} jours consécutifs (sauf s'il en reste moins). Les fériés comptent pour ces minimums, pas dans le solde.</li>
    <li>Les repos après un congé sont décomptés, sauf récup ou habillage juste après (${R.maxRecup} fois par année) ou dernier jour signalé STCP (${R.maxLastDay} fois par année).</li>
    <li>Décompte en ${R.workDays === 5 ? 'jours ouvrés (lundi–vendredi' : 'jours ouvrables (lundi–samedi'}, hors fériés). Année de congés : 1er juin – 31 mai.</li></ul>`));
  return out.join('');
}

function ideaMonths(i) {
  let out = '', ym = L.ymOf(i.from); const endYm = L.ymOf(i.to);
  while (ym.y * 12 + ym.m <= endYm.y * 12 + endYm.m) {
    const first = L.dn(ym.y, ym.m, 1), off = L.dow(first) - 1, n = L.monthLen(ym.y, ym.m);
    let g = '';
    for (let k = 0; k < off; k++) g += '<span></span>';
    for (let k = 1; k <= n; k++) {
      const d = L.dn(ym.y, ym.m, k), inRange = d >= i.from && d <= i.to;
      let code, bg, fg;
      const cell = ideaCell(i, d);
      if (cell) [code, bg, fg] = cell;
      else { const p = L.poste(data, d); code = p.short; [bg, fg] = colorsOf(p); }
      g += `<span class="mini ${inRange ? 'in' : 'out'}" style="background:${bg};color:${fg}"><b>${k}</b><small>${esc(code)}</small></span>`;
    }
    out += `<p class="label">${L.monthYear(ym)}</p><div class="grid head">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div><div class="grid">${g}</div>`;
    ym = L.addMonths(ym, 1);
  }
  return out + hint(IDEA_HINT + ' Cadre : tes jours de repos d\'affilée.');
}

// ---------- Paie ----------
function formList(year) {
  const days = L.formDays(data, year);
  return days.length ? `<p class="label">Formations ${year}</p>${days.map(d => { const f = data.forms?.[d];
    return btn(`${L.fmt(d)} : ${f ? `${L.h(f.minutes)}, ${f.hs ? 'comptée en heures sup' : 'hors heures sup'}` : "à renseigner (7 h pour l'instant)"}`, `day:${d}`); }).join(' ')}${hint('Les mois couverts par un bulletin importé gardent les heures sup du bulletin.')}` : '';
}
function pay() {
  const t = today(), r = data.rotation, out = [];
  out.push(summary());
  const q = L.quota(data, L.ymd(t).y), CH = L.rules(data).contingent;
  out.push(card(`<h3>Contingent d'heures sup ${q.year}</h3><div class="big2">${L.h(q.hs)} sur ${CH} h</div>
    <div class="bar"><div style="width:${Math.min(100, q.hs / (CH * 60) * 100)}%"></div></div>
    ${q.carry > 0 ? line('Report des années précédentes (COR non pris)', L.h(q.carry), true) : ''}
    ${q.corEarned > 0 || q.carry > 0 ? `${q.corEarned > 0 ? `<p class="bad">Au-delà de ${CH} h, les heures sont payées ET donnent ${L.rules(data).corRate} % de repos obligatoire (COR) : ${L.h(q.corEarned)}.</p>` : ''}${line(`Repos obligatoire acquis en ${q.year}`, L.h(q.corEarned))}${line('Pris (jours COR)', L.h(q.corTaken))}${line("Reste à prendre (reporté l'an prochain)", L.h(q.corLeft), true)}`
      : hint(`Reste ${L.h(CH * 60 - q.hs)} avant le contingent. Au-delà de ${CH} h, chaque heure sup est payée et récupérée (COR).`)}
    ${hint('Heures sup des cycles terminés depuis le 1er janvier. Pour poser un repos obligatoire, mets le code COR sur un jour. ' + NOTICE)}
    <div class="inline"><label>COR reporté de ${q.year - 1} (heures)<input id="corcarry" inputmode="decimal" value="${data.corCarry?.[q.year] != null ? L.h(data.corCarry[q.year]) : ''}"></label>${btn('OK', `corcarry:${q.year}`, 'primary')}</div>
    ${hint("Le COR qu'il te restait à prendre au 1er janvier, en heures et minutes (120h15) ou en heures décimales (120,25). Laisse vide pour le calcul automatique.")}
    ${formList(q.year)}`));
  if (L.ready(data)) {
    const c = L.cycleHours(data, L.cycleStart(r, t));
    out.push(card(`<h3>Cycle en cours · ${L.fmt(c.start)} → ${L.fmt(c.end)}</h3>
      ${line('Postes prévus', L.h(c.planned))}${line('Supplémentaires', L.h(c.extra))}${line(`Absences créditées (${c.cpDays} j)`, L.h(c.credit))}
      ${line('Total', L.h(c.total), true)}${line('Dû', L.h(c.due))}${line('Écart', (c.diff > 0 ? '+' : '') + L.h(c.diff), true, c.diff > 0 ? 'good' : c.diff < 0 ? 'bad' : '')}
      ${c.diff > 0 ? line('dont heures sup non fiscalisées', L.h(c.hsFree)) + line('dont heures sup fiscalisées (dues aux CP)', L.h(c.hsTaxed)) + (c.plain > 0 ? line('dont heures en plus sans majoration (absences)', L.h(c.plain)) : '') : ''}
      ${hint(`Payées sur la paie de ${L.monthName(L.ymd(c.end).m)} ${L.ymd(c.end).y}.`)}`));
  }
  out.push('<h3 class="section">Mon bulletin de paie</h3>' + slip());
  const start = L.cycleStart(r, t);
  const alerts = L.ready(data) ? L.checks(data, start - L.rotLen(r), start + L.rotLen(r) * 5 - 1).filter(a => a.date >= L.weekStart(r, t)) : [];
  out.push('<h3 class="section">Contrôles</h3>' + hint("Repères selon les règles réglées dans Réglages. Ce n'est pas un avis juridique.") + (alerts.length ? alerts.slice(0, 30).map(a => card(`<b>${a.rule} · ${L.cap(L.shortDate(a.date))}</b><br>${esc(a.message)}`, a.level === 'ERREUR' ? 'error' : 'warn')).join('')
    : `<p class="good">✓ Aucune anomalie : repos, amplitude, durée par jour et jours d'affilée sont conformes. La limite de 48 h par semaine n'est pas contrôlée.</p>`));
  return out.join('');
}
const line = (k, v, bold, cls = '') => `<div class="line ${bold ? 'strong' : ''} ${cls}"><span>${k}</span><span>${v}</span></div>`;

function summary() {
  const t = today(), rt = L.rates(data), cur = L.ymOf(t);
  const months = [5, 4, 3, 2, 1, 0].map(k => L.monthSummary(data, L.addMonths(cur, -k), rt));
  const now = L.monthSummary(data, cur, rt, t), max = Math.max(60, ...months.map(m => m.minutes)), full = months[5];
  const bars = months.map(m => {
    const isCur = m.month.y === cur.y && m.month.m === cur.m, hgt = 80 * m.minutes / max + 1;
    const done = isCur && m.minutes ? 100 * now.minutes / m.minutes : 100;
    return `<div class="bcol"><small>${Math.floor(m.minutes / 60)}</small><div class="b ${isCur ? 'cur' : ''}" style="height:${hgt}%" aria-label="${L.monthYear(m.month)} : ${L.h(m.minutes)}"><div style="height:${done}%"></div></div><small>${L.monthName(m.month.m).slice(0, 4)}</small></div>`;
  }).join('');
  return card(`<h3>Synthèse des 6 derniers mois</h3>${hint(NOTICE)}
    <div class="tonal box"><p class="label">Acquis au ${L.ymd(t).d} ${L.monthName(cur.m)}</p>
      <div class="big2">${now.gross != null ? `${L.eur(now.gross)} brut · ${L.eur(now.net)} net` : L.h(now.minutes)}</div>
      <p class="muted">${L.h(now.minutes)} effectuées${full.gross != null ? ` · fin du mois : ${L.eur(full.gross)} brut, ${L.eur(full.net)} net` : ''}</p></div>
    <div class="bars">${bars}</div>
    <table><tr><th>Mois</th><th>Heures</th><th>Brut</th><th>Net</th></tr>${months.slice().reverse().map(m => `<tr><td>${L.monthYear(m.month)}</td><td>${L.h(m.minutes)}</td><td>${L.eur(m.gross)}</td><td>${L.eur(m.net)}</td></tr>`).join('')}</table>
    ${rt ? hint(`Estimation d'après ton bulletin de ${L.monthYear(rt.from).toLowerCase()} : salaire de base ${rt.base.toFixed(2).replace('.', ',')} € (maintenu pendant les CP) + dimanches, fériés et nuits aux taux du bulletin + heures sup à 125 %. Net = ${Math.round(rt.netRatio * 100)} % du brut. Mois en cours : la partie claire de la barre est encore à faire.`)
      : hint("Importe un bulletin de paie pour voir l'équivalent en salaire brut et net.")}`);
}

function slip() {
  const k = L.ymKey(payMonth.y, payMonth.m), s = data.pay[k], e = L.expected(data, payMonth);
  let body = `<div class="monthnav">${btn('‹', 'pay:-1', 'icon', 'aria-label="Mois précédent"')}<h3>${L.monthYear(payMonth)}</h3>${btn('›', 'pay:1', 'icon', 'aria-label="Mois suivant"')}</div>`;
  body += btn('Importer un bulletin (PDF)', 'pick-pay');
  const cmp = (name, slipH, expMin) => {
    if (slipH == null) return '';
    const diff = Math.round(slipH * 60) - expMin;
    return Math.abs(diff) <= 6 ? `<p class="good">✓ ${name} : cohérent (${L.num(slipH)} h)</p>` : `<p class="bad">⚠️ ${name} : écart de ${diff > 0 ? '+' : ''}${L.h(diff)} entre le bulletin (${L.num(slipH)} h) et le planning (${L.h(expMin)})</p>`;
  };
  body += line('Heures sup attendues', L.h(e.hs)) + line('Dimanches attendus', L.h(e.sunday)) + line('Fériés attendus', L.h(e.holiday)) + line('Nuit attendue', L.h(e.night));
  if (s) body += cmp('Heures sup', s.hs, e.hs) + cmp('Dimanches', s.sunday, e.sunday) + cmp('Fériés', s.holiday, e.holiday) + cmp('Nuit', s.night, e.night);
  else body += hint('Pas de bulletin importé pour ce mois.');
  const fix = L.shiftFix(data, payMonth);
  if (fix) body += `<p>Ton bulletin compte <b>${L.h(fix.real)}</b> par dimanche travaillé, mais ton poste ${esc(fix.code)} fait <b>${L.h(fix.now)}</b> dans l'appli.</p>
    ${btn(`Corriger ${esc(fix.code)} à ${L.h(fix.real)}`, `shiftfix:${k}`, 'primary')}${hint(`Sa pause passera à ${fix.pause} min et toutes tes heures seront recalculées. Si ses horaires sont faux, corrige-les plutôt dans Réglages.`)}`;
  if (s?.lines?.length) body += `<h3>Comprendre mon bulletin</h3>${hint('Touche une ligne pour son explication.')}<div class="list">${s.lines.map((l, i) => {
    const v = L.values(s.lines, i);
    return `<button class="row" data-a="pline:${k}:${i}"><span>${esc(L.cap(L.label(l).toLowerCase()))}</span><b>${v.main ? esc(v.main) + ' €' : ''}</b></button>`;
  }).join('')}</div>`;
  return card(body);
}

function openLine(k, i) {
  const lines = data.pay[k].lines, l = lines[i], e = L.explain(l), v = L.values(lines, i), c = L.checkLine(l);
  const unit = n => ['Taux', '%', 'Nombre', 'Base', 'Heures', 'jours'].some(x => n.includes(x)) ? '' : ' €';
  dialog(esc(e ? e.title : L.cap(L.label(l).toLowerCase())), `${e ? `<p>${esc(e.text)}</p>` : '<p>Pas d\'explication pour cette ligne.</p>'}
    <p class="label">Sur ton bulletin</p>${v.named.map(([n, x]) => line(esc(n), esc(x) + unit(n))).join('')}
    ${c ? `<p class="good">Calcul vérifié : ${c}</p>` : ''}<p class="muted small">${esc(l)}</p>`, `<button class="btn text" value="close">Fermer</button>`);
}

// ---------- Réglages ----------
const absenceName = c => { const n = { AT: 'Accident du travail', ABS: 'Absence non justifiée', ...L.ABSENCE_NAMES }[c]; return n ? `${n} (${c})` : esc(c); };
function settings() {
  const p = data.profile, r = data.rotation, out = [];
  out.push(card(`<h3>Mon compte</h3>${hint('Ces informations restent sur ton téléphone.')}
    <div class="two"><label>Prénom<input id="pf" value="${esc(p.firstName)}"></label><label>Nom<input id="pl" value="${esc(p.lastName)}"></label></div>
    <label>Fonction (ex. aide-soignant, IDE)<input id="pj" value="${esc(p.job)}"></label><label>Matricule<input id="pi" value="${esc(p.id)}"></label>
    ${btn('Enregistrer', 'profile', 'primary')}`));
  out.push(card(`<h3>Mes postes</h3>${data.shifts.length ? '' : hint("Aucun poste pour l'instant. Choisis un type, puis mets le code de ton planning (M01, N1…) et tes horaires.")}
    ${data.shifts.map((s, i) => `<div class="shift"><button class="dot" style="background:${s.color}" data-a="scolor:${i}" aria-label="Changer la couleur"></button>
      <input class="code" data-s="${i}:code" value="${esc(s.code)}" aria-label="Code">${btn('✕', `sdel:${i}`, 'icon', 'aria-label="Supprimer"')}
      <label>Début<input data-s="${i}:start" value="${L.hm(s.start)}"></label><label>Fin<input data-s="${i}:end" value="${L.hm(s.end)}"></label>
      <label>Pause (min)<input data-s="${i}:pause" inputmode="numeric" value="${s.pause}"></label>
      <small class="muted">${L.h(L.minutes(s))}${L.overnight(s) ? ', finit le lendemain' : ''}</small></div>`).join('')}
    ${data.shifts.length ? hint('Les changements sont enregistrés quand tu quittes la case.') : ''}
    ${data.shifts.length ? '' : `<p class="label">Partir d'un modèle de métier</p><div class="two">${L.JOBS.map((j, i) => btn(j.name, `job:${i}`)).join('')}</div>${hint('Le modèle crée les postes et le roulement : corrige ensuite les horaires et le premier jour du cycle.')}`}
    <p class="label">Ajouter un poste</p><div class="two">${L.KINDS.map(([n, l]) => btn(n, `sadd:${l}`)).join('')}</div>`));
  const cells = r.days.map((c, i) => { const sh = L.shiftOf(data, c); return `<button class="cell" style="background:${sh ? sh.color : 'var(--rest)'};color:${sh ? '#1F1A1C' : 'var(--muted)'}" data-a="rot:${i}"><small>${'LMMJVSD'[L.dow(r.start + i) - 1]}</small><b>${esc(c === L.REPOS ? '' : c.slice(0, 4))}</b></button>`; }).join('');
  out.push(card(`<h3>Mon roulement</h3><div class="two"><label>Premier jour du cycle<input id="rs" type="date" value="${L.iso(r.start)}"></label>
    <label>Semaines<input id="rw" type="number" min="1" max="12" value="${r.weeks}"></label></div>
    ${data.shifts.length ? hint('Touche une case pour passer de Repos à chaque poste.') : hint("Ajoute d'abord tes postes ci-dessus.")}
    ${Object.keys(data.octime).length ? hint('Ton planning est importé : changer le premier jour décale seulement les cycles et leurs heures sup, tes postes gardent leurs dates.') : ''}
    <div class="grid">${cells}</div>${btn('Importer un planning (PDF)', 'pick-planning')}`));
  const R = data.rules, f = (id, l, v, u) => `<label>${l}<span class="unit"><input id="${id}" inputmode="decimal" value="${L.num(v)}">${u}</span></label>`;
  out.push(card(`<h3>Règles contrôlées</h3><div class="two">${f('r1', 'Durée max par jour', R.dayMax, 'h')}${f('r2', 'Amplitude max', R.ampMax, 'h')}${f('r3', 'Repos entre 2 postes', R.dailyRest, 'h')}
    ${f('r4', 'Repos hebdomadaire', R.weeklyRest, 'h')}${f('r5', "Jours d'affilée max", R.maxConsec, 'j')}${f('r6', 'Durée de référence', R.weekRef, 'h/sem')}</div>
    ${hint('Code du travail et CCN 2264 : 12 h par jour, 11 h de repos quotidien, 35 h de repos hebdomadaire, 6 jours d\'affilée. Ton accord d\'entreprise peut prévoir autre chose.')}${btn('Enregistrer', 'rules', 'primary')}`));
  const LR = L.rules(data), num = (id, l, v) => `<label>${l}<input id="${id}" inputmode="numeric" value="${v}"></label>`;
  out.push(card(`<h3>Mes règles de congés et d'heures sup</h3>${hint('Pars d\'un modèle, puis ajuste selon ton établissement.')}
    <div class="btns">${btn('Modèle SSR', 'lrules:clinic')} ${btn('Règles légales', 'lrules:legal')}</div>
    <div class="two">${num('l1', "Congé principal (jours d'affilée)", LR.principalDays)}${num('l2', 'Autres poses (jours min.)', LR.minOther)}${num('l3', 'Récup/habillage (fois/an)', LR.maxRecup)}${num('l4', 'STCP (fois/an)', LR.maxLastDay)}
    ${num('l5', "Contingent d'heures sup (h/an)", LR.contingent)}${num('l6', 'Repos obligatoire au-delà (%)', LR.corRate)}
    <label>Été : du (jj/mm)<input id="l7" value="${LR.summerFrom[1]}/${LR.summerFrom[0]}"></label><label>au (jj/mm)<input id="l8" value="${LR.summerTo[1]}/${LR.summerTo[0]}"></label></div>
    <label>Décompte<select id="l9"><option value="6" ${LR.workDays === 6 ? 'selected' : ''}>Jours ouvrables (lundi–samedi)</option><option value="5" ${LR.workDays === 5 ? 'selected' : ''}>Jours ouvrés (lundi–vendredi)</option></select></label>
    ${hint("Repos obligatoire : 100 % au-delà de 20 salariés, 50 % en dessous. Vérifie ta convention et ton accord d'entreprise.")}${btn('Enregistrer', 'lrules:save', 'primary')}`));
  out.push(card(`<h3>Congés</h3><div class="two"><label>Date limite de pose<input id="dl" type="date" value="${L.iso(data.deadline)}"></label>
    <label>Un jour de CP compte<select id="cc">${[['POSTE', 'la durée du poste'], ['SEPT', '7 h'], ['ZERO', '0 h']].map(([v, t]) => `<option value="${v}" ${data.cpCredit === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>${btn('Enregistrer', 'leaveset', 'primary')}
    <p class="label">Absences et heures sup majorées</p>${L.absenceCodes(data).map(c => `<label>${absenceName(c)}<select data-ab="${esc(c)}">${L.ABSENCE_RULES.map(([v, t]) => `<option value="${v}" ${L.absenceRule(data, c) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}
    ${hint("Une absence sans droit à majoration reste comptée dans ton total, mais les heures en plus du cycle ne sont majorées qu'une fois ces heures rattrapées. La règle dépend de ton établissement : vérifie auprès de la RH.")}`));
  out.push(card(`<h3>Sauvegarde</h3>${hint('Tes données sont seulement dans ce navigateur. Garde une copie, par exemple dans Fichiers ou iCloud.')}
    <div class="btns">${btn('Exporter mes données', 'export')} ${btn('Restaurer une sauvegarde', 'import')}</div>`));
  out.push(card(`<h3>Effacer</h3><div class="btns">${btn("Effacer les jours repris du planning", 'clear-octime')} ${btn('Tout effacer et repartir de zéro', 'wipe', 'danger')}</div>`));
  out.push(card(`<h3>À propos</h3><p>Version : ${L.VERSION}</p><p>Mon Cycle est une appli indépendante, sans lien avec les éditeurs de logiciels de planning ou de paie, ni avec ton employeur. Elle lit les PDF que tu exportes de ces logiciels.</p><p>${NOTICE}</p>
    <p><b>Confidentialité</b><br>Aucune donnée ne quitte ton téléphone : tes PDF sont lus sur place, rien n'est envoyé ni collecté, pas de compte en ligne ni de statistiques.</p>
    <p><b>Mentions légales</b><br>Appli gratuite, éditée à titre non professionnel par un particulier (compte GitHub nowar11).<br>Hébergeur : GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.<br>Contact : <a href="https://github.com/nowar11/moncompte/issues">page GitHub</a> (page publique : n'y mets ni bulletin, ni planning, ni donnée personnelle).</p>
    <p><b>Licences</b><br>pdf.js (Mozilla), licence Apache 2.0 : <a href="pdfjs/LICENSE.txt">texte de la licence</a>.</p>`));
  return out.join('');
}

// ---------- Imports PDF ----------
let pdfjs = null;
async function pdfLines(file) {
  if (!pdfjs) { pdfjs = await import('./pdfjs/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = './pdfjs/pdf.worker.min.mjs'; }
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i), vp = page.getViewport({ scale: 1 }), tc = await page.getTextContent();
    out.push(...L.toLines(tc.items.map(it => ({ str: it.str, x: it.transform[4], y: vp.height - it.transform[5], w: it.width, size: Math.hypot(it.transform[2], it.transform[3]) }))));
  }
  return out;
}

async function onPdf(file, kind) {
  toast('Lecture du PDF…');
  let lines;
  try { lines = await pdfLines(file); } catch (e) { dialog('Import impossible', `<p>Lecture impossible : ${esc(e.message || 'fichier illisible')}</p>`, '<button class="btn" value="close">OK</button>'); return; }
  const r = L.parseOctime(lines);
  if (r) return planningDialog(r);
  const p = L.parsePay(lines);
  if (p.month && p.found) return payDialog(p);
  dialog('Import impossible', `<p>Ce PDF n'est ni un planning, ni un bulletin de paie${kind === 'pay' ? ' reconnu' : ''}.</p>`, '<button class="btn" value="close">OK</button>');
}

function planningDialog(r) {
  const unknown = [...new Set(r.codes.map(c => L.normalizeCode(data, c)))].filter(c => !L.shiftOf(data, c) && !L.looksLikeAbsence(c));
  if (unknown.length) return codesDialog(r, unknown);
  importDialog(r);
}

function codesDialog(r, unknown) {
  const counts = {};
  Object.values(r.days).forEach(c => { const n = L.normalizeCode(data, c); counts[n] = (counts[n] || 0) + 1; });
  const body = `<p>Le PDF ne donne pas les horaires. Pour chaque code, dis si c'est un poste travaillé et corrige ses heures.</p>${unknown.map((c, i) => {
    const g = r.times?.[c] ? { start: r.times[c][0], end: r.times[c][1], pause: 0 } : L.guess(c, '');
    return `<fieldset class="code"><label class="check"><input type="checkbox" id="cw${i}" ${L.looksLikeAbsence(c) ? '' : 'checked'}> <b>${esc(c)}</b> · ${counts[c] || 0} jours · c'est un poste</label>
      <div class="three"><label>Début<input id="cs${i}" value="${L.hm(g.start)}"></label><label>Fin<input id="ce${i}" value="${L.hm(g.end)}"></label><label>Pause (min)<input id="cp${i}" inputmode="numeric" value="${g.pause}"></label></div></fieldset>`;
  }).join('')}${hint('Tu pourras tout changer ensuite dans Réglages → Mes postes.')}`;
  const d = dialog('Tes codes de planning', body, `<button class="btn text" value="close">Annuler</button><button class="btn primary" type="button" id="codesok">Continuer</button>`);
  d.querySelector('#codesok').onclick = () => {
    const added = [];
    const free = L.PALETTE.filter(c => !data.shifts.some(s => s.color === c));
    for (let i = 0; i < unknown.length; i++) {
      if (!$('#cw' + i).checked) continue;
      const st = L.parseHm($('#cs' + i).value), en = L.parseHm($('#ce' + i).value), pa = parseInt($('#cp' + i).value, 10);
      if (st == null || en == null || !(pa >= 0 && pa <= 600)) { toast(`Horaires de ${unknown[i]} incorrects (format 07:00).`); return; }
      added.push({ code: unknown[i], start: st, end: en, pause: pa, color: (free.length ? free : L.PALETTE)[added.length % (free.length || L.PALETTE.length)] });
    }
    data = { ...data, shifts: [...data.shifts, ...added] }; save();
    importDialog(r);
  };
}

function importDialog(r) {
  const found = L.detectRotation(r, data), diff = L.planningDiff(data, r), isReady = L.ready(data);
  const extra = diff.filter(x => L.shiftOf(data, x.octime) && !L.shiftOf(data, x.rotation)).length;
  const abs = diff.filter(x => !L.shiftOf(data, x.octime) && x.octime !== L.REPOS).length;
  const body = `<p>${Object.keys(r.days).length} jours lus. Codes trouvés : ${esc(r.codes.join(', '))}.</p>
    ${found ? `<p><b>Roulement détecté : ${found.rotation.weeks} semaine${found.rotation.weeks > 1 ? 's' : ''} · ${Object.entries(found.counts).map(([c, n]) => `${n} ${esc(c)}`).join(' + ')} par cycle · colle à ${Math.round(found.score * 100)} % des jours.</b></p>
      <label class="check"><input type="checkbox" id="usefound" ${isReady ? '' : 'checked'}> Utiliser ce roulement pour les autres années</label>
      ${hint('Vérifie ensuite dans Réglages le premier jour de ton cycle : il fixe la fin de cycle et le mois de paiement des heures sup.')}` : ''}
    ${isReady ? `<p><b>${diff.length} jours diffèrent de ton roulement actuel</b> : ${extra} postes en plus, ${abs} absences, ${diff.length - extra - abs} autres changements.</p>` : ''}`;
  const d = dialog(`Planning ${r.year}`, body, `<button class="btn text" value="close">Annuler</button><button class="btn primary" type="button" id="impok">Utiliser ce planning</button>`);
  d.querySelector('#impok').onclick = () => {
    const use = found && $('#usefound')?.checked;
    const base = use ? { ...data, rotation: found.rotation } : data;
    closeDialog(); tab = 'calendar'; update(L.importPlanning(base, r));
    toast(`Planning ${r.year} importé.${use ? ` Roulement de ${found.rotation.weeks} semaines enregistré.` : ''}`);
  };
}

function payDialog(p) {
  data = L.importPay(data, p); save();
  payMonth = p.month;
  const v = x => x == null ? '—' : L.num(x);
  const d = dialog(`Bulletin de ${L.monthYear(p.month).toLowerCase()} importé`, `<p>Heures sup ${v(p.hs)}, dimanches ${v(p.sunday)}, fériés ${v(p.holiday)}, nuit ${v(p.night)}.</p>
    ${p.cpLeft != null ? `<p>Congés restants sur le bulletin : ${v(p.cpLeft)} jours.</p>${hint("Le bulletin ne retire pas les congés déjà posés pour plus tard dans ton planning : si ton planning affiche moins, garde le chiffre du planning.")}` : ''}`,
    `${p.cpLeft != null && p.cpLeft !== data.balance ? `<button class="btn text" type="button" id="setbal">Mettre mon solde à ${v(p.cpLeft)} j</button>` : ''}<button class="btn primary" value="close" id="seepay">Voir dans Paie</button>`);
  d.querySelector('#setbal')?.addEventListener('click', () => { closeDialog(); data = { ...data, balance: p.cpLeft, balanceDate: L.dn(p.month.y, p.month.m, L.monthLen(p.month.y, p.month.m)) }; tab = 'pay'; save(); render(); });
  d.querySelector('#seepay').addEventListener('click', () => { tab = 'pay'; render(); });
  render();
}

function pickFile(accept, cb) {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = accept;
  i.onchange = () => i.files[0] && cb(i.files[0]);
  i.click();
}

// ---------- Actions ----------
const decimal = s => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) ? v : null; };

function act(a, el) {
  const [k, x, y, z] = a.split(':');
  const t = today();
  switch (k) {
    case 'tab': tab = x; window.scrollTo(0, 0); return render();
    case 'welcomed': return update({ ...data, welcomed: true });
    case 'pick-planning': return pickFile('application/pdf,.pdf', f => onPdf(f, 'planning'));
    case 'pick-pay': return pickFile('application/pdf,.pdf', f => onPdf(f, 'pay'));
    case 'day': return openDay(+x);
    case 'setday': closeDialog(); update(L.setDay(data, +x, y === '' ? null : y)); return y === L.FORM ? openDay(+x) : undefined;
    case 'form': return setForm(+x, { minutes: +y });
    case 'formhs': return setForm(+x, { hs: !L.formDay(data, +x).hs });
    case 'formtime': { const v = duration($('#formtime').value.trim()); return v == null || v > 1440 ? toast('Format : 11h18 ou 11,25.') : setForm(+x, { minutes: v }); }
    case 'othercode': { const c = $('#othercode').value.trim().toUpperCase(); if (!c) return toast('Tape un code.'); closeDialog(); return update(L.setDay(data, +x, c)); }
    case 'stcp': closeDialog(); return update(L.toggleLastDay(data, +x));
    case 'cal': calMonth = L.addMonths(calMonth, +x); return render();
    case 'pay': payMonth = L.addMonths(payMonth, +x); return render();
    case 'pick': { const n = +x; pick = pick === n ? null : n; if (pick != null) { const i = allIdeas(t)[pick]; calMonth = L.ymOf(i.days[0]); } return render(); }
    case 'pose': { const i = allIdeas(t)[+x]; pick = null; if (i) { update(L.applyIdea(data, i, t)); toast('Congé posé. Pense à le demander dans ton logiciel de planning.'); } return; }
    case 'undo': return update(L.undo(data));
    case 'unpose': {
      const mine = { ...data.mine }, a0 = +x, b0 = +y;
      for (let d = a0; d <= b0 + 1; d++) if (mine[d] === L.CP || mine[d] === L.STCP || (d === b0 + 1 && L.RECUP_CODES.includes(mine[d]))) delete mine[d];
      return update({ ...data, mine, last: [], lastDays: data.lastDays.filter(d => d < a0 || d > b0) });
    }
    case 'corcarry': {
      const raw = $('#corcarry').value.trim(), v = duration(raw), cc = { ...(data.corCarry || {}) };
      if (raw && v == null) return toast('Format : 120h15 ou 120,25.');
      if (raw) cc[x] = v; else delete cc[x];
      return update({ ...data, corCarry: cc });
    }
    case 'job': return update(L.applyJob(data, L.JOBS[+x], t));
    case 'lrules': {
      if (x === 'clinic') return update({ ...data, leave: { ...L.LEAVE_DEFAULT } });
      if (x === 'legal') return update({ ...data, leave: { ...L.LEAVE_LEGAL } });
      const v = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6'].map(i => parseInt($('#' + i).value, 10));
      const md = s => { const m = /^(\d{1,2})\/(\d{1,2})$/.exec(s.trim()); return m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31 ? [+m[2], +m[1]] : null; };
      const from = md($('#l7').value), to = md($('#l8').value);
      if (v.some(n => !(n >= 0)) || !from || !to) return toast('Une valeur est incorrecte (dates au format jj/mm).');
      toast('Règles enregistrées.');
      return update({ ...data, leave: { principalDays: v[0], minOther: v[1], maxRecup: v[2], maxLastDay: v[3], contingent: v[4], corRate: v[5], summerFrom: from, summerTo: to, workDays: +$('#l9').value } });
    }
    case 'balance': { const v = decimal($('#bal').value); if (v == null || v < 0 || v > 60) return toast('Solde incorrect.'); return update(L.withPlanningBalance(data, v, today())); }
    case 'pline': return openLine(x, +y);
    case 'shiftfix': { const f = L.shiftFix(data, payMonth); if (!f) return; toast(`${f.code} corrigé : ${L.h(f.real)}.`); return update({ ...data, shifts: data.shifts.map(s => s.code === f.code ? { ...s, pause: f.pause } : s) }); }
    case 'profile': {
      const f = $('#pf').value.trim(), l = $('#pl').value.trim();
      if (!f || !l) return toast('Le prénom et le nom sont obligatoires.');
      toast('Compte enregistré.');
      return update({ ...data, profile: { firstName: f, lastName: l, job: $('#pj').value.trim(), id: $('#pi').value.trim() } });
    }
    case 'sadd': {
      let n = 1; while (L.shiftOf(data, x + n)) n++;
      const color = L.PALETTE.find(c => !data.shifts.some(s => s.color === c)) || L.PALETTE[0];
      return update({ ...data, setup: true, shifts: [...data.shifts, L.guess(x + n, color)] });
    }
    case 'sdel': {
      const s = data.shifts[+x];
      if (!confirm(`Supprimer le poste ${s.code} ? Les jours de ton roulement avec ce code deviendront des repos.`)) return;
      return update({ ...data, shifts: data.shifts.filter((_, i) => i !== +x), rotation: { ...data.rotation, days: data.rotation.days.map(c => c === s.code ? L.REPOS : c) } });
    }
    case 'scolor': { const s = data.shifts[+x], c = L.PALETTE[(L.PALETTE.indexOf(s.color) + 1) % L.PALETTE.length]; return update({ ...data, shifts: data.shifts.map((v, i) => i === +x ? { ...v, color: c } : v) }); }
    case 'rot': {
      const order = [L.REPOS, ...data.shifts.map(s => s.code)], i = +x, cur = data.rotation.days[i];
      const days = data.rotation.days.slice(); days[i] = order[(order.indexOf(cur) + 1) % order.length];
      return update({ ...data, setup: true, rotation: { ...data.rotation, days } });
    }
    case 'rules': {
      const ids = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'].map(i => decimal($('#' + i).value));
      if (ids.some(v => v == null || v <= 0)) return toast('Une valeur est incorrecte.');
      toast('Règles enregistrées.');
      return update({ ...data, rules: { dayMax: ids[0], ampMax: ids[1], dailyRest: ids[2], weeklyRest: ids[3], maxConsec: Math.round(ids[4]), weekRef: ids[5] } });
    }
    case 'leaveset': { const dl = $('#dl').value; if (!dl) return toast('Date incorrecte.'); toast('Enregistré.'); return update({ ...data, deadline: L.fromIso(dl), cpCredit: $('#cc').value }); }
    case 'export': {
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' }), u = URL.createObjectURL(blob), a2 = document.createElement('a');
      a2.href = u; a2.download = `mon-cycle-sauvegarde-${L.iso(t)}.json`; document.body.appendChild(a2); a2.click(); a2.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
      return;
    }
    case 'import': return pickFile('application/json,.json', async f => {
      try { const v = JSON.parse(await f.text()); if (!v || !Array.isArray(v.shifts) || !v.rotation) throw 0; if (!confirm("Restaurer ? Les données de cette sauvegarde remplaceront toutes celles de l'appli.")) return; update({ ...L.newData(), ...v }); toast('Sauvegarde restaurée.'); }
      catch { toast("Ce fichier n'est pas une sauvegarde Mon Cycle."); }
    });
    case 'clear-octime': if (confirm("Effacer tous les jours repris du planning ?")) update({ ...data, octime: {} }); return;
    case 'wipe': if (confirm("Tout effacer ? Postes, roulement, plannings, CP posés, bulletins et réglages seront supprimés. Impossible de revenir en arrière.")) { pick = null; update(L.newData()); } return;
  }
}

// Les changements d'un poste (code, horaires, pause) sont enregistrés quand on quitte la case.
document.addEventListener('change', e => {
  const s = e.target.dataset?.s;
  if (s) {
    const [i, f] = s.split(':'), sh = { ...data.shifts[+i] }, v = e.target.value.trim();
    if (f === 'code') {
      if (!v || ['R', 'CP', 'FORM', 'STCP'].includes(v.toUpperCase()) || data.shifts.some((o, j) => j !== +i && o.code === v)) { toast('Code déjà pris ou réservé.'); return render(); }
      const old = sh.code; sh.code = v;
      const days = data.rotation.days.map(c => c === old ? v : c);
      return update({ ...data, shifts: data.shifts.map((o, j) => j === +i ? sh : o), rotation: { ...data.rotation, days } });
    }
    if (f === 'pause') { const p = parseInt(v, 10); if (!(p >= 0 && p <= 600)) { toast('Pause incorrecte.'); return render(); } sh.pause = p; }
    else { const m = L.parseHm(v); if (m == null) { toast('Heure incorrecte (format 07:00).'); return render(); } sh[f] = m; }
    return update({ ...data, shifts: data.shifts.map((o, j) => j === +i ? sh : o) });
  }
  if (e.target.dataset.ab) return update({ ...data, absences: { ...data.absences, [e.target.dataset.ab]: e.target.value } });
  if (e.target.id === 'rs' && e.target.value) { const start = L.fromIso(e.target.value); return update({ ...data, rotation: Object.keys(data.octime).length ? L.restarted(data.rotation, start) : { ...data.rotation, start } }); }
  if (e.target.id === 'rw') { const w = parseInt(e.target.value, 10); if (w >= 1 && w <= 12) return update({ ...data, rotation: L.resized(data.rotation, w) }); }
});

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  if (el.tagName === 'INPUT') { act(el.dataset.a, el); return; }
  e.preventDefault();
  act(el.dataset.a, el);
});

// ---------- Rendu ----------
const TABS = [['home', 'Accueil', '⌂'], ['calendar', 'Calendrier', '▦'], ['leave', 'Congés', '☀'], ['pay', 'Paie', '€'], ['settings', 'Réglages', '⚙']];
function render() {
  const screens = { home, calendar, leave, pay, settings };
  $('#title').textContent = tab === 'home' ? `Mon Cycle · v${L.VERSION}` : TABS.find(t => t[0] === tab)[1];
  $('#main').innerHTML = screens[tab]();
  $('#nav').innerHTML = TABS.map(([id, name, icon]) => `<button data-a="tab:${id}" class="${tab === id ? 'sel' : ''}" aria-current="${tab === id}"><span class="ic">${icon}</span>${name}</button>`).join('');
}
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
