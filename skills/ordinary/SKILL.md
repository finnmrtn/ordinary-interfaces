---
name: ordinary
description: 'Finds the right Ordinary Interfaces skill for an interface task and runs it. Use when it is unclear which skill fits, when a task covers several surfaces, or when someone says a screen feels off without saying why.'
argument-hint: '[what you are working on]'
---

# Find the skill

Request: `$ARGUMENTS`

You route. You pick one skill, say why in a sentence, and run it. You hold no design
rules, so never answer from here.

**With no request,** ask one question: "What are you working on, and what is wrong
with it?" Do not print the whole list.

## 1. Is it one specific interaction?

If they name one of these, take it, even when it sits on a larger screen.

| They mention | Skill |
|---|---|
| "The button should become the panel", a card opening into a page | `ordinary-morph` |
| A counter, price or total that changes | `ordinary-number` |
| An icon that changes after a press | `ordinary-icon-swap` |
| Tabs or a segmented control that slides | `ordinary-pill` |
| An accordion, expanding rows | `ordinary-collapse` |
| Things that move while scrolling, pinned steps | `ordinary-scroll` |
| Dragging a bottom sheet | `ordinary-sheet` |
| Swiping a row to archive or delete | `ordinary-swipe` |
| Dragging things into an order | `ordinary-reorder` |
| A divider between two panels | `ordinary-split` |
| Toasts piling up | `ordinary-toast-stack` |
| Hints on hover | `ordinary-tooltip` |
| Holding a button for something final | `ordinary-hold` |
| Deleting without asking first | `ordinary-undo` |
| Keyboard shortcuts | `ordinary-shortcuts` |
| Autocomplete, a searchable select | `ordinary-combobox` |
| A six-digit code | `ordinary-code-input` |
| A dark mode toggle, a flash on load | `ordinary-theme-switch` |
| A skeleton, a loading state that jumps | `ordinary-skeleton` |

Two of them at once, or none of them quite: `ordinary-motion` for movement,
`ordinary-dialog` for overlays.

## 2. Is there a surface?

A surface skill knows the problem that surface has to solve. Prefer it over
everything below.

| They mention | Skill |
|---|---|
| Metrics, KPIs, an overview, an admin start page, several charts | `ordinary-dashboard` |
| One chart, graph, plot or infographic, "show this data" | `ordinary-data-viz` |
| Rows, columns, sorting, bulk actions, an admin list | `ordinary-data-table` |
| Sidebar, tabs, menu, breadcrumbs, "people cannot find things" | `ordinary-navigation` |
| The first screen of a phone app, a feed, a today view | `ordinary-mobile-home` |
| Sign-up, first run, a tour, permissions, an empty account | `ordinary-onboarding` |
| Inputs, validation, a wizard, a checkout | `ordinary-forms` |
| Preferences, account, a page of toggles, a danger zone | `ordinary-settings` |
| A marketing site, a hero, a launch page | `ordinary-landing-page` |
| Plans, tiers, an upgrade screen, a paywall | `ordinary-pricing` |
| Search, filters, results, a command menu | `ordinary-search` |
| A modal, sheet, popover, menu or toast | `ordinary-dialog` |
| An assistant, streaming answers, agent steps, approvals | `ordinary-chat` |
| The page of one thing: a customer, an order, a ticket | `ordinary-detail-page` |
| Dates, a date picker, booking a slot, time zones | `ordinary-calendar` |
| Push, badges, an inbox of updates | `ordinary-notifications` |
| Adding files or photos | `ordinary-upload` |
| An email the product sends | `ordinary-email` |

## 3. Neither? Go by the job

| They say | Skill |
|---|---|
| "I don't know what it should look like" | `ordinary-explore` |
| "Too many steps", several screens for one task | `ordinary-flow` |
| "Let me try it out first", a question to test | `ordinary-prototype` |
| "Build this", and no surface fits | `ordinary-build` |
| A new project, "the basics", basic UI rules | `ordinary-base` |
| "Make it look like the Figma file" | `ordinary-match` |
| Hard-coded values, setting up tokens | `ordinary-tokens` |
| "We have five different buttons" | `ordinary-unify` |
| "It feels slow", "janky", "animate this" | `ordinary-motion`, or `ordinary-mobile-motion` for SwiftUI |
| "Hard to read", "the text looks off" | `ordinary-type` |
| "The colours are wrong", "dark mode" | `ordinary-color` |
| "What if there is no data?", "it broke with a long name" | `ordinary-states` |
| "The wording is off" | `ordinary-copy` |
| "It looks generic", "almost there" | `ordinary-polish` |
| "Broken on a phone", any width | `ordinary-responsive` |
| "In Arabic", for touch, for print, for another platform | `ordinary-adapt` |
| "Is this any good?" | `ordinary-review` |
| "Is this accessible?" | `ordinary-a11y` |
| "We launch tomorrow" | `ordinary-ship` |
| "You keep doing that" | `ordinary-taste` |
| One number or colour pair | `ordinary-rule`, `ordinary-contrast`, `ordinary-space` |
| "What does this project already use?" | `ordinary-scan` |

"It feels off" is `ordinary-review`. Its worst finding names the next skill.

## 4. Run it

- **Say it first:** "Using `ordinary-dashboard`, because this is the page people open to see
  how things are going."
- **Then start that skill** with the user's request, or read `../<name>/SKILL.md` and
  follow it if your tool cannot start skills. If it is not installed, give
  the command and stop: `npx skills add finnmrtn/ordinary-interfaces --skill <name>`.
- **Two surfaces on one screen:** start with the one that holds the main task. A
  dashboard with a table in it is a dashboard first.
- **A whole product:** `ordinary-navigation`, then its most used surface, then `ordinary-states`, then
  `ordinary-review`. One at a time, with a stop between them.

**Done when** exactly one skill is running.
