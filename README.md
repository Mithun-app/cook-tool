# Mith App

Mith App is a mobile-first cooking measurement assistant. It combines camera capture, cautious ingredient weight estimates, recipe cue conversion, practical serving scaling, target guidance, personal vessel calibration, a prep list, recent estimates, and a hands-free step view.

## Run

Requires Node.js 18+. This repository uses the built-in Node HTTP server and has no runtime dependencies.

```sh
node server.js
```

Open [http://localhost:4173](http://localhost:4173). The browser needs localhost or HTTPS and camera permission. Docker is also available:

```sh
docker compose up --build
```

Copy `.env.example` to `.env` to enable hosted image analysis. Without a key, use the sample scans and recipe cue converter; the app does not invent a measurement from an unconfigured camera analysis.

## Architecture

```mermaid
flowchart LR
  Browser[Responsive PWA<br/>camera + recipe + voice] -->|static assets| Node[Node HTTP server]
  Browser -->|captured still only| Vision[Optional hosted vision API]
  Browser --> Local[localStorage<br/>prep + vessel profiles]
  Browser --> Recipe[In-browser recipe parser<br/>scaling + unit estimates]
```

## Features

- Camera preview, still capture and photo upload. Optional vision analysis returns an estimated mass, uncertainty range, confidence, and assumptions.
- Ingredient cue parsing for common kitchen ingredients, manual variant assumptions, personal vessel calibration, and a persistent local prep checklist.
- Recipe text scaling with practical fraction rounding, measurement shortcuts, ingredient-linked target setup, and seasoning/frying adjustment tips.
- Target guide compares the latest estimate with a requested amount. Voice readout, browser speech recognition commands, numbered cooking steps, and timers are supported when the browser provides those APIs.
- Recent estimates are saved locally so cooks can reopen their last five scans without repeating the capture.
- Installable PWA shell with offline-cached static assets and dark mode.

## Configuration

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port (default `4173`) |
| `OPENAI_API_KEY` | Optional server-side key for hosted image analysis |
| `VISION_MODEL` | Vision-capable Chat Completions model (default `gpt-4o-mini`) |

## Accuracy, privacy, and limitations

All amounts are estimates, never exact. Single RGB camera images cannot reliably infer vessel capacity, depth, packing, ingredient identity, or fill volume without a known reference. Lighting, perspective, shape, and ingredient form affect the result. Use a kitchen scale for baking and other precision work. The image prompt explicitly avoids allergen claims.

Live video remains in the browser. The app sends only a user-captured still to the configured hosted vision provider; it does not retain that image or stream video. Without a provider key, no camera-derived estimate is made. Prep data and calibrated vessel profiles stay in browser localStorage.

This MVP does not fetch YouTube transcripts, descriptions, or video frames. Paste the recipe text or video description in the recipe/cue inputs. The parser supports common explicit quantity lines and marks household terms such as “a pinch” as approximate. It does not replace a full LLM recipe extractor. The lightweight local serving parser expects ingredient lines such as `2 cups flour` and numbered steps.

## Accuracy roadmap

1. Add a provider interface with hosted and local vision implementations and benchmark the fill-level estimator against labeled fixture images.
2. Train/fine-tune vessel and fill-level detection for teaspoons, tablespoons, cups, and common household vessels.
3. Add explicit calibration-object detection and saved cup/spoon profiles to vision inference.
4. Add optional depth/LiDAR support on compatible phones and compare estimates against scale measurements.
5. Add transcript retrieval and schema-validated recipe extraction with an explicit source/fallback indicator.
