# Contributing

The whole value of this skill is that its numbers are checked. A pull request
that adds a plausible-sounding value without a source makes the skill worse, even
if the value is right. So the bar here is about **evidence**, not style.

## The one rule

**Every number carries an evidence grade, and the grade has to be honest.**

| Tag | Means | You need |
|---|---|---|
| `[spec]` | Normative: WCAG 2.2, ISO, OpenType, a platform HIG minimum | The clause or SC number |
| `[measured]` | From a study | The study, the year, and the sample where the sample matters |
| `[convention]` | Industry practice with no primary source | Say so plainly. Do not dress it up |

Laundering a `[convention]` into a `[spec]` is the failure mode this project
exists to avoid. The 8pt grid and the 1.5× padding ratio are conventions with
good reasoning, not perceptual facts.

## Adding or changing a rule

1. **Find the right file.** Every rule file belongs to one skill:
   `skills/<skill>/references/`. `skills/ordinary-rule/RULE_INDEX.md` shows which.
   A new file needs an owner, so open an issue first.

2. **Follow the schema.** Every rule is one `##` block, in this order:

   ```markdown
   ## `rule-id`: Human Name · **critical** `[spec]`

   > The ruling. One line, quotable, no hedging.

   **Numbers.** Source, year, then the values, as a table when there is more than one.

   **Why it holds.** The mechanism, with a primary citation.

   **Where it doesn't.** The real exemptions. A rule with no exemptions is
   usually a rule that has not been used yet.

   **In code.** Concrete values, tokens, or a snippet.
   ```

   `· **critical**` marks a gate. There are ten; adding an eleventh is a
   discussion, not a PR.

3. **Cite the primary source.** Not a blog post that paraphrases the study. If
   you cannot reach the primary source, grade it `[convention]` and say where you
   found it.

4. **Regenerate the index.** `RULE_INDEX.md` is generated from the rule
   headings. CI fails on drift:

   ```bash
   python3 scripts/build-index.py
   ```

5. **Measure anything you claim about contrast.**

   ```bash
   python3 skills/ordinary-contrast/scripts/contrast.py "#767676" "#fff"
   ```

## Skills and guides

A skill does one job. It opens with a **Gate** that can end it early, uses tables and
exact values where a decision is needed, says when it is **Done**, and reports what it
could not verify. Keep it under 950 words and move detail to `references/`. Add it to
the router in `skills/ordinary/SKILL.md` and to `README.md`.

A new surface skill has to answer a question the existing ones do not. "Calendar"
does. "Admin dashboard" does not.

An interaction skill does one thing that people ask for by name, such as a morph. It needs
`examples/<name>.html` without a library, and a test in `scripts/check-examples.mjs`.

A guide is a reference file without rule ids. It holds judgement. A threshold in a
guide belongs in a rule instead, or carries its grade.

Run `python3 scripts/check.py` before you push. A mistake that turns up twice becomes
a check there.

## Changing the scripts

The three scripts are dependency-free, read-only, and target the Python 3 that
ships with macOS and Ubuntu. Keep all three properties. No `pip install`, no
writes outside the file the user named, no `python3.12`-only syntax.

## What gets rejected

- A number with no source, or a source that is someone else's summary.
- Copied text from another skill, dataset, or documentation set. The facts are
  free; the expression is not. Write it in this schema, in your own words.
- Aesthetic direction. "Use more whitespace, it feels premium" is
  not a rule. Judgement goes in a guide, and only when it helps someone decide.
- A rule that only restates a neighbouring rule with different words. Cross-
  reference instead.

## Checklist before opening a PR

- [ ] Every new number has a grade and a source
- [ ] The rule follows the five-part schema
- [ ] `build-index.py` re-run, diff committed
- [ ] Contrast claims produced by `contrast.py`, not by eye
- [ ] `SKILL.md` routing updated if you touched which file covers what

## Reporting instead of fixing

A wrong number is worth an issue even without a fix. Use the **Rule correction**
template and paste the source you have. That is the most useful issue this
repository can receive.
