---
name: threshold-70
tags: [threshold]
runs: 3
max_turns: 25
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, mcp__reprompt__settings, mcp__reprompt__record]
---

RePrompt settings for this run: threshold 70.

Improve this prompt: "Summarize the quarterly report below for the board in 5 bullet points, focusing on revenue and risks. Report: {{report}}"
