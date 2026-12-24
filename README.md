# I Love You Aagi · A Bouquet in 117 Languages

An interactive 3D typographic bouquet woven from **20,350** `"I love you Aagi"` phrases across **117 languages**, preceded by a bouquet-matched blush-rose, dusty-lilac, and pearl wax-heart envelope intro with a playful runaway **"No"** button.

## Live Site
Hosted on GitHub Pages: `https://migraine-end.github.io/bouquet-for-aagi/`

## What's Inside
- **Color-Matched Envelope & Acceptance Prompt**: Sealed with a peony-pink wax heart seal and styled after the bouquet's blush pink, dusty rose, lilac mist, and orchid ivory palette. Opening it asks *"I know I haven't given you a bouquet yet… so would you accept this one for now?"* where **"No"** playfully escapes on hover, tap, click, or focus so only **"Yes! 💐"** can be clicked.
- **3D Bouquet Made of Text**: Pre-baked 2.5D sculptural point-cloud bouquet (`src/bouquet/data/bouquetPoints.json`) rendered with Three.js + custom GLSL shaders + a `4096×4096` Google Noto glyph atlas (the original sticker image is not included in this repository).
- **Interactive Explore Mode**: Drag to tilt, scroll/pinch to zoom, search any of the 117 languages by name or native script, replay the bloom or re-open the envelope, toggle fullscreen, or append `?reel` for the 9:16 terminal layout.

## Run Locally
```bash
npm install
npm run dev
```

Build static files:
```bash
npm run build
```

## Credits & License
Based on the MIT-licensed architecture of [RohitN22595/rose-of-117-languages](https://github.com/RohitN22595/rose-of-117-languages) and [migraine-end/merry-christmas-aagi](https://github.com/migraine-end/merry-christmas-aagi). See [LICENSE](LICENSE).
