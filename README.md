# TAKTWERK

Übungsraum im Browser für Schlagzeug und E-Gitarre. Noten laufen von rechts nach links, die Trefferlinie sitzt links. Grün ist genau, lila zu früh, rot zu spät.

## Geräte

- **Windows:** Chrome oder Edge. Alesis Nitro Max per USB anschließen, unter „Schlagzeug verbinden“ auf „MIDI erlauben“. Die Werkseinstellung des Nitro Max ist schon eingetragen.
- **E-Gitarre:** Verstärker per USB, der MIDI-Noten schickt. Dieselbe Geräteauswahl, dann Saiten spielen — der Bund leuchtet.
- **iPhone und iPad:** Safari kann kein USB-MIDI. Du tippst die Spuren auf dem Bildschirm. Sobald ein Browser MIDI kann, erscheint das Kit von allein.

Lautstärken, Scroll, Trefferfenster und Versatz liegen unter Einstellungen. Alles bleibt in diesem Browser gespeichert.

## Hosten

Die Vorschau hier bleibt, wie sie ist. Für einen öffentlichen Link über GitHub:

1. Lege auf GitHub ein **öffentliches** Repository an (zum Beispiel `taktwerk`) und lade dieses Projekt hoch — ohne den Ordner `node_modules`.
2. Öffne im Repository **Settings → Pages** und stelle die Quelle auf **GitHub Actions**.
3. Der Workflow startet von selbst. Nach ein, zwei Minuten steht der Link in dem grünen Lauf, ungefähr so: `https://DEIN-NAME.github.io/taktwerk/`

Der Link funktioniert auf Windows, iPad und iPhone, ohne Installation. Ein neues Hochladen aktualisiert die Seite.
