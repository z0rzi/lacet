---
category: enhancement
size: M
triage: ready-to-implement
priority: now
origin: agent
filed: 2026-11-28
blocked_by: []
---
# T-137: the app becomes Lacet: name, lace logo, animated splash and green controls

Found on 2026-11-28, reading the repo for what separates it from a first publication. Grilled with
the owner from 2026-12-16 to 2026-12-18; the body below is what that settled and found.

`app.config.ts` carries the scaffold's identity: `name` and `slug` `on-foot-rn`, scheme `onfootrn`, a
splash on Expo's default blue `#208AEF`, and the template's images in `assets/images/`, unchanged
since the scaffold commit of 2026-08-19.

**What left this Ticket.** The permanent app id (`com.lacetapp`) and the one-time copy of the owner's
data moved to T-136, with the signing key, so that the owner reinstalls once. This Ticket is a normal
update of the app on the phone. Polishing the colours after the first recolour is T-195.

**The name.** "Lacet" is both a shoelace and a hairpin bend. The owner bought `lacetapp.com` on
2026-12-18. "On Foot" is read by the user in the permission string (`app.config.ts`), the recording
notification (`src/recording/options.ts`), `src/recording/notificationAccess.ts`,
`src/recording/streamHealth.ts`, the header of `src/log/logExportText.ts` and the empty text of
`app/trails.tsx`; the check hooks say it too (`src/checkHooks/hooks.ts`).

**The drawings** are in the owner's sibling repo `../on-foot-logos`, folder `lacet/`, whose README
names each file. They replace canvas-11b, chosen on 2026-12-02. The contract of the motion is the
pages' own code: `final-cut.html` (4c, and 3b uncut) and `idle-walk.html` (6f).

**Found on the launch, 2026-12-18**, on the owner's phone (OnePlus DN2103, Android 13, release build,
on USB):

- Seven cold starts: the first app frame after 552 to 752 ms. One filmed: the splash is up at about
  0.13 s, starts to fade at about 0.75 s, and is gone at about 1.1 s, over a map already fully drawn.
- `expo-splash-screen`'s config plugin only sets a still image. Its exit is a 400 ms fade
  (`SplashScreenManager.kt`, `AccelerateInterpolator`). It blocks the app's drawing until `hide()`.
- So an animation drawn by React Native could only start at about 0.75 s, once the native splash is
  released. The launch animation has to be the system splash's own animated icon (an animated vector
  drawable), and the 400 ms exit has to let it finish.
- Android's guide recommends at most 1,000 ms for that animation and sets no limit; it suggests a
  looping one when a start is longer
  (<https://developer.android.com/develop/ui/views/launch/splash-screen>).
- `react-native-svg` and `react-native-reanimated` are already dependencies, for the loading screens.
- The splash is held until the launch camera is decided
  (`docs/specs-archives/2026-11-02-last-camera-design.md`); that hold stays.

**Not tried on a phone yet, so to be tried first:** whether the system splash repeats a motion without
end after a first animation; whether it keeps moving during the exit fade; whether the app can switch
its splash for the launches after the first (`SplashScreen.setSplashScreenTheme`, Android 12, from
memory). How the splash knows that a recording is running is not designed either.

**The notification.** expo-location takes the drawable `notification_icon` when there is one, and
otherwise the full-colour launcher icon, which its own comment says Android draws as a solid white
square. Not checked on the phone.

**The accent.** The logo's own dark green `#2E3A2F` is nearly black: a selected label would look like an
unselected one. The greens agreed on a mockup are `#3B6B45` with white text in light mode (contrast
6.2) and `#8FC295` with `#1E1E1E` in dark mode (8.2). Orange was set aside because it means
"recording" on the map. `colors.test.ts` pins the blue switch tracks. The rain and wind icons read
the accent roles today.

## Brief

**Summary:** the app is called Lacet, wears the lace logo, opens on an animated splash that does not delay the map, and has green controls.

**Current behaviour:** the launcher shows "on-foot-rn" under Expo's icon, the splash is Expo's logo on blue, the app calls itself On Foot, its links start with `onfootrn://`, its controls are blue, and full-page loading shows a spinner.

**Desired behaviour:**

- **Name.** Lacet everywhere the user reads On Foot today, the launcher's label included. Links start with `lacet://`; the old scheme stops working. The project's inner name and slug become `lacet`. The database file keeps its name. The README, the glossary's title and the other living docs say Lacet; archived specs, dated reviews and dated notes keep the old name. The app id does not change here.
- **Icon.** Lace B1, as `lace-icon.svg` draws it: on cream `#F7EEDB`, centred on the knot. The adaptive icon has its foreground, background and a monochrome layer showing the whole lace in one colour. While recording, the status bar shows the lace in one colour. The source drawing is in the repo with the script that makes every image from it.
- **Splash.** The lace on cream in light mode, on dark green `#2E3A2F` in dark mode with the lace's two dark tips in cream.
- **Launch animation.** A normal cold start plays 4c (1.11 s): a dot walks the dotted trail with the lace behind it, both loops are pulled up, held, let go, and settle, the short end flicking. The map fades in over 0.4 s from the moment the loops are let go, or from the moment the app is ready when that comes later. The very first opening after an install plays 3b (1.5 s) the same way, once.
- **Waiting.** When the app is not ready after the animation, the logo stays still 0.3 s, then strolls on the spot (6f) until it is, and the fade may start at any point of the stroll.
- **What never moves:** the bends, the tail and the knot once drawn, except with the whole logo in the stroll. The short end never touches the bend below.
- **When it does not play.** With a recording running, the still logo shows while loading and the map comes straight away. With the phone's animations turned off, the logo stays still. Before Android 12, the still logo. Coming back to an app still open shows no splash, as today.
- **Loading screens.** The four full-page ones (save an activity, add a trail, edit a trail, the debug log) show nothing for 0.3 s, then play 3b, then the stroll, until loaded, on the app's normal background. The spinner inside a save button stays.
- **Controls.** Buttons, switches, selected choices and the other users of the accent turn green: `#3B6B45` in light mode, `#8FC295` in dark mode. Rain and wind stay blue, under roles of their own. The map's trail, recording and slope colours and the user's position do not change.
- **If Android refuses a part**, each fallback is settled: no endless stroll on the splash, then the finished logo stays still there; no motion during the fade, then the fade waits until the loops have settled, about 0.45 s more, shown to the owner before it is kept; no way to play 3b only once, then every launch plays 4c and the first opening goes back to the owner.

**Key interfaces:**
- `ExpoConfig` in the app config: name, slug, scheme, icons, splash; a config plugin of our own for the animated splash and the notification icon
- `AppColors`: the accent roles change value; rain and wind gain their own roles
- `LoadingScreen`: the animated lace after a delay, in place of the spinner
- The architecture seams: a native wrapper for the splash, if one is needed, is registered

**Acceptance criteria:**
- [ ] No text the user reads says "On Foot" or "on-foot-rn"; living docs say Lacet
- [ ] A `lacet://` link opens the app on its route; an `onfootrn://` link no longer does; the device-check toolkit and its tests follow
- [ ] One command regenerates every icon and splash image from the source drawing in the repo
- [ ] The accent roles hold the two greens, text on them has a contrast of 4.5 or more in both modes, and rain and wind read blue roles
- [ ] A loading screen that is ready within 0.3 s draws no lace; one that takes longer shows it, and leaves as soon as it is loaded
- [ ] With animations turned off, the loading screens show the still lace
- [ ] `npm run verify` is green
- [ ] Device: the update installs over the current app, with its trails, activities and preferences kept
- [ ] Device: the launcher shows "Lacet" under the lace, and a recording shows the one-colour lace in the status bar
- [ ] Device: a filmed normal cold start plays 4c whole, and the map is fully shown at most 0.1 s later than a build without the animation, measured on the same phone
- [ ] Device: the first opening after an install plays 3b, the next ones 4c, shown without uninstalling the owner's app
- [ ] Device: with the app's readiness held back 3 s, the stroll plays and the fade starts without a jump
- [ ] Device: with a recording running, a relaunch shows no animation and reaches the map
- [ ] Device: the splash reads right in light and in dark mode
- [ ] **User:** open the app a few times: the animation feels right and does not feel like waiting
- [ ] **User:** look at the green controls in light and dark mode

**Out of scope:**
- The app id `com.lacetapp`, the signing key and the data copy: T-136
- Polishing the colours, the map's included: T-195
- Translating the texts: T-140
- A slogan, and the website: T-154
- The welcome screens: T-138
- Renaming the GitHub repo `z0rzi/on-foot` to `lacet`: agreed, done once this is on `master`, after asking the owner again right before. The folders on the owner's computer are renamed by the owner.

### Big picture

**Identity**

- The app is called Lacet, everywhere it says "On Foot" today
- The logo is the shoelace that turns into hairpin bends, without its two dots
- The bow is the one of version 3, the bends are aligned, the first bend is round
- The left tip of the lace stays clear of the bend below
- The icon is lace B1: sloping bends, a bit smaller and lower, centred on the knot
- 🤖 While recording, the status bar shows a small one-colour lace
- The buttons and switches turn green now, and T-195 polishes the colours afterwards
- 🤖 The rain and wind icons stay blue
- 🤖 The map keeps its colours, and your position stays blue

**Opening and waiting**

- The splash is the lace on cream in light mode, and on dark green in dark mode
- The logo comes to life: a dot walks the trail, the loops are held up, then let go, and the short end flicks
- A normal start plays 4c, the whole walk in 1.11 s, and the map fades in as the loops are let go
- The very first opening plays 3b, the slower version, once
- On a slow phone, the finished logo strolls calmly on the spot until the app is ready
- The four full-page loading screens play 3b then the stroll, once loading lasts more than 0.3 s

```
open(screen):
- spinner()
+ wait(0.3 s)  # most loads are over by then
+ if still_loading: play(3b), wait(0.3 s), calm_stroll() until loaded
🤖 save button: keeps its small spinner
```

- 🤖 The save button keeps its small spinner
- 🤖 If Android cannot repeat the stroll on the splash, slow phones keep the still logo
- 🤖 If the loops cannot move during the fade, the fade waits 0.45 s more, shown to you first
- 🤖 With the phone's animations turned off, the logo stays still
- 🤖 No animation when a recording is running: the map comes straight away
- 🤖 It only plays when the app starts from scratch
- 🤖 Phones older than Android 12 get the still logo

**Names nobody sees on the phone**

- The permanent app id is com.lacetapp (T-136)
- lacetapp.com is bought, for 3 years
- 🤖 Links that open the app start with lacet://, the old onfootrn:// ones stop working
- The public GitHub repo is renamed to lacet once this is on master, after asking you again
- The folders on your computer are renamed to Lacet by you
- 🤖 The project's inner name becomes lacet, the database file keeps its old one
- 🤖 The README and living docs say Lacet, old specs and reviews keep the old name
- 🤖 The icon's source goes into the repo, the animation pages stay with your other logos
- 🤖 T-137 adds no slogan, the website ticket writes it

**Landing**

- Everything lands together in T-137, animation included, as a normal update with your data untouched
- The new id and the signing key come together in T-136: one reinstall, hikes and settings copied once
- The translation waits for the new name
- The new id waits for the map switch and reaches your phone in the same install, so the maps are downloaded again once

```
T-137, now: one normal update
  name, icon, links, green buttons
  + animated splash, loading screens
  data: untouched
T-195, polish the colours: after T-137
T-140, translation: after T-137
  translate(texts)  # "Lacet" already in them
T-141 + T-136: same install on your phone
  switch the map            # T-141
  new id + new signing key  # T-136, one reinstall
  copy(hikes, settings)
  offline_maps.download_again()  # once, for both
```
