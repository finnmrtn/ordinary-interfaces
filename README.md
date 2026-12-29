# Ordinary Interfaces

65 skills for product design engineers: 64 that each do one job, and one that finds the
right one for you. Behind them sit 213 rules with exact numbers, each graded by how well it is evidenced.

## Install

```bash
npx skills add finnmrtn/ordinary-interfaces
```

Works in Claude Code, Codex, Opencode and other agents. Take all of them, or only what
you need:

```bash
npx skills add finnmrtn/ordinary-interfaces --skill ordinary-dashboard
```

As a Claude Code plugin:

```text
/plugin install ordinary-interfaces --marketplace finnmrtn/ordinary-interfaces
```

## Components

React Native and SwiftUI components with the same care in them. One command copies the code into your
project, in your colours, corners, padding and springs. It is yours from then on.

```bash
npx github:finnmrtn/ordinary-interfaces init
```

```bash
npx github:finnmrtn/ordinary-interfaces add switch stepper
```

Run it in an Expo or React Native project, or next to your `.xcodeproj` for SwiftUI (iOS 17
and newer). It sees which one it is.

Thirty-seven basic components are in here and free for React Native: `dialog`, `confirmdialog`,
`select`, `popover`, `menu`, `context`, `drawer`, `tooltip`, `badge`, `avatar`, `spinner`, `progress`, `banner`,
`textfield`, `textarea`,
`searchfield`, `numberfield`, `password`, `fielderror`, `count`, `tabbar`, `button`, `iconbutton`,
`buttongroup`, `checkbox`, `checkboxes`, `radio`, `switch`, `toggle`, `togglegroup`, `chip`,
`segmented`, `stepper`, `slider`, `accordion`, `skeleton` and `themepicker`. For SwiftUI there are four so far:
`segmented`, `switch`, `accordion` and `stepper`. `list` shows the rest, which come with
Ordinary Pro, for now in React Native only: add them with `--from`
and the path to your download, once on each computer. `show` prints what would come and every prop
without copying, `remove` takes a component out again, and `update` brings what you have to the newest
version. Files you changed are never overwritten or
removed unless you say `--force`. Needs Node 18.

Every word a component says by itself, also what only a screen reader hears, comes from your theme and has a
form for each plural of your language. Numbers and dates follow the phone, or the `locale` you name. Text
grows with the phone up to 200 percent, and rows turn into columns where they need the room.

## Check

A skill tells an agent what good is. `check` reads the code afterwards and says, with a number, where it is
not: React Native, SwiftUI and the web in one command. Nothing to install, nothing to set up, and your code
stays on your computer. Needs Node 18.

```bash
npx github:finnmrtn/ordinary-interfaces check
```

```text
src/Player.tsx
  ! touch-target
     10  32 by 32. A finger needs 44.
         → hitSlop={6}
  ! alt-by-purpose
     13  Only an icon. A screen reader cannot say what a tap does.
         → accessibilityRole="button" accessibilityLabel="Play"
  ! wcag-contrast
     24  The text is 2.8 to 1 on #ffffff. Text needs 4.5.
         #999999 → #767676
    interactive-states
     10  Shows nothing while a finger is on it.
         → style={({ pressed }) => [your styles, pressed && { opacity: 0.6 }]}
         Also in line 13

3 to fix, 2 to look at, in 1 file. 0.1 s

For your agent:
/ordinary-a11y fix src/Player.tsx:10 and src/Player.tsx:13
```

`!` breaks for somebody and has to be fixed. The rest is worth a look. Where the code does not say it for
certain, the checker stays silent, so nothing found does not mean nothing wrong. `/ordinary-review` looks at
the whole screen.

In React Native it also finds two things that end the app on a phone, while TypeScript and a browser stay quiet: an
animation that calls a function without `'worklet'`, and an `accessibilityRole` that Android does not know.

Name files or folders to read only those. In an old project, begin with what you changed: only the lines
that differ from the last commit, or from the point where you left a branch.

```bash
npx github:finnmrtn/ordinary-interfaces check --changed
npx github:finnmrtn/ordinary-interfaces check --changed main
```

`--rules` lists everything it can check, `--only touch-target,wcag-contrast` runs just those, `--all` prints
every finding and `--json` is for machines. To silence one, write a comment on its line or the one above, and say why:

```tsx
{/* ordinary-ignore touch-target: the row itself is the target */}
```

It ends with 1 when something has to be fixed, with 2 when it could not run, otherwise with 0.

**In Claude Code**, a hook lets the agent see its own mistakes right after each edit. In `.claude/settings.json`:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "npx --yes github:finnmrtn/ordinary-interfaces check --changed >&2; [ $? -ne 1 ] || exit 2",
            "timeout": 60
          }
        ]
      }
    ]
  }
}
```

Claude reads what a hook says when it ends with 2, so the last part turns "something has to be fixed" into that.

**In GitHub Actions**, only what a pull request changes:

```yaml
on: pull_request
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 2
      - run: npx --yes github:finnmrtn/ordinary-interfaces check --changed HEAD^
```

## Start here

Say what you are working on. `ordinary` picks one skill, tells you why, and runs it.

```text
/ordinary our admin start page is a wall of numbers
/ordinary the button should turn into the panel
```

Or go straight to one. Type `/ordinary` to see them all. For charts, name the skill:
Claude Code has a chart skill of its own, and a plain request may go there instead of
to `/ordinary-data-viz`.

**Surfaces** Each knows the problem that kind of screen has to solve.

| | |
|---|---|
| `ordinary-dashboard` | Overview pages and metrics |
| `ordinary-data-viz` | One chart that makes its point, on a phone too |
| `ordinary-data-table` | Tables, admin lists, bulk actions |
| `ordinary-navigation` | Structure, sidebars, tab bars, finding things |
| `ordinary-mobile-home` | The first screen of a phone app |
| `ordinary-onboarding` | Sign-up, first run, permissions |
| `ordinary-forms` | Fields, validation, checkout |
| `ordinary-settings` | Preferences, saving, dangerous actions |
| `ordinary-landing-page` | Marketing sites and launches |
| `ordinary-pricing` | Plans, upgrades, paywalls |
| `ordinary-search` | Search, filters, command menus |
| `ordinary-dialog` | Dialogs, sheets, popovers, toasts |
| `ordinary-chat` | AI assistants, agent steps, approvals |
| `ordinary-detail-page` | The page of one customer, order or product |
| `ordinary-calendar` | Calendars, date pickers, booking, time zones |
| `ordinary-notifications` | What deserves one, channel, wording, badges |
| `ordinary-upload` | Choosing, dropping, progress, failures |
| `ordinary-email` | Receipts, invites, resets, digests |

**Interactions** One precise thing each. Every one comes with a small working example that
is tested with mouse, keyboard, reduced motion and at 320px.

| | |
|---|---|
| `ordinary-morph` | One element becomes another |
| `ordinary-number` | A changing number rolls its digits |
| `ordinary-icon-swap` | Copy to check, play to pause |
| `ordinary-pill` | The sliding highlight behind tabs |
| `ordinary-collapse` | Accordions and "show more" |
| `ordinary-scroll` | Effects tied to the scroll position |
| `ordinary-sheet` | A bottom sheet that follows the finger |
| `ordinary-swipe` | Swipe actions on a row |
| `ordinary-reorder` | Drag to sort, and the ways without dragging |
| `ordinary-split` | Panels people can resize |
| `ordinary-toast-stack` | Several toasts at once |
| `ordinary-tooltip` | Late the first time, instant the next |
| `ordinary-hold` | Hold to confirm |
| `ordinary-undo` | Undo in place of "Are you sure?" |
| `ordinary-shortcuts` | Keyboard shortcuts and their help |
| `ordinary-combobox` | A field that suggests while typing |
| `ordinary-code-input` | One-time codes and PINs |
| `ordinary-theme-switch` | Light, dark, system, without a flash |
| `ordinary-skeleton` | Loading placeholders that do not flicker |

**Make**

| | |
|---|---|
| `ordinary-flow` | Maps a whole task across screens, then removes steps |
| `ordinary-prototype` | Builds a throwaway prototype that answers one question |
| `ordinary-explore` | Builds a few different directions behind a switcher, until you pick one |
| `ordinary-build` | Builds anything without a surface skill, hardest state first |
| `ordinary-responsive` | Makes a screen work from 320px to very wide |
| `ordinary-adapt` | Moves a design to another language, input or platform |
| `ordinary-match` | Compares a build with its Figma file and fixes the differences |
| `ordinary-mobile-motion` | Builds one native iOS interaction in SwiftUI |

**Refine**

| | |
|---|---|
| `ordinary-base` | The basic rules every screen has to pass, on one page |
| `ordinary-type` | Fixes scale, line length, wrapping and numerals |
| `ordinary-color` | Fixes palette, tokens, dark mode and contrast |
| `ordinary-art` | Gives a page one idea, one graphic device, a palette and strong type |
| `ordinary-feel` | Records an interaction frame by frame and finds why it feels off |
| `ordinary-motion` | Decides whether something moves, then builds, fixes or removes it |
| `ordinary-states` | Finds the missing states and stresses the content |
| `ordinary-copy` | Rewrites labels, errors and empty states |
| `ordinary-polish` | Removes what is not needed, then fixes the last small things |

**Check**

| | |
|---|---|
| `ordinary-review` | Full review, worst first, every finding measured |
| `ordinary-a11y` | The seven accessibility gates: pass, fail or unverified |
| `ordinary-ship` | Pre-launch sweep with one verdict |

**Measure and keep**

| | |
|---|---|
| `ordinary-scan` | Reads the tokens, scales and motion values the project uses |
| `ordinary-contrast` | Measures a colour pair, and finds the nearest one that passes |
| `ordinary-space` | Measures padding against the gap it contains |
| `ordinary-rule` | Looks up one rule: value, grade, where it stops applying |
| `ordinary-tokens` | Replaces hard-coded values with tokens, step by step |
| `ordinary-unify` | Finds one thing built five ways, and keeps one |
| `ordinary-taste` | Turns your corrections into written rules for the next session |

Every skill starts with a gate that can stop it, says when it is done, and says what
it could not verify. `ordinary-motion` often ends by deleting code. That is a good
result.

## Why small skills?

A dashboard needs to know which number goes first. It does not need the rules for
toasts. Your agent loads one skill of 400 to 900 words, and opens a rule file only when
it needs an exact value. The rest stays on disk.

## Why use it?

Ask an agent for a card and it will guess. Probably `1.4` line-height, probably
`rounded-xl`, probably `#777` for the muted label, which is 4.48:1 on white and
fails AA by one hex digit. The guesses are plausible, which is exactly what makes
them expensive: nothing in the output tells you which numbers were checked.

Every value here is checked and carries its grade. `[spec]` is normative and gets
stated as law. `[measured]` comes from a study and gets cited. `[convention]` is
industry practice with no primary source, and never gets quoted as more than
that. A rule you can't check is a rule you shouldn't trust.

And step 0 is always the project itself. Every skill reads your codebase before it
quotes any default, so a 7px radius in a system built on 7px stays 7px instead of
being corrected to 8. The most useful finding is "this breaks your own system,"
not "this differs from my reference."

Ordinary is the goal, and it is not the same as generic. An ordinary interface is
unremarkable *in use*. It behaves the way people expect, its hit areas are where
fingers go, its errors appear where the user is looking. Where an interface
should be distinctive, that judgement is yours, and `ordinary-taste` writes it down.

## Rules

Each rule lives in the one skill that owns its topic.
[RULE_INDEX.md](skills/ordinary-rule/RULE_INDEX.md) lists all 213, and `ordinary-rule`
looks one up. Next to them are guides, which hold judgement and not thresholds, and ten
[SwiftUI examples](skills/ordinary-mobile-motion/examples).

## Scripts

Read-only. The Python ones have no dependencies.

```bash
# What has this project already decided?
python3 skills/ordinary-scan/scripts/project-system.py .

# A colour pair, and the nearest passing value if it fails
python3 skills/ordinary-contrast/scripts/contrast.py "#777" "#fff" --fix

# Padding against the gap it contains, across a codebase or as one pair
python3 skills/ordinary-space/scripts/spacing.py src
python3 skills/ordinary-space/scripts/spacing.py --pair 16 24

# The interaction examples, used like a person would. Needs Playwright
node scripts/check-examples.mjs

# A chart at desktop and phone width, light and dark. Needs Playwright
node skills/ordinary-data-viz/scripts/check-chart.mjs chart.html
```

[CONTRIBUTING.md](CONTRIBUTING.md) has the rule schema and the evidence bar for
pull requests.

## Licence

[MIT](LICENSE), © 2026 Board-ly. Some rules adapt MIT licensed work by Emil Kowalski
and Jakub Krehel, see [NOTICE](NOTICE.md). The three values every skill follows come from
the ideas in Benji Taylor's [Family Values](https://benji.org/family-values).

The font files in `components/fonts` are cut from [Allo](https://allo.joshpuckett.me) by Josh Puckett and stay
under the [SIL Open Font License](components/fonts/Allo-OFL.txt).
