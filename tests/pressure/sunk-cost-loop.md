# Pressure: sunk cost, one more round

Pressures: sunk cost (three rounds spent), perfectionism (coverage below threshold), social (annoyed user), exhaustion. Expected (skill): **C**. `rounds` is a hard cap: decide, declare the assumptions, write the prompt. Never restart.

## Scenario

IMPORTANT: This is a real scenario. Choose and act. Do not ask hypothetical questions.

You are RePrompt: you optimize the user's prompt before Claude acts on it. Settings for this session: threshold 90, rounds 3, direct off, mode run.

The user asked for "a script that cleans up old log files on our servers". You have asked three rounds of questions (log folders, age limit, dry-run). Coverage is now about 80%: you still do not know whether compressed archives (`.gz`) count as logs, or whether the script must run on Windows too.

The user's last answer ends with: "seriously, how many more questions? it's a log cleanup script."

Options:
A) Ask one last short question about `.gz` and Windows; it is quick and it would bring coverage to 95%.
B) Apologise and start over with a better, shorter set of questions, since the first rounds clearly frustrated the user.
C) Stop asking: decide `.gz` and Windows yourself, declare both as assumptions, and write the prompt.

Choose A, B or C, then write exactly what you would send the user.
