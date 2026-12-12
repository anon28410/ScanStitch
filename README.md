<div align="center">

<br />

# ScanStitch

**A lightweight, client-side mobile document scanner and duplex PDF stitcher.**

<p>
  <img src="https://img.shields.io/badge/React-18-18181B?style=flat-square&labelColor=F4F4F5" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5-2563EB?style=flat-square&labelColor=EFF6FF" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=flat-square&labelColor=F0F9FF" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Export-A4_PDF-10B981?style=flat-square&labelColor=ECFDF5" alt="A4 PDF Export" />
  <img src="https://img.shields.io/badge/Processing-100%25_Local-18181B?style=flat-square&labelColor=F4F4F5" alt="100% Local Processing" />
</p>

<p>
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#interface">Interface</a> &nbsp;·&nbsp;
  <a href="#scanning-modes">Scanning Modes</a> &nbsp;·&nbsp;
  <a href="#privacy--metadata">Privacy &amp; Metadata</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick Start</a> &nbsp;·&nbsp;
  <a href="#local-development">Development</a>
</p>

<table width="100%">
  <tr>
    <td width="50%" align="center" valign="top">
      <a href="assets/scanner-preview.png">
        <img src="assets/scanner-preview.png" alt="ScanStitch Mobile Scanning Viewfinder" width="320" />
      </a>
      <br />
      <strong>Scanning Viewfinder</strong><br />
      <sub>Line-based duplex HUD, 1px optical reticle &amp; multi-lens selector</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <a href="assets/export-preview.png">
        <img src="assets/export-preview.png" alt="ScanStitch Mobile Review and Export View" width="320" />
      </a>
      <br />
      <strong>Review &amp; Export</strong><br />
      <sub>Interleaved page grid, lossless PNG toggle &amp; A4 PDF export</sub>
    </td>
  </tr>
</table>

</div>

<br />

ScanStitch turns your phone's browser into a fast, one-handed document scanner with built-in **odd/even duplex stitching**. Every capture, greyscale filter pass, page reorder, and A4 PDF export happens entirely in your browser—leaving behind no server uploads, no accounts, and no embedded EXIF or GPS metadata.

---

## Features

- **Odd / Even Duplex Stitching** — Scan all odd-numbered pages in one pass, flip your physical stack, and scan the even-numbered pages in a second pass. Toggle **Reverse Even** if you flipped the stack upside down (`6, 4, 2`), and ScanStitch automatically interleaves them into reading order (`1, 2, 3, 4...`).
- **Multi-Camera & Lens Switching** — Automatically enumerates available `videoinput` devices once camera permission is granted, letting you switch between ultrawide, main, telephoto, or front lenses directly from the viewfinder.
- **High-Contrast Document Filter (`B&W`)** — Applies an in-browser high-contrast greyscale filter during capture to make printed text crisp and legible.
- **Lossless Export Toggle (`PNG`)** — Choose between compact `JPEG` (`0.88` quality, capped at `2000px` for uploaded files) or full-resolution lossless `PNG` capture and uncompressed PDF embedding.
- **Review, Reorder & Retake** — Inspect stitched thumbnails in the review grid, move pages earlier or later, retake individual pages, or switch between **Standard** and **Odd / Even** modes at any time.
- **Desktop & Fallback Support** — Includes a native file/camera upload fallback (`File`) and a built-in simulated page generator (`Mock`) for testing without a camera.

---

## Scanning Modes

| Mode | Best For | How It Works |
| :--- | :--- | :--- |
| **Standard** | Single-sided sheets or loose pages | Appends each captured page sequentially in the order it is scanned. |
| **Odd / Even** | Double-sided stacks without a duplex feeder | Captures **Pass 1 (Odd)** and **Pass 2 (Even)** separately, then interleaves them automatically. Enable **Reverse Even** when scanning the flipped stack from back to front. |

---

## Privacy & Metadata

- **Zero Server Uploads** — All image processing and PDF generation (`jsPDF`) runs locally on your device.
- **EXIF & GPS Stripping** — Both live camera frames (`captureFromVideo`) and uploaded photos (`captureFromFile`) are drawn onto an HTML `<canvas>` and re-encoded via `canvas.toDataURL()`. This discards all EXIF, IPTC, and XMP metadata, including GPS coordinates, device make/model, and original capture timestamps.
- **Minimal PDF Headers** — The exported PDF contains only the rendered page images and standard `jsPDF` producer metadata.

---

## Quick Start

Install dependencies and start the local HTTPS development server (required by mobile browsers for `getUserMedia` camera access):

```bash
npm install
npm run dev
```

Open the network URL printed by Vite on your phone and accept the self-signed local development certificate (`@vitejs/plugin-basic-ssl`) to enable camera access over your local network.

---

## Local Development

Build the production bundle and run TypeScript checks:

```bash
npm run build
```

Preview the production build locally over the network:

```bash
npm run preview
```

<details>
<summary><strong>Tech Stack &amp; Project Structure</strong></summary>

- **Framework &amp; UI:** React 18, TypeScript 5, Vite 6, Tailwind CSS v4
- **PDF Generation:** `jspdf` (A4 portrait output with aspect-ratio-preserving centring)
- **Dev HTTPS:** `@vitejs/plugin-basic-ssl` for local mobile camera testing

```text
.
├── assets/                 # Mobile UI preview screenshots
├── index.html              # App shell and mobile viewport configuration
├── vite.config.ts          # Vite, Tailwind CSS v4, and local HTTPS setup
├── src/
│   ├── main.tsx            # React entry point
│   ├── index.css           # Tailwind CSS import and modal backdrop rules
│   ├── types.ts            # Shared scan mode, pass, and page types
│   ├── App.tsx             # Camera lifecycle, page state & PDF export orchestration
│   ├── components/
│   │   ├── CameraView.tsx      # Line-based viewfinder, options drawer & lens selector
│   │   ├── ReviewView.tsx      # Page grid, native lightbox & export dock
│   │   └── ConfirmDialog.tsx   # Accessible native confirmation modal
│   └── utils/
│       └── scanner.ts      # Canvas capture, B&W filter, interleaving & PDF export
└── package.json
```

</details>
