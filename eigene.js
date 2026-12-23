/* Gipfelform – eigene, spontane Trainings: anlegen, auswählen, durchführen (v1.7). Nutzt Helfer aus app.js. */
'use strict';

/* S.mine: [{ id, name, min, note, items: [{ ex, s, r, kg, rest }] }] · S.myEx: { my_…: { n, c, kg } } selbst benannte Übungen
   Einheiten-Key: "m-<Trainings-ID>-x<Zeitstempel>". Der Entwurf trägt eine Kopie der Übungen, spätere Änderungen am Training stören nicht. */
function regMyEx() {
  Object.entries(S.myEx || {}).forEach(([k, e]) => {
    if (EX[k]) return;
    EX[k] = { n: e.n, c: CATS[e.c] ? e.c : 'kraft', m: 'Eigene Übung', inc: e.kg ? 2.5 : 0, yt: e.n + ' Übung richtig', cues: ['Selbst angelegte Übung: Die Ausführung zeigt die Videosuche'] };
    ALT[k] = ['', ''];
  });
}
const mineById = id => (S.mine || []).find(t => String(t.id) === String(id)) || null;
const isMineKey = k => /^m-\d+-x\d+$/.test(String(k || ''));
function mineMin(items) { // grobe Dauer: Sätze × (45 s + Pause), Zeitangaben in Minuten zählen voll
  const sec = (items || []).reduce((a, i) => { const m = String(i.r || '').match(/(\d+)\s*min/i); return a + (i.s || 1) * ((m ? m[1] * 60 : 45) + (i.rest || 0)); }, 0);
  return Math.max(10, Math.round((sec / 60 + 5) / 5) * 5);
}
function mineTpl(t) { return { title: t.name || 'Eigenes Training', focus: 'Eigenes Training', min: mineMin(t.items), blocks: [{ t: 'strength', name: 'Übungen', items: clone(t.items || []) }] }; }
function mineSession(key) {
  const m = String(key || '').match(/^m-(\d+)-x(\d+)$/); if (!m) return null;
  const d = S.drafts[key], t = mineById(m[1]), tpl = d && d.tpl ? d.tpl : t ? mineTpl(t) : null; if (!tpl) return null;
  const date = new Date(Number(m[2])), w = Math.max(1, weekOf(date));
  return { key, extra: true, mine: true, tid: m[1], optional: true, week: w, slot: 'mine', kind: 'gym', tpl, title: tpl.title, date: iso(date), skipped: false, covered: null, done: S.sessions.some(x => x.key === key) };
}
const exMissing = k => exEquip(k).some(x => (S.settings.noEquip || []).includes(x));
function defItem(k) {
  const e = EX[k] || {}, last = lastPerf(k), base = { ex: k, s: 3, r: '10-12', kg: null, rest: 75 };
  if (e.c === 'cardio') Object.assign(base, { s: 1, r: '10 min', rest: 0 });
  else if (e.c === 'mobility') Object.assign(base, { s: 1, r: '60 s', rest: 0 });
  else if (e.c === 'core') Object.assign(base, { r: /plank|hold/.test(k) ? '30 s' : '12', rest: 45 });
  if (last && last.r) { base.s = last.planned || base.s; base.r = last.r; }
  return base;
}

/* ---------- Übersicht: neu anlegen oder auswählen ---------- */
function vMine() {
  const keep = (S.mine || []).filter(t => (t.items || []).length || t.name);
  if (keep.length !== (S.mine || []).length) { S.mine = keep; save(); }
  let h = '<div class="pagehead"><a class="back" href="#heute">‹ Heute</a><h1>Eigenes Training</h1><p class="muted">Spontan etwas anderes gemacht? Neu zusammenstellen oder ein gespeichertes starten. Zählt voll in Verlauf und Wochenbelastung.</p></div>' +
    '<button class="btn primary block big" data-act="mnew">' + ICON.plus + ' Neues Training erstellen</button>';
  const begun = Object.keys(S.drafts).filter(isMineKey).map(mineSession).filter(Boolean);
  if (begun.length) h += '<h2 class="sec">Begonnen</h2>' + begun.map(s => sessionCard(s, 'weitermachen')).join('');
  h += '<h2 class="sec">Meine Trainings</h2>';
  const io = '<details class="card" data-id="mineio"><summary>Trainings importieren oder exportieren</summary><p class="small muted">Zum Übertragen zwischen Claude-Version und Handy-App. Beim Import kommt nur dazu, was noch fehlt. Vorhandenes bleibt unverändert.</p><div class="row"><label class="btn">Importieren<input type="file" accept="application/json,.json" id="mineFile" hidden></label>' + (keep.length ? '<button class="btn" data-act="mexport">Exportieren</button>' : '') + '</div></details>';
  if (!keep.length) return h + io + '<p class="card muted">Noch keins gespeichert. Alles, was du hier erstellst, bleibt in dieser Liste und lässt sich jederzeit wieder starten.</p>';
  const uses = t => S.sessions.filter(r => r.mine && String(r.tid) === String(t.id));
  return h + [...keep].sort((a, b) => b.id - a.id).map(t => {
    const u = uses(t), last = u.length ? u[u.length - 1].date : null, n = (t.items || []).length;
    return '<section class="card"><div class="bh"><h3>' + esc(t.name || 'Ohne Namen') + '</h3><span class="badge">' + n + (n === 1 ? ' Übung' : ' Übungen') + '</span></div>' +
      '<p class="small muted">' + esc((t.items || []).map(i => (EX[i.ex] || { n: i.ex }).n).join(' · ')) + '</p>' +
      '<p class="small muted">ca. ' + mineMin(t.items) + ' min' + (last ? ' · ' + u.length + '× gemacht, zuletzt ' + fmtDate(parseISO(last)) : '') + '</p>' +
      '<div class="row"><button class="btn primary" data-act="mstart" data-id="' + t.id + '"' + (n ? '' : ' disabled') + '>' + ICON.play + ' Starten</button><a class="btn" href="' + link('training', t.id) + '">Bearbeiten</a></div></section>';
  }).join('') + io;
}

/* ---------- Bearbeiten ---------- */
function vMineEdit(id) {
  const t = mineById(id); if (!t) return '<p class="card">Training nicht gefunden. <a href="#mein">Zurück</a></p>';
  const f = (i, k, label, mode, v, ph) => '<label class="fld v"><span>' + label + '</span><input class="in" type="text" inputmode="' + mode + '" data-mi="' + t.id + '" data-i="' + i + '" data-f="' + k + '" value="' + esc(v ?? '') + '" placeholder="' + (ph || '') + '"></label>';
  let h = '<div class="pagehead"><a class="back" href="#mein">‹ Eigene Trainings</a><h1>Training bearbeiten</h1></div>' +
    '<section class="card"><label class="fld v"><span>Name</span><input class="in" type="text" data-mname="' + t.id + '" value="' + esc(t.name) + '" placeholder="z. B. Oberkörper spontan"></label></section>';
  h += (t.items || []).map((it, i) => '<section class="card mitem"><div class="mhead">' + thumb(it.ex) + '<button class="link" data-act="ex" data-ex="' + it.ex + '">' + esc((EX[it.ex] || { n: it.ex }).n) + '</button>' +
    '<button class="swapbtn" data-act="mup" data-id="' + t.id + '" data-i="' + i + '" aria-label="Nach oben"' + (i ? '' : ' disabled') + '>↑</button>' +
    '<button class="swapbtn" data-act="mdel" data-id="' + t.id + '" data-i="' + i + '" aria-label="Übung entfernen">✕</button></div>' +
    (exMissing(it.ex) ? '<p class="small note yellow">Braucht Gerät, das bei dir fehlt: ' + esc(exEquipText(it.ex)) + '</p>' : '') +
    '<div class="mgrid">' + f(i, 's', 'Sätze', 'numeric', it.s) + f(i, 'r', 'Wdh / Zeit', 'text', it.r, '10-12') + f(i, 'kg', perSide(it.ex) ? 'kg/Seite' : 'kg', 'decimal', it.kg, 'frei') + f(i, 'rest', 'Pause s', 'numeric', it.rest) + '</div></section>').join('');
  if (!(t.items || []).length) h += '<p class="card muted">Noch keine Übungen.</p>';
  return h + '<button class="btn block addbtn" data-act="mpick" data-id="' + t.id + '">' + ICON.plus + ' Übung hinzufügen</button>' +
    '<button class="btn primary block big" data-act="mstart" data-id="' + t.id + '"' + ((t.items || []).length ? '' : ' disabled') + '>' + ICON.play + ' Training starten</button>' +
    '<p class="small muted">Wird automatisch gespeichert. Schon trainiert? Starten, Sätze abhaken und unten das Datum einstellen.</p>' +
    '<button class="btn danger small" data-act="mdrop" data-id="' + t.id + '">Training löschen</button>';
}

/* ---------- Übungsauswahl ---------- */
let PICK = { id: null, key: null, q: '', c: '', n: 0 };
function openPick(o) {
  PICK = Object.assign({ id: null, key: null, q: '', c: '', n: 0 }, o);
  modal('<h2>Übung hinzufügen</h2><input class="in search" id="pickq" type="search" placeholder="Suchen, z. B. Latzug" autocomplete="off"><div class="chips" id="pickCats"></div><div id="pickList"></div><button class="btn primary block pickdone" data-act="mpickdone">Fertig</button>');
  renderPick();
}
function pickItems() { const s = PICK.key && mineSession(PICK.key), t = mineById(PICK.id); return s ? s.tpl.blocks[0].items : t ? t.items : []; }
function renderPick() {
  const el = $('#pickList'); if (!el) return;
  $('#pickCats').innerHTML = [['', 'Alle']].concat(Object.entries(CATS)).map(([k, v]) => '<button class="chip ' + (PICK.c === k ? 'on' : '') + '" data-act="mcat" data-c="' + k + '">' + v + '</button>').join('');
  const words = PICK.q.toLowerCase().trim().split(/\s+/).filter(Boolean), used = {}, inT = new Set(pickItems().map(i => i.ex));
  S.sessions.forEach(r => (r.items || []).forEach(i => { if ((i.sets || []).some(z => z.done)) used[i.ex] = (used[i.ex] || 0) + 1; }));
  let list = Object.keys(EX).filter(k => (!PICK.c || EX[k].c === PICK.c) && words.every(w => (EX[k].n + ' ' + EX[k].m).toLowerCase().includes(w)) && !exMissing(k));
  list.sort((a, b) => (used[b] || 0) - (used[a] || 0) || EX[a].n.localeCompare(EX[b].n, 'de'));
  const more = list.length - 60; list = list.slice(0, 60);
  el.innerHTML = (PICK.q.trim() ? '<button class="libitem" data-act="mcustom"><span class="thumb ph">' + ICON.plus + '</span><span><b>„' + esc(PICK.q.trim()) + '“ als eigene Übung</b><small>wenn sie in der Liste fehlt</small></span></button>' : '') +
    list.map(k => '<button class="libitem" data-act="madd" data-ex="' + k + '">' + thumb(k) + '<span><b>' + esc(EX[k].n) + '</b><small>' + (inT.has(k) ? '<i class="atag">✓ im Training</i> · ' : '') + esc(EX[k].m) + '</small></span></button>').join('') +
    (more > 0 ? '<p class="small muted">' + more + ' weitere, bitte suchen.</p>' : '');
}
function addPicked(k) {
  const it = defItem(k);
  if (PICK.key) { // während des Trainings: in die laufende Einheit und in das gespeicherte Training
    const s = mineSession(PICK.key); if (!s) return; const d = getD(PICK.key, true);
    d.tpl = d.tpl || s.tpl; d.tpl.blocks[0].items.push(it); d.tpl.min = mineMin(d.tpl.blocks[0].items);
    const t = mineById(s.tid); if (t) t.items.push(clone(it));
  } else { const t = mineById(PICK.id); if (!t) return; t.items.push(it); }
  PICK.n++; save(); renderPick(); toast('Hinzugefügt: ' + EX[k].n);
}

/* ---------- Abschluss-Angaben in der Einheit ---------- */
function mineOpenPlan(date) {
  const w = weekOf(parseISO(date)); if (w < 1) return [];
  return weekSessions(w).filter(s => s.kind === 'gym' && !s.done && !s.skipped);
}
function mineDur(d, ses) { // echte Dauer seit Start, wenn plausibel
  if (d && d.dur) return d.dur;
  const m = d && d.started && !(d.date && d.date !== iso(today())) ? Math.round((Date.now() - new Date(d.started)) / 6e4) : 0;
  return m >= 15 && m <= 180 ? m : ses.tpl.min;
}
function mineFinishHTML(key, d) {
  const date = (d && d.date) || iso(today()), plan = mineOpenPlan(date), as = d && d.as;
  return '<div class="grid2"><label class="fld v"><span>Datum</span><input class="in" type="date" max="' + iso(today()) + '" data-md="date" data-k="' + key + '" value="' + date + '"></label>' +
    '<label class="fld v"><span>Dauer in Minuten</span><input class="in" type="text" inputmode="numeric" data-md="dur" data-k="' + key + '" value="' + esc((d && d.dur) || '') + '" placeholder="automatisch"></label></div>' +
    '<label class="fld v mt"><span>Zählt als</span><select class="in" data-md="as" data-k="' + key + '"><option value="">Zusätzliches Training</option>' +
    plan.map(p => '<option value="' + p.key + '"' + (as === p.key ? ' selected' : '') + '>' + SLOT_LABEL[p.slot] + ' (statt „' + esc(p.title) + '“)</option>').join('') + '</select></label>';
}

/* ---------- Übertragen zwischen Claude-Version und Handy-App: ergänzt nur, überschreibt nie ---------- */
function exportMine() {
  const items = S.mine.flatMap(t => t.items || []).concat(S.sessions.filter(r => r.mine).flatMap(r => r.items || [])), my = {};
  items.forEach(i => { if (S.myEx && S.myEx[i.ex]) my[i.ex] = S.myEx[i.ex]; });
  return saveJson(JSON.stringify({ typ: 'gipfelform-trainings', v: 1, mine: S.mine, myEx: my, sessions: S.sessions.filter(r => r.mine) }, null, 1), 'gipfelform-trainings-' + iso(today()) + '.json');
}
function mergeMine(o) { // liest nur bekannte Felder, Rückgabe: Anzahl neuer Trainings und Einheiten
  const txt = (v, n) => String(v ?? '').slice(0, n), nn = v => Number.isFinite(v) && v >= 0 ? v : null, int = (v, a, b, d) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d;
  Object.entries(o.myEx || {}).forEach(([k, e]) => { if (/^my_\d+$/.test(k) && e && e.n && !(S.myEx || {})[k]) { S.myEx = S.myEx || {}; S.myEx[k] = { n: txt(e.n, 60), c: CATS[e.c] ? e.c : 'kraft', kg: !!e.kg }; } });
  regMyEx();
  const known = i => i && Object.prototype.hasOwnProperty.call(EX, i.ex); let t = 0, u = 0;
  (o.mine || []).forEach(x => {
    const id = Number(x && x.id); if (!Number.isSafeInteger(id) || id <= 0 || mineById(id)) return;
    const items = (x.items || []).filter(known).map(i => { const r = { ex: i.ex, s: int(i.s, 1, 12, 3), r: txt(i.r, 40) || '10', kg: nn(i.kg), rest: int(i.rest, 0, 600, 60) }; if (i.note) r.note = txt(i.note, 200); return r; });
    if (items.length) { S.mine.push({ id, name: txt(x.name, 80) || 'Eigenes Training', items }); t++; }
  });
  const neu = (o.sessions || []).filter(r => r && r.mine && Number.isSafeInteger(r.ts) && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && !S.sessions.some(z => z.ts === r.ts)).map(r => {
    const tid = String(Number(r.tid) || 0), key = 'm-' + tid + '-x' + r.ts;
    return { key, origKey: key, mine: true, extra: true, tid, week: weekOf(parseISO(r.date)), slot: 'mine', kind: 'gym', title: txt(r.title, 80), date: r.date, ts: r.ts, phase: int(r.phase, 1, 4, 1), rpe: nn(r.rpe), note: txt(r.note, 500), dur: int(r.dur, 1, 600, 60), blocks: [],
      items: (r.items || []).filter(known).map(i => { const n = { ex: i.ex, r: txt(i.r, 40), s: int(i.s, 1, 12, 3), sets: (i.sets || []).slice(0, 20).map(z => { const q = { done: !!z.done }; ['kg', 'reps'].forEach(f => { if (nn(z[f]) != null) q[f] = z[f]; }); return q; }) }; if (i.ps) n.ps = true; return n; }) };
  });
  u = neu.length; S.sessions = S.sessions.concat(normSessions(neu)).sort((a, b) => a.ts - b.ts);
  return { t, u };
}
function importMine(file) {
  const r = new FileReader();
  r.onload = () => {
    let o; try { o = JSON.parse(r.result); if (!o || !Array.isArray(o.mine)) throw new Error('Format'); } catch (e) { toast('Datei enthält keine Trainings'); return; }
    const n = mergeMine(o); if (n.t || n.u) save(); refresh();
    toast(n.t || n.u ? n.t + ' Trainings' + (n.u ? ' und ' + n.u + ' Einheiten' : '') + ' importiert' : 'Alles schon vorhanden');
  };
  r.readAsText(file);
}

const MINE_ACT = {
  mexport: () => exportMine(),
  mnew: () => { const id = Date.now(); S.mine = (S.mine || []).concat({ id, name: 'Training vom ' + fmtDate(today()), items: [] }); save(); location.hash = link('training', id); },
  mpick: el => openPick(el.dataset.k ? { key: el.dataset.k } : { id: el.dataset.id }),
  mpickdone: () => { closeModal(); refresh(); },
  mcat: el => { PICK.c = el.dataset.c; renderPick(); },
  madd: el => addPicked(el.dataset.ex),
  mcustom: () => {
    const n = PICK.q.trim().slice(0, 60); if (!n) return;
    const same = Object.keys(EX).find(k => EX[k].n.toLowerCase() === n.toLowerCase());
    if (same) { addPicked(same); return; }
    const k = 'my_' + Date.now(); S.myEx = S.myEx || {}; S.myEx[k] = { n, c: PICK.c || 'kraft', kg: !PICK.c || PICK.c === 'kraft' || PICK.c === 'athletik' };
    regMyEx(); addPicked(k);
  },
  mup: el => { const t = mineById(el.dataset.id), i = Number(el.dataset.i); if (!t || i < 1) return; t.items.splice(i - 1, 0, t.items.splice(i, 1)[0]); save(); refresh(); },
  mdel: el => { const t = mineById(el.dataset.id); if (!t) return; t.items.splice(Number(el.dataset.i), 1); save(); refresh(); },
  mdrop: async el => {
    if (!await uiConfirm('Dieses Training aus deiner Liste löschen? Bereits gespeicherte Einheiten bleiben im Verlauf.', 'Löschen', true)) return;
    S.mine = S.mine.filter(t => String(t.id) !== el.dataset.id); save(); location.hash = '#mein';
  },
  mstart: el => {
    const t = mineById(el.dataset.id); if (!t || !t.items.length) return;
    const key = 'm-' + t.id + '-x' + Date.now(); getD(key, true).tpl = mineTpl(t); save(); location.hash = link('s', key);
  },
  mdiscard: async el => {
    if (!await uiConfirm('Dieses begonnene Training verwerfen? Abgehakte Sätze gehen verloren.', 'Verwerfen', true)) return;
    delete S.drafts[el.dataset.k]; delete S.overrides[el.dataset.k]; save(); location.hash = '#mein';
  }
};
function mineChange(el) { // true = erledigt
  if (el.dataset.mname) { const t = mineById(el.dataset.mname); if (t) { t.name = el.value.trim().slice(0, 80) || 'Eigenes Training'; save(); } return true; }
  if (el.dataset.mi) {
    const t = mineById(el.dataset.mi), it = t && t.items[Number(el.dataset.i)], f = el.dataset.f; if (!it) return true;
    if (f === 'r') it.r = el.value.trim() || '10'; else if (f === 'kg') it.kg = toNum(el.value);
    else if (f === 's') it.s = Math.max(1, Math.min(12, Math.round(toNum(el.value) || 1))); else it.rest = Math.max(0, Math.min(600, Math.round(toNum(el.value) || 0)));
    el.value = it[f] ?? ''; save(); return true;
  }
  if (el.dataset.md) {
    const d = getD(el.dataset.k, true), f = el.dataset.md;
    if (f === 'dur') { const v = toNum(el.value); d.dur = v > 0 ? Math.min(600, Math.round(v)) : null; el.value = d.dur || ''; }
    else if (f === 'date') { d.date = /^\d{4}-\d{2}-\d{2}$/.test(el.value) && el.value <= iso(today()) ? el.value : null; d.as = ''; }
    else d.as = el.value;
    save(); if (f === 'date') refresh(); return true;
  }
  return false;
}

/* ---------- Langhantel: Gewicht pro Seite, ohne Stange (v1.8) ----------
   Wert = Gewicht der Stange in kg; null = Stange unbekannt (Multipresse, SZ), dann zählen nur die Scheiben. */
const BAR = { back_squat: 20, front_squat: 20, rdl: 20, deadlift: 20, hip_thrust: 20, sumo_deadlift: 20, good_morning: 20, bench_press: 20, overhead_press: 20,
  barbell_row: 20, barbell_lunge: 20, close_grip_bench: 20, incline_bench_bb: 20,
  trap_bar_deadlift: null, smith_squat: null, bulgarian_split_squat_smith: null, bench_press_smith: null, incline_bench_smith: null, shoulder_press_smith: null, row_smith: null, calf_raise_smith: null,
  ez_curl: null, skull_crusher: null, preacher_curl_ez: null };
Object.keys(BAR).forEach(k => { if (EX[k]) EX[k].inc = Math.max(1.25, EX[k].inc / 2); });
const perSide = ex => ex in BAR;
const kgTotal = (ex, kg) => perSide(ex) ? (BAR[ex] || 0) + 2 * (kg || 0) : (kg || 0);
const kgFromTotal = (ex, t) => perSide(ex) ? Math.max(0, (t - (BAR[ex] || 0)) / 2) : t;
const kgUnit = ex => perSide(ex) ? 'kg/Seite' : 'kg';
const hasLoad = (ex, z) => z.kg > 0 || (perSide(ex) && z.kg === 0); // 0 pro Seite = leere Stange
const kgTxt = (ex, z) => !hasLoad(ex, z) ? '' : z.kg === 0 ? 'leere Stange × ' : num(z.kg, 2) + ' ' + kgUnit(ex) + ' × ';
/* Alte Einträge (Gesamtgewicht) einmalig umrechnen. ps = schon pro Seite. Unter 20 kg kann es kein Gesamtgewicht sein. Der alte Wert bleibt in kgGes. */
function toSide(ex, sets) { (sets || []).forEach(z => { if (z && BAR[ex] && z.kg >= BAR[ex]) { z.kgGes = z.kg; z.kg = kgFromTotal(ex, z.kg); } }); }
function normSessions(list) {
  (list || []).forEach(s => (s.items || []).forEach(i => { if (perSide(i.ex) && !i.ps) { toSide(i.ex, i.sets); i.ps = true; } }));
  return list;
}
function normDrafts() {
  Object.entries(S.drafts || {}).forEach(([k, d]) => {
    if (d.ps) return; d.ps = true; const ses = sessionByKey(k); if (!ses || !ses.tpl.blocks) return;
    Object.entries(d.b || {}).forEach(([p, b]) => { const [bi, ii] = p.split('.').map(Number), bl = ses.tpl.blocks[bi], it = bl && bl.items && bl.items[ii]; if (it && b.sets) toSide(itemFor(k, bi, ii, it).ex, b.sets); });
  });
}
