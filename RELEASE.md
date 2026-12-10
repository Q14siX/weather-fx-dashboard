# Weather FX Dashboard — Update: vollständige Gerätesynchronisierung / Full Device Sync

**Release:** `20261210.190135`  
**Date / Datum:** 10 December 2026 / 10. Dezember 2026  
**Repository:** [`Q14siX/weather-fx-dashboard`](https://github.com/Q14siX/weather-fx-dashboard)  
**Type / Typ:** Home Assistant HACS / Marketplace Dashboard plugin  
**License / Lizenz:** MIT

## Neu in diesem Update / New in this update

**DE:** Alle 87 Konfigurationseinstellungen werden über Home Assistants benutzerbezogenen, serverseitigen Frontend-Speicher zwischen allen Geräten desselben Benutzers synchronisiert. Die Geburtstagsliste bleibt weiterhin separat benutzerbezogen gespeichert. Offlineänderungen werden lokal vorgemerkt und beim erneuten Onlinekontakt zusammengeführt. Vorhandene ältere Browser-Einstellungen werden bei noch leerer zentraler Konfiguration automatisch übernommen. Im Einstellungsbereich **Allgemein** wird der Synchronisierungsstatus angezeigt. Gleichzeitige Änderungen werden feldweise mit deterministischen Versionsmarkierungen zusammengeführt; die generische Home-Assistant-API garantiert keine atomaren konkurrierenden Updates.

**EN:** All 87 configuration fields are stored in Home Assistant's per-user frontend store and automatically synchronized across the user's devices. Birthday records remain in their separate user-scoped store. Offline edits are cached and merged on reconnect. Older browser-only settings are migrated on first connection if no central settings exist. **General** now displays sync status. Field-level deterministic versions help with concurrent edits, but Home Assistant's generic API does not provide atomic conditional writes.

**Verification / Prüfstatus:** JS syntax check, simulated two-device live subscription, legacy migration, isolated user identities, concurrent independent updates, rapid slider edits, offline changes and reconnect, restart cache, and Chromium UI smoke test all passed. Integration testing with a **real** Home Assistant Core instance, HACS install/update and actual iOS/Android clients is **not yet performed**. Diese Bereiche sind ausdrücklich noch ungeprüft.

## 🇩🇪 Veröffentlichungsbeschreibung

Weather FX Dashboard ergänzt sämtliche Home-Assistant-Dashboards um globale, optional einstellbare Wetter- und Festtagsanimationen. Die Effekte orientieren sich an der ausgewählten Wetterentität und lassen sich unabhängig vom realen Wetter testen. Eine zusätzliche Dashboard-Karte ist nicht erforderlich.

**Enthaltene Effekte:** Sonne, Nacht, Wolken, Regen mit gelegentlichen Kartenaufprallen, Schnee mit Ablagerung und Scrollanimation, Hagel, Wind und Böen, Blitz, Nebel, Frostkristalle, Hitze, Regenbogen, Staub, gefrierender Regen, optionale Erdbebenanimationen sowie Weihnachts-, Oster-, Valentinstags-, Silvester- und Geburtstagsanimationen.

**Besondere Interaktionen:** Schnee lässt sich wegwischen und taut bei aktivierter Option oberhalb 0 °C langsam ab; Kartenschnee rieselt bei Scrollen und Erdbeben ab; Schnee am unteren Displayrand bleibt beim Scrollen als zusammenhängende Fläche erhalten. Eiskristalle zerbrechen beim Anklicken oder Antippen. Wind kann ab 95 km/h einzelne Zeichen normaler Kartentexte wegwehen; die Zahl gleichzeitig betroffener Texte ist einstellbar. Bei Erdbeben können einzelne Buchstaben und Ziffern herunterfallen oder schief stehen bleiben, ohne echte Sensorinhalte zu verändern.

### Installation für GitHub / HACS

1. Die Dateien dieses **Repository-Pakets** im Stamm des GitHub-Repositories ablegen. Die Verzeichnisstruktur beibehalten, insbesondere `dist/weather-fx-dashboard.js` und `dist/easter-eggs.webp`.
2. In HACS bzw. im Home-Assistant-Marketplace das Repository bei Bedarf als benutzerdefiniertes Dashboard-Repository hinzufügen und installieren.
3. Das Dashboard im Browser neu laden. Das Wettersymbol unten rechts öffnet die Einstellungen; eine zusätzliche Karte ist nicht erforderlich.
4. Wetterquelle wählen. Alternativ alle Effekte im Testbereich prüfen.

Eine verwaltete Dashboard-Ressource wird von HACS/Marketplace im unterstützten Ressourcenmodus registriert. Bei ausdrücklich in YAML verwalteten Ressourcen kann die Registrierung abweichen. Das Paket enthält bewusst **kein** separates Installationsskript.

**Für ein GitHub-Release als einzelnes Dashboard-ZIP-Asset unter Home Assistant 2026.12 oder neuer:** Die reine Laufzeitverteilung muss `weather-fx-dashboard.zip` heißen und die `dist`-Dateien enthalten. Das hier dokumentierte vollständige, versionsnummerierte Repository-Archiv dient zur Erstbefüllung des GitHub-Repositories. Zur Unterstützung älterer Installationen die JS-Datei und benötigte Grafik gemäß den jeweiligen HACS-Regeln im Repository-`dist` belassen.

### Qualitätssicherung

Dieses Update wurde per JavaScript-Syntaxprüfung, simuliertem Mehrgeräte-Synchronisierungstest (einschließlich Benutzerkontentrennung, Migration, Offlinezustand, Wiederverbindung, gleichzeitiger Änderungen und zahlreicher Reglereingaben) sowie einer browserbasierten UI-Funktionsprüfung getestet. Diese Simulationen ersetzen **keinen** End-to-End-Test in einer echten Home-Assistant-Installation oder auf iOS- und Android-Geräten. Bestehende Wetterphysik und sämtliche früheren Animationstests wurden für dieses reine Synchronisierungsupdate nicht erneut vollständig geprüft.

## 🇬🇧 Initial release notes

Weather FX Dashboard brings configurable weather and celebration animations to every Home Assistant dashboard without requiring a dedicated dashboard card. Select a Home Assistant weather entity or use the independent test mode.

**Effects:** Sunshine, night, moving clouds, rain, snow, hail, wind, lightning, fog, ice crystals, heat, rainbows, dust, freezing rain, optional sensor-driven earthquakes and seasonal/birthday scenes. Weather particles occasionally contact cards, but do not treat them as impenetrable barriers.

**Physics and interaction:** Settled snow can be wiped away or thaw at above-freezing temperatures (independent switches). A continuous snowbank briefly lifts and falls when scrolling, without segmented blocks. Earthquakes shake cards, release real card snow and visually dislodge or tilt individual letters and digits. Storms affect the selected number of eligible card labels at once, with falling glyphs traveling along the real snow height profile. Clicking/tapping ice crystals shatters them.

### Installation

1. Place the contents of this **full repository ZIP** in the root of `Q14siX/weather-fx-dashboard`. Preserve `dist/weather-fx-dashboard.js` and `dist/easter-eggs.webp`.
2. Add the repository to HACS / Home Assistant Marketplace as a custom Dashboard repository if needed, then install it.
3. Reload the dashboard and open settings from the weather icon. A dedicated card is not required.
4. Select your weather entity or use the test mode.

For Home Assistant 2026.12+ Marketplace ZIP release assets, the **runtime archive** must be named `weather-fx-dashboard.zip`, not the timestamped source repository archive. Keep the `dist` source layout for compatibility. No installation shell script is needed.

### Verification

The release passed JavaScript syntax validation, mocked multi-device storage tests (migration, account isolation, concurrent edits, reconnect and rapid slider input) and a browser UI smoke test. These checks do **not** substitute for end-to-end testing against real Home Assistant Core, a HACS installation, iOS or Android. Full animation physics regression was not re-run for this synchronization-only change.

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
