# Changelog / Änderungsverlauf

## 20261210.172818 — 10.12.2026 — Dashboard-/Ansichtswechsel und Schneefall / View switching and snow shedding

**Deutsch**

- Beim Wechsel zwischen Home-Assistant-Dashboards oder Ansichten fällt angesammelter Kartenschnee als sichtbare Schneepartikel herunter; bisherige Ablagerungen werden nicht auf neue Karten übertragen.
- Schnee am unteren Bildschirmrand verlässt die alte Ansicht als eine einzige zusammenhängende Schneedecke, ohne blockartige Trennstellen oder doppelte Ablagerungen.
- Frische Karten- und Kollisionserkennung unmittelbar nach dem Navigieren und nach verzögertem Rendering; auch Karten in offenen Shadow-DOM-Bereichen werden neu erfasst.
- Wechsel mit unveränderter URL, Hash-Routen, schnelle aufeinanderfolgende Wechsel und schneefreie Ansichten berücksichtigt; alte Kartenreferenzen werden sicher verworfen.
- Vier gezielte fehlerfreie Chromium-Regressionsprüfungen (zwei Durchläufe jeweils auf Desktop und Smartphone), JavaScript-Syntax- und ZIP-Prüfung.

**English**

- Changing Home Assistant dashboards or views releases settled snow from previous cards as falling particles instead of instantly deleting it or carrying it to unrelated new cards.
- The previous bottom snowbank descends as a single seamless profile without seams or duplicate deposits.
- Rebuild the collision map immediately after navigation and rescan after asynchronously rendered cards and open shadow roots are ready.
- Support unchanged-URL view replacements, hash navigation, rapid consecutive switches and changes with no settled snow; discard stale card references.
- Four focused clean Chromium browser regressions (two desktop and two mobile passes), plus JavaScript syntax and ZIP validation.

## 20261210.170452 — 10.12.2026 — Scrollrichtung und Schneeträgheit / Directional scroll-snow physics

**Deutsch**

- Behebt das unnatürliche Hochspringen der Schneedecke beim Hochscrollen. Die reale, vorzeichenbehaftete Scrollbewegung entscheidet: Inhalte nach unten drücken den Schnee zusammen, die Gegenrichtung kann ihn kurz sanft abheben.
- Schneedecke wird nicht mehr bei jedem Scrollereignis synchron hochversetzt; auch kleine Scrollschritte verursachen keinen festen Mindestsprung. Richtungswechsel beschleunigen bereits abgelösten Schnee nach unten.
- Der erste Scrollwert je Scrollcontainer dient ausschließlich als Startposition; ein vorhandener großer `scrollTop` wird nicht mehr fälschlich als Bewegung interpretiert.
- Die Schneedecke bleibt eine ungeteilte, zusammenhängende Fläche. Beim Setzen bleibt die Schneemenge erhalten; die konfigurierten Schneehöhen werden berücksichtigt.
- Zweimal fehlerfreie Chromium-Tests für Desktop und Smartphone (40 gezielte Prüfungen), JavaScript-Syntax und ZIP-Integrität geprüft.

**English**

- Fixed unnatural upward jumping of the snowbank while scrolling upward. The sign of the actual scroll displacement decides whether the snow is pressed downward or briefly, smoothly lifted.
- Removed immediate position jumps and minimum lift per scroll event; reversing direction accelerates the snow down toward the lower edge.
- The first scroll event for each nested scroller seeds its position instead of treating its absolute `scrollTop` as a large movement.
- Kept a single unbroken snow profile with conserved settled snow and configured snow-height limits.
- Two clean Chromium test runs each for desktop and phone layouts (40 focused checks), plus JavaScript syntax and archive verification.

## 20261210.164603 — 10.12.2026 — Kollisionsflächen / Collision surfaces

**Deutsch**

- Gemeinsame Flächenerkennung für alle von oben fallenden Effekte überarbeitet: Schnee, Regen, Hagel und Feiertagsobjekte treffen nur tatsächlich sichtbare Kartenoberflächen, nicht Überschriften, Titelkarten oder transparente Layout-Hüllen.
- Echte verschachtelte und bildschirmbreite Karten bleiben erkennbar; benutzerdefinierte Karten ohne sichtbare Aufprallfläche werden nicht als unsichtbare Barrieren betrachtet.
- Veraltete Kollisionsflächen dürfen nicht im sichtbaren Bereich erhalten bleiben, wenn eine Karte transparent wird oder ihren Kartenstatus verliert. Schnee bleibt auf tatsächlichen Kartenkanten weiterhin möglich.
- Zwei fokussierte Browser-Testdurchläufe ohne festgestellte Fehler, einschließlich Schnee-, Regen-, Hagel- und Landekollisionen. Versionsnummer nach yyyymmdd.hhmmss erhöht.

**English**

- Unified physical surface detection for falling snow, rain, hail and seasonal objects. Heading/title-only cards and transparent layout wrappers no longer act as invisible roofs.
- Recognize visible nested, custom and full-width cards while avoiding fake surfaces and duplicate card wrappers.
- Do not retain stale in-view collision surfaces when a card becomes transparent; genuine card-edge snow accumulation still works.
- Two clean focused browser regression runs for snowfall, rain impact, hail rebound and object landing; version number incremented.

## 20261210.154136 — 10.12.2026 — Dokumentation / Documentation

- **Deutsch:** README um sämtliche tatsächlich implementierten Tastenkombinationen ergänzt, ausdrücklich mit Windows- und macOS-Tastenbezeichnungen, Fokusregeln und Hinweisen zu möglichen Betriebssystem-/Browser-Konflikten. `RELEASE.md` entsprechend ergänzt; keine Funktionsänderung.
- **English:** Documented all implemented keyboard shortcuts with separate Windows/macOS key labels, focus requirements, and possible operating system/browser shortcut conflicts. Updated `RELEASE.md`; no functional change.

## 20261210.011633 — 10.12.2026 — Erstveröffentlichung / Initial Release

**Deutsch**

- Globale Home-Assistant-Dashboard-Animationen für Wetter, Wind, Feiertage und Geburtstage, ohne erforderliche Karte pro Dashboard.
- Einheitlich sortiertes Einstellungsmenü: Wetterquellen, Effekte und Physik (Schnee/Regen/Wind/Nebel/Erdbeben), Feiertage, Tests sowie Darstellung.
- Wetter-Ein-/Aus-Schalter gelten auch im Testmodus. Globale Intensität steuert die sichtbare Wirkung, mit eigenständigen physikalischen Grenzwerten.
- Erdbebeneffekt mit explizitem Magnitudensensor, stärkeabhängigem Kartenwackeln und dem unabhängigen Ablösen einzelner Buchstaben/Ziffern. Schiefe Zeichen bleiben auf Wunsch bis zum Zurücksetzen bestehen; Kartenschnee fällt bei Erschütterung ab.
- Bei Sturm werden tatsächlich bis zur gewählten Anzahl sichtbarer Kartentexte gleichzeitig erfasst; Buchstaben gleiten über das vorhandene Schneeprofil.
- Beim Scrollen hebt die Bodenschneedecke als ein zusammenhängendes Höhenprofil ab und fällt ohne Blocktrennungen zur neuen Bildschirmkante zurück.
- Getrennte Schalter zum Wegwischen von Schnee und zum natürlichen Abtauen bei Temperaturen über 0 °C.
- Schnee, Regen und Hagel treffen Dashboard-Karten nur gelegentlich; Karten bleiben keine vollständig sperrenden Dächer.
- Korrekturen bei Schneehöhen, Kartenschnee, Wind-Grenzwerten, Mausinteraktionen und Mengenverhältnissen beim Abtropfen und Abrutschen.
- Ausschließlich benötigte Dashboard-Laufzeitdateien im Verzeichnis `dist/`; Projektlogo und lokale Buy-Me-a-Coffee-Grafiken entfernt.

**English**

- Global Home Assistant dashboard animations for weather, wind, celebrations and birthdays without requiring a card on every view.
- Reorganized settings grouped by sources, effects and physics, holidays, test mode and display.
- Per-effect switches also apply in test mode; global intensity scales visual effects, while physical thresholds stay meaningful.
- Optional magnitude-sensor-driven earthquake animations: shaking cards, individual falling/tilted letters and digits, and real card-snow shedding.
- Storm text count now targets the selected number of distinct visible labels, with fallen glyphs following the ground-snow profile.
- Scroll snow lifts and lands as one continuous height field without visibly segmented blocks.
- Independent switches for wiping snow and thawing settled snow at positive temperatures.
- Intermittent rain, hail and snow interactions with cards rather than total collision barriers.
- Fixes for snow height limits, wind boundaries, pointer interaction and disproportionate card runoff.
- Only necessary runtime assets in `dist/`; no bundled project logo or Buy Me a Coffee graphics.

See [RELEASE.md](RELEASE.md) for publication and QA notes.
