---
name: lean-agentic
tags: [lean, export, no-questions]
runs: 3
max_turns: 25
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, mcp__reprompt__settings, mcp__reprompt__record, mcp__reprompt__trail]
---

RePrompt settings for this run: lean on.

Prepare a prompt I will paste into Claude Code in another repository: add retry with exponential backoff (3 attempts, 200 ms base delay) to fetchJson in src/api/client.ts. The vitest tests in tests/api/client.test.ts must stay green. You decide the rest.
