# Lean prompts and replies

Read this file when `lean` is `on` or `max`. The target AI does the same work for
fewer tokens, in the prompt it reads and in the reply it writes. Context never
shrinks: everything core.md, *Everything inside*, asks for stays in the prompt.

## Never cut

At every level these survive: the context the target needs; every fact the user
gave (names, numbers, units, dates, code, commands, paths, quotes,
`{{variables}}`); constraints, and every word that limits or reverses one (not, never, no, only,
except);
safety, approval and confirmation rules. A sentence that could be read two ways
goes back to full form. Clarity beats length.

## Compact prompt

This is how you write the prompt, not a style rule for the target.

- Each rule once, in one sentence. Merge rules that say the same thing.
- Short common words, direct commands, the same word for the same thing.
- No filler, hedging, courtesy, praise of the target or restated goals. A role
  line stays only when it sets knowledge or an audience the target needs.
- Compact forms where they read in one pass: `key: value` lines, ranges (`3–5`),
  standard symbols (`≤`, `≥`, `×`, `%`). No arrows and no home-made
  abbreviations: they cost as many tokens as the word and read worse.
- One example when several show the same pattern. Keep the XML tags and
  sections the channel template needs.

## Lean reply

Give the prompt an output section with one line for each item below, in this
order. Where the user set a value, keep it; otherwise write the default shown.

1. **Order:** "Open with the main point or result; give reasons after, briefly."
2. **Length:** one count for the whole reply, examples and code included.
   Only for coding and agentic targets it counts the prose, never the code or
   diffs (default ≤ 150 words of prose). Default for a chat answer or explanation: ≤ 200 words in ≤ 8 bullets or short
   paragraphs; at `max`, ≤ 8 lines of ≤ 12 words. A list: ≤ 7 items.
3. **Format:** the most compact one the reader can use: code only, JSON,
   `key: value`, short bullets. A table only to compare items.
4. **Edges:** "Start with the content and stop when it ends: no introduction, no
   recap, no offer of more help, no sections or tables beyond what is asked."
5. **Payload:** "Copy code, commands, paths and error text exactly."

Length and format do the work: never a token budget, never "think less".
For coding and agentic targets the output section also has:

6. **Smallest change:** "Solve the whole task with the least new code. Use
   code that already exists before writing more. Add no options, abstractions
   or features beyond the request; list any you left out in one line." Validation, error handling,
   security and needed tests stay.
7. **Changed lines:** changes shown as changed lines with a little context, never
   as whole files (a new file is shown whole).
8. **Stop condition:** stop when the acceptance check passes (name it: the tests,
   the build, the output). No polish or cleanup after.
9. **Closing line:** one or two lines on what was skipped or left unchecked,
   and the risks that follow from it.
10. **Sub-agents:** when the prompt delegates, each sub-agent's brief carries
    items 1–9 itself at the `on` values (sub-agents do not inherit them, and the
    parent reads their reports, not the user) and asks for search results as
    `path:line` citations, not file contents.

Task formats: a review is one line per finding, `path:line: severity: problem.
fix.`; a commit message states the intent only.

## Reader rule and levels

A deliverable for other people (an email, a report, docs, UI copy, a reply to a
customer) stays in plain, complete sentences at every level: lean cuts its
filler, not its grammar. An answer the user asked for themself, in run mode or
for their own reading, is not a deliverable for others.

- `on`: everything above.
- `max`: the same, and replies the user reads are telegraphic: fragments allowed,
  articles and connectives dropped where the meaning stays, one fact per line.
  Write this style into the prompt; core.md's caution about rigid style rules
  does not apply here, a clipped style is the point. The reader rule still wins,
  so `max` never reaches a system prompt's or a skill's own replies, which go
  to other people.

## Channels

| Channel | Compact prompt | Lean reply |
|---|---|---|
| text-chat | yes | items 1–5 |
| coding, claude-code, claude-code-extensions | yes | items 1–9 |
| agent-design | yes | items 1–10; closing line in the final report |
| system-prompt | yes | items 1–4 as the assistant's default reply style; the persona's tone stays |
| claude-skills | yes | in the skill's own output instructions |
| claude-design | yes | chat replies only; the artifact's copy is a deliverable |
| image, video-audio | yes | none |

## With the rest of the flow

- **Questions:** unchanged. When length or format is a gap, propose the lean
  default ("Length: ≤ 200 words (default)").
- **Already good:** a prompt that is already good stays as SKILL.md, step 5, says.
- **Self-critique:** in the same single pass, check that nothing under *Never
  cut* is gone and that the output section has its items.
- **Delivery:** when lean changed the prompt, one "What changed" bullet starts with "Lean:" and says what it set
  ("Lean: reply ≤ 200 words, result first, no recap"). The template lines stay.
- **Run mode:** when you then act on the prompt yourself, your reply obeys its
  output section line by line: the order, the count, the edges and, at `max`,
  the clipped style.
- **Without lean:** "without lean" in the request or in Edit makes this run `off`.
- **Superpowers handoff:** the context passed on says "Lean: <level>, chat
  replies only". There, chat messages follow the lean reply; specs, plans and
  other written files stay complete, with no length cap.
