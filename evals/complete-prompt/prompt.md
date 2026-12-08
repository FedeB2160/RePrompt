---
name: complete-prompt
tags: [no-questions]
runs: 3
max_turns: 25
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, mcp__reprompt__settings, mcp__reprompt__record]
---

Rewrite this prompt to make it better:

"You are a senior Python reviewer. Review the diff below for correctness bugs only (not style). For each bug give: file and line, what goes wrong with a concrete input, and a minimal fix. If you find no bugs, say 'No correctness bugs found.' Output a Markdown list, most severe first, at most 10 items. Diff: {{diff}}"
