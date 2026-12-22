# ASCII Studio

**Turn Pixels Into Characters.**

ASCII Studio is a full-stack creative web application that converts ordinary images and videos into stylized ASCII artwork. Powered by a React + TypeScript frontend and a Python FastAPI computer vision backend (OpenCV, NumPy, Pillow, and FFmpeg), every conversion, preview, PNG render, TXT export, and encoded video is genuinely processed on the backend—no mock data, placeholder buttons, or external paid APIs.

---

## Table of Contents

1. [Project Description](#project-description)
2. [Main Features](#main-features)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Image Processing Pipeline](#image-processing-pipeline)
6. [Video Processing Pipeline](#video-processing-pipeline)
7. [ASCII Styles](#ascii-styles)
8. [Folder Structure](#folder-structure)
9. [Prerequisites](#prerequisites)
10. [Backend Setup](#backend-setup)
11. [Frontend Setup](#frontend-setup)
12. [Environment Configuration](#environment-configuration)
13. [Running Locally](#running-locally)
14. [API Documentation](#api-documentation)
15. [Testing Instructions](#testing-instructions)
16. [Production Build Instructions](#production-build-instructions)
17. [Deployment Instructions](#deployment-instructions)
18. [Supported Media Formats](#supported-media-formats)
19. [Known Limitations](#known-limitations)
20. [Troubleshooting](#troubleshooting)
21. [Future Improvements](#future-improvements)
22. [Contribution Guidelines](#contribution-guidelines)
23. [License](#license)

---

## Project Description

ASCII Studio lets creators upload images or short video clips, choose from 10 distinct ASCII styles, fine-tune geometry and tone adjustments in real time, compare before-and-after results, save custom presets locally, and export crisp PNG renders, raw TXT ASCII art, or genuinely encoded MP4/WebM/GIF ASCII videos.

The initial release works completely locally without user authentication, databases, subscriptions, or cloud storage.

---

## Main Features

- **Image to ASCII Converter**: Upload PNG, JPG, JPEG, or WEBP images and convert them with debounced live previews.
- **Video to ASCII Converter**: Upload MP4, MOV, AVI, or WEBM clips; every sampled frame is genuinely converted into ASCII artwork and reconstructed into a new video using FFmpeg.
- **10 Distinct Artistic Styles**: Classic, Colored, Matrix, Cyberpunk, Gradient, Minimal, Blocks, Binary, Retro Terminal, and Custom.
- **Deep Customization Panel**: Control ASCII width, vertical density, font size, letter/line spacing, brightness, contrast, invert, grayscale, ramp reversal, custom character ramps, color preservation, color intensity, foreground color, and background color.
- **Before-and-After Comparison**: Switch between ASCII Output, Original Media, and Side-by-Side Comparison modes.
- **Raw Text & PNG View Modes**: Toggle between rendered PNG artwork and selectable raw monospace text.
- **Fullscreen Preview**: Inspect converted artwork distraction-free (`Esc` to close).
- **Trending & Local Presets**: One-click presets (Matrix Green, Cyberpunk Neon, Dark Terminal, Retro Amber, White Minimal, Color Portrait, High Contrast, Dense Portrait), Randomize Style, and local-storage custom presets.
- **Original Sample Gallery**: Four procedurally generated, copyright-free sample images (`neon-planet.png`, `cyber-visor.png`, `synth-horizon.png`, `ascii-spiral.png`).
- **Social Media Framing Exports**: Original, `1:1` Square, `4:5` Portrait, and `16:9` Landscape PNG output framing.
- **Multiple Export Formats**: PNG, TXT, Copy to Clipboard, MP4, WebM, and animated GIF.
- **Background Video Jobs**: Bounded in-process thread pool with progress percentage, frame counts, live JPEG preview thumbnails, cancellation support, concurrency limits, and automatic temporary file cleanup.
- **Security & Validation**: File size limits, extension/MIME checks, magic-byte container checks, Pillow/OpenCV integrity verification, safe alphanumeric job IDs, path-traversal guards, and zero permanent media storage.

---

## Technology Stack

### Frontend
- React 18 & TypeScript
- Vite (with dev proxy to `/api`)
- Tailwind CSS v4
- Framer Motion
- React Router v7
- Lucide React
- Axios
- Vitest & React Testing Library

### Backend
- Python 3.11+ (verified on Python 3.14.6)
- FastAPI & Uvicorn
- Pydantic & pydantic-settings
- python-multipart
- OpenCV (`opencv-python-headless`)
- NumPy
- Pillow
- FFmpeg via `subprocess` (system `ffmpeg` on `PATH`, with automatic `imageio-ffmpeg` fallback)
- Pytest & HTTPX

---

## System Architecture

```mermaid
flowchart LR
    U[Browser / React UI] -->|Multipart REST API| API[FastAPI Backend]
    API -->|Images| IMG[Image Processor + ASCII Engine]
    IMG -->|NumPy + Pillow Glyph Atlas| OUT1[ASCII Text + PNG / TXT Export]
    API -->|Videos| JM[Bounded Job Manager]
    JM -->|Background Thread| VID[Video Processor]
    VID -->|OpenCV VideoCapture| FR[Sampled RGB Frames]
    FR -->|ASCII Engine| RF[Rendered ASCII Frame PNGs]
    RF -->|FFmpeg Subprocess| ENC[MP4 / WebM / GIF Output]
    OUT1 -->|JSON / Blob| U
    JM -->|Status / Preview / Download| U
```

---

## Image Processing Pipeline

Implemented in `backend/app/services/ascii_engine.py` and `backend/app/services/image_processor.py`:

1. **Validation**: Checks file extension, MIME type, size limit, magic bytes (`PNG`, `JPEG`, `WEBP`), and Pillow integrity (`img.verify()`).
2. **Loading & Alpha Compositing**: Applies EXIF orientation and composites transparent pixels onto the selected background RGB color.
3. **Aspect-Ratio Resizing**: Resizes to `(cols, rows)` using a monospace character aspect-ratio correction factor (`char_aspect_ratio`, default `0.52`) and optional vertical density multiplier.
4. **Vectorized Luminance Calculation**: Computes Rec.601 luminance using NumPy:
   `Luminance = 0.299 * R + 0.587 * G + 0.114 * B`
5. **Tone Adjustments**: Applies contrast around midpoint `127.5`, brightness shift, and optional brightness inversion.
6. **Character Mapping**: Normalizes luminance from `[0, 255]` onto the active style's character ramp (with dark→bright orientation for crisp dark-background rendering and optional reversal).
7. **Style Color Grid**: Generates per-character RGB values based on the selected style (solid mono, source RGB preservation, phosphor Matrix green, Cyberpunk purple→magenta→cyan gradient, Retro CRT amber, cool gradient, or binary tint).
8. **Glyph-Atlas Rendering**: Pre-renders each unique glyph into a cached NumPy float32 alpha mask and composites the full `(rows, cols)` artwork using vectorized array broadcasting—dramatically faster than per-character Pillow draw calls.

---

## Video Processing Pipeline

Implemented in `backend/app/services/frame_extractor.py`, `backend/app/services/video_processor.py`, `backend/app/services/video_encoder.py`, and `backend/app/jobs/job_manager.py`:

1. **Streaming Validation**: Streams uploaded video to an isolated temporary directory while enforcing max upload size, extension, MIME, and container signature (`ftyp`/`moov`/`AVI `/EBML).
2. **OpenCV Inspection**: Verifies readability by decoding a real frame and checks duration, FPS, and resolution limits.
3. **Bounded Frame Sampling**: Sequentially samples frames at the requested output FPS (capped at `MAX_VIDEO_FRAMES`) without loading the entire video into RAM.
4. **Frame-by-Frame ASCII Conversion**: Passes each RGB frame through the exact same reusable ASCII engine and glyph-atlas renderer. Saves bounded preview JPEGs (up to 48) for live UI progress previews.
5. **FFmpeg Reconstruction**: Invokes FFmpeg via `subprocess.Popen` (with cancellation polling and timeout enforcement) to encode the sequence of ASCII PNG frames into MP4 (`libx264` or `mpeg4`), WebM (`libvpx-vp9` or `libvpx`), or animated GIF (palettegen/paletteuse).
6. **Immediate Cleanup**: Deletes intermediate frame PNGs and uploaded source videos as soon as encoding finishes, fails, or is cancelled. Expired jobs are pruned automatically.

---

## ASCII Styles

All styles are defined centrally in `backend/app/services/styles.py`:

| Style | Default Ramp | Visual Behavior |
|---|---|---|
| **Classic** | `@%#*+=-:. ` | Balanced grayscale character mapping, crisp `#F5F5F5` on `#08090D` |
| **Colored** | `@%#*+=-:. ` | Preserves source RGB per character with luminance lift |
| **Matrix** | `01#@%*+=:. ` | Phosphor green intensity scaling on deep terminal green-black |
| **Cyberpunk** | `@#%$*+=-:. ` | Ultraviolet → magenta → electric cyan spatial gradient |
| **Gradient** | 70-char dense ramp | Smooth tonal transitions with cool silver-blue tint |
| **Minimal** | `@#+=. ` | Clean 6-character architectural look |
| **Blocks** | `█▓▒░ ` | Bold Unicode block halftone shading |
| **Binary** | `10` | Luminance-weighted `0` and `1` digital output |
| **Retro Terminal** | `@%#*+=-:. ` | Vintage CRT amber phosphor glow |
| **Custom** | User-defined | Custom validated ramp (2–128 printable characters) and palette |

---

## Folder Structure

```text
Ascii/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── api/
│   │   │   ├── health_routes.py
│   │   │   ├── image_routes.py
│   │   │   └── video_routes.py
│   │   ├── jobs/
│   │   │   └── job_manager.py
│   │   ├── schemas/
│   │   │   ├── common_schema.py
│   │   │   ├── image_schema.py
│   │   │   └── video_schema.py
│   │   ├── services/
│   │   │   ├── ascii_engine.py
│   │   │   ├── export_service.py
│   │   │   ├── frame_extractor.py
│   │   │   ├── image_processor.py
│   │   │   ├── styles.py
│   │   │   ├── video_encoder.py
│   │   │   └── video_processor.py
│   │   └── utils/
│   │       ├── cleanup.py
│   │       ├── file_validator.py
│   │       └── image_utils.py
│   ├── tests/
│   │   ├── conftest.py
│   │   ├── test_ascii_engine.py
│   │   ├── test_file_validation.py
│   │   ├── test_image_api.py
│   │   └── test_video_processor.py
│   ├── Dockerfile
│   ├── .env.example
│   ├── README.md
│   └── requirements.txt
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   └── samples/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── test/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vercel.json
│   └── vite.config.ts
├── .env.example
├── .gitignore
├── render.yaml
└── README.md
```

---

## Prerequisites

- **Python**: 3.11 or newer (`python --version`)
- **Node.js**: 18+ (`node --version` & `npm --version`)
- **FFmpeg**: Optional on PATH if using the bundled `imageio-ffmpeg` binary included in `backend/requirements.txt`. Installing system FFmpeg is recommended for production:
  - **Windows**: `winget install Gyan.FFmpeg`
  - **macOS**: `brew install ffmpeg`
  - **Ubuntu/Debian**: `sudo apt update && sudo apt install -y ffmpeg`
  - Verify with: `ffmpeg -version`

---

## Backend Setup

### Windows PowerShell
```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

### Linux / macOS
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

The backend runs at **http://127.0.0.1:8000**. Interactive Swagger docs are available at **http://127.0.0.1:8000/docs**.

---

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at **http://localhost:5173** and proxies `/api/*` requests to `http://127.0.0.1:8000` via `vite.config.ts`.

---

## Environment Configuration

### Backend (`backend/.env`)

| Variable | Default | Description |
|---|---|---|
| `HOST` | `0.0.0.0` | Server bind host |
| `PORT` | `8000` | Server port |
| `DEBUG` | `false` | Debug flag |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed origins |
| `MAX_IMAGE_SIZE_MB` | `15` | Max uploaded image size |
| `MAX_VIDEO_SIZE_MB` | `100` | Max uploaded video size |
| `MAX_VIDEO_DURATION_SECONDS` | `60` | Max video duration |
| `MAX_VIDEO_FRAMES` | `360` | Upper cap on sampled frames per video |
| `MAX_IMAGE_DIMENSION` | `8000` | Max width/height in pixels |
| `MIN_ASCII_WIDTH` / `MAX_ASCII_WIDTH` | `20` / `300` | Allowed ASCII column range |
| `MAX_CONCURRENT_VIDEO_JOBS` | `2` | Worker thread concurrency |
| `MAX_TOTAL_STORED_JOBS` | `20` | Finished jobs kept before eviction |
| `JOB_EXPIRY_SECONDS` | `1800` | TTL before temp job cleanup |
| `TEMP_DIR` | *(system temp)* | Override temp directory location |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `""` (empty) | Leave empty in local dev to use Vite's `/api` proxy. Set to your deployed backend URL in production (e.g., `https://ascii-studio-backend.onrender.com`). |

---

## Running Locally

Open two terminals:

1. **Terminal 1 (Backend)**:
   ```powershell
   cd backend
   venv\Scripts\activate
   uvicorn app.main:app --reload
   ```
2. **Terminal 2 (Frontend)**:
   ```powershell
   cd frontend
   npm run dev
   ```
3. Open **http://localhost:5173** in your browser.

---

## API Documentation

Full interactive OpenAPI documentation is served at `http://localhost:8000/docs`.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Returns server status, Python/OpenCV/Pillow/NumPy versions, FFmpeg status, supported codecs/formats, and configured limits. |
| `GET` | `/api/styles` | Returns metadata and default ramps/palettes for all 10 ASCII styles. |
| `POST` | `/api/image/convert` | Multipart upload returning `ascii_text`, base64 PNG render, colors, and processing metadata. |
| `POST` | `/api/image/export` | Multipart upload returning a downloadable PNG or TXT attachment (`export_format=png\|txt`). |
| `POST` | `/api/video/convert` | Validates video, starts background conversion job, returns `job_id`, `status`, and metadata. |
| `GET` | `/api/video/status/{job_id}` | Returns job state, progress percentage, frames processed, stage text, preview availability, and download readiness. |
| `GET` | `/api/video/preview/{job_id}?frame=-1` | Returns a bounded JPEG preview frame (`-1` for latest available frame). |
| `GET` | `/api/video/download/{job_id}?inline=false` | Streams the generated ASCII MP4/WebM/GIF output (use `inline=true` for `<video>` playback). |
| `POST` | `/api/video/cancel/{job_id}` | Cancels an active queued/processing/encoding job and triggers temp file cleanup. |

---

## Testing Instructions

### Backend (Pytest)
```powershell
cd backend
venv\Scripts\activate
pytest -v
```

Tests cover Rec.601 luminance math, tone adjustments, ramp bounds & reversal, custom ramp validation, all 10 styles, glyph-atlas PNG rendering, file/magic-byte validation, API endpoints, OpenCV frame extraction, full video pipeline conversion, FFmpeg encoding, and cleanup.

### Frontend (Vitest + React Testing Library)
```bash
cd frontend
npm run typecheck
npm test
```

Tests cover file validation utilities, `UploadZone`, `StyleSelector`, `ControlPanel`, and the `ImageConverter` workflow including API error handling.

---

## Production Build Instructions

```bash
cd frontend
npm run build
```

Production assets are emitted to `frontend/dist/`. Preview locally with `npm run preview`.

---

## Deployment Instructions

### Frontend on Vercel
1. Import the repository into Vercel and set the **Root Directory** to `frontend`.
2. Vercel detects Vite automatically (`npm run build` → `dist`). `frontend/vercel.json` handles SPA route rewrites.
3. Add environment variable `VITE_API_BASE_URL` pointing to your deployed backend URL (no trailing slash).

### Backend on Render (Docker)
This repository includes `backend/Dockerfile` (with system `ffmpeg` and `fonts-dejavu-core`) and `render.yaml`:
1. Create a new Web Service on Render connected to this repository (or use the `render.yaml` Blueprint).
2. Set `CORS_ORIGINS` to your Vercel frontend URL.
3. Adjust video limits (`MAX_VIDEO_DURATION_SECONDS`, `MAX_VIDEO_FRAMES`, `MAX_CONCURRENT_VIDEO_JOBS`) for free-tier CPU/RAM constraints.

> **Note on free hosting tiers**: Free-tier cloud containers have limited RAM, CPU, ephemeral storage, and request timeouts. Long or high-resolution videos will convert significantly faster when running ASCII Studio locally.

---

## Supported Media Formats

- **Input Images**: `.png`, `.jpg`, `.jpeg`, `.webp`
- **Output Images**: PNG (including `1:1`, `4:5`, `16:9` framed exports), TXT
- **Input Videos**: `.mp4`, `.mov`, `.avi`, `.webm` (validated with OpenCV decoder)
- **Output Videos**: MP4 (`libx264` / `mpeg4`), WebM (`libvpx-vp9` / `libvpx`), animated GIF (subject to installed FFmpeg codecs)

---

## Known Limitations

- **Audio tracks**: Output ASCII videos are currently silent (video-only ASCII frame reconstruction).
- **In-process job manager**: Jobs live in server memory; restarting the backend clears active/finished job handles and removes expired temp directories.
- **Unicode font coverage**: On headless servers without DejaVu/Consolas, fallback fonts may render block glyphs (`█▓▒░`) differently. `backend/Dockerfile` installs `fonts-dejavu-core` explicitly to guarantee clean rendering.
- **Browser video codecs**: Some older browsers may not play `mpeg4` MP4 fallback inline; `libx264` (`yuv420p`) is prioritized whenever available.
- **Very high ASCII widths in videos**: Large widths combined with high FPS increase encoding time and disk usage during frame generation.

---

## Troubleshooting

- **FFmpeg not found**: The backend checks system `ffmpeg` on `PATH` and falls back to `imageio-ffmpeg`. If both fail, run `pip install imageio-ffmpeg` inside `backend/venv` or install FFmpeg natively and confirm `ffmpeg -version`.
- **OpenCV install errors**: Ensure you install `opencv-python-headless` (not `opencv-python`) inside your virtual environment, especially on headless Linux servers.
- **CORS errors**: Verify your frontend origin (e.g., `http://localhost:5173`) is listed in `CORS_ORIGINS` in `backend/.env` and restart Uvicorn.
- **Backend unreachable in frontend**: Make sure FastAPI is running on port `8000` (and in production `VITE_API_BASE_URL` matches the deployed backend URL).
- **Unsupported video codec**: Re-encode unusual camera clips (e.g., HEVC/H.265) to H.264 MP4 before uploading.
- **Large video failures / timeouts**: Reduce output FPS (e.g., 6–10 FPS), lower ASCII width (60–80 cols), or trim the video under 15–30 seconds.

---

## Future Improvements

- Optional audio pass-through/muxing with FFmpeg (`-c:a copy` / AAC)
- Real-time webcam-to-ASCII live studio mode
- SVG vector export for scalable print posters
- Batch image ZIP export
- Side-by-side interactive draggable split slider
- Persistent job queue option for multi-worker cloud deployments

---

## Contribution Guidelines

1. Fork the repository and create a feature branch.
2. Follow modular separation (UI components vs. hooks/services; FastAPI routes vs. processing services).
3. Add or update unit tests in `backend/tests/` or `frontend/src/test/`.
4. Verify `pytest -v`, `npm run typecheck`, `npm test`, and `npm run build` pass before opening a pull request.

---

## License

MIT License. Free for personal and commercial creative use.
