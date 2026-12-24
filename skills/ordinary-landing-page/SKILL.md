---
name: ordinary-landing-page
description: 'Designs, builds and fixes landing pages and marketing sites: the message, section order, proof, one bold idea, and avoiding the generic generated look.'
argument-hint: '[the page or product, or a path]'
---

# Landing page

Target: `$ARGUMENTS`

A visitor decides within seconds whether this is for them. The page wins by being
specific.

## Gate: the message comes before the layout

Fill this in from real facts. Ask for what is missing, and never invent numbers,
quotes or customers.

- **Who** it is for, narrow enough that some people are out.
- **What they do today** instead, and what is annoying about it.
- **What changes,** as something you could film.
- **Why believe it:** a number, a name, a demo.

Then the headline test: **could a competitor use it unchanged?** If so, rewrite it.
"Work smarter" fails. "Send the invoice before you leave the client" passes.

## Order follows doubt

| They think | The section |
|---|---|
| What is this? | Headline, one line, the product visible, one action |
| Does it do my thing? | Two to four real uses, each shown |
| How does it work? | The mechanism, ideally something to try |
| Says who? | Named people and specific results |
| What does it cost? | The price, or a plain link to it |
| What if I regret it? | Trial, cancelling, export, data |
| Fine | The same action again, in the same words |

Drop any section whose doubt your visitor does not have.

## One idea

Pick one thing from the subject itself and build the look from it: its material, its
notation, its tools, its history. A bakery has flour, weights and hours. A database
has rows, keys and time. Then:

- **Spend it once,** in the hero or in the demo. Everything else stays quiet.
- **Let the product be the picture.** Something that works beats a screenshot, and a
  screenshot beats an illustration of people with laptops.
- **If the idea would suit any company,** it is decoration. Find another.

To compare ideas, use `ordinary-explore`.

## Values

| Part | Do |
|---|---|
| Headline | Up to about 8 words, largest thing on the page, balanced lines (`text-wrap`) |
| Body | 45 to 75 characters a line (`line-length`) |
| Actions | One main action per view (`fill-one-action`), named by its result |
| First screen | Message, action and product visible at 390×844 without scrolling |
| Rhythm | Sections differ in height, density and layout (`one-spacing-value`) |
| Motion | One moment. Nothing on the first screen waits to appear (`load-animation-on-everything`) |
| Speed | The largest image is in the HTML and not lazy. See `ordinary-ship` |

## The generated look

If three of these are present, start again from the idea (`default-tells`):

| Look for | Instead |
|---|---|
| A small label pill above a centred headline | Start with the headline |
| Three equal cards with an icon each (`three-equal-cards`) | One large example, shown working |
| Purple to blue gradient, glow, glass | A colour from the subject |
| Every section fades up | None does |
| "Trusted by" with invented logos | Leave it out until it is true |
| "Seamless", "powerful", "unlock", "elevate" | What it does, with a number |
| Every section centred (`centred-everything`) | One strong left edge |

## Done when

Someone who has never heard of it can say, after five seconds with the first screen,
what it is, who it is for and what to press. Seen at 390px and 1440px, with images
blocked once.

**Report** the message, the one idea, the claims that still need proof, and what is
not verified.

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
