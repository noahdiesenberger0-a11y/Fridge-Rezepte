# Fridge Rezepte

Mobile Web-App (PWA): Kühlschrankinhalt erfassen, passende Rezepte finden, planen, wie lange die Vorräte reichen. Details und Entscheidungen stehen in [CLAUDE.md](CLAUDE.md).

**Stand:** Schritt 2 – Login, Haushalt mit Einladungscode, Profil mit Vorlieben, Kühlschrank (manuell + Barcode-Scan über Open Food Facts).

## Einrichtung (einmalig, ca. 10 Minuten)

1. **Supabase-Projekt anlegen** (gratis) auf [supabase.com](https://supabase.com) → „New project“, Region z. B. Frankfurt.
2. **Datenbank aufsetzen:** Im Supabase-Dashboard → *SQL Editor* → nacheinander den Inhalt dieser Dateien einfügen und ausführen:
   1. `supabase/migrations/20261127000000_init.sql`
   2. `supabase/migrations/20261127000100_seed_ingredients.sql`

   (Alternativ mit der Supabase CLI: `supabase link` und `supabase db push`.)
3. **Login-Einstellungen:** *Authentication → URL Configuration*: „Site URL“ auf die App-Adresse setzen (lokal `http://localhost:3000`) und `http://localhost:3000/auth/callback` (plus später die Vercel-Adresse) unter „Redirect URLs“ eintragen.
4. **Zugangsdaten eintragen:** `.env.example` nach `.env.local` kopieren und URL + „Publishable key“ aus *Project Settings → API Keys* einsetzen.
5. Starten:

   ```bash
   npm install
   npm run dev
   ```

   App öffnen: <http://localhost:3000>. Am Handy im selben WLAN über die IP des Rechners; die Kamera für den Barcode-Scan braucht allerdings HTTPS (am einfachsten über ein Vercel-Deployment testen).

## Online stellen (Vercel, gratis)

Repo bei [vercel.com](https://vercel.com) importieren, die Variablen aus `.env.example` eintragen (`NEXT_PUBLIC_SITE_URL` = Vercel-Adresse) und die Vercel-Adresse in Supabase als Redirect-URL ergänzen.

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Produktions-Build |
| `npm test` | Unit-Tests (Vitest) |
| `npm run lint` / `npm run typecheck` | Code-Prüfung |
