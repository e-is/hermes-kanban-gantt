## 1.14.0 — the views stop hiding cards, and an archive without a handoff explains itself

Two reports with the same shape: a control that means one thing in one view was quietly doing
something else in another.

### The list and the graph were showing a subset (#29)

The period control is the timeline's window — a zoom. But `handleScroll` and `evaluateZoom` also
*infer* a period whenever the visible slice of the timeline matches a shortcut, and that value was
applied as a **filter** in the list and the graph, where no axis exists. Panning the timeline was
therefore enough to hide cards from the other views: the oldest went first, which is why the parents
of blocked cards vanished while the blocked cards stayed. The timeline kept showing everything,
Refresh refetched the same window and changed nothing, and only moving the timeline until no
shortcut matched brought the cards back — the "switch between views several times" in the report.

`periodNarrowsView(viewMode, period, explicitChoice)` now states the rule: a period narrows another
view only when the reader **chose** it. `periodChoice` is set by a click on the control and by
nothing else; a period restored from storage stays the timeline's zoom. Outside the timeline the
control shows a chip as pressed only when that choice exists, so what the reader sees is what
filters. A first click on the chip now chooses it — it used to release a period the control was not
even showing, because the inferred value happened to equal the span.

### Archiving a card the core gates (#27)

Hermes core refuses `archive_task` without a handoff — a completed event with a summary, a stored
result, or a named pin — and the drawer sent the call anyway: a toast saying "state/parent gating"
for a refusal the reader could have resolved. The drawer now asks first, and only when it knows the
call would be refused: `archiveNeedsHandoff` reads the card, `ArchivePinDialog` takes the reason
(an empty one is refused locally), and the pin travels to the core. The plugin passes `pin=` only to
a core whose signature accepts it (`inspect.signature`), so an older core still archives; a refusal
that is not the gate keeps its generic message, and the gate's own refusal now says what to do.
Bulk archive sends a pin only for the cards that can prove a handoff, and counts the others.

Also: the macOS archive-path check compares two resolved paths — `/var` is a link to `/private/var`
— so a move integration test no longer fails on a machine where both paths are the same file.

Tests: 83 core, 81 graph/rest/ws, 56 whiteboard/i18n, 68 backend, UI render 125 checks and hook
order clean.

# Changelog

## 1.13.2 — the catalogue's frames are light again

The screenshots shipped with the catalog entry were captured in a dark shell. `scripts/shots.py` wrote
`hermes-desktop-mode-v1` into `localStorage` and trusted it, but the shell boots from the per-profile
map in `~/.hermes/ui-preferences.json`, where the active profile said `"system"` — so the run recorded
the OS's dark theme and every frame came out dark while the key said "light". The capture now verifies
what the page PAINTS (class and body colour), falls back to the boot store, and stops instead of
shipping a dark frame; it puts back what it found when it is done.

Also for the catalog entry:

- the official Whiteboard and Operations plugins are hidden during a capture, so the sidebar
  advertises only kanban-gantt;
- a whiteboard frame joins the set (`docs/screenshot-en-09-whiteboard.png`), fitted and then zoomed in
  twice — at fit the plan reads as a pale map in a catalogue thumbnail;
- the whiteboard chip is clicked by its group rather than by its text: "Whiteboard" is also the name of
  a sidebar app, and a text search opened that app instead of the view.

## 1.13.1 — the band switcher reports itself

`useBandSwitcherPresent` decided whether the desktop's page header band was painting our board
switcher by watching `document.body` with a `MutationObserver`. That is a read of the host's DOM from
outside the plugin's own surface, and the catalog's `desktop surface` check fails a plugin that does it
(`✗ desktop surface — app DOM reach`), which would have blocked the entry at admission.

The fact was never a DOM fact that needed observing: the band copy is our own component, and it runs in
the same module instance whichever root paints it. It now sets `$bandSwitcherPresent` when it mounts and
clears it when it unmounts; the inline copy — the fallback that reads the flag — never sets it, or the
page would believe the band exists because it drew its own. Same behaviour, no host reach.

`hermes plugins validate` on a worktree at this commit: `desktop surface — stays inside the plugin SDK
surface`. The one remaining `security scan` finding in a local checkout comes from an untracked
`.agents/skills/` file that is not in the release, and is absent at the pinned commit.

No behaviour change for a reader.

## 1.13.0 — the toolbar finds its rows, and the camera is one bar

Four things the page had been getting wrong for a while: the top bar could not keep its actions on the
first line, the time window belonged to one view out of four, the zoom lived in three different
shapes, and the graph's card count was a footnote hidden under the new camera bar.

**The top bar is two columns.** It used to be one wrapping flex row, and the left group — scopes,
lineage, funnel, window, search, view switcher — took the whole line, so `New task` and the `...` menu
fell to a second line with 760 px still free. The row is now `items-start` with a `flex-1` left column
that may wrap and a `shrink-0` right column that does not: the writing actions stay at the page's
right edge, on the first line, whatever the width. The view switcher closes the left group, because it
is a reading control like the filters beside it, not an action.

**The time window is the page's, not the timeline's.** `6h · 12h · 24h · 3j · 7j` is visible in all
four modes — it is the window you are looking at, not a property of an axis. In the timeline it still
zooms. Everywhere else it FILTERS: a card is in the window when its bar overlaps `[now - span, now]`,
and with lineage on, whatever leads to those cards comes along. The chips are a segmented control on
the scope chips' track, one line, labels compacted to `6h`/`3j`/`3T` — no space before the unit. The
search field grew the `x` it was missing, shown only when there is something to clear.

**One zoom bar, on every canvas.** The zoom existed as a slider in the header, another in the graph,
and the whiteboard's floating bar — the only one that could say "fit". There is now one bar, the
whiteboard's, on the canvas it scales: `−`, the percentage, `+`, fit; and in the whiteboard, the tidy
wand at its head. The two header sliders are gone: a slider and the same percentage on the canvas were
two controls for one number. Fit is the one thing a slider cannot express — the timeline picks the
scale where the whole domain fills the pane and starts at its left edge, the graph computes it from the
layout and centres it. The bar's Fit turns accent blue while the view sits at that scale; in the graph
that state IS auto-fit, so it arms on Fit and disarms the moment the reader takes the camera. The
values are the whiteboard's own (12 px container radius, 8 px buttons, 28 px squares) and are written
as CSS, not utility classes: the host's Tailwind build does not compile all of them, and a dropped
`rounded-xl` left the box square.

**The graph's card count says N/N of the scope.** The footer carried a `shown/total` span as a 9.5 px
quaternary footnote at the end of the row — hidden under the camera bar that now shares the corner. It
is a chip in secondary ink with a tooltip ("16 / 16 cards", 17 bundles), and its total is `nodes +
scopeHidden`: cards drawn over the cards the view could draw, the same number the scope chips add up
to. Before, the graph could say `5/5` while the header said 16.

The Fit button that used to close the graph's counts row is gone — a camera control sitting among the
numbers, duplicating the bar's.

## 1.12.0 — the drawer catches up, and the whiteboard can be extended

Two features the drawer was missing against the official board, two fixes reported by SebastienM4j,
and the milestone action the whiteboard needed to be usable end to end.

**A task's model, from the drawer.** The official drawer pins a model per task, and repointing a
rate-limited worker is exactly that. The drawer now uses the SDK's own `ModelCatalogMenu` — the one
the chat composer renders — so search, provider grouping and the thinking/effort submenu behave
identically. In the modal it sits in the information column under the workspace; the docked panel has
no such column, so it gets a compact header trigger that names the model only when one is pinned.
Writes go through the domain (`set_model_override`, `set_reasoning_effort`) and apply on the NEXT
dispatch, so a running card can be repointed before it is reclaimed. Clearing the effort leaves the
model pinned; clearing the model takes its provider with it.

**Diagnostics on a blocked card.** The drawer showed a block reason and a list of runs and left the
reader to connect them. It now draws the official board's Diagnostics panel — the same rule engine
(`kanban_diagnostics.compute_task_diagnostics`), computed on demand, nothing stored or cached, so a
panel clears the moment the failure mode does. Each signal has its severity, its count, the error
verbatim and selectable, and its recovery actions: copy the CLI hint, reclaim, unblock. The whole
block fails open: a diagnostics bug never costs the reader their drawer.

**`+ New milestone`** (was 1.11.1, unreleased): a milestone is a card on the `jalon` lane and nothing
offered that lane, so the whiteboard could be read but not extended. The button opens the ordinary
creation form with **Assign: `jalon`**, and the stop lands last (milestones are ordered by creation
time). The lane is also offered with the profiles, so any card becomes a gate by being assigned to it.
`docs/whiteboard.md` is the new usage guide, linked from the README.

**Fixed: 1.11.0 could not load on Desktop/Gateway 0.22.5 (#21).** The milestone badge named-imported
`KANBAN_CARD_AREAS`, a name that host does not export — and a missing named export fails the whole
module at link time, so the plugin disappeared from Capabilities. The area is read off the SDK object
now, and the badge registers only where it exists: on an older desktop the badge is what disappears,
never the page. `tests/ui/sdk-imports.test.mjs` guards the artifact against the pattern coming back.

**Fixed: no board selection in a split tile (#20).** The switcher is projected into the workspace page
header, which only the main pane paints. The band copy now carries a marker and the page draws the same
switcher inline whenever the band is not showing it — one component, two placements.

## 1.11.0 — the whiteboard mode

The whiteboard could read a plan but not extend one: a milestone is a card on the `jalon` lane, and
nothing offered that lane. Now:

- **`+ New milestone`** in the canvas bar opens the ordinary creation form with **Assign: `jalon`**;
  the new stop lands at the end of the road (milestones are ordered by creation time).
- The lane is also **offered with the profiles** in the drawer and the creation form, so any existing
  card becomes the gate of the next phase by being assigned to it.

`docs/whiteboard.md` — a usage guide, linked from the README: the model, how to add a milestone, how to
put work in a phase, every gesture and shortcut, what « Run the plan » does, and the limits.

## 1.11.0 — the whiteboard mode

A fourth view: the board as a spatial plan, in Adolanium/hermes-whiteboard's own look (MIT) — its
stylesheet, stamps, taped notes, road, hub and `layoutSpec` geometry ported as-is, none of its
storage or its own agent runtime.

**Every note is a card.** The mode reads the same `/gantt` snapshot as the timeline, opens the same
drawer on click, and writes nothing back except where the reader dragged a note, a stop or a frame
(board- and layout-scoped: a frame moved on the map leaves the route alone). No new table, no new
backend route.

**A milestone is a lane, not a tag.** `assignee = jalon` — a non-profile lane the dispatcher never
spawns, which the kanban core treats as control-plane work. The card stays a real parent: its
children wait for it, `recompute_ready` promotes them when it passes, and the worker context of a
downstream card already carries its result. The stop (or frame) that holds a phase, the gold road up
to the last passed milestone and the `◆ Jalon` badge on the official board are projections of that
one field.

**The plan runs on the kanban.** A milestone is the gate INTO its phase — its children wait for it,
that is what a kanban parent means — so « Run the plan » hands the open phase's queued cards to a
profile (they become ready, the dispatcher does the work) and, once that phase is done, offers to
pass the next milestone. Passing is always a human's click, and it sends a summary: the domain
refuses an empty completion. A card still waiting for a prerequisite is never handed over — the
status route's `ready` is the drawer's manual override and forces the status (measured: a gated
card went ready and the dispatcher claimed it within seconds).

**Whiteboard's other verbs, on real cards.** A finished card's result sits beside it as whiteboard's
delivered card; a passed milestone gets its postmarked brief. Dragging a card's port onto another
makes the second wait for the first (a real `task_links` row, drawn as whiteboard's arrow; click it to
unlink). A double-click adds a card under the phase's milestone, through the page's own dialog.
Agent cursors on running cards; tidy, undo/redo, marquee and multi-drag; copy as Markdown or CSV.

**Fixed: an empty completion is a 409, not a 500.** `EmptyCompletionError` escaped the status route
— the drawer's Done on a card with no result hit it as much as the whiteboard did.

**The specs come first.** Ported from whiteboard's 30 unit tests (the model changed, the
invariants did not) and extended with the specs it never had: role of a parent, phase of a card,
badge projection, board model. `tests/whiteboard-core.test.mjs` runs against the same source the
view imports.


## 1.10.0 — the card tells the truth about itself

Four defects in the graph card, all of them visible on a live board, and three steps toward the
bundled card's own language.

**`NaNy` in the footer.** The card printed the age of a running run, and it called `relativeAge`
with one argument where the function takes the clock as its second: every comparison against `NaN`
is false, so the year branch ran and the footer said `NaNy` beside the agent's initial. The call now
passes the clock and the locale's units, and the function itself answers `''` for a non-finite
timestamp or clock — a forgotten argument cannot print a number again.

**The summary was missing.** It was drawn in tall cards only, so the second line the bundled card has
simply vanished for anyone reading compact cards. It is drawn always now, two lines, and it is the
flexible part of the card: the title and the footer are `shrink-0`, so a short column squeezes the
summary and never the footer — which is what had gone missing in the status arrangement, where a
fixed 52px card clipped it.

**The title was too heavy.** It now takes the bundled card's type: 13px at weight 500 in the
foreground, with the summary a size below in tertiary. At weight 600 next to that summary it read as
bold, which is the wrong hierarchy — the two lines are separated by size and colour, not by two
weights competing.

**One glyph per fact.** The status icon moved from the left of the title to its right, where it no
longer pushes the words off the summary's axis, and the column arrangement still drops it because the
header already carries the state. The failed-run warning left the title row entirely: it is a count —
how many runs ended in `failed`/`crashed`/`spawn_failed`/`gave_up` — so it lives in the footer as
`⚠ n`, between the attachments and the id, exactly where the bundled card keeps its own.

**And both glyphs answer a tooltip.** The status icon names the state in the reader's language, plus
the age of a run in progress (`Running · 5m`); the warning says how many runs failed and quotes the
last one (`Failed runs · 2 — Retry loop exhausted the vendor quota.`). Priority is the bundled card's
up arrow and number in amber, not `P2`.

Wording added to all 17 locale bundles. Tests, measured on this commit: 80 in the gantt core, 68 in
the graph core, 96 render checks, 23 hook-order checks.

## 1.9.0 — the graph reads like a board: columns, cards, and a fold

**Status columns.** The status arrangement now draws the column the bundled board draws: rounded,
bordered, on the board's own wash, with the status name in the header, a dot in the status tone and
the count beside it. The columns pack tightly — each starts where the previous one ended, plus its own
padding and a small gutter — instead of at a graph rank's distance. A column folds to a rail when you
click its header: it keeps its dot, its place and its count, and the columns beside it close up. The
fold persists, because it is a way of reading a board rather than a session state. In the all-boards
graph the columns live inside their board's dashed frame — the frame's width and height include them,
and a test asserts the containment rather than trusting it.

**Cards that say what the bundled card says.** The second line is the worker's last word
(`latest_summary`), in tall cards where there is room for it without eating the title. The footer
follows the bundled card's order: what the agent is doing or why it is stuck, then priority, links,
comments, attachments, the agent's initial BESIDE the agent's name, and the short id. In a column the
card takes the bundled board's 2px status edge — no wash and no status icon, because the header
already says it, and the icon only pushed the title right of the summary under it. And in a column the
card is as tall as its content: 52px for a title and a footer, 14px more when the title wraps, 30px
more when it has a summary. The two aggregates behind those fields (`latest_summary`,
`comment_count`) are one pass per board, not one query per card: the graph polls.

**Two fixes behind them.** A parent in the top-down arrangement was centred onto a child that then
moved, so the pair separated by exactly the child's later travel and the gap grew with each rank —
measured on the demo board at 34px, then 151px, then 152px down one chain. The centring now walks the
deepest rank up, so every parent is placed onto children that are already final, and a wedged parent
pulls its only leaf child under it instead. Those passes also keep a full slot of spacing now: they
accepted a card landing 0.36 slots from its neighbour, which drew two 172px cards 68px apart. Both
rules come from the bundled plugin's own source — one slot of spacing, and nothing moved after
placement.

**Also:** the title prefix is styled or shown plainly but never deleted (unchecking the tag option
used to remove the `[EPIC]` from the title), and the nine status names are translated in all 17
locale bundles.

Tests, all measured on this commit: 68 in the graph core, 64 pytest, 96 render checks and 23
hook-order checks.

## 1.8.2 — the picker can no longer open on a board it does not list

**The one edge 1.8.1 left open.** Skipping archived boards made a new mismatch possible:
an archived `default` is kept out of `GET /boards` by its tombstone, while
`get_current_board()` still answers `default` — it falls through to `DEFAULT_BOARD`
without an archived check. `current` could therefore name a board the list does not
carry, and the switcher resolved it with `boards.find(...)` → `undefined`: an empty
trigger, no board ticked, and no obvious way back. `current` now falls back to the
first board the listing actually offers.

**A test holds it.** `test_boards_list_never_names_a_board_it_does_not_list` archives
`default`, lists the boards and asserts `current` is one of them; without the fix it
fails on exactly that assertion (63 tests).

## 1.8.1 — a prefixed title no longer takes the page down, and archived boards stay gone

**Two crashes, one family.** The chip that renders a title's leading `[TAG]` read a
variable that does not exist, in two places: the list row passed `children: prefix`
(only `shown.prefix` exists) and the drawer passed `drawerTitle.prefix` (only
`shownTitle.prefix`). Both are evaluated *only* when the title actually has a prefix
and the prefix-tag preference is on — which is why the page looked healthy for months
and then fell into "failed to render" on a board whose titles are all `[olio] …`.
A `ReferenceError` during render is not local: the whole plugin page goes with it.

**It was invisible to CI, so CI now looks.** The render harness had no prefixed
fixture and the preference is off by default (`$titlePrefixTags = atom(false)`), so
neither site was ever rendered. `tests/ui/esm-render.mjs` now renders a board of
prefixed titles with the preference on and asserts the chip in the row *and* in the
drawer: 96 checks, and before the fix it reported 3 failures (both sites threw).

**Archived boards stop coming back.** `GET /boards` listed every directory holding a
`kanban.db`, tombstones included, and dropped `default` whenever its own directory was
not the one holding the database. It now lists `default` always and skips a board
marked `archived` in its `board.json` — and `/gantt?board=all` follows the same list,
so the picker and the all-boards view cannot disagree. Thanks **@HearthCore** (#13).

Thanks **@warmso** for the drawer half of the prefix fix and for a write-up that made
the review a two-minute job (#14).

## 1.8.0 — the page speaks the 16 desktop languages

**One module per language, not one monolith.** The bundle was 871 lines in a single
`src/i18n.ts`; it is now `src/locales/<lang>.ts`, one file per language, and `i18n.ts`
does nothing but import them and register the map. A language is edited without
touching another, and a new one is a file plus one line.

**The ids are the desktop's own.** `ctx.i18n.register(LOCALES)` resolves the app
language by id, so the bundles are keyed exactly as Hermes keys them — `af`, `ar`,
`de`, `es`, `fr`, `ga`, `hu`, `it`, `ja`, `ko`, `pt`, `ru`, `tr`, `uk`, `zh`,
`zh-hant` — on top of `en`, 17 bundles in all.

**A test holds them together.** `tests/i18n-parity.test.mjs` compares every bundle to
`en` and fails on a missing key, an extra key, a value of another kind, a different
function arity or an empty string: 267 leaves per bundle, no drift possible.

**English is unchanged.** Nothing moves on screen while the desktop is in `en`; the
page follows the desktop language the moment it changes.

## 1.7.3 — controls that match the bundled plugin, and a prefix that is styled rather than deleted

**The comment field is the official control.** It was a bare input with hand-written classes, which is
exactly why the theme's focus ring was missing: there was nothing to inherit from. It is the SDK
`Textarea` now, sized like the bundled drawer's (`field-sizing-content max-h-40 resize-none pr-9`), so
it is taller and grows with the text. The send action sits inside the field as an arrow rather than a
labelled button beside it, and Enter sends while Shift+Enter keeps the line — guarded against IME
composition, so a Chinese or Japanese comment cannot submit itself mid-word.

**The segmented controls ride the SDK's own track.** `SegmentedControl`, the component the bundled
drawer uses for its tabs, is a flat chip on a tinted track with the chosen option raised. Ours was a
bordered row with no background — the buttons had nothing darker to sit in. All three (view toggle,
quick scopes, feed tabs) now carry that track and that chip.

**Counts ride in the label.** The bundled drawer's tabs read `Comments · 2`: one string, no badge. We
had a pill with a background of its own, competing with the raised active segment for the eye. The
count is part of the label now, in all three locale bundles.

**Buttons take the SDK's sizes and variants**, as the bundled plugin uses them: the creation verb is
`sm` (its own "New task", `add` glyph at 0.8rem), the refresh beside it is a ghost so the creation
verb is the only filled thing on that row, the view menu is a real icon Button rather than a
hand-rolled square (so it inherits the theme's radius, hit box and focus ring), and both dialogs'
Cancel is a text-variant action with a default-sized submit.

**The title prefix is only styled, never deleted.** Unchecking *Show title prefixes as tags* removed
the `[EPIC]` from the title instead of un-styling it — an unchecked box silently deleting part of the
reader's own text — while the option's own hint had said all along that the title is always shown as
written. Three places had each decided it differently: the list row and the drawer dropped the prefix
when the option was off, and the graph card chipped it whatever the option said *and* left it in the
text, saying it twice. The rule is now a pure function in the core (`titleParts`) that all three
consume.

**Also:** the redundant total-count badge left the title row (the count already sits on the "All"
scope), and the blocked count became a control that applies the blocked scope rather than a number you
could not click.

Tests, all measured on this commit: 257 assertions across the Node suites — 62 in the graph core, 80
in the gantt core (the new one holds `titleParts` to the same edges as the splitter: both tag modes, a
prefix that is not at the start, degenerate brackets, a missing title), 92 render checks (the
composer's geometry and its inset action, the SDK track and chip on every segmented control, the dot
form of every count plus a guard against the badge returning, the creation verb's size, the prefix
rule), 23 hook-order checks — and 60 pytest tests.

## 1.7.2 — text you can copy, counts on the scopes, and the worker's log

**The detail can be selected again.** A title, a description, a summary, a comment — none of it could
be selected, because the desktop turns selection off across its own chrome. The panel now turns it
back on for itself, deliberately for itself alone: dragging rows, cards and the resize handle depends
on *not* selecting text along the way, and those keep their own `select-none`.

**The quick scope says how much each reading holds.** Every scope — Running, Blocked, Open, All —
carries the number of tasks it would show, in the same badge the detail's feed tabs already use, so a
reader sees which reading is worth opening before spending a click on it. The numbers are counted
over what the *other* filters already allow: a badge that ignored the funnel would promise work the
view is holding back, and would be distrusted on the first click.

**The worker's log has its tab, and it is the same log the bundled plugin reads.** The feed gains
*Worker log* beside Comments, Activity and Runs — the fourth tab the official kanban drawer has. It
is served by `GET /tasks/{id}/log`, built on the same public helpers the core exposes
(`read_worker_log`, `worker_log_path`) and answering in the same shape, so the two plugins say the
same thing about the same file, rotated where the core rotates it and truncated only as far as the
request asks. The task detail carries nothing but whether a log exists and how big it is — the same
contract as the attachment count — so drawing four tabs never pulls a run's megabytes; the bytes
arrive when the tab is opened. No tab when there is no log, and no badge on it: a log is there or it
is not.

**Also:** `dashboard/manifest.json` now moves together with `plugin.yaml`, having been left at 1.0.0
while the plugin travelled to 1.7.1. Nothing in the plugin read it, but a manifest naming a version
that never existed is a trap for the next reader, and it is the file a catalogue entry is generated
from.

Tests, all measured on this commit: 166 assertions across the Node suites — 62 in the graph core
(the counts on a board with a lineage, with and without the funnel), 81 render checks (the four
scopes each showing its number, the selection rule on the panel and on the modal, the log tab present
for a task that has one and absent for a task that never logged), 23 hook-order checks — and 60
pytest tests, three of them on the new route: the bundled shape, the file read where the core writes
it with `tail` capping and saying so, and a 404 for an unknown task.

## 1.7.1 — scopes you can combine, and a graph that reads straight down

**The quick scope becomes four, and gains a modifier.** It was one combined thing — *Running +
lineage* — which meant a reader with blocked work had no scope for it, and a reader who wanted only
what is running got the whole closure whether they asked for it or not. It is now **Running**,
**Blocked**, **Open** and **All**, each a single status filter, and **+ lineage** sits right after
them as a switch of its own: it widens whichever scope is chosen to everything that leads to the
selection and everything that follows it. The switch disappears on *All*, where the closure of
everything is everything — an off switch that cannot change anything is a lie you only discover by
clicking it. A preference stored before the split is read as *Running* with the modifier on, so an
existing reader keeps the view they chose.

**The lineage widens in all three views, not just in the graph.** The three views were reading the
closure off the set the other filters had already cut down — where the parent the modifier should
reach is gone, and every edge pointing at it has been dropped as dangling. So the closure was empty
and the switch did nothing in the list and the timeline; the graph only *looked* like it worked
because it lights a click's lineage, so its ancestry happened to be on screen. The selection is now
computed once, over the whole board: a scope narrows what the funnel allows, and the lineage
deliberately does not, since the tasks it brings back are exactly the ones the funnel just removed.

**A parent sits over its children.** In the top-down drawing, a parent could land a whole card to
one side of the children it leads to — the sweeps that aim at their mean aim in fractional slots,
and the row's own no-overlap rule then pushed them back into line. A pass after them moves a parent
onto the mean of its children, but only when the spot lies strictly between its two neighbours, so
it can remove a sideways link and can never overlap two cards or cross a row.

**Selecting a card in the graph no longer fails.** The `lineage` prop the plugin hands to the graph
took the name of the core's `lineage` function, which the same component calls to light a
selection — so inside it the name referred to a boolean, and the first click that asked for a
lineage raised *"lineage is not a function"*. The bundle compiled anyway: esbuild does not
typecheck, and nothing exercised a selection. The import is aliased now, and rendering the graph
*with* a selection is asserted, which is the path that failed.

Tests, all measured on this commit: 153 assertions in the Node suites (61 of them in the graph
core, including the new ones for the four scopes, the closure with and without the modifier, and the
refusals of the centring pass), 69 render checks — fifteen of them in the list, the timeline *and*
the graph — 23 hook-order checks, and 57 pytest tests.

## 1.7.0 — a third view: the shape of the work, and links you can draw

**The plugin gains a third view.** List answers *what*, Timeline answers *when*, and **Graph**
answers *what hangs off what*: a card per task, an arrow per parent → child link, laid out by
longest path so a task always sits below its parents. The toggle that traded List and Timeline
now carries three values, with the same persistence — per board, so a board you read as a graph
does not drag the next one with it.

**The drawing is a function, not a drawing routine.** Ranks, the transitive reduction, the
lineage walk and the four arrangements live in `src/core/graph-core.ts`, which knows nothing
about the DOM and is unit-tested in Node like the Gantt core: a diamond's three links draw two
arrows and *count* the implied one in the footer rather than hiding it, a chain ranks without
recursion, and a hand-edited board that closes a loop is drawn at the deepest rank it can reach
instead of hanging the page — every traversal carries a visited set and a depth cap, and the
tests fail on a hang rather than waiting for one. Perf is a budget, not a claim: 500 nodes lay
out in a few milliseconds, 2000 in under 400, measured with `performance.now()` in the tests.

**Four arrangements**, taken from the vocabulary of `kanban-graph` so the two read alike:
`Flow, top down` (the default, a dependency tree), `Flow, left to right`, `Columns by status`,
and `Compact grid`. Each is remembered per board, and tasks nothing depends on — and that
depend on nothing — are packed into a trailing row instead of stretching the layout into a
ribbon, which is what lets the fit keep the cards large.

**The camera is the timeline's.** Ctrl/⌘ + wheel zooms at the cursor, a plain wheel scrolls,
Shift+wheel pans, a drag on the empty canvas pans at any zoom (the old rule only worked at fit
zoom, where empty space happens to sit under the pointer), and `0` / `+` / `−` do what they do
in `kanban-graph`. **Fit** is a mode, not a button press: while it is on the view reframes
itself as the pane resizes — opening the detail pane no longer leaves half the graph outside
the frame — and any gesture of your own hands the camera back to you. A click on the empty
canvas clears the selection, which was previously only possible by closing the drawer.

**Links are editable where they are drawn.** Every card carries a **slot** — a dot hanging
under its border, halfway to the card below, tied to its card by a short stem — and dragging
from it draws an arrow that *adds* a parent; it never moves one, never detaches one, and asks
nothing. Releasing over a legal card snaps the head to that card's border, so the gesture says
what it is about to do before it does it. An arrow you point at thickens, a right click offers
to delete it, and each end carries a grab dot that moves that end to another card. What may be
linked is what the domain allows, from the same gate the drag-and-drop already used: no cycles,
no finished parents.

**Scopes are shared by the three views.** `Running + lineage` (what is live, and everything it
blocks or waits for), `Open`, and `All` sit in the toolbar; the scope a reader picks filters
the graph *and* the timeline *and* the list, because all three now narrow through the same pure
function. The funnel menu shows the checks and says when a status is out of the picture because
of the scope, and the legend strikes through what the scope rules out, instead of describing a
view nobody is looking at.

**A card keeps the density of a row**: status icon in its tone, the run's arc while it runs, a
failed-run warning, the title (wrapped onto two lines rather than cut), priority, and the whole
lineage lit when you select one — clicking a node opens the same detail drawer the other views
open, and a click on the canvas closes it.

**The detail reads in three tabs.** Comments, Activity and Runs are now siblings under a
segmented strip, with the count as a badge beside the label, and an empty feed is not offered
as a tab at all. The drawer and the modal also end with the task's own shell command — `hermes
kanban --board <slug> show <id>` — monospace, selectable, with a copy button that says so.

**Shipped but not shown: board tabs.** A tab per open board is implemented and deliberately
hidden behind `SHOW_BOARD_TABS = false`: a tab is a full page instance of its own — own mode,
own zoom, own arrangement — and with the "all boards" pseudo-board, the drawer and the header
switcher in the same room, they still disagree in ways a reader would call bugs. The code
stays, the strip comes back with one word.

Every new string is translated in English, French and Chinese in the same edit, and the
catalogue screenshot of the graph is part of the release: the vertical flow, scope `All`, on
the demo board.

## 1.6.3 — a mislabelled file can no longer run, and "ready" stops answering 500

**A security fix.** The previewer chose its renderer from the file name, but handed the Blob the
type the board *declared* — so a file named `x.pdf` stored as `text/html` reached the PDF frame,
which is not sandboxed, as script-capable HTML on the desktop origin. A model can plant one: the
core's `kanban_attach` takes a content type from its caller, and `kanban_attach_url` copies the
remote server's `Content-Type`. The Blob's MIME is now derived from the kind the previewer picked,
so the unsandboxed frame can only ever receive `application/pdf`; `text/html` is produced only for
the kind that is rendered inside a sandboxed frame, and a file that matches no kind falls back to a
type no renderer acts on.

**Moving a task to "ready" from `todo` or `triage` answered 500.** The route imported
`_set_status_direct` from `hermes_cli.kanban_db`, where it has never existed — it lives in the
bundled kanban plugin — so the import raised and the request failed. It now goes through the public
`kanban_db.promote_task`, which is also what applies the parent gating, with the plugin's own direct
write as the fallback for origins `promote_task` does not accept.

## 1.6.2 — the web dashboard stops offering a tab it cannot load

Installing the plugin and opening the web dashboard gave a broken tab: "Could not load this plugin's
script". A `dashboard/manifest.json` always implies a page — the registry fills in `entry:
dist/index.js` and a tab at `/<name>` when the manifest is silent — and this plugin shipped no page
bundle, so the SPA asked for a script that did not exist.

The page now exists: `dashboard/dist/index.js`, a plain IIFE with no build step (the shape the
bundled kanban plugin uses), which loads cleanly and says where the timeline actually lives — the
desktop page — and which data routes this dashboard does serve. Its strings are translated
(en/fr/zh), and the language follows the dashboard's own active locale through the SDK's `useI18n`
rather than guessing from the browser.

The plugin's `description` says the same thing in one line, so nobody has to open a broken tab to
find out.

## 1.6.1 — attachments on the rows, a filter to find them, and a detail that reads

**A task with files says so on the board.** A paperclip sits beside the assignee on the timeline,
and in a dedicated narrow column at the end of the table in list view, on the tasks that have
attachments and nowhere else. Opening it lists the files with the two things one does with a file —
look at it, or save it. The board's payload carries a count per task, never the filenames: the list
is fetched when the paperclip is opened, so listing a board costs the same whether its tasks hold
three attachments or three thousand.

**The preview reads the file's type.** Markdown through the app's own renderer, plain text as text,
images and PDFs rendered, HTML in a sandboxed frame — an attachment is user-supplied text and must
not run scripts. Anything else stays download-only rather than pretending. The bytes never ride with
the board payload: they come from the plugin's own content route, which runs on the gateway that
owns the board, which is why a remote gateway needs no proxy.

**A filter finds the tasks that have files** — "only tasks with attachments", off by default, in the
funnel menu beside the status and assignee filters, and composed with them.

**The keyboard walks the rows.** With the detail docked, ↑/↓ move the selection one row down or up
in the displayed order and open that task, keeping the focus on the row so the next press continues
from there. Inside the preview, ←/→ walk a task's files, wrapping, and a task with a single file
shows no navigation at all.

**Clicking a file name acts.** A name whose type can be previewed opens the preview; a name that
cannot is a download, with a tooltip that says so instead of promising a preview that cannot happen.

**The detail reads like a document.** In the modal, the right-hand column carries the facts —
status, assignee, **priority**, workspace, dates, the attachments as a real section with their eye
and their download, and the parent and child links. The body is left for reading: description,
result, latest summary, comments. Priority was absent from both views before, and is drawn the way
the official plugin draws it: an upward arrow and the number in amber.

**An empty relation section is not drawn**: "no children" on a leaf task, "no parents" on a root
one, were blocks that had nothing to say.

## 1.6.0 — attachments on the board, a timeline you can steer, three languages

**Attachments reach the board itself.** A task with files carries a paperclip next to its
name, on the timeline and in list view alike. Opening it lists the files with the two things
one does with a file — look at it, or save it — and the eye appears only for the types the
webview can actually render, so the control never promises what it cannot do. The file names
are fetched when the paperclip is opened: the board's payload carries a count only (one
`GROUP BY` per board), so listing a board costs the same whether its tasks hold three
attachments or three thousand.

**The preview reads the file's type.** Markdown keeps the app's own renderer, plain text is
shown as text, and images, PDFs and HTML render in the dialog — HTML in a sandboxed frame,
because an attachment is user-supplied text and must not run scripts. Anything else stays
download-only rather than pretending. The bytes never ride with the board payload: they come
from the plugin's own content route, which runs on the gateway that owns the board, which is
why a remote gateway needs no proxy. The dialog is a reading surface rather than a keyhole,
with previous/next arrows in a toolbar, a position counter, and ←/→ keys that wrap; a task
with a single file shows no navigation at all.

**The timeline is steerable.** Hour gridlines appear once the scale passes a threshold, a
"now" line marks the present moment, and the wheel zooms anchored at the cursor — with
Ctrl/⌘ only, so a bare wheel keeps scrolling the rows as it should, and Shift+wheel pans. The
scale runs from 1 to 100 %, where 100 always means "six hours across the pane", whatever the
pane's width — and it stops there, because zooming further smears the ruler without adding
anything. Five period shortcuts (6 h, 12 h, 24 h, 3 d, 7 d) put a slice of the timeline on
screen in one click, stay calibrated when the pane or the name column is resized, and clear
themselves the moment the scale or the scroll moves: they describe what is on screen, so they
stop claiming it once it is no longer true.

**Titles are shown verbatim.** A leading `[EPIC]` or `[P0]` is the author's text and is
rendered as written. An option in the "…" menu turns that prefix into a tag when it reads
better that way, and only then.

**Chinese joins English and French**, including every string the new period, prefix and
attachment features introduced.

**Tones mean one thing each.** Red is reserved for hard failures — crashed, failed,
spawn_failed — and is taken from the outcome of the run rather than the task's current status,
so a recently failed task no longer looks like a task that is merely blocked. Amber is
blocked, green is live, pink is review.

**An empty board invites the first task.** The empty state keeps its message, drops the
legend, which has nothing to describe there, and offers a "New task" button right under it.
The period selector is hidden in list view, as the zoom slider already was: both are timeline
affordances, and a disabled control in a view that cannot honour it is just noise.

## 1.5.0 — the detail as a modal, attachments at last, and two fixes measured rather than guessed

**The task detail opens as a modal.** A switch in the detail header — next to the close
button, where a window-level control belongs — presents the same body either as the panel
beside the gantt (unchanged, still dockable and resizable) or as a centred modal whose
right-hand column carries the facts worth a column: status, assignee, workspace, created,
last activity and the attachments. The body is built once and rendered into whichever
container is asked for, so the two presentations cannot drift apart. The dock control is
hidden in the modal, where there is nothing to dock.

**Attachments are visible.** Every task lists its files under the description, with a
download button on each and a preview button on the markdown ones; a preview opens its own
closable dialog and renders the markdown with the app's own renderer. The plugin REST door
speaks JSON only, so a new backend route answers with decoded text when the file is
text-like and base64 otherwise, and the client rebuilds a Blob from that. The route
resolves the stored path and refuses anything outside the board's own attachments tree with
a 404 — the same answer as a missing file — so a hand-edited row cannot turn it into a file
reader.

**The search finds a task by its id.** Ids are how tasks are referred to outside the board
— a comment, a log line, another task's summary — so `t_fb50c792`, `fb50c792`, `FB50C792`
and `fb50` all find it, while titles and labels keep matching as before.

**Markdown no longer renders oversized.** Measured rather than guessed: the bodies asked
for Tailwind Typography's `prose-sm`, and that variant is not in the desktop's precompiled
stylesheet at all — 0 occurrences, while the base `prose` variant and its heading rules are
compiled — so the base ratios applied (h1 at 2.25em) on a body pinned to 11px. Descriptions,
results, run summaries and comments now render through the SDK's `MessageTextContent`, the
component the chat and the official kanban plugin use, and the hand-written colour mapping
that existed only for the old renderer is gone with it.

**The `default` board is served.** The board-path guard modelled `default`'s back-compat
database as `boards_root().parent` — one directory too deep, `<root>/kanban/kanban.db` —
so on a stock layout it refused the very file the core resolves, and `?board=default`
answered 404 with a message about pinning that was not in play. The path now comes from the
core (`kanban_home()/"kanban.db"`) instead of being re-derived. The refusal also stopped
being reported as "backend unreachable": a board-path refusal names a cause as specific as
a missing database does. Reported by @Helios766 (#10).

Tests: 70 node tests + 11 ESM render checks + 51 pytest, plus the standalone move
integration run.

## 1.4.2 — two rendering defects, one cause each

**A fold could only ever ADD rows.** On a multi-parent board a task legitimately holds
several rows — its primary position, plus one under each later parent that reaches it —
and the renderer keyed every one of them by task id. Handed duplicate keys, React reuses
and abandons nodes, so rows a fold had removed were never unmounted: the count crept up
on each toggle and the strays read as DOM leftovers. Rows now carry the parent they hang
under and the key names the POSITION. Measured before: one click took the rendered rows
from 35 to 37. After: four collapse/expand round-trips leave every counter unchanged, and
the pure core yields 21 rows with 21 distinct keys over the demo board's real 20-task
graph (24 distinct keys with a search, where four positions share one id).

**The profile initials sat in the lower half of their circle.** Two causes, both
measured. `text-[8px]` is an arbitrary Tailwind value and the desktop's stylesheet is
PRECOMPILED, so it was never emitted and the text kept the shell's 11px on a 16.5px line
— a line box taller than a 15px circle, which cannot be centred. And centring a line box
is not centring the ink: the baseline still hung 5.69px below the circle's centre. The
size is now explicit and relative to the circle, the inline box is trimmed to the cap
height (`text-box-trim` + `text-box-edge`), and the initials own a block — without it the
trim does nothing, because a text node that is a direct child of a grid lives in an
anonymous item. Offset after: +0.37px, from -2.69px.

Also: the refactoring snapshot and the demo board's own spike artifacts are gone, and
`docs/TODO.md` keeps the open work with its finished item corrected.

Tests: 69 node tests + 11 ESM render checks + 45 pytest, plus the move integration run.

## 1.4.1 — a moved attachment keeps naming a file

**Cross-board moves rewrote everything about an attachment except the one thing
that matters: where its file is.** `stored_path` is absolute and built as
`<attachments root>/<task id>/<file>`, so copying the row as-is made a moved
attachment name the file in the *source* board, under the source's task id — and
the move's own cleanup then deleted exactly that tree. Every attachment on a moved
task downloaded nothing, deterministically rather than eventually. The target now
rewrites `stored_path` to its own root and the task's new id (the same move
`hermes_cli.kanban_transfer` makes when it rehomes a board), a row whose blob is
already missing is dropped instead of carried across, and the pre-cleanup
verification checks that each moved attachment resolves to a file — a move that
cannot produce the blob now fails while the source is still intact. Reported by
@teknium1 in review of the 1.4.0 catalogue pin.

`tests/move_integration.py` asserts that the target's `stored_path` *is* the copied
file and that it does not point into the source board. It is a standalone script,
so pytest never collected it and nothing ran it: `tests/run_tests.sh` now does, and
those assertions gate the suite.

Tests: 68 node tests + 11 ESM render checks + 45 pytest, plus that integration run.

## 1.4.0 — a collapsible tree, a list view, and a capture pipeline that states its own inputs

**The task column is a tree.** Every task with children carries a boxed `+` / `−`
that folds its **whole** subtree (a leaf keeps the slot, so titles stay aligned),
with the explorer's connectors: a vertical down every level that still has a
sibling below it, plus the `├` / `└` elbow for the row itself. A global toggle sits
in the column header, in front of the master checkbox. The fold state is persisted
**per board**; a search ignores it — everything opens, matches are flagged — without
writing to it, so clearing the query restores exactly the branches you had.
Selecting a task tints its descendants, which is what makes a child not printed
directly beneath its parent visible. On a multi-parent board a task is still printed
once, under its first parent: a later parent shows a **dashed** square, closed by
default, which reprints the child without repeating its subtree — so the link is
always visible and a task never disappears because its first parent happens to be
collapsed. The column's arithmetic lives in one pure, tested function (`treeMarks`)
so the renderer cannot drift from the tests.

**A list view beside the timeline.** A List / Timeline toggle in the header trades
the bars for full-width columns — task, assignee, status, last activity — for boards
where most cards are decisions or approvals and the bars show mostly empty track.
The choice is persisted and the timeline stays the default. Both views share the
task column, so the fold squares, the connectors and the indentation stay.

**Cross-board moves work at all.** Moving a task to another board failed with
`UNIQUE constraint failed: task_events.id`: the copy carried every column, including
the row's own identifier, and comments, events, runs and attachments are numbered
from 1 independently in each board — so any target with history refused the insert.
The target now assigns those ids, the task id still travels when it can (and is
regenerated on a real collision), and `task_events.run_id` is bridged through a map
so a moved event keeps pointing at a run **of its own task**.

**Bulk assign stores.** The selection bar dropped the `assignee` field, so the
backend received a bare `action: 'assign'`, answered 400, and nothing surfaced. The
field travels, per-task failures raise a toast, the assignee choices merge the
board's assignees with the Hermes profiles, and each row shows its assignee.

**The capture pipeline states what it wants.** It forces the timeline before the
first still, fixes the task column's width and the shell's light appearance (and puts
both back afterwards), drops the drag-and-drop capture — it was near-useless, and the
drag it left behind contaminated every later still — and captures the folded tree and
the list view alongside the rest.

**A catalogue card, drawn not generated.** `scripts/card.py` composes the 2:1 banner
in HTML/CSS and rasterises it with the Chromium Hermes ships; `npm run card` renders
it alone and `npm run shots` calls it at the end, so the card cannot drift from the
release it describes.

Tests: 68 node tests + 11 ESM render checks + 45 pytest (124 in total).

## 1.3.4 — the websocket gate fails closed, and a finished task can be a parent again

**The `/events` upgrade gate refuses when the core gate raises.** The `try/except`
around the auth step also wrapped the gate *call*, so an exception inside the gate
fell back to "accept if the client is loopback" — and behind a loopback reverse
proxy every client looks like 127.0.0.1, which would have served board snapshots
(task titles and bodies) without authentication. Raised in review of the catalog
listing. Only the import falls back now; a raising gate is a refusal, the same
shape the bundled kanban plugin uses. Four tests pin it, starting with that exact
regression: a loopback client plus a gate that raises must refuse.

**A finished task can take a parent again.** Dropping a task under a Done task is
the case the hierarchy exists for — a parent is a prerequisite to finish before
its children — but the UI refused it: the candidate helper tagged every
done/archived task with a `terminal` reason, which greyed it out in the
"move under" picker *and* removed the drag-and-drop target, since both read the
same map. The domain never refused it, and it only demotes a child when the parent
is **not** terminal.

**Tests.** `tests/run_tests.sh` now collects the whole tests directory instead of
naming one file, so a new test file is no longer invisible to the suite
(39 → 43 pytest; 54 node).

## 1.3.3 — edit a task's description, and a restart no longer mutes the push

**The drawer edits descriptions.** The DESCRIPTION section carries the pencil the
reference kanban drawer has: press it and the body opens as raw markdown in a
textarea with an explicit Save underneath; press it again (now a close) to leave
without writing. The section is always rendered, so a task with no description can
be given one. `PATCH /tasks/{id}/description` writes the body verbatim, records the
`edited` task event and calls `notify_task_updated` — the same write the reference
dashboard performs — so the push carries the change to other clients. An empty
string clears the description; a payload that omits the field is a 400, so no
client can wipe a body by omission.

**A draft is never lost to a stray click.** Clicking another task while a draft was
unsaved used to swap the drawer and leave the editor open on the previous task's
text. The draft now pins the drawer to the task it came from — both what it queries
and what every write targets — and the switch asks first: Save and open, Discard
changes, or Keep editing.

**A gateway restart no longer mutes the push.** The version counter lives in the
gateway process, so a restart numbered frames again from 1; the client discarded
every frame at or below its old baseline while heartbeats kept it looking live,
which turned a live page into a 300 s poll in silence. A lower version is now read
as a new stream (the frame is a full snapshot) and resets the baseline. The
all-boards view — which the server refuses to stream, having no single database to
watch — no longer opens the socket at all: it stays on its 60 s poll, where the
Refresh button is shown.

**On newer hosts.** Hermes moved the board-connection factory out of
`hermes_cli.kanban_db` into `hermes_cli.kanban_db_connect`, which made every write
route raise `AttributeError` while reads kept working. `_connect()` now resolves the
factory from either module, so writes work on both lines.

## 1.3.2 — Refresh stays reachable when the push is off

Removing the Refresh button was right while the push is live, but it left anyone who
turned the push off without a verb: with `KANBAN_GANTT_WS=0` on the gateway — or the
`ws` flag set to `0` in the plugin's storage — the page falls back to the 60 s poll.
The button now renders only for the two states where the page is knowingly on the
poll (`WS_STATE.off` and `WS_STATE.dead`, the latter while the socket waits to
re-arm) and stays hidden while it is connecting, so it does not flicker at load.
Both labels carry a tooltip saying why it is there. Verified on the running desktop
by flipping the storage flag: `wsState live` → no button, `ws='0'` → one button
labelled Refresh, restored → gone again.

`plugin.yaml` declares that switch as `optional_env` (`KANBAN_GANTT_WS`), the
manifest field the setup wizard and `hermes plugins info` read, instead of leaving
it to folklore.

## 1.3.1 — live without a Refresh button, and fewer ways to be stranded

**The page updates itself.** The gantt subscribes to the plugin's `/events`
websocket (a gateway disables the route with `KANBAN_GANTT_WS=0`; storage `ws` =
`'0'` opts a profile out) and applies the pushed snapshot to the same cache the
60 s poll fills. Verified on the running desktop: with the page open, a write made
outside the UI reached the screen in 1.2 s with **zero `/gantt` requests** — so the
Refresh button is gone. The socket re-arms on its own after a gateway restart
(uvicorn closes every socket with 1012) and follows the active connection, so a
gateway switch or an in-place backend restart no longer degrades the page to
polling until someone reloads it. Its lifecycle is persisted (`wsState`, `wsOff`)
so a failure is diagnosable instead of silent.

**Fewer ways to be stranded.** The remembered board is scoped per connection and
validated against `/boards`: a board chosen while another gateway was active — or
one that no longer exists — falls back to the current board with a warning, instead
of answering 503 forever behind a "backend unreachable" message that blamed a
healthy gateway. A board slug that resolves outside its own database is refused
outright: a gateway started from a kanban worker's shell inherits
`HERMES_KANBAN_DB`, which used to make every slug answer with that pinned board's
data under the wrong name.

**UI.** The header row gets its right padding back; the creation dialog takes the
bundled kanban plugin's shell (wider, and it no longer crops the project / parent /
skills popovers born inside it); the resize handles show the shell's own affordance
again — full height, in the accent colour — instead of a Tailwind class the
desktop's precompiled stylesheet never contained.

**Screenshots.** `npm run shots` drives the real desktop over CDP and refreshes
`docs/screenshot-en-01..04.png` plus `docs/animations/kanban-gantt.gif|mp4`. The
board it captures is dispatched by the real gateway, so the harness removes it when
a run ends.

## 1.3.0 — task creation and re-parenting

A full creation form (title, description, project, workspace kind + path, assignee,
priority, skills, model override, goal mode, parent, triage), re-parenting by drag
and drop or from the drawer, dependency tree connectors, and the REST verbs they
need (`POST /tasks`, `GET /projects`, `GET /profiles`, parent linking) — with the
domain deriving statuses so the page never asks for one.