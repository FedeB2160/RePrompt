# Video and audio generation (Sora, Runway, Kling, Veo, Claude Motion, Suno, ElevenLabs)

Shared rules: [core.md](../core.md). This file adds only what is specific to this channel.

Tell **video** apart from **audio/music/voice** right away: they are two
different families. For video, also tell **generated footage** (Sora,
Runway…) apart from **content animations** (Claude Motion: data, text, charts).

## Video (Sora, Runway, Kling, Veo)

### Key questions to answer

Fill these until coverage reaches the threshold (see [core.md](../core.md), *Coverage*).

1. **Subject and action**: what happens in the scene, who or what moves.
2. **Setting**: place, era, background, atmosphere.
3. **Camera movement**: static, pan, dolly in/out, orbit, tracking, drone,
   handheld.
4. **Visual style**: cinematic live action, 3D animation, anime, stop-motion,
   film look.
5. **Light and mood**: golden hour, neon at night, soft natural light.
6. **Duration and pacing**: seconds available, a single shot or several beats.
7. **Format**: 16:9 cinematic, 9:16 vertical for social.

### Recommended structure

One scene at a time, written like a director's note: first what is seen, then
how the camera moves, then style/light/mood.

```
[subject + action] in [setting]. [camera movement].
[visual style], [light/mood], [palette]. [duration/pacing]. [aspect ratio].
```

Example (Sora/Runway):

```
A barista latte-arting a cappuccino in a cozy specialty coffee shop, close-up on
the cup then a slow pull-back revealing the warm interior. Handheld camera,
slight motion. Cinematic live action, warm morning light through the window,
shallow depth of field. 5 seconds, 16:9.
```

### Levers

- One clear action per clip: models handle crowded scenes poorly.
- Set language (lens, dolly, golden hour) for a cinematic look.
- Specifying the camera movement avoids static or chaotic results.

## Content animations (Claude Motion)

**Claude Motion** (beta, Team and Enterprise plans) turns content into short
animations: an explainer for an all-hands, an animated chart for a deck, an
onboarding walkthrough. **It is not a video generator**: the animation is code
that animates text, charts, shapes and images, so it does **not** produce
realistic footage or people. In exchange it can be edited in detail (one word,
one number, one timing) without regenerating the rest, and it exports to **MP4**.

Choose Motion over Sora/Runway when the content is made of **data, text,
diagrams and steps** and precision matters; choose a video generator when you
need real scenes, people or environments.

### Key questions

1. **Who watches, and where**: all-hands, board deck, website, customer
   onboarding.
2. **Approximate duration**: e.g. 30 seconds.
3. **Source material**: reports, data, images to attach. The animation must be
   built on the real content, not invented.
4. **Message and sequence**: what must come across, and in which scenes/steps.
5. **Brand**: from the RePrompt setting `brand` (a brand skill name); if
   `brand` is null, use no brand (neutral style) unless the user names one.

### Recommended structure

```
Create a Motion animation of about [duration] for [audience], to be used in
[context]. Use the attached material: [files/data].
Main message: [one sentence].
Scenes:
1. [what appears and what animates]
2. [...]
Style: [brand from settings, if any; otherwise neutral], [calm/dynamic] pace,
short and readable text.
Final export: MP4.
```

Later corrections are given conversationally ("slow down the second scene",
"change the Q3 figure to 18%"): no new prompt is needed.

## Audio, music and voice (Suno, Udio, ElevenLabs)

### Key questions to answer

Fill these until coverage reaches the threshold (see [core.md](../core.md), *Coverage*).

- **Music (Suno/Udio)**: genre, mood, instruments, BPM/energy, vocals or not
  (and lyric language), structure (intro/verse/chorus), duration, final use
  (jingle, background, full track).
- **Voice (ElevenLabs)**: exact text to read, tone/emotion, pace and pauses,
  voice type (gender, age, accent), use (ad, audiobook, IVR).

### Recommended structure

Music:

```
[genre] [mood], [main instruments], [energy/BPM], vocals: [yes/no + language],
structure: [intro-verse-chorus], use: [jingle/background], duration: [s].
```

Voice: give the clean text + delivery directions in brackets or in a single
director's line ("warm, reassuring tone, slow pace, pause after the product
name").

### Levers

- For music, mood + instruments + a genre reference matter more than abstract
  descriptions.
- For voice, punctuation and pause cues drive the rhythm; short, clean text
  works better than dense paragraphs.
