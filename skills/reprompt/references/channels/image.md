# Image generation (Midjourney, DALL-E, Stable Diffusion, Flux, Nano Banana)

Shared rules: [core.md](../core.md). This file adds only what is specific to this channel.

## Key questions to answer

Fill these until coverage reaches the threshold (see [core.md](../core.md), *Coverage*).

1. **Subject**: what or who is at the center of the image, with identifying
   details.
2. **Style**: photography, illustration, 3D render, oil painting, watercolor,
   pixel art, the style of an era or a school (no names of living artists).
3. **Framing and composition**: close-up, wide shot, top-down view, rule of
   thirds, centered subject.
4. **Light and atmosphere**: golden hour, soft studio light, backlight, neon at
   night, fog; mood (dramatic, serene, gloomy).
5. **Color palette**: warm or cool dominants, a specific palette, monochrome.
6. **Format and use**: aspect ratio and where the image will end up (social
   post, cover, print); this sets proportions and detail density.
7. **What to exclude**: unwanted elements (for negative prompts, where
   supported).

## Recommended structure

Image generators weigh keyword **order** and **density**, not discursive prose.
Build from the subject toward the details, then the parameters:

```
[main subject + details], [action/pose], [setting/background],
[style], [framing/composition], [lighting], [color palette], [rendering/quality]
```

- **Midjourney**: comma-separated keywords + trailing parameters
  (`--ar 16:9 --style raw --q 2`). `::` can set relative weight.
- **DALL-E / ChatGPT**: works better with complete, descriptive
  natural-language sentences; stay specific about style and framing.
- **Stable Diffusion / Flux**: dense keywords + a separate **negative prompt**
  for what must NOT appear; quality settings or the sampler are often given.
- **Nano Banana (Gemini 2.5 Flash Image)**: prefers **descriptive
  natural-language prose** to a string of keywords. Describe the scene as you
  would to a person, in one sentence or a short paragraph. It is built for
  **conversational editing**: it starts from one or more uploaded images and
  changes them following natural-language instructions ("change the background
  to a beach at sunset", "remove the person on the left", "make the jacket
  red"). Strengths to exploit in the questions and the prompt:
  - **subject/character consistency** across images or successive edits (keep
    the same face or product): state it explicitly;
  - **merging several reference images** (e.g. "put the product from photo 1
    into the scene from photo 2");
  - **targeted edits** that leave the rest intact ("change only…, keep the
    background unchanged");
  - **text in the image** rendered reliably: put the exact text in quotes.
  It takes no parameters like `--ar`: state the format/aspect ratio in words
  and, for editing, refer to the uploaded images by describing them.

Give the aspect ratio that fits the use (1:1 square social, 16:9 cover,
9:16 stories/reels, 3:2 print).

## Levers that improve results

- Concrete photographic terms (85mm lens, f/1.8, bokeh) for photorealism.
- Generic, descriptive style references instead of names of living artists.
- Consistency: do not mix contradictory styles (e.g. "photorealistic" +
  "cartoon").
- Negative prompts for common defects (deformed hands, stray text, watermarks).

## Example

Raw input: "an image for the launch post of our new management software"

After the questions (modern, clean style, dashboard mockup on a laptop, bright
office, blue brand palette, 16:9 for LinkedIn), Midjourney prompt:

```
modern office desk with an open laptop showing a clean software dashboard UI,
blue and white color palette, bright natural daylight from a window, shallow
depth of field, professional product photography, minimalist, high detail
--ar 16:9 --style raw --q 2
```

Same goal for **Nano Banana**, starting from an uploaded screenshot of the
product (natural prose, conversational editing):

```
Starting from the image I uploaded of our management software, place it on the
screen of an open laptop on a bright, modern office desk, with natural light
from a window and a palette in our brand's blue tones.
Keep the interface shown in the screenshot unchanged and legible.
Horizontal 16:9 composition suited to a LinkedIn post, in a professional,
minimal product photography style.
```
