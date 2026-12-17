/* Gipfelform – weitere Übungen (v1.4). Eigene Texte, keine Skizzen; die YouTube-Suche zeigt die Ausführung. */
'use strict';
['squat_jump', 'skater_jumps', 'jumping_jacks', 'high_knees', 'jump_lunge', 'sprint', 'run_outdoor'].forEach(k => IMPACT.add(k));

/* [Schlüssel, Name, Kategorie, Muskeln, Steigerung kg, YouTube-Suche, Gruppe, Geräte, Hinweise (mit | getrennt)] */
const EX_MORE2 = [
  // Beine & Po
  ['calf_raise_machine', 'Wadenheben stehend (Maschine)', 'fuss', 'Wade (Gastrocnemius)', 5, 'Wadenheben Maschine stehend', 'wade', 'masch', 'Ballen auf der Kante, Ferse tief absenken|Oben kurz auf den Zehenspitzen halten|Langsam und ohne Schwung'],
  ['calf_raise_seated_machine', 'Wadenheben sitzend (Maschine)', 'fuss', 'Schollenmuskel (Soleus)', 5, 'Wadenheben sitzend Maschine', 'wade', 'masch', 'Polster auf den Oberschenkeln, Ballen auf der Platte|Ferse tief senken, oben kurz halten|Ruhiges Tempo'],
  ['eccentric_calf_lower', 'Exzentrisches Wadensenken', 'fuss', 'Wade, Achillessehne', 0, 'eccentric calf raise Achillessehne', 'wade', '', 'Auf einer Stufe mit beiden Beinen hochdrücken|Nur mit einem Bein langsam (3 bis 5 s) absenken|Schmerzfrei bleiben'],
  ['smith_squat', 'Kniebeuge (Multipresse)', 'kraft', 'Oberschenkel, Po', 2.5, 'Kniebeuge Multipresse richtig', 'quad', 'masch', 'Füße etwas vor der Stange|Rücken gerade, Brust stolz|Bis Oberschenkel waagerecht, kontrolliert hoch'],
  ['barbell_lunge', 'Ausfallschritte (Langhantel)', 'kraft', 'Oberschenkel, Po', 2.5, 'Ausfallschritte Langhantel', 'quad', 'lang', 'Stange fest auf dem oberen Rücken|Langer Schritt, hinteres Knie Richtung Boden|Vorderfuß drückt kräftig zurück'],
  ['split_squat', 'Split Squat', 'kraft', 'Oberschenkel, Po', 2, 'Split Squat richtig', 'quad', '', 'Schrittstellung, Oberkörper aufrecht|Gerade nach unten, vorderes Knie folgt der Fußspitze|Gewicht auf dem vorderen Bein'],
  ['pistol_squat', 'Pistol Squat', 'kraft', 'Oberschenkel, Po, Balance', 0, 'Pistol Squat lernen', 'quad', '', 'Auf einem Bein, anderes Bein gestreckt vor dem Körper|Langsam tief in die Hocke, Arme nach vorn|Am Anfang mit Festhalten oder Höhe begrenzen'],
  ['wall_sit', 'Wandsitzen', 'kraft', 'Oberschenkel', 0, 'Wall Sit Übung', 'quad', '', 'Rücken an der Wand, Knie im 90-Grad-Winkel|Fersen unter den Knien|Ruhig atmen, Zeit halten'],
  ['cossack_squat', 'Cossack Squat', 'kraft', 'Oberschenkel, Adduktoren, Hüfte', 0, 'Cossack Squat richtig', 'quad', '', 'Breiter Stand, Gewicht auf ein Bein verlagern|Tief in die Hocke, anderes Bein gestreckt, Zehen nach oben|Fersen bleiben am Boden'],
  ['curtsy_lunge', 'Curtsy Lunge', 'kraft', 'Po, Oberschenkel, Hüfte seitlich', 2, 'Curtsy Lunge richtig', 'po', '', 'Ein Bein diagonal hinter das Standbein stellen|Hüfte absenken, Knie bleibt über dem Fuß|Zurück zum Stand drücken'],
  ['db_rdl', 'Rumänisches Kreuzheben (Kurzhanteln)', 'kraft', 'Beinbeuger, Po, unterer Rücken', 2, 'Rumänisches Kreuzheben Kurzhantel', 'hinge', 'kurz', 'Knie leicht gebeugt, Hanteln nah an den Beinen|Hüfte nach hinten, Rücken gerade|Aufrichten durch Po-Spannung'],
  ['trap_bar_deadlift', 'Kreuzheben (Trap Bar)', 'kraft', 'Beine, Po, Rücken', 5, 'Trap Bar Deadlift Technik', 'hinge', 'lang', 'In der Mitte der Stange stehen, Griffe fest|Brust hoch, Rücken gerade|Mit den Beinen wegdrücken'],
  ['cable_pull_through', 'Pull-through (Kabel)', 'kraft', 'Po, Beinbeuger', 2.5, 'Cable Pull Through richtig', 'hinge', 'kabel', 'Rücken zum Kabel, Seil zwischen den Beinen|Hüfte nach hinten schieben, Rücken gerade|Mit dem Po nach vorn aufrichten'],
  ['sumo_squat_db', 'Sumo-Kniebeuge (Kurzhantel)', 'kraft', 'Oberschenkel innen, Po', 2, 'Sumo Squat Kurzhantel', 'quad', 'kurz', 'Breiter Stand, Zehen nach außen|Hantel zwischen den Beinen, Brust stolz|Knie folgen den Fußspitzen'],
  ['donkey_kick', 'Donkey Kick', 'kraft', 'Po', 0, 'Donkey Kicks richtig', 'po', '', 'Vierfüßlerstand, Rücken neutral|Knie gebeugt Richtung Decke drücken|Hüfte bleibt gerade, kontrolliert zurück'],
  ['fire_hydrant', 'Fire Hydrant', 'kraft', 'Po (seitlich), Hüfte', 0, 'Fire Hydrant Übung', 'huefte', '', 'Vierfüßlerstand|Knie seitlich anheben, Becken bleibt ruhig|Langsam senken'],
  ['frog_pump', 'Frog Pump', 'kraft', 'Po', 0, 'Frog Pumps Übung', 'po', '', 'Rückenlage, Fußsohlen zusammen, Knie nach außen|Hüfte hochdrücken, Po fest anspannen|Kontrolliert absenken'],
  ['single_leg_press', 'Einbeinige Beinpresse', 'kraft', 'Oberschenkel, Po', 2.5, 'einbeinige Beinpresse', 'quad', 'masch', 'Ein Fuß mittig auf der Platte|Knie folgt der Fußspitze, nicht nach innen|Kontrolliert und mit leichterem Gewicht'],
  ['reverse_hyper', 'Reverse Hyperextension', 'kraft', 'Po, unterer Rücken, Beinbeuger', 0, 'Reverse Hyperextension Alternative Bank', 'rueckenstr', 'bank', 'Bauch auf der Bank, Beine hängen frei|Beine gestreckt bis auf Hüfthöhe anheben|Langsam absenken'],
  // Drücken
  ['close_grip_bench', 'Enges Bankdrücken', 'kraft', 'Trizeps, Brust', 2.5, 'Enges Bankdrücken richtig', 'push', 'lang,bank', 'Hände etwa schulterbreit|Ellbogen eng am Körper|Stange zur unteren Brust'],
  ['incline_bench_bb', 'Schrägbankdrücken (Langhantel)', 'kraft', 'Obere Brust, Schultern', 2.5, 'Schrägbankdrücken Langhantel', 'push', 'lang,bank', 'Bank 30 bis 45 Grad, Schulterblätter zusammen|Stange zur oberen Brust senken|Gleichmäßig hochdrücken'],
  ['incline_chest_press_machine', 'Schrägbank-Brustpresse', 'kraft', 'Obere Brust, Schultern', 2.5, 'Schrägbank Brustpresse Maschine', 'push', 'masch', 'Rücken an der Lehne, Griffe auf Brusthöhe|Nach vorn oben drücken|Langsam zurück'],
  ['db_floor_press', 'Floor Press (Kurzhanteln)', 'kraft', 'Brust, Trizeps', 2, 'Dumbbell Floor Press', 'push', 'kurz', 'Rückenlage am Boden, Hanteln über der Brust|Ellbogen berühren den Boden und werden wieder hochgedrückt|Handgelenke gerade'],
  ['decline_push_up', 'Liegestütze (Füße erhöht)', 'kraft', 'Obere Brust, Schultern', 0, 'Decline Push Up', 'push', 'bank', 'Füße auf einer Erhöhung, Körper eine Linie|Brust kontrolliert senken|Kräftig hochdrücken'],
  ['diamond_push_up', 'Diamond Liegestütze', 'kraft', 'Trizeps, Brust', 0, 'Diamond Push Ups richtig', 'push', '', 'Hände eng unter der Brust, Daumen und Zeigefinger bilden eine Raute|Ellbogen nah am Körper beugen|Körper bleibt gerade'],
  ['knee_push_up', 'Liegestütze auf den Knien', 'kraft', 'Brust, Schultern, Trizeps', 0, 'Liegestütze knieend Anfänger', 'push', '', 'Knie am Boden, Körper von Knie bis Kopf eine Linie|Brust zum Boden senken|Hochdrücken, Rumpf fest'],
  ['arnold_press', 'Arnold Press', 'kraft', 'Schultern', 2, 'Arnold Press richtig', 'schulter', 'kurz', 'Hanteln vor der Brust, Handflächen zum Körper|Beim Hochdrücken die Hände nach außen drehen|Kontrolliert zurück'],
  ['front_raise', 'Frontheben', 'kraft', 'Vordere Schulter', 1, 'Frontheben Kurzhantel', 'schulter', 'kurz', 'Aufrecht stehen, leichte Hanteln|Arme bis Schulterhöhe nach vorn heben|Ohne Schwung senken'],
  ['cable_lateral_raise', 'Seitheben am Kabel (einarmig)', 'kraft', 'Seitliche Schulter', 1, 'Seitheben Kabelzug einarmig', 'schulter', 'kabel', 'Seitlich zum Kabel, am Gerät festhalten|Arm seitlich bis Schulterhöhe heben|Langsam zurück'],
  ['external_rotation', 'Schulter-Außenrotation', 'kraft', 'Rotatorenmanschette', 1, 'Schulter Außenrotation Kurzhantel', 'schulter', 'kurz', 'Seitlich liegen, Ellbogen am Körper, 90 Grad gebeugt|Unterarm nach oben drehen|Sehr leichtes Gewicht, langsam'],
  ['band_pull_apart', 'Band Pull-apart', 'kraft', 'Hintere Schulter, oberer Rücken', 0, 'Band Pull Apart', 'zugh', 'band', 'Band auf Brusthöhe, Arme gestreckt|Band auseinanderziehen, Schulterblätter zusammen|Kontrolliert zurück'],
  // Ziehen
  ['seated_row_neutral', 'Rudern eng (Parallelgriff)', 'kraft', 'Mittlerer Rücken, Lat', 2.5, 'Rudern Kabelzug enger Griff', 'zugh', 'kabel', 'Aufrecht sitzen, Brust raus|Ellbogen eng am Körper nach hinten ziehen|Schulterblätter zusammen, langsam strecken'],
  ['machine_row', 'Rudermaschine', 'kraft', 'Rücken, hintere Schulter', 2.5, 'Rudern Maschine Obergriff', 'zugh', 'masch', 'Brust an das Polster|Ellbogen nach hinten ziehen|Schultern bleiben unten'],
  ['high_row_machine', 'High Row (Maschine)', 'kraft', 'Oberer Rücken, Lat', 2.5, 'High Row Maschine', 'zugv', 'masch', 'Sitz fest, Brust raus|Griffe zur Brust ziehen|Langsam zurückführen'],
  ['straight_arm_pulldown', 'Überzug am Kabel (gestreckte Arme)', 'kraft', 'Latissimus', 1, 'Straight Arm Pulldown richtig', 'zugv', 'kabel', 'Leicht vorgebeugt, Arme fast gestreckt|Seil in einem Bogen zu den Oberschenkeln ziehen|Spannung im Latissimus halten'],
  ['one_arm_pulldown', 'Latzug einarmig', 'kraft', 'Latissimus', 2, 'einarmiger Latzug', 'zugv', 'kabel', 'Aufrecht sitzen, Rumpf fest|Ellbogen zur Hüfte ziehen|Langsam zurück bis zur Dehnung'],
  ['chin_up', 'Klimmzüge (Untergriff)', 'kraft', 'Rücken, Bizeps', 0, 'Chin Ups richtig', 'zugv', 'stange', 'Schulterbreiter Untergriff, Schultern von den Ohren weg|Kinn über die Stange ziehen|Kontrolliert ablassen'],
  ['assisted_pull_up', 'Klimmzüge (Maschine mit Hilfe)', 'kraft', 'Rücken (Lat), Bizeps', 2.5, 'Assistierte Klimmzüge Maschine', 'zugv', 'masch', 'Knie auf dem Polster, griffig halten|Brust zur Stange ziehen|Langsam ablassen'],
  ['dead_hang', 'Hängen an der Stange', 'kraft', 'Griff, Schultern, Rücken', 0, 'Dead Hang Übung', 'unterarm', 'stange', 'Aktiv hängen, Schultern leicht nach unten gezogen|Ruhig atmen|Zeit steigern'],
  // Arme
  ['preacher_curl', 'Preacher Curl', 'kraft', 'Bizeps', 1, 'Preacher Curl richtig', 'arme_bi', 'kurz,bank', 'Oberarme auf dem Polster|Hantel hochführen, Schultern ruhig|Langsam absenken, Arme nicht ganz durchstrecken'],
  ['incline_db_curl', 'Bizeps-Curls (Schrägbank)', 'kraft', 'Bizeps (langer Kopf)', 1, 'Incline Dumbbell Curl', 'arme_bi', 'kurz,bank', 'Rücken an der schrägen Bank, Arme hängen nach unten|Hanteln hochcurlen, Ellbogen bleiben unten|Langsam senken'],
  ['cable_curl', 'Bizeps-Curls (Kabel)', 'kraft', 'Bizeps', 1, 'Bizeps Curl Kabelzug', 'arme_bi', 'kabel', 'Ellbogen am Körper|Stange oder Seil nach oben beugen|Kontrolliert zurück'],
  ['ez_curl', 'SZ-Curls', 'kraft', 'Bizeps', 2.5, 'SZ Stange Curls', 'arme_bi', 'lang', 'Griff auf den schrägen Teilen, Ellbogen am Körper|Stange hochführen, Oberkörper still|Langsam ablassen'],
  ['reverse_curl', 'Reverse Curls', 'kraft', 'Unterarm, Brachialis', 1, 'Reverse Curl Unterarm', 'unterarm', 'kurz', 'Obergriff, Ellbogen am Körper|Hochführen, Handgelenke gerade|Langsam senken'],
  ['cable_triceps_onearm', 'Trizepsdrücken einarmig (Kabel)', 'kraft', 'Trizeps', 1, 'einarmiges Trizepsdrücken Kabel', 'arme_tri', 'kabel', 'Ellbogen seitlich am Körper|Arm nach unten strecken|Langsam zurück'],
  ['cable_overhead_triceps', 'Trizeps über Kopf (Kabel)', 'kraft', 'Trizeps (langer Kopf)', 1, 'Overhead Triceps Extension Kabel', 'arme_tri', 'kabel', 'Zum Kabel mit dem Rücken stehen, Ellbogen nach vorn|Unterarme nach vorn strecken|Kontrolliert zurück'],
  ['triceps_kickback', 'Trizeps Kickback', 'kraft', 'Trizeps', 1, 'Triceps Kickback richtig', 'arme_tri', 'kurz', 'Vorgebeugt, Oberarm parallel zum Boden|Unterarm nach hinten strecken|Oberarm bleibt ruhig'],
  // Rumpf
  ['abs_machine', 'Bauchmaschine', 'core', 'Gerader Bauch', 2.5, 'Bauchmaschine richtig', 'core', 'masch', 'Aufrecht sitzen, Griffe an der Brust|Oberkörper einrollen|Langsam zurück, Hüfte bleibt ruhig'],
  ['sit_up', 'Sit-ups', 'core', 'Bauch, Hüftbeuger', 0, 'Sit Ups richtig', 'core', '', 'Rückenlage, Füße aufgestellt|Oberkörper einrollen und aufsetzen|Kontrolliert ablegen'],
  ['reverse_crunch', 'Reverse Crunch', 'core', 'Unterer Bauch', 0, 'Reverse Crunch richtig', 'core', '', 'Rückenlage, Knie angewinkelt|Becken vom Boden rollen, Knie zur Brust|Langsam zurück'],
  ['flutter_kicks', 'Flutter Kicks', 'core', 'Unterer Bauch, Hüftbeuger', 0, 'Flutter Kicks', 'core', '', 'Rückenlage, Lendenwirbelsäule am Boden|Beine abwechselnd kurz auf und ab bewegen|Ruhig weiteratmen'],
  ['bear_crawl', 'Bear Crawl', 'core', 'Rumpf, Schultern, Beine', 0, 'Bear Crawl richtig', 'core', '', 'Hände und Füße am Boden, Knie knapp über dem Boden|Gegengleich vorwärts krabbeln|Rücken flach'],
  ['toes_to_bar', 'Toes to Bar', 'core', 'Bauch, Griff', 0, 'Toes to Bar Progression', 'core', 'stange', 'Aktiv an der Stange hängen|Beine gestreckt zur Stange heben|Kontrolliert zurückführen, erst mit Knieheben üben'],
  ['l_sit', 'L-Sit', 'core', 'Bauch, Hüftbeuger, Trizeps', 0, 'L Sit Anfänger', 'core', 'barren', 'Stütz auf Barren oder Boden, Schultern nach unten|Beine gestreckt nach vorn anheben|Halten, Zeit steigern'],
  ['side_bend', 'Seitbeuge (Kurzhantel)', 'core', 'Seitlicher Bauch', 2, 'Seitbeuge Kurzhantel', 'rot', 'kurz', 'Hantel in einer Hand, aufrecht stehen|Seitlich nach unten beugen|Gerade wieder aufrichten'],
  ['plank_up_down', 'Plank Up-Down', 'core', 'Rumpf, Schultern, Trizeps', 0, 'Plank Up Down', 'core', '', 'Aus dem Unterarmstütz abwechselnd auf die Hände drücken|Hüfte bleibt ruhig|Gleichmäßiger Rhythmus'],
  // Athletik & Kondition
  ['squat_jump', 'Squat Jumps', 'athletik', 'Beine, Sprungkraft', 0, 'Squat Jump richtig', 'sprung', '', 'Tief in die Hocke, dann explosiv hochspringen|Weich landen, Knie federn|Pause zwischen den Sätzen'],
  ['skater_jumps', 'Skater Jumps', 'athletik', 'Beine, Po, Balance', 0, 'Skater Jumps richtig', 'sprung', '', 'Seitlich von Bein zu Bein springen|Weich landen, Hüfte nach hinten|Standbein stabil'],
  ['jumping_jacks', 'Hampelmänner', 'cardio', 'Ganzkörper, Kondition', 0, 'Jumping Jacks', 'sprung', '', 'Arme und Beine gleichzeitig öffnen und schließen|Leichte, federnde Landung|Gleichmäßiger Rhythmus'],
  ['high_knees', 'Knieheberlauf', 'cardio', 'Beine, Kondition', 0, 'High Knees Übung', 'sprung', '', 'Auf der Stelle laufen, Knie bis Hüfthöhe|Kurze, schnelle Schritte|Aufrechter Oberkörper'],
  ['jump_lunge', 'Jump Lunges', 'athletik', 'Beine, Po, Kondition', 0, 'Jump Lunges richtig', 'sprung', '', 'Tiefer Ausfallschritt, in der Luft die Beine wechseln|Weich landen, Knie über dem Fuß|Nur mit grünem Schienbein'],
  ['sprint', 'Sprints', 'cardio', 'Beine, Kondition, Schnellkraft', 0, 'Sprint Technik Intervalle', 'sprung', '', 'Gründlich aufwärmen|Kurze Läufe von 10 bis 20 Sekunden mit voller Kraft|Lange Pausen, nur mit grünem Schienbein'],
  ['kb_turkish_getup', 'Turkish Get-up', 'athletik', 'Ganzkörper, Schulterstabilität', 4, 'Turkish Get Up Anleitung', 'carry', 'kb', 'Kettlebell über der Schulter, Blick bleibt auf dem Gewicht|Schrittweise vom Liegen zum Stand kommen|Langsam und mit leichtem Gewicht lernen'],
  ['db_snatch', 'Kurzhantel Snatch', 'athletik', 'Po, Rücken, Schultern, Kondition', 2, 'Dumbbell Snatch richtig', 'power', 'kurz', 'Hantel zwischen den Beinen, Hüfte nach hinten|Explosiv aufrichten und Hantel über den Kopf bringen|Kontrolliert zurückführen'],
  ['med_ball_rotational_throw', 'Medizinball Rotationswurf', 'athletik', 'Rumpf, Rotation, Power', 0, 'Medizinball Rotationswurf', 'rot', 'med', 'Seitlich zur Wand, Hüfte dreht mit|Ball kraftvoll werfen|Auffangen und von vorn'],
  // Ausdauer
  ['bike', 'Fahrrad / Ergometer', 'cardio', 'Grundlagenausdauer, Beine (stoßfrei)', 0, 'Ergometer Training Anleitung', 'cardio', 'ergo', 'Sattel auf Hüfthöhe|Gleichmäßige Trittfrequenz um 80 bis 90|Pulszone beachten'],
  ['run_outdoor', 'Laufen (draußen)', 'cardio', 'Ausdauer, Beine', 0, 'Lauftechnik Grundlagen', 'cardio', '', 'Locker, Gespräch muss möglich sein|Kurze Schritte, aufrechte Haltung|Auf weichen Untergrund achten'],
  ['hiking', 'Wandern', 'cardio', 'Grundlagenausdauer, Beine, Po', 0, 'Wandern Technik bergauf bergab', 'cardio', '', 'Gleichmäßiges Tempo, bergauf kleine Schritte|Bergab Stöcke und kurze Schritte|Essen und Trinken nicht vergessen'],
  ['walking', 'Gehen (zügig)', 'cardio', 'Grundlagenausdauer, Erholung', 0, 'zügiges Gehen Training', 'cardio', '', 'Tempo, bei dem du noch sprechen kannst|Aufrechte Haltung, Arme schwingen mit|Gut für Erholungstage'],
  // Fuß & Schienbein
  ['band_dorsiflexion', 'Fußheben mit Band', 'fuss', 'Vorderer Schienbeinmuskel', 0, 'Tibialis anterior Theraband', 'wade', 'band', 'Band am Fußrücken, Gegenzug von vorn|Fußspitze langsam gegen den Widerstand heranziehen|Kontrolliert zurück'],
  ['band_eversion', 'Fuß-Eversion mit Band', 'fuss', 'Außenseite Unterschenkel, Fußgelenk', 0, 'Eversion Theraband Übung', 'fuss', 'band', 'Sitzen, Band um den Vorfuß|Fuß nach außen drehen|Langsam zurück'],
  ['ankle_alphabet', 'Fußalphabet', 'fuss', 'Sprunggelenk, Beweglichkeit', 0, 'Ankle Alphabet Übung', 'fuss', '', 'Sitzend, Bein anheben|Mit dem Fuß Buchstaben in die Luft zeichnen|Beide Seiten'],
  ['foam_roll_tibialis', 'Faszienrolle Schienbeinmuskel', 'fuss', 'Vorderer Schienbeinmuskel (Lockerung)', 0, 'Faszienrolle Tibialis anterior', 'dehn_wade', 'rolle', 'Knieend, Rolle unter dem Schienbein|Mit wenig Druck langsam rollen|Schmerzhafte Stellen nicht zu stark bearbeiten'],
  // Mobility
  ['couch_stretch', 'Couch Stretch', 'mobility', 'Hüftbeuger, Oberschenkel vorne', 0, 'Couch Stretch', 'mobi_huefte', '', 'Fuß hinten an der Wand oder Couch, Knie am Boden|Becken aufrichten, Po anspannen|Je Seite 30 bis 60 Sekunden'],
  ['quad_stretch', 'Oberschenkel dehnen', 'mobility', 'Oberschenkel vorne', 0, 'Oberschenkel dehnen stehend', 'mobi_huefte', '', 'Fuß zum Po ziehen, Knie zeigen nach unten|Becken leicht nach vorn kippen|Ruhig halten'],
  ['figure_four', 'Figure-4-Dehnung', 'mobility', 'Po, Piriformis', 0, 'Figure 4 Stretch Piriformis', 'mobi_huefte', '', 'Rückenlage, Knöchel auf das andere Knie|Das untere Bein zur Brust ziehen|Ruhig atmen'],
  ['butterfly_stretch', 'Schmetterling', 'mobility', 'Adduktoren, Hüfte', 0, 'Butterfly Stretch Adduktoren', 'mobi_huefte', '', 'Sitz, Fußsohlen zusammen|Knie sanft nach unten sinken lassen|Rücken lang halten'],
  ['frog_stretch', 'Frosch-Dehnung', 'mobility', 'Adduktoren, Hüfte', 0, 'Frog Stretch', 'mobi_huefte', '', 'Vierfüßlerstand, Knie breit|Hüfte nach hinten sinken lassen|Vorsichtig und schmerzfrei'],
  ['chest_doorway_stretch', 'Brustdehnung im Türrahmen', 'mobility', 'Brust, vordere Schulter', 0, 'Brustdehnung Türrahmen', 'mobi_ruecken', '', 'Unterarm an den Türrahmen, Ellbogen 90 Grad|Vorsichtig nach vorn drehen|30 Sekunden halten'],
  ['lat_stretch', 'Latissimus-Dehnung', 'mobility', 'Latissimus, Seite', 0, 'Latissimus dehnen', 'mobi_ruecken', '', 'Hände an einem Pfosten oder Bank, Hüfte nach hinten|Brust Richtung Boden sinken lassen|Ruhig atmen'],
  ['cobra_stretch', 'Kobra', 'mobility', 'Bauch, Brustwirbelsäule', 0, 'Kobra Yoga Rücken', 'mobi_ruecken', '', 'Bauchlage, Hände neben der Brust|Oberkörper sanft aufrichten, Hüfte am Boden|Nicht ins Hohlkreuz drücken'],
  ['neck_stretch', 'Nackendehnung', 'mobility', 'Nacken, Trapez (Verspannungen)', 0, 'Nacken dehnen Übung', 'mobi_ruecken', '', 'Aufrecht sitzen, Ohr zur Schulter neigen|Gegenschulter locker nach unten|Ruhig atmen, je Seite 30 Sekunden'],
  ['wrist_stretch', 'Handgelenk-Mobilisation', 'mobility', 'Handgelenk, Unterarm', 0, 'Handgelenk Mobilisation', 'mobi_ruecken', '', 'Vierfüßler, Handflächen nach unten, Finger nach vorn oder hinten|Sanft nach hinten lehnen|Kreisen und lockern']
];
EX_MORE2.forEach(r => {
  if (EX[r[0]]) return;
  EX[r[0]] = { n: r[1], c: r[2], m: r[3], inc: r[4], yt: r[5], cues: r[8].split('|') };
  ALT[r[0]] = [r[6], r[7]];
});
