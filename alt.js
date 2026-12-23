/* Gipfelform – Daten für Übungs-Alternativen und das Zyklus-/Hormonmodell (reine Daten und Rechnung, keine Oberfläche) */
'use strict';

/* ================= Geräte ================= */
const EQUIP = {
  lang: 'Langhantel', kurz: 'Kurzhanteln', kabel: 'Kabelzug', masch: 'Maschine', kb: 'Kettlebell', band: 'Band',
  bank: 'Bank / Box', stange: 'Klimmzugstange', med: 'Medizinball', ergo: 'Cardio-Gerät', rad: 'Ab-Wheel', rolle: 'Faszienrolle', abike: 'Air Bike'
};

/* Muskelgruppe / Bewegungsmuster */
const GROUPS = {
  quad: 'Beine vorn (Kniebeuge-Muster)', hinge: 'Beinrückseite & Po (Hüftbeuge-Muster)', po: 'Po', huefte: 'Hüfte seitlich & innen',
  push: 'Brust & Drücken', schulter: 'Schultern', zugv: 'Zug von oben (Klimmzug-Muster)', zugh: 'Zug horizontal (Rudern)',
  rueckenstr: 'Unterer Rücken', core: 'Rumpf & Bauch', rot: 'Rumpfrotation', power: 'Ganzkörper-Kondition', sprung: 'Sprünge',
  carry: 'Tragen', cardio: 'Ausdauer am Gerät', wade: 'Wade & Schienbein', fuss: 'Fuß', mobi_ruecken: 'Mobilität Rücken & Brust',
  mobi_huefte: 'Mobilität Hüfte', dehn_wade: 'Wade dehnen / lockern'
};
/* Verwandte Gruppen (gelten in beide Richtungen) */
const GROUP_REL = {
  quad: ['hinge', 'po'], hinge: ['po', 'quad', 'rueckenstr'], po: ['huefte'], push: ['schulter'], schulter: ['zugh'], zugv: ['zugh'],
  zugh: ['rueckenstr'], core: ['rot', 'rueckenstr'], power: ['sprung', 'cardio'], carry: ['core', 'zugh'], wade: ['fuss'], fuss: ['huefte'],
  mobi_ruecken: ['mobi_huefte'], mobi_huefte: ['dehn_wade']
};
/* Übung → [Gruppe, benötigte Geräte]. Fehlt eine Übung hier, gilt ihre Kategorie als Gruppe und sie braucht keine Geräte. */
const ALT = {
  back_squat: ['quad', 'lang'], front_squat: ['quad', 'lang'], rdl: ['hinge', 'lang'], deadlift: ['hinge', 'lang'], hip_thrust: ['po', 'lang,bank'],
  bulgarian_split_squat: ['quad', 'bank'], step_up: ['quad', 'kurz,bank'], box_step_down: ['quad', 'bank'], reverse_lunge: ['quad', 'kurz'],
  walking_lunge: ['quad', 'kurz'], sl_rdl: ['hinge', 'kurz'], goblet_squat: ['quad', 'kurz'], leg_curl: ['hinge', 'masch'], copenhagen_plank: ['huefte', 'bank'],
  db_bench: ['push', 'kurz,bank'], incline_db_bench: ['push', 'kurz,bank'], push_up: ['push', ''], db_shoulder_press: ['schulter', 'kurz'],
  landmine_press: ['schulter', 'lang'], pull_up: ['zugv', 'stange'], lat_pulldown: ['zugv', 'kabel'], db_row: ['zugh', 'kurz,bank'],
  cable_row: ['zugh', 'kabel'], face_pull: ['zugh', 'kabel'], barbell_row: ['zugh', 'lang'], back_extension: ['rueckenstr', 'masch'],
  plank: ['core', ''], side_plank: ['core', ''], dead_bug: ['core', ''], pallof_press: ['rot', 'kabel'], hanging_knee_raise: ['core', 'stange'],
  hanging_leg_raise: ['core', 'stange'], ab_rollout: ['core', 'rad'], cable_woodchop: ['rot', 'kabel'], bird_dog: ['rueckenstr', ''],
  kb_swing: ['hinge', 'kb'], box_jump: ['sprung', 'bank'], med_ball_slam: ['power', 'med'], wall_ball: ['power', 'med'], db_thruster: ['power', 'kurz'],
  burpee: ['power', ''], broad_jump: ['sprung', ''], mountain_climber: ['power', ''], farmers_walk: ['carry', 'kurz'], suitcase_carry: ['carry', 'kurz'],
  pogo_hops: ['sprung', ''], a_skip: ['sprung', ''],
  rowing_machine: ['cardio', 'ergo'], air_bike: ['cardio', 'abike'], ski_erg: ['cardio', 'ergo'], treadmill_incline_walk: ['cardio', 'ergo'],
  stair_climber: ['cardio', 'ergo'], cross_trainer: ['cardio', 'ergo'],
  short_foot: ['fuss', ''], toe_yoga: ['fuss', ''], towel_scrunch: ['fuss', ''], heel_toe_walk: ['fuss', ''], band_inversion: ['fuss', 'band'],
  single_leg_balance: ['fuss', ''], ankle_circles: ['fuss', ''], calf_raise_standing: ['wade', ''], calf_raise_seated: ['wade', 'kurz,bank'],
  calf_raise_ball: ['wade', ''], tibialis_raise: ['wade', ''], knee_to_wall: ['dehn_wade', ''], calf_stretch_wall: ['dehn_wade', ''],
  soleus_stretch: ['dehn_wade', ''], calf_foam_roll: ['dehn_wade', 'rolle'], lateral_band_walk: ['huefte', 'band'], clamshell: ['huefte', ''],
  sl_glute_bridge: ['po', ''],
  cat_cow: ['mobi_ruecken', ''], open_book: ['mobi_ruecken', ''], thread_the_needle: ['mobi_ruecken', ''], childs_pose: ['mobi_ruecken', ''],
  thoracic_foam_roll: ['mobi_ruecken', 'rolle'], worlds_greatest_stretch: ['mobi_huefte', ''], hip_90_90: ['mobi_huefte', ''],
  kneeling_hip_flexor_stretch: ['mobi_huefte', ''], deep_squat_hold: ['mobi_huefte', ''], leg_swings: ['mobi_huefte', '']
};
/* Stoßbelastung: bei gelber/roter Schienbein-Ampel werden diese Übungen nicht als Ersatz angeboten */
const IMPACT = new Set(['box_jump', 'broad_jump', 'pogo_hops', 'a_skip', 'burpee', 'mountain_climber']);

function exGroup(k) { const a = ALT[k]; return a ? a[0] : 'c:' + ((EX[k] || {}).c || ''); }
function exEquip(k) { const a = ALT[k]; return a && a[1] ? a[1].split(',') : []; }
function exEquipText(k) { const e = exEquip(k); return e.length ? e.map(x => EQUIP[x]).join(', ') : 'ohne Geräte'; }
function groupRel(g) {
  const out = new Set(GROUP_REL[g] || []);
  Object.entries(GROUP_REL).forEach(([a, bs]) => { if (bs.includes(g)) out.add(a); });
  return [...out];
}
const KW_STOP = new Set(['rumpf', 'balance', 'ganzkörper', 'kondition', 'ausdauer', 'beweglichkeit', 'stabilität', 'explosivität']);
function keywords(m) { return String(m || '').toLowerCase().split(/[\s,()\/\-–]+/).filter(w => w.length > 4 && !KW_STOP.has(w)); }

/* Alternativen zu einer Übung.
   missing: Geräte, die fehlen; hideImpact: Sprünge ausblenden; q: Suchtext (dann alle Übungen durchsuchen) */
function altFor(from, o) {
  o = o || {};
  const missing = o.missing || [], q = String(o.q || '').trim().toLowerCase(), e0 = EX[from];
  if (!e0) return { list: [], hidden: 0, hiddenImpact: 0 };
  const g0 = exGroup(from), rel = groupRel(g0), words = keywords(e0.m);
  let hidden = 0, hiddenImpact = 0; const out = [];
  Object.keys(EX).forEach(k => {
    if (k === from) return;
    const e = EX[k];
    if (q && !(e.n + ' ' + e.m).toLowerCase().includes(q)) return;
    const g = exGroup(k);
    let s = 0, tag = '';
    if (g === g0) { s = 100; tag = 'gleiche Muskelgruppe'; }
    else if (rel.includes(g)) { s = 60; tag = 'ähnliche Muskelgruppe'; }
    else {
      const ov = e.c === e0.c ? keywords(e.m).filter(w => words.includes(w)).length : 0;
      if (ov) { s = 20 + ov * 8; tag = 'verwandt'; }
    }
    if (!s && !q) return;
    if (e.c === e0.c) s += 10;
    if ((e.inc > 0) === (e0.inc > 0)) s += 8;
    if (exEquip(k).some(x => missing.includes(x))) { hidden++; return; }
    if (o.hideImpact && IMPACT.has(k) && !IMPACT.has(from)) { hiddenImpact++; return; }
    out.push({ k, s: s || 1, tag: tag || (q ? 'Treffer' : '') });
  });
  out.sort((a, b) => b.s - a.s || EX[a.k].n.localeCompare(EX[b.k].n, 'de'));
  return { list: out.slice(0, q ? 40 : 8), hidden, hiddenImpact };
}

/* ================= Zyklus & Hormone =================
   Lehrbuch-Modell für einen natürlichen Zyklus, auf die eigene Zykluslänge gestreckt: Eisprung ca. 14 Tage vor der nächsten Periode.
   Die Kurven sind relative Verläufe (0 bis 100), keine gemessenen Werte. */
const CYC_PHASES = {
  mens: { n: 'Periode', short: 'Menstruation', hint: 'Östrogen und Progesteron sind niedrig. Wie fit du dich fühlst, ist sehr individuell: Training nach Gefühl, Kraft ist gut möglich. Bei Krämpfen oder Erschöpfung reichen Mobility, Spazieren oder lockeres Rad.',
    tips: ['Kraft und Ausdauer nach Tagesform, bei Bedarf Umfang um etwa ein Drittel kürzen', 'Bei Krämpfen: Wärme, Mobility, lockeres Gehen', 'Auf Eisen und genug Essen achten'] },
  foll: { n: 'Follikelphase', short: 'Follikelphase', hint: 'Östrogen steigt, viele fühlen sich jetzt leistungsfähig und erholen sich gut. Gute Zeit für harte Einheiten, Intervalle, neue Bestgewichte und den Cooper-Test.',
    tips: ['Schwere Kraftsätze und Intervalle sind jetzt meist gut verträglich', 'Gute Phase für Tests und Steigerungen', 'Trotzdem die Schienbein-Ampel beachten'] },
  ovu: { n: 'Eisprung-Phase', short: 'Eisprung', hint: 'Östrogen-Spitze und LH-Anstieg. Kraft und Tempo können hoch sein. Manche haben jetzt etwas lockerere Bänder und mehr Verletzungsrisiko bei Sprüngen und Richtungswechseln (Studienlage uneinheitlich).',
    tips: ['Gründlich aufwärmen, Sprünge und Landungen sauber ausführen', 'Intensive Einheiten gehen, Technik vor Gewicht', 'Ausreichend trinken'] },
  lut1: { n: 'Gelbkörperphase', short: 'Gelbkörperphase', hint: 'Progesteron ist hoch: Körpertemperatur und Ruhepuls liegen oft etwas höher (ca. 2 bis 5 Schläge), Ausdauer fühlt sich bei gleichem Tempo schwerer an, Hitze belastet mehr.',
    tips: ['Pulszonen nach Gefühl, der Puls kann bei gleichem Tempo höher sein', 'Etwas längere Pausen zwischen den Sätzen sind okay', 'Grundlagenausdauer und Kraft passen gut, an heißen Tagen mehr trinken'] },
  lut2: { n: 'Prämenstruelle Phase', short: 'Vor der Periode', hint: 'Beide Hormone fallen ab. Müdigkeit, Stimmungsschwankungen, Heißhunger und schlechterer Schlaf sind häufig. Regeneration hat Vorrang.',
    tips: ['Umfang bei Bedarf reduzieren, optionale Einheiten ruhig weglassen', 'Schlaf priorisieren, regelmäßig essen, Mobility und Spazieren tun gut', 'Keine Tests oder Maximalversuche erzwingen'] }
};
const HORMONES = {
  est: { n: 'Östrogen', c: 'var(--z4)', w: 'Fördert Kraftaufbau, Erholung und Ausdauer-Gefühl' },
  prog: { n: 'Progesteron', c: '#7c5cd6', w: 'Erhöht Körpertemperatur und Ruhepuls, dämpft eher' },
  lh: { n: 'LH', c: 'var(--ok)', w: 'Löst den Eisprung aus (kurze Spitze)' },
  fsh: { n: 'FSH', c: 'var(--z1)', w: 'Lässt die Eibläschen reifen' }
};
const gauss = (x, mu, sd) => Math.exp(-Math.pow((x - mu) / sd, 2));
function hormoneAt(day, len) {
  const ov = cycOv(len), t = day - ov;
  const est = Math.min(100, 10 + 90 * gauss(t, -1.5, 2.6) + 48 * gauss(t, 7, 3.6));
  const prog = t >= 0 ? 4 + 96 * gauss(t, 7, 3.4) : 4;
  const lh = 8 + 92 * gauss(t, -0.8, 0.9);
  const fsh = 12 + 28 * gauss(day, 2.5, 3) + 32 * gauss(t, -0.8, 1.1);
  return { est, prog, lh, fsh };
}
function cycOv(len) { return Math.max(9, len - 14); }
function levelWord(v) { return v < 25 ? 'niedrig' : v < 60 ? 'mittel' : 'hoch'; }
function cyclePhaseFor(day, len, per) {
  const ov = cycOv(len);
  if (day <= per) return 'mens';
  if (day < ov - 1) return 'foll';
  if (day <= ov + 1) return 'ovu';
  if (day <= len - 5) return 'lut1';
  return 'lut2';
}
