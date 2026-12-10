# Weather FX Dashboard — First Public Release / Erstveröffentlichung

**Release:** `20261210.172818`  
**Date / Datum:** 10 December 2026 / 10. Dezember 2026  
**Repository:** [`Q14siX/weather-fx-dashboard`](https://github.com/Q14siX/weather-fx-dashboard)  
**Type / Typ:** Home Assistant HACS / Marketplace Dashboard plugin  
**License / Lizenz:** MIT

## 🇩🇪 Veröffentlichungsbeschreibung

Weather FX Dashboard ergänzt sämtliche Home-Assistant-Dashboards um globale, optional einstellbare Wetter- und Festtagsanimationen. Die Effekte orientieren sich an der ausgewählten Wetterentität und lassen sich unabhängig vom realen Wetter testen. Eine zusätzliche Dashboard-Karte ist nicht erforderlich.

**Enthaltene Effekte:** Sonne, Nacht, Wolken, Regen mit gelegentlichen Kartenaufprallen, Schnee mit Ablagerung und Scrollanimation, Hagel, Wind und Böen, Blitz, Nebel, Frostkristalle, Hitze, Regenbogen, Staub, gefrierender Regen, optionale Erdbebenanimationen sowie Weihnachts-, Oster-, Valentinstags-, Silvester- und Geburtstagsanimationen.

**Korrektur für die Erstveröffentlichung:** Überschriften, reine Titelkarten und transparente Layout-Hüllen werden nicht länger als physische Auflageflächen für Schnee, Regen, Hagel oder Feiertagsobjekte erkannt. Nur tatsächlich sichtbare Kartenoberflächen können gelegentlich Partikel oder Gegenstände auffangen. Bildschirmbreite und benutzerdefinierte Karten mit erkennbarem Kartenhintergrund bleiben berücksichtigt.

**Ansichts- und Dashboardwechsel:** Schnee der bisherigen Karten fällt nach dem Navigieren sichtbar herunter; die bodennahe Schneeschicht verschwindet als durchgehendes, nach unten gleitendes Profil. Die neuen Karten erhalten eine frisch aufgebaute Kollisionserkennung, ohne Schnee oder Oberflächen der vorigen Ansicht zu übernehmen. Auch verzögert geladene Karten werden erneut erfasst.

**Besondere Interaktionen:** Schnee lässt sich wegwischen und taut bei aktivierter Option oberhalb 0 °C langsam ab; Kartenschnee rieselt bei Scrollen und Erdbeben ab; Schnee am unteren Displayrand bleibt beim Scrollen als zusammenhängende Fläche erhalten. Beim Hochscrollen wird er nach unten gedrückt, beim Herunterscrollen nur sanft und vorübergehend angehoben; schnelle Richtungswechsel lassen die Schneeschicht kontrolliert wieder absinken. Eiskristalle zerbrechen beim Anklicken oder Antippen. Wind kann ab 95 km/h einzelne Zeichen normaler Kartentexte wegwehen; die Zahl gleichzeitig betroffener Texte ist einstellbar. Bei Erdbeben können einzelne Buchstaben und Ziffern herunterfallen oder schief stehen bleiben, ohne echte Sensorinhalte zu verändern.

**Tastaturbedienung:** Die README erläutert alle implementierten Kürzel getrennt für Windows und macOS, einschließlich Einstellungen öffnen/schließen, Effekte deaktivieren sowie Tastaturnavigation durch die Einstellungsreiter.

### Installation für GitHub / HACS

1. Die Dateien dieses **Repository-Pakets** im Stamm des GitHub-Repositories ablegen. Die Verzeichnisstruktur beibehalten, insbesondere `dist/weather-fx-dashboard.js` und `dist/easter-eggs.webp`.
2. In HACS bzw. im Home-Assistant-Marketplace das Repository bei Bedarf als benutzerdefiniertes Dashboard-Repository hinzufügen und installieren.
3. Das Dashboard im Browser neu laden. Das Wettersymbol unten rechts öffnet die Einstellungen; eine zusätzliche Karte ist nicht erforderlich.
4. Wetterquelle wählen. Alternativ alle Effekte im Testbereich prüfen.

Eine verwaltete Dashboard-Ressource wird von HACS/Marketplace im unterstützten Ressourcenmodus registriert. Bei ausdrücklich in YAML verwalteten Ressourcen kann die Registrierung abweichen. Das Paket enthält bewusst **kein** separates Installationsskript.

**Für ein GitHub-Release als einzelnes Dashboard-ZIP-Asset unter Home Assistant 2026.12 oder neuer:** Die reine Laufzeitverteilung muss `weather-fx-dashboard.zip` heißen und die `dist`-Dateien enthalten. Das hier dokumentierte vollständige, versionsnummerierte Repository-Archiv dient zur Erstbefüllung des GitHub-Repositories. Zur Unterstützung älterer Installationen die JS-Datei und benötigte Grafik gemäß den jeweiligen HACS-Regeln im Repository-`dist` belassen.

### Qualitätssicherung

Der ursprüngliche Funktionsumfang wurde bereits in früheren Releases systematisch geprüft. Für diese Korrektur wurden zwei neue, getrennte Browser-Regressionsdurchläufe zur gemeinsamen Kollisionserkennung durchgeführt: sichtbare Karten, Titel-/Überschriftenkarten, verschachtelte und transparente Kartenhüllen, Shadow DOM, bildschirmbreite Karten, Schneeablagerung, Regenaufprall, Hagelrückprall, Landepunkte fallender Feiertagsobjekte und das Entfernen veralteter Kollisionsflächen. Zusätzlich wurden JavaScript-Syntax und ZIP-Integrität geprüft. Für die neueste Korrektur wurden die richtungsabhängige Scroll-Schneephysik, Schneemassenerhaltung, Richtungswechsel und kleine Scrollbewegungen in jeweils zwei fehlerfreien Chromium-Durchläufen für Desktop und Smartphone geprüft (40 gezielte Einzeltests). Für diesen Wechsel wurden zusätzlich je zwei fehlerfreie Chromium-Durchläufe auf Desktop- und Smartphone-Größe durchgeführt: Karten- und Bodenschnee fallen ohne Blocktrennungen ab, neue Ansichten erhalten frische Kartenkollisionen, verzögertes Rendering, URL-Hash-Wechsel, gleiche URL mit neuen Karten, schnelle Wechsel und schneefreie Ansichten funktionieren. Ein erneuter vollständiger End-to-End-Test *aller* sonstigen Funktionen in einer echten Home-Assistant-Installation wurde für diese punktuelle Korrektur nicht durchgeführt.

Die Tests simulieren Home-Assistant-Oberflächen und Daten; sie ersetzen keinen vollständigen End-to-End-Test in einer konkreten Home-Assistant-Installation, insbesondere nicht für Benutzerkonten- und Serversynchronisierung.

## 🇬🇧 Initial release notes

Weather FX Dashboard brings configurable weather and celebration animations to every Home Assistant dashboard without requiring a dedicated dashboard card. Select a Home Assistant weather entity or use the independent test mode.

**Effects:** Sunshine, night, moving clouds, rain, snow, hail, wind, lightning, fog, ice crystals, heat, rainbows, dust, freezing rain, optional sensor-driven earthquakes and seasonal/birthday scenes. Weather particles occasionally contact cards, but do not treat them as impenetrable barriers.

**Corrected collision targets:** Heading-only cards, text labels and invisible layout wrappers no longer act as physical collision surfaces for falling snow, rain, hail or seasonal decorations. Real, visibly bounded standard and custom cards still support intermittent impacts.

**Dashboard/view changes:** Snow on previous cards visibly falls away, and the bottom snowbank descends as one uninterrupted profile. Old snow and collision surfaces are not carried over to the next view. Asynchronously rendered Home Assistant cards are rescanned after navigation.

**Physics and interaction:** Settled snow can be wiped away or thaw at above-freezing temperatures (independent switches). The continuous ground-snow bank reacts to the actual scroll direction: upward scrolling presses it down, downward scrolling may lift it gently, and direction reversals make it settle without jumps or segmented blocks. Earthquakes shake cards, release real card snow and visually dislodge or tilt individual letters and digits. Storms affect the selected number of eligible card labels at once, with falling glyphs traveling along the real snow height profile. Clicking/tapping ice crystals shatters them.

**Keyboard access:** See the README for Windows and macOS shortcut tables covering settings, disabling effects and keyboard navigation between settings tabs.

### Installation

1. Place the contents of this **full repository ZIP** in the root of `Q14siX/weather-fx-dashboard`. Preserve `dist/weather-fx-dashboard.js` and `dist/easter-eggs.webp`.
2. Add the repository to HACS / Home Assistant Marketplace as a custom Dashboard repository if needed, then install it.
3. Reload the dashboard and open settings from the weather icon. A dedicated card is not required.
4. Select your weather entity or use the test mode.

For Home Assistant 2026.12+ Marketplace ZIP release assets, the **runtime archive** must be named `weather-fx-dashboard.zip`, not the timestamped source repository archive. Keep the `dist` source layout for compatibility. No installation shell script is needed.

### Verification

Two clean, separate focused Chromium regression runs checked the corrected shared surface detection: solid/transparent cards, heading-only elements, nested cards, shadow roots, full-width cards, snow deposition, rain impacts, hail rebounds, seasonal object landing and stale collision removal. The view-change behavior was also tested in two clean Chromium passes on both desktop and mobile layouts, including delayed new-view rendering, same-URL replacement, hash navigation, rapid switches and no-snow changes. JavaScript and archive checks were also performed. This focused update was not a new end-to-end rerun of every unrelated setting; browser tests cannot guarantee support for all custom Home Assistant cards.

## Repository contents / Repository-Inhalt

```text
hacs.json
README.md
RELEASE.md
CHANGELOG.md
LICENSE
dist/
  weather-fx-dashboard.js
  easter-eggs.webp
```

No project logo or local Buy Me a Coffee branding assets are included. The README links to the original button served directly by the brand's CDN.
