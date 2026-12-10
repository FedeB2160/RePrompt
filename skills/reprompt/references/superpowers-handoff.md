# Handoff to superpowers

[superpowers](https://github.com/obra/superpowers) is a skill library with
process skills for software work. When it is installed and settings
`superpowers` is on (the default), RePrompt hands development and debugging
work to it in step 6, instead of acting on the prompt directly. RePrompt
sharpens the request; superpowers runs the process.

## When

Hand off only in **run mode**, after Run (or straight away with `direct` on),
and only when the superpowers skills are available. Use the first row that
fits:

| The confirmed prompt asks for… | Hand off to |
|---|---|
| Fixing a bug, a test failure, a crash, a regression or other unexpected behaviour | `superpowers:systematic-debugging` |
| Building something already fully specified: clear requirements, scope, files and acceptance criteria, nothing left to decide | `superpowers:writing-plans` |
| Building or changing anything else: a feature, a component, a behaviour change, a refactor with open choices | `superpowers:brainstorming` |
| Anything that is not development work: writing, analysis, a question, an image or video prompt | no handoff: act on it directly |

No handoff in export mode, after Cancel, when `superpowers` is off, or when the
skills are not installed (act on the prompt directly; do not mention
superpowers). After **Use original**, the same table applies to the original
text.

## How

1. Say it in one line: "Handing off to systematic-debugging with the optimized
   prompt."
2. Invoke the skill. Its input is the chosen prompt, word for word, treated as
   the user's own request.
3. Pass on what RePrompt already settled, so the next skill does not ask it
   again. Under the prompt, add:
   - **Decided with the user:** each answer the user gave during intake.
   - **Assumed by RePrompt:** each assumption you declared; the next skill
     may confirm or revisit these.
   - **Context already read:** the files and sources you looked at, with one
     line on what each showed.
   - **Lean:** the `lean` level when it is not `off`, with "chat replies only":
     the lean reply rules ([lean.md](lean.md)) shape chat messages, never specs,
     plans or files.
4. Then follow the invoked skill fully. Its own rules decide what happens next
   (questions, a design, a plan, a fix); RePrompt's flow is over once the
   history entry is recorded.

## Notes

- Record history (SKILL.md, step 7) before the handoff: the process that
  follows can be long.
- Do not shorten the next skill's process because RePrompt already asked
  questions. Its questions are about the solution; RePrompt's were about the
  request.
- If the user stops the handoff ("no, just do it"), act on the prompt directly.
