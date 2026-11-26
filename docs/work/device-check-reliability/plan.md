# Plan: device-check-reliability

1. **01: the reader recovers from a stale server and reads under a toast** (T-112). Blocked by: nothing.
2. **02: the freeze check reads recent logcat, and `native-errors` prints the real launch time** (T-113). Blocked by: nothing.
3. **03: `native-errors` stays quiet on Mapbox's attribution warning** (T-114). Blocked by: nothing.
4. **04: `type` refuses unless an editable field has focus** (T-129). Blocked by: 01.
5. **05: final check on the phone**. Blocked by: 01, 02, 03, 04.

## Order and parallelism

- 01, 02 and 03 start at once.
- 04 waits on 01: its new screen read before typing must not fail under a toast.
- 01 and 02 both edit the reader module, in different functions (`readTree` and `openSession` for
  01, `refuseFrozen` for 02). Merge 01 first, then 02.
- 02 and 03 both reach `native-errors`, in different modules (the report for 02, the
  classification for 03).
- 02 begins with a prefactor: it extracts the `launch cold start` predicate from the
  build-identity reading into the app log module, so that `native-errors` reuses it instead of
  copying the string.

## Checks on the phone

Only 05 does device work, once, on the integrated build: the owner's phone plugged in, with the
reader installed and an `adb install -r` of the build. The replug case of 01 needs the owner's
hands on the cable. If it is not done, it is left owed in `docs/device-checks.md`.

## Risk

04 depends on the reader reporting `focused="true"` on a tapped field, and no fixture shows that
today. The tests write one by hand. 05's last criterion is the first real evidence: if it fails,
a fix Task numbered 05 reads the focus another way, and the final check becomes 06.
