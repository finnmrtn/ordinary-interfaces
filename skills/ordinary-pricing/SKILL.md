---
name: ordinary-pricing
description: 'Designs, builds and fixes pricing pages, plan comparison, upgrade screens and paywalls, clearly and without dark patterns.'
argument-hint: '[the page, or a path]'
---

# Pricing

Target: `$ARGUMENTS`

People want to know three things: which one is mine, what will I really pay, and can
I get out.

## Gate: can you explain the difference?

Say in one sentence each who a plan is for. "For one person", "for a team that
shares clients". If two plans get the same sentence, no layout will help. That is a
pricing problem, so say so.

Never invent prices, limits or savings. Ask, or leave a marked gap.

## Pick the shape

| You sell | Shape |
|---|---|
| One plan | One price, what is in it, one button. No table |
| 2 to 4 plans | Columns, smallest first |
| Price by use | A calculator with a real example already filled in |
| Mostly custom | What drives the price and a typical range, then contact |

## The plan

In this order: name, who it is for, price, button, then what is different.

- **Show only the differences** from the plan before: "Everything in Solo, plus". A
  list of 14 ticks says nothing.
- **Three to five lines,** the deciding one first.
- **Limits as numbers:** "5 projects", not "limited projects".
- **Highlight one plan** only if you can say why: "Most teams of 2 to 10 pick this".
- **The full comparison** goes below, as a table with a sticky header.

## The price

| Part | Do |
|---|---|
| Size | The largest text in the plan, with `tabular-nums` (`tabular-numerals`) |
| Period and unit | Right beside it: "per person, per month" |
| Yearly | Show what is charged today: "€96 billed yearly", not only "€8" |
| Tax | Say whether it is included. For consumers in the EU it has to be `[spec]` |
| Switching monthly and yearly | Changes numbers in place, nothing moves (`numbers-in-motion`) |

## Upgrade and paywall

- Appears when someone reaches for the feature, not at random.
- Shows what they get, in their own context: their project, the locked thing.
- **Close is as easy to see as buy.** What they had keeps working.
- Trials: say when it ends, what it will cost, and whether you will remind them.

## Lines not to cross

Hidden fees, a yearly price dressed as monthly, a countdown that restarts, a decoy
plan (`decoy-effect`), pre-ticked extras (`default-effect`), shaming the "no", or a
cancel button that leads to a phone number. They raise this month's number and cost
trust, and several are unlawful in parts of the world. If asked for one, say so and
offer the honest version.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Three identical columns with a glow on the middle | One reason to pick each |
| "Contact us" on every plan | At least one real price |
| Grey crossed-out features | Leave them out |
| Buttons all saying "Get started" | "Start with Team" (`verb-first-buttons`) |
| On a phone, three tall cards to scroll and remember | A plan switch, or differences first |

## Done when

Someone can answer from the page: which plan is mine, what is charged today, what is
charged next time, and how do I cancel.

**Report** the sentence per plan, unclear or missing facts, anything on the list of
lines not to cross, and what is not verified.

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
