# Changelog / Änderungsverlauf

## 20261210.190135 — 10.12.2026 — Vollständige Gerätesynchronisierung / Full per-user device synchronization

**Deutsch**

- Alle **87 konfigurierbaren Einstellungen** einschließlich Wetterquellen, zusätzlicher Sensoren/Attribute, Animationen, Schnee- und Windphysik, Feiertagen, Tests, Erdbeben, Sprache und Darstellung werden zentral je Home-Assistant-Benutzer gespeichert.
- Änderungen werden über Home Assistants benutzerbezogene WebSocket-API auf anderen verbundenen Geräten aktualisiert. Bei unterbrochener Verbindung bleiben Änderungen pro Benutzer lokal zwischengespeichert und werden später abgeglichen.
- Einmalige Migration vorhandener browserlokaler Einstellungen; bestehende zentrale Einstellungen werden nicht durch veraltete lokale Kopien überschrieben.
- Feldweise Merge-Logik mit deterministischen Versionsmarkierungen reduziert Konflikte bei parallelen Bearbeitungen; ohne serverseitiges Compare-and-swap besteht keine absolute Transaktionsgarantie.
- Sichtbarer Verbindungs-/Synchronisierungsstatus in **Allgemein**; vollständig deutsch/englisch. Bereits eigenständig synchronisierte Geburtstage bleiben erhalten.
- Testumfang: JS-Syntaxprüfung, simulierte Mehrgeräte-, Offline-, Migrations-, Benutzertrennungs- und Paralleländerungstests, Browser-UI-Smoke-Test. Ein Test mit einem realen Home-Assistant-Server wurde nicht durchgeführt.

**English**

- Synchronize **all 87 configuration fields** across devices per authenticated Home Assistant user, including sensor mappings, animation switches, physics controls, holidays, simulation, earthquake, language and display options.
- Live WebSocket updates, user-scoped offline caching and automatic reconciliation on reconnect.
- One-time migration of older local browser preferences without overwriting existing central preferences.
- Per-field deterministic merge marks reduce losses under concurrent edits; no absolute atomicity guarantee because the generic Home Assistant user-data API has no compare-and-swap.
- Clear sync status in **General**, in German and English. Existing personal birthday synchronization remains independent and intact.
- Verified with JS syntax, mocked multi-device/offline/concurrent tests and a browser UI smoke test. Not yet verified against an actual Home Assistant server.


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
