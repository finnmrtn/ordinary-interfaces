#!/usr/bin/env python3
"""Everything CI checks, runnable locally. No dependencies, no writes left behind.

    python3 scripts/check.py          # report
    python3 scripts/check.py --fix    # regenerate the derived files in place

Checks:
  1. every script compiles
  2. RULE_INDEX.md matches the reference files it is generated from
  3. contrast.py still agrees with the two values WCAG margins hinge on
  4. spacing.py keeps its threshold and its axis rule
  5. every skill has a gate, an end, a size limit and a place in the router
  6. every file, rule id, skill and count the text points at exists
  7. no skill depends on anything outside this repository
  8. every rule of `ordinary check` finds its bad examples and leaves the good ones alone
"""
import os
import py_compile
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKILLS = ROOT / "skills"
RULE, CONTRAST, SPACE = (SKILLS / f"ordinary-{n}" for n in ("rule", "contrast", "space"))
FIX = "--fix" in sys.argv
fails = []
NOT_RULES = {"sans-serif"}


def report(ok, label, detail=""):
    print(f"  {'ok  ' if ok else 'FAIL'}  {label}{'  ' + detail if detail else ''}")
    if not ok:
        fails.append(label)


print("compiles")
for script in sorted(ROOT.glob("**/*.py")):
    try:
        py_compile.compile(str(script), doraise=True, cfile=str(script) + "c")
        report(True, script.relative_to(ROOT).as_posix())
    except py_compile.PyCompileError as exc:
        report(False, script.relative_to(ROOT).as_posix(), str(exc).splitlines()[-1])
    finally:
        Path(str(script) + "c").unlink(missing_ok=True)

print("\nRULE_INDEX.md is current")
for generator, target in (
    (ROOT / "scripts" / "build-index.py", RULE / "RULE_INDEX.md"),
):
    before = target.read_text()
    result = subprocess.run(
        [sys.executable, str(generator)], cwd=ROOT, capture_output=True, text=True
    )
    name = target.relative_to(ROOT).as_posix()
    if result.returncode != 0:
        report(False, name, f"{generator.name} exited {result.returncode}: {result.stderr.strip()}")
        continue
    after = target.read_text()
    if before == after:
        report(True, name, result.stdout.strip())
    elif FIX:
        report(True, name, "regenerated")
    else:
        target.write_text(before)
        report(False, name, f"stale, run `python3 {generator.relative_to(ROOT).as_posix()}`")

print("\ncontrast.py")
# #777777 on white computes to 4.478 and fails AA; #767676 computes to 4.542 and
# passes. One hex digit apart. contrast.py exits 1 when AA normal text fails, so
# both the verdict line and the exit code are checked here. The rule text in
# references/color.md quotes these two values, and a refactor that moved them
# would make that rule wrong.
for fg, ratio, expect_pass in (("#777777", "4.48", False), ("#767676", "4.54", True)):
    out = subprocess.run(
        [sys.executable, str(CONTRAST / "scripts" / "contrast.py"), fg, "#ffffff"],
        capture_output=True, text=True,
    )
    verdict = next(
        (line for line in out.stdout.splitlines() if "AA  normal text" in line), ""
    )
    ok = (
        f"ratio {ratio}:1" in out.stdout
        and verdict.strip().endswith("PASS" if expect_pass else "FAIL")
        and out.returncode == (0 if expect_pass else 1)
    )
    report(
        ok,
        f"{fg} on #ffffff {'passes' if expect_pass else 'fails'} AA normal text",
        verdict.strip() or out.stderr.strip(),
    )

print("\nspacing.py")
# padding-gap-ratio is >=1.5x, so 24px padding against a 16px gap is the exact
# boundary and must pass, while the 16/24 inversion must fail. references/
# spacing-layout.md quotes both ("a 16px gutter wants >=24px card padding"), so
# a change that moved the threshold would make that rule wrong. The exit code
# carries the verdict, as it does for contrast.py.
for padding, gap, expect_pass in ((24, 16, True), (16, 24, False), (32, 16, True)):
    out = subprocess.run(
        [sys.executable, str(SPACE / "scripts" / "spacing.py"), "--pair", str(padding), str(gap)],
        capture_output=True, text=True,
    )
    first = out.stdout.splitlines()[0] if out.stdout else out.stderr.strip()
    ok = out.returncode == (0 if expect_pass else 1) and (
        ("FAIL" not in first) if expect_pass else ("FAIL" in first)
    )
    report(ok, f"padding {padding}px against gap {gap}px "
               f"{'meets' if expect_pass else 'misses'} 1.5x", first)

# The axis rule: a gap on a flex row separates nothing vertically, so a tall
# container with a wide gap must not be reported on the y axis. This is what
# kept the check from flagging most of a real codebase.
probe = ROOT / "scripts" / ".spacing-probe.tsx"
probe.write_text('<div className="px-1 py-8 flex gap-6" />\n')
try:
    out = subprocess.run(
        [sys.executable, str(SPACE / "scripts" / "spacing.py"), str(probe)],
        capture_output=True, text=True,
    )
    report("x-axis" in out.stdout and "y-axis" not in out.stdout,
           "a flex row's gap is checked on x only",
           "1 pair on a known axis" if "y-axis" not in out.stdout else "y-axis reported")
finally:
    probe.unlink(missing_ok=True)

print("\nskills")
MEASURE = {"ordinary-scan", "ordinary-rule", "ordinary-contrast", "ordinary-space"}
ROUTER = SKILLS / "ordinary" / "SKILL.md"
MAX_WORDS = 950  # one skill, one job. Detail goes to references/
skills = {p.parent.name: p.read_text() for p in sorted(SKILLS.glob("*/SKILL.md"))}
routed = set(re.findall(r"`(ordinary-[a-z0-9-]+)`", skills["ordinary"]))
readme = (ROOT / "README.md").read_text()
shared, problems = set(), []
for name, text in skills.items():
    front = text.split("---\n", 2)[1]
    description = re.search(r"^description: '(.*)'$", front, re.M)
    if not description:
        problems.append(f"{name}: no quoted description")
    elif len(description[1]) > 260:
        problems.append(f"{name}: description is {len(description[1])} characters, 260 at most")
    if len(text.split()) > MAX_WORDS:
        problems.append(f"{name}: {len(text.split())} words, {MAX_WORDS} at most")
    if name == "ordinary":
        continue
    if name not in routed:
        problems.append(f"{name}: the router does not know it")
    if f"`{name}`" not in readme:
        problems.append(f"{name}: not in README.md")
    shared.add(text.partition("## Shared by every ordinary skill")[2])
    if name not in MEASURE:
        if "**Gate.**" not in text and "## Gate" not in text:
            problems.append(f"{name}: no gate")
        if "**Done when**" not in text and "## Done when" not in text:
            problems.append(f"{name}: no end")
if len(shared) != 1 or "" in shared:
    problems.append("the shared section differs between skills")
report(not problems, f"{len(skills)} skills complete, short and routed", "; ".join(problems))

print("\nreferences")
docs = [*SKILLS.glob("*/SKILL.md"), *SKILLS.glob("*/references/*.md")]
files = {p.name: p for p in SKILLS.glob("*/references/*.md")}
ids, problems = {}, []
for ref in files.values():
    for rid in re.findall(r"^## `([a-z0-9-]+)`", ref.read_text(), re.M):
        ids.setdefault(rid, []).append(ref.name)
problems += [f"{rid} defined in {where}" for rid, where in ids.items() if len(where) > 1]
for doc in docs:
    text, home = doc.read_text(), SKILLS / doc.relative_to(SKILLS).parts[0]
    here = doc.relative_to(SKILLS).as_posix()
    for path in set(re.findall(r"(?:\.\./[\w-]+/)?(?:references|examples|scripts)/[\w-]+\.(?:md|py|swift|mjs|html)|\.\./[\w-]+/SKILL\.md", text)):
        if not (home / path).resolve().is_file():
            problems.append(f"{here}: no {path}")
    for path in set(re.findall(r"`([a-z0-9-]+\.md)", text)):
        if path not in files:
            problems.append(f"{here}: no {path}")
    for path in set(re.findall(r"`([A-Z]\w+\.swift)`", text)):
        if not (SKILLS / "ordinary-mobile-motion" / "examples" / path).is_file():
            problems.append(f"{here}: no {path}")
    for path in set(re.findall(r"`([a-z-]+\.html)`", text)):
        if home.name == "ordinary-data-viz" and not (home / "examples" / path).is_file():
            problems.append(f"{here}: no {path}")
    for name in set(re.findall(r"`(ordinary-[a-z0-9-]+)`", text)):
        if name not in skills:
            problems.append(f"{here}: no skill {name}")
    # `file.md → rule-id`, and rule ids alone in parentheses
    for path, rid in re.findall(r"`([a-z0-9-]+\.md) → ([a-z0-9-]+)`", text):
        if path not in ids.get(rid, []):
            problems.append(f"{here}: {path} has no {rid}")
    for group in re.findall(r"\((`[a-z0-9-]+`(?:,\s+`[a-z0-9-]+`)*)\)", text):
        for rid in re.findall(r"`([a-z0-9]+(?:-[a-z0-9]+)+)`", group):
            if rid not in ids and rid not in skills and rid not in NOT_RULES:
                problems.append(f"{here}: unknown rule {rid}")
for ref in files.values():
    text = ref.read_text()
    said = re.search(r"^(\d+) rules", text, re.M)
    real = len(re.findall(r"^## `", text, re.M))
    if said and int(said[1]) != real:
        problems.append(f"{ref.name} says {said[1]} rules, has {real}")
for label, text in (("README.md", readme),
                    ("plugin.json", (ROOT / ".claude-plugin/plugin.json").read_text())):
    for number, what in ((len(ids), "rules"), (len(skills), "skills")):
        if not re.search(rf"\b{number}\b[^.]*{what}", text):
            problems.append(f"{label} does not state {number} {what}")
notice = (ROOT / "NOTICE.md").read_text()
for name in re.findall(r"`([a-z0-9-]+\.md)`", notice):
    copy = files[name].parent.parent / "NOTICE.md"
    if not copy.is_file() or copy.read_text() != notice:
        problems.append(f"{copy.parent.name}: NOTICE.md missing or outdated")
report(not problems, "files, rule ids, skills and counts resolve", "; ".join(problems))

print("\nself-contained")
OUTSIDE = r"\.claude/skills/|design-engineering|frontend-design|sad-paths|mobile-native|stageshow|ordinary-craft|paid course"
problems = [f"{d.name}: {m}" for d in docs for m in set(re.findall(OUTSIDE, d.read_text()))]
report(not problems, "no dependency on another collection or an install path", "; ".join(problems))

print("\nordinary check")
# The one part that needs Node, so without it this is left out here, but never on the server.
node = shutil.which("node")
if node:
    out = subprocess.run([node, str(ROOT / "cli" / "check" / "test.mjs")], cwd=ROOT, capture_output=True, text=True)
    said = (out.stdout + out.stderr).strip()
    report(out.returncode == 0, "cli/check/test.mjs", said.splitlines()[-1] if out.returncode == 0 else said)
elif os.environ.get("CI"):
    report(False, "cli/check/test.mjs", "there is no Node here")
else:
    print("  skip  cli/check/test.mjs  needs Node 18")

print()
if fails:
    print(f"{len(fails)} check(s) failed")
    sys.exit(1)
print("all checks passed")
