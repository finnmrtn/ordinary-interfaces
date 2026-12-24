---
name: ordinary-theme-switch
description: 'Adds a light, dark and system switch without a flash on load or colours fading one by one. Use ordinary-color for the colours themselves.'
argument-hint: '[the site or app]'
---

# Theme switch

Target: `$ARGUMENTS`

**Gate.** Both themes have to exist and pass contrast. If dark is only inverted, start
with `ordinary-color`.

**Start from `examples/theme-switch.html`.** It works without a library. Take its
behaviour, and use the project's own component library, tokens and words. Its looks are
only a placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Build it

1. **Three choices:** System, Light, Dark. System is the default, and it follows later
   changes too.
2. **Set it before the first paint:** a tiny blocking script in `<head>` reads the saved
   choice. In a framework it goes before the app starts, or the choice comes from a
   cookie and the server.
3. **`color-scheme` on the root.** Scrollbars, inputs and `light-dark()` follow.
4. **Turn transitions off for the flip** (`theme-switch-suppression`). Otherwise
   borders, text and surfaces arrive at different times.
5. **Tell other tabs** with the `storage` event.
6. **Update `theme-color`** for the browser bar.

| Also has a theme | Do |
|---|---|
| Photos | leave them |
| Logos and drawings | use `currentColor`, or a second file |
| Charts, code, maps | their own dark colours |
| Embeds, emails | cannot follow. Give them a surface |

## What usually goes wrong

| Look for | Fix |
|---|---|
| A white flash on reload | The script runs too late. It is a module, or deferred |
| Hydration warnings | Render the switch after mount, with its space reserved |
| A sun icon nobody understands | Name it: "Theme: dark" |
| Storage is blocked | `try`, and carry on with System |

**Done when** reloaded in each choice without a flash, switched five times quickly,
changed in the system while open, and used in two tabs.

**Report** what you built, how to try it, and what is not verified.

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
