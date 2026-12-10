---
category: enhancement
size: L
triage: needs-grilling
priority: later
origin: owner
filed: 2026-12-07
blocked_by: []
---
# T-148: a Play build and an F-Droid build, the second free of Google libraries

From the brainstorm on publication and revenue, 2026-12-07. The app is to be distributed on the Play
Store and on F-Droid, where privacy-minded Android users look for apps; open source and no tracking
are the pitch there.

F-Droid rejects non-free libraries: its build scanner flags Google classes in the APK
([forum](https://forum.f-droid.org/t/app-getting-rejected-because-of-non-free-dependencies/32507)).
Found the same day:

- `node_modules/expo-location/android/build.gradle:19` declares
  `api 'com.google.android.gms:play-services-location:21.0.1'`. It is the only native module of the
  app whose `build.gradle` names `com.google.android.gms`.
- Location is behind the location seam (`src/location/`, `src/architecture/seams.ts`), so an F-Droid
  build can put a provider without Google services there. The community fork `expo-get-location`
  exists for this ([npm](https://www.npmjs.com/package/expo-get-location)); not evaluated.
- Not checked: whether the MapLibre Android SDK pulls in Google services too. It did once (Element's
  F-Droid build, [report](https://lightrun.com/answers/vector-im-element-android-f-droid-cant-build---orgmaplibreglandroid-sdk-pulls-in-non-foss-google-services)).
  To look at with T-141.
- The Play build will carry Google Play Billing for the supporter purchase (T-149), itself non-free:
  the two builds differ in location and in billing.
- Plan B, said not decided: IzzyOnDroid, an F-Droid-compatible repository that takes prebuilt APKs
  and flags anti-features instead of refusing.

**Triage, 2026-12-10.** `expo-location` carries a local patch (`patches/expo-location+57.0.11.patch`): an F-Droid location provider keeps its fix or shows it is not needed.

## Open decisions

Settled, 2026-12-07 (owner): two builds, Play and F-Droid; the F-Droid one carries no Google library.

- How the two builds are produced with Expo (build profiles, config plugins, an F-Droid build recipe from source): *fine for grilling*
- The F-Droid build's location provider behind `src/location/`: `expo-get-location`, another library, or the app's own: *fine for grilling*
- Whether MapLibre's Android SDK is free of Google services, checked with T-141: *fine for grilling*
- F-Droid's main repository or IzzyOnDroid: *fine for grilling*
