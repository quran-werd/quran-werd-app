# Quran Werd — Maestro E2E tests

Runs the Android app (`com.quranwerd`) on an emulator or device. The release
APK talks to the live Render server (`https://quran-werd-server.onrender.com`),
so every flow is **read-only for server data**:

- Never taps **حفظ المحفوظات** (save memorized ranges).
- Never confirms **حذف** on a saved range (the delete dialog is opened and cancelled with **تراجع**).
- Never taps **إتمام** (complete today's werd).
- Never taps **توليد الخطة** / **تحديث الخطة**, never saves the profile name, never signs out.
- Selections made on the ayah screen are removed again inside the flow.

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
adb install -r quran-werd-combined-v9-arm64.apk
maestro test .maestro/01-auth.yaml          # works signed out
# Sign in with Google once on the emulator (session is kept afterwards).
maestro test .maestro                        # all flows, in order
maestro test --include-tags=ayah-selection .maestro
```

The flows restart the app with `stopApp` but never `clearState`, so the
Google session stays.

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

v9 has almost no `testID`s (only `error-banner`), so flows use the Arabic
strings from `src/locales/ar.json`. Elements without text (pager close X,
jump/undo/redo icons) are tapped by position.
