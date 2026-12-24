---
name: ordinary-upload
description: 'Designs, builds and fixes file upload: choosing, dropping, camera, limits, progress, several files, failures and what happens next.'
argument-hint: '[where files are added]'
---

# Upload

Target: `$ARGUMENTS`

**Gate.** Is a file needed at all? A link, a pasted text or a photo from the camera may
be easier. Know which formats and sizes the server really accepts before you promise
anything.

## Build it

1. **A button first.** A real `<input type="file">` behind it. The drop area is an
   extra, and phones have none.
2. **Say the limits before choosing:** "PDF or JPG, up to 20 MB".
3. **Take files everywhere they may be dropped,** pasted ones too. Show the target only
   while a file is dragged over the page.
4. **Check type and size at once,** in the browser, and again on the server.
5. **Start immediately.** Let people fill in the rest meanwhile.
6. **One row per file:** name, size, progress, cancel. A small picture if it is one.
7. **After it, show the thing itself,** with replace and remove.

| Time | Show |
|---|---|
| under a second | only the result |
| longer | real percent, from bytes sent |
| sent, still working | "Checking the file", not a bar stuck at 100% |
| big files | send in parts, so a lost connection continues |

## When it fails

- **The others carry on.** One bad file does not stop nine good ones.
- **Say which file, why, and what to do:** "Scan.tiff is not supported. Save it as PDF
  or JPG."
- **Try again** without choosing the file again.
- **Leaving the page** while it runs asks first, or it goes on in the background.

## What usually goes wrong

| Look for | Fix |
|---|---|
| `accept` is the only check | It is a hint. People can get around it |
| A photo lies on its side, or is HEIC | Convert it, or say so |
| Same file twice does nothing | Reset the input after choosing |
| Drop area without keyboard access | The button does everything |
| Location stays in shared photos | Remove it on the server |

**Done when** tested with a huge file, a wrong type, zero bytes, twenty at once, a name
of 200 characters, and a connection that drops.

**Report** the limits you found, what happens to failures, and what is not verified.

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
