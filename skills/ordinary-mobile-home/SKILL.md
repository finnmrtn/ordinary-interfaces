---
name: ordinary-mobile-home
description: 'Designs, builds and fixes the home screen of a phone app: what leads, how it changes with the moment, thumb reach, cards versus lists, and iOS and Android conventions.'
argument-hint: '[the app or screen, or a path]'
---

# Mobile home screen

Target: `$ARGUMENTS`

People open it many times a day for a few seconds. A good home screen has already
worked out why.

## Gate: why are they opening it right now?

List the three most common reasons with a share for each, even if it is a guess you
mark as a guess. If one is above half, the home screen **is** that thing: a map, a
camera, a timer, a chat list. Do not build a hub in front of it.

## Pick the shape

| The app is for | Shape | Leads with |
|---|---|---|
| one repeated action | **Tool** | the action itself, ready to use |
| something in progress | **Status** | the current thing and its next step |
| planning a day | **Today** | what is next, then what is later |
| new content each visit | **Feed** | the newest or most relevant item |
| several equal jobs | **Hub** | the last used one, then the others |

Choose Hub last. It is what appears when nobody decided.

## It changes with the moment

Design the top of the screen for each of these. The lead changes, and the positions
below it stay put, so people keep their habits.

| Moment | The lead is |
|---|---|
| First day | one step that gives the app something to show |
| Usual day | the next thing to do |
| Something needs them | the problem, and the button that solves it |
| All done | say so, calmly, and offer nothing |
| Offline | the last known state with its time (`offline-stale`) |

## Layout

- **The lead takes the top 40% and holds one action.** The first screen contains
  something to do without scrolling.
- **The main action sits in thumb reach,** in the lower half or in the bar.
- **One or two sections below,** each with a short list and a way to see all.
- **A list beats cards** when items are alike. Use a card when an item has its own
  picture and action.
- **At most one row that scrolls sideways,** with part of the next item showing
  (`progressive-disclosure-cue`).
- **Three to five tabs.** See `ordinary-navigation`.

## Values

| Part | Do |
|---|---|
| Targets | 44pt on iOS, 48dp on Android, however small the sign is. Two never overlap (`touch-target`) |
| Side margin | 16 to 20pt, the same for everything (`align-to-shared-edges`) |
| Greeting | Small, or none. It is never the largest text |
| Text | System text styles, so it grows with the user's setting (`wcag-typography`) |
| Press | Visible on touch down (`hover-without-press`) |
| Opening | Show the last content at once and refresh in place. No splash animation |

Platform differences are in `references/native-mobile.md`.

## What usually goes wrong

| Look for | Fix |
|---|---|
| "Good morning, Anna" and an avatar on top | Give the space to the lead |
| A grid of six equal feature tiles | Those are tabs or a search, not a home |
| Stats nobody acts on | Cut them, or attach the action |
| A promotion above the user's own content | Below it, and dismissible for good |
| A floating button over the last list item | Bottom padding as tall as the button |
| The screen reorders while someone reaches for it | Update only on open or on pull |

## Done when

Each of the five moments has been seen at the smallest supported phone and at the
largest text size, and the top reason to open the app takes one tap.

**Report** the reasons with their shares, the shape, the lead for each moment, and
what is not verified, such as reach on a real phone. Movement between home and
detail belongs to `ordinary-mobile-motion`.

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
