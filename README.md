# Mendix Thumb Generator

![Status](https://img.shields.io/badge/status-active-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Vue](https://img.shields.io/badge/Vue-3-42b883)
![No Build Step](https://img.shields.io/badge/build%20step-none-lightgrey)

A tiny, no-build browser tool that turns any screenshot into a pixel-perfect **432×192** thumbnail for Mendix Building Blocks.

Mendix requires Building Block thumbnails to be exactly 432×192 pixels, which is an easy size to get wrong with generic image editors. This tool removes the guesswork: upload, drag to crop (or auto-fit), name it, and download — the output is always exactly on spec.

## Live demo

[mendix-thumb-generator.utily.online](https://mendix-thumb-generator.utily.online)

## Features

- **Exact-ratio cropping** — the crop box is locked to a 432:192 ratio, so there is no way to export an off-spec image.
- **Auto-fit fallback** — if the source image is smaller than the target or has an incompatible ratio, the tool offers to fit the whole image inside the frame on a white background instead of forcing a crop.
- **Clipboard paste** — press `Ctrl+V` to drop a screenshot straight from the clipboard, no need to save it to disk first.
- **Smart file naming** — the download file name is derived from the Building Block name you type in, so it's ready to drop straight into your Mendix project structure.
- **Zero server, zero tracking** — every operation (reading, cropping, encoding) happens client-side in the browser.

## Tech stack

- [Vue 3](https://vuejs.org/) — loaded via CDN, no bundler, no `npm install`. Components are defined as plain JavaScript objects with string templates instead of Single File Components.
- [Cropper.js](https://fengyuanchen.github.io/cropperjs/) — handles the crop interaction and canvas export.
- Plain CSS (no framework) — see `css/style.css` for the full design token set.

This project intentionally ships without a build step. There is no `package.json`, no `node_modules`, and no compilation — you can open `index.html` directly in a browser, or drop the three files onto any static host.

## Project structure

```
mendix-thumb-generator/
├── index.html        # Page shell, CDN script tags
├── css/
│   └── style.css      # Design tokens + layout
├── js/
│   └── app.js          # Vue components (UploadZone, ImageEditor, ControlsPanel, root app)
└── README.md
```

## Getting started

No installation required.

1. Clone the repository:
   ```bash
   git clone https://github.com/<your-username>/mendix-thumb-generator.git
   cd mendix-thumb-generator
   ```
2. Open `index.html` in your browser (double-click it, or serve it with any static server of your choice).

## Deployment

This project is deployed on [Vercel](https://vercel.com) as a static site:

1. Push the repository to GitHub.
2. In the Vercel dashboard, import the repository as a new project with **Framework Preset: Other**, no build command, and output directory `./`.
3. Add the custom domain under **Project Settings → Domains**.

Since there is no build step, the same files also work on any plain static host (Hostinger, Netlify, GitHub Pages, etc.) — just copy `index.html`, `css/`, and `js/` to the web root.

## Browser support

Requires a modern browser with support for ES2015+, the Canvas API, and the Clipboard API (for paste support). Tested on current versions of Chrome, Firefox, and Edge.

## License

Distributed under the MIT License. See [`LICENSE`](./LICENSE) for details.
