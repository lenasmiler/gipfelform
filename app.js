/* Gipfelform – App-Logik (Vanilla JS, keine Abhängigkeiten) */
'use strict';

const APP_VERSION = '2.0.2';
const LS_KEY = 'gipfelform.v1';
// Läuft die App als Claude-Artefakt (Sandbox, Speicher in Claude, Coach) oder eigenständig (GitHub Pages)?
function inArtifact() {
  if (window.claude && typeof window.claude.use === 'function') return true;
  try { return window.top !== window && !/(github\.io|localhost|127\.0\.0\.1)$/.test(location.hostname); } catch (e) { return true; }
}
function link(name, arg) { return '#' + name + (arg != null && arg !== '' ? '-' + arg : ''); }
const DAY_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const DAY_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const SLOT_LABEL = { gymA: 'Studio A', gymB: 'Studio B', gymC: 'Studio C / Wochenende', run1: 'Lauf 1 (Hauptlauf)', run2: 'Lauf 2 (optional)' };

/* ================= Helfer ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d = 1) => (v == null || v === '' || isNaN(v)) ? '–' : Number(v).toLocaleString('de-DE', { maximumFractionDigits: d });
const DAY_MS = 864e5;
function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function parseISO(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function today() { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
function monday(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addDays(x, -((x.getDay() + 6) % 7)); }
function fmtDate(d, o) { return d.toLocaleDateString('de-DE', o || { day: '2-digit', month: '2-digit' }); }
function mmss(sec) { sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60), s = sec % 60; return m + ':' + String(s).padStart(2, '0'); }
function parseTime(v) { v = String(v).trim(); if (v.includes(':')) { const [m, s] = v.split(':').map(Number); return (m || 0) * 60 + (s || 0); } return Number(v) || 0; }
function ord(day) { return (day + 6) % 7; } // Mo=0 … So=6
function roundTo(x, step) { return Math.round(x / step) * step; }
function toNum(v) { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return isNaN(n) ? null : n; }

/* ================= Speicher ================= */
function defaults() {
  return {
    v: 1,
    settings: {
      startDate: iso(monday(today())),
      days: { gymA: 2, gymB: 4, gymC: 0, run1: 'flex', run2: 0 },
      birthYear: 1999, hfmax: null, hfrest: null, zoneMode: 'auto', zones: null,
      vdot: null, sound: true, loud: 3, vibrate: true, voice: false, theme: 'auto', metronome: 170, dbImages: true,
      icu: { key: '' },
      noEquip: [], // Geräte, die fehlen (Alternativen-Suche blendet Übungen damit aus)
      cycle: { starts: [], len: 28, per: 5, auto: true, hormonal: false }, // Zyklus: Starttage der Perioden
      coachProfile: '' // leer = Vorgabe aus profil.js (liegt nur im privaten Artefakt, nicht im öffentlichen Repo)
    },
    icuSent: {}, overrides: {}, chat: [],
    tf: {
      interval: { prep: 10, work: 40, rest: 20, rounds: 3, roundRest: 60, stations: '' },
      emom: { interval: 60, rounds: 12, stations: '' },
      amrap: { minutes: 12 },
      tabata: { prep: 10, work: 20, rest: 10, rounds: 8 },
      stopwatch: { cap: 0 }
    },
    sessions: [], drafts: {}, daily: {}, shin: {}, vo2: [], presets: [],
    mine: [], myEx: {}, // eigene Trainings und selbst benannte Übungen
    hist: [], bw: [], body: null, lognotes: {} // Logbuch: importierte Trainingstage (Gymky), Körpergewicht, Körperwerte, Tagesnotizen
  };
}
function deepMerge(base, o) {
  for (const k in o) {
    if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) base[k] = deepMerge(base[k], o[k]);
    else base[k] = o[k];
  }
  return base;
}
function load() {
  try { const raw = localStorage.getItem(LS_KEY); if (raw) { const st = deepMerge(defaults(), JSON.parse(raw)); normSessions(st.sessions); return st; } } catch (e) { /* leer starten */ }
  return defaults();
}
let S = load();
function cacheLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
function save() {
  const ok = cacheLocal();
  if (inArtifact()) { schedulePersist(); return; }
  if (!ok) toast('Speichern fehlgeschlagen. Bitte Backup exportieren.');
}

/* ================= Speicher in Claude (Artefakt-Version) =================
   Privat pro Person unter data/users/<id>: ein Dokument "state" (Einstellungen, Entwürfe, Anpassungen, Chat),
   je Monat "log_JJJJ-MM" (Einheiten) und "days_JJJJ-MM" (5-min-Programm, Schienbein-Werte). */
const CLOUD = { db: null, uid: null, ready: false, timedOut: false, status: '', last: {}, writing: {}, dirty: {}, timer: null, t0: Date.now() };
let SAMPLE = null, DOWNLOADS = null, LOADING = false;
const clone = o => JSON.parse(JSON.stringify(o));
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function docsFromState(st) {
  const docs = { state: { v: 1, settings: st.settings, tf: st.tf, presets: st.presets, mine: st.mine, myEx: st.myEx, drafts: st.drafts, overrides: st.overrides, icuSent: st.icuSent, vo2: st.vo2, chat: st.chat, bw: st.bw, body: st.body, lognotes: st.lognotes } };
  st.sessions.forEach(s => { const id = 'log_' + String(s.date).slice(0, 7); (docs[id] = docs[id] || { sessions: [] }).sessions.push(s); });
  st.hist.forEach(h => { const id = 'hist_' + String(h.date).slice(0, 7); (docs[id] = docs[id] || { hist: [] }).hist.push(h); });
  ['daily', 'shin'].forEach(f => Object.entries(st[f]).forEach(([d, v]) => { const id = 'days_' + d.slice(0, 7); (docs[id] = docs[id] || { daily: {}, shin: {} })[f][d] = v; }));
  return docs;
}
function emptyDoc(id) { return id.startsWith('log_') ? { sessions: [] } : id.startsWith('hist_') ? { hist: [] } : id.startsWith('days_') ? { daily: {}, shin: {} } : null; }
function applyDoc(st, id, data) {
  data = clone(data || {});
  if (id === 'state') {
    const base = deepMerge(defaults(), data);
    Object.keys(base).forEach(k => { if (!['sessions', 'daily', 'shin', 'hist'].includes(k)) st[k] = base[k]; });
  } else if (id.startsWith('hist_')) {
    const m = id.slice(5);
    st.hist = st.hist.filter(h => String(h.date).slice(0, 7) !== m).concat(data.hist || []).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  } else if (id.startsWith('log_')) {
    const m = id.slice(4);
    st.sessions = st.sessions.filter(s => String(s.date).slice(0, 7) !== m).concat(normSessions(data.sessions || [])).sort((a, b) => a.ts - b.ts);
  } else if (id.startsWith('days_')) {
    const m = id.slice(5);
    ['daily', 'shin'].forEach(f => { Object.keys(st[f]).forEach(k => { if (k.startsWith(m)) delete st[f][k]; }); Object.assign(st[f], data[f] || {}); });
  }
}
function stateFromDocs(docs) { const st = defaults(); Object.entries(docs).forEach(([id, d]) => applyDoc(st, id, d)); return st; }
function hasUserData(st) { return st.sessions.length || st.hist.length || st.bw.length ||Object.keys(st.daily).length || Object.keys(st.shin).length || Object.keys(st.drafts).length || st.chat.length || st.mine.length; }
function mergeLocal(local) { // Änderungen aus der Zeit, als der Speicher noch nicht erreichbar war
  local.sessions.forEach(s => { if (s.ts >= CLOUD.t0 && !S.sessions.some(x => x.ts === s.ts)) S.sessions.push(s); });
  ['daily', 'shin'].forEach(f => Object.entries(local[f]).forEach(([d, v]) => { if (!(d in S[f])) S[f][d] = v; }));
  local.mine.forEach(t => { if (t.id >= CLOUD.t0 && !S.mine.some(x => x.id === t.id)) S.mine.push(t); });
  S.myEx = Object.assign({}, local.myEx, S.myEx);
  Object.entries(local.drafts).forEach(([k, d]) => { const m = k.match(/-x(\d+)$/); if (m && Number(m[1]) >= CLOUD.t0 && !S.drafts[k]) S.drafts[k] = d; });
  local.chat.forEach(m => { if (m.ts >= CLOUD.t0 && !S.chat.some(x => x.ts === m.ts)) S.chat.push(m); });
}
function setCloud(status) {
  CLOUD.status = status;
  const el = $('#cloud'); if (!el) return;
  const txt = {
    lokal: 'Speicher in Claude nicht verfügbar: Daten bleiben nur in diesem Browser.',
    langsam: 'Daten noch nicht geladen. Änderungen werden abgeglichen, sobald die Verbindung steht.',
    fehler: 'Speichern in Claude fehlgeschlagen. Verbindung prüfen, die App versucht es weiter.',
    voll: 'Speicher voll. Bitte alte Einträge im Verlauf löschen.'
  }[status];
  el.textContent = txt || ''; el.hidden = !txt;
}
function schedulePersist() { clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(persistNow, 600); }
function persistNow() {
  if (!CLOUD.db || !CLOUD.ready) return;
  const docs = docsFromState(S);
  new Set([...Object.keys(docs), ...Object.keys(CLOUD.last)]).forEach(id => {
    const data = docs[id] || emptyDoc(id); if (!data) return;
    const json = stable(data); if (CLOUD.last[id] === json) return;
    writeDoc(id, data, json);
  });
}
async function writeDoc(id, data, json) {
  if (CLOUD.writing[id]) { CLOUD.dirty[id] = true; return; }
  CLOUD.writing[id] = true;
  const ref = CLOUD.db.collection('data/users/' + CLOUD.uid).doc(id);
  try { await ref.set(clone(data)); CLOUD.last[id] = json; setCloud('ok'); }
  catch (e) {
    const code = e && e.code;
    if (code === 'unavailable') {
      await new Promise(r => setTimeout(r, 800 + Math.random() * 1200));
      try { await ref.set(clone(data)); CLOUD.last[id] = json; setCloud('ok'); } catch (e2) { setCloud('fehler'); }
    } else if (code === 'quota_exceeded') setCloud('voll');
    else setCloud('fehler');
  }
  CLOUD.writing[id] = false;
  if (CLOUD.dirty[id]) { CLOUD.dirty[id] = false; persistNow(); }
}
function rerenderSafe() {
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && main().contains(a)) { a.addEventListener('blur', () => setTimeout(refresh, 50), { once: true }); return; }
  refresh();
}
function hideLoading() { if (LOADING) { LOADING = false; render(); } }
async function initCloud() {
  if (!inArtifact()) return;
  for (let i = 0; i < 30 && !(window.claude && window.claude.use); i++) await new Promise(r => setTimeout(r, 100));
  if (!(window.claude && window.claude.use)) { setCloud('lokal'); hideLoading(); return; }
  claude.use('sample').then(s => { SAMPLE = s || null; if (curRoute === 'coach') rerenderSafe(); }).catch(() => { SAMPLE = null; });
  claude.use('downloads').then(d => { DOWNLOADS = d || null; }).catch(() => { DOWNLOADS = null; });
  const giveUp = setTimeout(() => { if (!CLOUD.ready) { CLOUD.timedOut = true; setCloud('langsam'); hideLoading(); } }, 10000);
  let db = null, user = null, uid = null;
  try { [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); } catch (e) { /* ohne Speicher */ }
  try { uid = user ? await user.id() : null; } catch (e) { uid = null; }
  if (!db || !uid) { clearTimeout(giveUp); setCloud('lokal'); hideLoading(); return; }
  CLOUD.db = db; CLOUD.uid = uid;
  db.collection('data/users/' + uid).onSnapshot(snap => {
    if (!CLOUD.ready) {
      if (snap.metadata.fromCache) return; // auf die bestätigte Antwort warten
      clearTimeout(giveUp);
      const docs = {}; snap.docs.forEach(d => { if (d.exists) docs[d.id] = d.data(); });
      Object.entries(docs).forEach(([id, d]) => { CLOUD.last[id] = stable(d); });
      const local = S;
      if (Object.keys(docs).length) { S = stateFromDocs(docs); if (CLOUD.timedOut) mergeLocal(local); }
      else if (!hasUserData(local)) CLOUD.last.state = stable(docsFromState(local).state); // keine Startdaten speichern
      CLOUD.ready = true; setCloud('ok'); cacheLocal(); persistNow();
      if (LOADING) hideLoading(); else rerenderSafe();
      return;
    }
    const localDocs = docsFromState(S); let changed = false;
    snap.docs.forEach(d => {
      if (!d.exists || d.metadata.hasPendingWrites) return;
      const id = d.id, data = d.data(), json = stable(data);
      if (json === CLOUD.last[id] || CLOUD.writing[id]) return;
      const lj = localDocs[id] ? stable(localDocs[id]) : null;
      if (lj !== null && CLOUD.last[id] !== undefined && lj !== CLOUD.last[id]) return; // eigene ungespeicherte Änderung geht vor
      CLOUD.last[id] = json; applyDoc(S, id, data); changed = true;
    });
    if (changed) { cacheLocal(); if (!TM.running) rerenderSafe(); }
  }, () => { clearTimeout(giveUp); setCloud('fehler'); hideLoading(); });
}

/* ---------- Dialoge (Sandbox erlaubt kein confirm/prompt) ---------- */
function uiDialog(msg, opts = {}) {
  return new Promise(res => {
    const d = $('#dlg'), hasIn = opts.input != null;
    $('#dlgBody').innerHTML = '<p>' + esc(msg) + '</p>' + (hasIn ? '<input class="in" id="dlgIn" value="' + esc(opts.input) + '">' : '') +
      '<div class="row end"><button class="btn" id="dlgNo">' + esc(opts.no || 'Abbrechen') + '</button><button class="btn ' + (opts.danger ? 'danger' : 'primary') + '" id="dlgOk">' + esc(opts.ok || 'OK') + '</button></div>';
    d.hidden = false;
    const done = v => { d.hidden = true; $('#dlgBody').innerHTML = ''; res(v); };
    $('#dlgOk').onclick = () => done(hasIn ? $('#dlgIn').value : true);
    $('#dlgNo').onclick = () => done(hasIn ? null : false);
    if (hasIn) setTimeout(() => { const i = $('#dlgIn'); if (i) i.focus(); }, 50);
  });
}
const uiConfirm = (msg, ok, danger) => uiDialog(msg, { ok: ok || 'OK', danger });
const uiPrompt = (msg, def) => uiDialog(msg, { input: def || '', ok: 'Speichern' });

/* ================= Plan-Logik ================= */
function weekOf(date) { return Math.round((monday(date) - monday(parseISO(S.settings.startDate))) / (7 * DAY_MS)) + 1; }
function effWeek(w) { if (w < 1) return 1; if (w > 28) return 25 + ((w - 29) % 4); return w; }
function phaseOf(w) { const e = effWeek(w); return e <= 4 ? 1 : e <= 12 ? 2 : e <= 20 ? 3 : 4; }
function isDeload(w) { return effWeek(w) % 4 === 0; }
function isTestWeek(w) { return TEST_WEEKS.includes(effWeek(w)); }
function weekStart(w) { return addDays(monday(parseISO(S.settings.startDate)), (w - 1) * 7); }
function currentWeek() { return Math.max(1, weekOf(today())); }

function weekSessions(w) {
  const p = phaseOf(w), e = effWeek(w), g = GYM[p], rp = RUNPLAN[e];
  const list = [
    { slot: 'gymA', kind: 'gym', tpl: g.gymA, optional: !!g.gymA.optional },
    { slot: 'gymB', kind: 'gym', tpl: g.gymB, optional: !!g.gymB.optional },
    { slot: 'gymC', kind: g.gymC.outdoor ? 'outdoor' : 'gym', tpl: g.gymC, optional: true },
    { slot: 'run1', kind: rp.l1.outdoor ? 'outdoor' : 'run', tpl: rp.l1, optional: false },
    { slot: 'run2', kind: rp.l2.outdoor ? 'outdoor' : 'run', tpl: rp.l2, optional: true }
  ];
  list.forEach(s => {
    s.week = w; s.key = w + '-' + s.slot; s.day = S.settings.days[s.slot];
    s.date = s.day === 'flex' ? null : iso(addDays(weekStart(w), ord(s.day)));
    const ov = S.overrides && S.overrides[s.key];
    if (ov) {
      s.ov = ov;
      if (ov.date) s.date = ov.date;
      if (ov.skip) s.skipped = true;
      if (s.kind === 'run') {
        const min = ov.minuten || Math.round(runTotal(s.tpl));
        if (ov.ersatz === 'crosstrainer') s.tpl = altCross(min);
        else if (ov.ersatz === 'locker') s.tpl = R.easy(min);
        else if (ov.minuten && (s.tpl.type === 'easy' || s.tpl.type === 'long')) s.tpl = s.tpl.type === 'long' ? R.long(min) : R.easy(min);
      }
      if (s.kind === 'gym' && ov.ersatz === 'mobility') s.tpl = MOBILITY_TPL;
    }
    s.title = s.tpl.title;
    s.done = S.sessions.some(x => x.key === s.key);
    skiApply(s, w);
  });
  // Andere Sportarten decken optionale Einheiten ab: ≥ 45 min Ausdauer → Lauf 2, ≥ 45 min Kraft/Klettern → Studio C
  const extras = S.sessions.filter(r => ((r.kind === 'extra' && r.key.startsWith('x-')) || (r.mine && isMineKey(r.key))) && r.date && weekOf(parseISO(r.date)) === w);
  const cover = cat => { const rs = extras.filter(r => recCat(r) === cat); return rs.reduce((a, r) => a + recMin(r), 0) >= 45 ? [...new Set(rs.map(r => r.mine ? r.title : (SPORTS[r.sport] || SPORTS.sonst).n))].join(', ') : null; };
  const run2 = list.find(s => s.slot === 'run2'), gymC = list.find(s => s.slot === 'gymC');
  if (run2 && !run2.done && !run2.skipped) run2.covered = cover('ausdauer');
  if (gymC && !gymC.done && !gymC.skipped && gymC.kind === 'gym') gymC.covered = cover('kraft');
  return list;
}
function altCross(min) {
  return { type: 'cross', title: 'Crosstrainer/Rad ' + min + ' min (Ersatz)', steps: [{ l: 'Crosstrainer, Rad oder Rudern', min, z: '2' }],
    info: 'Ersatz für den Lauf: gleiche Wirkung auf die Ausdauer, keine Stoßbelastung für die Schienbeine.' };
}
const MOBILITY_TPL = { title: 'Mobility & Fuß (leichte Ersatzeinheit)', focus: 'Statt Krafttraining: Beweglichkeit, Fuß, Rücken', min: 30, blocks: [
  { t: 'routine', id: 'daily_a' }, { t: 'routine', id: 'daily_b' }, { t: 'routine', id: 'daily_c' }, { t: 'routine', id: 'gym_post' }] };
function nearSessions(w) { return [w - 1, w, w + 1].filter(x => x >= 1).flatMap(x => weekSessions(x)); }
function ovText(s) {
  const ov = s.ov; if (!ov) return '';
  const p = [];
  if (ov.skip) p.push('Ausgelassen');
  if (ov.date) p.push('Verschoben auf ' + fmtDate(parseISO(ov.date), { weekday: 'long', day: '2-digit', month: '2-digit' }));
  if (ov.ersatz) p.push({ crosstrainer: 'Ersatz: Crosstrainer/Rad', locker: 'Ersatz: lockerer Lauf', mobility: 'Ersatz: Mobility statt Kraft', kurz: 'Kurzversion (ohne Conditioning)' }[ov.ersatz] || '');
  if (ov.minuten) p.push(ov.minuten + ' min');
  if (ov.umfang) p.push(Math.round(ov.umfang * 100) + ' % der Sätze');
  const nsw = ov.swap ? Object.keys(ov.swap).length : 0;
  if (nsw) p.push(nsw + (nsw === 1 ? ' Übung getauscht' : ' Übungen getauscht'));
  return p.filter(Boolean).join(' · ') + (ov.note ? (p.length ? '. ' : '') + ov.note : '');
}
function sessionByKey(key) {
  if (isMineKey(key)) return mineSession(key);
  const m = String(key || '').match(/^(\d+)-([A-Za-z0-9]+)(?:-x(\d+))?$/); if (!m) return null;
  const w = Number(m[1]), slot = m[2], xid = m[3];
  if (!w) return null;
  const base = weekSessions(w).find(s => s.slot === slot) || null;
  if (!base || !xid) return base;
  // zusätzliche (spontane) Einheit nach Plan-Vorlage: "5-gymA-x1765…"
  const tpl = baseTpl(w, slot);
  return Object.assign({}, base, { key, extra: true, optional: true, tpl, title: tpl.title + ' (zusätzlich)', ov: undefined, skipped: false, covered: null,
    kind: tpl.outdoor ? 'outdoor' : base.kind, date: iso(new Date(Number(xid))), done: S.sessions.some(x => x.key === key) });
}
function dose(d, phase) {
  if (typeof d === 'string') return d;
  let best = null;
  Object.keys(d).map(Number).sort((a, b) => a - b).forEach(k => { if (k <= phase) best = d[k]; });
  return best ?? d[Object.keys(d)[0]];
}

/* ================= Puls & Tempo ================= */
function hfmax() { return Number(S.settings.hfmax) || Math.round(208 - 0.7 * (new Date().getFullYear() - (S.settings.birthYear || 1999))); }
function autoZones() {
  const max = hfmax(), rest = Number(S.settings.hfrest) || null;
  const pct = [[50, 60], [60, 70], [70, 80], [80, 90], [90, 100]];
  return pct.map(([a, b]) => rest
    ? [Math.round(rest + (max - rest) * a / 100), Math.round(rest + (max - rest) * b / 100)]
    : [Math.round(max * a / 100), Math.round(max * b / 100)]);
}
function zones() {
  if (S.settings.zoneMode === 'manual' && Array.isArray(S.settings.zones) && S.settings.zones.length === 5) return S.settings.zones;
  return autoZones();
}
function zoneRange(z) {
  const m = String(z).match(/(\d)(?:-(\d))?/); if (!m) return null;
  const zs = zones(), a = +m[1], b = +(m[2] || m[1]);
  return { lo: zs[a - 1][0], hi: zs[b - 1][1], top: b };
}
function pctRange(p) { const m = hfmax(); return [Math.round(m * p[0] / 100), Math.round(m * p[1] / 100)]; }
// Daniels/Gilbert
function vo2At(v) { return -4.60 + 0.182258 * v + 0.000104 * v * v; }
function pctMax(t) { return 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t); }
function vdotFrom(distM, tMin) { return vo2At(distM / tMin) / pctMax(tMin); }
function velFor(vo2) { const a = 0.000104, b = 0.182258, c = -4.60 - vo2; return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); }
function paceOf(v) { return mmss(60000 / v); }
function paces(vd) {
  vd = vd || Number(S.settings.vdot); if (!vd) return null;
  const p = f => paceOf(velFor(vd * f));
  return { E: p(0.70) + '–' + p(0.62), M: p(0.82), T: p(0.88), I: p(0.975) };
}
function cooperVO2(m) { return (m - 504.9) / 44.73; }

/* ================= Schienbein-Ampel ================= */
const AMPEL = {
  green: { t: 'Grün', d: 'Plan wie vorgesehen.' },
  yellow: { t: 'Gelb', d: 'Umfang halten: keine Sprünge, Lauf-Intervalle durch Intervalle am Gerät ersetzen, Läufe eher kürzer und weich.' },
  red: { t: 'Rot', d: '2–3 Tage Laufpause, stattdessen Crosstrainer, Rad oder Rudern. Fußprogramm weitermachen. Wird es nicht besser oder ist der Schmerz punktuell: ärztlich abklären.' },
  unk: { t: 'Kein Wert', d: 'Morgens kurz auf die Schienbeinkante drücken und den Schmerz 0–10 eintragen.' }
};
function shinStatus() {
  const t = today();
  const morning = S.shin[iso(t)] ?? S.shin[iso(addDays(t, -1))] ?? null;
  const lastRun = [...S.sessions].reverse().find(s => s.run && s.run.pain != null && (t - parseISO(s.date)) <= 2 * DAY_MS);
  const runPain = lastRun ? lastRun.run.pain : null;
  if (morning == null && runPain == null) return { lvl: 'unk', morning, runPain };
  const m = morning ?? 0, r = runPain ?? 0;
  const lvl = (m >= 5 || r >= 6) ? 'red' : (m >= 3 || r >= 4) ? 'yellow' : 'green';
  return { lvl, morning, runPain };
}

/* ================= Gewichtsvorschläge ================= */
function parseReps(r) {
  const m = String(r ?? '').trim().match(/^(\d+)(?:-(\d+))?(\/Seite)?$/);
  if (m) return { num: true, min: +m[1], max: +(m[2] || m[1]), side: !!m[3] };
  return { num: false, free: /^max/i.test(String(r ?? '').trim()) }; // „max“: Wiederholungen selbst eintragen
}
function lastPerf(ex, beforeKey) {
  for (let i = S.sessions.length - 1; i >= 0; i--) {
    const s = S.sessions[i]; if (s.key === beforeKey) continue;
    const it = (s.items || []).find(x => x.ex === ex && x.sets && x.sets.some(z => z.done));
    if (it) return { date: s.date, r: it.r, planned: it.s, sets: it.sets.filter(z => z.done) };
  }
  return null;
}
function suggestKg(it, ctx) {
  const e = EX[it.ex] || {}; const inc = e.inc || 0;
  if (!inc && !it.kg) return null;
  const last = lastPerf(it.ex, ctx.key);
  let kg = it.kg ?? null;
  if (last) {
    const ws = last.sets.filter(z => hasLoad(it.ex, z));
    if (ws.length) {
      if (it.ex === 'assisted_pull_up') return Math.min(...ws.map(z => z.kg)); // kg = Unterstützung: weniger ist schwerer
      const top = Math.max(...ws.map(z => z.kg));
      const lr = parseReps(last.r), cr = parseReps(it.r);
      if (lr.num && cr.num && lr.max === cr.max) {
        const atTop = ws.filter(z => z.kg === top);
        const hit = atTop.length >= Math.min(it.s || 1, last.planned || 1) && atTop.every(z => (z.reps || 0) >= cr.max);
        kg = hit ? top + inc : top;
      } else if (lr.num && cr.num) {
        const best = Math.max(...ws.map(z => kgTotal(it.ex, z.kg) * (1 + (z.reps || lr.max) / 30)));
        kg = roundTo(kgFromTotal(it.ex, best / (1 + (cr.max + 2) / 30)), inc || 1);
      } else kg = top;
    }
  }
  if (kg != null && ctx.deload) kg = roundTo(kgFromTotal(it.ex, kgTotal(it.ex, kg) * 0.9), inc || 1);
  return kg;
}

/* ================= Entwürfe ================= */
function getD(key, create) {
  if (!S.drafts[key] && create) S.drafts[key] = { started: new Date().toISOString(), ps: true, b: {}, rpe: null, note: '', run: {} };
  return S.drafts[key] || null;
}
function getB(key, id, create) {
  const d = getD(key, create); if (!d) return null;
  if (!d.b[id] && create) d.b[id] = {};
  return d.b[id] || null;
}

/* ================= Icons ================= */
const sv = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
const ICON = {
  heute: sv('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  plan: sv('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  uebungen: sv('<path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/>'),
  timer: sv('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>'),
  verlauf: sv('<path d="M4 20V4M4 20h16M8 16l4-5 3 3 5-7"/>'),
  gear: sv('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
  run: sv('<circle cx="15" cy="4" r="2"/><path d="M7 21l3.5-6 3 2.5V12l-3-2-3 3H5M13.5 10l3 3h3.5"/>'),
  gym: sv('<path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/>'),
  mountain: sv('<path d="M3 20l6-11 4 6 2.5-3.5L21 20z"/>'),
  foot: sv('<path d="M9 21c-2.5 0-3.5-2-3.5-4.5S7 11 7 8s1-5 3.5-5S14 5 14 8s-1.5 5-1.5 8S11.5 21 9 21z"/><circle cx="17" cy="5" r="1"/><circle cx="18.5" cy="8" r="1"/>'),
  stretch: sv('<circle cx="12" cy="4" r="2"/><path d="M4 9l8 2 8-2M12 11v5l-4 5M12 16l4 5"/>'),
  bolt: sv('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
  heart: sv('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 1 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>'),
  core: sv('<rect x="7" y="3" width="10" height="18" rx="4"/><path d="M12 3v18M7 9h10M7 15h10"/>'),
  play: sv('<path d="M7 4l13 8-13 8z"/>'),
  pause: sv('<path d="M7 4h4v16H7zM13 4h4v16h-4z"/>'),
  skip: sv('<path d="M5 4l10 8-10 8zM17 4h2v16h-2z"/>'),
  close: sv('<path d="M6 6l12 12M18 6L6 18"/>'),
  check: sv('<path d="M4 12l5 5L20 6"/>'),
  ext: sv('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  watch: sv('<rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6l1-4h4l1 4M9 18l1 4h4l1-4M12 9v3l2 1"/>'),
  copy: sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  chat: sv('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),
  ski: sv('<circle cx="14" cy="4" r="2"/><path d="M3 20l18-5M8 17l3-6 4 2 2-5M11 11l-4 1M17 8l2 6"/>'),
  climb: sv('<circle cx="15" cy="5" r="2"/><path d="M9 21l2-6 3 2v-5l-3-2M14 12l4-2 1-4M11 10L7 7l-2 2"/><circle cx="5" cy="15" r="1"/><circle cx="19" cy="18" r="1"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>'),
  swap: sv('<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'),
  cycle: sv('<path d="M12 3c3 4 5 6.5 5 9.5a5 5 0 0 1-10 0C7 9.500 9 7 12 3z"/>'),
  search: sv('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.500-4.500"/>')
};
const CAT_ICON = { kraft: ICON.gym, core: ICON.core, athletik: ICON.bolt, cardio: ICON.heart, fuss: ICON.foot, mobility: ICON.stretch };
function kindIcon(k) { return k === 'run' ? ICON.run : k === 'outdoor' ? ICON.mountain : ICON.gym; }
function sportIcon(sp) { const s = SPORTS[sp]; return ICON[(s && s.icon) || 'heart'] || ICON.heart; }
function recIcon(r) { return r.kind === 'extra' ? sportIcon(r.sport) : kindIcon(r.kind); }

/* ================= Belastung & Wechselwirkung ================= */
// Belastungspunkte = Minuten × Anstrengung (session-RPE); ohne Angabe übliche Anstrengung der Sportart
function recMin(r) {
  if (r.kind === 'extra') return r.dur || 0;
  if (r.run) return r.run.time || (r.run.hours ? r.run.hours * 60 : 0) || r.dur || 0;
  return r.dur || 60;
}
function recRpe(r) {
  if (r.rpe) return r.rpe;
  if (r.kind === 'extra') return (SPORTS[r.sport] || SPORTS.sonst).rpe;
  return r.kind === 'gym' ? 6 : r.kind === 'outdoor' ? 4 : 5;
}
function recLoad(r) { return Math.round(recMin(r) * recRpe(r)); }
function recCat(r) { return r.kind === 'extra' ? (SPORTS[r.sport] || SPORTS.sonst).cat : r.kind === 'gym' ? 'kraft' : 'ausdauer'; }
function recHm(r) { return r.hm || (r.run && r.run.hm) || 0; }
function weekRecords(w) { return S.sessions.filter(r => r.date && weekOf(parseISO(r.date)) === w); }
function weekStats(w) {
  const rs = weekRecords(w), st = { n: rs.length, load: 0, ausdauer: 0, kraft: 0, hm: 0 };
  rs.forEach(r => { st.load += recLoad(r); const c = recCat(r); if (c === 'ausdauer') st.ausdauer += recMin(r); if (c === 'kraft') st.kraft++; st.hm += recHm(r); });
  const prev = [1, 2, 3].map(i => w - i).filter(x => x >= 1).map(x => weekRecords(x).reduce((a, r) => a + recLoad(r), 0));
  st.prevAvg = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : 0;
  return st;
}
const kpi = (v, l) => '<div class="kpi"><b>' + v + '</b><small>' + l + '</small></div>';
function statsHTML(w, title) {
  const st = weekStats(w);
  const high = st.prevAvg > 200 && st.load > st.prevAvg * 1.3;
  return '<section class="card"><div class="bh"><h3>' + esc(title) + '</h3><a class="btn small" href="#neu">' + ICON.plus + ' Aktivität</a></div>' +
    '<div class="kpis k4">' + kpi(st.n, 'Einheiten') + kpi(Math.round(st.ausdauer), 'min Ausdauer') + kpi(st.kraft, 'Kraft / Klettern') + kpi(Math.round(st.hm), 'Höhenmeter') + '</div>' +
    '<p class="small muted">Belastung ' + st.load + ' Punkte (Minuten × Anstrengung)' + (st.prevAvg ? ' · Schnitt der 3 Wochen davor: ' + Math.round(st.prevAvg) : '') + '</p>' +
    (high ? '<p class="note yellow small">Deutlich mehr Belastung als zuletzt (+' + Math.round((st.load / st.prevAvg - 1) * 100) + ' %). Auf Erholung und Schlaf achten, optionale Einheiten ruhig weglassen.</p>' : '') + '</section>';
}
function recCard(r) {
  return '<a class="scard done" href="' + link('log', r.ts) + '"><span class="sicon extra">' + recIcon(r) + '</span><span class="stext"><b>' + esc(r.title) + '</b><small>' + summaryLine(r).replace(/^ · /, '') + '</small></span><span class="badge ok">' + ICON.check + '</span></a>';
}
// Plan-Vorlage einer Woche ohne Anpassungen (für zusätzliche Einheiten)
function baseTpl(w, slot) {
  const p = phaseOf(w), e = effWeek(w);
  if (slot.startsWith('gym')) return GYM[p][slot];
  return slot === 'run1' ? RUNPLAN[e].l1 : RUNPLAN[e].l2;
}

/* ================= Bilder ================= */
// Fotos von GitHub: im Artefakt blockiert (nur eigene Dateien erlaubt), in der GitHub-Version abschaltbar
function imgUrl(ex, i) { if (S.settings.dbImages === false || inArtifact()) return null; const id = IMG[ex]; return id ? IMG_BASE + id + '/' + (i || 0) + '.jpg' : null; }
function thumb(ex) {
  if (PICS[ex]) return '<span class="thumb sk">' + PICS[ex][0] + '</span>';
  const u = imgUrl(ex, 0), c = (EX[ex] || {}).c;
  return u ? '<img class="thumb" loading="lazy" src="' + u + '" alt="">' : '<span class="thumb ph">' + (CAT_ICON[c] || ICON.gym) + '</span>';
}

/* ================= Audio, Vibration, Sprache, Wach bleiben ================= */
let actx = null;
function audio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume(); } catch (e) { actx = null; } return actx; }
// Lautstärke: 1 normal, 2 laut, 3 sehr laut (Vollaussteuerung). Rechteckwellen im Bereich 1–4 kHz setzen sich gegen Musik durch, weiche Sinustöne nicht.
const LOUD = { 1: 0.35, 2: 0.7, 3: 1 };
function tone(freq, dur, delay, at) {
  if (!S.settings.sound) return; const a = audio(); if (!a) return;
  try {
    const t = (at || a.currentTime) + (delay || 0), g = a.createGain(), vol = LOUD[S.settings.loud] || 1;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.setValueAtTime(vol, t + Math.max(0.01, dur - 0.02)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    g.connect(a.destination);
    [[freq, 0.6], [freq * 1.5, 0.4]].forEach(([f, v]) => {
      const o = a.createOscillator(), m = a.createGain(); o.type = 'square'; o.frequency.value = f; m.gain.value = v;
      o.connect(m); m.connect(g); o.start(t); o.stop(t + dur + 0.02);
    });
  } catch (e) { /* ignorieren */ }
}
// Signale: 5–4 einzelne Töne, 3–2–1 doppelt und höher, dann langes Signal
function countTick(n) {
  if (n > 3) { tone(1175, 0.16); vib(120); return; }
  const f = { 3: 1480, 2: 1661, 1: 1865 }[n] || 1480; tone(f, 0.13); tone(f, 0.13, 0.2); vib([150, 60, 150]);
}
function sigGo() { [0, 0.16, 0.32].forEach(d => tone(2093, 0.11, d)); tone(2093, 0.7, 0.48); vib([200, 60, 200, 60, 600]); }
function sigRest() { tone(1568, 0.3); tone(1047, 0.65, 0.34); vib([400, 100, 400]); }
function sigDone() { [1047, 1319, 1568].forEach((f, i) => tone(f, 0.18, i * 0.2)); tone(2093, 0.9, 0.6); vib([300, 100, 300, 100, 600]); }
let sigTimers = [];
function sigTest() { audio(); sigTimers.forEach(clearTimeout); sigTimers = [5, 4, 3, 2, 1, 0].map((n, i) => setTimeout(() => n ? countTick(n) : sigGo(), i * 1000)); }
function vib(p) { if (S.settings.vibrate && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* */ } } }
function say(t) {
  if (!S.settings.voice || !('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; speechSynthesis.speak(u); } catch (e) { /* */ }
}
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator) { if (!wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } }
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { /* nicht unterstützt */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (TM.running || MET.on || RT.end > Date.now())) keepAwake(true); });

/* ================= UI-Grundbausteine ================= */
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}
function modal(html) {
  const m = $('#modal'); $('#modalBody').innerHTML = html; m.hidden = false; document.body.classList.add('noscroll');
}
function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; document.body.classList.remove('noscroll'); }
function scaleHTML(attr, key, val, from = 0, to = 10) {
  let h = '<div class="scale" style="grid-template-columns:repeat(' + (to - from + 1) + ',1fr)">';
  for (let i = from; i <= to; i++) h += '<button class="sc ' + (val === i ? 'on' : '') + ' sc' + (from === 0 ? (i <= 2 ? 'g' : i <= 4 ? 'y' : 'r') : '') + '" data-act="scale" data-f="' + attr + '" data-k="' + esc(key) + '" data-v="' + i + '">' + i + '</button>';
  return h + '</div>';
}

/* ================= Übungs-Detail ================= */
function openEx(key) {
  const e = EX[key]; if (!e) return;
  const a = imgUrl(key, 0), b = imgUrl(key, 1), pics = PICS[key];
  const prog = progressPoints(key);
  const noPic = (IMG[key] && inArtifact()) ? 'In der Claude-Version können keine externen Fotos geladen werden.'
    : (IMG[key] && S.settings.dbImages === false) ? 'Übungsfotos sind in den Einstellungen ausgeschaltet.' : 'Für diese Übung gibt es keine freie Bildvorlage.';
  modal(
    (pics ? '<div class="exanim pics"><div class="fa">' + pics[0] + '</div>' + (pics[1] ? '<div class="fb">' + pics[1] + '</div>' : '') + '</div>'
      : a ? '<div class="exanim"><img src="' + a + '" alt="Startposition"><img class="b" src="' + b + '" alt="Endposition"></div>'
      : '<div class="exanim ph">' + (CAT_ICON[e.c] || ICON.gym) + '<p>' + noPic + ' Das Video zeigt die Ausführung.</p></div>') +
    '<h2>' + esc(e.n) + '</h2><p class="muted">' + esc(CATS[e.c]) + ' · ' + esc(e.m) + '</p>' +
    '<ol class="cues">' + e.cues.map(c => '<li>' + esc(c) + '</li>').join('') + '</ol>' +
    '<a class="btn block" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(e.yt) + '" target="_blank" rel="noopener">' + ICON.play + ' Videos auf YouTube suchen</a>' +
    (prog.length > 1 ? '<h3 class="mt">Dein Verlauf</h3>' + lineChart(prog.map(p => ({ x: p.date, y: p.kg })), { unit: kgUnit(key) }) : '') +
    (prog.length ? '<p class="muted small">Bestes Gewicht bisher: ' + num(Math.max(...prog.map(p => p.kg)), 2) + ' ' + kgUnit(key) + '</p>' : '') +
    altBoxHTML(key, null)
  );
}

/* ================= Alternative Übungen suchen / tauschen ================= */
let ALTCTX = { from: null, swap: null, q: '' };
function altBoxHTML(from, swap) {
  ALTCTX = { from, swap, q: '' };
  const cur = swap ? swapOf(swap.k, ...swap.p.split('.').map(Number)) : null;
  return '<div class="alt"><h3 class="mt">' + ICON.swap + ' ' + (swap ? 'Statt „' + esc(EX[from].n) + '“ machen' : 'Alternativen') + '</h3>' +
    '<p class="small muted">Ähnliche Muskelgruppe und Anstrengung. Dein Gerät fehlt oder du hast keine Lust? Such dir etwas anderes aus.</p>' +
    '<input class="in search" id="altq" type="search" placeholder="Alle Übungen durchsuchen …" autocomplete="off">' +
    '<div id="altInner">' + altInner() + '</div>' +
    (swap && cur ? '<button class="btn block" data-act="swaprestore" data-k="' + esc(swap.k) + '" data-p="' + swap.p + '">Zurück zur geplanten Übung</button>' : '') + '</div>';
}
function altInner() {
  const from = ALTCTX.from, q = ALTCTX.q, miss = S.settings.noEquip || [], amp = shinStatus().lvl;
  const r = altFor(from, { missing: miss, q, hideImpact: amp === 'yellow' || amp === 'red' });
  let h = '<p class="lbl">Was fehlt dir? Antippen blendet Übungen damit aus.</p><div class="chips wrap">' +
    Object.entries(EQUIP).map(([k, v]) => '<button class="chip ' + (miss.includes(k) ? 'on' : '') + '" data-act="eqtoggle" data-e="' + k + '">' + (miss.includes(k) ? '✕ ' : '') + esc(v) + '</button>').join('') + '</div>';
  h += r.list.length ? r.list.map(a => {
    const e = EX[a.k], sw = ALTCTX.swap;
    return '<button class="libitem" data-act="' + (sw ? 'swapdo' : 'ex') + '" data-ex="' + a.k + '"' + (sw ? ' data-k="' + esc(sw.k) + '" data-p="' + sw.p + '"' : '') + '>' + thumb(a.k) +
      '<span><b>' + esc(e.n) + '</b><small>' + (a.tag ? '<i class="atag">' + esc(a.tag) + '</i> · ' : '') + esc(exEquipText(a.k)) + ' · ' + esc(e.m) + '</small>' +
      (sw && e.cues && e.cues[0] ? '<small class="muted">' + esc(e.cues[0]) + '</small>' : '') + '</span></button>';
  }).join('') : '<p class="muted small">' + (q ? 'Keine Übung gefunden' : 'Keine passende Alternative mit deinem Equipment') + '.</p>';
  if (r.hidden) h += '<p class="small muted">' + r.hidden + ' Übung' + (r.hidden === 1 ? '' : 'en') + ' ausgeblendet, weil Geräte fehlen.</p>';
  if (r.hiddenImpact) h += '<p class="small muted">' + r.hiddenImpact + ' Sprungübung' + (r.hiddenImpact === 1 ? '' : 'en') + ' ausgeblendet (Schienbein-Ampel ' + AMPEL[amp].t + ').</p>';
  if (inArtifact()) h += '<button class="btn small block" data-act="coachask" data-ex="' + from + '"' + (ALTCTX.swap ? ' data-k="' + esc(ALTCTX.swap.k) + '"' : '') + '>' + ICON.chat + ' Coach um Rat fragen</button>';
  return h;
}
function renderAlt() { const el = $('#altInner'); if (el) el.innerHTML = altInner(); }
function openSwap(key, p) {
  const ses = sessionByKey(key); if (!ses || !ses.tpl.blocks) return;
  const [bi, ii] = p.split('.').map(Number), it = ses.tpl.blocks[bi] && ses.tpl.blocks[bi].items && ses.tpl.blocks[bi].items[ii]; if (!it) return;
  const cur = itemFor(key, bi, ii, it), e = EX[cur.ex];
  modal('<h2>Übung tauschen</h2><p class="muted">' + esc(e.n) + ' · ' + esc(e.m) + '</p>' + altBoxHTML(cur.ex, { k: key, p }));
}

/* ================= Router ================= */
const main = () => $('#main');
let curRoute = 'heute';
function parseHash() {
  let h = ''; try { h = decodeURIComponent(location.hash.replace(/^#\/?/, '')); } catch (e) { h = ''; }
  if (!h) return ['heute', []];
  if (h.includes('/')) { const [n, ...a] = h.split('/'); return [n, a]; } // alte Links (#/s/1-gymA)
  const i = h.indexOf('-'); return i < 0 ? [h, []] : [h.slice(0, i), [h.slice(i + 1)]];
}
function render() {
  const [name, args] = parseHash();
  const views = { heute: vToday, plan: vPlan, s: vSession, uebungen: vLibrary, timer: vTimer, verlauf: vHistory, einstellungen: vSettings, routine: vRoutine, log: vLog, coach: vCoach, neu: vNew, mein: vMine, training: vMineEdit, zyklus: vCycle, logbuch: vLogbuch, ski: vSki };
  regMyEx(); if (!LOADING) normDrafts();
  const fn = views[name] || vToday;
  curRoute = views[name] ? name : 'heute';
  main().innerHTML = LOADING ? '<section class="card loading"><div class="spin"></div><p>Lade deine Daten …</p></section>' : fn(...args);
  $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.r === curRoute || (curRoute === 's' && a.dataset.r === 'plan') || (curRoute === 'routine' && a.dataset.r === 'heute') || (['zyklus', 'mein', 'training'].includes(curRoute) && a.dataset.r === 'heute') || ((curRoute === 'log' || curRoute === 'logbuch') && a.dataset.r === 'verlauf')));
  const w = weekOf(today());
  $('#sub').textContent = w < 1 ? 'Start am ' + fmtDate(parseISO(S.settings.startDate), { day: 'numeric', month: 'long' })
    : 'Woche ' + w + ' · ' + PHASES[phaseOf(w) - 1].name + (isDeload(w) ? ' · Entlastung' : '');
  afterRender();
}
function refresh() {
  const st = {}; $$('details[data-id]').forEach(d => { st[d.dataset.id] = d.open; });
  const y = window.scrollY; render();
  $$('details[data-id]').forEach(d => { if (d.dataset.id in st) d.open = st[d.dataset.id]; });
  window.scrollTo(0, y);
}
function afterRender() {
  const fab = $('#fab'); if (fab) fab.hidden = !inArtifact() || LOADING || curRoute === 'coach';
  if (LOADING) return;
  if (curRoute === 'uebungen') renderLibList();
  if (curRoute === 'timer') updateTimerTotal();
  if (curRoute === 'coach') { const c = $('#coachIn'); if (c && COACH.draft) c.value = COACH.draft; }
}
window.addEventListener('hashchange', () => { if (curRoute === 'coach' && S.chat.length) setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 0); });
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

/* ================= Ansicht: Heute ================= */
function sessionCard(s, extra) {
  if (s.covered && !extra) extra = 'abgedeckt durch ' + s.covered;
  if (s.skiNote && !s.done) extra = s.skiNote;
  const st = s.done ? '<span class="badge ok">' + ICON.check + ' erledigt</span>' : s.ski ? '<span class="badge">Skiurlaub</span>' : s.skipped ? '<span class="badge">ausgelassen</span>'
    : s.covered ? '<span class="badge ok">abgedeckt</span>'
    : S.drafts[s.key] ? '<span class="badge warn">begonnen</span>' : s.ov ? '<span class="badge warn">angepasst</span>' : (s.optional ? '<span class="badge">optional</span>' : '');
  return '<a class="scard ' + (s.done || s.skipped || s.covered ? 'done' : '') + '" href="' + link('s', s.key) + '"><span class="sicon ' + s.kind + '">' + kindIcon(s.kind) + '</span>' +
    '<span class="stext"><b>' + esc(s.title) + '</b><small>' + esc(extra || SLOT_LABEL[s.slot]) + '</small></span>' + st + '</a>';
}
function dailyRid(d) { return DAILY_ROTATION[Math.floor(d.getTime() / DAY_MS + 0.5) % DAILY_ROTATION.length]; }
function streak() {
  let n = 0, d = today();
  if (!S.daily[iso(d)]) d = addDays(d, -1);
  while (S.daily[iso(d)]) { n++; d = addDays(d, -1); }
  return n;
}
function vToday() {
  const td = today(), tdIso = iso(td), w = weekOf(td), wd = td.getDay(), pre = w < 1, W = Math.max(1, w);
  const ph = PHASES[phaseOf(W) - 1], list = weekSessions(W);
  const todays = pre ? [] : nearSessions(W).filter(s => s.date === tdIso);
  const open = pre ? [] : list.filter(s => !s.done && !s.skipped && !s.covered && s.date !== tdIso && (s.date === null || (!s.optional && s.date < tdIso)));
  const todayRecs = S.sessions.filter(r => r.date === tdIso && (r.kind === 'extra' || r.mine || /-x\d+$/.test(r.key)) && !(r.mine && todays.some(s => s.key === r.key)));
  const begun = Object.keys(S.drafts).filter(k => /-x\d+$/.test(k) && !S.sessions.some(r => r.key === k)).map(sessionByKey).filter(Boolean);
  const yHard = S.sessions.filter(r => r.date === iso(addDays(td, -1)) && (recLoad(r) >= 500 || (r.rpe || 0) >= 8));
  const must = list.filter(s => !s.optional), mustDone = must.filter(s => s.done).length;
  const amp = shinStatus(), shinToday = S.shin[iso(td)];
  const rid = dailyRid(td), R0 = ROUTINES[rid], dDone = !!S.daily[iso(td)];
  const nextTest = (() => { for (let x = W; x < W + 12; x++) if (isTestWeek(x)) return x; return null; })();

  let h = '<div class="hello"><h1>' + DAY_LONG[wd] + ', ' + fmtDate(td, { day: 'numeric', month: 'long' }) + '</h1>' +
    '<p class="muted">' + (pre ? 'Dein Plan startet am ' + fmtDate(parseISO(S.settings.startDate), { day: 'numeric', month: 'long' }) + '. Vorschau Woche 1:' :
      'Woche ' + w + ' · Phase ' + ph.n + ': ' + ph.name + (isDeload(w) ? ' · <b>Entlastungswoche</b>' : '') + ' · Pflicht ' + mustDone + '/' + must.length + ' erledigt') + '</p></div>';

  h += skiCardHTML();

  // Ersteinrichtung
  if (!S.settings.hfmax || !S.settings.hfrest) h += '<a class="note info" style="display:block;text-decoration:none;color:inherit" href="#einstellungen"><b>Einmal einrichten:</b> HFmax und Ruhepuls aus der Suunto-App eintragen. Bis dahin sind die Pulszonen nur geschätzt und eher zu niedrig. ›</a>';

  // Schienbein
  h += '<section class="card ampel ' + amp.lvl + '"><div class="bh"><h3>' + ICON.foot + ' Schienbein heute morgen</h3><span class="badge amp ' + amp.lvl + '">' + AMPEL[amp.lvl].t + '</span></div>' +
    '<p class="small">Druck auf die Innenkante unten: wie stark ist der Schmerz? (0 = nichts, 10 = sehr stark)</p>' +
    scaleHTML('shin', 'today', shinToday ?? null) +
    '<p class="small amptext">' + esc(AMPEL[amp.lvl].d) + '</p></section>';

  // Zyklus & Hormone
  h += cycleCardHTML();

  h += watchTodoHTML();

  // Heute
  h += '<h2 class="sec">Heute</h2>';
  if (yHard.length && todays.some(s => !s.done && !s.skipped)) {
    const y = yHard[0];
    h += '<div class="note yellow small"><b>Gestern ' + esc(y.title) + '</b> (' + Math.round(recMin(y)) + ' min, hohe Belastung). Die heutige Einheit eher locker angehen, die Kurzversion wählen oder verschieben' + (inArtifact() ? ', oder <a href="#coach">den Coach fragen</a>' : '') + '.</div>';
  }
  if (todays.length) h += todays.map(s => sessionCard(s)).join('');
  else if (!pre && !todayRecs.length) h += '<p class="muted card">Heute steht keine Einheit an. Erholung zählt mit.</p>';
  h += begun.map(s => sessionCard(s, 'zusätzlich, begonnen')).join('') + todayRecs.map(recCard).join('');
  h += '<a class="btn primary block big" href="#mein">' + ICON.gym + ' Eigenes Training im Gym</a>';
  h += '<a class="btn block addbtn" href="#neu">' + ICON.plus + ' Andere Aktivität eintragen</a>';
  h += '<a class="btn block" href="#ski">' + ICON.ski + ' Skiurlaub planen / Skitage importieren</a>';
  if (pre) h += list.map(s => sessionCard(s, dayLabel(s.day))).join('');
  if (open.length) h += '<h2 class="sec">Diese Woche noch offen</h2>' + open.map(s => sessionCard(s, s.date === null ? 'Tag frei wählbar, je nach Wetter' : 'geplant für ' + DAY_LONG[parseISO(s.date).getDay()])).join('');
  if (inArtifact() && !pre) h += '<a class="scard coachcta" href="#coach"><span class="sicon">' + ICON.chat + '</span><span class="stext"><b>Etwas dazwischengekommen?</b><small>Schreib dem Coach: verschieben, anpassen, ersetzen</small></span></a>';
  if (!pre) h += statsHTML(W, 'Diese Woche');

  // Tägliches Programm
  h += '<h2 class="sec">5 Minuten täglich</h2><section class="card daily ' + (dDone ? 'is-done' : '') + '"><div class="bh"><h3>' + esc(R0.name) + '</h3><span class="badge ' + (dDone ? 'ok' : '') + '">' + (dDone ? 'erledigt' : streak() + ' Tage Serie') + '</span></div>' +
    '<div class="row">' + R0.items.map(x => thumb(x.ex)).join('') + '</div>' +
    '<div class="row"><a class="btn primary" href="' + link('routine', rid.replace('daily_', '')) + '">Öffnen</a><button class="btn" data-act="guided" data-r="' + rid + '">' + ICON.play + ' Geführt starten</button></div></section>';

  // Info
  h += '<section class="card"><div class="bh"><h3>Nächste Meilensteine</h3></div><ul class="plain">' +
    (nextTest ? '<li>VO2max-Test (Cooper): <b>Woche ' + nextTest + '</b> (ab ' + fmtDate(weekStart(nextTest)) + ')</li>' : '') +
    '<li>Phase ' + ph.n + ' läuft bis Woche ' + (ph.to > 100 ? '∞' : ph.to) + '</li>' +
    (S.settings.vdot ? '<li>Deine VDOT: <b>' + num(S.settings.vdot) + '</b> · Schwellentempo ' + paces().T + ' /km</li>' : '<li>Trainingstempos werden nach dem ersten Test berechnet.</li>') +
    '</ul></section>';
  return h;
}
function dayLabel(d) { return d === 'flex' ? 'Tag frei wählbar' : DAY_LONG[d]; }

/* ================= Ansicht: Plan ================= */
function vPlan(wArg) {
  const cur = currentWeek(), w = Math.max(1, Number(wArg) || cur), ph = phaseOf(w);
  const list = weekSessions(w), ws = weekStart(w);
  let h = '<div class="weeknav"><a class="btn icon" href="' + link('plan', Math.max(1, w - 1)) + '" aria-label="Vorherige Woche">‹</a>' +
    '<div><b>Woche ' + w + '</b><small>' + fmtDate(ws) + ' – ' + fmtDate(addDays(ws, 6)) + (w === cur ? ' · aktuell' : '') + '</small></div>' +
    '<a class="btn icon" href="' + link('plan', w + 1) + '" aria-label="Nächste Woche">›</a></div>';
  h += '<div class="phasebar">' + PHASES.map(p => '<a href="' + link('plan', p.from) + '" class="ph ' + (p.n === ph ? 'on' : '') + '"><b>' + p.n + '</b><span>' + esc(p.name) + '</span></a>').join('') + '</div>';
  h += '<section class="card"><p><b>Phase ' + ph + ': ' + esc(PHASES[ph - 1].name) + '.</b> ' + esc(PHASES[ph - 1].goal) + '</p>' +
    (isDeload(w) ? '<p class="note info"><b>Entlastungswoche:</b> weniger Sätze, leichtere Gewichte, Erholung.</p>' : '') +
    (isTestWeek(w) ? '<p class="note ok"><b>Testwoche:</b> Cooper-Test als Hauptlauf.</p>' : '') + '</section>';
  h += skiWeekNote(w);
  h += statsHTML(w, 'Woche ' + w + ': Belastung');
  const near = nearSessions(w);
  for (let i = 0; i < 7; i++) {
    const day = (i + 1) % 7, date = addDays(ws, i), di = iso(date);
    const ds = near.filter(s => s.date === di);
    const recs = S.sessions.filter(r => r.date === di && (r.kind === 'extra' || r.mine || /-x\d+$/.test(r.key)) && !ds.some(s => s.key === r.key));
    const isToday = di === iso(today());
    h += '<div class="dayrow ' + (isToday ? 'today' : '') + '"><div class="dlabel"><b>' + DAY_SHORT[day] + '</b><small>' + fmtDate(date) + '</small></div><div class="dsess">' +
      (ds.length ? ds.map(s => sessionCard(s, s.week !== w ? 'aus Woche ' + s.week : (s.optional ? 'optional' : SLOT_LABEL[s.slot]))).join(ds.length > 1 ? '<span class="or">oder</span>' : '') : (recs.length ? '' : '<span class="muted small">Ruhetag / Alltag</span>')) +
      recs.map(recCard).join('') + '</div></div>';
  }
  const flex = list.filter(s => s.date === null);
  if (flex.length) h += '<div class="dayrow"><div class="dlabel"><b>Flex</b><small>je Wetter</small></div><div class="dsess">' + flex.map(s => sessionCard(s, 'Tag frei wählbar')).join('') + '</div></div>';
  if (icuOn() && !inArtifact()) h += '<button class="btn block" data-act="icuweek" data-w="' + w + '">' + ICON.watch + ' Läufe dieser Woche an die Uhr senden</button><div class="row mt">' + suuntoBtn() + '</div>';
  h += '<details class="card" data-id="shininfo"><summary>Schienbein-Strategie</summary>' + SHIN_INFO.map(([t, d]) => '<p><b>' + esc(t) + ':</b> ' + esc(d) + '</p>').join('') + '</details>';
  h += zonesCard();
  return h;
}
function zonesCard() {
  const zs = zones(), pc = paces();
  return '<details class="card" data-id="zones"><summary>Pulszonen & Tempos</summary><table class="tbl"><tr><th>Zone</th><th>Puls</th><th></th></tr>' +
    zs.map((z, i) => '<tr><td><span class="zt z' + (i + 1) + '">Z' + (i + 1) + '</span></td><td>' + z[0] + '–' + z[1] + ' bpm</td><td class="muted">' + ZONE_NAMES[i + 1] + '</td></tr>').join('') + '</table>' +
    '<p class="small muted">HFmax ' + hfmax() + (S.settings.hfmax ? '' : ' (geschätzt, bitte Wert aus der Suunto-App eintragen)') + (S.settings.hfrest ? ', Ruhepuls ' + S.settings.hfrest + ' (Karvonen)' : '') + '.</p>' +
    (pc ? '<table class="tbl"><tr><td>Locker (E)</td><td>' + pc.E + ' /km</td></tr><tr><td>Marathon (M)</td><td>' + pc.M + ' /km</td></tr><tr><td>Schwelle (T)</td><td>' + pc.T + ' /km</td></tr><tr><td>Intervall (I)</td><td>' + pc.I + ' /km</td></tr></table>' : '<p class="small muted">Tempos erscheinen nach dem ersten Cooper-Test.</p>') +
    '<a class="btn small" href="#einstellungen">Werte anpassen</a></details>';
}

/* ================= Ansicht: Einheit ================= */
function vSession(key) {
  const ses = sessionByKey(key);
  if (!ses) return '<p class="card">Einheit nicht gefunden. <a href="#heute">Zurück</a></p>';
  if (ses.kind === 'run') return vRun(ses);
  if (ses.kind === 'outdoor') return vOutdoor(ses);
  return vGym(ses);
}
function headHTML(ses, sub) {
  const rec = S.sessions.find(x => x.key === ses.key);
  return '<div class="pagehead">' + (ses.mine ? '<a href="#mein" class="back">‹ Eigene Trainings</a>' : '<a href="' + link('plan', ses.week) + '" class="back">‹ Woche ' + ses.week + '</a>') + '<h1>' + esc(ses.title) + '</h1><p class="muted">' + sub +
    (ses.date ? ' · ' + fmtDate(parseISO(ses.date), { weekday: 'long', day: '2-digit', month: '2-digit' }) : '') + '</p>' +
    (rec ? '<div class="note ok">' + ICON.check + ' Erledigt am ' + fmtDate(parseISO(rec.date)) + '. <a href="' + link('log', rec.ts) + '">Eintrag ansehen</a></div>' : '') +
    (ses.ov ? '<div class="note yellow"><b>Anpassung' + (ses.ov.by === 'coach' ? ' vom Coach' : '') + ':</b> ' + esc(ovText(ses)) + '</div>' : '') + '</div>';
}
function adjustHTML(ses) {
  if (ses.mine) return '';
  if (ses.extra) return '<div class="note info small">Zusätzliche Einheit (nicht im Wochenplan). Zählt in Verlauf und Wochenbelastung.</div>';
  const ov = ses.ov || {};
  return '<details class="card" data-id="adj"><summary><span>' + ICON.plan + ' Planänderung</span>' + (ses.ov ? '<span class="badge warn">angepasst</span>' : '') + '</summary>' +
    '<label class="lbl">Verschieben auf</label><div class="row"><input class="in" type="date" id="ovDate" value="' + esc(ses.date || iso(today())) + '"><button class="btn" data-act="ovmove" data-k="' + ses.key + '">Verschieben</button></div>' +
    '<div class="row"><button class="btn" data-act="ovskip" data-k="' + ses.key + '">' + (ov.skip ? 'Wieder einplanen' : 'Diese Einheit auslassen') + '</button>' +
    (ses.ov ? '<button class="btn danger small" data-act="ovreset" data-k="' + ses.key + '">Zurück auf Plan</button>' : '') + '</div>' +
    (inArtifact() ? '<p class="small muted">Oder <a href="#coach">den Coach fragen</a>: er schlägt passende Änderungen vor.</p>' : '') + '</details>';
}
function vGym(ses) {
  const t = ses.tpl, key = ses.key, ph = phaseOf(ses.week), dl = !ses.mine && isDeload(ses.week), amp = shinStatus(), d = getD(key), ov = ses.ov || {};
  const ctx = { phase: ph, deload: dl, key, scale: ov.umfang ? Math.max(0.3, Math.min(1, ov.umfang)) : (ov.ersatz === 'kurz' ? 0.67 : 1), short: ov.ersatz === 'kurz' };
  let h = headHTML(ses, esc(t.focus) + ' · ca. ' + (ctx.short ? Math.round(t.min * 0.6) : t.min) + ' min');
  if (dl) h += '<div class="note info"><b>Entlastungswoche:</b> je Übung 1 Satz weniger, Gewichte ca. 10 % leichter.</div>';
  if (amp.lvl === 'yellow' || amp.lvl === 'red') h += '<div class="note ' + amp.lvl + '"><b>Schienbein-Ampel ' + AMPEL[amp.lvl].t + ':</b> Sprünge (Box Jumps, Pogo Hops, Weitsprung, Burpees) heute durch Kettlebell Swings oder Rudern ersetzen.</div>';
  h += adjustHTML(ses);
  t.blocks.forEach((b, bi) => { if (ctx.short && (b.t === 'metcon' || b.t === 'cardio')) return; h += blockHTML(key, b, bi, ctx); });
  if (ses.mine) h += mineAdjustHTML(ses, d);
  if (ses.mine) h += '<button class="btn block addbtn" data-act="mpick" data-k="' + key + '">' + ICON.plus + ' Übung hinzufügen</button>';
  h += finishHTML(key, d);
  return h;
}
function finishHTML(key, d) {
  return '<section class="card"><h3>Abschluss</h3>' + (isMineKey(key) ? mineFinishHTML(key, d) : '') + '<label class="lbl">Anstrengung gesamt (RPE 1–10)</label>' + scaleHTML('rpe', key, d ? d.rpe : null, 1, 10) +
    '<label class="lbl">Notiz</label><textarea class="in" data-dn="note" data-k="' + key + '" rows="2" placeholder="Wie lief es?">' + esc(d ? d.note : '') + '</textarea>' +
    '<button class="btn primary block" data-act="finish" data-k="' + key + '">Einheit abschließen & speichern</button>' + (isMineKey(key) && d ? '<button class="btn danger small" data-act="mdiscard" data-k="' + key + '">Training verwerfen</button>' : '') + '</section>';
}
function blockHTML(key, b, bi, ctx) {
  if (b.t === 'routine') return routineHTML(b.id, ctx.phase, key, bi);
  if (b.t === 'strength') {
    return '<section class="card block"><div class="bh"><h3>' + esc(b.name) + '</h3>' + (b.ss ? '<span class="chip">Supersatz: abwechselnd</span>' : '') + '</div>' +
      b.items.map((it, ii) => itemHTML(key, bi, ii, it, ctx)).join('') + '</section>';
  }
  if (b.t === 'metcon' || b.t === 'cardio') {
    const st = getB(key, bi + '.m') || {};
    const rounds = b.timer && b.timer.rounds && b.vo2 && ctx.deload ? Math.max(2, b.timer.rounds - 1) : null;
    return '<section class="card block ' + (st.done ? 'is-done' : '') + '"><div class="bh"><h3>' + esc(b.name) + '</h3>' + (st.done ? '<span class="badge ok">erledigt</span>' : '') + '</div>' +
      '<p class="small">' + esc(b.desc || '') + '</p>' +
      (b.vo2 ? '<p class="target">Zielpuls Arbeitsphase: <b>' + pctRange([90, 95]).join('–') + ' bpm</b>' + (rounds ? ' · Entlastung: ' + rounds + ' Runden' : '') + '</p>' : '') +
      (b.items ? '<ul class="mlist">' + b.items.map(x => '<li>' + thumb(x.ex) + '<button class="link" data-act="ex" data-ex="' + x.ex + '">' + esc(EX[x.ex].n) + '</button><span class="muted small">' + esc(x.r || '') + '</span></li>').join('') + '</ul>' : '') +
      (b.ex ? '<ul class="mlist"><li>' + thumb(b.ex) + '<button class="link" data-act="ex" data-ex="' + b.ex + '">' + esc(EX[b.ex].n) + '</button></li></ul>' : '') +
      '<div class="row">' + (b.timer ? '<button class="btn primary" data-act="btimer" data-k="' + key + '" data-b="' + bi + '">' + ICON.timer + ' Timer starten</button>' : '') +
      '<button class="btn ' + (st.done ? 'ok' : '') + '" data-act="mdone" data-k="' + key + '" data-b="' + bi + '">' + (st.done ? ICON.check + ' Erledigt' : 'Als erledigt markieren') + '</button></div>' +
      (b.t === 'metcon' ? '<input class="in" data-mres="' + bi + '" data-k="' + key + '" placeholder="Ergebnis (Runden, Zeit, Gewicht …)" value="' + esc(st.result || '') + '">' : '') +
      '</section>';
  }
  if (b.t === 'outdoor') return '<section class="card"><h3>' + esc(b.name) + '</h3><p>' + esc(b.desc) + '</p></section>';
  return '';
}
function swapOf(key, bi, ii) { const ov = S.overrides && S.overrides[key]; return (ov && ov.swap && ov.swap[bi + '.' + ii]) || null; }
// Übung für diese Einheit ggf. durch den gewählten Ersatz austauschen (Sätze/Wdh. bleiben, Gewicht wird neu vorgeschlagen)
function itemFor(key, bi, ii, it) {
  const sw = swapOf(key, bi, ii);
  return sw && EX[sw] && EX[it.ex] ? Object.assign({}, it, { ex: sw, kg: null, orig: it.ex, note: 'Ersatz für ' + EX[it.ex].n }) : it;
}
function itemHTML(key, bi, ii, it, ctx) {
  it = itemFor(key, bi, ii, it);
  const e = EX[it.ex]; if (!e) return '';
  const base = ctx.deload ? Math.max(1, (it.s || 1) - 1) : (it.s || 1);
  const sets = ctx.scale && ctx.scale < 1 ? Math.max(1, Math.round(base * ctx.scale)) : base;
  const rr = parseReps(it.r), hasKg = (e.inc > 0) || (it.kg > 0);
  const sug = suggestKg(it, ctx), last = lastPerf(it.ex, key);
  const st = (getB(key, bi + '.' + ii) || {}).sets || [];
  const doneCount = st.filter(x => x && x.done).length;
  let h = '<div class="item ' + (doneCount >= sets ? 'is-done' : '') + '"><div class="ihead">' + thumb(it.ex) +
    '<div class="itext"><button class="link" data-act="ex" data-ex="' + it.ex + '">' + esc(e.n) + '</button>' +
    '<small>' + sets + ' × ' + esc(it.r) + (it.rest ? ' · Pause ' + it.rest + ' s' : '') + (sug != null ? ' · <b>Vorschlag ' + num(sug, 2) + ' ' + kgUnit(it.ex) + '</b>' + (BAR[it.ex] ? ' (mit Stange ' + num(kgTotal(it.ex, sug), 2) + ' kg)' : '') : '') + '</small>' +
    (it.note ? '<small class="muted">' + esc(it.note) + '</small>' : '') +
    (last ? '<small class="muted">Letztes Mal (' + fmtDate(parseISO(last.date)) + '): ' + last.sets.map(z => (hasLoad(it.ex, z) ? num(z.kg, 2) + '×' : '') + (z.reps ?? '✓')).join(', ') + (perSide(it.ex) ? ' (kg pro Seite)' : '') + '</small>' : '') +
    '</div><button class="swapbtn histbtn" data-act="exlog" data-ex="' + it.ex + '" aria-label="Letzte Male ansehen" title="Was du bei dieser Übung bisher gemacht hast">' + ICON.verlauf + '</button>' + (ctx.noSwap ? '' : '<button class="swapbtn" data-act="swapopen" data-k="' + esc(key) + '" data-p="' + bi + '.' + ii + '" aria-label="Übung tauschen" title="Alternative Übung suchen">' + ICON.swap + '</button>') +
    '</div><div class="sets">';
  for (let si = 0; si < sets; si++) {
    const v = st[si] || {}, id = bi + '.' + ii + '.' + si;
    h += '<div class="setrow ' + (v.done ? 'done' : '') + '"><span class="sn">' + (si + 1) + '</span>' +
      (hasKg ? '<label class="fld"><input type="text" inputmode="decimal" class="in" data-set="' + id + '" data-k="' + key + '" data-f="kg" value="' + esc(v.kg ?? '') + '" placeholder="' + esc(sug != null ? num(sug, 2) : 'kg') + '"><span>' + (perSide(it.ex) ? 'kg/S.' : 'kg') + '</span></label>' : '') +
      (rr.num || rr.free ? '<label class="fld"><input type="text" inputmode="numeric" class="in" data-set="' + id + '" data-k="' + key + '" data-f="reps" value="' + esc(v.reps ?? '') + '" placeholder="' + (rr.free ? 'max' : rr.max) + '"><span>' + (rr.side ? 'Wdh/S.' : 'Wdh') + '</span></label>' : '<span class="tgt">' + esc(it.r) + '</span>') +
      '<button class="chk ' + (v.done ? 'on' : '') + '" data-act="set" data-set="' + id + '" data-k="' + key + '" data-rest="' + (it.rest ?? 60) + '" aria-label="Satz ' + (si + 1) + ' erledigt">' + ICON.check + '</button></div>';
  }
  return h + '</div></div>';
}
function routineHTML(rid, phase, key, bi) {
  const R0 = ROUTINES[rid]; if (!R0) return '';
  const items = R0.items.filter(x => !x.ab || phase >= x.ab);
  const chk = key ? ((getB(key, bi + '.r') || {})) : {};
  const n = items.filter((x, i) => chk[i]).length;
  return '<details class="card routine ' + (n === items.length ? 'is-done' : '') + '" data-id="r' + bi + '"><summary><span>' + ICON.foot + ' ' + esc(R0.name) + '</span><span class="badge ' + (n === items.length ? 'ok' : '') + '">' + n + '/' + items.length + ' · ' + R0.min + ' min</span></summary>' +
    (R0.info ? '<p class="small muted">' + esc(R0.info) + '</p>' : '') +
    '<ul class="rlist">' + items.map((x, i) => '<li class="' + (chk[i] ? 'done' : '') + '">' + thumb(x.ex) + '<div class="rtext"><button class="link" data-act="ex" data-ex="' + x.ex + '">' + esc(EX[x.ex].n) + '</button><small class="muted">' + esc(dose(x.d, phase)) + '</small></div>' +
      (key ? '<button class="chk ' + (chk[i] ? 'on' : '') + '" data-act="rchk" data-k="' + key + '" data-b="' + bi + '" data-i="' + i + '" aria-label="erledigt">' + ICON.check + '</button>' : '') + '</li>').join('') +
    '</ul>' + (key ? '<button class="btn small" data-act="rall" data-k="' + key + '" data-b="' + bi + '" data-n="' + items.length + '">Alle abhaken</button>' : '') + '</details>';
}

/* ---------- Lauf ---------- */
function runTotal(r) {
  return r.steps.reduce((a, s) => a + (s.rep ? s.rep * ((s.on.min || 0) + (s.on.sec || 0) / 60 + (s.off.min || 0) + (s.off.sec || 0) / 60) : (s.min || 0) + (s.sec || 0) / 60), 0);
}
function stepLine(s) {
  const zr = s.pct ? { lo: pctRange(s.pct)[0], hi: pctRange(s.pct)[1], top: 5 } : zoneRange(s.z);
  const pc = paces();
  return '<span class="dur">' + (s.min ? s.min + ' min' : s.sec ? s.sec + ' s' : '') + '</span><span class="sl">' + esc(s.l) +
    (zr ? ' <span class="zt z' + zr.top + '">' + (s.pct ? s.pct.join('–') + ' % HFmax' : 'Z' + s.z) + ' · ' + zr.lo + '–' + zr.hi + '</span>' : '') +
    (pc && s.pace ? ' <span class="pt">' + pc[s.pace] + ' /km</span>' : '') +
    (s.note ? '<small class="muted">' + esc(s.note) + '</small>' : '') + '</span>';
}
function stepsHTML(r) {
  return '<ol class="steps">' + r.steps.map(s => s.rep
    ? '<li class="rep"><div class="repn">' + s.rep + ' ×</div><div><div class="step">' + stepLine(s.on) + '</div><div class="step">' + stepLine(s.off) + '</div></div></li>'
    : '<li><div class="step">' + stepLine(s) + '</div></li>').join('') + '</ol>';
}
function runAdvice(r, lvl) {
  const hard = ['vo2', 'hills', 'test', 'fartlek', 'thr'].includes(r.type);
  if (lvl === 'red') return '<div class="note red"><b>Ampel Rot:</b> heute nicht laufen. Alternative: ' + Math.round(runTotal(r)) + ' min Crosstrainer, Rad oder Rudern in Zone 2. Unten trotzdem erfassen (Art: Alternative).</div>';
  if (lvl === 'yellow' && hard) return '<div class="note yellow"><b>Ampel Gelb:</b> die harten Abschnitte heute auf Rudergerät oder Crosstrainer verlegen (gleiche Struktur), oder locker 30 min laufen.' + (r.test ? ' Test um eine Woche verschieben.' : '') + '</div>';
  if (lvl === 'yellow') return '<div class="note yellow"><b>Ampel Gelb:</b> ca. 30 % kürzer, weicher Untergrund, bei Schmerz über 3/10 abbrechen.</div>';
  return '';
}
function vRun(ses) {
  const r = ses.tpl, key = ses.key, d = getD(key), run = (d && d.run) || {}, amp = shinStatus();
  let h = headHTML(ses, 'ca. ' + Math.round(runTotal(r)) + ' min · ' + (ses.slot === 'run1' ? 'Hauptlauf, Tag frei wählbar' : 'optional'));
  h += runAdvice(r, amp.lvl);
  if (!S.settings.hfmax || !S.settings.hfrest) h += '<div class="note info small">Pulswerte sind geschätzt. Für genaue Zonen HFmax und Ruhepuls in den <a href="#einstellungen">Einstellungen</a> eintragen.</div>';
  h += adjustHTML(ses);
  h += '<section class="card"><p class="small">' + esc(r.info) + '</p>' + stepsHTML(r) + '</section>';
  h += watchHTML(ses);
  h += routineHTML('run_pre', phaseOf(ses.week), key, 90);
  h += routineHTML('run_post', phaseOf(ses.week), key, 91);
  // Erfassen
  h += '<section class="card"><h3>Erfassen</h3>' + icuFetchBtn(key) +
    '<label class="lbl">Art</label><div class="seg">' + ['Lauf', 'Alternative'].map(a => '<button class="' + ((run.art || 'Lauf') === a ? 'on' : '') + '" data-act="runart" data-k="' + key + '" data-v="' + a + '">' + a + '</button>').join('') + '</div>' +
    (r.test ? '<label class="lbl">Cooper-Test: Meter in 12 min</label><input class="in big" type="text" inputmode="numeric" data-run="testm" data-k="' + key + '" value="' + esc(run.testm ?? '') + '" placeholder="z. B. 2550"><div id="testres">' + testResHTML(run.testm) + '</div>' : '') +
    '<div class="grid3"><label class="fld v"><span>Distanz km</span><input class="in" type="text" inputmode="decimal" data-run="dist" data-k="' + key + '" value="' + esc(run.dist ?? '') + '"></label>' +
    '<label class="fld v"><span>Dauer min</span><input class="in" type="text" inputmode="numeric" data-run="time" data-k="' + key + '" value="' + esc(run.time ?? '') + '"></label>' +
    '<label class="fld v"><span>Ø Puls</span><input class="in" type="text" inputmode="numeric" data-run="hr" data-k="' + key + '" value="' + esc(run.hr ?? '') + '"></label></div>' +
    '<label class="lbl">Schienbein-Schmerz während/nach dem Lauf (0–10)</label>' + scaleHTML('runpain', key, run.pain ?? null) +
    '<label class="lbl">Anstrengung (RPE 1–10)</label>' + scaleHTML('rpe', key, d ? d.rpe : null, 1, 10) +
    '<label class="lbl">Notiz</label><textarea class="in" data-dn="note" data-k="' + key + '" rows="2" placeholder="Strecke, Gefühl, Wetter …">' + esc(d ? d.note : '') + '</textarea>' +
    '<button class="btn primary block" data-act="finish" data-k="' + key + '">Lauf speichern</button></section>';
  return h;
}
function testResHTML(m) {
  m = toNum(m); if (!m || m < 1000) return '';
  const c = cooperVO2(m), vd = vdotFrom(m, 12), pc = paces(vd);
  return '<div class="note ok small">VO2max (Cooper) ≈ <b>' + num(c) + '</b> ml/kg/min · VDOT ≈ <b>' + num(vd) + '</b><br>Tempos: locker ' + pc.E + ' · Schwelle ' + pc.T + ' · Intervall ' + pc.I + ' /km</div>';
}
function vOutdoor(ses) {
  const key = ses.key, d = getD(key), run = (d && d.run) || {}, t = ses.tpl;
  let h = headHTML(ses, 'Draußen');
  h += adjustHTML(ses);
  h += '<section class="card"><p>' + esc((t.blocks && t.blocks[0] && t.blocks[0].desc) || t.info || '') + '</p>' +
    '<ul class="plain small"><li>Zone 1–2 im Flachen, bergauf gern Zone 3</li><li>Bergab kurze Schritte, Stöcke nutzen</li><li>Essen & Trinken jede Stunde</li><li>Auf der Uhr: Sportart „Wandern“ bzw. „Trailrunning“, Route vorher in der Suunto-App anlegen</li></ul></section>';
  h += routineHTML('run_post', phaseOf(ses.week), key, 91);
  h += '<section class="card"><h3>Erfassen</h3>' + icuFetchBtn(key) + '<div class="grid3">' +
    '<label class="fld v"><span>Dauer h</span><input class="in" type="text" inputmode="decimal" data-run="hours" data-k="' + key + '" value="' + esc(run.hours ?? '') + '"></label>' +
    '<label class="fld v"><span>Höhenmeter</span><input class="in" type="text" inputmode="numeric" data-run="hm" data-k="' + key + '" value="' + esc(run.hm ?? '') + '"></label>' +
    '<label class="fld v"><span>km</span><input class="in" type="text" inputmode="decimal" data-run="dist" data-k="' + key + '" value="' + esc(run.dist ?? '') + '"></label></div>' +
    '<label class="lbl">Schienbein-Schmerz (0–10)</label>' + scaleHTML('runpain', key, run.pain ?? null) +
    '<label class="lbl">Notiz</label><textarea class="in" data-dn="note" data-k="' + key + '" rows="2" placeholder="Tour, Gipfel, Gefühl …">' + esc(d ? d.note : '') + '</textarea>' +
    '<button class="btn primary block" data-act="finish" data-k="' + key + '">Speichern</button></section>';
  return h;
}

/* ---------- Uhr / Suunto ---------- */
function workoutText(r) {
  const z = s => {
    if (s.pct) { const [a, b] = pctRange(s.pct); return a + '–' + b + ' bpm'; }
    const zr = zoneRange(s.z); return zr ? 'Z' + s.z + ' (' + zr.lo + '–' + zr.hi + ' bpm)' : '';
  };
  const d = s => s.min ? s.min + ' min' : s.sec ? s.sec + ' s' : '';
  const lines = [r.title];
  r.steps.forEach(s => {
    if (s.rep) lines.push(s.rep + ' × [ ' + d(s.on) + ' ' + s.on.l + ' ' + z(s.on) + ' | ' + d(s.off) + ' ' + s.off.l + ' ' + z(s.off) + ' ]');
    else lines.push(d(s) + ' ' + s.l + ' ' + z(s));
  });
  return lines.join('\n');
}
function plannedDate(ses) {
  const d = ses.date ? parseISO(ses.date) : addDays(weekStart(ses.week), 5); // flex = Samstag
  return d < today() ? today() : d;
}
function watchHTML(ses) {
  const r = ses.tpl, sent = (S.icuSent || {})[ses.key];
  let h = '<details class="card" data-id="watch" ' + (icuOn() && !inArtifact() ? 'open' : '') + '><summary><span>' + ICON.watch + ' Auf die Suunto bringen</span></summary>';
  if (inArtifact()) {
    h += '<p class="small">In der Claude-Version kann die App aus Sicherheitsgründen keine Verbindung zu intervals.icu aufbauen. Entweder in der Suunto-App unter „Training planen“ mit diesen Werten anlegen, oder die GitHub-Version der App nutzen (dort geht „An Uhr senden“). Lockere Läufe brauchen das nicht: Laufen starten, auf die Pulszone achten.</p>';
  } else if (icuOn()) {
    h += '<p class="small">Über intervals.icu: Das Training geht an die Suunto-App und erscheint nach dem Sync auf der Uhr unter <b>SuuntoPlus</b> (Laufen starten, nach oben wischen, SuuntoPlus, Training wählen).</p>' +
      '<div class="row"><input class="in" type="date" id="icuDate" value="' + iso(plannedDate(ses)) + '"><button class="btn primary" data-act="icusend" data-k="' + ses.key + '">' + ICON.watch + ' An Uhr senden</button></div>' +
      (sent ? '<p class="small muted">Gesendet am ' + fmtDate(new Date(sent.at)) + ' für den ' + fmtDate(parseISO(sent.date)) + '. Nochmal senden aktualisiert das Training. Beim Verschieben sendet die App automatisch.</p>' : '') +
      '<div class="row">' + suuntoBtn() + (sent ? '<button class="btn small" data-act="icurenew" data-k="' + ses.key + '">Kommt nicht an? Neu anlegen</button>' : '') + '</div>';
  } else {
    h += '<p class="small">Mit einem kostenlosen intervals.icu-Konto schickt die App das Training per Knopfdruck auf die Uhr (Einstellungen → Suunto-Verbindung). Ohne: in der Suunto-App unter „Training planen“ mit diesen Werten anlegen. Lockere Läufe brauchen das nicht: Laufen starten, auf die Pulszone achten.</p>';
  }
  return h + '<pre class="wtext">' + esc(workoutText(r)) + '</pre><button class="btn small" data-act="copy" data-k="' + ses.key + '">' + ICON.copy + ' Text kopieren</button></details>';
}

/* ---------- intervals.icu (Brücke zur Suunto) ---------- */
const ICU_BASE = 'https://intervals.icu/api/v1/athlete/0';
let ICU_CACHE = [];
function icuOn() { return !inArtifact() && !!(S.settings.icu && S.settings.icu.key); }
function icuHeaders() { return { Authorization: 'Basic ' + btoa('API_KEY:' + S.settings.icu.key), 'Content-Type': 'application/json' }; }
function icuStepLine(s) {
  const d = s.min ? s.min + 'm' : s.sec ? s.sec + 's' : '';
  let t = '';
  if (s.pct) t = s.pct[0] + '-' + s.pct[1] + '% HR';
  else { const zr = zoneRange(s.z); if (zr) { const m = hfmax(); t = Math.round(zr.lo / m * 100) + '-' + Math.min(100, Math.round(zr.hi / m * 100)) + '% HR'; } }
  return '- ' + d + (t ? ' ' + t : '');
}
// Suunto-Guides: Schritt-Titel höchstens 13, Kurzbeschreibung 23 Zeichen, sicher sind nur einfache Zeichen
function icuTitle(l) {
  if (/^Langer lockerer/.test(l)) return 'Locker lang';
  const t = String(l).split(/[(:,]/)[0].replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss').replace(/[^\x20-\x7e]/g, '').trim();
  let o = ''; for (const w of t.split(/\s+/)) { if ((o + ' ' + w).trim().length > 13) break; o = (o + ' ' + w).trim(); }
  return o || t.slice(0, 13) || 'Laufen';
}
const icuName = t => String(t).replace(/\s*\(.*?\)\s*$/, '').replace(/×/g, 'x').slice(0, 60);
function icuText(r) {
  const out = [];
  r.steps.forEach(s => {
    if (s.rep) out.push(icuTitle(s.on.l) + ' ' + s.rep + 'x', icuStepLine(s.on), icuStepLine(s.off), '');
    else if (s.strides) out.push('Steigern ' + s.strides + 'x', '- 20s', icuStepLine({ sec: 40, z: '1' }), '');
    else out.push(icuTitle(s.l), icuStepLine(s), '');
  });
  return out.join('\n').trim();
}
async function icuFetch(path, opt) {
  let res;
  try { res = await fetch(ICU_BASE + path, Object.assign({ headers: icuHeaders() }, opt || {})); }
  catch (e) { throw new Error('keine Verbindung (offline?)'); }
  if (res.status === 401 || res.status === 403) throw new Error('API-Key ungültig');
  if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + (await res.text()).slice(0, 120));
  const body = await res.text(); try { return body ? JSON.parse(body) : null; } catch (e) { return null; } // DELETE antwortet ohne Inhalt
}
// Verschobenen Lauf sofort an intervals.icu weitergeben, ohne extra Knopfdruck
async function icuMoved(key, date) {
  const ses = sessionByKey(key); if (!icuOn() || !ses || ses.kind !== 'run' || ses.done || date < iso(today())) return;
  try { await icuSend([{ ses, date }]); refresh(); toast('Verschoben und gesendet. Jetzt die Suunto-App öffnen.'); }
  catch (e) { toast('Verschoben, aber nicht gesendet: ' + e.message); }
}
// Android: Suunto-App direkt öffnen, sie holt neue Trainings erst beim Synchronisieren
function suuntoBtn() { return /Android|Linux/i.test(navigator.userAgent) ? '<a class="btn small" href="intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.stt.android.suunto;end">' + ICON.watch + ' Suunto-App öffnen</a>' : ''; }
const icuExt = key => ((S.icuSent || {})[key] || {}).ext || 'gipfelform-' + key;
// Termin löschen und unter neuer Kennung anlegen: Suunto bekommt dann einen neuen Guide statt einer Änderung
async function icuRenew(ses, date) {
  const old = icuExt(ses.key), prev = ((S.icuSent || {})[ses.key] || {}).date || date, a = [prev, date].sort();
  const evs = await icuFetch('/events?oldest=' + iso(addDays(parseISO(a[0]), -7)) + '&newest=' + iso(addDays(parseISO(a[1]), 14)));
  for (const ev of (Array.isArray(evs) ? evs : []).filter(e => e.external_id === old && e.category === 'WORKOUT')) await icuFetch('/events/' + encodeURIComponent(ev.id), { method: 'DELETE' });
  S.icuSent = S.icuSent || {}; S.icuSent[ses.key] = Object.assign({}, S.icuSent[ses.key], { ext: 'gipfelform-' + ses.key + '-n' + Date.now().toString(36) });
  await icuSend([{ ses, date }]);
}
// Termine aus einer früheren Plan-Einteilung (z. B. Startdatum geändert) entfernen und durch den richtigen Lauf ersetzen.
// Fasst nur künftige Termine an, die diese App selbst angelegt hat.
async function icuClean(keep) {
  const evs = await icuFetch('/events?oldest=' + iso(today()) + '&newest=' + iso(addDays(today(), 13)));
  const add = new Map();
  for (const ev of Array.isArray(evs) ? evs : []) {
    const m = String(ev.external_id || '').match(/^gipfelform-((\d+)-(run[12]))(-n[a-z0-9]+)?$/);
    if (!m || ev.category !== 'WORKOUT' || keep.includes(m[1])) continue;
    const date = String(ev.start_date_local || '').slice(0, 10), ses = sessionByKey(m[1]), sent = (S.icuSent || {})[m[1]] || {};
    if (ses && ses.done) continue;
    const w = weekOf(parseISO(date)), moved = ses && ses.ov && ses.ov.date === date;
    const old = sent.start ? sent.start !== S.settings.startDate : Number(m[2]) !== w;
    if (!old || moved) continue;
    await icuFetch('/events/' + encodeURIComponent(ev.id), { method: 'DELETE' });
    if (S.icuSent) delete S.icuSent[m[1]];
    const neu = w >= 1 && weekSessions(w).find(x => x.slot === m[3]);
    if (neu && neu.kind === 'run' && !neu.done && !neu.skipped && !keep.includes(neu.key)) add.set(neu.key, { ses: neu, date: iso(plannedDate(neu)) });
  }
  if (add.size) await icuPost([...add.values()]);
  save();
  return add.size;
}
async function icuSend(list) {
  const r = await icuPost(list);
  try { await icuClean(list.map(x => x.ses.key)); } catch (e) { console.warn('Aufräumen in intervals.icu', e); toast('Gesendet, aber alte Termine nicht aufgeräumt: ' + e.message); }
  return r;
}
async function icuPost(list) {
  const evs = list.map(({ ses, date }) => ({
    category: 'WORKOUT', start_date_local: date + 'T00:00:00', type: 'Run', target: 'HR',
    name: icuName(ses.title), description: icuText(ses.tpl), external_id: icuExt(ses.key)
  }));
  const r = await icuFetch('/events/bulk?upsert=true&upsertOnUid=false&updatePlanApplied=false', { method: 'POST', body: JSON.stringify(evs) });
  S.icuSent = S.icuSent || {};
  list.forEach(({ ses, date }) => { S.icuSent[ses.key] = Object.assign({}, S.icuSent[ses.key], { at: Date.now(), date, start: S.settings.startDate }); });
  save();
  return r;
}
async function icuActivities(oldest) {
  const a = await icuFetch('/activities?oldest=' + oldest + '&fields=id,start_date_local,type,name,distance,moving_time,average_heartrate,max_heartrate,total_elevation_gain');
  return (Array.isArray(a) ? a : []).sort((x, y) => String(y.start_date_local).localeCompare(String(x.start_date_local)));
}
// Aktivitäten von der Uhr übernehmen (alle Sportarten). Bereits erfasste Einheiten werden ergänzt statt doppelt angelegt.
async function icuSync() {
  if (!icuOn()) return { added: 0, linked: 0 };
  const since = S.icuLastSync ? iso(addDays(parseISO(S.icuLastSync), -3)) : iso(addDays(today(), -21));
  const acts = await icuActivities(since);
  let added = 0, linked = 0;
  acts.forEach(a => {
    if (!a || a.id == null || S.sessions.some(r => String(r.icuId) === String(a.id))) return;
    const date = String(a.start_date_local || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const sport = ICU_SPORT[a.type] || 'sonst', isRun = sport === 'lauf' || sport === 'trail';
    const dur = a.moving_time ? Math.round(a.moving_time / 60) : 0;
    const dist = a.distance ? Math.round(a.distance / 10) / 100 : null;
    const hm = a.total_elevation_gain ? Math.round(a.total_elevation_gain) : null;
    const hr = a.average_heartrate ? Math.round(a.average_heartrate) : null;
    const match = S.sessions.find(r => r.icuId == null && r.date === date && (
      (isRun && r.kind === 'run') || ((sport === 'kraft' || sport === 'zirkel') && r.kind === 'gym') ||
      (sport === 'wandern' && r.kind === 'outdoor') || (r.kind === 'extra' && r.sport === sport)));
    if (match) {
      match.icuId = a.id;
      if (match.kind === 'extra') { if (!match.dur) match.dur = dur; if (match.dist == null) match.dist = dist; if (match.hm == null) match.hm = hm; if (match.hr == null) match.hr = hr; }
      else if (match.run) { const r = match.run; if (r.dist == null) r.dist = dist; if (r.time == null) r.time = dur; if (r.hr == null) r.hr = hr; if (r.hm == null && hm) r.hm = hm; }
      else { match.dur = dur || match.dur; if (match.hr == null) match.hr = hr; }
      linked++; return;
    }
    const ts = Date.parse(a.start_date_local) || Date.now();
    const rec = { key: 'x-' + ts, kind: 'extra', sport, title: (SPORTS[sport] || SPORTS.sonst).n, date, ts, week: weekOf(parseISO(date)),
      dur, dist, hm, hr, rpe: null, note: a.name ? String(a.name).slice(0, 80) : '', src: 'uhr', icuId: a.id };
    if (isRun) { // Lauf einer offenen Plan-Einheit derselben Woche zuordnen
      const w = rec.week;
      const plan = w >= 1 ? weekSessions(w).filter(s => s.kind === 'run' && !s.done && !s.skipped && (s.date === null || s.date === date)) : [];
      if (plan.length) { const p = plan.find(s => s.slot === 'run1') || plan[0]; rec.key = p.key; rec.slot = p.slot; }
    }
    S.sessions.push(rec); added++;
  });
  S.sessions.sort((x, y) => x.ts - y.ts);
  S.icuLastSync = iso(today());
  save();
  return { added, linked };
}
function icuFetchBtn(key) { return icuOn() ? '<button class="btn small" data-act="icufetch" data-k="' + key + '">' + ICON.watch + ' Daten von der Uhr holen</button>' : ''; }

/* ================= Aktivität eintragen (spontan, andere Sportarten) ================= */
let NEW = null;
function newDefaults() { return { sport: 'langlauf', date: iso(today()), dur: '', dist: '', hm: '', hr: '', rpe: null, pain: null, note: '', edit: null }; }
function vNew() {
  if (!NEW) NEW = newDefaults();
  const sp = SPORTS[NEW.sport] || SPORTS.sonst, W = currentWeek();
  const inp = (f, label, mode, ph) => '<label class="fld v"><span>' + label + '</span><input class="in" type="text" inputmode="' + mode + '" data-nf="' + f + '" value="' + esc(NEW[f] ?? '') + '"' + (ph ? ' placeholder="' + ph + '"' : '') + '></label>';
  const own = NEW.edit ? '' : '<a class="scard" href="#mein"><span class="sicon gym">' + ICON.gym + '</span><span class="stext"><b>Eigenes Training im Gym</b><small>Mit Übungen, Sätzen und Gewichten</small></span></a>';
  let h = '<div class="pagehead"><a class="back" href="#heute">‹ Heute</a><h1>' + (NEW.edit ? 'Aktivität bearbeiten' : 'Aktivität eintragen') + '</h1>' +
    '<p class="muted">Spontanes Training oder andere Sportarten. Zählt in Wochenbelastung, Plan und beim Coach mit.</p></div>' + own;
  h += '<section class="card"><label class="lbl">Sportart</label><div class="sports">' +
    Object.entries(SPORTS).map(([k, s]) => '<button class="sport ' + (k === NEW.sport ? 'on' : '') + '" data-act="nsport" data-v="' + k + '">' + sportIcon(k) + '<span>' + esc(s.n) + '</span></button>').join('') + '</div>' +
    '<div class="grid2"><label class="fld v"><span>Datum</span><input class="in" type="date" data-nf="date" value="' + esc(NEW.date) + '"></label>' + inp('dur', 'Dauer in Minuten *', 'numeric', 'z. B. 90') + '</div>' +
    '<div class="grid3">' + inp('dist', 'Distanz km', 'decimal') + inp('hm', 'Höhenmeter', 'numeric') + inp('hr', 'Ø Puls', 'numeric') + '</div>' +
    '<label class="lbl">Anstrengung (RPE 1–10)</label>' + scaleHTML('nrpe', 'new', NEW.rpe, 1, 10) +
    '<p class="small muted">Ohne Angabe rechnet die App mit ' + sp.rpe + ' (typisch für ' + esc(sp.n) + ').</p>' +
    (sp.impact || NEW.sport === 'wandern' ? '<label class="lbl">Schienbein-Schmerz danach (0–10, optional)</label>' + scaleHTML('npain', 'new', NEW.pain) : '') +
    '<label class="lbl">Notiz</label><textarea class="in" rows="2" data-nf="note" placeholder="Wo, wie, Gefühl …">' + esc(NEW.note) + '</textarea>' +
    '<button class="btn primary block" data-act="nsave">Speichern</button>' + (NEW.edit ? '<button class="btn block" data-act="ncancel">Abbrechen</button>' : '') + '</section>';
  if (!NEW.edit) {
    h += '<h2 class="sec">Oder eine Plan-Einheit zusätzlich machen</h2><p class="small muted">Mit Sätzen, Gewichten und Timer, z. B. wenn du spontan ein drittes Mal ins Studio gehst.</p>' +
      weekSessions(W).filter(s => s.kind === 'gym' || s.kind === 'run').map(s => '<button class="scard" data-act="nplan" data-k="' + s.key + '"><span class="sicon ' + s.kind + '">' + kindIcon(s.kind) + '</span><span class="stext"><b>' + esc(baseTpl(W, s.slot).title) + '</b><small>' + SLOT_LABEL[s.slot] + ', zusätzlich</small></span></button>').join('');
  }
  h += '<p class="small muted mt">' + (icuOn() ? 'Mit der Uhr aufgezeichnete Aktivitäten kommen automatisch über intervals.icu, die musst du nicht eintragen.'
    : inArtifact() ? 'Tipp: Du kannst dem Coach auch einfach schreiben, z. B. „war heute 2 h langlaufen“. Er schlägt den Eintrag vor.' : 'Mit intervals.icu (Einstellungen) kommen Aktivitäten von der Suunto automatisch.') + '</p>';
  return h;
}
function saveNew() {
  const dur = toNum(NEW.dur); if (!dur || dur <= 0) { toast('Bitte die Dauer in Minuten eintragen'); return false; }
  const date = /^\d{4}-\d{2}-\d{2}$/.test(NEW.date || '') ? NEW.date : iso(today());
  const sp = SPORTS[NEW.sport] || SPORTS.sonst;
  const old = NEW.edit ? S.sessions.find(x => x.ts === NEW.edit) : null;
  const ts = old ? old.ts : Date.now();
  const r = Object.assign(old || {}, { key: old ? old.key : 'x-' + ts, kind: 'extra', sport: NEW.sport, title: old && old.src === 'uhr' ? old.title : sp.n,
    date, ts, week: weekOf(parseISO(date)), dur, dist: toNum(NEW.dist), hm: toNum(NEW.hm), hr: toNum(NEW.hr), rpe: NEW.rpe, note: NEW.note || '', src: old ? old.src : 'manuell' });
  if (NEW.pain != null) r.run = { pain: NEW.pain }; else delete r.run;
  if (!old) S.sessions.push(r);
  NEW = null; save(); return r;
}

/* ================= Tägliche Routine ================= */
function vRoutine(arg) {
  const rid = ROUTINES['daily_' + arg] ? 'daily_' + arg : arg;
  const R0 = ROUTINES[rid]; if (!R0) return '<p class="card">Nicht gefunden.</p>';
  const td = iso(today()), done = !!S.daily[td];
  let h = '<div class="pagehead"><a class="back" href="#heute">‹ Heute</a><h1>' + esc(R0.name) + '</h1><p class="muted">' + R0.min + ' Minuten · jeden Tag ein anderes Programm (A, B, C)</p></div>';
  h += '<section class="card"><ul class="rlist">' + R0.items.map(x => '<li>' + thumb(x.ex) + '<div class="rtext"><button class="link" data-act="ex" data-ex="' + x.ex + '">' + esc(EX[x.ex].n) + '</button><small class="muted">' + esc(dose(x.d, 1)) + '</small></div></li>').join('') + '</ul>' +
    '<div class="row"><button class="btn primary" data-act="guided" data-r="' + rid + '">' + ICON.play + ' Geführt starten</button>' +
    '<button class="btn ' + (done ? 'ok' : '') + '" data-act="dailydone" data-r="' + rid + '">' + (done ? ICON.check + ' Heute erledigt' : 'Als erledigt markieren') + '</button></div></section>';
  h += '<h2 class="sec">Andere Programme</h2>' + DAILY_ROTATION.filter(x => x !== rid).map(x => '<a class="scard" href="' + link('routine', x.replace('daily_', '')) + '"><span class="sicon">' + ICON.stretch + '</span><span class="stext"><b>' + esc(ROUTINES[x].name) + '</b><small>5 min</small></span></a>').join('');
  h += '<h2 class="sec">Letzte 4 Wochen</h2>' + streakCal();
  return h;
}
function streakCal() {
  const end = today(), start = addDays(monday(end), -21);
  let h = '<div class="cal">' + ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(d => '<span class="ch">' + d + '</span>').join('');
  for (let d = start; d <= end; d = addDays(d, 1)) h += '<span class="cd ' + (S.daily[iso(d)] ? 'on' : '') + (iso(d) === iso(end) ? ' now' : '') + '">' + d.getDate() + '</span>';
  return h + '</div><p class="small muted">Serie: ' + streak() + ' Tage am Stück</p>';
}

/* ================= Übungsbibliothek ================= */
const LIB = { q: '', c: '' };
function vLibrary() {
  return '<div class="pagehead"><h1>Übungen</h1><p class="muted">' + Object.keys(EX).length + ' Übungen mit Ausführung, Bild und Video</p></div>' +
    '<input class="in search" id="libq" type="search" placeholder="Suchen …" value="' + esc(LIB.q) + '">' +
    '<div class="chips">' + [['', 'Alle']].concat(Object.entries(CATS)).map(([k, v]) => '<button class="chip ' + (LIB.c === k ? 'on' : '') + '" data-act="cat" data-c="' + k + '">' + v + '</button>').join('') + '</div>' +
    '<div id="libList"></div>';
}
function renderLibList() {
  const el = $('#libList'); if (!el) return;
  const q = LIB.q.toLowerCase();
  const items = Object.entries(EX).filter(([k, e]) => (!LIB.c || e.c === LIB.c) && (!q || (e.n + ' ' + e.m).toLowerCase().includes(q)));
  el.innerHTML = items.length ? items.map(([k, e]) => '<button class="libitem" data-act="ex" data-ex="' + k + '">' + thumb(k) + '<span><b>' + esc(e.n) + '</b><small>' + esc(CATS[e.c]) + ' · ' + esc(e.m) + '</small></span></button>').join('') : '<p class="muted">Nichts gefunden.</p>';
}

/* ================= Timer ================= */
const TM = { running: false, paused: false, phases: [], idx: 0, rounds: 0, laps: [], tick: null, onDone: null, title: '' };
function buildPhases(cfg) {
  const P = [], prep = cfg.prep ?? 10;
  if (prep) P.push({ type: 'prep', label: 'Gleich geht’s los', dur: prep, next: (cfg.stations && cfg.stations[0]) || '' });
  if (cfg.mode === 'interval' || cfg.mode === 'tabata') {
    const st = (cfg.stations && cfg.stations.length) ? cfg.stations : ['Arbeit'];
    for (let r = 1; r <= cfg.rounds; r++) {
      st.forEach((name, i) => {
        P.push({ type: 'work', label: name, dur: cfg.work, round: r, rounds: cfg.rounds, st: i + 1, sts: st.length });
        const lastInRound = i === st.length - 1;
        if (lastInRound && r === cfg.rounds) return;
        const next = lastInRound ? st[0] : st[i + 1];
        if (lastInRound && cfg.roundRest) P.push({ type: 'rest', label: 'Rundenpause', dur: cfg.roundRest, next, round: r, rounds: cfg.rounds });
        else if (cfg.rest) P.push({ type: 'rest', label: 'Pause', dur: cfg.rest, next, round: r, rounds: cfg.rounds });
      });
    }
  } else if (cfg.mode === 'emom') {
    const st = (cfg.stations && cfg.stations.length) ? cfg.stations : ['Los!'];
    for (let r = 1; r <= cfg.rounds; r++) P.push({ type: 'work', label: st[(r - 1) % st.length], dur: cfg.interval || 60, round: r, rounds: cfg.rounds, next: r < cfg.rounds ? st[r % st.length] : '' });
  } else if (cfg.mode === 'amrap') {
    P.push({ type: 'work', label: 'AMRAP: so viele Runden wie möglich', dur: cfg.minutes * 60, amrap: true });
  } else if (cfg.mode === 'stopwatch') {
    P.push({ type: 'work', label: 'For Time', dur: cfg.cap ? cfg.cap * 60 : 0, up: true });
  }
  P.push({ type: 'done', label: 'Fertig!', dur: 0 });
  return P;
}
function totalSec(P) { return P.reduce((a, p) => a + (p.dur || 0), 0); }
function startTimer(cfg, title, onDone) {
  audio(); // Audio im Klick-Kontext freischalten
  TM.cfg = cfg; TM.title = title || ''; TM.phases = buildPhases(cfg); TM.idx = 0; TM.running = true; TM.paused = false;
  TM.rounds = 0; TM.laps = []; TM.onDone = onDone || null; TM.t0 = Date.now(); TM.pausedTotal = 0;
  $('#timer').hidden = false; document.body.classList.add('noscroll');
  enterPhase(0); keepAwake(true);
  clearInterval(TM.tick); TM.tick = setInterval(tickTimer, 100);
}
function enterPhase(i) {
  TM.idx = i; const p = TM.phases[i]; TM.lastBeep = null;
  if (!p || p.type === 'done') { finishTimer(); return; }
  TM.phaseStart = Date.now(); TM.phaseEnd = p.dur ? Date.now() + p.dur * 1000 : 0;
  if (p.type === 'work') { sigGo(); say(p.amrap ? 'Los' : p.label); }
  else if (p.type === 'rest') { sigRest(); say('Pause' + (p.next ? '. Als Nächstes ' + p.next : '')); }
  renderTimer();
}
function tickTimer() {
  if (!TM.running || TM.paused) return;
  const p = TM.phases[TM.idx]; if (!p) return;
  const now = Date.now();
  if (p.up) { if (p.dur && (now - TM.phaseStart) / 1000 >= p.dur) { enterPhase(TM.idx + 1); return; } renderTimer(); return; }
  const rem = (TM.phaseEnd - now) / 1000, s = Math.ceil(rem);
  if (s <= 5 && s >= 1 && TM.lastBeep !== s) { TM.lastBeep = s; countTick(s); }
  if (p.amrap && s === 60 && TM.lastBeep !== 'min') { TM.lastBeep = 'min'; say('Noch eine Minute'); }
  if (rem <= 0) { enterPhase(TM.idx + 1); return; }
  renderTimer();
}
function renderTimer() {
  const p = TM.phases[TM.idx]; if (!p) return;
  const el = $('#timer'); el.className = 'timer ' + p.type + (TM.paused ? ' paused' : '');
  const now = TM.paused ? TM.pausedAt : Date.now();
  const shown = p.up ? (now - TM.phaseStart) / 1000 : Math.max(0, (TM.phaseEnd - now) / 1000);
  if (!p.up && !TM.paused && shown <= 5) el.className += ' count';
  const frac = p.up ? (p.dur ? shown / p.dur : 0) : (p.dur ? 1 - shown / p.dur : 0);
  const typeLabel = { prep: 'Bereit machen', work: p.up ? 'Läuft' : (p.amrap ? 'AMRAP' : 'Arbeit'), rest: p.label }[p.type];
  const info = p.round ? 'Runde ' + p.round + '/' + p.rounds + (p.sts > 1 ? ' · Station ' + p.st + '/' + p.sts : '') : '';
  $('#tTitle').textContent = TM.title;
  $('#tType').textContent = typeLabel;
  $('#tTime').textContent = p.up ? mmss(Math.floor(shown)) : mmss(Math.ceil(shown));
  $('#tLabel').textContent = p.type === 'rest' ? (p.next ? 'Als Nächstes: ' + p.next : '') : (p.type === 'prep' ? (p.next ? 'Start mit: ' + p.next : '') : (p.amrap || p.up ? '' : p.label));
  $('#tInfo').textContent = info + (p.next && p.type === 'work' && !p.amrap ? (info ? ' · ' : '') + 'danach: ' + p.next : '');
  $('#tBar').style.width = Math.min(100, Math.max(0, frac * 100)) + '%';
  $('#tPause').innerHTML = TM.paused ? ICON.play + ' Weiter' : ICON.pause + ' Pause';
  $('#tExtra').innerHTML = p.amrap ? '<button class="tbtn big" data-act="tround">+1 Runde (' + TM.rounds + ')</button>'
    : p.up ? '<button class="tbtn big" data-act="tfin">Fertig! Zeit stoppen</button>' : '';
  $('#tDone').hidden = true; $('#tControls').hidden = false;
}
function pauseTimer() {
  if (TM.paused) { const d = Date.now() - TM.pausedAt; TM.phaseEnd += d; TM.phaseStart += d; TM.pausedTotal += d; TM.paused = false; }
  else { TM.paused = true; TM.pausedAt = Date.now(); }
  renderTimer();
}
function finishTimer(result) {
  TM.running = false; clearInterval(TM.tick); keepAwake(false);
  sigDone(); say('Fertig. Stark!');
  const p = TM.phases[TM.idx] || {};
  let res = result;
  if (!res && TM.cfg.mode === 'amrap') res = TM.rounds + ' Runden';
  const total = Math.round((Date.now() - TM.t0 - TM.pausedTotal) / 1000);
  $('#timer').className = 'timer done';
  $('#tType').textContent = 'Fertig!'; $('#tTime').textContent = mmss(total); $('#tLabel').textContent = res ? 'Ergebnis: ' + res : 'Gesamtzeit';
  $('#tInfo').textContent = ''; $('#tBar').style.width = '100%'; $('#tExtra').innerHTML = '';
  $('#tControls').hidden = true; $('#tDone').hidden = false;
  TM.result = res || mmss(total);
  if (TM.onDone) { try { TM.onDone(TM.result); } catch (e) { /* */ } }
  void p;
}
function closeTimer() {
  TM.running = false; clearInterval(TM.tick); keepAwake(false);
  $('#timer').hidden = true; document.body.classList.remove('noscroll');
  if (curRoute === 's') refresh();
}

/* ---------- Pausentimer zwischen Sätzen ---------- */
const RT = { end: 0, tick: null };
function startRest(sec) {
  audio();
  RT.end = Date.now() + sec * 1000; RT.total = sec; RT.lb = null;
  $('#rest').hidden = false; keepAwake(true); // Bildschirm an lassen, sonst kommt das Signal bei gesperrtem Handy nicht
  clearInterval(RT.tick); RT.tick = setInterval(restTick, 250); restTick();
}
function restTick() {
  const rem = Math.ceil((RT.end - Date.now()) / 1000);
  if (rem <= 0) {
    clearInterval(RT.tick); sigGo(); $('#rest').classList.add('count'); if (!TM.running && !MET.on) keepAwake(false);
    $('#restTime').textContent = 'Los!'; $('#restBar').style.width = '100%';
    setTimeout(() => { if (Date.now() >= RT.end) $('#rest').hidden = true; }, 3500);
    return;
  }
  if (rem <= 5 && RT.lb !== rem) { RT.lb = rem; countTick(rem); }
  $('#rest').classList.toggle('count', rem <= 5);
  $('#restTime').textContent = mmss(rem);
  $('#restBar').style.width = (100 - rem / RT.total * 100) + '%';
}

/* ---------- Metronom (Schrittfrequenz) ---------- */
const MET = { on: false, timer: null, next: 0 };
function toggleMetronome() {
  const a = audio(); if (!a) { toast('Audio nicht verfügbar'); return; }
  if (MET.on) { MET.on = false; clearInterval(MET.timer); keepAwake(false); refresh(); return; }
  MET.on = true; MET.next = a.currentTime + 0.1; keepAwake(true);
  MET.timer = setInterval(() => {
    const bpm = Math.max(120, Math.min(220, Number(S.settings.metronome) || 170)), step = 60 / bpm;
    while (MET.next < a.currentTime + 0.25) {
      const o = a.createOscillator(), g = a.createGain();
      o.frequency.value = 1500; g.gain.setValueAtTime(0.35, MET.next); g.gain.exponentialRampToValueAtTime(0.0001, MET.next + 0.04);
      o.connect(g); g.connect(a.destination); o.start(MET.next); o.stop(MET.next + 0.05);
      MET.next += step;
    }
  }, 50);
  refresh();
}

/* ---------- Ansicht: Timer ---------- */
let timerTab = 'interval';
const TAB_LABEL = { interval: 'Intervall / Zirkel', emom: 'EMOM', amrap: 'AMRAP', tabata: 'Tabata', stopwatch: 'Stoppuhr', metro: 'Metronom' };
function stepper(tab, field, val, opt) {
  const isTime = opt.time;
  return '<div class="stp"><span class="stpl">' + opt.label + '</span><div class="stpc"><button class="btn icon" data-act="step" data-t="' + tab + '" data-f="' + field + '" data-d="-' + opt.step + '" data-min="' + (opt.min ?? 0) + '">−</button>' +
    '<input class="in" type="text" inputmode="' + (isTime ? 'text' : 'numeric') + '" data-tf="' + tab + '.' + field + '" data-time="' + (isTime ? 1 : 0) + '" value="' + (isTime ? mmss(val) : val) + '">' +
    '<button class="btn icon" data-act="step" data-t="' + tab + '" data-f="' + field + '" data-d="' + opt.step + '" data-min="' + (opt.min ?? 0) + '">+</button></div></div>';
}
function timerCfg(tab) {
  const f = S.tf[tab] || {};
  const stations = String(f.stations || '').split('\n').map(s => s.trim()).filter(Boolean);
  if (tab === 'interval') return { mode: 'interval', prep: f.prep, work: f.work, rest: f.rest, rounds: f.rounds, roundRest: f.roundRest, stations };
  if (tab === 'tabata') return { mode: 'tabata', prep: f.prep, work: f.work, rest: f.rest, rounds: f.rounds, stations: [] };
  if (tab === 'emom') return { mode: 'emom', prep: 10, interval: f.interval, rounds: f.rounds, stations };
  if (tab === 'amrap') return { mode: 'amrap', prep: 10, minutes: f.minutes };
  if (tab === 'stopwatch') return { mode: 'stopwatch', prep: 10, cap: f.cap };
  return null;
}
function updateTimerTotal() {
  const el = $('#tTotal'); if (!el) return;
  const c = timerCfg(timerTab); if (!c) { el.textContent = ''; return; }
  const t = totalSec(buildPhases(c));
  el.textContent = c.mode === 'stopwatch' ? (c.cap ? 'Zeitlimit ' + c.cap + ' min' : 'ohne Zeitlimit') : 'Gesamtdauer ' + mmss(t);
}
function vTimer(tab) {
  if (tab && TAB_LABEL[tab]) timerTab = tab;
  const t = timerTab, f = S.tf[t] || {};
  let h = '<div class="pagehead"><h1>Timer</h1></div><div class="chips">' + Object.entries(TAB_LABEL).map(([k, v]) => '<a class="chip ' + (k === t ? 'on' : '') + '" href="' + link('timer', k) + '">' + v + '</a>').join('') + '</div><section class="card">';
  if (t === 'interval') {
    h += '<p class="small muted">Für Zirkel: Stationen eintragen (eine pro Zeile). Leer lassen = einfache Intervalle.</p>' +
      stepper(t, 'work', f.work, { label: 'Arbeit', step: 5, min: 5, time: 1 }) + stepper(t, 'rest', f.rest, { label: 'Pause', step: 5, time: 1 }) +
      stepper(t, 'rounds', f.rounds, { label: 'Runden', step: 1, min: 1 }) + stepper(t, 'roundRest', f.roundRest, { label: 'Rundenpause', step: 15, time: 1 }) +
      stepper(t, 'prep', f.prep, { label: 'Vorlauf', step: 5, time: 1 }) +
      '<label class="lbl">Stationen</label><textarea class="in" rows="5" data-tf="interval.stations" placeholder="Goblet Squat&#10;Liegestütze&#10;Kettlebell Swing">' + esc(f.stations || '') + '</textarea>';
  } else if (t === 'emom') {
    h += '<p class="small muted">Every Minute On the Minute: zu jedem Intervallstart die Aufgabe erledigen, Rest ist Pause. Mehrere Aufgaben (eine pro Zeile) wechseln sich ab.</p>' +
      stepper(t, 'interval', f.interval, { label: 'Intervall', step: 15, min: 15, time: 1 }) + stepper(t, 'rounds', f.rounds, { label: 'Anzahl', step: 1, min: 1 }) +
      '<label class="lbl">Aufgaben</label><textarea class="in" rows="4" data-tf="emom.stations" placeholder="12 Kettlebell Swings&#10;10 Thruster">' + esc(f.stations || '') + '</textarea>';
  } else if (t === 'amrap') {
    h += '<p class="small muted">As Many Rounds As Possible: Countdown, Runden per Knopf zählen.</p>' + stepper(t, 'minutes', f.minutes, { label: 'Minuten', step: 1, min: 1 });
  } else if (t === 'tabata') {
    h += '<p class="small muted">Klassisch 8 × 20 s Vollgas / 10 s Pause.</p>' + stepper(t, 'work', f.work, { label: 'Arbeit', step: 5, min: 5, time: 1 }) +
      stepper(t, 'rest', f.rest, { label: 'Pause', step: 5, time: 1 }) + stepper(t, 'rounds', f.rounds, { label: 'Runden', step: 1, min: 1 });
  } else if (t === 'stopwatch') {
    h += '<p class="small muted">For Time: so schnell wie möglich, optional mit Zeitlimit (0 = keins).</p>' + stepper(t, 'cap', f.cap, { label: 'Zeitlimit min', step: 1 });
  } else if (t === 'metro') {
    h += '<p class="small">Schrittfrequenz üben: 5–10 % mehr als deine aktuelle Kadenz (steht in der Suunto-App) senkt die Belastung fürs Schienbein. Kopfhörer, Takt mitlaufen.</p>' +
      '<div class="stp"><span class="stpl">Schritte/min</span><div class="stpc"><button class="btn icon" data-act="metstep" data-d="-2">−</button><input class="in" type="text" inputmode="numeric" data-bind="metronome" value="' + (S.settings.metronome || 170) + '"><button class="btn icon" data-act="metstep" data-d="2">+</button></div></div>' +
      '<button class="btn primary block" data-act="metro">' + (MET.on ? ICON.pause + ' Stopp' : ICON.play + ' Start') + '</button>' +
      '<p class="small muted">Hinweis: Bei gesperrtem Bildschirm kann Android den Ton anhalten.</p></section>';
    return h;
  }
  h += '<p class="muted small" id="tTotal"></p><button class="btn primary block big" data-act="tstart">' + ICON.play + ' Start</button>' +
    '<div class="row"><button class="btn small" data-act="psave">Als Vorlage speichern</button><button class="btn small" data-act="sigtest">Ton testen</button></div></section>';
  const ps = S.presets.filter(p => p.tab === t);
  if (ps.length) h += '<h2 class="sec">Vorlagen</h2>' + ps.map(p => '<div class="preset"><button class="link" data-act="pload" data-id="' + p.id + '">' + esc(p.name) + '</button><button class="btn icon small" data-act="pdel" data-id="' + p.id + '" aria-label="Löschen">' + ICON.close + '</button></div>').join('');
  return h;
}

/* ================= Verlauf ================= */
function progressPoints(ex) {
  const pts = [];
  S.sessions.forEach(s => (s.items || []).forEach(it => {
    if (it.ex !== ex) return;
    const ws = (it.sets || []).filter(z => z.done && hasLoad(ex, z));
    if (ws.length) pts.push({ date: parseISO(s.date), kg: Math.max(...ws.map(z => z.kg)) });
  }));
  return pts;
}
function lineChart(pts, opt = {}) {
  if (!pts.length) return '<p class="muted small">Noch keine Daten.</p>';
  const W = 320, H = 150, pl = 34, pr = 10, pt = 12, pb = 24;
  const xs = pts.map(p => +p.x), ys = pts.map(p => p.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= DAY_MS; x1 += DAY_MS; }
  let y0 = opt.min ?? Math.min(...ys), y1 = opt.max ?? Math.max(...ys); if (y0 === y1) { y0 -= 1; y1 += 1; }
  const pad = (y1 - y0) * 0.1; if (opt.min == null) y0 -= pad; if (opt.max == null) y1 += pad;
  const X = x => pl + (x - x0) / (x1 - x0) * (W - pl - pr), Y = y => H - pb - (y - y0) / (y1 - y0) * (H - pt - pb);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + X(+p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ');
  let g = '';
  for (let i = 0; i <= 2; i++) { const v = y0 + (y1 - y0) * i / 2, y = Y(v); g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" class="grid"/><text x="' + (pl - 4) + '" y="' + (y + 4) + '" class="ax" text-anchor="end">' + num(v, 0) + '</text>'; }
  g += '<text x="' + pl + '" y="' + (H - 6) + '" class="ax">' + fmtDate(new Date(x0)) + '</text><text x="' + (W - pr) + '" y="' + (H - 6) + '" class="ax" text-anchor="end">' + fmtDate(new Date(x1)) + '</text>';
  const dots = pts.map(p => '<circle cx="' + X(+p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="3.5" class="dot ' + (p.cls || '') + '"><title>' + fmtDate(p.x) + ': ' + num(p.y) + ' ' + (opt.unit || '') + '</title></circle>').join('');
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img">' + g + (pts.length > 1 ? '<path d="' + path + '" class="line"/>' : '') + dots + '</svg>';
}
let histEx = '';
function vHistory() {
  const ses = [...S.sessions].reverse();
  const w = currentWeek(), wl = weekSessions(w), must = wl.filter(s => !s.optional);
  let h = '<div class="pagehead"><h1>Verlauf</h1></div>' + lbTabs('verlauf') + '<div class="kpis">' +
    '<div class="kpi"><b>' + S.sessions.length + '</b><small>Einheiten gesamt</small></div>' +
    '<div class="kpi"><b>' + wl.filter(s => s.done).length + '/' + must.length + '</b><small>diese Woche (Pflicht)</small></div>' +
    '<div class="kpi"><b>' + streak() + '</b><small>Tage 5-min-Serie</small></div></div>';
  h += '<div class="row"><a class="btn primary" href="#neu">' + ICON.plus + ' Aktivität eintragen</a>' + (icuOn() ? '<button class="btn" data-act="icusync">' + ICON.watch + ' Mit Uhr abgleichen</button>' : '') + '</div>';
  // Belastung je Woche (alle Sportarten)
  const weeks = []; for (let x = Math.max(1, w - 7); x <= w; x++) weeks.push({ w: x, st: weekStats(x) });
  const maxL = Math.max(1, ...weeks.map(x => x.st.load));
  h += '<section class="card"><h3>Belastung pro Woche</h3><p class="small muted">Alle Einheiten und Sportarten, Minuten × Anstrengung</p><div class="bars">' +
    weeks.map(x => '<div class="bar"><span class="bl">W' + x.w + '</span><span class="bt"><i style="width:' + Math.round(x.st.load / maxL * 100) + '%"></i></span><span class="bv">' + x.st.load + '</span></div>').join('') +
    '</div><p class="small muted">Diese Woche: ' + Math.round(weeks[weeks.length - 1].st.ausdauer) + ' min Ausdauer, ' + Math.round(weeks[weeks.length - 1].st.hm) + ' Höhenmeter.</p></section>';
  // VO2max
  const vo = S.vo2.map(v => ({ x: parseISO(v.date), y: v.value, cls: v.src === 'Uhr' ? 'b' : '' })).sort((a, b) => a.x - b.x);
  h += '<section class="card"><div class="bh"><h3>VO2max</h3><span class="legend"><i class="dot"></i>Test <i class="dot b"></i>Uhr</span></div>' + lineChart(vo, { unit: 'ml/kg/min' }) +
    '<div class="row"><input class="in" id="vo2v" type="text" inputmode="decimal" placeholder="Wert von der Uhr, z. B. 46"><button class="btn" data-act="vo2add">Eintragen</button></div>' +
    (S.vo2.length ? '<ul class="plain small">' + [...S.vo2].reverse().slice(0, 6).map(v => '<li>' + fmtDate(parseISO(v.date)) + ': <b>' + num(v.value) + '</b> (' + esc(v.src) + ')' + (v.dist ? ' · ' + v.dist + ' m' : '') + '</li>').join('') + '</ul>' : '') + '</section>';
  // Schienbein
  const sp = Object.entries(S.shin).map(([d, v]) => ({ x: parseISO(d), y: v })).filter(p => today() - p.x <= 70 * DAY_MS).sort((a, b) => a.x - b.x);
  h += '<section class="card"><h3>Schienbein-Schmerz (morgens, letzte 10 Wochen)</h3>' + lineChart(sp, { min: 0, max: 10 }) + '</section>';
  // Kraft
  const exs = [...new Set(S.sessions.flatMap(s => (s.items || []).filter(i => (i.sets || []).some(z => z.done && z.kg > 0)).map(i => i.ex)))];
  if (!histEx || !exs.includes(histEx)) histEx = exs.includes('back_squat') ? 'back_squat' : (exs[0] || '');
  h += '<section class="card"><h3>Kraftentwicklung</h3>' + (exs.length
    ? '<select class="in" id="histEx">' + exs.map(e => '<option value="' + e + '" ' + (e === histEx ? 'selected' : '') + '>' + esc(EX[e] ? EX[e].n : e) + '</option>').join('') + '</select>' + lineChart(progressPoints(histEx).map(p => ({ x: p.date, y: p.kg })), { unit: kgUnit(histEx) })
    : '<p class="muted small">Erscheint nach den ersten Einheiten mit Gewicht.</p>') + '</section>';
  // Liste
  h += '<h2 class="sec">Einheiten</h2>' + (ses.length ? ses.map(s => '<a class="scard" href="' + link('log', s.ts) + '"><span class="sicon ' + s.kind + '">' + recIcon(s) + '</span><span class="stext"><b>' + esc(s.title) + '</b><small>' + fmtDate(parseISO(s.date), { weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit' }) + (s.week >= 1 ? ' · Woche ' + s.week : '') + summaryLine(s) + '</small></span></a>').join('') : '<p class="muted">Noch keine Einheiten gespeichert.</p>');
  return h;
}
function summaryLine(s) {
  if (s.kind === 'extra') {
    const p = [];
    if (s.dur) p.push(Math.round(s.dur) + ' min'); if (s.dist) p.push(num(s.dist) + ' km'); if (s.hm) p.push(Math.round(s.hm) + ' hm');
    if (s.hr) p.push('Ø ' + s.hr + ' bpm'); if (s.rpe) p.push('RPE ' + s.rpe); if (s.run && s.run.pain != null) p.push('Schmerz ' + s.run.pain);
    if (s.src === 'uhr') p.push('von der Uhr');
    return p.length ? ' · ' + p.join(' · ') : '';
  }
  if (s.run) {
    const r = s.run; const p = [];
    if (r.dist) p.push(num(r.dist) + ' km'); if (r.time) p.push(r.time + ' min'); if (r.hours) p.push(num(r.hours) + ' h'); if (r.hm) p.push(r.hm + ' hm');
    if (r.testm) p.push(r.testm + ' m (Test)'); if (r.pain != null) p.push('Schmerz ' + r.pain);
    return p.length ? ' · ' + p.join(' · ') : '';
  }
  const sets = (s.items || []).reduce((a, i) => a + (i.sets || []).filter(z => z.done).length, 0);
  return ' · ' + sets + ' Sätze' + (s.hr ? ' · Ø ' + s.hr + ' bpm' : '') + (s.rpe ? ' · RPE ' + s.rpe : '');
}
function vLog(ts) {
  const s = S.sessions.find(x => String(x.ts) === String(ts));
  if (!s) return '<p class="card">Eintrag nicht gefunden.</p>';
  let h = '<div class="pagehead"><a class="back" href="#verlauf">‹ Verlauf</a><h1>' + esc(s.title) + '</h1><p class="muted">' + fmtDate(parseISO(s.date), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (s.week >= 1 ? ' · Woche ' + s.week : '') + '</p></div><section class="card">';
  if (s.kind === 'extra') {
    h += '<p>' + esc((SPORTS[s.sport] || SPORTS.sonst).n) + summaryLine(s) + '</p><p class="small muted">Belastung: ' + recLoad(s) + ' Punkte' + (s.rpe ? '' : ' (Anstrengung geschätzt)') + '</p>';
    if (s.note) h += '<p class="muted">' + esc(s.note) + '</p>';
    if (canDetail(s)) h += '<button class="btn primary" data-act="mdetail" data-ts="' + s.ts + '">' + ICON.plus + ' Übungen eintragen</button>';
    const wk = weekOf(parseISO(s.date));
    const plan = s.key.startsWith('x-') && wk >= 1 ? weekSessions(wk).filter(p => !p.done && !p.skipped) : [];
    h += '</section><div class="row"><button class="btn" data-act="nedit" data-ts="' + s.ts + '">Bearbeiten</button><button class="btn danger" data-act="logdel" data-ts="' + s.ts + '">Löschen</button></div>';
    if (!s.key.startsWith('x-')) h += '<div class="note ok small">Zählt als Plan-Einheit „' + esc((sessionByKey(s.key) || {}).title || s.key) + '“. <button class="link" data-act="unassign" data-ts="' + s.ts + '">Zuordnung lösen</button></div>';
    else if (plan.length) h += '<details class="card" data-id="assign"><summary>Als Plan-Einheit zählen lassen</summary><p class="small muted">Z. B. wenn der Lauf der geplante Hauptlauf war.</p>' +
      plan.map(p => '<button class="scard" data-act="assign" data-ts="' + s.ts + '" data-k="' + p.key + '"><span class="sicon ' + p.kind + '">' + kindIcon(p.kind) + '</span><span class="stext"><b>' + esc(p.title) + '</b><small>' + SLOT_LABEL[p.slot] + '</small></span></button>').join('') + '</details>';
    return h;
  }
  if (s.run) h += '<p>' + summaryLine(s).replace(/^ · /, '') + (s.run.hr ? ' · Ø ' + s.run.hr + ' bpm' : '') + (s.run.art === 'Alternative' ? ' · Alternative (Crosstraining)' : '') + '</p>';
  (s.items || []).forEach(i => {
    const d = (i.sets || []).filter(z => z.done); if (!d.length) return;
    h += '<p><b>' + esc(EX[i.ex] ? EX[i.ex].n : i.ex) + ':</b> ' + d.map(z => kgTxt(i.ex, z) + (z.reps ?? esc(i.r || '✓'))).join(', ') + '</p>';
  });
  (s.blocks || []).forEach(b => { h += '<p><b>' + esc(b.name) + ':</b> ' + esc(b.result || (b.done ? 'erledigt' : '–')) + '</p>'; });
  if (s.rpe) h += '<p>RPE: ' + s.rpe + '</p>';
  if (s.note) h += '<p class="muted">' + esc(s.note) + '</p>';
  if (s.mine) {
    h += '<p class="small muted">' + Math.round(recMin(s)) + ' min · Belastung ' + recLoad(s) + ' Punkte' + (s.hr ? ' · Ø ' + s.hr + ' bpm' : '') + (s.icuId != null ? ' · mit Uhrdaten' : '') + '</p><button class="btn small" data-act="mdetail" data-ts="' + s.ts + '">Übungen bearbeiten</button></section>';
    const plan = isMineKey(s.key) ? mineOpenPlan(s.date) : [];
    if (!isMineKey(s.key)) h += '<div class="note ok small">Zählt als ' + esc(SLOT_LABEL[s.slot] || s.key) + '. <button class="link" data-act="unassign" data-ts="' + s.ts + '">Zuordnung lösen</button></div>';
    else if (plan.length) h += '<details class="card" data-id="assign"><summary>Als Plan-Einheit zählen lassen</summary>' + plan.map(p => '<button class="scard" data-act="assign" data-ts="' + s.ts + '" data-k="' + p.key + '"><span class="sicon gym">' + ICON.gym + '</span><span class="stext"><b>' + esc(p.title) + '</b><small>' + SLOT_LABEL[p.slot] + '</small></span></button>').join('') + '</details>';
    return h + '<div class="row">' + (mineById(s.tid) ? '<button class="btn" data-act="mstart" data-id="' + s.tid + '">' + ICON.play + ' Nochmal machen</button>' : '') + '<button class="btn danger" data-act="logdel" data-ts="' + s.ts + '">Eintrag löschen</button></div>';
  }
  h += '</section><div class="row"><a class="btn" href="' + link('s', s.key) + '">Plan-Einheit öffnen</a><button class="btn danger" data-act="logdel" data-ts="' + s.ts + '">Eintrag löschen</button></div>';
  return h;
}

/* ================= Logbuch ================= */
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
let LB = { m: '', q: '' };
const pad2 = n => String(n).padStart(2, '0');
function lbTabs(on) {
  return '<div class="seg segnav"><a class="' + (on === 'verlauf' ? 'on' : '') + '" href="#verlauf">Verlauf</a><a class="' + (on === 'logbuch' ? 'on' : '') + '" href="#logbuch">Logbuch</a></div>';
}
function lbMap() { // Datum -> { app: Einheiten aus der App, gk: importierter Gymky-Tag }
  const m = {}, get = d => m[d] || (m[d] = { app: [], gk: null });
  S.sessions.forEach(s => { if (s.date) get(s.date).app.push(s); });
  (S.hist || []).forEach(h => { get(h.date).gk = h; });
  return m;
}
function parseSets(a) { return (a || []).map(x => { const [k, r] = String(x).split('x'); return { kg: Number(k) || 0, reps: Number(r) || 0 }; }); }
function recSets(s) { return (s.items || []).flatMap(i => (i.sets || []).filter(z => z.done).map(z => ({ kg: hasLoad(i.ex, z) ? kgTotal(i.ex, z.kg) : 0, reps: z.reps || 0 }))); }
function setAgg(sets) { let vol = 0, top = 0; sets.forEach(z => { if (z.kg > 0) { vol += z.kg * z.reps; top = Math.max(top, z.kg); } }); return { n: sets.length, vol, top }; }
function dayAgg(e) {
  let n = 0, vol = 0, dur = 0;
  e.app.forEach(s => { const a = setAgg(recSets(s)); n += a.n; vol += a.vol; dur += Math.round(recMin(s) || 0); });
  if (e.gk) { const a = setAgg(parseSets(e.gk.sets)); n += a.n; vol += a.vol; dur += e.gk.dur || 0; }
  return { n, vol, dur };
}
function groupSets(sets) { // gleiche Kombinationen zusammenfassen, schwere zuerst
  const g = {}; sets.forEach(z => { const k = z.kg + 'x' + z.reps; g[k] = g[k] || { kg: z.kg, reps: z.reps, c: 0 }; g[k].c++; });
  return Object.values(g).sort((a, b) => b.kg - a.kg || b.reps - a.reps);
}
const setTxt = z => (z.kg > 0 ? num(z.kg) + ' kg × ' : 'o. Gew. × ') + z.reps;
function bwSorted() { return [...(S.bw || [])].sort((a, b) => String(a.date).localeCompare(String(b.date))); }
function lbDur(min) { return min >= 60 ? Math.floor(min / 60) + ' h ' + pad2(min % 60) + ' min' : min + ' min'; }
function lbCalendar(m, map) {
  const [y, mo] = m.split('-').map(Number), n = new Date(y, mo, 0).getDate(), off = (new Date(y, mo - 1, 1).getDay() + 6) % 7, td = iso(today());
  const bwd = new Set((S.bw || []).map(x => x.date));
  let h = '<div class="lbcal"><div class="lbh">' + ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => '<span>' + x + '</span>').join('') + '</div><div class="lbg">';
  for (let i = 0; i < off; i++) h += '<span class="lbd e"></span>';
  for (let d = 1; d <= n; d++) {
    const ds = m + '-' + pad2(d), e = map[ds];
    const cls = 'lbd' + (e && e.app.length ? ' a' : '') + (e && e.gk ? ' g' : '') + (ds === td ? ' t' : '') + (S.lognotes[ds] || bwd.has(ds) ? ' n' : '');
    h += '<button class="' + cls + '" data-act="lbday" data-d="' + ds + '" aria-label="' + d + '. ' + MONTHS[mo - 1] + (e ? ', Training' : '') + '">' + d + '</button>';
  }
  return h + '</div></div><p class="lblegend"><i class="k a"></i>App-Einheit <i class="k g"></i>Gymky <i class="k n"></i>Notiz/Gewicht</p>';
}
function exIndex() {
  const m = {};
  S.sessions.forEach(s => (s.items || []).forEach(i => {
    const sets = (i.sets || []).filter(z => z.done); if (!sets.length) return;
    const o = m[i.ex] || (m[i.ex] = { ex: i.ex, n: 0, last: '', best: 0 });
    o.n++; if (String(s.date) > o.last) o.last = s.date; sets.forEach(z => { if (z.kg > o.best) o.best = z.kg; });
  }));
  return Object.values(m).sort((a, b) => b.last.localeCompare(a.last));
}
function exIdxHTML(q) {
  q = (q || '').toLowerCase().trim();
  let l = exIndex().filter(o => EX[o.ex] && (!q || EX[o.ex].n.toLowerCase().includes(q)));
  const more = !q && l.length > 10; if (!q) l = l.slice(0, 10);
  return l.length ? l.map(o => '<button class="libitem" data-act="exlog" data-ex="' + o.ex + '">' + thumb(o.ex) + '<span><b>' + esc(EX[o.ex].n) + '</b><small>' + o.n + '× gemacht · zuletzt ' + fmtDate(parseISO(o.last)) + (o.best ? ' · Bestwert ' + num(o.best, 2) + ' ' + kgUnit(o.ex) : '') + '</small></span></button>').join('') + (more ? '<p class="small muted">Suche nach dem Namen, um weitere zu sehen.</p>' : '')
    : '<p class="muted small">' + (q ? 'Nichts gefunden.' : 'Noch keine Übung mit abgehakten Sätzen.') + '</p>';
}
function vLogbuch() {
  const map = lbMap(), td = iso(today());
  if (!LB.m) LB.m = td.slice(0, 7);
  const [y, mo] = LB.m.split('-').map(Number), keys = Object.keys(map).sort(), inM = keys.filter(k => k.startsWith(LB.m));
  let n = 0, vol = 0, dur = 0; inM.forEach(k => { const a = dayAgg(map[k]); n += a.n; vol += a.vol; dur += a.dur; });
  const bw = bwSorted(), cur = bw.length ? bw[bw.length - 1] : null, hasGk = (S.hist || []).some(x => x.src === 'gymky');
  let h = '<div class="pagehead"><h1>Logbuch</h1></div>' + lbTabs('logbuch');
  if (typeof GYMKY !== 'undefined' && !hasGk) {
    h += '<section class="card"><h3>Gymky-Daten übernehmen</h3><p class="small">Aus deiner Datenauskunft: ' + GYMKY.hist.length + ' Trainingstage (' + fmtDate(parseISO(GYMKY.hist[0].date), { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' bis ' + fmtDate(parseISO(GYMKY.hist[GYMKY.hist.length - 1].date), { day: '2-digit', month: '2-digit', year: 'numeric' }) + ') mit Dauer und ' + GYMKY.hist.reduce((a, x) => a + x.sets.length, 0) + ' Sätzen, ' + GYMKY.hist.filter(x => x.note).length + ' Übungsnotizen, ' + GYMKY.bw.length + ' Gewichtswerte und deine Körperwerte.</p>' +
      '<p class="small muted">Gymky hat die Sätze ohne Übungsnamen exportiert. Sie erscheinen daher pro Tag, nicht pro Übung. Du kannst den Import jederzeit wieder entfernen.</p>' +
      '<button class="btn primary block" data-act="gkimport">Jetzt importieren</button></section>';
  }
  h += '<div class="kpis"><div class="kpi"><b>' + keys.length + '</b><small>Trainingstage gesamt</small></div><div class="kpi"><b>' + inM.length + '</b><small>Tage in ' + MONTHS[mo - 1] + '</small></div><div class="kpi"><b>' + (cur ? num(cur.kg) : '–') + '</b><small>kg zuletzt' + (cur ? ' (' + fmtDate(parseISO(cur.date)) + ')' : '') + '</small></div></div>';
  h += '<section class="card"><div class="calnav"><button class="btn small" data-act="lbmonth" data-d="-1" aria-label="Voriger Monat">‹</button><b>' + MONTHS[mo - 1] + ' ' + y + '</b><button class="btn small" data-act="lbmonth" data-d="1" aria-label="Nächster Monat">›</button></div>' + lbCalendar(LB.m, map) +
    '<p class="small muted">' + (inM.length ? inM.length + ' Trainingstage · ' + n + ' Sätze · ' + (vol ? num(vol / 1000, 1) + ' t Volumen · ' : '') + lbDur(dur) : 'In diesem Monat noch kein Training.') + ' Tippe auf einen Tag für Details, Notiz und Gewicht.</p>' +
    (LB.m !== td.slice(0, 7) ? '<button class="btn small" data-act="lbmonth" data-d="0">Zum aktuellen Monat</button>' : '') + '</section>';
  if (inM.length) h += '<h2 class="sec">' + MONTHS[mo - 1] + '</h2>' + [...inM].reverse().map(k => {
    const e = map[k], a = dayAgg(e), t = [...e.app.map(s => s.title), ...(e.gk ? ['Gymky-Training'] : [])].join(' + ');
    return '<button class="scard" data-act="lbday" data-d="' + k + '"><span class="sicon gym">' + ICON.gym + '</span><span class="stext"><b>' + esc(t) + '</b><small>' + fmtDate(parseISO(k), { weekday: 'short', day: '2-digit', month: '2-digit' }) + (a.n ? ' · ' + a.n + ' Sätze' : '') + (a.dur ? ' · ' + lbDur(a.dur) : '') + (a.vol ? ' · ' + num(a.vol / 1000, 1) + ' t' : '') + '</small></span></button>';
  }).join('');
  // Trainingstage je Monat
  const bars = []; for (let i = 11; i >= 0; i--) { const d = new Date(today().getFullYear(), today().getMonth() - i, 1), m = d.getFullYear() + '-' + pad2(d.getMonth() + 1); bars.push({ l: pad2(d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2), v: keys.filter(k => k.startsWith(m)).length }); }
  const mx = Math.max(1, ...bars.map(b => b.v));
  h += '<section class="card"><h3>Trainingstage pro Monat</h3><div class="bars lbbars">' + bars.map(b => '<div class="bar"><span class="bl">' + b.l + '</span><span class="bt"><i style="width:' + Math.round(b.v / mx * 100) + '%"></i></span><span class="bv">' + b.v + '</span></div>').join('') + '</div></section>';
  // Körpergewicht
  const bo = S.body;
  h += '<section class="card"><h3>Körpergewicht</h3>' + lineChart(bw.map(b => ({ x: parseISO(b.date), y: b.kg })), { unit: 'kg' }) +
    (bo ? '<p class="small muted">Stand ' + fmtDate(parseISO(bo.asof), { day: '2-digit', month: '2-digit', year: 'numeric' }) + ': ' + num(bo.h, 0) + ' cm · Körperfett ' + num(bo.fat) + ' % · Ziel ' + num(bo.goal) + ' kg' + (cur ? ' (noch ' + num(Math.abs(cur.kg - bo.goal)) + ' kg ' + (cur.kg > bo.goal ? 'drüber' : 'drunter') + ')' : '') + '</p>' : '') +
    '<div class="row"><input class="in" id="bwv" type="text" inputmode="decimal" placeholder="Heute, z. B. 55,4"><button class="btn" data-act="bwadd">Eintragen</button></div></section>';
  // Übungs-Historie
  h += '<section class="card"><h3>Übungen nachschlagen</h3><p class="small muted">Was hast du bei einer Übung zuletzt gemacht? Im Training erreichst du das auch über das Verlaufs-Symbol neben der Übung.</p><input class="in search" id="lbq" type="search" placeholder="Übung suchen …" autocomplete="off" value="' + esc(LB.q) + '"><div id="lbexl">' + exIdxHTML(LB.q) + '</div></section>';
  h += '<div class="row"><a class="btn" href="#neu">' + ICON.plus + ' Aktivität eintragen</a></div>';
  if (hasGk) h += '<p class="small muted">Gymky-Import: ' + S.hist.filter(x => x.src === 'gymky').length + ' Tage. <button class="link" data-act="gkremove">Import entfernen</button></p>';
  return h;
}
function openLbDay(ds) {
  const e = lbMap()[ds] || { app: [], gk: null }, w = (S.bw || []).find(x => x.date === ds);
  let h = '<h2>' + esc(fmtDate(parseISO(ds), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</h2>';
  e.app.forEach(s => {
    h += '<div class="lbblk"><b>' + esc(s.title) + '</b><small class="muted">' + esc(summaryLine(s).replace(/^ · /, '')) + '</small>' +
      (s.items || []).filter(i => (i.sets || []).some(z => z.done)).map(i => '<p class="small"><b>' + esc(EX[i.ex] ? EX[i.ex].n : i.ex) + ':</b> ' + i.sets.filter(z => z.done).map(z => kgTxt(i.ex, z) + (z.reps ?? esc(i.r || '✓'))).join(', ') + '</p>').join('') +
      (s.note ? '<p class="small muted">' + esc(s.note) + '</p>' : '') + '<button class="btn small" data-act="lbopen" data-ts="' + s.ts + '">Eintrag öffnen</button></div>';
  });
  if (e.gk) {
    const sets = parseSets(e.gk.sets), a = setAgg(sets);
    h += '<div class="lbblk"><b>Gymky-Training</b><small class="muted">' + (e.gk.dur ? lbDur(e.gk.dur) + ' · ' : '') + a.n + ' Sätze' + (a.vol ? ' · ' + num(a.vol) + ' kg Volumen · schwerster Satz ' + num(a.top) + ' kg' : '') + '</small>' +
      (sets.length ? '<p class="small">' + groupSets(sets).map(g => esc(setTxt(g)) + (g.c > 1 ? ' (' + g.c + '×)' : '')).join(' · ') + '</p>' : '') +
      (e.gk.note ? '<p class="small muted">Notiz aus Gymky: ' + esc(e.gk.note) + '</p>' : '') + '</div>';
  }
  if (!e.app.length && !e.gk) h += '<p class="muted small">Kein Training an diesem Tag.</p>';
  h += '<label class="lbl">Notiz zum Tag</label><textarea class="in" rows="3" data-lbn="' + ds + '" placeholder="Wie lief es? Was ist aufgefallen?">' + esc(S.lognotes[ds] || '') + '</textarea>' +
    '<label class="lbl">Körpergewicht (kg)</label><input class="in" type="text" inputmode="decimal" data-lbw="' + ds + '" value="' + esc(w ? String(w.kg).replace('.', ',') : '') + '" placeholder="optional">';
  modal(h);
}
function exHistory(ex) {
  const out = [];
  S.sessions.forEach(s => (s.items || []).forEach(i => {
    if (i.ex !== ex) return; const sets = (i.sets || []).filter(z => z.done);
    if (sets.length) out.push({ date: s.date, ts: s.ts, title: s.title, sets, from: i.swapFrom });
  }));
  return out.sort((a, b) => b.ts - a.ts);
}
function openExLog(ex) {
  const e = EX[ex]; if (!e) return;
  const hs = exHistory(ex), prog = progressPoints(ex);
  let best = null, e1 = 0;
  hs.forEach(x => x.sets.forEach(z => { if (z.kg > 0) { if (!best || z.kg > best.kg || (z.kg === best.kg && (z.reps || 0) > (best.reps || 0))) best = { kg: z.kg, reps: z.reps, date: x.date }; if (z.reps) e1 = Math.max(e1, kgTotal(ex, z.kg) * (1 + z.reps / 30)); } }));
  let h = '<h2>' + esc(e.n) + '</h2><p class="muted">Deine letzten Male' + (hs.length ? ' · ' + hs.length + '× gemacht' : '') + '</p>';
  if (!hs.length) h += '<p class="small">Noch nichts gespeichert. Sobald du bei dieser Übung Sätze abhakst und die Einheit speicherst, siehst du hier deine Gewichte und Wiederholungen.</p><p class="small muted">Die importierten Gymky-Daten enthalten keine Übungsnamen und tauchen hier deshalb nicht auf.</p>';
  else {
    h += '<div class="kpis"><div class="kpi"><b>' + (best ? num(best.kg, 2) : '–') + '</b><small>' + kgUnit(ex) + ' Bestwert' + (best ? ' (' + (best.reps ? best.reps + ' Wdh, ' : '') + fmtDate(parseISO(best.date)) + ')' : '') + '</small></div><div class="kpi"><b>' + (e1 && e.inc > 0 ? num(e1, 0) : '–') + '</b><small>kg geschätztes 1RM' + (BAR[ex] ? ' inkl. Stange' : perSide(ex) ? ' ohne Stange' : '') + '</small></div><div class="kpi"><b>' + fmtDate(parseISO(hs[0].date)) + '</b><small>zuletzt</small></div></div>';
    if (prog.length > 1) h += lineChart(prog.map(p => ({ x: p.date, y: p.kg })), { unit: kgUnit(ex) });
    h += '<div class="hlist">' + hs.slice(0, 10).map(x => '<div class="hrow"><b>' + esc(fmtDate(parseISO(x.date), { weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit' })) + '</b><span>' + x.sets.map(z => kgTxt(ex, z) + (z.reps ?? esc(x.r || '✓'))).join(' · ') + '</span><small class="muted">' + esc(x.title) + (x.from && EX[x.from] ? ' · statt ' + esc(EX[x.from].n) : '') + '</small></div>').join('') + '</div>' + (hs.length > 10 ? '<p class="small muted">Die letzten 10 von ' + hs.length + ' Einträgen.</p>' : '');
  }
  modal(h + '<button class="btn block" data-act="ex" data-ex="' + ex + '">Anleitung zur Übung</button>');
}

/* ================= Zyklus & Hormone ================= */
function cyc() {
  const s = S.settings;
  if (!s.cycle || !Array.isArray(s.cycle.starts)) s.cycle = { starts: [], len: 28, per: 5, auto: true, hormonal: false };
  return s.cycle;
}
function cycleAddStart(d) {
  const c = cyc(); if (!c.starts.includes(d)) c.starts.push(d);
  c.starts.sort(); if (c.starts.length > 24) c.starts = c.starts.slice(-24);
  save(); refresh(); toast('Periodenbeginn am ' + fmtDate(parseISO(d)) + ' eingetragen');
}
function cycleLen() {
  const c = cyc();
  if (c.auto !== false) {
    const st = c.starts.slice(-7), iv = [];
    for (let i = 1; i < st.length; i++) { const n = Math.round((parseISO(st[i]) - parseISO(st[i - 1])) / DAY_MS); if (n >= 20 && n <= 45) iv.push(n); }
    if (iv.length) return { len: Math.round(iv.reduce((a, b) => a + b, 0) / iv.length), data: iv.length };
  }
  return { len: Math.max(21, Math.min(45, Number(c.len) || 28)), data: 0 };
}
function cycleInfo(d) {
  const c = cyc(); if (!c.starts.length) return null;
  const di = iso(d), prev = c.starts.filter(s => s <= di).pop(); if (!prev) return null;
  const L = cycleLen(), len = L.len, per = Math.max(2, Math.min(9, Number(c.per) || 5));
  const day = Math.round((d - parseISO(prev)) / DAY_MS) + 1, dd = Math.min(day, len), next = addDays(parseISO(prev), len);
  return { day, len, per, prev, next, daysToNext: Math.round((next - d) / DAY_MS), overdue: day > len + 5, lenData: L.data, hormonal: !!c.hormonal,
    phase: cyclePhaseFor(dd, len, per), h: hormoneAt(dd, len), ov: cycOv(len) };
}
function cycleChart(info) {
  const W = 340, H = 150, pl = 6, pr = 6, pt = 8, pb = 22, len = info.len;
  const x = d => pl + (d - 1) / (len - 1) * (W - pl - pr), y = v => pt + (1 - v / 100) * (H - pt - pb);
  const bandCol = { mens: 'var(--bad)', foll: 'var(--ok)', ovu: 'var(--warn)', lut1: 'var(--info)', lut2: '#7c5cd6' };
  let svg = '<svg class="chart cycchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Verlauf der Hormone über den Zyklus">';
  let d0 = 1, p0 = cyclePhaseFor(1, len, info.per);
  for (let d = 2; d <= len + 1; d++) {
    const p = d <= len ? cyclePhaseFor(d, len, info.per) : null;
    if (p !== p0) { svg += '<rect x="' + x(d0 - 0.5).toFixed(1) + '" y="' + pt + '" width="' + (x(d - 0.5) - x(d0 - 0.5)).toFixed(1) + '" height="' + (H - pt - pb) + '" fill="' + bandCol[p0] + '" fill-opacity=".13"/>'; d0 = d; p0 = p; }
  }
  Object.keys(HORMONES).forEach(k => {
    let pts = ''; for (let d = 1; d <= len; d += 0.5) pts += x(d).toFixed(1) + ',' + y(hormoneAt(d, len)[k]).toFixed(1) + ' ';
    svg += '<polyline points="' + pts + '" fill="none" stroke="' + HORMONES[k].c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' + (k === 'fsh' ? ' stroke-dasharray="4 3"' : '') + '/>';
  });
  [1, 7, 14, 21, len].filter((v, i, a) => a.indexOf(v) === i && v <= len).forEach(d => { svg += '<text x="' + x(d).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="10" fill="var(--muted)">' + d + '</text>'; });
  const td = Math.min(info.day, len);
  svg += '<line x1="' + x(td).toFixed(1) + '" x2="' + x(td).toFixed(1) + '" y1="' + pt + '" y2="' + (H - pb) + '" stroke="var(--text)" stroke-width="1.5" stroke-dasharray="3 2"/>';
  svg += '<text x="' + Math.min(Math.max(x(td), 16), W - 16).toFixed(1) + '" y="' + (pt + 9) + '" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text)">heute</text></svg>';
  return svg;
}
function cycleCardHTML() {
  const info = cycleInfo(today());
  if (!info) return '<a class="scard" href="#zyklus"><span class="sicon">' + ICON.cycle + '</span><span class="stext"><b>Zyklus & Hormone einrichten</b><small>Training an deine Zyklusphase anpassen</small></span></a>';
  if (info.hormonal) return '<a class="scard" href="#zyklus"><span class="sicon">' + ICON.cycle + '</span><span class="stext"><b>Zyklus</b><small>Hormonelle Verhütung: Phasenmodell gilt nicht</small></span></a>';
  const P = CYC_PHASES[info.phase];
  return '<section class="card cyccard"><div class="bh"><h3>' + ICON.cycle + ' Zyklus · Tag ' + info.day + '</h3><span class="badge">' + esc(P.n) + '</span></div>' +
    '<p class="small">' + esc(P.hint) + '</p>' +
    '<p class="small muted">Östrogen ' + levelWord(info.h.est) + ' · Progesteron ' + levelWord(info.h.prog) + ' · nächste Periode ca. ' + fmtDate(info.next) + '</p>' +
    '<a class="btn small" href="#zyklus">Details & Verlauf</a></section>';
}
function vCycle() {
  const c = cyc(), info = cycleInfo(today());
  let h = '<div class="pagehead"><a href="#heute" class="back">‹ Heute</a><h1>Zyklus & Hormone</h1><p class="muted">Dein Training im Blick mit der Zyklusphase.</p></div>';
  if (!info) {
    h += '<section class="card"><h3>' + ICON.cycle + ' Einrichten</h3><p class="small">Trag den <b>ersten Tag deiner letzten Periode</b> ein. Danach reicht ein Tipp bei jeder neuen Periode, die App rechnet Zyklusphase und Hormonverlauf aus.</p>' +
      '<div class="row"><input class="in" type="date" id="cycDate" value="' + iso(today()) + '" max="' + iso(today()) + '"><button class="btn primary" data-act="cycadd">Speichern</button></div>' +
      '<p class="note info small">Aus der Suunto-App kann die App deine Daten nicht automatisch lesen: In der Claude-Version gibt es keine Verbindung zu anderen Diensten. Die Eingabe ist deshalb von Hand.</p></section>';
  } else {
    const P = CYC_PHASES[info.phase];
    h += '<section class="card"><div class="bh"><h3>Heute: Tag ' + info.day + ' von ca. ' + info.len + '</h3>' + (info.hormonal ? '' : '<span class="badge">' + esc(P.n) + '</span>') + '</div>' +
      (info.overdue ? '<p class="note yellow small">Seit deinem letzten Eintrag sind ' + info.day + ' Tage vergangen. Fehlt ein Periodenbeginn? Unten nachtragen.</p>' : '') +
      (info.hormonal
        ? '<p class="note info small">Du hast hormonelle Verhütung angegeben. Dann gibt es den natürlichen Hormonverlauf (Eisprung, Gelbkörperphase) so nicht, deshalb zeigt die App keine Phasen und keine Kurve. Nach Tagesform trainieren.</p>'
        : '<p class="small">' + esc(P.hint) + '</p><ul class="plain small">' + P.tips.map(t => '<li>• ' + esc(t) + '</li>').join('') + '</ul>') +
      '<p class="small muted">Nächste Periode ca. ' + fmtDate(info.next, { weekday: 'long', day: '2-digit', month: '2-digit' }) + (info.daysToNext >= 0 ? ' (in ' + info.daysToNext + ' Tagen)' : ' (überfällig oder nicht eingetragen)') + '</p></section>';
    if (!info.hormonal) {
      h += '<section class="card"><h3>Hormonverlauf (Modell)</h3>' + cycleChart(info) +
        '<div class="legend">' + Object.values(HORMONES).map(o => '<span><i style="background:' + o.c + '"></i>' + o.n + '</span>').join('') + '</div>' +
        '<table class="tbl">' + Object.entries(HORMONES).map(([k, o]) => '<tr><td><b>' + o.n + '</b></td><td>' + levelWord(info.h[k]) + '</td><td class="muted small">' + esc(o.w) + '</td></tr>').join('') + '</table>' +
        '<p class="small muted">Das ist ein Durchschnittsmodell, auf deine Zykluslänge gestreckt, <b>keine Messung</b>. Dein tatsächlicher Spiegel kann deutlich abweichen. Echte Werte gibt nur ein Bluttest oder Eisprung-Test; bei Auffälligkeiten (sehr unregelmäßig, ausbleibende Periode, starke Schmerzen) bitte ärztlich abklären lassen.</p></section>';
    }
  }
  if (info || c.starts.length) {
    h += '<section class="card"><h3>Perioden</h3><div class="row"><button class="btn primary" data-act="cycstart">Periode hat heute begonnen</button></div>' +
      '<div class="row"><input class="in" type="date" id="cycDate" value="' + iso(today()) + '" max="' + iso(today()) + '"><button class="btn" data-act="cycadd">Anderen Tag eintragen</button></div>' +
      (c.starts.length ? '<ul class="plain small cyclist">' + c.starts.slice().reverse().slice(0, 8).map(d => '<li><span>' + fmtDate(parseISO(d), { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }) + '</span><button class="btn small ghost" data-act="cycdel" data-d="' + d + '" aria-label="Eintrag löschen">' + ICON.close + '</button></li>').join('') + '</ul>' : '') + '</section>';
  }
  h += '<section class="card"><h3>Einstellungen</h3>' +
    '<label class="lbl">Zykluslänge</label><div class="seg"><button class="' + (c.auto !== false ? 'on' : '') + '" data-act="cycauto" data-v="1">Automatisch aus Einträgen</button><button class="' + (c.auto === false ? 'on' : '') + '" data-act="cycauto" data-v="0">Fest</button></div>' +
    '<div class="grid2"><label class="fld v"><span>Zykluslänge (Tage)</span><input class="in" type="text" inputmode="numeric" data-cyc="len" value="' + esc(c.auto !== false && info ? info.len : c.len) + '"' + (c.auto !== false ? ' disabled' : '') + '></label>' +
    '<label class="fld v"><span>Dauer der Periode (Tage)</span><input class="in" type="text" inputmode="numeric" data-cyc="per" value="' + esc(c.per) + '"></label></div>' +
    (c.auto !== false ? '<p class="small muted">' + (info && info.lenData ? 'Aus ' + info.lenData + ' Abständen berechnet.' : 'Noch zu wenige Einträge, bis dahin gilt ' + (Number(c.len) || 28) + ' Tage.') + '</p>' : '') +
    '<label class="toggle"><input type="checkbox" data-act="cychormonal" ' + (c.hormonal ? 'checked' : '') + '><span>Ich nehme hormonelle Verhütung (Pille, Spirale, Implantat …)</span></label>' +
    (inArtifact() ? '<label class="toggle"><input type="checkbox" data-bindcyc="coach" ' + (c.coach !== false ? 'checked' : '') + '><span>Der Coach darf meine Zyklusphase berücksichtigen</span></label>' : '') + '</section>';
  return h;
}

/* ================= Coach (fragt Claude, nur in der Artefakt-Version) ================= */
const COACH = { busy: false, ctrl: null, draft: '' };
const QUICK = ['Mir geht’s heute nicht gut', 'Heute keine Zeit, bitte verschieben', 'Ich habe nur 30 Minuten', 'Ich war heute langlaufen / klettern …', 'Mein Schienbein zwickt', 'Mir fehlt Equipment, was ist ein Ersatz?', 'Keine Lust auf die heutige Einheit', 'Wie passt der Zyklus zum Training?', 'Wie lief meine Woche?'];
function fmtCoach(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }
function sesInfo(s) {
  return { key: s.key, titel: s.title, art: s.kind, optional: !!s.optional, datum: s.date || 'flexibel', woche: s.week,
    status: s.done ? 'erledigt' : s.skipped ? 'ausgelassen' : (S.drafts[s.key] ? 'begonnen' : 'offen'), anpassung: s.ov ? ovText(s) : undefined };
}
function sessionSummary(key) {
  const s = sessionByKey(String(key || '')); if (!s) throw new Error('Unbekannter Key: ' + key);
  if (s.kind === 'run') return { titel: s.tpl.title, ablauf: workoutText(s.tpl), info: s.tpl.info };
  if (s.kind === 'outdoor') return { titel: s.tpl.title, info: (s.tpl.blocks && s.tpl.blocks[0].desc) || '' };
  const uebungen = [];
  s.tpl.blocks.forEach((b, bi) => { if (b.t === 'strength') b.items.forEach((it, ii) => { const c = itemFor(s.key, bi, ii, it); uebungen.push({ pos: bi + '.' + ii, ex: c.ex, name: EX[c.ex].n, saetze: it.s, wdh: it.r, getauscht_von: c.orig }); }); });
  return { titel: s.tpl.title, dauer_min: s.tpl.min, uebungen_zum_tauschen: uebungen, bloecke: s.tpl.blocks.map(b => b.t === 'routine' ? ROUTINES[b.id].name + ' (' + ROUTINES[b.id].min + ' min)'
    : b.name + (b.items ? ': ' + b.items.map(it => EX[it.ex].n + (it.s ? ' ' + it.s + '×' + it.r : (it.r ? ' ' + it.r : ''))).join(', ') : '')) };
}
function coachContext() {
  const td = today(), w = currentWeek(), amp = shinStatus();
  const last7 = {}; for (let i = 6; i >= 0; i--) { const d = iso(addDays(td, -i)); if (S.shin[d] != null) last7[d] = S.shin[d]; }
  const ci = cyc().coach !== false ? cycleInfo(td) : null;
  const zyklus = !ci ? undefined : ci.hormonal ? { hinweis: 'nimmt hormonelle Verhütung, kein natürlicher Zyklusverlauf' }
    : { zyklustag: ci.day, zykluslaenge: ci.len, phase: CYC_PHASES[ci.phase].n, oestrogen: levelWord(ci.h.est), progesteron: levelWord(ci.h.prog), naechste_periode_ca: iso(ci.next), hinweis: 'Modellwert, keine Messung' };
  return {
    zyklus, fehlendes_equipment: (S.settings.noEquip || []).map(k => EQUIP[k]),
    skiurlaub_alpin: skiCoachInfo(),
    heute: iso(td) + ' (' + DAY_LONG[td.getDay()] + ')', woche: w, phase: PHASES[phaseOf(w) - 1].name,
    entlastungswoche: isDeload(w), testwoche: isTestWeek(w),
    schienbein: { ampel: AMPEL[amp.lvl].t, morgens_0_bis_10: last7, letzter_lauf_schmerz: amp.runPain },
    puls: { hfmax: hfmax(), ruhepuls: S.settings.hfrest || null }, vdot: S.settings.vdot || null,
    taegliches_5min_programm_serie: streak(),
    diese_woche: weekSessions(w).map(sesInfo), naechste_woche: weekSessions(w + 1).map(sesInfo),
    belastung: (() => { const st = weekStats(w); return { diese_woche_punkte: st.load, schnitt_3_vorwochen: Math.round(st.prevAvg), ausdauer_min: Math.round(st.ausdauer), kraft_klettern_einheiten: st.kraft, hoehenmeter: Math.round(st.hm) }; })(),
    letzte_aktivitaeten_14_tage: S.sessions.filter(s => s.date && (td - parseISO(s.date)) <= 14 * DAY_MS).slice(-15).map(s => ({
      datum: s.date, titel: s.title, art: s.kind === 'extra' ? (SPORTS[s.sport] || SPORTS.sonst).n : s.kind, min: Math.round(recMin(s)) || undefined,
      hm: recHm(s) || undefined, rpe: s.rpe || undefined, belastung: recLoad(s), schmerz: s.run ? s.run.pain : undefined,
      uebungen: (s.items || []).filter(i => (i.sets || []).some(z => z.done)).slice(0, 15).map(i => (EX[i.ex] || { n: i.ex }).n + ' ' + i.sets.filter(z => z.done).length + '×' + i.r).join(', ') || undefined, zaehlt_als_plan: s.kind === 'extra' && !s.key.startsWith('x-') ? s.key : undefined, notiz: s.note || undefined }))
  };
}
function coachInstructions() {
  return [
    'Du bist der persönliche Trainingscoach in der Trainings-App „Gipfelform“. Antworte auf Deutsch, per du, kurz und konkret (meist 3 bis 6 Sätze), ehrlich und motivierend, ohne Floskeln und ohne Emojis.',
    'Gesundheit geht vor Plan. Fieber, Gliederschmerzen oder Symptome unterhalb des Halses: kein Training, erst nach 1 bis 2 symptomfreien Tagen locker wieder einsteigen. Leichte Erkältung nur über dem Hals: höchstens lockere Bewegung.',
    'Schienbein: Schmerz 3 bis 4 von 10 → keine Sprünge, Lauf-Intervalle aufs Rudergerät oder Bike. Ab 5 von 10, bei punktuellem Schmerz, Ruhe- oder Nachtschmerz → Laufpause, Crosstraining und ärztlich abklären lassen. Keine Diagnosen, keine Medikamente empfehlen; wenn etwas ernst klingt, klar zum Arzt raten.',
    'Planlogik: Pflicht sind Studio A, Studio B und Lauf 1 (Keys mit gymA, gymB, run1); Studio C bzw. Bergtour und Lauf 2 sind optional und fallen bei Zeitmangel zuerst weg. Verpasste Einheiten nicht doppelt nachholen. Keine zwei harten Beintage direkt hintereinander; harte Läufe (Intervalle, Test, Hügel) nicht am Tag nach schwerem Beintraining. Verschieben höchstens bis Ende der nächsten Woche.',
    'Änderungen am Plan schlägst du ausschließlich mit dem Werkzeug plan_anpassen vor; der Nutzer bestätigt sie in der App. Verwende nur Keys aus dem Kontext. Details einer Einheit liefert einheit_details, andere Wochen woche_lesen. Sag im Text kurz, was du vorschlägst und warum.',
    'Ersatzformen: crosstrainer (Lauf als Crosstrainer/Rad), locker (lockerer Lauf mit Minuten), kurz (Studio ohne Conditioning, weniger Sätze), mobility (Mobility statt Kraft). umfang 0.3 bis 1 kürzt die Sätze im Studio.',
    'Andere Sportarten zählen mit (siehe letzte_aktivitaeten und belastung): Langlauf, Skitour, Wandern, Rad = Grundlagenausdauer, kann den optionalen Lauf 2 ersetzen. Klettern/Bouldern = Zug- und Griffkraft, am Folgetag in Studio B die Zugübungen reduzieren. Lange Berg- oder Skitour = hohe Beinbelastung, am Folgetag keine harten Beine oder Intervalle. Liegt die Wochenbelastung deutlich über dem Schnitt der Vorwochen, optionale Einheiten streichen oder kürzen.',
    'Alpines Skifahren: Ein Skitag ist hohe exzentrische Beinbelastung (rechne ihn wie eine harte Beineinheit); am Tag danach keine harten Beine oder Intervalle. Steht skiurlaub_alpin im Kontext: Plan-Einheiten im Reisezeitraum sind pausiert; davor nur noch lockere Beine, in den Wochen davor Skifit (Beinkraft einbeinig, tiefe Hocke, Rumpf, Gleichgewicht) statt der optionalen Einheit.',
    'Übungen tauschen: Wenn Gerät fehlt oder keine Lust, hole mit dem Werkzeug alternativen passende Ersatzübungen (gleiche Muskelgruppe, ähnliche Anstrengung, berücksichtigt fehlendes Equipment und die Schienbein-Ampel). Die Position einer Übung in der Einheit liefert einheit_details (uebungen_zum_tauschen). Tausch schlägst du mit uebung_tauschen vor, der Nutzer bestätigt. Bei „keine Lust“ erst kurz nachfragen, was fehlt (Zeit, Energie, Motivation), und ggf. lieber die Kurzversion statt Tausch anbieten.',
    'Zyklus: Steht zyklus im Kontext, darfst du die Phase als weichen Faktor berücksichtigen (z. B. harte Einheiten bevorzugt in der Follikelphase, vor der Periode eher Umfang senken, in der Gelbkörperphase höherer Ruhepuls und Tempo fühlt sich schwerer an). Das sind Modellwerte, keine Messungen; Wirkung ist individuell und die Studienlage uneinheitlich. Keine Diagnosen, keine Hormon- oder Verhütungsempfehlungen; bei auffälligen Beschwerden zum Arzt raten. Erwähne den Zyklus nur, wenn er zur Frage passt.',
    'Erzählt der Nutzer von einer Aktivität, die in letzte_aktivitaeten noch fehlt, schlage sie mit aktivitaet_eintragen vor (Sportart, Datum, Minuten, ggf. Höhenmeter und Anstrengung 1 bis 10 schätzen und das im Text sagen).',
    'Nennt der Nutzer bei Kraft, Zirkel, Hyrox oder Parkour einzelne Übungen, trage sie immer strukturiert über uebungen ein, nicht nur in der Notiz. Suche jede zuerst mit uebung_suchen; gibt es sie nicht, gib nur den Namen an, die App legt sie neu an. Die Uhr zeichnet nur „Krafttraining“ ohne Übungen auf: Steht für den Tag schon so ein Eintrag da, schlage trotzdem aktivitaet_eintragen mit gleichem Datum, der Dauer des Eintrags und den uebungen vor, die App ergänzt dann diesen Eintrag statt einen zweiten anzulegen. Fehlen Sätze, Wiederholungen oder Gewicht, frag kurz nach oder schätze auf Wunsch vorsichtig und schreib „geschätzt“ in die Notiz.'
  ].join('\n');
}
function buildCoachMessages(text) {
  const hist = S.chat.slice(0, -2).filter(m => !m.err && m.text).slice(-8), msgs = [];
  hist.forEach(m => {
    const role = m.role === 'user' ? 'user' : 'assistant';
    if (!msgs.length && role !== 'user') return;
    if (msgs.length && msgs[msgs.length - 1].role === role) msgs[msgs.length - 1].content += '\n\n' + m.text;
    else msgs.push({ role, content: m.text });
  });
  const ctx = 'ANWEISUNGEN FÜR DICH:\n' + coachInstructions() + '\n\nÜBER MICH:\n' + (S.settings.coachProfile || window.GF_PROFILE || '') +
    '\n\nAKTUELLER STAND (JSON):\n' + JSON.stringify(coachContext()) + '\n\nMEINE NACHRICHT:\n' + text;
  if (msgs.length && msgs[msgs.length - 1].role === 'user') msgs[msgs.length - 1].content += '\n\n' + ctx;
  else msgs.push({ role: 'user', content: ctx });
  return msgs;
}
function coachTools(props) {
  return [
    { name: 'plan_anpassen',
      description: 'Schlägt dem Nutzer Änderungen an geplanten Einheiten vor (verschieben, auslassen, anpassen, zurücksetzen). Wird erst nach Bestätigung in der App übernommen.',
      inputSchema: { type: 'object', required: ['aenderungen'], properties: { aenderungen: { type: 'array', items: { type: 'object', required: ['key', 'aktion'], properties: {
        key: { type: 'string', description: 'Einheiten-Key aus dem Kontext, z. B. "3-gymB"' },
        aktion: { type: 'string', enum: ['verschieben', 'auslassen', 'anpassen', 'zuruecksetzen'] },
        datum: { type: 'string', description: 'Neues Datum YYYY-MM-DD (nur bei verschieben)' },
        ersatz: { type: 'string', enum: ['keiner', 'crosstrainer', 'locker', 'kurz', 'mobility'] },
        minuten: { type: 'number', description: 'Dauer in Minuten für Lauf oder Crosstrainer' },
        umfang: { type: 'number', description: 'Faktor 0.3 bis 1 für die Sätze im Studio' },
        notiz: { type: 'string', description: 'Kurzer Hinweis, der in der Einheit angezeigt wird' } } } } } },
      execute: input => {
        const list = Array.isArray(input && input.aenderungen) ? input.aenderungen : [], ok = [], bad = [];
        list.slice(0, 8).forEach(p => {
          const ses = p && sessionByKey(String(p.key || ''));
          if (!ses || !['verschieben', 'auslassen', 'anpassen', 'zuruecksetzen'].includes(p.aktion)) { bad.push(String(p && p.key)); return; }
          if (p.aktion === 'verschieben' && !/^\d{4}-\d{2}-\d{2}$/.test(p.datum || '')) { bad.push(p.key + ' (Datum fehlt)'); return; }
          ok.push({ key: ses.key, aktion: p.aktion, datum: p.aktion === 'verschieben' ? p.datum : undefined,
            ersatz: ['crosstrainer', 'locker', 'kurz', 'mobility'].includes(p.ersatz) ? p.ersatz : undefined,
            minuten: typeof p.minuten === 'number' ? Math.round(Math.max(10, Math.min(240, p.minuten))) : undefined,
            umfang: typeof p.umfang === 'number' ? Math.max(0.3, Math.min(1, p.umfang)) : undefined,
            notiz: p.notiz ? String(p.notiz).slice(0, 240) : undefined });
        });
        props.push(...ok);
        return { vorgeschlagen: ok.length, ungueltig: bad, hinweis: 'Dem Nutzer als Vorschlag angezeigt, er bestätigt selbst.' };
      } },
    { name: 'aktivitaet_eintragen',
      description: 'Schlägt vor, eine bereits gemachte Aktivität (andere Sportart oder spontanes Training) in die App einzutragen. Wird erst nach Bestätigung gespeichert.',
      inputSchema: { type: 'object', required: ['sportart', 'datum', 'minuten'], properties: {
        sportart: { type: 'string', enum: Object.keys(SPORTS), description: 'Sportart-Schlüssel' },
        datum: { type: 'string', description: 'YYYY-MM-DD' }, minuten: { type: 'number' },
        hoehenmeter: { type: 'number' }, km: { type: 'number' }, anstrengung: { type: 'number', description: 'RPE 1 bis 10' },
        notiz: { type: 'string' },
        uebungen: { type: 'array', description: 'Nur Kraft/Zirkel: gemachte Übungen. Gibt es an dem Tag schon einen Kraft- oder Zirkel-Eintrag (auch von der Uhr), kommen sie dort dazu.', items: { type: 'object', required: ['name', 'saetze', 'wdh'], properties: {
          ex: { type: 'string', description: 'Schlüssel aus uebung_suchen, falls es die Übung gibt' }, name: { type: 'string', description: 'Deutscher Name, wird neu angelegt, wenn ex fehlt' },
          saetze: { type: 'number' }, wdh: { type: 'string', description: 'z. B. "10", "25 m", "40 s", "20 min"' }, kg: { type: 'number', description: 'Gewicht; bei Langhantel und Multipresse pro Seite ohne Stange' } } } } } },
      execute: input => {
        const i = input || {};
        if (!SPORTS[i.sportart] || !/^\d{4}-\d{2}-\d{2}$/.test(i.datum || '') || !(Number(i.minuten) > 0)) return { vorgeschlagen: 0, fehler: 'sportart, datum (YYYY-MM-DD) und minuten nötig' };
        props.push({ typ: 'akt', sport: i.sportart, datum: i.datum, minuten: Math.round(Math.min(1440, Number(i.minuten))),
          hm: Number(i.hoehenmeter) > 0 ? Math.round(i.hoehenmeter) : undefined, km: Number(i.km) > 0 ? Number(i.km) : undefined,
          rpe: Number(i.anstrengung) >= 1 ? Math.max(1, Math.min(10, Math.round(i.anstrengung))) : undefined, notiz: i.notiz ? String(i.notiz).slice(0, 200) : undefined, ueb: cleanUeb(i) });
        return { vorgeschlagen: 1, hinweis: 'Dem Nutzer als Vorschlag angezeigt, er bestätigt selbst.' };
      } },
    { name: 'uebung_suchen', description: 'Sucht Übungen in der App nach Namen oder Muskel. Vor aktivitaet_eintragen mit uebungen nutzen.',
      inputSchema: { type: 'object', required: ['suche'], properties: { suche: { type: 'string' } } },
      execute: input => findEx(input && input.suche).slice(0, 12).map(k => ({ ex: k, name: EX[k].n, muskeln: EX[k].m, kg_pro_seite: perSide(k) || undefined })) },
    { name: 'alternativen',
      description: 'Liefert Ersatzübungen zu einer Übung (gleiche oder ähnliche Muskelgruppe und Anstrengung), unter Berücksichtigung von fehlendem Equipment und der Schienbein-Ampel.',
      inputSchema: { type: 'object', required: ['ex'], properties: { ex: { type: 'string', description: 'Übungs-Schlüssel, z. B. "back_squat"' }, suche: { type: 'string', description: 'Optionaler Suchtext' } } },
      execute: input => {
        const ex = String(input && input.ex || ''); if (!EX[ex]) return { fehler: 'Unbekannte Übung: ' + ex };
        const amp = shinStatus().lvl, r = altFor(ex, { missing: S.settings.noEquip || [], q: input.suche, hideImpact: amp === 'yellow' || amp === 'red' });
        return { von: EX[ex].n, alternativen: r.list.map(a => ({ ex: a.k, name: EX[a.k].n, muskeln: EX[a.k].m, geraete: exEquipText(a.k), passung: a.tag })) };
      } },
    { name: 'uebung_tauschen',
      description: 'Schlägt vor, in einer Studio-Einheit eine Übung durch eine Ersatzübung zu tauschen. Wird erst nach Bestätigung in der App übernommen.',
      inputSchema: { type: 'object', required: ['key', 'pos', 'ersatz_ex'], properties: {
        key: { type: 'string', description: 'Einheiten-Key, z. B. "3-gymB"' }, pos: { type: 'string', description: 'Position aus einheit_details, z. B. "1.0"' },
        ersatz_ex: { type: 'string', description: 'Übungs-Schlüssel der Ersatzübung' } } },
      execute: input => {
        const i = input || {}, ses = sessionByKey(String(i.key || '')), m = String(i.pos || '').match(/^(\d+)\.(\d+)$/);
        const it = ses && ses.tpl.blocks && m && ses.tpl.blocks[+m[1]] && ses.tpl.blocks[+m[1]].items && ses.tpl.blocks[+m[1]].items[+m[2]];
        if (!it || !EX[i.ersatz_ex]) return { vorgeschlagen: 0, fehler: 'key, pos oder ersatz_ex ungültig' };
        props.push({ typ: 'swap', key: ses.key, pos: i.pos, ex: i.ersatz_ex });
        return { vorgeschlagen: 1, hinweis: 'Dem Nutzer als Vorschlag angezeigt, er bestätigt selbst.' };
      } },
    { name: 'einheit_details', description: 'Liefert Übungen bzw. Ablauf einer Einheit.',
      inputSchema: { type: 'object', required: ['key'], properties: { key: { type: 'string' } } },
      execute: input => sessionSummary(input && input.key) },
    { name: 'woche_lesen', description: 'Liefert alle Einheiten einer Planwoche (Nummer ab 1).',
      inputSchema: { type: 'object', required: ['woche'], properties: { woche: { type: 'number' } } },
      execute: input => weekSessions(Math.max(1, Math.round(Number(input && input.woche) || 1))).map(sesInfo) }
  ];
}
function applyProp(p) {
  if (p.typ === 'swap') {
    const ses = sessionByKey(p.key); if (!ses || !EX[p.ex]) return;
    const [bi, ii] = p.pos.split('.').map(Number), it = ses.tpl.blocks[bi] && ses.tpl.blocks[bi].items && ses.tpl.blocks[bi].items[ii]; if (!it) return;
    const ov = Object.assign({}, S.overrides[p.key] || {}), sw = Object.assign({}, ov.swap || {});
    if (p.ex === it.ex) delete sw[p.pos]; else sw[p.pos] = p.ex;
    if (Object.keys(sw).length) ov.swap = sw; else delete ov.swap;
    ov.by = 'coach'; S.overrides[p.key] = ov; return;
  }
  if (p.typ === 'akt' && p.ueb && p.ueb.length) { applyUeb(p); return; }
  if (p.typ === 'akt') {
    const ts = Date.now() + Math.floor(Math.random() * 1000);
    S.sessions.push({ key: 'x-' + ts, kind: 'extra', sport: p.sport, title: (SPORTS[p.sport] || SPORTS.sonst).n, date: p.datum, ts, week: weekOf(parseISO(p.datum)),
      dur: p.minuten, dist: p.km ?? null, hm: p.hm ?? null, hr: null, rpe: p.rpe ?? null, note: p.notiz || '', src: 'coach' });
    return;
  }
  if (p.aktion === 'zuruecksetzen') { delete S.overrides[p.key]; return; }
  const ov = Object.assign({}, S.overrides[p.key] || {});
  if (p.aktion === 'verschieben') { ov.date = p.datum; delete ov.skip; }
  if (p.aktion === 'auslassen') ov.skip = true;
  if (p.aktion === 'anpassen') { if (p.ersatz) ov.ersatz = p.ersatz; if (p.minuten) ov.minuten = p.minuten; if (p.umfang) ov.umfang = p.umfang; }
  if (p.notiz) ov.note = p.notiz;
  ov.by = 'coach';
  S.overrides[p.key] = ov;
}
function propLabel(p) {
  if (p.typ === 'swap') {
    const ses = sessionByKey(p.key), [bi, ii] = String(p.pos).split('.').map(Number), it = ses && ses.tpl.blocks && ses.tpl.blocks[bi] && ses.tpl.blocks[bi].items && ses.tpl.blocks[bi].items[ii];
    const cur = it ? itemFor(p.key, bi, ii, it) : null;
    return { name: 'Übung tauschen' + (ses ? ' in ' + ses.title : ''), what: (cur ? EX[cur.ex].n : '?') + ' → ' + (EX[p.ex] ? EX[p.ex].n : p.ex) };
  }
  if (p.typ === 'akt') {
    const a = [fmtDate(parseISO(p.datum), { weekday: 'short', day: '2-digit', month: '2-digit' }), p.minuten + ' min'];
    if (p.km) a.push(num(p.km) + ' km'); if (p.hm) a.push(p.hm + ' hm'); if (p.rpe) a.push('RPE ' + p.rpe);
    if (p.ueb) { const t = uebTarget(p); p.ueb.forEach(u => a.push((EX[u.ex] ? EX[u.ex].n : u.name) + ' ' + u.s + '×' + u.r + (u.kg ? ' mit ' + num(u.kg, 2) + ' ' + kgUnit(u.ex) : ''))); if (t && !p.st) return { name: 'Übungen ergänzen: ' + t.title, what: a.join(' · ') + ' · Dauer und Puls des Eintrags bleiben' }; }
    return { name: 'Eintragen: ' + (SPORTS[p.sport] || SPORTS.sonst).n, what: a.join(' · ') };
  }
  const ses = sessionByKey(p.key), name = ses ? ses.title + (ses.date ? ' (' + fmtDate(parseISO(ses.date), { weekday: 'short', day: '2-digit', month: '2-digit' }) + ')' : '') : p.key;
  let what = { verschieben: 'Verschieben auf ' + (p.datum ? fmtDate(parseISO(p.datum), { weekday: 'long', day: '2-digit', month: '2-digit' }) : '?'), auslassen: 'Auslassen', anpassen: 'Anpassen', zuruecksetzen: 'Zurück auf den Plan' }[p.aktion] || p.aktion;
  if (p.aktion === 'anpassen') {
    const a = [];
    if (p.ersatz) a.push({ crosstrainer: 'Crosstrainer/Rad statt Laufen', locker: 'lockerer Lauf', kurz: 'Kurzversion', mobility: 'Mobility statt Kraft' }[p.ersatz]);
    if (p.minuten) a.push(p.minuten + ' min'); if (p.umfang) a.push(Math.round(p.umfang * 100) + ' % der Sätze');
    if (a.length) what += ': ' + a.join(', ');
  }
  return { name, what };
}
function chatMsgHTML(m, i) {
  if (m.role === 'user') return '<div class="msg me">' + fmtCoach(m.text) + '</div>';
  let h = '<div class="msg coach' + (m.err ? ' err' : '') + '" data-mi="' + i + '">' + (m.text ? fmtCoach(m.text) : '<span class="muted">denkt nach …</span>') + '</div>';
  const props = m.props || [];
  props.forEach((p, j) => {
    const l = propLabel(p);
    h += '<div class="prop ' + (p.st || '') + '"><div class="ptext"><b>' + esc(l.name) + '</b><small>' + esc(l.what) + (p.notiz ? ' · ' + esc(p.notiz) : '') + '</small></div>' +
      (p.st === 'ok' ? '<span class="badge ok">' + ICON.check + ' übernommen</span>' : p.st === 'no' ? '<span class="badge">abgelehnt</span>'
        : '<div class="pbtn"><button class="btn small" data-act="propno" data-i="' + i + '" data-j="' + j + '">Nein</button><button class="btn small primary" data-act="propok" data-i="' + i + '" data-j="' + j + '">Übernehmen</button></div>') + '</div>';
  });
  if (props.filter(p => !p.st).length > 1) h += '<button class="btn small block" data-act="propall" data-i="' + i + '">Alle Vorschläge übernehmen</button>';
  return h;
}
function vCoach() {
  let h = '<div class="pagehead"><h1>Coach</h1><p class="muted">Schreib, wenn es dir nicht gut geht, etwas dazwischenkommt oder du eine Einheit anders machen willst. Planänderungen schlägt der Coach vor, du bestätigst sie.</p></div>';
  if (!inArtifact()) return h + '<section class="card"><p>Der Coach läuft nur in der Claude-Version der App (Artefakt), weil er dort Claude direkt fragen kann.</p><p class="small muted">Verschieben und Auslassen geht hier trotzdem: in jeder Einheit unter „Planänderung“.</p></section>';
  if (!SAMPLE) return h + '<section class="card"><p class="muted">Coach wird verbunden … Bleibt das so, ist er in dieser Ansicht nicht verfügbar. Verschieben und Auslassen geht auch von Hand in jeder Einheit unter „Planänderung“.</p></section>';
  h += '<div class="chat" id="chat">' + (S.chat.length ? S.chat.map(chatMsgHTML).join('') : '<p class="muted small">Noch keine Nachrichten. Tipp unten einen Vorschlag an oder schreib frei.</p>') + '</div>';
  h += '<div class="composer"><div class="chips">' + QUICK.map(q => '<button class="chip" data-act="cquick" data-q="' + esc(q) + '"' + (COACH.busy ? ' disabled' : '') + '>' + esc(q) + '</button>').join('') + '</div>' +
    '<div class="crow"><textarea class="in" id="coachIn" rows="2" placeholder="z. B. Bin erkältet. Donnerstag geht nicht. Nur 40 min Zeit …"></textarea>' +
    (COACH.busy ? '<button class="btn" data-act="cstop">Stopp</button>' : '<button class="btn primary" data-act="csend">Senden</button>') + '</div></div>';
  if (S.chat.length && !COACH.busy) h += '<button class="btn small ghost" data-act="cclear">Verlauf löschen</button>';
  return h;
}
async function coachSend(text) {
  text = String(text || '').trim(); if (!text || COACH.busy || !SAMPLE) return;
  COACH.draft = '';
  S.chat.push({ role: 'user', text, ts: Date.now() });
  const msg = { role: 'coach', text: '', ts: Date.now() + 1, props: [] }; S.chat.push(msg);
  if (S.chat.length > 40) S.chat = S.chat.slice(-40);
  const idx = S.chat.length - 1, props = [];
  COACH.busy = true; COACH.ctrl = new AbortController(); refresh(); window.scrollTo(0, document.body.scrollHeight);
  try {
    const res = await SAMPLE(buildCoachMessages(text), {
      cache: false, modelTier: 'default', signal: COACH.ctrl.signal, tools: coachTools(props),
      onText: ({ text: t }) => { msg.text = t; const el = $('.msg.coach[data-mi="' + idx + '"]'); if (el) el.innerHTML = fmtCoach(t); }
    });
    msg.text = (res && res.text) || msg.text || '';
    if (res && res.truncated) msg.text += ' …';
    if (!msg.text && props.length) msg.text = 'Hier mein Vorschlag:';
  } catch (e) {
    const code = e && e.code;
    msg.err = true;
    msg.text = code === 'not_granted' ? 'Der Coach ist in dieser Ansicht nicht freigegeben.'
      : code === 'rate_limited' ? 'Gerade zu viele Anfragen. Bitte in ein paar Minuten nochmal.'
      : (e && e.name === 'AbortError') || code === 'aborted' ? (msg.text || 'Abgebrochen.')
      : 'Das hat nicht geklappt' + (e && e.message ? ': ' + e.message : '.');
    if (e && e.text) msg.text = e.text + '\n\n(' + msg.text + ')';
  }
  msg.props = props; COACH.busy = false; COACH.ctrl = null;
  save(); if (curRoute === 'coach') { refresh(); window.scrollTo(0, document.body.scrollHeight); }
}

/* ================= Einstellungen ================= */
function vSettings() {
  const st = S.settings, d = st.days, zs = zones();
  const daySel = slot => '<label class="fld v"><span>' + SLOT_LABEL[slot] + '</span><select class="in" data-day="' + slot + '">' +
    [1, 2, 3, 4, 5, 6, 0].map(i => '<option value="' + i + '" ' + (d[slot] === i ? 'selected' : '') + '>' + DAY_LONG[i] + '</option>').join('') +
    '<option value="flex" ' + (d[slot] === 'flex' ? 'selected' : '') + '>flexibel (je Wetter)</option></select></label>';
  let h = '<div class="pagehead"><h1>Einstellungen</h1></div>';
  h += '<section class="card"><h3>Plan</h3><label class="fld v"><span>Start (Montag der Woche 1)</span><input class="in" type="date" data-bind="startDate" value="' + esc(st.startDate) + '"></label>' +
    '<p class="small muted">Heute ist Woche ' + weekOf(today()) + '.</p><div class="grid2">' + ['gymA', 'gymB', 'gymC', 'run1', 'run2'].map(daySel).join('') + '</div></section>';
  h += '<section class="card"><h3>Puls (Werte aus der Suunto-App)</h3><div class="grid3">' +
    '<label class="fld v"><span>HFmax</span><input class="in" type="text" inputmode="numeric" data-bind="hfmax" value="' + esc(st.hfmax ?? '') + '" placeholder="' + hfmax() + '"></label>' +
    '<label class="fld v"><span>Ruhepuls</span><input class="in" type="text" inputmode="numeric" data-bind="hfrest" value="' + esc(st.hfrest ?? '') + '" placeholder="z. B. 52"></label>' +
    '<label class="fld v"><span>Jahrgang</span><input class="in" type="text" inputmode="numeric" data-bind="birthYear" value="' + esc(st.birthYear ?? '') + '"></label></div>' +
    '<label class="lbl">Zonen</label><div class="seg"><button class="' + (st.zoneMode !== 'manual' ? 'on' : '') + '" data-act="zmode" data-v="auto">Automatisch</button><button class="' + (st.zoneMode === 'manual' ? 'on' : '') + '" data-act="zmode" data-v="manual">Wie auf der Uhr (manuell)</button></div>' +
    '<table class="tbl">' + zs.map((z, i) => '<tr><td><span class="zt z' + (i + 1) + '">Z' + (i + 1) + '</span></td><td>' +
      (st.zoneMode === 'manual' ? '<input class="in sm" type="text" inputmode="numeric" data-zone="' + i + '.0" value="' + z[0] + '"> – <input class="in sm" type="text" inputmode="numeric" data-zone="' + i + '.1" value="' + z[1] + '">' : z[0] + '–' + z[1] + ' bpm') +
      '</td><td class="muted small">' + ZONE_NAMES[i + 1] + '</td></tr>').join('') + '</table>' +
    '<p class="small muted">Automatisch: mit Ruhepuls nach Karvonen (Herzfrequenzreserve), sonst % HFmax. Wenn die Suunto andere Zonen nutzt, „manuell“ wählen und die Werte von der Uhr übernehmen.</p></section>';
  h += '<section class="card"><h3>Lauftempo</h3><label class="fld v"><span>VDOT (wird nach jedem Cooper-Test gesetzt)</span><input class="in" type="text" inputmode="decimal" data-bind="vdot" value="' + esc(st.vdot ?? '') + '" placeholder="noch kein Test"></label>' +
    (paces() ? '<p class="small">Locker ' + paces().E + ' · Schwelle ' + paces().T + ' · Intervall ' + paces().I + ' /km</p>' : '') + '</section>';
  h += '<section class="card"><h3>Timer & Anzeige</h3>' +
    [['sound', 'Töne'], ['vibrate', 'Vibration'], ['voice', 'Sprachansage (Stationen ansagen)']].concat(inArtifact() ? [] : [['dbImages', 'Übungsfotos aus free-exercise-db laden (Herkunft der Fotos ungeklärt, siehe unten)']])
      .map(([k, l]) => '<label class="toggle"><input type="checkbox" data-bindc="' + k + '" ' + (st[k] ? 'checked' : '') + '><span>' + l + '</span></label>').join('') +
    '<label class="lbl">Lautstärke Countdown</label><div class="seg">' + [[1, 'Normal'], [2, 'Laut'], [3, 'Sehr laut']].map(([k, l]) => '<button class="' + ((st.loud || 3) === k ? 'on' : '') + '" data-act="loud" data-v="' + k + '">' + l + '</button>').join('') + '</div><button class="btn small mt" data-act="sigtest">' + ICON.play + ' Countdown testen</button>' +
    '<label class="lbl">Darstellung</label><div class="seg">' + [['auto', 'System'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([k, l]) => '<button class="' + (st.theme === k ? 'on' : '') + '" data-act="theme" data-v="' + k + '">' + l + '</button>').join('') + '</div></section>';
  if (inArtifact()) h += '<section class="card"><h3>' + ICON.chat + ' Coach: über mich</h3><p class="small muted">Diese Angaben bekommt der Coach bei jeder Nachricht. Aktualisieren, wenn sich etwas ändert (Gewicht, Ziele, Beschwerden).</p>' +
    '<textarea class="in" rows="6" data-bindt="coachProfile" placeholder="Alter, Größe, Gewicht, Ziele, Beschwerden …">' + esc(st.coachProfile || window.GF_PROFILE || '') + '</textarea></section>';
  h += '<a class="scard" href="#ski"><span class="sicon">' + ICON.ski + '</span><span class="stext"><b>Skiurlaub (alpin)</b><small>Reise eintragen, Skitage importieren</small></span></a>';
  h += icuSettingsHTML();
  h += transferHTML();
  h += '<section class="card"><h3>Daten & Backup</h3><p class="small">' + (inArtifact()
    ? (CLOUD.ready ? 'Deine Daten sind privat in Claude gespeichert (nur für dich sichtbar) und werden auf Handy und PC automatisch abgeglichen.' : 'Deine Daten werden gerade nur in diesem Browser gespeichert (Speicher in Claude nicht erreichbar).')
    : 'Alle Daten liegen nur auf diesem Gerät. Für den PC: hier exportieren und dort importieren (oder umgekehrt).') + '</p>' +
    '<div class="row"><button class="btn" data-act="export">Backup exportieren</button><label class="btn">Backup importieren<input type="file" accept="application/json,.json" id="importFile" hidden></label></div><p class="small muted">„Backup importieren“ ersetzt alles auf diesem Gerät. Zum Zusammenführen nimm „Einträge übertragen“.</p>' +
    '<button class="btn danger small" data-act="wipe">Alle Daten löschen</button></section>';
  h += '<section class="card small muted"><p>Gipfelform ' + APP_VERSION + (inArtifact() ? ' (Claude-Version)' : '') + ' · Skizzen: eigene Zeichnungen. Fotos (nur GitHub-Version): free-exercise-db (github.com/yuhonas/free-exercise-db). Der Betreiber gibt an, die Herkunft der Fotos nicht zu kennen; sie werden nur zur Anzeige von GitHub geladen und nicht mitverteilt. Wenn sie dort entfernt werden, zeigt die App Symbole. Videos: YouTube-Suche.</p>' +
    '<p>Hinweis: Diese App ersetzt keine ärztliche oder physiotherapeutische Beratung. Bei anhaltenden oder punktuellen Schienbeinschmerzen ärztlich abklären lassen.</p></section>';
  return h;
}
function icuSettingsHTML() {
  if (inArtifact()) return '<section class="card"><h3>' + ICON.watch + ' Suunto-Verbindung</h3><p class="small">In der Claude-Version darf die App keine Verbindung zu anderen Diensten aufbauen, also auch nicht zu intervals.icu. Deshalb hier: Trainings per „Text kopieren“ auf die Uhr, Aktivitäten über „+ Aktivität“ oder per Nachricht an den Coach eintragen. Automatischer Abgleich in beide Richtungen geht in der GitHub-Version.</p></section>';
  const k = S.settings.icu.key;
  return '<section class="card"><h3>' + ICON.watch + ' Suunto-Verbindung (über intervals.icu)</h3>' +
    '<p class="small">Damit Lauftrainings per Knopfdruck auf die Uhr kommen und alle mit der Uhr aufgezeichneten Aktivitäten (Laufen, Langlauf, Klettern, Skitour …) beim Öffnen automatisch in die App. Einmal einrichten (Details in der Anleitung):</p>' +
    (S.icuLastSync ? '<p class="small muted">Letzter Abgleich: ' + fmtDate(parseISO(S.icuLastSync)) + '</p>' : '') +
    '<ol class="small"><li>Kostenloses Konto auf intervals.icu anlegen</li><li>Dort Suunto verbinden und „Upload planned workouts“ aktivieren</li><li>In intervals.icu bei Laufen dieselbe HFmax eintragen wie hier (' + hfmax() + ')</li><li>Settings → Developer Settings → API-Key erzeugen und hier einfügen</li></ol>' +
    '<label class="fld v"><span>API-Key</span><input class="in" type="password" autocomplete="off" data-icukey="1" value="' + esc(k) + '" placeholder="Key einfügen"></label>' +
    '<div class="row"><button class="btn" data-act="icutest">Verbindung testen</button>' + (k ? '<button class="btn danger small" data-act="icuclear">Key entfernen</button>' : '') + '</div>' +
    '<p class="small muted">Der Key bleibt nur auf diesem Gerät und wird nicht ins Backup exportiert. Er gibt vollen Zugriff auf dein intervals.icu-Konto, also nicht weitergeben.</p></section>';
}

/* ================= Aktionen ================= */
const ACT = {
  ex: el => openEx(el.dataset.ex),
  swapopen: el => openSwap(el.dataset.k, el.dataset.p),
  swapdo: el => {
    const key = el.dataset.k, p = el.dataset.p, ex = el.dataset.ex, ses = sessionByKey(key); if (!ses || !EX[ex]) return;
    const [bi, ii] = p.split('.').map(Number), orig = ses.tpl.blocks[bi].items[ii].ex;
    const ov = Object.assign({}, S.overrides[key] || {}), sw = Object.assign({}, ov.swap || {});
    if (ex === orig) delete sw[p]; else sw[p] = ex;
    if (Object.keys(sw).length) ov.swap = sw; else delete ov.swap;
    ov.by = ov.by || 'du';
    if (Object.keys(ov).filter(k => k !== 'by').length) S.overrides[key] = ov; else delete S.overrides[key];
    save(); closeModal(); refresh(); toast(ex === orig ? 'Wieder die geplante Übung' : 'Getauscht: ' + EX[ex].n);
  },
  swaprestore: el => ACT.swapdo({ dataset: { k: el.dataset.k, p: el.dataset.p, ex: sessionByKey(el.dataset.k).tpl.blocks[+el.dataset.p.split('.')[0]].items[+el.dataset.p.split('.')[1]].ex } }),
  eqtoggle: el => {
    const e = el.dataset.e, a = new Set(S.settings.noEquip || []);
    if (a.has(e)) a.delete(e); else a.add(e);
    S.settings.noEquip = [...a]; save(); renderAlt();
  },
  coachask: el => {
    const ex = EX[el.dataset.ex], miss = (S.settings.noEquip || []).map(k => EQUIP[k]);
    COACH.draft = (el.dataset.k ? 'In der Einheit ' + el.dataset.k + ': ' : '') + 'Ich möchte „' + ex.n + '“ ersetzen' +
      (miss.length ? ' (es fehlt: ' + miss.join(', ') + ')' : ' (keine Lust oder Gerät fehlt)') + '. Was passt als Ersatz mit ähnlicher Muskelgruppe und Anstrengung?';
    closeModal(); location.hash = '#coach';
  },
  coachfab: () => {
    const [name, args] = parseHash();
    if (name === 's' && args[0]) { const s = sessionByKey(args[0]); if (s && !COACH.draft) COACH.draft = 'Zu „' + s.title + '“: '; }
    location.hash = '#coach';
  },
  cycstart: () => cycleAddStart(iso(today())),
  cycadd: () => { const v = ($('#cycDate') || {}).value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) { toast('Bitte ein Datum wählen'); return; } cycleAddStart(v); },
  cycdel: el => { const c = cyc(); c.starts = c.starts.filter(d => d !== el.dataset.d); save(); refresh(); },
  cychormonal: el => { cyc().hormonal = !cyc().hormonal; save(); refresh(); },
  cycauto: el => { const c = cyc(), i = cycleInfo(today()); if (el.dataset.v === '0' && c.auto !== false && i) c.len = i.len; c.auto = el.dataset.v === '1'; save(); refresh(); },
  set: el => {
    const key = el.dataset.k, [bi, ii, si] = el.dataset.set.split('.').map(Number);
    const ses = sessionByKey(key); const it = ses.tpl.blocks[bi].items[ii];
    const b = getB(key, bi + '.' + ii, true); b.sets = b.sets || [];
    const v = b.sets[si] = b.sets[si] || {};
    v.done = !v.done;
    if (v.done) {
      const row = el.closest('.setrow');
      const kgIn = row.querySelector('[data-f="kg"]'), rIn = row.querySelector('[data-f="reps"]');
      if (kgIn && v.kg == null) { const p = toNum(kgIn.value || kgIn.placeholder); if (p != null) v.kg = p; }
      if (rIn && v.reps == null) { const p = toNum(rIn.value || rIn.placeholder); if (p != null) v.reps = p; }
      // folgende Sätze mit Gewicht vorbelegen
      for (let j = si + 1; j < 12; j++) { if (b.sets[j] && b.sets[j].kg != null) break; if (v.kg != null) { b.sets[j] = b.sets[j] || {}; if (!b.sets[j].done) b.sets[j].kg = v.kg; } }
      b.sets.length = Math.min(b.sets.length, Math.max(it.s || 1, si + 1));
      if (el.dataset.rest !== '0') startRest(Number(el.dataset.rest) || 60);
    }
    save(); refresh();
  },
  rchk: el => { const b = getB(el.dataset.k, el.dataset.b + '.r', true); const i = el.dataset.i; b[i] = !b[i]; save(); refresh(); },
  rall: el => { const b = getB(el.dataset.k, el.dataset.b + '.r', true); for (let i = 0; i < Number(el.dataset.n); i++) b[i] = true; save(); refresh(); },
  mdone: el => { const b = getB(el.dataset.k, el.dataset.b + '.m', true); b.done = !b.done; save(); refresh(); },
  btimer: el => {
    const key = el.dataset.k, bi = Number(el.dataset.b), ses = sessionByKey(key), blk = ses.tpl.blocks[bi];
    const cfg = JSON.parse(JSON.stringify(blk.timer));
    if (blk.vo2 && isDeload(ses.week)) cfg.rounds = Math.max(2, cfg.rounds - 1);
    startTimer(cfg, blk.name, res => {
      const b = getB(key, bi + '.m', true); b.done = true;
      if ((cfg.mode === 'amrap' || cfg.mode === 'stopwatch') && res && !b.result) b.result = res;
      save();
    });
  },
  scale: el => {
    const f = el.dataset.f, key = el.dataset.k, v = Number(el.dataset.v);
    if (f === 'shin') { S.shin[iso(today())] = v; save(); refresh(); return; }
    if (f === 'nrpe' || f === 'npain') { const k = f === 'nrpe' ? 'rpe' : 'pain'; NEW[k] = NEW[k] === v ? null : v; refresh(); return; }
    const d = getD(key, true);
    if (f === 'rpe') d.rpe = d.rpe === v ? null : v;
    if (f === 'runpain') { d.run = d.run || {}; d.run.pain = d.run.pain === v ? null : v; }
    save(); refresh();
  },
  runart: el => { const d = getD(el.dataset.k, true); d.run = d.run || {}; d.run.art = el.dataset.v; save(); refresh(); },
  finish: el => finishSession(el.dataset.k),
  guided: el => {
    const R0 = ROUTINES[el.dataset.r];
    startTimer({ mode: 'interval', prep: 5, work: 60, rest: 5, rounds: 1, stations: R0.items.map(x => EX[x.ex].n) }, R0.name, () => { S.daily[iso(today())] = el.dataset.r; save(); });
  },
  dailydone: el => { const t = iso(today()); if (S.daily[t]) delete S.daily[t]; else S.daily[t] = el.dataset.r; save(); refresh(); },
  cat: el => { LIB.c = el.dataset.c; $$('.chips .chip').forEach(c => c.classList.toggle('on', c.dataset.c === LIB.c)); renderLibList(); },
  tstart: () => { const c = timerCfg(timerTab); if (c) startTimer(c, TAB_LABEL[timerTab]); },
  step: el => {
    const t = el.dataset.t, f = el.dataset.f, d = Number(el.dataset.d), min = Number(el.dataset.min) || 0;
    S.tf[t][f] = Math.max(min, (Number(S.tf[t][f]) || 0) + d); save(); refresh();
  },
  metstep: el => { S.settings.metronome = Math.max(120, Math.min(220, (Number(S.settings.metronome) || 170) + Number(el.dataset.d))); save(); refresh(); },
  metro: () => toggleMetronome(),
  psave: async () => {
    const name = await uiPrompt('Name der Vorlage:', TAB_LABEL[timerTab] + ' ' + (S.presets.filter(p => p.tab === timerTab).length + 1));
    if (!name) return; S.presets.push({ id: Date.now(), tab: timerTab, name, cfg: JSON.parse(JSON.stringify(S.tf[timerTab])) }); save(); refresh(); toast('Vorlage gespeichert');
  },
  pload: el => { const p = S.presets.find(x => String(x.id) === el.dataset.id); if (!p) return; S.tf[p.tab] = JSON.parse(JSON.stringify(p.cfg)); save(); refresh(); toast('Vorlage geladen'); },
  pdel: async el => { if (!await uiConfirm('Vorlage löschen?', 'Löschen', true)) return; S.presets = S.presets.filter(x => String(x.id) !== el.dataset.id); save(); refresh(); },
  tpause: () => pauseTimer(),
  tskip: () => { if (TM.running) enterPhase(TM.idx + 1); },
  tstop: async () => { if (TM.running && !await uiConfirm('Timer beenden?', 'Beenden', true)) return; closeTimer(); },
  tclose: () => closeTimer(),
  tround: () => { TM.rounds++; tone(1200, 0.08); vib(60); renderTimer(); },
  tfin: () => { const s = Math.round((Date.now() - TM.phaseStart) / 1000); finishTimer(mmss(s)); },
  restplus: el => { RT.end += Number(el.dataset.d) * 1000; RT.total = Math.max(RT.total, Math.ceil((RT.end - Date.now()) / 1000)); restTick(); },
  restclose: () => { clearInterval(RT.tick); $('#rest').hidden = true; if (!TM.running && !MET.on) keepAwake(false); },
  vo2add: () => { const v = toNum($('#vo2v').value); if (!v || v < 20 || v > 90) { toast('Bitte Wert zwischen 20 und 90'); return; } S.vo2.push({ date: iso(today()), value: v, src: 'Uhr' }); save(); refresh(); },
  logdel: async el => { if (!await uiConfirm('Diesen Eintrag endgültig löschen?', 'Löschen', true)) return; S.sessions = S.sessions.filter(x => String(x.ts) !== el.dataset.ts); save(); location.hash = '#verlauf'; },
  ovmove: el => {
    const v = ($('#ovDate') || {}).value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) { toast('Bitte ein Datum wählen'); return; }
    const ov = Object.assign({}, S.overrides[el.dataset.k] || {}); ov.date = v; delete ov.skip; ov.by = 'du'; S.overrides[el.dataset.k] = ov;
    save(); refresh(); toast('Verschoben auf ' + fmtDate(parseISO(v), { weekday: 'long', day: '2-digit', month: '2-digit' }));
    icuMoved(el.dataset.k, v);
  },
  ovskip: el => {
    const ov = Object.assign({}, S.overrides[el.dataset.k] || {}); if (ov.skip) delete ov.skip; else ov.skip = true; ov.by = 'du';
    if (Object.keys(ov).filter(k => k !== 'by').length) S.overrides[el.dataset.k] = ov; else delete S.overrides[el.dataset.k];
    save(); refresh();
  },
  ovreset: async el => { if (!await uiConfirm('Alle Anpassungen dieser Einheit entfernen?', 'Zurücksetzen')) return; delete S.overrides[el.dataset.k]; save(); refresh(); },
  nsport: el => { NEW = NEW || newDefaults(); NEW.sport = el.dataset.v; refresh(); },
  nsave: () => { const r = saveNew(); if (r) { toast('Eingetragen: ' + r.title); location.hash = '#heute'; } },
  ncancel: () => { NEW = null; history.back(); },
  nedit: el => {
    const r = S.sessions.find(x => String(x.ts) === el.dataset.ts); if (!r) return;
    NEW = { sport: r.sport, date: r.date, dur: r.dur ?? '', dist: r.dist ?? '', hm: r.hm ?? '', hr: r.hr ?? '', rpe: r.rpe || null, pain: r.run ? r.run.pain ?? null : null, note: r.note || '', edit: r.ts };
    location.hash = '#neu';
  },
  nplan: el => { const key = el.dataset.k + '-x' + Date.now(); getD(key, true); save(); location.hash = link('s', key); },
  assign: el => {
    const r = S.sessions.find(x => String(x.ts) === el.dataset.ts), p = sessionByKey(el.dataset.k); if (!r || !p) return;
    r.key = p.key; r.slot = p.slot; r.week = p.week; save(); refresh(); toast('Zählt jetzt als ' + p.title);
  },
  unassign: el => { const r = S.sessions.find(x => String(x.ts) === el.dataset.ts); if (!r) return; r.key = r.origKey || 'x-' + r.ts; delete r.slot; save(); refresh(); },
  icusync: async el => {
    el.disabled = true; el.textContent = 'Gleiche ab …';
    try { const r = await icuSync(); toast(r.added || r.linked ? (r.added + ' neu, ' + r.linked + ' ergänzt') : 'Nichts Neues auf der Uhr'); }
    catch (e) { toast('Fehler: ' + e.message); }
    refresh();
  },
  csend: () => { const i = $('#coachIn'); if (i && i.value.trim()) coachSend(i.value); },
  cquick: el => coachSend(el.dataset.q),
  cstop: () => { if (COACH.ctrl) COACH.ctrl.abort(); },
  cclear: async () => { if (!await uiConfirm('Chatverlauf löschen? Übernommene Planänderungen bleiben.', 'Löschen', true)) return; S.chat = []; save(); refresh(); },
  propok: el => { const m = S.chat[Number(el.dataset.i)], p = m && m.props && m.props[Number(el.dataset.j)]; if (!p || p.st) return; applyProp(p); p.st = 'ok'; save(); refresh(); toast(p.typ === 'akt' ? 'Eingetragen' : 'Plan angepasst'); },
  propno: el => { const m = S.chat[Number(el.dataset.i)], p = m && m.props && m.props[Number(el.dataset.j)]; if (!p || p.st) return; p.st = 'no'; save(); refresh(); },
  propall: el => { const m = S.chat[Number(el.dataset.i)]; if (!m) return; (m.props || []).forEach(p => { if (!p.st) { applyProp(p); p.st = 'ok'; } }); save(); refresh(); toast('Plan angepasst'); },
  zmode: el => { S.settings.zoneMode = el.dataset.v; if (el.dataset.v === 'manual' && !S.settings.zones) S.settings.zones = autoZones(); save(); refresh(); },
  loud: el => { S.settings.loud = Number(el.dataset.v); save(); refresh(); sigTest(); },
  sigtest: () => { if (!S.settings.sound) { toast('Töne sind in den Einstellungen ausgeschaltet'); return; } sigTest(); },
  theme: el => { S.settings.theme = el.dataset.v; applyTheme(); save(); refresh(); },
  copy: el => {
    const ses = sessionByKey(el.dataset.k); const txt = workoutText(ses.tpl);
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Kopiert'), () => toast('Kopieren nicht möglich'));
  },
  icusend: async el => {
    const ses = sessionByKey(el.dataset.k); const inp = $('#icuDate'); const date = (inp && inp.value) || iso(plannedDate(ses));
    el.disabled = true; el.textContent = 'Sende …';
    try { await icuSend([{ ses, date }]); toast('Gesendet. Jetzt die Suunto-App öffnen und mit der Uhr synchronisieren.'); }
    catch (e) { toast('Fehler: ' + e.message); }
    refresh();
  },
  icurenew: async el => {
    const ses = sessionByKey(el.dataset.k); const inp = $('#icuDate'); const date = (inp && inp.value) || iso(plannedDate(ses));
    el.disabled = true; el.textContent = 'Lege neu an …';
    try { await icuRenew(ses, date); toast('Neu angelegt. Jetzt die Suunto-App öffnen.'); }
    catch (e) { toast('Fehler: ' + e.message); }
    refresh();
  },
  icuweek: async el => {
    const list = weekSessions(Number(el.dataset.w)).filter(s => s.kind === 'run' && !s.done).map(ses => ({ ses, date: iso(plannedDate(ses)) }));
    if (!list.length) { toast('Keine offenen Läufe in dieser Woche'); return; }
    el.disabled = true; el.textContent = 'Sende …';
    try { await icuSend(list); toast(list.length + ' Läufe gesendet. Suunto-App synchronisieren.'); }
    catch (e) { toast('Fehler: ' + e.message); }
    refresh();
  },
  icufetch: async el => {
    const key = el.dataset.k; el.disabled = true; el.textContent = 'Lade …';
    try {
      ICU_CACHE = await icuActivities(iso(addDays(today(), -5)));
      if (!ICU_CACHE.length) toast('Keine Aktivitäten der letzten 5 Tage gefunden');
      else modal('<h2>Aktivität übernehmen</h2><p class="small muted">Von der Suunto über intervals.icu, letzte 5 Tage</p>' + ICU_CACHE.map((a, i) =>
        '<button class="libitem" data-act="icupick" data-k="' + esc(key) + '" data-i="' + i + '"><span><b>' + esc(a.name || a.type) + '</b><small>' +
        esc(String(a.start_date_local || '').replace('T', ' ').slice(0, 16)) + ' · ' + esc(a.type || '') +
        (a.distance ? ' · ' + num(a.distance / 1000, 2) + ' km' : '') + (a.moving_time ? ' · ' + Math.round(a.moving_time / 60) + ' min' : '') +
        (a.average_heartrate ? ' · Ø ' + Math.round(a.average_heartrate) + ' bpm' : '') + '</small></span></button>').join(''));
    } catch (e) { toast('Fehler: ' + e.message); }
    el.disabled = false; el.innerHTML = ICON.watch + ' Daten von der Uhr holen';
  },
  icupick: el => {
    const a = ICU_CACHE[Number(el.dataset.i)]; if (!a) return;
    const d = getD(el.dataset.k, true); d.run = d.run || {};
    if (a.distance) d.run.dist = String(Math.round(a.distance / 10) / 100);
    if (a.moving_time) { d.run.time = String(Math.round(a.moving_time / 60)); d.run.hours = String(Math.round(a.moving_time / 360) / 10); }
    if (a.average_heartrate) d.run.hr = String(Math.round(a.average_heartrate));
    if (a.total_elevation_gain) d.run.hm = String(Math.round(a.total_elevation_gain));
    d.run.icuId = a.id; save(); closeModal(); refresh(); toast('Übernommen');
  },
  icutest: async el => {
    if (!icuOn()) { toast('Bitte zuerst den API-Key einfügen'); return; }
    el.disabled = true;
    try { const a = await icuFetch(''); toast('Verbunden' + (a && a.name ? ' als ' + a.name : '')); }
    catch (e) { toast('Fehler: ' + e.message); }
    el.disabled = false;
  },
  icuclear: async () => { if (!await uiConfirm('API-Key von diesem Gerät entfernen?', 'Entfernen', true)) return; S.settings.icu.key = ''; save(); refresh(); },
  export: () => exportData(),
  wipe: async () => {
    if (!await uiConfirm('Wirklich ALLE Daten löschen' + (inArtifact() ? ' (auch in Claude, auf allen Geräten)' : '') + '? Das kann nicht rückgängig gemacht werden.', 'Alles löschen', true)) return;
    try { localStorage.removeItem(LS_KEY); } catch (e) { /* */ }
    S = defaults(); save(); location.hash = '#heute'; render(); toast('Alle Daten gelöscht');
  },
  close: () => { closeModal(); if (PICK.n) { PICK.n = 0; refresh(); } },
  lbday: el => openLbDay(el.dataset.d),
  lbopen: el => { closeModal(); location.hash = link('log', el.dataset.ts); },
  lbmonth: el => {
    const d = Number(el.dataset.d), n = new Date();
    if (!d) LB.m = n.getFullYear() + '-' + pad2(n.getMonth() + 1);
    else { const [y, m] = LB.m.split('-').map(Number), x = new Date(y, m - 1 + d, 1); LB.m = x.getFullYear() + '-' + pad2(x.getMonth() + 1); }
    refresh();
  },
  exlog: el => openExLog(el.dataset.ex),
  bwadd: () => {
    const i = $('#bwv'), v = toNum(i && i.value); if (!(v > 20 && v < 300)) { toast('Bitte ein Gewicht in kg eintragen'); return; }
    const d = iso(today()); S.bw = (S.bw || []).filter(x => x.date !== d); S.bw.push({ date: d, kg: v }); save(); refresh(); toast('Gewicht gespeichert');
  },
  gkimport: () => {
    if (typeof GYMKY === 'undefined') return;
    const have = new Set(S.hist.map(x => x.date)); let n = 0;
    GYMKY.hist.forEach(x => { if (!have.has(x.date)) { S.hist.push({ date: x.date, dur: x.dur || 0, sets: x.sets, note: x.note || '', src: 'gymky' }); n++; } });
    const bh = new Set(S.bw.map(x => x.date)); GYMKY.bw.forEach(b => { if (!bh.has(b.date)) S.bw.push({ date: b.date, kg: b.kg, src: 'gymky' }); });
    S.bw.sort((a, b) => String(a.date).localeCompare(String(b.date))); S.hist.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    if (!S.body && GYMKY.body) S.body = GYMKY.body;
    save(); refresh(); toast(n + ' Trainingstage importiert');
  },
  gkremove: async () => {
    if (!await uiConfirm('Alle importierten Gymky-Trainingstage und Gewichtswerte entfernen? Eigene Einheiten, eigene Gewichtseinträge und Notizen bleiben.', 'Entfernen', true)) return;
    S.hist = S.hist.filter(x => x.src !== 'gymky'); S.bw = S.bw.filter(x => x.src !== 'gymky'); save(); refresh(); toast('Import entfernt');
  },
  update: () => { if (window.__swWaiting) window.__swWaiting.postMessage('skip'); }
};

async function finishSession(key) {
  const ses = sessionByKey(key); if (!ses) return;
  const d = getD(key) || { b: {}, run: {} };
  if (S.sessions.some(x => x.key === key) && !await uiConfirm('Diese Einheit ist schon gespeichert. Nochmal als neuen Eintrag speichern?', 'Speichern')) return;
  const rec = { key, week: ses.week, slot: ses.slot, kind: ses.kind, title: ses.title, date: iso(today()), ts: Date.now(), phase: phaseOf(ses.week), rpe: d.rpe, note: d.note || '',
    dur: ses.kind === 'gym' ? (ses.tpl.min || 60) : Math.round(runTotal(ses.tpl.steps ? ses.tpl : { steps: [] })) || undefined };
  if (ses.extra) rec.extra = true;
  if (ses.mine) {
    rec.mine = true; rec.tid = ses.tid; rec.origKey = key; rec.dur = mineDur(d, ses);
    if (d.date) { rec.date = d.date; rec.week = weekOf(parseISO(d.date)); }
    const p = d.as && mineOpenPlan(rec.date).find(x => x.key === d.as); if (p) { rec.key = p.key; rec.slot = p.slot; }
  }
  let drop = null; // Eintrag, der in diesem aufgeht (nachgetragene Übungen oder Aufzeichnung der Uhr)
  if (ses.kind === 'gym') {
    rec.items = []; rec.blocks = [];
    ses.tpl.blocks.forEach((b, bi) => {
      if (b.t === 'strength') b.items.forEach((it, ii) => { const st = (d.b[bi + '.' + ii] || {}).sets || []; const sw = itemFor(key, bi, ii, it); rec.items.push({ ps: perSide(sw.ex) || undefined, ex: sw.ex, r: it.r, s: it.s, sets: st.filter(Boolean), swapFrom: sw.orig }); });
      if (b.t === 'metcon' || b.t === 'cardio') { const m = d.b[bi + '.m'] || {}; rec.blocks.push({ name: b.name, result: m.result || '', done: !!m.done }); }
    });
    const anyRoutine = Object.keys(d.b || {}).some(k => k.endsWith('.r') && Object.values(d.b[k]).some(Boolean));
    if (!rec.items.some(i => i.sets.some(z => z.done)) && !rec.blocks.some(b => b.done) && !anyRoutine && !await uiConfirm('Noch nichts abgehakt. Trotzdem als erledigt speichern?', 'Speichern')) return;
  } else {
    const r = Object.assign({}, d.run || {});
    ['dist', 'time', 'hr', 'testm', 'hours', 'hm'].forEach(k => { if (r[k] != null) r[k] = toNum(r[k]); });
    rec.run = r;
    if (ses.tpl.test && r.testm && r.testm > 1000) {
      const c = cooperVO2(r.testm), vd = vdotFrom(r.testm, 12);
      S.vo2.push({ date: rec.date, value: Math.round(c * 10) / 10, src: 'Cooper-Test', dist: r.testm });
      S.settings.vdot = Math.round(vd * 10) / 10;
    }
  }
  if (ses.kind === 'gym') drop = absorb(rec, d);
  if (drop) S.sessions = S.sessions.filter(x => x !== drop);
  S.sessions.push(rec); S.sessions.sort((a, b) => a.ts - b.ts); delete S.drafts[key]; save();
  toast('Gespeichert. Stark!'); location.hash = '#heute';
}

async function exportData() {
  const data = JSON.parse(JSON.stringify(S));
  if (data.settings && data.settings.icu) data.settings.icu.key = ''; // API-Key nie exportieren
  return saveJson(JSON.stringify(data, null, 1), 'gipfelform-backup-' + iso(today()) + '.json');
}
async function saveJson(json, name) {
  if (inArtifact()) {
    if (DOWNLOADS) {
      try { await DOWNLOADS.save({ filename: name, data: json }); toast('Datei gespeichert'); return; }
      catch (e) { if (e && e.code === 'declined') return; }
    }
    try { await navigator.clipboard.writeText(json); toast('Als Text in die Zwischenablage kopiert'); } catch (e) { toast('Export hier nicht möglich'); }
    return;
  }
  const blob = new Blob([json], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: 'Gipfelform Backup' }).catch(() => downloadBlob(blob, name));
  } else downloadBlob(blob, name);
}
function downloadBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function importData(file) {
  const r = new FileReader();
  r.onload = async () => {
    try {
      const o = JSON.parse(r.result); if (!o || !o.settings || !Array.isArray(o.sessions)) throw new Error('Format');
      if (!await uiConfirm('Backup laden? Die aktuellen Daten werden ersetzt (' + o.sessions.length + ' Einheiten im Backup).', 'Laden', true)) return;
      const key = S.settings.icu && S.settings.icu.key;
      S = deepMerge(defaults(), o); normSessions(S.sessions);
      if (key && !S.settings.icu.key) S.settings.icu.key = key; // eigenen Key behalten
      save(); applyTheme(); render(); toast('Backup geladen');
    } catch (e) { toast('Datei ist kein gültiges Backup'); }
  };
  r.readAsText(file);
}
let themeSet = false; // im Artefakt setzt der Betrachter data-theme selbst: nur eigenes Attribut wieder entfernen
function applyTheme() {
  const t = S.settings.theme;
  if (t === 'auto') { if (themeSet) { document.documentElement.removeAttribute('data-theme'); themeSet = false; } }
  else { document.documentElement.setAttribute('data-theme', t); themeSet = true; }
}

/* ================= Event-Delegation ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACT[el.dataset.act] || SKI_ACT[el.dataset.act] || MINE_ACT[el.dataset.act]; if (!fn) return;
  e.preventDefault(); fn(el, e);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'libq') { LIB.q = el.value; renderLibList(); }
  if (el.id === 'coachIn') COACH.draft = el.value;
  if (el.id === 'pickq') { PICK.q = el.value; renderPick(); }
  if (el.id === 'altq') { ALTCTX.q = el.value; renderAlt(); }
  if (el.id === 'lbq') { LB.q = el.value; const t = $('#lbexl'); if (t) t.innerHTML = exIdxHTML(LB.q); }
  if (el.dataset.nf && NEW) NEW[el.dataset.nf] = el.value;
  if (el.dataset.run === 'testm') { const t = $('#testres'); if (t) t.innerHTML = testResHTML(el.value); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (mineChange(el)) return;
  if (el.dataset.set) {
    const [bi, ii, si] = el.dataset.set.split('.').map(Number);
    const b = getB(el.dataset.k, bi + '.' + ii, true); b.sets = b.sets || []; const v = b.sets[si] = b.sets[si] || {};
    v[el.dataset.f] = toNum(el.value); save(); return;
  }
  if (el.dataset.run) { const d = getD(el.dataset.k, true); d.run = d.run || {}; d.run[el.dataset.run] = el.value.trim(); save(); return; }
  if (el.dataset.dn) { const d = getD(el.dataset.k, true); d[el.dataset.dn] = el.value; save(); return; }
  if (el.dataset.mres) { const b = getB(el.dataset.k, el.dataset.mres + '.m', true); b.result = el.value; save(); return; }
  if (el.dataset.tf) {
    const [t, f] = el.dataset.tf.split('.');
    S.tf[t][f] = f === 'stations' ? el.value : (el.dataset.time === '1' ? parseTime(el.value) : (Number(el.value) || 0));
    save(); if (f !== 'stations') refresh(); else updateTimerTotal(); return;
  }
  if (el.dataset.lbn) { const t = el.value.trim(), d = el.dataset.lbn; if (t) S.lognotes[d] = t; else delete S.lognotes[d]; save(); if (curRoute === 'logbuch') refresh(); return; }
  if (el.dataset.lbw) {
    const d = el.dataset.lbw, v = toNum(el.value); S.bw = (S.bw || []).filter(x => x.date !== d);
    if (v > 20 && v < 300) S.bw.push({ date: d, kg: v });
    S.bw.sort((a, b) => String(a.date).localeCompare(String(b.date))); save(); toast('Gespeichert'); if (curRoute === 'logbuch') refresh(); return;
  }
  if (el.dataset.bindcyc) { cyc()[el.dataset.bindcyc] = el.checked; save(); return; }
  if (el.dataset.cyc) { const c = cyc(), v = toNum(el.value); if (v) { c[el.dataset.cyc] = Math.round(v); save(); refresh(); } return; }
  if (el.dataset.bind) {
    const k = el.dataset.bind; let v = el.value.trim();
    if (k !== 'startDate') v = toNum(v);
    if (k === 'startDate' && !v) return;
    S.settings[k] = v; save(); refresh(); return;
  }
  if (el.dataset.bindc) { S.settings[el.dataset.bindc] = el.checked; save(); return; }
  if (el.dataset.icukey) { S.settings.icu.key = el.value.trim(); save(); refresh(); return; }
  if (el.dataset.bindt) { S.settings[el.dataset.bindt] = el.value; save(); toast('Gespeichert'); return; }
  if (el.dataset.day) { const v = el.value; S.settings.days[el.dataset.day] = v === 'flex' ? 'flex' : Number(v); save(); refresh(); return; }
  if (el.dataset.zone) { const [i, j] = el.dataset.zone.split('.').map(Number); S.settings.zones = S.settings.zones || autoZones(); S.settings.zones[i][j] = toNum(el.value) || 0; save(); return; }
  if (el.id === 'histEx') { histEx = el.value; refresh(); return; }
  if (el.id === 'skiImport' && el.files.length) { skiImport(Array.from(el.files)); el.value = ''; return; }
  if (el.id === 'mineFile' && el.files[0]) { importMine(el.files[0]); el.value = ''; return; }
  if (el.id === 'importFile' && el.files[0]) { importData(el.files[0]); el.value = ''; }
});
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') { closeModal(); if (PICK.n) { PICK.n = 0; refresh(); } } });
// Bild nicht ladbar (offline oder entfernt) → Symbol statt Foto
document.addEventListener('error', e => {
  const t = e.target; if (!t || t.tagName !== 'IMG') return;
  if (t.classList.contains('thumb')) { const s = document.createElement('span'); s.className = 'thumb ph'; s.innerHTML = ICON.gym; t.replaceWith(s); }
  else if (t.closest('.exanim')) { const box = t.closest('.exanim'); box.classList.add('ph'); box.innerHTML = ICON.gym + '<p>Bild gerade nicht verfügbar. Das Video zeigt die Ausführung.</p>'; }
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

/* ================= Start ================= */
applyTheme();
LOADING = inArtifact();
if (inArtifact()) {
  document.documentElement.classList.add('artifact');
  // persönliches Coach-Profil: nur im privaten Artefakt vorhanden
  const ps = document.createElement('script'); ps.src = 'profil.js'; ps.onerror = () => {}; document.head.appendChild(ps);
}
else { try { if (!localStorage.getItem(LS_KEY)) save(); } catch (e) { /* */ } }
render();
initCloud();
// GitHub-Version: beim Öffnen Aktivitäten von der Uhr holen (über intervals.icu)
if (!inArtifact() && icuOn() && navigator.onLine !== false) {
  setTimeout(async () => {
    try { const r = await icuSync(); if (r.added || r.linked) { toast('Von der Uhr: ' + r.added + ' neu, ' + r.linked + ' ergänzt'); rerenderSafe(); } }
    catch (e) { /* offline oder Key ungültig: still */ }
  }, 800);
}
if (!inArtifact() && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const show = w => { window.__swWaiting = w; $('#update').hidden = false; };
    if (reg.waiting && navigator.serviceWorker.controller) show(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing; if (!nw) return;
      nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) show(nw); });
    });
  }).catch(() => { /* offline-Modus nicht verfügbar */ });
  let reloaded = false; const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
}
