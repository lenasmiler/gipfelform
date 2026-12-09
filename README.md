# Gipfelform – Anleitung

Persönliche Trainings-App (Web-App/PWA): Studio-Plan Di/Do (+ optional So), Laufplan, Schienbein-Programm vor/nach jeder Einheit, tägliches 5-Minuten-Programm, Timer, Verlauf, Einheiten verschieben/auslassen/anpassen.

## Zwei Varianten – derselbe Code

| | Claude-Version (Artefakt) | GitHub-Version (diese Anleitung) |
|---|---|---|
| Öffnen | Link auf claude.ai (privat, mit deinem Claude-Login) | eigene Adresse `…github.io/gipfelform`, als App installierbar |
| **Coach (Chat mit Claude)** | **ja** | nein |
| Daten Handy ↔ PC | automatisch abgeglichen, privat in Claude gespeichert | nur pro Gerät, Abgleich per Backup-Datei |
| Offline im Studio | nein (braucht Internet) | ja |
| Übungsfotos | nein (Artefakte dürfen keine fremden Bilder laden), nur Skizzen | ja |
| Suunto per Knopfdruck (intervals.icu) | nein (Artefakte dürfen keine fremden Dienste aufrufen) | ja |

Die App erkennt selbst, in welcher Variante sie läuft. Die Daten der beiden Varianten sind getrennt.

## Spontane Einheiten & andere Sportarten

- **„+ Aktivität“** (Heute, Plan, Verlauf): Laufen, Wandern, Langlauf, Skitour, Ski, Klettern, Bouldern, Rad, Schwimmen, Kraft, Zirkel, Yoga … mit Dauer, Distanz, Höhenmetern, Puls und Anstrengung.
- **Plan-Einheit zusätzlich machen:** z. B. spontan ein drittes Mal ins Studio, mit Sätzen, Gewichten und Timer.
- **Wechselwirkung:** Alles zählt in die **Wochenbelastung** (Minuten × Anstrengung). ≥ 45 min andere Ausdauer (z. B. Langlauf) deckt den optionalen **Lauf 2** ab, ≥ 45 min Klettern/Bouldern/Kraft das optionale **Studio C**. Nach einem harten Tag gibt es einen Hinweis zur nächsten Einheit, und der Coach berücksichtigt alles.
- **Von der Suunto (GitHub-Version, mit intervals.icu):** Beim Öffnen holt die App alle neuen Aktivitäten. Ein bereits eingetragenes Training wird ergänzt statt doppelt angelegt, ein Lauf wird automatisch dem offenen Lauf der Woche zugeordnet. In der Claude-Version geht das technisch nicht: dort per „+ Aktivität“ oder dem Coach schreiben („war 2 h langlaufen“).

## Plan anpassen

- In jeder Einheit unter **„Planänderung“**: auf ein anderes Datum verschieben, auslassen oder zurück auf den Plan setzen.
- **Coach** (nur Claude-Version): z. B. „Bin erkältet“, „Donnerstag geht nicht“, „nur 30 Minuten Zeit“, „Schienbein zwickt“. Der Coach kennt Plan, Woche, Schmerz-Ampel und letzte Einheiten und schlägt Änderungen vor (verschieben, auslassen, Crosstrainer statt Laufen, Kurzversion, Mobility statt Kraft). Du tippst **„Übernehmen“** oder **„Nein“**. Beim ersten Mal fragt Claude, ob die Seite Claude nutzen darf.
- Was der Coach über dich weiß, steht in den Einstellungen unter **„Coach: über mich“** und lässt sich ändern.

---

## 1. Auf GitHub veröffentlichen (ohne Git, nur Browser)

1. Auf **github.com** einloggen → oben rechts **+** → **New repository**.
2. Repository name: `gipfelform` · Sichtbarkeit: **Public** (GitHub Pages ist im kostenlosen Konto nur für öffentliche Repos verfügbar) → **Create repository**.
3. Auf der leeren Repo-Seite auf **„uploading an existing file“** klicken.
4. **Alle Dateien** aus dem Ordner `gipfelform` auf einmal ins Fenster ziehen:
   `index.html, styles.css, app.js, data.js, pics.js, sw.js, manifest.webmanifest, icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png, README.md`
   (Die Dateien müssen direkt im Hauptverzeichnis liegen, nicht in einem Unterordner.)
5. Unten **Commit changes** klicken.
6. Im Repo: **Settings** → links **Pages** → bei *Build and deployment*: Source **Deploy from a branch**, Branch **main**, Ordner **/ (root)** → **Save**.
7. 1–3 Minuten warten, Seite neu laden. Oben erscheint die Adresse:
   **`https://DEIN-BENUTZERNAME.github.io/gipfelform/`**

## 2. Aufs Handy (Android) installieren

1. Die Adresse in **Chrome** öffnen.
2. Menü **⋮** → **„App installieren“** bzw. **„Zum Startbildschirm hinzufügen“**.
3. Ab jetzt über das Gipfelform-Icon starten. Funktioniert auch ohne Netz (nur Videos, Fotos beim ersten Laden und die Suunto-Verbindung brauchen Internet).

## 3. Ersteinrichtung in der App (Zahnrad-Symbol oben rechts → Einstellungen)

- **HFmax und Ruhepuls** aus der Suunto-App eintragen. Ohne diese Werte sind die Pulszonen nur geschätzt.
- Falls die Suunto andere Zonen nutzt: Zonen auf **„Wie auf der Uhr (manuell)“** stellen und die Werte übernehmen.
- **Planstart** prüfen (Montag der Woche 1) und die **Wochentage** (Studio A = Di, Studio B = Do, Studio C/Wochenende = So, Hauptlauf = flexibel, Lauf 2 = So).
- Der erste **Cooper-Test** (Woche 4) setzt automatisch deine VO2max und deine Lauftempos.

## 4. Suunto-Verbindung (optional, empfohlen)

Suunto erlaubt Privatpersonen keinen direkten Datenzugriff. Der Weg führt über **intervals.icu** (kostenlos): Die App schickt Lauftrainings dorthin, intervals.icu überträgt sie an die Suunto-App/Uhr, und deine Läufe kommen zurück.

1. Konto auf **intervals.icu** anlegen (kostenlos).
2. In intervals.icu unter *Settings* **Suunto verbinden** und **„Upload planned workouts“** aktivieren (Laufen muss dabei erlaubt sein).
3. In intervals.icu bei den Lauf-Einstellungen **dieselbe HFmax** eintragen wie in Gipfelform (die Pulsziele werden als % HFmax übertragen).
4. In intervals.icu: *Settings → Developer Settings* → **API-Key erzeugen**.
5. In Gipfelform: Einstellungen → *Suunto-Verbindung* → Key einfügen → **Verbindung testen**.
6. Bei einem Lauf auf **„An Uhr senden“** tippen (oder im Plan: *Läufe dieser Woche an die Uhr senden*). Dann die **Suunto-App öffnen und synchronisieren**.
7. Auf der Uhr: Laufen starten → nach oben wischen → **SuuntoPlus** → Training wählen.
8. Nach dem Lauf: in der Einheit **„Daten von der Uhr holen“** übernimmt Distanz, Zeit und Puls.

**Wichtig / noch nicht getestet:** Ich konnte das nicht mit einem echten Konto testen. Bitte zuerst mit **einem** Training prüfen. Nutzer berichten, dass die Race S nicht immer alle Zielbereiche anzeigt. Die Menünamen bei intervals.icu können leicht abweichen. Der API-Key bleibt nur auf dem Handy und wird nicht ins Backup exportiert.

Ohne intervals.icu: In der Einheit steht unter *„Auf die Suunto bringen“* der Ablauf zum Abtippen in die Suunto-App (Training planen). Lockere Läufe brauchst du gar nicht anzulegen.

## 5. Handy und PC

- Die Daten liegen **nur auf dem jeweiligen Gerät** (nicht auf GitHub).
- Am PC dieselbe Adresse öffnen. Abgleich: Einstellungen → **Backup exportieren** (Handy) → Datei am PC **importieren** (oder umgekehrt).
- Regelmäßig ein Backup exportieren (z. B. in Google Drive), falls das Handy gewechselt oder der Browser-Speicher gelöscht wird.

## 6. Plan oder App ändern

- Datei auf GitHub öffnen → Stift-Symbol → ändern → *Commit changes*.
- Übungen, Sätze, Startgewichte: `data.js`. Skizzen: `pics.js`.
- **Danach in `sw.js` die Zeile `const VERSION = 'gf-1.1.0';` hochzählen** (z. B. `gf-1.1.1`), sonst zeigt das Handy weiter die alte Version. Die App meldet dann „Neue Version verfügbar“.

## 7. Der Plan im Überblick

| Phase | Wochen | Studio | Laufen |
|---|---|---|---|
| 1 Fundament | 1–4 | Technik, 3–4 × 8–12, EMOM, VO2max 4 × 4 min am Rudergerät/Bike | nur locker 30–40 min, Steigerungen, Cooper-Test in Woche 4 |
| 2 Kraft & Motor | 5–12 | 5 × 5, Box Jumps, AMRAP, 6 × 3 min am Gerät | locker + lange Läufe bis 65 min, ab Woche 9 kurze Intervalle |
| 3 Power & Laufaufbau | 13–20 | schwer 4–6 Wdh., Sprünge, For Time, Bergkraft | VO2max-Intervalle, Hügelsprints, Schwelle, lange Läufe bis 90 min |
| 4 Berg & Sommer | ab 21 | 1–2 × Kraft-Erhalt, Athletik auch draußen | Intervalle/Schwelle, Berglauf, Bergtouren; ab Woche 29 Wiederholung im 4-Wochen-Zyklus |

- Jede 4. Woche Entlastung (1 Satz weniger, ca. 10 % leichter). Cooper-Test in Woche 4, 12, 20, 28.
- Gewichtsvorschläge: Schaffst du in allen Sätzen die obere Wiederholungszahl, schlägt die App beim nächsten Mal mehr Gewicht vor.
- **Schienbein-Ampel:** morgens Schmerz 0–10 eintragen. Grün = Plan, Gelb = keine Sprünge/Lauf-Intervalle aufs Gerät, Rot = Laufpause und Crosstraining.

## 8. Hinweise

- **Übungsfotos** kommen aus *free-exercise-db* (GitHub). Der Betreiber gibt an, die Herkunft der Fotos nicht zu kennen. Die App lädt sie nur zur Anzeige und speichert sie nicht in deinem Repo. In den Einstellungen abschaltbar. Für Fußübungen gibt es eigene Skizzen.
- **Videos** sind YouTube-Suchlinks (keine festen Videos, damit nichts ins Leere zeigt).
- Diese App ersetzt keine ärztliche Beratung. Wird der Schienbeinschmerz punktuell, nachts oder in Ruhe spürbar oder trotz Pause nicht besser: ärztlich abklären lassen (Stressfraktur ausschließen).
