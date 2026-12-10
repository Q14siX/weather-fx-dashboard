/* Weather FX Dashboard — v20261210.190135 — HACS/Marketplace dashboard plugin (MIT) */
/* One registered JavaScript resource; no dashboard cards or CDN required. */
const FX_VERSION="20261210.190135";
// Hard caps represent simultaneous scene objects, never objects per spawn pass.
const FX_DECORATION_LIMITS=Object.freeze({gifts:8,eggs:10,balloons:9});
// A dashboard card is a visual foreground feature, NOT a weatherproof roof.
// A stable depth-layer choice is made once at particle spawn. Foreground
// precipitation flows past cards; only the minority in the contact layer
// produces deposits, splashes or ricochets. Other collision targets (pointer,
// decorations and lower display edge) retain their existing behavior.
const FX_CARD_CONTACT_CHANCE=Object.freeze({snow:.30,rain:.18,hail:.23,snowChunk:.35});
const FX_EGGS_URL=new URL("./easter-eggs.webp?v=20261210.190135",import.meta.url).href;
const FX_KEY="weather-fx-dashboard:settings:v1"; // Legacy browser-only data; read once for migration.
const FX_SETTINGS_USER_KEY="weather-fx-dashboard:settings:v2";
const FX_SETTINGS_CACHE_PREFIX="weather-fx-dashboard:settings:cache:user:";
const FX_SETTINGS_LEGACY_OWNER="weather-fx-dashboard:settings:legacy-owner:v1";
const FX_SETTINGS_SCHEMA=1;
const FX_SCROLL_MIGRATION_KEY="weather-fx-dashboard:migrated:scroll-snow:v2";
// Personal birthday records are isolated per authenticated Home Assistant user.
const FX_BIRTHDAY_PREFIX="weather-fx-dashboard:birthdays:user:";
// Built-in Core frontend user storage: server-side, authenticated and user-scoped.
// A standalone HACS dashboard plugin can use this API without a Python component.
const FX_BIRTHDAY_USER_KEY="weather-fx-dashboard:birthdays:v1";
const FX_BIRTHDAY_LEGACY_API="weather_fx_dashboard/birthdays/";
const FX_BIRTHDAY_SCHEMA=1;
const FX_BIRTHDAY_MIGRATION_PREFIX="weather-fx-dashboard:birthdays:imported:v1:user:";
function fxBirthdayWasImported(owner){
  try{return localStorage.getItem(FX_BIRTHDAY_MIGRATION_PREFIX+owner)==="yes";}catch{return false;}
}
function fxBirthdayMarkImported(owner){
  try{localStorage.setItem(FX_BIRTHDAY_MIGRATION_PREFIX+owner,"yes");}catch{}
}
function fxBirthdayHasAll(central,local){
  const keys=new Set(central.map(b=>`${b.name.toLocaleLowerCase()}|${b.month}|${b.day}`));
  return local.every(b=>keys.has(`${b.name.toLocaleLowerCase()}|${b.month}|${b.day}`));
}
function fxBirthdayEnvelope(value){
  if(!value||typeof value!=="object"||Array.isArray(value)||!Array.isArray(value.birthdays))return null;
  const revision=Number.isSafeInteger(value.revision)&&value.revision>=0?value.revision:0;
  return {version:FX_BIRTHDAY_SCHEMA,revision,birthdays:fxNormalizeBirthdays(value.birthdays)};
}
function fxSameBirthdays(a,b){
  return JSON.stringify(fxNormalizeBirthdays(a))===JSON.stringify(fxNormalizeBirthdays(b));
}
// Earlier releases registered an additional Python-backed module as a
// Lovelace resource. After the new HACS resource is loaded, remove only
// explicitly recognized Weather-FX legacy paths (never other resources).
const FX_OLD_RESOURCE_PATHS=new Set([
  "/weather_fx_dashboard/weather-fx-dashboard.js",
  "/local/weather-fx-dashboard/weather-fx-dashboard.js"
]);
function fxResourcePath(url){
  if(typeof url!=="string")return "";
  try{return decodeURIComponent(new URL(url,location.origin&&location.origin!=="null"?location.origin:"http://localhost").pathname).toLowerCase();}catch{return "";}
}
function fxIsNewPluginPath(path){
  return /^\/(?:local\/community|hacsfiles)\/weather-fx-dashboard\/weather-fx-dashboard\.js$/.test(path);
}

const FX_DEFAULTS=Object.freeze({
  enabled:true,entity:"",intensity:65,quality:"auto",cursor_fog:true,fog_density:55,snow_ground:false,bottom_edge_effects:true,
  snow_edges:true,snow_scroll:true,glass_rain:true,wind_cards:true,storm_letters:false,storm_text_count:2,
  fx_sun:true,fx_night:true,fx_clouds:true,fx_rain:true,fx_splashes:true,fx_snow:true,fx_hail:true,fx_fog:true,fx_lightning:true,fx_wind_lines:true,
  fx_frost:true,fx_heat:true,fx_heat_sweat:true,fx_rainbow:true,fx_dust:true,fx_freezing_rain:true,metric_sources:{},phenomenon_sources:{},
  test_mode:false,test_effects:[],test_holidays:[],test_temperature:2,test_wind:46,test_gust:65,test_bearing:90,test_bearing_convention:"toward",test_rain_rate:4,test_rain_profile:"moderate",test_snow_rate:2,test_hail_rate:3,test_cloud_coverage:75,test_visibility:0.6,test_lightning_rate:5,
  cursor_wind:false,cursor_strength:50,rain_sensor:"",wind_gusts:true,wind_demo:false,snow_melt:true,snow_thaw:true,heat_demo:"auto",
  dashboard_only:true,show_button:true,language:"auto",demo:"auto",
  quake_enabled:false,quake_sensor:"",quake_attribute:"state",quake_threshold:3,
  quake_drop_text:true,quake_leave_tilt:true,test_quake_strength:5,
  holiday_enabled:true,holiday_fireworks:true,holiday_santa:false,holiday_gifts:true,holiday_easter:false,holiday_eggs:true,holiday_valentine:true,holiday_gift_count:5,birthday_gift_count:0,holiday_egg_count:6,birthday_balloon_count:6,holiday_rocket_rate:6,holiday_demo:"auto",
  birthday_enabled:true,birthday_letter_balloons:true,birthday_test:false,birthdays:[],snow_max_card_pct:6,snow_max_ground_pct:12,decoration_auto_expire:true,decoration_min_age:45,decoration_max_age:150
});
// Only actual configurable fields are synced. Never serialize the birthday list
// inside the settings record: birthdays have their own authenticated user store.
const FX_SETTING_KEYS=Object.freeze(Object.keys(FX_DEFAULTS).filter(k=>k!=="birthdays"));
const FX_SETTINGS_UI=Object.freeze({
  de:{connected:"Alle Einstellungen werden für deinen Home-Assistant-Benutzer auf allen Geräten synchronisiert.",
      loading:"Persönliche Einstellungen werden aus Home Assistant geladen …",
      syncing:"Einstellungen werden mit Home Assistant abgeglichen …",
      unavailable:"Synchronisierung momentan nicht verfügbar. Änderungen bleiben auf diesem Gerät gespeichert und werden nach Wiederherstellung der Verbindung abgeglichen.",
      error:"Synchronisierung fehlgeschlagen; erneuter Versuch folgt automatisch."},
  en:{connected:"All settings are synchronized across your devices for your Home Assistant user.",
      loading:"Loading your personal settings from Home Assistant …",
      syncing:"Synchronizing settings with Home Assistant …",
      unavailable:"Synchronization is currently unavailable. Changes remain saved on this device and will be reconciled after reconnecting.",
      error:"Synchronization failed; another attempt will run automatically."}
});
const FX_WEATHER_STATES=["sunny","clear-night","partlycloudy","cloudy","rainy","pouring","lightning-rainy","snowy","snowy-rainy","fog","windy","windy-variant","hail","lightning","exceptional"];
// Status describes the currently effective mode, never a hard-coded "Live" label.
// A valid HA weather state is sufficient for live operation even when calm/clear
// weather legitimately has no visible particle effect. Missing/unavailable data
// must not be reported as a successful live connection.
function fxOperationalStatus(engine){
  if(!engine?.config || !engine.config.enabled || engine.config.intensity<=0 ||
    engine.media?.matches || (engine.config.dashboard_only && !engine.dashboardVisible && !engine.config.test_mode))return "inactive";
  if(engine.config.test_mode)return "test";
  const states=engine.hass?.states;
  if(!states || Object.keys(states).length===0)return "inactive"; // HA still loading
  const live=engine.weatherId?states[engine.weatherId]:null;
  return live && FX_WEATHER_STATES.includes(live.state)?"live":"error";
}
const FX_DEMOS=["auto",...FX_WEATHER_STATES];
const FX_ICONS={sunny:"☀️","clear-night":"🌙",partlycloudy:"🌤️",cloudy:"☁️",drizzle:"🌦️","light-rain":"💧",rainy:"🌧️",pouring:"🌧️",cloudburst:"⛈️","lightning-rainy":"⛈️",snowy:"❄️","snowy-rainy":"🌨️",fog:"🌫️",windy:"💨","windy-variant":"🌬️",storm:"🌪️",hail:"🧊",lightning:"⚡",exceptional:"⚠️"};
const FX_BIRTHDAY_UI=Object.freeze({
  de:{connected:"Zentral in Home Assistant gespeichert · wird automatisch zwischen deinen Geräten synchronisiert",
      loading:"Geburtstagsdaten werden aus Home Assistant geladen …",
      unavailable:"Zentrale Speicherung nicht verfügbar. Bitte die Home-Assistant-Verbindung prüfen. Lokale Einträge bleiben erhalten.",
      error:"Speichern fehlgeschlagen. Keine Änderungen übernommen.",
      private:"Nur deine Geburtstage – auf allen deinen Geräten verfügbar."},
  en:{connected:"Stored in Home Assistant · automatically synchronized across your devices",
      loading:"Loading birthdays from Home Assistant …",
      unavailable:"Central storage unavailable. Check your Home Assistant connection. Local entries are preserved.",
      error:"Save failed. No changes were applied.",
      private:"Your birthdays only – available on all your devices."}
});
const FX_HEAT_DEMOS=["auto","warm","extreme"];
const FX_PHENOMENA=Object.freeze({
  sun:{de:"Sonnenschein",en:"Sunshine",icon:"☀️",flag:"fx_sun"},
  night:{de:"Klare Nacht",en:"Clear night",icon:"🌙",flag:"fx_night"},
  clouds:{de:"Ziehende Wolken",en:"Moving clouds",icon:"☁️",flag:"fx_clouds"},
  rain:{de:"Regen / Nieselregen",en:"Rain / drizzle",icon:"🌧️",flag:"fx_rain"},
  snow:{de:"Schnee",en:"Snow",icon:"❄️",flag:"fx_snow"},
  hail:{de:"Hagel",en:"Hail",icon:"🧊",flag:"fx_hail"},
  lightning:{de:"Blitze / Gewitter",en:"Lightning / storms",icon:"⚡",flag:"fx_lightning"},
  fog:{de:"Nebel / Dunst",en:"Fog / mist",icon:"🌫️",flag:"fx_fog"},
  wind:{de:"Wind / Böen",en:"Wind / gusts",icon:"💨",flag:"fx_wind_lines"},
  frost:{de:"Raureif / Eiskristalle",en:"Frost / ice crystals",icon:"🧊",flag:"fx_frost"},
  heat:{de:"Hitzeflimmern",en:"Heat shimmer",icon:"🌡️",flag:"fx_heat"},
  sweat:{de:"Schwitzende Karten",en:"Sweating cards",icon:"💦",flag:"fx_heat_sweat"},
  rainbow:{de:"Regenbogen",en:"Rainbow",icon:"🌈",flag:"fx_rainbow"},
  dust:{de:"Staub / Sand in der Luft",en:"Dust / blowing sand",icon:"🌪️",flag:"fx_dust"},
  freezing_rain:{de:"Gefrierender Regen / Glätte",en:"Freezing rain / glaze",icon:"🧊",flag:"fx_freezing_rain"}
});
const FX_PHENOMENON_SENSORS=["frost","rainbow","dust","freezing_rain"];
const FX_TEST_PRESETS=Object.freeze({
  sunny:["sun"],"clear-night":["night"],partlycloudy:["sun","clouds"],cloudy:["clouds"],
  rainy:["rain","clouds"],pouring:["rain","clouds"],"lightning-rainy":["rain","clouds","lightning"],
  snowy:["snow","clouds"],"snowy-rainy":["snow","rain","clouds"],fog:["fog"],
  windy:["wind"],"windy-variant":["wind","clouds"],hail:["hail","clouds"],lightning:["lightning","clouds"],
  exceptional:[],drizzle:["rain","clouds"],cloudburst:["rain","clouds"],frost:["frost"],heat:["heat","sweat"],
  rainbow:["sun","rain","rainbow"],dust:["wind","dust"],"freezing-rain":["rain","freezing_rain"]
});
const FX_TEST_CONDITIONS=[...FX_WEATHER_STATES,"drizzle","cloudburst","frost","heat","rainbow","dust","freezing-rain"];
const FX_LOCAL={
  de:{    fogDensity:"Nebeldichte (0–100 %, auch im Testbetrieb)",fogDensityHelp:"Regelt die optische Dichte unabhängig von der gemessenen oder simulierten Sichtweite. 0 % lässt den Nebel unsichtbar werden.",testSeasonExclusive:"Weihnachten, Ostern, Valentinstag und Silvester schließen sich gegenseitig aus. Geburtstage sind unabhängig wählbar.",settingsSubtitle:"Wetter, Festtage und Physik – individuell steuerbar",closeShort:"Schließen",settingsSections:"Konfigurationsseiten",liveMeasurementsHint:"Ermittelte Echtzeitwerte und ihre tatsächliche Herkunft, unabhängig vom Testmodus.",primaryWeatherEntity:"Primäre Wetterentität",animationsHelp:"Alle Wetteranimationen lassen sich unabhängig deaktivieren. Die Wetterlage wird weiterhin erkannt.",cardEffectsTitle:"Karten, Regen und Schnee",cardEffectsHelp:"Wetterpartikel treffen Karten nur gelegentlich. Beim Scrollen rutscht Schnee als sichtbare Flocken herunter. Wolken lassen sich mit Maus oder Finger auflösen.",rainSplashes:"Regenspritzer an Kartenkanten",swayWholeCards:"Ganze Karten bei Wind schwingen lassen",stormLettersThreshold:"Buchstaben erst bei Sturm ab 95 km/h wegwehen",stormTextCount:"Gleichzeitig weggewehte Kartentexte",stormTextCountHelp:"Betrifft normale Beschriftungen auf Dashboard-Karten, nicht die Geburtstags-Buchstabenballons. Herabfallende Buchstaben werden über den Bildschirmrand geweht; So viele geeignete Texte werden gleichzeitig erfasst (sofern sichtbar). Die ursprünglichen Texte erscheinen danach langsam wieder.",christmasNoPresents:"Keine Geschenke und kein Weihnachtsmann. Die Kugeln fallen und zerbrechen bei einem Aufprall.",easter:"Ostern",easterNoBunny:"Kein Osterhase. Ostereier zerbrechen beim Aufprall.",testPresetChoose:"Vorlage auswählen",testReadings:"Simulierte Wetterdaten",testIsolation:"Im Testbetrieb sind ausschließlich die hier ausgewählten Phänomene und Festtagstests aktiv. Live-Wetter, Wind und Feiertagsautomatik bleiben für Animationen ausgeschaltet.",testWindDisabled:"Wind und Böen wirken nur bei aktivierter Wind-Checkbox UND Testwind über 0 km/h. Bei 0 km/h sind auch gespeicherte Testböen wirkungslos; Wolken stehen still, Niederschläge fallen senkrecht.",testHolidayNone:"Kein Feiertag im Test",testRainDrizzle:"Nieselregen",testRainLight:"Leichter Regen",testRainModerate:"Regen",testRainHeavy:"Starkregen",testRainCloudburst:"Wolkenbruch",pauseAll:"Alle Animationen pausieren",reducedMotionHint:"Bei aktivierter Bewegungsreduzierung des Betriebssystems werden die Animationen automatisch angehalten.",settingsFooter:"Home Assistant (Serverzeit für Feiertage)",liveDetected:"Bei Live-Wetter ermittelte Phänomene",liveTestIsolation:"Im Testbetrieb werden diese Live-Ergebnisse nicht animiert.",invalidEntity:"Ungültige Entitäts-ID. Beispiel: sensor.temperatur",invalidWeatherEntity:"Ungültige Wetterentität. Beispiel: weather.home",
tabsPhenomena:"Animationen",tabsWeather:"Wetter & Quellen",headerLive:"Aktuelle Wetterdaten",headerSource:"Wetterquelle",sourcePrimaryHelp:"Die gewählte Wetterentität liefert die üblichen Messwerte. Weitere Zuordnungen sind nur bei fehlenden Werten oder abweichenden Quellen nötig.",sourceAdvanced:"Zusätzliche Entitäten & Attribute",sourceAssigned:"zugeordnet",headerGeneral:"Allgemein",sourceMap:"Messwerte individuell zuordnen",sourceAuto:"Automatisch zuordnen",sourceEntity:"Entität",sourceAttribute:"Attribut",sourceHelp:"Für jeden Wert können Entität und Attribut getrennt gewählt werden. Nicht verfügbare Werte bleiben leer; keine erfundenen Daten.",sourceExtra:"Optionale Ereignissensoren",sourceExtraHelp:"Nur ausdrücklich gemeldete Ereignisse aus diesen Sensoren werden automatisch ausgelöst. Zustand on, true, 1, detected oder yes gilt als aktiv.",operationalInactive:"Inaktiv",operationalError:"Fehler",operationalLiveHint:"Livebetrieb: Die Wetterentität liefert einen gültigen Wetterzustand.",operationalTestHint:"Testbetrieb eingeschaltet: Ausschließlich ausgewählte Testeffekte werden dargestellt.",operationalErrorHint:"Fehler: Keine gültigen Wetterdaten von der ausgewählten Wetterentität.",operationalInactiveHint:"Inaktiv: Animationen sind ausgeschaltet, noch nicht verfügbar oder werden nicht angezeigt.",liveSource:"Herkunft",liveUnknown:"Nicht geliefert",liveAuto:"Live",liveTest:"Test",testIntro:"Mehrere Phänomene gleichzeitig aktivieren. Ausschließlich die Darstellung wird simuliert; die Live-Wetterdaten bleiben unverändert.",testMode:"Testbetrieb einschalten",testLive:"Live-Wetter verwenden",testPreset:"Wetterzustände als Vorlage",testPhenomena:"Phänomene frei kombinieren",testWind:"Testwind (km/h)",testGust:"Testböen (km/h)",testBearing:"Wind weht nach (1–179° rechts, 181–359° links; 0°/180° keine Drift)",testTemp:"Testtemperatur (°C)",testRain:"Test-Niederschlag (mm/h)",testRainProfile:"Regenstärke im Test",testSnowRate:"Testschneefall (mm/h Wasseräquivalent)",testHailRate:"Testhagel (mm/h)",testCloudCover:"Testbewölkung (%)",testVisibility:"Testsichtweite (km)",testLightningRate:"Testblitze (pro Minute)",testDataHint:"Checkbox und Messwert müssen zusammenpassen: Bei 0 Niederschlag, 0 % Wolken oder 0 Blitzen bleibt der jeweilige Effekt aus. Frost erfordert höchstens 0 °C, Hitze mindestens 28 °C.",edgeEffects:"Reaktionen am unteren Bildschirmrand",testEffectsHint:"Der Test kann auch seltene Kombinationen prüfen. Im Automatikbetrieb entscheidet die Wetterquelle.",testNoExtra:"Extremwetter ist ohne konkrete Messwerte nicht eindeutig zuordenbar.",disableGroup:"Jede Animation einzeln abschalten",snowGroup:"Schneeablagerung",rainGroup:"Regen am Display",windGroup:"Windwirkung auf Karten",thermalGroup:"Frost, Hitze und Niederschlag",holidayTitle:"Festtage & Geburtstage",holidaysHint:"Festtage folgen ausschließlich der Home-Assistant-Serverzeit. Wetter, Wind und Böen bleiben zusätzlich aktiv.",holidayChristmasNew:"Zerbrechende Christbaumkugeln",holidayEasterNew:"Zerbrechende Ostereier",birthdayNoStrings:"Ballons ohne Schnüre, einschließlich Buchstaben des Namens",pointerBurst:"Objekte per Maus oder Finger zerplatzen lassen",fireworksHint:"Raketen starten aufwärts und explodieren; anklickbar.",weatherDerived:"Automatisch aktivierte Phänomene",weatherNothing:"Keine erkannten Phänomene",weatherNote:"‚exceptional‘ ist kein konkreter Wettertyp. Ohne weitere Werte wird keine Naturerscheinung erfunden.",sourceUnit:"Werte werden in °C, km/h, mm/h usw. umgerechnet. Nicht unterstützte Einheiten werden als fehlend angezeigt.",rainAngle:"Regen und Schnee folgen demselben Windfeld wie die Karten.",holidayTest:"Festtagssimulation",birthdayOnly:"Geburtstag (Test)",snowEdgeAction:"Schneeablagerung sofort aufbauen",testSnowEdge:"Schnee auf Karten erzeugen",clearTests:"Testsimulation zurücksetzen",weatherOverrides:"Wetterphänomene werden automatisch aus Zuständen und gültigen Messwerten abgeleitet."},
  en:{    fogDensity:"Fog density (0–100%, including test mode)",fogDensityHelp:"Controls visual density independently of measured or simulated visibility. At 0%, fog is invisible.",testSeasonExclusive:"Christmas, Easter, Valentine's Day and New Year are mutually exclusive. Birthdays can be combined independently.",settingsSubtitle:"Weather, holidays and physics – individually configurable",closeShort:"Close",settingsSections:"Settings sections",liveMeasurementsHint:"Live measurements and their actual sources, independent from tests.",primaryWeatherEntity:"Primary weather entity",animationsHelp:"Every effect can be disabled independently; weather detection continues.",cardEffectsTitle:"Cards, rain and snow",cardEffectsHelp:"Only occasional weather particles contact cards. Scrolling sheds visible snow; clouds can be dissolved by mouse or touch.",rainSplashes:"Rain splashes on card edges",swayWholeCards:"Sway whole cards in wind",stormLettersThreshold:"Blow away letters in storms from 95 km/h",stormTextCount:"Card texts blown away at once",stormTextCountHelp:"Affects ordinary labels on dashboard cards, not birthday letter balloons. Detached letters fall toward the screen edge and blow out of view, then the original text slowly fades back in. The selected number of visible eligible labels is affected simultaneously.",christmasNoPresents:"No presents or Santa. Ornaments fall and shatter on impact.",easter:"Easter",easterNoBunny:"No Easter bunny. Eggs shatter on impact.",testPresetChoose:"Choose a preset",testReadings:"Simulated readings",testIsolation:"In test mode, only the phenomena and holiday tests explicitly selected here are animated. Live weather, wind and automatic holidays are excluded.",testWindDisabled:"Wind and gusts require the wind checkbox AND test wind above 0 km/h. At 0 km/h, stored test gusts are ignored; clouds stop and precipitation falls vertically.",testHolidayNone:"No holiday in test",testRainDrizzle:"Drizzle",testRainLight:"Light rain",testRainModerate:"Rain",testRainHeavy:"Heavy rain",testRainCloudburst:"Cloudburst",pauseAll:"Pause all animations",reducedMotionHint:"Animations stop automatically when the operating system requests reduced motion.",settingsFooter:"Home Assistant (server time for holidays)",liveDetected:"Phenomena inferred from live weather",liveTestIsolation:"These live readings do not drive animations during test mode.",invalidEntity:"Invalid entity ID. Example: sensor.temperature",invalidWeatherEntity:"Invalid weather entity. Example: weather.home",
tabsPhenomena:"Animations",tabsWeather:"Weather & sources",headerLive:"Current weather data",headerSource:"Weather source",sourcePrimaryHelp:"The selected weather entity provides common readings. Add custom mappings only for missing values or alternative sources.",sourceAdvanced:"Additional entities & attributes",sourceAssigned:"assigned",headerGeneral:"General",sourceMap:"Assign measurement sources",sourceAuto:"Automatically select",sourceEntity:"Entity",sourceAttribute:"Attribute",sourceHelp:"Choose entity and attribute separately for each reading. Missing data stay missing, never fabricated.",sourceExtra:"Optional event sensors",sourceExtraHelp:"These effects are enabled automatically only when an event sensor explicitly reports them. States on, true, 1, detected or yes mean active.",operationalInactive:"Inactive",operationalError:"Error",operationalLiveHint:"Live mode: The weather entity provides a valid weather condition.",operationalTestHint:"Test mode enabled: Only selected simulation effects are displayed.",operationalErrorHint:"Error: No valid weather data from the selected weather entity.",operationalInactiveHint:"Inactive: Animations are disabled, not yet available or not being displayed.",liveSource:"Source",liveUnknown:"Not provided",liveAuto:"Live",liveTest:"Test",testIntro:"Combine multiple phenomena. Only the animation is simulated; the live measurements are never replaced.",testMode:"Enable test simulation",testLive:"Use live weather",testPreset:"Weather condition presets",testPhenomena:"Combine individual phenomena",testWind:"Test wind (km/h)",testGust:"Test gusts (km/h)",testBearing:"Wind blows toward (1–179° right, 181–359° left; 0°/180° no drift)",testTemp:"Test temperature (°C)",testRain:"Test precipitation (mm/h)",testRainProfile:"Rain intensity in test",testSnowRate:"Test snowfall (mm/h water equivalent)",testHailRate:"Test hail (mm/h)",testCloudCover:"Test cloud coverage (%)",testVisibility:"Test visibility (km)",testLightningRate:"Test lightning (per minute)",testDataHint:"Checkboxes and readings must agree: 0 precipitation, 0% clouds or 0 lightning means no corresponding effect. Frost requires 0 °C or lower, heat at least 28 °C.",edgeEffects:"Effects at the lower screen edge",testEffectsHint:"Unusual combinations can be checked in test mode. Automatic mode follows actual sources.",testNoExtra:"Exceptional weather does not identify a specific event without sensor data.",disableGroup:"Disable each animation individually",snowGroup:"Snow accumulation",rainGroup:"Rain on glass",windGroup:"Wind effects on cards",thermalGroup:"Frost, heat and precipitation",holidayTitle:"Holidays & birthdays",holidaysHint:"Holidays use Home Assistant server time only. Weather, wind and gusts remain active.",holidayChristmasNew:"Shattering Christmas ornaments",holidayEasterNew:"Shattering Easter eggs",birthdayNoStrings:"Stringless balloons including letters in the name",pointerBurst:"Pop objects by mouse or touch",fireworksHint:"Rockets ascend and explode and can be clicked.",weatherDerived:"Automatically detected phenomena",weatherNothing:"No phenomena detected",weatherNote:"‘exceptional’ is not a specific weather event. No effects are invented without data.",sourceUnit:"Readings are converted to °C, km/h, mm/h etc.; unsupported units are treated as missing.",rainAngle:"Rain and snow share the same wind field as card movement.",holidayTest:"Holiday simulation",birthdayOnly:"Birthday (test)",snowEdgeAction:"Build up snow on edges",testSnowEdge:"Put snow on cards",clearTests:"Reset test simulation",weatherOverrides:"Phenomena are derived automatically from weather states and valid measurements."}
};

const FX_HOLIDAY_DEMOS=["auto","off","christmas","fireworks","easter","valentine"];
// Visual multipliers are deliberately artistic, not meteorological severity classifications.
const FX_RAIN_PROFILE={
  drizzle:{fall:.12,glass:.04,speed:.48,radius:.35,stream:0,veil:.002},
  light:{fall:.4,glass:.23,speed:.70,radius:.70,stream:.035,veil:.006},
  moderate:{fall:1,glass:.66,speed:1,radius:1,stream:.21,veil:.018},
  heavy:{fall:2.5,glass:1.85,speed:1.43,radius:1.25,stream:.72,veil:.055},
  cloudburst:{fall:4.0,glass:2.8,speed:1.80,radius:1.40,stream:1,veil:.086}
};
const FX_TRANSLATIONS={
  de:{
    open:"Weather FX – Einstellungen öffnen",close:"Einstellungen schließen",subtitle:"Globale Wettereffekte für alle Dashboards",
    loading:"Wetter wird geladen …",enabled:"Wettereffekte aktivieren",entity:"Wetterentität",
    dataTitle:"Ermittelte Wetterdaten",dataSubtitle:"Live aus der gewählten Home-Assistant-Entität – keine Testwerte.",
    dataLive:"Live-Daten",dataSource:"Quelle",dataCondition:"Gemeldeter Wetterzustand",dataUpdated:"Letzte Aktualisierung",dataMode:"Darstellung",dataAutoMode:"Automatisch aus Wetterentität",dataDemoMode:"Testeffekt (Live-Messwerte bleiben unverändert)",
    dataMissing:"Nicht geliefert",dataUnavailable:"Entität nicht verfügbar",dataUnparsed:"Nicht auswertbar",dataApplied:"Für Effekte ausgewertet",dataInfo:"Nur Information",dataUnknownTime:"Nicht gemeldet",dataAmountUnit:"Niederschlagseinheit",dataRainRate:"Niederschlagsintensität (separater Sensor)",dataUnitHint:"Die Niederschlagseinheit ist keine aktuelle Regenmenge. Ohne passenden Intensitätssensor wird keine Niederschlagsmenge erfunden.",
    dataTemperature:"Temperatur",dataApparent:"Gefühlte Temperatur",dataDewPoint:"Taupunkt",dataHumidity:"Luftfeuchte",dataCloud:"Bewölkung",dataPressure:"Luftdruck",dataUv:"UV-Index",dataVisibility:"Sichtweite",dataWind:"Windgeschwindigkeit",dataGust:"Windböen",dataBearing:"Windrichtung (aus)",dataNoUnit:"Einheit nicht angegeben",dataAvailable:"gemeldet",dataUsedHint:"‚Für Effekte ausgewertet‘ bedeutet, dass der Wert bei passenden Effekten berücksichtigt werden kann – nicht, dass dadurch ein neues Wetterereignis entsteht.",

    entityHint:"Diese Wetterentität steuert die Effekte auf allen Dashboards dieses Browsers.",
    entityAuto:"Automatisch",entityMissing:"Keine Wetterentität gefunden",intensity:"Intensität",
    testTitle:"Wettereffekte testen",currentTest:"Aktueller Test",next:"Nächsten Effekt testen",actual:"Tatsächliches Wetter verwenden",
    tabsSources:"Wetter & Quellen",tabsSnow:"Schnee",tabsWind:"Regen & Wind",tabsHolidays:"Feiertage",tabsTests:"Tests",tabsDisplay:"Darstellung",
    birthdayTitle:"Geburtstagsüberraschung",birthdayEnabled:"Geburtstage automatisch feiern",birthdayName:"Name (optional)",birthdayDate:"Geburtstag (TT.MM.)",birthdayAdd:"Geburtstag hinzufügen",birthdayRemove:"Geburtstag entfernen",birthdayEmpty:"Noch keine Geburtstage eingetragen.",birthdaySaved:"Geburtstage werden nur in diesem Browser und getrennt je Home-Assistant-Benutzer gespeichert, nicht an externe Dienste übertragen. Geburtsjahre werden nicht benötigt.",birthdayLeap:"29. Februar: In Nicht-Schaltjahren am 28. Februar feiern.",birthdayInvalid:"Bitte einen gültigen Tag und Monat eingeben (z. B. 14.06.).",birthdayDuplicate:"Dieser Eintrag ist bereits vorhanden.",birthdayTest:"Geburtstag jetzt testen",birthdayStopTest:"Geburtstagstest beenden",birthdayToday:"Heute wird gefeiert",birthdayNone:"Heute kein Geburtstag",birthdayGreeting:"Alles Gute zum Geburtstag",birthdayGuest:"Geburtstagskind",birthdayTestGroup:"Geburtstagsüberraschung testen",birthdayLetters:"Namensbuchstaben als Folienballons anzeigen",birthdayLettersHint:"Der Geburtstagsname erscheint als einzelne, unabhängig aufsteigende und zerplatzbare Buchstabenballons.",
    holidayGiftCount:"Christbaumkugeln (gleichzeitig)",birthdayGiftCount:"Geburtstagsgeschenke (gleichzeitig)",birthdayBalloonCount:"Ballons inkl. Buchstaben (gleichzeitig)",objectLimitHint:"Obergrenze der gleichzeitig vorhandenen Objekte, nicht pro Durchlauf. Erst nach Entfernen oder Verlassen des Bildschirms wird ein Platz für ein neues Objekt frei.",decorationAutoExpire:"Eier und Geschenke automatisch verschwinden lassen",decorationMinAge:"Frühestens nach (Sekunden)",decorationMaxAge:"Spätestens nach (Sekunden)",decorationExpireHint:"Jedes Ei und Geschenk erhält nach dem ersten Landen eine zufällige Lebensdauer. Verschwindet ein tragendes Objekt, fallen die anderen nach. Gilt auch für Geburtstagsgeschenke.",decorationExpireTest:"Gegenstand entfernen und Stapel nachrutschen lassen",decorationExpireTestHint:"Lege zunächst mehrere Eier oder Geschenke als Stapel ab und starte dann den Test.",holidayEggCount:"Ostereier (gleichzeitig)",holidayRocketRate:"Raketen pro Minute",cardDropTest:"Geschenke und Eier innerhalb einer Karte fallen lassen",snowMaxCard:"Maximale Schneehöhe auf Karten (% der Displayhöhe)",snowMaxGround:"Maximale Schneehöhe am Bildschirmrand (% der Displayhöhe)",birthdayBalloonPop:"Ballons durch Anklicken oder Antippen platzen lassen",adminOnly:"Einstellungen nur für Home-Assistant-Administratoren",
    snowMelt:"Angesammelten Schnee mit Maus oder Finger wegwischen",resetLabel:"Auf Standardwerte zurücksetzen",resetConfirm:"Wirklich alle Einstellungen auf die Auslieferungswerte zurücksetzen? Persönliche Geburtstagseinträge bleiben erhalten.",heatDemo:"Wärme und Hitze testen",heatAuto:"Automatisch aus Wetterdaten",heatWarm:"Warm",heatExtreme:"Extrem warm",gustEnabled:"Windböen bei Schnee und Regen",gustDemo:"Böen für Testzwecke simulieren",
    gustSnowTest:"Schneeböen testen",gustRainTest:"Regenböen testen",balloonSnowTest:"Schneelast auf Ballons testen",stormStackTest:"Wind & Stapel testen",weatherTestsGroup:"Wetterzustände einzeln testen",holidayTestsGroup:"Feiertage einzeln testen",
    weatherSection:"Wetterquelle und allgemeine Stärke",weatherDriftHint:"Böen verwenden die Windwerte der Wetterentität und schwanken natürlich in der Stärke.",
    snowGround:"Schnee am unteren Bildschirmrand",snowEdges:"Schnee auf erkannten Kartenkanten",snowScroll:"Schnee beim Scrollen abrutschen lassen",snowSlideTest:"Schneerutsch testen",snowEdgeTest:"Schnee auf Kartenkanten testen",snowEdgeResult:"Erkannte Kanten",
    glassRain:"Regentropfen an Kartenkanten",cursorFog:"Nebel mit Maus oder Touch freiwischen",
    rainSensor:"Niederschlagsintensitätssensor",rainHint:"Optional: Ein Sensor in mm/h unterscheidet Nieselregen, leichten Regen und Wolkenbruch. Bei genau einem geeigneten Sensor erfolgt die Auswahl automatisch.",
    rainAuto:"Automatisch erkennen",rainRate:"Niederschlag",rainProfile:"Regenstärke",
    cursorWind:"Windspur am Mauszeiger",cursorStrength:"Windspur-Stärke",
    windCards:"Karten bei Wind bewegen",stormLetters:"Buchstaben bei Sturm kurz davonwehen lassen",
    quality:"Grafikqualität",auto:"Automatisch",low:"Energiesparend",high:"Hoch",
    onlyDash:"Nur auf Dashboards darstellen",showButton:"Wettersymbol anzeigen",lang:"Sprache",langAuto:"Home-Assistant-Sprache",
    footer:"Einstellungen gelten für diesen Browser. Ohne Wettersymbol: Alt + Umschalt + W.",
    reduced:"Die Systemeinstellung „Bewegung reduzieren“ verhindert Animationen.",
    paused:"Wettereffekte pausiert",noEntity:"Keine Wetterentität verfügbar",noEffect:"Momentan kein Animationseffekt",
    offDashboard:"Wettereffekte auf Dashboards aktiv",demoActive:"Simulation aktiv",actualActive:"Aktuelle Wetterlage",
    weatherSource:"Wetterquelle",windSpeed:"Wind",gust:"Böen",stormActive:"Sturm mit Buchstabeneffekten",
    seasonalTitle:"Feiertagseffekte",seasonalEnabled:"Feiertagseffekte aktivieren",
    holidayFireworks:"Lautloses Feuerwerk an Silvester und Neujahr",holidaySanta:"Weihnachtsmann mit Rentieren am 24.–26. Dezember",
    holidayGifts:"Christbaumkugeln fallen lassen und zerbrechen",holidayTests:"Feiertagseffekte testen",
    holidayAuto:"Nach Home-Assistant-Serverzeit",holidayChristmas:"Weihnachten",holidayNewyear:"Silvester / Neujahr",holidayNone:"Aus",
    serverClock:"Home-Assistant-Serverzeit",serverClockUnavailable:"Serverzeit nicht verfügbar – automatische Feiertagseffekte sind deaktiviert",serverClockWaiting:"Serverzeit wird abgefragt …",
    holidayEaster:"Osterhase und versteckte Eier (Karfreitag bis Ostermontag)",holidayEggs:"Bunte Ostereier fallen lassen und zerbrechen",holidayValentine:"Valentinstag mit fliegenden Herzen am 14. Februar",
    testDone:"Test aktiviert – für die volle Ansicht die Einstellungen schließen.",testNoCard:"Keine geeignete Kartenkante erkannt.",
    holidayRabbit:"Osterhase",holidayValentineShort:"Valentinstag",allOff:"Alle Effekte sofort ausschalten",stopEmergency:"Weather FX sofort ausschalten",resumeHint:"Alle Effekte sind aus. Über das Wettersymbol können sie wieder eingeschaltet werden.",
    specialTests:"Einzelne Animationen testen",testWindCards:"Kartenbewegung testen",testLetters:"Buchstaben-Sturm testen",testGlass:"Glasregen testen",testCursorWind:"Maus-Windspur testen",
    manualEntity:"Entitäts-ID direkt eingeben",manualEntityHint:"Auch Wetterentitäten auswählen, die momentan keinen Zustand liefern.",weatherUnavailable:"Die ausgewählte Wetterentität ist derzeit nicht verfügbar.",
    holidayEggTest:"Ei verstecken testen",holidayGiftTest:"Geschenk fallen lassen testen",holidayFireTest:"Feuerwerk sofort starten",holidayHeartTest:"Herzen starten",
    holidayNow:"Saisonale Animation",holidayOff:"Keine Feiertagsanimation",giftRemove:"Christbaumkugel zerbrechen",eggRemove:"Osterei entfernen",
    selectOne:"Wetterentität auswählen",cardDeprecated:"Weather FX ist jetzt global",
    cardInfo:"Diese Karte wird nicht mehr benötigt. Alle Dashboards nutzen die globale Ressource. Einstellungen über das Wettersymbol öffnen.",
    weather:{auto:"Automatisch",drizzle:"Nieselregen","light-rain":"Leichter Regen",cloudburst:"Wolkenbruch",sunny:"Sonne","clear-night":"Klare Nacht",partlycloudy:"Teilweise bewölkt",cloudy:"Bewölkt",rainy:"Regen",pouring:"Starkregen","lightning-rainy":"Gewitterregen",snowy:"Schnee","snowy-rainy":"Schneeregen",fog:"Nebel",windy:"Wind","windy-variant":"Wind und Wolken",storm:"Sturm",hail:"Hagel",lightning:"Gewitter",exceptional:"Extremwetter",frost:"Frost",heat:"Hitze",rainbow:"Regenbogen",dust:"Staub / Sandsturm","freezing-rain":"Gefrierender Regen",off:"Kein Effekt",unavailable:"Nicht verfügbar",unknown:"Unbekannt"}
  },
  en:{
    open:"Open Weather FX settings",close:"Close settings",subtitle:"Global weather effects across every dashboard",
    loading:"Loading weather …",enabled:"Enable weather effects",entity:"Weather entity",
    dataTitle:"Retrieved weather data",dataSubtitle:"Live from the selected Home Assistant entity – not test values.",
    dataLive:"Live data",dataSource:"Source",dataCondition:"Reported weather condition",dataUpdated:"Last update",dataMode:"Visualization",dataAutoMode:"Automatic from weather entity",dataDemoMode:"Test effect (live readings remain unchanged)",
    dataMissing:"Not provided",dataUnavailable:"Entity unavailable",dataUnparsed:"Cannot interpret",dataApplied:"Used by effects",dataInfo:"Information only",dataUnknownTime:"Not supplied",dataAmountUnit:"Precipitation unit",dataRainRate:"Precipitation rate (separate sensor)",dataUnitHint:"The precipitation unit is not a measured rainfall amount. No precipitation rate is invented without a compatible intensity sensor.",
    dataTemperature:"Temperature",dataApparent:"Apparent temperature",dataDewPoint:"Dew point",dataHumidity:"Humidity",dataCloud:"Cloud coverage",dataPressure:"Air pressure",dataUv:"UV index",dataVisibility:"Visibility",dataWind:"Wind speed",dataGust:"Wind gusts",dataBearing:"Wind direction (from)",dataNoUnit:"Unit not provided",dataAvailable:"reported",dataUsedHint:"‘Used by effects’ means the value can influence suitable effects; it never creates an unreported weather event.",

    entityHint:"This weather entity controls the effects across every dashboard in this browser.",
    entityAuto:"Automatic",entityMissing:"No weather entity found",intensity:"Intensity",
    testTitle:"Test weather effects",currentTest:"Current test",next:"Test next effect",actual:"Use actual weather",
    tabsSources:"Weather & sources",tabsSnow:"Snow",tabsWind:"Rain & wind",tabsHolidays:"Holidays",tabsTests:"Tests",tabsDisplay:"Display",
    birthdayTitle:"Birthday surprise",birthdayEnabled:"Celebrate birthdays automatically",birthdayName:"Name (optional)",birthdayDate:"Birthday (DD.MM.)",birthdayAdd:"Add birthday",birthdayRemove:"Remove birthday",birthdayEmpty:"No birthdays added yet.",birthdaySaved:"Birthday entries are stored centrally in Home Assistant per user and synchronized automatically across your devices. Birth years are not needed.",birthdayLeap:"February 29: Celebrate on February 28 in non-leap years.",birthdayInvalid:"Enter a valid day and month (for example 14.06.).",birthdayDuplicate:"This birthday is already in the list.",birthdayTest:"Test birthday surprise now",birthdayStopTest:"End birthday test",birthdayToday:"Celebrating today",birthdayNone:"No birthday today",birthdayGreeting:"Happy Birthday",birthdayGuest:"Birthday star",birthdayTestGroup:"Test birthday surprise",birthdayLetters:"Show name letters as foil balloons",birthdayLettersHint:"Foil balloons form the birthday name; each letter floats and can be popped independently.",
    holidayGiftCount:"Christmas ornaments (at once)",birthdayGiftCount:"Birthday gifts (at once)",birthdayBalloonCount:"Balloons incl. letters (at once)",objectLimitHint:"Maximum number of objects present at one time, not per spawn cycle. A new object can appear only after another is removed or leaves the screen.",decorationAutoExpire:"Automatically clear Easter eggs and presents",decorationMinAge:"Earliest removal (seconds)",decorationMaxAge:"Latest removal (seconds)",decorationExpireHint:"After first landing, each egg and present receives a random lifetime. Removing a supporting object makes everything above it fall again. Also applies to birthday gifts.",decorationExpireTest:"Remove an item and let the stack collapse",decorationExpireTestHint:"First place multiple eggs or gifts in a pile, then run this test.",holidayEggCount:"Easter eggs (at once)",holidayRocketRate:"Rockets per minute",cardDropTest:"Drop gifts and eggs inside a card",snowMaxCard:"Maximum card snow height (% of display height)",snowMaxGround:"Maximum screen-edge snow height (% of display height)",birthdayBalloonPop:"Pop balloons by clicking or tapping",adminOnly:"Settings for Home Assistant administrators only",
    snowMelt:"Wipe away snow with mouse or touch",resetLabel:"Restore default settings",resetConfirm:"Restore all settings to their original defaults? Personal birthday entries will be kept.",heatDemo:"Test heat and warmth",heatAuto:"Automatic from weather data",heatWarm:"Warm",heatExtreme:"Extremely warm",gustEnabled:"Wind gusts during rain and snow",gustDemo:"Simulate gusts for testing",
    gustSnowTest:"Test gusts with snow",gustRainTest:"Test gusts with rain",balloonSnowTest:"Test balloon snow load",stormStackTest:"Test wind and object piles",weatherTestsGroup:"Test individual weather states",holidayTestsGroup:"Test individual holidays",
    weatherSection:"Weather source and general intensity",weatherDriftHint:"Gusts react to wind measurements and naturally vary in strength.",
    snowGround:"Snow accumulation along the bottom",snowEdges:"Snow settling on detected card edges",snowScroll:"Let snow slide off cards when scrolling",snowSlideTest:"Test sliding snow",snowEdgeTest:"Test snow on card edges",snowEdgeResult:"Detected edges",
    glassRain:"Raindrops along card edges",cursorFog:"Clear fog with mouse or touch",
    rainSensor:"Precipitation intensity sensor",rainHint:"Optional: A sensor in mm/h distinguishes drizzle, light rain and cloudbursts. If there is exactly one suitable sensor, it is selected automatically.",
    rainAuto:"Detect automatically",rainRate:"Precipitation",rainProfile:"Rain intensity",
    cursorWind:"Wind trail near the pointer",cursorStrength:"Wind trail strength",
    windCards:"Sway cards in wind",stormLetters:"Temporarily blow letters away during storms",
    quality:"Graphics quality",auto:"Automatic",low:"Power saving",high:"High",
    onlyDash:"Show only on dashboards",showButton:"Show weather button",lang:"Language",langAuto:"Home Assistant language",
    footer:"Settings apply to this browser. Without the weather button: Alt + Shift + W.",
    reduced:"The system’s Reduce Motion preference disables animation.",
    paused:"Weather effects paused",noEntity:"No weather entity available",noEffect:"No weather effect at the moment",
    offDashboard:"Weather effects active on dashboards",demoActive:"Simulation active",actualActive:"Current weather",
    weatherSource:"Weather source",windSpeed:"Wind",gust:"Gusts",stormActive:"Storm with flying-letter effects",
    seasonalTitle:"Holiday effects",seasonalEnabled:"Enable holiday effects",
    holidayFireworks:"Silent fireworks on New Year’s Eve and New Year’s Day",holidaySanta:"Santa and reindeer on December 24–26",
    holidayGifts:"Drop and shatter Christmas ornaments",holidayTests:"Test holiday effects",
    holidayAuto:"Follow Home Assistant server time",holidayChristmas:"Christmas",holidayNewyear:"New Year fireworks",holidayNone:"Off",
    serverClock:"Home Assistant server time",serverClockUnavailable:"Server time unavailable – automatic holiday effects disabled",serverClockWaiting:"Requesting server time …",
    holidayEaster:"Easter bunny and hidden eggs (Good Friday–Easter Monday)",holidayEggs:"Drop colorful Easter eggs that shatter",holidayValentine:"Valentine’s Day with floating hearts on February 14",
    testDone:"Test activated – close settings to see the full effect.",testNoCard:"No suitable card edge detected.",
    holidayRabbit:"Easter bunny",holidayValentineShort:"Valentine's Day",allOff:"Turn off all effects immediately",stopEmergency:"Stop Weather FX immediately",resumeHint:"All effects are off. Use the weather icon to enable them again.",
    specialTests:"Test individual animations",testWindCards:"Test card sway",testLetters:"Test flying letters",testGlass:"Test glass rain",testCursorWind:"Test pointer wind trail",
    manualEntity:"Enter entity ID directly",manualEntityHint:"Also select weather entities that currently report no state.",weatherUnavailable:"The selected weather entity is currently unavailable.",
    holidayEggTest:"Test hiding an egg",holidayGiftTest:"Test dropping a gift",holidayFireTest:"Launch fireworks now",holidayHeartTest:"Launch hearts",
    holidayNow:"Seasonal animation",holidayOff:"No holiday effect",giftRemove:"Shatter ornament",eggRemove:"Remove Easter egg",
    selectOne:"Select weather entity",cardDeprecated:"Weather FX now works globally",
    cardInfo:"This card is no longer needed. All dashboards share the global resource. Open settings using the weather button.",
    weather:{auto:"Automatic",drizzle:"Drizzle","light-rain":"Light rain",cloudburst:"Cloudburst",sunny:"Sunny","clear-night":"Clear night",partlycloudy:"Partly cloudy",cloudy:"Cloudy",rainy:"Rain",pouring:"Heavy rain","lightning-rainy":"Thunderstorm with rain",snowy:"Snow","snowy-rainy":"Sleet",fog:"Fog",windy:"Windy","windy-variant":"Windy and cloudy",storm:"Storm",hail:"Hail",lightning:"Thunderstorm",exceptional:"Extreme weather",frost:"Frost",heat:"Heat",rainbow:"Rainbow",dust:"Dust / sandstorm","freezing-rain":"Freezing rain",off:"No effect",unavailable:"Unavailable",unknown:"Unknown"}
  }
};
const fxClamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// One-dimensional wind model: only 1..179° blows right and 181..359°
// blows left. At exactly 0° or 180° there is NO horizontal drift.
// Home Assistant live wind_bearing is FROM; the test control is TO.
// Do not use trigonometric projection or truthy-fallbacks here: zero
// must remain zero throughout every visual and physics subsystem.
function fxWindHorizontalSign(towardDeg){
  const raw=Number(towardDeg);
  if(!Number.isFinite(raw))return 0;
  const angle=((raw%360)+360)%360;
  if(angle===0||angle===180)return 0;
  return angle<180?1:-1;
}
// Only day/month are needed to repeat a birthday. Never store or transmit a birth year.
function fxBirthdayValid(day,month){
  const days=[31,29,31,30,31,30,31,31,30,31,30,31];
  return Number.isInteger(day)&&Number.isInteger(month)&&month>=1&&month<=12&&day>=1&&day<=days[month-1];
}
function fxBirthdayParse(value){
  const text=String(value||"").trim();
  let day,month;
  const local=text.match(/^(\d{1,2})[.\/\-](\d{1,2})(?:[.\/\-]\d{4})?\.?$/);
  const iso=text.match(/^\d{4}-(\d{2})-(\d{2})$/);
  if(local){day=Number(local[1]);month=Number(local[2]);}
  else if(iso){day=Number(iso[2]);month=Number(iso[1]);}
  return fxBirthdayValid(day,month)?{day,month}:null;
}
function fxNormalizeBirthdays(entries){
  if(!Array.isArray(entries))return [];
  const unique=new Set(),result=[];
  for(const entry of entries.slice(0,2000)){
    if(!entry||typeof entry!=="object")continue;
    const day=Number(entry.day),month=Number(entry.month),name=typeof entry.name==="string"?entry.name.trim().slice(0,64):"";
    if(!fxBirthdayValid(day,month))continue;
    const key=`${name.toLocaleLowerCase()}|${month}|${day}`;
    if(unique.has(key))continue;
    unique.add(key);
    const id=typeof entry.id==="string"&&/^[a-z0-9_-]{1,60}$/i.test(entry.id)?entry.id:Math.random().toString(36).slice(2,14);
    result.push({id,name,day,month});
  }
  return result;
}
function fxBirthdayMatches(clock,entries){
  if(!clock)return [];
  const leap=clock.year%4===0&&(clock.year%100!==0||clock.year%400===0);
  return entries.filter(b=>b.month===clock.month&&(b.day===clock.day||!leap&&b.month===2&&b.day===29&&clock.day===28));
}
function fxNormalize(value){
  const safe=value&&typeof value==="object"&&!Array.isArray(value)?value:{};
  const c={...FX_DEFAULTS,...safe};
  c.intensity=fxClamp(Number.isFinite(Number(c.intensity))?Number(c.intensity):65,0,100);
  c.cursor_strength=fxClamp(Number.isFinite(Number(c.cursor_strength))?Number(c.cursor_strength):50,0,100);
  c.fog_density=fxClamp(Number.isFinite(Number(c.fog_density))?Number(c.fog_density):55,0,100);
  for(const [key,fallback,max] of [["holiday_gift_count",5,FX_DECORATION_LIMITS.gifts],["birthday_gift_count",5,FX_DECORATION_LIMITS.gifts],["holiday_egg_count",7,FX_DECORATION_LIMITS.eggs],["birthday_balloon_count",6,FX_DECORATION_LIMITS.balloons],["holiday_rocket_rate",6,25]]){
    const n=Number(c[key]);c[key]=Math.round(fxClamp(Number.isFinite(n)?n:fallback,0,max));
  }
  // Text labels are different from birthday foil-letter balloons. The
  // slider sets the maximum number of *distinct card texts* blown away at once.
  const stormTexts=Number(c.storm_text_count);
  c.storm_text_count=Math.round(fxClamp(Number.isFinite(stormTexts)?stormTexts:2,1,8));
  for(const [key,fallback,max] of [["snow_max_card_pct",6,18],["snow_max_ground_pct",12,50]]){
    const n=Number(c[key]);c[key]=Math.round(fxClamp(Number.isFinite(n)?n:fallback,0,max));
  }
  for(const [key,fallback] of [["decoration_min_age",45],["decoration_max_age",150]]){
    const n=Number(c[key]);c[key]=Math.round(fxClamp(Number.isFinite(n)?n:fallback,15,600));
  }
  c.decoration_max_age=Math.max(c.decoration_min_age,c.decoration_max_age);
  c.decoration_auto_expire=!!c.decoration_auto_expire;
  c.rain_sensor=typeof c.rain_sensor==="string"&&/^sensor\.[a-z0-9_]+$/.test(c.rain_sensor)?c.rain_sensor:"";
  c.demo=FX_DEMOS.includes(c.demo)?c.demo:"auto";
  c.holiday_demo=FX_HOLIDAY_DEMOS.includes(c.holiday_demo)?c.holiday_demo:"auto";
  c.heat_demo=FX_HEAT_DEMOS.includes(c.heat_demo)?c.heat_demo:"auto";
  c.test_mode=!!c.test_mode;
  c.test_effects=Array.isArray(c.test_effects)?[...new Set(c.test_effects.filter(k=>Object.hasOwn(FX_PHENOMENA,k)))]:[];
  // Migrate a single holiday from older releases once, without reintroducing
  // the old dropdown as another active source after checkbox changes.
  const legacyDemo=c.test_mode&&!Object.hasOwn(safe,"test_holidays")&&["christmas","easter","fireworks","valentine"].includes(c.holiday_demo)?[c.holiday_demo]:[];
  const requested=Array.isArray(safe.test_holidays)?safe.test_holidays:legacyDemo;
  const selection=[...new Set(requested.filter(k=>["christmas","easter","fireworks","valentine"].includes(k)))];
  // Exactly one seasonal holiday checkbox can be active, including Valentine.
  // Inconsistently imported older data resolve to the last explicit selection.
  c.test_holidays=selection.length?[selection[selection.length-1]]:[];
  // Old versions used bearing FROM (weather-provider convention). On the
  // new test pane, bearing describes where the simulated wind goes TO.
  if(Object.hasOwn(safe,"test_bearing")&&!Object.hasOwn(safe,"test_bearing_convention"))
    c.test_bearing=(Number(c.test_bearing)+180)%360;
  c.test_bearing_convention="toward";
  c.holiday_demo="auto"; // Legacy field is migrated but no longer used for new tests.
  for(const [key,fallback,min,max] of [["test_temperature",2,-70,65],["test_wind",46,0,230],["test_gust",65,0,300],["test_bearing",270,0,359],["test_rain_rate",4,0,120],["test_snow_rate",2,0,40],["test_hail_rate",3,0,40],["test_cloud_coverage",75,0,100],["test_visibility",0.6,0.05,40],["test_lightning_rate",5,0,30]]){
    const n=Number(c[key]);c[key]=fxClamp(Number.isFinite(n)?n:fallback,min,max);
  }
  c.test_rain_profile=Object.hasOwn(FX_RAIN_PROFILE,c.test_rain_profile)?c.test_rain_profile:"moderate";
  for(const [key,fallback,min,max] of [["quake_threshold",3,0,10],["test_quake_strength",5,0,10]]){
    const n=Number(c[key]);c[key]=fxClamp(Number.isFinite(n)?n:fallback,min,max);
  }
  c.quake_sensor=typeof c.quake_sensor==="string"&&/^(sensor|number|input_number)\.[a-z0-9_]+$/.test(c.quake_sensor)?c.quake_sensor:"";
  c.quake_attribute=typeof c.quake_attribute==="string"&&(c.quake_attribute==="state"||/^[a-zA-Z0-9_]{1,70}$/.test(c.quake_attribute))?c.quake_attribute:"state";
  c.quake_enabled=!!c.quake_enabled;
  c.quake_drop_text=!!c.quake_drop_text;
  c.quake_leave_tilt=!!c.quake_leave_tilt;
  const allowedEntity=/^(weather|sensor|binary_sensor|number|input_number|input_boolean)\.[a-z0-9_]+$/;
  const allowedAttr=/^[a-zA-Z0-9_]{1,70}$/;
  c.metric_sources=Object.fromEntries(Object.entries(c.metric_sources&&typeof c.metric_sources==="object"&&!Array.isArray(c.metric_sources)?c.metric_sources:{}).filter(([k,v])=>Object.hasOwn(FX_METRIC_DEFS,k)&&v&&typeof v==="object"&&typeof v.entity==="string"&&allowedEntity.test(v.entity)&&allowedAttr.test(v.attribute)));
  c.phenomenon_sources=Object.fromEntries(Object.entries(c.phenomenon_sources&&typeof c.phenomenon_sources==="object"&&!Array.isArray(c.phenomenon_sources)?c.phenomenon_sources:{}).filter(([k,v])=>FX_PHENOMENON_SENSORS.includes(k)&&v&&typeof v==="object"&&typeof v.entity==="string"&&allowedEntity.test(v.entity)&&allowedAttr.test(v.attribute)));
  c.snow_ground=false;c.birthday_gift_count=0;
  c.birthdays=fxNormalizeBirthdays(c.birthdays);
  c.birthday_enabled=!!c.birthday_enabled;
  c.birthday_letter_balloons=!!c.birthday_letter_balloons;
  c.birthday_test=!!c.birthday_test;
  c.quality=["auto","low","high"].includes(c.quality)?c.quality:"auto";
  c.language=["auto","de","en"].includes(c.language)?c.language:"auto";
  c.entity=typeof c.entity==="string"&&/^weather\.[a-z0-9_]+$/.test(c.entity)?c.entity:"";
  for(const key of ["enabled","cursor_fog","snow_ground","bottom_edge_effects","snow_edges","glass_rain","wind_cards","storm_letters","cursor_wind","dashboard_only","show_button","snow_scroll","holiday_enabled","holiday_fireworks","holiday_santa","holiday_gifts","holiday_easter","holiday_eggs","holiday_valentine","wind_gusts","wind_demo","snow_melt","snow_thaw","fx_sun","fx_night","fx_clouds","fx_rain","fx_splashes","fx_snow","fx_hail","fx_fog","fx_lightning","fx_wind_lines","fx_frost","fx_heat","fx_heat_sweat","fx_rainbow","fx_dust","fx_freezing_rain","test_mode"])c[key]=!!c[key];
  return c;
}
// Field-level Lamport stamps make independent concurrent edits mergeable. HA
// frontend/set_user_data is last-write-wins (no compare-and-swap), so clients
// re-read, merge and repair any overwritten field on the next subscription/poll.
// This reduces lost independent changes but does not promise atomic transactions.
function fxSettingsValues(source){
  const normalized=fxNormalize(source);
  return Object.fromEntries(FX_SETTING_KEYS.map(key=>[key,normalized[key]]));
}
function fxSettingsStamp(value){
  if(Array.isArray(value)&&value.length===2&&Number.isSafeInteger(value[0])&&
    value[0]>=0&&value[0]<=Number.MAX_SAFE_INTEGER-1&&typeof value[1]==="string"&&
    /^[a-zA-Z0-9_-]{0,80}$/.test(value[1]))return [value[0],value[1]];
  return [0,""];
}
function fxSettingsStampCompare(a,b){
  const x=fxSettingsStamp(a),y=fxSettingsStamp(b);
  return x[0]!==y[0]?(x[0]>y[0]?1:-1):x[1]===y[1]?0:(x[1]>y[1]?1:-1);
}
function fxSettingsEnvelope(raw){
  if(!raw||typeof raw!=="object"||Array.isArray(raw)||
    !raw.settings||typeof raw.settings!=="object"||Array.isArray(raw.settings))return null;
  if(Number(raw.version)>FX_SETTINGS_SCHEMA)throw new Error("Unsupported newer settings schema");
  const stamps={};for(const key of FX_SETTING_KEYS)stamps[key]=fxSettingsStamp(raw.stamps?.[key]);
  return {version:FX_SETTINGS_SCHEMA,
    revision:Number.isSafeInteger(raw.revision)&&raw.revision>=0?raw.revision:0,
    settings:fxSettingsValues(raw.settings),stamps};
}
function fxSettingsEmpty(){
  return {version:FX_SETTINGS_SCHEMA,revision:0,settings:fxSettingsValues(FX_DEFAULTS),
    stamps:Object.fromEntries(FX_SETTING_KEYS.map(key=>[key,[0,""]]))};
}
function fxSettingsMerge(left,right){
  if(!left)return right;if(!right)return left;
  const settings={},stamps={};
  for(const key of FX_SETTING_KEYS){
    const cmp=fxSettingsStampCompare(left.stamps[key],right.stamps[key]);
    // Tie-break malformed/legacy identical stamps in a deterministic way.
    const chosen=cmp>0?left:cmp<0?right:
      JSON.stringify(left.settings[key])>=JSON.stringify(right.settings[key])?left:right;
    settings[key]=chosen.settings[key];stamps[key]=fxSettingsStamp(chosen.stamps[key]);
  }
  return {version:FX_SETTINGS_SCHEMA,revision:Math.max(left.revision,right.revision),
    settings:fxSettingsValues(settings),stamps};
}
function fxSettingsSame(left,right){
  if(!left||!right)return left===right;
  return FX_SETTING_KEYS.every(key=>
    JSON.stringify(left.settings[key])===JSON.stringify(right.settings[key])&&
    fxSettingsStampCompare(left.stamps[key],right.stamps[key])===0);
}
function fxSettingsHasEdits(env){
  return !!env&&FX_SETTING_KEYS.some(key=>fxSettingsStampCompare(env.stamps[key],[0,""])>0);
}
function fxSettingsClientId(){
  // Unique per loaded page, not merely per browser: two concurrent tabs must
  // never accidentally issue identical Lamport stamps for different edits.
  try{if(typeof crypto!=="undefined"&&typeof crypto.randomUUID==="function")
    return crypto.randomUUID().replace(/-/g,"");}catch{}
  return "tab-"+Math.random().toString(36).slice(2)+Date.now().toString(36);
}
function fxSettingsReadCache(owner){
  if(!owner)return null;
  try{
    const value=JSON.parse(localStorage.getItem(FX_SETTINGS_CACHE_PREFIX+owner));
    const envelope=fxSettingsEnvelope(value?.envelope);
    if(!envelope)return null;
    const pending=new Set((Array.isArray(value.pending)?value.pending:[])
      .filter(key=>FX_SETTING_KEYS.includes(key)));
    return {envelope,pending};
  }catch{return null;}
}
function fxSettingsWriteCache(owner,envelope,pending){
  if(!owner||!envelope)return;
  try{
    const key=FX_SETTINGS_CACHE_PREFIX+owner;
    const payload=JSON.stringify({envelope,pending:[...pending]});
    if(localStorage.getItem(key)!==payload)localStorage.setItem(key,payload);
  }catch{/* Browser storage may be blocked; server storage remains primary. */}
}
function fxSettingsLegacy(owner){
  if(!owner)return null;
  try{
    const claimedBy=localStorage.getItem(FX_SETTINGS_LEGACY_OWNER);
    if(claimedBy&&claimedBy!==owner)return null; // No other account's cached settings.
    const raw=localStorage.getItem(FX_KEY);
    if(!raw)return null;
    const value=JSON.parse(raw);
    if(!value||typeof value!=="object"||Array.isArray(value))return null;
    const normalized=fxNormalize(value);
    // Older builds stored false by default; keep the one-time snow fix.
    if(localStorage.getItem(FX_SCROLL_MIGRATION_KEY)!=="yes"){
      if(value.snow_scroll===false)normalized.snow_scroll=true;
      localStorage.setItem(FX_SCROLL_MIGRATION_KEY,"yes");
    }
    if(!claimedBy)localStorage.setItem(FX_SETTINGS_LEGACY_OWNER,owner);
    return fxSettingsValues(normalized);
  }catch{return null;}
}
function fxSettingsLegacySeed(value,actor){
  const result=fxSettingsEmpty();result.settings=fxSettingsValues(value);
  for(const key of FX_SETTING_KEYS)if(JSON.stringify(result.settings[key])!==
    JSON.stringify(fxSettingsValues(FX_DEFAULTS)[key]))result.stamps[key]=[1,actor];
  return result;
}
function fxBirthdayOwner(hass){
  const id=hass?.user?.id;
  return typeof id==="string"&&/^[a-zA-Z0-9_-]{6,128}$/.test(id)?id:null;
}
function fxReadBirthdays(owner){
  if(!owner)return [];
  try{return fxNormalizeBirthdays(JSON.parse(localStorage.getItem(FX_BIRTHDAY_PREFIX+owner)));}
  catch{return [];}
}
function fxWriteBirthdays(owner,birthdays){
  if(!owner)return;
  try{localStorage.setItem(FX_BIRTHDAY_PREFIX+owner,JSON.stringify(fxNormalizeBirthdays(birthdays)));}
  catch{/* private browsing/storage policies may disable persistence */}
}
function fxLocale(c,hass){const raw=c.language==="auto"?(hass?.language||document.documentElement.lang||navigator.language||"en"):c.language;return String(raw).toLowerCase().startsWith("de")?"de":"en";}
function fxConditionLabel(condition,lang){return FX_TRANSLATIONS[lang].weather[condition]||FX_TRANSLATIONS[lang].weather.unknown;}
function fxWeatherGroup(c){
  if(c==="snowy-rainy")return "mix";
  if(["drizzle","light-rain","rainy","pouring","cloudburst","lightning-rainy"].includes(c))return "rain";
  if(c==="snowy")return "snow";
  if(c==="fog")return "fog";
  if(c==="hail")return "hail";
  if(["sunny","clear-night","partlycloudy"].includes(c))return "clear";
  if(["windy","windy-variant"].includes(c))return "wind";
  if(["cloudy","lightning"].includes(c))return "cloud";
  // "exceptional" does not identify any concrete meteorological phenomenon.
  // Do not infer a tornado, thunderstorm or hurricane from this state.
  if(c==="exceptional")return "off";
  return "off";
}
function fxOptionalNumber(value){
  if(value===null||value===undefined||value===""||typeof value==="boolean")return null;
  const n=Number(value);return Number.isFinite(n)?n:null;
}
function fxSpeedKmh(value,unit){
  const n=fxOptionalNumber(value);if(n===null||n<0)return null;
  const u=String(unit||"km/h").trim().toLowerCase();
  if(["km/h","kmh","kph"].includes(u))return n;
  if(["m/s","mps"].includes(u))return n*3.6;
  if(["mph","mi/h"].includes(u))return n*1.609344;
  if(["kn","knot","knots","kt"].includes(u))return n*1.852;
  if(["ft/s","fps"].includes(u))return n*1.09728;
  if(["bft","beaufort"].includes(u))return n<=0?0:3.01*Math.pow(n,1.5);
  return null; // Reject unrecognized units, never silently interpret as km/h.
}
function fxTemperatureC(value,unit){
  const n=fxOptionalNumber(value);if(n===null)return null;
  const u=String(unit||"°C").trim().toUpperCase();
  if(["°C","C"].includes(u))return n;
  if(["°F","F"].includes(u))return (n-32)*5/9;
  return null;
}
function fxVisibilityKm(value,unit){
  const n=fxOptionalNumber(value);if(n===null||n<0)return null;
  if(String(unit||"km").toLowerCase()==="km")return n;
  if(["mi","mile","miles"].includes(String(unit).toLowerCase()))return n*1.609344;
  return null;
}
function fxPressureHpa(value,unit){
  const n=fxOptionalNumber(value);if(n===null||n<0)return null;
  const u=String(unit||"hPa").toLowerCase();
  if(["hpa","mbar"].includes(u))return n;
  if(u==="kpa")return n*10;
  if(u==="inhg")return n*33.8638866667;
  if(u==="mmhg")return n*1.33322387415;
  return null;
}
function fxWindBearing(value){
  const n=fxOptionalNumber(value);
  if(n!==null)return (n%360+360)%360;
  const points=["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  const index=points.indexOf(String(value||"").trim().toUpperCase());
  return index<0?null:index*22.5;
}
const FX_METRIC_DEFS=Object.freeze({
  temperatureC:{attribute:"temperature",label:"dataTemperature"},apparentC:{attribute:"apparent_temperature",label:"dataApparent"},
  dewPointC:{attribute:"dew_point",label:"dataDewPoint"},humidity:{attribute:"humidity",label:"dataHumidity"},
  cloudCoverage:{attribute:"cloud_coverage",label:"dataCloud"},pressureHpa:{attribute:"pressure",label:"dataPressure"},
  uvIndex:{attribute:"uv_index",label:"dataUv"},visibilityKm:{attribute:"visibility",label:"dataVisibility"},
  windKmh:{attribute:"wind_speed",label:"dataWind"},gustKmh:{attribute:"wind_gust_speed",label:"dataGust"},
  windFromDeg:{attribute:"wind_bearing",label:"dataBearing"},rainRate:{attribute:"state",label:"dataRainRate"}
});
function fxMetricUnit(key,entity,attr){
  const a=entity?.attributes||{},u=a.unit_of_measurement;
  if(["temperatureC","apparentC","dewPointC"].includes(key))return a.temperature_unit||u||"°C";
  if(["windKmh","gustKmh"].includes(key))return a.wind_speed_unit||u||"km/h";
  if(key==="pressureHpa")return a.pressure_unit||u||"hPa";
  if(key==="visibilityKm")return a.visibility_unit||u||"km";
  if(key==="rainRate")return attr==="state"?u||"":u||a.precipitation_unit||"";
  if(key==="windFromDeg")return "°";
  return u||"";
}
function fxRainRateMmHourValue(value,unit){
  const n=fxOptionalNumber(value);if(n===null||n<0)return null;
  const u=String(unit||"").toLowerCase().replace(/\s/g,"");
  if(["mm/h","mm/hr"].includes(u))return n;
  if(["mm/d","mm/day"].includes(u))return n/24;
  if(["in/h","in/hr"].includes(u))return n*25.4;
  if(["in/d","in/day"].includes(u))return n*25.4/24;
  return null;
}
function fxReadMetric(entity,key,attribute){
  if(!entity||["unavailable","unknown"].includes(String(entity.state).toLowerCase()))return null;
  const raw=attribute==="state"?entity.state:entity.attributes?.[attribute];
  if(raw==null||raw==="")return null;
  const unit=fxMetricUnit(key,entity,attribute);
  if(["temperatureC","apparentC","dewPointC"].includes(key))return fxTemperatureC(raw,unit);
  if(["windKmh","gustKmh"].includes(key))return fxSpeedKmh(raw,unit);
  if(key==="windFromDeg")return fxWindBearing(raw);
  if(key==="visibilityKm")return fxVisibilityKm(raw,unit);
  if(key==="pressureHpa")return fxPressureHpa(raw,unit);
  if(key==="rainRate")return fxRainRateMmHourValue(raw,unit);
  const n=fxOptionalNumber(raw);if(n===null)return null;
  if(["humidity","cloudCoverage"].includes(key))return n>=0&&n<=100?n:null;
  if(key==="uvIndex")return n>=0&&n<=20?n:null;
  return null;
}
function fxMetricOrigins(hass,weatherId,config){
  const states=hass?.states||{},other=Object.keys(states).filter(k=>k.startsWith("weather.")&&k!==weatherId).sort();
  const values={},origins={};
  for(const [key,def] of Object.entries(FX_METRIC_DEFS)){
    const override=config.metric_sources?.[key];
    const candidates=[
      ...(override?[override]:[]),
      ...(key==="rainRate"?[]:[{entity:weatherId,attribute:def.attribute}]),
      ...(key==="rainRate"?[
          ...(config.rain_sensor?[{entity:config.rain_sensor,attribute:"state"}]:[]),
          ...fxPrecipitationSensors(hass).map(entity=>({entity,attribute:"state"}))
        ]:other.map(entity=>({entity,attribute:def.attribute})))
    ];
    // Explicit choice comes first; missing/invalid readings fall back to another source.
    let value=null,source=null;
    for(const c of candidates){if(!c.entity)continue;const entry=states[c.entity];
      const val=fxReadMetric(entry,key,c.attribute);
      if(val!==null){value=val;source={entity:c.entity,attribute:c.attribute,unit:fxMetricUnit(key,entry,c.attribute),raw:c.attribute==="state"?entry?.state:entry?.attributes?.[c.attribute]};break;}
    }
    values[key]=value;origins[key]=source;
  }
  return {values,origins};
}
function fxSignalSource(hass,spec){
  if(!spec?.entity)return null;const item=hass?.states?.[spec.entity];if(!item)return null;
  const raw=String(spec.attribute==="state"?item.state:item.attributes?.[spec.attribute]??"").trim().toLowerCase();
  if(["on","true","1","yes","detected","active"].includes(raw))return true;
  if(["off","false","0","no","not_detected","inactive"].includes(raw))return false;
  return null;
}
function fxEffectiveAnimationMetrics(live,config,enabled){
  if(!config.test_mode)return live;
  // Zero simulated mean speed is a hard calm-air override, even when a
  // previously entered gust value remains in the configuration.
  const wind=enabled.has("wind")&&config.test_wind>0;
  const precipitation=enabled.has("rain")||enabled.has("freezing_rain");
  return {
    temperatureC:config.test_temperature,apparentC:null,dewPointC:null,humidity:null,
    cloudCoverage:enabled.has("clouds")?config.test_cloud_coverage:0,pressureHpa:null,uvIndex:null,
    visibilityKm:enabled.has("fog")?config.test_visibility:10,
    windKmh:wind?config.test_wind:0,
    gustKmh:wind?Math.max(config.test_wind,config.test_gust):0,
    windFromDeg:wind?(config.test_bearing+180)%360:null,
    rainRate:precipitation?config.test_rain_rate:0
  };
}
function fxInferPhenomena(condition,metrics,signals={}){
  const result=new Set(FX_TEST_PRESETS[condition]||[]);
  // The generic 'exceptional' state doesn't identify a specific phenomenon.
  const temp=metrics.temperatureC,humidity=metrics.humidity,dew=metrics.dewPointC;
  const clouds=metrics.cloudCoverage;
  const rain=metrics.rainRate;
  if(clouds!==null&&clouds>=65&&!["clear-night","sunny"].includes(condition))result.add("clouds");
  if(clouds!==null&&clouds<=12&&condition==="partlycloudy")result.delete("clouds");
  if(rain!==null&&rain>=.12&&!result.has("snow")&&!result.has("hail"))result.add("rain");
  if(metrics.windKmh!==null&&metrics.windKmh>=15||metrics.gustKmh!==null&&metrics.gustKmh>=26)result.add("wind");
  if(metrics.visibilityKm!==null&&metrics.visibilityKm<1&&humidity!==null&&humidity>=85)result.add("fog");
  if(temp!==null&&temp<=.4&&(humidity!==null&&humidity>=80||dew!==null&&Math.abs(temp-dew)<2)&&!result.has("rain")&&!result.has("snow")&&!result.has("hail"))result.add("frost");
  if(temp!==null&&temp>=30)result.add("heat");
  if(temp!==null&&temp>=34&&humidity!==null&&humidity>=45)result.add("sweat");
  for(const kind of FX_PHENOMENON_SENSORS)if(signals[kind]===true)result.add(kind);
  for(const kind of FX_PHENOMENON_SENSORS)if(signals[kind]===false)result.delete(kind);
  return [...result];
}
function fxReadWeatherMetrics(attrs={}){
  const temp=attrs.temperature_unit||"°C",speed=attrs.wind_speed_unit||"km/h";
  const between=(v,lo,hi)=>{const n=fxOptionalNumber(v);return n===null?null:fxClamp(n,lo,hi);};
  return {
    temperatureC:fxTemperatureC(attrs.temperature,temp),
    apparentC:fxTemperatureC(attrs.apparent_temperature,temp),
    dewPointC:fxTemperatureC(attrs.dew_point,temp),
    humidity:between(attrs.humidity,0,100),
    cloudCoverage:between(attrs.cloud_coverage,0,100),
    uvIndex:between(attrs.uv_index,0,20),
    pressureHpa:fxPressureHpa(attrs.pressure,attrs.pressure_unit),
    visibilityKm:fxVisibilityKm(attrs.visibility,attrs.visibility_unit),
    windKmh:fxSpeedKmh(attrs.wind_speed,speed),
    gustKmh:fxSpeedKmh(attrs.wind_gust_speed,speed),
    windFromDeg:fxWindBearing(attrs.wind_bearing)
  };
}
// Only device_class=precipitation_intensity is used automatically: total rainfall sensors
// and chance-of-rain percentages do NOT describe the current rain rate.
function fxPrecipitationSensors(hass){
  const states=hass?.states||{};
  return Object.keys(states).filter(id=>id.startsWith("sensor.")&&states[id]?.attributes?.device_class==="precipitation_intensity").sort();
}
function fxRainRateMmHour(entity){
  if(!entity||["unknown","unavailable","none",""].includes(String(entity.state).toLowerCase()))return null;
  return fxRainRateMmHourValue(entity.state,entity.attributes?.unit_of_measurement);
}
function fxRainProfileFor(condition,rate){
  if(rate!==null){
    if(rate<.5)return "drizzle";
    if(rate<2.5)return "light";
    if(rate<7.5)return "moderate";
    if(rate<20)return "heavy";
    return "cloudburst";
  }
  if(condition==="drizzle")return "drizzle";
  if(condition==="light-rain")return "light";
  if(condition==="cloudburst")return "cloudburst";
  return condition==="pouring"?"heavy":condition==="snowy-rainy"?"light":"moderate";
}
function fxRainProfileLabel(profile,lang){
  const key={drizzle:"drizzle",light:"light-rain",moderate:"rainy",heavy:"pouring",cloudburst:"cloudburst"}[profile]||"rainy";
  return fxConditionLabel(key,lang);
}
function fxGetHass(){
  try {const root=document.querySelector("home-assistant");return root?.hass||root?.shadowRoot?.querySelector("home-assistant-main")?.hass||null;}
  catch{return null;}
}
function fxWeatherEntities(hass,registry=[]){
  const states=hass?.states||{};
  return [...new Set([...Object.keys(states),...registry].filter(id=>id.startsWith("weather.")))].sort((a,b)=>a.localeCompare(b));
}
function fxIsDashboard(hass){
  let first;try{first=decodeURIComponent(location.pathname.split("/")[1]||"");}catch{return false;}
  if(["lovelace","home"].includes(first)||first==="")return true;
  const panels=hass?.panels;
  if(panels){const panel=panels[first]||Object.values(panels).find(p=>p?.url_path===first);if(panel)return ["lovelace","home"].includes(panel.component_name);}
  // Custom paths are not necessarily /lovelace. Detect rendered Lovelace elements in open shadow roots.
  const roots=[document];let scanned=0;
  while(roots.length&&scanned++<80){
    const root=roots.shift();
    if(root.querySelector?.("ha-panel-lovelace, hui-root, lovelace-panel"))return true;
    for(const node of root.querySelectorAll?.("home-assistant, home-assistant-main, ha-panel-lovelace, ha-drawer, partial-panel-resolver")||[])if(node.shadowRoot)roots.push(node.shadowRoot);
  }
  return false;
}
function fxComposedAncestor(el,match){
  let cur=el;
  while(cur){if(cur instanceof Element&&match(cur))return cur;const parent=cur.parentElement;cur=parent||(cur.getRootNode()?.host||null);}
  return null;
}
function fxDomSnapshot(){
  const cards=[],labels=[],queue=[document],seen=new Set(),visited=new Set();let roots=0;
  const skip=new Set(["script","style","svg","path","canvas","weather-fx-global-control"]);
  while(queue.length&&roots++<180){
    const root=queue.shift(),descendants=root.querySelectorAll?.("*")||[];
    for(const el of descendants){
      if(skip.has(el.localName)||visited.has(el))continue;visited.add(el);
      if(el.shadowRoot&&!seen.has(el.shadowRoot)){seen.add(el.shadowRoot);queue.push(el.shadowRoot);}
      if(el.closest?.("#weather-fx-gifts"))continue;
      if(cards.length<220){
        const name=el.localName||"";
        // Open-shadow ha-cards remain the authoritative visual surfaces.
        // A closed-shadow or shadowless custom *-card needs its host as a
        // fallback; otherwise it will be invisible to the overlay collision map.
        const cardHost=name==="ha-card"||/^[a-z][a-z0-9-]*-card$/.test(name);
        const className=typeof el.className==="string"?el.className:"";
        const marked=el.hasAttribute("data-weather-fx-shelf");
        const inCard=fxComposedAncestor(el.parentElement||el.getRootNode()?.host,n=>n.localName==="ha-card"||/^[a-z][a-z0-9-]*-card$/.test(n.localName||""));
        const decorated=/(^|[\s_-])(card|panel|tile|section|stat|gauge|container|content|surface|header|footer)([\s_-]|$)/i.test(className);
        const nested=!!inCard&&(decorated||["section","article","header","footer"].includes(name)||marked);
        if(cardHost||(marked&&!inCard)){
          const r=el.getBoundingClientRect();
          if(r.width>=85&&r.height>=26&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth){
            const st=getComputedStyle(el);
            const back=st.backgroundColor;
            const colored=back!=="transparent"&&back!=="rgba(0, 0, 0, 0)"&&back!=="initial"&&back!==""||st.backgroundImage!=="none";
            const outline=(parseFloat(st.borderTopWidth)||0)>0&&st.borderTopStyle!=="none"&&st.borderTopColor!=="rgba(0, 0, 0, 0)";
            const styleRadius=fxRadius(st.borderTopLeftRadius,r.width)>1||fxRadius(st.borderTopRightRadius,r.width)>1;
            const exposedInternalCard=!!(el.querySelector?.("ha-card")||el.shadowRoot?.querySelector?.("ha-card"));
            const customFallback=cardHost&&!inCard&&!exposedInternalCard&&name!=="ha-card";
            const candidate=name==="ha-card"||(marked&&!inCard)||
              (cardHost&&!inCard&&(colored||outline||styleRadius||customFallback));
            // Edge-to-edge cards are real cards too, especially on mobile.
            // Exclude oversized containers, not legitimate full-width/height cards.
            if(candidate&&r.width<=innerWidth+4&&
               (name==="ha-card"||marked||r.height<=Math.max(1200,innerHeight*2.5))){
              const existing=cards.findIndex(c=>Math.abs(c.rect.x-r.x)<3&&Math.abs(c.rect.y-r.y)<3&&
                Math.abs(c.rect.width-r.width)<3&&Math.abs(c.rect.height-r.height)<3);
              if(existing<0)cards.push({node:el,rect:r});
              else if(name==="ha-card"&&cards[existing].node.localName!=="ha-card")cards[existing]={node:el,rect:r};
            }
          }
        }
      }
      if(labels.length<70&&["span","p","h1","h2","h3","h4","strong"].includes(el.localName)&&el.children.length===0){
        const val=el.textContent?.trim()||"";
        if(val.length<3||val.length>38||!/[\p{L}]/u.test(val))continue;
        const bad=fxComposedAncestor(el,node=>["button","a","input","textarea","select","ha-icon","ha-icon-button","ha-switch","ha-slider","ha-control-button","weather-fx-global-control"].includes(node.localName)||node.hasAttribute("contenteditable"));
        if(bad||!fxComposedAncestor(el,node=>node.localName==="ha-card"))continue;
        const rect=el.getBoundingClientRect();
        if(rect.width<24||rect.height<10||rect.bottom<=0||rect.top>=innerHeight||rect.left>=innerWidth||rect.right<=0)continue;
        const style=getComputedStyle(el);
        if(style.display==="none"||style.visibility==="hidden"||Number(style.opacity)===0)continue;
        labels.push({node:el,rect});
      }
    }
  }
  // The host and its ha-card can share a rectangle; animate only ONE outer card
  // surface. Never animate nested sections or text separately.
  const whole=cards.filter(c=>c.node.localName==="ha-card");
  const unique=[...whole];
  for(const candidate of cards){
    if(candidate.node.localName==="ha-card")continue;
    if(whole.some(c=>Math.abs(c.rect.x-candidate.rect.x)<3&&Math.abs(c.rect.y-candidate.rect.y)<3&&
       Math.abs(c.rect.width-candidate.rect.width)<3&&Math.abs(c.rect.height-candidate.rect.height)<3))continue;
    if(unique.some(c=>Math.abs(c.rect.x-candidate.rect.x)<3&&Math.abs(c.rect.y-candidate.rect.y)<3&&
       Math.abs(c.rect.width-candidate.rect.width)<3&&Math.abs(c.rect.height-candidate.rect.height)<3))continue;
    unique.push(candidate);
  }
  return {cards:unique,labels};
}

// Compute the true top silhouette of an individual card. Rounded corners are
// elliptical arcs, not straight-sided strips: at the leftmost/rightmost point
// the outer edge lies one vertical corner radius below the card's top edge.
function fxRadius(value,extent){
  const match=String(value||"0").trim().match(/^(-?\d+(?:\.\d+)?)(px|%)?/);
  if(!match)return 0;
  return Math.max(0,Number(match[1])*(match[2]==="%"?extent/100:1));
}
function fxTopCornerRadii(node,rect){
  const cs=getComputedStyle(node);
  function pair(value){
    const parts=String(value||"0").split(/\s+/).filter(Boolean);
    return [fxRadius(parts[0],rect.width),fxRadius(parts[1]||parts[0],rect.height)];
  }
  let left=pair(cs.borderTopLeftRadius),right=pair(cs.borderTopRightRadius);
  // Some custom cards have a theme radius on the host while the card style
  // itself reports zero; use the theme token only in that case.
  if(!(left[0]||left[1]||right[0]||right[1])){
    const theme=cs.getPropertyValue("--ha-card-border-radius").trim();
    if(theme){left=pair(theme);right=pair(theme);}
  }
  const limit=Math.min(1,rect.width/Math.max(1,left[0]+right[0]),rect.height/Math.max(1,left[1],right[1]));
  let bottomLeft=pair(cs.borderBottomLeftRadius),bottomRight=pair(cs.borderBottomRightRadius);
  if(!(bottomLeft[0]||bottomLeft[1]||bottomRight[0]||bottomRight[1])){
    const theme=cs.getPropertyValue('--ha-card-border-radius').trim();
    if(theme){bottomLeft=pair(theme);bottomRight=pair(theme);}
  }
  return {leftX:left[0]*limit,leftY:left[1]*limit,rightX:right[0]*limit,rightY:right[1]*limit,
    bottomLeftX:bottomLeft[0]*limit,bottomLeftY:bottomLeft[1]*limit,
    bottomRightX:bottomRight[0]*limit,bottomRightY:bottomRight[1]*limit};
}
function fxShelfYAt(shelf,x){
  const u=x-shelf.x;
  if(u<0||u>shelf.w)return null;
  const {leftX:lX,leftY:lY,rightX:rX,rightY:rY}=shelf;
  if(lX>0&&lY>0&&u<lX){
    const delta=(u-lX)/lX;
    return shelf.y+lY*(1-Math.sqrt(Math.max(0,1-delta*delta)));
  }
  if(rX>0&&rY>0&&u>shelf.w-rX){
    const delta=(u-(shelf.w-rX))/rX;
    return shelf.y+rY*(1-Math.sqrt(Math.max(0,1-delta*delta)));
  }
  return shelf.y;
}
// Bottom-edge silhouette is required for balloons rising against the UNDERSIDE
// of a dashboard card. The former infinite-height block was not the card contour.
function fxShelfBottomYAt(shelf,x){
  const u=x-shelf.x;if(u<0||u>shelf.w)return null;
  const lX=shelf.bottomLeftX||0,lY=shelf.bottomLeftY||0;
  const rX=shelf.bottomRightX||0,rY=shelf.bottomRightY||0;
  if(lX&&lY&&u<lX){const d=(u-lX)/lX;
    return shelf.y+shelf.h-lY*(1-Math.sqrt(Math.max(0,1-d*d)));
  }
  if(rX&&rY&&u>shelf.w-rX){const d=(u-(shelf.w-rX))/rX;
    return shelf.y+shelf.h-rY*(1-Math.sqrt(Math.max(0,1-d*d)));
  }
  return shelf.y+shelf.h;
}
// Each falling flake deposits mass in a local bin rather than increasing one
// uniform height across an entire card. Interpolation only smooths the tiny
// neighbouring clumps; it does not invent snow at empty positions.
function fxSnowHeightAt(shelf,x){
  const bins=shelf.snowBins;
  if(!bins||bins.length<2)return 0;
  const u=(x-shelf.x)/Math.max(1,shelf.w);
  if(u<0||u>1)return 0;
  const index=u*(bins.length-1),lo=Math.floor(index),hi=Math.min(bins.length-1,lo+1),f=index-lo;
  const h=bins[lo]*(1-f)+bins[hi]*f;
  const margin=Math.max(3,Math.min(12,shelf.leftX||8,shelf.rightX||8));
  const feather=Math.min(1,Math.max(0,(x-shelf.x)/margin),Math.max(0,(shelf.x+shelf.w-x)/margin));
  return h*feather;
}
function fxSweepShelfTop(s,x0,y0,x1,y1){
  // Subdivide only as required by sweep length, then bisection-refine each
  // crossing against rounded top and live snow height, with no inflated margin.
  const travel=Math.hypot(x1-x0,y1-y0),steps=Math.min(48,Math.max(1,Math.ceil(travel/4)));
  const surface=t=>{
    const x=x0+(x1-x0)*t;
    if(x<s.x||x>s.x+s.w)return null;
    return fxShelfYAt(s,x)-fxSnowHeightAt(s,x);
  };
  let tPrev=0,topPrev=surface(0),fPrev=topPrev===null?null:y0-topPrev;
  for(let i=1;i<=steps;i++){
    const t=i/steps,top=surface(t),f=top===null?null:y0+(y1-y0)*t-top;
    if(f!==null&&fPrev!==null&&fPrev<=0&&f>=0){
      let lo=tPrev,hi=t;
      for(let j=0;j<9;j++){
        const m=(lo+hi)*.5,ym=y0+(y1-y0)*m,sm=surface(m);
        if(sm!==null&&ym-sm>=0)hi=m;else lo=m;
      }
      const hitT=hi,x=x0+(x1-x0)*hitT;
      const offset=Math.min(1,Math.max(.15,s.w*.002));
      const left=fxShelfYAt(s,Math.max(s.x,x-offset))-fxSnowHeightAt(s,Math.max(s.x,x-offset));
      const right=fxShelfYAt(s,Math.min(s.x+s.w,x+offset))-fxSnowHeightAt(s,Math.min(s.x+s.w,x+offset));
      const slope=(right-left)/Math.max(.01,Math.min(s.x+s.w,x+offset)-Math.max(s.x,x-offset));
      const len=Math.hypot(slope,1);
      return {t:hitT,x,y:surface(hitT),nx:slope/len,ny:-1/len};
    }
    tPrev=t;fPrev=f;
  }
  return null;
}
function fxSweepShelfSides(s,x0,y0,x1,y1){
  // A wind-driven particle can cross a real card SIDE without ever crossing
  // the top edge. Keep these normals distinct: only top-facing snow sticks.
  const dx=x1-x0;if(Math.abs(dx)<1e-8)return null;
  const entry=dx>0?s.x:s.x+s.w;
  const t=(entry-x0)/dx;if(t<0||t>1)return null;
  const y=y0+(y1-y0)*t;
  const top=fxShelfYAt(s,entry)-fxSnowHeightAt(s,entry);
  const bottom=fxShelfBottomYAt(s,entry);
  if(top==null||bottom==null||y<top+1||y>bottom-1)return null;
  return {t,x:entry,y,nx:dx>0?-1:1,ny:0};
}
function fxResizeSnowBins(previous,length){
  const arr=new Float32Array(length);
  if(!previous||!previous.length)return arr;
  for(let i=0;i<length;i++){
    const f=i/Math.max(1,length-1)*(previous.length-1),j=Math.floor(f),k=Math.min(previous.length-1,j+1);
    arr[i]=previous[j]*(1-(f-j))+previous[k]*(f-j);
  }
  return arr;
}
function fxParseServerClock(value){
  // Input is produced by Home Assistant Jinja now(): date and local time.
  // Never use the browser's Date clock for seasonal decisions.
  const match=String(value||"").trim().match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  if(!match)return null;
  const [year,month,day,hour,minute]=match.slice(1).map(Number);
  if(year<2020||month<1||month>12||day<1||day>31||hour>23||minute>59)return null;
  return {year,month,day,hour,minute,label:`${match[3]}.${match[2]}.${match[1]} ${match[4]}:${match[5]}`};
}
function fxEasterSunday(year){
  // Gregorian computus; dates are pure arithmetic, never taken from the client clock.
  const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4;
  const f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30;
  const i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k+7*100)%7;
  const m=Math.floor((a+11*h+22*l)/451);
  const n=h+l-7*m+114;
  return {month:Math.floor(n/31),day:n%31+1};
}
function fxDateNumber(year,month,day){return Math.floor(Date.UTC(year,month-1,day)/86400000);}
function fxHolidayForClock(clock){
  if(!clock)return "off";
  if(clock.month===12&&clock.day>=24&&clock.day<=26)return "christmas";
  if((clock.month===12&&clock.day===31)||(clock.month===1&&clock.day===1))return "fireworks";
  if(clock.month===2&&clock.day===14)return "valentine";
  const easter=fxEasterSunday(clock.year);
  const offset=fxDateNumber(clock.year,clock.month,clock.day)-fxDateNumber(clock.year,easter.month,easter.day);
  if(offset>=-2&&offset<=1)return "easter";
  return "off";
}

// Contour-aware 2-D dynamics. All units are CSS px, seconds and radians.
// This module is embedded in the single HACS JavaScript resource.
let FX_BODY_UID=0;
const FX_PHYSICS={gravity:620,step:1/180,iterations:10,epsilon:1e-5};
const fxDot=(a,b)=>a.x*b.x+a.y*b.y;
const fxCross=(a,b)=>a.x*b.y-a.y*b.x;
const fxVec=(x,y)=>({x,y});
function fxPolyArea(points){let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a.x*b.y-a.y*b.x;}return area*.5;}
function fxRoundedRect(w,h,r){
  const pts=[],rx=fxClamp(r,0,w/2),ry=fxClamp(r,0,h/2);
  for(const [cx,cy,start] of [[w/2-rx,-h/2+ry,-Math.PI/2],[-w/2+rx,-h/2+ry,-Math.PI],[-w/2+rx,h/2-ry,Math.PI/2],[w/2-rx,h/2-ry,0]]){
    // Ordered clockwise in screen coordinates, starting top-right.
    for(let i=0;i<=4;i++){const a=start+i*Math.PI/8;pts.push(fxVec(cx+rx*Math.cos(a),cy+ry*Math.sin(a)));}
  }
  // Reorder safely by angle: convex hull would erase rounded corners if used.
  return pts.sort((a,b)=>Math.atan2(a.y,a.x)-Math.atan2(b.y,b.x));
}
function fxGiftContours(w,h){
  const x=v=>(v/34-.5)*w,y=v=>(v/34-.5)*h;
  const packageBody=[fxVec(x(1),y(7)),fxVec(x(17),y(1)),fxVec(x(33),y(7)),
    fxVec(x(33),y(34)),fxVec(x(1),y(34))];
  const parts=[packageBody];
  const stroke=1.2*w/34;
  // The actual bow consists of two cubic SVG loops with a 2.4-unit stroke.
  for(const bezier of [ [[17,5],[2,4],[9,-3],[17,5]],[[17,5],[31,4],[26,-3],[17,5]] ]){
    const points=[];
    for(let i=0;i<=8;i++){
      const t=i/8,u=1-t;
      points.push(fxVec(x(u*u*u*bezier[0][0]+3*u*u*t*bezier[1][0]+3*u*t*t*bezier[2][0]+t*t*t*bezier[3][0]),
        y(u*u*u*bezier[0][1]+3*u*u*t*bezier[1][1]+3*u*t*t*bezier[2][1]+t*t*t*bezier[3][1])));
    }
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.y-a.y)||1;
      const nx=(b.y-a.y)/len*stroke,ny=-(b.x-a.x)/len*stroke;
      parts.push([fxVec(a.x+nx,a.y+ny),fxVec(b.x+nx,b.y+ny),
        fxVec(b.x-nx,b.y-ny),fxVec(a.x-nx,a.y-ny)]);
    }
  }
  return parts;
}
function fxCircularContour(radius,segments=16){
  return Array.from({length:segments},(_,i)=>fxVec(Math.cos(i*2*Math.PI/segments)*radius,
    Math.sin(i*2*Math.PI/segments)*radius));
}
function fxEggContour(w,h){
  const pts=[];for(let i=0;i<32;i++){
    const a=2*Math.PI*i/32,sy=Math.sin(a),topTaper=.91+.09*sy;
    pts.push(fxVec(Math.cos(a)*w*.5*topTaper,sy*h*.5));
  }return pts;
}
function fxLatexContour(r,ratio=1){
  const map=(x,y)=>fxVec((x-75)/150*2.24*r*ratio,-r*1.79+y/194*3.17*r);
  const cubic=(p0,p1,p2,p3)=>{const a=[];for(let i=0;i<=8;i++){
    const t=i/8,u=1-t;a.push(map(u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],
      u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]));}return a;};
  return [
    cubic([75,171],[59,151],[13,116],[13,76]),
    cubic([13,76],[13,29],[40,9],[75,9]),
    cubic([75,9],[110,9],[137,29],[137,76]),
    cubic([137,76],[137,116],[91,151],[75,171])
  ].flat();
}
// Foil characters have holes and disconnected strokes: a single inflated
// rectangle or convex hull would bridge empty space. Decompose the ALPHA mask
// of the very sprite used for rendering into solid, zero-padding scanline runs.
// Each rectangular slice is contained in the visible foil pixel mask.
function fxFoilMaskParts(sprite,w,h){
  if(!sprite?.getContext)return [fxRoundedRect(w*.62,h*.82,3)];
  const c=sprite.getContext('2d',{willReadFrequently:true});
  if(!c)return [fxRoundedRect(w*.62,h*.82,3)];
  const sw=sprite.width,sh=sprite.height,pixels=c.getImageData(0,0,sw,sh).data,parts=[];
  const sy=5,sx=3,opacity=(x,y)=>pixels[(Math.floor(y)*sw+Math.floor(x))*4+3]>175;
  for(let y=sy;y<sh-sy;y+=sy){
    const ym=Math.min(sh-1,y+Math.floor(sy/2));let left=-1;
    for(let x=sx;x<=sw-sx;x+=sx){
      const opaque=x<sw-sx&&opacity(x,ym)&&opacity(x,Math.min(sh-1,ym+1));
      if(opaque&&left<0)left=x;
      if((!opaque||x>=sw-sx)&&left>=0){
        const right=x-sx;
        if(right-left>=sx){
          const x1=-w*.53+w*(left+1)/sw,x2=-w*.53+w*right/sw;
          const y1=-h*.576+h*(y+1)/sh,y2=-h*.576+h*(y+sy-1)/sh;
          parts.push([fxVec(x1,y1),fxVec(x2,y1),fxVec(x2,y2),fxVec(x1,y2)]);
        }
        left=-1;
      }
    }
  }
  return parts.length?parts:[fxRoundedRect(w*.5,h*.65,2)];
}
function fxBodyParts(body,engine){
  if(body._shapeParts)return body._shapeParts;
  if(body.kind==='gift')body._shapeParts=[fxCircularContour(body.w*.46,18)];
  else if(body.kind==='egg')body._shapeParts=[fxEggContour(body.w,body.h)];
  else if(body.kind==='balloon')body._shapeParts=[fxLatexContour(body.r,body.ratio||1),
    [fxVec(-body.r*.104,body.r*.96),fxVec(body.r*.104,body.r*.96),fxVec(0,body.r*1.27)]];
  else if(body.kind==='foil'){
    const p=body.letters[0],sprite=engine.birthdayLetterSprite(p.glyph,p.color);
    body._shapeParts=fxFoilMaskParts(sprite,body.w,body.h);
  }else if(body.kind==='pointer')body._shapeParts=[fxCircularContour(body.radius||4)];
  else body._shapeParts=[fxRoundedRect(body.w||2,body.h||2,.1)];
  return body._shapeParts;
}
function fxWorldParts(body,engine){
  const theta=body.theta||0;
  if(body._worldParts&&body._worldX===body.x&&body._worldY===body.y&&
     body._worldTheta===theta&&body._worldSnowVersion===(body._snowVersion||0))
    return body._worldParts;
  const c=Math.cos(theta),s=Math.sin(theta);
  const localParts=[...fxBodyParts(body,engine)];
  if(body.snowPatches?.length){
    // Snow collision contour has the SAME visible ellipse profile as paintBodySnow.
    for(const patch of body.snowPatches){
      if(patch.mass<=.08)continue;
      const rx=Math.min(9,1.5+Math.sqrt(patch.mass)*2.1),ry=Math.min(7,.7+patch.mass*.5);
      const cx=patch.x+patch.nx*ry*.4,cy=patch.y+patch.ny*ry*.4,points=[];
      for(let j=0;j<12;j++){const a=j*Math.PI/6;
        points.push(fxVec(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry));
      }
      localParts.push(points);
    }
  }
  const world=localParts.map(local=>local.map(p=>fxVec(body.x+p.x*c-p.y*s,body.y+p.x*s+p.y*c)));
  body._worldParts=world;body._worldX=body.x;body._worldY=body.y;
  body._worldTheta=theta;body._worldSnowVersion=body._snowVersion||0;
  body._worldBounds=null;
  return world;
}
function fxBodyBounds(body,engine){
  if(body._worldBounds&&body._worldParts&&body._worldX===body.x&&
    body._worldY===body.y&&body._worldTheta===(body.theta||0)&&
    body._worldSnowVersion===(body._snowVersion||0))return body._worldBounds;
  const parts=fxWorldParts(body,engine);
  return body._worldBounds=fxBounds(parts);
}
function fxBounds(parts){let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const poly of parts)for(const p of poly){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}
  return {minX,minY,maxX,maxY};
}
function fxAABBOverlap(a,b){const e=FX_PHYSICS.epsilon;return a.minX<=b.maxX+e&&a.maxX>=b.minX-e&&a.minY<=b.maxY+e&&a.maxY>=b.minY-e;}
function fxConvexContact(a,b){
  let depth=Infinity,nx=0,ny=0;
  for(const poly of [a,b])for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],ex=q.x-p.x,ey=q.y-p.y;
    const len=Math.hypot(ex,ey);if(len<1e-8)continue;
    const ax=-ey/len,ay=ex/len;
    let amin=Infinity,amax=-Infinity,bmin=Infinity,bmax=-Infinity;
    for(const v of a){const d=v.x*ax+v.y*ay;amin=Math.min(amin,d);amax=Math.max(amax,d);}
    for(const v of b){const d=v.x*ax+v.y*ay;bmin=Math.min(bmin,d);bmax=Math.max(bmax,d);}
    if(amax<bmin-FX_PHYSICS.epsilon||bmax<amin-FX_PHYSICS.epsilon)return null;
    const forward=Math.max(0,amax-bmin),backward=Math.max(0,bmax-amin);
    if(forward<depth){depth=forward;nx=ax;ny=ay;}
    if(backward<depth){depth=backward;nx=-ax;ny=-ay;}
  }
  if(!Number.isFinite(depth))return null;
  let amax=-Infinity,bmin=Infinity,ax=0,ay=0,bx=0,by=0,ac=0,bc=0;
  for(const v of a){const d=v.x*nx+v.y*ny;if(d>amax+1e-3){amax=d;ax=v.x;ay=v.y;ac=1;}else if(Math.abs(d-amax)<1e-3){ax+=v.x;ay+=v.y;ac++;}}
  for(const v of b){const d=v.x*nx+v.y*ny;if(d<bmin-1e-3){bmin=d;bx=v.x;by=v.y;bc=1;}else if(Math.abs(d-bmin)<1e-3){bx+=v.x;by+=v.y;bc++;}}
  return {nx,ny,depth,x:(ax/ac+bx/bc)*.5,y:(ay/ac+by/bc)*.5};
}
function fxContactOf(a,b,engine){
  const as=fxWorldParts(a,engine),bs=fxWorldParts(b,engine),ab=fxBodyBounds(a,engine),bb=fxBodyBounds(b,engine);
  if(!fxAABBOverlap(ab,bb))return null;
  let answer=null;
  for(const p of as){const pb=fxBounds([p]);if(!fxAABBOverlap(pb,bb))continue;
    for(const q of bs){if(!fxAABBOverlap(pb,fxBounds([q])))continue;
      const hit=fxConvexContact(p,q);if(hit&&(!answer||hit.depth>answer.depth))answer=hit;
    }
  }
  return answer;
}
function fxShelfShape(s,engine,x0=s.x,x1=s.x+s.w){
  // A curved, potentially concave skyline cannot be used as a single SAT polygon.
  // Divide it into convex trapezoids following the actual CSS corner/snowline.
  const lo=Math.max(s.x,Math.floor((x0-s.x)/5)*5+s.x-5),hi=Math.min(s.x+s.w,x1+5);
  const parts=[];
  for(let x=lo;x<hi-1e-8;x+=5){
    const x2=Math.min(hi,x+5),y1=fxShelfYAt(s,x),y2=fxShelfYAt(s,x2);
    const b1=fxShelfBottomYAt(s,x),b2=fxShelfBottomYAt(s,x2);
    if(y1===null||y2===null||b1===null||b2===null)continue;
    parts.push([fxVec(x,y1-fxSnowHeightAt(s,x)),fxVec(x2,y2-fxSnowHeightAt(s,x2)),
      fxVec(x2,b2),fxVec(x,b1)]);
  }
  return {kind:'shelf',x:0,y:0,theta:0,w:s.w,h:s.h,invMass:0,invI:0,_shapeParts:parts,vx:0,vy:0,omega:0,shelf:s,rest:true};
}
function fxCardInteriorWalls(s){
  const x=s.x,y=s.y,r=s.x+s.w,b=s.y+s.h,L=10000;
  const rect=(x0,y0,x1,y1)=>[fxVec(x0,y0),fxVec(x1,y0),fxVec(x1,y1),fxVec(x0,y1)];
  // Exterior half-planes ensure a very fast item cannot cross a thin wall and
  // accidentally resolve on the wrong side of it. Inner faces remain EXACTLY
  // at the visible card edges, with no safety margin toward the playable area.
  return [
    rect(x-L,y-L,x,b+L),rect(r,y-L,r+L,b+L),
    rect(x-L,y-L,r+L,y),rect(x-L,b,r+L,b+L)
  ].map((poly,i)=>({kind:'card-boundary',x:0,y:0,rest:true,
    vx:0,vy:0,omega:0,theta:0,invMass:0,invI:0,shelf:s,_shapeParts:[poly],edge:i}));
}
function fxFloorShape(engine,x0=0,x1=engine.w){
  const parts=[],lo=Math.max(0,Math.floor(x0/8)*8-8),hi=Math.min(engine.w,x1+8);
  for(let x=lo;x<hi-1e-8;x+=8){
    const x2=Math.min(engine.w,x+8),getY=x=>{
      const idx=fxClamp(Math.round(x/8),0,(engine.snowline?.length||1)-1);
      return engine.h-3-(engine.config.bottom_edge_effects?engine.snowline?.[idx]||0:0);
    };
    parts.push([fxVec(x,getY(x)),fxVec(x2,getY(x2)),fxVec(x2,engine.h+200),fxVec(x,engine.h+200)]);
  }
  return {kind:'floor',x:0,y:0,invMass:0,invI:0,theta:0,_shapeParts:parts,vx:0,vy:0,omega:0,rest:true};
}
function fxInitDynamic(body,engine){
  if(body._rigid)return body;
  body._rigid=true;body._physId=++FX_BODY_UID;body.theta=(body.angle||0)*Math.PI/180;body.omega=Number(body.omega||body.spin||0);
  if(body.kind==='balloon'){
    body.mass=1.1*(body.r/24)**2;body.w=body.r*2.24;body.h=body.r*3.17;
    body.addedMass=body.mass*.9;body.inertia=body.mass*(body.w**2+body.h**2)/14;
    body.vy=-(body.vy||0);body.rest=false;body.snowPatches=body.snowPatches||[];
  }else if(body.kind==='foil'){
    const size=fxClamp(Math.min(72,engine.w*.18),25,72);
    body.w=size*1.06;body.h=size*1.18;
    const p=body.letters[0];body.mass=1.4*(size/50)**2;body.addedMass=body.mass*1.3;
    body.inertia=body.mass*(body.w**2+body.h**2)/13;
    body.vx=p.vx||0;body.vy=-(p.vy||0);body.rest=false;body.snowPatches=body.snowPatches||[];
  }else{
    body.mass=body.kind==='egg'?.85*(body.w/24)**2:5.7*(body.w/50)**2;
    body.inertia=body.mass*(body.w*body.w+body.h*body.h)/(body.kind==='egg'?16:12);
    body.addedMass=0;
  }
  body.invMass=1/(body.mass+body.addedMass);body.invI=1/Math.max(1,body.inertia);
  body.sleepTime=0;body.lastSupport=null;body.snowPatches=body.snowPatches||[];
  return body;
}
function fxProjectedArea(body,velocityX,velocityY,engine){
  const magnitude=Math.hypot(velocityX,velocityY);if(magnitude<1e-7)return body.w||15;
  const nx=-velocityY/magnitude,ny=velocityX/magnitude;
  const parts=fxBodyParts(body,engine),c=Math.cos(body.theta||0),s=Math.sin(body.theta||0);
  let lo=Infinity,hi=-Infinity;
  for(const part of parts)for(const v of part){const p=(v.x*c-v.y*s)*nx+(v.x*s+v.y*c)*ny;lo=Math.min(lo,p);hi=Math.max(hi,p);}
  return Math.max(.2,hi-lo);
}
function fxImpulse(a,b,hit,wet=0){
  let am=a.rest?0:a.invMass,bm=b.rest?0:b.invMass;
  if(a.kind==='shelf'||a.kind==='floor')am=0;
  if(b.kind==='shelf'||b.kind==='floor')bm=0;
  if(am+bm<1e-10)return 0;
  const nx=hit.nx,ny=hit.ny,ar=fxVec(hit.x-a.x,hit.y-a.y),br=fxVec(hit.x-b.x,hit.y-b.y);
  const va=fxVec(a.vx-(a.omega||0)*ar.y,a.vy+(a.omega||0)*ar.x);
  const pointerFactor=b.kind==='pointer'?(a.kind==='gift'?.11:a.kind==='egg'?.47:.36):1;
  const vb=fxVec(b.vx*pointerFactor-(b.omega||0)*br.y,b.vy*pointerFactor+(b.omega||0)*br.x);
  const rv=fxVec(vb.x-va.x,vb.y-va.y),normalSpeed=rv.x*nx+rv.y*ny;
  const ai=am?a.invI:0,bi=bm?b.invI:0;
  const crossA=ar.x*ny-ar.y*nx,crossB=br.x*ny-br.y*nx;
  const denom=am+bm+crossA*crossA*ai+crossB*crossB*bi;
  if(denom<=0)return 0;
  const e=normalSpeed< -55?Math.min(a.restitution??.10,b.restitution??.10):0;
  const impulse=Math.max(0,-(1+e)*normalSpeed/denom);
  const jx=impulse*nx,jy=impulse*ny;
  if(am){a.vx-=jx*am;a.vy-=jy*am;a.omega-=fxCross(ar,fxVec(jx,jy))*ai;}
  if(bm){b.vx+=jx*bm;b.vy+=jy*bm;b.omega+=fxCross(br,fxVec(jx,jy))*bi;}
  // Coulomb friction at the same actual contact point: stick before sliding.
  const tx=-ny,ty=nx,vt=rv.x*tx+rv.y*ty,ctA=ar.x*ty-ar.y*tx,ctB=br.x*ty-br.y*tx;
  const denomT=am+bm+ctA*ctA*ai+ctB*ctB*bi;
  if(denomT>0){const wanted=-vt/denomT;
    const muA=a.kind==='egg'?.38:.66,muB=b.kind==='egg'?.38:.66;
    const staticMu=Math.sqrt(muA*muB)*(1-wet*.65),kineticMu=staticMu*.66;
    const friction=Math.abs(wanted)<=impulse*staticMu?wanted:-Math.sign(vt)*impulse*kineticMu;
    const f=fxVec(friction*tx,friction*ty);
    if(am){a.vx-=f.x*am;a.vy-=f.y*am;a.omega-=fxCross(ar,f)*ai;}
    if(bm){b.vx+=f.x*bm;b.vy+=f.y*bm;b.omega+=fxCross(br,f)*bi;}
  }
  return impulse;
}
function fxCorrectPenetration(a,b,hit){
  const am=a.rest?0:a.invMass,bm=b.rest?0:b.invMass,denom=am+bm;
  if(denom<1e-9)return;
  const depth=Math.max(0,hit.depth);if(depth<=FX_PHYSICS.epsilon)return;
  const move=(depth+FX_PHYSICS.epsilon)/denom;
  if(am){a.x-=hit.nx*move*am;a.y-=hit.ny*move*am;}
  if(bm){b.x+=hit.nx*move*bm;b.y+=hit.ny*move*bm;}
}
function fxSegmentPolygon(x0,y0,x1,y1,poly){
  // Swept particle ray against the contour. No post-frame endpoint tunneling.
  let best=null;
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    const r=fxVec(x1-x0,y1-y0),s=fxVec(b.x-a.x,b.y-a.y),den=fxCross(r,s);
    if(Math.abs(den)<1e-8)continue;
    const q=fxVec(a.x-x0,a.y-y0),t=fxCross(q,s)/den,u=fxCross(q,r)/den;
    if(t<0||t>1||u<0||u>1||best&&t>=best.t)continue;
    const l=Math.hypot(s.x,s.y)||1;
    // Upward face normal depends on travel direction; reject back faces.
    let nx=s.y/l,ny=-s.x/l;
    if(nx*r.x+ny*r.y>0){nx=-nx;ny=-ny;}
    best={t,x:x0+r.x*t,y:y0+r.y*t,nx,ny};
  }
  return best;
}

function fxPointInBody(x,y,body,engine){
  for(const poly of fxWorldParts(body,engine)){
    let inside=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const p=poly[i],q=poly[j];
      if((p.y>y)!==(q.y>y)&&x<(q.x-p.x)*(y-p.y)/(q.y-p.y)+p.x)inside=!inside;
    }
    if(inside)return true;
  }
  return false;
}
class WeatherFXEngine {
  constructor(){
    this.config=fxNormalize();this.hass=null;this.birthdayOwnerId=null;this.language=fxLocale(this.config,null);
    this.settingsOwnerId=null;this.settingsClientId=fxSettingsClientId();
    this.settingsKnown=null;this.settingsLegacySeed=null;this.settingsPending=new Set();
    this.settingsConn=null;this.settingsUnsub=null;this.settingsStatus="unavailable";
    this.settingsError="";this.settingsGeneration=0;this.settingsLoading=false;
    this.settingsWriting=false;this.settingsWriteTimer=0;this.settingsLastFetch=0;
    this.settingsRetryAt=0;this.settingsSubscriptionPending=false;this.settingsClock=0;
    this.birthdayStoreStatus="unavailable";this.birthdayStoreError="";this.birthdayStoreRevision=0;
    this.birthdayConn=null;this.birthdayUnsub=null;this.birthdayLoading=false;
    this.birthdayRetryAt=0;this.birthdayGeneration=0;this.birthdayEditing=false;
    this.birthdayLastFetch=0;this.birthdaySubscriptionPending=false;
    this.birthdayPendingRemote=null;this.legacyResourceCleanupConn=null;
    this.weatherId="";this.weatherState="";this.weatherName="";this.effectState="off";this.effect="off";
    this.windKmh=0;this.gustKmh=0;this.windPower=0;this.windActive=false;this.storm=false;this.windDir=1;
    this.rainSensorId="";this.rainRate=null;this.rainProfile="moderate";this.lastMerge=0;
    this.particles=[];this.rainParticles=[];this.drops=[];this.mist=[];this.windLines=[];this.fogHoles=[];this.clouds=[];this.frostSeeds=[];this.sweatDrops=[];this.dustParticles=[];
    this.snowline=null;this.edgeSnowFalls=[];this.scrollOffsets=new WeakMap();this.shelves=new Map();this.shelfIndex=new Map();this.snowAvalancheTimer=0;this.cardAnimations=new Map();this.letterBursts=[];this.enabledPhenomena=new Set();this.shards=[];this.nextOrnament=0;this.nextEgg=0;this.nextFrost=0;this.nextSweat=0;
    this.cards=[];this.labels=[];this.lastScan=0;this.lastGeometry=0;this.domDirty=true;
    this.registryEntities=[];this.registryConnection=null;this.registryRequested=false;this.registryLast=0;
    this.detail=this.config.quality==="low"?.48:this.config.quality==="high"?1:.72;
    this.frameCost=0;this.frameCounter=0;this.mixFlakes=[];this.hailStones=[];
    this.serverClock=null;this.serverClockAt=0;this.clockConn=null;this.clockUnsub=null;
    this.clockPending=false;this.clockFailedAt=-Infinity;this.clockGeneration=0;
    this.holidayMode="off";this.holidayValentine=false;this.fireworks=[];this.fireSparks=[];this.fireBursts=[];this.hearts=[];this.nextFirework=0;
    this.birthdayActive=false;this.birthdayNames=[];this.birthdayKey="";this.birthdayAge=0;
    this.nameBalloonGroups=[];this.letterBalloonSprites=new Map();
    this.balloons=[];this.balloonFragments=[];this.balloonSprites=[];this.nextBalloon=0;this.nextConfetti=0;this.nextBirthdayGift=0;
    this.santa=null;this.bunny=null;this.snowChunks=[];this.gifts=[];this.eggs=[];this.giftSerial=0;this.heartSprites=[];
    this.pressureWaves=[];this.looseStrings=[];this.splashes=[];this.viewKey=location.pathname+location.search+location.hash;
    this.quake=null;this.quakeCards=new Map();this.quakeTextStates=new Map();this.quakeGlyphs=[];
    this.quakeLastSensor="";this.quakeLastSample=null;this.quakeLastTriggeredAt=-Infinity;

    this.eggAtlas=new Image();this.eggAtlas.src=FX_EGGS_URL;
    this.eggAtlasReady=false;this.eggAtlas.onload=()=>{this.eggAtlasReady=true;};
    // Art assets are local, bundled with the same HACS/Marketplace release.
    // Native Image decoding happens once; 2D canvas draws cached bitmaps per frame.

    this.giftLayer=document.createElement("div");this.giftLayer.id="weather-fx-gifts";
    Object.assign(this.giftLayer.style,{position:"fixed",inset:"0",zIndex:"2147481001",pointerEvents:"none",overflow:"hidden"});
    this.pointer={x:-2000,y:-2000,physX:-2000,physY:-2000,vx:0,vy:0,
      radius:9,active:false,touchDown:false,lastTime:0};
    this.pointerSnow=[];this.pointerPhysics=null;this.frostTouchTap=null;
    this.t=0;this.last=0;this.acc=0;this.raf=0;this.lastHoleTime=0;this.fogLastPosition=null;this.nextLetters=0;
    this.gustVelocity=0;this.gustMix=.5;this.floorWetness=0;this.lastSnowMelt=0;this.heartLane=0;this.heatLevel=0;
    this.canvas=document.createElement("canvas");this.canvas.id="weather-fx-global-canvas";this.canvas.setAttribute("aria-hidden","true");
    Object.assign(this.canvas.style,{position:"fixed",left:"0",top:"0",width:"0px",height:"0px",pointerEvents:"none",zIndex:"2147481000",display:"none",contain:"strict"});
    this.ctx=this.canvas.getContext("2d",{alpha:true,desynchronized:true});
    this.media=window.matchMedia("(prefers-reduced-motion: reduce)");
    this.onMove=e=>{
      if(e.pointerType==='touch'&&!this.pointer.touchDown)return;
      this.notePointer(e.clientX,e.clientY,e.pointerType,e.timeStamp);
      if(e.pointerType!=="touch")this.meltSnowAt(e.clientX,e.clientY,29);
      else this.meltSnowAt(e.clientX,e.clientY,42);
    };
    this.onPointerDown=e=>{
      const controls=e.composedPath?.().some(n=>n?.tagName==="WEATHER-FX-GLOBAL-CONTROL")||false;
      if(!controls){
        this.notePointer(e.clientX,e.clientY,e.pointerType,e.timeStamp);
        if(e.pointerType==='touch'){
          this.pointer.touchDown=true;
          // A finger must TAP a crystal. A swipe across the dashboard is not
          // a click and must not break crystals or interfere with scrolling.
          const hit=this.frostCrystalAt(e.clientX,e.clientY,true);
          this.frostTouchTap=hit?{x:e.clientX,y:e.clientY,at:performance.now(),pointerId:e.pointerId}:null;
        }else this.frostTouchTap=null;
      }
      if(!controls&&this.popInteractiveAt(e.clientX,e.clientY,e.pointerType)){
        this.frostTouchTap=null;
        this.balloonPop={x:e.clientX,y:e.clientY,at:performance.now()};
        e.preventDefault();e.stopImmediatePropagation();return;
      }
      this.meltSnowAt(e.clientX,e.clientY,e.pointerType==="touch"?42:29);
    };
    this.onBalloonClick=e=>{
      const p=this.balloonPop;if(!p)return;
      if(performance.now()-p.at<700&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<35){
        e.preventDefault();e.stopImmediatePropagation();this.balloonPop=null;
      }
    };
    this.onTouchMove=e=>{if(e.touches.length&&this.pointer.touchDown){const touch=e.touches[0];
      this.notePointer(touch.clientX,touch.clientY,'touch',e.timeStamp);
      if(this.frostTouchTap&&Math.hypot(touch.clientX-this.frostTouchTap.x,
        touch.clientY-this.frostTouchTap.y)>14)this.frostTouchTap=null;
    }
      for(const t of e.touches)this.meltSnowAt(t.clientX,t.clientY,46);
    };
    this.onPointerUp=e=>{
      if(e.pointerType!=='touch')return;
      const tap=this.frostTouchTap;
      this.frostTouchTap=null;
      if(e.type==='pointerup'&&tap&&e.pointerId===tap.pointerId&&
         performance.now()-tap.at<650&&
         Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=14&&
         this.shatterFrostAt(e.clientX,e.clientY,true)){
        // Stop the synthesized click activating the Home Assistant control
        // that happens to lie under this pointer-transparent canvas.
        this.balloonPop={x:e.clientX,y:e.clientY,at:performance.now()};
        if(e.cancelable)e.preventDefault();
        e.stopImmediatePropagation();
      }
      this.clearPointerInteraction();
    };
    this.onLeave=e=>{if(!e.relatedTarget)this.clearPointerInteraction();};
    this.onBlur=()=>this.clearPointerInteraction();
    this.onVisibility=()=>{
      if(document.hidden)this.clearPointerInteraction();
      else{this.ensureBirthdaySync(true);this.ensureSettingsSync(true);} // Reconcile on resume.
      this.ensureLoop();
    };
    // Mobile browsers often suspend page timers and WebSocket notifications.
    // Refresh on activation without exposing a manual sync button.
    this.onBirthdayResume=()=>{
      if(!document.hidden){this.ensureBirthdaySync(true);this.ensureSettingsSync(true);}
    };
    // Mobile browser chrome produces a burst of resize notifications during
    // scrolling. Coalesce them into at most one canvas update per frame.
    this.resizeRaf=0;
    this.onResize=()=>{this.clearPointerInteraction();
      if(!this.resizeRaf)this.resizeRaf=requestAnimationFrame(()=>{this.resizeRaf=0;this.resize();});
    };
    this.onNav=()=>{this.checkViewChange();this.domDirty=true;this.sync();};
    this.onMedia=()=>this.ensureLoop();
    this.onScroll=event=>{
      this.scrollPending=true;this.lastScrollAt=performance.now();
      // Home Assistant scrolls nested panels, not necessarily window.scrollY.
      // Ignore the settings dialog: changing its scroll must not shake weather.
      if(!this.config.enabled||!this.config.snow_scroll||!this.config.bottom_edge_effects||this.control?.isOpen)return;
      const target=event.target===document||event.target===window?
        (document.scrollingElement||document.documentElement):event.target;
      if(!(target instanceof Element))return;
      const current=Number(target.scrollTop)||0;
      const before=this.scrollOffsets.get(target);
      this.scrollOffsets.set(target,current);
      const delta=before===undefined?current:current-before;
      if(Math.abs(delta)<.5)return;
      this.detachGroundSnowForScroll(delta);
    };
    this.onStorage=e=>{
      if(this.settingsOwnerId&&e.key===FX_SETTINGS_CACHE_PREFIX+this.settingsOwnerId){
        const cache=fxSettingsReadCache(this.settingsOwnerId);
        if(cache){
          this.settingsPending=new Set([...this.settingsPending,...cache.pending]);
          this.integrateServerSettings(cache.envelope);
        }
      }
      if(this.birthdayOwnerId&&e.key===FX_BIRTHDAY_PREFIX+this.birthdayOwnerId&&
        this.birthdayStoreStatus!=="connected"&&!this.birthdayLoading)
        this.applyConfig({...this.config,birthdays:fxReadBirthdays(this.birthdayOwnerId)},false);
    };
    this.onKeyboard=e=>{
      if(e.altKey&&e.shiftKey&&e.code==="KeyX"&&!e.metaKey&&!e.ctrlKey){
        e.preventDefault();this.update("enabled",false);return;
      }
      if(e.altKey&&e.shiftKey&&e.code==="KeyW"&&!e.metaKey&&!e.ctrlKey){
        if(e.target instanceof HTMLElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
        e.preventDefault();this.control?.toggle();
      }
    };
    for(const [target,ev,fn,opts] of [[window,"pointermove",this.onMove,{passive:true}],[window,"pointerdown",this.onPointerDown,true],[window,"click",this.onBalloonClick,true],[window,"touchmove",this.onTouchMove,{passive:true,capture:true}],
      [window,"pointerup",this.onPointerUp,{capture:true,passive:false}], [window,"pointercancel",this.onPointerUp,{passive:true}],
      [window,"pointerout",this.onLeave,{passive:true}],[window,"blur",this.onBlur],
      [window,"resize",this.onResize,{passive:true}],[window,"scroll",this.onScroll,{passive:true,capture:true}],
      [document,"visibilitychange",this.onVisibility],[window,"focus",this.onBirthdayResume],
      [window,"pageshow",this.onBirthdayResume],[window,"online",this.onBirthdayResume],[window,"popstate",this.onNav],
      [window,"location-changed",this.onNav],[window,"storage",this.onStorage],[document,"keydown",this.onKeyboard]])target.addEventListener(ev,fn,opts);
    this.media.addEventListener?.("change",this.onMedia);
    // Mobile browser bars and split-screen layouts can change the visible
    // viewport without firing a standard window.resize event.
    this.visualViewport=window.visualViewport||null;
    this.visualViewport?.addEventListener("resize",this.onResize,{passive:true});
    window.addEventListener("orientationchange",this.onResize,{passive:true});
    // Shadow roots remain independently owned by HA cards; no DOM mutation of their content.
    this.precipSprite=this.makeParticleSprite("water");this.snowSprite=this.makeParticleSprite("snow");
    document.body.appendChild(this.canvas);document.body.appendChild(this.giftLayer);this.resize();
    this.control=document.createElement("weather-fx-global-control");this.control.engine=this;document.body.appendChild(this.control);
    this.syncTimer=setInterval(()=>this.sync(),1500);this.sync();
  }
  destroy(){
    this.clearPointerInteraction();this.detachBirthdaySync();this.detachSettingsSync();
    clearInterval(this.syncTimer);if(this.raf)cancelAnimationFrame(this.raf);
    if(this.resizeRaf)cancelAnimationFrame(this.resizeRaf);this.resizeRaf=0;
    this.stopDomEffects();this.resetQuake();this.detachServerClock();this.clearGifts();this.clearEggs();
    for(const [target,ev,fn,capture] of [[window,"pointermove",this.onMove],[window,"pointerdown",this.onPointerDown,true],[window,"click",this.onBalloonClick,true],[window,"touchmove",this.onTouchMove,true],
      [window,"pointerup",this.onPointerUp,true],[window,"pointercancel",this.onPointerUp],
      [window,"pointerout",this.onLeave],[window,"blur",this.onBlur],
      [window,"resize",this.onResize],[window,"scroll",this.onScroll,true],
      [document,"visibilitychange",this.onVisibility],[window,"focus",this.onBirthdayResume],
      [window,"pageshow",this.onBirthdayResume],[window,"online",this.onBirthdayResume],[window,"popstate",this.onNav],
      [window,"location-changed",this.onNav],[window,"storage",this.onStorage],[document,"keydown",this.onKeyboard]])target.removeEventListener(ev,fn,capture);
    this.media.removeEventListener?.("change",this.onMedia);
    this.visualViewport?.removeEventListener("resize",this.onResize);
    window.removeEventListener("orientationchange",this.onResize);
    this.canvas.remove();this.giftLayer.remove();this.control?.remove();
  }
  detachSettingsSync(){
    this.settingsGeneration++;
    try{this.settingsUnsub?.();}catch{}
    this.settingsUnsub=null;this.settingsConn=null;this.settingsLoading=false;
    this.settingsWriting=false;this.settingsSubscriptionPending=false;this.settingsLastFetch=0;
    clearTimeout(this.settingsWriteTimer);this.settingsWriteTimer=0;
  }
  activateSettingsOwner(owner){
    this.detachSettingsSync();this.settingsOwnerId=owner;this.settingsRetryAt=0;
    this.settingsStatus=owner?"loading":"unavailable";this.settingsError="";
    this.settingsKnown=null;this.settingsLegacySeed=null;this.settingsPending.clear();
    const cached=fxSettingsReadCache(owner);
    if(cached){
      this.settingsKnown=cached.envelope;this.settingsPending=cached.pending;
      this.settingsClock=Math.max(0,...Object.values(cached.envelope.stamps).map(v=>v[0]));
    }else{
      const legacy=fxSettingsLegacy(owner);
      if(legacy){this.settingsLegacySeed=fxSettingsLegacySeed(legacy,this.settingsClientId);this.settingsClock=1;}
      else this.settingsClock=0;
    }
    const data=this.settingsKnown||this.settingsLegacySeed||fxSettingsEmpty();
    this.applyConfig({...data.settings,birthdays:fxReadBirthdays(owner)},false);
    this.control?.refreshSettingsStatus();
  }
  cacheSettings(){
    fxSettingsWriteCache(this.settingsOwnerId,this.settingsKnown,this.settingsPending);
  }
  noteSettingsChange(old,updated){
    const owner=this.settingsOwnerId;if(!owner)return;
    const a=fxSettingsValues(old),b=fxSettingsValues(updated);
    if(!this.settingsKnown)this.settingsKnown=this.settingsLegacySeed||fxSettingsEmpty();
    let changed=false;
    for(const key of FX_SETTING_KEYS){
      if(JSON.stringify(a[key])===JSON.stringify(b[key]))continue;
      const currentStamp=this.settingsKnown.stamps[key];
      this.settingsClock=Math.max(this.settingsClock,currentStamp?.[0]||0)+1;
      this.settingsKnown.settings[key]=b[key];
      this.settingsKnown.stamps[key]=[this.settingsClock,this.settingsClientId];
      this.settingsPending.add(key);changed=true;
    }
    if(changed){
      this.cacheSettings();this.settingsStatus="syncing";
      this.control?.refreshSettingsStatus();this.scheduleSettingsWrite();
    }
  }
  async settingsRead(conn){
    const response=await conn.sendMessagePromise({type:"frontend/get_user_data",key:FX_SETTINGS_USER_KEY});
    return fxSettingsEnvelope(response?.value);
  }
  async settingsWrite(conn,payload){
    await conn.sendMessagePromise({type:"frontend/set_user_data",key:FX_SETTINGS_USER_KEY,value:payload});
  }
  integrateServerSettings(remote){
    if(remote)this.settingsLastFetch=performance.now();
    const before=this.settingsKnown;
    this.settingsKnown=fxSettingsMerge(before,remote)||fxSettingsEmpty();
    this.settingsClock=Math.max(this.settingsClock,...Object.values(this.settingsKnown.stamps).map(v=>v[0]));
    if(remote){
      for(const key of [...this.settingsPending]){
        const newer=fxSettingsStampCompare(remote.stamps[key],this.settingsKnown.stamps[key])>=0;
        if(newer&&JSON.stringify(remote.settings[key])===JSON.stringify(this.settingsKnown.settings[key]))
          this.settingsPending.delete(key);
      }
    }
    // Remote updates may arrive while another local input is being edited.
    // Merge only by individual setting; never overwrite pending newer edits.
    const chosen={...this.settingsKnown.settings,birthdays:this.config.birthdays};
    if(JSON.stringify(fxSettingsValues(chosen))!==JSON.stringify(fxSettingsValues(this.config)))
      this.applyConfig(chosen,false);
    this.cacheSettings();
    const needsRepair=!fxSettingsSame(this.settingsKnown,remote)&&fxSettingsHasEdits(this.settingsKnown);
    if(needsRepair)this.scheduleSettingsWrite();
    this.settingsStatus=needsRepair||this.settingsPending.size?"syncing":"connected";
    this.control?.refreshSettingsStatus();
  }
  scheduleSettingsWrite(){
    if(!this.settingsOwnerId||!this.settingsKnown||!fxSettingsHasEdits(this.settingsKnown))return;
    if(this.settingsWriteTimer)clearTimeout(this.settingsWriteTimer);
    this.settingsWriteTimer=setTimeout(()=>{this.settingsWriteTimer=0;this.flushSettings();},450);
  }
  async flushSettings(){
    if(this.settingsWriting||this.settingsLoading||!this.settingsOwnerId||
       !this.settingsKnown||!this.settingsConn)return;
    const conn=this.settingsConn,owner=this.settingsOwnerId,generation=this.settingsGeneration;
    this.settingsWriting=true;
    try{
      const remote=await this.settingsRead(conn);
      if(generation!==this.settingsGeneration||owner!==this.settingsOwnerId)return;
      const desired=fxSettingsMerge(remote,this.settingsKnown);
      if(!fxSettingsSame(desired,remote)&&fxSettingsHasEdits(desired)){
        await this.settingsWrite(conn,{...desired,
          revision:Math.max(remote?.revision||0,desired.revision)+1,updated_at:Date.now()});
      }
      const verified=await this.settingsRead(conn);
      if(generation!==this.settingsGeneration||owner!==this.settingsOwnerId)return;
      this.integrateServerSettings(verified);
      this.settingsLastFetch=performance.now();this.settingsRetryAt=0;this.settingsError="";
    }catch(error){
      if(generation!==this.settingsGeneration)return;
      this.settingsStatus="unavailable";this.settingsError=String(error?.message||"unknown");
      this.settingsRetryAt=performance.now()+12000;this.control?.refreshSettingsStatus();
    }finally{
      if(generation===this.settingsGeneration)this.settingsWriting=false;
      if(generation===this.settingsGeneration&&this.settingsOwnerId===owner&&
         this.settingsStatus==="syncing"&&!this.settingsWriteTimer){
        this.settingsWriteTimer=setTimeout(()=>{this.settingsWriteTimer=0;this.flushSettings();},750);
      }
    }
  }
  async ensureSettingsSync(force=false){
    const owner=this.settingsOwnerId,conn=this.hass?.connection;
    if(!owner||typeof conn?.sendMessagePromise!=="function"){
      if(this.settingsConn)this.detachSettingsSync();
      this.settingsStatus="unavailable";this.control?.refreshSettingsStatus();return;
    }
    if(this.settingsConn===conn){
      if(this.settingsLoading||this.settingsWriting)return;
      if(this.settingsStatus==="syncing"){
        if(!this.settingsWriteTimer&&performance.now()>=this.settingsRetryAt)this.scheduleSettingsWrite();
        return;
      }
      const interval=this.settingsUnsub?180000:30000;
      if(!force&&this.settingsStatus==="connected"&&
          performance.now()-this.settingsLastFetch<interval)return;
      if(!force&&performance.now()<this.settingsRetryAt)return;
    }else{
      this.detachSettingsSync();this.settingsConn=conn;
    }
    const generation=this.settingsGeneration;
    this.settingsLoading=true;
    this.settingsStatus="loading";
    this.control?.refreshSettingsStatus();
    try{
      const remote=await this.settingsRead(conn);
      if(generation!==this.settingsGeneration||owner!==this.settingsOwnerId)return;
      // A user may modify controls before the first server response arrives.
      // Such edits are intentional and should not be discarded solely because
      // their initial Lamport clock predates the remote device's clock.
      if(remote&&this.settingsKnown&&this.settingsPending.size){
        this.settingsClock=Math.max(this.settingsClock,...Object.values(remote.stamps).map(v=>v[0]));
        for(const key of this.settingsPending){
          if(fxSettingsStampCompare(this.settingsKnown.stamps[key],remote.stamps[key])<=0){
            this.settingsClock++;
            this.settingsKnown.stamps[key]=[this.settingsClock,this.settingsClientId];
          }
        }
      }
      if(!remote&&!this.settingsKnown&&this.settingsLegacySeed)
        this.settingsKnown=this.settingsLegacySeed;
      // Existing central settings are authoritative over untracked legacy
      // browser settings, while new-format cached field stamps can be merged.
      this.integrateServerSettings(remote);
      this.settingsLegacySeed=null;
      this.settingsLastFetch=performance.now();this.settingsRetryAt=0;this.settingsError="";
      if(!this.settingsUnsub&&!this.settingsSubscriptionPending&&
         typeof conn.subscribeMessage==="function"){
        this.settingsSubscriptionPending=true;
        Promise.resolve(conn.subscribeMessage(data=>{
          if(generation!==this.settingsGeneration||owner!==this.settingsOwnerId)return;
          try{
            const update=fxSettingsEnvelope(data?.value);
            this.integrateServerSettings(update);
            this.settingsLastFetch=performance.now();
          }catch(error){
            this.settingsStatus="unavailable";this.settingsError=String(error?.message||"");
            this.control?.refreshSettingsStatus();
          }
        },{type:"frontend/subscribe_user_data",key:FX_SETTINGS_USER_KEY})).then(unsub=>{
          if(generation!==this.settingsGeneration){try{unsub?.();}catch{}return;}
          this.settingsUnsub=typeof unsub==="function"?unsub:null;
        }).catch(()=>{/* Polling and focus recovery remain available. */})
          .finally(()=>{if(generation===this.settingsGeneration)this.settingsSubscriptionPending=false;});
      }
    }catch(error){
      if(generation!==this.settingsGeneration)return;
      this.settingsStatus="unavailable";this.settingsError=String(error?.message||"unknown");
      this.settingsRetryAt=performance.now()+12000;this.control?.refreshSettingsStatus();
    }finally{
      if(generation===this.settingsGeneration){
        this.settingsLoading=false;
        if(this.settingsStatus==="syncing")this.scheduleSettingsWrite();
      }
    }
  }
  resetSettings(){
    // Birthday data belongs to a separate account-scoped store; retain it.
    const birthdays=this.config.birthdays;
    this.applyConfig({...FX_DEFAULTS,birthdays,test_mode:false,test_effects:[],test_holidays:[],birthday_test:false});
    this.resetSceneForNavigation();
    // Birthday entries are private account data and are intentionally retained,
    // but no celebration may survive unless today's HA server date matches.
    this.selectBirthday();
    this.domDirty=true;this.lastScan=0;
    this.sync();this.control?.refreshConfig();
  }
  applyConfig(value,persist=true){
    const old=this.config;this.config=fxNormalize(value);
    if(persist){
      this.noteSettingsChange(old,this.config);
      // Birthday records have their own authenticated user store and must
      // never be overwritten by a general-settings change or reset.
    }
    const testSceneChanged=old.test_mode!==this.config.test_mode||
      (this.config.test_mode&&(
        JSON.stringify(old.test_effects)!==JSON.stringify(this.config.test_effects)||
        JSON.stringify(old.test_holidays)!==JSON.stringify(this.config.test_holidays)||
        old.birthday_test!==this.config.birthday_test));
    if(testSceneChanged){
      // A test weather transition (snow -> clear/rain) is not a new scene.
      // Keep deposited snow so the user can test warming and natural melting.
      // Entering/leaving test mode still isolates simulated from live snow.
      const preserveSnow=old.test_mode&&this.config.test_mode;
      this.stopDomEffects();this.resetPhysics();this.gustVelocity=0;this.gustVelocityY=0;
      if(!preserveSnow)this.snowChunks=[];
      this.pointerSnow=[];this.splashes=[];this.pressureWaves=[];this.shards=[];
      if(!preserveSnow){
        if(this.snowline)this.snowline.fill(0);
        this.edgeSnowFalls=[];
        for(const shelf of this.shelves.values()){
          shelf.depth=0;shelf.snowBins?.fill(0);shelf.snowDirty=true;
        }
      }
      this.fireworks=[];this.fireSparks=[];this.fireBursts=[];this.hearts=[];
      this.clearGifts();this.clearEggs();this.balloons=[];this.balloonFragments=[];this.nameBalloonGroups=[];
      this.holidayMode="";this.birthdayKey="";this.domDirty=true;
    }
    if(old.quality!==this.config.quality)this.resize();
    // Switching off scroll-snow must return any detached snow to the lower edge.
    if(old.snow_scroll&&!this.config.snow_scroll)this.finishEdgeSnowFalls();
    if(old.bottom_edge_effects&&!this.config.bottom_edge_effects)this.finishEdgeSnowFalls();
    // Reducing a limit is effective immediately, including when set to 0%.
    // Redistribution, old saved settings and viewport changes must never
    // leave a snow cap higher than its current user-selected maximum.
    if(old.snow_max_card_pct!==this.config.snow_max_card_pct||
       old.snow_max_ground_pct!==this.config.snow_max_ground_pct)
      this.enforceSnowHeightCaps();
    if(old.snow_edges!==this.config.snow_edges){this.domDirty=true;this.lastScan=0;}
    if(old.quality!==this.config.quality)this.detail=this.config.quality==="low"?.48:this.config.quality==="high"?1:.72;
    if(old.storm_letters&&!this.config.storm_letters)this.restoreLetters();
    if(this.letterBursts.length>this.config.storm_text_count){
      for(const burst of this.letterBursts.slice(this.config.storm_text_count))this.restoreStormText(burst);
      this.letterBursts.length=this.config.storm_text_count;
    }
    if(old.enabled&&!this.config.enabled){
      // A genuine emergency stop: clear every persistent visual/physical object.
      this.resetPhysics();this.snowline?.fill(0);this.snowChunks=[];this.edgeSnowFalls=[];
      for(const shelf of this.shelves.values()){shelf.depth=0;shelf.snowBins?.fill(0);shelf.snowDirty=true;}
      this.fireworks=[];this.fireSparks=[];this.fireBursts=[];this.hearts=[];this.clearGifts();this.clearEggs();
      this.balloons=[];this.balloonFragments=[];this.nameBalloonGroups=[];this.pressureWaves=[];this.looseStrings=[];this.nextFoilBalloon=0;this.nextBalloon=0;this.nextConfetti=0;this.nextBirthdayGift=0;
      this.santa=null;this.bunny=null;this.stopDomEffects();
      this.clearPointerInteraction(false);
    }
    if((old.quake_sensor!==this.config.quake_sensor)||(old.quake_attribute!==this.config.quake_attribute)){
      this.quakeLastSensor="";this.quakeLastSample=null;
    }
    if((old.quake_enabled&&!this.config.quake_enabled)||(old.enabled&&!this.config.enabled))this.resetQuake();
    if(!this.config.quake_leave_tilt&&old.quake_leave_tilt)this.restoreQuakeText();
    if(old.heat_demo!==this.config.heat_demo)this.domDirty=true;
    if(!this.config.holiday_gifts)this.clearGifts("christmas");
    if(!this.config.birthday_enabled)this.clearGifts("birthday");
    if(!this.config.holiday_eggs)this.clearEggs();
    for(const origin of ["christmas","birthday"]){
      const limit=origin==="birthday"?this.config.birthday_gift_count:this.config.holiday_gift_count;
      const subset=this.gifts.filter(g=>g.origin===origin);
      for(const gift of subset.slice(limit))this.removeDecoration(gift);
    }
    // Two gift settings remain independently configurable, but a mixed
    // birthday/Christmas test may never add both limits together.
    const combinedGiftLimit=Math.max(this.config.holiday_gift_count,this.config.birthday_gift_count);
    for(const gift of this.gifts.slice(combinedGiftLimit))this.removeDecoration(gift);
    for(const egg of this.eggs.slice(this.config.holiday_egg_count))this.removeDecoration(egg);
    // Classic latex balloons and individually simulated letter balloons SHARE
    // one cap. Changing the slider removes excess bodies immediately.
    while(this.balloons.length+this.nameBalloonGroups.length>this.config.birthday_balloon_count){
      if(this.balloons.length>this.nameBalloonGroups.length)this.balloons.pop();
      else this.nameBalloonGroups.pop();
    }
    if(old.decoration_auto_expire!==this.config.decoration_auto_expire||
       old.decoration_min_age!==this.config.decoration_min_age||old.decoration_max_age!==this.config.decoration_max_age){
      // A settings change gives all settled items fresh randomized deadlines;
      // disabling the option cancels existing countdowns immediately.
      for(const item of this.allDecorations()){
        item.expiresAt=this.config.decoration_auto_expire&&item.rest?
          this.t+this.random(this.config.decoration_min_age,this.config.decoration_max_age):Infinity;
      }
    }
    for(const entry of [...this.eggs,...this.gifts])if(entry.button)entry.button.setAttribute("aria-label",FX_TRANSLATIONS[this.language][this.eggs.includes(entry)?"eggRemove":"giftRemove"]);
    if(old.intensity!==this.config.intensity){this.cancelCardAnimations();this.domDirty=true;}
    this.sync();this.control?.refreshConfig();
  }
  notePointer(x,y,type='mouse',timestamp=performance.now()){
    if(!this.config.enabled||this.control?.isOpen||!Number.isFinite(x)||!Number.isFinite(y))return;
    const p=this.pointer;
    if(!p.active){p.physX=x;p.physY=y;p.vx=0;p.vy=0;}
    if(p.active&&this.config.cursor_fog&&this.enabledPhenomena.has("fog")&&this.config.fog_density>0){
      const distance=Math.hypot(x-p.x,y-p.y);
      if(distance>=.8){
        this.fogHoles.push({x0:p.x,y0:p.y,x1:x,y1:y,life:1});
        if(this.fogHoles.length>64)this.fogHoles.splice(0,this.fogHoles.length-64);
      }
    }
    // Clouds visibly dissolve on direct mouse/finger contact. The erasure
    // follows the pointer path without consuming card clicks or touches.
    if(this.enabledPhenomena.has("clouds")){
      const r=type==='touch'?42:32;
      if(p.active)this.dissolveCloudPath(p.x,p.y,x,y,r);
      else this.dissolveCloudAt(x,y,r);
    }
    // A snow cap must detach at the LAST pointer position even when no
    // decorations exist. Waiting for the rigid-body solver made cursor snow
    // immovable on ordinary dashboards without gifts/eggs/balloons.
    if(p.active&&this.pointerSnow.length){
      const dx=x-p.x,dy=y-p.y;
      if(Math.hypot(dx,dy)>2.5){
        const seconds=Math.max(.008,Math.min(.10,(timestamp-(p.lastTime||timestamp))/1000||.016));
        p.vx=fxClamp(dx/seconds,-2800,2800);
        p.vy=fxClamp(dy/seconds,-2800,2800);
        this.dropPointerSnow();
      }
    }
    p.x=x;p.y=y;p.radius=type==='touch'?12:9;p.active=true;
    p.lastTime=timestamp;
  }
  dissolveCloudPath(x0,y0,x1,y1,radius){
    const length=Math.hypot(x1-x0,y1-y0);
    // Interpolate rapid mouse/touch gestures so they do not punch isolated
    // circles into the cloud when browser pointer events are coalesced.
    const steps=Math.max(1,Math.min(24,Math.ceil(length/Math.max(10,radius*.48))));
    for(let i=1;i<=steps;i++){
      const t=i/steps;
      this.dissolveCloudAt(x0+(x1-x0)*t,y0+(y1-y0)*t,radius);
    }
  }
  dissolveCloudAt(x,y,radius=32){
    if(!this.config.enabled||this.control?.isOpen||
       !this.enabledPhenomena.has("clouds")||!this.clouds.length)return 0;
    let touched=0;
    for(const cloud of this.clouds){
      if(cloud.alpha<.06||cloud.w<1||cloud.h<1)continue;
      const u=(x-cloud.x)/cloud.w,v=(y-cloud.y)/cloud.h;
      // Cloud sprites already fade smoothly to transparent at their outer rim.
      if(u<-.035||u>1.035||v<-.07||v>1.07)continue;
      const source=this.cloudSprites?.[cloud.sprite];if(!source)continue;
      if(!cloud.erodedCanvas){
        const tile=document.createElement('canvas');tile.width=290;tile.height=115;
        tile.getContext('2d').drawImage(source,0,0,tile.width,tile.height);
        cloud.erodedCanvas=tile;
      }
      const tile=cloud.erodedCanvas,g=tile.getContext('2d');
      const rx=Math.max(8,radius/cloud.w*tile.width);
      const ry=Math.max(8,radius/cloud.h*tile.height);
      const cx=u*tile.width,cy=v*tile.height;
      g.save();g.globalCompositeOperation='destination-out';
      g.translate(cx,cy);g.scale(rx,ry);
      const fade=g.createRadialGradient(0,0,0,0,0,1);
      fade.addColorStop(0,'rgba(0,0,0,.99)');
      fade.addColorStop(.53,'rgba(0,0,0,.88)');
      fade.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore();
      cloud.dissolved=fxClamp((cloud.dissolved||0)+.0025,0,.55);
      touched++;
    }
    return touched;
  }
  clearPointerInteraction(drop=true){
    this.frostTouchTap=null;
    const p=this.pointer;
    if(drop)this.dropPointerSnow();else this.pointerSnow=[];
    p.active=false;p.touchDown=false;p.vx=0;p.vy=0;
    this.pointerPhysics=null;
  }
  // Snow caps are attached to the top of the virtual mouse/finger contact disk,
  // not to a rectangle hovering above it. Displacement releases actual particles.
  dropPointerSnow(){
    const p=this.pointer;
    for(const patch of this.pointerSnow){
      const offset=patch.offset||0,r=p.radius||4;
      const x=p.x+offset,y=p.y-Math.sqrt(Math.max(0,r*r-offset*offset));
      if(this.snowChunks.length>=280)break;
      this.snowChunks.push({x,y,vx:fxClamp(p.vx*.48,-600,600)+this.random(-9,9),
        vy:fxClamp(p.vy*.5,-450,450)+this.random(-12,10),r:fxClamp(1.3+patch.mass,1.4,6),
        mass:patch.mass,source:null});
    }
    this.pointerSnow=[];
  }
  paintPointerSnow(ctx){
    if(!this.pointer.active||!this.pointerSnow.length)return;
    const p=this.pointer;ctx.save();ctx.fillStyle='rgba(247,252,255,.97)';
    for(const patch of this.pointerSnow){
      const offset=patch.offset||0,ry=fxClamp(patch.mass*.56+.65,.7,3.8);
      const surface=p.y-Math.sqrt(Math.max(0,p.radius*p.radius-offset*offset));
      ctx.beginPath();ctx.ellipse(p.x+offset,surface-ry,Math.min(5,1.5+patch.mass),ry,0,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  pointerCollisionBody(x,y,vx,vy,radius){
    return {kind:'pointer',x,y,vx,vy,radius,rest:true,invMass:0,invI:0,
      omega:0,theta:0,_shapeParts:[fxCircularContour(radius,16)]};
  }
  // One shared kinematic body participates in the same SAT and impulse solver
  // as every gift/egg/balloon. This cannot intercept HA's underlying controls.
  beginPointerStep(h,number,count){
    const p=this.pointer;if(!p.active){this.pointerPhysics=null;return;}
    const dx=p.x-p.physX,dy=p.y-p.physY;
    const fraction=(number+1)/count;
    const x=p.physX+dx*fraction,y=p.physY+dy*fraction;
    p.vx=fxClamp(dx/Math.max(.001,h*count),-3500,3500);
    p.vy=fxClamp(dy/Math.max(.001,h*count),-3500,3500);
    this.pointerPhysics=this.pointerCollisionBody(x,y,p.vx,p.vy,p.radius);
  }
  checkViewChange(){
    const next=location.pathname+location.search+location.hash;
    if(next===this.viewKey)return;
    this.viewKey=next;this.resetSceneForNavigation();
  }
  resetSceneForNavigation(){
    // Never transport particles/snow/piles/rope/rocket timers between HA views.
    this.clearGifts();this.clearEggs();this.resetPhysics();
    this.snowline?.fill(0);this.snowChunks=[];this.shelves.clear();this.shelfIndex=new Map();
    this.cards=[];this.labels=[];this.lastScan=0;this.lastGeometry=0;this.domDirty=true;
    this.fireworks=[];this.fireSparks=[];this.fireBursts=[];this.hearts=[];this.nextFirework=0;
    this.balloons=[];this.nameBalloonGroups=[];this.balloonFragments=[];this.shards=[];this.nextOrnament=0;this.nextEgg=0;
    this.pressureWaves=[];this.looseStrings=[];this.splashes=[];this.nextFoilBalloon=0;
    this.nextBalloon=0;this.nextConfetti=0;this.nextBirthdayGift=0;this.birthdayAge=0;
    // Restore modified DOM text before clearing the burst registry.
    this.stopDomEffects();this.resetQuake();
    this.nextLetters=0;this.nextHeart=0;this.heartLane=0;
    this.lightningAge=0;this.lightningNext=0;this.snowFrameTick=0;this.frameCounter=0;
    this.frameCost=0;this.lastSnowMelt=0;this.gustMix=.5;this.gustVelocity=0;
    this.clearPointerInteraction(false);
    this.birthdayKey='';this.birthdayActive=false;this.birthdayNames=[];this.holidayMode='';
    this.selectHoliday();this.ensureLoop();
  }
  canConfigure(){return this.hass?.user?.is_admin===true;}
  canManageBirthdays(){return this.canConfigure()||!!fxBirthdayOwner(this.hass);}
  update(key,value){
    if(key==="birthdays")return; // Mutations use authenticated HA user-data API.
    if(!this.canConfigure()&&!(key==="enabled"&&value===false))return;
    this.applyConfig({...this.config,[key]:value});
  }
  detachBirthdaySync(){
    this.birthdayGeneration++;
    try{this.birthdayUnsub?.();}catch{}
    this.birthdayUnsub=null;this.birthdayConn=null;this.birthdayLoading=false;
    this.birthdayPendingRemote=null;
    this.birthdayLastFetch=0;this.birthdaySubscriptionPending=false;
  }
  applyServerBirthdays(result){
    const payload=fxBirthdayEnvelope(result);
    if(!payload)return;
    if(this.birthdayStoreStatus==="connected"&&payload.revision<this.birthdayStoreRevision)return;
    this.birthdayStoreRevision=payload.revision;
    this.config.birthdays=payload.birthdays;
    if(this.birthdayOwnerId)fxWriteBirthdays(this.birthdayOwnerId,payload.birthdays);
    this.birthdayStoreStatus="connected";this.birthdayStoreError="";
    this.selectBirthday();this.control?.refreshBirthdayList();this.control?.refreshBirthdayStatus();
  }
  async birthdayRead(conn){
    const response=await conn.sendMessagePromise({type:"frontend/get_user_data",key:FX_BIRTHDAY_USER_KEY});
    return fxBirthdayEnvelope(response?.value);
  }
  async birthdayWrite(conn,payload){
    await conn.sendMessagePromise({
      type:"frontend/set_user_data",key:FX_BIRTHDAY_USER_KEY,value:payload
    });
  }
  async birthdayLegacyMigration(conn,userId){
    // Prefer already synchronized old server data, but if the old Python
    // integration is inactive, migrate the browser's last known private copy.
    try{
      const existing=await conn.sendMessagePromise({type:FX_BIRTHDAY_LEGACY_API+"get"});
      if(existing?.initialized&&Array.isArray(existing.birthdays))
        return fxNormalizeBirthdays(existing.birthdays);
    }catch{ /* No legacy integration: ordinary HACS installation. */ }
    return fxReadBirthdays(userId);
  }
  async ensureBirthdaySync(force=false){
    const userId=this.birthdayOwnerId,conn=this.hass?.connection;
    if(!userId||typeof conn?.sendMessagePromise!=="function"){
      if(this.birthdayConn)this.detachBirthdaySync();
      this.birthdayStoreStatus="unavailable";this.control?.refreshBirthdayStatus();return;
    }
    if(this.birthdayConn===conn){
      if(this.birthdayLoading||this.birthdayEditing)return;
      // WebSocket push is immediate. If unavailable, poll periodically so
      // the second device never depends on a manually pressed button.
      const refreshInterval=this.birthdayUnsub?180000:30000;
      if(!force&&this.birthdayStoreStatus==="connected"&&
         performance.now()-this.birthdayLastFetch<refreshInterval)return;
      if(!force&&performance.now()<this.birthdayRetryAt)return;
    }else{
      this.detachBirthdaySync();this.birthdayConn=conn;
    }
    const generation=this.birthdayGeneration;
    if(this.birthdayStoreStatus!=="connected")this.birthdayStoreStatus="loading";
    this.birthdayLoading=true;
    this.control?.refreshBirthdayStatus();
    try{
      let result=await this.birthdayRead(conn);
      if(generation!==this.birthdayGeneration||userId!==this.birthdayOwnerId)return;
      if(!result){
        const local=await this.birthdayLegacyMigration(conn,userId);
        if(generation!==this.birthdayGeneration||userId!==this.birthdayOwnerId)return;
        // Re-read immediately before the first write. The central value is
        // authoritative once it exists; never merge a stale deleted birthday.
        result=await this.birthdayRead(conn);
        if(!result){
          const initial={version:FX_BIRTHDAY_SCHEMA,revision:1,birthdays:local};
          await this.birthdayWrite(conn,initial);
          result=await this.birthdayRead(conn);
          if(!result)throw new Error("Initial birthday data was not persisted");
          // If another device initialized during our write, use its confirmed
          // content rather than repeatedly overwriting it from localStorage.
        }
      }
      if(generation!==this.birthdayGeneration||userId!==this.birthdayOwnerId)return;
      // Migration edge case: a phone with an empty browser cache can connect
      // first and initialize an empty user store. The desktop's existing
      // birthdays must still be imported on its first connection. Only do
      // this for a pristine revision-1 store, and never after an actual edit
      // or after this browser has already completed its one-time import.
      const oldLocal=fxReadBirthdays(userId);
      if(!fxBirthdayWasImported(userId)&&oldLocal.length&&
         result.birthdays.length===0&&result.revision===1){
        await this.birthdayWrite(conn,{
          version:FX_BIRTHDAY_SCHEMA,revision:2,birthdays:oldLocal,
          updated_at:Date.now(),migration:"local-browser"
        });
        const imported=await this.birthdayRead(conn);
        if(imported)result=imported;
      }
      if(generation!==this.birthdayGeneration||userId!==this.birthdayOwnerId)return;
      if(!oldLocal.length||fxBirthdayHasAll(result.birthdays,oldLocal))
        fxBirthdayMarkImported(userId);
      this.applyServerBirthdays(result);
      this.birthdayLastFetch=performance.now();this.birthdayRetryAt=0;
      if(!this.birthdayUnsub&&!this.birthdaySubscriptionPending&&
         typeof conn.subscribeMessage==="function"){
        this.birthdaySubscriptionPending=true;
        Promise.resolve(conn.subscribeMessage(data=>{
          if(generation!==this.birthdayGeneration||userId!==this.birthdayOwnerId)return;
          const update=fxBirthdayEnvelope(data?.value);
          if(!update)return;
          if(this.birthdayEditing){this.birthdayPendingRemote=update;return;}
          this.applyServerBirthdays(update);
          this.birthdayLastFetch=performance.now();
        },{type:"frontend/subscribe_user_data",key:FX_BIRTHDAY_USER_KEY})).then(unsub=>{
          if(generation!==this.birthdayGeneration){try{unsub?.();}catch{}return;}
          this.birthdayUnsub=typeof unsub==="function"?unsub:null;
        }).catch(()=>{ /* Foreground and periodic reads still reconcile. */ })
          .finally(()=>{if(generation===this.birthdayGeneration)this.birthdaySubscriptionPending=false;});
      }
    }catch(error){
      if(generation!==this.birthdayGeneration)return;
      this.birthdayStoreStatus="unavailable";this.birthdayStoreError=String(error?.message||"");
      this.birthdayRetryAt=performance.now()+20000;
      this.control?.refreshBirthdayStatus();
    }finally{
      if(generation===this.birthdayGeneration)this.birthdayLoading=false;
    }
  }
  async changeBirthday(operation,entry){
    if(!this.canManageBirthdays()||this.birthdayStoreStatus!=="connected"||
       this.birthdayEditing||!this.birthdayConn)return false;
    this.birthdayEditing=true;this.control?.refreshBirthdayStatus();
    const conn=this.birthdayConn,owner=this.birthdayOwnerId,generation=this.birthdayGeneration;
    let changed=false;
    try{
      for(let attempt=0;attempt<3;attempt++){
        const current=await this.birthdayRead(conn);
        if(!current)throw new Error("Birthday storage no longer available");
        if(generation!==this.birthdayGeneration||owner!==this.birthdayOwnerId)return false;
        const next=operation==="add"?[...current.birthdays,entry]:
          current.birthdays.filter(b=>b.id!==entry);
        const normalized=fxNormalizeBirthdays(next);
        const exists=operation==="add"?
          normalized.some(b=>b.id===entry.id):!normalized.some(b=>b.id===entry);
        if(!exists)throw new Error("Duplicate or invalid birthday");
        if(!fxSameBirthdays(normalized,current.birthdays)){
          await this.birthdayWrite(conn,{
            version:FX_BIRTHDAY_SCHEMA,revision:current.revision+1,
            birthdays:normalized,updated_at:Date.now()
          });
        }
        const verified=await this.birthdayRead(conn);
        if(generation!==this.birthdayGeneration||owner!==this.birthdayOwnerId)return false;
        const operationHeld=operation==="add"?
          verified?.birthdays.some(b=>b.id===entry.id):
          !verified?.birthdays.some(b=>b.id===entry);
        if(verified&&operationHeld){
          this.applyServerBirthdays(verified);changed=true;return true;
        }
        // A concurrent edit can race the read/modify/write sequence because
        // Home Assistant's generic user-data endpoint has no CAS operation.
        // Re-read and merge the specific operation before reporting success.
      }
      throw new Error("Concurrent birthday change, please retry");
    }catch(error){
      if(generation!==this.birthdayGeneration)return false;
      this.birthdayStoreError=String(error?.message||"unknown");
      this.control?.refreshBirthdayStatus();return false;
    }finally{
      this.birthdayEditing=false;
      const pending=this.birthdayPendingRemote;this.birthdayPendingRemote=null;
      if(pending&&!changed)this.applyServerBirthdays(pending);
      this.control?.refreshBirthdayStatus();
      if(generation===this.birthdayGeneration&&owner===this.birthdayOwnerId)
        this.ensureBirthdaySync(true);
    }
  }
  async cleanupLegacyResources(){
    // Only the newly installed Marketplace/HACS plugin can initiate the
    // migration, and only authenticated administrators can change resources.
    if(!this.canConfigure())return;
    const own=fxResourcePath(FX_EGGS_URL).replace(/\/easter-eggs\.webp$/, "/weather-fx-dashboard.js");
    if(!fxIsNewPluginPath(own))return;
    const conn=this.hass?.connection;
    if(!conn||this.legacyResourceCleanupConn===conn||
       typeof conn.sendMessagePromise!=="function")return;
    this.legacyResourceCleanupConn=conn;
    try{
      const response=await conn.sendMessagePromise({type:"lovelace/resources"});
      const list=Array.isArray(response)?response:
        Array.isArray(response?.resources)?response.resources:
        Array.isArray(response?.items)?response.items:[];
      const plugin=list.some(r=>fxIsNewPluginPath(fxResourcePath(r?.url)));
      if(!plugin)return; // Never remove the only working resource.
      const legacy=list.filter(r=>FX_OLD_RESOURCE_PATHS.has(fxResourcePath(r?.url)) &&
        typeof r?.id==="string"&&r.id.trim());
      for(const row of legacy){
        await conn.sendMessagePromise({type:"lovelace/resources/delete",resource_id:row.id});
      }
    }catch(error){
      // YAML resource mode cannot be edited; leave the original untouched.
      console.info("[Weather FX] Old resource cleanup skipped:",error?.message||error);
    }
  }
  setHass(hass){if(hass)this.hass=hass;this.sync();}
  sync(){
    this.checkViewChange();
    if(!this.canvas.isConnected&&document.body)document.body.appendChild(this.canvas);
    if(this.control&&!this.control.isConnected&&document.body)document.body.appendChild(this.control);
    if(!this.giftLayer.isConnected&&document.body)document.body.appendChild(this.giftLayer);
    const candidate=fxGetHass();if(candidate)this.hass=candidate;
    const userId=fxBirthdayOwner(this.hass);
    if(userId!==this.settingsOwnerId)this.activateSettingsOwner(userId);
    this.ensureSettingsSync();
    if(userId!==this.birthdayOwnerId){
      this.detachBirthdaySync();this.birthdayOwnerId=userId;
      this.birthdayStoreRevision=0;this.birthdayRetryAt=0;
      this.birthdayStoreStatus=userId?"loading":"unavailable";this.birthdayStoreError="";
      this.config.birthdays=fxReadBirthdays(userId);
      this.selectBirthday();this.control?.refreshConfig();
    }
    this.ensureBirthdaySync();
    this.cleanupLegacyResources();
    this.ensureServerClock();
    if(this.canConfigure())this.ensureEntityRegistry();
    if(this.control&&this.control._renderedAdmin!==this.canConfigure())this.control.mount();
    this.control?.display();
    this.dashboardVisible=fxIsDashboard(this.hass);
    const nextLanguage=fxLocale(this.config,this.hass);
    if(nextLanguage!==this.language){
      this.language=nextLanguage;
      for(const gift of this.gifts)gift.button?.setAttribute("aria-label",FX_TRANSLATIONS[nextLanguage].giftRemove);
      for(const egg of this.eggs)egg.button?.setAttribute("aria-label",FX_TRANSLATIONS[nextLanguage].eggRemove);
      this.control?.refreshConfig();
    }
    const states=this.hass?.states,available=fxWeatherEntities(this.hass,this.registryEntities);
    const chosen=this.config.entity||(available.find(id=>!["unavailable","unknown"].includes(states[id]?.state))||available[0]||"");
    this.weatherId=chosen;this.weatherName=states?.[chosen]?.attributes?.friendly_name||chosen;
    this.weatherState=chosen?(states?.[chosen]?.state||"unavailable"):"off";
    const resolution=fxMetricOrigins(this.hass,chosen,this.config);
    const metrics=resolution.values;this.weatherMetrics=metrics;this.weatherOrigins=resolution.origins;
    this.rainSensorId=resolution.origins.rainRate?.entity||"";
    this.rainRate=metrics.rainRate;
    const signals={};
    for(const key of FX_PHENOMENON_SENSORS)signals[key]=fxSignalSource(this.hass,this.config.phenomenon_sources?.[key]);
    this.signals=signals;
    const testing=this.config.test_mode;
    const enabled=testing?new Set(this.config.test_effects):new Set(fxInferPhenomena(this.weatherState,metrics,signals));
    // A checked test phenomenon is permission, not an instruction to fabricate
    // strength. A zero reading must NEVER produce weather particles.
    if(testing){
      const c=this.config;
      for(const [name,valid] of [["wind",c.test_wind>0],["rain",c.test_rain_rate>0],
        ["freezing_rain",c.test_rain_rate>0&&c.test_temperature<=0],
        ["snow",c.test_snow_rate>0],["hail",c.test_hail_rate>0],
        ["clouds",c.test_cloud_coverage>0],
        ["fog",c.test_visibility<10],["lightning",c.test_lightning_rate>0],
        ["frost",c.test_temperature<=0],
        ["heat",c.test_temperature>=28],["sweat",c.test_temperature>=32]])
        if(!valid)enabled.delete(name);
    }
    // The global per-effect enable switches are binding in BOTH modes.
    // In earlier releases, disabling an effect did nothing in test mode.
    for(const name of [...enabled])if(!this.config[FX_PHENOMENA[name]?.flag])enabled.delete(name);
    this.enabledPhenomena=enabled;
    this.pollQuakeSensor();
    const effective=fxEffectiveAnimationMetrics(metrics,this.config,enabled);
    this.temperatureC=effective.temperatureC;
    this.cloudCoverage=effective.cloudCoverage;
    this.uvIndex=effective.uvIndex;this.visibilityKm=effective.visibilityKm;this.humidity=effective.humidity;
    this.heatLevel=enabled.has("heat")?1:0;
    this.windKmh=effective.windKmh??0;this.gustKmh=effective.gustKmh??0;this.windBearing=effective.windFromDeg;
    // Test mode does not infer a wind from numeric presets or live sensors.
    const wasWindActive=this.windActive;
    const hadHorizontalWind=this.windComponentX!==0;
    this.windActive=testing?(enabled.has("wind")&&this.windKmh>0):
      (this.windKmh>0||this.gustKmh>0);
    if(testing&&!this.windActive){
      // Do not preserve a previous gust for even one animation frame.
      this.windKmh=0;this.gustKmh=0;this.gustVelocity=0;this.gustVelocityY=0;
    }
    if(wasWindActive&&!this.windActive)this.stopResidualWindMotion();
    // Live wind_bearing is meteorological FROM; test_bearing is user-facing TO.
    // Convert once into TO, preserving the neutral 0° and 180° axes.
    const windTowardDeg=effective.windFromDeg==null?90:(effective.windFromDeg+180)%360;
    this.windTowardDeg=windTowardDeg;
    this.windComponentX=this.windActive?fxWindHorizontalSign(windTowardDeg):0;
    this.windComponentY=0; // Wind never applies a vertical force.
    this.windDir=this.windComponentX; // Do not turn the neutral 0 back into +1.
    if(hadHorizontalWind&&!this.windComponentX)this.stopResidualWindMotion();
    this.storm=this.windActive&&this.windComponentX!==0&&
      (this.windKmh>=65||this.gustKmh>=88);
    this.windPower=this.windActive&&this.windComponentX!==0?
      fxClamp(this.windKmh/55+Math.max(0,this.gustKmh-this.windKmh)/110,.15,2):0;
    this.rainProfile=fxRainProfileFor(this.weatherState,testing?this.config.test_rain_rate:this.rainRate);
    // Explicit intensity controls in tests, measured precipitation when known
    // in production. A provider condition alone still supplies qualitative
    // fallback if that provider has no current precipitation-rate measurement.
    this.rainFactor=testing?fxClamp(this.config.test_rain_rate/4,0,3.8):
      this.rainRate===null?1:fxClamp(this.rainRate/4,.04,3.8);
    this.snowFactor=testing?fxClamp(this.config.test_snow_rate/2,0,3):
      this.rainRate===null?1:fxClamp(this.rainRate/2,.08,3);
    this.hailFactor=testing?fxClamp(this.config.test_hail_rate/3,0,3):
      this.rainRate===null?1:fxClamp(this.rainRate/3,.08,3);
    this.cloudFactor=testing?fxClamp(this.config.test_cloud_coverage/75,0,1.4):1;
    this.fogFactor=testing?fxClamp((10-this.config.test_visibility)/9.6,0,1):1;
    this.lightningRate=testing?this.config.test_lightning_rate:null;
    const nextEffect=enabled.has("snow")&&enabled.has("rain")?"mix":enabled.has("snow")?"snow":enabled.has("rain")?"rain":
      enabled.has("fog")?"fog":enabled.has("hail")?"hail":enabled.has("clouds")?"cloud":
      enabled.has("sun")||enabled.has("night")?"clear":enabled.has("wind")?"wind":"off";
    if(nextEffect!==this.effect){this.effect=nextEffect;this.resetPhysics();this.domDirty=true;}
    this.effectState=testing?"test":this.weatherState;
    this.refreshCardAnimations();
    this.selectHoliday();this.control?.refreshStatus();this.ensureLoop();
  }
  active(){
    return !!this.ctx&&this.config.enabled&&this.config.intensity>0&&(this.enabledPhenomena.size>0||this.windActive&&(this.config.wind_cards||this.config.storm_letters)||this.letterBursts.length>0||this.holidayMode!=="off"||this.birthdayActive||this.shards.length>0||this.snowChunks.length>0||this.edgeSnowFalls.length>0||this.quake!==null||this.quakeGlyphs.length>0||
       (this.config.bottom_edge_effects&&this.snowline?.some(v=>v>.10))||
       (this.config.snow_edges&&[...this.shelves.values()].some(s=>s.depth>.15)))
      &&(!this.config.dashboard_only||this.dashboardVisible||this.config.test_mode||this.config.holiday_demo!=="auto")&&!document.hidden&&!this.media.matches;
  }
  ensureLoop(){
    const a=this.active();this.canvas.style.display=a?"block":"none";
    if(a&&!this.raf){this.last=0;this.raf=requestAnimationFrame(t=>this.frame(t));}
    this.giftLayer.style.display=a?"block":"none";
    this.giftLayer.style.opacity=String(Math.sqrt(this.config.intensity/100));
    if(!a){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;this.stopDomEffects();}
  }
  resize(){
    const w=window.innerWidth,h=window.innerHeight;if(!w||!h||!this.ctx)return;
    const dpr=Math.min(window.devicePixelRatio||1,this.config.quality==='high'?1.5:
      this.config.quality==='auto'?1.2:1);
    if(this.w===w&&this.h===h&&this.dpr===dpr)return;
    const previousWidth=this.w,previousHeight=this.h;
    // The logical WEATHER scene follows the *visible* viewport (bottom-edge
    // collisions, card coordinates), but the transparent drawing surface keeps
    // the largest height seen at this width. Browser address bars may change
    // innerHeight dozens of times during a single scroll on iOS/Android.
    // Reallocating canvas.height for every change clears the buffer, causing
    // flashes even if individual cloud positions have not moved.
    const surfaceH=(previousWidth===w&&this.dpr===dpr)?Math.max(this.surfaceH||0,h):h;
    const backingW=Math.round(w*dpr),backingH=Math.round(surfaceH*dpr);
    const bufferChanged=this.canvas.width!==backingW||this.canvas.height!==backingH;
    this.w=w;this.h=h;this.dpr=dpr;this.surfaceH=surfaceH;
    if(this.canvas.style.width!==`${w}px`)this.canvas.style.width=`${w}px`;
    if(this.canvas.style.height!==`${surfaceH}px`)this.canvas.style.height=`${surfaceH}px`;
    if(bufferChanged){
      // Do not touch width/height attributes when unchanged: even assigning
      // the same value destroys the canvas contents and its transform.
      if(this.canvas.width!==backingW)this.canvas.width=backingW;
      if(this.canvas.height!==backingH)this.canvas.height=backingH;
      this.ctx.setTransform(this.canvas.width/w,0,0,this.canvas.height/surfaceH,0,0);
    }
    // Preserve accumulated edge snow across phone rotation / responsive width
    // changes instead of silently resetting the entire ground snow layer.
    if(!this.snowline||this.snowline.length!==Math.ceil(w/8)+1)
      this.snowline=fxResizeSnowBins(this.snowline,Math.ceil(w/8)+1);
    // A different viewport height changes the pixel value of percentage caps.
    // Clamp existing accumulation now, not only on the next snowfall.
    this.enforceSnowHeightCaps();
    // Keep falling snow at the correct distance from the newly sized edge.
    if(previousHeight&&previousHeight!==h)for(const piece of this.edgeSnowFalls)piece.y+=h-previousHeight;
    if(previousWidth&&previousWidth!==w){
      const scale=w/previousWidth;
      for(const sheet of this.edgeSnowFalls){
        sheet.start=0;
        sheet.values=fxResizeSnowBins(sheet.values,Math.ceil(w/8)+1);
        sheet.vx*=scale;
      }
    }
    // A real orientation / width change may move the logical viewport edges.
    // Keep each cloud's identity and size and only remap its horizontal centre.
    // A height-only change NEVER respawns or repositions a cloud.
    if(previousWidth&&previousWidth!==w){
      const scale=w/previousWidth;
      for(const cloud of this.clouds)cloud.x=(cloud.x+cloud.w*.5)*scale-cloud.w*.5;
    }
    this.domDirty=true;
    // Critically: NO resetPhysics() on resize. That discarded every cloud and
    // randomly recreated it whenever mobile browser chrome changed height.
  }
  resetPhysics(){this.particles=[];this.rainParticles=[];this.drops=[];this.mist=[];this.windLines=[];this.fogHoles=[];this.clouds=[];this.frostSeeds=[];this.sweatDrops=[];this.dustParticles=[];this.mixFlakes=[];this.hailStones=[];this.acc=0;this.t=0;this.last=0;this.lastHoleTime=0;this.fogLastPosition=null;this.lastMerge=0;this.floorWetness=0;this.snowAvalancheTimer=0;}
  stopResidualWindMotion(){
    // Turning wind off is immediate, not a gradual decay over several seconds.
    // Preserve snowfall and card snow cover; clear only wind-sourced momentum.
    this.gustVelocity=0;this.gustVelocityY=0;this.gustMix=0;
    this.windLines=[];this.pressureWaves=[];this.cancelCardAnimations();
    for(const list of [this.particles,this.rainParticles,this.mixFlakes,this.hailStones,
      this.snowChunks,this.hearts,this.fireworks,this.gifts,this.eggs,this.balloons,
      this.nameBalloonGroups])for(const p of list){
        if(Number.isFinite(p.vx))p.vx=0;
        if((p.kind==='gift'||p.kind==='egg'||p.kind==='balloon'||p.kind==='foil')&&Number.isFinite(p.omega))p.omega=0;
      }
  }
  // The flow is a field, rather than a fixed x displacement. Boundary-layer
  // friction, upstream shadow, sleigh vortex and balloon pressure impulses act
  // on exactly the same bodies and particles.
  paintBodySnow(ctx,b){
    if(!b.snowPatches?.length)return;
    ctx.save();ctx.fillStyle='rgba(247,252,255,.97)';ctx.strokeStyle='rgba(221,238,251,.9)';ctx.lineWidth=.6;
    for(const p of b.snowPatches){
      if(p.mass<.09)continue;
      const rx=Math.min(9,1.5+Math.sqrt(p.mass)*2.1),ry=Math.min(7,.7+p.mass*.5);
      ctx.beginPath();ctx.ellipse(p.x+p.nx*ry*.4,p.y+p.ny*ry*.4,rx,ry,0,0,Math.PI*2);
      ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  refreshDecorationSnow(b){
    if(!b.button)return;
    let layer=b.button.querySelector('.fx-surface-snow');
    if(!layer){layer=document.createElement('span');layer.className='fx-surface-snow';
      Object.assign(layer.style,{position:'absolute',inset:'0',pointerEvents:'none'});
      b.button.appendChild(layer);
    }
    // The snowflakes share the parent's rigid-body transform, including pitch.
    layer.replaceChildren();
    for(const p of (b.snowPatches||[]).slice(-24)){
      if(p.mass<.09)continue;
      const el=document.createElement('span'),rx=Math.min(9,1.5+Math.sqrt(p.mass)*2.1),ry=Math.min(7,.7+p.mass*.5);
      Object.assign(el.style,{position:'absolute',left:`${b.w/2+p.x-rx+p.nx*ry*.4}px`,
        top:`${b.h/2+p.y-ry+p.ny*ry*.4}px`,width:`${rx*2}px`,height:`${ry*2}px`,
        background:'linear-gradient(180deg,#fff,#eaf5fe)',borderRadius:'50%',pointerEvents:'none'});
      layer.appendChild(el);
    }
  }
  addBodySnow(b,x,y,nx,ny,mass){
    if(!b||!b._rigid||mass<=0)return;
    const t=b.theta||0,c=Math.cos(t),sn=Math.sin(t),dx=x-b.x,dy=y-b.y;
    const px=dx*c+dy*sn,py=-dx*sn+dy*c;
    const lx=nx*c+ny*sn,ly=-nx*sn+ny*c;
    if(ly>-.18)return; // Upper/flat visible surfaces carry snow.
    const arr=b.snowPatches||(b.snowPatches=[]);
    const item=arr.find(p=>Math.hypot(p.x-px,p.y-py)<4.0);
    if(item)item.mass=Math.min(12,item.mass+mass);
    else if(arr.length<24)arr.push({x:px,y:py,nx:lx,ny:ly,mass});
    else {let nearest=arr[0],distance=Infinity;
      for(const v of arr){const d=Math.hypot(v.x-px,v.y-py);if(d<distance){distance=d;nearest=v;}}
      nearest.mass=Math.min(12,nearest.mass+mass);
    }
    b._snowVersion=(b._snowVersion||0)+1;
    const load=arr.reduce((sum,v)=>sum+v.mass,0);
    b.snow=load*.40;
    if(b.kind==='foil')b.letters[0].snow=b.snow;
    if(b.kind==='egg'||b.kind==='gift'){this.refreshDecorationSnow(b);this.wakeDecoration(b,0,0);}
  }
  shedBodySnow(b,dt){
    if(!b.snowPatches?.length)return;
    const airflow=this.flowAt(b.x,b.y,b),speed=Math.hypot(airflow.x,airflow.y);
    let totalLost=0;
    for(const p of b.snowPatches){
      const theta=b.theta||0,vertical=p.nx*Math.sin(theta)+p.ny*Math.cos(theta);
      // Snow sticks to near-horizontal surfaces. Rotate or blow it beyond the
      // adhesion angle and it sheds into ordinary colliding snow chunks.
      const slip=fxClamp((vertical+.68)*4,0,1.8);
      const excess=fxClamp((speed-105)/110,0,2.4);
      // Mechanical shedding makes falling chunks; thermal melting quietly
      // removes only what can thaw at the measured positive temperature.
      const mechanical=Math.min(p.mass,dt*(slip*4.2+excess*1.1)*p.mass*.15);
      const melted=Math.min(Math.max(0,p.mass-mechanical),dt*this.snowMeltRate()*.35);
      p.mass-=mechanical+melted;totalLost+=mechanical+melted;
      if(mechanical>.025&&this.snowChunks.length<280){const world=this.snowPatchWorld(b,p);
        this.shedBalloonSnow(world.x,world.y,mechanical*5);
      }
    }
    b.snowPatches=b.snowPatches.filter(p=>p.mass>.08);
    if(totalLost>0)b._snowVersion=(b._snowVersion||0)+1;
    b.snow=b.snowPatches.reduce((sum,p)=>sum+p.mass*.40,0);
    if(b.kind==='foil')b.letters[0].snow=b.snow;
    if(totalLost>.1&&(b.kind==='egg'||b.kind==='gift')){this.refreshDecorationSnow(b);this.wakeDecoration(b,0,6);}
  }
  rebuildShelfIndex(){
    const byX=new Map(),cell=192,pad=24;
    for(const shelf of this.shelves.values()){
      const a=Math.floor((shelf.x-pad)/cell),b=Math.floor((shelf.x+shelf.w+pad)/cell);
      for(let i=a;i<=b;i++){
        let bucket=byX.get(i);
        if(!bucket){bucket=[];byX.set(i,bucket);}
        bucket.push(shelf);
      }
    }
    this.shelfIndex=byX;
  }
  shelfCandidatesX(x0,x1=x0){
    if(this.shelves.size<=7||!this.shelfIndex)return this.shelves.values();
    const a=Math.floor(Math.min(x0,x1)/192),b=Math.floor(Math.max(x0,x1)/192),
      out=[],token=(this.shelfQueryToken=(this.shelfQueryToken||0)+1);
    for(let i=a;i<=b;i++)for(const shelf of this.shelfIndex.get(i)||[]){
      if(shelf._queryToken===token)continue;
      shelf._queryToken=token;out.push(shelf);
    }
    return out;
  }
  traceParticle(x0,y0,x1,y1,skip=null,ignoreCards=false){
    const minX=Math.min(x0,x1),maxX=Math.max(x0,x1),minY=Math.min(y0,y1),maxY=Math.max(y0,y1);
    let best=null;
    const consider=(parts,kind,body=null,shelf=null)=>{
      for(const poly of parts){
        const bounds=fxBounds([poly]);
        if(bounds.maxX<minX||bounds.minX>maxX||bounds.maxY<minY||bounds.minY>maxY)continue;
        const hit=fxSegmentPolygon(x0,y0,x1,y1,poly);
        if(hit&&(!best||hit.t<best.t))best={...hit,kind,body,shelf};
      }
    };
    for(const b of (this.particleBodies||[])){
      if(b===skip||b._ruptured)continue;
      const width=b.w||b.r*2.4||10,height=b.h||b.r*3.2||10;
      if(b.x+width<minX||b.x-width>maxX||b.y+height<minY||b.y-height>maxY)continue;
      if(!b._rigid)fxInitDynamic(b,this);
      consider(fxWorldParts(b,this),'body',b);
    }
    const pointer=this.pointerPhysics||(this.pointer.active?this.pointerCollisionBody(this.pointer.x,this.pointer.y,0,0,this.pointer.radius):null);
    if(pointer&&maxX>=pointer.x-pointer.radius&&minX<=pointer.x+pointer.radius&&
      maxY>=pointer.y-pointer.radius&&minY<=pointer.y+pointer.radius)
      consider(fxWorldParts(pointer,this),'pointer',pointer);
    // Continuous local height-field intersection on the *actual* CSS corner arcs.
    // No square bounding-box lid, and no per-particle SAT polygon tessellation.
    if(!ignoreCards)for(const shelf of this.shelfCandidatesX(minX,maxX)){
      if(maxX<shelf.x||minX>shelf.x+shelf.w||maxY<shelf.y-Math.max(25,shelf.depth+8)||minY>shelf.y+shelf.h)continue;
      const topHit=fxSweepShelfTop(shelf,x0,y0,x1,y1);
      const sideHit=fxSweepShelfSides(shelf,x0,y0,x1,y1);
      for(const hit of [topHit,sideHit])
        if(hit&&(!best||hit.t<best.t))best={...hit,kind:'shelf',body:null,shelf};
    }
    if(maxY>=this.h-80){
      const surface=x=>this.h-3-(this.config.bottom_edge_effects?this.snowline?.[fxClamp(Math.round(x/8),0,(this.snowline?.length||1)-1)]||0:0);
      const top0=surface(x0),top1=surface(x1),dy=(y1-y0)-(top1-top0);
      if(dy>0&&y0<=top0&&y1>=top1){
        const t=fxClamp((top0-y0)/dy,0,1),x=x0+(x1-x0)*t;
        if(!best||t<best.t)best={t,x,y:y0+(y1-y0)*t,nx:0,ny:-1,kind:'floor',body:null,shelf:null};
      }
    }
    return best;
  }
  particleSnowContact(hit,p){
    if(hit.kind==='pointer'){
      if(hit.ny<-.15&&this.pointer.active){
        const offset=fxClamp(hit.x-this.pointer.x,-this.pointer.radius*.85,this.pointer.radius*.85);
        const near=this.pointerSnow.find(v=>Math.abs(v.offset-offset)<2);
        if(near)near.mass=Math.min(7,near.mass+Math.max(.15,p.r*.15));
        else if(this.pointerSnow.length<16)this.pointerSnow.push({offset,mass:Math.max(.15,p.r*.15)});
      }return true;
    }
    if(hit.kind==='body'){
      if(hit.ny<-.18){
        this.addBodySnow(hit.body,hit.x,hit.y,hit.nx,hit.ny,Math.max(.09,p.r*.15));
        return true;
      }
      return false;
    }
    if(hit.kind==='shelf'&&hit.ny<-.34){this.depositSnow(hit.shelf,hit.x,p.r*2.35);return true;}
    if(hit.kind==='floor'&&this.config.bottom_edge_effects){
      this.depositGroundSnow(hit.x,p.r*1.65);return true;
    }
    return false;
  }
  rainCollision(hit,p){
    if(hit.kind==='body'){
      const b=hit.body;b.wet=Math.min(1,(b.wet||0)+.07);
      if(b.snowPatches?.length&&this.snowMeltRate()>0){
        const patch=b.snowPatches[0],lost=Math.min(patch.mass,.025);
        patch.mass-=lost;b.snowPatches=b.snowPatches.filter(v=>v.mass>.08);
        b._snowVersion=(b._snowVersion||0)+1;
        b.snow=b.snowPatches.reduce((n,v)=>n+v.mass*.4,0);
        if(b.kind==='foil')b.letters[0].snow=b.snow;
        if(b.button){this.refreshDecorationSnow(b);this.wakeDecoration(b,0,4);}
      }
      if(b.kind==='balloon'||b.kind==='foil')b.vy+=Math.max(0,p.vy)*.008;
    }else if(hit.kind==='shelf'){
      const wet=hit.shelf.wetBins;
      if(wet?.length){const index=fxClamp(Math.round((hit.x-hit.shelf.x)/Math.max(1,hit.shelf.w)*(wet.length-1)),0,wet.length-1);
        for(const [delta,weight] of [[-1,.20],[0,.60],[1,.20]])if(wet[index+delta]!==undefined)
          wet[index+delta]=Math.min(1.9,wet[index+delta]+weight*.20);
      }
      const bins=hit.shelf.snowBins;
      if(bins?.length&&this.snowMeltRate()>0){
        const index=Math.max(0,Math.min(bins.length-1,Math.round((hit.x-hit.shelf.x)/hit.shelf.w*(bins.length-1))));
        bins[index]=Math.max(0,bins[index]-.012);hit.shelf.snowDirty=true;
      }
    }else if(hit.kind==='floor'&&this.config.bottom_edge_effects){
      this.floorWetness=Math.min(1,(this.floorWetness||0)+.07);
      if(this.snowline&&this.snowMeltRate()>0){
        const index=fxClamp(Math.round(hit.x/8),0,this.snowline.length-1);
        this.snowline[index]=Math.max(0,this.snowline[index]-.009);
      }
    }
    if(hit.kind==='shelf'&&this.config.glass_rain){
      const profile=FX_RAIN_PROFILE[this.rainProfile]||FX_RAIN_PROFILE.moderate;
      // Realistic quantity: intermittent streams after a collision near a rim,
      // never a permanent shower of arbitrarily spawned glass droplets.
      const shelf=hit.shelf,edge=Math.min(hit.x-shelf.x,shelf.x+shelf.w-hit.x);
      const cap=Math.min(this.config.quality==='low'?18:35,
        Math.ceil(this.shelves.size*3.2*profile.glass));
      const chance=Math.min(.38,(edge<Math.min(25,shelf.w*.16)?.09:.022)+.06*profile.glass);
      // A hanging drop requires water already stored on that card. Consume
      // the same volume when releasing it; a bare collision cannot create a
      // disproportionate stream of runoff.
      const wet=shelf.wetBins;
      const center=wet?.length?fxClamp(Math.round((hit.x-shelf.x)/Math.max(1,shelf.w)*(wet.length-1)),0,wet.length-1):-1;
      const stored=center<0?0:wet[center]+(wet[center-1]||0)*.35+(wet[center+1]||0)*.35;
      const threshold=.27;
      if(this.drops.length<cap&&stored>=threshold&&Math.random()<chance*.5){
        let remain=threshold;
        for(const [delta,share] of [[0,.70],[-1,.15],[1,.15]]){
          const i=center+delta;
          if(i>=0&&i<wet.length){const used=Math.min(wet[i],threshold*share);wet[i]-=used;remain-=used;}
        }
        if(remain>0)wet[center]=Math.max(0,wet[center]-remain);
        this.drops.push(this.spawnDrop(shelf,hit.x));
      }
    }
    if(this.config.fx_splashes&&(hit.kind!=="floor"||this.config.bottom_edge_effects)&&this.splashes.length<125){
      // A tiny spreading ring makes individual impacts visibly hit the card,
      // without painting permanent water over the card's controls.
      if(hit.kind==='shelf'&&hit.ny<-.25&&this.splashes.length<120){
        this.splashes.push({kind:'ring',x:hit.x,y:hit.y,life:.20,max:.20});
      }
      for(let i=0;i<2&&this.splashes.length<125;i++)this.splashes.push({kind:'water',x:hit.x,y:hit.y,
        vx:hit.nx*this.random(30,90)+this.random(-38,38),
        vy:hit.ny*this.random(55,120)+this.random(-28,14),life:.24,max:.24});
    }
  }
  paintCardWetEdges(ctx,dt,level){
    if(!this.config.glass_rain)return;
    ctx.save();ctx.lineCap="round";
    for(const shelf of this.shelves.values()){
      const bins=shelf.wetBins;
      if(!bins?.length||shelf.y<0||shelf.y>this.h)continue;
      for(let i=0;i<bins.length;i++){
        const wet=bins[i];if(wet<.055)continue;
        const x=shelf.x+i/Math.max(1,bins.length-1)*shelf.w;
        const y=fxShelfYAt(shelf,x);if(y==null)continue;
        const span=shelf.w/Math.max(1,bins.length-1);
        ctx.strokeStyle=`rgba(181,220,246,${Math.min(.55,wet*.24*level)})`;
        ctx.lineWidth=Math.min(2.4,.6+wet*.55);
        ctx.beginPath();ctx.moveTo(x-span*.5,y+.7);ctx.lineTo(x+span*.5,y+.7);ctx.stroke();
        bins[i]=Math.max(0,wet-dt*.17);
      }
    }
    ctx.restore();
  }
  paintSplashes(ctx,dt){
    const kept=[];
    for(const p of this.splashes){p.life-=dt;if(p.life<=0)continue;
      if(p.kind==='ring'){
        const progress=1-p.life/p.max;
        ctx.save();ctx.strokeStyle=`rgba(213,239,254,${(1-progress)*.72})`;
        ctx.lineWidth=Math.max(.5,1.5-progress);
        ctx.beginPath();ctx.ellipse(p.x,p.y,2+progress*6,1+progress*1.9,0,Math.PI,0);
        ctx.stroke();ctx.restore();kept.push(p);continue;
      }
      const air=this.flowAt(p.x,p.y),d=.9;
      p.vx+=(air.x-p.vx)*d*dt;p.vy+=380*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      ctx.fillStyle=p.kind==='ice'?`rgba(242,251,255,${p.life/p.max*.94})`:
        `rgba(190,219,247,${p.life/p.max*.75})`;
      ctx.beginPath();ctx.arc(p.x,p.y,p.kind==='ice'?1.7:1.25,0,Math.PI*2);ctx.fill();kept.push(p);
    }
    this.splashes=kept;
  }
  compressSnowUnderBody(body,solid,impulse){
    if(body._lastSnowCompression===this.t||impulse<5)return;
    body._lastSnowCompression=this.t;
    const floor=solid.kind==='floor';
    if(!floor&&solid.kind!=='shelf')return;
    const bins=floor?this.snowline:solid.shelf.snowBins;
    if(!bins?.length)return;
    const x0=floor?0:solid.shelf.x,span=floor?this.w:solid.shelf.w;
    const center=fxClamp(Math.round((body.x-x0)/Math.max(1,span)*(bins.length-1)),0,bins.length-1);
    const reach=body.kind==='gift'?Math.max(1,Math.round(body.w/Math.max(2,span/(bins.length-1))/3)):1;
    const edge=Math.min(reach,5),factor=fxClamp(impulse/(body.kind==='gift'?300:190),.06,.22);
    let removed=0;
    for(let i=Math.max(0,center-edge);i<=Math.min(bins.length-1,center+edge);i++){
      const loss=bins[i]*factor;bins[i]-=loss;removed+=loss;
    }
    // Ploughed snow moves to adjacent slots instead of disappearing.
    if(removed>0){
      const left=center-edge-1,right=center+edge+1;
      if(left>=0)bins[left]+=removed*.5;else if(right<bins.length)bins[right]+=removed*.5;
      if(right<bins.length)bins[right]+=removed*.5;else if(left>=0)bins[left]+=removed*.5;
      // Snow ploughed into neighbouring bins must still respect the same cap.
      const {depth}=this.clampSnowBins(bins,this.snowHeightCap(floor?'ground':'card'));
      if(!floor){solid.shelf.depth=depth;solid.shelf.snowDirty=true;}
      body.snowAtLanding=Math.max(0,(body.snowAtLanding||0)-removed/Math.max(1,2*edge+1));
    }
  }
  snowMeltRate(){
    // Only actual positive temperatures can melt settled snow. No reading,
    // freezing rain or rain while at <=0 °C must never erase accumulated snow.
    // While snow is still falling, the accumulation remains intact, including
    // in the optional mixed snow/rain test mode.
    if(!this.config.snow_thaw||this.enabledPhenomena?.has('snow'))return 0;
    const temp=this.temperatureC;
    if(!Number.isFinite(temp)||temp<=0)return 0;
    // Top-down recession in screen pixels/second: gradual near freezing,
    // faster in warm weather. Independent of display refresh rate and effects
    // intensity; each height bin loses only its topmost portion.
    return .045+.015*Math.min(25,temp);
  }
  snowAvalanche(dt){
    const melt=Math.max(0,dt)*this.snowMeltRate();
    if(melt>0){
      for(const shelf of this.shelves.values()){
        if(!shelf.snowBins)continue;
        let dirty=false,depth=0;
        for(let i=0;i<shelf.snowBins.length;i++){
          const before=shelf.snowBins[i];
          const after=Math.max(0,before-melt);
          if(after!==before){shelf.snowBins[i]=after;dirty=true;}
          if(after>depth)depth=after;
        }
        if(dirty){shelf.depth=depth;shelf.snowDirty=true;}
      }
      if(this.snowline)for(let i=0;i<this.snowline.length;i++)
        this.snowline[i]=Math.max(0,this.snowline[i]-melt);
      // Snow which has just detached from the lower screen edge also thaws,
      // so scrolling cannot indefinitely protect it from positive temperatures.
      for(const piece of this.edgeSnowFalls||[])
        for(let i=0;i<piece.values.length;i++)
          piece.values[i]=Math.max(0,piece.values[i]-melt);
    }
    if(this.snowline&&this.config.bottom_edge_effects){
      for(let i=0;i<this.snowline.length-1;i++){
        const a=this.snowline[i],b=this.snowline[i+1],diff=a-b;
        if(Math.abs(diff)<8*.72)continue;
        const move=(Math.abs(diff)-8*.72)*.08*dt*60;
        if(diff>0){const transfer=Math.min(a,move);this.snowline[i]-=transfer;this.snowline[i+1]+=transfer;}
        else{const transfer=Math.min(b,move);this.snowline[i+1]-=transfer;this.snowline[i]+=transfer;}
      }
    }
    for(const shelf of this.shelves.values()){
      const bins=shelf.snowBins;if(!bins||bins.length<2)continue;
      const spacing=shelf.w/(bins.length-1),angleLimit=spacing*.72;
      for(let i=0;i<bins.length-1;i++){
        const diff=bins[i]-bins[i+1];
        if(Math.abs(diff)<=angleLimit)continue;
        const move=(Math.abs(diff)-angleLimit)*.08*dt*60;
        if(diff>0){const transfer=Math.min(bins[i],move);bins[i]-=transfer;bins[i+1]+=transfer;}
        else{const transfer=Math.min(bins[i+1],move);bins[i+1]-=transfer;bins[i]+=transfer;}
        shelf.snowDirty=true;
      }
      // Round CSS corners have very steep normals; accumulated material slides off.
      for(const i of [0,1,bins.length-2,bins.length-1]){
        if(i<0||i>=bins.length||bins[i]<.3)continue;
        const x=shelf.x+i/(bins.length-1)*shelf.w,y=fxShelfYAt(shelf,x);
        const left=fxShelfYAt(shelf,Math.max(shelf.x,x-2)),right=fxShelfYAt(shelf,Math.min(shelf.x+shelf.w,x+2));
        const slope=Math.abs((right-left)/Math.max(1,Math.min(shelf.w,4)));
        if(slope<.9&&!this.storm)continue;
        const mass=Math.min(bins[i],dt*(this.storm?2.5:1.2));bins[i]-=mass;shelf.snowDirty=true;
        this.shedBalloonSnow(x,y-2,mass*2);
      }
      // Redistribution and slopes may move mass into an already full bin.
      // Preserve the configured maximum after every avalanche step.
      const constrained=this.clampSnowBins(bins,this.snowHeightCap('card'));
      shelf.depth=constrained.depth;
      if(constrained.changed)shelf.snowDirty=true;
    }
    this.clampSnowBins(this.snowline,this.snowHeightCap('ground'));
  }
  flowAt(x,y,ignore=null){
    let vx=this.gustVelocity||0,vy=this.gustVelocityY||0;
    if(this.windActive){
      const ground=this.h-(this.config.bottom_edge_effects?this.snowline?.[fxClamp(Math.round(x/8),0,(this.snowline?.length||1)-1)]||0:0);
      let distance=ground-y;
      for(const shelf of this.shelfCandidatesX(x)){
        if(x<shelf.x||x>shelf.x+shelf.w)continue;
        const sy=fxShelfYAt(shelf,x);
        if(sy!==null&&sy>=y)distance=Math.min(distance,sy-fxSnowHeightAt(shelf,x)-y);
      }
      const boundary=fxClamp(distance/38,0,1);
      vx*=.11+.89*boundary;vy*=.11+.89*boundary;
      // Large solid bodies deflect the airstream and establish a lee zone.
      for(const other of (this.particleBodies||[])){
        if(other===ignore||other.kind==='egg'&&!other.rest)continue;
        const width=other.w||other.r*2||30,height=other.h||other.r*2||30;
        const downwind=(x-other.x)*this.windDir;
        if(downwind<width*.3||downwind>width*3.4||Math.abs(y-other.y)>height*.85)continue;
        const shadow=(1-(downwind-width*.3)/(width*3.1))*(1-Math.abs(y-other.y)/(height*.85));
        vx*=1-fxClamp(shadow*.55,0,.55);
      }
    }
    if(false&&this.santa&&this.holidayMode==='christmas'){
      const scale=fxClamp(this.w/1280,.42,1.08),cx=this.santa.x+100*scale;
      const cy=fxClamp(this.h*.12,20,105)+90*scale;
      const dx=x-cx,dy=y-cy,trail=-dx;
      if(trail>0&&trail<460*scale&&Math.abs(dy)<165*scale){
        const decay=(1-trail/(460*scale))*Math.exp(-dy*dy/(2*(105*scale)**2));
        const phase=this.santa.age*4+trail*.03;
        vx+=(-dy*.9+Math.cos(phase)*25)*decay;
        vy+=(dx*.11+Math.sin(phase)*52)*decay;
      }
    }
    const pointer=this.pointerPhysics;
    if(pointer&&(!this.config.test_mode||this.windActive)){
      const dx=x-pointer.x,dy=y-pointer.y,r=Math.hypot(dx,dy);
      if(r<125){const falloff=(1-r/125)**2;
        vx+=pointer.vx*.21*falloff-dy*.02*falloff;
        vy+=pointer.vy*.21*falloff+dx*.02*falloff;
      }
    }
    for(const wave of this.pressureWaves||[]){
      const dx=x-wave.x,dy=y-wave.y,d=Math.hypot(dx,dy);
      if(d>wave.radius||d<1)continue;
      const strength=wave.force*(1-d/wave.radius)*(wave.life/wave.max);
      vx+=dx/d*strength;vy+=dy/d*strength;
    }
    if(this.heatLevel)vy-=this.heatLevel*(7+3*Math.sin(this.t*.8+x*.014+y*.008));
    return {x:vx,y:vy};
  }
  // Final positional projection includes ASLEEP bodies and fixed surfaces.
  // They were treated as supports in the impulse pass; retained subpixel
  // penetrations must not become permanently frozen overlaps at sleep onset.
  stabilizeAllContacts(bodies){
    const list=bodies.filter(b=>!b._ruptured);if(!list.length)return;
    const passes=list.length>140?1:list.length>75?2:4,cell=88;
    for(let iteration=0;iteration<passes;iteration++){
      const grid=new Map(),key=(x,y)=>x+','+y;
      for(const b of list){const bb=fxBodyBounds(b,this);
        for(let x=Math.floor(bb.minX/cell);x<=Math.floor(bb.maxX/cell);x++)
          for(let y=Math.floor(bb.minY/cell);y<=Math.floor(bb.maxY/cell);y++){
            const k=key(x,y),bucket=grid.get(k)||[];bucket.push(b);grid.set(k,bucket);
          }
      }
      let changes=0;
      for(const a of list){
        const ab=fxBodyBounds(a,this),candidates=new Set();
        for(let x=Math.floor(ab.minX/cell);x<=Math.floor(ab.maxX/cell);x++)
          for(let y=Math.floor(ab.minY/cell);y<=Math.floor(ab.maxY/cell);y++)
            for(const b of grid.get(key(x,y))||[])if(b._physId>a._physId)candidates.add(b);
        if(ab.maxY>this.h-45)candidates.add(fxFloorShape(this,ab.minX,ab.maxX));
        for(const shelf of this.shelves.values()){
          if((a.kind==='egg'||a.kind==='gift')&&a.interactsCards===false)continue;
          if(ab.maxX<shelf.x||ab.minX>shelf.x+shelf.w||ab.minY>shelf.y+shelf.h||ab.maxY<shelf.y-45)continue;
          if(a.containerShelfNode===shelf.node)for(const wall of fxCardInteriorWalls(shelf))candidates.add(wall);
          else candidates.add(fxShelfShape(shelf,this,ab.minX,ab.maxX));
        }
        for(const b of candidates){
          if(!fxAABBOverlap(fxBodyBounds(a,this),fxBodyBounds(b,this)))continue;
          const hit=fxContactOf(a,b,this);if(!hit||hit.depth<=.0003)continue;
          // Projection is constraint-only; avoid artificial restitution/energy.
          const ar=a.rest,br=b.rest;a.rest=false;b.rest=false;
          fxCorrectPenetration(a,b,hit);a.rest=ar;b.rest=br;
          if(hit.depth>.65&&ar&&a.kind!=='shelf'&&a.kind!=='floor')this.wakeDecoration(a,0,0);
          if(hit.depth>.65&&br&&b._rigid)this.wakeDecoration(b,0,0);
          changes++;
        }
      }
      if(!changes)break;
    }
  }
  // Multiple substeps prevent fast objects jumping across thinner bodies.
  updateScenePhysics(dt){
    this.expireDecorations();
    const all=[...this.eggs,...this.gifts];
    if(this.birthdayActive){
      for(const b of this.balloons){b.kind='balloon';fxInitDynamic(b,this);}
      for(const b of this.nameBalloonGroups){
        b.kind='foil';fxInitDynamic(b,this);
      }
      all.push(...this.balloons,...this.nameBalloonGroups);
    }
    for(const b of all)fxInitDynamic(b,this);
    if(!all.length){
      // Pointer motion and its snow are independent of decoration bodies.
      const p=this.pointer;
      if(p.active){
        const dx=p.x-p.physX,dy=p.y-p.physY;
        if(this.pointerSnow.length&&Math.hypot(dx,dy)>2.5){
          p.vx=dx/Math.max(.008,dt);p.vy=dy/Math.max(.008,dt);
          this.dropPointerSnow();
        }
        p.physX=p.x;p.physY=p.y;
      }
      this.pointerPhysics=null;
      this.snowAvalancheTimer=(this.snowAvalancheTimer||0)+dt;
      if(this.snowAvalancheTimer>=.08){this.snowAvalanche(this.snowAvalancheTimer);this.snowAvalancheTimer=0;}
      return;
    }
    const highestSpeed=Math.max(0,...all.filter(b=>!b.rest).map(b=>Math.hypot(b.vx,b.vy)));
    const minFeature=Math.min(13,...all.filter(b=>!b.rest).map(b=>Math.min(b.w,b.h)*.30));
    const pointer=this.pointer;
    const dx=pointer.active?pointer.x-pointer.physX:0,dy=pointer.active?pointer.y-pointer.physY:0;
    const count=Math.min(72,Math.max(1,Math.ceil(dt/FX_PHYSICS.step),
      Math.ceil(highestSpeed*dt/Math.max(1.25,Math.min(4.5,minFeature*.35))),
      pointer.active?Math.ceil(Math.hypot(dx,dy)/Math.max(1.5,pointer.radius*.45)):1));
    const h=dt/count;
    this.applyWindToDecorations(dt,[...this.gifts,...this.eggs]);
    if(pointer.active&&this.pointerSnow.length&&Math.hypot(dx,dy)>2.0){
      pointer.vx=dx/Math.max(dt,.001);pointer.vy=dy/Math.max(dt,.001);
      this.dropPointerSnow();
    }
    for(let sub=0;sub<count;sub++){
      this.beginPointerStep(h,sub,count);
      this.physicsSubstep(all,h);
    }
    if(pointer.active){pointer.physX=pointer.x;pointer.physY=pointer.y;
      pointer.vx*=.35;pointer.vy*=.35;}
    this.pointerPhysics=null;
    this.stabilizeAllContacts(all);
    for(const b of all){this.shedBodySnow(b,dt);
      if(b.wet)b.wet=Math.max(0,b.wet-dt*.17);
    }
    this.snowAvalancheTimer=(this.snowAvalancheTimer||0)+dt;
    if(this.snowAvalancheTimer>=.08){this.snowAvalanche(this.snowAvalancheTimer);this.snowAvalancheTimer=0;}
    for(const body of [...this.gifts,...this.eggs]){
      if(body._rigid){body.angle=body.theta*180/Math.PI;body.spin=body.omega;}
      if(body._rigid&&this.bodyFullyOutside(body))this.removeDecoration(body);
      else this.positionDecoration(body);
    }
    for(const body of [...this.balloons])if(this.bodyFullyOutside(body)){
      this.balloons.splice(this.balloons.indexOf(body),1);
    }
    for(const body of [...this.nameBalloonGroups])if(this.bodyFullyOutside(body)){
      this.nameBalloonGroups.splice(this.nameBalloonGroups.indexOf(body),1);
    }
    for(const wave of this.pressureWaves||[])wave.life-=dt;
    this.pressureWaves=(this.pressureWaves||[]).filter(v=>v.life>0);

  }
  bodyFullyOutside(body){
    const box=fxBodyBounds(body,this);
    const wasInside=box.maxX>=0&&box.minX<=this.w&&box.maxY>=0&&box.minY<=this.h;
    if(wasInside)body._entered=true;
    // String and snow patches must leave before the main body is discarded.
    if(!body._entered)return false;
    const rope=body.stringNodes||[];
    const ropeInside=this.ropeTouchesViewport(rope);
    return !ropeInside&&(box.maxX<0||box.minX>this.w||box.maxY<0||box.minY>this.h);
  }
  ropeTouchesViewport(rope){
    const inside=p=>p.x>=0&&p.x<=this.w&&p.y>=0&&p.y<=this.h;
    if(rope.some(inside))return true;
    // Liang-Barsky clipping accepts ropes crossing a viewport with no vertex inside.
    for(let i=1;i<rope.length;i++){
      const a=rope[i-1],b=rope[i],dx=b.x-a.x,dy=b.y-a.y;
      let low=0,high=1,valid=true;
      for(const [p,q] of [[-dx,a.x],[dx,this.w-a.x],[-dy,a.y],[dy,this.h-a.y]]){
        if(Math.abs(p)<1e-10){if(q<0){valid=false;break;}continue;}
        const r=q/p;
        if(p<0)low=Math.max(low,r);else high=Math.min(high,r);
        if(low>high){valid=false;break;}
      }
      if(valid)return true;
    }
    return false;
  }
  physicsSubstep(all,h){
    const pointer=this.pointerPhysics;
    if(pointer){
      const reach=pointer.radius+75;
      for(const b of all){
        if(!b.rest||Math.abs(b.x-pointer.x)>reach||Math.abs(b.y-pointer.y)>reach)continue;
        const hit=fxContactOf(b,pointer,this);
        if(hit&&Math.hypot(pointer.vx,pointer.vy)>9)this.wakeDecoration(b,0,0);
      }
    }
    const active=all.filter(b=>!b.rest);
    for(const b of active){
      const air=this.flowAt(b.x,b.y,b);
      const ux=b.vx-air.x,uy=b.vy-air.y,relative=Math.hypot(ux,uy);
      const aero=fxProjectedArea(b,ux,uy,this),mass=1/b.invMass;
      const coef=b.kind==='gift'?.00042:b.kind==='egg'?.00056:b.kind==='foil'?.0018:.00155;
      // Quadratic drag with a projected silhouette and physical terminal speed.
      const drag=relative*coef*aero/mass;
      let ax=-ux*drag,ay=-uy*drag;
      if(b.kind==='balloon'||b.kind==='foil'){
        const snow=b.kind==='foil'?b.letters[0]?.snow||0:b.snow||0;
        const netLift=b.kind==='foil'?92:101;
        ay+=-netLift+snow*28+(FX_PHYSICS.gravity*.025)+(this.heatLevel||0)*6; // displaced air, snow and thermal buoyancy correction
        if(this.heatLevel===2){b.heatStress=(b.heatStress||0)+h*(1.15+Math.abs(b.omega)*.10);
          if(b.heatStress>20+(b.mass||1)*5)this.ruptureBalloon(b,'heat');
        }else b.heatStress=Math.max(0,(b.heatStress||0)-h*.6);
        const asym=b.kind==='foil'?1.9:.65;
        b.omega+=((air.x-b.vx)*.013*asym-(b.theta||0)*1.5-b.omega*2.7)*h;
        if(Math.abs(air.x)>170&&snow>8.5)this.ruptureBalloon(b,'wind');
      }else{
        ay+=b.kind==='egg'?FX_PHYSICS.gravity*.90:FX_PHYSICS.gravity;
        b.omega+=((air.x-b.vx)*(b.kind==='egg'?.0018:.00028)-b.omega*.7)*h;
      }
      // Magnus force is perpendicular to relative air velocity and changes
      // sign with angular spin (roll vs. counter-roll).
      const magnus=fxClamp(b.omega*.012,-.35,.35);
      ax+=-uy*magnus;ay+=ux*magnus;
      ax+=air.x*.003;ay+=air.y*.055;
      b.vx=fxClamp(b.vx+ax*h,-950,950);
      b.vy=fxClamp(b.vy+ay*h,-1050,1050);
      b.omega=fxClamp(b.omega,-7,7);
      b.x+=b.vx*h;b.y+=b.vy*h;b.theta+=b.omega*h;
      if(b.kind==='egg'||b.kind==='gift')b.fallDistance=Math.max(b.fallDistance||0,b.y-(b.fallOriginY||0));
    }
    // Grid broadphase: the narrowphase never scans all objects for each body.
    // Cell-size independent overlap enumeration also supports mixed-size piles.
    const cell=96,buckets=new Map(),key=(x,y)=>x+','+y;
    for(const b of all){
      if(b._ruptured)continue;
      const bb=fxBodyBounds(b,this);
      for(let x=Math.floor(bb.minX/cell);x<=Math.floor(bb.maxX/cell);x++)
        for(let y=Math.floor(bb.minY/cell);y<=Math.floor(bb.maxY/cell);y++){
          const k=key(x,y),list=buckets.get(k)||[];list.push(b);buckets.set(k,list);
        }
    }
    const activeSet=new Set(active);
    for(let iteration=0;iteration<FX_PHYSICS.iterations;iteration++){
      for(const a of active){
        if(a._ruptured)continue;
        const ab=fxBodyBounds(a,this),candidates=new Set();
        for(let x=Math.floor(ab.minX/cell)-1;x<=Math.floor(ab.maxX/cell)+1;x++)
          for(let y=Math.floor(ab.minY/cell)-1;y<=Math.floor(ab.maxY/cell)+1;y++)
            for(const b of buckets.get(key(x,y))||[])if(b!==a)candidates.add(b);
        for(const shelf of this.shelves.values()){
          if((a.kind==='egg'||a.kind==='gift')&&a.interactsCards===false)continue;
          if(ab.maxX<shelf.x||ab.minX>shelf.x+shelf.w||ab.maxY<shelf.y-Math.max(70,shelf.depth+8)||ab.minY>shelf.y+shelf.h)continue;
          if(a.containerShelfNode===shelf.node){
            // A deliberate drop INSIDE a HA card uses the card as a bounded
            // container, not as a solid object to be teleported out of.
            for(const wall of fxCardInteriorWalls(shelf))candidates.add(wall);
          }else candidates.add(fxShelfShape(shelf,this,ab.minX,ab.maxX));
        }
        if(ab.maxY>this.h-70)candidates.add(fxFloorShape(this,ab.minX,ab.maxX));
        if(pointer&&ab.maxX>=pointer.x-pointer.radius&&ab.minX<=pointer.x+pointer.radius&&
          ab.maxY>=pointer.y-pointer.radius&&ab.minY<=pointer.y+pointer.radius)candidates.add(pointer);
        for(const b of candidates){
          if(b._ruptured||b._physId&&b._physId<a._physId&&activeSet.has(b))continue;
          const bb=fxBodyBounds(b,this);
          if(!fxAABBOverlap(ab,bb))continue;
          const hit=fxContactOf(a,b,this);if(!hit)continue;
          const approaching=(b.vx-a.vx)*hit.nx+(b.vy-a.vy)*hit.ny;
          if(b.rest&&b.kind!=='shelf'&&b.kind!=='floor'&&b.kind!=='pointer'&&approaching< -8)
            this.wakeDecoration(b,0,0,0);
          fxCorrectPenetration(a,b,hit);
          const impact=fxImpulse(a,b,hit,Math.max(a.wet||0,b.wet||0,(['rain','mix'].includes(this.effect)?Math.min(1,this.config.intensity/100):0)));
          if(impact>0){
            if(hit.ny>.4&&(b.kind==='shelf'||b.kind==='floor'))this.compressSnowUnderBody(a,b,impact);
            if((a.kind==='balloon'||a.kind==='foil')&&impact>240)this.ruptureBalloon(a,'impact');
            if((b.kind==='balloon'||b.kind==='foil')&&impact>240)this.ruptureBalloon(b,'impact');
            const brittle=body=>(body.kind==='egg'||body.kind==='gift'&&body.origin==='christmas');
            const solid=body=>['shelf','floor','card-boundary'].includes(body.kind);
            if(brittle(a)&&solid(b)&&a.fallDistance>40&&impact>45)this.shatterDecoration(a);
            if(brittle(b)&&solid(a)&&b.fallDistance>40&&impact>45)this.shatterDecoration(b);
          }
          if(hit.ny>.48&&(b.kind==='floor'||b.kind==='shelf'||b.kind==='card-boundary'||b.y>a.y)){
            a.lastSupport=b;a._contactNow=true;
            if((b.kind==='shelf'||b.kind==='floor')&&(a.kind==='egg'||a.kind==='gift')){
              if(b.kind==='shelf')a.snowAtLanding=fxSnowHeightAt(b.shelf,a.x);
              else a.snowAtLanding=this.snowline?.[fxClamp(Math.round(a.x/8),0,(this.snowline?.length||1)-1)]||0;
            }
          }
          if(hit.ny<-.48&&a.y>b.y&&activeSet.has(b)){
            b.lastSupport=a;b._contactNow=true;
          }
        }
      }
    }
    for(const b of active){
      if(b._ruptured)continue;
      if(b.kind==='gift'||b.kind==='egg'){
        // Heavier cardboard presents exhibit rolling resistance on contact;
        // without it an edge can spin indefinitely with near-zero tip speed.
        if(b.kind==='gift'&&b._contactNow){
          b.omega=fxClamp(b.omega*Math.exp(-18*h),-2.4,2.4);
          const solid=b.lastSupport;
          if(solid&&['floor','shelf','card-boundary'].includes(solid.kind)){
            // Low restitution and high rolling resistance of a landed box.
            // Remove the normal penetration velocity, not lateral wind impulse.
            b.vy=Math.min(9,b.vy);
            if(Math.abs(b.vx)<70)b.vx*=Math.exp(-11*h);
          }
        }
        // Stable contacts need not be penetrating at each substep. This <=0.8px
        // is only a sleep-stability tolerance, NEVER a collision margin.
        if(!b._contactNow&&b.lastSupport&&Math.abs(b.vy)<19){
          const box=fxBodyBounds(b,this),sup=b.lastSupport;
          let top=null,left=-Infinity,right=Infinity;
          if(sup.kind==='floor')top=this.h-3-(this.config.bottom_edge_effects?this.snowline?.[fxClamp(Math.round(b.x/8),0,(this.snowline?.length||1)-1)]||0:0);
          else if(sup.kind==='shelf'&&sup.shelf){top=fxShelfYAt(sup.shelf,b.x);if(top!==null)top-=fxSnowHeightAt(sup.shelf,b.x);
            left=sup.shelf.x;right=left+sup.shelf.w;}
          else if(sup.kind==='card-boundary'&&sup.shelf){
            const walls=fxCardInteriorWalls(sup.shelf);
            if(walls.some(w=>fxContactOf(b,w,this)))b._contactNow=true;
          }
          else if(sup._rigid&&sup.rest){
            // A rotated bow or egg's minY is NOT a horizontal support plane.
            // Sleep is allowed only if the visible contour actually contacts it.
            if(fxContactOf(b,sup,this))b._contactNow=true;
          }
          if(top!==null&&box.minX<=right&&box.maxX>=left&&Math.abs(box.maxY-top)<.8)b._contactNow=true;
        }
        const slow=Math.abs(b.vx)<13&&Math.abs(b.vy)<19&&Math.abs(b.omega)<.52;
        b.sleepTime=slow&&b._contactNow?b.sleepTime+h:0;
        if(b.sleepTime>.40){
          b.rest=true;b.vx=0;b.vy=0;b.omega=0;
          const support=b.lastSupport;
          b.support=support?.kind==='floor'?'floor':
            support?.kind==='shelf'||support?.kind==='card-boundary'?'shelf':support?'body':null;
          b.node=support?.shelf?.node||support?.node||null;
          b.parent=support&&support._rigid?support:null;
          b.asleepAt=this.t;
          if(b.button)b.button.style.pointerEvents='auto';
          if(this.config.decoration_auto_expire&&!Number.isFinite(b.expiresAt))
            b.expiresAt=this.t+this.random(this.config.decoration_min_age,this.config.decoration_max_age);
        }
      }
      b._contactNow=false;
    }
  }
  ruptureBalloon(b,reason='impact'){
    if(!b||b._ruptured)return;
    b._ruptured=true;
    const foil=b.kind==='foil',color=foil?b.letters?.[0]?.color:b.color;
    this.scatterBalloonPieces(b.x,b.y,color||[236,100,155]);
    this.spawnShardsAt(b.x,b.y,this.config.quality==="low"?140:this.config.quality==="high"?310:225,Array.isArray(color)?`rgb(${color.join(",")})`:"#ec649b");
    for(const patch of b.snowPatches||[]){
      const pos=this.snowPatchWorld(b,patch);
      this.shedBalloonSnow(pos.x,pos.y,patch.mass*2);
    }
    this.pressureWaves.push({x:b.x,y:b.y,force:foil?44:38,radius:100,life:.36,max:.36});
    if(foil)this.nameBalloonGroups=this.nameBalloonGroups.filter(other=>other!==b);
    else this.balloons=this.balloons.filter(other=>other!==b);
  }
  snowPatchWorld(b,p){
    const c=Math.cos(b.theta||0),s=Math.sin(b.theta||0);
    return {x:b.x+p.x*c-p.y*s,y:b.y+p.x*s+p.y*c};
  }
  random(a,b){return a+Math.random()*(b-a);}
  spawnSnow(){
    // Every particle enters across an UPSTREAM viewport edge. Sideways wind
    // injects snow from the opposite horizontal edge in proportion to its
    // horizontal mass flux; without wind it spawns uniformly above the screen.
    // This prevents a top-only source from blowing all particles off-screen
    // before they can cross a card's top edge.
    const vx=this.windActive?(this.gustVelocity||0):0;
    const vy=this.windActive?(this.gustVelocityY||0):0;
    const downward=Math.max(40,76+vy*.27);
    const sideFlux=Math.abs(vx)*Math.max(1,this.h);
    const topFlux=downward*Math.max(1,this.w);
    const sideChance=Math.abs(vx)>18?fxClamp(sideFlux/Math.max(1,sideFlux+topFlux),0,.91):0;
    let x,y;
    if(Math.random()<sideChance){
      x=vx>0?-this.random(3,19):this.w+this.random(3,19);
      y=this.random(-8,Math.max(0,this.h-8));
    }else{
      x=this.random(1,Math.max(1,this.w-1));
      y=-this.random(4,24);
    }
    return {x,y,r:this.random(1.3,3.8),
      vx:this.windActive?vx*.8:0,vy:this.random(40,84),
      phase:this.random(0,7),depth:this.random(.65,1.3),
      interactsCards:Math.random()<FX_CARD_CONTACT_CHANCE.snow};
  }
  precipitationOrigin(fallSpeed,warm=false){
    const vx=this.windActive?this.gustVelocity:0;
    const sideFlux=Math.abs(vx)*Math.max(1,this.h);
    const topFlux=fallSpeed*Math.max(1,this.w);
    const sideChance=Math.abs(vx)>18?fxClamp(sideFlux/Math.max(1,sideFlux+topFlux),0,.76):0;
    if(Math.random()<sideChance)return {
      x:vx>0?-this.random(3,19):this.w+this.random(3,19),
      y:this.random(-12,Math.max(1,this.h-15))};
    return {x:this.random(1,Math.max(1,this.w-1)),
      y:warm?this.random(-this.h,this.h): -this.random(8,80)};
  }
  spawnRain(warm=false){
    const p=FX_RAIN_PROFILE[this.rainProfile]||FX_RAIN_PROFILE.moderate;
    const pos=this.precipitationOrigin(850*p.speed,warm);
    return {x:pos.x,y:pos.y,
      vx:this.windActive?this.gustVelocity*.86:0,
      vy:this.random(480,1040)*p.speed,len:this.random(8,24)*(p.speed*.55+.45),
      a:this.random(.12,.48)*(.65+.35*p.speed),width:this.random(.5,1.5)*Math.max(.35,p.radius),
      interactsCards:Math.random()<FX_CARD_CONTACT_CHANCE.rain};
  }
  spawnMist(){return {x:this.random(-this.w*.5,this.w),y:this.random(-this.h*.2,this.h),r:this.random(110,380),vx:this.random(2,13),vy:this.random(-3,4),alpha:this.random(.015,.07)};}
  spawnDrop(shelf,impactX){
    // Glass droplets do not appear without rain actually hitting this card.
    const profile=FX_RAIN_PROFILE[this.rainProfile]||FX_RAIN_PROFILE.moderate;
    const left=impactX<shelf.x+shelf.w/2;
    const x=left?shelf.x+this.random(3,10):shelf.x+shelf.w-this.random(3,10);
    const r=this.random(1.05,2.7)*profile.radius;
    return {x,y:shelf.y+this.random(2,7),r,vx:0,vy:0,age:0,
      hold:this.random(1.3,4.2)/(profile.speed*.5+.5),trail:[],stuck:true,card:shelf.node};
  }
  spawnHail(warm=false){
    const {x,y}=this.precipitationOrigin(510,warm),r=this.random(1.7,4.4);
    return {x,y,r,vx:this.windActive?this.gustVelocity*.62:0,
      vy:this.random(300,560),bounces:0,interactsCards:Math.random()<FX_CARD_CONTACT_CHANCE.hail};
  }
  ensureEntityRegistry(){
    const conn=this.hass?.connection;
    if(!conn||typeof conn.sendMessagePromise!=="function")return;
    if(this.registryConnection!==conn){this.registryConnection=conn;this.registryRequested=false;this.registryLast=0;this.registryEntities=[];}
    if(this.registryRequested||(this.registryLast>0&&performance.now()-this.registryLast<120000))return;
    this.registryRequested=true;this.registryLast=performance.now();
    Promise.resolve(conn.sendMessagePromise({type:"config/entity_registry/list_for_display"}))
      .then(result=>{
        if(this.registryConnection!==conn)return;
        const entries=Array.isArray(result?.entities)?result.entities:Array.isArray(result)?result:[];
        this.registryEntities=entries.map(e=>e.ei||e.entity_id).filter(id=>typeof id==="string"&&id.startsWith("weather."));
        this.control?.refreshEntityOptions();
      }).catch(()=>{/* Manual entity ID and hass.states remain available. */})
      .finally(()=>{if(this.registryConnection===conn)this.registryRequested=false;});
  }
  makeParticleSprite(kind){
    const c=document.createElement("canvas");c.width=64;c.height=64;
    const x=c.getContext("2d");const g=x.createRadialGradient(25,23,1,32,32,30);
    if(kind==="water"){
      g.addColorStop(0,"rgba(255,255,255,.82)");g.addColorStop(.24,"rgba(230,246,255,.48)");
      g.addColorStop(.62,"rgba(132,182,218,.22)");g.addColorStop(.83,"rgba(246,254,255,.5)");g.addColorStop(1,"rgba(205,228,248,0)");
    }else{
      g.addColorStop(0,"rgba(255,255,255,.97)");g.addColorStop(.19,"rgba(252,255,255,.9)");
      g.addColorStop(.46,"rgba(229,247,255,.38)");g.addColorStop(1,"rgba(229,247,255,0)");
    }
    x.fillStyle=g;x.fillRect(0,0,64,64);return c;
  }
  // Subscribe to a changing template in Home Assistant Core, not the browser clock.
  // now() respects the timezone configured on the Home Assistant server and updates each minute.
  ensureServerClock(){
    const conn=this.hass?.connection;
    if(this.clockConn===conn&&this.clockUnsub)return;
    if(this.clockPending&&this.clockConn===conn)return;
    if(!conn||typeof conn.subscribeMessage!=="function"){
      if(this.clockConn&&this.clockConn!==conn)this.detachServerClock();
      return;
    }
    if(performance.now()-this.clockFailedAt<15000)return;
    this.detachServerClock();
    this.clockConn=conn;this.clockPending=true;
    const generation=++this.clockGeneration;
    Promise.resolve(conn.subscribeMessage(message=>{
      if(generation!==this.clockGeneration)return;
      const clock=fxParseServerClock(message?.result);
      if(!clock)return;
      this.serverClock=clock;this.serverClockAt=performance.now();
      this.selectHoliday();this.ensureLoop();this.control?.refreshStatus();this.control?.refreshBirthdayList();
    },{type:"render_template",template:"{{ now().strftime('%Y-%m-%d %H:%M') }}"}))
      .then(unsub=>{
        if(generation!==this.clockGeneration){try{unsub?.();}catch{}return;}
        this.clockUnsub=typeof unsub==="function"?unsub:null;this.clockPending=false;
      }).catch(error=>{
        if(generation!==this.clockGeneration)return;
        this.clockPending=false;this.clockConn=null;this.serverClock=null;
        this.clockFailedAt=performance.now();this.selectHoliday();
        console.warn("[Weather FX] Home Assistant server-time subscription failed",error);
      });
  }
  detachServerClock(){
    this.clockGeneration++;
    try{this.clockUnsub?.();}catch{}
    this.clockUnsub=null;this.clockConn=null;this.clockPending=false;
    this.serverClock=null;this.serverClockAt=0;
  }
  selectHoliday(){
    if(this.serverClockAt&&performance.now()-this.serverClockAt>180000)this.serverClock=null;
    let mode="off",valentine=false;
    if(this.config.test_mode){
      // All test animations are opt-in, independent from weather and calendar.
      mode=this.config.test_holidays[0]||"off";
      valentine=mode==="valentine";
    }else if(this.config.holiday_enabled){
      mode=fxHolidayForClock(this.serverClock);
      if(mode==="fireworks"&&!this.config.holiday_fireworks)mode="off";
      if(mode==="christmas"&&!this.config.holiday_gifts)mode="off";
      if(mode==="easter"&&!this.config.holiday_eggs)mode="off";
      if(mode==="valentine"&&!this.config.holiday_valentine)mode="off";
      valentine=mode==="valentine";
    }
    this.selectBirthday();
    if(this.holidayMode===mode&&this.holidayValentine===valentine)return;
    this.holidayMode=mode;this.holidayValentine=valentine;
    // Clear old objects immediately on deselection; no ghost holiday animation.
    this.fireworks=[];this.fireSparks=[];this.fireBursts=[];this.hearts=[];this.nextFirework=0;
    this.santa=null;this.bunny=null;this.clearGifts("christmas");this.clearEggs();this.domDirty=true;
    this.nextOrnament=this.t+.5;this.nextEgg=this.t+.5;
    if(valentine)this.nextHeart=this.t+.08;
  }
  selectBirthday(){
    if(this.serverClockAt&&performance.now()-this.serverClockAt>180000)this.serverClock=null;
    const testing=this.config.test_mode;
    // Birthdays have their own switch and are independent of seasonal holidays.
    const enabled=testing?this.config.birthday_test:this.config.birthday_enabled;
    // Avoid temporarily resurrecting birthdays deleted on another device from
    // an outdated local cache while the central HA store is still connecting.
    const centralReady=!!this.birthdayOwnerId&&this.birthdayStoreStatus==="connected";
    const auto=!testing&&enabled&&centralReady?fxBirthdayMatches(this.serverClock,this.config.birthdays):[];
    const demo=testing&&this.config.birthday_test;
    const matches=demo?this.config.birthdays.slice(0,3):auto;
    const active=enabled&&(demo||matches.length>0);
    const names=matches.map(b=>b.name).filter(Boolean);
    const dateKey=this.serverClock?`${this.serverClock.year}-${this.serverClock.month}-${this.serverClock.day}`:"unavailable";
    const key=active?`${demo?"demo":dateKey}:${matches.map(b=>b.id).join(",")}:${this.language}:${this.config.birthday_letter_balloons}`:"";
    this.birthdayNames=names;
    if(key===this.birthdayKey&&active===this.birthdayActive){
      // A stale saved scene may still contain balloons although there is no
      // current birthday; clear them, never resume an old test celebration.
      if(!active&&(this.balloons.length||this.nameBalloonGroups.length||this.balloonFragments.length)){
        this.balloons=[];this.nameBalloonGroups=[];this.balloonFragments=[];
      }
      return;
    }
    this.birthdayKey=key;this.birthdayActive=active;
    this.birthdayAge=0;this.nextBalloon=0;this.nextConfetti=0;this.nextBirthdayGift=0;
    this.balloons=[];this.balloonFragments=[];this.nameBalloonGroups=[];
    if(!active)this.clearGifts("birthday");
    if(active){
      // A restrained initial mix leaves room for independent later spawns.
      const cap=this.config.birthday_balloon_count;
      const regularInitial=Math.min(cap,Math.max(0,Math.min(3,Math.ceil(cap*.46))));
      for(let i=0;i<regularInitial;i++)this.spawnBirthdayBalloon(true,i);
      // No additional particle celebration: only stringless balloons.
      if(this.config.birthday_letter_balloons)this.spawnNameBalloons(names);
    }
  }
  spawnBirthdayBalloon(initial=false,index=0){
    if(this.balloons.length+this.nameBalloonGroups.length>=this.config.birthday_balloon_count)return false;
    const colors=[[246,80,113],[62,192,241],[253,197,72],[154,96,226],[83,202,132],[249,135,65],[234,113,196]];
    const color=colors[Math.floor(this.random(0,colors.length))];
    const r=this.random(17,30);
    this.balloons.push({x:this.random(24,Math.max(25,this.w-24)),
      y:initial?this.random(this.h*.16,this.h+50):this.h+r+this.random(0,90),
      vx:0,vy:this.random(14,32),phase:this.random(0,6.3),r,color,age:0,ratio:this.random(.88,1.08),glint:this.random(.7,1.12),snow:0});
    return true;
  }
  birthdayBalloonSprite(color){
    const key=color.join(",");
    if(!this.balloonCache)this.balloonCache=new Map();
    if(this.balloonCache.has(key))return this.balloonCache.get(key);
    const c=document.createElement("canvas");c.width=150;c.height=194;
    const g=c.getContext("2d");
    const r=66,x=75,cy=82,rgba=color.join(",");
    g.save();g.beginPath();
    g.moveTo(x,171);
    g.bezierCurveTo(x-16,151,x-62,116,x-62,76);
    g.bezierCurveTo(x-62,29,x-35,9,x,9);
    g.bezierCurveTo(x+35,9,x+62,29,x+62,76);
    g.bezierCurveTo(x+62,116,x+16,151,x,171);g.closePath();
    const fill=g.createRadialGradient(50,42,3,80,89,93);
    fill.addColorStop(0,`rgba(${rgba},1)`);
    fill.addColorStop(.52,`rgba(${rgba},.96)`);
    fill.addColorStop(.84,`rgba(${color.map(v=>Math.round(v*.70)).join(",")},.91)`);
    fill.addColorStop(1,`rgba(${color.map(v=>Math.round(v*.48)).join(",")},.90)`);
    g.fillStyle=fill;g.fill();
    g.strokeStyle="rgba(21,27,42,.22)";g.lineWidth=1.35;g.stroke();
    g.clip();
    // Narrow studio reflection + broad bounced light create glossy volume.
    const shine=g.createRadialGradient(42,43,1,44,47,45);
    shine.addColorStop(0,"rgba(255,255,255,.92)");shine.addColorStop(.25,"rgba(255,255,255,.55)");shine.addColorStop(.72,"rgba(255,255,255,.08)");shine.addColorStop(1,"rgba(255,255,255,0)");
    g.save();g.translate(44,55);g.rotate(-.25);g.scale(.67,1.12);g.fillStyle=shine;
    g.beginPath();g.ellipse(0,0,35,48,0,0,Math.PI*2);g.fill();g.restore();
    const bounce=g.createLinearGradient(113,44,130,133);
    bounce.addColorStop(0,"rgba(255,255,255,.03)");bounce.addColorStop(.52,"rgba(255,255,255,.13)");bounce.addColorStop(1,"rgba(255,255,255,.01)");
    g.fillStyle=bounce;g.fillRect(96,28,40,120);g.restore();
    g.fillStyle=`rgb(${rgba})`;g.beginPath();g.moveTo(x,167);g.lineTo(x-7,181);g.quadraticCurveTo(x,188,x+7,181);g.closePath();g.fill();
    g.strokeStyle="rgba(30,40,58,.28)";g.lineWidth=1;g.stroke();
    this.balloonCache.set(key,c);return c;
  }
  // The canvas itself is pointer-transparent. Hit detection runs in capture
  // before the underlying Home Assistant card receives a pointer event.
  popBalloonAt(x,y){
    if(!this.birthdayActive||!this.active())return false;
    for(const b of [...this.nameBalloonGroups,...this.balloons].reverse()){
      if(!b.kind)b.kind=b.letters?'foil':'balloon';
      if(!b._rigid)fxInitDynamic(b,this);
      if(!fxPointInBody(x,y,b,this))continue;
      this.ruptureBalloon(b,'click');this.ensureLoop();return true;
    }
    return false;
  }
  popInteractiveAt(x,y,pointerType='mouse'){
    if(this.popBalloonAt(x,y))return true;
    if(!this.active())return false;
    // Mouse clicks break frost immediately; on touch devices wait for the
    // pointerup confirmation so a scrolling finger never destroys crystals.
    if(pointerType!=='touch'&&this.shatterFrostAt(x,y,false))return true;
    for(const body of this.allDecorations()){
      if(Math.hypot(body.x-x,body.y-y)<Math.max(body.w,body.h)*.68){this.shatterDecoration(body);return true;}
    }
    for(let i=this.hearts.length-1;i>=0;i--){
      const h=this.hearts[i];if(Math.hypot(h.x-x,h.y-y)>h.r*1.28)continue;
      this.hearts.splice(i,1);this.spawnShardsAt(x,y,95,"#f55a9d");return true;
    }
    for(let i=this.fireworks.length-1;i>=0;i--){
      const r=this.fireworks[i];if(Math.hypot(r.x-x,r.y-y)>18)continue;
      this.fireworks.splice(i,1);this.explodeRocket(r);return true;
    }
    return false;
  }
  spawnShardsAt(x,y,n,color){
    for(let i=0;i<n;i++){
      const a=this.random(0,Math.PI*2),speed=this.random(35,220);
      this.shards.push({x,y,vx:Math.cos(a)*speed+this.gustVelocity*.28,vy:Math.sin(a)*speed-28,
        spin:this.random(-9,9),rot:this.random(0,6.3),life:this.random(.4,1.1),max:1.1,size:this.random(.5,3),color});
    }
    if(this.shards.length>1150)this.shards.splice(0,this.shards.length-1150);
  }
  // Every letter is its own body; never create words, ordered rows or names.
  spawnNameBalloons(names=[]){
    this.nameBalloonGroups=[];
    this.letterQueue=Array.from(names.join(" ").toLocaleUpperCase("de-DE")).filter(c=>/[A-ZÄÖÜ]/.test(c));
    if(!this.letterQueue.length)this.letterQueue=Array.from("HAPPY");
    this.nextLetterIndex=0;
    this.nextFoilBalloon=this.t+this.random(.35,2.1);
    // Latex and foil balloons consume the SAME simultaneous slots.
    const remaining=Math.max(0,this.config.birthday_balloon_count-this.balloons.length);
    for(let i=0;i<Math.min(2,remaining);i++)this.spawnFoilBalloon(true);
  }
  spawnFoilBalloon(initial=false){
    if(this.balloons.length+this.nameBalloonGroups.length>=this.config.birthday_balloon_count)return false;
    const palette=[[250,86,124],[83,183,243],[255,197,72],[162,108,236],[74,211,149],[246,136,68],[235,112,206]];
    const queue=this.letterQueue?.length?this.letterQueue:["A"];
    const glyph=queue[(this.nextLetterIndex++||0)%queue.length];
    const letter={glyph,popped:false,phase:this.random(0,Math.PI*2),
      color:palette[Math.floor(this.random(0,palette.length))],hit:null,
      dx:0,dy:0,vx:0,vy:this.random(5,25),snow:0};
    this.nameBalloonGroups.push({letters:[letter],x:this.random(35,Math.max(36,this.w-35)),
      y:initial?this.random(80,this.h+80):this.h+this.random(80,170),
      phase:this.random(0,Math.PI*2),index:Math.floor(this.random(0,3)),
      speed:this.random(.75,1.3)});
    return true;
  }
  // Draw each foil letter once at full resolution; reuse the raster on all
  // subsequent animation frames. The letter SHAPE itself is inflated.
  birthdayLetterSprite(letter,color){
    const key=letter+":"+color.join(",");
    const hit=this.letterBalloonSprites.get(key);
    if(hit)return hit;
    const canvas=document.createElement("canvas");canvas.width=192;canvas.height=212;
    const ctx=canvas.getContext("2d");
    const rgb=color.join(","),dark=color.map(n=>Math.round(n*.47)).join(","),light=color.map(n=>Math.round(n+(255-n)*.70)).join(",");
    ctx.font='900 150px "Arial Black","Arial Rounded MT Bold",system-ui,sans-serif';
    ctx.textAlign="center";ctx.textBaseline="middle";
    const draw=(y,max)=>ctx.fillText(letter,96,y,max);
    const outline=(y,max)=>ctx.strokeText(letter,96,y,max);
    ctx.save();ctx.shadowColor="rgba(18,23,39,.33)";ctx.shadowBlur=8;ctx.shadowOffsetY=5;
    ctx.lineJoin="round";ctx.lineWidth=15;ctx.strokeStyle=`rgba(${dark},.9)`;outline(101,154);ctx.restore();
    const fill=ctx.createLinearGradient(0,15,155,185);
    fill.addColorStop(0,`rgb(${light})`);fill.addColorStop(.21,`rgb(${rgb})`);
    fill.addColorStop(.48,`rgb(${dark})`);fill.addColorStop(.59,`rgb(${light})`);
    fill.addColorStop(.70,`rgb(${rgb})`);fill.addColorStop(1,`rgb(${dark})`);
    ctx.fillStyle=fill;draw(101,154);
    // Fine seams create a metallic inflatable foil edge, not flat letter text.
    ctx.save();ctx.lineJoin="round";ctx.lineWidth=3.1;ctx.strokeStyle="rgba(255,255,255,.50)";
    ctx.translate(-1.4,-2.5);outline(101,154);ctx.restore();
    ctx.save();ctx.globalCompositeOperation="source-atop";
    const glare=ctx.createLinearGradient(14,32,158,142);
    glare.addColorStop(0,"rgba(255,255,255,.60)");glare.addColorStop(.26,"rgba(255,255,255,.02)");
    glare.addColorStop(.59,"rgba(255,255,255,.40)");glare.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=glare;ctx.fillRect(7,15,178,180);ctx.restore();
    // Attach the visible metallic tab to a real opaque bottom stroke of each
    // LETTER (e.g. C, J, Q, W have different lowest opaque x positions).
    const alpha=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let lastY=0,lastX=96,distance=Infinity;
    for(let y=70;y<canvas.height-12;y++)for(let x=15;x<canvas.width-15;x++){
      if(alpha[(y*canvas.width+x)*4+3]<205)continue;
      const d=Math.abs(x-96);
      if(y>lastY||y===lastY&&d<distance){lastY=y;lastX=x;distance=d;}
    }
    const tabY=Math.min(canvas.height-7,lastY+6);
    ctx.fillStyle=`rgb(${dark})`;ctx.beginPath();ctx.roundRect(lastX-4,lastY-1,8,tabY-lastY+3,2);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(lastX,tabY-2,1.3,0,Math.PI*2);ctx.stroke();
    canvas.fxKnot={x:lastX,y:tabY+2};
    this.letterBalloonSprites.set(key,canvas);
    if(this.letterBalloonSprites.size>160)this.letterBalloonSprites.delete(this.letterBalloonSprites.keys().next().value);
    return canvas;
  }
  scatterBalloonPieces(x,y,color){
    for(let j=0;j<12;j++){
      const angle=Math.PI*2*j/12+this.random(-.2,.2),speed=this.random(44,145);
      this.balloonFragments.push({x,y,vx:Math.cos(angle)*speed+this.gustVelocity*.35,vy:Math.sin(angle)*speed-16,
        life:this.random(.36,.86),max:.86,rot:this.random(0,6.28),spin:this.random(-8,8),color,sz:this.random(3,8)});
    }
    if(this.balloonFragments.length>180)this.balloonFragments.splice(0,this.balloonFragments.length-180);
  }
  drawNameBalloons(ctx,dt){
    for(const group of this.nameBalloonGroups){
      const p=group.letters[0];if(p.popped)continue;
      p.hit={x:group.x,y:group.y,size:group.w||fxClamp(Math.min(72,this.w*.18),25,72)};

      ctx.save();ctx.translate(group.x,group.y);ctx.rotate(group.theta||0);
      ctx.drawImage(this.birthdayLetterSprite(p.glyph,p.color),-group.w*.53,-group.h*.576,group.w,group.h);
      this.paintBodySnow(ctx,group);
      ctx.restore();
    }
  }
  drawBirthday(ctx,dt){
    if(!this.birthdayActive)return;
    const intensity=this.config.intensity/100;
    ctx.save();ctx.globalAlpha=intensity;
    this.birthdayAge+=dt;
    if(this.t>=this.nextBalloon){this.spawnBirthdayBalloon();this.nextBalloon=this.t+this.random(.6,1.3)/Math.max(.08,this.config.intensity/100);}
    if(this.config.birthday_letter_balloons&&this.t>=(this.nextFoilBalloon||0)){
      this.spawnFoilBalloon();this.nextFoilBalloon=this.t+this.random(.55,3.8)/Math.max(.08,this.config.intensity/100);
    }


    // Rendering reads the same positions and angles as the shared physical solver.
    for(const b of this.balloons){
      b.age+=dt;

      ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.theta||0);
      const r=b.r;
      ctx.save();ctx.scale(b.ratio,1);
      ctx.drawImage(this.birthdayBalloonSprite(b.color),-r*1.12,-r*1.79,r*2.24,r*3.17);
      ctx.restore();
      // Snow patches already use physical local coordinates including ratio;
      // scaling them with the balloon image again would produce an air gap.
      this.paintBodySnow(ctx,b);
      ctx.restore();
    }
    const remaining=[];
    for(const f of this.balloonFragments){
      f.life-=dt;if(f.life<=0)continue;
      f.vy+=210*dt;f.x+=(f.vx+this.gustVelocity*.37)*dt;f.y+=f.vy*dt;f.rot+=f.spin*dt;
      if(f.x+f.sz<0||f.x-f.sz>this.w||f.y+f.sz<0||f.y-f.sz>this.h)continue;
      ctx.save();ctx.globalAlpha=intensity*fxClamp(f.life/.52,0,1);ctx.translate(f.x,f.y);ctx.rotate(f.rot);
      ctx.fillStyle=`rgb(${f.color.join(",")})`;ctx.beginPath();ctx.moveTo(-f.sz,0);ctx.quadraticCurveTo(0,-f.sz*.8,f.sz,-f.sz*.3);ctx.lineTo(f.sz*.25,f.sz);ctx.closePath();ctx.fill();ctx.restore();
      remaining.push(f);
    }
    this.balloonFragments=remaining;
    if(this.config.birthday_letter_balloons&&this.nameBalloonGroups.length)this.drawNameBalloons(ctx,dt);
    // Birthday display deliberately consists only of balloons, with no banner or confetti.
    ctx.restore();
  }
  clearGifts(origin=null){
    const removed=this.gifts.filter(entry=>!origin||entry.origin===origin);
    this.gifts=origin?this.gifts.filter(entry=>entry.origin!==origin):[];
    for(const entry of removed){entry.button?.remove();this.releaseDependents(entry);}
  }
  clearEggs(){
    const removed=this.eggs;this.eggs=[];
    for(const entry of removed){entry.button?.remove();this.releaseDependents(entry);}
  }
  // Wake every dependent in the same stack. Support is an actual relationship,
  // not a frozen y coordinate, so removing one egg or present releases all above.
  releaseDependents(removed){
    // Build the support graph once. Large piles (up to 900 decorations) need
    // linear-time invalidation rather than rescanning the entire scene per tier.
    const byParent=new Map();
    for(const body of this.allDecorations()){
      if(!body.rest||!body.parent)continue;
      if(!byParent.has(body.parent))byParent.set(body.parent,[]);
      byParent.get(body.parent).push(body);
    }
    const pending=[removed];
    for(let i=0;i<pending.length;i++){
      for(const body of byParent.get(pending[i])||[]){
        body.rest=false;body.support=null;body.parent=null;body.node=null;
        body.snowAtLanding=0;body.vy=Math.max(26,body.vy||0);
        body.vx=body.vx||0;
        body.spin=body.spin||0;body.omega=body.spin;
        pending.push(body);
      }
    }
    if(pending.length>1)this.ensureLoop();
  }
  wakeDecoration(body,impulseX=0,impulseY=15,spin=0){
    if(!body?.rest)return;
    body.rest=false;body.support=null;body.node=null;body.parent=null;
    body.snowAtLanding=0;body.vx=fxClamp(body.vx+impulseX,-230,230);
    body.vy=fxClamp(body.vy+impulseY,-90,240);
    body.spin=fxClamp(body.spin+spin,-4,4);body.omega=body.spin;
    this.releaseDependents(body);
  }
  // Gusts move light round eggs before heavy square parcels. Sleeping bodies
  // receive no normal per-frame gravity work; the support graph wakes only when
  // a strong gust makes an actual support invalid or a supporting item is removed.
  applyWindToDecorations(dt,objects){
    if(!this.windActive&&!this.santa)return;
    for(const body of objects){
      if(!body.rest)continue;
      const air=this.flowAt(body.x,body.y,body),v=Math.abs(air.x);
      // Higher static friction for boxes, lower rolling resistance for eggs.
      const threshold=body.kind==='egg'?(this.storm?55:85):(this.storm?128:215);
      if(v<=threshold)continue;
      this.wakeDecoration(body,Math.sign(air.x)*(v-threshold)*.48,0,
        Math.sign(air.x)*(body.kind==='egg'?.8:.25));
    }
  }
  // Is the landing point stable enough to sleep? Egg/egg and gift/egg
  // contacts are curved, unlike gift/gift planar contact. High eccentricity
  // generates lateral impulse instead of freezing a floating stack.
  stableLanding(body,contact,neighbors){
    if(contact.type==="floor")return {ok:true,side:0};
    if(contact.type==="shelf"){
      const shelf=contact.shelf,x=body.x;
      const yl=fxShelfYAt(shelf,x-3),yr=fxShelfYAt(shelf,x+3);
      const slope=yl!==null&&yr!==null?(yr-yl)/6:0;
      const edgeGap=Math.min(x-shelf.x,shelf.x+shelf.w-x);
      if(edgeGap<body.w*.36||Math.abs(slope)>(body.kind==="egg"?.55:.95))
        return {ok:false,side:slope?Math.sign(slope):(x<shelf.x+shelf.w/2?-1:1)};
      return {ok:true,side:0};
    }
    const lower=contact.body;
    const dx=body.x-lower.x;
    if(lower.kind==="egg"&&body.kind==="gift"){
      // One small egg is too unstable to support a broad square package;
      // two neighbours that straddle its center can form a stable base.
      const others=neighbors.filter(v=>v!==lower&&v!==body&&v.rest&&v.y>body.y&&
        Math.abs(v.y-lower.y)<body.h*.6&&Math.abs(v.x-body.x)<body.w);
      const broad=others.some(v=>(v.x-body.x)*(lower.x-body.x)<0);
      if(!broad)return {ok:false,side:dx?Math.sign(dx):Math.sign(body.vx)||1};
    }
    if(body.kind==="egg"&&lower.kind==="egg"&&Math.abs(dx)<body.w*.24)
      return {ok:false,side:Math.sign(body.vx)||((body.id%2)*2-1)};
    if(body.kind==="gift"&&lower.kind==="gift"&&Math.abs(dx)>lower.w*.45)
      return {ok:false,side:Math.sign(dx)};
    if(body.kind==="egg"&&lower.kind==="gift"&&Math.abs(dx)>lower.w*.45)
      return {ok:false,side:Math.sign(dx)};
    return {ok:true,side:0};
  }
  resolveLandingImpulse(body,contact,neighbors){
    const stable=this.stableLanding(body,contact,neighbors);
    const speed=Math.max(0,body.vy);
    // Eggs have a small one-time rebound before settling; boxes barely bounce.
    const bounce=body.kind==="egg"&&body.impacts===0&&speed>135;
    if(stable.ok&&!bounce){this.settleDecoration(body,contact);return;}
    body.impacts++;
    body.y=contact.type==="body"?contact.body.y-contact.separation-1:
      contact.y-body.h*.5-1;
    if(bounce&&stable.ok){body.vy=-Math.min(54,speed*body.restitution);body.vx*=.82;return;}
    const direction=stable.side||Math.sign(body.vx)||((body.id%2)*2-1);
    body.vx=fxClamp(body.vx+direction*(body.kind==="egg"?90:70),-180,180);
    body.vy=-Math.min(32,speed*body.restitution+9);
    body.spin=fxClamp(body.spin+direction*(body.kind==="egg"?1.8:.9),-3.5,3.5);
    body.unstableHits++;
  }
  shatterDecoration(body){
    if(!body||body._shattered)return;
    body._shattered=true;body._ruptured=true;
    const x=body.x,y=body.y;
    const count=this.config.quality==="low"?160:this.config.quality==="high"?390:290;
    const palette=body.kind==="egg"?["#ffe1a0","#fca7cf","#b0e5ff","#edfc9c","#e8baf9"]:
      ["#ffe7c0","#ff8eac","#7adefc","#daf8a8","#ecd5ff"];
    for(let i=0;i<count;i++){
      const angle=Math.random()*Math.PI*2,speed=this.random(35,270);
      this.shards.push({x,y,vx:Math.cos(angle)*speed+this.gustVelocity*.23,vy:Math.sin(angle)*speed-34,
        spin:this.random(-12,12),rot:this.random(0,6.3),life:this.random(.45,1.4),max:1.4,
        size:this.random(.5,3.8),color:palette[Math.floor(this.random(0,palette.length))]});
    }
    if(this.shards.length>1150)this.shards.splice(0,this.shards.length-1150);
    this.removeDecoration(body);this.ensureLoop();
  }
  drawShards(ctx,dt){
    if(!this.shards.length)return;
    const keep=[];
    for(const p of this.shards){
      p.life-=dt;if(p.life<=0)continue;
      const air=this.flowAt(p.x,p.y);
      p.vx+=(air.x-p.vx)*Math.min(1,dt*2.3);p.vy+=380*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.spin*dt;
      if(p.y>this.h+10||p.x< -20||p.x>this.w+20)continue;
      ctx.save();ctx.globalAlpha=Math.min(.93,p.life/.5)*this.config.intensity/100;ctx.translate(p.x,p.y);ctx.rotate(p.rot);
      ctx.fillStyle=p.color;
      if(p.ice){
        // Angular translucent ice fragments rather than confetti squares.
        ctx.beginPath();ctx.moveTo(-p.size*.7,-p.size*.55);
        ctx.lineTo(p.size*.75,-p.size*.2);
        ctx.lineTo(p.size*.18,p.size*.85);ctx.closePath();ctx.fill();
        ctx.strokeStyle='rgba(236,251,255,.55)';ctx.lineWidth=.45;ctx.stroke();
      }else ctx.fillRect(-p.size*.5,-p.size*.5,p.size*1.1,p.size*.7);
      ctx.restore();keep.push(p);
    }
    this.shards=keep;
  }
  removeDecoration(body,automatic=false){
    if(!body)return;
    const list=body.kind==="egg"?"eggs":"gifts";
    if(!this[list].includes(body))return;
    this[list]=this[list].filter(v=>v!==body);
    if(automatic&&body.button){
      const button=body.button;
      button.style.pointerEvents="none";
      button.style.transition="opacity 320ms ease";
      button.style.opacity="0";
      setTimeout(()=>button.remove(),360);
    }else body.button?.remove();
    this.releaseDependents(body);
    this.ensureLoop();
  }
  expireDecorations(){
    if(!this.config.decoration_auto_expire)return 0;
    let removed=0;
    // Sparse independent random deadlines avoid simultaneous disappearance.
    // At most eight removals per frame bound cascading reflow on busy screens.
    for(const body of this.allDecorations()){
      if(removed>=8)break;
      if(body.rest&&Number.isFinite(body.expiresAt)&&body.expiresAt<=this.t){
        this.removeDecoration(body,true);
        removed++;
      }
    }
    return removed;
  }
  testDecorationCollapse(){
    const settled=this.allDecorations().filter(b=>b.rest);
    const supporting=settled.find(b=>settled.some(other=>other.parent===b));
    const candidate=supporting||settled[0];
    if(!candidate)return false;
    this.removeDecoration(candidate);
    return true;
  }
  makeDecoration(kind,remove){
    const button=document.createElement("button");button.type="button";
    button.className=`fx-${kind}`;
    button.setAttribute("aria-label",FX_TRANSLATIONS[this.language][kind==="egg"?"eggRemove":"giftRemove"]);
    Object.assign(button.style,{position:"absolute",left:"0",top:"0",display:"grid",placeItems:"center",pointerEvents:"none",
      border:"0",padding:"0",background:"transparent",cursor:"pointer",appearance:"none",touchAction:"manipulation",filter:"drop-shadow(0 3px 4px #0005)",transformOrigin:"50% 50%"});
    if(kind==="egg"){
      button.style.width="24px";button.style.height="32px";
      const item=(this.giftSerial-1)%8;
      const tile=document.createElement("span");tile.setAttribute("aria-hidden","true");
      Object.assign(tile.style,{width:"24px",height:"32px",display:"block",backgroundImage:`url("${FX_EGGS_URL}")`,
        backgroundSize:"96px 64px",backgroundRepeat:"no-repeat",backgroundPosition:`-${item%4*24}px -${Math.floor(item/4)*32}px`});
      button.appendChild(tile);
    }else{
      const color=["#d8424f","#4492b4","#549a6a","#8a6bb7"][this.giftSerial%4];
      button.style.width="54px";button.style.height="54px";
      button.style.width="42px";button.style.height="46px";
      const hue=[0,135,210,270,42,335][this.giftSerial%6];
      const ball=document.createElement("span");
      Object.assign(ball.style,{display:"block",position:"absolute",left:"1px",bottom:"1px",width:"40px",height:"40px",borderRadius:"50%",
        background:`radial-gradient(circle at 29% 26%,#fffdf9 1%,hsla(${hue},90%,81%,.94) 12%,hsl(${hue},74%,49%) 43%,hsl(${hue},83%,24%) 100%)`,
        boxShadow:"inset -5px -5px 8px #0005,0 1px 3px #0004",border:"1px solid #fff9"});
      const cap=document.createElement("span");
      Object.assign(cap.style,{position:"absolute",left:"16px",top:"0",width:"11px",height:"9px",borderRadius:"3px 3px 1px 1px",background:"linear-gradient(90deg,#9b8a51,#fff5bc,#8e744b)"});
      button.append(ball,cap);
    }
    const covering=document.createElement("span");covering.setAttribute("aria-hidden","true");covering.className="fx-buried-snow";
    Object.assign(covering.style,{position:"absolute",left:"1px",right:"1px",bottom:"0",height:"0px",display:"none",pointerEvents:"none",borderRadius:"48% 48% 26% 26%",background:"linear-gradient(180deg,rgba(255,255,255,.97),rgba(228,243,250,.97))",boxShadow:"0 -2px 3px rgba(255,255,255,.45)"});
    button.appendChild(covering);
    button.addEventListener("pointerdown",e=>e.stopPropagation());
    button.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();remove();});
    this.giftLayer.appendChild(button);return button;
  }
  shelfCandidates(){
    return [...this.shelves.values()].filter(s=>s.w>95&&s.x+15<this.w&&s.x+s.w>15&&s.y>45&&s.y<this.h-35);
  }
  allDecorations(){return [...this.eggs,...this.gifts].sort((a,b)=>a.id-b.id);}
  // Shared 2-D gravity model for eggs and gifts: a single collision domain
  // prevents both egg-egg and egg-gift intersections. An existing item may
  // support the next one, giving stable bounded-height stacks.
  addDecoration(kind,x,y,origin="christmas"){
    const eggs=kind==="egg";
    if(eggs&&(!this.config.holiday_eggs||this.eggs.length>=this.config.holiday_egg_count))return false;
    const limit=origin==="birthday"?this.config.birthday_gift_count:this.config.holiday_gift_count;
    if(!eggs&&((origin==="birthday"?!this.config.birthday_enabled:!this.config.holiday_gifts)||
       this.gifts.filter(g=>g.origin===origin).length>=limit||
       this.gifts.length>=Math.max(this.config.holiday_gift_count,this.config.birthday_gift_count)))return false;
    const shelf=this.shelfCandidates()[0];
    if(!Number.isFinite(x))x=shelf?shelf.x+shelf.w*this.random(.2,.8):this.w*this.random(.15,.85);
    if(!Number.isFinite(y))y=shelf?Math.max(-20,shelf.y-95):Math.max(0,this.h*.14);
    ++this.giftSerial;
    const body={kind,origin:eggs?"easter":origin,id:this.giftSerial,x:fxClamp(x,12,this.w-12),y:fxClamp(y,-65,this.h+60),
      w:eggs?24:42,h:eggs?32:46,vx:0,vy:this.random(14,48),
      spin:this.random(-1.6,1.6),angle:this.random(-12,12),rest:false,support:null,node:null,ratio:0,
      parent:null,dx:0,snowAtLanding:0,depth:0,button:null,expiresAt:Infinity,
      mass:eggs?1:2.6,drag:eggs?.75:.34,restitution:eggs?.13:.025,
      interactsCards:Math.random()<.68,fallOriginY:y,fallDistance:0,
      asleepAt:0,impacts:0,unstableHits:0,lastShift:0};
    const inside=[...this.shelves.values()].filter(s=>
      x>s.x+5&&x<s.x+s.w-5&&y>s.y+5&&y<s.y+s.h-5);
    if(inside.length){inside.sort((a,b)=>a.w*a.h-b.w*b.h);
      body.containerShelfNode=inside[0].node;
    }
    body.button=this.makeDecoration(kind,()=>this.shatterDecoration(body));
    this[eggs?"eggs":"gifts"].push(body);
    this.positionDecoration(body);
    this.ensureLoop();
    return true;
  }
  addEgg(x,y){return this.addDecoration("egg",x,y);}
  addGift(x,y,forced=false){return this.addDecoration("gift",x,y,"christmas");}
  addBirthdayGift(x,y){return this.addDecoration("gift",x,y,"birthday");}
  // Effective vertical center distance at first contact. Packages have a
  // flat footprint; eggs have an elliptical silhouette, so two offset eggs
  // can nest beside one another without the rectangular-box air gap.
  decorationContactSeparation(upper,lower){
    const dx=Math.abs(upper.x-lower.x);
    const uw=upper.w*.5,lw=lower.w*.5;
    if(dx>=uw+lw-.25)return null;
    const uh=upper.h*.5,lh=lower.h*.5;
    if(upper.kind!=="egg"&&lower.kind!=="egg")return uh+lh;
    if(upper.kind==="egg"&&lower.kind==="egg"){
      const f=fxClamp(dx/(uw+lw),0,1);
      return (uh+lh)*Math.sqrt(1-f*f);
    }
    // Elliptical underside of an egg resting on a rectangular present, or
    // a present resting on the curved top of an egg.
    if(upper.kind==="egg"){
      const outside=Math.max(0,dx-lw);
      const f=fxClamp(outside/uw,0,1);
      return lh+uh*Math.sqrt(1-f*f);
    }
    const outside=Math.max(0,dx-uw);
    const f=fxClamp(outside/lw,0,1);
    return uh+lh*Math.sqrt(1-f*f);
  }
  settleDecoration(body,surface){
    body.vx=0;body.vy=0;body.spin=0;body.rest=true;body.support=surface.type;
    body.node=surface.shelf?.node||surface.body?.node||null;
    body.parent=surface.body||null;
    body.snowAtLanding=surface.snow||0;
    body.x=fxClamp(body.x,body.w/2,this.w-body.w/2);
    // No deliberately inserted pixel gap: the physical contact point is
    // shared by both objects, with realistic curved egg/egg contact.
    body.y=surface.type==="body"?surface.body.y-surface.separation:surface.y-body.h/2;
    // Final attitude comes from the body's flight angular momentum. A box
    // settles near a face; an egg may rest slightly tilted in a nearby trough.
    if(body.kind==="gift")body.angle=Math.round(body.angle/90)*90+fxClamp((body.angle%90)*.12,-6,6);
    else body.angle=fxClamp(body.angle,-22,22);
    body.asleepAt=this.t;
    body.unstableHits=0;
    if(surface.shelf)body.ratio=fxClamp((body.x-surface.shelf.x)/Math.max(1,surface.shelf.w),.02,.98);
    if(surface.body)body.dx=body.x-surface.body.x;
    if(this.config.decoration_auto_expire&&!Number.isFinite(body.expiresAt))
      body.expiresAt=this.t+this.random(this.config.decoration_min_age,this.config.decoration_max_age);
    body.button.style.pointerEvents="auto";
  }
  // Falling items collide with every solid surface and every resting item,
  // including Easter eggs and presents from either holiday. Contacts are
  // evaluated at the body's center, not by inserting arbitrary 2px padding.
  findDecorationLanding(body,oldBottom,newBottom,nearby=null){
    let best=null;
    for(const shelf of this.shelves.values()){
      if((body.kind==='egg'||body.kind==='gift')&&body.interactsCards===false)continue;
      const edge=fxShelfYAt(shelf,body.x);
      if(edge===null||shelf.y<0||shelf.y>this.h+10)continue;
      const snow=fxSnowHeightAt(shelf,body.x);
      const y=edge-snow;
      if(oldBottom<=y+2&&newBottom>=y-.5&&(!best||y<best.y))best={type:"shelf",shelf,snow,y};
    }
    const others=nearby||this.allDecorations();
    for(const other of others){
      if(other===body||!other.rest)continue;
      const separation=this.decorationContactSeparation(body,other);
      if(separation===null)continue;
      const centerY=other.y-separation;
      const collisionY=centerY+body.h/2;
      if(oldBottom<=collisionY+2&&newBottom>=collisionY-.5&&(!best||collisionY<best.y))
        best={type:"body",body:other,separation,y:collisionY};
    }
    if(!best&&newBottom>=this.h-3)best={type:"floor",y:this.h-3};
    return best;
  }
  positionDecoration(body){
    if(!body.button?.isConnected)return;
    const offscreen=body.x+body.w/2<0||body.x-body.w/2>this.w||body.y+body.h/2<0||body.y-body.h/2>this.h;
    body.button.style.display=offscreen?"none":"grid";
    const transform=`translate3d(${(body.x-body.w/2).toFixed(2)}px,${(body.y-body.h/2).toFixed(2)}px,0) rotate(${body.angle.toFixed(1)}deg)`;
    if(body.lastTransform!==transform){body.button.style.transform=transform;body.lastTransform=transform;}
    const cap=body.button.querySelector(".fx-buried-snow");
    if(cap){
      let cover=0;
      if(body.rest&&body.node){
        const shelf=this.shelves.get(body.node);
        if(shelf){
          const snow=fxSnowHeightAt(shelf,body.x);
          const surface=fxShelfYAt(shelf,body.x);
          const clearance=surface===null?Infinity:Math.max(0,surface-(body.y+body.h/2));
          cover=Math.max(0,snow-clearance);
        }
      }
      if(cover>.8){cap.style.height=`${Math.min(body.h*.82,cover).toFixed(1)}px`;cap.style.display="block";}
      else cap.style.display="none";
    }
    body.button.style.clipPath="none";
  }
  refreshDecorations(live=false){
    for(const body of this.allDecorations()){
      if(body._rigid&&body.rest){
        if(body.support==='shelf'){
          const shelf=this.shelves.get(body.node);
          if(!shelf||!body.node?.isConnected){this.wakeDecoration(body,0,20);continue;}
          const r=live?body.node.getBoundingClientRect():null;
          if(r){
            // Dashboard card transforms carry every resting body by the same translation.
            const dx=r.left-shelf.x,dy=r.top-shelf.y;
            if(Math.abs(dx)+Math.abs(dy)>0.02){body.x+=dx;body.y+=dy;
              this.releaseDependents(body);}
          }
          if(Math.abs(fxSnowHeightAt(shelf,body.x)-(body.snowAtLanding||0))>.9){
            this.wakeDecoration(body,0,8);continue;
          }
        }else if(body.support==='body'&&!body.parent?.rest){this.wakeDecoration(body,0,12);continue;}
      }
      if(body._rigid){body.angle=body.theta*180/Math.PI;body.spin=body.omega;}
      this.positionDecoration(body);
    }
  }
  // Spatial hashing keeps dense piles responsive even at the 300+300+300
  // configuration limits; each falling item examines nearby rest bodies only.
  decorationSpatialIndex(objects,cellWidth=52){
    const grid=new Map();
    for(const body of objects){
      if(!body.rest)continue;
      const bucket=Math.floor(body.x/cellWidth);
      const list=grid.get(bucket)||[];list.push(body);grid.set(bucket,list);
    }
    return {grid,cellWidth};
  }
  decorationNeighbors(index,x){
    const b=Math.floor(x/index.cellWidth);
    return [...(index.grid.get(b-1)||[]),...(index.grid.get(b)||[]),...(index.grid.get(b+1)||[])];
  }
  updateGifts(dt){this.updateScenePhysics(Math.min(.033,Math.max(0,dt||0)));}

  meltSnowAt(x,y,radius=30){
    // Read-only overlay: no pointer interception or DOM changes to any HA card.
    if(!this.config.snow_melt||!this.config.enabled||this.control?.isOpen)return;
    const now=performance.now();if(now-this.lastSnowMelt<18)return;
    this.lastSnowMelt=now;
    if(this.config.snow_edges)for(const shelf of this.shelves.values()){
      if(shelf.depth<.12||x+radius<shelf.x||x-radius>shelf.x+shelf.w)continue;
      const edge=fxShelfYAt(shelf,fxClamp(x,shelf.x,shelf.x+shelf.w));
      if(edge===null||y+radius<edge-Math.max(shelf.depth,8)-13||y-radius>edge+17)continue;
      const bins=shelf.snowBins;if(!bins||bins.length<2)continue;
      const center=(x-shelf.x)/Math.max(1,shelf.w)*(bins.length-1);
      const spread=radius/Math.max(1,shelf.w)*(bins.length-1);
      const a=Math.max(0,Math.floor(center-spread-1)),b=Math.min(bins.length-1,Math.ceil(center+spread+1));
      let changed=false;
      for(let j=a;j<=b;j++){
        const dist=Math.abs(j-center)/Math.max(1,spread);
        if(dist>=1||bins[j]<=.05)continue;
        const localX=shelf.x+j/(bins.length-1)*shelf.w,localEdge=fxShelfYAt(shelf,localX);
        if(localEdge===null)continue;
        const dy=Math.max(0,Math.abs(y-(localEdge-bins[j]*.5))-radius*.45);
        const influence=Math.max(0,1-dist*dist)*Math.max(0,1-dy/Math.max(10,radius));
        if(influence>.05){bins[j]=Math.max(0,bins[j]-Math.max(1.7,bins[j]*.8)*influence);changed=true;}
      }
      if(changed){shelf.depth=bins.reduce((m,v)=>Math.max(m,v),0);shelf.snowDirty=true;}
    }
    if(this.config.bottom_edge_effects&&this.snowline&&y>this.h-80){
      const mid=x/8,spread=radius/8;
      for(let j=Math.max(0,Math.floor(mid-spread));j<=Math.min(this.snowline.length-1,Math.ceil(mid+spread));j++){
        const influence=Math.max(0,1-Math.abs(j-mid)/Math.max(1,spread));
        this.snowline[j]=Math.max(0,this.snowline[j]-Math.max(1.6,this.snowline[j]*.75)*influence);
      }
    }
  }
  snowHeightCap(kind){
    const percent=kind==='card'?this.config.snow_max_card_pct:this.config.snow_max_ground_pct;
    return Math.max(0,(this.h||0)*percent/100);
  }
  clampSnowBins(bins,cap){
    let changed=false,depth=0;
    if(!bins)return {changed,depth};
    for(let i=0;i<bins.length;i++){
      const current=bins[i],next=Number.isFinite(current)?fxClamp(current,0,cap):0;
      if(current!==next){bins[i]=next;changed=true;}
      if(next>depth)depth=next;
    }
    return {changed,depth};
  }
  enforceSnowHeightCaps(){
    const cardCap=this.snowHeightCap('card'),groundCap=this.snowHeightCap('ground');
    for(const shelf of this.shelves.values()){
      const result=this.clampSnowBins(shelf.snowBins,cardCap);
      if(result.changed||shelf.depth!==result.depth){
        shelf.depth=result.depth;shelf.snowDirty=true;
      }
    }
    this.clampSnowBins(this.snowline,groundCap);
    // Even in flight, no detached sheet may exceed a freshly lowered cap.
    if(groundCap<=0)this.edgeSnowFalls=[];
    else for(const piece of this.edgeSnowFalls)
      this.clampSnowBins(piece.values,groundCap);
  }
  depositIntoBins(bins,position,mass,cap){
    if(!bins?.length||position<0||position>bins.length-1||cap<=0)return;
    const i=Math.round(position);
    for(const [offset,mul] of [[-2,.07],[-1,.23],[0,.40],[1,.23],[2,.07]]){
      const j=i+offset;if(j>=0&&j<bins.length)bins[j]=Math.min(cap,bins[j]+mass*mul);
    }
  }
  depositSnow(shelf,x,amount){
    if(!shelf?.snowBins)return;
    const position=(x-shelf.x)/Math.max(1,shelf.w)*(shelf.snowBins.length-1);
    this.depositIntoBins(shelf.snowBins,position,amount,this.h*this.config.snow_max_card_pct/100);
    shelf.depth=shelf.snowBins.reduce((max,h)=>Math.max(max,h),0);shelf.snowDirty=true;
  }
  depositGroundSnow(x,amount){
    if(!this.config.bottom_edge_effects||!this.snowline)return;
    this.depositIntoBins(this.snowline,x/8,amount,
      this.h*this.config.snow_max_ground_pct/100);
  }
  releaseSnow(shelf,ratio=1){
    const bins=shelf?.snowBins;if(!bins?.length)return 0;
    const share=fxClamp(ratio,0,1);if(share<=0)return 0;
    // When the dashboard scrolls, some snow breaks free as visible chunks.
    // Preserve the remaining cap and account for all released snow mass.
    const groups=[],groupSpan=Math.max(2,Math.ceil(bins.length/11));
    let released=0;
    for(let i=0;i<bins.length;i+=groupSpan){
      let mass=0,weighted=0;
      for(let j=i;j<Math.min(bins.length,i+groupSpan);j++){
        const loss=bins[j]*share;
        bins[j]=Math.max(0,bins[j]-loss);
        mass+=loss;weighted+=j*loss;
      }
      if(mass>.08){
        released+=mass;
        groups.push({mass,x:shelf.x+(weighted/mass)/(bins.length-1)*shelf.w});
      }
    }
    shelf.depth=bins.reduce((m,v)=>Math.max(m,v),0);
    shelf.snowDirty=true;
    for(const part of groups){
      const y=fxShelfYAt(shelf,part.x);if(y===null)continue;
      // Released material should fall away, not immediately stick to the
      // same card from which it just broke free.
      const chunk={x:part.x,y:y-2,vx:this.random(-22,22)+(this.gustVelocity||0)*.10,
        vy:this.random(24,62),r:fxClamp(.85+Math.sqrt(part.mass)*.31,1.3,6.2),
        mass:part.mass,source:shelf.node,interactsCards:false};
      if(this.snowChunks.length<320)this.snowChunks.push(chunk);
      else{const last=this.snowChunks[this.snowChunks.length-1];
        last.mass+=chunk.mass;last.r=Math.min(14,last.r+1);}
    }
    return released;
  }
  testSnowSlide(){
    if(this.config.demo!=="snowy")this.applyConfig({...this.config,demo:"snowy",enabled:true,intensity:Math.max(this.config.intensity,55)});
    this.domDirty=true;this.lastScan=0;this.scanDom(performance.now()+1000);
    for(const shelf of this.shelfCandidates()){
      // A test deliberately pre-accumulates deposited flakes to demonstrate
      // falling snow even before real weather has covered the card.
      for(let j=2;j<shelf.snowBins.length-2;j+=2)
        this.depositSnow(shelf,shelf.x+j/(shelf.snowBins.length-1)*shelf.w,this.random(2,5));
      this.releaseSnow(shelf,1);
    }
    this.ensureLoop();
  }
  drawSnowChunks(ctx,dt){
    if(!this.snowChunks.length)return;
    const kept=[];
    for(const p of this.snowChunks){
      if(p.interactsCards===undefined)p.interactsCards=Math.random()<FX_CARD_CONTACT_CHANCE.snowChunk;
      const oldX=p.x,oldY=p.y,flow=this.flowAt(p.x,p.y);
      const relativeX=p.vx-flow.x,relativeY=p.vy-flow.y;
      const speed=Math.hypot(relativeX,relativeY);
      p.vx+=(-relativeX*speed*.0025)*dt;
      p.vy+=(520-relativeY*speed*.0025)*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      const hit=this.traceParticle(oldX,oldY,p.x,p.y,null,p.interactsCards===false);
      if(hit){
        if(hit.kind==='body'){
          const b=hit.body;
          if(b.rest&&p.mass>1.3&&Math.hypot(p.vx,p.vy)>60)this.wakeDecoration(b,0,0);
          if(!b.rest){const inv=b.invMass||0;
            const momentum=Math.min(250,p.mass*Math.hypot(p.vx,p.vy));
            b.vx+=hit.nx*momentum*inv*.14;
            b.vy+=hit.ny*momentum*inv*.14;
            b.omega+=fxCross(fxVec(hit.x-b.x,hit.y-b.y),fxVec(hit.nx,hit.ny))*momentum*(b.invI||0)*.10;
          }
          if(hit.ny<-.18)this.addBodySnow(b,hit.x,hit.y,hit.nx,hit.ny,Math.max(.12,p.mass));
          else if(p.mass>.5){p.x=hit.x+hit.nx*.001;p.y=hit.y+hit.ny*.001;
            p.vx=hit.nx*18+flow.x*.4;p.vy=hit.ny*22;kept.push(p);}
        }else if(hit.kind==='shelf')this.depositSnow(hit.shelf,hit.x,p.mass);
        else if(hit.kind==='floor'&&this.config.bottom_edge_effects){
          this.depositGroundSnow(hit.x,p.mass);
        }else if(hit.kind==='pointer')this.particleSnowContact(hit,{r:Math.max(1,p.mass)});
        continue;
      }
      if(p.y-p.r>this.h||p.x+p.r<0||p.x-p.r>this.w)continue;
      if(p.x< -20||p.x>this.w+20)continue;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.vx*.008);
      ctx.beginPath();ctx.moveTo(-p.r*.85,0);ctx.quadraticCurveTo(-p.r*.6,-p.r*.75,-p.r*.08,-p.r*.68);
      ctx.quadraticCurveTo(p.r*.45,-p.r*.7,p.r*.85,-p.r*.12);
      ctx.quadraticCurveTo(p.r*.6,p.r*.48,p.r*.15,p.r*.55);
      ctx.quadraticCurveTo(-p.r*.6,p.r*.48,-p.r*.85,0);ctx.closePath();
      ctx.fillStyle="rgba(245,252,255,.9)";ctx.fill();ctx.restore();
      kept.push(p);
    }
    this.snowChunks=kept;
  }
  triggerFireworks(){
    if(!this.config.test_mode||this.holidayMode!=="fireworks")this.applyConfig({...this.config,test_mode:true,
      test_holidays:["fireworks"],
      enabled:true,intensity:Math.max(45,this.config.intensity)});
    for(let i=0;i<Math.max(1,Math.min(3,Math.ceil(this.config.holiday_rocket_rate/35)));i++)this.launchRocket(true);
    // The test is visually obvious immediately; a real ascending rocket follows it.
    this.explodeRocket({x:this.w*.52,y:this.h*.29,shade:Math.floor(this.random(0,5))});
    this.ensureLoop();
  }
  launchRocket(test=false){
    if(this.fireworks.length>=14)return;
    const start=this.random(this.w*.12,this.w*.88);
    this.fireworks.push({x:start,y:this.h+18,vx:0,vy:this.random(-360,-270),
      thrust:this.random(710,960),burn:this.random(.5,1.25),
      target:Math.max(62,this.h*this.random(.06,.42)),life:0,shade:Math.floor(this.random(0,5)),size:this.random(1,1.85)});
    if(test)this.nextFirework=this.t+1.2;
  }
  explodeRocket(rocket){
    const size=fxClamp(Number.isFinite(rocket.size)?rocket.size:1,.7,2.1);
    const palettes=[[255,191,90],[80,176,255],[253,92,128],[175,255,158],[204,165,255]];
    const color=palettes[rocket.shade];
    const n=Math.max(4,Math.round((this.config.quality==="low"?92:154)*this.detail*size*this.config.intensity/100));
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2+this.random(-.04,.04),v=this.random(60,225)*size;
      this.fireSparks.push({x:rocket.x,y:rocket.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.94,
        px:rocket.x,py:rocket.y,life:this.random(.85,2.1),max:2.1,r:this.random(.65,1.8),shade:color,twinkle:Math.random()*7,trail:[]});
    }
    this.fireBursts.push({x:rocket.x,y:rocket.y,r:0,max:38*size,life:.5+size*.25,color:color});
    if(Math.random()>.45)this.fireBursts.push({x:rocket.x,y:rocket.y,r:0,max:62*size,life:.82+size*.3,color:color});
    if(this.fireSparks.length>900)this.fireSparks.splice(0,this.fireSparks.length-900);
  }
  drawFireworks(ctx,dt,level){
    const effectiveRate=this.config.holiday_rocket_rate*level;
    if(effectiveRate>0&&this.t>this.nextFirework){
      this.launchRocket();
      const interval=60/effectiveRate;
      this.nextFirework=this.t+interval*this.random(.72,1.28);
    }
    ctx.save();ctx.globalCompositeOperation="lighter";
    for(const rocket of [...this.fireworks]){
      const x0=rocket.x,y0=rocket.y,flow=this.flowAt(rocket.x,rocket.y);
      rocket.life+=dt;rocket.vy+=(620-(rocket.life<rocket.burn?rocket.thrust:0))*dt;
      rocket.vx+=(flow.x-rocket.vx)*dt*.32;
      rocket.x+=rocket.vx*dt;rocket.y+=rocket.vy*dt;
      const collision=this.traceParticle(x0,y0,rocket.x,rocket.y);
      if(collision?.body&&(collision.body.kind==='foil'||collision.body.kind==='balloon')){
        this.ruptureBalloon(collision.body,'rocket');
        this.fireworks.splice(this.fireworks.indexOf(rocket),1);this.explodeRocket(rocket);continue;
      }
      ctx.beginPath();ctx.moveTo(rocket.x-rocket.vx*.02,rocket.y-rocket.vy*.023);
      ctx.lineTo(rocket.x,rocket.y);ctx.lineWidth=2;ctx.strokeStyle="rgba(255,215,155,.78)";ctx.stroke();
      ctx.beginPath();ctx.arc(rocket.x,rocket.y,2.3,0,Math.PI*2);ctx.fillStyle="#fff8db";
      ctx.shadowColor="#ffd18e";ctx.shadowBlur=14;ctx.fill();
      if(rocket.y<=rocket.target||rocket.vy>=-60){this.fireworks.splice(this.fireworks.indexOf(rocket),1);this.explodeRocket(rocket);}
    }
    for(const burst of [...this.fireBursts]){
      burst.life-=dt; if(burst.life<=0){this.fireBursts.splice(this.fireBursts.indexOf(burst),1);continue;}
      burst.r+=(burst.max-burst.r)*Math.min(1,dt*7.5);
      const ba=Math.max(0,Math.min(1,burst.life));
      ctx.beginPath();ctx.arc(burst.x,burst.y,burst.r,0,Math.PI*2);
      ctx.lineWidth=Math.max(1.2,burst.r*.08);ctx.strokeStyle=`rgba(${burst.color.join(",")},${ba*.26})`;ctx.stroke();
      const g=ctx.createRadialGradient(burst.x,burst.y,0,burst.x,burst.y,burst.r*1.5);g.addColorStop(0,`rgba(${burst.color.join(",")},${ba*.18})`);g.addColorStop(1,`rgba(${burst.color.join(",")},0)`);
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(burst.x,burst.y,burst.r*1.6,0,Math.PI*2);ctx.fill();
    }
    for(const spark of [...this.fireSparks]){
      spark.life-=dt;if(spark.life<=0){this.fireSparks.splice(this.fireSparks.indexOf(spark),1);continue;}
      spark.trail.push({x:spark.x,y:spark.y});if(spark.trail.length>5)spark.trail.shift();
      const sx=spark.x,sy=spark.y,flow=this.flowAt(spark.x,spark.y);
      spark.vx+=(flow.x-spark.vx)*dt*.65;
      spark.vy+=(165-(spark.vy-flow.y)*.45)*dt;
      spark.x+=spark.vx*dt;spark.y+=spark.vy*dt;
      const strike=this.traceParticle(sx,sy,spark.x,spark.y);
      if(strike?.body&&(strike.body.kind==='foil'||strike.body.kind==='balloon')){
        this.ruptureBalloon(strike.body,'spark');spark.life=Math.min(spark.life,.05);
      }
      const a=fxClamp(spark.life/spark.max*1.8,0,1)*(.72+.28*Math.sin(this.t*32+spark.twinkle)**2);
      if(spark.trail.length>=2){ctx.beginPath();ctx.moveTo(spark.trail[0].x,spark.trail[0].y);
        for(const pt of spark.trail)ctx.lineTo(pt.x,pt.y);
        ctx.lineTo(spark.x,spark.y);ctx.strokeStyle=`rgba(${spark.shade.join(",")},${a*.23})`;ctx.lineWidth=.8;ctx.stroke();}
      ctx.shadowBlur=0;
      ctx.beginPath();ctx.arc(spark.x,spark.y,Math.max(.4,spark.r*a),0,Math.PI*2);
      ctx.fillStyle=`rgba(${spark.shade.join(",")},${a})`;ctx.fill();
    }
    ctx.restore();ctx.shadowBlur=0;
  }
  makeHeartSprite(rgb){
    const c=document.createElement("canvas");c.width=64;c.height=64;
    const h=c.getContext("2d");h.translate(32,34);h.scale(1.45,1.45);
    // Two rounded lobes, one downward-pointing tip – unmistakable heart shape.
    h.beginPath();h.moveTo(0,15);
    h.bezierCurveTo(-7,8,-17,-1,-15,-10);
    h.bezierCurveTo(-13,-19,-4,-20,0,-13);
    h.bezierCurveTo(4,-20,13,-19,15,-10);
    h.bezierCurveTo(17,-1,7,8,0,15);h.closePath();
    const g=h.createLinearGradient(-7,-16,10,15);
    g.addColorStop(0,"rgba(255,255,255,.98)");g.addColorStop(.24,`rgb(${rgb})`);
    g.addColorStop(1,"rgba(160,18,80,.95)");
    h.fillStyle=g;h.shadowColor=`rgba(${rgb},.6)`;h.shadowBlur=6;h.fill();
    h.shadowBlur=0;h.strokeStyle="rgba(255,255,255,.46)";h.lineWidth=.85;h.stroke();
    return c;
  }
  spawnHeartBurst(x,y,count=10){
    for(let i=0;i<count;i++){
      const palette=["255,105,180","255,64,129","255,84,160","255,143,171","255,182,193"];
      const color=Math.floor(this.random(0,palette.length));
      this.hearts.push({x:x+this.random(-7,7),y:y+this.random(-9,9),
        vx:0,vy:this.random(-54,-18),life:this.random(3.2,6.6),max:6.6,
        r:this.random(12,27),color,rot:this.random(-.48,.48),spin:this.random(-.45,.45)});
    }
    if(this.hearts.length>150)this.hearts.splice(0,this.hearts.length-150);
  }
  drawValentine(ctx,dt){
    if(this.heartSprites.length!==5)
      this.heartSprites=["255,105,180","255,64,129","255,84,160","255,143,171","255,182,193"].map(c=>this.makeHeartSprite(c));
    if(this.t>(this.nextHeart||0)){
      // Hearts are born ACROSS the entire dashboard, never just at the left edge.
      // Cycle through broad horizontal lanes with jitter: no recurring left-edge cluster.
      const lane=this.heartLane++%7;
      const x=this.w*(.08+(lane+this.random(.12,.88))/7*.84);
      // Single independently spaced hearts, not bursts of clustered icons.
      this.spawnHeartBurst(x,this.random(this.h*.35,this.h*.98),1);
      this.nextHeart=this.t+this.random(.22,.58)/Math.max(.08,this.config.intensity/100);
    }
    const keep=[];
    for(const heart of this.hearts){
      heart.life-=dt;if(heart.life<=0)continue;
      heart.x+=(heart.vx+this.gustVelocity*.58)*dt;
      heart.y+=heart.vy*dt;heart.vy=Math.min(8,heart.vy+6*dt);
      heart.rot+=heart.spin*dt;
      const a=fxClamp(heart.life/.75,0,1)*fxClamp((heart.max-heart.life)/.35+.3,0,1);
      ctx.save();ctx.globalAlpha=a*this.config.intensity/100;ctx.translate(heart.x,heart.y);ctx.rotate(heart.rot);
      const sz=heart.r*2.35;ctx.drawImage(this.heartSprites[heart.color],-sz*.5,-sz*.5,sz,sz);
      ctx.restore();keep.push(heart);
    }
    this.hearts=keep;
  }
  drawHoliday(ctx,dt,level){
    ctx.save();ctx.globalAlpha=level;
    if(this.holidayMode==="fireworks")this.drawFireworks(ctx,dt,level);
    else if(this.holidayMode==="christmas"&&this.t>=this.nextOrnament){
      this.addGift(this.random(this.w*.10,this.w*.9),-30);
      this.nextOrnament=this.t+this.random(3.2,6.8)/Math.max(.08,level);
    }else if(this.holidayMode==="easter"&&this.t>=this.nextEgg){
      this.addEgg(this.random(this.w*.10,this.w*.9),-30);
      this.nextEgg=this.t+this.random(2.6,5.6)/Math.max(.08,level);
    }
    if(this.holidayValentine)this.drawValentine(ctx,dt);
    this.drawShards(ctx,dt);
    ctx.restore();
  }
  scanDom(now){
    if(this.scrollPending&&this.cards.length){
      if(now-this.lastGeometry>115){this.lastGeometry=now;this.updateGeometry(true);}
      this.scrollPending=false;
    }
    if(this.lastScrollAt&&now-this.lastScrollAt>260&&now-this.lastScan>1200){
      this.domDirty=true;this.lastScrollAt=0;
    }
    if(now-this.lastScan<800)return;
    const track=this.quake!==null||this.quakeGlyphs.length>0||
      (this.config.snow_edges&&this.enabledPhenomena.has("snow"))||
      ["rain","hail","frost","freezing_rain","heat","sweat"].some(k=>this.enabledPhenomena.has(k))||(this.windActive&&(this.config.wind_cards||this.config.storm_letters))||
      (this.config.holiday_gifts&&this.holidayMode==="christmas")||
      (this.config.holiday_eggs&&this.holidayMode==="easter")||
      (this.birthdayActive&&this.config.birthday_gift_count>0)||this.gifts.length>0||this.eggs.length>0;
    if(!track)return;
    // DOM-wide enumeration occurs only on navigation/refresh and every 12s, NEVER per scroll.
    if(!this.domDirty&&now-this.lastScan<5000)return;
    this.domDirty=false;this.lastScan=now;
    const snap=fxDomSnapshot();this.cards=snap.cards;this.labels=snap.labels;
    const previous=this.shelves;const newShelves=new Map(),claimed=new Set();
    for(const item of this.cards){
      const r=item.rect;if(r.bottom<1||r.top>this.h-5)continue;
      let old=previous.get(item.node);
      if(!old){let bestDistance=Infinity;
        for(const candidate of previous.values()){
          if(claimed.has(candidate)||candidate.node.isConnected||Math.abs(candidate.w-r.width)>Math.max(18,r.width*.14)||Math.abs(candidate.h-r.height)>Math.max(16,r.height*.20))continue;
          const distance=Math.hypot(candidate.x-r.left,candidate.y-r.top);
          if(distance<18&&distance<bestDistance){old=candidate;bestDistance=distance;}
        }
      }
      if(old)claimed.add(old);
      const radii=fxTopCornerRadii(item.node,r);
      const size=Math.ceil(r.width/9)+1;
      const bins=old?.snowBins?.length===size?old.snowBins:fxResizeSnowBins(old?.snowBins,size);
      const shelf={node:item.node,x:r.left,y:r.top,w:r.width,h:r.height,...radii,snowBins:bins,depth:old?.depth||0,
        wetBins:old?.wetBins?.length===size?old.wetBins:fxResizeSnowBins(old?.wetBins,size),
        seed:old?.seed??Math.random()*100,snowCanvas:old?.snowCanvas||null,
        lastScrollShed:old?.lastScrollShed||-Infinity,
        snowDirty:!old||old.w!==r.width||old.leftY!==radii.leftY||old.rightY!==radii.rightY||old.snowDirty};
      newShelves.set(item.node,shelf);
    }
    // Keep snow for connected cards that moved out of the viewport. Their
    // cached geometry is refreshed when they become visible again.
    for(const [node,old] of previous){
      if(!newShelves.has(node)&&node.isConnected&&old.depth>.12){
        newShelves.set(node,old);
      }
    }
    this.shelves=newShelves;this.rebuildShelfIndex();
    this.enforceSnowHeightCaps();
    for(const body of this.allDecorations())if(body.containerShelfNode&&!newShelves.has(body.containerShelfNode)){
      body.containerShelfNode=null;if(body.rest)this.wakeDecoration(body,0,10);
    }
    this.refreshDecorations();this.refreshCardAnimations();
  }
  updateGeometry(fromScroll=false){
    // O(number of cached cards), not O(number of DOM nodes).
    for(const [node,shelf] of [...this.shelves]){
      if(!node.isConnected){this.shelves.delete(node);this.domDirty=true;continue;}
      const r=node.getBoundingClientRect(),oldY=shelf.y;
      if(Math.abs(r.width-shelf.w)>1){shelf.snowBins=fxResizeSnowBins(shelf.snowBins,Math.ceil(r.width/9)+1);shelf.wetBins=fxResizeSnowBins(shelf.wetBins,Math.ceil(r.width/9)+1);shelf.snowDirty=true;}
      shelf.x=r.left;shelf.y=r.top;shelf.w=r.width;shelf.h=r.height;
      Object.assign(shelf,fxTopCornerRadii(node,r));
      // Actual scroll displacement dislodges a proportional part of the snow.
      // A height-only mobile viewport resize is NOT a scroll-induced slide;
      // cap shedding to one event per card per 160 ms for mobile performance.
      const scrollTravel=Math.abs(r.top-oldY);
      const now=performance.now();
      if(fromScroll&&this.config.snow_scroll&&this.config.snow_edges&&
         shelf.depth>.25&&scrollTravel>9&&now-(shelf.lastScrollShed||-Infinity)>160){
        const fraction=fxClamp(.21+scrollTravel/180,.22,.85);
        this.releaseSnow(shelf,fraction);
        shelf.lastScrollShed=now;
      }
    }
    this.enforceSnowHeightCaps();
    this.rebuildShelfIndex();
    this.refreshDecorations();
  }
  refreshCardAnimations(){
    if(!this.active()||!this.windActive||!this.windComponentX||!this.config.wind_cards){this.cancelCardAnimations();return;}
    const speed=Math.max(0,this.windKmh),gust=Math.max(speed,this.gustKmh);
    // Wind readings determine the actual force; the global intensity
    // slider scales the visual sway without inventing vertical wind.
    const strength=fxClamp((speed-18)/64+Math.max(0,gust-speed)/135,0,1.9)*
      Math.sqrt(this.config.intensity/100);
    if(strength<.045){this.cancelCardAnimations();return;}
    const amp=fxClamp(1.9*strength,0,4.6),deg=fxClamp(.20*strength,0,.51);
    const cycle=fxClamp(3500-30*gust,760,3000);
    const direction=this.windDir;
    const wx=this.windComponentX;
    const nodes=new Set(this.cards.map(x=>x.node));
    for(const [el,entry] of this.cardAnimations){
      if(!nodes.has(el)||Math.abs(entry.amp-amp)>.24||entry.direction!==direction||Math.abs(entry.cycle-cycle)>175){
        entry.animation.cancel();this.cardAnimations.delete(el);
      }
    }
    for(const {node} of this.cards.slice(0,45)){
      if(this.cardAnimations.has(node)||typeof node.animate!=="function")continue;
      try{
        // Animating exactly one card element naturally moves every child as
        // a rigid group. No heading, gauge, text, button or icon is animated.
        const animation=node.animate([
          {transform:"translate(0px,0px) rotate(0deg)"},
          {transform:`translate(${(wx*amp).toFixed(2)}px,0px) rotate(${(wx*deg).toFixed(3)}deg)`},
          {transform:`translate(${(wx*amp*.50).toFixed(2)}px,0px) rotate(${(wx*deg*.30).toFixed(3)}deg)`},
          {transform:"translate(0px,0px) rotate(0deg)"}
        ],{duration:cycle,iterations:Infinity,easing:"ease-in-out",composite:"add"});
        this.cardAnimations.set(node,{animation,amp,cycle,direction});
      }catch{} // WAAPI unsupported; disable sway without disturbing card contents.
    }
  }
  cancelCardAnimations(){for(const item of this.cardAnimations.values())try{item.animation.cancel();}catch{}this.cardAnimations.clear();}
  restoreStormText(burst){
    // Never leave user-interface text invisible after a scene change, a paused
    // animation, navigation or an unexpected loss of wind data.
    const node=burst?.node;
    if(!node)return;
    try{
      if(node.style.getPropertyPriority("opacity")==="important"&&
        Number.isFinite(Number(node.style.getPropertyValue("opacity")))){
        if(burst.before)node.style.setProperty("opacity",burst.before,burst.priority);
        else node.style.removeProperty("opacity");
      }
    }catch{}
  }
  restoreLetters(){
    for(const burst of this.letterBursts)this.restoreStormText(burst);
    this.letterBursts=[];
  }
  stopDomEffects(){this.cancelCardAnimations();this.restoreLetters();
    if(this.quake){this.finishQuakeCards();this.restoreQuakeText(false);}
  }
  quakeSample(){
    const id=this.config.quake_sensor;
    if(!id)return null;
    const sensor=this.hass?.states?.[id];if(!sensor)return null;
    const value=this.config.quake_attribute==='state'?sensor.state:sensor.attributes?.[this.config.quake_attribute];
    const magnitude=fxOptionalNumber(value);
    if(magnitude===null||magnitude<0||magnitude>10)return null;
    // A geolocation entity's distance is NEVER interpreted as magnitude.
    return {magnitude,key:String(sensor.last_changed||sensor.last_updated||'')+'|'+String(value)};
  }
  pollQuakeSensor(){
    const id=this.config.quake_sensor;
    if(this.quakeLastSensor!==id){this.quakeLastSensor=id;this.quakeLastSample=null;}
    if(!this.config.quake_enabled||this.config.test_mode||!id)return;
    const sample=this.quakeSample();if(!sample)return;
    // The first observation merely arms the watcher, preventing a stale
    // historical sensor reading from firing when the page loads.
    if(this.quakeLastSample===null){this.quakeLastSample=sample.key;return;}
    if(sample.key===this.quakeLastSample)return;
    this.quakeLastSample=sample.key;
    const now=performance.now();
    if(sample.magnitude>=this.config.quake_threshold&&now-this.quakeLastTriggeredAt>=30000){
      if(this.startQuake(sample.magnitude))this.quakeLastTriggeredAt=now;
    }
  }
  saveQuakeStyle(node){
    const saved={};
    for(const property of ['translate','rotate','mask-image','-webkit-mask-image']){
      saved[property]={value:node.style.getPropertyValue(property),priority:node.style.getPropertyPriority(property)};
    }
    return saved;
  }
  restoreQuakeStyle(node,s){
    if(!node||!s)return;
    for(const property of ['translate','rotate','mask-image','-webkit-mask-image']){
      const before=s[property];if(!before)continue;
      if(before.value)node.style.setProperty(property,before.value,before.priority);
      else node.style.removeProperty(property);
    }
  }
  quakeTextGeometry(node){
    // Only non-interactive plain-text leaves. Never rewrite a HA text node or
    // change its underlying sensor value, events, accessibility, or bindings.
    const textNode=node.childNodes.length===1&&node.firstChild?.nodeType===Node.TEXT_NODE?
      node.firstChild:null;
    if(!textNode)return [];
    const text=textNode.textContent||'',rect=node.getBoundingClientRect();
    if(text.length<2||text.length>38||rect.width<10)return [];
    const range=document.createRange(),chars=[];
    let offset=0;
    for(const char of Array.from(text)){
      const pos=offset;offset+=char.length;
      if(!char.trim())continue;
      range.setStart(textNode,pos);range.setEnd(textNode,offset);
      const box=range.getBoundingClientRect();
      if(box.width<1||box.height<5||box.top<0||box.bottom>this.h||
        box.left<0||box.right>this.w)continue;
      chars.push({char,start:pos,left:box.left,top:box.top,width:box.width,
        height:box.height,localLeft:box.left-rect.left});
    }
    range.detach?.();return chars;
  }
  updateQuakeMask(node,state){
    // Alpha mask excludes only selected character intervals, not a word,
    // number, entire label or rectangular text region.
    const positions=[...state.hidden].map(i=>state.characters[i]).filter(Boolean)
      .sort((a,b)=>a.localLeft-b.localLeft);
    if(!positions.length){
      this.restoreQuakeStyle(node,state.before);
      return;
    }
    const stops=['#000 0px'];let edge=0;
    for(const p of positions){
      const l=Math.max(edge,p.localLeft-.4),r=Math.max(l,p.localLeft+p.width+.5);
      stops.push(`#000 ${l.toFixed(2)}px`,`transparent ${l.toFixed(2)}px`,
        `transparent ${r.toFixed(2)}px`,`#000 ${r.toFixed(2)}px`);edge=r;
    }
    stops.push('#000 100%');
    const mask=`linear-gradient(to right,${stops.join(',')})`;
    node.style.setProperty('mask-image',mask,'important');
    node.style.setProperty('-webkit-mask-image',mask,'important');
  }
  startQuake(magnitude){
    if(!this.config.enabled||this.media.matches)return false;
    const strength=fxOptionalNumber(magnitude);
    if(strength===null||strength<=0||strength>10)return false;
    this.finishQuakeCards();this.restoreQuakeText(true);
    this.quake={age:0,duration:fxClamp(2+strength*.9,2.4,11),strength,seed:Math.random()*100};
    this.domDirty=true;this.lastScan=0;this.scanDom(performance.now()+9000);
    for(const item of this.cards.slice(0,45))if(item.node.isConnected)
      this.quakeCards.set(item.node,this.saveQuakeStyle(item.node));
    // Earthquake vibration dislodges real snow on cards. No new snow is
    // invented; each release removes exactly what falls from its shelf.
    if(this.config.snow_edges)for(const shelf of this.shelves.values())if(shelf.depth>.2){
      this.releaseSnow(shelf,fxClamp(strength*.045,.04,.45));
      shelf.lastQuakeShedAt=this.t;
    }
    if(this.config.quake_drop_text){
      const available=this.labels.filter(item=>item.node.isConnected&&
        !this.letterBursts.some(b=>b.node===item.node));
      const target=Math.min(9,Math.max(1,Math.ceil(strength*.95)));
      let chosen=0;
      // Vary which labels are affected instead of always selecting the first.
      available.sort(()=>this.random(-1,1));
      for(const item of available){
        if(chosen>=target)break;
        const node=item.node,chars=this.quakeTextGeometry(node),style=getComputedStyle(node);
        if(chars.length<2||style.visibility==='hidden'||style.opacity==='0')continue;
        const before=this.saveQuakeStyle(node);
        const fontSize=fxClamp(parseFloat(style.fontSize)||16,9,65);
        const font=style.font||`${fontSize}px ${style.fontFamily}`;
        const state={before,hidden:new Set(),characters:chars,tilted:[],fallen:[],restoreAt:0};
        // Independent selection per label: 1 to 3 actual characters, not the
        // complete text. Some tilt in place; others break loose and fall.
        const number=Math.min(chars.length,Math.max(1,Math.round(.8+strength/4)));
        const slots=[...chars.keys()];
        for(let j=0;j<number&&slots.length;j++){
          const slot=Math.floor(this.random(0,slots.length));
          const index=slots.splice(slot,1)[0],p=chars[index];
          state.hidden.add(index);
          const tilt=fxClamp((this.random(4,11)+strength*1.3),3,29)*(this.random(0,1)<.5?-1:1)*Math.PI/180;
          const falling=(j===0&&chosen%3!==2)||this.random(0,1)<Math.min(.78,.25+strength*.065);
          const m=this.ctx;
          m.save();m.font=font;m.textBaseline='middle';const metrics=m.measureText(p.char);m.restore();
          const glyph={owner:node,characterIndex:index,ch:p.char,
            x:p.left+p.width*.5,y:p.top+p.height*.5,
            homeX:p.left+p.width*.5,homeY:p.top+p.height*.5,
            vx:this.random(-75,75),vy:-this.random(5,90),angle:0,
            targetAngle:tilt,omega:this.random(-3,3),width:p.width,
            footOffset:Math.max(0,metrics.actualBoundingBoxDescent||fontSize*.34),
            font,fontSize,color:style.color,age:0,mode:falling?'fall':'tilt',settled:false};
          this.quakeGlyphs.push(glyph);
          if(falling)state.fallen.push(index);else state.tilted.push(index);
        }
        if(!state.hidden.size)continue;
        this.quakeTextStates.set(node,state);this.updateQuakeMask(node,state);
        chosen++;
      }
    }
    this.ensureLoop();return true;
  }
  finishQuakeCards(){
    for(const [node,original] of this.quakeCards)this.restoreQuakeStyle(node,original);
    this.quakeCards.clear();this.quake=null;
  }
  stepQuakeCards(dt){
    if(!this.quake)return;
    const q=this.quake;q.age+=dt;
    const level=Math.sqrt(fxClamp(this.config.intensity/100,0,1));
    const fade=fxClamp((q.duration-q.age)/Math.min(1.7,q.duration*.5),0,1);
    const amp=fxClamp((q.strength*q.strength/7)*level,0,18)*fade;
    for(const [node] of [...this.quakeCards]){
      if(!node.isConnected){this.quakeCards.delete(node);continue;}
      const offset=q.seed+node.offsetWidth*.13+node.offsetHeight*.07;
      const dx=amp*(Math.sin(q.age*32+offset)+.31*Math.sin(q.age*51+offset*2));
      const dy=amp*.52*Math.sin(q.age*27+offset*1.6);
      const theta=amp*.37*Math.sin(q.age*21+offset*.9);
      node.style.setProperty('translate',dx.toFixed(2)+'px '+dy.toFixed(2)+'px','important');
      node.style.setProperty('rotate',theta.toFixed(2)+'deg','important');
      const shelf=this.shelves.get(node);
      if(shelf){
        const rect=node.getBoundingClientRect();shelf.x=rect.left;shelf.y=rect.top;
        if(this.config.snow_edges&&shelf.depth>.15&&
          this.t-(shelf.lastQuakeShedAt||-Infinity)>.22){
          this.releaseSnow(shelf,fxClamp(q.strength*.008,.006,.08));
          shelf.lastQuakeShedAt=this.t;
        }
      }
    }
    if(this.frameCounter%2===0)this.rebuildShelfIndex();
    if(q.age>=q.duration)this.finishQuakeCards();
  }
  drawQuakeGlyphs(ctx,dt){
    if(!this.quakeGlyphs.length)return;
    const remaining=[];
    for(const glyph of this.quakeGlyphs){
      if(!glyph.owner.isConnected)continue;
      glyph.age+=dt;
      const state=this.quakeTextStates.get(glyph.owner);
      if(!state)continue;
      if(glyph.mode==='tilt'){
        // An individual letter trembles in its original slot, then either
        // stays askew or returns to its normal appearance after the quake.
        glyph.x=glyph.homeX;glyph.y=glyph.homeY;
        const shake=this.quake?Math.sin(this.t*22+glyph.homeX*.14)*.11:0;
        glyph.angle+=(glyph.targetAngle+shake-glyph.angle)*Math.min(1,dt*13);
        if(!this.quake&&!this.config.quake_leave_tilt){
          state.hidden.delete(glyph.characterIndex);
          this.updateQuakeMask(glyph.owner,state);
          continue;
        }
      }else{
        const floor=this.stormGlyphFloor(glyph);
        if(!glyph.settled){
          glyph.vy=Math.min(900,glyph.vy+600*dt);
          glyph.vx+=this.gustVelocity*.05*dt;
          glyph.x+=glyph.vx*dt;glyph.y+=glyph.vy*dt;
          glyph.angle+=glyph.omega*dt;
          const surface=this.stormGlyphFloor(glyph);
          if(glyph.y>=surface){glyph.y=surface;glyph.vy=0;glyph.vx*=.55;glyph.settled=true;}
        }else{
          glyph.vx+=this.gustVelocity*.05*dt;
          glyph.vx*=Math.max(.93,1-dt*1.5);
          glyph.x+=glyph.vx*dt;
          glyph.y=this.stormGlyphFloor(glyph);
          glyph.angle+=glyph.omega*dt*.03;
        }
        if(glyph.age>=11||glyph.x< -80||glyph.x>this.w+80){
          state.hidden.delete(glyph.characterIndex);
          this.updateQuakeMask(glyph.owner,state);
          continue;
        }
      }
      const alpha=glyph.mode==='fall'?fxClamp((11-glyph.age)/2,0,1):1;
      ctx.save();ctx.translate(glyph.x,glyph.y);ctx.rotate(glyph.angle);
      ctx.font=glyph.font;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=glyph.color;ctx.globalAlpha=alpha;
      ctx.fillText(glyph.ch,0,0);ctx.restore();remaining.push(glyph);
    }
    this.quakeGlyphs=remaining;
    for(const [node,state] of [...this.quakeTextStates]){
      if(!node.isConnected||!state.hidden.size){
        this.restoreQuakeStyle(node,state.before);
        this.quakeTextStates.delete(node);
      }
    }
  }
  restoreQuakeText(restoreTilt=true){
    this.quakeGlyphs=[];
    for(const [node,state] of this.quakeTextStates)
      this.restoreQuakeStyle(node,state.before);
    this.quakeTextStates.clear();
  }
  resetQuake(){this.finishQuakeCards();this.restoreQuakeText(true);}
  groundSnowAt(x){
    // Read the same spatially smoothed profile used by drawGroundSnow().
    // This is a geometric contact surface, NOT a flat scene-wide floor.
    if(!this.config.bottom_edge_effects||!this.snowline?.length)return 0;
    const bins=this.snowline,last=bins.length-1;
    const position=fxClamp(x/8,0,last),start=Math.min(last,Math.floor(position));
    const smooth=i=>{
      const at=fxClamp(i,0,last);
      return bins[at]*.76+(bins[Math.max(0,at-1)]+bins[Math.min(last,at+1)])*.12;
    };
    return fxClamp(smooth(start)+(smooth(Math.min(last,start+1))-smooth(start))*(position-start),0,this.snowHeightCap('ground'));
  }
  stormGlyphFloor(glyph,x=glyph.x){
    // Canvas uses textBaseline=middle in both storm and quake animations.
    // Foot offset from TextMetrics, not half the nominal font size: avoids
    // the visible air gap between a fallen glyph and the snow surface.
    const inkFoot=Number.isFinite(glyph.footOffset)?glyph.footOffset:glyph.fontSize*.34;
    const width=Number.isFinite(glyph.width)?glyph.width:glyph.fontSize*.55;
    const angle=Math.abs(glyph.angle||0);
    const projectedFoot=Math.max(0,inkFoot*Math.abs(Math.cos(angle))+
      width*.47*Math.abs(Math.sin(angle)));
    return this.h-1-this.groundSnowAt(x)-projectedFoot;
  }
  launchLetters(){
    // Storm-text effects are card LABELS, never birthday letter balloons.
    // Distinct texts, not individual glyphs, count against the user limit.
    if(!this.storm||!this.windActive||Math.max(this.windKmh,this.gustKmh)<95||
       !this.windComponentX||!this.config.storm_letters||!this.active()||
       this.letterBursts.length>=this.config.storm_text_count)return false;
    const eligible=this.labels.filter(item=>{
      const node=item.node;if(!node.isConnected||this.quakeTextStates.has(node)||
        this.letterBursts.some(b=>b.node===node))return false;
      const r=node.getBoundingClientRect(),cs=getComputedStyle(node);
      return r.height>=10&&r.top<this.h&&r.bottom>0&&r.left<this.w&&r.right>0&&
        cs.visibility!=="hidden"&&cs.display!=="none"&&!!node.textContent?.trim();
    });
    if(!eligible.length)return false;
    const selected=eligible[Math.floor(Math.random()*eligible.length)],node=selected.node;
    const rect=node.getBoundingClientRect(),style=getComputedStyle(node),text=node.textContent.trim();
    const font=style.font||`${style.fontSize} ${style.fontFamily}`;
    const ctx=this.ctx;ctx.save();ctx.font=font;
    ctx.textBaseline="middle";
    const metrics=Array.from(text).map(char=>ctx.measureText(char));
    const widths=metrics.map(m=>m.width);
    ctx.restore();
    const total=widths.reduce((sum,w)=>sum+w,0);
    const scale=total>rect.width*1.35?rect.width/Math.max(1,total):1;
    const windSign=this.windComponentX; // A storm can never invent a direction.
    const fontSize=fxClamp(parseFloat(style.fontSize)||16,9,65);
    let advance=0;
    const glyphs=Array.from(text).map((char,index)=>{
      const x=rect.left+advance*scale;
      advance+=widths[index];
      return {char,x,y:rect.top+rect.height*.5,
        vx:windSign*this.random(75,150)+this.random(-20,20),
        vy:-this.random(22,95), // Upward launch impulse; NOT vertical wind.
        angle:0,omega:this.random(-4.2,4.2),width:widths[index]*scale,
        footOffset:Math.max(0,metrics[index].actualBoundingBoxDescent||fontSize*.34),
        floor:false,hitFloor:false,out:false,fontSize,restAngle:0};
    });
    const before=node.style.getPropertyValue("opacity"),priority=node.style.getPropertyPriority("opacity");
    const originalOpacity=fxClamp(Number(style.opacity)||1,0,1);
    node.style.setProperty("opacity","0","important");
    this.letterBursts.push({node,before,priority,originalOpacity,glyphs,font,color:style.color,
      elapsed:0,phase:"flying",fadeAge:0,fadeDuration:this.random(2.0,3.2),windSign});
    return true;
  }
  drawLetters(ctx,dt){
    for(const burst of [...this.letterBursts]){
      if(!burst.node.isConnected){
        this.restoreStormText(burst);
        this.letterBursts.splice(this.letterBursts.indexOf(burst),1);
        continue;
      }
      burst.elapsed+=dt;
      // When the bearing changes to 0°/180°, stop the wind-driven flight
      // and fade the actual Home Assistant label back in smoothly.
      if(burst.phase==="flying"&&(!this.windActive||!this.windComponentX)){
        burst.phase="returning";burst.fadeAge=0;
      }
      if(burst.phase==="flying"){
        let countVisible=0;
        ctx.save();ctx.font=burst.font;ctx.textBaseline="middle";ctx.textAlign="left";
        ctx.fillStyle=burst.color;
        const force=fxClamp(Math.max(this.windKmh,this.gustKmh,95)*2.1,200,600);
        const sign=this.windComponentX; // Honor live direction changes.
        for(const glyph of burst.glyphs){
          if(glyph.out)continue;
          const air=sign*force;
          // Gravity, NOT wind, drives vertical movement. The letters land on
          // the actual bumpy snow cap and glide along its interpolated profile.
          glyph.vx=fxClamp(glyph.vx+air*dt,-850,850);
          const previousY=glyph.y;
          glyph.x+=glyph.vx*dt;
          const floor=this.stormGlyphFloor(glyph);
          if(glyph.floor){
            const rise=previousY-floor;
            // Steep banks launch a small hop; gentle slopes are traversed
            // continuously. No clipping through a tall drift or a sudden
            // teleport upward to the new snow height.
            if(rise>Math.max(3.5,glyph.fontSize*.22)){
              glyph.floor=false;
              glyph.vy=-Math.min(190,40+rise*9+Math.abs(glyph.vx)*.11);
              glyph.y=previousY;
            }else{
              glyph.y=floor;
              const ahead=this.groundSnowAt(glyph.x+Math.sign(glyph.vx)*Math.min(glyph.fontSize,15));
              const behind=this.groundSnowAt(glyph.x-Math.sign(glyph.vx)*Math.min(glyph.fontSize,15));
              const tilt=fxClamp(Math.atan2(behind-ahead,Math.max(12,glyph.fontSize*2)),-.36,.36);
              glyph.restAngle+=(tilt-glyph.restAngle)*Math.min(1,dt*9);
              glyph.angle=glyph.restAngle+Math.sin(this.t*12+glyph.x*.07)*.035;
              // Snow drag is weaker than a storm: the letter still blows out.
              glyph.vx*=Math.max(.92,1-dt*(1.9+Math.abs(tilt)*3));
            }
          }
          if(!glyph.floor){
            glyph.vy=Math.min(1050,glyph.vy+660*dt);
            glyph.y+=glyph.vy*dt;
            glyph.angle+=glyph.omega*dt;
            // Swept contact: catch a glyph on top of the current bank even
            // when the frame step is larger than a shallow snow drift.
            if(glyph.y>=floor&&glyph.vy>=0){
              glyph.y=floor;
              if(!glyph.hitFloor){
                glyph.hitFloor=true;
                glyph.vy=-Math.abs(glyph.vy)*this.random(.09,.17);
              }else{
                glyph.vy=0;glyph.floor=true;glyph.restAngle=glyph.angle;
              }
            }
          }
          if(glyph.x<-(glyph.fontSize*3+45)||glyph.x>this.w+glyph.fontSize*3+45){
            glyph.out=true;continue;
          }
          ctx.save();ctx.translate(glyph.x,glyph.y);ctx.rotate(glyph.angle);
          ctx.fillText(glyph.char,0,0);ctx.restore();countVisible++;
        }
        ctx.restore();
        // Restore labels after off-screen departure or a bounded time.
        if(!countVisible||burst.elapsed>=10){
          burst.phase="returning";burst.fadeAge=0;
        }
      }
      if(burst.phase==="returning"){
        burst.fadeAge+=dt;
        const progress=fxClamp(burst.fadeAge/burst.fadeDuration,0,1);
        const easing=progress*progress*(3-2*progress);
        // Smoothly return the original *DOM text* at its original position.
        // Preserve the author's pre-existing inline opacity at completion.
        burst.node.style.setProperty("opacity",String(Math.max(.001,burst.originalOpacity*easing)),"important");
        if(progress>=1){
          this.restoreStormText(burst);
          this.letterBursts.splice(this.letterBursts.indexOf(burst),1);
        }
      }
    }
  }
  frame(now){
    this.raf=0;if(!this.active()){this.ensureLoop();return;}
    const start=performance.now();
    const elapsed=this.last?Math.min((now-this.last)/1000,.05):.016;this.last=now;this.acc+=elapsed;
    // Smooth up to 60 fps when there is headroom, automatically reduce
    // frequency on constrained dashboards instead of visibly dropping frames.
    const targetStep=this.config.quality==='low'?1/30:
      this.config.quality==='high'?1/60:
      this.frameCost>17?1/30:this.frameCost>11?1/45:1/60;
    if(this.acc<targetStep*.90){this.raf=requestAnimationFrame(t=>this.frame(t));return;}
    const dt=Math.min(this.acc,.05);this.acc=Math.max(0,this.acc-dt);this.t+=dt;
    const ctx=this.ctx;ctx.clearRect(0,0,this.w,this.surfaceH||this.h);
    this.scanDom(now);
    this.frameCounter++;
    // Reuse a single body list in the air field and particle collision
    // routines; avoid hundreds of allocations per rendered frame.
    this.particleBodies=[...this.gifts,...this.eggs,...this.balloons,...this.nameBalloonGroups];
    this.updateScenePhysics(dt);
    this.stepQuakeCards(dt);
    if((this.frameCounter%70)===0)this.refreshCardAnimations();
    const level=this.config.intensity/100;
    // Multi-frequency envelope creates smooth gusts with calmer intervals.
    // A cached velocity keeps flakes and raindrops in the SAME gust field.
    const gustEnvelope=Math.pow(.5+.5*Math.sin(this.t*.9+Math.sin(this.t*.23)*2.1),2.1);
    const squall=.5+.5*Math.sin(this.t*1.7+Math.sin(this.t*.43)*.9);
    this.gustMix=this.config.wind_gusts?(gustEnvelope*.74+squall*.26):.35;
    // Numeric speed determines the field; a checked wind effect with 0 km/h
    // must not invent a gust, even when its corresponding preset is active.
    const base=(this.windKmh||this.gustKmh)?
      Math.min(390,this.windKmh*2.7+Math.max(0,this.gustKmh-this.windKmh)*2.6):0;
    const gustScalar=this.windActive?base*(this.config.wind_gusts?.72+.48*this.gustMix:1):0;
    this.gustVelocity=this.windComponentX*gustScalar;
    this.gustVelocityY=0; // Gravity/buoyancy remain independent of wind.
    if((this.enabledPhenomena.has("snow")||this.enabledPhenomena.has("rain")||this.enabledPhenomena.has("hail"))&&this.cardAnimations.size&&this.t-(this.lastSnowCardFollow||0)>.12){
      this.lastSnowCardFollow=this.t;
      // Snow belongs to its card: follow wind-driven card translations without
      // rescanning the entire DOM. Only snow-bearing cached cards are measured.
      for(const shelf of this.shelves.values()){
        if(!shelf.node.isConnected)continue;
        const rect=shelf.node.getBoundingClientRect();
        shelf.x=rect.left;shelf.y=rect.top;
      }
      this.rebuildShelfIndex();
    }
    const phenomena=this.enabledPhenomena;
    if(phenomena.has("sun"))this.drawClear(ctx,dt,level);
    if(phenomena.has("night"))this.drawNight(ctx,dt,level);
    if(phenomena.has("clouds"))this.drawCloud(ctx,dt,level);
    if(phenomena.has("rain"))this.drawRain(ctx,dt,level);
    if(phenomena.has("snow"))this.drawSnow(ctx,dt,level);
    if(phenomena.has("hail"))this.drawHail(ctx,dt,level);
    if(phenomena.has("fog"))this.drawFog(ctx,dt,level);
    if(phenomena.has("frost"))this.drawFrost(ctx,dt,level);
    if(phenomena.has("freezing_rain"))this.drawFreezingRain(ctx,dt,level);
    if(phenomena.has("heat"))this.drawHeat(ctx,dt,level);
    if(phenomena.has("sweat"))this.drawHeatSweat(ctx,dt,level);
    if(phenomena.has("rainbow"))this.drawRainbow(ctx,dt,level);
    if(phenomena.has("dust"))this.drawDust(ctx,dt,level);
    if(phenomena.has("lightning"))this.drawLightning(ctx,dt,level);
    if(phenomena.has("wind")&&this.windActive){this.drawWind(ctx,dt,level);this.drawWindCursor(ctx,level);}
    // Existing snow stays visibly attached to cards after snowfall stops.
    // It is not teleported away by a change of weather condition.
    this.drawCardSnowCaps(ctx);
    // The accumulation is persistent until it melts or is wiped away; a
    // weather transition must not hide a nonzero ground snow layer.
    this.drawGroundSnow(ctx);
    this.drawFallingEdgeSnow(ctx,dt);
    this.drawSnowChunks(ctx,dt);
    this.drawHoliday(ctx,dt,level);
    this.drawBirthday(ctx,dt);

    this.paintPointerSnow(ctx);
    this.paintSplashes(ctx,dt);
    if(!this.quake&&this.storm&&this.windComponentX!==0&&this.config.storm_letters&&
       Math.max(this.windKmh,this.gustKmh)>=95&&this.t>this.nextLetters){
      // User's slider is the desired simultaneous number of DISTINCT texts,
      // not a rarely reached upper cap. Stop only when eligible labels run out.
      const target=this.config.storm_text_count;
      for(let i=this.letterBursts.length;i<target;i++)if(!this.launchLetters())break;
      this.nextLetters=this.t+this.random(.6,1.3);
    }
    // Keep falling and fade-in alive after gusts subside; never hide text forever.
    if(this.letterBursts.length)this.drawLetters(ctx,dt);
    if(this.quakeGlyphs.length)this.drawQuakeGlyphs(ctx,dt);
    // Per-frame readback is O(unique cards carrying decorations), not O(DOM):
    // fixed overlays follow WAAPI / CSS card sway, parent transforms and scrolling.
    if(this.eggs.length||this.gifts.some(g=>g.rest))this.refreshDecorations(true);
    const cost=performance.now()-start;
    this.frameCost=this.frameCost*.94+cost*.06;
    if(this.config.quality==="auto"&&this.frameCounter%75===0){
      if(this.frameCost>17)this.detail=Math.max(.35,this.detail-.12);
      else if(this.frameCost<9)this.detail=Math.min(.94,this.detail+.05);
    }
    this.raf=requestAnimationFrame(t=>this.frame(t));
  }
  drawCardSnowCaps(ctx){
    if(!this.config.snow_edges)return;
    for(const shelf of this.shelves.values()){
      if(shelf.depth<.15||shelf.w<6||shelf.x>this.w||shelf.x+shelf.w<0)continue;
      // Wind makes accumulated snow ripple on its OWN card, while the
      // entire snow overlay follows the same rigid-body card rotation.
      if(this.windActive&&this.config.wind_cards&&this.windComponentX&&this.windPower>.15)
        shelf.snowDirty=true;
      this.paintSnowShelf(shelf);
      if(!shelf.snowCanvas)continue;
      const animated=this.cardAnimations.has(shelf.node)||this.quakeCards.has(shelf.node);
      if(animated){
        const r=shelf.node.getBoundingClientRect();
        const transform=getComputedStyle(shelf.node).transform;
        let angle=0;
        if(transform&&transform!=='none'&&typeof DOMMatrixReadOnly!=='undefined'){
          const matrix=new DOMMatrixReadOnly(transform);
          angle=Math.atan2(matrix.b,matrix.a);
        }
        // Independent CSS rotate property carries earthquake shaking in
        // addition to normal WAAPI wind sway; keep snow aligned to the card.
        const cssRotate=parseFloat(getComputedStyle(shelf.node).rotate);
        if(Number.isFinite(cssRotate))angle+=cssRotate*Math.PI/180;
        const width=shelf.node.offsetWidth||shelf.w;
        const height=shelf.node.offsetHeight||shelf.h;
        ctx.save();ctx.translate(r.left+r.width*.5,r.top+r.height*.5);
        ctx.rotate(angle);
        ctx.drawImage(shelf.snowCanvas,-width*.5,-height*.5-(shelf.snowCanvasOffset||50),width,shelf.snowCanvas.height);
        ctx.restore();
      }else ctx.drawImage(shelf.snowCanvas,shelf.x,shelf.y-(shelf.snowCanvasOffset||50));
    }
  }
  paintSnowShelf(shelf){
    const width=Math.max(1,Math.ceil(shelf.w));
    const offset=Math.max(50,Math.ceil(this.h*this.config.snow_max_card_pct/100)+5);
    const height=offset+Math.max(6,Math.ceil(Math.max(shelf.leftY,shelf.rightY))+5);
    shelf.snowCanvasOffset=offset;
    let target=shelf.snowCanvas;
    if(!target||target.width!==width||target.height!==height){
      target=document.createElement("canvas");target.width=width;target.height=height;
      shelf.snowCanvas=target;shelf.snowDirty=true;
    }
    if(!shelf.snowDirty)return;
    if(shelf._snowPaintAt!==undefined && this.t-shelf._snowPaintAt<.075)return;
    shelf._snowPaintAt=this.t;shelf.snowDirty=false;
    const ctx=target.getContext("2d");if(!ctx)return;
    ctx.clearRect(0,0,width,height);
    const bins=shelf.snowBins;if(!bins)return;
    const steps=Math.max(12,Math.ceil(width/4));
    const yAt=pos=>offset+fxShelfYAt(shelf,shelf.x+pos)-shelf.y;
    const windRipples=this.windActive&&this.config.wind_cards&&this.windComponentX!==0?
      Math.min(1.75,this.windPower*1.15)*Math.min(1,this.config.intensity/55):0;
    const snowTop=pos=>{
      const height=fxSnowHeightAt(shelf,shelf.x+pos);
      if(height<.10||!windRipples)return height;
      const sway=windRipples*Math.sin(this.t*6.5+pos*.063+shelf.seed)*Math.min(1,height/3);
      return fxClamp(height+sway,0,this.snowHeightCap('card'));
    };
    ctx.beginPath();
    for(let i=0;i<=steps;i++){
      const x=width*i/steps,y=yAt(x)-snowTop(x);
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    for(let i=steps;i>=0;i--){const x=width*i/steps;ctx.lineTo(x,yAt(x));}
    ctx.closePath();
    const g=ctx.createLinearGradient(0,0,0,height);
    g.addColorStop(0,"#ffffff");g.addColorStop(.64,"#f6fbff");g.addColorStop(1,"#cfe6f5");
    ctx.fillStyle=g;ctx.fill();
    for(let i=1;i<bins.length-1;i++){
      const mass=bins[i];if(mass<.55)continue;
      const x=i/(bins.length-1)*width,y=yAt(x)-mass*.7;
      const grain=Math.min(2.6,.6+mass*.19);
      ctx.beginPath();ctx.ellipse(x,y,grain*1.5,grain*.68,((i*73)%17-8)*.04,0,Math.PI*2);
      ctx.fillStyle="rgba(255,255,255,.9)";ctx.fill();
    }
  }
  catchBirthdaySnowflake(flake,oldY){
    if(!this.birthdayActive||flake.depth<.48)return false;
    // The drop must CROSS the actual upper silhouette. Only upper hemisphere
    // intersections stick; flanks and lower portions pass or slide away.
    for(const b of this.balloons){
      const horizontal=(flake.x-b.x)/(b.r*.92);
      if(Math.abs(horizontal)>.87)continue;
      const domeY=b.y-b.r*(1.54-.25*horizontal*horizontal);
      if(oldY>domeY+1||flake.y<domeY)continue;
      const windward=this.gustVelocity===0?1:(horizontal*this.windDir<=.35?1:.45);
      b.snow=fxClamp((b.snow||0)+flake.r*.18*windward,0,12);
      return true;
    }
    // The names consist of independently floating balloon glyphs. Their
    // previous frame hit boxes provide cheap and stable collision geometry.
    for(const group of this.nameBalloonGroups){
      for(const letter of group.letters){
        if(letter.popped||!letter.hit)continue;
        const {x,y,size}=letter.hit;
        const dx=(flake.x-x)/(size*.43);
        if(Math.abs(dx)>.88)continue;
        const domeY=y-size*(.49-.10*dx*dx);
        if(oldY>domeY+1||flake.y<domeY)continue;
        letter.snow=fxClamp((letter.snow||0)+flake.r*.12,0,9);
        return true;
      }
    }
    return false;
  }
  shedBalloonSnow(x,y,quantity){
    // Snow physically detaches and falls back onto the next card or floor.
    // Bound the chunks to protect low-power Home Assistant tablets.
    if(quantity<.14||this.snowChunks.length>=280)return;
    const amount=Math.max(.2,quantity)*3.1;
    this.snowChunks.push({x,y,vx:this.gustVelocity*.25+this.random(-18,18),vy:this.random(14,32),
      r:fxClamp(2+amount,2,8),mass:amount,source:null});
  }
  updateBalloonSnow(b,dt,x,y,r){
    if(!this.enabledPhenomena?.has("snow")){
      // Balloon caps obey the same freezing/no-data rule as card and floor snow.
      const melt=this.snowMeltRate();
      if(melt>0)b.snow=Math.max(0,(b.snow||0)-dt*melt*.75);
      return;
    }
    const force=Math.abs(this.gustVelocity);
    if(force>95&&b.snow>.2){
      const lost=Math.min(b.snow,dt*(force-95)/85*(this.storm?3.5:1.75));
      b.snow-=lost;
      if(this.t-(b.shedAt||0)>.22&&lost>.015){
        this.shedBalloonSnow(x,y-r*.9,lost*5);
        b.shedAt=this.t;
      }
    }
  }
  drawSnow(ctx,dt,level){
    const count=Math.min(this.config.quality==="low"?110:260,
      Math.floor(level*(42+this.w*this.h/7600)*this.detail*Math.sqrt(this.snowFactor||0)));
    if(!this.particles.length){for(let i=0;i<count;i++){
      const p=this.spawnSnow();p.y=this.random(-30,this.h);this.particles.push(p);
    }}
    while(this.particles.length<count)this.particles.push(this.spawnSnow());
    if(this.particles.length>count)this.particles.length=count;
    for(const p of this.particles){
      const x0=p.x,y0=p.y,air=this.flowAt(p.x,p.y);
      // Low terminal speed, strong cross-wind drift and sleigh-induced vortices.
      p.vx+=(air.x-p.vx)*Math.min(1,dt*(this.windActive?4.5:9));
      // Snow settles even in an updraft; drag and terminal speed are bounded.
      const targetVy=Math.max(28,85*Math.max(.65,p.depth)+air.y*.27);
      p.vy+=(targetVy-(p.vy||0))*Math.min(1,dt*2.7);
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      const hit=this.traceParticle(x0,y0,p.x,p.y,null,p.interactsCards===false);
      // Most foreground flakes pass through cards. Only a separate, stable
      // minority can deposit on their top-facing edges.
      if(hit&&this.particleSnowContact(hit,p)){
        Object.assign(p,this.spawnSnow());continue;
      }
      if(p.y>this.h+2||p.x>this.w+p.r||p.x<-p.r){
        Object.assign(p,this.spawnSnow());continue;
      }
      const size=p.r*p.depth*4.6;
      ctx.globalAlpha=Math.min(1,.4+p.depth*.44);
      ctx.drawImage(this.snowSprite,p.x-size/2,p.y-size/2,size,size);
    }
    ctx.globalAlpha=1;ctx.shadowBlur=0;
  }
  detachGroundSnowForScroll(distance){
    if(!this.config.bottom_edge_effects||!this.config.snow_scroll||!this.snowline?.length)return;
    const travel=Math.min(118,Math.max(12,Math.abs(distance)*.8));
    // One uninterrupted strip, with a single y, velocity and saved surface.
    // Keeping one complete height field avoids the visible seams which arose
    // when the old code cut the snowbank into independently falling blocks.
    let sheet=this.edgeSnowFalls[0];
    if(sheet){
      sheet.y=Math.max(this.h-155,sheet.y-Math.min(55,travel*.38));
      sheet.vy=0;sheet.holdUntil=this.t+.16;
      if(this.snowline.some(v=>v>.08)){
        for(let i=0;i<Math.min(sheet.values.length,this.snowline.length);i++)
          sheet.values[i]+=this.snowline[i];
        this.snowline.fill(0);
        this.clampSnowBins(sheet.values,this.snowHeightCap('ground'));
      }
      this.ensureLoop();return;
    }
    if(!this.snowline.some(v=>v>.35))return;
    sheet={start:0,values:Float32Array.from(this.snowline),y:this.h-travel,
      vy:0,vx:0,holdUntil:this.t+.16,age:0};
    this.edgeSnowFalls=[sheet];this.snowline.fill(0);this.ensureLoop();
  }
  finishEdgeSnowFalls(){
    if(!this.edgeSnowFalls?.length)return;
    const cap=this.snowHeightCap('ground');
    for(const sheet of this.edgeSnowFalls){
      const shift=Math.round((sheet.vx||0)/8);
      for(let j=0;j<sheet.values.length;j++){
        const index=sheet.start+j+shift;
        if(this.snowline&&index>=0&&index<this.snowline.length)
          this.snowline[index]=Math.min(cap,this.snowline[index]+sheet.values[j]);
      }
    }
    this.edgeSnowFalls=[];
  }
  drawFallingEdgeSnow(ctx,dt){
    if(!this.edgeSnowFalls.length)return;
    const sheet=this.edgeSnowFalls[0],cap=this.snowHeightCap('ground');
    if(!sheet||cap<=0){this.edgeSnowFalls=[];return;}
    sheet.age+=dt;
    if(this.t>=sheet.holdUntil){
      sheet.vy=Math.min(950,sheet.vy+760*dt);
      // Entire surface drifts as one sheet; no independently displaced slabs.
      sheet.vx=fxClamp(sheet.vx+this.gustVelocity*.15*dt,-30,30);
      sheet.y+=sheet.vy*dt;
    }
    if(sheet.y>=this.h-1){this.finishEdgeSnowFalls();return;}
    const left=sheet.start*8+sheet.vx,edge=sheet.y,values=sheet.values;
    if(!values.length)return;
    const g=ctx.createLinearGradient(0,edge-Math.min(cap,48),0,edge);
    g.addColorStop(0,'rgba(255,255,255,.99)');g.addColorStop(1,'rgba(212,233,248,.97)');
    ctx.save();ctx.beginPath();ctx.moveTo(left,edge);
    // The entire 1-D surface is drawn in a single CLOSED path, including
    // zero-height hollows. No seams, gaps, or overlapping rect edges.
    ctx.lineTo(left,edge-Math.min(cap,values[0]));
    for(let i=1;i<values.length;i++)
      ctx.lineTo(left+i*8,edge-Math.min(cap,values[i]));
    ctx.lineTo(left+(values.length-1)*8,edge);
    ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.restore();
  }
  drawGroundSnow(ctx){
    if(!this.config.bottom_edge_effects||!this.snowline?.some(v=>v>.08))return;
    const edge=this.h,g=ctx.createLinearGradient(0,edge-46,0,edge);
    g.addColorStop(0,"rgba(255,255,255,.98)");g.addColorStop(.65,"rgba(239,248,255,.98)");g.addColorStop(1,"rgba(211,231,247,.97)");
    ctx.beginPath();ctx.moveTo(0,edge);
    for(let i=0;i<this.snowline.length;i++){
      ctx.lineTo(i*8,edge-this.groundSnowAt(i*8));
    }
    ctx.lineTo(this.w,edge);ctx.closePath();ctx.fillStyle=g;ctx.fill();
  }
  // Paint coarse rainfall in depth, then a virtual glass surface in front of the dashboard.
  drawRain(ctx,dt,level){
    const profile=FX_RAIN_PROFILE[this.rainProfile]||FX_RAIN_PROFILE.moderate;
    const area=this.w*this.h;
    const count=Math.min(this.config.quality==="low"?350:650,
      Math.floor(level*(10+area/13500*profile.fall)*this.detail*Math.sqrt(this.rainFactor||0)));
    if(!this.rainParticles.length&&count>0)
      for(let i=0;i<count;i++)this.rainParticles.push(this.spawnRain(true));
    while(this.rainParticles.length<count)this.rainParticles.push(this.spawnRain());
    if(this.rainParticles.length>count)this.rainParticles.length=count;
    ctx.lineCap="round";
    for(const p of this.rainParticles){
      const prevX=p.x,prevY=p.y,air=this.flowAt(p.x,p.y);
      const gust=air.x;
      p.vx+=(gust-p.vx)*Math.min(1,9.5*dt);
      p.vy+=(1180+air.y*.5-p.vy)*Math.min(1,1.8*dt);
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      const hit=this.traceParticle(prevX,prevY,p.x,p.y,null,p.interactsCards===false);
      if(hit){this.rainCollision(hit,p);Object.assign(p,this.spawnRain());continue;}
      if(p.y>this.h+25||p.x<-p.width||p.x>this.w+p.width){Object.assign(p,this.spawnRain());continue;}
      const crosswind=p.vx;
      ctx.beginPath();ctx.strokeStyle=`rgba(190,219,245,${p.a})`;ctx.lineWidth=p.width;
      ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-crosswind/Math.max(1,p.vy)*p.len,p.y-p.len);ctx.stroke();
    }
    this.paintCardWetEdges(ctx,dt,level);
    // The lower screen edge also gets wet when there is no HA card in view.
    if(this.config.bottom_edge_effects&&this.floorWetness>.005){
      ctx.save();ctx.fillStyle=`rgba(156,204,238,${Math.min(.32,this.floorWetness*.20)})`;
      ctx.fillRect(0,this.h-3,this.w,2);ctx.restore();
      this.floorWetness=Math.max(0,this.floorWetness-dt*.12);
    }
    if(!this.config.glass_rain)return;
    const cards=[...this.shelves.values()].filter(s=>s.w>95&&s.y>0&&s.y<this.h-25);
    if(!cards.length){this.drops=[];return;}
    const target=Math.min(this.config.quality==="low"?18:35,
      Math.ceil(this.shelves.size*3.2*profile.glass));
    if(this.drops.length>target)this.drops.length=target;
    // Approximate coalescence with a bounded neighbor sample rather than O(N²) full comparison.
    if(profile.stream>.5&&this.t-this.lastMerge>.35){
      this.lastMerge=this.t;
      for(let i=0;i<Math.min(this.drops.length,45);i++){
        const a=this.drops[i];if(a.y<0||a.y>this.h)continue;
        for(let k=1;k<=5;k++){
          const j=(i+k*17)%this.drops.length;if(j===i)continue;
          const b=this.drops[j];
          if(Math.abs(a.x-b.x)>a.r+b.r||Math.abs(a.y-b.y)>a.r+b.r)continue;
          a.r=Math.min(11,Math.sqrt(a.r*a.r+b.r*b.r));a.stuck=false;a.vy=Math.max(a.vy,2);
          b.age=10000;b.y=this.h+100;break;
        }
      }
    }
    const keptDrops=[];
    for(const p of this.drops){
      if(p.age>9000)continue;
      p.age+=dt;
      if(p.stuck&&p.r>3.1&&p.age>p.hold){p.stuck=false;p.vy=2;}
      if(!p.stuck){
        p.vy=Math.min(120*profile.speed,p.vy+(38+p.r*6)*profile.speed*dt);
        p.y+=p.vy*dt;p.x+=(Math.sin(this.t*2.7+p.r)*3+this.gustVelocity*.025)*dt;
        p.trail.push({x:p.x,y:p.y,r:p.r*.53});
        if(p.trail.length>Math.ceil(5+profile.stream*19))p.trail.shift();
      }
      const shelf=this.shelves.get(p.card);
      if(!shelf||p.y>shelf.y+Math.min(shelf.h*.33,85)||
         p.x<shelf.x-6||p.x>shelf.x+shelf.w+6)continue;
      for(let i=0;i<p.trail.length;i++){
        const tr=p.trail[i];ctx.beginPath();ctx.fillStyle=`rgba(165,195,225,${.03+i*.009})`;
        ctx.ellipse(tr.x,tr.y,tr.r*.52,tr.r*1.5,0,0,Math.PI*2);ctx.fill();
      }
      // A pear-shaped glass drop plus a soft, non-linear water trail.
      ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=.72;
      const dr=p.r;ctx.fillStyle="rgba(180,214,238,.46)";
      ctx.beginPath();ctx.moveTo(-dr*.08,-dr*1.7);ctx.bezierCurveTo(dr*.45,-dr*1.3,dr*1.1,-dr*.65,dr*.92,dr*.28);
      ctx.bezierCurveTo(dr*.7,dr*1.1,-dr*.6,dr*1.15,-dr*.94,dr*.3);
      ctx.bezierCurveTo(-dr*1.03,-dr*.48,-dr*.32,-dr*1.14,-dr*.08,-dr*1.7);ctx.fill();
      ctx.fillStyle="rgba(246,252,255,.62)";ctx.beginPath();ctx.ellipse(-dr*.28,-dr*.22,dr*.18,dr*.38,-.2,0,Math.PI*2);ctx.fill();ctx.restore();
      keptDrops.push(p);
    }
    this.drops=keptDrops;
    // No full-screen water streams: cards alone have wet edges.
    ctx.fillStyle=`rgba(150,182,214,${level*profile.veil})`;ctx.fillRect(0,0,this.w,this.h);
  }
  drawHail(ctx,dt,level){
    const count=Math.min(this.config.quality==='low'?95:170,
      Math.floor(level*(18+this.w*this.h/22000)*this.detail*Math.sqrt(this.hailFactor||0)));
    if(!this.hailStones.length&&count>0)
      for(let i=0;i<count;i++)this.hailStones.push(this.spawnHail(true));
    while(this.hailStones.length<count)this.hailStones.push(this.spawnHail());
    this.hailStones.length=count;
    for(const p of this.hailStones){
      const oldX=p.x,oldY=p.y,air=this.flowAt(p.x,p.y);
      p.vx+=(air.x-p.vx)*Math.min(1,dt*2.8);
      p.vy+=(500+air.y*.35)*dt;p.vy=Math.min(810,p.vy);
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      const hit=p.vy>0?this.traceParticle(oldX,oldY,p.x,p.y,null,p.interactsCards===false):null;
      if(hit&&(hit.kind==='shelf'||hit.kind==='body'||hit.kind==='floor'&&this.config.bottom_edge_effects)&&
          (hit.ny<-.25||Math.abs(hit.nx)>.5)){
        p.x=hit.x+hit.nx*(p.r+1);p.y=hit.y+hit.ny*(p.r+1);
        // Reflect normal momentum (top OR side) with restitution: a side
        // impact changes horizontal velocity, while top impacts jump upward.
        const impact=p.vx*hit.nx+p.vy*hit.ny;
        if(impact<0){const restitution=this.random(.22,.44);
          p.vx-=(1+restitution)*impact*hit.nx;
          p.vy-=(1+restitution)*impact*hit.ny;
        }
        if(hit.ny<-.25)p.vy=Math.min(-68,p.vy);
        if(Math.abs(hit.nx)>.5)p.vx=hit.nx*Math.max(55,Math.abs(p.vx));
        p.bounces++;
        // Hail must visibly ricochet and shed ice flecks on hard card edges.
        if(hit.kind==='shelf'&&this.splashes.length<115){
          for(let i=0;i<3;i++)this.splashes.push({kind:'ice',x:hit.x,y:hit.y,
            vx:hit.nx*this.random(35,90)+this.random(-55,55),
            vy:hit.ny*this.random(50,130)+this.random(-35,10),life:.30,max:.30});
        }
        if(p.bounces>=3){Object.assign(p,this.spawnHail());continue;}
      }
      if(p.y>this.h+p.r||p.x<-p.r*3||p.x>this.w+p.r*3){Object.assign(p,this.spawnHail());continue;}
      ctx.fillStyle="rgba(238,247,255,.94)";ctx.strokeStyle="rgba(130,167,197,.8)";ctx.lineWidth=.55;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
  }
  drawMixedSnow(ctx,dt,level){
    const target=Math.floor(level*(18+this.w*this.h/26000)*this.detail);
    while(this.mixFlakes.length<target)this.mixFlakes.push(this.spawnSnow());
    this.mixFlakes.length=target;
    for(const p of this.mixFlakes){
      const x0=p.x,y0=p.y,air=this.flowAt(p.x,p.y);
      p.vx+=(air.x-p.vx)*dt*1.3;p.vy+=(100-p.vy)*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      const hit=this.traceParticle(x0,y0,p.x,p.y,null,p.interactsCards===false);
      if(hit&&this.particleSnowContact(hit,p)){Object.assign(p,this.spawnSnow());continue;}
      if(p.y>this.h||p.x<-p.r||p.x>this.w+p.r){Object.assign(p,this.spawnSnow());continue;}
      const size=p.r*4.8;ctx.drawImage(this.snowSprite,p.x-size/2,p.y-size/2,size,size);
    }
  }
  drawLightning(ctx,dt,level){
    const period=(this.lightningRate===null?6:60/Math.max(.1,this.lightningRate))/Math.max(.12,level);
    if(!this.lightningNext)this.lightningNext=this.t+this.random(period*.65,period*1.35);
    if(this.t>this.lightningNext){this.lightningAge=.23;this.lightningNext=this.t+this.random(period*.65,period*1.35);}
    if(this.lightningAge>0){
      this.lightningAge-=dt;
      const a=Math.max(0,this.lightningAge/.23)*(.07+level*.17);
      ctx.fillStyle=`rgba(231,242,255,${a})`;ctx.fillRect(0,0,this.w,this.h);
    }
  }
  drawNight(ctx,dt,level){
    const g=ctx.createRadialGradient(this.w*.8,this.h*.05,1,this.w*.8,this.h*.05,this.w*.85);
    g.addColorStop(0,`rgba(143,173,225,${level*.14})`);g.addColorStop(1,"rgba(122,162,200,0)");
    ctx.fillStyle=g;ctx.fillRect(0,0,this.w,this.h);
  }
  drawFog(ctx,dt,level){
    const density=fxClamp(this.config.fog_density/100,0,1);
    if(density<=0){this.mist.length=0;this.fogHoles.length=0;return;}
    // Draw fog separately at a reduced resolution. Erasing a pointer trail
    // must not erase the clouds, rain, snow, or any previously painted effect.
    const scale=this.config.quality==='low'?.55:.67;
    const width=Math.max(1,Math.ceil(this.w*scale)),height=Math.max(1,Math.ceil(this.h*scale));
    if(!this.fogCanvas){this.fogCanvas=document.createElement('canvas');this.fogCtx=this.fogCanvas.getContext('2d',{alpha:true});}
    if(this.fogCanvas.width!==width||this.fogCanvas.height!==height){
      this.fogCanvas.width=width;this.fogCanvas.height=height;
    }
    const fc=this.fogCtx;if(!fc)return;
    fc.setTransform(scale,0,0,scale,0,0);fc.clearRect(0,0,this.w,this.h);
    const fogLevel=fxClamp(density/.55,0,1.82);
    const fogCount=Math.min(21,Math.floor((4+7*this.detail)*(this.fogFactor??1)*Math.sqrt(fogLevel)*Math.sqrt(level)));
    while(this.mist.length<fogCount)this.mist.push(this.spawnMist());
    this.mist.length=fogCount;
    const visibility=this.visibilityKm===null?1:fxClamp(2/Math.max(.15,this.visibilityKm),.4,1.8);
    const humidity=this.humidity===null?1:fxClamp(.5+this.humidity/100,.5,1.5);
    const opacity=fxClamp(level*.54*visibility*humidity*fogLevel,0,.91);
    fc.fillStyle=`rgba(240,245,249,${opacity})`;fc.fillRect(0,0,this.w,this.h);
    for(const m of this.mist){
      m.x+=m.vx*dt;m.y+=m.vy*dt;
      if(m.x-m.r>this.w)m.x=-m.r;
      const gradient=fc.createRadialGradient(m.x,m.y,0,m.x,m.y,m.r);
      gradient.addColorStop(0,`rgba(249,252,255,${fxClamp(m.alpha*level*3.5*fogLevel,0,.6)})`);
      gradient.addColorStop(1,'rgba(249,252,255,0)');
      fc.fillStyle=gradient;fc.fillRect(m.x-m.r,m.y-m.r,m.r*2,m.r*2);
    }
    // Fog recovers continuously behind the moving pointer. Segments are
    // recorded on actual pointer events; a stationary pointer adds nothing.
    if(this.config.cursor_fog&&this.fogHoles.length){
      fc.save();fc.globalCompositeOperation='destination-out';fc.lineCap='round';
      for(const path of this.fogHoles){
        path.life=Math.max(0,path.life-dt*.32);
        if(path.life<=0)continue;
        const strength=path.life*path.life;
        for(const [width,alpha] of [[178,.12],[122,.20],[78,.48],[46,.51]]){
          fc.strokeStyle=`rgba(0,0,0,${alpha*strength})`;
          fc.lineWidth=width;fc.beginPath();fc.moveTo(path.x0,path.y0);
          fc.lineTo(path.x1,path.y1);fc.stroke();
        }
      }
      fc.restore();this.fogHoles=this.fogHoles.filter(path=>path.life>0);
    }else if(!this.config.cursor_fog)this.fogHoles.length=0;
    ctx.drawImage(this.fogCanvas,0,0,this.w,this.h);
  }
  makeCloudSprite(variant=0){
    const c=document.createElement('canvas');c.width=580;c.height=230;
    const a=c.getContext('2d');
    // Multiple overlapping vapor densities, softened at every edge. The cloud
    // is a rasterized image (once), not a repeated cartoon ellipse outline.
    const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
    const rand=rng(9817+variant*449);
    for(let i=0;i<52;i++){
      const x=45+rand()*495,y=95+rand()*82;
      const rx=38+rand()*85,ry=18+rand()*48;
      const g=a.createRadialGradient(x,y,0,x,y,rx);
      // Blue-gray vapor provides contrast even on a bright HA dashboard;
      // overlapping translucent cells create natural billows, not hard ovals.
      const alpha=.10+rand()*.14;
      g.addColorStop(0,`rgba(112,134,165,${alpha})`);
      g.addColorStop(.46,`rgba(155,176,197,${alpha*.64})`);
      g.addColorStop(.79,`rgba(183,200,215,${alpha*.19})`);
      g.addColorStop(1,'rgba(200,218,235,0)');
      a.save();a.translate(x,y);a.scale(1,ry/rx);a.translate(-x,-y);
      a.fillStyle=g;a.fillRect(x-rx,y-rx,rx*2,rx*2);a.restore();
    }
    a.save();a.globalCompositeOperation='destination-in';
    const fadeX=a.createLinearGradient(0,0,c.width,0);
    fadeX.addColorStop(0,'rgba(0,0,0,0)');fadeX.addColorStop(.14,'rgba(0,0,0,1)');
    fadeX.addColorStop(.84,'rgba(0,0,0,1)');fadeX.addColorStop(1,'rgba(0,0,0,0)');
    a.fillStyle=fadeX;a.fillRect(0,0,c.width,c.height);
    const fadeY=a.createLinearGradient(0,0,0,c.height);
    fadeY.addColorStop(0,'rgba(0,0,0,0)');fadeY.addColorStop(.22,'rgba(0,0,0,1)');
    fadeY.addColorStop(.83,'rgba(0,0,0,1)');fadeY.addColorStop(1,'rgba(0,0,0,0)');
    a.fillStyle=fadeY;a.fillRect(0,0,c.width,c.height);a.restore();
    return c;
  }
  drawCloud(ctx,dt,level){
    const density=this.cloudCoverage===null?.75:fxClamp(this.cloudCoverage/100,.18,1);
    const count=Math.max(0,Math.min(12,Math.round((2+9*density)*this.detail*(this.cloudFactor||0)*Math.sqrt(level))));
    if(!this.cloudSprites)this.cloudSprites=[0,1,2,3].map(k=>this.makeCloudSprite(k));
    while(this.clouds.length<count){
      const width=this.random(Math.min(140,this.w*.42),Math.min(630,Math.max(180,this.w*.82)));
      this.clouds.push({x:this.random(-this.w*.12,this.w*.86),y:this.random(-18,this.h*.54),
        w:width,h:width*(230/580),speed:this.random(.7,1.25),alpha:0,
        phase:this.random(0,10),shade:this.random(.52,.90),sprite:Math.floor(this.random(0,4))});
    }
    // Adaptive quality can change count every few seconds. NEVER truncate the
    // existing cloud objects or introduce a new random position for an old
    // cloud. Extra sprites fade out; on recovery they fade in at their last
    // location. Existing clouds are cheap to keep (at most twelve sprites).
    ctx.save();
    for(let i=0;i<this.clouds.length;i++){
      const c=this.clouds[i],target=i<count?1:0;
      c.alpha=fxClamp((c.alpha??1)+(target?dt*.75:-dt*.75),0,1);
      const drift=this.windActive?this.gustVelocity*.24*c.speed:0;
      const driftY=this.windActive?this.gustVelocityY*.12:0;
      c.x+=drift*dt;c.y+=driftY*dt;
      // Wrap only once the WHOLE sprite has left the visible viewport. Never
      // teleport a partially visible cloud, even during mobile height changes.
      if(drift>0&&c.x>=this.w){c.x=-c.w;c.erodedCanvas=null;c.dissolved=0;}
      else if(drift<0&&c.x+c.w<=0){c.x=this.w;c.erodedCanvas=null;c.dissolved=0;}
      // Compare against a stable surface height: mobile browser chrome must
      // not move the vertical wrap boundary back and forth during scroll.
      const worldH=this.surfaceH||this.h;
      if(driftY>0&&c.y>=worldH){c.y=-c.h;c.erodedCanvas=null;c.dissolved=0;}
      else if(driftY<0&&c.y+c.h<=0){c.y=worldH;c.erodedCanvas=null;c.dissolved=0;}
      if(c.alpha<=0)continue;
      ctx.globalAlpha=Math.min(.76,level*c.shade)*c.alpha*(1-(c.dissolved||0));
      ctx.drawImage(c.erodedCanvas||this.cloudSprites[c.sprite],c.x,c.y,c.w,c.h);
    }
    ctx.restore();
  }
  drawClear(ctx,dt,level){
    const r=Math.max(this.w,this.h)*.9,g=ctx.createRadialGradient(this.w*.8,0,5,this.w*.8,0,r);
    const light=this.uvIndex===null?1:fxClamp(.35+this.uvIndex/7,.35,1.55);
    g.addColorStop(0,`rgba(255,215,119,${level*.12*light})`);g.addColorStop(1,"rgba(255,210,120,0)");
    ctx.fillStyle=g;ctx.fillRect(0,0,this.w,this.h);
  }
  makeFrostSprite(variant=0){
    // Rasterize once. Hexagonal dendritic ice: six growth axes, paired side
    // branches at several distances, smaller secondary forks, crystal core.
    // Drawing complete sprites instead of 60 independent paths per frame keeps
    // Frost usable on modest Home Assistant tablets.
    const c=document.createElement("canvas");c.width=184;c.height=184;
    const g=c.getContext("2d");
    let state=(0x9284c53^Math.imul(variant+17,2654435761))>>>0;
    const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
    const armLen=57+random()*15,angles=[];
    const tiers=4+(variant%3),core=4+random()*3;
    for(let i=0;i<tiers;i++)angles.push(.25+i/(tiers+1)*.62);
    function outline(){
      for(let arm=0;arm<6;arm++){
        g.save();g.rotate(arm*Math.PI/3);
        g.moveTo(0,0);g.lineTo(armLen,0);
        for(const t of angles){
          const ox=t*armLen;
          const length=armLen*(1-t)*(.53+.08*(variant%4));
          const endX=ox+length*.78,endY=length*.56;
          for(const sign of [-1,1]){
            g.moveTo(ox,0);g.lineTo(endX,sign*endY);
            if(variant%4!==1){
              const midX=ox+length*.43,midY=sign*length*.31;
              g.moveTo(midX,midY);g.lineTo(midX+length*.21,midY+sign*length*.22);
            }
          }
        }
        g.restore();
      }
    }
    g.save();g.translate(92,92);g.rotate((variant%5)*Math.PI/60);
    // A restrained cold shadow makes the ice visible on light cards and dark dashboards.
    g.beginPath();outline();g.lineWidth=3.0;g.strokeStyle="rgba(72,127,171,.47)";g.stroke();
    g.beginPath();outline();g.lineWidth=1.65;g.strokeStyle="rgba(173,220,245,.94)";g.stroke();
    g.beginPath();outline();g.lineWidth=.68;g.strokeStyle="rgba(247,254,255,.96)";g.stroke();
    g.beginPath();for(let i=0;i<6;i++){
      const a=i*Math.PI/3; if(i===0)g.moveTo(Math.cos(a)*core,Math.sin(a)*core);
      else g.lineTo(Math.cos(a)*core,Math.sin(a)*core);
    }g.closePath();g.strokeStyle="rgba(221,247,255,.92)";g.lineWidth=1.25;g.stroke();
    g.restore();return c;
  }
  frostCrystalAt(x,y,touch=false){
    // Frost is drawn into a pointer-transparent canvas, so HTML hit testing
    // cannot identify an ice crystal. Use precisely its rendered card-relative
    // or viewport-relative position, including the current growth scale.
    if(!this.active()||!this.enabledPhenomena.has("frost")||
       !Number.isFinite(x)||!Number.isFinite(y))return null;
    let chosen=null,closest=Infinity;
    for(const f of this.frostSeeds){
      if(f.phase==="pause"||f.growth<.18)continue;
      const shelf=f.node?this.shelves.get(f.node):null;
      if(f.node&&!shelf)continue;
      const cx=shelf?shelf.x+f.u*shelf.w:f.x;
      const cy=shelf?shelf.y+f.v*shelf.h:f.y;
      if(cx<-45||cx>this.w+45||cy<-45||cy>this.h+45)continue;
      // Frost arms occupy about 75% of the cached sprite's full radius.
      // A little extra tolerance makes the small crystals easy to tap.
      const radius=Math.max(7,f.size*f.growth*.78)+(touch?9:4);
      const sq=(x-cx)*(x-cx)+(y-cy)*(y-cy);
      if(sq<=radius*radius&&sq<closest){chosen={seed:f,x:cx,y:cy};closest=sq;}
    }
    return chosen;
  }
  shatterFrostAt(x,y,touch=false){
    const hit=this.frostCrystalAt(x,y,touch);
    if(!hit)return false;
    const {seed:f,x:cx,y:cy}=hit;
    const radius=Math.max(3,f.size*f.growth*.75);
    const count=Math.round(fxClamp(12+radius*.7,14,this.config.quality==='low'?24:42));
    const palette=['#e9fbff','#c6efff','#a6dcf3','#f8ffff','#8bc2e3'];
    for(let i=0;i<count;i++){
      // Emit fragments from all six crystalline arms, not one undifferentiated
      // central puff. Ordinary shard physics supplies gravity and wind.
      const arm=i%6*Math.PI/3+this.random(-.25,.25);
      const reach=this.random(.13,1)*radius;
      const direction=arm+this.random(-.7,.7),speed=this.random(42,160);
      this.shards.push({
        x:cx+Math.cos(arm)*reach,y:cy+Math.sin(arm)*reach,
        vx:Math.cos(direction)*speed+this.gustVelocity*.16,
        vy:Math.sin(direction)*speed-60,
        spin:this.random(-11,11),rot:this.random(0,Math.PI*2),
        life:this.random(.65,1.35),max:1.35,size:this.random(1.3,4),
        color:palette[i%palette.length],ice:true
      });
    }
    if(this.shards.length>1150)this.shards.splice(0,this.shards.length-1150);
    // Disappear instantly, then grow back naturally after a short cooldown.
    f.growth=0;f.phase='pause';f.age=0;f.pause=this.random(3.2,6.6);
    this.ensureLoop();
    return true;
  }
  drawFrost(ctx,dt,level){
    // Frost can nucleate anywhere on the dashboard AND on cards, not only
    // around card rims. Grid-jitter avoids artificial rows or dense piles.
    if(!this.frostSprites)this.frostSprites=Array.from({length:12},(_,i)=>this.makeFrostSprite(i));
    const targetCount=Math.min(65,Math.max(14,Math.round(this.w*this.h/21500*this.detail)));
    const visibleCount=Math.min(targetCount,Math.round(targetCount*Math.sqrt(level)));
    const cards=[...this.shelves.values()].filter(s=>s.w>95&&s.h>35&&s.x<this.w&&s.y<this.h);
    if(!this.frostSeeds.length){
      const cols=Math.max(2,Math.ceil(Math.sqrt(targetCount*this.w/Math.max(1,this.h))));
      const rows=Math.ceil(targetCount/cols);
      for(let i=0;i<targetCount;i++){
        const col=i%cols,row=Math.floor(i/cols);
        const anchor=cards.length>0&&Math.random()<.30;
        let node=null,u=0,v=0;
        if(anchor){
          const shelf=cards[Math.floor(this.random(0,cards.length))];
          node=shelf.node;u=this.random(.09,.91);
          v=Math.random()<.42?this.random(.0,.13):this.random(.18,.86);
        }
        this.frostSeeds.push({node,u,v,
          x:(col+this.random(.14,.86))/cols*this.w,
          y:(row+this.random(.12,.88))/rows*this.h,
          growth:0,size:this.random(17,39),speed:this.random(.18,.31),
          phase:"grow",age:0,hold:this.random(5,14),pause:this.random(.4,3.5),
          sprite:Math.floor(this.random(0,12)),opacity:this.random(.50,.90)});
      }
    }
    ctx.save();
    const temperature=this.temperatureC;
    const grow=this.config.test_mode?1:temperature===null?0:fxClamp((1.2-temperature)/5,0,1);
    for(let frostIndex=0;frostIndex<this.frostSeeds.length;frostIndex++){
      const f=this.frostSeeds[frostIndex];
      const shelf=f.node?this.shelves.get(f.node):null;
      if(f.node&&!shelf){f.node=null;f.growth=0;f.phase="grow";f.age=0;}
      if(grow<=0){f.growth=Math.max(0,f.growth-dt*.22);continue;}
      f.age+=dt;
      if(f.phase==="grow"){
        f.growth=Math.min(1,f.growth+dt*f.speed*(.6+.4*grow));
        if(f.growth>=1){f.phase="hold";f.age=0;}
      }else if(f.phase==="hold"){
        if(f.age>=f.hold){f.phase="melt";f.age=0;}
      }else if(f.phase==="melt"){
        f.growth=Math.max(0,f.growth-dt*.225);
        if(f.growth<=.01){
          f.phase="pause";f.age=0;
        }
      }else if(f.phase==="pause"&&f.age>=f.pause){
        const home=cards.length&&Math.random()<.30?cards[Math.floor(this.random(0,cards.length))]:null;
        f.node=home?.node||null;f.u=this.random(.05,.95);f.v=this.random(.05,.92);
        f.x=this.random(0,this.w);f.y=this.random(0,this.h);
        f.size=this.random(17,39);f.sprite=Math.floor(this.random(0,this.frostSprites.length));
        f.speed=this.random(.18,.31);f.opacity=this.random(.50,.90);
        f.hold=this.random(5,14);f.pause=this.random(.4,3.5);
        f.phase="grow";f.age=0;f.growth=0;
      }
      if(f.growth<.01||frostIndex>=visibleCount)continue;
      const x=shelf?shelf.x+f.u*shelf.w:f.x;
      const y=shelf?shelf.y+f.v*shelf.h:f.y;
      if(x<-45||x>this.w+45||y<-45||y>this.h+45)continue;
      const diameter=f.size*2*f.growth;
      ctx.globalAlpha=fxClamp(level*(.35+f.growth*.85)*f.opacity*1.35,0,.93);
      ctx.drawImage(this.frostSprites[f.sprite],x-diameter/2,y-diameter/2,diameter,diameter);
    }
    ctx.restore();
  }
  drawFreezingRain(ctx,dt,level){
    // Icy glaze only on card rims. Sensor-verified freezing precipitation.
    for(const shelf of this.shelves.values()){
      if(shelf.y<0||shelf.y>this.h||shelf.w<95)continue;
      const y=shelf.y;
      ctx.save();ctx.strokeStyle=`rgba(201,239,254,${level*.48})`;ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(shelf.x+10,y+1);ctx.lineTo(shelf.x+shelf.w-10,y+1);ctx.stroke();ctx.restore();
    }
  }
  drawHeat(ctx,dt,level){
    // Whole-card overlay; all its children retain exactly their normal layout.
    for(const shelf of this.shelves.values()){
      if(shelf.w<95||shelf.h<35||shelf.y>this.h||shelf.y+shelf.h<0)continue;
      ctx.save();ctx.beginPath();
      ctx.roundRect(shelf.x,shelf.y,shelf.w,shelf.h,
        Math.min(15,Math.max(0,shelf.leftX||0)));
      ctx.clip();
      const waveCount=Math.max(4,Math.min(14,Math.floor(shelf.h/28)));
      for(let j=0;j<waveCount;j++){
        const y=shelf.y+(j+.50)/waveCount*shelf.h;
        ctx.beginPath();
        for(let i=0;i<=24;i++){
          const x=shelf.x+i/24*shelf.w;
          const yy=y+Math.sin(this.t*.95+i*.48+j*.85)*2.6;
          if(i===0)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);
        }
        ctx.strokeStyle=`rgba(255,195,121,${level*.075})`;
        ctx.lineWidth=5;ctx.stroke();
        ctx.strokeStyle=`rgba(255,232,193,${level*.12})`;
        ctx.lineWidth=.75;ctx.stroke();
      }
      ctx.restore();
    }
  }
  drawHeatSweat(ctx,dt,level){
    const shelves=[...this.shelves.values()].filter(s=>s.w>95&&s.h>45&&s.y<this.h&&s.y+s.h>0);
    if(!shelves.length)return;
    const cap=Math.min(36,Math.round(shelves.length*5*Math.sqrt(level)));
    if(this.sweatDrops.length>cap)this.sweatDrops.length=cap;
    while(this.sweatDrops.length<cap){
      const sh=shelves[Math.floor(this.random(0,shelves.length))];
      this.sweatDrops.push({node:sh.node,u:this.random(.05,.95),v:this.random(.04,.93),
        r:this.random(1.0,2.4),speed:this.random(3,10)});
    }
    ctx.save();for(const d of this.sweatDrops){
      const sh=this.shelves.get(d.node);if(!sh)continue;
      d.v+=d.speed/Math.max(sh.h,40)*dt;
      if(d.v>.97)d.v=this.random(.02,.10);
      const x=sh.x+d.u*sh.w,y=sh.y+d.v*sh.h;
      ctx.fillStyle=`rgba(154,204,229,${level*.42})`;
      ctx.beginPath();ctx.ellipse(x,y,d.r*.82,d.r*1.50,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle=`rgba(241,252,255,${level*.30})`;ctx.lineWidth=.55;
      ctx.beginPath();ctx.moveTo(x-d.r*.18,y-d.r*.75);ctx.lineTo(x-d.r*.24,y);ctx.stroke();
    }ctx.restore();
  }
  drawRainbow(ctx,dt,level){
    // Diffuse atmospheric light, no discrete hard-painted semicircle bands.
    const cx=this.w*.68,cy=this.h*1.04,outer=Math.min(this.w*.70,this.h*.95);
    const inner=outer-Math.min(95,outer*.23);
    const gradient=ctx.createRadialGradient(cx,cy,inner-13,cx,cy,outer+15);
    const alpha=fxClamp(level*.34,0,.42);
    for(const [stop,color] of [
      [0,'rgba(106,91,224,0)'],[.12,`rgba(110,98,211,${alpha*.36})`],
      [.23,`rgba(86,144,236,${alpha*.55})`],[.36,`rgba(101,198,181,${alpha*.58})`],
      [.49,`rgba(184,210,117,${alpha*.64})`],[.62,`rgba(252,215,119,${alpha*.63})`],
      [.75,`rgba(245,146,101,${alpha*.61})`],[.88,`rgba(226,101,125,${alpha*.42})`],
      [1,'rgba(226,101,125,0)']])gradient.addColorStop(stop,color);
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,outer+16,Math.PI,Math.PI*2);
    ctx.arc(cx,cy,inner-14,Math.PI*2,Math.PI,true);ctx.closePath();ctx.clip();
    ctx.fillStyle=gradient;ctx.fillRect(0,0,this.w,this.h);ctx.restore();
  }
  drawDust(ctx,dt,level){
    const count=Math.round(level*(16+this.w*this.h/41000));
    while(this.dustParticles.length<count)this.dustParticles.push({x:this.random(0,this.w),y:this.random(0,this.h),r:this.random(.5,2),phase:this.random(0,7)});
    this.dustParticles.length=count;
    ctx.save();ctx.fillStyle=`rgba(185,151,108,${level*.28})`;
    for(const p of this.dustParticles){p.x+=this.gustVelocity*dt*.83;p.y+=Math.sin(this.t*2+p.phase)*dt*14;
      if(p.x>this.w+4)p.x=-4;if(p.x< -4)p.x=this.w+4;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }
  drawVignette(ctx,opacity){
    const g=ctx.createRadialGradient(this.w/2,this.h/2,this.h*.2,this.w/2,this.h/2,this.w*.85);
    g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,`rgba(37,54,78,${opacity})`);
    ctx.fillStyle=g;ctx.fillRect(0,0,this.w,this.h);
  }
  // A non-interactive pointer trail simulates gust-driven drift. The actual system
  // pointer and click coordinates are never changed by a web page.
  drawWindCursor(ctx,level){
    if(!this.windComponentX||!this.config.cursor_wind||!this.pointer.active||this.config.cursor_strength<=0)return;
    const strength=this.windPower*this.config.cursor_strength/100;
    const x=this.pointer.x+this.windDir*strength*(11+7*Math.sin(this.t*2.4));
    const y=this.pointer.y+strength*3*Math.sin(this.t*3.1);
    ctx.save();ctx.lineCap="round";
    for(let i=4;i>=1;i--){
      const gx=x-this.windDir*i*(8+strength*6),gy=y+Math.sin(this.t*4+i)*i*1.8;
      ctx.beginPath();ctx.lineWidth=Math.max(.6,3-i*.55);
      ctx.strokeStyle=`rgba(197,223,248,${(5-i)*.032*level})`;
      ctx.moveTo(gx-5*this.windDir,gy-3);ctx.lineTo(gx+4*this.windDir,gy+3);ctx.stroke();
    }
    const gradient=ctx.createRadialGradient(x,y,0,x,y,10+strength*8);
    gradient.addColorStop(0,`rgba(230,245,255,${.13*level})`);
    gradient.addColorStop(1,"rgba(230,245,255,0)");
    ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(x,y,10+strength*8,0,2*Math.PI);ctx.fill();ctx.restore();
  }
  drawWind(ctx,dt,level){
    if(!this.windComponentX)return; // No wind streaks at 0°/180°.
    const count=Math.floor(level*(12+28*(this.storm?1.8:1)));
    while(this.windLines.length<count)this.windLines.push({x:this.random(-this.w,this.w),y:this.random(0,this.h),len:this.random(35,145),speed:this.random(130,320),alpha:this.random(.045,.15),phase:this.random(0,7)});
    if(this.windLines.length>count)this.windLines.length=count;
    ctx.lineCap="round";
    const wx=this.windComponentX;
    for(const s of this.windLines){
      const speed=s.speed*dt*(.5+this.windPower);
      s.x+=wx*speed; // Wind streaks stay on their horizontal screen lane.
      if(s.x>this.w+170)s.x=-160;if(s.x< -170)s.x=this.w+160;
      ctx.beginPath();ctx.lineWidth=this.storm?1.3:.85;ctx.strokeStyle=`rgba(205,226,242,${s.alpha*level*(this.storm?1.7:1)})`;
      ctx.moveTo(s.x,s.y);ctx.quadraticCurveTo(s.x-wx*s.len*.5,s.y-7,
        s.x-wx*s.len,s.y);ctx.stroke();
    }
  }
}

const FX_FEATURE_TRANSLATIONS={
  de:{snowThaw:'Gefallenen Schnee bei Plusgraden langsam abtauen lassen',quakeTitle:'Erdbeben',quakeHelp:'Optionaler Magnituden-Sensor. Ausschließlich ein ausdrücklich gewählter numerischer Sensor kann ein Erdbeben auslösen; die Entfernung einer Geolocation-Entität ist keine Magnitude.',quakeEnabled:'Erdbebeneffekt aktivieren',quakeSensor:'Erdbeben-Sensor (Entitäts-ID)',quakeAttr:'Magnitude im Sensorattribut (state = Sensorwert)',quakeThreshold:'Auslösen ab Magnitude',quakeDropText:'Texte und Zahlen können herunterfallen oder sich verdrehen',quakeLeaveTilt:'Schrägstellungen nach dem Beben beibehalten',quakeTestStrength:'Test-Magnitude',quakeTest:'Erdbeben jetzt testen',quakeReset:'Schrägstellungen zurücksetzen',quakeTestHelp:'Die Animation verändert keine Home-Assistant-Messwerte und beschädigt keine Karten.'},
  en:{snowThaw:'Gradually melt settled snow above 0 °C',quakeTitle:'Earthquake',quakeHelp:'Optional magnitude sensor. Only an explicitly selected numeric sensor can trigger the earthquake. A geolocation entity distance is not a magnitude.',quakeEnabled:'Enable earthquake effect',quakeSensor:'Earthquake sensor (entity ID)',quakeAttr:'Magnitude sensor attribute (state = sensor value)',quakeThreshold:'Trigger at magnitude',quakeDropText:'Text and numbers may fall or become tilted',quakeLeaveTilt:'Preserve postquake tilted labels',quakeTestStrength:'Test magnitude',quakeTest:'Test earthquake now',quakeReset:'Reset tilted labels',quakeTestHelp:'The visual effect never changes Home Assistant readings or damages cards.'}
};
class WeatherFXGlobalControl extends HTMLElement {
  constructor(){
    super();this.attachShadow({mode:"open"});this.isOpen=false;this._engine=null;this.activeTab="sources";
    this._renderedLanguage="";this._renderedAdmin=null;this._liveSignature="";this._sourceSignature="";this._birthdaySignature="";this._operationalSignature="";
    this._sourceDisclosure={metrics:false,events:false};
  }
  set engine(v){this._engine=v;this.mount();}
  get engine(){return this._engine;}
  get l(){return this.engine?.language||"de";}
  tr(key){return FX_FEATURE_TRANSLATIONS[this.l]?.[key]||FX_LOCAL[this.l]?.[key]||FX_TRANSLATIONS[this.l]?.[key]||key;}
  connectedCallback(){if(!this.shadowRoot.firstChild&&this.engine)this.mount();}
  mount(){
    if(!this.engine)return;
    const t=k=>this.tr(k),r=this.shadowRoot;
    const admin=this.engine.canConfigure();this._renderedAdmin=admin;if(!admin)this.activeTab="holidays";
    this._renderedLanguage=this.l;this._liveSignature="";this._sourceSignature="";this._birthdaySignature="";this._operationalSignature="";
    const flag=(key,label)=>`<label class="toggle"><span>${label}</span><input type="checkbox" data-key="${key}"></label>`;
    const range=(key,label,min,max,unit="",step=1)=>`<label class="range"><span>${label} <output data-out="${key}"></output></span><input type="range" min="${min}" max="${max}" step="${step}" data-key="${key}" data-unit="${unit}"></label>`;
    const heading=(label,help="")=>`<div class="sectionhead"><h3>${label}</h3>${help?`<p>${help}</p>`:""}</div>`;
    const cards=Object.entries(FX_PHENOMENA).map(([id,f])=>flag(f.flag,`${f.icon} ${f[this.l]}`)).join("");
    const rainControls=[flag('glass_rain',t('glassRain')),flag('fx_splashes',t('rainSplashes'))].join('');
    const snowControls=[flag('bottom_edge_effects',t('edgeEffects')),
      flag('snow_edges',t('snowEdges')),flag('snow_scroll',t('snowScroll')),
      flag('snow_melt',t('snowMelt')),flag('snow_thaw',t('snowThaw'))].join('');
    const windControls=[flag('wind_gusts',t('gustEnabled')),flag('wind_cards',t('swayWholeCards')),
      flag('cursor_wind',t('cursorWind')),flag('storm_letters',t('stormLettersThreshold'))].join('');
    const fogControls=flag('cursor_fog',t('cursorFog'));
    const testFlags=Object.entries(FX_PHENOMENA).map(([id,f])=>`<label class="toggle test-toggle"><span>${f.icon} ${f[this.l]}</span><input type="checkbox" data-test-effect="${id}"></label>`).join("");
    const holidayTestFlags=[["christmas","🎄",t("holidayChristmas")],["easter","🥚",t("easter")],["fireworks","🎆",t("holidayNewyear")],["valentine","💖",t("holidayValentineShort")]]
      .map(([id,icon,label])=>`<label class="toggle test-toggle"><span>${icon} ${label}</span><input type="checkbox" data-test-holiday="${id}"></label>`).join("");
    const presetLabel=k=>({drizzle:t('testRainDrizzle'),cloudburst:t('testRainCloudburst'),
      frost:FX_PHENOMENA.frost[this.l],heat:FX_PHENOMENA.heat[this.l],
      rainbow:FX_PHENOMENA.rainbow[this.l],dust:FX_PHENOMENA.dust[this.l],
      'freezing-rain':FX_PHENOMENA.freezing_rain[this.l]})[k]||FX_TRANSLATIONS[this.l]?.weather?.[k]||k;
    const presets=FX_TEST_CONDITIONS.map(k=>`<option value="${k}">${FX_ICONS[k]||"🌦️"} ${presetLabel(k)}</option>`).join("");
    r.innerHTML=`
      <style>
      :host{--bg:var(--card-background-color,#fff);--soft:var(--secondary-background-color,#f3f5f8);--line:var(--divider-color,#d7dde3);--ink:var(--primary-text-color,#202b34);--sub:var(--secondary-text-color,#637384);--accent:var(--primary-color,#1473d2);font:13px/1.45 var(--ha-font-family,system-ui,-apple-system,"Segoe UI",sans-serif);color:var(--ink);position:fixed;inset:0;pointer-events:none;z-index:2147482000}
      [hidden]{display:none!important}*{box-sizing:border-box}button,select,input{font:inherit;color:inherit}button{cursor:pointer}
      .launcher{position:fixed;bottom:calc(16px + env(safe-area-inset-bottom,0px));right:calc(16px + env(safe-area-inset-right,0px));width:49px;height:49px;border:1px solid var(--line);border-radius:50%;background:var(--bg);box-shadow:0 6px 25px #0003;font-size:23px;pointer-events:auto}
      .backdrop{position:fixed;inset:0;background:#101b2c82;pointer-events:auto}
      .panel{position:fixed;bottom:calc(76px + env(safe-area-inset-bottom,0px));right:14px;width:min(640px,calc(100vw - 28px));max-height:calc(100dvh - 100px);overflow:auto;overscroll-behavior:contain;border:1px solid var(--line);border-radius:16px;background:var(--bg);box-shadow:0 12px 48px #0006;pointer-events:auto}
      .head{padding:16px 18px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;border-bottom:1px solid var(--line)}
      h2{font-size:17px;margin:0}h3{font-size:14px;margin:0;font-weight:700}p{margin:0}.subtitle,.hint,.sectionhead p{font-size:12px;color:var(--sub);line-height:1.55}.subtitle{margin-top:4px}
      .close{width:34px;height:34px;border:0;border-radius:9px;background:var(--soft);font-size:22px;flex-shrink:0}
      .tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;padding:12px 14px;position:sticky;top:0;background:var(--bg);z-index:3;border-bottom:1px solid var(--line)}
      .tab{font-size:11px;min-height:44px;padding:5px 3px;border:1px solid var(--line);background:var(--soft);border-radius:8px;line-height:1.3}
      .tab[aria-selected="true"]{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:700}
      .tabs[data-private-only="true"]{grid-template-columns:minmax(0,1fr)}
      .pane{display:grid;gap:16px;padding:16px 18px 22px;min-width:0}.section{display:grid;gap:10px;min-width:0}.sectionhead{display:grid;gap:5px;padding-top:5px}
      .box{padding:13px;border:1px solid var(--line);border-radius:11px;background:var(--soft);display:grid;gap:9px;min-width:0}
      .toprow{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}.readouts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
      .metric{background:var(--bg);border:1px solid var(--line);border-radius:9px;padding:9px;display:grid;gap:3px;min-width:0}
      .metric strong{font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.metric small{font-size:10px;color:var(--sub);overflow-wrap:anywhere;line-height:1.5}.metric>span{font-size:11px;color:var(--sub)}
      .metric[data-missing="true"] strong{font-style:italic;font-weight:400;color:var(--sub)}.condition{padding:9px;background:var(--bg);border-radius:8px;display:grid;gap:3px}
      .condition strong{font-size:14px}.condition small{color:var(--sub)}.pill{font-size:11px;border:1px solid var(--line);border-radius:30px;padding:3px 8px}
      /* Every operational state uses an intentionally luminous, non-blinking color.
         Dark pill backing keeps bright yellow and cyan legible in light HA themes. */
      .fx-status-pill{--fx-status:#33e5ff;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;
        background:#0b1521;color:var(--fx-status);border:1px solid var(--fx-status);font-weight:750;
        text-shadow:0 0 7px currentColor;box-shadow:0 0 8px var(--fx-status)}
      .fx-status-pill[data-status="live"]{--fx-status:#43ff6b}
      .fx-status-pill[data-status="test"]{--fx-status:#ffed29}
      .fx-status-pill[data-status="error"]{--fx-status:#ff4163}
      .fx-status-pill[data-status="inactive"]{--fx-status:#33e5ff}
      .fx-status-dot{width:7px;height:7px;flex-shrink:0;border-radius:50%;background:currentColor;
        box-shadow:0 0 5px currentColor,0 0 10px currentColor}

      .fx-disclosure{border:1px solid var(--line);border-radius:11px;min-width:0;background:var(--soft);overflow:hidden}
      .fx-disclosure>summary{display:flex;align-items:center;gap:9px;min-height:48px;padding:12px 13px;
        cursor:pointer;list-style:none;user-select:none;outline-offset:-3px}
      .fx-disclosure>summary::-webkit-details-marker{display:none}
      .fx-disclosure>summary::after{content:"";width:7px;height:7px;flex-shrink:0;
        border-right:2px solid currentColor;border-bottom:2px solid currentColor;
        transform:rotate(45deg);transition:transform .16s ease;margin-left:4px;margin-right:4px}
      .fx-disclosure[open]>summary::after{transform:rotate(225deg)}
      .fx-disclosure>summary:focus-visible{outline:2px solid var(--accent);border-radius:9px}
      .fx-disclosure-label{font-size:13px;font-weight:700;min-width:0;flex:1;overflow-wrap:anywhere}
      .fx-disclosure-count{font-size:11px;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}
      .fx-disclosure[open]>summary{border-bottom:1px solid var(--line)}
      .fx-disclosure-body{padding:12px 13px 14px;display:grid;gap:12px;min-width:0}
      .fx-disclosure:not([open])>.fx-disclosure-body{display:none}
      .source-rows{display:grid;gap:9px}.source-row{display:grid;gap:6px;border-bottom:1px solid var(--line);padding-bottom:10px}
      .source-row:last-child{border:0}.source-row>label{font-weight:600}.source-entry{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.68fr);gap:7px}
      select,input[type="text"],input[type="number"]{width:100%;min-width:0;padding:9px;background:var(--bg);border:1px solid var(--line);border-radius:8px}
      input[type="checkbox"]{width:17px;height:17px;flex-shrink:0;accent-color:var(--accent);cursor:pointer}
      :is(input,select):disabled{opacity:.42;cursor:not-allowed;background:var(--soft)}
      input[type="range"]{width:100%;accent-color:var(--accent)}
      .toggle{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:30px;border-bottom:1px solid var(--line);padding:7px 0}.toggle>span{max-width:90%}
      .toggle:last-child{border:0}.switches{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:20px}
      .range{display:grid;gap:5px;font-weight:600}.range output{font-weight:400;color:var(--sub)}
      .group{display:grid;gap:9px}.grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.setting{display:grid;gap:6px}
      .setting label{font-weight:600}.action{padding:9px 11px;background:var(--soft);border:1px solid var(--line);border-radius:9px}.action.primary{background:var(--accent);color:#fff;border-color:var(--accent)}
      .hint.danger{color:#bc4545}
      .birthdays{display:grid;gap:6px}.birthday-entry{display:flex;align-items:center;justify-content:space-between;padding:8px;gap:8px;border:1px solid var(--line);border-radius:8px}.birthday-entry>span{overflow-wrap:anywhere}.birthday-entry button{border:1px solid var(--line);background:var(--soft);border-radius:6px;padding:4px 8px}
      .controls{display:flex;flex-wrap:wrap;gap:8px}.controls>*{flex:1}.foot{padding:9px 18px;border-top:1px solid var(--line);font-size:11px;color:var(--sub)}
      :is(button,input,select):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
      @media(prefers-reduced-motion:reduce){.fx-disclosure>summary::after{transition:none}}
      @media(max-width:570px){.panel{bottom:calc(67px + env(safe-area-inset-bottom,0px));max-height:calc(100dvh - 84px)}.tabs{padding:9px;gap:3px}.tab{font-size:10px}.pane{padding:12px}.switches{grid-template-columns:1fr}.source-entry{grid-template-columns:1fr}.head{padding:13px}}
      </style>
      <button class="launcher" type="button" title="${t("open")}" aria-label="${t("open")}" aria-expanded="false">🌦️</button>
      <div class="backdrop" hidden></div>
      <section class="panel" role="dialog" aria-modal="true" aria-label="Weather FX Dashboard" hidden>
        <header class="head"><div><h2>Weather FX Dashboard</h2><p class="subtitle">${t("settingsSubtitle")}</p></div><button type="button" class="close" aria-label="${t("closeShort")}">×</button></header>
        <nav class="tabs" role="tablist" aria-label="${t("settingsSections")}" ${!admin?'data-private-only="true"':''}>
          <button type="button" role="tab" class="tab" ${admin?"":"hidden"} data-tab="sources" aria-selected="true">🌤️ ${t("tabsWeather")}</button>
          <button type="button" role="tab" class="tab" ${admin?"":"hidden"} data-tab="animations" aria-selected="false">✨ ${t("tabsPhenomena")}</button>
          <button type="button" role="tab" class="tab" data-tab="holidays" aria-selected="false">🎊 ${t("tabsHolidays")}</button>
          <button type="button" role="tab" class="tab" ${admin?"":"hidden"} data-tab="tests" aria-selected="false">🧪 ${t("tabsTests")}</button>
          <button type="button" role="tab" class="tab" ${admin?"":"hidden"} data-tab="display" aria-selected="false">⚙️ ${t("headerGeneral")}</button>
        </nav>
        <main>
          <section class="pane" role="tabpanel" data-pane="sources">
            <div class="section">
              ${heading(t("headerLive"),t("liveMeasurementsHint"))}
              <div class="box"><div class="toprow"><strong id="fx-live-state">–</strong><span class="pill fx-status-pill" id="fx-runtime-status" data-status="inactive" role="status" aria-live="polite"><span class="fx-status-dot" aria-hidden="true"></span><span class="fx-status-label">${t("operationalInactive")}</span></span></div>
              <div id="fx-weather-condition" class="condition"></div><div id="fx-live-grid" class="readouts"></div><p id="fx-live-note" class="hint"></p></div>
            </div>
            <div class="section">
              ${heading(t("headerSource"),t("sourcePrimaryHelp"))}
              <div class="setting"><label for="fx-weather-entity">${t("primaryWeatherEntity")}</label><select id="fx-weather-entity"></select></div>
              <div class="setting"><label for="fx-weather-manual">${t("manualEntity")}</label><input id="fx-weather-manual" type="text" placeholder="weather.home" autocomplete="off"></div>
            </div>
            <details class="fx-disclosure" id="fx-metrics-disclosure" ${this._sourceDisclosure.metrics?"open":""}>
              <summary><span class="fx-disclosure-label">${t("sourceAdvanced")}</span><span class="fx-disclosure-count" id="fx-metric-count"></span></summary>
              <div class="fx-disclosure-body"><p class="hint">${t("sourceHelp")}</p><div class="source-rows" id="fx-source-rows"></div></div>
            </details>
            <details class="fx-disclosure" id="fx-events-disclosure" ${this._sourceDisclosure.events?"open":""}>
              <summary><span class="fx-disclosure-label">${t("sourceExtra")}</span><span class="fx-disclosure-count" id="fx-signal-count"></span></summary>
              <div class="fx-disclosure-body"><p class="hint">${t("sourceExtraHelp")}</p><div class="source-rows" id="fx-signal-rows"></div>
                <div class="section">${heading('🌍 '+t('quakeTitle'),t('quakeHelp'))}
                  <label class="setting">${t('quakeSensor')}<input type="text" autocomplete="off" data-key="quake_sensor" placeholder="sensor.earthquake_magnitude"></label>
                  <label class="setting">${t('quakeAttr')}<input type="text" autocomplete="off" data-key="quake_attribute" placeholder="state"></label>
                  ${range('quake_threshold',t('quakeThreshold'),0,10,'',.1)}
                </div></div>
            </details>
          </section>
          <section class="pane" role="tabpanel" data-pane="animations" hidden>
            <div class="section">${heading(t('intensity'),t('animationsHelp'))}
              ${range('intensity',t('intensity'),0,100,' %')}</div>
            <div class="section">${heading(t('disableGroup'))}<div class="switches">${cards}</div></div>
            <div class="section">${heading('❄️ '+t('snowGroup'),t('cardEffectsHelp'))}
              <div class="switches">${snowControls}</div>
              ${range('snow_max_card_pct',t('snowMaxCard'),0,18,' %')}
              ${range('snow_max_ground_pct',t('snowMaxGround'),0,50,' %')}</div>
            <div class="section">${heading('🌧️ '+t('rainGroup'))}
              <div class="switches">${rainControls}</div></div>
            <div class="section">${heading('💨 '+t('windGroup'))}
              <div class="switches">${windControls}</div>
              ${range('cursor_strength',t('cursorStrength'),0,100,' %')}
              ${range('storm_text_count',t('stormTextCount'),1,8)}
              <p class="hint">${t('stormTextCountHelp')}</p></div>
            <div class="section">${heading('🌫️ '+FX_PHENOMENA.fog[this.l],t('fogDensityHelp'))}
              <div class="switches">${fogControls}</div>
              ${range('fog_density',t('fogDensity'),0,100,' %')}</div>
            <div class="section">${heading('🌍 '+t('quakeTitle'),t('quakeHelp'))}
              <div class="switches">${flag('quake_enabled',t('quakeEnabled'))}
              ${flag('quake_drop_text',t('quakeDropText'))}
              ${flag('quake_leave_tilt',t('quakeLeaveTilt'))}</div></div>
          </section>
          <section class="pane" role="tabpanel" data-pane="holidays" hidden>
            ${admin?heading(t("holidayTitle"),t("holidaysHint")):heading("🎂 "+t("birthdayTitle"),FX_BIRTHDAY_UI[this.l].private)}
            ${admin?flag("holiday_enabled",t("seasonalEnabled")):""}
            <div class="section" ${admin?"":"hidden"}>${heading("🎄 "+t("holidayChristmas"))}${flag("holiday_gifts",t("holidayChristmasNew"))}${range("holiday_gift_count",t("holidayGiftCount"),0,FX_DECORATION_LIMITS.gifts)}
              <p class="hint">${t("christmasNoPresents")}</p></div>
            <div class="section" ${admin?"":"hidden"}>${heading("🥚 "+(this.l==="de"?"Ostern":"Easter"))}${flag("holiday_eggs",t("holidayEasterNew"))}${range("holiday_egg_count",t("holidayEggCount"),0,FX_DECORATION_LIMITS.eggs)}
              <p class="hint">${t("easterNoBunny")}</p></div>
            <div class="section" ${admin?"":"hidden"}>${heading("💖 "+t("holidayValentineShort"))}${flag("holiday_valentine",t("holidayValentine"))}</div>
            <div class="section" ${admin?"":"hidden"}>${heading("🎆 "+t("holidayNewyear"))}${flag("holiday_fireworks",t("holidayFireworks"))}${range("holiday_rocket_rate",t("holidayRocketRate"),0,25,"/min")}</div>
            <div class="section">${admin?heading("🎂 "+t("birthdayTitle"),t("birthdayNoStrings")):""}${admin?flag("birthday_enabled",t("birthdayEnabled")):""}${admin?flag("birthday_letter_balloons",t("birthdayLetters")):""}
              ${admin?range("birthday_balloon_count",t("birthdayBalloonCount"),0,FX_DECORATION_LIMITS.balloons):""}
              <p class="hint" id="fx-birthday-storage" role="status" aria-live="polite"></p>
              <form id="fx-birthday-form" class="grid2"><label class="setting">${t("birthdayName")}<input id="fx-birthday-name" type="text" maxlength="64" autocomplete="off" placeholder="Name"></label>
                <label class="setting">${t("birthdayDate")}<input id="fx-birthday-date" type="text" maxlength="10" placeholder="14.06." autocomplete="off"></label>
                <button type="submit" class="action primary" style="grid-column:1/-1">＋ ${t("birthdayAdd")}</button></form>
              <p id="fx-birthday-error" class="hint danger" hidden></p><div id="fx-birthday-list" class="birthdays"></div>
            </div>
          </section>
          <section class="pane" role="tabpanel" data-pane="tests" hidden>
            ${heading(t("tabsTests"),t("testIsolation"))}
            ${flag("test_mode",t("testMode"))}
            <div class="section"><label class="setting">${t("testPreset")}<select id="fx-test-preset"><option value="">${t("testPresetChoose")}</option>${presets}</select></label>
              <div class="hint">${t("testNoExtra")}</div></div>
            ${heading(t("testPhenomena"),t("testEffectsHint"))}
            <div class="switches">${testFlags}</div>
            <p class="hint">${t("testWindDisabled")} ${t("testDataHint")}</p>
            <div class="section">${heading(t("testReadings"))}
              <div class="grid2">
                ${[["test_temperature","testTemp",.1],["test_wind","testWind",1],["test_gust","testGust",1],["test_bearing","testBearing",1],["test_rain_rate","testRain",.1],["test_snow_rate","testSnowRate",.1],["test_hail_rate","testHailRate",.1],["test_cloud_coverage","testCloudCover",1],["test_visibility","testVisibility",.1],["test_lightning_rate","testLightningRate",1]].map(([key,label,step])=>`<label class="setting">${t(label)}<input type="number" step="${step}" data-key="${key}" ${["test_wind","test_gust","test_bearing"].includes(key)?"data-test-wind-value":""} ${key==="test_rain_rate"?"data-test-rain-value":""} ${key==="test_snow_rate"?"data-test-snow-value":""} ${key==="test_hail_rate"?"data-test-hail-value":""} ${key==="test_cloud_coverage"?"data-test-cloud-value":""} ${key==="test_visibility"?"data-test-fog-value":""} ${key==="test_lightning_rate"?"data-test-lightning-value":""}></label>`).join("")}

              </div></div>
            <div class="section">${heading(t("holidayTest"),t("testSeasonExclusive"))}
              <div class="switches">${holidayTestFlags}${flag("birthday_test","🎂 "+t("birthdayOnly"))}</div></div>
            <div class="section">${heading('🌍 '+t('quakeTitle'),t('quakeTestHelp'))}
              ${range('test_quake_strength',t('quakeTestStrength'),0,10,'',.1)}
              <div class="controls"><button type="button" id="fx-test-quake" class="action">🌍 ${t('quakeTest')}</button>
              <button type="button" id="fx-reset-quake" class="action">↺ ${t('quakeReset')}</button></div></div>
            <button type="button" id="fx-test-reset" class="action">↺ ${t("clearTests")}</button>
          </section>
          <section class="pane" role="tabpanel" data-pane="display" hidden>
            ${flag("enabled",t("enabled"))}
            <label class="setting">${t("quality")}<select data-key="quality"><option value="auto">${t("auto")}</option><option value="low">${t("low")}</option><option value="high">${t("high")}</option></select></label>
            ${flag("dashboard_only",t("onlyDash"))}${flag("show_button",t("showButton"))}
            <label class="setting">${t("lang")}<select data-key="language"><option value="auto">${t("langAuto")}</option><option value="de">Deutsch</option><option value="en">English</option></select></label>
            <button type="button" id="fx-reset" class="action">↺ ${t("resetLabel")}</button>
            <button type="button" id="fx-stop" class="action">⏸ ${t("pauseAll")}</button>
            <p class="hint">${t("reducedMotionHint")}</p>
            <p class="hint" id="fx-settings-storage" role="status" aria-live="polite"></p>
          </section>
        </main>
        <div class="foot">Weather FX Dashboard · ${FX_VERSION} · ${t("settingsFooter")}</div>
      </section>`;
    r.querySelector(".launcher").addEventListener("click",()=>this.toggle());
    r.querySelector(".close").addEventListener("click",()=>this.close());
    r.querySelector(".backdrop").addEventListener("click",()=>this.close());
    for(const button of r.querySelectorAll("[data-tab]"))button.addEventListener("click",()=>this.switchTab(button.dataset.tab));
    r.querySelector(".tabs").addEventListener("keydown",e=>{
      if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
      const tabs=[...r.querySelectorAll("[data-tab]")],index=tabs.indexOf(e.target);if(index<0)return;
      e.preventDefault();const n=e.key==="Home"?0:e.key==="End"?tabs.length-1:
        (index+(e.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;
      this.switchTab(tabs[n].dataset.tab);tabs[n].focus();
    });
    for(const [key,id] of [["metrics","fx-metrics-disclosure"],["events","fx-events-disclosure"]]){
      r.getElementById(id).addEventListener("toggle",event=>{
        if(event.target===r.getElementById(id))this._sourceDisclosure[key]=event.target.open;
      });
    }
    for(const node of r.querySelectorAll("[data-key]")){
      node.addEventListener(node.type==="range"?"input":"change",()=>{
        const value=node.type==="checkbox"?node.checked:
          ["range","number"].includes(node.type)?Number(node.value):node.value;
        if(node.dataset.key==="birthday_test"&&value){
          this.engine.applyConfig({...this.engine.config,birthday_test:true,test_mode:true,enabled:true});
        }else if(node.dataset.key==="test_mode"&&value){
          this.engine.applyConfig({...this.engine.config,test_mode:true,holiday_demo:"auto",test_holidays:[],birthday_test:false,enabled:true});
        }else this.engine.update(node.dataset.key,value);
      });
    }
    for(const node of r.querySelectorAll("[data-test-effect]"))node.addEventListener("change",()=>{
      const test=new Set(this.engine.config.test_effects);
      if(node.checked)test.add(node.dataset.testEffect);else test.delete(node.dataset.testEffect);
      this.engine.applyConfig({...this.engine.config,test_mode:true,test_effects:[...test],enabled:true,
        ...(!this.engine.config.test_mode?{holiday_demo:"auto",birthday_test:false}:{})});
    });
    r.getElementById("fx-test-preset").addEventListener("change",e=>{
      const preset=e.target.value;if(!preset)return;
      const c=this.engine.config;
      const values={drizzle:{test_rain_rate:.25},rainy:{test_rain_rate:4},
        pouring:{test_rain_rate:14},cloudburst:{test_rain_rate:32},
        snowy:{test_temperature:-3,test_snow_rate:3},
        "snowy-rainy":{test_temperature:0,test_snow_rate:2,test_rain_rate:2},
        fog:{test_visibility:.3},frost:{test_temperature:-5},
        heat:{test_temperature:36},lightning:{test_lightning_rate:6},
        hail:{test_hail_rate:5},cloudy:{test_cloud_coverage:90},
        "partlycloudy":{test_cloud_coverage:42},windy:{test_wind:34,test_gust:48},
        "windy-variant":{test_wind:34,test_gust:48,test_cloud_coverage:72},
        "lightning-rainy":{test_rain_rate:10,test_lightning_rate:7},
        "freezing-rain":{test_rain_rate:4,test_temperature:-2}}[preset]||{};
      this.engine.applyConfig({...c,...values,test_mode:true,test_effects:FX_TEST_PRESETS[preset]||[],enabled:true,
        holiday_demo:"auto",test_holidays:[],birthday_test:false});
    });
    for(const node of r.querySelectorAll("[data-test-holiday]"))node.addEventListener("change",()=>{
      const id=node.dataset.testHoliday;
      const selected=new Set(this.engine.config.test_holidays);
      if(node.checked){
        // Radio behavior implemented with checkboxes: every holiday excludes
        // each other, while birthday and all weather checkboxes remain independent.
        for(const other of ["christmas","easter","valentine","fireworks"])selected.delete(other);
        selected.add(id);
      }else selected.delete(id);
      this.engine.applyConfig({...this.engine.config,test_mode:true,test_holidays:[...selected],enabled:true,
        ...(!this.engine.config.test_mode?{birthday_test:false}:{})});
    });
    r.getElementById('fx-test-quake').addEventListener('click',()=>{
      if(!this.engine.config.enabled)this.engine.update('enabled',true);
      this.engine.startQuake(this.engine.config.test_quake_strength);
      this.close();
    });
    r.getElementById('fx-reset-quake').addEventListener('click',()=>this.engine.resetQuake());
    r.getElementById("fx-test-reset").addEventListener("click",()=>{
      this.engine.applyConfig({...this.engine.config,test_mode:false,test_effects:[],test_holidays:[],holiday_demo:"auto",birthday_test:false,demo:"auto"});
    });
    r.getElementById("fx-reset").addEventListener("click",()=>{
      if(window.confirm(this.tr("resetConfirm")))this.engine.resetSettings();
    });
    r.getElementById("fx-stop").addEventListener("click",()=>this.engine.update("enabled",false));
    r.getElementById("fx-weather-entity").addEventListener("change",e=>this.engine.update("entity",e.target.value));
    r.getElementById("fx-weather-manual").addEventListener("change",e=>{
      const id=e.target.value.trim().toLowerCase();
      if(!id||/^weather\.[a-z0-9_]+$/.test(id))this.engine.update("entity",id);
      else{e.target.setCustomValidity(this.tr("invalidWeatherEntity"));e.target.reportValidity();}
    });
    r.getElementById("fx-weather-manual").addEventListener("input",e=>e.target.setCustomValidity(""));
    r.getElementById("fx-birthday-form").addEventListener("submit",e=>{
      e.preventDefault();const name=r.getElementById("fx-birthday-name").value.trim().slice(0,64);
      const date=fxBirthdayParse(r.getElementById("fx-birthday-date").value);
      const message=r.getElementById("fx-birthday-error");
      if(!date){message.textContent=this.tr("birthdayInvalid");message.hidden=false;return;}
      const existing=this.engine.config.birthdays;
      if(existing.some(b=>b.day===date.day&&b.month===date.month&&b.name.toLowerCase()===name.toLowerCase())){
        message.textContent=this.tr("birthdayDuplicate");message.hidden=false;return;
      }
      message.textContent="";message.hidden=true;
      const entry={id:Math.random().toString(36).slice(2,14),name,...date};
      this.engine.changeBirthday("add",entry).then(ok=>{
        if(ok){r.getElementById("fx-birthday-name").value="";r.getElementById("fx-birthday-date").value="";}
      });
    });
    r.addEventListener("keydown",e=>{if(e.key==="Escape"&&this.isOpen){e.stopPropagation();this.close();}});
    this.switchTab(this.activeTab,false);this.refreshConfig();
  }
  switchTab(name,resetScroll=true){
    if(!this.engine?.canConfigure())name="holidays";
    if(!["sources","animations","holidays","tests","display"].includes(name))name="sources";
    this.activeTab=name;const r=this.shadowRoot;
    for(const tab of r.querySelectorAll("[data-tab]")){
      const selected=tab.dataset.tab===name;tab.setAttribute("aria-selected",String(selected));tab.tabIndex=selected?0:-1;
    }
    for(const pane of r.querySelectorAll("[data-pane]"))pane.hidden=pane.dataset.pane!==name;
    if(resetScroll){const panel=r.querySelector(".panel");if(panel)panel.scrollTop=0;}
    if(name==="sources"){this.refreshEntityOptions();this.refreshWeatherData();}
  }
  open(){if(!this.engine?.canManageBirthdays())return;this.isOpen=true;this.display();this.refreshConfig();this.shadowRoot.querySelector(".close")?.focus();}
  close(){this.isOpen=false;this.display();this.shadowRoot.querySelector(".launcher")?.focus();}
  toggle(){this.isOpen?this.close():this.open();}
  display(){
    const r=this.shadowRoot;if(!r.firstChild||!this.engine)return;
    const admin=this.engine.canConfigure(),canOpen=this.engine.canManageBirthdays();if(!canOpen)this.isOpen=false;
    r.querySelector(".launcher").hidden=!canOpen||(admin&&!this.engine.config.show_button&&this.engine.config.enabled);
    r.querySelector(".launcher").setAttribute("aria-expanded",String(this.isOpen));
    r.querySelector(".panel").hidden=!this.isOpen;r.querySelector(".backdrop").hidden=!this.isOpen;
  }
  refreshSourceRows(){
    if(!this.engine||!this.shadowRoot.firstChild)return;
    const r=this.shadowRoot,states=this.engine.hass?.states||{};
    const entities=Object.keys(states).filter(k=>/^(weather|sensor|binary_sensor|number|input_number|input_boolean)\./.test(k)).sort();
    // A collapsed group stays fully functional. Summaries show existing mappings,
    // so hidden overrides remain discoverable without filling the main panel.
    for(const [id,key] of [["fx-metric-count","metric_sources"],["fx-signal-count","phenomenon_sources"]]){
      const count=Object.values(this.engine.config[key]||{}).filter(v=>v?.entity).length;
      const node=r.getElementById(id);if(node)node.textContent=`${count} ${this.tr("sourceAssigned")}`;
    }
    const signature=JSON.stringify([this.l,entities,JSON.stringify(this.engine.config.metric_sources),JSON.stringify(this.engine.config.phenomenon_sources)]);
    if(signature===this._sourceSignature)return;
    this._sourceSignature=signature;
    const mkRow=(key,label,defs,container)=>{
      const spec=defs[key]||{},row=document.createElement("div"),l=document.createElement("label"),body=document.createElement("div"),id=document.createElement("input"),attrs=document.createElement("select");
      row.className="source-row";l.textContent=label;body.className="source-entry";
      id.type="text";id.placeholder=this.tr("sourceAuto");id.setAttribute("list","fx-entities-list");id.value=spec.entity||"";
      id.setAttribute("aria-label",label+" – "+this.tr("sourceEntity"));
      attrs.setAttribute("aria-label",label+" – "+this.tr("sourceAttribute"));
      const populate=(selected="")=>{
        attrs.replaceChildren();const e=states[id.value.trim()];
        const names=e?Object.keys(e.attributes||{}).filter(v=>/^[a-zA-Z0-9_]{1,70}$/.test(v)).sort():[];
        const automatic=FX_METRIC_DEFS[key]?.attribute||"state";
        const all=[...new Set(["state",automatic,selected,...names].filter(Boolean))];
        for(const a of all)attrs.add(new Option(a,a));
        attrs.value=selected&&all.includes(selected)?selected:(id.value.startsWith("weather.")?automatic:"state");
        attrs.disabled=!id.value.trim();
      };
      populate(spec.attribute||"");
      const write=()=>{
        const entity=id.value.trim().toLowerCase(),attribute=attrs.value||"state";
        if(entity&&!/^(weather|sensor|binary_sensor|number|input_number|input_boolean)\.[a-z0-9_]+$/.test(entity)){
          id.setCustomValidity(this.tr("invalidEntity"));id.reportValidity();return;
        }
        const next={...(this.engine.config[container]||{})};
        if(entity)next[key]={entity,attribute};else delete next[key];
        this.engine.update(container,next);
      };
      id.addEventListener("input",()=>id.setCustomValidity(""));
      id.addEventListener("change",()=>{populate();write();});
      attrs.addEventListener("change",write);
      body.append(id,attrs);row.append(l,body);return row;
    };
    let list=r.getElementById("fx-entities-list");if(!list){list=document.createElement("datalist");list.id="fx-entities-list";r.appendChild(list);}
    list.replaceChildren();
    for(const ent of entities){const option=document.createElement("option");option.value=ent;option.label=states[ent]?.attributes?.friendly_name||ent;list.appendChild(option);}
    const metrics=r.getElementById("fx-source-rows"),signals=r.getElementById("fx-signal-rows");
    metrics.replaceChildren();signals.replaceChildren();
    for(const [key,def] of Object.entries(FX_METRIC_DEFS))metrics.appendChild(mkRow(key,this.tr(def.label),this.engine.config.metric_sources,"metric_sources"));
    for(const key of FX_PHENOMENON_SENSORS)signals.appendChild(mkRow(key,FX_PHENOMENA[key][this.l],this.engine.config.phenomenon_sources,"phenomenon_sources"));
  }
  refreshEntityOptions(){
    if(!this.engine||!this.shadowRoot.firstChild)return;
    const e=this.engine,states=e.hass?.states||{},list=fxWeatherEntities(e.hass,e.registryEntities),sel=this.shadowRoot.getElementById("fx-weather-entity");
    if(!sel)return;
    if(e.config.entity&&!list.includes(e.config.entity))list.push(e.config.entity);
    const signature=JSON.stringify([list,JSON.stringify(e.registryEntities),this.l]);
    if(this._entitySelectSignature!==signature){
      this._entitySelectSignature=signature;sel.replaceChildren();sel.add(new Option(this.tr("entityAuto"),""));
      for(const id of list){const name=states[id]?.attributes?.friendly_name||id;sel.add(new Option(name===id?id:`${name} (${id})`,id));}
    }
    sel.value=e.config.entity;
    const manual=this.shadowRoot.getElementById("fx-weather-manual");
    if(manual&&document.activeElement!==manual)manual.value=e.config.entity;
    this.refreshSourceRows();
  }
  refreshOperationalStatus(){
    const badge=this.shadowRoot.getElementById("fx-runtime-status");
    if(!badge||!this.engine)return;
    const state=fxOperationalStatus(this.engine),signature=`${this.l}:${state}`;
    if(signature===this._operationalSignature)return;
    this._operationalSignature=signature;
    const label=state==="live"?this.tr("liveAuto"):state==="test"?this.tr("liveTest"):
      state==="error"?this.tr("operationalError"):this.tr("operationalInactive");
    badge.dataset.status=state;
    badge.querySelector(".fx-status-label").textContent=label;
    badge.title=this.tr({live:"operationalLiveHint",test:"operationalTestHint",error:"operationalErrorHint",inactive:"operationalInactiveHint"}[state]);
    badge.setAttribute("aria-label",label+". "+badge.title);
  }
  refreshWeatherData(){
    if(!this.isOpen||this.activeTab!=="sources"||!this.engine)return;
    const e=this.engine,r=this.shadowRoot,m=e.weatherMetrics||{},orig=e.weatherOrigins||{},states=e.hass?.states||{};
    const sig=JSON.stringify([this.l,e.weatherId,e.weatherState,m,orig,e.config.test_mode,[...e.enabledPhenomena]]);
    if(sig===this._liveSignature)return;this._liveSignature=sig;
    r.getElementById("fx-live-state").textContent=e.weatherName||e.weatherId||this.tr("noEntity");
    const c=r.getElementById("fx-weather-condition");c.replaceChildren();
    const title=document.createElement("strong");title.textContent=fxConditionLabel(e.weatherState,this.l);
    const detail=document.createElement("small");detail.textContent=(e.weatherId||"")+" · "+(e.weatherState||"");c.append(title,detail);
    const grid=r.getElementById("fx-live-grid");grid.replaceChildren();
    const fmt=new Intl.NumberFormat(this.l==="de"?"de-DE":"en-GB",{maximumFractionDigits:2});
    const units={temperatureC:"°C",apparentC:"°C",dewPointC:"°C",humidity:"%",cloudCoverage:"%",pressureHpa:"hPa",uvIndex:"",visibilityKm:"km",windKmh:"km/h",gustKmh:"km/h",windFromDeg:"°",rainRate:"mm/h"};
    for(const [key,def] of Object.entries(FX_METRIC_DEFS)){
      const item=document.createElement("div"),label=document.createElement("span"),value=document.createElement("strong"),source=document.createElement("small");
      item.className="metric";const val=m[key],ref=orig[key];item.dataset.missing=String(val==null);
      label.textContent=this.tr(def.label);value.textContent=val==null?this.tr("liveUnknown"):`${fmt.format(val)} ${units[key]}`.trim();
      source.textContent=ref?`${this.tr("liveSource")}: ${ref.entity} · ${ref.attribute}`:this.tr("liveUnknown");
      item.append(label,value,source);grid.appendChild(item);
    }
    const enabled=[...fxInferPhenomena(e.weatherState,m,e.signals||{})].map(k=>FX_PHENOMENA[k]?.[this.l]).filter(Boolean);
    const info=this.tr("liveDetected")+": "+(enabled.length?enabled.join(", "):this.tr("weatherNothing"));
    r.getElementById("fx-live-note").textContent=info+". "+(e.config.test_mode?this.tr("liveTestIsolation"):this.tr("weatherNote"));
  }
  refreshSettingsStatus(){
    const el=this.shadowRoot.getElementById("fx-settings-storage"),e=this.engine;
    if(!el||!e)return;
    const labels=FX_SETTINGS_UI[this.l];
    el.textContent=labels[e.settingsStatus]||labels.unavailable;
    if(e.settingsError)el.textContent+=" " + labels.error;
    el.dataset.status=e.settingsStatus;
  }
  refreshBirthdayStatus(){
    const e=this.engine,r=this.shadowRoot;if(!e||!r.firstChild)return;
    const el=r.getElementById("fx-birthday-storage"),form=r.getElementById("fx-birthday-form");
    if(!el||!form)return;
    const labels=FX_BIRTHDAY_UI[this.l];
    el.textContent=labels[e.birthdayStoreStatus]||labels.unavailable;
    if(e.birthdayStoreError)el.textContent+=" " + labels.error;
    el.dataset.status=e.birthdayStoreStatus;
    for(const input of form.querySelectorAll("input,button"))
      input.disabled=e.birthdayStoreStatus!=="connected"||e.birthdayEditing;
    this.refreshBirthdayList();
  }
  refreshBirthdayList(){
    const r=this.shadowRoot,list=r.getElementById("fx-birthday-list");if(!list||!this.engine)return;
    const entries=this.engine.config.birthdays,signature=JSON.stringify(entries)+this.l+
      this.engine.birthdayStoreStatus+this.engine.birthdayEditing;
    if(signature===this._birthdaySignature)return;this._birthdaySignature=signature;list.replaceChildren();
    if(!entries.length){const empty=document.createElement("p");empty.className="hint";empty.textContent=this.tr("birthdayEmpty");list.appendChild(empty);return;}
    for(const b of entries){
      const row=document.createElement("div"),span=document.createElement("span"),remove=document.createElement("button");
      row.className="birthday-entry";span.textContent=`${b.name?b.name+" · ":""}${String(b.day).padStart(2,"0")}.${String(b.month).padStart(2,"0")}.`;
      remove.type="button";remove.textContent="×";remove.setAttribute("aria-label",this.tr("birthdayRemove"));
      remove.disabled=this.engine.birthdayStoreStatus!=="connected"||this.engine.birthdayEditing;
      remove.addEventListener("click",()=>this.engine.changeBirthday("delete",b.id));
      row.append(span,remove);list.appendChild(row);
    }
  }
  refreshTestInputAvailability(){
    const active=new Set(this.engine?.config.test_effects||[]);
    for(const node of this.shadowRoot.querySelectorAll("[data-test-wind-value]"))
      node.disabled=!active.has("wind")||(node.dataset.key!=="test_wind"&&!(this.engine.config.test_wind>0));
    for(const [selector,check] of [["[data-test-rain-value]",["rain","freezing_rain"]],
      ["[data-test-snow-value]",["snow"]],["[data-test-hail-value]",["hail"]],
      ["[data-test-cloud-value]",["clouds"]],["[data-test-fog-value]",["fog"]],
      ["[data-test-lightning-value]",["lightning"]]])
      for(const node of this.shadowRoot.querySelectorAll(selector))node.disabled=!check.some(x=>active.has(x));
  }
  refreshConfig(){
    if(!this.engine)return;
    if(this._renderedLanguage!==this.l||this._renderedAdmin!==this.engine.canConfigure()){
      this.mount();return;
    }
    if(!this.shadowRoot.firstChild)return;
    const c=this.engine.config,r=this.shadowRoot;
    for(const node of r.querySelectorAll("[data-key]")){
      const value=c[node.dataset.key];if(node.type==="checkbox")node.checked=!!value;
      else if(document.activeElement!==node)node.value=String(value??"");
    }
    for(const out of r.querySelectorAll("[data-out]")){
      const key=out.dataset.out,range=r.querySelector(`[data-key="${key}"]`);
      out.textContent=String(c[key]??"")+(range?.dataset.unit||"");
    }
    for(const node of r.querySelectorAll("[data-test-effect]"))node.checked=c.test_effects.includes(node.dataset.testEffect);
    this.refreshTestInputAvailability();
    for(const node of r.querySelectorAll("[data-test-holiday]"))node.checked=c.test_holidays.includes(node.dataset.testHoliday);
    this.refreshSettingsStatus();this.refreshBirthdayStatus();this.refreshEntityOptions();this.refreshOperationalStatus();this.refreshWeatherData();this.display();
  }
  refreshStatus(){
    if(this._renderedLanguage!==this.l){this.mount();return;}
    this.refreshOperationalStatus();
    if(this.isOpen&&this.activeTab==="sources"){this.refreshEntityOptions();this.refreshWeatherData();}
    if(this.isOpen&&this.activeTab==="tests"){
      for(const node of this.shadowRoot.querySelectorAll("[data-test-effect]"))
        node.checked=this.engine.config.test_effects.includes(node.dataset.testEffect);
      for(const node of this.shadowRoot.querySelectorAll("[data-test-holiday]"))
        node.checked=this.engine.config.test_holidays.includes(node.dataset.testHoliday);
      this.refreshTestInputAvailability();
    }
  }
}

if(!customElements.get("weather-fx-global-control"))customElements.define("weather-fx-global-control",WeatherFXGlobalControl);

/* Compatibility for old dashboards: existing cards do not break, but aren't required. */
class WeatherFXLegacyCard extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});}
  setConfig(config){this._config=config||{};}
  set hass(v){if(v)window.__weatherFXGlobal?.engine?.setHass(v);}
  getCardSize(){return 1;}
  static getStubConfig(){return {}; }
  connectedCallback(){
    const e=window.__weatherFXGlobal?.engine,l=e?.language||"de",t=FX_TRANSLATIONS[l];
    this.shadowRoot.innerHTML=`<ha-card style="padding:16px;color:var(--primary-text-color)">
      <div style="font-weight:600;margin-bottom:9px">🌦️ ${t.cardDeprecated}</div>
      <div style="font-size:13px;color:var(--secondary-text-color);line-height:1.5;margin-bottom:12px">${t.cardInfo}</div>
      <button type="button" style="padding:9px 13px;border-radius:10px;border:1px solid var(--divider-color);background:var(--card-background-color);color:inherit;font:inherit">${t.open}</button></ha-card>`;
    this.shadowRoot.querySelector("button").addEventListener("click",()=>window.__weatherFXGlobal?.engine?.control?.open());
  }
}
if(!customElements.get("weather-fx-dashboard"))customElements.define("weather-fx-dashboard",WeatherFXLegacyCard);
// Keep the card optional, but make it discoverable in the HA dashboard card picker.
window.customCards=window.customCards||[];
if(!window.customCards.some(card=>card.type==="weather-fx-dashboard"))window.customCards.push({
  type:"weather-fx-dashboard",name:"Weather FX Dashboard",description:(String(document.documentElement.lang||navigator.language||"en").toLowerCase().startsWith("de")?"Globale Wetter- und Feiertagseffekte steuern":"Control global weather and holiday effects"),preview:true
});
function fxStart(){
  if(!document.body)return;
  if(window.__weatherFXGlobal?.version===FX_VERSION)return;
  window.__weatherFXGlobal?.engine?.destroy?.();
  const engine=new WeatherFXEngine();window.__weatherFXGlobal={version:FX_VERSION,engine};
  console.info(`[Weather FX] ${FX_VERSION}: global dashboard effects ready (no card required).`);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",fxStart,{once:true});else fxStart();
