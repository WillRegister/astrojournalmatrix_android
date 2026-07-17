# Astro Journal Matrix

Android-first concept prototype for an astro journal with a matrix / glitch / all-seeing-eye visual direction.

## What is implemented

- Filterable astro journal with stored notes, tags, and chart snapshots.
- Planetary longitude display, moon distance, and angular separation table.
- Alarm rule editor for event watches like `moon conjunct anything` and `moon every degree`.
- Gematria workspace with cipher toggles, searchable word database, and active-number highlighting.
- Date cycle calculator with anniversary math and saved history.
- Location distance calculator with arc degrees, lat/lon deltas, kilometers, and miles.
- Local persistence through `localStorage`.

## What is intentionally scaffolded, not finished

- Real ephemeris calculations are represented by a provider seam plus mock seed data in the UI.
- Android background notifications are represented by saved alarm rules, not native scheduled notifications yet.
- Geocoding is not wired; atlas input currently uses explicit coordinates to stay offline and deterministic.

## Run

This prototype is dependency-light. Open [index.html](/home/will/astro-journal-matrix/index.html) in a browser, or serve the folder with a static server.

Example:

```bash
cd /home/will/astro-journal-matrix
python3 -m http.server 4173
```

Then open `http://127.0.0.1:4173`.

## Next build phase

1. Replace mock astronomy data with a real ephemeris engine.
2. Wrap the app for Android with Capacitor or React Native once the Android toolchain is installed.
3. Add native notification scheduling for saved alarm rules.
4. Move storage from `localStorage` to SQLite.
5. Add a location search provider and cached geocoding table.

## Questions still worth answering

- Should conjunction alarms use a fixed orb, and if so what default orb should be used?
- Which gematria ciphers are essential on day one beyond the current base set?
- Do you want tropical zodiac only, or tropical + sidereal toggles?
- Should logs support attached images, audio, or exported reports?
