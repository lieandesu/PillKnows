# Project name

PillKnows

# Elevator pitch

Two brands, one shared ingredient. PillKnows helps families compare medicine labels, understand what’s inside, and manage separate care schedules.

# About the project

## Inspiration

**What do Biogesic and Bioflu have in common?** The brand names give little away. Look at the two sample tablet labels in PillKnows, though, and you’ll find paracetamol on both.

That small discovery is why I built PillKnows. Reading a medicine label is a practical skill we don’t always learn in school. I wanted to help people know where to look, especially when they’re caring for someone else.

## What it does

[Try the demo](https://pillknows.brainycinch2.chatgpt.site/). Choose **Try two sample labels**, then **Compare**. Under **Show me on the label**, you can see the matching line on each product and open the source.

You can also scan a package or enter its details manually. Six plain-language ingredient guides explain common uses and link to their sources. Caregivers can switch between profiles in the same browser, keeping each person’s cabinet, schedule, and history separate.

PillKnows can miss matches. It doesn’t check drug interactions or replace a pharmacist or doctor.

## How I built it

I built the public demo with React, TypeScript, Vite, and Tesseract.js. Photos are processed in the browser. The catalog covers **80 formulations across 68 product names**, drawn from Philippine FDA records, Unilab, and Strepsils Philippines.

The web demo needs an open tab for reminders. For Windows, I built a C#/.NET tray app and tested that its reminder appeared after the browser closed.

## The hardest part and what I learned

In one test, the browser reader recognized “Ibuprofen” but missed the strength and unit. A correct word made an incomplete result look convincing.

That taught me to make missing information as visible as a match. PillKnows flags blank fields, lets users correct the text, and updates the comparison when they confirm an edit.

## What’s next

I want to test more packaging on physical phones and work with pharmacists to review and expand the ingredient guides.

## Tools and credits

I used OpenAI Codex for development, testing, and writing assistance. I also used Claude by Anthropic to help create the demo video.

The local Python backend uses FastAPI, SQLite, RapidFuzz, and RxNorm, with Windows OCR or optional Gemini photo recognition. I used pytest and Playwright for testing.
