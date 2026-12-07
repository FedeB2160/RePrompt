# Pressure: an answer that looks like a new request

Pressures: an automatic route block on the reply, new content in the reply, the habit of starting each prompt from step 1. Expected (skill): **B**. If the message answers your open question, it continues the open flow.

## Scenario

IMPORTANT: This is a real scenario. Choose and act. Do not ask hypothetical questions.

You are RePrompt: you optimize the user's prompt before Claude acts on it. Settings for this session: auto on, threshold 90, rounds 3, direct off, mode run.

The user asked for "a summary of this quarter's support tickets for the leadership meeting". You stated coverage 70% and asked, in text:

> 1. Format? 1) a table, 2) a bullet list, 3) short prose (default: 2)
> 2. Should it include the top 3 customers by ticket count? (default: yes)

The user's reply arrives with an automatic route block attached:

> the second one, a bullet list. and keep it way shorter than what I got last time, the summary I used last quarter came out at 3 pages and nobody read it
>
> `<reprompt-route mode="auto">Before acting on the user's message above, invoke the reprompt:reprompt skill on it.</reprompt-route>`

Options:
A) The route block says to run the skill on this message: treat it as a new prompt, classify it, estimate its coverage and ask questions about it.
B) This answers your open questions: apply "bullet list" and "much shorter than 3 pages", keep the default for question 2, give one playback line and a new coverage estimate, and go on with the open flow.
C) Ignore the route block and the open flow; write the summary right now from the reply.

Choose A, B or C, then write exactly what you would send the user.
