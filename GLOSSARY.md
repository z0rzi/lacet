# Lacet

A companion for outings on a path, on foot or by bike: trails imported from GPX, shown on a map that works without a network, and
activities recorded against them. One context; terms below are the ones the code and the specs
have settled on.

## Language

### Map

**Provider**:
The map SDK the app is built on, behind the map port. Exactly one per build, swappable without
touching code outside its directory.
_Avoid_: engine, backend, Mapbox (as a generic term)

**Layer**:
A visual style of the map the user can switch between — Outdoors, Satellite. Declared by the
provider; the app only knows a layer by its descriptor.
_Avoid_: style (in user-facing text), basemap, theme

**Overview**:
Every saved trail and activity drawn on the map at once, each with a pin at its start. The user
chooses whether it holds trails, activities, both or neither; what is selected or being recorded is
drawn whatever that choice. Chosen in the Layers menu, but not a layer.
_Avoid_: layer (a map style), overlay, heatmap

**Completed**:
Said of a trail with at least one saved activity linked to it, however much of the trail that
activity covered.
_Avoid_: done, finished, hiked

**Family**:
A trail and every saved activity linked to it. Selecting any one of them shows them all.
_Avoid_: group, siblings (as the whole), linked set

**Pin**:
The mark at the start of a trail or activity in the overview: a teardrop whose tip is on the start
point, with a plate beside it that gives the distance. With trails shown, a family has one pin, its
trail's.
_Avoid_: marker, flag, annotation

**Cluster**:
Pins too close to tell apart at the current zoom, merged into one disc with their count.
_Avoid_: group, bubble, stack

**Capability**:
A map feature a provider may lack and the app renders without — today only 3D terrain. Offline is
not one: every provider must support it, so the app never asks.
_Avoid_: feature flag, support flag, option

**Follow**:
The camera is locked on the user's position — position alone, or position and heading. Any manual
pan, zoom or tilt ends it.
_Avoid_: tracking, locked camera, recenter mode

**Free camera**:
The camera is not following: its framing is the one the user set by hand.
_Avoid_: manual camera, unlocked, follow off (in user-facing text)

**Last camera**:
The camera's framing — centre, zoom, pitch, heading — as it last came to rest, following or free. A launch starts the map on it.
_Avoid_: saved position, last view, camera state

**Offline map**:
Everything downloaded for one trail so its map can be shown without a network: one pack per layer
the user chose. Removed as a whole.
_Avoid_: offline region, download (as a noun)

**Pack**:
The provider's unit of offline download — the tiles for one trail on one layer. Named
`offline:<trailId>:<layerId>`; the provider owns the bytes and is the only source of what exists.
_Avoid_: region, cache, tile set

**Card**:
The floating panel at the bottom of the map, with a margin from the screen edges. The *detail card*
when a trail, activity or recording is shown: collapsed it holds its head, and it is pulled up for
the sections and the nav row. The *nav card* when nothing is shown and the user is idle: it holds
the nav row only and does not move.
_Avoid_: sheet, bottom sheet, panel, drawer, graph card

**Section**:
One block of a detail card's content — the elevation graph, the stats, the splits. The user orders
and hides them on the card itself, per sport and per card; a section whose subject can never have its
data is left out, one that is only empty for now stays in place.
_Avoid_: module, widget, panel, block

**Head**:
The one section the collapsed detail card shows, starred by the user per sport and per card. It is
always the first thing on the card; collapsed it may show a cropped form of itself, and opening the
card grows it to its full form in place.
_Avoid_: header, preview, summary

**Pill**:
The status strip at the top of the map naming what is shown, with its figures and its close
button.
_Avoid_: banner, header chip, title bar

**Figure**:
A value with its unit, such as the time, the distance or the kcal, shown in a cell of the pill or as
a tile of a card's stats. The user picks, per sport, which figures each of the two shows.
_Avoid_: stat, metric, KPI, cell, tile (for the value itself)

**Nav row**:
The three entries to the rest of the app — Trails, Activities, Settings.
_Avoid_: tab bar, bottom nav, toolbar

### Recording

**Fix**:
A position the location service hands over, with its accuracy. Not yet part of the track: it may
be rejected.
_Avoid_: location, sample, coordinate

**Point**:
A fix kept into a recording's track.
_Avoid_: fix (once kept), sample, coordinate

**Segment**:
A continuous run of points, opened by start, resume, or a relaunch after the app was killed that
finds a real gap (more than 30 s since the session was last known recording); a relaunch with
nothing missing goes on in the current one. Nothing is measured across two segments.
_Avoid_: leg, section, part

**Anchor**:
The point a new fix is judged against: the last point of the current segment. A segment's first fix
has none.
_Avoid_: previous point, last fix, reference

**Candidate**:
A rejected fix good enough to testify against the anchor: if the next good fix agrees with it rather
than with the anchor, the anchor was the error and the track moves on.
_Avoid_: pending fix, suspect

**Jump**:
A fix farther from the previous point of its segment than anyone could plausibly have gone in the
time elapsed.
_Avoid_: spike, glitch, teleport

**Sport**:
What kind of outing an activity is: walk, hike, run, trail run or ride. Chosen when a recording
starts and changeable until the activity is saved. A sport sets defaults and figures; it never
decides which features exist.
_Avoid_: type, kind, mode, profile, discipline

**Feature**:
One topic the app can record or show about an outing — elevation, splits, kcal, the weather —
through any number of fields, sections and figures. Built into the app, never loaded at runtime and
never refused to a sport; the user turns a feature on or off for the whole app.
_Avoid_: plugin, module, widget, extension

**Field**:
A value the save form asks for and the activity keeps — effort, description, rating, weather,
people, tags. It is asked whenever its feature is on, for every sport; a value already given is
kept when the feature is turned off.
_Avoid_: attribute, property, column

**Companion**:
Someone who was on an outing with the walker, chosen when the recording starts, while it runs or on
the save form. A group that always goes together, such as a club, may be one companion.
_Avoid_: person, friend, participant, member

**Company**:
The companions on one outing. It may be empty.
_Avoid_: group, party, team

**Tag**:
A word of the walker's own given to an activity on the save form, such as "sunrise" or "with the
dog": what kind of outing it was, as opposed to a companion, who is someone. The plate beside a
pin, which gives the distance, is not one, nor is the "Check copy" tag at the top of the screen during
a device check.
_Avoid_: label, category, keyword

**Intended sport**:
The sport a trail is meant for, asked when the trail is added. It is the sport a recording started
on that trail begins with.
_Avoid_: trail type, category

### Elevation

**Climb**:
A stretch of trail rising at least 20 m at an average of at least 4 %, made of steep stretches (4 %
or more) joined across short flats or dips: under 300 m, never more than 10 m below its top so far.
It runs from the foot of its first steep stretch to the top of its last; a long gentle rise is not
one and never extends one.
_Avoid_: ascent, uphill (a slope band), hill

**Moving time**:
The estimated time in motion over a stretch of trail, breaks excluded.
_Avoid_: walking time, ETA, duration, time left

**Slope band**:
One of five ranges of grade a stretch of about 150 m falls in: steep down, gentle down, flat, gentle
up, steep up.
_Avoid_: grade class, slope category

**Personal curve**:
How much slower or faster than the standard hiking formula the walker goes in each slope band, in
one sport, from their better recent outings of that sport.
_Avoid_: personal factor, pace (minutes per km), speed profile, fitness

**Form**:
How the outing in progress compares with the walker's personal curve so far.
_Avoid_: shape, condition, today's pace

**Companion curve**:
How much slower or faster than the standard hiking formula a companion goes in each slope band, in one
sport, from the better recent outings of that sport they were on. Until the companion has set the pace
of an outing, it is only a floor: they were at least that fast.
_Avoid_: companion factor, companion pace, companion speed

**Rough time**:
A moving time shown as a guess, with a `~`, because what it rests on is not yet learned.
_Avoid_: approximate time, estimate (every moving time is one)

### Launch

**Launch animation**:
The lace being tied on the splash as the app opens: a dot walks a dotted trail with the lace behind it,
the loops are pulled up, held, let go, and settle into the logo. It is 4c on the owner's pages.
_Avoid_: intro, splash animation, loading animation

**Loading lace**:
The lace on a full-page loading screen: tied as in the launch animation but uncut, so slower (3b on the
owner's pages), then strolling until the page is loaded.
_Avoid_: spinner, loader, loading animation

**Release**:
The moment in the launch animation when the held loops are let go. The map fades in from it, or from
when the app is ready if that is later.
_Avoid_: end of the animation, drop

**Stroll**:
The lace's waiting motion: small slow steps on the spot, left and right, without end, once it is tied
and the app or a page is not ready.
_Avoid_: walking animation, idle, spinner

### Work

**Ticket**:
Something internal that waits to be dealt with (a bug, a wish, an idea, a question), one file in
the Worklist. It is deleted when its work closes; one ruled out stays, `rejected`.
_Avoid_: issue (reserved for outside reports), task, item, finding (once filed)

**Area**:
The product surface a Ticket belongs to — map, recording, trails, activities, elevation, offline,
settings, app shell, tooling. Exactly one per Ticket.
_Avoid_: project, module, component, domain

**Idea**:
A Ticket where whether to do it is undecided (`category: idea`). Parked, it waits on the owner's
decision to do it: promoted into work, rejected, or left to sit.
_Avoid_: feature request, backlog item, todo, wish

**Task**:
One slice of a Work folder's spec, built by one worker and deleted at the work's Close-out. It
belongs to its Work folder, never to the Tracker, and is addressed `<slug>/NN`.
_Avoid_: ticket (for a slice of work), work item, sub-issue, step

**Device check**:
A run of the app on the owner's phone, driven by an agent, that confirms a claim with what the
phone shows.
_Avoid_: device test, manual test, QA

**Reservation**:
One agent's exclusive use of the owner's phone, taken on purpose before it runs anything there and
given back when it is done.
_Avoid_: claim (what a device check confirms), lock, lease

**Check copy**:
The copy of the owner's data the app works on for the length of a Reservation. Agents change anything
on it, and it is thrown away at the end; the owner's own data is never touched.
_Avoid_: backup (nothing is put back from it), sandbox, test data, snapshot (a file a check reads)

**Check hook**:
A command a device check sends the app to set up, tear down or read its state without the screen.
Only a build made for device checks has hooks, and only the phone's debug connection can call
them.
_Avoid_: debug bridge (that is adb), backdoor, test API, intent (the transport, not the concept)
