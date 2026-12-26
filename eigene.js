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
const DEF_ITEM = { sled_push: [4, '25 m', 90], sled_pull: [4, '25 m', 90], sled_drag: [4, '25 m', 90], ninja_parkour: [1, '20 min', 0], monkey_bars: [3, '1 Bahn', 90], rope_climb: [3, '1', 90], wall_climb: [3, '3', 90],
  burpee_broad_jump: [3, '20 m', 90], sandbag_lunge: [3, '20 m', 90], farmers_walk: [3, '40 m', 75], battle_ropes: [4, '30 s', 45] };
function defItem(k) {
  const e = EX[k] || {}, last = lastPerf(k), base = { ex: k, s: 3, r: '10-12', kg: null, rest: 75 };
  if (e.c === 'cardio') Object.assign(base, { s: 1, r: '10 min', rest: 0 });
  else if (e.c === 'mobility') Object.assign(base, { s: 1, r: '60 s', rest: 0 });
  else if (e.c === 'core') Object.assign(base, { r: /plank|hold/.test(k) ? '30 s' : '12', rest: 45 });
  if (DEF_ITEM[k]) [base.s, base.r, base.rest] = DEF_ITEM[k];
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
  const io = transferHTML();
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

/* ---------- Einträge übertragen zwischen Claude-Version und Handy-App (v1.9): ergänzt nur, löscht nie ----------
   Übertragen werden Einheiten, eigene Trainings, Gewicht, VO2max, Tagesnotizen, Schienbein-Ampel und Routinen.
   Nicht übertragen: Einstellungen, API-Key, Coach-Verlauf, begonnene Einheiten. */
function transferHTML() {
  return '<section class="card"><h3>Einträge übertragen</h3><p class="small muted">Zwischen Claude-Version und Handy-App. Es kommt nur dazu, was noch fehlt. Dopplungen, auch mit der Uhr, werden erkannt.</p>' +
    '<div class="row"><button class="btn" data-act="mexport">Exportieren</button><label class="btn">Importieren<input type="file" accept="application/json,.json" id="mineFile" hidden></label></div></section>';
}
function exportMine() {
  return saveJson(JSON.stringify({ typ: 'gipfelform-eintraege', v: 2, mine: S.mine, myEx: S.myEx, sessions: S.sessions, bw: S.bw, vo2: S.vo2, lognotes: S.lognotes, shin: S.shin, daily: S.daily }, null, 1), 'gipfelform-eintraege-' + iso(today()) + '.json');
}
const T_DATE = /^\d{4}-\d{2}-\d{2}$/;
const tTxt = (v, n) => String(v ?? '').slice(0, n), tNum = v => Number.isFinite(v) && v >= 0 ? v : null, tInt = (v, a, b, d) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d;
const tEx = i => i && Object.prototype.hasOwnProperty.call(EX, i.ex);
function cleanSession(r) { // nur bekannte Felder übernehmen
  if (!r || !Number.isSafeInteger(r.ts) || r.ts <= 0 || !T_DATE.test(r.date) || !/^(extra|gym|run|outdoor)$/.test(r.kind) || !/^[\w-]{1,60}$/.test(r.key)) return null;
  const o = { key: r.key, kind: r.kind, title: tTxt(r.title, 120), date: r.date, ts: r.ts, week: weekOf(parseISO(r.date)), rpe: tNum(r.rpe), note: tTxt(r.note, 2000) };
  ['dur', 'dist', 'hm', 'hr', 'phase'].forEach(f => { if (tNum(r[f]) != null) o[f] = r[f]; else if (r[f] === null) o[f] = null; });
  if (/^\w{1,20}$/.test(r.slot || '')) o.slot = r.slot;
  if (/^[\w-]{1,60}$/.test(r.origKey || '')) o.origKey = r.origKey;
  if (/^[\w-]{1,20}$/.test(r.src || '')) o.src = r.src;
  if (r.icuId != null && /^[\w-]{1,40}$/.test(String(r.icuId))) o.icuId = r.icuId;
  if (r.kind === 'extra') o.sport = Object.prototype.hasOwnProperty.call(SPORTS, r.sport) ? r.sport : 'sonst';
  if (r.extra) o.extra = true;
  if (r.mine) { o.mine = true; o.tid = String(Number(r.tid) || 0); }
  if (r.run && typeof r.run === 'object') { o.run = {}; ['dist', 'time', 'hr', 'hm', 'hours', 'testm', 'pain'].forEach(f => { if (tNum(r.run[f]) != null) o.run[f] = r.run[f]; }); if (r.run.art) o.run.art = tTxt(r.run.art, 40); }
  if (Array.isArray(r.items)) o.items = r.items.filter(tEx).map(i => {
    const n = { ex: i.ex, r: tTxt(i.r, 60), s: tInt(i.s, 1, 20, 3), sets: (Array.isArray(i.sets) ? i.sets : []).slice(0, 30).filter(Boolean).map(z => { const q = { done: !!z.done }; ['kg', 'reps', 'kgGes'].forEach(f => { if (tNum(z[f]) != null) q[f] = z[f]; }); return q; }) };
    if (i.ps) n.ps = true; if (i.swapFrom && tEx({ ex: i.swapFrom })) n.swapFrom = i.swapFrom; return n;
  });
  if (Array.isArray(r.blocks)) o.blocks = r.blocks.slice(0, 20).filter(Boolean).map(b => ({ name: tTxt(b.name, 120), result: tTxt(b.result, 200), done: !!b.done }));
  return o;
}
const recGroup = r => r.kind === 'run' || /^(lauf|trail)$/.test(r.sport || '') ? 'lauf' : r.kind === 'gym' || /^(kraft|zirkel)$/.test(r.sport || '') ? 'kraft' : r.kind === 'outdoor' || r.sport === 'wandern' ? 'berg' : r.sport;
const isFree = r => /^(x-|m-)/.test(r.key), watchOnly = r => r.icuId != null && r.src === 'uhr';
function mergeAll(o) { // Rückgabe: Anzahl neuer Einträge
  const n = { t: 0, u: 0, w: 0, same: 0 };
  Object.entries(o.myEx || {}).forEach(([k, e]) => { if (/^my_\d+$/.test(k) && e && e.n && !(S.myEx || {})[k]) { S.myEx = S.myEx || {}; S.myEx[k] = { n: tTxt(e.n, 60), c: CATS[e.c] ? e.c : 'kraft', kg: !!e.kg }; } });
  regMyEx();
  (Array.isArray(o.mine) ? o.mine : []).forEach(x => {
    const id = Number(x && x.id); if (!Number.isSafeInteger(id) || id <= 0) return; if (mineById(id)) { n.same++; return; }
    const items = (Array.isArray(x.items) ? x.items : []).filter(tEx).map(i => { const r = { ex: i.ex, s: tInt(i.s, 1, 12, 3), r: tTxt(i.r, 40) || '10', kg: tNum(i.kg), rest: tInt(i.rest, 0, 600, 60) }; if (i.note) r.note = tTxt(i.note, 200); return r; });
    if (items.length) { S.mine.push({ id, name: tTxt(x.name, 80) || 'Eigenes Training', items }); n.t++; }
  });
  const old = S.sessions.slice(), used = new Set(); // nur gegen den alten Bestand prüfen, jeden Eintrag höchstens einmal
  normSessions((Array.isArray(o.sessions) ? o.sessions : []).map(cleanSession).filter(Boolean)).forEach(r => {
    const bare = (r.items || []).length ? old.find(x => x.ts === r.ts && !(x.items || []).length && recGroup(x) === 'kraft') : null;
    if (bare) { ['icuId', 'hr', 'dur', 'rpe'].forEach(f => { if (r[f] == null && bare[f] != null) r[f] = bare[f]; }); S.sessions = S.sessions.filter(y => y !== bare); S.sessions.push(r); used.add(bare); n.w++; return; }
    if (old.some(x => x.ts === r.ts || (r.icuId != null && String(x.icuId) === String(r.icuId)) || (!isFree(r) && x.key === r.key))) { n.same++; return; }
    const m = recMin(r), day = old.filter(x => !used.has(x) && x.date === r.date && recGroup(x) === recGroup(r)), near = (x, f) => { const y = recMin(x); return !m || !y || (y / m <= f && m / y <= f); };
    // Zweimal von Hand eingetragen
    const twin = !watchOnly(r) && day.find(x => !watchOnly(x) && x.kind === r.kind && isFree(x) && isFree(r) && Math.abs(recMin(x) - m) <= 5);
    if (twin) { used.add(twin); n.same++; return; }
    const fill = (a, b) => { a.icuId = b.icuId; ['dur', 'dist', 'hm', 'hr'].forEach(f => { if (a.kind === 'extra' || f === 'dur' || f === 'hr') { if (a[f] == null && b[f] != null) a[f] = b[f]; } }); if (a.run && a.kind === 'run') [['dist', 'dist'], ['time', 'dur'], ['hr', 'hr'], ['hm', 'hm']].forEach(([x, y]) => { if (a.run[x] == null && b[y] != null) a.run[x] = b[y]; }); };
    // Eintrag von der Uhr und Eintrag von Hand gehören zusammen: der ausführlichere bleibt, die Uhrdaten kommen dazu
    if (watchOnly(r)) { const x = day.find(y => y.icuId == null && near(y, 2)); if (x) { used.add(x); fill(x, r); n.w++; return; } }
    else if (r.icuId == null) { const x = day.find(y => watchOnly(y) && near(y, 2)); if (x) { used.add(x); fill(r, x); if (!isFree(x) && isFree(r)) { r.origKey = r.origKey || r.key; r.key = x.key; r.slot = x.slot; } S.sessions = S.sessions.filter(y => y !== x); S.sessions.push(r); n.w++; return; } }
    S.sessions.push(r); n.u++;
  });
  S.sessions.sort((a, b) => a.ts - b.ts);
  const have = new Set(S.bw.map(x => x.date)); (Array.isArray(o.bw) ? o.bw : []).forEach(b => { if (b && T_DATE.test(b.date) && b.kg > 20 && b.kg < 300 && !have.has(b.date)) { have.add(b.date); const q = { date: b.date, kg: b.kg }; if (b.src === 'gymky') q.src = 'gymky'; S.bw.push(q); n.u++; } });
  S.bw.sort((a, b) => a.date.localeCompare(b.date));
  (Array.isArray(o.vo2) ? o.vo2 : []).forEach(v => { if (v && T_DATE.test(v.date) && v.value >= 20 && v.value <= 90 && !S.vo2.some(x => x.date === v.date && x.value === v.value)) { const q = { date: v.date, value: v.value, src: tTxt(v.src, 30) }; if (tNum(v.dist)) q.dist = v.dist; S.vo2.push(q); n.u++; } });
  Object.entries(o.lognotes || {}).forEach(([d, t]) => { if (T_DATE.test(d) && typeof t === 'string' && !(d in S.lognotes)) { S.lognotes[d] = tTxt(t, 2000); n.u++; } });
  Object.entries(o.shin || {}).forEach(([d, v]) => { if (T_DATE.test(d) && tNum(v) != null && !(d in S.shin)) { S.shin[d] = v; n.u++; } });
  Object.entries(o.daily || {}).forEach(([d, v]) => { if (T_DATE.test(d) && v && !(d in S.daily)) { S.daily[d] = /^\w{1,30}$/.test(v) ? v : true; n.u++; } });
  return n;
}
function importMine(file) {
  const r = new FileReader();
  r.onload = () => {
    let o; try { o = JSON.parse(r.result); if (!o || (!Array.isArray(o.mine) && !Array.isArray(o.sessions))) throw new Error('Format'); } catch (e) { toast('Datei enthält keine Einträge'); return; }
    const n = mergeAll(o), p = []; if (n.t || n.u || n.w) save(); refresh();
    if (n.t) p.push(n.t + (n.t === 1 ? ' Training' : ' Trainings')); if (n.u) p.push(n.u + (n.u === 1 ? ' Eintrag' : ' Einträge'));
    toast(p.length || n.w ? (p.length ? p.join(' und ') + ' neu' : '') + (n.w ? (p.length ? ', ' : '') + n.w + ' zusammengeführt' : '') : 'Alles schon vorhanden');
  };
  r.readAsText(file);
}

/* ---------- Übungen nachtragen: Die Uhr liefert nur „Krafttraining“ mit Dauer und Puls (v2.0) ---------- */
function newEx(name, cat, kg) {
  let id = Date.now(); while (EX['my_' + id]) id++;
  const k = 'my_' + id, c = CATS[cat] ? cat : 'kraft'; S.myEx = S.myEx || {};
  S.myEx[k] = { n: String(name).trim().slice(0, 60), c, kg: kg ?? (c === 'kraft' || c === 'athletik') }; regMyEx(); return k;
}
function findEx(q) {
  const w = String(q || '').toLowerCase().trim().split(/\s+/).filter(Boolean); if (!w.length) return [];
  return Object.keys(EX).filter(k => w.every(x => (EX[k].n + ' ' + EX[k].m + ' ' + EX[k].yt).toLowerCase().includes(x))).sort((a, b) => EX[a].n.length - EX[b].n.length);
}
const canDetail = r => recGroup(r) === 'kraft' && r.kind === 'extra' && !(r.items || []).length;
function watchTodoHTML() { // Aufzeichnungen der Uhr aus den letzten Tagen, denen die Übungen fehlen
  const from = iso(addDays(today(), -4)), l = S.sessions.filter(r => watchOnly(r) && canDetail(r) && !r.noEx && isFree(r) && r.date >= from);
  return l.map(r => '<section class="card"><h3>' + ICON.watch + ' ' + esc(r.title) + ' von der Uhr</h3><p class="small muted">' + fmtDate(parseISO(r.date), { weekday: 'long', day: 'numeric', month: 'long' }) + summaryLine(r) + '</p><p class="small">Welche Übungen waren es? Dauer und Puls bleiben erhalten.</p>' +
    '<div class="row"><button class="btn primary" data-act="mdetail" data-ts="' + r.ts + '">Übungen eintragen</button><button class="btn" data-act="mnoex" data-ts="' + r.ts + '">Nicht nötig</button></div></section>').join('');
}
function startDetail(r, t) { // Entwurf aus vorhandenem Eintrag, optional mit den Übungen eines gespeicherten Trainings
  const key = 'm-' + (t ? t.id : Number(r.tid) || 0) + '-x' + Date.now(), d = getD(key, true), items = t ? clone(t.items) : [];
  if (!t) (r.items || []).forEach((i, n) => { items.push({ ex: i.ex, s: Math.max(i.s || 1, (i.sets || []).length), r: i.r || '10', kg: null, rest: 75 }); d.b['0.' + n] = { sets: clone(i.sets || []) }; });
  d.tpl = mineTpl({ name: t ? t.name : r.mine ? r.title : 'Krafttraining', items });
  Object.assign(d, { base: r.ts, date: r.date, dur: r.dur || null, rpe: r.rpe || null, note: r.src === 'uhr' ? '' : r.note || '' });
  save(); closeModal(); location.hash = link('s', key);
}
function absorb(rec, d) { // gibt den Eintrag zurück, der durch rec ersetzt wird
  let x = d && d.base ? S.sessions.find(y => y.ts === d.base) : null;
  if (x) { rec.ts = x.ts; if (!isFree(x) && isFree(rec)) { rec.key = x.key; rec.slot = x.slot; } }
  else {
    const near = y => { const a = recMin(y), b = recMin(rec); return !a || !b || (a / b <= 3 && b / a <= 3); };
    x = S.sessions.filter(y => watchOnly(y) && canDetail(y) && isFree(y) && y.date === rec.date && near(y)).pop();
    if (x && x.dur) rec.dur = x.dur; // gemessene Dauer ist genauer
  }
  if (!x) return null;
  ['icuId', 'hr'].forEach(f => { if (x[f] != null) rec[f] = x[f]; });
  if (!rec.note && x.note && x.src !== 'uhr') rec.note = x.note;
  return x;
}
function mineAdjustHTML(ses, d) {
  const its = ses.tpl.blocks[0].items, base = d && d.base; if (!its.length) return '<p class="card muted">Noch keine Übungen. Füg unten hinzu, was du gemacht hast.</p>';
  return (base ? '<button class="btn block addbtn" data-act="malldone" data-k="' + ses.key + '">' + ICON.check + ' Alle Sätze abhaken</button>' : '') +
    '<details class="card" data-id="mt"><summary>Sätze und Wiederholungen ändern</summary>' + its.map((it, i) => '<div class="mhead"><span class="link">' + esc((EX[itemFor(ses.key, 0, i, it).ex] || { n: it.ex }).n) + '</span>' +
      '<label class="fld"><input class="in" type="text" inputmode="numeric" data-mt="' + i + '" data-f="s" data-k="' + ses.key + '" value="' + it.s + '" aria-label="Sätze"><span>×</span></label><label class="fld"><input class="in" type="text" data-mt="' + i + '" data-f="r" data-k="' + ses.key + '" value="' + esc(it.r) + '" aria-label="Wiederholungen oder Zeit"></label>' +
      '<button class="swapbtn" data-act="mtdel" data-i="' + i + '" data-k="' + ses.key + '" aria-label="Übung entfernen">✕</button></div>').join('') + '</details>';
}
/* Coach: strukturierte Übungen */
function cleanUeb(i) {
  if (!Array.isArray(i.uebungen) || !/^(kraft|zirkel|sonst)$/.test(i.sportart)) return undefined;
  const l = i.uebungen.slice(0, 25).filter(u => u && (u.name || tEx(u))).map(u => {
    const q = String(u.name || '').trim().toLowerCase(), k = tEx(u) ? u.ex : Object.keys(EX).find(x => EX[x].n.toLowerCase() === q);
    const o = { ex: k || null, name: k ? EX[k].n : tTxt(u.name, 60).trim(), s: tInt(Number(u.saetze), 1, 12, 1), r: tTxt(u.wdh, 40).trim() || '10' }; if (Number(u.kg) > 0) o.kg = Math.min(500, Number(u.kg)); return o;
  }).filter(o => o.name);
  return l.length ? l : undefined;
}
const uebTarget = p => S.sessions.filter(r => r.date === p.datum && recGroup(r) === 'kraft' && (r.kind === 'extra' || r.mine)).pop() || null;
function applyUeb(p) {
  const items = p.ueb.map(u => {
    const ex = u.ex && EX[u.ex] ? u.ex : Object.keys(EX).find(x => EX[x].n.toLowerCase() === u.name.toLowerCase()) || newEx(u.name, 'athletik', u.kg > 0), rr = parseReps(u.r), it = { ex, r: u.r, s: u.s, sets: [] };
    for (let n = 0; n < u.s; n++) { const z = { done: true }; if (u.kg) z.kg = u.kg; if (rr.num) z.reps = rr.max; it.sets.push(z); }
    if (perSide(ex)) it.ps = true; return it;
  });
  const x = uebTarget(p);
  if (x) { // vorhandenen Eintrag ergänzen, Dauer und Puls bleiben
    x.items = (x.items || []).concat(items); if (!x.rpe && p.rpe) x.rpe = p.rpe; if (!x.dur) x.dur = p.minuten;
    if (p.notiz && !String(x.note || '').includes(p.notiz)) x.note = x.note && x.src !== 'uhr' ? x.note + ' · ' + p.notiz : p.notiz;
    if (x.kind === 'extra') toMine(x);
    return;
  }
  const ts = Date.now() + Math.floor(Math.random() * 1000);
  const r = { ts, key: 'x-' + ts, kind: 'extra', sport: p.sport, title: '', date: p.datum, week: weekOf(parseISO(p.datum)), dur: p.minuten, hr: null, rpe: p.rpe ?? null, note: p.notiz || '', src: 'coach', items };
  toMine(r); S.sessions.push(r); S.sessions.sort((a, b) => a.ts - b.ts);
}
function toMine(x) { // freie Aktivität -> eigenes Training mit Übungen
  const free = isFree(x), key = 'm-0-x' + x.ts;
  x.title = x.sport === 'zirkel' ? SPORTS.zirkel.n : 'Krafttraining'; x.kind = 'gym'; x.mine = true; x.extra = true; x.tid = '0'; x.blocks = []; x.origKey = key; if (free) { x.key = key; x.slot = 'mine'; }
  delete x.sport; delete x.src; delete x.noEx;
}

const MINE_ACT = {
  mdetail: el => {
    const r = S.sessions.find(x => String(x.ts) === el.dataset.ts); if (!r) return;
    const open = Object.keys(S.drafts).find(k => S.drafts[k].base === r.ts); if (open) { location.hash = link('s', open); return; }
    if ((r.items || []).length || !S.mine.length) { startDetail(r); return; }
    modal('<h2>Was hast du gemacht?</h2><p class="small muted">Nimm ein gespeichertes Training als Grundlage oder stell die Übungen selbst zusammen.</p><button class="btn primary block" data-act="mdet" data-ts="' + r.ts + '">Übungen selbst zusammenstellen</button>' +
      [...S.mine].sort((a, b) => b.id - a.id).map(t => '<button class="libitem" data-act="mdet" data-ts="' + r.ts + '" data-id="' + t.id + '"><span class="thumb ph">' + ICON.gym + '</span><span><b>' + esc(t.name) + '</b><small>' + (t.items || []).length + ' Übungen</small></span></button>').join(''));
  },
  mdet: el => { const r = S.sessions.find(x => String(x.ts) === el.dataset.ts); if (r) startDetail(r, el.dataset.id ? mineById(el.dataset.id) : null); },
  mnoex: el => { const r = S.sessions.find(x => String(x.ts) === el.dataset.ts); if (r) { r.noEx = true; save(); refresh(); } },
  malldone: el => {
    const key = el.dataset.k;
    document.querySelectorAll('#main .setrow:not(.done)').forEach(row => {
      const c = row.querySelector('.chk'); if (!c || c.dataset.k !== key) return;
      const [bi, ii, si] = c.dataset.set.split('.').map(Number), b = getB(key, bi + '.' + ii, true); b.sets = b.sets || []; const v = b.sets[si] = b.sets[si] || {};
      ['kg', 'reps'].forEach(f => { const i = row.querySelector('[data-f="' + f + '"]'); if (i && v[f] == null) { const p = toNum(i.value || i.placeholder); if (p != null) v[f] = p; else if (f === 'kg' && si > 0 && b.sets[si - 1] && b.sets[si - 1].kg != null) v.kg = b.sets[si - 1].kg; } }); v.done = true;
    });
    save(); refresh();
  },
  mtdel: el => {
    const k = el.dataset.k, i = Number(el.dataset.i), d = getD(k, true), its = d.tpl && d.tpl.blocks[0].items; if (!its) return; its.splice(i, 1);
    const shift = o => { const n = {}; Object.entries(o || {}).forEach(([p, v]) => { const [a, b] = p.split('.'); if (b === String(i)) return; n[a + '.' + (Number(b) > i ? Number(b) - 1 : b)] = v; }); return n; };
    d.b = shift(d.b); if (S.overrides[k] && S.overrides[k].swap) S.overrides[k].swap = shift(S.overrides[k].swap);
    save(); refresh();
  },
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
    addPicked(newEx(n, PICK.c || 'kraft'));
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
  if (el.dataset.mt) {
    const d = getD(el.dataset.k, true), it = d.tpl && d.tpl.blocks[0].items[Number(el.dataset.mt)]; if (!it) return true;
    if (el.dataset.f === 's') it.s = Math.max(1, Math.min(12, Math.round(toNum(el.value) || 1))); else it.r = el.value.trim().slice(0, 40) || '10';
    save(); refresh(); return true;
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
