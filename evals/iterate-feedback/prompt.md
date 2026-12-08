---
name: iterate-feedback
tags: [iterate]
runs: 3
max_turns: 25
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, mcp__reprompt__settings, mcp__reprompt__record]
---

Make it shorter and add a word limit.

<reprompt-route mode="iterate">
The user ran /reprompt iterate: invoke the reprompt:reprompt skill to revise the last optimized prompt with this feedback, then present it again.
<last-optimized>
You are an experienced travel writer. Write a guide to spending a weekend in Lisbon for first-time visitors on a mid-range budget. Cover: where to stay (two neighbourhoods, with one reason each), what to see on day one and day two (morning, afternoon, evening), where to eat (three places with a typical dish each), how to get around (tram 28, metro, walking), and two common mistakes to avoid. Use a friendly, practical tone. Format: Markdown with an H2 per section and short paragraphs. Avoid generic praise; every recommendation needs a concrete reason.
</last-optimized>
<feedback>
Make it shorter and add a word limit.
</feedback>
</reprompt-route>
