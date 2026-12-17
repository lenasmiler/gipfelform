/* Gipfelform – zusätzliche Übungen (v1.3). Namen und Ausführungshinweise sind eigene Texte; Skizzen gibt es hier nicht, dafür die YouTube-Suche. */
'use strict';
Object.assign(EQUIP, { ringe: 'Turnringe / TRX', seil: 'Seile (Spring-/Battle Ropes)', schlitten: 'Schlitten', barren: 'Dip-Barren' });
Object.assign(GROUPS, { arme_bi: 'Bizeps', arme_tri: 'Trizeps', unterarm: 'Unterarm & Griff' });
Object.assign(GROUP_REL, { arme_bi: ['zugv', 'zugh', 'unterarm'], arme_tri: ['push', 'schulter'], unterarm: ['carry'] });
['bounds', 'jump_rope', 'treadmill_run'].forEach(k => IMPACT.add(k));

/* [Schlüssel, Name, Kategorie, Muskeln, Steigerung kg, YouTube-Suche, Gruppe, Geräte, Hinweise (mit | getrennt)] */
const EX_MORE = [
  // Beine & Po
  ['leg_press', 'Beinpresse', 'kraft', 'Oberschenkel, Po', 5, 'Beinpresse richtig', 'quad', 'masch', 'Rücken und Po bleiben flach an der Lehne|Füße etwa schulterbreit, Knie folgen den Fußspitzen|Knie am Ende nicht komplett durchdrücken'],
  ['leg_extension', 'Beinstrecker', 'kraft', 'Oberschenkel vorne', 2.5, 'Beinstrecker Maschine richtig', 'quad', 'masch', 'Polster knapp über dem Fußgelenk einstellen|Oben kurz halten, langsam wieder ablassen|Nicht mit Schwung arbeiten'],
  ['leg_curl_seated', 'Beinbeuger sitzend', 'kraft', 'Beinbeuger', 2.5, 'Beinbeuger sitzend Maschine', 'hinge', 'masch', 'Oberschenkelpolster fest einstellen|Fersen kontrolliert Richtung Po ziehen|Langsam zurück, Spannung halten'],
  ['hack_squat', 'Hackenschmidt-Kniebeuge', 'kraft', 'Oberschenkel, Po', 5, 'Hack Squat Maschine richtig', 'quad', 'masch', 'Rücken fest an der Lehne|Füße schulterbreit, leicht nach außen|Tief gehen, so weit die Fersen am Boden bleiben'],
  ['sumo_deadlift', 'Sumo-Kreuzheben', 'kraft', 'Po, Adduktoren, Rücken', 2.5, 'Sumo Kreuzheben Technik', 'hinge', 'lang', 'Breiter Stand, Fußspitzen nach außen|Rücken gerade, Stange eng am Körper|Hüfte und Knie strecken gleichzeitig'],
  ['good_morning', 'Good Morning', 'kraft', 'Beinbeuger, unterer Rücken', 2.5, 'Good Morning Übung richtig', 'hinge', 'lang', 'Stange auf dem oberen Rücken, Knie leicht gebeugt|Hüfte nach hinten schieben, Rücken bleibt gerade|Nur so tief, wie der Rücken gerade bleibt'],
  ['hip_abduction_machine', 'Abduktoren-Maschine', 'kraft', 'Hüfte seitlich, Po', 2.5, 'Abduktoren Maschine richtig', 'huefte', 'masch', 'Aufrecht sitzen, Rücken an der Lehne|Beine kontrolliert nach außen drücken|Langsam zurückführen'],
  ['hip_adduction_machine', 'Adduktoren-Maschine', 'kraft', 'Oberschenkel innen', 2.5, 'Adduktoren Maschine richtig', 'huefte', 'masch', 'Aufrecht sitzen, Rücken an der Lehne|Beine kontrolliert zusammendrücken|Langsam öffnen, nicht fallen lassen'],
  ['glute_kickback', 'Glute Kickback (Kabel)', 'kraft', 'Po', 1, 'Cable Glute Kickback richtig', 'po', 'kabel', 'Manschette am Fuß, leicht vorgebeugt, an der Maschine festhalten|Bein nach hinten strecken, Po anspannen|Nicht ins Hohlkreuz kippen'],
  ['glute_bridge', 'Glute Bridge (Beckenheben)', 'kraft', 'Po, Beinbeuger', 0, 'Glute Bridge richtig', 'po', '', 'Rückenlage, Füße hüftbreit aufgestellt|Hüfte hochdrücken, bis Körper eine Linie bildet|Oben Po fest anspannen, kontrolliert ablegen'],
  ['air_squat', 'Kniebeuge (Körpergewicht)', 'kraft', 'Oberschenkel, Po', 0, 'Air Squat richtig', 'quad', '', 'Füße schulterbreit, Brust stolz|Hüfte nach hinten und unten, Knie folgen den Fußspitzen|Fersen bleiben am Boden'],
  ['lateral_lunge', 'Seitlicher Ausfallschritt', 'kraft', 'Oberschenkel, Po, Adduktoren', 2, 'Lateral Lunge richtig', 'quad', '', 'Großer Schritt zur Seite, Hüfte nach hinten schieben|Standbein beugt, anderes Bein bleibt gestreckt|Mit dem Standbein kraftvoll zurückdrücken'],
  ['nordic_curl', 'Nordic Curl', 'kraft', 'Beinbeuger', 0, 'Nordic Hamstring Curl Anfänger', 'hinge', 'bank', 'Füße sicher fixieren, Knie auf weichem Untergrund|Körper gerade wie ein Brett langsam nach vorn ablassen|Mit den Händen abfangen und hochdrücken, am Anfang nur kleine Tiefe'],
  ['standwaage', 'Standwaage', 'kraft', 'Beinrückseite, Po, Balance', 0, 'Standwaage Übung Single Leg Hinge', 'hinge', '', 'Auf einem Bein stehen, Oberkörper nach vorn kippen|Freies Bein gestreckt nach hinten, Körper bildet eine Linie|Hüfte bleibt gerade, kontrolliert aufrichten'],
  // Brust, Schulter, Arme
  ['bench_press', 'Bankdrücken (Langhantel)', 'kraft', 'Brust, Schultern, Trizeps', 2.5, 'Bankdrücken Langhantel richtig', 'push', 'lang,bank', 'Schulterblätter zusammen und nach unten, Füße fest am Boden|Stange kontrolliert zur Brustmitte senken|Gleichmäßig nach oben drücken, bei schweren Sätzen Spotter nutzen'],
  ['chest_press_machine', 'Brustpresse', 'kraft', 'Brust, Schultern, Trizeps', 2.5, 'Brustpresse Maschine richtig', 'push', 'masch', 'Sitzhöhe so, dass die Griffe auf Brusthöhe sind|Schulterblätter an die Lehne|Nach vorn drücken, Ellbogen nicht ganz durchstrecken'],
  ['chest_fly_machine', 'Butterfly (Maschine)', 'kraft', 'Brust', 2.5, 'Butterfly Maschine Brust', 'push', 'masch', 'Rücken an der Lehne, Ellbogen leicht gebeugt|Arme in einem Bogen zusammenführen|Langsam öffnen, Schultern bleiben unten'],
  ['cable_crossover', 'Kabelzug-Fliegende', 'kraft', 'Brust', 1, 'Cable Crossover richtig', 'push', 'kabel', 'Leichter Schritt nach vorn, Oberkörper leicht geneigt|Arme mit leicht gebeugten Ellbogen zusammenführen|Kontrolliert zurück bis zur Dehnung'],
  ['db_fly', 'Fliegende (Kurzhanteln)', 'kraft', 'Brust', 2, 'Kurzhantel Fliegende Brust', 'push', 'kurz,bank', 'Rücken auf der Bank, Ellbogen leicht gebeugt|Arme im Bogen öffnen, bis die Brust gedehnt ist|Im Bogen wieder zusammenführen'],
  ['dips', 'Dips', 'kraft', 'Brust, Trizeps, Schultern', 0, 'Dips richtig ausführen', 'push', 'barren', 'Schultern von den Ohren weg, Körper stabil|Ellbogen beugen, bis Oberarme etwa waagerecht sind|Kraftvoll hochdrücken, am Anfang mit Bandhilfe'],
  ['overhead_press', 'Schulterdrücken (Langhantel)', 'kraft', 'Schultern, Trizeps, Rumpf', 2.5, 'Overhead Press richtig', 'schulter', 'lang', 'Po und Bauch fest, kein Hohlkreuz|Stange an der Nase vorbei senkrecht nach oben drücken|Oben Kopf leicht nach vorn, Arme gestreckt'],
  ['shoulder_press_machine', 'Schulterpresse (Maschine)', 'kraft', 'Schultern, Trizeps', 2.5, 'Schulterpresse Maschine', 'schulter', 'masch', 'Sitz so einstellen, dass die Griffe auf Schulterhöhe sind|Gleichmäßig nach oben drücken|Langsam zurück, nicht ins Hohlkreuz fallen'],
  ['lateral_raise', 'Seitheben (Kurzhanteln)', 'kraft', 'Seitliche Schulter', 1, 'Seitheben Kurzhantel richtig', 'schulter', 'kurz', 'Leicht gebeugte Ellbogen, Hanteln neben dem Körper|Arme bis auf Schulterhöhe seitlich anheben|Ohne Schwung ablassen'],
  ['rear_delt_fly', 'Reverse Fly', 'kraft', 'Hintere Schulter, oberer Rücken', 1, 'Reverse Fly Kurzhantel', 'zugh', 'kurz', 'Oberkörper vorgebeugt, Rücken gerade|Arme im Bogen nach außen heben, Schulterblätter zusammen|Leichte Gewichte, sauber ausführen'],
  ['kb_push_press', 'Kettlebell Push Press', 'kraft', 'Schultern, Beine, Rumpf', 4, 'Kettlebell Push Press', 'schulter', 'kb', 'Kettlebell auf Schulterhöhe, kurz in die Knie|Mit den Beinen Schwung geben und nach oben drücken|Oben Arm gestreckt, Rumpf fest'],
  ['pike_push_up', 'Pike Push-up', 'kraft', 'Schultern, Trizeps', 0, 'Pike Push Up richtig', 'schulter', '', 'Hüfte hoch, Körper bildet ein umgedrehtes V|Kopf Richtung Boden zwischen die Hände senken|Kräftig zurückdrücken'],
  ['biceps_curl', 'Bizeps-Curls (Kurzhanteln)', 'kraft', 'Bizeps', 1, 'Bizeps Curls Kurzhantel richtig', 'arme_bi', 'kurz', 'Ellbogen bleiben seitlich am Körper|Hanteln hochführen, ohne den Oberkörper zu schwingen|Langsam wieder ablassen'],
  ['hammer_curl', 'Hammer Curls', 'kraft', 'Bizeps, Unterarm', 1, 'Hammer Curls richtig', 'arme_bi', 'kurz', 'Daumen zeigen nach oben|Ellbogen am Körper, nur der Unterarm bewegt sich|Kontrolliert ablassen'],
  ['triceps_pushdown', 'Trizeps-Drücken (Kabel)', 'kraft', 'Trizeps', 1, 'Trizeps Pushdown Kabelzug', 'arme_tri', 'kabel', 'Ellbogen am Körper fixiert|Arme nach unten durchstrecken, kurz halten|Langsam zurückführen'],
  ['overhead_triceps', 'Trizepsstrecken über Kopf', 'kraft', 'Trizeps (langer Kopf)', 1, 'Overhead Triceps Extension Kurzhantel', 'arme_tri', 'kurz', 'Hantel mit beiden Händen über dem Kopf halten|Ellbogen zeigen nach vorn, Unterarme hinter den Kopf senken|Wieder nach oben strecken'],
  ['skull_crusher', 'Skull Crusher', 'kraft', 'Trizeps', 1, 'Skull Crusher richtig', 'arme_tri', 'lang,bank', 'Rückenlage, Stange über der Brust|Ellbogen bleiben eng, nur die Unterarme beugen|Zur Stirn senken und wieder strecken'],
  ['bench_dip', 'Bank-Dips', 'kraft', 'Trizeps, Schultern', 0, 'Bench Dips richtig', 'arme_tri', 'bank', 'Hände hinter dem Körper auf der Bank, Beine ausgestreckt|Ellbogen beugen, Rücken nah an der Bank|Hochdrücken, Schultern nicht hochziehen'],
  ['wrist_curl', 'Unterarm-Curls', 'kraft', 'Unterarm, Griff', 1, 'Wrist Curls Unterarm', 'unterarm', 'kurz', 'Unterarme auf den Oberschenkeln auflegen|Handgelenke langsam beugen und strecken|Leichtes Gewicht, höhere Wiederholungen'],
  // Rücken
  ['t_bar_row', 'T-Bar-Rudern', 'kraft', 'Rücken, hintere Schulter', 2.5, 'T-Bar Row richtig', 'zugh', 'masch', 'Rücken gerade, Brust an das Polster oder leicht vorgebeugt|Ellbogen nach hinten ziehen, Schulterblätter zusammen|Kontrolliert strecken'],
  ['ring_row', 'Rudern an Ringen / TRX', 'kraft', 'Rücken, Bizeps, Rumpf', 0, 'TRX Row richtig', 'zugh', 'ringe', 'Körper bleibt eine gerade Linie|Brust zu den Griffen ziehen, Ellbogen nah am Körper|Je flacher der Winkel, desto schwerer'],
  ['neg_pull_up', 'Negative Klimmzüge', 'kraft', 'Rücken (Lat), Bizeps', 0, 'Negative Klimmzüge Anfänger', 'zugv', 'stange', 'Hochspringen oder -steigen bis das Kinn über der Stange ist|Langsam in 3 bis 5 Sekunden absenken|Unten kurz ausruhen und wiederholen'],
  ['band_pulldown', 'Latzug mit Band', 'kraft', 'Rücken (Lat), Bizeps', 0, 'Latzug mit Widerstandsband', 'zugv', 'band', 'Band oben befestigen, aufrecht knien oder stehen|Ellbogen nach unten zu den Rippen ziehen|Langsam zurück'],
  ['superman_row', 'Superman Row (Band)', 'kraft', 'Oberer Rücken, hintere Schulter', 0, 'Superman Row Band', 'zugh', 'band', 'Bauchlage, Band in den Händen|Arme und Brust leicht anheben, Ellbogen nach hinten ziehen|Kurz halten, kontrolliert ablegen'],
  ['pullover', 'Überzug (Kurzhantel)', 'kraft', 'Latissimus, Brust', 2, 'Pullover Kurzhantel richtig', 'zugv', 'kurz,bank', 'Querliegend auf der Bank, Hantel mit beiden Händen über der Brust|Arme gestreckt hinter den Kopf führen|Im Bogen zurück über die Brust'],
  ['shrugs', 'Schulterheben (Shrugs)', 'kraft', 'Trapez, Nacken', 2, 'Shrugs Kurzhantel richtig', 'schulter', 'kurz', 'Aufrecht stehen, Hanteln seitlich|Schultern gerade nach oben ziehen, kurz halten|Langsam ablassen, nicht kreisen'],
  ['superman', 'Superman', 'kraft', 'Unterer Rücken, Po', 0, 'Superman Übung Rücken', 'rueckenstr', '', 'Bauchlage, Arme nach vorn gestreckt|Arme und Beine gleichzeitig leicht anheben|Kurz halten, ablegen'],
  ['skin_the_cat', 'Skin the Cat', 'kraft', 'Rücken, Schultern, Bauch', 0, 'Skin the Cat Turnringe', 'zugv', 'ringe', 'An den Ringen hängen, Knie zur Brust ziehen|Beine nach oben durch die Arme drehen und hinten absenken|Langsam und kontrolliert, nur mit guter Schulterbeweglichkeit'],
  // Rumpf
  ['crunch', 'Crunches', 'core', 'Gerader Bauch', 0, 'Crunches richtig', 'core', '', 'Rückenlage, Füße aufgestellt|Schulterblätter anheben, Kinn bleibt weg von der Brust|Langsam ablegen'],
  ['bicycle_crunch', 'Bicycle Crunches', 'core', 'Schräger Bauch, Rumpf', 0, 'Bicycle Crunches richtig', 'core', '', 'Rückenlage, Hände locker am Kopf|Ellbogen im Wechsel zum gegenüberliegenden Knie|Lenden an den Boden gedrückt'],
  ['jackknife', 'Klappmesser', 'core', 'Bauch, Hüftbeuger', 0, 'Klappmesser Bauchübung V-Ups', 'core', '', 'Rückenlage, Arme und Beine gestreckt|Gleichzeitig Oberkörper und Beine anheben, Hände zu den Füßen|Kontrolliert ablegen'],
  ['tuck_crunch', 'Tuck Crunches', 'core', 'Unterer Bauch', 0, 'Tuck Crunches Bauch', 'core', '', 'Rückenlage oder Sitz, Hände seitlich abstützen|Knie und Oberkörper gleichzeitig zusammenziehen|Langsam strecken'],
  ['russian_twist', 'Russian Twist', 'core', 'Schräger Bauch, Rotation', 0, 'Russian Twist richtig', 'rot', '', 'Sitz, Oberkörper leicht zurückgelehnt, Rücken gerade|Oberkörper abwechselnd nach links und rechts drehen|Füße am Boden für leichter, angehoben für schwerer'],
  ['lying_leg_raise', 'Beinheben liegend', 'core', 'Unterer Bauch, Hüftbeuger', 0, 'Beinheben liegend richtig', 'core', '', 'Rückenlage, Hände unter dem Po|Beine gestreckt anheben, Lendenwirbelsäule bleibt am Boden|Langsam fast bis zum Boden ablassen'],
  ['hollow_hold', 'Hollow Hold', 'core', 'Tiefer Bauch, Rumpfspannung', 0, 'Hollow Body Hold', 'core', '', 'Rückenlage, Lendenbereich in den Boden pressen|Schultern und Beine leicht anheben|Spannung halten, ruhig atmen'],
  ['cable_crunch', 'Kabel-Crunch', 'core', 'Gerader Bauch', 1, 'Cable Crunch richtig', 'core', 'kabel', 'Kniend vor dem Kabelzug, Seil an Kopf oder Schultern|Wirbelsäule einrollen, Ellbogen Richtung Knie|Langsam zurück, Hüfte bleibt ruhig'],
  ['shoulder_taps', 'Shoulder Taps', 'core', 'Rumpf, Schulterstabilität', 0, 'Shoulder Taps richtig', 'core', '', 'Hohe Liegestützposition, Füße etwas breiter|Im Wechsel mit einer Hand die Schulter berühren|Hüfte bleibt ruhig, Körper wackelt nicht'],
  // Athletik & Ausdauer
  ['bounds', 'Bounds (Sprunglauf)', 'athletik', 'Sprungkraft, Beine', 0, 'Bounds Sprunglauf Übung', 'sprung', '', 'Weit abdrücken wie ein übertriebener Laufschritt|Weich landen, Knie federn|Nur auf weichem Untergrund und mit grünem Schienbein'],
  ['jump_rope', 'Seilspringen', 'cardio', 'Ausdauer, Waden, Koordination', 0, 'Seilspringen Technik', 'sprung', 'seil', 'Handgelenke drehen das Seil, Arme nah am Körper|Kleine Sprünge auf dem Fußballen|Entspannt atmen'],
  ['battle_ropes', 'Battle Ropes', 'athletik', 'Schultern, Rumpf, Kondition', 0, 'Battle Ropes Übungen', 'power', 'seil', 'Hüftbreit, leichte Kniebeuge|Wellen aus Armen und Schultern erzeugen|Rumpf bleibt fest'],
  ['sled_push', 'Schlitten schieben', 'athletik', 'Beine, Po, Kondition (stoßfrei)', 0, 'Sled Push Technik', 'power', 'schlitten', 'Körper schräg nach vorn, Arme gestreckt|Kleine kräftige Schritte|Rücken gerade halten'],
  ['treadmill_run', 'Laufband (Laufen)', 'cardio', 'Ausdauer, Beine', 0, 'Laufband Lauftechnik', 'cardio', 'ergo', 'Leichte Steigung von 1 % stellen|Kurze Schritte, aufrechter Oberkörper|Nicht festhalten']
  ,
  // Mobility
  ['hamstring_stretch', 'Beinbeuger dehnen', 'mobility', 'Beinrückseite', 0, 'Beinbeuger dehnen Übung', 'mobi_huefte', '', 'Ferse aufgestellt, Rücken lang|Aus der Hüfte nach vorn neigen|Ruhig atmen, 30 bis 45 Sekunden halten'],
  ['pigeon_pose', 'Taube (Pigeon Pose)', 'mobility', 'Hüfte, Po', 0, 'Pigeon Pose Taube', 'mobi_huefte', '', 'Ein Knie vorn abgewinkelt, anderes Bein nach hinten gestreckt|Oberkörper aufrichten oder nach vorn ablegen|Hüfte bleibt gerade, ruhig atmen'],
  ['shoulder_dislocates', 'Schulterkreisen mit Band', 'mobility', 'Schultern, Brust', 0, 'Shoulder Dislocates Band', 'mobi_ruecken', 'band', 'Band oder Stab breit fassen|Gestreckte Arme von vorn über den Kopf nach hinten führen|Nur so eng, wie es ohne Schmerz geht']
];
EX_MORE.forEach(r => {
  EX[r[0]] = { n: r[1], c: r[2], m: r[3], inc: r[4], yt: r[5], cues: r[8].split('|') };
  ALT[r[0]] = [r[6], r[7]];
});
