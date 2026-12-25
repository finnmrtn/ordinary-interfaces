---
name: ordinary-navigation
description: 'Designs, builds and fixes navigation: structure, labels, tab bars, sidebars, menus, breadcrumbs, where a plus or search button belongs, where you are, and how it changes between phone and desktop. Use when people cannot find things.'
argument-hint: '[the navigation, or a path]'
---

# Navigation

Target: `$ARGUMENTS`

Navigation answers three questions: where am I, where can I go, how do I get back.

## Gate: is it the structure?

If things are named or grouped badly, a better sidebar will not help. Test the
structure as plain text first:

1. Write the full list of places as an indented outline, without any design.
2. Take the five most common tasks. For each, could someone who has never seen the
   product pick the right first word?
3. Any miss is a naming or grouping problem. Fix that before the component.

## Group and name

- **Group by what people come to do,** not by how the team or database is split.
- **Nouns for places, verbs for actions.** "Invoices" is a place. "New invoice" is a
  button and does not belong in the list.
- **No bins.** "Resources", "More" and "Tools" hide things. If something has no
  group, it may not need a top-level place.
- **Two levels.** A third belongs on the page itself.
- **Use the words your users use,** and use them everywhere (`consistent-vocabulary`,
  `jakobs-law`).

## Pick the pattern

| Places | Phone | Desktop |
|---|---|---|
| 2 to 5 | tab bar with labels | top bar or sidebar |
| 6 to 12 | tab bar with the 4 most used, plus one for the rest | sidebar, grouped (`chunking`) |
| more than 12 | the same | sidebar with sections and a command menu (`ordinary-search`) |
| content site | menu button, main action still visible | top bar |

The number is only the start. A shop, a map and a chat with four places each need
different navigation, and so does an app where people create something all day. Before
building for a phone, name the kind of app, the number of places and the one action
that has to stay in reach, then look the pattern up in `references/app-patterns.md`:
plus in the middle, beside the bar, above it or in the header, search on its own, a
strip for what is running, or no bar at all.

Hiding everything behind a menu button on desktop costs people an extra step and
hides what the product can do. Use it only when there is no room.

## Values

| Part | Do |
|---|---|
| Where I am | Marked by two things, such as weight and a background, never colour alone (`red-green-color-blindness`), with `aria-current="page"` |
| Targets | 44px high on touch, whole row clickable (`touch-target`) |
| Labels | Always visible. Icons alone only where a label appears on focus and hover, and never on touch |
| Sidebar | 220 to 280px `[convention]`, the same surface as the page (`surface-elevation`) |
| Icons | One set, or none. Skip them if they only decorate (`icon-restraint`) |
| Counts | Only for things that need the user. Reserve their space |
| Switching | Instant. No sliding pages for something done all day (`animation-necessity`) |

## Across widths

One structure, three forms: tab bar, narrow rail, full sidebar. Order and names stay
the same in each. Switch where the content gets squeezed, not at a device name
(`content-breakpoints`). A tab bar stays above the home indicator, and hides when the
keyboard opens.

## Getting back

- Back returns to the same scroll position, filters and open tab.
- Every place has a URL. A shared link opens the thing, not the home page.
- Breadcrumbs help from the third level on. They show the structure, not the history.
- Each phone tab keeps its own history. Tapping the active tab goes to its top.

## What usually goes wrong

| Look for | Fix |
|---|---|
| `<div onClick>` or `router.push` on a button for a link | A real `<a>`, so it opens in a new tab |
| Active state set by exact path, lost on child pages | Match the section |
| Settings, profile and help mixed with the main places | Put them at the end, apart |
| No skip link before a long sidebar | "Skip to content" as the first focusable item |
| A sidebar that forgets it was collapsed | Remember it |
| The first item is "Home" and holds nothing | Start on the most used place |

## Done when

Each of the five tasks starts with an obvious first choice, you can always tell where
you are in greyscale, and the whole thing works with Tab and Enter at 320px.

**Report** the outline before and after, renamed items, the pattern per width, and
what is not verified. Names you changed on a guess need checking with real users.

## Shared by every ordinary skill

- **Three values:** show only what this moment needs. Nothing jumps: what stays on
  screen travels to its new place. Daily things stay quiet, delight is for rare moments.
- **What wins:** WCAG, then what the user or `DESIGN.md` decided, then the project's
  own tokens, then the values here. Never add a second system to fix one value.
- **Evidence:** `[spec]` is required, `[measured]` has a source, `[convention]` is a
  default, and so is any number without a tag.
- **An id in brackets,** such as (`touch-target`), is a rule. `ordinary-rule` looks it up.
- **Paths** start in this skill's folder, `${CLAUDE_SKILL_DIR}`, and `../` is the
  skill next door. If it is not installed, do the step without it and say so.
- **Before calling it done:** text at 4.5:1, targets of at least 24px, visible focus,
  nothing by colour alone, usable at 320px. Look at it running, or say you could not.
