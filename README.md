# THE SHERU SHOW

A separate, cinematic Three.js founder showdown. Five exact questions, 20 exact answer choices, Aura scoring, supplied meme audio, two endings and real 1080×1920 result reels. Runs entirely in the browser; no AI API key, backend or npm dependencies.

## Run

```sh
npm run dev
# http://localhost:4174
npm test
npm run check
```

Serve `dist/` from any HTTP static host. Opening index.html as a file URL does not work because the rig files are fetched. The published Sites target is `https://the-sheru-show-ishan.smokyanole32.chatgpt.site`; access is owner-private unless changed explicitly. `.openai/hosting.json` belongs only to `appgprj_6b1de00c3ef88191baf9c01577005fef`.

## Play

Enter a founder name. Tap an answer or use 1–4. Escape pauses, Space advances reactions, and the visible controls support touch. Hold a reaction to read the entire unabridged dialogue. All chosen answers and roasts can be reviewed after the ending. There are no timeout penalties or auto-selected answers.

Aura starts at 500; savage +150, safe +50, cringe −150, floored at 0. Victory occurs immediately at 999 or above. Consequently four savage answers win at question four; the five-round route D/B/D/B/B wins with 1050. All five questions are in the data and reachable. A fast run targets approximately 30 seconds; reading all the long supplied dialogue requires longer. A run below 999 after question five ends in a full blackout and DEPRESSION.

The 6-second introduction animates Sheru's Aura to 999+. Victory animates Sheru standing, approaching the founder and sitting near their feet with the exact punchline. The scene uses the original lion Sheru and denim founder rig files, both supplied bodyguard implementations (Brock and Varga), and the first supplied HTML as Ashneer's reaction model.

## Audio and assets

All seven MP3s from the supplied folder are copied, mapped and decoded. Source HTML files and the exact original build brief are retained in `reference/`. Three.js r128 is vendored with its MIT license. No CDN or external font is required.

Missing supplied assets: Sheru's signature entry song; recorded Ashneer, Jethalal and Peyush clips; a classic sad-meme clip; voice recordings for the question/response dialogue. These slots currently use subtitles, character animation and original synthesized effects. They are not presented as the original recordings. No additional meme image or video templates existed in the supplied folder.

## Mobile and desktop

Responsive full-screen game with a desktop stage/answer split and a mobile stage above scrollable answers. Touch targets, pause on background, bounded pixel ratio (1.35 mobile / 1.7 desktop), 30 fps mobile stage updates, 1024 mobile shadow maps, reduced-motion handling, and readable untruncated text. This is a responsive web game, not a signed iOS/Android binary. Physical-device GPU performance remains to be tested.

## Result exports

After either ending, a personalized 12-second vertical reel records automatically. Canvas captureStream(30) plus MediaRecorder selects MP4/H.264/AAC where available, otherwise supported WebM. The reel includes an animated 3D scene, dynamic founder name, actual score, title, branding and CTA. Audio contains original synthesized stings, respects mute, and does not record the microphone. Exports are cancelled if the tab becomes hidden, with an actionable retry message.

Download, playback preview, native file sharing where supported, download fallback, and a personalized 1080×1920 PNG are included. Two pre-rendered generic MP4s are available as clearly labelled backups; they are not personalized. Backups are loaded only when clicked, not on initial page load. OS share-sheet delivery is not automated.

## Verification

- 8 automated tests, including all 1024 answer sequences, all 20 options, duplicate-input guards, threshold 998/999, five-round victory, pause/clear timeline and exact source-text fidelity.
- Syntax validation for every app module, HTML asset references, and isolated deployment manifest.
- Desktop browser full victory run at 1100 and mobile-width full five-question defeat run at 0.
- 390×844 mobile layout and desktop 1149×828 layout visually inspected.
- All 10 reaction effects rendered and all 7 MP3s decoded in browser QA.
- Personalized victory and defeat MP4s downloaded: 1080×1920, 12.012 / 12.015 seconds. PNG download verified.
- Generic backup MP4s decoded end-to-end with FFmpeg: H.264 + AAC, 9:16, approximately 30 fps and 12 seconds. Representative frames inspected.
- No browser console errors or warnings during tested flows.
- All 30 original project files matched their audit hashes. Previous live site returned HTTP 200. Its deployment was not modified.

Browser QA harness: serve the project root on port 4175 and visit `/tests/browser.html`. It can render every reaction and regenerate the generic backup videos. The harness is excluded from the public static directory.

## Source map

- `dist/src/core/config.js`: one scoring/timing configuration.
- `dist/src/core/game.js`: state, terminal gates, snapshot and pausable timeline.
- `dist/src/data/questions.js`: complete exact question, option and dialogue data.
- `dist/src/data/memes.js`: distinct reaction/audio mappings.
- `dist/src/scene/scene.js`: stage, lights, rig loader, cinematic cameras, poses, effects.
- `dist/src/scene/{ashneer,badger,wolf}.js`: supplied mesh constructors adapted into modules.
- `dist/src/audio/audio.js`: unlock, decode, playback, synthesized effects, mute and recording audio bus.
- `dist/src/result/video.js`: personalized 12-second reels, PNGs, sharing and cleanup.
- `dist/src/main.js`: UI, game flow, keyboard/touch input, accessibility and export controls.
- `dist/styles.css`: desktop and mobile layouts.
- `tests/`: state tests, static checks and browser QA harness.

## Previous project protection

The old game is BEAT THE SCROLL at `https://beat-the-scroll-jammie-ishan.smokyanole32.chatgpt.site`, Site `appgprj_6b1d3eced17c81919d8ed98bfa6e9a7c`. Its local source is `/Users/ishanugale/Documents/Codex/2026-12-12/i-need-to-build-all-of/work/beat-the-scroll`. It was only read. Original assets were copied, never edited. The new stage adapts its plum/cream/gold palette, lighting, circular-platform geometry and character rigs, with a new investor throne setup. No island exploration or old gameplay code is included.
