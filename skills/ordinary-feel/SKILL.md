---
name: ordinary-feel
description: 'Finds out why an interaction feels slow, stiff, jumpy or cheap, by recording it frame by frame, and fixes the one cause. Use for it feels off about something that already works.'
argument-hint: '[the interaction, and what feels wrong]'
---

# Why does it feel off?

Target: `$ARGUMENTS`

**Gate.** Does it work at all? Fix that first. Does it need motion at all?
`ordinary-motion` decides that. This skill is for something that works and still feels
wrong.

## 1. Record it

Words like "janky" cover five different faults. Get numbers before you change anything.
Run this while you use it in a real browser:

```js
const el = document.querySelector('…'), log = []; let t0 = performance.now();
(function f(t) { const r = el.getBoundingClientRect();
  log.push([Math.round(t - t0), Math.round(r.x), Math.round(r.y), Math.round(r.width)]);
  t - t0 < 1500 ? requestAnimationFrame(f) : console.table(log); })(t0);
```

Take it four times: once normally, twice quickly in a row, interrupted halfway, and with
the processor slowed 4x. Then take screenshots at three points in the middle.

## 2. Read it

| In the log | What people feel | Cause |
|---|---|---|
| Nothing for 100ms after the press | slow | It waits for the network, a delay, or `click` where `pointerdown` would do |
| Starts slowly, most of the way at the end | heavy | `ease-in`. Things that arrive need `ease-out` |
| A leap in one frame, at a change of direction | jumpy | Keyframes, or a start value that was read from the goal and not from the screen |
| Direction is right, but the speed drops to zero on release | stiff | A fixed curve after a drag. Hand the speed to a spring |
| It lands dead still after a throw or a drop | lifeless | The calm spring used for a landing. Give this one a single small overshoot (`spring-physics`) |
| Same length for 20px and 600px | mechanical | One duration for all. Far may take longer, or use a spring |
| Gaps over 32ms between frames | stutters | Layout or paint per frame. Move `transform` and `opacity` only |
| A step of 1 to 4px on the last frame | cheap | Both ends differ in border, padding or radius |
| Numbers are clean and it still feels wrong | busy | Too much moves. Keep the one thing that explains the change |

## 3. Change one thing

1. **Say the cause in one sentence,** with the line from the log.
2. **Change only that,** and record again. Two changes at once teach nothing.
3. **Compare old and new side by side,** ten uses each. What charms once can annoy at
   ten.
4. **Stop when the log is clean.** Then ask a person. Feel is theirs to judge.

**Done when** the new recording shows the fault is gone in all four takes, and nothing
else changed.

**Report** the cause, the numbers before and after, what you changed, and what only a
hand on a real device can tell.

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
