# Architecture Notes

## Product shape

The app is organized into five domains:

- `Oracle`: current sky state, event watches, active number, and signal cards.
- `Logbook`: notes anchored to timestamps plus chart snapshots.
- `Gematria`: ciphers, database matches, toggles, and number-centric exploration.
- `Cycles`: date distance, anniversary windows, and saved temporal comparisons.
- `Atlas`: coordinate-driven geospatial comparisons and saved location histories.

## Data model

### Journal entry

```json
{
  "id": "entry-001",
  "timestamp": "2026-04-04T18:00:00Z",
  "title": "Moon watch",
  "note": "Observed repetition around the 189 corridor.",
  "snapshot": {
    "sun": 14.3,
    "moon": 189.4,
    "moonDistanceKm": 363210,
    "planets": {
      "mercury": 24.5,
      "venus": 11.8,
      "mars": 122.6
    }
  },
  "tags": ["moon_conjunct_jupiter", "libra_sector"]
}
```

### Alarm rule

```json
{
  "id": "alarm-001",
  "label": "Moon conjunct anything",
  "subject": "moon",
  "trigger": "conjunction",
  "orb": 2,
  "enabled": true
}
```

## Android path

This prototype is kept dependency-light so the feature model can be validated first. The clean upgrade path is:

1. Move the browser storage layer to SQLite.
2. Introduce a real ephemeris provider.
3. Add notification and background-task adapters.
4. Wrap the app with a native Android shell.

## Real astronomy integration

The workspace already contains Skyfield-based Python utilities and the `de421.bsp` ephemeris. The practical path is to either:

- expose those calculations through a local API for rapid development, or
- port the data provider to a native mobile-compatible astronomy library later.

The UI is already shaped around `snapshot` payloads, so the provider can be swapped without redesigning the screens.
