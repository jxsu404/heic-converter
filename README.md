# HEIC Converter

A free, local, privacy-first image converter.  
**No cloud uploads. No sign-up. No ads. Just open your browser and convert.**

Convert **HEIC ↔ PNG / JPG** — and batch-convert multiple files at once (downloads as ZIP).

---

## Quick Start

### Requirements
- Python 3.8+

### Windows
Double-click **`run.bat`** — it installs dependencies and starts the server automatically.

### Mac / Linux
```bash
chmod +x run.sh && ./run.sh
```

### Manual
```bash
pip install -r requirements.txt
python app.py
```

Then open **http://localhost:5000** in your browser.

---

## Features

- Convert **HEIC → PNG** or **HEIC → JPG**
- Convert **PNG / JPG → HEIC**
- Drag & drop or file browser
- **Batch conversion** — upload many files, get a single ZIP back
- 100% local — your images never leave your computer

## Supported formats

| Input | Output |
|-------|--------|
| HEIC, HEIF | PNG, JPG, HEIC |
| PNG | PNG, JPG, HEIC |
| JPG / JPEG | PNG, JPG, HEIC |
| WEBP, BMP, TIFF | PNG, JPG, HEIC |

---

## License

MIT
