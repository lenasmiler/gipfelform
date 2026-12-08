/* Gipfelform – eigene Übungsskizzen (SVG, frei verwendbar)
   Jede Übung: [Bild A, Bild B] – werden abwechselnd gezeigt. */
'use strict';

const PICS = (() => {
  const L = (a, b) => '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
  const GROUND = w => '<line x1="0" y1="210" x2="' + w + '" y2="210" class="pg"/>';
  // Strichfigur: h Kopf, n Schulter, p Becken, r* = vorne (nah), l* = hinten (fern)
  function fig(P) {
    let far = '', near = '';
    if (P.le) far += L(P.n, P.le) + L(P.le, P.lh);
    if (P.lk) far += L(P.p, P.lk) + L(P.lk, P.la) + (P.lt ? L(P.la, P.lt) : '');
    near += L(P.n, P.p);
    if (P.rk) near += L(P.p, P.rk) + L(P.rk, P.ra) + (P.rt ? L(P.ra, P.rt) : '');
    if (P.re) near += L(P.n, P.re) + L(P.re, P.rh);
    return '<g class="far">' + far + '</g><g class="near">' + near + '<circle cx="' + P.h[0] + '" cy="' + P.h[1] + '" r="11" class="hd"/></g>';
  }
  function svg(inner, cap, w) {
    w = w || 200;
    return '<svg viewBox="0 0 ' + w + ' 220" class="pic" aria-hidden="true">' + inner + (cap ? '<text x="8" y="18" class="pcap">' + cap + '</text>' : '') + '</svg>';
  }
  const STAND = { h: [102, 61], n: [101, 76], p: [100, 128], re: [104, 102], rh: [108, 126], le: [98, 102], lh: [102, 126], rk: [102, 168], ra: [100, 204], rt: [116, 206], lk: [97, 168], la: [95, 204], lt: [111, 206] };
  const mv = (P, dx, dy, over) => { const o = {}; for (const k in P) o[k] = [P[k][0] + dx, P[k][1] + dy]; return Object.assign(o, over || {}); };
  const arrow = (x, y1, y2) => '<g class="arr"><line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '"/><path d="M' + (x - 6) + ' ' + (y2 + 8) + ' L' + x + ' ' + y2 + ' L' + (x + 6) + ' ' + (y2 + 8) + '"/></g>';

  const P = {};

  // Tibialis-Heben an der Wand
  {
    const base = { h: [40, 62], n: [42, 78], p: [62, 130], re: [46, 104], rh: [54, 126], le: [44, 104], lh: [50, 126], rk: [80, 168], ra: [96, 204], rt: [112, 206], lk: [77, 168], la: [92, 204], lt: [108, 206] };
    const wall = '<line x1="24" y1="24" x2="24" y2="210" class="prop thick"/>';
    P.tibialis_raise = [
      svg(GROUND(200) + wall + fig(base), 'unten'),
      svg(GROUND(200) + wall + fig(Object.assign({}, base, { rt: [108, 190], lt: [104, 190] })) + arrow(150, 200, 176), 'Fußspitzen hoch')
    ];
  }
  // Fersen- / Zehenspitzengang
  P.heel_toe_walk = [
    svg(GROUND(200) + fig(Object.assign({}, STAND, { rt: [111, 192], lt: [106, 192] })), 'Fersengang'),
    svg(GROUND(200) + fig(mv(STAND, 0, -12, { ra: [100, 192], rt: [108, 206], la: [95, 192], lt: [103, 206] })), 'Zehenspitzengang')
  ];
  // Einbeinstand
  {
    const arms = { re: [120, 94], rh: [142, 98], le: [117, 96], lh: [139, 100] };
    P.single_leg_balance = [
      svg(GROUND(200) + fig(Object.assign({}, STAND, arms, { lk: [138, 124], la: [136, 162], lt: [150, 164] })), 'je Bein 30 s'),
      svg(GROUND(200) + fig(Object.assign({}, STAND, arms, { rk: [138, 124], ra: [136, 162], rt: [150, 164] })), 'Seite wechseln')
    ];
  }
  // Pogo Hops
  {
    const a = { h: [102, 53], n: [101, 68], p: [100, 120], re: [110, 92], rh: [120, 108], le: [106, 92], lh: [116, 108], rk: [103, 160], ra: [100, 196], rt: [110, 206], lk: [98, 160], la: [95, 196], lt: [105, 206] };
    P.pogo_hops = [
      svg(GROUND(200) + fig(a), 'Boden: kurz'),
      svg(GROUND(200) + fig(mv(a, 0, -22, { ra: [100, 174], rt: [106, 189], la: [95, 174], lt: [101, 189] })) + '<g class="prop"><line x1="88" y1="200" x2="96" y2="200"/><line x1="104" y1="200" x2="112" y2="200"/></g>', 'federn')
    ];
  }
  // Exzentrischer Step-down
  {
    const box = '<rect x="40" y="180" width="82" height="30" rx="3" class="propf"/>';
    P.box_step_down = [
      svg(GROUND(200) + box + fig({ h: [102, 31], n: [101, 46], p: [100, 98], re: [104, 72], rh: [108, 96], le: [100, 72], lh: [104, 96], rk: [101, 138], ra: [100, 176], rt: [116, 178], lk: [114, 134], la: [130, 168], lt: [144, 166] }), 'oben'),
      svg(GROUND(200) + box + fig({ h: [110, 68], n: [104, 82], p: [90, 132], re: [124, 98], rh: [144, 104], le: [120, 100], lh: [140, 106], rk: [128, 152], ra: [100, 176], rt: [116, 178], lk: [112, 164], la: [128, 202], lt: [142, 206] }), '3–4 s absenken')
    ];
  }
  // Wadenheben mit Ball (von hinten)
  {
    const legs = (y, foot) => '<g class="near thick"><line x1="82" y1="' + (30 + y) + '" x2="85" y2="' + (186 + y) + '"/><line x1="118" y1="' + (30 + y) + '" x2="115" y2="' + (186 + y) + '"/></g>' +
      '<circle cx="85" cy="' + (194 + y) + '" r="9" class="hd"/><circle cx="115" cy="' + (194 + y) + '" r="9" class="hd"/>' +
      (foot ? '<g class="near"><line x1="85" y1="' + (200 + y) + '" x2="87" y2="206"/><line x1="115" y1="' + (200 + y) + '" x2="113" y2="206"/></g>' : '') +
      '<circle cx="100" cy="' + (192 + y) + '" r="9" class="ball"/>';
    P.calf_raise_ball = [svg(GROUND(200) + legs(0, false), 'von hinten'), svg(GROUND(200) + legs(-28, true), 'Ball festhalten')];
  }
  // Kurzer Fuß (Seitenansicht)
  {
    const foot = arch => '<path class="foot" d="M30 152 Q26 122 54 114 L72 30 L98 30 L102 110 Q132 124 166 136 Q182 142 176 152 L150 152 Q100 ' + arch + ' 50 152 Z"/>';
    const g = '<line x1="0" y1="154" x2="200" y2="154" class="pg"/>';
    P.short_foot = [svg(g + foot(150), 'locker'), svg(g + foot(124) + arrow(100, 176, 150) + '<text x="62" y="200" class="pcap">Gewölbe hoch</text>', 'Ballen Richtung Ferse')];
  }
  // Zehen-Yoga (Vorderansicht)
  {
    const toes = (bigUp, restUp) => {
      const t = (x, w, up) => '<rect x="' + x + '" y="' + (up ? 84 : 104) + '" width="' + w + '" height="40" rx="' + (w / 2) + '" class="toe"/>';
      return t(34, 36, bigUp) + t(76, 22, restUp) + t(103, 21, restUp) + t(129, 19, restUp) + t(153, 16, restUp) +
        '<rect x="28" y="128" width="146" height="42" rx="18" class="foot"/>';
    };
    const g = '<line x1="0" y1="172" x2="200" y2="172" class="pg"/>';
    P.toe_yoga = [svg(g + toes(true, false), 'Großzehe hoch'), svg(g + toes(false, true), 'andere Zehen hoch')];
  }
  // Fuß-Inversion mit Band (von oben)
  {
    const footTop = '<path class="foot" d="M100 182 C80 182 78 140 82 110 C86 80 84 50 100 40 C118 46 122 80 120 110 C124 140 120 182 100 182 Z"/>';
    const post = '<circle cx="190" cy="80" r="7" class="ball"/>';
    P.band_inversion = [
      svg(footTop + '<line x1="118" y1="80" x2="190" y2="80" class="band"/>' + post, 'von oben'),
      svg('<g transform="rotate(-25 100 175)">' + footTop + '</g><line x1="76" y1="81" x2="190" y2="80" class="band"/>' + post, 'nach innen drehen')
    ];
  }
  // Knie zur Wand (Nahansicht Unterschenkel)
  {
    const g = GROUND(200) + '<line x1="172" y1="20" x2="172" y2="210" class="prop thick"/>';
    const leg = (kx, ky, tx) => '<g class="near thick"><polyline points="88,206 100,188 140,206" fill="none"/><line x1="100" y1="188" x2="' + kx + '" y2="' + ky + '"/><line x1="' + kx + '" y1="' + ky + '" x2="' + tx + '" y2="20"/></g>';
    P.knee_to_wall = [svg(g + leg(104, 80, 60), 'Fuß vor der Wand'), svg(g + leg(164, 92, 120), 'Knie zur Wand, Ferse unten')];
  }
  // Copenhagen Plank
  {
    const bench = '<rect x="140" y="150" width="56" height="60" rx="3" class="propf"/>';
    const body = pY => fig({ h: [32, 168], n: [48, 172], p: [104, pY], re: [48, 204], rh: [72, 206], rk: [134, pY === 158 ? 152 : 164], ra: [166, 144] });
    P.copenhagen_plank = [svg(GROUND(200) + bench + body(182), 'Hüfte unten'), svg(GROUND(200) + bench + body(158), 'Hüfte hoch, halten')];
  }
  // Bird Dog
  {
    const base = { h: [182, 148], n: [162, 158], p: [92, 166], re: [163, 182], rh: [164, 206], le: [161, 182], lh: [162, 206], rk: [94, 204], ra: [56, 206], lk: [90, 204], la: [52, 206] };
    P.bird_dog = [
      svg(GROUND(240) + fig(base), 'Vierfüßlerstand', 240),
      svg(GROUND(240) + fig(Object.assign({}, base, { re: [187, 156], rh: [212, 154], lk: [54, 164], la: [16, 162] })), 'Arm & Gegenbein strecken', 240)
    ];
  }
  // Thread the Needle
  {
    const base = { h: [182, 148], n: [162, 158], p: [92, 166], le: [161, 182], lh: [162, 206], rk: [94, 204], ra: [56, 206], lk: [90, 204], la: [52, 206] };
    P.thread_the_needle = [
      svg(GROUND(240) + fig(Object.assign({}, base, { re: [160, 132], rh: [158, 108] })), 'aufdrehen', 240),
      svg(GROUND(240) + fig(Object.assign({}, base, { n: [156, 172], h: [172, 182], le: [160, 190], lh: [162, 206], re: [146, 186], rh: [118, 196] })), 'durchfädeln', 240)
    ];
  }
  // Waden-/Soleus-Dehnung
  {
    const wall = '<line x1="182" y1="24" x2="182" y2="210" class="prop thick"/>';
    const up = { h: [140, 72], n: [128, 86], p: [100, 130], re: [152, 96], rh: [176, 96], le: [150, 100], lh: [174, 100], rk: [140, 164], ra: [150, 204], rt: [166, 206] };
    P.soleus_stretch = [
      svg(GROUND(200) + wall + fig(Object.assign({}, up, { lk: [76, 168], la: [52, 204], lt: [68, 206] })), 'Wade: Knie gestreckt'),
      svg(GROUND(200) + wall + fig(Object.assign({}, up, { lk: [80, 168], la: [62, 204], lt: [78, 206] })), 'Soleus: Knie gebeugt')
    ];
  }
  // Wall Ball
  P.wall_ball = [
    svg(GROUND(200) + fig({ h: [106, 93], n: [100, 108], p: [84, 158], re: [118, 124], rh: [120, 108], le: [114, 126], lh: [116, 110], rk: [122, 170], ra: [100, 204], rt: [116, 206], lk: [118, 172], la: [96, 204], lt: [112, 206] }) + '<circle cx="128" cy="106" r="11" class="ball"/>', 'tief'),
    svg(GROUND(200) + fig(Object.assign({}, STAND, { re: [108, 52], rh: [112, 30], le: [104, 52], lh: [108, 30] })) + '<circle cx="116" cy="16" r="11" class="ball"/>', 'hoch & werfen')
  ];
  // Burpee
  P.burpee = [
    svg(GROUND(240) + fig(mv(STAND, 20, 0)), 'stehen', 240),
    svg(GROUND(240) + fig({ h: [162, 156], n: [146, 162], p: [96, 180], re: [147, 184], rh: [148, 206], le: [143, 184], lh: [144, 206], rk: [60, 192], ra: [24, 204], lk: [60, 194], la: [24, 206] }), 'Brust zum Boden', 240)
  ];
  // SkiErg
  {
    const mach = '<rect x="158" y="10" width="18" height="200" rx="4" class="propf"/>';
    P.ski_erg = [
      svg(GROUND(200) + mach + fig(Object.assign({}, STAND, { re: [114, 54], rh: [130, 36], le: [110, 56], lh: [126, 38] })) + '<line x1="160" y1="20" x2="130" y2="36" class="band"/>', 'Arme hoch'),
      svg(GROUND(200) + mach + fig({ h: [136, 80], n: [122, 92], p: [92, 132], re: [126, 116], rh: [122, 140], le: [122, 118], lh: [118, 142], rk: [108, 168], ra: [100, 204], rt: [116, 206], lk: [104, 168], la: [95, 204], lt: [111, 206] }) + '<line x1="160" y1="20" x2="122" y2="140" class="band"/>', 'aus Hüfte & Bauch ziehen')
    ];
  }
  // Suitcase Carry
  {
    const db = (x, y) => '<rect x="' + (x - 12) + '" y="' + (y - 4) + '" width="24" height="8" rx="2" class="propf"/><rect x="' + (x - 14) + '" y="' + (y - 9) + '" width="6" height="18" rx="2" class="propf"/><rect x="' + (x + 8) + '" y="' + (y - 9) + '" width="6" height="18" rx="2" class="propf"/>';
    const a = Object.assign({}, STAND, { re: [104, 102], rh: [104, 130], rk: [116, 166], ra: [124, 204], rt: [140, 206], lk: [90, 166], la: [80, 204], lt: [96, 206] });
    const b = Object.assign({}, STAND, { re: [104, 102], rh: [104, 130], rk: [92, 166], ra: [82, 204], rt: [98, 206], lk: [114, 166], la: [122, 204], lt: [138, 206] });
    P.suitcase_carry = [svg(GROUND(200) + fig(a) + db(104, 136), 'aufrecht gehen'), svg(GROUND(200) + fig(b) + db(104, 136), 'nicht zur Seite kippen')];
  }
  return P;
})();
