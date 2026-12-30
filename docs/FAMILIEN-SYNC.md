# Familien-Raum · Sync für Chat und Co-op

Raumtyp: `familie`. Nur nach Familien-Login (Eltern-Konto, Familien-Code, Bilder-Passwort).
Keine öffentlichen Räume, keine Fremden, keine Profile. Vom Kind nur der Charakter-Name.
Chat ist reiner Text. Kein Mikrofon, keine Stimme.

Solange `MMO_SERVER_URL` leer ist, sendet der Client nichts. Alle Spiele laufen allein offline.

## Verbindung

1. `POST {MMO_SERVER_URL}/familie/beitreten`  
   Body: `{ familienCode, bilder, charakterName }`  
   Antwort: `{ token, familie }`
2. WebSocket `{MMO_SERVER_URL als ws}/familie/raum?token=…`

Jede Nachricht ist JSON mit Feld `t`.

## Client → Server

| t | Felder | Bedeutung |
|---|---|---|
| `join` | `spiel` (`welt` \| `segeln` \| `station`), `charakterName`, `figur` | Kind betritt den Familien-Raum oder wechselt das Spiel |
| `state` | — | Client darf den vollen Stand anfragen (optional) |
| `pos` | `spiel`, `x`, `y`, `winkel`, `figur` | Eigene Position, höchstens etwa 8× pro Sekunde |
| `collect` | `spiel: "segeln"`, `id`, `art` (`stern` \| `muschel` \| `insel`) | Fund oder Inselbesuch. Server zählt nur, wenn das Stück noch da ist |
| `chat` | `text` (max. 80 Zeichen) | Getippte Textnachricht |
| `leave` | — | Verbindung endet; Server setzt `leave` an die anderen |

## Server → Client

| t | Felder | Bedeutung |
|---|---|---|
| `join` | `id`, `charakterName`, `figur`, `spieler[]` | Jemand ist im Raum |
| `state` | `spieler[]`, `segeln`, `ziel` | Voller gemeinsamer Stand nach Join oder Anfrage |
| `pos` | `id`, `charakterName`, `figur`, `spiel`, `x`, `y`, `winkel` | Position eines Familienmitglieds |
| `collect` | `id`, `art`, `von`, `sterneZahl`, `muschelZahl`, `inselnZahl` | Gemeinsamer Fund. Alle sehen dasselbe Stück verschwinden |
| `chat` | `charakterName`, `text` | Textnachricht im Familien-Raum |
| `leave` | `id`, `charakterName` | Jemand hat den Raum verlassen |

## Gemeinsamer Segel-Stand (`state.segeln`)

```json
{
  "wind": { "winkel": -0.4, "staerke": 1 },
  "sterne": [{ "id": "stern0", "x": 100, "y": 200, "da": true }],
  "muscheln": [{ "id": "muschel0", "x": 140, "y": 220, "da": true }],
  "inseln": [{ "id": "muschel", "besucht": false }],
  "sterneZahl": 0,
  "muschelZahl": 0,
  "inselnZahl": 0
}
```

Beide Boote sind sichtbar. Sterne und Muscheln gehören der Familie gemeinsam.
Es gibt keine Punkte gegeneinander und keine Strafuhr.

## Gemeinsames Ziel (`state.ziel`)

```json
{ "sterne": 12, "muscheln": 12, "inseln": 3, "sterneIst": 0, "muschelIst": 0, "inselnIst": 0, "fertig": false }
```

Die Familie sammelt zusammen 12 Sterne, 12 Muscheln und besucht 3 Inseln.
Funde dürfen wieder erscheinen, der Zähler bleibt bei der Familie.

## Welt und Stationen

Im Spiel `welt` und `station` reicht `pos`, damit Robin und Maya einander sehen.
Sammeln in der Wiese bleibt lokal. Das gemeinsame Ziel kommt vom Segeln.

## Server-Hinweise

- Ein Raum pro Familie, Schlüssel aus dem Familien-Login, nie eine öffentliche Liste.
- `collect` ist idempotent: dasselbe `id` zählt nur einmal, bis das Stück wieder erscheint.
- Ungültige Nachrichten verwerfen.
- Keine weiteren Kinderdaten speichern außer Charakter-Name und Raum-Zugehörigkeit.
