# Improving existing code with Claude Code

Shared rules: [core.md](../core.md). This file adds only what is specific to this channel.

This channel covers prompts that ask **Claude Code** (the agentic terminal
assistant) to **improve existing code**: refactoring, optimization, review, bug
fixes, raising test coverage, reducing technical debt. Unlike the generic
[coding.md](coding.md), it uses Claude Code's specific conventions: Claude Code
works inside a real repository, with access to files, commands and tests.

## What makes a good Claude Code prompt different

Claude Code does not "imagine" the code: it **reads and edits it in place**,
runs commands and verifies. So the best prompt does not paste the code; it
**says where to look and what to achieve**, leaving exploration and
verification to Claude Code.

Specific levers to put in the prompt:

- **Point to exact files** (paths, or `@path/file`) instead of vaguely
  describing "the part that handles X". It cuts down fruitless searches.
- **One goal per task.** "Improve everything" produces scattered changes.
  Better: "make X more readable without changing its behavior".
- **Ask for a plan first on large changes** (plan mode / "propose a plan before
  touching the code"), then the execution. For small fixes, go straight in.
- **Define the invariant to preserve**: behavior, public API, output, tests
  that must stay green. It is what separates a safe refactor from a risky
  rewrite.
- **Ask for verification**: run the existing tests after the changes, or add
  new ones. Claude Code can actually do it.
- **Point to the repo's conventions** (CLAUDE.md, style, linter) so the changes
  stay consistent.
- **Surgical changes** unless a rewrite is explicitly requested: minimize the
  diff, don't reformat whole files.

### What to write explicitly for recent models

With recent models (e.g. Fable 5.2), Claude Code tends to **act** rather than
ask, picks reasonable defaults on its own and proceeds, and works until the
task is done. Its system prompt, according to publicly circulated versions, no
longer contains rules on minimal diffs, style consistency and scope. Whatever
matters must therefore be written in the prompt (or in the project's
CLAUDE.md):

- **Diagnosis or change?** If you only want to understand the problem, say so:
  "analyze and report, change nothing". Otherwise the model tends to fix.
- **Minimal diff and style consistent** with the surrounding code, if you want
  them.
- **"Stop after the plan"** for large changes: the model does not stop on its
  own to wait for confirmation. If you want a plan document, ask for it: it
  will not write one on its own initiative.
- **The test command** to run, and a request to show the result.
- **Deliberate blocks**: files or folders not to touch, access not to use. The
  model respects declared blocks, while it works around ordinary obstacles (an
  error, a timeout) to finish the job.
- **Precise approvals**: for risky actions, write which ones need
  confirmation; when approving, be specific ("yes, run the migration on
  staging") rather than a generic "go".
- **Commits and branches**: ask for them explicitly, naming the branch.

### Who owns the code?

This is the choice that changes the result most. If the prompt says **the
codebase belongs to the model** ("you are the long-term owner and maintainer of
this code; you decide the design"), Claude consolidates duplicated code and
restructures far more — in Anthropic's tests, in about three cases out of four
versus fewer than one in ten without that sentence. The price: **+70-80%
tokens**, unrequested changes (new tests, documentation, sometimes changed
behavior) and final summaries that leave out small changes. A scope rule such
as "no drive-by refactoring" does **not** cancel the effect of the sentence.

- **Default: minimal changes.** Leave out the ownership sentence, and write
  minimal diff and scope into the prompt. It is the safe choice on production
  code or on someone else's code.
- **Ownership to the model** only if the user explicitly wants Claude to
  improve the structure freely. In that case, have the prompt ask for a list
  of **all** changes made, and remind the user to review the diff.

## Key questions to fill

Fill these until coverage reaches the threshold (see [core.md](../core.md),
*Coverage*).

0. **Diagnosis or change**, and **who owns the code**: may Claude restructure
   freely, or must it make minimal changes? If the user doesn't know, use
   **minimal changes** and state it.
1. **Goal of the improvement** — readability, performance, security, tests,
   debt reduction, or a fix for a specific bug.
2. **Precise scope** — which files/functions/modules (paths). For a bug: what
   the symptom is and how to reproduce it.
3. **Invariant to preserve** — what must NOT change (behavior, API, output
   format, compatibility).
4. **Verification** — which tests exist, whether to run them, whether new tests
   or benchmarks are needed.
5. **Mode** — does Claude Code apply the changes directly, or first propose a
   plan/diff for approval?
6. **Repo context** — language/stack, whether there is a CLAUDE.md, build/test
   commands, style constraints.

When something is obvious from context, assume it and state it instead of
asking.

## Recommended structure

```
Goal: [improve what and why, in one sentence].

Scope: [exact files/functions, e.g. @src/parser.py, function parse_bom()].

Invariant: keep [behavior/API/output] unchanged; existing tests must stay
green.

Approach: [propose a plan and stop to wait for my confirmation] OR [apply the
changes directly] OR [analysis only: report, change nothing].

Verification: [run `test command` and show me the result; add tests for cases
X and Y].

Constraints: [minimal changes, style consistent with the surrounding code,
follow CLAUDE.md; do not touch [files/folders]; ask for confirmation before
[risky actions]].

Closing: list all the changes made, including small ones.
```

Variant with **ownership to the model** (only on explicit request): replace the
Constraints block with "You are the long-term owner and maintainer of this
code: you may consolidate duplication and improve the structure. Do not change
observable behavior." and keep the closing with the full list of changes.

For a **bug fix**, reorder: symptom + how to reproduce it + expected vs actual
behavior + where you suspect it is + "find the root cause before fixing".

## Examples

### Refactoring for readability

Raw input: "this function is unreadable, fix it"

After the questions (file and function known, behavior must not change,
existing tests to keep green, apply directly), produced prompt:

```
Goal: improve the readability and maintainability of parse_bom() without
changing its behavior.

Scope: @src/parser.py, only the parse_bom() function and the private helpers
it uses.

Invariant: inputs and outputs identical to today; the public API does not
change; the tests in tests/test_parser.py must stay green.

Approach: apply the changes directly (extract well-named subfunctions, remove
duplication, add type hints where missing).

Verification: run `pytest tests/test_parser.py` after the changes and show me
the result.

Constraints: follow the repo style (CLAUDE.md), minimal diff, no rewrites of
other files.

Closing: list all the changes made, including small ones.
```

### Performance optimization

Raw input: "the RFQ endpoint is slow"

```
Goal: reduce the latency of the GET /api/rfq endpoint, which today takes ~2s
on ~500 records.

Scope: start from @src/api/rfq.py and the queries it calls; find the
bottleneck (I suspect an N+1 on the supplier fetch).

Invariant: the JSON response stays identical in structure and content.

Approach: first analyze and propose a plan with the cause and the intended
change, then stop and wait for my confirmation before modifying anything.

Verification: add/update tests for the endpoint and check that they pass; if
possible, measure before and after.
```
