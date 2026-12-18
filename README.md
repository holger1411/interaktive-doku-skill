# interaktive-doku

Ein Skill für Claude Code. Aus einem Satz wie „Erstelle mir eine interaktive Dokumentation zum
Untergang der Titanic“ baut Claude eine 3D-Dokumentation, die im Browser läuft: recherchiert,
mit Quellen belegt, als Film mit Sprecher und als Szene zum freien Erkunden.

Beispiel zum Ausprobieren: **[Das letzte Gefecht der Scharnhorst](https://scharnhorst-nordkap-1943.vercel.app)** (26. Dezember 1943, läuft im Browser, am besten am Rechner mit Ton)

[![Trailer: Das letzte Gefecht der Scharnhorst](media/poster.jpg)](media/scharnhorst-trailer-720p.mp4)

Trailer (75 Sekunden): [media/scharnhorst-trailer-720p.mp4](media/scharnhorst-trailer-720p.mp4). Er ist Bild für Bild aus der laufenden Doku aufgenommen.

## Was der Skill macht

Der Skill gibt Claude einen festen Ablauf vor und die Regeln, die in einem echten Projekt (der
Seeschlacht vor dem Nordkap 1943) erst durch Fehler klar wurden.

1. **Recherche** mit Hauptquelle, Quellentabelle und einer Tabelle, wo sich Quellen
   widersprechen und wie die Simulation entscheidet. Für die Modelle sucht Claude zuerst
   Primärquellen wie Baupläne oder Vermessungen. Dazu kommt die Suche nach frei nutzbaren
   Archivfotos von Schiffen, Personen und Schauplätzen.
2. **Grill-Sessions:** Claude befragt den eigenen Plan in mindestens drei Runden. Jede Antwort
   muss sich auf einen Fund oder einen Test stützen.
3. **Plan** mit Bauschritten und dem, was bewusst fehlt.
4. **Bau** mit Vite und three.js. Die Simulation ist eine reine Funktion der Zeit, deshalb lässt
   sich jeder Moment direkt anspringen.
5. **Prüfung** im echten Browser: Klicks und Tasten, ein kompletter Filmlauf mit Messung von
   Bildrate und Tonsynchronität, ein Prüfskript gegen die überlieferten Zahlen.
6. **Bericht**, getrennt nach belegt, ergänzt oder geschätzt und nicht geprüft.
7. **Verbesserungsrunde**, wenn eine fertige Doku besser werden soll: eigene Durchsicht aller
   Einstellungen, auf Wunsch Gutachten anderer Modelle, jede ihrer Behauptungen nachgeprüft,
   dann Plan, Grill-Runde und Umbau.

Zur Prüfung gehört seit der zweiten Runde ein Flimmertest. Er geht den Film Bild für Bild durch
und zählt Helligkeitssprünge und Bildpunkte, die nur ein Bild lang aufblitzen. Standbilder
zeigen solche Fehler nicht; im Beispiel fielen sie erst beim Ansehen auf.

Neu ist die Suche nach echten Fotos. Ein Skript geht von den Wikipedia-Artikeln zum Thema über
Wikidata zu Wikimedia Commons, liest zu jeder Datei die Lizenz und sortiert: gemeinfrei, mit
Namensnennung nutzbar, nur unter gleicher Lizenz nutzbar, nicht nutzbar. Es warnt bei
schwachen Angaben, etwa wenn ein altes Foto als „eigenes Werk“ hochgeladen wurde. Die
ausgewählten Bilder landen samt Bildnachweis im Projekt, und vor jeder Veröffentlichung prüft
das Skript, ob die Dateien noch mit derselben Lizenz auf Commons stehen. Im Film gilt: Jedes
Foto zeigt, was es ist, von wann es stammt und woher es kommt. Nichts wird koloriert,
verändert oder künstlich erzeugt. Das ersetzt keine Rechtsberatung; Persönlichkeitsrechte und
verbotene Symbole klärt das Skript nicht.

Der Skill passt nicht nur für Seeschlachten. Jedes Thema wird auf vier Teile abgebildet:
Schauplatz, Akteure, Zeitleiste und Hauptfigur. Das kann eine Expedition sein, ein Unglück,
eine Belagerung, ein Flug oder der Bau eines Gebäudes. Wo Daten fehlen, wird interpoliert und
das in der Oberfläche gekennzeichnet.

## Was dabei herauskommt

- Ein **Film** mit Kapiteln, Sprecher und Untertiteln. Die Filmleiste lässt sich anklicken und
  ziehen, Pfeiltasten springen. Ein Umschalter wechselt jederzeit zwischen „Film“ und „Frei
  erkunden“; danach läuft der Film an derselben Stelle weiter. Solange er läuft, ist die Kamera
  gesperrt, ein versehentliches Scrollen wirft niemanden hinaus.
- Eine **Vorstellung der Hauptfigur** gleich am Anfang: Modell im Studio, technische Daten,
  Maßlinien, Schnittansicht.
- Ein **freier Modus** mit Zeitraffer, Zeitleiste, mehreren Kameras und Lagekarte.
- **Archivfotos**, wo es freie gibt: das echte Schiff neben dem Modell, Gesichter zu den Namen,
  Bilder vom Danach. Immer mit Bildunterschrift und Nachweis.
- Ein **Quellen-Dialog**: was belegt ist, was ergänzt ist, wo Quellen sich widersprechen.
- Die Dokumente der Arbeit in `docs/`: Recherche, Grill-Sessions, Plan.

Die Sprecherstimme entsteht lokal mit Piper. Es braucht keinen API-Schlüssel und es fallen keine
Kosten an. Fremde Namen bekommen über ein Aussprache-Lexikon die richtige Lautschrift.

## Installation

Dieses Repository mit `git clone` nach `~/.claude/skills/interaktive-doku` klonen (die Adresse
steht auf der GitHub-Seite unter „Code“) oder den Ordner von Hand dorthin kopieren. Claude Code
findet den Skill beim nächsten Start.

## Beispiel-Prompt

```
Erstelle mir eine interaktive Dokumentation zur ersten Mondlandung, Apollo 11, Juli 1969.
Arbeite selbstständig, recherchiere gründlich und zeig mir am Ende, was belegt ist und was nicht.
```

Rechne mit einer langen Sitzung. Recherche, Modelle, Film und Prüfung sind viel Arbeit, auch
für Claude.

## Voraussetzungen

- Claude Code
- Node.js (getestet mit Version 22)
- ffmpeg und ffprobe
- uv (für `uvx`, damit läuft Piper ohne eigene Installation)
- Google Chrome oder Chromium für die Tests im Browser
- Eine Piper-Stimme in der Sprache des Films, zum Beispiel:
  `uvx --from piper-tts python -m piper.download_voices de_DE-thorsten-high --download-dir voices`

## Inhalt

| Datei | Inhalt |
|---|---|
| `SKILL.md` | Ablauf und Regeln |
| `references/` | Details zu Recherche, Architektur, Film und Sprecher, Prüfung, dazu das ausgearbeitete Beispiel |
| `scripts/bake-voice.mjs` | Erzeugt die Sprecherspur mit Piper, Satz für Satz, und schreibt die Cliplängen als JSON |
| `scripts/check-phonemes.mjs` | Zeigt, was die Stimme tatsächlich spricht, und meldet Ausspracheprobleme |
| `scripts/flicker-check.mjs` | Geht den Film Bild für Bild durch und meldet Flackern und aufblitzende Bildpunkte je Einstellung |
| `scripts/find-images.mjs` | Sucht freie Archivbilder über Wikipedia, Wikidata und Wikimedia Commons, sortiert nach Lizenz, lädt die Auswahl mit Bildnachweis und prüft sie vor der Veröffentlichung |
| `scripts/example/` | Kleines Beispiel zum Ausprobieren der Skripte |

Die Skripte lassen sich auch ohne den Skill nutzen:

```
node scripts/check-phonemes.mjs --script scripts/example/narration.json \
  --lexicon scripts/example/lexicon.json --model voices/de_DE-thorsten-high.onnx --words
```

## Lizenz

MIT, siehe `LICENSE`.

---

## English summary

`interaktive-doku` is a Claude Code skill that turns a request like "build an interactive
documentary about <historical event>" into a browser-based 3D documentary: researched and
sourced, with a narrated film mode (chapters, scrubbable timeline, an explicit switch to free
exploration and back to the same moment) and a free exploration mode. It encodes a phase workflow (research with source and
conflict tables, self-grilling sessions, plan, build, verification in a real browser, honest
report) and lessons from a finished project. Narration is generated locally with Piper TTS; the
bundled scripts bake the voice sentence by sentence with a pronunciation lexicon, check the
phonemes before baking and step through the film frame by frame to find flicker and flashing
pixels. A further script finds freely licensed archive photographs on Wikimedia Commons, sorts
them by licence, downloads the chosen ones with their credits and re-checks them before release. Install by cloning into `~/.claude/skills/interaktive-doku`. Requires
Node, ffmpeg, uv and Chrome. MIT licence.
