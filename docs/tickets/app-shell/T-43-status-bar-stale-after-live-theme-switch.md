---
category: bug
size: S
triage: needs-investigation
priority: next
origin: agent
filed: 2026-11-02
from: "device check, 2026-11-02"
blocked_by: []
---
# T-43: the status bar keeps its launch style: a theme switch or a map layer change never reaches it

**Severity** (before the migration): minor.

Residue of PROP-42, found by its device check on the release build of `overnight/2026-11-01`.
On a cold start the status bar is right in both schemes: dark icons over the light Trails tab, light
icons over the dark one. Switching the system scheme while the app is open (`cmd uimode night
yes|no`) leaves the icons as they were at launch, in both directions: white on #FAFAFA after
dark → light, dark on #121212 after light → dark. Backgrounding and resuming does not fix it; only
a cold start does.

The app does see the switch: in the same run the native headers (`ThemeProvider` in
`app/_layout.tsx`, fed by `useColorScheme`) turned light at once. `expo-status-bar` 57 also reads
`useColorScheme` and recomputes `barStyle` on each render
(`node_modules/expo-status-bar/src/NativeStatusBarWrapper.tsx`), so the `style="auto"` prop
should resolve to the new value. Unconfirmed hypothesis: React Native's `StatusBar` only pushes a
changed `barStyle` to the native side, and on a uiMode configuration change Android (or the
edge-to-edge setup) re-applies the window's light-status-bar flag from the theme after React Native
has written it. Read the Android side of React Native's `StatusBarModule` and the edge-to-edge
handling in this SDK before choosing a fix.

Seen on a real phone (a dusk auto-switch does this while the app is open). Evidence:
`.scratch/device-checks/2026-11-02/status-bar-*.png`.

## Investigation (2026-11-24 to 25)

**From the source.** The Ticket's hypothesis is wrong on both halves. React Native 0.86's
`StatusBar._updatePropsStack` calls `NativeStatusBarManagerAndroid.setStyle` on every stack update
on Android, with no comparison to the previous value. Nothing re-applies a flag on a uiMode change:
`MainActivity` handles `uiMode` in `configChanges` (no recreation), `ReactActivity` and
`ReactHostImpl.onConfigurationChanged` touch font scale and `AppearanceModule` only, React Native's
`enableEdgeToEdge` runs once at activity setup, and `AppTheme` has no `windowLightStatusBar`.
`react-native-keyboard-controller` 1.21.9 registers its own `StatusBarManager` with
`canOverrideExistingModule`: while its `EdgeToEdgeReactViewGroup` is active,
`StatusBarManagerCompatModuleImpl.setStyle` sets `isAppearanceLightStatusBars` on a cached
`WindowInsetsControllerCompat`; otherwise it falls through to React Native's own module
(`Window.setStatusBarStyle`, `setSystemBarsAppearance` on Android 11+).

Since hiking-ux the Map mounts its own `StatusBar` while focused (`MapScreen`, style from
`statusBarStyleOverMap(mapStyle.tone)`: dark icons over Default and Outdoors, light over Satellite);
the pushed screens get the root's `style="auto"`. The 2026-11-02 screenshots are gone.

**On the device, 2026-11-25** (release build `0a84d76`, the same app code as master `d7555cf`;
evidence `.scratch/device-checks/2026-11-25/`, not kept in the repo; the window's appearance read
from `dumpsys window`, `mLastStatusBarAppearanceRegions` and `mLastAppearance`):

- Light launch, Trails: `LIGHT_STATUS_BARS` (dark icons), right. `cmd uimode night yes`: the screen
  turns dark, `LIGHT_STATUS_BARS` stays (dark icons on #1e1e1e, `02-…`). Back to the map, Trails
  pushed again, Settings: still `LIGHT_STATUS_BARS` each time.
- In the same session, Satellite chosen on the map (its bar asks for light icons): still
  `LIGHT_STATUS_BARS`. Back to Outdoors: unchanged.
- Cold start in dark: the Outdoors map shows **light** icons (`05-…`), where its bar asks for dark
  ones; Satellite then Outdoors: no change. So it is the launch value that sticks, the root
  `style="auto"` written first.
- While stuck, the window's legacy `vsysui` holds `LIGHT_STATUS_BAR` while its appearance (window
  flagged `APPEARANCE_CONTROLLED`) holds none: something wrote the later style through a path that
  sets the legacy flag (androidx `WindowInsetsControllerCompat` does, beside
  `setSystemBarsAppearance`), and the appearance the system reads did not follow.

So JS issues every change and the native write after launch does not land: the theme switch and the
Map's layer-driven bar alike. The likely place is keyboard-controller's compat writer and its cached
controller; not proven.

**Where the next dig starts:** a debug build (or a release with a log line) that logs, in
`StatusBarManagerCompatModuleImpl.setStyle`, whether `isEnabled()` is true, the style, and the
identity of the cached controller and of `window.insetsController` at each call; then the same
steps as above. If the compat path is the one that fails, the fix is between keyboard-controller
(an upstream report or a `patches/` patch, recorded in `docs/architecture/native-patches.md`) and
not letting it override `StatusBarManager`.

