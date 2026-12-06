# Spendenstand-Overlay für betterplace.org-Projekte

Ein kleines Overlay für Livestreams. Es zeigt **Titel, Träger und aktuellen Spendenstand eines betterplace.org-Projekts**, auf Wunsch mit dem Chat-Befehl, über den der Spendenlink gepostet wird (z. B. `!spenden`) und wird als **Browserquelle in OBS, Streamlabs oder StreamElements** eingebunden. Der Stand aktualisiert sich von selbst.

Dafür brauchst du nur die **Projekt-ID**. Login, eigene Spendenaktion oder Admin-Zugang zum Projekt sind nicht nötig.

> **Inoffizielles Tool, nicht von betterplace.org betrieben.**
> Es nutzt die öffentliche betterplace-API v4. Diese ist **deprecated**: Sie ist weiterhin erreichbar, kann sich aber ohne Ankündigung ändern.

![Overlay im hellen Farbschema: „Schenke Bremer Kindern Schutz!“, darunter „Der Kinderschutzbund LV Bremen e. V.“ und „117,00 € gesammelt“](docs/overlay-light.png)

![Dasselbe Overlay mit theme=dark](docs/overlay-dark.png)

## Warum?

Die offiziellen Stream-Widgets von betterplace ([`betterplace/streambot`](https://github.com/betterplace/streambot), archiviert) funktionieren nur für **Spendenaktionen**. Für ein **Projekt** müsste man erst eine eigene Spendenaktion anlegen, und das Widget zeigt dann nur deren Spenden. Dieses Overlay zeigt dagegen direkt den Stand des Projekts.

## Schnellstart

1. Einstellungsseite öffnen: als GitHub Page (siehe unten) oder lokal unter `http://localhost:8000/`
2. Projekt-ID oder den Link zur Projektseite eintragen, z. B. `187908`
3. Vorschau prüfen, auf **Kopieren** klicken
4. In OBS eine **Browserquelle** anlegen und die URL einfügen

## Lokal starten

Die Seite braucht keinen Build-Schritt und keine Installation. Du brauchst nur einen Mini-Webserver, denn Browser (und OBS, das intern Chromium nutzt) blockieren JavaScript-Module bei Dateien, die per `file://` geöffnet werden.

Im Projektordner:

```sh
python3 -m http.server 8000
```

Dann im Browser <http://localhost:8000/> öffnen. Die Overlay-URL für OBS lautet entsprechend:

```
http://localhost:8000/overlay.html?project=187908
```

Der Server muss laufen, solange OBS das Overlay anzeigt. Alternativen zu Python: `npx serve -l 8000` oder `php -S localhost:8000`.

> **Getestet am 06.12.2026:** Die betterplace-API antwortet mit `Access-Control-Allow-Origin: *`, auch für Origin `null`. Am API-Zugriff liegt es also nicht. Per `file://` scheitert nur das Laden der ES-Module (`js/*.js`), deshalb der Server.

## Als GitHub Page veröffentlichen

1. Repository auf GitHub pushen
2. **Settings → Pages → Build and deployment**
3. Source: **Deploy from a branch**, Branch: **`main`**, Ordner: **`/ (root)`**, speichern
4. Nach ein bis zwei Minuten ist die Seite unter `https://<nutzername>.github.io/<repo>/` erreichbar

Ein Workflow ist nicht nötig. Die Datei `.nojekyll` sorgt dafür, dass GitHub die Dateien unverändert ausliefert. Die Einstellungsseite leitet die Overlay-URL aus ihrer eigenen Adresse ab und passt deshalb automatisch.

## In OBS einbinden

1. Bei **Quellen** auf **+** klicken und **Browser** wählen
2. Bei **URL** die Overlay-URL einfügen, „Lokale Datei“ **nicht** anhaken
3. Breite **600**, Höhe **180** (empfohlen). Das Overlay passt sich jeder Größe an, die Schrift skaliert mit.
4. „Benutzerdefiniertes CSS“ kann leer bleiben, der Hintergrund ist bereits transparent

**Streamlabs Desktop:** Quelle „Browserquelle“, gleiche Einstellungen.
**StreamElements und andere Tools:** Überall, wo sich eine Browserquelle bzw. ein Website-Element einbinden lässt, dieselbe URL eintragen.

## Parameter

Beispiel: `overlay.html?project=187908&theme=dark&align=left`

| Parameter   | Pflicht | Werte | Default | Beschreibung |
|-------------|---------|-------|---------|--------------|
| `project`   | ja      | `187908`, `187908-schenke-bremer-kindern-schutz` oder die komplette Projekt-URL (URL-kodiert) | – | betterplace-Projekt |
| `interval`  | nein    | Sekunden, **15** bis 3600 | `30` | Abfrageintervall. Werte unter 15 werden auf 15 angehoben. |
| `demo`      | nein    | `true` | aus | Beispieldaten ohne API-Abruf. Der Betrag zählt alle 4 s hoch, gut zum Testen von Layout und Animation. |
| `theme`     | nein    | `light`, `dark` | `light` | Helle oder dunkle halbtransparente Karte |
| `align`     | nein    | `left`, `center`, `right` | `center` | Ausrichtung von Karte und Text |
| `textColor` | nein    | Hex ohne `#` (z. B. `ffcc00`), Farbname (`white`) oder `rgb(…)` | – | Eigene Textfarbe für Titel, Träger und Betrag |
| `command`   | nein    | Text, max. 40 Zeichen, z. B. `!spenden` (in der URL: `%21spenden`) | – | Chat-Befehl für den Spendenlink. Erscheint über dem Titel als „Spendenlink im Chat: !spenden“. Ohne Angabe entfällt die Zeile. |
| `fontSize`  | nein    | Pixel, 8 bis 200 | automatisch | Größe des Titels, der Betrag wird 1,6-mal so groß. Ohne Angabe skaliert die Schrift mit der Größe der Browserquelle. |

### Verhalten

- **Neuer Stand:** Der Betrag zählt kurz hoch. Bei `prefers-reduced-motion` springt er ohne Animation.
- **Fehler** (kein Netz, HTTP 429, 5xx): Der letzte Stand bleibt sichtbar. Neue Versuche folgen mit wachsendem Abstand (60 s, 120 s, … höchstens 10 min), `Retry-After` wird beachtet. Im Stream erscheint keine Fehlermeldung, Hinweise stehen nur in der Konsole.
- **Ungültige oder fehlende ID:** Das Overlay bleibt leer, die Konsole zeigt einen Hinweis.
- **Schonende Abfrage:** Der Browser fragt per ETag nach. Hat sich nichts geändert, antwortet die API mit `304` ohne Inhalt.

Die Konsole siehst du in OBS über *Rechtsklick auf die Quelle → Interagieren*. Alternativ öffnest du die Overlay-URL einfach im Browser und schaust in die Entwicklertools.

## Datenschutz

- Das Overlay fragt **nur** `GET https://api.betterplace.org/de/api_v4/projects/{id}.json` ab.
- Die Spendenliste (Opinions-Endpoint) wird **nicht** abgefragt. Spenderdaten kommen also nie ins Overlay.
- Aus der Antwort werden nur Titel, Spendenstand, Trägername und Projektlink übernommen (`js/api.js`). Name und Bild der Ansprechperson, Adresse und Koordinaten werden verworfen.
- Kein Tracking, keine Analytics, keine externen Schriften oder CDNs. Fira Sans liegt im Repo.

## Entwicklung

```
index.html            Einstellungsseite
overlay.html          Einstieg für OBS
js/api.js             einzige Stelle mit der API-URL, gibt nur title/amount/carrier/link zurück
js/params.js          ID-Parsing, URL-Parameter, Grenzwerte
js/format.js          Betragsformatierung (de-DE, EUR)
js/backoff.js         Wartezeit nach Fehlern
js/overlay.js         Abruf-Schleife, Anzeige, Animation, Demo-Modus
js/settings.js        Logik der Einstellungsseite
css/tokens.css        Werte aus dem betterplace Design System
css/fonts.css         @font-face für Fira Sans
css/overlay.css, css/settings.css
fonts/                Fira Sans 400/700, latin, woff2
LICENSES/             Lizenztexte übernommener Teile
test/                 Tests (node --test), Fixture mit echter API-Antwort
```

Tests (Node.js ≥ 20, keine Abhängigkeiten):

```sh
node --test
```

Ändert sich die API, muss nur `js/api.js` angepasst werden. Die Tests in `test/api.test.js` prüfen die Feldauswahl gegen die echte Antwort in `test/fixtures/project-187908.json` (Stand 06.12.2026).

### Für spätere Versionen vorgesehen (nicht enthalten)

- Fortschrittsbalken und Spendenziel (Ziel = `donated_amount_in_cents + open_amount_in_cents`, `progress_percentage` ist zu grob). Dafür `pickProjectFields` in `js/api.js` um das Feld erweitern.
- Alerts bei neuen Spenden mit GIF und Sound (Ansatzpunkt: `render()` in `js/overlay.js`, das jede Betragsänderung bereits erkennt)
- Letzte oder höchste Spende, Kommentare, Laufband (bräuchte den Opinions-Endpoint und eine Anonymisierung)
- „Seit Stream-Start gesammelt“ (ersten Stand beim Laden merken, Differenz anzeigen)

## Lizenzen

| Teil | Lizenz | Datei |
|------|--------|-------|
| Eigener Code dieses Projekts | MIT | [`LICENSE`](LICENSE) |
| Design-Tokens in `css/tokens.css`, übernommen aus dem [betterplace Design System](https://github.com/betterplace/betterplace-design-system) (`config/tokens.json`, Commit `08bd811`) | Apache License 2.0 | [`LICENSES/betterplace-design-system-APACHE-2.0.txt`](LICENSES/betterplace-design-system-APACHE-2.0.txt) |
| Schrift Fira Sans (`fonts/`), aus [`@fontsource/fira-sans`](https://fontsource.org/fonts/fira-sans) 5.3.0 | SIL Open Font License 1.1 | [`LICENSES/FiraSans-OFL-1.1.txt`](LICENSES/FiraSans-OFL-1.1.txt) |

Herkunft und Änderungen sind in `css/tokens.css` und `css/fonts.css` vermerkt. Das Design System enthält keine `NOTICE`-Datei. Die Optik lehnt sich an das [betterplace-Projekt-Widget](https://github.com/betterplace/betterplace-widget) an, es wird aber kein Code daraus übernommen.

**Marken:** „betterplace“ und „betterplace.org“ sind Marken ihrer Inhaber. Die Apache-Lizenz räumt keine Markenrechte ein (§ 6). Dieses Projekt verwendet kein betterplace-Logo und nennt den Namen nur beschreibend.
