# Coding and technical tasks (development assistants)

Shared rules: [core.md](../core.md). This file adds only what is specific to this channel.

## Key questions to answer

Fill these until coverage reaches the threshold (see [core.md](../core.md), *Coverage*).

1. **Language / stack / versions**: language, framework, libraries and relevant
   versions (e.g. Python 3.12, React 18, Node 20).
2. **What it must do**: expected behavior described concretely, with sample
   input and output.
3. **Existing code context**: is there code or structure to hook into? Include
   or summarize it (function signatures, data schema, conventions).
4. **Constraints**: performance, allowed or banned dependencies, style,
   compatibility, security.
5. **Output format**: code only, code + explanation, diff/patch, with or
   without tests, comments or none.
6. **Acceptance criteria**: how to tell it is "done" (edge cases to handle,
   tests that must pass).

## Recommended structure

```
Goal: [what to implement or fix, in one sentence].

Stack: [language + versions + libraries].

Context:
[existing code, data schema, relevant signatures, inside a code block].

Requirements:
- [behavior/case 1]
- [edge case to handle]
- [performance/dependency constraint]

Expected output: [code only / code + tests / diff], [with or without explanation].
```

For **debugging**, flip the structure: full error message + the code that
produces it + what has already been tried + expected vs actual behavior.

## Levers that improve results

- Paste the **full error and stack trace** instead of paraphrasing them.
- Give sample input/output: they make the requirements verifiable.
- Spell out the **edge cases** (empty input, null values, concurrency).
- For large tasks, ask for a plan/approach first, then the implementation.
- Say whether you want **tests** along with the code.

## Example

Raw input: "prompt to get a function that validates email addresses"

After the questions (Python, must return a bool, handle empty strings and None,
with pytest tests, no external libraries), the resulting prompt:

```
Goal: implement a Python function that validates an email address.

Stack: Python 3.11, standard library only (no external dependencies).

Requirements:
- signature: def is_valid_email(value: str | None) -> bool
- returns False for None, an empty string or whitespace only
- validates the local@domain.tld structure with a reasonable regex
- must not raise exceptions on non-string input

Expected output: the function + a pytest suite covering valid cases, invalid
cases and edge cases. No explanations, code only.
```
