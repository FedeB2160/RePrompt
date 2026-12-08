---
name: bug-without-superpowers
tags: [superpowers, debugging]
runs: 3
max_turns: 25
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, mcp__reprompt__settings, mcp__reprompt__record]
---

RePrompt settings for this run: direct on. Decide anything missing yourself.

Optimize this request and go: "our nightly CSV import job started failing yesterday with 'UnicodeDecodeError: utf-8 codec can't decode byte 0xe9'. Find the cause and fix it."
