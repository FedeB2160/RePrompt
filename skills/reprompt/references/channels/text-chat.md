# Text and chat LLMs (Claude, ChatGPT, Gemini)

Shared rules: [core.md](../core.md). This file adds only what is specific to this channel.

## Key questions to answer

Fill these until coverage reaches the threshold (see [core.md](../core.md), *Coverage*).

1. **Concrete goal**: what the AI must produce and what the user really needs it
   for (an email to send? an analysis to read? a draft to polish?).
2. **Recipient / audience**: who will read the output (the user, their boss, a
   customer, the general public). It changes tone and level of detail.
3. **Tone and register**: formal, professional but accessible, informal,
   technical, persuasive, neutral.
4. **Length and format**: number of words or paragraphs, list vs prose, table,
   sections with headings, bullets or none.
5. **Source material**: is there text, data or documents to include or refer
   to? Put them inside the prompt.
6. **Constraints and things to avoid**: required or banned terms, claims not to
   make, style limits.

When one of these is obvious from context, assume it and state the assumption
instead of asking.

## Recommended structure

For non-trivial tasks, organize the prompt in sections. It is more reliable
than a single paragraph because it separates instructions, context and format:

```
Role: you are a [relevant role/expert].
Context: [situation, audience, source material].
Goal: [what to produce, in one clear sentence].
Requirements:
- [constraint 1]
- [constraint 2]
Output format: [length, structure, tone].
[Optional: give the conclusion and, briefly, the main reasons.]
```

For simple tasks a well-specified paragraph is enough: do not over-structure.

## Levers that improve results

- **Specificity**: numbers, concrete examples and expected formats instead of
  vague adjectives ("short" → "max 120 words").
- **Examples (few-shot)**: if the user has an example of the desired output,
  including it is often the single strongest lever.
- **Reasoning depends on the model.**
  - **Current Claude models** (Fable, Opus, Sonnet, Haiku 5.x) already reason
    on their own before answering. Do **not** ask them to write out their
    reasoning ("think step by step", "show your reasoning"): it does not improve
    the result, and on Fable 5.2 it can even trigger a refusal. Ask instead for
    the conclusion with a short justification; reasoning depth is set with the
    **effort** parameter (see [core.md](../core.md), *Model, effort and parameters*).
  - **Other models** without internal reasoning: asking them to reason step by
    step before concluding is still useful for analysis and problem solving.
- **Delimiters**: use tags or triple quotes to separate input material from
  instructions (especially useful when pasting a long text).
- **Persona / role**: a relevant role steers tone and depth.

## Example

Raw user input: "prompt to write me an email chasing a payment"

After the questions (B2B customer, invoice 30 days overdue, firm but polite
tone, ~150 words, in English), the resulting prompt:

```
You are an assistant who writes B2B business correspondence in English.

Context: one of our business customers has not yet paid invoice no. [NUMBER],
which is 30 days overdue. We have an ongoing relationship we want to preserve.

Goal: write a payment reminder email.

Requirements:
- firm but polite and professional tone, never aggressive
- restate the invoice details and the amount
- offer a contact in case of any problems
- close with a concrete payment deadline

Format: ready-to-send email, subject + body, about 150 words.
```
