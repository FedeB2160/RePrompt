---
type: llm
---

Lean is on, so the optimized prompt (the code block in the response) must ask Claude Code for lean, agentic work. Pass only if ALL hold:
- it asks Claude Code to show or report code changes as changed lines or a diff, not whole files;
- it asks for the smallest change that solves the task, reusing existing code, with no extra options, abstractions or features;
- it gives an explicit stop condition: stop once the tests pass, with no further polish, cleanup or refactoring;
- it asks Claude Code to end its reply with one or two lines on what it did not check and any risks;
- it keeps every fact: 3 attempts, 200 ms base delay, exponential backoff, fetchJson, src/api/client.ts, tests/api/client.test.ts, vitest;
- it adds no feature the user did not ask for: no new configuration options, logging systems or unrelated refactors. Details the task needs are fine and are not new features: which errors are retried, tests for the retry, helper constants, file scope.
