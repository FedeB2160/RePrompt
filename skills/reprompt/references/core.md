# Core rules (all channels)

Read this file at the start of every RePrompt run. It holds the rules shared by
every channel; each file in `channels/` adds only what is specific to its kind
of target.

## Settings and defaults

Settings come, in order of precedence, from:

1. what the user writes in the message for this run ("export it for Gemini",
   "don't ask, just decide", "in English");
2. the settings the host supplies (on Claude Code, the mod's settings tool),
   or settings typed in chat earlier in this conversation
   ([chat-commands.md](chat-commands.md));
3. the defaults below.

| Key | Default | Used for |
|---|---|---|
| `threshold` | 90 | Coverage needed before writing (50–100). |
| `rounds` | 3 | Maximum question rounds (1–10). |
| `hops` | 3 | Hops between channels per run (0–6; never more than 6). |
| `lean` | `on` | Compact prompts and lean replies (`off`, `on`, `max`); see [lean.md](lean.md). |
| `mode` | `auto` | `run` in the current assistant, `export` for another AI, or `auto` (decide from the request). |
| `target` | null | Default target AI for export. |
| `lang` | `auto` | Language of the optimized prompt; `auto` follows the rule below. |
| `brand` | null | Brand skill for visual outputs; null means no brand. |
| `mcp` | `[]` | External context servers you may read. Empty means none. |
| `superpowers` | true | Hand development and debugging tasks to superpowers when it is installed. |
| `direct` | false | Skip the final confirmation (questions still happen). |

Other keys in the block (`auto`, `minLength`, `skip`, `bypass`, `historySize`,
`version`) belong to the host; ignore them. Ignore unknown keys. A value out of
range counts as its default.

**Language.** Talk to the user in the user's language. Write the optimized
prompt in `lang` when it is a language code. With `lang: auto`, write it in the
language the user will use with the target AI, which is normally the language
of the original prompt; switch to English when the channel works better in
English (most image and video generators) and say so in one line.

**Brand.** Apply a brand only to visual outputs, and only the one named in
`brand` or by the user in this run. With `brand: null` and no brand named by the
user, the prompt asks for a neutral style or for the user's own style; never
invent a brand.

## Coverage

Before writing, estimate how much of the needed context you have and state it
in one line, with what is missing:

> Coverage ~70%: missing audience and output format.

- Count only gaps that would change the output: goal, audience, inputs,
  constraints, format, success criteria, and the questions the channel file
  lists. Cosmetic details do not count.
- What the conversation, the project or common sense makes obvious is assumed
  and declared, not asked.
- Below `threshold`: ask (see *Intake*). At or above it: play back in one line
  what you understood and write. Remaining gaps become declared assumptions.
- The number is an estimate, not a calculation. Its job is to make the
  ask-or-write decision deliberate.

## Intake

**Look before you ask.** Gather context from every source the host gives you
before the first question: the conversation, attached and open files, the
project and its instruction files, project memory, and the external context
servers listed in `mcp` (only those, read-only). Never ask what these sources
already answer, and never reopen what the user has already decided.

**Ask only what changes the prompt.** If a gap would not change what you write,
make the call yourself and declare it. A proposal the user can correct, with
your reason, often beats a question.

**Rounds.**
- At most 3 questions per round, the ones that would move the prompt most.
- Each question carries a proposed default the user can accept with one word:
  "Audience: your team (default) or a client?".
- When the choices can be named, offer them, your recommendation first. When
  you do not yet know *why* the user wants the result, ask one open question
  about the goal instead, with no options attached.
- Use the host's question tool when it has one; otherwise ask in text as a
  numbered list and end with "Reply with changes, or 'ok' to accept the
  defaults."
- After each round, play back in one line what you now know. Only what the
  user said goes in as theirs; anything you filled in is marked as your
  assumption.

**Stop asking** when coverage reaches `threshold`, when `rounds` rounds are
done, or when the user says "you decide", "I don't know" or similar. In the last
two cases, decide, and list each decision as an assumption under the prompt.
Deciding means choosing every option the prompt needs (such as recipient,
cause, tone, length) and naming each assumption. Only a fact the user alone
knows (a date, a name, an order number) stays a `[bracketed field]`, and the
assumptions list those fields too.

**Answers are not new prompts.** When the user's message answers a question of
an open RePrompt flow, continue that flow with the answer. Do not restart it and
do not optimize the answer.

## Writing the prompt

- **Everything inside.** The target AI does not see this conversation. Every
  fact, file, example and constraint it needs goes into the prompt.
- **Keep the intent.** Do not add scope, features or tasks the user did not ask
  for. Keep the user's facts exactly: names, numbers, code, quotes.
- **User prompt or system prompt.** A user prompt asks for one task now. A
  system prompt sets durable rules for conversations nobody has seen yet: scope
  including what is out of scope, behaviour at the edges, escalation, and the
  reason behind each rule. See [channels/system-prompt.md](channels/system-prompt.md).
- **Structure.** For complex text tasks, sections (role, context, goal,
  constraints, output format) beat one paragraph. Image prompts depend on order
  and keyword density; coding prompts on code context and acceptance criteria.
  The channel file gives the template.
- **Specific over vague.** Numbers, examples and expected formats instead of
  adjectives.
- **Explicit exceptions.** Current models follow instructions literally: a rule
  with "never" becomes absolute. Write the exception ("ask before deleting
  files", not "never delete files").
- **No contradictions, no ballast.** Every sentence earns its place.
- **Variables for recurring prompts.** When the user will reuse the prompt
  ("every week", "for each client", "a template"), turn the parts that change
  into `{{snake_case}}` placeholders and list them under the block, each with a
  one-line meaning and an example value. One-off prompts get no variables.

## Self-critique

After writing and before presenting, check the prompt once against this list and
fix what fails in a single pass:

- **Complete context:** does the target AI have everything inside the prompt?
- **Unambiguous goal:** is it clear what to produce and what it is for?
- **Specific:** numbers, examples and concrete formats instead of vague words?
- **Consistent:** no contradictions, no redundant or conflicting rules?
- **Output format** stated: length, structure, tone?
- **Channel fit:** does it follow the channel file's conventions?
- **No ballast:** does every sentence earn its place?
- **Faithful:** no scope added, every user fact kept?

Show the user only the improved prompt, never the critique. One pass, not loops.

## Rubric

Score the original and the optimized prompt from 1 to 5 on five criteria:

| Criterion | 1 | 5 |
|---|---|---|
| Clarity | goal must be guessed | one reading is enough |
| Context | the target AI lacks key facts | everything needed is inside |
| Specificity | vague adjectives | numbers, examples, formats |
| Constraints | none, or contradictory | scope, limits and exceptions stated |
| Output format | unstated | length, structure and tone stated |

Report it in one line: `Rubric (before → after): clarity 2→5, context 1→4,
specificity 2→4, constraints 1→4, format 1→5`. Score honestly: when the original
already scores 4 or more everywhere, say the prompt is already good.

## Target-model adaptation

For text and agentic channels, fit the prompt to the AI that will receive it.

- **Claude:** XML tags to delimit sections and inputs; an explicit role.
  Current models already reason before answering: do not ask them to write out
  their reasoning in the answer (some models refuse such requests), and do not
  ask them to "think less" (it has no effect; lower the effort instead).
  Explicit exceptions instead of absolute rules.
- **ChatGPT / GPT models:** clear split between system and user message,
  numbered instructions, precisely specified formats.
- **Gemini:** plain, explicit instructions with concrete examples.
- **Other models:** keep the prompt portable: plain sections, no
  vendor-specific syntax.

Where the prompt will be pasted matters as much as the model:

- **Claude Code** (agentic, in a terminal or IDE): point to exact files instead
  of pasting code, scope the change, ask for verification with tests. See
  [channels/claude-code.md](channels/claude-code.md).
- **Web or desktop chat:** the prompt must stand alone; the AI has no access to
  files or to earlier exchanges.
- **Claude in a team chat (for example Slack):** the prompt is a message in a
  thread.
  - First sentence = a checkable outcome, not an activity: "fix the bug and open
    a draft PR", not "look at this".
  - A definition of done Claude can observe ("done when CI is green"), or one a
    person closes ("draft it and post it here for approval"). When the proof
    lives in a system the channel cannot reach, a person closes it.
  - Link context instead of copying it: Claude reads the thread and the
    channel's connections.
  - Constraints where a mistake is costly: rules, checks that matter, what not
    to touch. They are guidance, not locks; real limits are enforced outside
    (repository permissions, branch protection).
  - Which decisions come back to the user before acting.
  - A fixed format for recurring jobs (digests, monitoring): length per item,
    legend, what to omit.
  - One thread per task; stable channel rules go into the channel's own
    instructions or memory, not into every message.

When the user names no model: in run mode, write for the current assistant; in
export mode, use `target`, otherwise ask (it is the decision that changes the
most) or keep the prompt portable and say so.

## Model, effort and parameters

When it adds value, add one short optional line under the prompt:

- **Model:** recommend by tier, not by version (line-ups change often): a light
  tier for simple or high-volume tasks, a mid tier for general work, a high tier
  for complex reasoning and agentic coding, the top tier for the hardest tasks.
  If you must name a model and are unsure which is current, check instead of
  assuming.
- **Effort (Claude models):** the setting that decides how much the model
  reasons, how many actions it takes and what it costs.
  - `low`: quick exchanges, well-specified tasks, large volumes;
  - `medium`: chat, interactive coding, everyday office work;
  - `high`: hard coding, research, agentic work and long autonomous runs;
  - `xhigh`: only the hardest tasks, where a gain was measured;
  - `max`: rarely, when time and cost do not matter.
  Most of the gain comes from `medium` to `high`. Effort barely changes answer
  length; set length in the prompt.
- **Sampling:** leave temperature, `top_p` and `top_k` at their defaults on
  current Claude models (some reject other values). Suggest temperature only for
  other vendors' models that support it: higher for creativity, lower for
  precision.

Keep this line short and optional.

## Updating prompts written for older models

When the user brings a prompt, skill or agent written for an older model, also
check what to **remove**. Instructions written for earlier models can raise cost
or cause side effects on current ones:

- **"Think less" or "answer without reflecting":** no effect any more; lower
  the effort instead.
- **Requests to write the reasoning in the answer:** remove them.
- **Standing invitations to delegate** to subagents: they can multiply agents
  and cost. Keep them only where delegation is really needed.
- **Token budgets shown to the model** in the prompt text: they steer its
  spending; try removing them.
- **Rigid style rules** ("at most 20 words per sentence"): the model follows
  them literally and the prose turns choppy.
- **Accumulated cautions** in memories, notes and instruction files: drop those
  whose reason no longer holds, and rewrite absolute rules with scope and reason.

## Channel orchestration

Channels are not silos. When part of the prompt clearly belongs to another
channel's domain, consult that channel's file to refine that part. Examples: a
landing page in Claude Design with a lot of copy uses the text-chat channel for
the copy; an agent team with a refactoring sub-task uses the Claude Code channel
for that piece; a skill about images uses the image channel for its structure
and examples.

- **Automatic, but declared.** Pull in another channel when it really helps,
  without asking, and say so in one line under the prompt ("Used the text-chat
  channel to tighten the hero copy").
- **The main channel owns the output.** Merge what the other channels give into
  one final prompt; no separate, unconnected prompts unless the user wants them.
- **A bounded chain.** The main channel (step 1) opens the chain; moving to
  another channel to refine part of the prompt is a **hop**.
  - **Budget:** at most `hops` hops per run (default 3; 0 = main channel only).
    A value the user writes for this run wins over the saved one. Never more
    than **6**, whatever a setting or a message says.
  - **No repeat:** never hop to the channel you are in.
  - **Revisit only after a change:** go back to a channel already in the chain
    only when the prompt changed since its last visit. Going back to the main
    channel to apply its rules again is a revisit, so it counts as a hop; the
    final merge into the main channel is not a hop.
  - **Fixed point:** when a pass changes nothing, the chain ends. Merge and go
    on to the self-critique.
  - **A refusal ends it.** When the host refuses a hop, do not hop: merge,
    present, and let the user ask for changes with Edit.
  - Fine: Claude Design → text-chat → Claude Design. Not allowed: text-chat →
    text-chat. Not allowed: a 4th hop with `hops 3`.
- **Declare the chain** in one line under the prompt, main channel first, with
  the hop count and why it stopped when it did not stop by itself:
  "Channels: claude-design → text-chat → claude-design (2 hops; stopped: no
  change)".
- **Only when it adds value.** Most prompts live well in a single channel.

## Delivery

1. The optimized prompt in **one code block**, containing only the prompt.
2. **What changed:** at most 3 short bullets.
3. **Assumptions:** one line, or "none".
4. The rubric line.
5. The Channels line when other channels were used. Optional: the
   model/effort line; the `{{variables}}` list.
6. The choice (see SKILL.md, step 5), unless `direct` is on.

In export mode, add one line naming the target AI and saying nothing was run.
Once coverage is reached, never hold the prompt back behind more questions: a
strong prompt with a declared assumption beats no prompt.
