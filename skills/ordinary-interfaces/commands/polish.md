---
description: 'Goes over a finished screen: removes what is not needed, then fixes alignment, radius, icons, press states and other small details.'
argument-hint: '[screen or component]'
disable-model-invocation: true
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Polish

`<skill>` is the folder that holds SKILL.md. Installed as a plugin, that is `${CLAUDE_PLUGIN_ROOT}/skills/ordinary-interfaces`.

Target: `$ARGUMENTS`

**Gate.** Is the structure settled? If the layout, hierarchy or states are still
wrong, polish is thrown away with them. Name the problem and the command that owns
it, and stop.

1. **Subtract.** Go through every border, icon, caption, shadow, badge and
   animation, and ask what is lost without it. If nothing is, delete it.
2. **Run the cues in `references/ai-tells.md`** over the files.
3. **Then fix, in this order:**

   | Look for | Rule |
   |---|---|
   | Edges that nearly line up | `align-to-shared-edges` |
   | Padding no larger than the gap inside it | `padding-gap-ratio`, use `space` |
   | The same radius on a card and on what it contains | `concentric-radius` |
   | More than one depth style | `depth-strategy` |
   | Mixed icon sets or stroke weights | `icon-stroke-weight` |
   | Icons that are centred but look off | `icon-optical-balance` |
   | Hover with no pressed state | `hover-without-press` |
   | Numbers that shift as they change | `numbers-in-motion` |

4. **Consider one special moment,** only if everything else is even
   (`references/delight.md`). Suggest it, do not add it unasked.

**Done when** you have compared before and after at the same size, in both themes.

**Report** what was removed first, then a table of before, after and rule id. If
the screen was already fine, say so.
