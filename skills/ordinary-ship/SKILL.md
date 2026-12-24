---
name: ordinary-ship
description: 'Pre-launch sweep across accessibility, states, forms, speed, phones, content and metadata, ending in one verdict.'
argument-hint: '[app, route or path]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Ship

Target: `$ARGUMENTS`

**Gate.** Launch checks need a running build. Without one, do the code checks, mark
the rest not verified, and do not give a green verdict. This command does not edit
code unless asked.

List the routes that matter, starting with the one that earns the money or the
trust. Go through every lane for each.

| Lane | Check |
|---|---|
| **Gates** | Run `ordinary-a11y` |
| **States** | Slow network, failed request, empty account, signed out, no permission, a wrong URL |
| **Forms** | Submits by Enter, keeps input after an error, cannot be sent twice, autofill and paste work, right keyboard on phones |
| **Speed** | LCP 2.5s, INP 200ms, CLS 0.1 or better at the 75th percentile (`references/performance.md`) |
| **Phone** | A real one if possible: safe areas, keyboard over inputs, no sideways scroll, no stuck hover |
| **Themes** | Both, plus no flash of the wrong one on load |
| **Motion** | Reduced motion on, and every open and close interrupted halfway |
| **Leftovers** | Placeholder text, test data, dead links, `console.log`, debug routes, TODOs people can see |
| **Metadata** | Title and description per page, share image, favicon, language attribute, robots setting that is right for production |

Never submit real payments, send real messages or delete real data to test a flow.
Ask for a test account.

**Report** the verdict first: **Hold** or **Go**. Then blockers, then the things to
fix this week, then what was not verified. Each one has a location and a fix.
Blockers are failed gates, lost data, a broken main task and exposed test content.
Nothing else is.

**Done when** every lane has a result for every listed route.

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
