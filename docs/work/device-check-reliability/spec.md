---
date: 2026-11-26
closes: [T-112, T-113, T-114, T-129]
---
# Device-check toolkit reliability

## Problem Statement

An agent running a device check relies on the toolkit to read the screen, to report native errors
and to type into the app. Four defects make it lie or stall:

- After an `adb install -r` or a USB replug, the reader answers its status but every screen read
  times out. Every later command fails, `cleanup` included, until someone force-stops the server
  by hand (T-112).
- While an Android toast is up, every screen read fails with the server's `mSealed` error. A
  confirm tap whose screen shows a toast takes 4 s to settle, and a lone `labels` can fail (T-112).
- The reader's freeze check dumps logcat's whole main buffer. On a large buffer that takes longer
  than its own 15 s timeout, so it fails at the one moment it runs (T-113).
- `native-errors` prints the time the zygote pre-forked the process as On Foot's start, up to half
  an hour before the launch (T-113). On a clean launch it also exits 1 on Mapbox's attribution
  warning, so an agent learns to read past it and then reads past a real one (T-114).
- `type` with no field focused sends its keys to whatever control has focus. On 2026-11-26 a space
  started a recording that was not an agent session (T-129).

## Solution

The reader recovers on its own from a server that answers its status but cannot read, and reads
the screen while a toast is up. The freeze check reads only recent logcat. `native-errors` prints
the real launch time and stays quiet on a clean launch. `type` refuses, sending no key, unless an
editable field has focus, and says what has focus instead.

## User Stories

1. As an agent running a device check, I want the next read after an `adb install -r` to answer without a manual force-stop, so that a check can install a build and carry on.
2. As an agent, I want the next read after a USB replug to answer without a manual force-stop, so that a lost cable does not end the check.
3. As an agent, I want a reader that answers its status but fails two screen reads in a row to be restarted once, so that the stale state heals itself.
4. As an agent, I want the restart printed on stderr like the toolkit's other reader starts, so that a report can say the reader was restarted.
5. As an agent, I want a read that still fails after that one restart to fail with its message, so that a broken phone is reported instead of looping.
6. As an agent, I want `cleanup` to work after an install, so that test data does not stay on the owner's phone.
7. As an agent, I want screen reads to succeed while a toast is shown, so that a tap whose screen shows `Trail deleted` settles at the speed of any other.
8. As an agent, I want a lone `labels` right after a download to answer, so that `Offline map ready` does not fail the read.
9. As an agent, I want toast text to stay readable through `frames`, so that nothing the reader gives today is lost.
10. As an agent, I want the freeze check to finish within its timeout whatever the logcat buffer's size, so that a frozen reader is reported as frozen and not as a logcat timeout.
11. As an agent, I want the freeze check to still find a freeze from the last minutes, so that the OxygenOS battery-manager row of the reader's Failure modes still holds.
12. As an agent, I want `native-errors` to print when On Foot really launched, so that I can tell which launch its lines belong to.
13. As an agent, I want `native-errors` to say when it cannot find the launch, so that a missing start time is not mistaken for a wrong one.
14. As an agent, I want `native-errors` to exit 0 on a clean launch, so that its exit code means something.
15. As an agent, I want a real Mapbox source or layer warning still reported, so that a style that cannot bind a source still fails the check.
16. As an agent, I want `type` with no field focused to fail and send no key, so that a stray space cannot start the owner's recording.
17. As an agent, I want `type` on a focused button to fail and name the button, so that I know what I would have pressed.
18. As an agent, I want `type` on a focused editable field to type as it does today, so that filling a form costs no extra step.
19. As an agent, I want a refused `type` in a `do` list to end the list, with the steps after it not run, so that the list never types into the wrong screen.
20. As an agent, I want the skill's `type` row to describe the refusal, so that I know what the command guards.
21. As the owner, I want no device check to press my app's controls by accident, so that my recordings and trails stay mine.

## Existing shape

- **The reader's decisions** already live as pure functions beside the adb-side reader (the reader
  state module: `readerState`, `pageSource`, `frozenByBatteryManager`, `answerError`), each with its
  own test file. The restart decision (T-112), the bounded freeze-check command (T-113) and the
  session settings (T-112) are added there, in the same shape. Nothing new is extracted: they are
  further members of an existing module.
- **The `launch cold start` entry** is already recognised by the build-identity module, for the
  capture, through a private constant and `launchFromCapture`. T-113 needs the same recognition
  on a logcat dump of one pid. That recognition is extracted into one shared predicate, beside
  `appLogEntries`, and both the build-identity reading and `native-errors` use it. A second copy
  of the cold-start string is not written.
- **`native-errors`' classification** is the logcat-errors module's `kindOf`. T-114 narrows its
  Mapbox rule in place.
- **The parsed screen node** (`UiNode`) is shared by every command that reads the screen. T-129 adds
  the node's `focused` state to it. Whether a node is editable is a pure predicate beside
  `labelsOf`, and is not a stored field. The decision `type` takes from the nodes is a pure
  function beside `typingScript`, in the shape of the refusals `typingScript` already makes.
- **The refusal shape** is the toolkit's existing one: a guard throws an `Error` naming why, the
  command exits non-zero, and a `do` list stops at that step. `type` uses it as the foreground
  guard does.

## Implementation Decisions

### The reader (T-112)

- `readTree` keeps its two attempts. When both fail with no answer, or with a lost session, while
  the server answers its status, the reader is restarted once: its packages force-stopped and
  started fresh, through the existing start path and start lock. Then it is read again. The
  reason printed with the start is `was answering its status but not reads`.
- A failure after that restart is thrown as today, naming the restart. There is at most one restart
  per `readTree` call, so there is no loop.
- The choice between retry, restart and fail is a pure function over the attempts so far. It is the
  seam the tests hold, and `readTree` only carries it out.
- A server that answers with an error (`ReaderAnsweredError`) is not restarted: that path, and
  `pollScreen`'s wait through it, are unchanged.
- **Toasts.** The session's settings turn off the server's toast capture
  (`enableNotificationListener: false`, alongside `waitForIdleTimeout: 0`). The broken
  `addToastMsg` is never reached, so a read under a toast returns a tree. The implementer confirms
  the setting's name against the server's source at the pinned release 10.6.6. If 10.6.6 has no
  such setting, the fallback is to recognise the `mSealed` answer in `pageSource` and read again.
  The fallback's run note says so.

### The freeze check (T-113)

- `refuseFrozen`'s logcat is bounded by `-T` at a time on the phone's clock, a few minutes before
  now. The battery manager freezes 10 s after the last activity, and the check runs on a silent
  reader, so a recent window holds any freeze that matters. The window is 5 minutes. The command is
  built by a pure function from the phone's current time, as `recorderLogcat` builds the
  recorder's, and its timeout stays `TIMEOUT.logcat`.

### `native-errors` (T-113, T-114)

- The start time printed is the time of the first `launch cold start` entry in the pid's own
  logcat dump, the dump `native-errors` already reads. `ps -o STIME=` is dropped. When the dump
  holds no such entry (rotated out, or a launch too short to log it), the line says
  `start not in logcat` instead of a time. The owner ruled on 2026-11-26, in T-113, that the start
  time comes from `launch cold start` alone, because the pid's first logcat line would not
  survive T-115.
- `kindOf`'s Mapbox rule leaves out the `MbxAttribution` component's lines, matched by the
  component tag Mapbox puts in brackets at the head of the message, not by the sentence. Every
  other Mapbox warning naming a source or a layer is still a style error.

### `type` (T-129)

- `UiNode` gains `focused`, read from the `focused` attribute that both the reader's page source
  and the platform dump carry.
- A node is editable when its class is `android.widget.EditText`, the class On Foot's text inputs
  report in the fixtures. The predicate lives beside `labelsOf`.
- `typeText` takes the foreground guard, then reads the screen once, then decides. If the focused
  node is editable, it types as today. If nothing has focus, it fails with `nothing has focus: tap a
  field first` and sends no key. If the focused node is not editable, it fails naming the node by
  its label, or by its class when it has none, and sends no key. The untypable-character refusal
  still comes first, before any read.
- The `type` row and the "tap a field before you `type`" line of the device-check skill describe the
  refusal.

## Testing Decisions

- A good test drives a pure decision from inputs the phone really gives: reader answers, logcat
  lines, page-source XML. It asserts the decision and the message, never how the adb calls are
  sequenced. The adb-side wiring is confirmed on the device, at the final check.
- **The reader state tests** (prior art: `readerState`, `pageSource`, `frozenByBatteryManager`) hold
  the restart decision: two failed reads with a status that answers lead to one restart and a
  retry. A failure after it leads to the failure, never to a second restart. An answered error
  leads to no restart. They also hold the freeze-check command (bounded by `-T` at the window's
  start) and the session settings (toast capture off).
- **The logcat-errors tests** hold the attribution line, written red first: no native error. The
  existing source and layer lines are still reported.
- **The native-errors start time** is tested on the pure parse: a threadtime dump holding a
  `launch cold start` entry gives its time, and one without gives no time. Prior art: the app-log
  and capture tests, and the `logcat-app-log` fixture.
- **The `type` decision** is tested on page-source XML: nothing focused, a focused button, a focused
  `EditText`. No fixture today has a `focused="true"` node, so the tests write one by editing an
  existing fixture's attribute. The `do`-list stop is held by the steps tests' existing "a failing
  step ends the list" shape.
- **Device criteria**, at the final check:
  - after an `adb install -r`, the next `devcheck labels` answers without a manual force-stop
    (T-112);
  - a `labels` taken while a toast is up answers with a tree (T-112);
  - `devcheck native-errors` on a clean launch exits 0 and prints a start time within seconds of
    the launch (T-113, T-114);
  - `devcheck type 'a b'` on the map refuses and no recording starts; after tapping the trail
    form's description, it types (T-129). This also shows whether the reader reports a tapped
    field as focused.

## Failure modes

| Mode | Visible outcome | Recovery |
| --- | --- | --- |
| Server answers its status, reads time out (install, replug) | One restart, printed on stderr; the read answers | None needed |
| Server still cannot read after that restart | The command fails naming the restart | Replug or reboot the phone; until then `blocked` |
| Phone lost during the restart | The adb rules as today: one reconnect, `phone gone`, exit 3 | `blocked` |
| A toast on screen during a read | The read answers with a tree; the toast's text is not in it | Read the toast with `frames` |
| The pinned server has no setting to turn off toast capture | The `mSealed` answer is recognised and the read is tried again | None needed |
| A freeze older than the window | Not found; the read fails as a silent reader does | Run again; the reader is restarted |
| No `launch cold start` entry in the pid's logcat | `start not in logcat` instead of a time; the errors are still listed | Relaunch On Foot for a fresh dump |
| The Mapbox bump (T-87) rewords or renames the attribution warning | `native-errors` exits 1 on it again | Run `native-errors` once on a clean launch after the bump; adjust the rule |
| `type` with nothing focused | Refused, `nothing has focus`, no key sent; a `do` list stops there | Tap the field first |
| `type` with a non-editable control focused | Refused naming the control, no key sent | Tap the field first |
| The reader never reports a tapped field as focused | Every `type` is refused: seen at the final check | The final check fails, and a fix Task reads focus another way |
| The read before `type` fails (stale reader, toast) | `type` fails with the reader's message, no key sent | As the reader rows above |

## Out of Scope

- Reading a toast's text, which stays with `frames` (T-112).
- `native-errors` reading the capture instead of logcat (T-115).
- Turning Mapbox attribution on in the map (T-114).
- T-109's `devcheck home`, and non-ASCII typing (T-129).
- `zoom`'s pinch (T-118).

## Further Notes

- The four Tickets are each size S. The owner bundled them into one Work folder on 2026-11-26 so
  that they could be built in parallel. They land as one squashed commit.
- Build order: T-112, T-113 and T-114 are independent. T-129 waits on T-112, because its new screen
  read must not fail under a toast (`blocked_by` in T-129). T-112 and T-113 both edit the reader
  module, in different functions.
- The archived speed spec's Failure modes are history and are not edited. The new rows live here,
  and the skill's text describes the toolkit as it is.
