---
description: 'Pre-launch sweep across accessibility, states, forms, speed, phones, content and metadata, ending in one verdict.'
argument-hint: '[app, route or path]'
disable-model-invocation: true
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Ship

`<skill>` is the folder that holds SKILL.md. Installed as a plugin, that is `${CLAUDE_PLUGIN_ROOT}/skills/ordinary-interfaces`.

Target: `$ARGUMENTS`

**Gate.** Launch checks need a running build. Without one, do the code checks, mark
the rest not verified, and do not give a green verdict. This command does not edit
code unless asked.

List the routes that matter, starting with the one that earns the money or the
trust. Go through every lane for each.

| Lane | Check |
|---|---|
| **Gates** | Run `a11y` |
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
