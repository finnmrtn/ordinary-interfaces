---
description: 'Fixes typography: scale, line length, line height, weight, wrapping, truncation and numerals.'
argument-hint: '[file, component or path]'
disable-model-invocation: true
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Type

`<skill>` is the folder that holds SKILL.md. Installed as a plugin, that is `${CLAUDE_PLUGIN_ROOT}/skills/ordinary-interfaces`.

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
