# CLAUDE.md – Fridge Rezepte

@AGENTS.md

Leitfaden für Claude (und Menschen), die an diesem Projekt arbeiten. Enthält die Produktentscheidungen aus dem Brainstorming und die technischen Regeln. Bei Widersprüchen zwischen Code und dieser Datei: nachfragen, dann diese Datei aktualisieren.

## Produktidee

Eine mobile Web-App: Man fotografiert den Kühlschrank (oder scannt/tippt Zutaten ein), die App findet passende Rezepte und plant, wie lange die Vorräte reichen.

Beispiel: „Für 3 Portionen pro Mahlzeit gehen sich 7 Tage aus. Wenn du 2 Sachen nachkaufst, reicht es für 10 Tage.“ Dazu schlägt sie Rezepte vor, bei denen nur wenig fehlt, und erstellt eine Einkaufsliste.

## Getroffene Entscheidungen

| Thema | Entscheidung |
|---|---|
| Plattform | Mobile-first Web-App als PWA (auf Homescreen installierbar). Native Store-App erst später, Code so bauen, dass das möglich bleibt (z. B. mit Capacitor). |
| Nutzer | Mehrere Nutzer mit eigenem Konto. Ein **Haushalt** teilt sich einen Kühlschrank, Beitritt per Einladung. |
| Sprache | Deutsch und Englisch (i18n von Anfang an, Standard: Deutsch). |
| Vorlieben | Pro Person: vegetarisch/vegan, Allergien, „mag ich nicht“-Zutaten. Die Planung berücksichtigt alle Personen, die mitessen. |
| Kosten | So nah wie möglich an **0 €**. Nur Gratis-Pläne. Einzige laufende Kosten: DeepSeek (wenige Cent pro Haushalt und Monat). |
| Ablaufdaten | **Nicht** erfassen (zu aufwendig für Nutzer). |
| Mahlzeiten | Nutzer wählt, welche Mahlzeiten pro Tag geplant werden (Frühstück/Mittag/Abend). |
| Portionen/Tage | Frei wählbar. Nutzer gibt Portionen an, App berechnet, wie viele Tage die Vorräte reichen, plus Variante „mit 1–2 Zukäufen“. |
| Einkaufsliste | Mit dem Haushalt geteilt, abhakbar, live synchron. Abgehakte Artikel können in den Kühlschrank übernommen werden. |

## Zutaten erfassen

1. **Manuell**: Suchen/Antippen aus einer Zutatenliste, Menge + Einheit. Funktioniert immer.
2. **Barcode-Scan**: Kamera im Browser, Produktdaten über **Open Food Facts** (gratis, ODbL; identifizierenden User-Agent senden).
3. **Foto**: Kühlschrankfoto an **DeepSeek API** (`deepseek-flash`, unterstützt Bildeingabe). Ergebnis ist ein Vorschlag, den der Nutzer vor dem Speichern bestätigt/korrigiert.

Die KI-Anbindung liegt hinter einer eigenen Schnittstelle (`lib/ai/`), damit der Anbieter austauschbar ist. API-Key nur serverseitig.

## Rezeptquellen

**Hauptquelle: eigener Blog-Sammler (Crawler), keine bezahlte Rezept-API.**

- Liest von ausgewählten, hochwertigen Rezept-Blogs die strukturierten Daten aus, die die Seiten selbst bereitstellen (schema.org `Recipe` als JSON-LD).
- **Gespeichert wird nur:** Titel, Original-URL, Vorschaubild-URL (Bild wird nicht kopiert, sondern von der Quelle geladen), Zutaten mit Mengen, Portionen, Zeit, Tags (vegan, vegetarisch, …), Quelle/Blogname.
- **Nicht gespeichert:** Anleitungstext und Fotos selbst (Urheberrecht). In der App: Foto + Zutaten (auf Portionen umgerechnet) + was fehlt. „Kochen“ öffnet das Originalrezept (eingebettet, falls die Seite es erlaubt, sonst neuer Tab).
- **robots.txt respektieren**, höflich crawlen (Rate-Limit, eindeutiger User-Agent), Quelle immer sichtbar nennen.
- Blogliste ist Konfiguration (`crawler/sources.ts`), leicht erweiterbar. Startliste:
  - Deutsch: Gaumenfreundin, Emmikochteinfach, Bianca Zapatka, Lecker.de
  - Englisch: RecipeTin Eats, Budget Bytes, Minimalist Baker, Cookie and Kate
  - Vor dem Aufnehmen jeder Quelle robots.txt und strukturierte Daten prüfen.

**Ergänzend:**
- **Eigene Rezepte** der Nutzer (komplett in der App, mit eigenem Foto).
- **KI-Rezepte** über DeepSeek, wenn keine passenden Rezepte gefunden werden. Gute KI-Rezepte können gespeichert werden.

## Planung (Kernlogik)

- Eingaben: Kühlschrankinhalt des Haushalts, Portionen pro Mahlzeit, gewählte Mahlzeiten pro Tag, Vorlieben aller Mitesser.
- Zutaten werden normalisiert (gleiche Zutat, gleiche Basiseinheit, z. B. g/ml/Stück), Rezeptmengen werden auf die gewünschten Portionen skaliert.
- Ausgabe:
  1. Plan, der nur mit vorhandenen Zutaten auskommt („7 Tage gehen sich aus“).
  2. Erweiterter Plan mit wenigen Zukäufen („10 Tage, wenn du X und Y kaufst“), Zukäufe landen auf der Einkaufsliste.
- Mengenrechnung und Matching sind **deterministischer Code** (testbar, gratis). DeepSeek nur für: Foto-Erkennung, Übersetzung, Zutaten-Normalisierung bei unklaren Namen, KI-Rezepte, optional Feinschliff des Plans.
- Grundzutaten (Salz, Pfeffer, Öl, …) als „immer da“ markierbar.

## Technik

- **Frontend/Backend:** Next.js 16 (App Router, `src/proxy.ts` statt Middleware, Cache Components aus) + TypeScript, Tailwind CSS 4, PWA (Manifest + `public/sw.js`).
- **Datenbank, Login, Speicher, Realtime:** Supabase (Postgres, Auth, Storage für Nutzerfotos, Realtime für Einkaufsliste). Gratis-Plan; Hinweis: pausiert nach 1 Woche Inaktivität.
- **Hosting:** Vercel (Gratis-Plan).
- **Crawler:** Node/TypeScript-Skript, läuft geplant (z. B. GitHub Actions Cron oder Supabase Edge Function), schreibt in Supabase.
- **i18n:** eigene, schlanke Lösung in `src/lib/i18n/` (Wörterbücher de/en, Sprache aus Cookie/Profil, sonst Browsersprache). Neue UI-Texte immer in beiden Sprachen anlegen; ein Test prüft, dass beide dieselben Schlüssel haben.
- **Barcode:** Browser-Kamera mit ZXing (`@zxing/browser`), Produktsuche über `/api/barcode/[code]` (Open Food Facts, nur für eingeloggte Nutzer).
- **Tests:** Vitest für Logik (Skalierung, Matching, Planung), Playwright für wichtige Abläufe.

## Datenmodell (Entwurf)

- `profiles` (Nutzer, Sprache, Ernährungsform, Allergien, Abneigungen)
- `households`, `household_members`, `household_invites`
- `pantry_items` (Haushalt, Zutat, Menge, Einheit, Quelle: manuell/barcode/foto)
- `ingredients` (normalisierte Zutat, Übersetzungen, Basiseinheit, Kategorie, „Grundzutat“)
- `recipes` (Titel, Quelle, URL, Bild-URL, Portionen, Zeit, Tags, Typ: blog/eigen/ki)
- `recipe_ingredients` (Rezept, Zutat, Menge, Einheit, Originaltext)
- `meal_plans`, `meal_plan_entries` (Tag, Mahlzeit, Rezept, Portionen)
- `shopping_list_items` (Haushalt, Zutat, Menge, erledigt, erledigt_von)

Row Level Security in Supabase: Nutzer sehen nur Daten ihrer Haushalte.

## Roadmap

1. **CLAUDE.md** (diese Datei) ✓
2. **Grundgerüst + Kühlschrank:** Next.js-Projekt, Supabase, Login, Haushalt + Einladung, Zutaten manuell und per Barcode erfassen. ✓
3. **Rezepte + Planung:** Blog-Sammler, Rezeptsuche nach Zutaten, Portionen-/Tage-Rechnung, geteilte Einkaufsliste.
4. **Foto-Erkennung + Feinschliff:** DeepSeek-Foto, KI-Rezepte/Wochenplan, PWA-Installation, Deployment auf Vercel.

## Projektstruktur

- `src/app/(app)/` – eingeloggte Seiten mit Navigation unten: `fridge`, `fridge/scan`, `household`, `profile`
- `src/app/login`, `src/app/auth/callback`, `src/app/setup` – Login, E-Mail-Bestätigung, Hinweis bei fehlender Konfiguration
- `src/lib/` – reine Logik (Einheiten, Zutaten-Matching, Open Food Facts, Einladungscodes) + Supabase-Clients + Datenzugriff (`data.ts`)
- `supabase/migrations/` – Datenbankschema inkl. RLS; Haushalt anlegen/beitreten/verlassen nur über die SQL-Funktionen `create_household`, `join_household`, `leave_household`
- `tests/` – Vitest-Unit-Tests

## Regeln für die Arbeit am Code

- Code, Variablen, Commits auf **Englisch**; UI-Texte nur über i18n-Dateien (de/en).
- Keine Secrets im Repo. Keys (`DEEPSEEK_API_KEY`, Supabase-Keys) nur in `.env.local` / Vercel-Umgebungsvariablen; `.env.example` pflegen.
- Kostenbewusst: keine neuen bezahlten Dienste ohne Rückfrage. KI-Aufrufe sparsam, Ergebnisse cachen, wo erlaubt.
- Mobile-first gestalten, Daumen-Bedienung, schnelle Ladezeiten.
- Kernlogik (Skalierung, Matching, Planung) mit Unit-Tests absichern.
- Schemaänderungen nur als neue Datei in `supabase/migrations/`, nie bestehende Migrationen ändern. Jede neue Tabelle bekommt RLS.
- Vor dem Commit: `npm run typecheck && npm run lint && npm test && npm run build`.
