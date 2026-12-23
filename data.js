/* Gipfelform – Übungen, Routinen und Trainingsplan
   Alle Inhalte hier anpassbar. Gewichte (kg) sind Startvorschläge, bei Langhantel-Übungen pro Seite (ohne Stange).
*/
'use strict';

/* ---------- Bildquelle ----------
   Fotos: free-exercise-db (github.com/yuhonas/free-exercise-db). Achtung: Die Herkunft/Lizenz der FOTOS
   ist laut Betreiber ungeklärt. Sie werden nur zur Anzeige von GitHub geladen (nicht im eigenen Repo gespeichert)
   und lassen sich in den Einstellungen abschalten. Eigene Skizzen (pics.js) haben Vorrang.
   IMG ordnet einer Übung die Ordner-ID der Datenbank zu (0.jpg = Start, 1.jpg = Ende). */
const IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const IMG = {
  back_squat: 'Barbell_Squat', front_squat: 'Front_Barbell_Squat', rdl: 'Romanian_Deadlift', deadlift: 'Barbell_Deadlift',
  hip_thrust: 'Barbell_Hip_Thrust', bulgarian_split_squat: 'Split_Squat_with_Dumbbells', step_up: 'Dumbbell_Step_Ups',
  reverse_lunge: 'Dumbbell_Rear_Lunge', walking_lunge: 'Dumbbell_Lunges', sl_rdl: 'Kettlebell_One-Legged_Deadlift',
  goblet_squat: 'Goblet_Squat', leg_curl: 'Lying_Leg_Curls',
  db_bench: 'Dumbbell_Bench_Press', incline_db_bench: 'Incline_Dumbbell_Press', push_up: 'Pushups',
  db_shoulder_press: 'Dumbbell_Shoulder_Press', landmine_press: 'Single-Arm_Linear_Jammer', pull_up: 'Pullups',
  lat_pulldown: 'Wide-Grip_Lat_Pulldown', db_row: 'One-Arm_Dumbbell_Row', cable_row: 'Seated_Cable_Rows', face_pull: 'Face_Pull',
  barbell_row: 'Bent_Over_Barbell_Row', back_extension: 'Hyperextensions_Back_Extensions',
  plank: 'Plank', side_plank: 'Side_Bridge', dead_bug: 'Dead_Bug', pallof_press: 'Pallof_Press',
  hanging_knee_raise: 'Knee_Hip_Raise_On_Parallel_Bars', hanging_leg_raise: 'Hanging_Leg_Raise', ab_rollout: 'Ab_Roller',
  cable_woodchop: 'Standing_Cable_Wood_Chop',
  kb_swing: 'One-Arm_Kettlebell_Swings', box_jump: 'Front_Box_Jump', med_ball_slam: 'Overhead_Slam', db_thruster: 'Kettlebell_Thruster',
  broad_jump: 'Standing_Long_Jump', mountain_climber: 'Mountain_Climbers', farmers_walk: 'Farmers_Walk',
  rowing_machine: 'Rowing_Stationary', air_bike: 'Bicycling_Stationary', treadmill_incline_walk: 'Walking_Treadmill', stair_climber: 'Stairmaster',
  calf_raise_standing: 'Standing_Dumbbell_Calf_Raise', calf_raise_seated: 'Seated_Calf_Raise', ankle_circles: 'Ankle_Circles',
  lateral_band_walk: 'Monster_Walk', sl_glute_bridge: 'Single_Leg_Glute_Bridge', calf_foam_roll: 'Calves-SMR',
  cat_cow: 'Cat_Stretch', worlds_greatest_stretch: 'Worlds_Greatest_Stretch', kneeling_hip_flexor_stretch: 'Kneeling_Hip_Flexor',
  childs_pose: 'Childs_Pose', calf_stretch_wall: 'Calf_Stretch_Hands_Against_Wall', deep_squat_hold: 'Bodyweight_Squat',
  leg_swings: 'Front_Leg_Raises', thoracic_foam_roll: 'Rhomboids-SMR', a_skip: 'Fast_Skipping'
};

/* ---------- Kategorien ---------- */
const CATS = {
  kraft: 'Kraft',
  core: 'Rumpf',
  athletik: 'Athletik',
  cardio: 'Ausdauer',
  fuss: 'Fuß & Schienbein',
  mobility: 'Mobility'
};

/* ---------- Übungen ----------
   n = Name, c = Kategorie, m = Muskeln/Nutzen, inc = Steigerung in kg (0 = Körpergewicht),
   yt = YouTube-Suchbegriff, cues = Ausführung */
const EX = {
  // Kraft – Unterkörper
  back_squat: { n: 'Kniebeuge (Langhantel)', c: 'kraft', m: 'Oberschenkel, Po, Rumpf', inc: 2.5, yt: 'Kniebeuge Langhantel richtige Ausführung',
    cues: ['Stange auf dem oberen Rücken, Brust stolz, Bauch fest', 'Ganzer Fuß am Boden: Ferse, Großzehen- und Kleinzehenballen', 'Knie zeigen Richtung Fußspitzen, nicht nach innen kippen', 'Mindestens bis Hüfte auf Kniehöhe, kontrolliert runter, kraftvoll hoch'] },
  front_squat: { n: 'Frontkniebeuge', c: 'kraft', m: 'Oberschenkel vorne, Rumpf', inc: 2.5, yt: 'Front Squat Technik',
    cues: ['Stange auf den vorderen Schultern, Ellbogen hoch', 'Oberkörper bleibt aufrecht', 'Fersen bleiben am Boden'] },
  rdl: { n: 'Rumänisches Kreuzheben', c: 'kraft', m: 'Beinbeuger, Po, unterer Rücken', inc: 2.5, yt: 'Rumänisches Kreuzheben richtig',
    cues: ['Knie leicht gebeugt und fix', 'Hüfte nach hinten schieben, Stange eng am Bein', 'Rücken neutral, runter bis zur Dehnung in den Beinbeugern', 'Hoch durch Po-Anspannung, oben nicht überstrecken'] },
  deadlift: { n: 'Kreuzheben (Langhantel oder Trap-Bar)', c: 'kraft', m: 'Gesamte Rückseite, Griffkraft', inc: 2.5, yt: 'Kreuzheben richtig lernen',
    cues: ['Stange über Fußmitte, Schienbein nah dran', 'Lat anspannen, Rücken neutral', 'Boden wegdrücken, Hüfte und Schultern steigen gleichzeitig', 'Oben Po fest, nicht nach hinten lehnen'] },
  hip_thrust: { n: 'Hip Thrust (Langhantel)', c: 'kraft', m: 'Po, Beinbeuger', inc: 2.5, yt: 'Hip Thrust richtig ausführen',
    cues: ['Schulterblätter auf der Bank, Polster auf der Hüfte', 'Kinn zur Brust, Rippen unten', 'Oben 1 s halten, Po maximal anspannen', 'Schienbeine oben senkrecht'] },
  bulgarian_split_squat: { n: 'Bulgarian Split Squat', c: 'kraft', m: 'Oberschenkel, Po, Balance', inc: 2, yt: 'Bulgarian Split Squat richtig',
    cues: ['Hinterer Fuß auf der Bank', 'Senkrecht absenken, vorderes Knie stabil über dem Fuß', 'Druck über den ganzen vorderen Fuß', 'Oberkörper leicht vor = mehr Po'] },
  step_up: { n: 'Step-up (Kurzhanteln)', c: 'kraft', m: 'Oberschenkel, Po (Kraft für bergauf)', inc: 2, yt: 'Step Up Übung Kurzhanteln',
    cues: ['Ganzer Fuß auf die Box (ca. Kniehöhe)', 'Nur mit dem oberen Bein hochdrücken', 'Knie stabil, nicht nach innen', 'Kontrolliert wieder runter'] },
  box_step_down: { n: 'Exzentrischer Step-down', c: 'kraft', m: 'Oberschenkel vorne, Knie- und Fußstabilität (bergab)', inc: 2, yt: 'eccentric step down exercise knee',
    cues: ['Auf einer Box stehen, ein Bein in der Luft', '3–4 s langsam absenken, bis die Ferse den Boden antippt', 'Knie über dem Fuß, Becken gerade', 'Trainiert genau das Bergabgehen'] },
  reverse_lunge: { n: 'Ausfallschritt rückwärts', c: 'kraft', m: 'Oberschenkel, Po', inc: 2, yt: 'Reverse Lunge Kurzhantel',
    cues: ['Großer Schritt nach hinten', 'Hinteres Knie Richtung Boden', 'Über die vordere Ferse hochdrücken'] },
  walking_lunge: { n: 'Walking Lunges', c: 'kraft', m: 'Oberschenkel, Po, Balance', inc: 2, yt: 'Walking Lunges richtig',
    cues: ['Oberkörper aufrecht', 'Vorderes Knie über dem Fuß', 'Kontrolliert, nicht hüpfen'] },
  sl_rdl: { n: 'Einbeiniges Kreuzheben', c: 'kraft', m: 'Beinbeuger, Po, Fußstabilität', inc: 2, yt: 'Single Leg Romanian Deadlift richtig',
    cues: ['Standbein leicht gebeugt, Fußgewölbe aktiv', 'Becken bleibt parallel zum Boden', 'Hinteres Bein und Oberkörper bilden eine Linie'] },
  goblet_squat: { n: 'Goblet Squat', c: 'kraft', m: 'Oberschenkel, Po, Rumpf', inc: 2, yt: 'Goblet Squat richtig',
    cues: ['Kurzhantel oder Kettlebell vor der Brust', 'Ellbogen zwischen die Knie', 'Tief und aufrecht'] },
  leg_curl: { n: 'Beinbeuger-Maschine', c: 'kraft', m: 'Beinbeuger', inc: 2.5, yt: 'Beinbeuger Maschine richtig',
    cues: ['Hüfte bleibt am Polster', 'Langsam zurück (3 s)'] },
  copenhagen_plank: { n: 'Copenhagen Plank', c: 'kraft', m: 'Adduktoren, seitlicher Rumpf', inc: 0, yt: 'Copenhagen Plank Übung',
    cues: ['Oberes Bein auf der Bank (Knie aufgelegt = leichter, Fuß = schwerer)', 'Körper in einer Linie, Hüfte hoch', 'Halten, ruhig atmen'] },

  // Kraft – Oberkörper
  db_bench: { n: 'Kurzhantel-Bankdrücken', c: 'kraft', m: 'Brust, Schultern, Trizeps', inc: 2, yt: 'Kurzhantel Bankdrücken richtig',
    cues: ['Schulterblätter zusammen und nach unten', 'Ellbogen ca. 45° vom Körper', 'Kontrolliert runter, kraftvoll hoch'] },
  incline_db_bench: { n: 'Schrägbankdrücken (Kurzhanteln)', c: 'kraft', m: 'Obere Brust, Schultern', inc: 2, yt: 'Schrägbankdrücken Kurzhantel',
    cues: ['Bank auf ca. 30°', 'Schulterblätter fixiert', 'Hanteln über der oberen Brust'] },
  push_up: { n: 'Liegestütze', c: 'kraft', m: 'Brust, Schultern, Rumpf', inc: 0, yt: 'Liegestütze richtig',
    cues: ['Körper wie ein Brett', 'Brust Richtung Boden, Ellbogen schräg nach hinten', 'Zu schwer? Hände erhöht auf eine Bank'] },
  db_shoulder_press: { n: 'Schulterdrücken (Kurzhanteln)', c: 'kraft', m: 'Schultern, Trizeps', inc: 2, yt: 'Schulterdrücken Kurzhantel richtig',
    cues: ['Bauch und Po fest, kein Hohlkreuz', 'Hanteln senkrecht über die Schultern drücken', 'Langsam zurück auf Kinnhöhe'] },
  landmine_press: { n: 'Landmine Press (einarmig)', c: 'kraft', m: 'Schultern, Brust, Rumpf', inc: 2.5, yt: 'Landmine Press einarmig',
    cues: ['Stange in einer Ecke/Landmine', 'Schräg nach vorne oben drücken', 'Rumpf stabil, nicht verdrehen'] },
  pull_up: { n: 'Klimmzüge (ggf. mit Band/Maschine)', c: 'kraft', m: 'Rücken (Lat), Bizeps', inc: 0, yt: 'Klimmzüge lernen mit Band',
    cues: ['Aus dem Hang zuerst Schulterblätter nach unten ziehen', 'Brust zur Stange', 'Kontrolliert ablassen', 'Mit Band oder Maschine unterstützen, bis 5 saubere klappen'] },
  lat_pulldown: { n: 'Latzug', c: 'kraft', m: 'Rücken (Lat), Bizeps', inc: 2.5, yt: 'Latzug richtig ausführen',
    cues: ['Brust raus, leicht zurücklehnen', 'Stange zur oberen Brust ziehen', 'Ellbogen nach unten führen'] },
  db_row: { n: 'Kurzhantel-Rudern einarmig', c: 'kraft', m: 'Rücken, hintere Schulter', inc: 2, yt: 'Kurzhantel Rudern einarmig richtig',
    cues: ['Rücken gerade, Hand und Knie auf der Bank', 'Hantel zur Hüfte ziehen', 'Schulter bleibt weg vom Ohr'] },
  cable_row: { n: 'Rudern am Kabel (sitzend)', c: 'kraft', m: 'Mittlerer Rücken', inc: 2.5, yt: 'Rudern am Kabelzug sitzend richtig',
    cues: ['Aufrecht sitzen, Brust raus', 'Griff zum Bauch ziehen, Schulterblätter zusammen', 'Langsam nach vorne lassen'] },
  face_pull: { n: 'Face Pulls', c: 'kraft', m: 'Hintere Schulter, oberer Rücken (Haltung)', inc: 1, yt: 'Face Pulls richtig',
    cues: ['Seil auf Augenhöhe', 'Zum Gesicht ziehen, Hände nach außen drehen', 'Kurz halten, Schulterblätter zusammen'] },
  barbell_row: { n: 'Langhantel-Rudern vorgebeugt', c: 'kraft', m: 'Rücken, hintere Schulter', inc: 2.5, yt: 'Langhantel Rudern vorgebeugt richtig',
    cues: ['Hüfte nach hinten, Oberkörper ca. 45°', 'Rücken neutral', 'Stange zum Bauchnabel ziehen'] },
  back_extension: { n: 'Rückenstrecker (Hyperextension)', c: 'kraft', m: 'Unterer Rücken, Po', inc: 0, yt: 'Hyperextension richtig',
    cues: ['Polster unterhalb der Hüfte', 'Aus der Hüfte beugen, Rücken neutral', 'Oben Po anspannen, nicht überstrecken'] },

  // Rumpf
  plank: { n: 'Unterarmstütz (Plank)', c: 'core', m: 'Bauch, Rumpf', inc: 0, yt: 'Plank richtig ausführen',
    cues: ['Ellbogen unter den Schultern', 'Po und Bauch fest, Becken leicht einrollen', 'Kein Hohlkreuz'] },
  side_plank: { n: 'Seitstütz', c: 'core', m: 'Seitlicher Bauch, Hüfte', inc: 0, yt: 'Seitstütz richtig',
    cues: ['Ellbogen unter der Schulter', 'Körper in einer Linie', 'Hüfte aktiv hochschieben'] },
  dead_bug: { n: 'Dead Bug', c: 'core', m: 'Tiefe Bauchmuskulatur', inc: 0, yt: 'Dead Bug Übung richtig',
    cues: ['Rückenlage, unterer Rücken bleibt am Boden', 'Gegengleich Arm und Bein langsam strecken', 'Ausatmen beim Strecken'] },
  pallof_press: { n: 'Pallof Press', c: 'core', m: 'Anti-Rotation, Rumpfstabilität', inc: 1, yt: 'Pallof Press Übung',
    cues: ['Seitlich zum Kabel/Band stehen', 'Griff vor der Brust nach vorne drücken', 'Nicht verdrehen lassen, 2 s halten'] },
  hanging_knee_raise: { n: 'Knieheben (hängend oder am Barren)', c: 'core', m: 'Unterer Bauch, Hüftbeuger', inc: 0, yt: 'Hanging Knee Raise richtig',
    cues: ['Aktiv hängen, Schultern weg von den Ohren', 'Knie zur Brust, Becken einrollen', 'Ohne Schwung'] },
  hanging_leg_raise: { n: 'Beinheben hängend', c: 'core', m: 'Bauch, Hüftbeuger', inc: 0, yt: 'Hanging Leg Raise richtig',
    cues: ['Gestreckte Beine kontrolliert heben', 'Becken einrollen', 'Langsam ablassen'] },
  ab_rollout: { n: 'Ab Rollout (Rad oder Langhantel)', c: 'core', m: 'Gerader Bauch, Rumpf', inc: 0, yt: 'Ab Wheel Rollout richtig',
    cues: ['Auf den Knien starten', 'Bauch fest, Becken eingerollt', 'Nur so weit rollen, wie der Rücken neutral bleibt'] },
  cable_woodchop: { n: 'Holzhacker am Kabel', c: 'core', m: 'Schräge Bauchmuskeln, Rotation', inc: 1, yt: 'Cable Woodchop richtig',
    cues: ['Rotation aus Hüfte und Rumpf', 'Arme lang', 'Kontrolliert zurück'] },
  bird_dog: { n: 'Bird Dog (Vierfüßlerstand)', c: 'core', m: 'Rückenstrecker, Rumpfstabilität', inc: 0, yt: 'Bird Dog Übung richtig',
    cues: ['Vierfüßlerstand, Rücken neutral', 'Gegengleich Arm und Bein strecken', '2 s halten, Becken bleibt ruhig'] },

  // Athletik
  kb_swing: { n: 'Kettlebell Swing', c: 'athletik', m: 'Po, Beinbeuger, Explosivität', inc: 4, yt: 'Kettlebell Swing richtig',
    cues: ['Hüftbeugung, keine Kniebeuge', 'Explosiv aus der Hüfte, Arme sind nur Seile', 'Oben: Po fest, Körper gestreckt'] },
  box_jump: { n: 'Box Jump (runtersteigen!)', c: 'athletik', m: 'Sprungkraft', inc: 0, yt: 'Box Jump richtig',
    cues: ['Weich und leise auf der Box landen', 'Oben ganz aufrichten', 'RUNTERSTEIGEN, nicht springen (schont die Schienbeine)'] },
  med_ball_slam: { n: 'Medizinball-Slam', c: 'athletik', m: 'Ganzkörper-Power, Bauch', inc: 0, yt: 'Medicine Ball Slam richtig',
    cues: ['Ball über den Kopf, ganz strecken', 'Mit vollem Körpereinsatz auf den Boden schmettern', 'Aus der Hüfte wieder aufnehmen'] },
  wall_ball: { n: 'Wall Balls', c: 'athletik', m: 'Beine, Schultern, Kondition', inc: 0, yt: 'Wall Ball richtig',
    cues: ['Tiefe Kniebeuge mit Ball vor der Brust', 'Aus den Beinen hoch und Ball ans Ziel werfen', 'Fangen und direkt in die nächste Kniebeuge'] },
  db_thruster: { n: 'Thruster (Kurzhanteln oder Kettlebells)', c: 'athletik', m: 'Beine, Schultern, Kondition', inc: 2, yt: 'Dumbbell Thruster richtig',
    cues: ['Kniebeuge mit Hanteln auf den Schultern', 'Schwung aus den Beinen direkt in das Drücken über Kopf', 'Flüssige Bewegung'] },
  burpee: { n: 'Burpees', c: 'athletik', m: 'Ganzkörper, Kondition', inc: 0, yt: 'Burpee richtig',
    cues: ['Hände auf den Boden, Füße nach hinten', 'Brust zum Boden', 'Füße vor, aufrichten, kleiner Sprung (oder nur aufrichten)'] },
  broad_jump: { n: 'Weitsprung aus dem Stand', c: 'athletik', m: 'Explosivkraft', inc: 0, yt: 'Standing Broad Jump Technik',
    cues: ['Arme schwingen, explosiv nach vorne', 'Weich in den Knien landen', 'Landung halten, dann zurückgehen'] },
  mountain_climber: { n: 'Mountain Climber', c: 'athletik', m: 'Rumpf, Kondition', inc: 0, yt: 'Mountain Climber richtig',
    cues: ['Liegestützposition', 'Knie abwechselnd zügig zur Brust', 'Hüfte bleibt unten'] },
  farmers_walk: { n: "Farmer's Walk", c: 'athletik', m: 'Griff, Rumpf, Schultern (Rucksack-Kraft)', inc: 2, yt: 'Farmers Walk richtig',
    cues: ['Schwere Hanteln an der Seite', 'Aufrecht, kurze schnelle Schritte', 'Schultern unten, Bauch fest'] },
  suitcase_carry: { n: 'Suitcase Carry (einseitig)', c: 'athletik', m: 'Seitlicher Rumpf, Griff', inc: 2, yt: 'Suitcase Carry Übung',
    cues: ['Eine Hantel auf einer Seite', 'Nicht zur Seite kippen', 'Ruhig gehen'] },
  pogo_hops: { n: 'Pogo Hops', c: 'fuss', m: 'Sprunggelenk, Achillessehne, Wade (federn)', inc: 0, yt: 'pogo hops exercise ankle',
    cues: ['Kleine, schnelle Sprünge nur aus den Sprunggelenken', 'Knie fast gestreckt, Fußballen', 'Leise landen. Nur bei Schienbein-Ampel grün!'] },

  // Ausdauergeräte
  rowing_machine: { n: 'Rudergerät', c: 'cardio', m: 'Ausdauer, Rücken, Beine (schont die Schienbeine)', inc: 0, yt: 'Rudergerät richtige Technik',
    cues: ['Reihenfolge: Beine, dann Oberkörper, dann Arme', 'Zurück in umgekehrter Reihenfolge', 'Rücken gerade'] },
  air_bike: { n: 'Air Bike (oder Ergometer)', c: 'cardio', m: 'Ausdauer, Ganzkörper (stoßfrei)', inc: 0, yt: 'Air Bike Training',
    cues: ['Sattel so, dass das Knie unten leicht gebeugt ist', 'Arme und Beine arbeiten zusammen', 'Gleichmäßig atmen'] },
  ski_erg: { n: 'SkiErg', c: 'cardio', m: 'Ausdauer, Oberkörper, Rumpf', inc: 0, yt: 'SkiErg Technik',
    cues: ['Arme hoch, aus Hüfte und Bauch nach unten ziehen', 'Leicht in die Knie gehen', 'Rhythmisch'] },
  treadmill_incline_walk: { n: 'Laufband: Gehen mit Steigung', c: 'cardio', m: 'Bergausdauer, Waden, Po', inc: 0, yt: 'incline treadmill walking',
    cues: ['10–15 % Steigung, zügig gehen', 'Nicht am Geländer festhalten', 'Optional mit Rucksack (5–8 kg)'] },
  stair_climber: { n: 'Treppensteiger', c: 'cardio', m: 'Bergausdauer, Beine, Po', inc: 0, yt: 'Stair Climber Training',
    cues: ['Aufrecht, nicht aufstützen', 'Ganzer Fuß auf die Stufe', 'Gleichmäßiges Tempo'] },
  cross_trainer: { n: 'Crosstrainer / Rad', c: 'cardio', m: 'Grundlagenausdauer ohne Stoßbelastung', inc: 0, yt: 'Crosstrainer richtig',
    cues: ['Ersatz fürs Laufen, wenn die Schienbeine meckern', 'Gleiche Zeit, gleiche Pulszone wie der geplante Lauf'] },

  // Fuß & Schienbein
  short_foot: { n: 'Kurzer Fuß (Short Foot)', c: 'fuss', m: 'Fußgewölbe, kleine Fußmuskeln', inc: 0, yt: 'Kurzer Fuß Übung Fußgewölbe',
    cues: ['Barfuß, Zehen bleiben lang und entspannt', 'Großzehenballen Richtung Ferse ziehen: das Gewölbe hebt sich', '5 s halten, lösen. Erst sitzend, dann stehend, dann einbeinig'] },
  toe_yoga: { n: 'Zehen-Yoga', c: 'fuss', m: 'Zehenmuskeln, Fußkontrolle', inc: 0, yt: 'toe yoga exercise',
    cues: ['Großzehe heben, die anderen bleiben am Boden', 'Dann umgekehrt: Großzehe unten, die anderen heben', 'Langsam und kontrolliert'] },
  towel_scrunch: { n: 'Handtuch greifen', c: 'fuss', m: 'Zehenbeuger, Fußgewölbe', inc: 0, yt: 'towel scrunch exercise foot',
    cues: ['Handtuch mit den Zehen zu dir heranziehen', 'Ferse bleibt am Boden'] },
  heel_toe_walk: { n: 'Fersengang & Zehenspitzengang', c: 'fuss', m: 'Schienbeinmuskel, Wade, Fußstabilität', inc: 0, yt: 'Fersengang Zehenspitzengang Übung',
    cues: ['Fersengang: Fußspitzen hoch, nur auf den Fersen gehen', 'Zehenspitzengang: ganz hoch auf die Ballen', 'Aufrecht, kleine Schritte'] },
  calf_raise_standing: { n: 'Wadenheben stehend (einbeinig)', c: 'fuss', m: 'Wade (Gastrocnemius), Fuß, Achillessehne', inc: 2, yt: 'Wadenheben einbeinig richtig',
    cues: ['Auf einer Stufe, Ferse hängt frei', 'Langsam: 3 s hoch, oben 1 s halten, 3 s runter', 'Knie gestreckt, Druck über den Großzehenballen'] },
  calf_raise_seated: { n: 'Wadenheben sitzend (Soleus)', c: 'fuss', m: 'Schollenmuskel (Soleus) – wichtigster Muskel gegen Schienbeinkantenschmerz', inc: 2.5, yt: 'seated calf raise soleus',
    cues: ['Maschine oder schwere Kurzhantel auf den Knien', 'Knie 90° gebeugt', 'Voller Bewegungsumfang, langsam'] },
  calf_raise_ball: { n: 'Wadenheben mit Ball zwischen den Fersen', c: 'fuss', m: 'Tibialis posterior (stützt das Fußgewölbe)', inc: 0, yt: 'calf raise ball between heels tibialis posterior',
    cues: ['Kleinen Ball oder Block zwischen die Fersen klemmen', 'Hochdrücken und den Ball dabei festhalten', 'Fersen bleiben zusammen, Gewölbe hoch'] },
  tibialis_raise: { n: 'Tibialis-Heben (Fußspitzen hoch)', c: 'fuss', m: 'Vorderer Schienbeinmuskel', inc: 0, yt: 'Tibialis Raise an der Wand',
    cues: ['Mit dem Rücken an die Wand lehnen, Füße ca. 30 cm vor der Wand', 'Fußspitzen so weit wie möglich hochziehen', 'Langsam absenken'] },
  band_inversion: { n: 'Fuß-Inversion mit Band', c: 'fuss', m: 'Tibialis posterior, Fußinnenseite', inc: 0, yt: 'Tibialis posterior Übung Theraband Inversion',
    cues: ['Sitzend, Band um den Vorfuß, Zug von außen', 'Fuß gegen das Band nach innen-oben drehen', 'Bewegung nur im Fuß, nicht im Knie'] },
  single_leg_balance: { n: 'Einbeinstand', c: 'fuss', m: 'Fußgelenk-Stabilität, Koordination', inc: 0, yt: 'Einbeinstand Übung Sprunggelenk',
    cues: ['Fußgewölbe aktiv (kurzer Fuß)', 'Knie leicht gebeugt, Becken gerade', 'Steigerung: Augen zu, weiche Unterlage, Ball werfen'] },
  knee_to_wall: { n: 'Knie zur Wand (Sprunggelenk-Mobi)', c: 'fuss', m: 'Beweglichkeit Sprunggelenk', inc: 0, yt: 'knee to wall ankle mobility',
    cues: ['Fuß eine Handbreit vor der Wand', 'Knie über den zweiten Zeh Richtung Wand schieben', 'Ferse bleibt am Boden'] },
  ankle_circles: { n: 'Fußkreisen', c: 'fuss', m: 'Sprunggelenk', inc: 0, yt: 'Fußkreisen Übung',
    cues: ['Große, langsame Kreise', 'In beide Richtungen'] },
  lateral_band_walk: { n: 'Seitliches Gehen mit Band', c: 'fuss', m: 'Hüftabduktoren (stabilisiert die Beinachse)', inc: 0, yt: 'Lateral Band Walk richtig',
    cues: ['Band über den Knien oder an den Füßen', 'Leicht in die Knie, Spannung halten', 'Seitliche Schritte, Knie nicht nach innen'] },
  clamshell: { n: 'Clamshell (Muschel)', c: 'fuss', m: 'Hüfte (Gluteus medius)', inc: 0, yt: 'Clamshell Übung richtig',
    cues: ['Seitlage, Knie gebeugt, Band über den Knien', 'Oberes Knie öffnen, Becken bleibt ruhig'] },
  sl_glute_bridge: { n: 'Einbeinige Beckenhebung', c: 'fuss', m: 'Po, Beinbeuger, Beckenstabilität', inc: 0, yt: 'einbeinige Glute Bridge',
    cues: ['Rückenlage, ein Bein gestreckt', 'Becken gerade hochdrücken', 'Oben 2 s halten'] },
  calf_foam_roll: { n: 'Faszienrolle Wade', c: 'fuss', m: 'Wade, Soleus (Lockerung)', inc: 0, yt: 'Faszienrolle Wade',
    cues: ['Langsam rollen, Druckpunkte kurz halten', 'NICHT direkt auf der schmerzenden Schienbeinkante rollen'] },

  // Mobility
  cat_cow: { n: 'Katze-Kuh', c: 'mobility', m: 'Wirbelsäule, Rücken', inc: 0, yt: 'Katze Kuh Übung',
    cues: ['Vierfüßlerstand', 'Ausatmen: Rücken rund. Einatmen: Brust raus, Blick nach vorne', 'Langsam, Wirbel für Wirbel'] },
  open_book: { n: 'Open Book (BWS-Rotation)', c: 'mobility', m: 'Brustwirbelsäule, Brust', inc: 0, yt: 'Open Book Übung Brustwirbelsäule',
    cues: ['Seitlage, Knie 90° angewinkelt', 'Oberen Arm wie ein Buch nach hinten aufklappen', 'Blick folgt der Hand, Knie bleiben zusammen'] },
  thread_the_needle: { n: 'Thread the Needle', c: 'mobility', m: 'Brustwirbelsäule, Schultern (Verspannungen)', inc: 0, yt: 'Thread the Needle Übung',
    cues: ['Vierfüßlerstand', 'Einen Arm unter dem Körper durchfädeln', 'Dann weit nach oben aufdrehen'] },
  worlds_greatest_stretch: { n: "World's Greatest Stretch", c: 'mobility', m: 'Hüfte, Brustwirbelsäule, Beinbeuger', inc: 0, yt: 'Worlds Greatest Stretch',
    cues: ['Tiefer Ausfallschritt, Hände innen neben dem Fuß', 'Ellbogen Richtung Knöchel', 'Arm nach oben aufdrehen'] },
  hip_90_90: { n: '90/90 Hüftmobilisation', c: 'mobility', m: 'Hüftrotation', inc: 0, yt: '90 90 Hip Stretch',
    cues: ['Beide Beine 90° gebeugt am Boden', 'Aufrecht sitzen', 'Langsam die Seiten wechseln'] },
  kneeling_hip_flexor_stretch: { n: 'Hüftbeuger-Dehnung (kniend)', c: 'mobility', m: 'Hüftbeuger, Oberschenkel vorne', inc: 0, yt: 'Hüftbeuger dehnen kniend',
    cues: ['Halbkniestand', 'Becken einrollen, Po anspannen', 'Leicht nach vorne schieben'] },
  childs_pose: { n: 'Kindhaltung', c: 'mobility', m: 'Rücken, Lat', inc: 0, yt: 'Kindhaltung Yoga',
    cues: ['Po zu den Fersen, Arme lang nach vorne', 'Tief in den Rücken atmen'] },
  calf_stretch_wall: { n: 'Wadendehnung an der Wand', c: 'mobility', m: 'Wade (Gastrocnemius)', inc: 0, yt: 'Wadendehnung Wand',
    cues: ['Hinteres Bein gestreckt, Ferse am Boden', 'Hüfte nach vorne'] },
  soleus_stretch: { n: 'Soleus-Dehnung (Knie gebeugt)', c: 'mobility', m: 'Schollenmuskel', inc: 0, yt: 'Soleus Dehnung',
    cues: ['Wie Wadendehnung, aber hinteres Knie beugen', 'Ferse bleibt am Boden'] },
  deep_squat_hold: { n: 'Tiefe Hocke halten', c: 'mobility', m: 'Hüfte, Sprunggelenk, Rücken', inc: 0, yt: 'tiefe Hocke Mobility',
    cues: ['So tief wie möglich, Fersen unten', 'Ellbogen drücken die Knie leicht nach außen', 'Ggf. an etwas festhalten'] },
  leg_swings: { n: 'Beinpendel', c: 'mobility', m: 'Hüfte (Aufwärmen)', inc: 0, yt: 'Leg Swings Aufwärmen',
    cues: ['An einer Wand festhalten', 'Vor/zurück und seitlich pendeln', 'Locker, nicht reißen'] },
  thoracic_foam_roll: { n: 'Faszienrolle oberer Rücken', c: 'mobility', m: 'Brustwirbelsäule, Rückenverspannungen', inc: 0, yt: 'Faszienrolle oberer Rücken',
    cues: ['Rolle quer unter dem oberen Rücken', 'Hände am Hinterkopf, Po am Boden oder leicht angehoben', 'Langsam rollen, über der Rolle nach hinten strecken'] },
  a_skip: { n: 'Skippings (A-Skip)', c: 'mobility', m: 'Laufkoordination, Fußaufsatz', inc: 0, yt: 'A Skip Lauf ABC',
    cues: ['Knie hoch, aktiv unter dem Körper aufsetzen', 'Kurzer Bodenkontakt auf dem Vorfuß', 'Arme schwingen mit'] }
};

/* ---------- Routinen (Vorher/Nachher/Täglich) ----------
   d = Dosierung: Text oder {Phase: Text} (gilt ab dieser Phase) ; ab = ab Phase X ; sec = Dauer für den geführten Timer */
const ROUTINES = {
  gym_pre: {
    name: 'Fuß-Aktivierung (vorher)', min: 9,
    info: 'Weckt Fußgewölbe, Sprunggelenk und Hüfte, bevor die Last kommt.',
    items: [
      { ex: 'rowing_machine', d: '4 min locker (Rudern, Crosstrainer oder SkiErg)' },
      { ex: 'short_foot', d: '2 × 6 × 5 s halten je Fuß' },
      { ex: 'toe_yoga', d: '2 × 10' },
      { ex: 'heel_toe_walk', d: '2 × 20 m Fersengang + 2 × 20 m Zehenspitzengang' },
      { ex: 'knee_to_wall', d: '10 je Seite' },
      { ex: 'single_leg_balance', d: { 1: '2 × 30 s je Bein', 2: '2 × 30 s je Bein, Augen zu', 3: '2 × 30 s je Bein auf weicher Unterlage' } },
      { ex: 'lateral_band_walk', d: '2 × 10 Schritte je Richtung' },
      { ex: 'pogo_hops', d: '2 × 20 (nur bei Ampel grün)', ab: 3 }
    ]
  },
  gym_post: {
    name: 'Schienbein-Kraft (nachher)', min: 10,
    info: 'Kraft für Wade, Soleus und Tibialis: die Muskeln, die das Schienbein beim Laufen entlasten.',
    items: [
      { ex: 'calf_raise_standing', d: { 1: '3 × 12 je Bein, 3 s hoch / 3 s runter', 2: '3 × 10 je Bein mit Kurzhantel (8–12 kg)', 3: '4 × 8 je Bein, schwer' } },
      { ex: 'calf_raise_seated', d: { 1: '3 × 15', 2: '3 × 12, schwerer', 3: '4 × 10, schwer' } },
      { ex: 'calf_raise_ball', d: '2 × 15' },
      { ex: 'tibialis_raise', d: { 1: '2 × 20', 3: '3 × 20, langsam' } },
      { ex: 'band_inversion', d: '2 × 15 je Fuß' }
    ]
  },
  run_pre: {
    name: 'Lauf-Aktivierung (vorher)', min: 5,
    items: [
      { ex: 'ankle_circles', d: '10 je Richtung und Fuß' },
      { ex: 'leg_swings', d: '10 vor/zurück + 10 seitlich je Bein' },
      { ex: 'short_foot', d: '6 × 5 s je Fuß' },
      { ex: 'calf_raise_standing', d: '15 beidbeinig, zügig' },
      { ex: 'a_skip', d: '2 × 15 m' }
    ]
  },
  run_post: {
    name: 'Lauf-Ausklang (nachher)', min: 6,
    items: [
      { ex: 'calf_stretch_wall', d: '2 × 30 s je Bein' },
      { ex: 'soleus_stretch', d: '2 × 30 s je Bein' },
      { ex: 'calf_foam_roll', d: '60 s je Seite (nicht auf die Schienbeinkante)' },
      { ex: 'toe_yoga', d: '1 × 10' },
      { ex: 'kneeling_hip_flexor_stretch', d: '30 s je Seite' }
    ]
  },
  daily_a: {
    name: 'Täglich A: Fuß & Hüfte', min: 5, guided: true,
    items: [
      { ex: 'short_foot', d: '1 min (abwechselnd je Fuß)', sec: 60 },
      { ex: 'toe_yoga', d: '1 min', sec: 60 },
      { ex: 'single_leg_balance', d: '1 min (30 s je Bein, z. B. beim Zähneputzen)', sec: 60 },
      { ex: 'knee_to_wall', d: '1 min (abwechselnd)', sec: 60 },
      { ex: 'hip_90_90', d: '1 min', sec: 60 }
    ]
  },
  daily_b: {
    name: 'Täglich B: Rücken & Mobility', min: 5, guided: true,
    items: [
      { ex: 'cat_cow', d: '1 min', sec: 60 },
      { ex: 'open_book', d: '1 min (30 s je Seite)', sec: 60 },
      { ex: 'thread_the_needle', d: '1 min (30 s je Seite)', sec: 60 },
      { ex: 'calf_raise_standing', d: '1 min langsam (beidbeinig)', sec: 60 },
      { ex: 'kneeling_hip_flexor_stretch', d: '1 min (30 s je Seite)', sec: 60 }
    ]
  },
  daily_c: {
    name: 'Täglich C: Rücken lösen', min: 5, guided: true,
    items: [
      { ex: 'thoracic_foam_roll', d: '1 min', sec: 60 },
      { ex: 'worlds_greatest_stretch', d: '1 min (abwechselnd)', sec: 60 },
      { ex: 'bird_dog', d: '1 min', sec: 60 },
      { ex: 'deep_squat_hold', d: '1 min', sec: 60 },
      { ex: 'childs_pose', d: '1 min', sec: 60 }
    ]
  }
};
const DAILY_ROTATION = ['daily_a', 'daily_b', 'daily_c'];

/* ---------- Phasen ---------- */
const PHASES = [
  { n: 1, name: 'Fundament', from: 1, to: 4,
    goal: 'Technik, Grundkraft, Schienbein belastbar machen. Laufen nur schmerzarm und locker. VO2max-Reize auf Rudergerät, Crosstrainer oder SkiErg, das schont die Schienbeine.' },
  { n: 2, name: 'Kraft & Motor', from: 5, to: 12,
    goal: 'Schwerere Grundübungen (5 × 5), erste Sprünge, Laufumfang langsam steigern. Intervalle auf dem Ergometer, ab Woche 9 erste kurze Lauf-Intervalle.' },
  { n: 3, name: 'Power & Laufaufbau', from: 13, to: 20,
    goal: 'Sprungkraft, Kraft halten, VO2max-Intervalle draußen, lange Läufe bis 90 min (Basis für einen Halbmarathon).' },
  { n: 4, name: 'Berg & Sommer', from: 21, to: 999,
    goal: 'Draußen-Saison: Bergtouren, ab und zu Berglauf, 1–2× Kraft-Erhalt. Intervalle und Schwellenläufe halten die VO2max oben. Ab Woche 29 wiederholt sich der 4-Wochen-Zyklus.' }
];
const TEST_WEEKS = [4, 12, 20, 28];

/* ---------- Studio-Einheiten ----------
   Block-Typen: routine | strength | metcon | cardio | outdoor
   Item: ex, s = Sätze, r = Wdh. ("8-10", "8/Seite", "30 s"), kg = Startvorschlag, rest = Pause (s), note */
const GYM = {
  1: {
    gymA: { title: 'Tag A: Beine & Drücken', focus: 'Kniebeuge, einbeinige Kraft, Oberkörper drücken, EMOM', min: 75, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'strength', name: 'Power', items: [ { ex: 'db_snatch', s: 3, r: '6/Seite', kg: 8, rest: 60, note: 'Explosiv aus der Hüfte, voller Körpereinsatz' } ] },
      { t: 'strength', name: 'Hauptübung', items: [ { ex: 'back_squat', s: 4, r: '8-10', kg: 15, rest: 120, note: 'RIR 2: 2 Wiederholungen im Tank lassen' } ] },
      { t: 'strength', name: 'Supersatz B', ss: true, items: [
        { ex: 'bulgarian_split_squat', s: 3, r: '8-10/Seite', kg: 8, rest: 45, note: 'kg je Hand' },
        { ex: 'db_bench', s: 3, r: '10-12', kg: 16, rest: 75, note: 'kg je Hand' } ] },
      { t: 'strength', name: 'Supersatz C', ss: true, items: [
        { ex: 'db_shoulder_press', s: 3, r: '10-12', kg: 8, rest: 45, note: 'kg je Hand' },
        { ex: 'dead_bug', s: 3, r: '8/Seite', rest: 45 } ] },
      { t: 'metcon', name: 'Conditioning: EMOM 12 min', desc: 'Jede volle Minute startet die nächste Station (4 Runden). Die Restzeit der Minute ist Pause.',
        timer: { mode: 'emom', interval: 60, rounds: 12, stations: ['12 Kettlebell Swings', '10 Thruster', '10 Kalorien Rudern'] },
        items: [ { ex: 'kb_swing', r: '12 (16 kg)' }, { ex: 'db_thruster', r: '10 (2 × 6 kg)' }, { ex: 'rowing_machine', r: '10 kcal' } ] },
      { t: 'strength', name: 'Rumpf', items: [ { ex: 'pallof_press', s: 2, r: '10/Seite', rest: 30 } ] },
      { t: 'routine', id: 'gym_post' }
    ] },
    gymB: { title: 'Tag B: Hüfte, Ziehen & VO2max', focus: 'Kreuzheben, Po, Rücken, 4 × 4 min Intervalle am Gerät', min: 75, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'strength', name: 'Power', items: [ { ex: 'kb_swing', s: 3, r: '12', kg: 16, rest: 60 } ] },
      { t: 'strength', name: 'Hauptübung', items: [ { ex: 'rdl', s: 4, r: '8-10', kg: 20, rest: 120 } ] },
      { t: 'strength', name: 'Supersatz B', ss: true, items: [
        { ex: 'hip_thrust', s: 3, r: '10-12', kg: 10, rest: 45 },
        { ex: 'lat_pulldown', s: 3, r: '8-10', kg: 30, rest: 75, note: 'Alternativ Klimmzug mit Band' } ] },
      { t: 'strength', name: 'Supersatz C', ss: true, items: [
        { ex: 'db_row', s: 3, r: '10-12/Seite', kg: 14, rest: 45 },
        { ex: 'side_plank', s: 3, r: '30 s/Seite', rest: 45 } ] },
      { t: 'cardio', name: 'VO2max: 4 × 4 min hart', vo2: true,
        desc: 'Rudergerät, Crosstrainer oder SkiErg (auch abwechselnd). Arbeitsphase hart: ab Minute 2 bei 90–95 % HFmax (Zone 5). Pause 3 min ganz locker. Woche 1: 3 Runden, danach 4.',
        timer: { mode: 'interval', work: 240, rest: 180, rounds: 4, prep: 10, stations: ['Hart (Z5)'] } },
      { t: 'routine', id: 'gym_post' }
    ] },
    gymC: { title: 'Tag C: Athletik-Zirkel & Berg', focus: 'Zirkel 40/20, Bergkraft, Rumpf, Steigungs-Gehen', min: 70, optional: true, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'metcon', name: 'Zirkel 40/20 × 3 Runden', desc: '40 s Arbeit, 20 s Wechsel, 6 Stationen, 1 min Pause nach jeder Runde.',
        timer: { mode: 'interval', work: 40, rest: 20, rounds: 3, roundRest: 60, prep: 10, stations: ['Goblet Squat', 'Liegestütze', 'Kettlebell Swing', 'Step-ups', 'Kurzhantel-Rudern', 'Mountain Climber'] },
        items: [ { ex: 'goblet_squat', r: '16 kg' }, { ex: 'push_up', r: '' }, { ex: 'kb_swing', r: '16 kg' }, { ex: 'step_up', r: 'abwechselnd' }, { ex: 'db_row', r: 'abwechselnd' }, { ex: 'mountain_climber', r: '' } ] },
      { t: 'strength', name: 'Berg-Kraft', items: [
        { ex: 'step_up', s: 3, r: '10/Seite', kg: 6, rest: 45, note: 'kg je Hand' },
        { ex: 'box_step_down', s: 3, r: '8/Seite', rest: 45, note: '3–4 s absenken' },
        { ex: 'farmers_walk', s: 3, r: '40 m', kg: 16, rest: 60, note: 'kg je Hand' } ] },
      { t: 'strength', name: 'Rumpf', items: [
        { ex: 'hanging_knee_raise', s: 3, r: '8-12', rest: 45 },
        { ex: 'bird_dog', s: 2, r: '8/Seite', rest: 30 } ] },
      { t: 'cardio', name: 'Berg-Ausdauer: 20 min Steigung', desc: 'Laufband 10–15 % Steigung, zügig gehen in Zone 2. Belastet die Schienbeine kaum.', ex: 'treadmill_incline_walk' },
      { t: 'routine', id: 'gym_post' }
    ] }
  },

  2: {
    gymA: { title: 'Tag A: Beine & Drücken (Kraft)', focus: 'Kniebeuge 5 × 5, Box Jumps, Schrägbank, AMRAP', min: 75, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'strength', name: 'Power', items: [ { ex: 'box_jump', s: 4, r: '4', rest: 60, note: 'Runtersteigen! Ampel gelb/rot: stattdessen Kettlebell Swings' } ] },
      { t: 'strength', name: 'Hauptübung', items: [ { ex: 'back_squat', s: 5, r: '5', kg: 17.5, rest: 150, note: 'RIR 1–2' } ] },
      { t: 'strength', name: 'Supersatz B', ss: true, items: [
        { ex: 'bulgarian_split_squat', s: 3, r: '8/Seite', kg: 10, rest: 45, note: 'kg je Hand' },
        { ex: 'incline_db_bench', s: 4, r: '8', kg: 14, rest: 75, note: 'kg je Hand' } ] },
      { t: 'strength', name: 'Supersatz C', ss: true, items: [
        { ex: 'landmine_press', s: 3, r: '8/Seite', kg: 10, rest: 45, note: 'Zusatzgewicht an der Stange' },
        { ex: 'hanging_knee_raise', s: 3, r: '10-12', rest: 45 } ] },
      { t: 'metcon', name: 'Conditioning: AMRAP 12 min', desc: 'So viele Runden wie möglich in 12 min. Runden zählen und als Ergebnis eintragen.',
        timer: { mode: 'amrap', minutes: 12 },
        items: [ { ex: 'db_thruster', r: '10 (2 × 8 kg)' }, { ex: 'step_up', r: '10 (abwechselnd)' }, { ex: 'rowing_machine', r: '10 kcal' } ] },
      { t: 'strength', name: 'Rumpf', items: [ { ex: 'ab_rollout', s: 3, r: '6-10', rest: 45 } ] },
      { t: 'routine', id: 'gym_post' }
    ] },
    gymB: { title: 'Tag B: Hüfte, Ziehen & VO2max', focus: 'Kreuzheben 5 × 5, Klimmzüge, 6 × 3 min Intervalle', min: 75, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'strength', name: 'Power', items: [ { ex: 'kb_swing', s: 4, r: '10', kg: 20, rest: 60 } ] },
      { t: 'strength', name: 'Hauptübung', items: [ { ex: 'deadlift', s: 5, r: '5', kg: 22.5, rest: 150, note: 'Trap-Bar oder Langhantel' } ] },
      { t: 'strength', name: 'Supersatz B', ss: true, items: [
        { ex: 'hip_thrust', s: 4, r: '8', kg: 15, rest: 45 },
        { ex: 'pull_up', s: 4, r: '5-8', rest: 75, note: 'Mit Band/Maschine, wenn nötig' } ] },
      { t: 'strength', name: 'Supersatz C', ss: true, items: [
        { ex: 'cable_row', s: 3, r: '10-12', kg: 35, rest: 45 },
        { ex: 'face_pull', s: 3, r: '15', kg: 10, rest: 45 } ] },
      { t: 'strength', name: 'Rücken', items: [ { ex: 'back_extension', s: 2, r: '12-15', rest: 45 } ] },
      { t: 'cardio', name: 'VO2max: 6 × 3 min hart', vo2: true,
        desc: 'Rudergerät, Crosstrainer oder SkiErg. 3 min bei 90–95 % HFmax, 2 min locker. Alternative: 2 × (10 × 30 s hart / 30 s locker), dazwischen 3 min Pause.',
        timer: { mode: 'interval', work: 180, rest: 120, rounds: 6, prep: 10, stations: ['Hart (Z5)'] } },
      { t: 'routine', id: 'gym_post' }
    ] },
    gymC: { title: 'Tag C: Athletik-Zirkel & Berg', focus: 'Zirkel 45/15, Bergkraft mit Gewicht, Rucksack-Steigung', min: 75, optional: true, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'metcon', name: 'Zirkel 45/15 × 4 Runden', desc: '45 s Arbeit, 15 s Wechsel, 6 Stationen, 1 min Pause nach jeder Runde.',
        timer: { mode: 'interval', work: 45, rest: 15, rounds: 4, roundRest: 60, prep: 10, stations: ['Goblet Squat', 'Liegestütze', 'Kettlebell Swing', 'Walking Lunges', 'Kurzhantel-Rudern', 'Burpees'] },
        items: [ { ex: 'goblet_squat', r: '' }, { ex: 'push_up', r: '' }, { ex: 'kb_swing', r: '' }, { ex: 'walking_lunge', r: '' }, { ex: 'db_row', r: '' }, { ex: 'burpee', r: '' } ] },
      { t: 'strength', name: 'Berg-Kraft', items: [
        { ex: 'step_up', s: 3, r: '8/Seite', kg: 10, rest: 45, note: 'kg je Hand' },
        { ex: 'box_step_down', s: 3, r: '8/Seite', kg: 0, rest: 45, note: 'Optional mit Kurzhanteln' },
        { ex: 'copenhagen_plank', s: 3, r: '20 s/Seite', rest: 30 },
        { ex: 'suitcase_carry', s: 3, r: '30 m/Seite', kg: 20, rest: 45 } ] },
      { t: 'strength', name: 'Rumpf', items: [ { ex: 'cable_woodchop', s: 3, r: '10/Seite', kg: 10, rest: 30 } ] },
      { t: 'cardio', name: 'Berg-Ausdauer: 25 min Steigung mit Rucksack', desc: 'Laufband 12–15 % Steigung, Rucksack 5–8 kg, Zone 2.', ex: 'treadmill_incline_walk' },
      { t: 'routine', id: 'gym_post' }
    ] }
  },

  3: {
    gymA: { title: 'Tag A: Beine, Power & Drücken', focus: 'Sprünge, schwere Kniebeuge, Ausfallschritte, For Time', min: 75, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'strength', name: 'Power', items: [
        { ex: 'box_jump', s: 4, r: '3', rest: 60, note: 'Höhere Box, runtersteigen' },
        { ex: 'broad_jump', s: 3, r: '3', rest: 60, note: 'Weich landen, nur bei Ampel grün' } ] },
      { t: 'strength', name: 'Hauptübung', items: [ { ex: 'back_squat', s: 4, r: '4-6', kg: 20, rest: 180 } ] },
      { t: 'strength', name: 'Supersatz B', ss: true, items: [
        { ex: 'reverse_lunge', s: 3, r: '6-8/Seite', kg: 12, rest: 45, note: 'kg je Hand' },
        { ex: 'db_bench', s: 4, r: '6-8', kg: 18, rest: 75, note: 'kg je Hand' } ] },
      { t: 'strength', name: 'Supersatz C', ss: true, items: [
        { ex: 'db_shoulder_press', s: 3, r: '8', kg: 10, rest: 45 },
        { ex: 'hanging_leg_raise', s: 3, r: '6-10', rest: 45 } ] },
      { t: 'metcon', name: 'For Time: 21-15-9', desc: '21-15-9 Wiederholungen von Thrustern und Kettlebell Swings, so schnell wie möglich (Zeitlimit 10 min). Zeit eintragen.',
        timer: { mode: 'stopwatch', cap: 10 },
        items: [ { ex: 'db_thruster', r: '21-15-9 (2 × 8 kg)' }, { ex: 'kb_swing', r: '21-15-9 (16–20 kg)' } ] },
      { t: 'routine', id: 'gym_post' }
    ] },
    gymB: { title: 'Tag B: Hüfte, Ziehen & Schwelle', focus: 'Schweres Kreuzheben, einbeinig, Klimmzüge, Tempo am Gerät', min: 75, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'strength', name: 'Power', items: [ { ex: 'kb_swing', s: 4, r: '10', kg: 20, rest: 60 } ] },
      { t: 'strength', name: 'Hauptübung', items: [ { ex: 'deadlift', s: 4, r: '4', kg: 27.5, rest: 180 } ] },
      { t: 'strength', name: 'Supersatz B', ss: true, items: [
        { ex: 'sl_rdl', s: 3, r: '8/Seite', kg: 16, rest: 45 },
        { ex: 'pull_up', s: 4, r: '4-8', rest: 75 } ] },
      { t: 'strength', name: 'Supersatz C', ss: true, items: [
        { ex: 'barbell_row', s: 3, r: '8', kg: 10, rest: 45 },
        { ex: 'pallof_press', s: 3, r: '10/Seite', rest: 45 } ] },
      { t: 'cardio', name: 'Schwelle: 3 × 6 min', desc: 'Rudergerät oder SkiErg in Zone 4 (zügig, gerade noch kontrolliert), 2 min locker. Die harten VO2max-Intervalle laufen jetzt draußen.',
        timer: { mode: 'interval', work: 360, rest: 120, rounds: 3, prep: 10, stations: ['Zügig (Z4)'] } },
      { t: 'routine', id: 'gym_post' }
    ] },
    gymC: { title: 'Tag C: Athletik & Berg', focus: 'Zirkel 40/20, schwere Bergkraft, Treppensteiger', min: 75, optional: true, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'metcon', name: 'Zirkel 40/20 × 4 Runden', desc: '40 s Arbeit, 20 s Wechsel, 6 Stationen, 1 min Pause nach jeder Runde.',
        timer: { mode: 'interval', work: 40, rest: 20, rounds: 4, roundRest: 60, prep: 10, stations: ['Thruster', 'Box Jump (runtersteigen)', 'Rudergerät', 'Walking Lunges', 'Mountain Climber', 'Unterarmstütz'] },
        items: [ { ex: 'db_thruster', r: '' }, { ex: 'box_jump', r: '' }, { ex: 'rowing_machine', r: '' }, { ex: 'walking_lunge', r: '' }, { ex: 'mountain_climber', r: '' }, { ex: 'plank', r: '' } ] },
      { t: 'strength', name: 'Berg-Kraft', items: [
        { ex: 'step_up', s: 4, r: '8/Seite', kg: 12, rest: 60, note: 'kg je Hand' },
        { ex: 'box_step_down', s: 3, r: '10/Seite', rest: 45 },
        { ex: 'walking_lunge', s: 3, r: '20 Schritte', kg: 8, rest: 60 },
        { ex: 'farmers_walk', s: 3, r: '50 m', kg: 20, rest: 60 } ] },
      { t: 'cardio', name: 'Treppensteiger 20 min', desc: 'Zone 2–3, gleichmäßig.', ex: 'stair_climber' },
      { t: 'routine', id: 'gym_post' }
    ] }
  },

  4: {
    gymA: { title: 'Kraft-Erhalt (Ganzkörper)', focus: 'Kurz und schwer: Kraft halten in der Draußen-Saison', min: 60, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'strength', name: 'Hauptübungen', items: [
        { ex: 'back_squat', s: 3, r: '5', kg: 20, rest: 150 },
        { ex: 'rdl', s: 3, r: '6', kg: 25, rest: 120 } ] },
      { t: 'strength', name: 'Supersatz B', ss: true, items: [
        { ex: 'step_up', s: 3, r: '8/Seite', kg: 12, rest: 45 },
        { ex: 'pull_up', s: 3, r: '4-8', rest: 60 } ] },
      { t: 'strength', name: 'Supersatz C', ss: true, items: [
        { ex: 'db_bench', s: 3, r: '8', kg: 18, rest: 45 },
        { ex: 'ab_rollout', s: 3, r: '8-10', rest: 45 } ] },
      { t: 'metcon', name: 'EMOM 10 min', desc: 'Ungerade Minuten 12 Kettlebell Swings, gerade Minuten 8 Burpees.',
        timer: { mode: 'emom', interval: 60, rounds: 10, stations: ['12 Kettlebell Swings', '8 Burpees'] },
        items: [ { ex: 'kb_swing', r: '12' }, { ex: 'burpee', r: '8' } ] },
      { t: 'routine', id: 'gym_post' }
    ] },
    gymB: { title: 'Athletik kurz (Studio oder draußen)', focus: 'Einbeinig, Sprungkraft, Rumpf, ca. 45 min', min: 45, optional: true, blocks: [
      { t: 'routine', id: 'gym_pre' },
      { t: 'strength', name: 'Einbeinig & Stabilität', items: [
        { ex: 'sl_rdl', s: 3, r: '8/Seite', kg: 16, rest: 45 },
        { ex: 'box_step_down', s: 3, r: '10/Seite', rest: 45 },
        { ex: 'bulgarian_split_squat', s: 3, r: '8/Seite', kg: 10, rest: 45 } ] },
      { t: 'metcon', name: 'Zirkel 40/20 × 3', desc: 'Geht auch draußen (Park, Spielplatz).',
        timer: { mode: 'interval', work: 40, rest: 20, rounds: 3, roundRest: 60, prep: 10, stations: ['Liegestütze', 'Pogo Hops', 'Walking Lunges', 'Unterarmstütz', 'Burpees'] },
        items: [ { ex: 'push_up', r: '' }, { ex: 'pogo_hops', r: '' }, { ex: 'walking_lunge', r: '' }, { ex: 'plank', r: '' }, { ex: 'burpee', r: '' } ] },
      { t: 'routine', id: 'gym_post' }
    ] },
    gymC: { title: 'Bergtour', focus: 'Draußen: lange Tour, Höhenmeter sammeln', min: 240, optional: true, outdoor: true, blocks: [
      { t: 'outdoor', name: 'Bergtour', desc: 'Lange Tour im Grundlagenbereich (Zone 1–2, bergauf darf es Zone 3 werden). Bergab bewusst kontrolliert gehen, das ist exzentrische Belastung für Oberschenkel und Schienbeine. Stöcke bergab nutzen. Rucksack ab und zu schwerer packen.' }
    ] }
  }
};
// Hinweis: Entlastungswochen (jede 4. Woche) reduzieren automatisch Sätze und Gewicht.

/* ---------- Laufeinheiten ----------
   Schritt: { l: Label, min | sec, z: Zone, pct: [von, bis] % HFmax, pace: 'E'|'T'|'I', note }
   Wiederholung: { rep: n, on: {...}, off: {...} } */
const R = {
  easy(min, strides) {
    const steps = [{ l: 'Locker laufen', min, z: '2', pace: 'E', note: 'Unterhaltung muss möglich sein' }];
    if (strides) steps.push({ l: strides + ' × 20 s Steigerungslauf', sec: strides * 60, z: '–', strides, note: 'Zügig, nicht sprinten. Dazwischen 40 s gehen oder traben.' });
    return { type: 'easy', title: 'Lockerer Lauf ' + min + ' min' + (strides ? ' + ' + strides + ' Steigerungen' : ''), steps,
      info: 'Ruhig laufen, Fokus auf hohe Schrittfrequenz (kurze Schritte) und leisen Fußaufsatz. Weicher, ebener Untergrund ist ideal.' };
  },
  long(min) {
    return { type: 'long', title: 'Langer Lauf ' + min + ' min', steps: [{ l: 'Langer lockerer Lauf', min, z: '2', pace: 'E', note: 'Gleichmäßig, eher zu langsam als zu schnell' }],
      info: 'Baut Fettstoffwechsel und Grundlagenausdauer auf (wichtig für Bergtouren und Halbmarathon). Bei Schienbeinschmerz > 3/10: Gehpause einlegen oder abbrechen.' };
  },
  cross(min) {
    return { type: 'cross', title: 'Locker ' + min + ' min (Lauf oder Crosstrainer)', steps: [{ l: 'Locker laufen ODER Crosstrainer/Rad', min, z: '2', pace: 'E' }],
      info: 'Optionaler zweiter Termin. Wenn die Schienbeine noch meckern: lieber Crosstrainer, Rad oder Rudern in Zone 2.' };
  },
  fartlek(n, on, off) {
    return { type: 'fartlek', title: 'Fahrtspiel ' + n + ' × ' + on + ' min', steps: [
      { l: 'Einlaufen', min: 10, z: '2', pace: 'E' },
      { rep: n, on: { l: 'Zügig', min: on, z: '4', pace: 'T' }, off: { l: 'Locker', min: off, z: '1-2' } },
      { l: 'Auslaufen', min: 10, z: '1-2' } ],
      info: 'Spielerischer Einstieg in schnellere Abschnitte. Zügig, aber kontrolliert, kein Vollgas.' };
  },
  vo2(n, on, off) {
    return { type: 'vo2', title: 'VO2max-Intervalle ' + n + ' × ' + on + ' min', steps: [
      { l: 'Einlaufen inkl. 3 Steigerungen', min: 15, z: '2', pace: 'E' },
      { rep: n, on: { l: 'Hart', min: on, z: '5', pct: [90, 95], pace: 'I' }, off: { l: 'Trabpause', min: off, z: '1' } },
      { l: 'Auslaufen', min: 10, z: '1-2' } ],
      info: 'Der stärkste Reiz für die VO2max. Hart, aber gleichmäßig, die letzte Wiederholung muss genauso schnell sein wie die erste. Am besten auf flacher, weicher Strecke.' };
  },
  thr(n, on, off) {
    return { type: 'thr', title: 'Schwellenlauf ' + n + ' × ' + on + ' min', steps: [
      { l: 'Einlaufen', min: 15, z: '2', pace: 'E' },
      { rep: n, on: { l: 'Schwelle', min: on, z: '4', pace: 'T' }, off: { l: 'Trabpause', min: off, z: '1' } },
      { l: 'Auslaufen', min: 10, z: '1-2' } ],
      info: '„Angenehm hart“: Du könntest noch ein paar Worte sagen, aber keine Unterhaltung führen. Wichtig für den Halbmarathon.' };
  },
  hills(n, sec) {
    return { type: 'hills', title: 'Hügelsprints ' + n + ' × ' + sec + ' s', steps: [
      { l: 'Einlaufen zum Hügel', min: 15, z: '2', pace: 'E' },
      { rep: n, on: { l: 'Bergauf hart', sec, z: '4-5' }, off: { l: 'Zurück gehen/traben', sec: Math.round(sec * 1.5), z: '1' } },
      { l: 'Auslaufen', min: 10, z: '1-2' } ],
      info: '5–8 % Steigung. Bergauf ist für die Schienbeine schonender als schnelles Laufen in der Ebene, und ein starker VO2max-Reiz. Runter immer gehen oder sehr locker traben.' };
  },
  cooper() {
    return { type: 'test', title: 'VO2max-Test (Cooper 12 min)', test: true, steps: [
      { l: 'Einlaufen inkl. 3 Steigerungen', min: 15, z: '2', pace: 'E' },
      { l: 'TEST: so weit wie möglich', min: 12, z: '5', note: 'Gleichmäßig, letzte 2 min alles geben. Flache Strecke oder Bahn, gleiche Strecke bei jedem Test.' },
      { l: 'Auslaufen', min: 10, z: '1-2' } ],
      info: 'Ergebnis: gelaufene Meter in 12 min eintragen. Die App berechnet daraus deine VO2max (Cooper-Formel) und deine Trainingstempos (VDOT nach Daniels). Nur bei Schienbein-Ampel grün, sonst Test um eine Woche verschieben.' };
  },
  berglauf(min) {
    return { type: 'berg', title: 'Berglauf ' + min + ' min', steps: [
      { l: 'Bergauf laufen', min: Math.round(min * 0.6), z: '2-3', note: 'Puls über Zone 3? Zügig gehen, das ist normal und effizient.' },
      { l: 'Bergab', min: Math.round(min * 0.4), z: '1-2', note: 'Zügig gehen oder ganz locker joggen, kurze Schritte. Schont die Schienbeine.' } ],
      info: 'Ab und zu statt des langen Laufs. Trail-Schuhe mit Grip, ggf. Stöcke.' };
  }
};

/* Wochenplan Laufen: l1 = Hauptlauf (Tag flexibel, je nach Wetter), l2 = optional (Sonntag) */
const RUNPLAN = {
  1: { l1: R.easy(30), l2: R.cross(30) },
  2: { l1: R.easy(35, 4), l2: R.cross(30) },
  3: { l1: R.easy(40, 4), l2: R.cross(35) },
  4: { l1: R.cooper(), l2: R.cross(30) },
  5: { l1: R.easy(40, 6), l2: R.long(45) },
  6: { l1: R.fartlek(6, 1, 2), l2: R.long(50) },
  7: { l1: R.easy(45, 6), l2: R.long(55) },
  8: { l1: R.easy(35), l2: R.cross(30) },
  9: { l1: R.vo2(5, 2, 2), l2: R.long(55) },
  10: { l1: R.easy(45, 6), l2: R.long(60) },
  11: { l1: R.vo2(6, 2, 2), l2: R.long(65) },
  12: { l1: R.cooper(), l2: R.easy(35) },
  13: { l1: R.vo2(4, 3, 2), l2: R.long(60) },
  14: { l1: R.hills(8, 60), l2: R.long(70) },
  15: { l1: R.vo2(4, 4, 3), l2: R.long(75) },
  16: { l1: R.easy(40, 6), l2: R.easy(40) },
  17: { l1: R.thr(3, 8, 2), l2: R.long(80) },
  18: { l1: R.vo2(5, 3, 2), l2: R.long(85) },
  19: { l1: R.hills(10, 60), l2: R.long(90) },
  20: { l1: R.cooper(), l2: R.easy(45) },
  // ab Phase 4 gibt es zusätzlich jede Woche die optionale Bergtour (Slot „Studio C / Wochenende“)
  21: { l1: R.vo2(4, 4, 3), l2: R.berglauf(60) },
  22: { l1: R.thr(2, 12, 3), l2: R.long(80) },
  23: { l1: R.vo2(6, 3, 2), l2: R.long(90) },
  24: { l1: R.easy(40, 6), l2: R.berglauf(60) },
  25: { l1: R.hills(10, 75), l2: R.berglauf(75) },
  26: { l1: R.thr(3, 10, 2), l2: R.long(95) },
  27: { l1: R.vo2(5, 3, 2), l2: R.long(100) },
  28: { l1: R.cooper(), l2: R.easy(45) }
};

/* ---------- Weitere Sportarten (spontan oder von der Uhr) ----------
   cat: ausdauer | kraft | erholung | sonst · rpe = übliche Anstrengung, falls nichts eingetragen · impact = Stoßbelastung fürs Schienbein */
const SPORTS = {
  lauf:      { n: 'Laufen', cat: 'ausdauer', icon: 'run', rpe: 5, impact: true },
  trail:     { n: 'Trail- / Berglauf', cat: 'ausdauer', icon: 'run', rpe: 6, impact: true },
  wandern:   { n: 'Wandern / Bergtour', cat: 'ausdauer', icon: 'mountain', rpe: 4 },
  langlauf:  { n: 'Langlauf', cat: 'ausdauer', icon: 'ski', rpe: 5 },
  skitour:   { n: 'Skitour', cat: 'ausdauer', icon: 'ski', rpe: 6 },
  ski:       { n: 'Ski alpin / Snowboard', cat: 'sonst', icon: 'ski', rpe: 6 },
  klettern:  { n: 'Klettern', cat: 'kraft', icon: 'climb', rpe: 6 },
  bouldern:  { n: 'Bouldern', cat: 'kraft', icon: 'climb', rpe: 6 },
  rad:       { n: 'Rad / Ergometer', cat: 'ausdauer', icon: 'heart', rpe: 4 },
  rudern:    { n: 'Rudern / SkiErg / Crosstrainer', cat: 'ausdauer', icon: 'heart', rpe: 5 },
  schwimmen: { n: 'Schwimmen', cat: 'ausdauer', icon: 'heart', rpe: 5 },
  kraft:     { n: 'Krafttraining (frei)', cat: 'kraft', icon: 'gym', rpe: 6 },
  zirkel:    { n: 'Zirkel / CrossFit / HIIT', cat: 'kraft', icon: 'bolt', rpe: 7 },
  mobility:  { n: 'Yoga / Mobility', cat: 'erholung', icon: 'stretch', rpe: 2 },
  sonst:     { n: 'Sonstiges', cat: 'sonst', icon: 'heart', rpe: 4 }
};
// Sportarten-Namen von intervals.icu (bzw. Strava/Suunto) → eigene Sportart
const ICU_SPORT = {
  Run: 'lauf', VirtualRun: 'lauf', TrailRun: 'trail', Hike: 'wandern', Walk: 'wandern', Snowshoe: 'wandern',
  NordicSki: 'langlauf', VirtualSki: 'langlauf', RollerSki: 'langlauf', BackcountrySki: 'skitour', AlpineSki: 'ski', Snowboard: 'ski',
  RockClimbing: 'klettern', Climbing: 'klettern', Bouldering: 'bouldern',
  Ride: 'rad', VirtualRide: 'rad', GravelRide: 'rad', MountainBikeRide: 'rad', EBikeRide: 'rad', EMountainBikeRide: 'rad',
  Rowing: 'rudern', VirtualRow: 'rudern', Elliptical: 'rudern', StairStepper: 'rudern',
  Swim: 'schwimmen', OpenWaterSwim: 'schwimmen',
  WeightTraining: 'kraft', Crossfit: 'zirkel', HighIntensityIntervalTraining: 'zirkel', Workout: 'zirkel',
  Yoga: 'mobility', Pilates: 'mobility'
};

/* ---------- Zonen ---------- */
const ZONE_NAMES = { 1: 'Regeneration', 2: 'Grundlage', 3: 'Tempo', 4: 'Schwelle', 5: 'VO2max' };

/* ---------- Wissen: Schienbein ---------- */
const SHIN_INFO = [
  ['Warum diese Übungen?', 'Schienbeinkantenschmerz (medial tibial stress syndrome) entsteht, wenn die Belastung beim Laufen schneller steigt, als Knochen und Muskulatur sich anpassen. Starke Waden, vor allem der Soleus, sowie Tibialis posterior und Fußmuskeln fangen einen großen Teil der Stoßlast ab. Deshalb gibt es vor jeder Einheit Aktivierung und danach Kraft.'],
  ['Schmerz-Ampel', 'Jeden Morgen kurz den Schienbeinschmerz bewerten (0–10, Druck auf die Kante). Grün (0–2): Plan wie vorgesehen. Gelb (3–4): Umfang halten, keine Sprünge, Intervalle auf dem Gerät statt Laufen. Rot (5+): 2–3 Tage Laufpause, Crosstrainer/Rad/Rudern, Fußprogramm weiter.'],
  ['Laufumfang', 'Umfang pro Woche um höchstens ca. 10 % steigern, jede 4. Woche entlasten. Lieber häufiger kurz als selten lang.'],
  ['Schrittfrequenz', 'Schrittfrequenz um 5–10 % erhöhen (kürzere Schritte) senkt nachweislich die Belastung pro Schritt. Die Suunto zeigt die Kadenz an; das Metronom im Timer-Tab hilft beim Üben.'],
  ['Untergrund & Schuhe', 'Weicher, ebener Untergrund (Waldweg, Schotter) statt Asphalt, wo möglich. Laufschuhe nach ca. 600–800 km wechseln. Zwei Paar im Wechsel verteilt die Belastung.'],
  ['Wann zum Arzt?', 'Wenn der Schmerz punktuell an einer Stelle sitzt, nachts oder in Ruhe auftritt, beim Gehen zunimmt oder trotz Pause nicht besser wird: ärztlich abklären lassen (Ausschluss einer Stressfraktur). Diese App ersetzt keine medizinische Beratung.']
];
