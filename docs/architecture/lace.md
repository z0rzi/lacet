# The lace

The logo is one drawing, `assets/lace/lace-icon.svg`. Every icon, every splash image and the loading
lace are made from it by one command:

```bash
npm run lace
```

It needs nothing but the repo's dev dependencies, and gives the same files each time it runs. The
made files are committed. Never edit one: change the drawing, run the command, commit both.

## What it makes

| File | What it is |
|---|---|
| `src/lace/geometry.ts` | The lace's strokes by name, its widths, its colours and its place in the frame: what code draws the lace from |
| `assets/images/icon.png` | The drawing as it is: the launcher icon before Android 8, and the iOS icon |
| `assets/images/android-icon-foreground.png`, `-background.png`, `-monochrome.png` | The layers of Android's adaptive icon: the lace, the cream, and the whole lace in white for themed icons |
| `src/lace/release.ts` | The release of the launch animation, the one number of the motion the app needs |
| `assets/images/splash-icon.png`, `-dark.png` | The still lace of the splash, for light and for dark mode |
| `assets/images/splash-lace.xml`, `-dark.xml` | The animated lace of the splash, for light and for dark mode, as an Android animated vector |
| `modules/loading-lace/…/res/drawable/loading_lace.xml`, `_dark.xml` | The loading lace, for light and for dark mode, as an Android animated vector |
| `modules/loading-lace/…/res/drawable/loading_lace_still.xml`, `_still_dark.xml` | The still lace of the loading screens, as an Android vector drawable |
| `assets/images/favicon.png` | The web's icon |
| `assets/images/notification-icon.xml` | The status bar icon: the whole lace in white, as an Android vector drawable |

`tools/lace/` holds the command: `readDrawing.ts` reads the drawing, `madeFiles.ts` lists the files
and how each shows the lace, `drawPicture.ts` draws an image, `animatedLace.ts` writes a sequence of the
motion as an animated vector. `src/lace/` holds the drawing and its motion; of it the app itself reads
only the release, so it never builds the motion. In dark mode the tips and the background trade colours (`laceLooks`).

## The frame

The drawing's square is the canvas of an adaptive icon (108 dp) and of a splash icon (288 dp) at
once, so each image is the whole frame and no file holds a size or a margin of its own. Android
guarantees only the middle of it: a circle of 66 dp for the icon, of 192 dp for the splash. The lace
fills the first almost to its edge, and a test fails if a change to the drawing takes it out.

The splash's `imageWidth` in `app.config.ts` is 288 for the same reason. The status bar icon is the
exception: it is cropped to the lace, which would be too small to read otherwise.

## The motion

`src/lace/motion.ts` gives the lace at any moment of a sequence: tied, still for 0.3 s, then strolling by
rounds of 1.8 s without end. There are two, and each says when its loops are let go, its **release**, and
how long each part lasts:

| Sequence | Its tying | On the owner's pages | Who plays it |
|---|---|---|---|
| `launchSequence` | The launch animation, at a run: 1.11 s | 4c | The splash, whose fade waits for its release |
| `loadingSequence` | The same, uncut: 1.5 s | 3b | The loading screens, as the loading lace |

It is pure: it takes a geometry and a time in seconds, and gives a `LaceFrame` (`frame.ts`), strokes by
name, each with the share of it that shows, in inks that whoever draws it turns into colours. A stroke
keeps its path commands through a whole sequence, so two moments can be morphed into each other.
`tying.ts` is the walk and the bow, `stroll.ts` the waiting motion, `bow.ts` what both do to the loops
and the short end.

The motion is ported from the owner's pages, in the sibling logo repo: 3b and 4c of
`lacet/final-cut.html`, 6f of `lacet/idle-walk.html`. They settle any question of shape or speed, and
`src/lace/__tests__/motion.test.ts` holds places read from them.

Both are played by Android, from files that `animatedLace.ts` writes: JavaScript draws no frame of the
lace.

## The loading screens

`src/components/LoadingScreen.tsx` shows the loading lace on the full-page loading screens. It places one
native view, `modules/loading-lace`, and the view does the rest from the moment it is on screen: nothing
for 0.3 s, then the lace, until the page replaces it. So the lace comes on time and moves while JavaScript
is busy, which it is on these pages: reading a long GPX file blocks it for seconds.

The files are written as the splash's are, on the app's own background, which the walking dot's halo takes:
after a change to the background in `src/theme/colors.ts`, run the command. With the phone's animations off
the view shows the still lace; like the splash, it asks Android's animator scale. A lace that cannot be
drawn leaves the page empty and writes one `warn` line.

Worklets would also draw without JavaScript, but every function of the motion would have to become one, and
the UI thread would work each frame out again.

## The splash

It is Android's own splash screen with an animated icon: the launch animation, the pause, then the stroll
until the app is ready. Android plays it before any of the app's code runs. Before Android 12 it is the
still lace.

**The animated file.** `animatedLace.ts` reads the motion every 2 ms and writes the moments that
straight lines between the others would miss. What Android allows decides its shape:

- A number (a place, a turn, a width, the share of a stroke that shows) can take keyframes, but Android
  reads them only once per frame of the screen, at steps of its own, which would blur the jumps of the
  tying. An easing curve made of straight lines plays as written, so in the tying a number has one
  animator, with the whole of its course as that curve (a `pathInterpolator`). The curve must end away
  from where it starts, so a number that comes back takes two or three animators.
- A path has no keyframes: it goes from one shape to another, along an easing curve too. A loop is turned
  by a group, and only its pull changes its path: without the turn, the pull moves its points along
  straight lines, so three morphs tie it.
- A chain of animators cannot repeat, so the stroll has keyframes, which its slow motion bears. It leaves
  every path at rest and moves the strokes of the bow as groups, turned about the knot and stretched along
  their axis. A group stretches the width of its strokes too: by under 3 % in the stroll, but by a quarter
  while the loops are pulled, which is why the tying morphs them.
- The walking dot and its halo are strokes along the tail's own path, trimmed to a piece too short to be
  seen, whose round ends make the disc. One number, the trim's offset, takes the dot along every bend. The
  piece must have some length: Android draws nothing of a trim whose ends are equal. It must not pass the
  path's end either: Android would draw the rest of it at the start, on the knot.
- The short tip is drawn with the short end, in one group, above the loops and the tail where the motion
  has it below. It touches none of them, which a test holds.
- Every animator needs an interpolator, linear or a curve of its own, or Android eases it.
- A stroke whose shown part is empty is not drawn. A stroke of no width is, as a hairline.

**What keeps it light.** Android reads the whole file and sets up every animator of it, those that start
late too, while the app's process starts: the launch animation must cost the map as little as it can.
What weighs is the number of animators, then of keyframes (read in Android's source, not timed one by
one). A curve is one text in a small resource file of its own, however many points it has. So a moving
number takes one animator rather than one per straight line, about 30 in all rather than 500, a still
part takes none, and parts that move as one share a group. `animatedLace.test.ts` holds a ceiling on
each count.

`animatedLace.test.ts` plays the files, the loading screens' too, by Android's rules (`support/playAnimatedVector.ts`) and holds
them to the motion, within one unit of a frame of 1024.

**How it is declared.** `withLace.ts` puts the two files in `drawable-v31/` and `drawable-night-v31/` as
`splash_lace`, makes the same name mean Expo's still image elsewhere, and names it as the icon of Expo's
splash theme. It also declares the still splash: a theme of its own, the same but for its icon, Expo's still
image. Android 12 stops the icon after the theme's `windowSplashScreenAnimationDuration`, 10 s by
default; later versions do not (read in Android's source, not seen on a phone).

**The choice.** The splash is up before any of the app's code runs, so the app chooses the next launch's:
still with a recording live, paused included, normal (the launch animation) otherwise (`splashFor`).
`useNextSplash` applies it at each launch, 3 s after the app is ready so that it takes no time from the
map, or as the app is left when that comes first. It applies it again at once when a recording starts or
ends, and reads the recording from the database each time. Android stores the choice as the name of a
theme, so `Theme.App.SplashScreen.Still` is never renamed; normal is the lack of a choice. What
Android does with it, seen on Android 13:

- It survives a normal close, a crash, a process death and an update.
- It is ignored when Android killed the process and kept the app in the recent apps: the launch animation
  shows. The map does not wait there either, since the fade asks whether a recording is live, not which
  splash shows.
- A choice made just before a phone restart may be lost (read in Android's source, not tried).

A refused choice writes one `warn` line, and the next launch shows the splash chosen before.

**Hold and fade.** `src/splash/` is the app's only door to the splash. The `splash` seam holds that for
Expo's package alone: no check stops another file from importing `modules/splash`. `holdSplash` keeps the
splash up. `useSplashUntilReady` lets it go when the launch camera is decided or the database failed, **in
the same turn of JavaScript**: the turns after it belong to the mounting map, so whatever the splash waited
for there would cost the map a tenth of a second or more. It lets go on the release of a normal launch, a
number in `src/lace/release.ts`, and only then reads from the database whether a recording is live. If one
is, it tells the module to wait for nothing, and a splash still waiting leaves at once.

The fade is ours, in `modules/splash/`, from Android 12 on. It lasts 0.4 s and starts at the **release**, or
as soon as the app is ready when that is later, without another turn of the main thread. It does not wait with a recording live, paused included,
with the phone's animations off, or with a still icon. JavaScript says which release to wait for, or
none. Android tells when the animation started only as the splash leaves, and
JavaScript is then busy mounting the map, so the module does the comparison (`FadeDelay.kt`).

The icon is drawn on a surface that ignores the opacity of the view around it: the fade sets the opacity of
both. Expo's does not, and the icon vanishes at once at its end. An activity keeps the last exit listener
it was given: ours is set as the activity is created, after Expo's. An activity opened again onto a live
JavaScript runtime is not held: its splash leaves on what JavaScript last said, which is why each choice
says it too, as a recording starts or ends. Calling `setOptions` of expo-splash-screen would put Expo's back.

A check hook can prepare one launch (`devcheck prepare-launch`): its splash (`prepareNextSplash`), and
a time its readiness is held back (`heldReadiness.ts`), which with the launch animation shows the stroll.
`modules/check-hooks` keeps that time, since JavaScript reads it without waiting, before the app is ready.
The app's own choice leaves a prepared splash in place until the launch it is for, which then chooses as
any launch does, or until a recording starts or ends. That is remembered in memory alone, so nothing is
read for it as the app launches. The cost: a prepared launch that ends before it has chosen, by a crash or
a `force-stop`, leaves its splash to the one after.

When the module is missing, Expo hides the splash with its own fade and one `warn` line is logged.
`FadeDelayTest.kt` holds the comparison. It needs Gradle, so `npm run verify` does not run it:

```bash
nix-shell ../shell.nix --run 'cd android && ./gradlew :splash:testReleaseUnitTest'
```

## Changing the drawing

`readDrawing.ts` tells the strokes apart by their order in the file: the short tip and the tail's tip
in the first path, then the right loop, the left loop, the short end and the tail in the second. It
refuses a drawing whose strokes no longer meet where they should. The strokes are made of absolute
`M`, `L`, `Q`, `C` and circular `A` commands.

## What holds the files to the drawing

`tools/lace/__tests__/` fails when a made file that is text is not what the command gives, or when an
image was made from another drawing. An image carries a fingerprint of what it was drawn from (a
`lace-drawing` text note in the PNG), because its bytes would differ between versions of the
compressor. The fingerprint does not cover the code that draws: after a change to `drawPicture.ts`,
run the command. The same tests hold the configuration to the made images, so a stray image in
`assets/images/` fails too.

## How they reach Android

`app.config.ts` names the images and takes its colours from `geometry.ts`. It loads `tsx/cjs`, since
Expo's loader reads only the config itself as TypeScript. Expo's own plugins place the icons and the
splash. `tools/lace/withLace.ts`, a config plugin of ours, copies the status bar icon to
`res/drawable/notification_icon.xml`: expo-location looks for a drawable of that name for the
recording's notification, and falls back to the launcher icon, a plain white square, without it. It also
declares the animated splash and the still one's theme (above).

`npx expo prebuild` writes all of it into `android/`. `fingerprint.config.js` names the files the
native fingerprint would not see by itself. The fingerprint also covers every module the config
loads, tsx included, so an upgrade of tsx changes a build's identity.
