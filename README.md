# Universal Kids · Comic-Welt für Kinder (Prototyp, interner Test)

**Universal Kids** ist die Kinder-Version von Universal, gehostet unter `https://rob088.github.io/universal-kids/`
(Robin, 10.12.2026: „V8 on Universal and v7 rehost in Universal Kids“). Basis ist V7 (`rob088/universal` Commit `b78f20c`).
Eigener Speicher-Namensraum `ukids_` (localStorage) und eigener Service-Worker-Cache `universal-kids-*`, damit nichts mit
Universal auf demselben Origin kollidiert. Login bleibt aus (Platzhalter). Kein Teilen von Freitext mit anderen.

Tore vor jedem Push auf main: `./build.sh`, `./scripts/check.sh`, `./scripts/gate-kids.sh`, `./run-tests.sh _site --skip-links vendor`,
Browser-Tests lokal (`tests/v7/*.browser.cjs`, `tests/v7/browser.test.cjs`, `tests/kids/*.browser.cjs`). Push nur per Fast-Forward.

## Kids-Spiel (Branch `kids-features`)
- **Wesen-Freunde:** 12 eigene, im Code gezeichnete Wesen (je 3 pro Element). Erde: Moosi, Kiesel, Wurzelwicht · Wasser: Tröpfli, Blubbi, Muschelchen ·
  Feuer: Funki, Glutschnecke, Kerzli · Luft: Flaumi, Wirbelchen, Wolki. Ab Stufe 4 große Form (Moosbär, Kieselkönig, Wurzelriese, Wellenwal,
  Blubberflosse, Perlenmuschel, Flammfuchs, Lavaschnecke, Laternchen, Federwolke, Wirbelwind, Regenbogenwolki).
- **Begegnung:** in beiden Welten 14 Wesen (2 nah am Start). Gelber Knopf „Hallo, …!“ (oder F/Leertaste).
- **Freundschaftskreis:** Ring schrumpft, im hellen Band tippen; 3 Treffer aus 5 → Freund im **Sammelbuch** (Taste B).
- **Spiel-Duell:** freundlich, rundenbasiert (Element-Trick, Kitzeln, Fröhlicher Tanz). Wer keine Puste hat, ist **müde und ruht sich aus**.
  Nach einem gewonnenen Spiel-Duell wird der Freundschaftskreis leichter. Erfahrung → Stufen → Entwicklung.
- **Mitnehmen:** ein Wesen-Freund läuft mit der Spielerfigur mit (Siva bleibt die Begleiterin).
- **Stationen** (leuchtend, nah am Start): Malstation (Farben, Pinsel, Radierer, Stempel, Galerie, „Male dein eigenes Wesen“ → Karte im Sammelbuch),
  Ausmalbilder (Füllen), Wesen-Memory, Sternenfangen, Punkt zu Punkt. Maus und Touch.
- Töne werden im Browser erzeugt (WebAudio, keine Dateien), erst nach der ersten Berührung; Schalter „Ton an/aus“.
- `?lite=1`: Canvas mit Pixeldichte 1 für schwächere Handys. Sonst Pixeldichte höchstens 1,5. Im Hintergrund pausiert das Zeichnen.
- **Segeln:** sanftes Minispiel. Boot per Tippen steuern, Wind als Pfeil, Sterne und Muscheln sammeln, drei Inseln besuchen. Kein Verlieren, keine Strafuhr.
- **Familien-Chat:** nur getippter Text. Nutzer schreiben eine Nachricht und senden sie. Keine Satz-Knöpfe, keine Emoji-Auswahl, kein Mikrofon. Nur nach Familien-Login über den Galaxy-Two-Server (`src/net/galaxy-mmo-client.js`). `MMO_SERVER_URL` in `src/net/mmo-config.js` bleibt leer, bis Robin die Adresse setzt. Dann zeigt der Chat „Chat kommt bald“ und das Spiel läuft offline. Keine öffentlichen Räume, keine Fremden, keine Profile. Vom Kind nur der Charakter-Name.
- **Co-op:** Segeln und die Welten laufen gemeinsam im Familien-Raum. Beide Boote bzw. Charaktere sind sichtbar, Sterne und Muscheln zählen zusammen, gemeinsames Ziel ohne Wettkampf. Sync über denselben Familien-WebSocket (`join` / `state` / `pos` / `collect`). Nachrichten für den Server: `docs/FAMILIEN-SYNC.md`. Ohne Server-URL bleibt alles allein und offline.
- Maya trägt als einzige Figur den Titel **Meister**. In der Oberfläche heißt die Spielfigur **Charakter**.
- Kein Freitext in den Kids-Teilen außer dem optionalen kurzen Familien-Satz; Namen für eigene Wesen aus Bausteinen. Alles bleibt im Browser (localStorage, Präfix `ukids_`), solange der Chat-Server fehlt.

---

## V7-Grundlage

**V7 (10.12.2026, Branch `v7`):** flacher 2D-Comic-Look statt 3D. Kräftige Tusche-Konturen, flache Cel-Farben, Comic-Panels,
Sprechblasen und Lautwörter. Zwei Welten (Moderne, Antike), sechs Startkarten, vier Elemente (Erde, Wasser, Feuer, Luft).
Alle Figuren, Gebäude und Effekte sind im Code gezeichnet (Canvas2D), keine fremden Grafiken, keine KI-Figuren.
Schrift: „Philosopher“ (SIL OFL 1.1), lokal in `assets/fonts/`, ohne externe Anfrage. noindex, keine Preise, keine Zahlung, keine externen Links.

## Spielen
Start: **Welt wählen** (Moderne oder Antike) → **Figur wählen** (Doris, Robin Hood, Simon, Christine Fee, Magic Eric, Maya) → Welt.

| | Desktop | Handy (quer) |
|---|---|---|
| Laufen | WASD oder Pfeiltasten | linke Bildhälfte ziehen (Joystick) |
| Element wirken | Taste 1 Erde · 2 Wasser · 3 Feuer · 4 Luft (nur eigene Elemente) | runde Element-Knöpfe rechts unten |
| Reden | E oder Enter, Antworten mit 1–9 | Knopf „Reden“, Antwort antippen |
| Menü | Knöpfe „Welt“ und „Figur“ oben rechts | dieselben Knöpfe |

| Element | Fähigkeit | Wirkung in der Welt | Abklingzeit |
|---|---|---|---|
| Erde | Erdwand | Felswand vor der Figur, bricht Felsen | 1,2 s |
| Wasser | Wasserstrahl | Welle, löscht Feuer | 0,9 s |
| Feuer | Feuerstoß | Flammenkegel, brennt Dornen weg, zündet Feuerschalen | 0,8 s |
| Luft | Windstoß | Böe, verweht Laub, schiebt Monster | 0,7 s |

Nur Monster nehmen Schaden (kein PvP, keine Treffer auf Verbündete). Monster kommen nach 30 s wieder.
Gespräche nutzen die vorhandenen Dialog-Bäume (`src/dialogues/data/`); der Kapitän bringt die Figur per Schiff zwischen Moderne und Antike.
Andere Figuren zeigen nur eine kurze Namens-Blase (Name · Rolle · Elemente), keine neuen Story-Texte.

## Aufbau
| Pfad | Inhalt |
|---|---|
| `src/main.js` | Einstieg, startet `src/v7/app.js` |
| `src/v7/app.js` | Startbildschirme, HUD, Touch, Spielschleife, Spielstand (lokal), Test-Hooks (`?test`) |
| `src/v7/spiel.js` | Welt laden, Bewegung, Kollision, Elemente wirken, Monster, Begleiter, Zeichnen |
| `src/v7/regeln.js` + `figuren.json` | Regeln ohne DOM: Elemente je Figur, Tasten, Abklingzeiten, Treffer, Wirkungen |
| `src/v7/zeichnen.js` | Figuren in Tusche-Optik (Stehen, 4 Laufbilder, Wirk-Pose; vorn/hinten), Katze, Wolf, Monster |
| `src/v7/welt.js`, `kulisse.js` | Kachelwelten 72×54 (Moderne, Antike), Gelände-Blöcke im Cache, Objekte |
| `src/v7/effekte.js` | Erdwand, Welle, Feuerstoß, Böe, Partikel, Lautwörter |
| `src/v7/eingabe.js`, `dialog.js`, `stil.css` | Tastatur/Joystick, Sprechblasen, Comic-Oberfläche |
| `src/save/`, `src/net/voice/` | Spielstand (Cloud-Login aus, bis eingerichtet), Sprechtaste (aus, bis eingerichtet) – unverändert |
| `assets/fonts/` | Philosopher Regular/Bold (woff2) und `OFL.txt` |
| `main.js` | **gebaut** mit `./build.sh` (esbuild, ein Bündel, keine Fremdbibliothek) |
| `tests/v7/` | Node-Tests (Regeln, Dialog, Inhalt, Schrift, repo-weite Sperrsuche) und Browser-Test mit Bildschirmfotos |

URL-Parameter: `?welt=moderne|antike&figur=doris|robinhood|simon|christine|magiceric|maya` springt direkt ins Spiel; `?test` schaltet `window.__v7` frei.

```bash
ESBUILD=npx\ -y\ esbuild@0.20.2 ./build.sh && ./scripts/check.sh
rm -rf _site && mkdir -p _site && for f in index.html main.js og.png robots.txt ages.json .nojekyll manifest.webmanifest sw.js THIRD-PARTY.txt CREDITS.md; do [ -e "$f" ] && cp "$f" _site/; done; for d in vendor icons models js assets; do [ -d "$d" ] && cp -r "$d" _site/; done
./run-tests.sh _site --skip-links vendor
# Browser-Test (lokal, braucht Chrome und playwright-core):
(cd _site && python3 -m http.server 8979 --bind 127.0.0.1) & cd tests/playwright && npm i && URL=http://127.0.0.1:8979/ SHOTS=./shots/ node ../v7/browser.test.cjs
```

Frühere Stände (V1 bis V6, 3D) liegen auf den Branches `main` und `v6`; Übergabe und offene Punkte zu V7 in `docs/V7-COMIC.md`.
