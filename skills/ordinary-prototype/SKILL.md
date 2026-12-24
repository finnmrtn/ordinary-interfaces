---
name: ordinary-prototype
description: 'Builds a quick, throwaway working prototype to answer one question, real enough to try on a person, with invented data and no backend.'
argument-hint: '[the question it should answer]'
---

# Prototype

Target: `$ARGUMENTS`

**Gate.** What do you want to know? "Will people find the filter?" is a question. "See
how it looks" is `ordinary-explore`. If the answer is already clear, build it properly
with `ordinary-build`.

## How real?

| Question | Make real | Leave fake |
|---|---|---|
| Do they understand it? | words, order, content | everything behind it |
| Can they do it? | the path, the errors | saving, accounts |
| Does it feel right? | timing, gestures, on the device | the content |
| Is it possible at all? | the risky technical part | the looks |

## Build it

1. **Write the question on top** of the file, and what result would change your mind.
2. **One path, all the way through.** The other buttons say "Not in this prototype".
3. **Believable content.** Real names, uneven numbers, one very long entry, one thing
   missing. No "Lorem ipsum".
4. **Data in one file,** state in memory. A reload starts over, which helps between two
   people.
5. **Build in a delay** where the real one would be slow, and one failure.
6. **Use the project's components** if they are at hand. Do not make new ones.
7. **Keep it outside the product:** own route or folder, marked as a prototype, no real
   customer data.

## Try it out

Give a task, not a tour: "You want to move Friday's appointment". Then be quiet. Write
down where they stop, what they press first, and what they say.

Five people from one group show most of the big problems, and no percentages. That
number comes from Nielsen and Landauer, 1993 `[measured]`, and later studies found that
it varies a lot.

**Done when** someone who has never seen it can do the task without your help, or you
know where they fail.

**Report** the question, how to open it, what is fake, and a task to try. Afterwards:
the answer, and then delete it. Prototype code does not move into the product.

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
