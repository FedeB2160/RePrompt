# Creating or improving Claude skills

Shared rules: [core.md](../core.md). This file adds only what is specific to this channel.

Channel for designing **new skills** or **improving existing ones**. A skill is
a folder with a `SKILL.md` (frontmatter `name` + `description`, then markdown
instructions) and optional resources (`scripts/`, `references/`, `assets/`)
loaded on demand.

## Hook to skill-creator

If a **`skill-creator`** skill is available, this channel does not reinvent the
heavy process: **testing, evaluation (evals) and packaging** are done by
skill-creator. Here you prepare the best input for that process, i.e. a
well-built **brief/meta-prompt**, or a ready **draft** to hand to it. In
practice: produce the best material you can and, for iterating and packaging,
point to `skill-creator`.

## Two kinds of output (decide from context)

1. **Ready draft**: a complete `SKILL.md` (frontmatter + instructions) plus any
   references, when the skill is simple and well defined. The user installs it
   right away.
2. **Brief / meta-prompt**: a rich prompt to give to Claude or to
   `skill-creator` to design or improve the skill, when it is complex, needs
   testing or needs exploring.

Simple and clear → draft. Complex or needs testing → brief (and hook to
skill-creator). If in doubt, ask.

## Key questions to answer

Fill these until coverage reaches the threshold (see [core.md](../core.md), *Coverage*).

1. **New or improvement?** If improvement: what does not work today (it does
   not trigger when it should? wrong output? too rigid?) and what to add.
2. **Capability**: what the skill must let the user do, with concrete examples.
3. **Triggering**: when it must activate, i.e. the user's typical phrases and
   contexts. This is the most important information: the `description` lives or
   dies on it.
4. **Expected output**: what the skill produces and in which format.
5. **Resources**: is a `SKILL.md` enough, or are references/scripts/assets
   needed (progressive disclosure) because the domain is broad?
6. **Testing**: must it be validated with test cases? If yes, hook to
   `skill-creator`.

When something is obvious from context, assume it and state the assumption
instead of asking.

## Structure of a skill (ready draft)

```
---
name: <kebab-case-name>
description: <what it does AND when to use it: explicit and a bit "pushy" so it
  triggers at the right moment, with concrete phrases/contexts; this is the real
  switch>
---

# <Readable name>

<Purpose of the skill in 1-2 sentences.>

## Workflow
<Steps in the imperative. Explain WHY behind the instructions, not just what:
models follow reasoned rules better than rigid MUSTs.>

## Notes / examples
<Input→output examples; edge cases.>
```

Best practice: a `description` aimed at triggering (Claude tends to
under-trigger skills, so make it explicit and inviting); instructions in the
imperative; explain the why instead of imposing; keep `SKILL.md` under ~500
lines and move deep domain content into `references/` with clear pointers.

### How Anthropic writes the descriptions of its own skills

Skills built into Claude follow a recurring pattern, useful especially when
several skills cover nearby topics:

- **When to read it, as a moment**: "Read this skill before the first step
  that uses…", not just "use it for…". That way it loads at the right moment,
  not halfway through the work.
- **The names users call it by**: list synonyms and nicknames ("also called…"),
  because people do not use the official name.
- **What it covers**, in one sentence with the main parts.
- **What it is not, and where to go instead**: "not for X, which has its own
  skill". This keeps two sibling skills from competing for the same request.
- **What it does not decide**: "does not choose which tool to use". This
  clarifies the boundary of responsibility with other instructions.

Remember the **1024-character** limit of the description: prioritize triggers
and boundaries.

## Meta note (cross-channel)

The skill to create often concerns **another domain** already covered here (a
skill for [image](image.md) prompts, for [agent design](agent-design.md), for
[Claude Design](claude-design.md)…). In that case you can consult the relevant
channel to calibrate structure and examples, following the anti-loop rules in
[core.md](../core.md), *Channel orchestration* (at most `hops` hops, never more
than 6; revisit a channel only after the prompt changed; stop at a pass that
changes nothing).

## Example

Raw input: "I'd like a skill that writes my LinkedIn posts in my style"

After the questions (new skill, triggers when the user asks for LinkedIn posts,
output = 1-3 post variants, needs a personal tone/style, simple → draft), output:

```
---
name: linkedin-post-writer
description: Write LinkedIn posts in the user's style. Use this skill when the
  user asks to "write a LinkedIn post", "draft a post", share an announcement or
  a milestone on their profile, or pastes notes to turn into a post, even
  without explicitly saying "LinkedIn".
---

# LinkedIn Post Writer

Turn rough notes into ready-to-publish LinkedIn posts in the user's tone:
professional but personal, direct, no empty jargon.

## Workflow
- Ask (if unclear) for the post's goal and audience: they drive the choice of
  hook and angle.
- Open with a strong hook in the first line (it is the only thing visible
  before "…more"): a tension, a data point, a question.
- Flowing body, short sentences, frequent line breaks for mobile readability.
- Close with a reflection or a question that invites comments.
- Offer 2-3 variants with different hooks, so the user can choose.

## Notes
Avoid hashtag floods (max 3, targeted) and emoji unless they fit the user's tone.
```
