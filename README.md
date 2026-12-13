# Diary

A desktop journal that looks and feels like a real notebook: handwritten pages, marker and fountain-pen inks, polaroids you can drag through your writing, a freehand pen and highlighter, and little voice notes pinned to the page.

Everything stays on your own computer. There is no account and no cloud.

![The diary open on a page with a polaroid, red-marker words and a voice note](docs/diary-spread.png)

## Features

- **Handwritten pages.** Entries are set in a handwriting font on ruled paper, one page per entry, with an index of past pages on the left.
- **Inks.** Blue, black and red markers plus blue-black, sepia, green and pencil, or any colour you pick. Select a few words to give just those words their own ink.
- **Polaroids.** Paste a photo (Ctrl+V), drop one in, or use the photo button. It lands at the top of the page as a polaroid; drag it anywhere and the text wraps around it. Click it to see it large and add a caption.
- **Pen and highlighter.** Draw or scribble with the mouse, sweep a see-through highlighter over lines, erase strokes and undo. A swatch sets colour, opacity and size.
- **Voice notes.** Record up to two minutes from the microphone. The note becomes a small tag with a waveform that you can play, drag and remove.
- **Voice typing.** Press the voice typing button and speak: each time you pause, what you said is written in at the cursor. It runs offline with a Whisper speech model inside the app (English), so your voice never leaves your computer.
- **Dates.** Click the date to move a page to another day and time.
- **Search, backup and restore.** Search across pages and captions, and save everything (photos and recordings included) to one backup file.

![The page close-up with the pen's colour swatch open and a highlighted line](docs/diary-tools.png)

## Run it

You need [Node.js](https://nodejs.org) 22 or later. The app is built and tested on Windows.

```powershell
npm install
npm run fetch-model
npm start
```

`npm run fetch-model` downloads the voice typing model (Whisper base, English, about 76 MB) into `models/`, once. After that the app never goes online for it. If npm skipped Electron's install script, run `node node_modules/electron/install.js` before `npm start`.

## Build and install on Windows

```powershell
npm run build
npm run install-app
```

`npm run build` packages the app, with the voice typing model, into `dist\Diary-win32-x64\Diary.exe`. `npm run install-app` copies it to `%LOCALAPPDATA%\Programs\Diary` and adds **Diary** shortcuts to the Desktop and the Start menu. Close Diary before reinstalling.

Your pages live in `%APPDATA%\Diary` and are not touched by rebuilding or reinstalling. Use **Back up** in the app to keep a copy.

## Keyboard

| Keys | Does |
| --- | --- |
| Ctrl+N | New page |
| Ctrl+F | Search |
| Ctrl+V | Paste a photo as a polaroid |
| Ctrl+Z | Undo the last voice-typed phrase (while writing) |
| T, P, H, E | Write, pen, highlighter, eraser (when not typing) |
| Ctrl+Z | Undo the last stroke (in a drawing tool) |
| Esc | Back to writing, close popups |

## How it's built

- **One page:** the whole app is [index.html](index.html), plain HTML, CSS and JavaScript with no framework.
- **Electron:** [main.js](main.js) opens it in a frameless window and allows the microphone (never the camera) for voice notes.
- **Storage:** text, inks and layout go in `localStorage`; photos and recordings are kept as blobs in IndexedDB.
- **Photos and voice notes in the text:** each one's place is saved as a small marker inside the page text, so it moves with the words.
- **Voice typing:** the page cuts your speech into phrases at each pause. [voice-service.mjs](voice-service.mjs) turns each phrase into text in a background process, using [Transformers.js](https://github.com/huggingface/transformers.js) and the [Whisper base.en](https://huggingface.co/onnx-community/whisper-base.en) model, read from a local folder with downloads switched off.
- **Icon:** [make-icon.ps1](make-icon.ps1) draws the book-and-ribbon icon.

## Fonts

- **Hyraun:** the handwriting.
- **[Caveat](https://github.com/googlefonts/caveat):** the fallback handwriting, used for any character Hyraun lacks.
- **[Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand):** the small labels.

Caveat and Patrick Hand are under the SIL Open Font License (see [fonts/](fonts/)).

## License

MIT, see [LICENSE](LICENSE). The fonts keep their own licenses. The Whisper model is OpenAI's, released under the MIT license; Transformers.js is under the Apache 2.0 license.
