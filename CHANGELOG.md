# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) as applied to a rule
set:

- **major**: a rule id is removed or renamed, or a non-negotiable changes
- **minor**: rules or reference files added, scripts gain capabilities
- **patch**: a number corrected, a citation fixed, wording clarified

## [Unreleased]

- **`check` finds what ends an app only on a phone.** A new rule, `unmarked-worklet`: an animation in React Native runs on
  a thread of its own, and a function of yours that it calls without `'worklet'` ends the app there. It follows the
  function into the file it comes from. It also finds a function that is written inside the animation and sent to React from
  there. A browser and TypeScript say nothing about either.
- A second new rule, `unknown-android-role`: `accessibilityRole` with a word that Android does not know, such as `option` or
  `menuitemradio`, ends the app there. `role` takes those words.
- A third one, `list-set-once`: a `FlatList` ends the app when the number of its columns changes without a new `key`, when
  `onViewableItemsChanged` comes or goes, or when `viewabilityConfigCallbackPairs` is written into the prop and so is new
  with every render. That makes 214 rules.
- `check` finds text that does not grow with the reader in React Native too, as it did for SwiftUI and the web:
  `allowFontScaling={false}`, a `maxFontSizeMultiplier` below 2, and both said once for the whole app in `defaultProps`. A
  sign, initials, a tab and large headlines are left alone.
- `check` finds a gesture that runs on the side of React by accident: Reanimated moves the callbacks to the other thread only
  when the chain begins with `Gesture.Pan()` itself, not with a variable or a question. A browser never shows it.
- `check` finds a `Modal` in React Native that turns an app upright which is held sideways, and ends one that is only there
  sideways. It asks `app.json` or `Info.plist` first which ways the app allows.
- `check` finds `role="slider"` in React Native. On an iPhone nobody who listens can change such a value: it has to be
  `accessibilityRole="adjustable"`.
- `check` finds a drag to the side in React Native that also begins with a swipe up or down and stops the page:
  `minDistance` beside `activeOffsetX`.
- `check` finds two kinds of words in React Native that TalkBack never says: `aria-live` on a `Text`, and a live region
  with an opacity of 0.
- Corrected: the 3:1 of a focus ring was filed under SC 2.4.11, which is about focus hidden behind something else. It is
  1.4.11, the ring itself 2.4.7, and its 2 px are 2.4.13 (AAA).

## [3.16.1] / 2027-01-01

- **Fixed: `add … --from ./ordinary-pro` knows every part in that folder**, also the ones that are newer than this command.
  Until now it only knew the names that were there when it was last released.
- `list` names all 114 components, and what Pro costs is right again.
- **Fixed: `update` on Windows.** Git writes its own line endings there, and every file counted as changed by you, so none
  was ever updated.
- Fixed: when npm could not install a package, what was added was not noted in `ordinary.json`, and `update` found nothing.

## [3.16.0] / 2026-12-28

- **New and free: `themepicker`.** Light, dark or as the phone says, as three small screens, as words, or as one button
  that goes round them.
- **The components speak your language.** Every word they say by themselves stands in `words` of the theme, also what only a
  screen reader hears. A word that goes with a number has a form for each plural. Numbers and dates are written the way the
  phone does it, or as `locale` in the theme says. Tried with German and Russian words, and from right to left.
- **Text grows to 200 percent.** `grow` in the theme is 2 now, as WCAG 1.4.4 asks for, and can be set lower. Rows turn into
  columns, buttons and fields get higher, and no word is cut.
- **`update` brings what you have to the newest version**, all of it or the ones you name. A file you changed stays, and you
  hear that there is something new for it. `add` now takes along the older parts that lean on a shared file that has
  changed. Without that, an old part could ask a new file for something that had moved.
- Movements start where they belong: a drawer, a popover or a tooltip may stand open from the start without taking the
  focus, and closing a dialog in the middle of its way no longer loses it.
- **Fixed: `Chip` ended the app on a phone**, and so did `Drawer` for people who asked for less motion and `Banner` when it left
  its sign behind. They asked for something that only a browser has, or that does not exist inside an animation, so it never
  showed in a browser. On Android `SearchField`, `Select` and a menu with ticks ended the app as well: they called a row by a
  name that Android does not know. Every free component is now opened and used on an iPhone in the simulator and on an
  Android phone with each change, with and without motion and with text at twice its size.
- **Fixed: large text on Android.** React Native keeps words to their limit there but not the lines they stand on, and Android
  lets large words grow less than small ones. The parts now work out both, so a box stands beside its word and a
  number in the middle of its dot.
- `NumberField` takes its `decimals` from `step`: with a step of 0.5 it no longer rounds 82.5 to 83.
- `Slider`: with large text the grip fades where the edge passes under a word.
- `Popover`, `Select` and menus: on an iPhone the number in the button no longer disappears while the panel is open.
- `Tooltip` is as wide as its words on a phone, not always 260. `SearchField` shows its name while it has no other hint.
- The greys are a little warmer and the quiet ground is lighter (`quiet`, `muted`), and `heart` is a red for a like that does not read as a
  warning. `pop.grape` is gone: name your own colour if you used it.

## [3.15.0] / 2026-12-28

- **`check` reads the code of an interface and says, with a number, where it breaks a rule.** React Native, SwiftUI
  and the web in one command: `npx github:finnmrtn/ordinary-interfaces check`. Nothing to install, nothing to set
  up, and your code stays on your computer.
- **Every finding speaks the names of our rules**: the line, the id, what it measured, what is needed, the smallest
  fix, and one line to hand to your agent. What breaks for somebody ends with exit code 1, the rest is worth a look.
- **Where the code does not say it for certain, it stays silent.** Nothing found does not mean nothing wrong.
- `--changed` looks only at the lines that differ from the last commit or from a branch, for old projects and for
  agents. `--only`, `--all`, `--json` and `--rules` do the rest, and `// ordinary-ignore touch-target: why`
  silences one line.
- The README shows a hook, so that Claude Code sees its own mistakes after each edit, and a check for pull requests
  in GitHub Actions.
- `/ordinary-review` and `/ordinary-polish` run the checker first, when Node is there.
- The checker found its first flaws in our own motion examples: fixed text sizes that did not grow with the reader and
  one grey that was too light. Both are repaired.

## [3.14.0] / 2026-12-27

- **What you press has the size of the device.** `touch-target` is one table now, from phone to car, with the sign,
  the area, the space between two, links and the day they were read. `hit-area-extension` shows how the area grows
  without the sign in CSS, React Native, SwiftUI and Compose, and the skills no longer disagree about it.
- **The React Native components do it by themselves.** The area is 44 on iPhone, iPad and for a finger in a browser, 48 on
  Android, 60 on Vision Pro and 28 for a mouse. `target` in the theme changes it. Nothing looks different, and
  between two neighbours each area ends in the middle.
- **A fast pull on the Slider counts from its first pixel.** The first stretch of a quick throw was lost before.

## [3.13.0] / 2026-12-27

- **Two more free components**: ContextMenu (hold or right-click, the thing you pressed stays in
  sight) and Drawer (a side menu that hangs on your finger), 36 for React Native now.
- `popup.tsx` can open at the place you pressed, and closes in the order things were opened.
- **Every free component went through two rounds of looking and measuring**: contrast, size of what you
  press, cut text, overlaps and the weight of signs, in four styles, on a phone and on a desk.
- **Signs are stronger.** Fine is 1.6, regular 2.1, bold 2.6 now, and small signs no longer get thin.
- **Outlines come from the text colour**, so they can be seen at night too, and soft buttons at night pick
  words you can read.
- **Your style has padding now.** `space` in the theme sets the room inside things and between them: 0.75 is
  tight, 1 is regular, 1.25 is airy. Buttons, fields, rows, menus and charts follow, and nothing you press
  gets lower than 44. A style code can end in `-p75` or `-p125`, anything from `-p60` to `-p150`. The Swift
  components follow too.
- **Sheets come up from below, at their own width and size.** They no longer grow out of the button, and the
  page behind them stands still. Popups, menus and dialogs may still grow. The sheet, morph and dialog skills
  say the same now.
- **Things that move rest when nobody looks.** Skeletons, spinners and progress bars stop out of view
  (`glance.ts`), and a word that changes in a button leaves before the next one comes.
- **Throws count right in a browser.** A drawer, sheet, card or row that you push slowly at the end no longer
  comes back by itself (`useSpeed` in the theme).
- **Banner keeps a short button in its line.** A long line, or one with a note, still has the button under it.
- `/ordinary-number` says what holding plus or minus should do.
- **The components take on the face of your app, and nobody has to edit their files for it.** New values in
  the theme: `fonts` (one file for each weight), `grow` (how far words follow the text size of the phone),
  `line`, `lineWidth`, `paper`, `ring`, `faint`, `heights`, `shade`, the type of buttons, labels, hints, rows
  and dialog titles, and `words`, the few things parts say by themselves. A `ThemeProvider` inside another
  starts from the one around it.
- **They fit into tests.** Every part takes `testID` and `accessibilityHint`, pieces inside get an id made from
  yours, fields hand on `ref` and `input`, and every part can be drawn in Jest with the official mocks.
- **They pass the type check of an app that knows no browser**, and `expo-haptics` is no longer needed.
- `tone="accent"` and `tone="danger"` on Button and IconButton, `over` on Drawer for apps with a tab bar, `ids`
  and `strong` on Segmented, `names` on Stepper, `exact` on ProgressBar, `lines` on RadioGroup and
  CheckboxGroup, `count` and `hard` on fields. A `Button` whose `onPress` returns a promise is busy by itself.
- **Every press answers a finger with a soft wash**, day turns into night in one picture, and a button with only
  a line looks switched off when it is.
- **The installer finds the folder your components live in**, proposes the nearest name for one it does not know,
  keeps files you changed and says so.
- **Look first, and take things out again.** `show <name>` prints the files that would come, the packages and
  every prop, and copies nothing. `remove <name>` takes out a component with everything nothing else needs. It
  stops while your app still uses it, and files you changed stay unless you say `--force`.
- **`--from` once is enough.** Where your Pro folder lies is noted for this computer only, in
  `node_modules/.cache/ordinary`, and never in a file that goes into git.
- **An install leaves the rest of your `package.json` as it was**, its indentation and its last line too, and
  `add` says when a package with native code came along: then the app has to be built anew.
- **Everything works from right to left.** Rows, sliders, drawers, pulls, arrow keys and signs that point turn
  round, prices and codes keep their order. The phone is asked, in a browser the `dir` of the page, or your theme
  says it with `dir`. One small file does it, `way.tsx`, and every component brings it along.
- **Large text never breaks a word.** Buttons, tabs and choices first give up room at the sides, then size.
- **Fields say more clearly what is wrong or out of reach.** The line of a wrong field gets thicker while somebody
  is in it, its words reach 4.5 to 1 at night too, `error={true}` marks without words, and a disabled field can
  still be read and copied in a browser. What fields say by themselves is in `words` of the theme now.
- **Escape closes a layer from its first moment on**, and a press right after closing something is never lost.
- `strong` for a line in full colour and `flush` on Button, `tone="quiet"` on IconButton, `middle` on Checkbox,
  CheckboxGroup and RadioGroup, `size` on Stepper, `inset` on Dialog, `grip={false}` on Sheet, `says` on Switch,
  an `id` for each question of an Accordion. In the theme `corner`, `sides`, a size for small buttons, and a
  `shade` with a strength of its own.
- The registry lists 16 parts for charts, trading and tables. They come with Pro.

## [3.12.0] / 2026-12-26

- **Eleven more free components**: Dialog, ConfirmDialog, Select, Popover, DropdownMenu, Tooltip, Badge,
  Avatar, Spinner, ProgressBar and Banner, 34 for React Native now. Everything that floats shares one
  base, `popup.tsx`: it goes where there is room, follows its button, closes on Escape and gives the
  focus back.
- **A clearer green** in the component theme: `good` is `#00c978`, for signs and bars. Words take the
  new `goodText`, `#007547`, which stays easy to read on white.

## [3.11.0] / 2026-12-25

- **Eight new free components**: TextField, TextArea, SearchField, NumberField, PasswordField,
  FieldError, CharacterCount and TabBar, 23 for React Native now. `Form` holds fields together: Enter goes on, sending takes people
  to the first field that is wrong.
- **Three backings for every control**: `look: 'filled' | 'outline' | 'plain'` in the theme, or on
  one component. A style code can end in `-outline` or `-plain`.
- **Toggle takes words**, on its own or next to the sign, and `onLabel` for pairs like Follow and
  Following. ToggleGroup works with words only.
- **`ordinary-navigation` picks by app.** New `references/app-patterns.md`: which navigation fits a
  chat, a map, a shop or a tool, with two to six places, and where a plus, search or something
  running belongs.

## [3.10.0] / 2026-12-24

- **The basic components are free now, 15 for React Native instead of 5.** New in here: IconButton,
  ButtonGroup, Checkbox, CheckboxGroup, RadioGroup, Toggle, ToggleGroup, Chip, Slider and Skeleton.
- **Button has five kinds**: `main`, `quiet`, `line`, `plain` and `danger`, and takes a sign after
  the words. `quiet` still works.
- **Bright greens and similar colours get white text and signs**, and white signs on them are drawn
  a little thicker, because they look thinner than they are. `strict: true` still holds 4.5:1.
- The soft button wears a lighter version of your colour instead of a see-through grey wash.
- Pressing darkens a little less.

## [3.9.0] / 2026-12-24

- **Button is its own component now.** `add button` brings a sign, a small size, and a busy state
  that says what it is doing while light runs through the words. It moved out of `theme.tsx`, so
  import it from `./Button`.
- **Text on your colour is picked by how well the eye sees it** (APCA), so a mid blue gets light text
  instead of dark. This can be under WCAG 4.5:1. Put `strict: true` in your theme to hold 4.5:1
  everywhere, for public services and anyone who has to prove it. If you leave out `onAccent`, the
  theme works it out.
- Quiet text is a little darker, so it holds 4.5:1 on the grey ground too.
- `parts.tsx`: the signs, the drawn tick, the ring, the rolling text and the shimmer that components
  share.

## [3.8.0] / 2026-12-24

- **Allo as a font for your style**, in three roundings: straight, friendly and round. Allo is by
  [Josh Puckett](https://allo.joshpuckett.me), under the SIL Open Font License. `init` copies the
  one file you picked and its licence into your project. The three files here were cut from the
  variable font. In SwiftUI the closest system letters are used instead.

## [3.7.0] / 2026-12-24

SwiftUI, from the same command.

- **`init` and `add` work next to an Xcode project** or a `Package.swift`, and copy SwiftUI
  files there. Your style code sets colours, corners, letters and springs in both worlds.
- **Four free components in SwiftUI**: Segmented, Switch, Accordion, Stepper. The switch is a
  style for the normal `Toggle`. All of them are built and used in an iPhone simulator on
  every change.
- **Asking for a Pro component** says what is free, what Pro has and what it costs. Free ones
  in the same command still arrive.

Style codes know two more fonts, Rubik and Fredoka, and how round the icons are. The theme calls it
`ends`: sharp, round or pill.

The thumb of `Segmented` no longer swings out of its track at the first and last item. It gives way
against the edge.

The theme has clearer colours for danger, good, star and focus, and six bright ones in `pop` for icons
and labels, always with the dark text colour on top.

## [3.6.0] / 2026-12-24

Components, one command away.

- **`npx github:finnmrtn/ordinary-interfaces`** with `init`, `add` and `list`. It copies React
  Native components into your project, with a style code for your colours, corners and springs.
  No dependencies, and files you changed stay as they are.
- **Four free components** in `components/`: Segmented, Switch, Accordion, Stepper. They
  share one theme and one set of nine haptics, each with one meaning.

## [3.5.0] / 2026-12-24

Three values in every skill, and landings with some life in them.

- **All 64 skills** share one more principle: show only what this moment needs, nothing
  jumps, delight is for rare moments. After Benji Taylor's Family Values, in our own words.
- **`spring-physics`** has two springs now: a calm one for what follows, a livelier one for
  what lands. `motion`, `feel` and `mobile-motion` use it.

## [3.4.0] / 2026-12-24

Close-up by default, in place of thin outlines.

- **`art`** goes near the one moment that matters: large, white and solid on a quiet
  ground, with its neighbours smaller, muted or out of the frame.
- **`data-viz`** draws one solid mark over pale ones, with one white label card and no grid.
  All four examples are redrawn, and all four can be read by pointer, touch and keys.
- **Every interaction skill** follows the same direction when there is no project to match.

## [3.3.0] / 2026-12-24

Quieter by default: lines instead of blocks of colour.

- **`art`** now starts from one ground, thin outlines and one accent. Loud only when asked.
- **`data-viz`** draws thin lines with a dot instead of bars, outlines instead of filled
  shapes, no card, two or three hairlines. All four examples are redrawn.
- **Every interaction skill** follows the same direction when there is no project to match.

## [3.2.1] / 2026-12-23

Fixes from a third blind comparison.

- **`morph`:** the new content rides along below the shared part, so no frame is empty.
- **`reorder`:** leaving the list drops a held row, and controls in a row keep working.
- **`sheet`:** a touch while it opens does not close it, and focus on a fixed button
  does not scroll the list. A press on the button while it closes opens it again.
- **Every interaction skill** now takes its look from `ordinary-art` when there is no
  project to match. Before, pages came out grey and timid.
- **`sheet`:** the header pulls the sheet also when the list is scrolled, by finger too.
- **`reorder`:** the keys are shown while a row is held by keyboard.

## [3.2.0] / 2026-12-23

- **Two new skills:** `ordinary-art` for an art direction of your own, and
  `ordinary-feel` to record an interaction and find why it feels off.
- **Springs that keep their speed** in `sheet`, `reorder` and `morph`. All three can be
  caught and turned round halfway.
- **One scroller for sheet and list,** so a pull goes from the list into the sheet.
- **`examples/scroll-story.html`:** words and picture pinned together, also with
  reduced motion.
- **Toasts** can be swiped away, a new state replaces the old, and Undo takes back one
  at a time.

## [3.1.0] / 2026-12-23

31 more skills. Most do one precise thing.

### Added

- **Nineteen interaction skills,** each with a working example that needs no library:
  `morph`, `number`, `icon-swap`, `pill`, `collapse`, `scroll`, `sheet`, `swipe`,
  `reorder`, `split`, `toast-stack`, `tooltip`, `hold`, `undo`, `shortcuts`, `combobox`,
  `code-input`, `theme-switch`, `skeleton`.
- **Five surfaces:** `detail-page`, `calendar`, `notifications`, `upload` and `email`.
- **`base`,** the basic rules for every screen on one page, and **`responsive`** for widths.
  `adapt` now covers language, input and platform.
- **For the work around a screen:** `flow`, `prototype`, `match`, `tokens` and `unify`.
- **`scripts/check-examples.mjs`,** which uses every example with mouse, keyboard and
  reduced motion, at 320px and on a desktop.

### Changed

- **`ordinary` looks for one specific interaction first,** then for a surface.

## [3.0.0] / 2026-12-22

One large skill is now 31 small ones, and a router that finds the right one.

### Changed

- **The `ordinary-interfaces` skill is gone.** Its rules moved to the skill that owns
  each topic: overlays to `ordinary-dialog`, motion to `ordinary-motion`. The ids are
  the same, and `ordinary-rule` finds them all.
- **Every skill starts with `ordinary-`,** so `/ordinary` lists them, and `review` no
  longer collides with other tools. `/review` is now `/ordinary-review`.
- **`surface-elevation`, `border-discipline`, `depth-strategy`,
  `token-architecture` and `default-tells` are rewritten.** The ids are the same.

### Added

- **`ordinary-data-viz`,** for single charts, with four worked examples and
  `check-chart.mjs`, which measures collisions, small text, contrast and clipping at
  desktop and phone width. It draws a calm card in the style of shadcn/ui: the finding,
  one main value with what it means, one picture, one quiet line. It was trained over
  nine rounds with fresh agents. In blind pairs against the same briefs without the skill,
  the last round won 11 of 16. An earlier, louder look won 15 of 16 and was dropped on
  purpose. The judge was an AI model, not people.
- **`ordinary`,** which takes a request in plain words and starts one skill.
- **Twelve surface skills:** `dashboard`, `data-table`, `navigation`, `mobile-home`,
  `onboarding`, `forms`, `settings`, `landing-page`, `pricing`, `search`, `dialog`
  and `chat`.
- **Eleven more** for one kind of work: `explore`, `adapt`, `mobile-motion`, `type`,
  `color`, `motion`, `states`, `copy`, `polish`, `ship` and `taste`.
- **Nine guides** for judgement the rules do not cover, and ten SwiftUI examples.
- **The nine `beyond-screen` rules are back in the index.** The count goes from 202
  to 211.
- **`NOTICE.md`,** crediting the MIT licensed work some rules adapt. Earlier
  versions should have carried it.
- **Checks** for gates, length, routing, references, counts and outside dependencies.

### Fixed

- **Script paths work wherever the skills are installed.** They assumed
  `.claude/skills/` in the project and failed for global and plugin installs.
- **`contrast` quotes its colours.** Unquoted, the shell read `#777` as a comment.
- **No rule sends the reader to a skill they may not have.**

## [2.2.0] / 2026-11-04

### Added

- **`space`, a seventh command, and `scripts/spacing.py` behind it.** It
  measures `padding-gap-ratio` rather than asserting it. The scan pairs a
  container's padding with the gap between its children wherever both sit on
  one element, a class list holding `p-4` and `gap-6` or a CSS block holding
  `padding` and `gap`, which is the only part of the rule that is decidable
  without rendering. `--pair 16 24` checks a single pair the way `contrast.py`
  checks a colour pair, down to the exit code. It also reports the spacing
  scale in use and which values fall off the 4px step, which is
  `one-spacing-value` from the other end: that cue catches one value used
  everywhere, this catches forty values used once.
- **Three assertions in `check.py` for it**, including the axis case. The
  threshold values are quoted in `spacing-layout.md`, so a change that moved
  them would silently make that rule wrong.

### Fixed

- **The first version of the scan reported 71% of one real codebase**, which is
  not a finding. Two causes, both now closed. A plain `gap` on a flex row opens
  space between columns and none between rows, so comparing it against the
  vertical padding compared a number against nothing; the scan now resolves the
  axis from the layout mode and skips, with a count, every element that
  declares no `flex` or `grid` and therefore is not the container. And
  variant-prefixed utilities were being folded in, so `gap-4 md:gap-12` was
  read as a 48px gap at every width, producing a ratio true at no viewport. On
  the same codebase the findings went from 190 of 267 to 72 of 126.
- **Findings are ordered by how many px of padding are missing**, not by the
  ratio. Sorted by ratio the list leads with badges and icon buttons, where the
  ratio is worst and the shortfall is 6px, and buries the card that is 28px
  short. That ordering is how a spacing audit gets ignored.

## [2.1.0] / 2026-11-04

### Changed

- **Four commands have shorter names.** `read-project` is `scan`,
  `accessibility` is `a11y`, `new-screen` is `build`, `find-rule` is `rule`.
  `review` and `contrast` were already short enough. With the
  `/ordinary-interfaces:` prefix the longest invocation went from 34 characters
  to 29, and in the README's table the prefix is now stated once above instead
  of repeated in every row, which is what actually made the column unreadable
  on a narrow screen.
- **The old names no longer work**, including
  `npx skills add ... --skill accessibility`, which is now `--skill a11y`. By
  the policy above this is a minor release, since that policy is written about
  rule ids and no rule id moved. It is listed here as plainly as a breaking
  change would be, because for anyone who typed the old names it behaves like
  one.

## [2.0.0] / 2026-11-04

A structural release. No UI rule changed its value; the rules moved, the cues
were repaired, and the entry points were re-sorted by what is cheap to load.

### Removed

- **`references/beyond-screen.md` and its 9 rule ids** leave this skill and
  become the standalone `beyond-screen` skill: `viewing-distance`,
  `visual-angle-arcminutes`, `aspect-ratios`, `logo-clearspace`,
  `logo-variations`, `joint-cropping`, `dieline-bleed`, `cmyk-vs-pantone`,
  `iso-216`. They were an appendix marked "outside the UI focus", nothing in
  the UI rules referenced them, and a print question is not a UI question. The
  ids are unchanged and the text is intact, so a reference to one still
  resolves, in the other skill. **This is why the major version moves**: ids
  left the index, which this changelog's own policy calls a breaking change.
  The rule count goes 211 to 202.

### Fixed

- **The `ai-tells.md` detection cues missed utility-class codebases.** Four of
  the cues matched only stylesheet syntax, so a Tailwind project returned no
  findings, and no findings reads as a clean result rather than as an unrun
  check. That is the worst failure available to a detection layer, and it hit
  the stack the skill's own step 0 expects, since `project-system.py` reports
  shadcn and Tailwind. Measured against one real codebase, the old hover cue
  found 53 of 335 actual occurrences. Every cue now carries both notations,
  `one-spacing-value` normalises `p-4`, `px-4` and `mt-4` to one step on the
  scale before counting, `happy-path-only` searches from the repository root
  instead of `src/components` and also catches the empty fragment, and
  `border-instead-of-surface` and `centred-everything` gained the runnable
  form they were described as having.

### Changed

- **`read-project`, `contrast` and `find-rule` lost `disable-model-invocation`.**
  All six commands were user-only, so the agent's only path was the expensive
  one: a single contrast check loaded `SKILL.md` plus a reference file when a
  33-line command sat next to it. These three return a measurement rather than
  an opinion. `accessibility`, `review` and `new-screen` stay locked, because a
  review is something a person starts.
- **`SKILL.md` is shorter by a sixth**, 200 lines to 168, 13,436 bytes to 11,232. The build workflow was
  duplicated between it and `new-screen`, the audit format and audit rules
  between it and `review`, with eleven lines character-identical. Each now
  lives in its sub-skill, where it is loaded by the workflow that uses it. What
  remains is what every task needs: step 0, the evidence grades, the seven
  gates, and the routing table.

## [1.2.0] / 2026-11-02

### Added

- **`references/overlays.md`, 12 rules.** The overlay layer had no coverage at
  all. Which of the four elements a job calls for and what that commits you to,
  backdrop values per mode, the 600px point where a dialog becomes a sheet, the
  sheet drag contract including the inner-scroll conflict that loses typed
  input, grab handles, scroll lock without the scrollbar shift, flip-shift-clamp
  for anchored overlays, SC 2.4.11 focus obscuring, the dismissal contract per
  overlay type, three stacking tiers with a depth limit of two, overlay
  elevation, and a toast budget.
- **`references/data-display.md`, 9 rules.** Tables were absent. Chrome,
  alignment, three row densities, sticky header and identity column, which
  column may truncate and why `title` is not a fallback, status as shape plus
  word, selection without layout shift, `aria-sort`, and keeping the columns
  while loading or empty.
- **`references/ai-tells.md`, 10 rules.** The mechanical markers of agent-built
  UI, as a detection layer: one spacing value, one shadow, borders instead of
  surfaces, hover without press, centring as the default axis, the feature-grid
  reflex, load animations, mixed icon sets, three form tells, and happy-path
  only. Each carries a greppable cue and a threshold, and points at the rule
  that fixes it. `interface-craft.md → default-tells` keeps the aesthetic
  defaults.

### Changed

- Boundaries table names `mobile-native`, `animate` and `stageshow`, so the
  skill stops where each of those starts. Phone platform behaviour is
  deliberately absent: `mobile-native` owns it.
- `border-discipline` carries the sub-pixel hairline question, which is a device
  question rather than a style one.
- `press-scale` states what the press does on a device with no hover.
- `default-tells` gains the fourth aesthetic default.

## [1.1.0] / 2026-08-28

### Fixed

- **`SKILL.md` could not be installed.** The `description` value contained
  `": "`, which YAML reads as a nested mapping, so `npx skills add` skipped the
  file and reported "No valid skills found". The value is now quoted. Every
  install route that parses the frontmatter was affected.

### Added

- **Six sub-skills**, each running one part of the skill on demand:
  `/ordinary-interfaces:read-project`, `:accessibility`, `:review`,
  `:new-screen`, `:contrast` and `:find-rule`. They carry `disable-model-invocation`, so they stay out of the way
  until invoked; the main skill still loads itself when a task calls for it.

## [1.0.0] / 2026-08-24

First public release.

### Added

- **180 rules** across 14 reference files: color, typography, spacing and layout,
  interaction, surfaces, interface craft, depth and icons, motion, states,
  accessibility, a11y implementation, writing, composition, UX laws, and one file
  of non-screen material kept explicitly outside the UI focus.
- **Evidence grading** on every number (`[spec]`, `[measured]`, `[convention]`)
  with primary sources cited inline.
- **Ten critical rules**, seven of them stated in `SKILL.md` as the
  non-negotiables checked before anything ships.
- **`match-the-project` precedence.** The project's own system outranks every
  reference default, enforced by `scripts/project-system.py` as step 0.
- **`contrast.py`.** WCAG 2.2 ratio, AA/AAA verdicts for text and UI components,
  and `--fix` to walk a foreground to the nearest passing value at constant hue.
- **`project-system.py`.** Detects token families, radius and spacing scales,
  color notation, type sizes, breakpoints, motion durations and curves, and
  whether `:focus-visible`, `prefers-reduced-motion` and `tabular-nums` appear.
- **`build-index.py`.** `RULE_INDEX.md` is generated from the rule headings, so
  it cannot drift from the rules.
- Claude Code **plugin and marketplace manifests**.

[1.1.0]: https://github.com/finnmrtn/ordinary-interfaces/releases/tag/v1.1.0
[1.0.0]: https://github.com/finnmrtn/ordinary-interfaces/releases/tag/v1.0.0
