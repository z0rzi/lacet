# A sport is a set of settings, never a branch in the code

An activity has a sport (walk, hike, run, trail run, ride). The obvious way to build it is to ask
"is this a ride?" wherever sports differ. We decided against it (2026-12-02): a sport is one entry
in one list, carrying its name, its icon and a few values (a starting factor, pace or speed by
default), and every screen and rule reads those values. No code compares a sport to a literal, and
no feature is refused to a sport: a hiker may want splits. A sport sets defaults; the user's choices
and the data decide the rest. It keeps sports made by the user possible later, as rows of the same
shape, and it lets a sport the app has never heard of still get an estimate.

**First consequence: one cap for the jump rule, whatever the sport.** The fix gate rejected fixes
faster than a walker could go (36 km/h), which loses a bike's descent. A cap per sport would make
the sport chosen at the start irreversible, since rejected fixes are never stored: pick "hike", get
on a bike, and the points are gone. One loose cap of 100 km/h for everyone still catches the
incident the rule was written for (675 m in 5 s) and leaves nothing that a corrected sport cannot
repair.

**Considered and rejected:** a cap per sport (above). A loose cap at capture and a sport-specific
pass on save that removes more points: the line and the distance watched live would change at save,
for a case no recording has shown. A hand-written estimator per sport: the learned estimate (T-144)
is one mechanism for all of them.
