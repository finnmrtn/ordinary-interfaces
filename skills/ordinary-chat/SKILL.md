---
name: ordinary-chat
description: 'Designs, builds and fixes AI interfaces: assistants, streaming answers, agent steps, tool calls, approvals, sources and failures.'
argument-hint: '[the interface, or a path]'
---

# AI interfaces

Target: `$ARGUMENTS`

The output is slow, unpredictable and sometimes wrong. The interface has to make each
of those easy to live with.

## Gate: is chat the right shape?

| The user | Better than chat |
|---|---|
| does the same thing each time | a button with a good default |
| works on a document or a design | suggestions in place, with accept and reject |
| needs structured input | a form that AI fills in |
| hands over a long task | a task with status, and a result to review |
| does not know what to ask yet | chat |

Many products need the AI beside the work and not a conversation about it.

## While it works

| Time | Show |
|---|---|
| at once | their message, and that it was received |
| from about half a second | what is happening: "Reading 3 files". Never a made-up percentage |
| as text arrives | the text, steadily, without moving what was already read |
| over 10 seconds | steps, elapsed time and Stop |
| minutes | let them leave, and tell them when it is done |

- **Stop is always there,** in the place where Send was, and keeps what was written.
- **Follow new text only while they are at the bottom.** If they scroll up, stay, and
  offer "Jump to latest" (`end-of-list`).
- **Reserve space** for tables and code, so the layout does not jump.
- **Screen readers** hear the finished answer, not each word (`live-regions`).

## Steps and tools

One line per step, in the user's terms: "Searched invoices from March". Details open
on demand. Running, done and failed differ by icon and word (`status-encoding`). When
finished, fold the steps away. The answer matters, the process is there to check.

## Approval

The strongest moment of trust in the product. Show:

1. **Exactly what will happen:** the real diff, recipient, amount or file.
2. **What cannot be undone,** if anything.
3. **Buttons that name it:** "Send to 42 people", "Edit first", "Don't send".

Ask about consequences, not about every small step, or people learn to press yes.
Waiting for the user must not look like loading. Say "Waiting for you".

## Being wrong

- **Sources sit at the claim** they support and open at the exact place.
- **Say when it does not know,** and mark a guess as a guess, in words.
- **Easy to fix:** edit their message, try again, change one part. Trying again keeps
  the earlier answer.
- **Partly failed:** "12 of 15 done", with a retry for those three
  (`error-taxonomy`).
- **Refused or limited:** what it cannot do, and what the user can do now.

## The input

- Grows to about 8 lines, then scrolls. Enter sends, Shift+Enter adds a line, and
  `isComposing` is checked.
- Drafts survive a reload. A failed send puts the text back.
- What it can see is visible and removable: files, selection, page.
- An empty chat offers 3 real tasks from their own context, not "Write a poem".

## What usually goes wrong

| Look for | Fix |
|---|---|
| Sparkle icons and purple gradients | Name the action: "Summarise" |
| Three bouncing dots for 20 seconds | Say what is happening |
| Every answer in a bubble | Bubbles for the user, plain text at a readable width for answers (`line-length`) |
| Copy, like and share under each line | Copy, and the next useful action |
| An error deletes the half-written answer | Keep it, mark it, offer to continue |

## Done when

Tried with a one-word answer, a very long one, Stop halfway, a failed tool, a lost
connection, an approval refused, and a second message sent while it was working.

**Report** the shape and why, how each failure looks, and what is not verified.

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
