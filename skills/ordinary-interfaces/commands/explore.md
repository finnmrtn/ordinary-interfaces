---
description: 'Builds two to four genuinely different directions for one piece of UI behind a switcher, then keeps the one the user picks.'
argument-hint: '[what to explore]'
disable-model-invocation: true
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Explore

`<skill>` is the folder that holds SKILL.md. Installed as a plugin, that is `${CLAUDE_PLUGIN_ROOT}/skills/ordinary-interfaces`.

Brief: `$ARGUMENTS`

**Gate.** Is the decision really open? If the user already described what they
want, say so and switch to `build`. Several answers to a settled question waste
everyone's time.

1. **Narrow it to one piece.** State in a sentence what it is, where it lives and
   what it has to do. "The dashboard" is too big. "The summary at the top of the
   dashboard" is right.
2. **Name the directions before building.** Two to four, each with a plain name and
   the axis it moves on: layout, density, tone, or how it is operated. If two
   differ only in colour or wording, they are one direction.
3. **Run `scan`** and build all of them from the project's own tokens and
   components. If the piece exists already, the current version is the first entry,
   unchanged.
4. **Build them on one throwaway route** that production code never imports. Show
   one at a time at full size, with a switcher and arrow keys. Use the same
   realistic content in each, including the longest string you can expect.
5. **Give each the same care.** A rough version loses because it is rough, and that
   teaches nothing about the direction.

**Done when** every direction works, has been looked at in a browser, and can be
reached from the switcher.

**Report** the route, one line per direction on what it is good at and what it
costs, and your recommendation. Then stop and wait for a pick. After the pick,
move only that one into the real code, delete the route and the rest, and offer
`taste` if the user gave a reason.
