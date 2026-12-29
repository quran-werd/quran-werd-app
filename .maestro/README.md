# Quran Werd — Maestro E2E tests

| Suite | Folder | Status |
|---|---|---|
| Android | `.maestro/` | All 7 flows passed on 2026-12-29. The wrong page number step in `04` was changed after that and has not been rerun |
| iOS | `.maestro/ios/` | **Incomplete**, see below |

**Run these only against a local backend with a test database, never the live
server.** `04-ayah-selection.yaml` saves a range and deletes it again. Use a
Debug build with `API_BASE_URL` pointing at the local backend and
`AUTH_MOCK_LOGIN=true`.

## Flows

| Flow | Screen | Needs sign-in |
|---|---|---|
| `01-auth.yaml` | AuthScreen (logo, Google button, legal note) | no |
| `02-home.yaml` | HomeScreen, greeting, today's werd card, bottom tabs | yes |
| `03-my-memorizations.yaml` | MyMemorizationsScreen, surah cards, range cards, delete dialog (cancelled) | yes |
| `04-ayah-selection.yaml` | MemorizationScreen / QuranPager: jump sheet, page swipe, single ayah, range, reverse range, toggle off, undo/redo, two surahs, selection kept across pages, discard | yes |
| `05-plan.yaml` | PlanScreen: capacity card, werd list | yes |
| `06-revision.yaml` | RevisionScreen: open from Home, turn pages, back | yes |
| `07-profile-settings.yaml` | SettingsScreen and ProfileScreen | yes |

Shared steps live in `subflows/`.

## Run

```bash
maestro test .maestro/01-auth.yaml          # works signed out
maestro test .maestro                        # all Android flows, in order
maestro test --include-tags=ayah-selection .maestro
```

The flows restart the app with `stopApp` but never `clearState`, so the
session stays.

### Local backend

`local/start-e2e-server.js` starts the built server on port 3100 with an
in-memory MongoDB on 127.0.0.1 and mock sign-in. It needs the
`mongodb-memory-server` package. `local/seed-local.js` fills it with test data.

```bash
QW_SERVER_DIR=/path/to/quran-werd-server node .maestro/local/start-e2e-server.js
```

## iOS (incomplete)

> **Not complete yet.** Don't treat a failure here as an app bug without checking.

Checked on the iPhone 16 Pro simulator (iOS 18.3) on 2026-12-29:

- **Passed:** `01`, `02`, `03`, `05`, `06`, the seeded flows `s0` to `s3`, and the
  pending banner in `banner/b1`.
- **`04-ayah-selection`:** passed up to the reverse range. Undo/redo and every
  step after it have not passed yet.
- **`07-profile-settings`:** the screens passed. The last step (back arrow) was
  corrected but not rerun.
- **`banner/b1`:** the merged-ranges banner step was corrected but not rerun.
- **Not covered:** iPhone SE and iPhone 17 Pro. Tap positions fit iPhone 16 Pro only.

```bash
maestro test .maestro/ios                                  # the 7 main flows
maestro test .maestro/ios/seeded/s2-plan-with-data.yaml    # after seeding
```

## Calibrating ayah taps

Ayah words use per-page QCF glyph fonts and expose no text or accessibility
label, so `04-ayah-selection.yaml` taps ayahs by screen position on page 604.
Pass the points if the screen size differs:

```bash
maestro test .maestro/04-ayah-selection.yaml \
  -e AYAH_IKHLAS_1=50%,30% -e AYAH_IKHLAS_2=50%,34% \
  -e AYAH_IKHLAS_4=50%,40% -e AYAH_NAS_1=50%,70% -e AYAH_NAS_6=50%,80%
```

Use `maestro hierarchy` or a screenshot to read the positions.

## Selectors

The app has almost no `testID`s (only `error-banner`), so flows use the Arabic
strings from `src/locales/ar.json`. Elements without text (pager close X,
jump/undo/redo icons) are tapped by position.
