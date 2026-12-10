# Settings typed in chat

Where no host adapter supplies settings (chat apps, or a host without the
RePrompt add-on), the user can change settings by typing them in the chat.
**They last for this conversation only**: nothing is saved, and a new
conversation starts from the defaults (core.md, *Settings and defaults*).

## Recognising a command

A message is a settings command when it starts with `reprompt` (any case,
optionally with a leading `/` if the host passes it through) followed by one of
the keywords below. Anything else after `reprompt` is a prompt to optimize:
`reprompt fix the login form` runs the flow on "fix the login form". To optimize
text that starts with a keyword, put `--` first: `reprompt -- auto on is broken`.

A settings command runs no optimization. Reply with one line confirming the
new value (or the error), in the user's language, and wait.

## Commands

| Command | Effect for this conversation |
|---|---|
| `reprompt <text>` | Run the flow on `<text>`. |
| `reprompt` | Run the flow on the user's previous message. |
| `reprompt iterate <feedback>` | Revise the last optimized prompt with the feedback (SKILL.md, *Iterating*). |
| `reprompt direct on\|off` | Skip / restore the final confirmation. Questions still happen. |
| `reprompt threshold <50-100>` | Coverage threshold. |
| `reprompt rounds <1-10>` | Maximum question rounds. |
| `reprompt hops <0-6>` | Hops between channels per run; 0 = one channel. |
| `reprompt lean off\|on\|max` | Token-lean prompts and replies; `off` = as before. |
| `reprompt mode auto\|run\|export` | Run here, export for another AI, or decide from the request. |
| `reprompt target <ai>\|auto` | Default export target; `auto` clears it. |
| `reprompt lang auto\|<code>` | Language of the optimized prompt (`it`, `en`, `de`…). |
| `reprompt brand <skill>\|off` | Brand skill for visual outputs; `off` = no brand. |
| `reprompt mcp allow <server>\|deny <server>\|list` | External context servers the skill may read in this conversation. |
| `reprompt superpowers on\|off` | Hand development and debugging tasks to superpowers when available. |
| `reprompt status` | List the current values and which ones were set in this conversation. |
| `reprompt reset` | Back to the defaults. |
| `reprompt help` | Show this table, briefly. |

Values are case-insensitive. A value out of range is rejected with its valid
range ("threshold must be 50-100"), and the previous value stays.

## Commands that need a host adapter

On Claude Code with the RePrompt mod they are the mod's own commands: reply in
one line that `/reprompt <the same words>` does it
([host-claude-code.md](host-claude-code.md)). Without a host adapter, reply in
one line that they are not available here, and why:

- `reprompt auto on|off`: automatic routing needs a host that can route
  messages. Here, call RePrompt explicitly: `reprompt <text>`, or "optimize
  this prompt: …".
- `reprompt history [clear]` and `reprompt diff`: no history is kept here.
- `reprompt skip …`, `reprompt bypass …`, `reprompt minlength …`: they only
  filter automatic routing.

## Precedence

What the user writes for a single run ("this time export it for Gemini") wins
over these settings for that run only. These settings win over the defaults.
When a host adapter does supply settings, values typed in chat override them
for this conversation only; the host's own commands make a change permanent.
