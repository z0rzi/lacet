import { join } from 'node:path'
import { SIDE_FILE } from '../../publishedSide'

const FIXTURES = join(__dirname, '..', '..', 'fixtures')

// What the installed build can do: make check copies, answer hooks but know no copies, or answer none.
export type StandInBuild = 'copies' | 'no copies' | 'no hooks'

// What the app does, as programs over the phone's folder `dir`: `publish <side>` writes the side it
// publishes, `owner-taps` takes the phone back as the tag's button does.
export const standInPrograms = (dir: string) => ({
  publish: `mkdir -p "$(dirname "${dir}${SIDE_FILE}")"
[ "$1" = copy ] && since="$(cat "${dir}/since")" || since=null
printf '{"side":"%s","since":%s,"recording":%s,"ownerTookBackAt":%s}' "$1" "$since" "$(cat "${dir}/recording")" "$(cat "${dir}/tookBack")" > "${dir}${SIDE_FILE}"`,
  'owner-taps': `date +%s%3N > "${dir}/tookBack"; echo owner > "${dir}/side"; publish owner`,
})

// On Foot as adb sees it, as cases of the stand-in adb's shell script, over files of the phone's
// folder `$DIR`:
// - `build`, what the installed build can do;
// - `side`, the data the app runs on;
// - `restart`, the side it goes to, until a first `state` finds it restarting and gets no reply;
// - `recording`, `true`, `false` or `null`;
// - `tookBack`, when the owner last took the phone back, or `null`;
// - `cause`, why no copy is made, when none is;
// - `broken`, there when the copy's database does not open;
// - `since`, when the last copy was made;
// - `taps`, there when the owner taps the tag as the app answers the next hook but `state`;
// - `tapsInFront`, there when they tap it as a command next asks which app is in front;
// - `drops`, there when the cable drops during a shell line, and is back for the next call;
// - `leaveAtSize`, there when the app leaves the copy as a command next asks for the size of the screen;
// - `leave`, there when the app leaves the copy at the next hook that changes no side;
// - `kept`, the answer to `recover-copies`, as JSON, and `kept-<copy>` the one to `recover-list`, none
//   given for an empty file: that hook then goes on, and the app is busy until a `state` found it so;
// - `hangs`, there when it goes on for ever.
//   A `recover-add` is answered with the activity's id and its copy as the name.
// The programs `publish` and `owner-taps` (`standInPrograms`) do what the app does for both.
// The phone's shared storage is `$DIR/sdcard`. The shell lines that name it, and those that send a touch
// or a key, run for real.
export const STAND_IN_APP = `
  *"hook '"*)
    taps() { if [ -e "$DIR/taps" ]; then rm "$DIR/taps"; owner-taps; fi; }
    reply() { printf 'Broadcast completed: result=1, data="%s"\\n' "$1"; }
    build="$(cat "$DIR/build")"
    if [ "$build" = 'no hooks' ]; then echo 'Broadcast completed: result=0'; exit; fi
    if [ -e "$DIR/running" ]; then
      case "$*" in *"hook 'state'"*) [ -e "$DIR/hangs" ] || rm "$DIR/running" ;; esac
      reply '{"reply":"refused","reason":"busy: another hook is running; send it again"}'; exit
    fi
    case "$*" in
      *"hook 'state'"*)
        if [ "$build" = 'no copies' ]; then reply '{"reply":"ok","data":{"screen":"/"}}'; exit; fi
        if [ -e "$DIR/restart" ]; then mv "$DIR/restart" "$DIR/side"; echo 'Broadcast completed: result=2'; exit; fi
        if [ -e "$DIR/broken" ] && grep -q copy "$DIR/side"; then reply '{"reply":"refused","reason":"the database did not open: file is not a database"}'; exit; fi
        publish "$(cat "$DIR/side")"
        reply "{\\"reply\\":\\"ok\\",\\"data\\":{\\"screen\\":\\"/\\",\\"side\\":\\"$(cat "$DIR/side")\\"}}" ;;
      *"hook 'make-copy'"*)
        if [ -e "$DIR/cause" ]; then reply "{\\"reply\\":\\"refused\\",\\"reason\\":\\"$(cat "$DIR/cause")\\"}"; exit; fi
        date +%s%3N > "$DIR/since"; echo copy > "$DIR/restart"
        if [ -e "$DIR/taps" ]; then taps; rm "$DIR/restart"; fi
        reply '{"reply":"ok","data":null}' ;;
      *"hook 'go-back'"*)
        echo owner > "$DIR/restart"; echo false > "$DIR/recording"; taps; publish owner; rm -f "$DIR/broken"
        reply '{"reply":"ok","data":{"savedActivity":null,"notSaved":null}}' ;;
      *"hook 'recover-copies'"*) reply "{\\"reply\\":\\"ok\\",\\"data\\":$(cat "$DIR/kept")}" ;;
      *"hook 'recover-list'"*)
        answer="$DIR/kept-$(echo "$*" | sed 's/.*"copy":\\([0-9]*\\).*/\\1/')"
        if [ ! -s "$answer" ]; then touch "$DIR/running"; echo 'Broadcast completed: result=2'; exit; fi
        reply "{\\"reply\\":\\"ok\\",\\"data\\":$(cat "$answer")}" ;;
      *"hook 'recover-add'"*)
        asked="$(echo "$*" | sed 's/.*"copy":\\([0-9]*\\),"id":\\([0-9]*\\).*/\\2 of \\1/')"
        reply "{\\"reply\\":\\"ok\\",\\"data\\":{\\"id\\":31,\\"name\\":\\"$asked\\",\\"added\\":true}}" ;;
      *)
        taps
        if [ -e "$DIR/leave" ]; then echo owner > "$DIR/side"; publish owner; fi
        reply '{"reply":"ok","data":null}' ;;
    esac ;;
  *'am start-foreground-service'*) sh -c "$(printf '%s' "$2" | sed "s#/sdcard#$DIR/sdcard#g")" ;;
  *'am stopservice'*) echo 'Service stopped' ;;
  *'pm path'*) echo 'package:/data/app/base.apk' ;;
  *'appops get'*) echo 'MOCK_LOCATION: allow' ;;
  *'am force-stop'*|*monkey*) ;;
  *'dumpsys activity activities'*)
    echo 'topResumedActivity=ActivityRecord{1 u0 com.zorzi.onfootrn/.MainActivity t1}'
    if [ -e "$DIR/tapsInFront" ]; then rm "$DIR/tapsInFront"; owner-taps; fi ;;
  *'dumpsys window'*) cat "${FIXTURES}/insets-keyboard-closed.txt" ;;
  *'getevent -pl'*) cat "${FIXTURES}/getevent-pl.txt" ;;
  *'wm size'*)
    echo 'Physical size: 1080x2400'
    if [ -e "$DIR/leaveAtSize" ]; then rm "$DIR/leaveAtSize"; echo owner > "$DIR/side"; publish owner; fi ;;
  *'dumpsys activity services com.zorzi.onfootrn'*) cat "$DIR/services" ;;
  *'getprop ro.product.cpu.abilist'*) echo arm64-v8a ;;
  'shell '*/sdcard*|'shell input '*|'shell sendevent '*)
    sh -c "$(printf '%s' "$2" | sed "s#/sdcard#$DIR/sdcard#g")"
    ended=$?
    if [ -e "$DIR/drops" ]; then rm "$DIR/drops"; echo 'error: no devices/emulators found' >&2; exit 1; fi
    exit $ended ;;`
