---
date: 2026-12-18
closes: [T-137]
---
# The app becomes Lacet: name, lace logo, animated splash and green controls

From T-137, grilled with the owner from 2026-12-16 to 2026-12-18. The five test seams, and the probe of
Android's splash as the first Task, were agreed on 2026-12-18.

Words used here:

- **Lace**: the logo, a shoelace whose long end turns into hairpin bends. Its parts are the two
  **loops**, the **knot**, the **tail** (the long end and its **bends**), the **short end**, and the two
  dark **tips**.
- **4c**: the launch animation, 1.11 s. **3b**: the same motion, uncut, 1.5 s. Both end on the still lace.
- **Release**: the moment in 4c or 3b when the held loops are let go.
- **Stroll**: the waiting motion (6f), small slow steps on the spot, left and right, without end.
- **Ready**: the moment the app may be shown, when the launch camera is decided or the database failed.

The contract of the motion is the owner's own pages, in the sibling logo repo, folder `lacet/`: the
"final cut" page for 4c and 3b, the "idle walk" page for 6f. They stay there. The icon's source drawing
comes into this repo.

## Problem Statement

The app still wears its scaffold. The launcher says "on-foot-rn" under Expo's icon, the app opens on
Expo's logo on blue, its links start with `onfootrn://`, and its controls are a stock blue. While
recording, the status bar very likely shows a plain white square, since the app gives Android no icon
made for it. The name On Foot is given up: the app is called Lacet, both a shoelace and a hairpin bend.

Opening the app, and waiting in it, show nothing of its own: a logo that stands still, then a spinner.

## Solution

The app is called Lacet wherever the user reads its name. Its icon is an orange lace on cream, its
status bar icon the same lace in one colour. On a normal start the lace comes to life: a dot walks a
dotted trail with the lace behind it, the loops are pulled up, held, let go, and the map fades in as
they settle. On a slow start the logo strolls on the spot until the app is ready. The same lace plays on
the four full-page loading screens. Buttons, switches and selected choices are green.

It reaches the owner's phone as a normal update: same app id, same data, same offline maps.

## User Stories

1. As the walker, I want the launcher to say "Lacet" under the lace, so that I find the app by its name.
2. As the walker, I want every text that named On Foot to say Lacet, so that the app has one name.
3. As the walker asked for location, I want Android's permission text to name Lacet, so that I know who is asking.
4. As the walker recording, I want the notification to be titled Lacet, so that I know what is running.
5. As the walker recording, I want a small one-colour lace in the status bar, so that I see at a glance that Lacet records.
6. As the walker with themed icons on, I want the launcher to draw the whole lace in my theme's colour, so that it fits beside the others.
7. As the walker, I want the icon whole under any launcher's mask, round or square, so that no tip is cut.
8. As the owner updating the app, I want my trails, activities, preferences and offline maps untouched, so that the new name costs me nothing.
9. As the owner, I want this update to keep the app id, so that I do not reinstall before T-136.
10. As the walker opening the app, I want the lace to be tied in front of me, so that the start has a life of its own.
11. As the walker opening the app, I want the map to fade in as the loops are let go, so that the animation does not feel like waiting.
12. As the walker opening the app, I want the map no more than two tenths of a second later than without the animation, so that it costs me nothing.
13. As a new user, I want the very first opening to play 4c like the others, so that the app has one start.
14. As the walker on a slow phone, I want the finished logo to pause, then stroll calmly, so that I know the app is not stuck.
15. As the walker on a slow phone, I want the map to fade in at any point of the stroll without a jump, so that the end looks meant.
16. As the walker, I want the bends, the tail and the knot never to wobble, so that the lace looks attached to a shoe.
17. As the walker, I want the short end never to touch the bend below it, so that the drawing stays clean at every instant.
18. As the walker with a recording running, I want the map as soon as the app is ready when I open it again, behind the still lace wherever Android allows it, so that I never wait for the animation.
19. As the walker with a paused recording, I want the same, so that resuming is quick.
20. As the walker who turned the phone's animations off, I want the logo to stay still everywhere, so that my choice is respected.
21. As the walker on a phone older than Android 12, I want the still lace, so that the start looks finished all the same.
22. As the walker coming back to the app still open, I want no splash, as today.
23. As the walker in light mode, I want the splash on cream, so that it matches the icon.
24. As the walker in dark mode, I want the splash on dark green with the tips in cream, so that it does not dazzle me and the tips stay visible.
25. As the walker opening a screen that loads fast, I want no lace to flash, so that the screen feels instant.
26. As the walker waiting on a full-page loading screen, I want the lace to be tied and then to stroll, so that waiting has the app's own look.
27. As the walker, I want the loading lace to leave the moment the page is loaded, so that the animation never holds me back.
28. As the walker saving, I want the save button to keep its small spinner, so that I see where the work happens.
29. As the walker using a screen reader, I want a loading screen announced as loading, so that a drawing does not leave me without a word.
30. As the walker, I want buttons, switches and selected choices in green, so that the controls go with the logo.
31. As the walker, I want to read the text on a green button easily, in light and dark mode.
32. As the walker, I want a selected choice to stand apart from the others, so that I see what is chosen.
33. As the walker, I want a download's progress to stay visible on a green button, so that I can follow it.
34. As the walker, I want rain and wind to stay blue, so that the weather reads as weather.
35. As the walker, I want the trail, recording and slope colours and my position unchanged, so that I read the map as before.
36. As a user with a `lacet://` link, I want it to open the app on its page.
37. As the owner, I want `onfootrn://` links to stop working, so that the old name is gone.
38. As the owner, I want one command to make every icon and splash file from the drawing in the repo, so that a change to the lace reaches them all.
39. As the owner, I want a test to fail when the drawing and the made files disagree, so that none is left behind.
40. As the owner reading the repo, I want the README, the glossary and the living docs to say Lacet, and the archives to keep the old name, so that the history stays true.
41. As an agent checking the app on the phone, I want the device-check toolkit and its skill to follow the new name, so that I look for the right words.
42. As an agent checking the app on the phone, I want to ask for a still or a slow start, so that I can show both without touching the owner's data.
43. As the owner reading a shared debug log, I want its header to say Lacet.
44. As the agent building T-195, I want the accent, rain and wind under roles of their own, so that polishing one moves no other.
45. As the agent building T-140, I want the texts to hold the final name, so that they are translated once.

## Implementation Decisions

### The name

- The launcher's label and the app's name become `Lacet`; the slug and the package's name become `lacet`; the scheme becomes `lacet`.
- Every text the user reads says Lacet: the permission text, the recording notification, the hint on
  notifications, the warning on location access, the debug log's export header, the empty Trails list,
  and the check hooks' refusals.
- **What the phone has stored or registered keeps its name**, or the update would lose it: the database
  file, the keys of the stored preferences and map state, the agent session's key, and the recording's
  background task.
- **The app id keeps its name** and everything built on it: the check hooks' broadcast action, the
  modules' Gradle groups, the toolkit's package. They move with T-136.
- Marks only machines read stay too: the logcat mark, the patches' log tag, the build identity's
  environment variables.
- The device-check toolkit's messages to agents say Lacet, and its skill quotes them.
- The README, the glossary's title, the skill and the other living docs say Lacet. Archived specs, dated
  reviews, dated notes and the sentences on the older Kotlin app keep the old name.

### One drawing, one command

- The lace's geometry is in the repo once, as the source drawing (the B1 icon) and the module that
  describes its parts. Nothing else holds a copy of its curves.
- **One command makes every file from it**: the launcher icon, the adaptive icon's foreground,
  background and monochrome layers, the splash's still image for each mode, the notification icon, the
  animated splash files, the loading lace's files, the release the fade waits for, and the images the
  iOS and web configurations name. The made files are committed. The template's images go.
- The command needs nothing installed on the computer beyond the repo's own dev dependencies.
- The icon is the lace on cream `#F7EEDB`, centred left to right on the knot, whole inside Android's safe zone. The
  monochrome layer and the notification icon are the whole lace, tips included, in one colour on
  transparent: Android tints them.
- The notification icon goes in under the name expo-location looks for. A config plugin of our own puts
  it there.

### The motion

- One pure module gives the lace's drawing at a moment of a sequence. A sequence is 3b or 4c, then 0.3 s
  of stillness, then the stroll, repeated without end. It knows no React, no Android and no clock.
- It is ported from the owner's pages, which settle any question of shape, speed or easing.
- It gives the release and the length of each sequence, so nobody writes those numbers again.
- The colours are parameters: the lace, the tips, and the background, which the walking dot's halo takes.
- It feeds the command, which makes from it the animated files of the splash and of the loading screens.
- What never moves once drawn: the bends, the tail and the knot, except with the whole logo in the stroll.

### The splash

- It is Android's own splash, with an animated icon. An animation drawn by React Native is ruled out: it
  could only start at about 0.75 s, once the splash is released (measured 2026-12-18).
- Light mode: the lace on cream `#F7EEDB`. Dark mode: on dark green `#2E3A2F`, tips in cream.
- There are two splashes: **normal** (4c), which goes on into the pause and the stroll, and **still**.
  The build declares normal.
- **The app chooses the next launch's splash**, since the splash is up before any of the app's code
  runs. The choice is a pure function: still when a recording is live, paused included; normal
  otherwise. It is applied 3 s after each launch is ready, so that it takes no
  time from the map, or as the app is left when that comes first, and at once when a recording starts or
  ends. Android
  shows the declared one, normal, when nothing was chosen, and also when it killed the app but kept it
  in the recent apps: it ignores the choice there.
- **The fade into the map is ours.** It starts at the release, or when the app is ready if that comes
  later, and lasts 0.4 s with today's curve. With the still splash, with a recording live
  whatever the splash shown, or with animations off, it starts as soon as the app is ready.
  The icon goes on moving under the fade.
- The hold of the splash until the app is ready does not change.
- A phone whose animations are off shows the still lace. A phone older than Android 12 shows the still
  lace and keeps today's fade.
- A local native module does what Expo's splash package cannot: the fade's timing and the choice of the
  next splash. A config plugin of our own adds the animated files and the two splash themes, after
  Expo's plugin, which keeps the still image and the hold.
- **One wrapper is the app's only door to the splash**: hold, hide when ready, choose the next. It is
  registered as an architecture seam, so nothing else imports Expo's splash package; the local module
  joins the native-modules seam, as does the one that draws the loading lace. Where the native module is missing the wrapper falls back to Expo's hide.

### What Android accepts

Tried by Task 01 with a throwaway app on the owner's phone (OnePlus DN2103, Android 13) on 2026-12-19.
The Tasks after it build what the last column says.

| Question | If yes | If no | Found |
|---|---|---|---|
| Does the splash repeat the stroll without end after the first animation? | As above | No stroll on the splash: the finished logo stays still there | Yes. Readiness held 8.4 s: the 1.8 s loop repeated four times with no stop and no jump, and went on into the fade |
| Does the icon keep moving during the fade? | As above | The fade waits until the loops have settled, about 0.45 s more: shown to the owner before it is kept | Yes, at a normal start and during the stroll. The fade has to set the icon's opacity itself: Expo's fade leaves the icon opaque, then it vanishes at once |
| Can the app choose the splash of its next launch, and does the choice survive a process death and an update? | As above | Every launch plays 4c; the first opening goes back to the owner; with a recording live, the fade does not wait for the release | Partly. The choice holds after a normal close, a crash, a process death once the app has left the recent apps, and an update. It does not hold when Android killed the process and kept the app in the recent apps: the build's splash shows. A phone restart was not tried |
| Does the splash hold the icon still when the phone's animations are off? | Nothing to build | The choice also gives still when animations are off | Yes, with the animator scale alone at 0 and with all three at 0: the finished lace from the first frame, still over 3.5 s |

### The loading screens

- The one shared loading screen draws nothing for 0.3 s, then plays 3b, the pause and the stroll, until
  its page replaces it. All four pages that use it get this: saving an activity, adding a trail, editing
  a trail, the debug log.
- It sits on the app's normal background. The tips follow the mode, as on the splash.
- With the phone's animations off it shows the still lace, after the same 0.3 s.
- It is announced as "Loading" from the start, the empty 0.3 s included.
- The spinner inside a save button stays.

### The colours

| Role | Light | Dark |
|---|---|---|
| Accent | `#3B6B45` | `#8FC295` |
| Text on the accent | `#FFFFFF` (6.2) | `#1E1E1E` (8.2) |
| Progress on an accent button | `#2B5034` (text 9.1) | `#B5DDB9` (text 11.1) |
| Rain, a new role | `#2196F3` | `#42A5F5` |
| Wind, a new role | `#1565C0` | `#90CAF9` |

- The switch's thumb and track stay derived from the accent.
- Every other reader of the accent follows it with no change of its own: the sport's name, the map's
  follow button, the graph's cursor and its marker, the recording notification.
- Rain and wind keep the exact blues they have today.
- The map's trail, recording and slope colours and the user's position do not change.

### For the device check

- One new check hook prepares the next launch: which splash it shows, and how long the app's readiness is
  held back. The next launch uses the request up. It is refused off a check copy of the owner's data,
  like the other hooks that write.
- It is what shows a still start and a slow start without an uninstall and without wiping anything.

### Documentation

- The seams doc gets the splash seam and the new module.
- A short architecture page says how the lace's files are made, how the splash is chosen and faded, and
  what Android was found to accept.
- The glossary gains the launch animation, the release and the stroll.
- The device-check skill describes the new hook.

## Testing Decisions

A good test states what is drawn, chosen or shown, never how a file is laid out or which easing runs.
Five seams, agreed with the owner on 2026-12-18:

- **The lace's motion** (new, pure, written first; prior art: the pure geometry and camera tests). 3b and
  4c end on the still lace, which is the icon's drawing. The bends, the tail and the knot, once drawn, are
  the same at every sampled moment. The short end keeps clear of the bend below it through 3b, 4c and the
  stroll. No moment leaves the circle Android shows of a splash icon. The stroll's end meets its start.
  The pause lasts 0.3 s. The lengths are 1.11 s and 1.5 s.
- **The made files** (new; prior art: the architecture gates that read the repo's files). The committed
  files that are text are what the command makes today, for each splash and each mode. The images are
  held by a fingerprint of the drawing they were made from.
- **The choice of the next splash** (new, pure). No recording, a live one, a paused one. Through the wrapper, with the native part faked: the choice is applied
  after the launch and at each start and end of a recording, and a native refusal is logged and stops nothing.
- **The loading screen, rendered** (prior art: the existing component tests). The 0.3 s and the mode
  handed to the native view, no timer left behind, an empty page when the lace cannot be drawn, announced
  as loading throughout. The wait itself, the still lace with animations off and the stop on leaving are
  the native view's, and are checked on the phone.
- **Existing tests, extended at their place**: the colours' values, a contrast of 4.5 or more for text on
  the accent and on its progress in both modes, rain and wind on their own blue roles; the texts that name
  the app; the app's own link scheme passing through; the toolkit's messages; the hooks, for the new one.

The seam registry's test covers the splash seam. `npm run verify` is green after each Task.

On the phone: Task 01's probe, then everything else once, in the final check.

Only the user can judge whether the animation feels right and does not feel like waiting, and whether
the green controls look right in light and dark mode.

## Existing shape

- **Expo's splash plugin and package** are the closest thing to the splash. Kept for the still image, the
  background colour and the hold; its fade is replaced.
- **The two local native modules** (share intent, check hooks) give the shape of the third: one typed
  entry, one Android class, a place in the native-modules seam. The fourth, the loading lace, has the same shape with a view in
  place of functions.
- **The connectivity and location wrappers** give the shape of the splash's door: one directory, a small
  port, the SDK named nowhere else.
- **The shared loading screen** is already one component for the four pages. Its content changes, its
  callers do not.
- **The colour roles** are already the only place a colour is written. Rain and wind borrowed the
  accent's; they get their own.
- **Extracted to be shared**: the lace's geometry and motion, read by the icon, the splash and the
  loading screens.
- **No config plugin of our own exists yet**: this one is the first. It holds the notification icon and
  the splash's themes.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| The app is slow to be ready | The logo pauses, then strolls; still, if Android refuses the repeat | The map fades in once ready |
| The stored map state never answers | The stroll, up to the existing 2 s bound, then the map on its defaults | None needed |
| The database fails to open | The splash fades into the existing error text | As today |
| The splash module is missing or throws | Expo's own hide and fade; one `warn` line in the debug log | The next launch |
| The next splash could not be chosen | The next launch plays the one chosen before; one `warn` line | Chosen again at the next launch |
| The app dies within 3 s of its launch | The next launch plays the one chosen before | Chosen again at the next launch |
| The process dies while recording | The relaunch shows the still lace; 4c if Android kept the app in the recent apps. Either way the map fades in as soon as it is ready | None needed |
| The phone restarts during a recording | The still lace, or 4c if Android had not saved the choice yet (not tried); the map fades in as soon as it is ready | None needed |
| The app is sent to the background during the animation | Android drops the splash, as today | Coming back shows the app |
| The lace fails to draw on a loading screen | An empty page with the app's background, still announced as loading | The page replaces it when loaded |
| The notification icon is missing | Android's fallback, as today | None needed |
| An old `onfootrn://` link is opened | Android finds no app for it | Use a `lacet://` link |

Offline and permissions: nothing here reads the network or asks for a permission.

## Out of Scope

- The app id `com.lacetapp`, the signing key and the copy of the data: T-136.
- Polishing the colours, the map's included: T-195.
- Translating the texts: T-140.
- A slogan and the website: T-154.
- The welcome screens: T-138.
- Renaming the GitHub repo to `lacet`: agreed, done once this is on `master`, after asking the owner again
  right before. The owner renames the folders on their computer.

## Further Notes

- Measured on the owner's phone (OnePlus DN2103, Android 13, release build) on 2026-12-18: first app frame
  after 552 to 752 ms over seven cold starts; on the one filmed, the splash is up at about 0.13 s, starts
  to fade at about 0.75 s and is gone at about 1.1 s. 4c's release falls about 0.07 s after that 0.75 s.
- Android recommends at most 1,000 ms for a splash icon's animation and sets no limit. 4c's 1.11 s is past
  it on purpose: the part after the release plays under the fade.
- The owner's first launch after this update plays 4c, the splash the build declares.
- 3b was to play once, at the very first opening. Task 01 found that the splash the build declares also
  shows each time Android killed the app and kept it in the recent apps, so 3b would have come back
  there. It stays on the loading screens.
- Orange was set aside for the accent because it means "recording" on the map. The logo's own dark green
  was set aside because a selected label would look like an unselected one.
- **An exception to the project's final-check rule**: Task 01 works on the phone although it is not the
  final check. The owner chose it on 2026-12-18, because its answers decide what the later Tasks build.
  It verifies nothing of the app and does not touch it.
- On a phone that recorded with a build from before this work, Android's settings keep the old name for the
  recording's notification channel: expo-location names it only when it creates it. Seen on the owner's
  phone on 2026-12-19, the only one concerned, and left as it is by the owner. T-136's new app id creates
  it afresh.
