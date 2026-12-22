/* Gipfelform – Skiurlaub (alpin): Reise im Plan berücksichtigen, Skifit, Import von Skitagen aus GPX/TCX/CSV */
'use strict';

const SKI_FIT = [
  { ex: 'goblet_squat', d: '3 × 12, 3 s runter (tief, aufrecht)' },
  { ex: 'bulgarian_split_squat', d: '3 × 8 je Seite' },
  { ex: 'box_step_down', d: '3 × 8 je Bein, 4 s absenken (wie die Abfahrt: bremsende Beinarbeit)' },
  { ex: 'reverse_lunge', d: '2 × 10 je Seite' },
  { ex: 'deep_squat_hold', d: '3 × 45 s (Skihocke)' },
  { ex: 'single_leg_balance', d: '2 × 30 s je Bein, Augen zu (Gleichgewicht)' },
  { ex: 'lateral_band_walk', d: '2 × 10 Schritte je Richtung' },
  { ex: 'copenhagen_plank', d: '2 × 20 s je Seite' },
  { ex: 'side_plank', d: '2 × 30 s je Seite' },
  { ex: 'plank', d: '2 × 45 s' }
];

function skiTrips() { if (!Array.isArray(S.settings.skiTrips)) S.settings.skiTrips = []; return S.settings.skiTrips; }
function skiDd(a, b) { return Math.round((parseISO(b) - parseISO(a)) / DAY_MS); }
function skiNextTrip() {
  const td = iso(today());
  return skiTrips().filter(t => t.to >= td).sort((a, b) => a.from.localeCompare(b.from))[0] || null;
}

/* Plan: Einheiten im Reisezeitraum entfallen, davor/danach gibt es Hinweise */
function skiApply(s, w) {
  const trips = skiTrips(); if (!trips.length || s.done) return;
  for (const t of trips) {
    if (s.date) {
      if (s.date >= t.from && s.date <= t.to) { s.skipped = true; s.ski = 'urlaub'; s.skiNote = 'Skiurlaub'; return; }
      const before = skiDd(s.date, t.from);
      if (before >= 1 && before <= 2) s.skiNote = 'Skiurlaub in ' + before + (before === 1 ? ' Tag' : ' Tagen') + ': locker bleiben, Beine schonen';
      if (skiDd(t.to, s.date) === 1) s.skiNote = 'Nach dem Skiurlaub: locker wieder einsteigen';
    } else {
      const a = iso(weekStart(w)), b = iso(addDays(weekStart(w), 6));
      if (a >= t.from && b <= t.to) { s.skipped = true; s.ski = 'urlaub'; s.skiNote = 'Skiurlaub'; return; }
    }
  }
}
function skiWeekNote(w) {
  const a = iso(weekStart(w)), b = iso(addDays(weekStart(w), 6));
  const t = skiTrips().find(x => x.from <= b && x.to >= a);
  if (!t) return '';
  return '<p class="note info small"><b>Skiurlaub ' + fmtDate(parseISO(t.from)) + ' – ' + fmtDate(parseISO(t.to)) + (t.note ? ' (' + esc(t.note) + ')' : '') + ':</b> Plan-Einheiten an diesen Tagen pausieren. <a href="#ski">Details</a></p>';
}
function skiPhase(t) {
  const n = skiDd(iso(today()), t.from), len = skiDd(t.from, t.to) + 1;
  if (n <= 0) return { head: 'Du bist im Skiurlaub (Tag ' + (1 - n) + ' von ' + len + ')', text: 'Die Plan-Einheiten pausieren. Skitage unter „Aktivität“ eintragen oder danach aus einer Datei importieren.' };
  if (n <= 2) return { head: 'Skiurlaub in ' + n + (n === 1 ? ' Tag' : ' Tagen'), text: 'Beine schonen: keine harten Beineinheiten oder Intervalle mehr, früh schlafen.' };
  if (n <= 14) return { head: 'Skiurlaub in ' + n + ' Tagen', text: 'Letzte Vorbereitung: 1–2× kurz Skifit, nichts Neues oder Schweres mehr. Die Beine sollen bei der Anreise frisch sein.' };
  return { head: 'Skiurlaub in ' + n + ' Tagen', text: 'Genug Zeit für Skifit: 2× pro Woche 20–25 min Oberschenkel, Rumpf und Gleichgewicht, zusätzlich zum Plan oder statt der optionalen Einheit.' };
}
function skiCardHTML() {
  const t = skiNextTrip(); if (!t) return '';
  if (skiDd(iso(today()), t.from) > 70) return '';
  const p = skiPhase(t);
  return '<a class="note info" style="display:block;text-decoration:none;color:inherit" href="#ski"><b>' + esc(p.head) + '</b> (' + fmtDate(parseISO(t.from)) + ' – ' + fmtDate(parseISO(t.to)) + (t.note ? ', ' + esc(t.note) : '') + ')<br><span class="small">' + esc(p.text) + ' ›</span></a>';
}
function skiCoachInfo() {
  const t = skiNextTrip(); if (!t) return undefined;
  return { von: t.from, bis: t.to, ort: t.note || undefined, tage_bis_start: skiDd(iso(today()), t.from), hinweis: 'Plan-Einheiten im Reisezeitraum sind automatisch pausiert.' };
}

/* Ansicht */
function vSki() {
  const trips = skiTrips().slice().sort((a, b) => a.from.localeCompare(b.from)), td = iso(today());
  const imported = S.sessions.filter(r => r.src === 'import-ski');
  let h = '<div class="pagehead"><a class="back" href="#heute">‹ Heute</a><h1>Skiurlaub (alpin)</h1>' +
    '<p class="muted">Reise eintragen: Plan-Einheiten in dieser Zeit pausieren, davor gibt es Hinweise zur Vorbereitung. Skitage lassen sich aus Dateien importieren.</p></div>';
  h += '<section class="card"><h3>Reise eintragen</h3><div class="grid2">' +
    '<label class="fld v"><span>Von</span><input class="in" type="date" id="skiFrom"></label>' +
    '<label class="fld v"><span>Bis (letzter Skitag)</span><input class="in" type="date" id="skiTo"></label></div>' +
    '<label class="fld v"><span>Ort / Notiz (optional)</span><input class="in" type="text" id="skiNote" placeholder="z. B. Zillertal"></label>' +
    '<button class="btn primary block" data-act="skitripadd">Speichern</button></section>';
  if (trips.length) {
    h += '<h2 class="sec">Deine Reisen</h2>' + trips.map(t => {
      const past = t.to < td, p = past ? null : skiPhase(t);
      return '<section class="card"><div class="bh"><h3>' + fmtDate(parseISO(t.from), { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' – ' + fmtDate(parseISO(t.to), { day: '2-digit', month: '2-digit', year: 'numeric' }) + '</h3>' +
        '<button class="btn small danger" data-act="skitripdel" data-id="' + t.id + '">Löschen</button></div>' +
        (t.note ? '<p class="small">' + esc(t.note) + '</p>' : '') +
        '<p class="small ' + (past ? 'muted' : '') + '">' + (past ? 'Vorbei.' : '<b>' + esc(p.head) + '.</b> ' + esc(p.text)) + '</p></section>';
    }).join('');
  }
  h += '<h2 class="sec">Skitage importieren</h2><section class="card">' +
    '<p class="small">Aufzeichnung von Uhr oder Ski-App (z. B. Strava, Suunto, Garmin, Slopes) als <b>GPX</b> oder <b>TCX</b> exportieren und hier auswählen. Pro Tag entsteht ein Eintrag „Ski alpin“ mit der Zeit in Bewegung (Pausen über 3 min zählen nicht) und den Abfahrtsmetern in der Notiz. Auch eine <b>CSV</b> geht: Zeilen im Format <b>Datum;Minuten;Abfahrtsmeter;Notiz</b>. FIT-Dateien kann die App nicht lesen.</p>' +
    '<div class="row"><label class="btn primary">Dateien wählen<input type="file" accept=".gpx,.tcx,.csv,.txt,.fit" id="skiImport" multiple hidden></label>' +
    (imported.length ? '<button class="btn danger small" data-act="skiimportremove">Import entfernen (' + imported.length + ')</button>' : '') + '</div>' +
    '<p class="small muted">Die Anstrengung ist ohne Angabe mit 6 von 10 angesetzt. Du kannst jeden Eintrag im Verlauf bearbeiten.</p></section>';
  h += '<h2 class="sec">Skifit (ca. 25 min)</h2><section class="card"><ul class="rlist">' + SKI_FIT.map(x => '<li>' + thumb(x.ex) + '<div class="rtext"><button class="link" data-act="ex" data-ex="' + x.ex + '">' + esc(EX[x.ex].n) + '</button><small class="muted">' + esc(x.d) + '</small></div></li>').join('') + '</ul>' +
    '<p class="small muted">Allgemeine Vorbereitung, keine medizinische Beratung. Bei Knie- oder Schienbeinbeschwerden Übungen auslassen und ärztlich abklären.</p>' +
    '<button class="btn block" data-act="skifitdone">' + ICON.check + ' Heute gemacht: als Krafttraining eintragen</button></section>';
  return h;
}

/* Import */
function skiParseText(text, name) {
  const low = String(name || '').toLowerCase(), days = [];
  const head = text.slice(0, 3000);
  if (/\.(gpx|tcx)$/.test(low) || /<gpx|<TrainingCenterDatabase/i.test(head)) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('nicht lesbar');
    const tcx = doc.getElementsByTagName('Trackpoint').length > 0;
    const pts = [];
    Array.from(doc.getElementsByTagName(tcx ? 'Trackpoint' : 'trkpt')).forEach(p => {
      const ch = n => { const e = p.getElementsByTagName(n)[0]; return e ? e.textContent.trim() : null; };
      const t = Date.parse(ch(tcx ? 'Time' : 'time')); if (isNaN(t)) return;
      const e = toNum(ch(tcx ? 'AltitudeMeters' : 'ele'));
      let hr = null;
      if (tcx) { const hv = p.getElementsByTagName('HeartRateBpm')[0]; if (hv) { const v = hv.getElementsByTagName('Value')[0]; hr = v ? toNum(v.textContent) : null; } }
      else { const hn = p.getElementsByTagNameNS('*', 'hr')[0]; if (hn) hr = toNum(hn.textContent); }
      pts.push({ t, e, hr });
    });
    const by = {};
    pts.sort((a, b) => a.t - b.t).forEach(p => { (by[iso(new Date(p.t))] = by[iso(new Date(p.t))] || []).push(p); });
    Object.entries(by).forEach(([date, ps]) => {
      let sec = 0, desc = 0, ref = null, hs = 0, hn = 0;
      ps.forEach((p, i) => {
        if (i) { const dt = (p.t - ps[i - 1].t) / 1000; if (dt > 0 && dt <= 180) sec += dt; }
        if (p.e != null) { if (ref == null) ref = p.e; else if (p.e < ref - 3) { desc += ref - p.e; ref = p.e; } else if (p.e > ref + 3) ref = p.e; }
        if (p.hr) { hs += p.hr; hn++; }
      });
      if (!sec && ps.length > 1) sec = (ps[ps.length - 1].t - ps[0].t) / 1000;
      const dur = Math.round(sec / 60);
      if (dur >= 10) days.push({ date, dur, desc: desc > 50 ? Math.round(desc / 10) * 10 : null, hr: hn ? Math.round(hs / hn) : null, id: 'ski|' + date + '|' + Math.round(ps[0].t / 1000) });
    });
    return days;
  }
  const sep = text.includes(';') ? ';' : text.includes('\t') ? '\t' : ',';
  text.split(/\r?\n/).forEach(line => {
    const c = line.split(sep).map(x => x.trim());
    let m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(c[0] || ''), date = null;
    if (m) date = m[3] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
    else if (/^\d{4}-\d{2}-\d{2}$/.test(c[0] || '')) date = c[0];
    const dur = toNum(c[1]); if (!date || !dur || dur < 1) return;
    const desc = toNum(c[2]);
    days.push({ date, dur: Math.round(dur), desc: desc && desc > 0 ? Math.round(desc) : null, hr: null, note: c.slice(3).join(' '), id: 'ski|' + date + '|csv|' + Math.round(dur) });
  });
  return days;
}
async function skiImport(files) {
  let added = 0, dup = 0, bad = [], i = 0;
  for (const f of Array.from(files)) {
    if (/\.fit$/i.test(f.name)) { bad.push(f.name + ' (FIT nicht lesbar)'); continue; }
    let days;
    try { days = skiParseText(await f.text(), f.name); } catch (e) { bad.push(f.name); continue; }
    if (!days.length) { bad.push(f.name + ' (keine Skitage gefunden)'); continue; }
    days.forEach(d => {
      if (S.sessions.some(r => r.impId === d.id)) { dup++; return; }
      const ts = Date.now() + (i++);
      S.sessions.push({ key: 'x-' + ts, kind: 'extra', sport: 'ski', title: SPORTS.ski.n, date: d.date, ts, week: weekOf(parseISO(d.date)), dur: d.dur, dist: null, hm: null, hr: d.hr, rpe: null,
        note: [d.note, d.desc ? 'ca. ' + d.desc + ' Abfahrtsmeter' : '', 'Import ' + f.name].filter(Boolean).join(' · '), src: 'import-ski', impId: d.id });
      added++;
    });
  }
  S.sessions.sort((a, b) => a.ts - b.ts);
  save(); refresh();
  toast(added + ' Skitag' + (added === 1 ? '' : 'e') + ' importiert' + (dup ? ', ' + dup + ' schon vorhanden' : '') + (bad.length ? '. Nicht gelesen: ' + bad.join(', ') : ''));
}

const SKI_ACT = {
  skitripadd: () => {
    const f = ($('#skiFrom') || {}).value, t = ($('#skiTo') || {}).value, n = (($('#skiNote') || {}).value || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f || '') || !/^\d{4}-\d{2}-\d{2}$/.test(t || '')) { toast('Bitte beide Daten wählen'); return; }
    if (t < f) { toast('„Bis“ liegt vor „Von“'); return; }
    skiTrips().push({ id: Date.now(), from: f, to: t, note: n }); save(); refresh(); toast('Skiurlaub gespeichert');
  },
  skitripdel: async el => {
    if (!await uiConfirm('Diese Reise löschen? Die pausierten Plan-Einheiten sind danach wieder aktiv.', 'Löschen', true)) return;
    S.settings.skiTrips = skiTrips().filter(t => String(t.id) !== el.dataset.id); save(); refresh();
  },
  skiimportremove: async () => {
    if (!await uiConfirm('Alle importierten Skitage entfernen?', 'Entfernen', true)) return;
    S.sessions = S.sessions.filter(r => r.src !== 'import-ski'); save(); refresh();
  },
  skifitdone: () => {
    const ts = Date.now(), date = iso(today());
    S.sessions.push({ key: 'x-' + ts, kind: 'extra', sport: 'kraft', title: 'Skifit', date, ts, week: weekOf(parseISO(date)), dur: 25, dist: null, hm: null, hr: null, rpe: 6, note: 'Skifit', src: 'manuell' });
    save(); toast('Skifit eingetragen');
  }
};
