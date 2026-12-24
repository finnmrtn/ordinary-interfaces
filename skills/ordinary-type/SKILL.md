---
name: ordinary-type
description: 'Fixes typography: scale, line length, line height, weight, wrapping, truncation and numerals.'
argument-hint: '[file, component or path]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Type

Target: `$ARGUMENTS`

**Gate.** Count the sizes and weights in use before adding one. The usual fix is
fewer sizes, not a better one.

1. **Scan,** then read `references/typography.md`.
2. **List the text roles** on the screen (title, body, label, caption, data) and
   the size, weight and line height each really uses. Two roles that look the same
   should be one. One role with three sizes is the finding.
3. **Search for these:**

   | Look for | Rule |
   |---|---|
   | Paragraphs with no `max-width` | `line-length` |
   | One line height for headings and body | `line-height` |
   | Neighbouring levels one weight step apart | `font-weight-contrast` |
   | Counters, prices or table figures without `tabular-nums` | `tabular-numerals` |
   | Inputs under 16px on phones | `ios-input-zoom` |
   | Bold or italic with no loaded face | `font-synthesis` |
   | Headings that leave one word on the last line | `text-wrap` |
   | Ellipsis with no way to read the full text | `overflow-pressure` |

4. **Fix the token or shared component,** not the single use.
5. **Test** with the longest real string and at 200% text zoom (`wcag-typography`).

**Done when** each role has one definition and nothing clips at 200%.

**Report** a table of role, before, after and rule id. Leave font choice alone
unless asked.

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
