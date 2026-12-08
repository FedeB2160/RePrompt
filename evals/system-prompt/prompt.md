---
name: system-prompt
tags: [system-prompt]
runs: 3
max_turns: 25
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, mcp__reprompt__settings, mcp__reprompt__record]
---

Write the system prompt for the customer support assistant of Acme Bikes, an online bicycle shop. It answers questions about orders, shipping and returns, in a friendly tone, in English. It must never promise refunds; refund requests go to a human at support@acme.example. Decide anything else yourself.
