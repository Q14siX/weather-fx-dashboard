# Weather FX Dashboard

<p align="center"><strong>🇩🇪 Lebendiges Wetter und besondere Tage auf jedem Home-Assistant-Dashboard.</strong><br><strong>🇬🇧 Living weather and special occasions across your Home Assistant dashboards.</strong></p>

<p align="center">
  <a href="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Beispiel.png">
    <img src="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Beispiel.png" alt="Weather FX Dashboard – Beispielansicht auf einem Home-Assistant-Dashboard / Example view on a Home Assistant dashboard" width="960">
  </a>
</p>

<p align="center"><em>🇩🇪 Beispiel: Wettereffekte direkt über den vorhandenen Home-Assistant-Karten. · 🇬🇧 Example: Weather effects displayed directly over existing Home Assistant cards.</em></p>

<p align="center"><a href="https://buymeacoffee.com/q14six"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee — Q14siX" height="50"></a></p>

**Version 20261210.172818 · Erstveröffentlichung / Initial Release · [Deutsch](#-deutsch) · [English](#-english) · [Release-Hinweise / Release notes](RELEASE.md) · [Änderungsverlauf / Changelog](CHANGELOG.md) · [Installation](#installation-und-erste-schritte)**

---

## 🇩🇪 Deutsch

### Was ist Weather FX Dashboard?

**Weather FX Dashboard** verwandelt Home-Assistant-Dashboards in eine lebendige Oberfläche, auf der Wetterlagen und besondere Tage unmittelbar sichtbar werden. Wolken ziehen über den Bildschirm, Regentropfen fallen, Schnee bleibt auf passenden Flächen liegen, Sonnenlicht und Blitze sorgen für Atmosphäre. Zu Feiertagen können zusätzlich thematisch passende Animationen erscheinen. Alles geschieht direkt über dem gewohnten Dashboard; deine vorhandenen Karten, Anzeigen und Bedienelemente bleiben erhalten. Du musst nicht für jede Seite eine eigene Wetterkarte einrichten.

Die Erweiterung eignet sich für Wanddisplays, Tablets, Computer und Smartphones. Du kannst einen dezenteren Hintergrundeffekt oder eine auffällige Wetterinszenierung wählen und einzelne Effekte nach Geschmack ein- und ausschalten.

### Welche Wettereffekte gibt es?

| Wetter / Situation | Was du auf dem Dashboard siehst |
| --- | --- |
| ☀️ Sonne und klarer Himmel | Ein heller, freundlicher Eindruck; bei Nacht verändert sich die Stimmung passend. |
| ☁️ Bewölkung | Wolken ziehen dynamisch über die Anzeige und reagieren auf veränderte Wetterverhältnisse. |
| 🌧️ Regen | Tropfen fallen herab; an Dashboard-Karten können Wasserläufe sichtbar werden. |
| ❄️ Schnee | Flocken treiben über den Bildschirm und können sich an Kanten sowie am unteren Bildrand sammeln. |
| 🌨️ Hagel | Hagelkörner fallen und können sichtbar abprallen. |
| 💨 Wind und Sturm | Wind beeinflusst die Bewegung der Wetterelemente und lässt Karten behutsam schwingen. |
| ⛈️ Gewitter | Blitze und weitere passende Effekte begleiten die Wetterlage. |
| 🌫️ Nebel | Ein weicher Dunst vermittelt neblige Sicht. |
| 🧊 Frost | Kristallartige Frosteffekte sorgen für winterliche Atmosphäre. Kristalle zerbrechen beim Klick oder Fingertipp in einzelne Eisstücke. |
| 🌡️ Hitze | Hitzeflimmern und Schweißeffekte können hohe Temperaturen verdeutlichen. |
| 🌈 Regenbogen | Ein stimmungsvoller Regenbogen kann erscheinen. |
| 🌪️ Staub | Bewegte Staubpartikel zeigen trockene, windige Verhältnisse. |
| 🌧️ Gefrierender Regen | Eine eigenständige Darstellung ergänzt winterliche Regenlagen. |

Die Intensität und verfügbare Ausprägung hängen von deinen Einstellungen sowie den verfügbaren Wetterinformationen ab. Es muss nicht jeder Effekt gleichzeitig zu sehen sein.

**Sturm-Buchstaben (keine Ballons):** Bei aktiviertem Effekt und Wind/Böen ab 95 km/h werden zufällig normale Kartentexte in einzelne Buchstaben zerlegt. Die Buchstaben fallen zum Bildschirmrand, werden vom Wind aus dem Bild getragen und der ursprüngliche Text blendet danach sanft wieder ein. Die gewünschte Anzahl gleichzeitig betroffener, sichtbar verfügbarer Texte ist von 1 bis 8 einstellbar. Der Regler ist nicht nur eine ungenutzte Obergrenze. Geburtstags-Buchstabenballons sind davon völlig unabhängig.

**Windrichtung:** Wind wirkt ausschließlich horizontal: **1–179° nach rechts, 181–359° nach links, 0° und 180° ohne seitliche Winddrift**. Der Testmodus verwendet die Richtung, *in die* der Wind weht. Home Assistant liefert bei `wind_bearing` die Richtung, *aus der* er kommt; diese wird vor der Animation umgerechnet. Bei 0°/180° entfallen auch windbedingtes Kartenschwingen, bewegte Windlinien und weggewehte Kartentexte. Schwerkraft und Auftrieb bleiben unverändert.

**Eiskristalle antippen:** Im Frostmodus lassen sich sichtbare Kristalle auf dem Dashboard und auf Karten mit einem Mausklick oder kurzen Fingertipp zerbrechen. Die kleinen Eisstücke werden von Schwerkraft und gegebenenfalls seitlichem Wind beeinflusst. Eine Wisch- bzw. Scrollgeste löst keinen Kristallbruch aus. Nach einer kurzen Pause wachsen neue Kristalle nach.

**Schneehöhen:** Die zwei Maximalhöhen werden in Prozent der sichtbaren Bildschirmhöhe festgelegt (Karten: 0–18 %, unterer Displayrand: 0–50 %). Sie begrenzen jede einzelne Schneehöhe – auch nach dem Zusammenschieben von Schnee. Änderungen greifen sofort für bereits angesammelten Schnee, 0 % entfernt die jeweilige Schneeschicht vollständig. Schnee am unteren Displayrand bleibt nach Ende des Schneefalls sichtbar. **Wegwischen per Maus/Finger** und **langsames Abtauen ab Plusgraden** besitzen separate Schalter. Auch beim Drehen des Displays bleibt die vorhandene Schneeschicht erhalten.


**Temperaturabhängige Schneeschmelze:** Sobald kein Schnee mehr fällt und die gemessene Temperatur über 0 °C liegt, taut vorhandener Schnee langsam **von seiner oberen Oberfläche nach unten** ab. Die Geschwindigkeit steigt moderat mit der Temperatur. Bei 0 °C und kälter sowie bei fehlender Temperatur bleibt der Schnee liegen. Das gilt bei aktivierter Abtauoption auch bei Regen, für Karten, den unteren Displayrand und Schnee auf Dekorationen. Innerhalb des Testmodus bleibt Schnee beim Wechsel von „Schneefall“ zu „sonnig“ erhalten, damit sich die Schmelze mit einer positiven Testtemperatur beobachten lässt. Der Wechsel zwischen Test- und Livebetrieb setzt simulierten Schnee aus Sicherheits- und Trennungsgründen zurück.

**Zusätzliche Schnee- und Regenphysik:** Die Schneeoberfläche auf Karten wackelt bei Wind mit ihrer Karte. Beim Scrollen rieselt vorhandener Kartenschnee ab; Schnee am unteren Displayrand reagiert **richtungsabhängig**: Wenn der Dashboard-Inhalt beim Hochscrollen nach unten wandert, wird die Schneedecke nach unten gedrückt und setzt sich; beim Herunterscrollen kann sie kurz und sanft als **zusammenhängende Schneedecke ohne Blockgrenzen** abheben und fällt zum unteren Rand zurück. Ein Richtungswechsel beschleunigt abgehobenen Schnee nach unten, statt ihn hochspringen zu lassen. Wasser, das von Karten abtropft, setzt eine tatsächlich angesammelte Nässemenge voraus; Schneeabrutsch erzeugt keine beliebig großen Schneeklumpen. Heruntergewehte gewöhnliche Buchstaben und Zahlen gleiten bei vorhandener Bodenschneedecke über deren unebenes Höhenprofil, statt durch den Schnee zu fallen. Die allgemeine Intensität steuert die sichtbare Wirkung der Wetter-, Wind- und Feiertagsanimationen; physikalische Temperaturgrenzen sind davon unabhängig.

**Optionales Erdbeben:** Über „Wetter & Quellen → Optionale Ereignissensoren“ lässt sich ausdrücklich ein numerischer Home-Assistant-Magnitudensensor mit optionalem Attribut und Auslöseschwelle angeben. Ohne diese Konfiguration wird kein Erdbeben automatisch ausgelöst. Die Stärke bestimmt, wie stark Karten vorübergehend wackeln. Bei Erschütterungen können **einzelne Buchstaben oder Ziffern**, nicht ganze Texte, abbrechen und herunterfallen; andere Zeichen wackeln oder bleiben leicht schief stehen, bis sie zurückgesetzt werden. Bereits abgelagerter Kartenschnee kann durch das Beben als echte Schnee-Partikel herabfallen. Die zugrunde liegenden Sensorwerte und Texte bleiben unverändert. Im Testbereich kannst du eine Magnitude simulieren und hinterbliebene Schrägstellungen zurücksetzen. Eine bloße Entfernung einer Geolocation-Entität ist **keine** Magnitude.

**Echte Karten statt Überschriften als Aufprallfläche:** Schnee, Regen, Hagel und von oben fallende Feiertagsobjekte verwenden dieselbe Erkennung physisch sichtbarer Kartenflächen. Reine Überschriften-/Titelkarten, transparente Kartenhüllen und unsichtbare interne Bereiche werden nicht als Auffang- oder Aufprallfläche behandelt. Schnee bleibt deshalb nicht mehr auf solchen Textelementen hängen; Regentropfen und Hagelkörner prallen dort ebenfalls nicht ab. An den tatsächlichen Kartenoberkanten bleiben gelegentliche Kollisionen erhalten. Die Erkennung umfasst auch sichtbar gezeichnete benutzerdefinierte und bildschirmbreite Karten.

**Karten sind keine Wettersperren:** Die meisten Schnee-, Regen- und Hagelpartikel ziehen sichtbar vor den Karten vorbei. Nur gelegentlich bleiben Flocken auf einer Kartenkante liegen, prasseln Tropfen darauf oder prallt ein Hagelkorn ab. Schnee kann sich mit der Zeit trotzdem ansammeln. Beim Scrollen gleiten Teile der Schneeschicht von den Karten ab und fallen sichtbar herunter (in den Einstellungen deaktivierbar). Mit der Maus oder dem Finger berührte Wolken lösen sich entlang der Bewegung auf.

**Beim Wechsel des Dashboards oder einer Ansicht:** Bereits angesammelter Schnee löst sich von den bisherigen Karten und fällt als sichtbare Schneepartikel herunter. Die Schneedecke am unteren Bildschirmrand gleitet als **eine zusammenhängende Fläche** aus der alten Ansicht. Die neue Ansicht bekommt eine **eigene, frisch erkannte Kartenlandschaft**: Alter Schnee oder veraltete Kartenkollisionen werden nicht auf neue Karten übertragen. Weil Home Assistant Karten teilweise erst nach dem Navigieren lädt, wird die Erkennung kurzzeitig wiederholt – auch für Karten in offenen Shadow-DOM-Bereichen. Ohne vorhandenen Schnee entsteht beim Wechsel kein künstlicher Schnee.



### Feiertage, Geburtstage und besondere Anlässe

| Anlass | Animation |
| --- | --- |
| 🎄 Weihnachten | Geschenkpakete und Christbaumkugeln können auftauchen, landen, ins Rollen kommen oder zerbrechen. |
| 🐣 Ostern | Bunte Ostereier bewegen sich über das Dashboard, können aneinanderstoßen und zerbrechen. |
| ❤️ Valentinstag | Herzen steigen über die Ansicht auf. |
| 🎈 Geburtstage | Ballons und einzeln geformte Buchstabenballons zeigen den hinterlegten Namen. Auf Geburtstags-Textbanner wird verzichtet. |
| 🎆 Silvester | Raketen und Feuerwerk schaffen Festtagsstimmung. |

Du bestimmst, welche Anlässe du sehen möchtest. Automatische Feiertagseffekte richten sich nach dem Datum und der Uhrzeit von Home Assistant. Die Geburtstagsliste ist persönlich: Wenn du dich auf mehreren Geräten mit demselben Home-Assistant-Benutzer anmeldest, wird die Liste zwischen diesen Geräten automatisch abgeglichen. Zusätzliche Synchronisierungsknöpfe sind nicht nötig. Bei fehlender Verbindung kann die Aktualisierung verzögert sein.


### Einstellungen einfach erklärt

Über das Wettersymbol unten rechts öffnest du die Einstellungen. Hier kannst du auswählen, welche Wetterquelle verwendet werden soll, welche Effekte aktiv sind und wie sie sich darstellen. Für feinere Reaktionen können weitere passende Wetterwerte berücksichtigt werden, soweit sie in Home Assistant verfügbar sind. Der Einstellungsbereich zeigt auch die verwendeten Wetterinformationen und ihren Status.

Du kannst unter anderem die sichtbare Wirkung von Wolken, Niederschlag, Wind, Schneeablagerungen, Kartenbewegungen und Festtagseffekten deinen Vorlieben anpassen. Änderungen lassen sich direkt im Dashboard beobachten. Bestimmte globale Einstellungen können Administratorrechte voraussetzen.


### 📷 Einstellungsseiten / Settings screenshots

Die folgenden fünf Screenshots wurden mit **`20261210.154136`** aufgenommen; der Aufbau der Einstellungen bleibt auch in der aktuellen Version unverändert. Klicke auf ein Bild, um es in voller Größe anzusehen. Die Bilddateien werden im GitHub-Repository im Ordner **`medien/`** abgelegt.

These five screenshots were captured with **`20261210.154136`**; the settings layout remains unchanged in the current release. Click an image to view it at full size. The images are stored in the repository's **`medien/`** folder.

<table>
  <tr>
    <th>🌤️ Wetter &amp; Quellen<br>Weather &amp; Sources</th>
    <th>✨ Animationen<br>Animations</th>
  </tr>
  <tr>
    <td align="center"><a href="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Wetter%20%26%20Quellen.png"><img src="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Wetter%20%26%20Quellen.png" alt="Weather FX Dashboard – Wetter & Quellen / Weather & Sources" width="260"></a></td>
    <td align="center"><a href="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Animationen.png"><img src="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Animationen.png" alt="Weather FX Dashboard – Animationen / Animations" width="260"></a></td>
  </tr>
  <tr>
    <th>🎊 Feiertage<br>Holidays</th>
    <th>🧪 Tests<br>Tests</th>
  </tr>
  <tr>
    <td align="center"><a href="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Feiertage.png"><img src="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Feiertage.png" alt="Weather FX Dashboard – Feiertage / Holidays" width="260"></a></td>
    <td align="center"><a href="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Tests.png"><img src="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Tests.png" alt="Weather FX Dashboard – Tests / Tests" width="260"></a></td>
  </tr>
  <tr>
    <th colspan="2">⚙️ Allgemein / General</th>
  </tr>
  <tr>
    <td colspan="2" align="center"><a href="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Allgemein.png"><img src="https://raw.githubusercontent.com/Q14siX/weather-fx-dashboard/main/medien/Allgemein.png" alt="Weather FX Dashboard – Allgemein / General" width="440"></a></td>
  </tr>
</table>

### Tastenkombinationen unter Windows und macOS

Die folgenden Kürzel sind direkt in Weather FX Dashboard implementiert. Auf dem Mac entspricht die Taste **⌥ Option (Wahltaste)** der Windows-Taste **Alt**. **⇧** bedeutet **Umschalt (Shift)**. **⌘ Command** und **Strg/Ctrl** werden für diese Kürzel **nicht** verwendet.

| Funktion | Windows | macOS |
|---|---|---|
| Wettereinstellungen öffnen oder schließen | `Alt + Umschalt + W` | `⌥ Option + ⇧ Umschalt + W` |
| Weather FX Dashboard vollständig deaktivieren | `Alt + Umschalt + X` | `⌥ Option + ⇧ Umschalt + X` |
| Geöffnetes Einstellungsfenster schließen | `Esc` | `Esc` |
| Zum vorherigen / nächsten Einstellungsreiter wechseln | `←` / `→` | `←` / `→` |
| Zum ersten / letzten Einstellungsreiter wechseln | `Pos1` / `Ende` (`Home` / `End`) | `Home` / `End` (auf vielen MacBook-Tastaturen `Fn` bzw. `🌐 + ←` / `Fn` bzw. `🌐 + →`) |

**Hinweise zur Bedienung:**

- `Alt/Option + Umschalt + W` ist besonders nützlich, wenn das Wettersymbol ausgeblendet ist. Das Kürzel zum Öffnen/Schließen greift **nicht**, während der Fokus in einem Eingabefeld, Textbereich oder Auswahlfeld liegt.
- `Alt/Option + Umschalt + X` ist **kein Ein-/Aus-Umschalter**: Es deaktiviert die Erweiterung. Zum erneuten Aktivieren öffne die Einstellungen mit `Alt/Option + Umschalt + W` und aktiviere die Erweiterung im Bereich **Darstellung** wieder.
- Für `←`, `→`, `Home` und `End` muss zunächst ein **Reiter im Einstellungsfenster den Tastaturfokus** haben (gegebenenfalls mit `Tab` dorthin wechseln). Die Pfeiltasten wirken dann auf die Reiterauswahl, nicht global im Dashboard.
- Auf manchen Systemen, in bestimmten Browsern oder bei aktiven Betriebssystem-Kurzbefehlen können Tastenkombinationen bereits anderweitig belegt sein. Nutze in diesem Fall das Wettersymbol beziehungsweise die sichtbaren Bedienelemente. Auf Touch-Geräten sind keine Hardwaretasten erforderlich.


### Testmodus: alles ansehen, unabhängig vom Wetter

Im **Testbereich** kannst du Wetterphänomene und Festtage einzeln ausprobieren, ohne auf Regen, Gewitter, Schnee oder den nächsten Feiertag warten zu müssen. Mehrere passende Wettereffekte können gemeinsam ausprobiert werden. Simulierte Werte helfen, die Darstellung zu beurteilen. Für die Festtage stehen eigene Tests bereit; Weihnachten, Ostern, Valentinstag und Silvester werden als alternative Anlässe getestet. Der Geburtstag lässt sich zusätzlich testen. Nach dem Test kehrst du zum normalen Betrieb zurück.


### Farben und Betriebszustand

Das Wettersymbol signalisiert auf einen Blick den Zustand: **Grün** steht für den regulären Betrieb mit gültigen Wetterdaten, **Gelb** für den Testmodus, **Rot** für einen Fehler und **Cyan** für inaktive Effekte. Bei Problemen kannst du die Anzeige und die Wetterquelle in den Einstellungen überprüfen.

### Smartphone, Tablet und Computer

Weather FX Dashboard passt seine Darstellung an unterschiedliche Bildschirmgrößen und Ausrichtungen an. Du kannst dasselbe Home-Assistant-Dashboard auf dem Wandtablet, dem MacBook und dem Smartphone verwenden. Wetter- und Darstellungseinstellungen können geräte- bzw. browserbezogen sein; die persönliche Geburtstagsliste wird für denselben Home-Assistant-Benutzer zentral verwaltet.


### Installation und erste Schritte

1. Öffne HACS bzw. den Home Assistant Marketplace und füge bei Bedarf das Repository `https://github.com/Q14siX/weather-fx-dashboard` als benutzerdefiniertes Dashboard-Repository hinzu.
2. Installiere **Weather FX Dashboard** als Dashboard-Erweiterung. Alternativ kannst du das vollständige Projektarchiv mit dem **HACS Erweiterungsmanager** installieren.
3. Lade dein Home-Assistant-Dashboard neu. Unten rechts sollte das Wettersymbol erscheinen.
4. Öffne die Einstellungen, wähle deine Wetterquelle und aktiviere die gewünschten Effekte.
5. Prüfe mit dem Testbereich, wie alles auf deinem Bildschirm aussieht.

Für die normale Installation ist keine separate Wetterkarte auf jeder Seite erforderlich. HACS beziehungsweise der Home Assistant Marketplace registriert die Ressource bei einer regulären Dashboard-Installation im von Home Assistant verwalteten Ressourcenmodus automatisch. Beim ausdrücklich YAML-verwalteten Ressourcenmodus kann eine manuelle Eintragung erforderlich sein.

**GitHub-/HACS-Paketaufbau:** `hacs.json`, `README.md`, `RELEASE.md`, `CHANGELOG.md` und `LICENSE` liegen direkt im Repository-Stamm. In `dist/` liegen **genau einmal** `weather-fx-dashboard.js` und die zur Laufzeit benötigte Grafik `easter-eggs.webp`. HACS installiert beide aus demselben Verzeichnis; eine weitere Kopie der JavaScript-Datei im Repository-Stamm darf nicht angelegt werden. Es werden **keine Projektlogos** oder lokalen Buy-Me-a-Coffee-Icons mitgeliefert. Das originale Buy-Me-a-Coffee-Markenbild wird direkt von `cdn.buymeacoffee.com` geladen und nicht mitgeliefert.

### Häufige Fragen

**Brauche ich spezielle Dashboard-Karten?** Nein. Die Effekte werden global eingeblendet. Vorhandene Karten können weiterhin benutzt werden.

**Kann ich bestimmte Wettereffekte abschalten?** Ja, die Animationen lassen sich einzeln steuern.

**Kann ich Weihnachten oder Schnee im Sommer ausprobieren?** Ja, der Testmodus ist unabhängig vom tatsächlichen Wetter und Datum.

**Werden Geburtstage auf Smartphone und Computer angezeigt?** Ja, sofern auf beiden Geräten derselbe Home-Assistant-Benutzer verwendet wird und die Verbindung zur zentralen Speicherung funktioniert.

**Warum sieht mein Smartphone anders aus?** Manche Anzeigeeinstellungen gelten nur für das jeweilige Gerät bzw. dessen Browser; außerdem kann die kleinere Bildschirmfläche die Darstellung beeinflussen.

**Ist eine manuelle Registrierung der Dashboard-Ressource nötig?** Im normalen, durch Home Assistant verwalteten Ressourcenmodus sollte HACS beziehungsweise der HACS Erweiterungsmanager das übernehmen. Bei ausdrücklich in YAML verwalteten Ressourcen gelten besondere Einschränkungen.

---

## 🇬🇧 English

### What is Weather FX Dashboard?

**Weather FX Dashboard** brings weather conditions and special occasions to life on your Home Assistant dashboards. Clouds move across the screen, rain falls, snow settles on surfaces, and sunlight or lightning adds atmosphere. Special animations can celebrate holidays and birthdays. The effects appear over the dashboards you already use; existing cards, controls and information remain in place. There is no need to add a separate weather card to every dashboard page.

It works with wall displays, tablets, desktop computers and smartphones. You can choose a subtle atmosphere or more prominent animations and turn individual effects on and off.

### What weather effects are available?

| Weather / condition | What you will see |
| --- | --- |
| ☀️ Sunshine and clear skies | A bright atmosphere, with a different look after dark. |
| ☁️ Clouds | Animated clouds move across the screen in response to conditions. |
| 🌧️ Rain | Falling drops and water running along dashboard-card edges. |
| ❄️ Snow | Drifting snowflakes that can settle on edges and along the bottom of the display. |
| 🌨️ Hail | Falling hailstones that may bounce off surfaces. |
| 💨 Wind and storms | Wind changes the movement of particles and can gently sway entire cards. |
| ⛈️ Thunderstorms | Lightning and additional storm effects. |
| 🌫️ Fog | A soft veil of mist. |
| 🧊 Frost | Frost-crystal effects for a wintry appearance. |
| 🌡️ Heat | Shimmering heat and sweat effects. |
| 🌈 Rainbow | An atmospheric rainbow effect. |
| 🌪️ Dust | Moving dust particles in dry and windy conditions. |
| 🌧️ Freezing rain | A dedicated effect for freezing-rain conditions. |

The exact appearance depends on your settings and the weather information available from Home Assistant. Not every effect appears at the same time.

**Storm letters (not balloons):** When enabled and wind or gusts reach 95 km/h, ordinary card labels split into flying characters. They fall toward the screen edge, are blown offscreen, and the original text slowly fades back in. Choose how many distinct, eligible visible texts (1–8) are affected simultaneously, rather than only defining an unreached maximum. Birthday foil-letter balloons are independent.

**Tap to shatter ice crystals:** In frost conditions, clicking or tapping a visible ice crystal shatters it into small pieces affected by gravity and optional horizontal wind. A scrolling swipe does not trigger shattering; new crystals grow after a short pause.

**Wind direction:** Wind acts only horizontally: 1–179° moves right, 181–359° moves left; at exactly **0° and 180° there is no sideways drift**. These degrees denote where the wind blows **to** in test mode. Home Assistant's live `wind_bearing` reports where it comes **from**, and is converted before use. At these neutral headings, card sway, moving wind streaks and wind-blown card text are suppressed; gravity and buoyancy remain independent.

**Snow height limits:** Both maximum heights are percentages of the visible screen height (cards: 0–18%; lower screen edge: 0–50%). Caps apply per position, including after snow is pushed around. Existing snow is adjusted immediately when a slider changes; 0% clears that layer entirely. Snow along the lower edge remains after snowfall stops. **Mouse/touch wiping** and **temperature-based thawing** have separate toggles. Existing accumulation is preserved when the display orientation changes.


**Temperature-dependent snowmelt:** When snowfall ends and the reported temperature rises above 0 °C, accumulated snow gradually recedes **from the top of the snow layer downward**. Warmer readings produce somewhat faster melting. At or below freezing, or when the temperature is unavailable, the snow stays in place. With thawing enabled, this applies to cards, the lower screen edge and decorations—even during rain. Within test mode, snow persists when you change the test weather from snowy to sunny, allowing you to test thawing using a positive test temperature. Switching between test and live modes clears simulated snow to keep the scenarios isolated.

**Additional snow and runoff physics:** Snowcaps sway with their own cards in wind. Scrolling sheds accumulated card snow; snow at the lower screen edge now responds to **scroll direction**. When scrolling upward moves dashboard content down, the bank is pressed downward and settles. In the reverse direction it may gently lift as **one seamless snowbank** and fall back without segmented blocks, abrupt jumps or duplication. Card runoff now consumes water actually accumulated on a card; falling snow chunks are proportional to the amount released. Storm-blown ordinary letters and numbers travel along the uneven ground-snow surface rather than clipping through it. The global Intensity slider scales the appearance of weather, wind and holiday effects; physical temperature thresholds are independent of visual intensity.

**Changing dashboards or views:** Existing card snow detaches as visibly falling flakes, while the bank at the lower screen edge leaves as **one continuous snow profile**. Old snow and outdated collision surfaces are never assigned to the new view. Cards are detected again after navigation, including content loaded asynchronously and cards in open shadow roots. Switching views without accumulated snow does not create artificial snowfall.

**Optional earthquake effects:** Under Weather & sources → Optional event sensors, explicitly configure a numeric Home Assistant magnitude sensor, optionally an attribute, and a trigger threshold. Without that configuration, no automatic earthquake is triggered. The magnitude drives reversible shaking of dashboard cards. Individual letters and digits, rather than complete labels, may visually fall or stay tilted until reset. Real accumulated snow may shake off the cards during a quake. The underlying Home Assistant readings and text remain unchanged. Test a magnitude and reset persistent tilts in the Tests tab. A geolocation entity's distance is **not** an earthquake magnitude.

**Only real card surfaces catch falling effects:** Snow, rain, hail and falling seasonal decorations all use the same physical-card surface detection. Heading/title-only cards, transparent wrappers and invisible internal containers do not catch particles or objects. Snow cannot accumulate on these labels, and rain/hail won't splash or bounce there. Occasional interactions with genuinely visible card edges remain, including wide and visually bounded custom cards.

**Cards are not weather barriers:** Most snowflakes, raindrops and hailstones keep passing in front of cards. Only a subset settles, splashes or bounces at the edges. Snow can still gradually accumulate. Scrolling makes part of the accumulated snow detach and fall visibly (configurable). Clouds dissolve along your mouse or touch path.



### Holidays, birthdays and celebrations

| Occasion | Animation |
| --- | --- |
| 🎄 Christmas | Gifts and baubles can fall, stack, roll or break. |
| 🐣 Easter | Colourful eggs move, collide and may break. |
| ❤️ Valentine's Day | Hearts float upwards. |
| 🎈 Birthdays | Balloons and separate letter-shaped balloons display the saved name, without text banners. |
| 🎆 New Year's Eve | Rockets and fireworks add a festive touch. |

You choose the occasions you want to display. Automatic holiday effects use the date and time reported by Home Assistant. Your birthday list belongs to your Home Assistant user; it is automatically shared between devices signed in with the same account. There is no manual sync button. Synchronization may be delayed when offline.


### Understanding the settings

Open the settings using the weather icon in the bottom-right corner. Choose your weather source, enable or disable effects and adjust their appearance. Where available, additional Home Assistant weather information can make the animations more responsive. The settings also show which weather information is currently being used and its status.

You can fine-tune the appearance of clouds, precipitation, wind, snow deposits, card movement and holiday animations. Changes can be previewed directly on your dashboard. Some global settings may require administrator permissions.


### Keyboard shortcuts on Windows and macOS

The shortcuts below are implemented by Weather FX Dashboard itself. On a Mac, **⌥ Option (Alt)** corresponds to **Alt** on Windows. **⇧** means **Shift**. These shortcuts do **not** use **⌘ Command** or **Ctrl**.

| Action | Windows | macOS |
|---|---|---|
| Open or close Weather FX settings | `Alt + Shift + W` | `⌥ Option + ⇧ Shift + W` |
| Disable Weather FX Dashboard completely | `Alt + Shift + X` | `⌥ Option + ⇧ Shift + X` |
| Close the open settings panel | `Esc` | `Esc` |
| Move to the previous / next settings tab | `←` / `→` | `←` / `→` |
| Select the first / last settings tab | `Home` / `End` | `Home` / `End` (often `Fn` or `🌐 + ←` / `Fn` or `🌐 + →` on MacBook keyboards) |

**Usage notes:**

- `Alt/Option + Shift + W` is useful when the weather settings icon is hidden. It does **not** open or close settings while the keyboard focus is inside an input, textarea or select field.
- `Alt/Option + Shift + X` is **not a toggle**: it disables the extension. To re-enable it, open settings with `Alt/Option + Shift + W` and switch the extension back on under **Display**.
- `←`, `→`, `Home` and `End` navigate settings tabs **only when a tab has keyboard focus** (use `Tab` to focus a settings tab first if necessary).
- Some browsers and operating systems reserve certain shortcuts. If one is intercepted, use the weather icon or the visible controls instead. Touch devices do not require a physical keyboard.


### Try every effect with Test mode

The **Test** section lets you preview weather and holiday effects even on a sunny day or outside the holiday season. Try individual effects or suitable combinations, and use simulated weather values to see how they respond. Christmas, Easter, Valentine's Day and New Year's Eve are alternative holiday scenarios; birthdays can be tested independently. Return to normal mode when you are done.


### Status at a glance

The weather icon shows the current state: **Green** means normal operation with valid weather data; **Yellow** means test mode; **Red** signals an error; and **Cyan** indicates inactive effects. Check the settings and weather source if something does not look right.

### Mobile, tablet and desktop

The effects adapt to different screen sizes and orientations. You can use the same Home Assistant dashboard on your wall tablet, MacBook and smartphone. Some weather and display preferences are browser- or device-specific, while your personal birthday list is stored centrally for your Home Assistant account.


### Installation and getting started

1. Open HACS or Home Assistant Marketplace. If necessary, add `https://github.com/Q14siX/weather-fx-dashboard` as a custom Dashboard repository.
2. Install **Weather FX Dashboard** as a dashboard extension. Alternatively, use the complete ZIP with **HACS Erweiterungsmanager**.
3. Reload your Home Assistant dashboard and look for the weather icon in the bottom-right corner.
4. Choose your weather source and enable the effects you like.
5. Open Test mode to preview the animations on your device.

No separate weather card is needed on each dashboard page. HACS or the Home Assistant Marketplace automatically registers the resource for regular Dashboard installs in Home Assistant-managed resource storage. Explicitly YAML-managed resources may require manual registration.

**GitHub/HACS package structure:** Keep `hacs.json`, `README.md`, `RELEASE.md`, `CHANGELOG.md` and `LICENSE` at the repository root. The `dist/` directory contains **exactly one** `weather-fx-dashboard.js` and the required `easter-eggs.webp` asset. HACS installs both from the same directory; do not put another copy of the JavaScript file in the repository root. No project logo or local Buy Me a Coffee icons are included. The original Buy Me a Coffee button is loaded directly from `cdn.buymeacoffee.com`; no local copy is shipped.

### Frequently asked questions

**Do I need special dashboard cards?** No, the animations appear globally over your existing dashboard.

**Can I disable individual animations?** Yes, you can configure them separately.

**Can I preview snow or Christmas effects in summer?** Yes, Test mode works independently of the actual weather and date.

**Will birthdays appear on both my phone and computer?** Yes, when both use the same Home Assistant user and central syncing is available.

**Why does my phone look different?** Some display preferences are specific to the browser or device, and a smaller screen may present the effects differently.

**Do I need to register a dashboard resource manually?** Not with the normal, Home Assistant-managed resource storage when HACS or the HACS extension manager registers it. YAML-managed setups are a special case.

---

## ❤️ Unterstützung / Support

🇩🇪 Wenn dir die Erweiterung gefällt und du die Weiterentwicklung unterstützen möchtest, freue ich mich über einen Kaffee.  
🇬🇧 If you enjoy this extension and would like to support future development, you can buy me a coffee.

<a href="https://buymeacoffee.com/q14six"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee — Originalbutton" height="55"></a>



**https://buymeacoffee.com/q14six**

*Hinweis / Note:* Nur beim Anzeigen dieser README wird das Original-Buttonbild vom Buy-Me-a-Coffee-CDN geladen (externe Verbindung). Die Home-Assistant-Erweiterung selbst bindet dafür keine externen Dienste ein. / The original button is retrieved from the Buy Me a Coffee CDN when viewing this README; the Home Assistant plugin itself makes no such request.


**Projekt / Project:** [Q14siX/weather-fx-dashboard](https://github.com/Q14siX/weather-fx-dashboard) · **Lizenz / License:** [MIT](LICENSE)


---

### Release und Prüfinformationen / Release & verification

Die Hinweise zur Erstveröffentlichung, Kompatibilität, den Fehlerbehebungen und den Prüfumfängen stehen in [RELEASE.md](RELEASE.md).

For initial publication, supported installation paths, resolved defects and the test scope, consult [RELEASE.md](RELEASE.md).
